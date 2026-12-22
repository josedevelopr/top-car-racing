import {describe,it,expect} from 'vitest';
import {VEHICLES,vehicleById} from '../src/data/vehicles/index.js';
import {validateVehicle} from '../src/data/schemas.js';
import {deriveParams} from '../src/vehicles/deriveParams.js';
import {VehicleController} from '../src/vehicles/VehicleController.js';
import {neutralInput} from '../src/input/InputManager.js';
const env={gripScale:1,dragScale:1};
function drive(input,seconds,def=vehicleById('hot-hatch')){
  const c=new VehicleController(def,deriveParams(def));
  const s=c.createState('p');
  for(let t=0;t<seconds;t+=1/120)c.step(s,input,env,1/120);
  return {s,p:c.params};
}
describe('vehículos',()=>{
  it('los 6 autos de la flota validan',()=>{
    for(const v of VEHICLES)expect(validateVehicle(v)).toEqual([]);});
  it('acelera monótono y respeta velocidad punta',()=>{
    const {s,p}=drive({...neutralInput(),throttle:1},20);
    expect(s.vf).toBeGreaterThan(p.maxSpeed*0.85);
    expect(s.vf).toBeLessThanOrEqual(p.maxSpeed+0.5);});
  it('frena y retrocede con límite',()=>{
    const {s,p}=drive({...neutralInput(),brake:1},6);
    expect(s.vf).toBeGreaterThanOrEqual(-p.maxReverse-0.01);
    expect(s.vf).toBeLessThan(-5);});
  it('giro simétrico izquierda/derecha',()=>{
    const left=drive({...neutralInput(),throttle:1,steer:1},4).s;
    const right=drive({...neutralInput(),throttle:1,steer:-1},4).s;
    expect(left.heading).toBeCloseTo(-right.heading,5);
    expect(left.x).toBeCloseTo(-right.x,4);});
  it('nitro consume tanque y sube la punta',()=>{
    const normal=drive({...neutralInput(),throttle:1},8).s;
    const nitro=drive({...neutralInput(),throttle:1,nitro:true},8).s;
    expect(nitro.z).toBeGreaterThan(normal.z);
    expect(nitro.nitro).toBeLessThan(deriveParams(vehicleById('hot-hatch')).nitroCapacity);});
  it('derrape genera velocidad lateral',()=>{
    const c=new VehicleController(vehicleById('hot-hatch'),
      deriveParams(vehicleById('hot-hatch')));
    const s=c.createState('p');s.vf=25;
    const input={...neutralInput(),throttle:1,steer:1,handbrake:true};
    for(let i=0;i<60;i++)c.step(s,input,env,1/120);
    expect(s.drift).toBeGreaterThan(0.5);expect(Math.abs(s.vl)).toBeGreaterThan(0.5);});
});
