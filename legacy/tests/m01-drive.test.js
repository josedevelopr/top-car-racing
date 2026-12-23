import {describe,it,expect} from 'vitest';
import {driveLap} from '../tools/pilot.js';
import {VEHICLES} from '../src/data/vehicles/index.js';
/** El M01 se completa conduciendo por la Ruta A y por la B, sin atascos ni salirse. */
describe('M01 conducible de punta a punta',()=>{
  for(const route of ['a','b'])
    it(`Hot Hatch completa una vuelta por la Ruta ${route.toUpperCase()}`,()=>{
      const r=driveLap('pacific-coast',route,'hot-hatch');
      expect(r.stuckAt).toBeNull();expect(r.completed).toBe(true);
      expect(r.secondsOffAsphalt).toBeLessThan(2);
      expect(r.lapTime).toBeGreaterThan(60);expect(r.lapTime).toBeLessThan(120);},20000);
  it('la Ruta B es más rápida que la A (atajo costero)',()=>{
    expect(driveLap('pacific-coast','b').lapTime).toBeLessThan(driveLap('pacific-coast','a').lapTime);},20000);
  it('toda la flota completa la Ruta A',()=>{
    for(const v of VEHICLES){const r=driveLap('pacific-coast','a',v.id);
      expect(r.completed,v.id).toBe(true);expect(r.stuckAt,v.id).toBeNull();}},60000);
});
