import {describe,it,expect} from 'vitest';
import {TEST_TRACK} from '../src/data/tracks/test-track.js';
import {validateTrack} from '../src/data/schemas.js';
import {Track} from '../src/tracks/Track.js';
import {clampToTrack} from '../src/physics/Collision.js';
import {vehicleById} from '../src/data/vehicles/index.js';
describe('pista',()=>{
  const track=new Track(TEST_TRACK);
  it('valida y hornea con longitud razonable',()=>{
    expect(validateTrack(TEST_TRACK)).toEqual([]);
    expect(track.length).toBeGreaterThan(500);
    expect(track.samples.length).toBeGreaterThan(400);
    expect(track.gates).toHaveLength(4);});
  it('proyecta el centro con d~0 y detecta fuera de pista',()=>{
    const p=track.pointAt(100,0);
    const proj=track.project(p.x,p.z);
    expect(Math.abs(proj.d)).toBeLessThan(1.5);expect(proj.offTrack).toBe(false);
    const out=track.pointAt(100,30);
    expect(track.project(out.x,out.z).offTrack).toBe(true);});
  it('parrilla de 6 posiciones dentro de la pista',()=>{
    for(let i=0;i<6;i++){const slot=track.gridSlot(i);
      expect(Math.abs(slot.d)).toBeLessThan(track.def.width/2);}});
  it('clampToTrack devuelve el auto al asfalto',()=>{
    const def=vehicleById('hot-hatch');
    const out=track.pointAt(100,30);
    const state={x:out.x,z:out.z,vf:20,vl:0};
    const proj=track.project(state.x,state.z);
    expect(clampToTrack(state,track,def,proj)).toBe(true);
    expect(track.project(state.x,state.z).offTrack).toBe(false);});
});
