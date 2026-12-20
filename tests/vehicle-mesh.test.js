import {describe,it,expect} from 'vitest';
import * as THREE from 'three';
import {VEHICLES,vehicleById} from '../src/data/vehicles/index.js';
import {buildVehicleMesh,LIVERIES} from '../src/vehicles/view/buildVehicleMesh.js';
function stats(mesh){
  let triangles=0,meshes=0;
  mesh.group.traverse((o)=>{if(o.isMesh){meshes++;
    const g=o.geometry;triangles+=(g.index?g.index.count:g.attributes.position.count)/3;}});
  const box=new THREE.Box3().setFromObject(mesh.group);
  return {triangles,meshes,size:box.getSize(new THREE.Vector3())};
}
describe('malla procedural',()=>{
  it('Hot Hatch respeta medidas del plano y presupuesto LOD0',()=>{
    const def=vehicleById('hot-hatch');
    const s=stats(buildVehicleMesh(def));
    expect(s.triangles).toBeLessThan(40000);
    expect(s.size.z).toBeGreaterThan(def.dims.length*0.95);
    expect(s.size.z).toBeLessThan(def.dims.length*1.12);
    expect(s.size.x).toBeGreaterThan(def.dims.width*0.95);
    expect(s.size.x).toBeLessThan(def.dims.width*1.18);
    expect(s.size.y).toBeGreaterThan(def.dims.height*0.95);
    expect(s.size.y).toBeLessThan(def.dims.height*1.15);});
  it('los 6 autos se generan con ruedas independientes',()=>{
    for(const def of VEHICLES){
      const mesh=buildVehicleMesh(def);
      expect(Object.keys(mesh.wheels)).toEqual(['fl','fr','rl','rr']);
      expect(stats(mesh).triangles).toBeLessThan(40000);}});
});

describe('spec Hot Hatch',()=>{
  it('pivotes exactos y jerarquía de nodos',()=>{
    const mesh=buildVehicleMesh(vehicleById('hot-hatch'));
    expect(mesh.wheels.fl.steer.name).toBe('wheel_FL');
    expect(mesh.wheels.fl.steer.position.z).toBeCloseTo(1.2775,4);
    expect(mesh.wheels.rl.steer.position.z).toBeCloseTo(-1.2825,4);
    expect(Math.abs(mesh.wheels.fl.steer.position.x)).toBeCloseTo(0.797,3);
    expect(mesh.wheels.fl.steer.position.y).toBeCloseTo(0.33,3);
    expect(mesh.body.name).toBe('chassis_body');
    expect(mesh.group.getObjectByName('interior_kit')).toBeTruthy();});
  it('librea principal Sunagakure y alternativa tricolor',()=>{
    expect(LIVERIES.sunagakure.base).toBe('#d8c39e');
    expect(LIVERIES.tricolor.base).toBe('#f4f4f0');
    const mesh=buildVehicleMesh(vehicleById('hot-hatch'),{livery:'tricolor'});
    expect(mesh.livery.banner).toBe('VIENTO RACING');});
});
