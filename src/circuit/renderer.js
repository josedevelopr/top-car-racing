// Mundo de circuito: calzada, terreno, mar y decorado propios, con los autos,
// las cámaras y los efectos de STRADA. Cumple la misma interfaz que renderer.js.
//
// Dos tipos de material conviven en el lienzo. Los del circuito son PBR y three
// les aplica tonemapping y sRGB; los de los autos ya escriben el color final.
import * as T from 'three'
import {LightRig,common,fetchMaps} from '../light.js'
import {Motor,vehicleData,lineup} from '../motor.js'
import {shellOf} from '../cars/registry.js'
import {getCarConfig} from '../cars/car-registry.js'
import {carLoader} from '../cars/car-loader.js'
import {fetchFleet} from '../fleet.js'
import {ContactTrails} from '../contact-trails.js'
import {CrashFX} from '../crash-fx.js'
import {Rival} from '../rival.js'
import {loadCockpit} from '../cockpit.js'
import {loadLampGlass} from '../lamp-glass.js'
import {collectLamps} from '../lamp-field.js'
import {setCoat} from '../patina.js'
import {Glance} from '../glance.js'
import {chaseCamera} from '../chase-camera.js'
import {syncTraffic} from '../car-views.js'
import {profiles,renderPixelCap,screenScale} from '../fidelity.js'
import {handheld} from '../surface-images.js'
import {gridPosition,raceGrid} from '../race.js'
import {activeMap} from '../maps/registry.js'
import {roadPoint,heading,grade,bank,crown} from '../route.js'
import {Track} from './track.js'
import {buildTrackMesh} from './world/index.js'
import {loadEnvironment} from './environment.js'
import {ContactShadows} from './contact-shadow.js'

// El sol del HDRI está casi en el horizonte: a esa altura la calzada no recibe
// luz directa ni se ven las sombras. Se conserva su rumbo y se levanta la luz.
const lowestSun=28*Math.PI/180
function raised(sun){
  const rise=Math.max(sun.y,Math.sin(lowestSun))
  const flat=Math.sqrt(1-rise*rise)/Math.hypot(sun.x,sun.z)
  return new T.Vector3(sun.x*flat,rise,sun.z*flat)
}
// El cielo HDRI es de tarde: la luz de los autos se iguala a él.
const keyLight=[1.12,.88,.64],bounce=[.47,.47,.52]
// Matriz que deja todo fuera del mapa de sombras de STRADA: el auto queda
// iluminado. Su sombra en el suelo la proyecta el sol de three.
const unshadowed=new T.Matrix4().set(0,0,0,0, 0,0,0,0, 0,0,0,2, 0,0,0,1)

const probeVertex=/*glsl*/`
varying vec3 way;
void main(){way=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
// El mismo ACES + sRGB que three aplica en pantalla, para que los reflejos de
// la pintura vean el mundo con los colores que se ven.
const probeFragment=/*glsl*/`
uniform samplerCube world;
uniform float exposure;
varying vec3 way;
vec3 fit(vec3 v){return (v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081);}
void main(){
  const mat3 into=mat3(.59719,.076,.0284, .35458,.90834,.13383, .04823,.01566,.83777);
  const mat3 back=mat3(1.60475,-.10208,-.00327, -.53108,1.10813,-.07276, -.07367,-.00605,1.07602);
  vec3 c=textureCube(world,normalize(way)).rgb*exposure/.6;
  c=clamp(back*fit(into*c),0.,1.);
  gl_FragColor=vec4(mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),1.);
}`

export class CircuitRenderer{
  constructor(canvas,report){
    this.canvas=canvas
    this.report=report
    this.r=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false,stencil:false})
    this.r.info.autoReset=false
    this.r.toneMapping=T.ACESFilmicToneMapping
    this.r.toneMappingExposure=.95
    this.r.shadowMap.enabled=true
    this.r.shadowMap.type=T.PCFShadowMap
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(51,1.77,.222,6600)
    for(let layer=1;layer<=7;layer++)this.camera.layers.enable(layer)
    this.camera.layers.enable(9)
    this.view=profiles[0]
    this.scale=1;this.mirrorScale=.712;this.adaptive=false
    this.camIndex=0;this.motion=true;this.frame=0
    this.look=new Glance()
    this.data={};this.garage=new Map();this.partners=new Map();this.models=new Map()
    this.leaves={reset(){}}
  }

  async prepare(index=0){
    this.handheld=handheld(globalThis.matchMedia?.('(pointer:coarse)').matches,this.canvas.clientWidth,this.canvas.clientHeight)
    const surfaces=['weather','chip','fields','beads']
    let count=0
    const step=value=>{this.report?.(Math.min(1,++count/8));return value}
    const [maps,data,lite,sky]=await Promise.all([
      fetchMaps(surfaces).then(step),
      vehicleData(0).then(step),
      fetchFleet(vehicleData).then(step),
      loadEnvironment(this.r,this.scene,'victoria_sunset_2k.hdr').then(step)
    ])
    this.data[0]=data
    this.trafficData=lite
    this.trafficPool=new Map()
    this.localCars=[]
    this.standby=lite.map(()=>[])
    this.trafficLookup=t=>this.trafficPool.get(t)

    this.rig=new LightRig(maps)
    this.u=this.rig.u
    this.u.shadeVP.value.copy(unshadowed)
    this.u.shadeLastVP.value.copy(unshadowed)
    this.u.sight.value=1800
    // Aun así el muestreador de sombra necesita una textura de profundidad.
    const depth=new T.DepthTexture(2,2,T.UnsignedIntType)
    depth.compareFunction=T.LessEqualCompare
    const blank=new T.WebGLRenderTarget(2,2,{depthTexture:depth})
    this.r.setRenderTarget(blank);this.r.clear();this.r.setRenderTarget(null)
    this.u.shadeDepth.value=this.u.shadeLast.value=depth
    this.sunDir=raised(sky.sun)
    this.haze=sky.haze.clone().convertLinearToSRGB()
    this.light()

    this.sun=new T.DirectionalLight('#ffe0b0',3.4)
    this.sunOffset=this.sunDir.clone().multiplyScalar(160)
    this.sun.castShadow=true
    const shadow=this.sun.shadow
    shadow.mapSize.setScalar(this.handheld?1024:2048)
    Object.assign(shadow.camera,{near:1,far:420,left:-80,right:80,top:80,bottom:-80})
    shadow.bias=-.0004;shadow.normalBias=.05
    this.scene.add(this.sun,this.sun.target,new T.HemisphereLight('#cfe8ff','#3d5a3a',.3))

    // Las casillas pintadas son las de la carrera: rivales y, al fondo, tú.
    const grid=Array.from({length:raceGrid.length+1},(_,i)=>gridPosition(i)).map(({d,l})=>({s:d,d:-l}))
    this.world=buildTrackMesh(new Track(activeMap.circuit,{grid}),{shortcuts:false})
    // Árboles, público y demás detalle repetido no se ven en la pintura.
    this.world.traverse(o=>{if(o.isInstancedMesh)o.layers.set(1)})
    this.scene.add(this.world)
    step()

    this.rival=new Rival(this.scene,lite)
    this.contact=new ContactShadows(this.scene)
    this.trails=new ContactTrails(this.scene,this.u)
    this.crashes=new CrashFX(this.scene,this.u)
    this.u.crashLight={value:this.crashes.heat}
    const [cockpit,lampGlass]=await Promise.all([loadCockpit(this.u).then(step),loadLampGlass(this.u).then(step)])
    this.cockpit=cockpit
    this.lampGlass=lampGlass
    this.scene.add(cockpit.root,lampGlass.root)

    this.setupProbe()
    await this.changeCar(0)
    this.resize()
    this.follow(roadPoint(0))
    this.capture(0)
    step()
  }

  model(id){
    if(this.data[id])return Promise.resolve(this.data[id])
    if(!this.models.has(id))this.models.set(id,vehicleData(id).then(model=>this.data[id]=model)
      .finally(()=>this.models.delete(id)))
    return this.models.get(id)
  }

  async changeCar(id,tint=lineup[id].tint){
    const config=getCarConfig(id)
    const custom=config?.source==='custom'
    const shell=shellOf(id)
    const cacheKey=custom?config.id:shell
    if(!custom&&!this.data[shell])await this.model(shell)
    this.crashes?.reset()
    this.cockpit?.repair?.()
    if(this.car){
      if(!custom)this.crashes?.prepareBodies?.([this.data[shell]])
      this.car.removeFromParent()
    }
    let car=this.garage.get(cacheKey)
    if(!car){
      if(custom){
        car=(await carLoader.load(config,this.u,{surfaceTag:.04})).toMotorAdapter()
        car.traverse(o=>{o.layers.set(2);o.castShadow=true})
      }else{
        car=new Motor(this.data[shell],this.u,common,tint,this.data[0])
        car.traverse(o=>{o.layers.set(2);o.castShadow=true})
      }
      this.garage.set(cacheKey,car)
    }
    this.car=car
    car.setPaint(tint)
    this.scene.add(car)
    this.trails?.reset()
    this.force=true
  }

  setupProbe(){
    this.probeSource=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType})
    this.probeCamera=new T.CubeCamera(.5,3000,this.probeSource)
    this.probe=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    this.probeOut=new T.CubeCamera(.1,30,this.probe)
    this.probeScene=new T.Scene()
    this.probeScene.add(new T.Mesh(new T.BoxGeometry(10,10,10),new T.ShaderMaterial({
      side:T.BackSide,vertexShader:probeVertex,fragmentShader:probeFragment,
      uniforms:{world:{value:this.probeSource.texture},exposure:{value:this.r.toneMappingExposure}}
    })))
    this.u.probe.value=this.probe.texture
    this.probeCamera.coordinateSystem=this.r.coordinateSystem
    this.probeCamera.updateCoordinateSystem()
    this.probeFace=6
  }
  // Lo que refleja la carrocería: el circuito visto desde donde va el auto. Las
  // seis caras se reparten en varios cuadros para que no haya tirones; los autos
  // están en otras capas y no entran.
  capture(d,faces=6){
    if(this.probeFace>=6){
      this.probeCamera.position.copy(roadPoint(d,0,1.3))
      this.probeCamera.updateMatrixWorld()
      this.probeMark=d
      this.probeFace=0
    }
    const shadows=this.r.shadowMap,auto=shadows.autoUpdate
    if(this.sun.shadow.map)shadows.autoUpdate=false
    for(;faces>0&&this.probeFace<6;faces--,this.probeFace++){
      this.r.setRenderTarget(this.probeSource,this.probeFace)
      this.r.render(this.scene,this.probeCamera.children[this.probeFace])
    }
    this.r.setRenderTarget(null)
    shadows.autoUpdate=auto
    if(this.probeFace===6)this.probeOut.update(this.r,this.probeScene)
  }

  light(){
    const u=this.u
    u.sun.value.copy(this.sunDir)
    u.keyLight.value.fromArray(keyLight)
    u.bounce.value.fromArray(bounce)
    u.mist.value.set(this.haze.r,this.haze.g,this.haze.b)
    u.dusk.value=0
  }
  // El volumen de sombra del sol acompaña al auto.
  follow(point){
    this.sun.target.position.copy(point)
    this.sun.position.copy(point).add(this.sunOffset)
  }

  setFidelity(view,scale,mirrorScale,adaptive=false){
    this.view=view;this.scale=scale;this.mirrorScale=mirrorScale;this.adaptive=adaptive
    this.resize()
  }
  resize(exportPixels=0){
    const width=Math.max(2,this.canvas.clientWidth),height=Math.max(2,this.canvas.clientHeight)
    const factor=exportPixels?Math.min(4096/Math.max(width,height),Math.sqrt(exportPixels/(width*height))):
      screenScale(width,height,devicePixelRatio,this.scale,renderPixelCap(this.view,this.handheld))
    const w=Math.max(2,Math.round(width*factor)),h=Math.max(2,Math.round(height*factor))
    this.camera.aspect=width/height
    this.camera.updateProjectionMatrix()
    if(this.canvas.width!==w||this.canvas.height!==h)this.r.setSize(w,h,false)
  }

  updateCar(s,shutter=false){
    const {d,l}=s,car=this.car
    const a=heading(d)+(s.yaw||0)
    car.position.copy(roadPoint(d,l,-crown*l*l+.009))
    car.rotation.set(Math.atan(grade(d)),-a,Math.atan(bank(d)),'YXZ')
    const brake=s.brakeLight??s.brake??0,light=s.lamps||0
    car.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    setCoat(car.params,s)
    car.updateAero?.(s)
    car.updateMatrixWorld()
    const u=this.u
    u.playerPos.value.copy(car.position);u.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
    u.brakePower.value=brake;u.lampsOn.value=light
  }

  async warm(progress){
    progress?.(.2,'Preparing the circuit')
    await this.r.compileAsync(this.scene,this.camera)
    progress?.(1,'Circuit ready')
  }

  render(){this.r.render(this.scene,this.camera)}
  // Las muestras de reposo y de Foto repiten la misma imagen.
  refine(){
    this.r.info.reset()
    this.render()
  }
  draw(s,time,orbit,still=false){
    this.r.info.reset()
    const d=s.d
    this.rig.update(d,time)
    this.light()
    const shutter=this.motion&&!still&&!orbit
    this.updateCar(s,shutter)
    chaseCamera(this,s,orbit)
    syncTraffic(this,s,orbit,shutter)
    this.rival.update(s,orbit,this.look.rear)
    this.contact.update([this.car,...this.trafficPool.values()])
    this.trails.update(s,this.car,this.trafficPool)
    this.crashes.update(s,this.car,this.trafficLookup)
    this.lampGlass.update(this.car,s,!this.cockpit.root.visible&&!this.crashes.player?.damaged)
    collectLamps(this.u.lampOutput.value,this.car,this.localCars)
    this.world.userData.tick(time)
    this.follow(this.car.position)
    if(this.force){this.probeFace=6;this.capture(d)}
    else if(this.probeFace<6||Math.abs(this.probeMark-d)>150)this.capture(d,1)
    this.scene.updateMatrixWorld()
    if(this.cockpit.root.visible){
      this.cockpit.reflect(this.r,this.scene,s,this.car,this.force)
      this.cockpit.sunMap.update(this.r,1024,!!orbit,this.force)
    }
    this.render()
    this.force=false
    this.frame++
  }
}
