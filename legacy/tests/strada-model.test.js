import {describe,it,expect} from 'vitest';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {vehicleById} from '../src/data/vehicles/index.js';
import {deriveParams} from '../src/vehicles/deriveParams.js';
import {VehicleController} from '../src/vehicles/VehicleController.js';
import {VehicleView} from '../src/vehicles/view/VehicleView.js';
import {CameraRig} from '../src/render/CameraRig.js';
import {neutralInput} from '../src/input/InputManager.js';

/** Lee el chunk JSON de un GLB sin decodificar texturas. */
function glbJson(path){
  const buf=readFileSync(path);
  expect(buf.toString('ascii',0,4)).toBe('glTF');
  const len=buf.readUInt32LE(12);
  return JSON.parse(buf.toString('utf8',20,20+len));
}

describe('Hot Hatch Strada adoptado como modelo por defecto',()=>{
  const gltf=glbJson('public/assets/vehicles/hot-hatch-strada.glb');
  it('Game.js carga hot-hatch-strada para el Hot Hatch',()=>{
    const game=readFileSync('src/app/Game.js','utf8');
    expect(game).toContain("'hot-hatch-strada'");
    expect(game).toContain('loadVehicleModel');});
  it('nodos de ruedas/volante y presupuesto de triángulos',()=>{
    const names=gltf.nodes.map((n)=>n.name);
    for(const n of ['body','wheel_FL','wheel_FR','wheel_RL','wheel_RR','steering_wheel'])
      expect(names).toContain(n);
    let triangles=0;
    for(const mesh of gltf.meshes)for(const prim of mesh.primitives){
      const acc=gltf.accessors[prim.indices??prim.attributes.POSITION];
      triangles+=acc.count/3;}
    expect(triangles).toBeGreaterThan(40000);
    expect(triangles).toBeLessThanOrEqual(60000);});
  it('movimiento, dirección, derrape y nitro mueven la vista del modelo',()=>{
    const def=vehicleById('hot-hatch');
    const ctl=new VehicleController(def,deriveParams(def));
    const state=ctl.createState('player',{x:0,z:0,heading:0});
    // Malla mínima con la misma jerarquía que expone loadVehicleModel.
    const group=new THREE.Group();const body=new THREE.Group();group.add(body);
    const wheels={};
    for(const key of ['fl','fr','rl','rr']){
      const steer=new THREE.Group();const spin=new THREE.Group();
      steer.add(spin);body.add(steer);wheels[key]={steer,spin};}
    const view=new VehicleView({group,body,wheels},def);
    const camera=new THREE.PerspectiveCamera(62,16/9,0.5,2500);
    const rig=new CameraRig(camera);rig.snap(state,0);
    const dt=1/120;let nitroSeen=false;let driftSeen=0;let topSpeed=0;
    const drive=(input,seconds)=>{
      for(let t=0;t<seconds;t+=dt){
        const r=ctl.step(state,{...neutralInput(),...input},{},dt);
        nitroSeen ||= r.nitroOn;driftSeen=Math.max(driftSeen,state.drift);
        topSpeed=Math.max(topSpeed,state.vf);
        view.sync(state,dt,{y:0,pitch:0,roll:0});
        rig.update(state,dt,{nitro:r.nitroOn,maxSpeed:ctl.params.maxSpeed,groundY:0});}};
    drive({throttle:1},4);                       // acelerar
    expect(state.vf).toBeGreaterThan(15);
    expect(Math.abs(wheels.fl.spin.rotation.x)).toBeGreaterThan(10); // ruedas giran
    const fovCruise=camera.fov;
    drive({throttle:1,nitro:true},2);            // nitro
    expect(nitroSeen).toBe(true);
    expect(camera.fov).toBeGreaterThan(fovCruise); // patada de FOV
    drive({throttle:1,steer:-1,handbrake:true},1.5); // derrape girando
    expect(driftSeen).toBeGreaterThan(0.2);
    expect(Math.abs(wheels.fl.steer.rotation.y)).toBeGreaterThan(0.05); // dirección
    expect(wheels.fl.spin.rotation.x).not.toBe(0);
    const beforeBrake=state.vf;
    drive({brake:1},3);                          // frenar
    expect(state.vf).toBeLessThan(beforeBrake);
    expect(topSpeed).toBeGreaterThan(20);
    expect(group.position.x).toBeCloseTo(state.x,5);
    expect(group.position.z).toBeCloseTo(state.z,5);});
});
