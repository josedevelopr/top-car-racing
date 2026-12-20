/**
 * Harness headless: acelera el Hot Hatch en línea recta 12 s y reporta.
 * Crece a 6 IA x 3 vueltas cuando exista AIController (arquitectura §13).
 */
import {vehicleById} from '../src/data/vehicles/index.js';
import {deriveParams} from '../src/vehicles/deriveParams.js';
import {VehicleController} from '../src/vehicles/VehicleController.js';
import {neutralInput} from '../src/input/InputManager.js';
const def=vehicleById('hot-hatch');
const controller=new VehicleController(def,deriveParams(def));
const state=controller.createState('player');
const input={...neutralInput(),throttle:1};
for(let t=0;t<12;t+=1/120)controller.step(state,input,{gripScale:1,dragScale:1},1/120);
console.log(JSON.stringify({car:def.id,seconds:12,
  topSpeedKmh:Math.round(state.vf*3.6),distanceM:Math.round(state.z)},null,2));
