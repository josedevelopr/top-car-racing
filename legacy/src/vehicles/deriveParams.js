import {lerp} from '../core/math.js';
/**
 * Tiers 1-5 -> parámetros físicos (semilla para Gate G1; se ajustan
 * conduciendo, no en papel). Velocidad de referencia del GDD: ~55 m/s.
 */
const tier=(t,min,max)=>lerp(min,max,((t??3)-1)/4);
const MASS={Muscle:1.15,Compact:1,Rally:1,Sport:0.92};
export function deriveParams(def){
  const t=def.tiers;
  return {
    maxSpeed:tier(t.maxSpeed,40,58),
    acceleration:tier(t.acceleration,10,17),
    brake:tier(t.braking,15,24),
    maxReverse:10,
    yawRate:tier(t.handling,1.05,1.85),
    grip:tier(t.grip,3.2,7.5),
    driftGrip:tier(t.driftControl,0.8,2.2),
    driftYawBoost:tier(t.driftControl,1.25,1.7),
    nitroBoost:9,
    nitroCapacity:tier(t.nitroCapacity,2.2,4.6),
    nitroRegen:0.22,
    mass:MASS[def.carClass]??1,
    wheelRadius:def.dims.tireDiameter/2,
    wheelbase:def.dims.wheelbase,
  };
}
