import {GameLoop} from '../core/GameLoop.js';
import {KeyboardDevice} from '../input/KeyboardDevice.js';
import {InputManager,neutralInput} from '../input/InputManager.js';
import {vehicleById} from '../data/vehicles/index.js';
import {trackDefById} from '../tracks/registry.js';
import {Track} from '../tracks/Track.js';
import {deriveParams} from '../vehicles/deriveParams.js';
import {VehicleController} from '../vehicles/VehicleController.js';
import {clampToTrack} from '../physics/Collision.js';
import {buildVehicleMesh} from '../vehicles/view/buildVehicleMesh.js';
import {loadVehicleModel} from '../vehicles/view/loadVehicleModel.js';
import {VehicleView} from '../vehicles/view/VehicleView.js';
import {buildTrackMesh} from '../tracks/view/buildTrackMesh.js';
import {SceneRenderer} from '../render/SceneRenderer.js';
import {loadEnvironment} from '../render/Environment.js';
import {CameraRig} from '../render/CameraRig.js';
import {RaceManager} from '../race/RaceManager.js';
import {DebugHud} from '../ui/DebugHud.js';
/**
 * Composición de la base jugable: un auto (Hot Hatch por defecto,
 * ?car=<id> para el resto de la flota) en la pista de prueba, con
 * simulación a 120 Hz, cámara D-01 y HUD de depuración.
 * Antigravity aporta mapas (TrackDef + vista); la jugabilidad de autos
 * crece en vehicles/ + physics/ sin tocar esta composición.
 */
export class Game{
  constructor(container,hudEl){
    const params=new URLSearchParams(location.search);
    this.def=vehicleById(params.get('car')??'hot-hatch');
    this.track=new Track(trackDefById(params.get('track')));
    this.view=new SceneRenderer(container);
    this.trackView=buildTrackMesh(this.track);
    this.view.scene.add(this.trackView);
    loadEnvironment(this.view,'victoria_sunset_2k.hdr').catch((e)=>console.warn('HDRI no disponible, cielo plano',e));
    this.controller=new VehicleController(this.def,deriveParams(this.def));
    const slot=this.track.gridSlot(0);
    this.state=this.controller.createState('player',slot);
    this.state.s=slot.s;this.state.d=slot.d;
    this.carMesh=buildVehicleMesh(this.def);
    this.view.scene.add(this.carMesh.group);
    this.carView=new VehicleView(this.carMesh,this.def);
    // Modelo por defecto adoptado (Jose, 2026-12-20): Hot Hatch Strada
    // ronda 2. Otros autos: su GLB si existe; si no, procedural.
    const modelFile=this.def.id==='hot-hatch'?'hot-hatch-strada':this.def.id;
    this.modelFile=modelFile;
    loadVehicleModel(this.def,`/assets/vehicles/${modelFile}.glb`).then((mesh)=>{
      if(!mesh)return;
      this.view.scene.remove(this.carMesh.group);
      this.carMesh=mesh;this.view.scene.add(mesh.group);
      this.carView=new VehicleView(mesh,this.def);
    });
    this.cameraRig=new CameraRig(this.view.camera);
    this.cameraRig.snap(this.state,this.track.pointAt(slot.s,slot.d).y);
    this.keyboard=new KeyboardDevice();this.keyboard.attach();
    this.input=new InputManager(this.keyboard);
    this.race=new RaceManager(this.track,{laps:3,countdown:params.has('autostart')?0:3});
    this.hud=new DebugHud(hudEl);
    this.loop=new GameLoop({stepHz:120,maxSteps:8});
    this.projection=this.track.project(this.state.x,this.state.z);
    this.nitroOn=false;this.fps=60;this.lastFrame=performance.now();
    if(params.get('debug')==='1'){this.mountDebugPanel();globalThis.__game=this;}
    globalThis.__perf={fps:0,drawCalls:0,triangles:0};
  }
  async mountDebugPanel(){
    const {default:GUI}=await import('lil-gui');
    const gui=new GUI({title:'Top Car Racing — ajuste'});
    const p=this.controller.params;
    gui.add(p,'maxSpeed',30,70);gui.add(p,'acceleration',6,24);
    gui.add(p,'yawRate',0.6,2.6);gui.add(p,'grip',1,12);
    gui.add(p,'driftGrip',0.2,5);gui.add(p,'nitroBoost',0,18);
    gui.add(this.cameraRig.params,'distance',4,11);
    gui.add(this.cameraRig.params,'height',1.2,4.5);
    gui.add(this.cameraRig.params,'fovMax',62,92);
  }
  /** Ayuda de depuración (?debug=1): coloca el auto en (s,d) con velocidad nula. */
  teleport(s,d=0,seg='main'){
    const set=seg==='main'?this.track.samples:this.track.branchById(seg).samples;
    const m=seg==='main'?this.track.sampleAt(s):set.reduce((a,b)=>Math.abs(b.s-s)<Math.abs(a.s-s)?b:a);
    Object.assign(this.state,this.controller.createState('player',
      {x:m.x+m.nx*d,z:m.z+m.nz*d,heading:m.heading}));
    this.projection=this.track.project(this.state.x,this.state.z,-1,seg);
    this.state.s=this.projection.s;this.state.d=this.projection.d;
    this.cameraRig.snap(this.state,this.groundAt().y);
  }
  resetCar(){
    const slot=this.track.gridSlot(0);
    Object.assign(this.state,this.controller.createState('player',slot));
    this.state.s=slot.s;this.state.d=slot.d;
    this.cameraRig.snap(this.state,this.track.pointAt(slot.s,slot.d).y);
  }
  step(dt){
    const frame=this.race.racing?this.input.sample(dt):neutralInput();
    if(frame.reset)this.resetCar();
    const result=this.controller.step(this.state,frame,this.projection.info,dt);
    this.nitroOn=result.nitroOn;
    this.projection=this.track.project(
      this.state.x,this.state.z,this.projection.index,this.projection.seg);
    clampToTrack(this.state,this.track,this.def,this.projection);
    this.state.s=this.projection.s;this.state.d=this.projection.d;
    this.race.update(dt,[this.state]);
  }
  /** Cota, cabeceo y balanceo del terreno bajo el auto (solo vista). */
  groundAt(){
    const m=this.projection.sample,d=this.projection.d;
    return {y:m.y+Math.tan(m.banking??0)*d,pitch:-Math.atan(m.slope??0),roll:m.banking??0};
  }
  start(){
    this.loop.start(
      (dt)=>this.step(dt),
      ()=>{
        const now=performance.now();
        this.fps=this.fps*0.92+(1000/Math.max(now-this.lastFrame,1))*0.08;
        this.lastFrame=now;
        const ground=this.groundAt();
        this.carView.sync(this.state,1/60,ground);
        this.cameraRig.update(this.state,1/60,
          {nitro:this.nitroOn,maxSpeed:this.controller.params.maxSpeed,groundY:ground.y});
        this.view.focus(this.state.x,ground.y,this.state.z);
        this.trackView.userData.tick?.(now/1000);
        this.view.render();
        const stats=this.view.stats;
        globalThis.__perf={fps:this.fps,...stats};
        this.hud.render({state:this.state,race:this.race,stats,fps:this.fps});
      });
  }
}
