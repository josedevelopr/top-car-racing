// Las cámaras de conducción, orbital y de impacto. Las usan todos los mundos:
// `view` es el renderer (cámara, índice, mirada, auto, uniformes y cabina).
import {orbitCamera} from './orbit.js'
import {impactView} from './incident.js'
import {clamp,smooth,roadOf} from './route.js'

const defaultViews=[
  {z:5.39,y:2.067,tilt:.147,fov:49.4},
  {z:7.8,y:3.34,tilt:.204,fov:54},
  {z:-.68,y:1.137,tilt:.039,fov:64},
  {z:-2.34,y:.76,tilt:.038,fov:65},
  {z:.18,y:1.105,tilt:.054,fov:64}
]
// Sobre del turbo 0..1: entra rápido al activarse y sale antes de que la
// carga se agote. Lo comparten la cámara y el eco/halo de la óptica.
export const boostEnvelope=s=>s.boost>0?smooth(0,.35,s.boost)*smooth(2.6,2.2,s.boost):0
export function chaseCamera(view,s,orbit){
  const {d,l,vel}=s
  const cam=view.camera,aspect=cam.aspect
  const v=defaultViews[view.camIndex]
  const glance=view.look.enabled&&!orbit
  const cutaway=!orbit&&!glance&&impactView(s)
  view.incident=!!cutaway
  if(cutaway)orbit=cutaway
  const seated=orbit?.seat?orbit:null
  const driving=!!seated||view.camIndex===4&&!orbit&&!view.look.rear
  cam.near=driving?.077:.222
  const road=roadOf(s)
  const g=road.grade(d)
  const a=road.heading(d)
  const speed=smooth(2,70,Math.abs(vel))
  const relAspect=clamp(1.57/aspect,1,2.4)
  if(cam.view?.enabled)cam.clearViewOffset()
  if(orbit&&!seated){
    orbitCamera(cam,s,view.car.position,orbit)
  }else if(glance&&!driving){
    view.look.position(cam,s,view.car.position,view.camIndex)
  }else{
    const look=view.camIndex>=2
    const lead=road.heading(d+12+speed*8)-a
    const rot=a+(s.camYaw??s.yaw??0)*(look?.87:.42)+(s.camOffset||0)*(look?.224:1)
    // El turbo también se siente en la cámara: se aleja un poco, abre el FOV
    // y vibra con el chorro. Entra y sale suave con la carga; en cabina la
    // vibración baja a la mitad para no marear.
    const boost=boostEnvelope(s)
    const t=s.time||0
    const shake=boost*(look?.5:1)
    const z=v.z+(look?0:(relAspect-1)*1.13+speed*.28+boost*.45)
    const y=v.y+(!look?(relAspect-1)*.52+boost*.05:0)
    const da=rot+(look?.04:.196)*(lead+(s.camLead||0))
    cam.position.copy(view.car.position)
    cam.position.x-=Math.sin(rot)*z-Math.cos(rot)*shake*.006*Math.sin(t*47+1.3)
    cam.position.z+=Math.cos(rot)*z+Math.sin(rot)*shake*.006*Math.sin(t*47+1.3)
    cam.position.y+=y-g*z+(s.shake||0)+shake*(.012*Math.sin(t*39)+.005*Math.sin(t*83))
    cam.fov=v.fov+(relAspect-1)*(look?8:14)+speed*6+boost*(look?2.2:5.5)
    cam.rotation.set(
      Math.atan(g)-v.tilt+(s.pitch||0)*.32+shake*.0016*Math.sin(t*53+1),
      -da,
      (s.camRoll||0)+road.bank(d)*.48+shake*.0022*Math.sin(t*43),
      'YXZ')
  }
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  view.u.eyePos.value.copy(cam.position)
  view.car.visible=!driving&&(!!orbit||glance||view.camIndex<3)
  view.cockpit.root.visible=driving
  if(driving)view.cockpit.update(s,cam,view.car,seated,glance?view.look.angle:0)
}
