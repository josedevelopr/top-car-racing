// Mundo de circuito sobre la cadena de imagen de STRADA: la misma luz, sombras
// del sol, reflejos, TAA y lente que Passo Sera. Terreno, mar, calzada, roca,
// vegetación y estructuras salen del paquete de mapa. Cumple la misma interfaz
// que renderer.js.
import * as T from 'three'
import {LightRig,common,surfaceFiles,fetchMaps,snapShadow} from '../light.js'
import {boscoData} from '../bosco.js'
import {ondaData} from '../onda.js'
import {habitatData} from '../nature.js'
import {plantMaterials} from '../vegetation.js'
import {surfaceMaterials} from '../surface.js'
import {SoilView} from '../soil-view.js'
import {SunCache} from '../sun-cache.js'
import {Optics} from '../optics.js'
import {PhotoLens} from '../lens.js'
import {outputExtent} from '../reconstruct.js'
import {Motor,vehicleData,lineup} from '../motor.js'
import {shellOf} from '../cars/registry.js'
import {fetchFleet} from '../fleet.js'
import {ContactTrails} from '../contact-trails.js'
import {CrashFX} from '../crash-fx.js'
import {Rival} from '../rival.js'
import {loadCockpit} from '../cockpit.js'
import {loadLampGlass} from '../lamp-glass.js'
import {collectLamps} from '../lamp-field.js'
import {setCoat} from '../patina.js'
import {Glance} from '../glance.js'
import {chaseCamera,boostEnvelope} from '../chase-camera.js'
import {syncTraffic} from '../car-views.js'
import {attachNitroFx} from '../nitro-fx.js'
import {profiles,renderPixelCap,screenScale,effectPlan} from '../fidelity.js'
import {handheld} from '../surface-images.js'
import {roadPoint,crown,roadOf,mainRoad} from '../route.js'
import {map} from './frame.js'
import {circuitTextures,canyonTextures} from './textures.js'
import {circuitMaterials} from './materials.js'
import {circuitSky} from './sky.js'
import {wireTexture} from './barriers.js'
import {signAtlas} from './signs.js'
import {buildCircuitWorld} from './world.js'
import {loadCircuitModels,loadScans} from './models.js'
import {canyonMaterials} from './canyon/materials.js'
import {buildCanyonWorld} from './canyon/world.js'
import {canyonSky} from './canyon/sky.js'
import {canyonAtlas} from './canyon/signs.js'
import {canyonDust} from './canyon/dust.js'
import {insideTunnel} from './canyon/tunnel.js'

function target(width,height,depth=false){
  return new T.WebGLRenderTarget(width,height,{
    generateMipmaps:false,minFilter:T.LinearFilter,depthBuffer:true,
    depthTexture:depth?new T.DepthTexture(width,height,T.UnsignedIntType):null
  })
}
// El sol del mapa fija rumbo y altura; el tema, el color de la luz y la bruma:
// tarde clara en la costa o sol bajo y polvo cálido en el cañón.
const canyon=map.theme==='canyon'
const keyLight=canyon?[1.68,1.31,.93]:[1.62,1.34,.88]
const bounce=canyon?[.6,.57,.57]:[.5,.56,.64]
const mist=canyon?[.84,.72,.6]:[.72,.83,.91]
// Luz del cielo de los materiales del circuito: arriba, horizonte y rebote del
// suelo. En el cañón las paredes rojas devuelven luz cálida.
const skyTop=canyon?[.86,.78,.86]:[.58,.71,.93]
const skyEdge=canyon?[.86,.68,.57]:[.6,.6,.58]
const earthBounce=canyon?[.62,.35,.21]:[.42,.37,.27]

export class CircuitRenderer{
  constructor(canvas,report){
    this.canvas=canvas
    this.report=report
    this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false})
    this.r.info.autoReset=false
    this.r.setClearColor(canyon?0xc9a78a:0x8fb4cc)
    this.scene=new T.Scene()
    this.scene.matrixWorldAutoUpdate=false
    this.camera=new T.PerspectiveCamera(51,1.77,.222,6600)
    for(let layer=1;layer<=7;layer++)this.camera.layers.enable(layer)
    this.camera.layers.enable(9)
    this.view=profiles[0]
    this.scale=1;this.mirrorScale=.712;this.adaptive=false
    this.camIndex=0;this.motion=true;this.frame=0
    this.look=new Glance()
    this.lens=new PhotoLens()
    this.lightMark=-Infinity;this.probeMark=-Infinity;this.nextFace=0
    this.data={};this.garage=new Map();this.partners=new Map();this.models=new Map()
    this.leaves={reset(){}}
  }

  async prepare(){
    this.handheld=handheld(globalThis.matchMedia?.('(pointer:coarse)').matches,this.canvas.clientWidth,this.canvas.clientHeight)
    const names=[...surfaceFiles,'botany.webp']
    let count=0
    const notify=()=>this.report?.(Math.min(1,++count/(names.length+20)))
    const then=value=>{notify();return value}
    const [maps,data,habitat,lite,loam,windTable,photos,models,soil,scans]=await Promise.all([
      fetchMaps(names,notify),
      vehicleData(0).then(then),
      habitatData().then(then),
      fetchFleet(vehicleData).then(then),
      boscoData().then(then),
      ondaData().then(then),
      circuitTextures(notify),
      loadCircuitModels(notify),
      canyon?canyonTextures(notify):null,
      canyon?loadScans(notify):null
    ])
    this.circuitModels=models
    this.scans=scans
    Object.assign(maps,photos,{bosco:{value:loam},onda:{value:windTable},
      wire:{value:wireTexture()},atlas:{value:canyon?canyonAtlas():signAtlas()}})
    this.data[0]=data
    this.trafficData=lite
    this.trafficPool=new Map()
    this.localCars=[]
    this.standby=lite.map(()=>[])
    this.trafficLookup=t=>this.trafficPool.get(t)

    this.rig=new LightRig(maps)
    this.u=this.rig.u
    this.soil=new SoilView(this.u)
    this.u.sight.value=2400
    this.u.skyTop={value:new T.Vector3(...skyTop)}
    this.u.skyEdge={value:new T.Vector3(...skyEdge)}
    this.u.earthBounce={value:new T.Vector3(...earthBounce)}
    this.light()
    this.materials=circuitMaterials(this.u,models?{modelAtlas:{value:models.atlas}}:{})
    this.materials.hard=surfaceMaterials(this.u).hard
    // En el cañón la laterita ocupa el lugar de la arena y entran los escaneos.
    if(canyon)this.canyon=canyonMaterials(this.u,{...soil,
      ...scans&&{scanColor:{value:scans.color},scanNormal:{value:scans.normal}}})
    this.plants=plantMaterials(this.u,{coastal:true})

    this.buildWorld(habitat)
    notify()

    this.rival=new Rival(this.scene,lite)
    this.trails=new ContactTrails(this.scene,this.u)
    this.crashes=new CrashFX(this.scene,this.u)
    if(canyon)this.dust=canyonDust(this.scene,this.u)
    this.u.crashLight={value:this.crashes.heat}
    const [cockpit,lampGlass]=await Promise.all([loadCockpit(this.u).then(then),loadLampGlass(this.u).then(then)])
    this.cockpit=cockpit
    this.lampGlass=lampGlass
    this.scene.add(cockpit.root,lampGlass.root)

    this.shadowCamera=new T.OrthographicCamera(-55,55,33,-33,1,238)
    this.sunCache=new SunCache()
    this.shadowDepth=new T.MeshDepthMaterial({side:T.DoubleSide})
    this.shadowDepth.colorWrite=false
    this.cubeTarget=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    this.cubeCam=new T.CubeCamera(.11,2600,this.cubeTarget)
    this.cubeCam.layers.enable(1)
    this.cubeCam.layers.enable(3)
    this.u.probe.value=this.cubeTarget.texture

    await this.changeCar(0)
    this.mainTarget=target(1,1,true)
    this.optics=new Optics(this.mainTarget,this.u)
    this.resize()
    notify()
  }

  buildWorld(habitat){
    const models=this.circuitModels
    const {world,terrain,flora,props}=canyon?
      buildCanyonWorld({materials:this.materials,canyon:this.canyon,models,scans:this.scans}):
      buildCircuitWorld({materials:this.materials,plants:this.plants,habitat,u:this.u,models})
    this.terrain=terrain
    this.flora=flora
    this.props=props
    this.sky=canyon?canyonSky(this.u):circuitSky(this.u,terrain.shore,map.scenery.headlands??[])
    world.updateMatrixWorld(true)
    world.traverse(o=>{o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false})
    this.world=world
    this.scene.add(world,this.sky)
  }

  model(id){
    if(this.data[id])return Promise.resolve(this.data[id])
    if(!this.models.has(id))this.models.set(id,vehicleData(id).then(model=>this.data[id]=model)
      .finally(()=>this.models.delete(id)))
    return this.models.get(id)
  }

  async changeCar(id,tint=lineup[id].tint){
    const shell=shellOf(id)
    if(!this.data[shell])await this.model(shell)
    this.crashes?.reset()
    this.cockpit?.repair?.()
    if(this.car){
      this.crashes?.prepareBodies?.([this.data[shell]])
      this.car.removeFromParent()
    }
    let car=this.garage.get(shell)
    if(!car){
      car=new Motor(this.data[shell],this.u,common,tint,this.data[0])
      car.traverse(o=>o.layers.set(2))
      car.renderOrder=-40
      this.garage.set(shell,car)
    }
    this.car=car
    car.setPaint(tint)
    attachNitroFx(car,2).reset()
    this.scene.add(car)
    this.trails?.reset()
    this.dust?.reset()
    this.force=true
  }

  // El rig calcula lluvia y relojes; la luz la fija el sol del circuito.
  light(){
    const u=this.u,{azimuth,elevation}=map.scenery.sun
    u.sun.value.set(Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),-Math.cos(azimuth)*Math.cos(elevation))
    u.keyLight.value.fromArray(keyLight)
    u.bounce.value.fromArray(bounce)
    u.mist.value.fromArray(mist)
    u.dusk.value=0
    u.forest.value=0
    u.under.value=0
  }

  setFidelity(view,scale,mirrorScale,adaptive=false){
    if(view!==this.view||!adaptive&&this.adaptive&&this.sunCache.resolution!==view.shadow)this.force=true
    this.view=view;this.scale=scale;this.mirrorScale=mirrorScale;this.adaptive=adaptive
    const {paint,atlas}=effectPlan(view,scale,adaptive)
    this.sunCache.resolution=atlas
    if(this.cubeTarget.width!==paint){
      this.cubeTarget.setSize(paint,paint)
      this.probeMark=-Infinity
    }
    this.resize()
  }

  resize(exportPixels=0){
    const width=Math.max(2,this.canvas.clientWidth),height=Math.max(2,this.canvas.clientHeight)
    const factor=exportPixels?Math.min(4096/Math.max(width,height),Math.sqrt(exportPixels/(width*height))):
      screenScale(width,height,devicePixelRatio,this.scale,renderPixelCap(this.view,this.handheld))
    const w=Math.max(2,Math.round(width*factor)),h=Math.max(2,Math.round(height*factor))
    this.camera.aspect=width/height
    this.camera.updateProjectionMatrix()
    if(!this.optics)return
    const reconstruct=this.adaptive&&this.view!==profiles[1]&&!exportPixels
    const [outW,outH]=outputExtent(w,h,width,height,devicePixelRatio,reconstruct)
    if(this.canvas.width!==outW||this.canvas.height!==outH)this.r.setSize(outW,outH,false)
    this.mainTarget.setSize(w,h)
    this.optics.resize(w,h,effectPlan(this.view,this.scale,this.adaptive,exportPixels).detail,outW,outH)
  }

  updateCar(s,shutter=false){
    const {d,l}=s,car=this.car,road=roadOf(s)
    const a=road.heading(d)+(s.yaw||0)
    car.position.copy(road.roadPoint(d,l,-crown*l*l+.009))
    car.rotation.set(Math.atan(road.grade(d)),-a,Math.atan(road.bank(d)),'YXZ')
    const brake=s.brakeLight??s.brake??0,light=s.lamps||0
    car.pose(s.rearWheel??s.wheel??0,s.steer||0,s.pitch||0,s.roll||0,s.heave||0,brake,light,s.reverseLight,s.frontWheel,s.ride,shutter?s:null)
    setCoat(car.params,s)
    car.updateAero?.(s)
    car.updateMatrixWorld()
    const u=this.u
    u.playerPos.value.copy(car.position);u.playerDir.value.set(Math.sin(a),0,-Math.cos(a))
    u.brakePower.value=brake;u.lampsOn.value=light
  }

  // Sombra estática del sol: un atlas que sigue al auto, como en la carretera.
  shadow(plan){
    const u=this.u,c=this.shadowCamera
    this.shadowTex=plan.target
    if(plan.first){
      const center=(this.shadowRoad??mainRoad).roadPoint(plan.anchor+28,0,3.8)
      c.position.copy(center).addScaledVector(u.sun.value,116)
      c.lookAt(center);c.updateMatrixWorld()
      snapShadow(c,this.shadowTex.width,this.shadowTex.height)
      plan.vp.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    }
    const old=this.scene.overrideMaterial,now=u.clock.value
    this.scene.overrideMaterial=this.shadowDepth
    this.sky.visible=false
    u.clock.value=plan.phase
    this.r.setRenderTarget(this.shadowTex)
    c.layers.set(0)
    this.r.render(this.scene,c)
    c.layers.set(3)
    this.scene.overrideMaterial=this.plants.depth
    this.r.autoClear=false
    this.r.render(this.scene,c)
    this.r.autoClear=true
    u.clock.value=now
    this.scene.overrideMaterial=old
    this.sky.visible=true
    if(plan.complete(u))this.lightMark=plan.anchor
  }

  // Lo que refleja la carrocería: el circuito visto desde el auto. Una cara por
  // cuadro salvo en los cortes, para que no haya tirones.
  reflections(all){
    const u=this.u,cube=this.cubeCam,odometer=u.odometer.value
    cube.position.copy(this.car.position);cube.position.y+=1.224
    u.passId.value=2
    u.odometer.value=0
    if(all){
      cube.update(this.r,this.scene)
      this.nextFace=0
    }else{
      const k=[2,4,0,5,2,1,4,3][this.nextFace]
      cube.updateMatrixWorld()
      this.r.setRenderTarget(this.cubeTarget,k)
      this.r.render(this.scene,cube.children[k])
      this.nextFace=(this.nextFace+1)%8
    }
    this.r.setRenderTarget(null)
    u.passId.value=0
    u.odometer.value=odometer
  }

  async warm(progress){
    progress?.(.1,'Preparing the circuit')
    // El efecto de nitro se compila ahora, no en el primer Shift.
    if(this.car?.userData.nitroFx)this.car.userData.nitroFx.group.visible=true
    this.r.setRenderTarget(this.mainTarget)
    const linked=this.r.compileAsync(this.scene,this.camera)
    this.r.setRenderTarget(null)
    await linked
    progress?.(.7,'Lighting the coast')
    // Sombra y reflejos enlazan sus propios programas.
    this.car.position.copy(roadPoint(map.grid.front-20,0,.009))
    this.car.updateMatrixWorld()
    this.u.playerPos.value.copy(this.car.position)
    this.flora.update(this.car.position,this.view.verge/1.07)
    this.scene.updateMatrixWorld()
    const request=this.sunCache.begin(0,-Infinity,this.scale,0,true,true)
    if(request)this.shadow(request)
    this.reflections(true)
    this.car?.userData.nitroFx?.reset()
    this.force=true
    progress?.(1,'Circuit ready')
  }

  // Las muestras de reposo y de Foto repiten la misma imagen.
  refine(s,sample){
    this.r.info.reset()
    this.lens.sample(this.camera,sample)
    if(this.cockpit.root.visible&&this.lens.radius)this.cockpit.moveEye(this.camera)
    this.u.eyePos.value.copy(this.camera.position)
    this.optics.expose(this.camera,this.car,s.time,false,true,false,sample,this.lens)
    this.r.setRenderTarget(this.mainTarget)
    this.r.render(this.scene,this.camera)
    this.optics.finish(this.r)
  }

  draw(s,time,orbit,still=false){
    this.r.info.reset()
    const d=s.d
    this.rig.update(d,time)
    this.light()
    // Dentro de la galería la luz del cielo apenas llega.
    if(canyon)this.u.under.value=.5*insideTunnel(s)
    this.u.timedRun.value=Number(!!(s.racing||s.competing))
    const shutter=this.motion&&!still&&!orbit
    this.updateCar(s,shutter)
    this.cockpit.depthEnabled=this.adaptive&&!still&&!orbit
    chaseCamera(this,s,orbit)
    this.u.eyePos.value.copy(this.camera.position)
    this.lens.set(this.camera,this.car,orbit,this.cockpit)
    syncTraffic(this,s,orbit,shutter)
    this.car.userData.nitroFx?.update(still||orbit?0:s.boost,s.time)
    this.rival.update(s,orbit,this.look.rear)
    this.trails.update(s,this.car,this.trafficPool)
    this.dust?.update(s)
    this.props?.update(s)
    this.crashes.update(s,this.car,this.trafficLookup)
    this.lampGlass.update(this.car,s,!this.cockpit.root.visible&&!this.crashes.player?.damaged)
    collectLamps(this.u.lampOutput.value,this.car,this.localCars)
    const headingA=roadOf(s).heading(d)
    this.flora.update(orbit?this.camera.position:this.car.position,this.view.verge/1.07,
      orbit?null:{vx:Math.sin(headingA)*(s.vel??0)+Math.cos(headingA)*(s.sideVel??0),
        vz:-Math.cos(headingA)*(s.vel??0)+Math.sin(headingA)*(s.sideVel??0)})
    this.scene.updateMatrixWorld()
    // Al tomar o dejar el ramal la cámara ya es continua (branch.js), así
    // que el historial temporal sigue válido: rehacerlo aquí se leía como
    // un parpadeo de un cuadro a la salida del atajo.
    this.shadowRoad=roadOf(s)
    const request=this.sunCache.begin(d,this.lightMark,this.scale,this.u.clock.value,this.force,still||!!orbit)
    this.sunCache.advance(this.u,d,this.u.clock.value,!!request)
    if(request)this.shadow(request)
    const reframe=this.force||this.prevView!==this.camIndex||!!orbit!==this.hadOrbit||
      this.look.cut||this.incident!==this.wasIncident||this.camIndex>=2&&this.look.enabled!==this.wasLooking
    if(this.force||Math.abs(this.probeMark-d)>30){
      this.reflections(true)
      this.probeMark=d
    }else if(Math.abs(this.probeMark-d)>.6){
      this.reflections(false)
      this.probeMark=d
    }
    this.hadOrbit=!!orbit
    this.wasLooking=this.look.enabled
    this.wasIncident=this.incident
    if(this.cockpit.root.visible){
      this.cockpit.reflect(this.r,this.scene,s,this.car,reframe)
      const sunWidth=this.view.shadow||this.shadowTex?.width||0
      this.cockpit.sunMap.update(this.r,sunWidth,!!orbit,reframe)
    }
    this.optics.expose(this.camera,this.car,time,reframe,still||!!orbit||time===0,this.motion,0,this.lens,boostEnvelope(s))
    this.prevView=this.camIndex
    this.force=false
    this.r.setRenderTarget(this.mainTarget)
    this.r.render(this.scene,this.camera)
    this.optics.finish(this.r)
    this.frame++
  }
}
