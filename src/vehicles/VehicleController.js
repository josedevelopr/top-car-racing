import {clamp,forwardOf,leftOf} from '../core/math.js';
/**
 * Controlador arcade 2D (GDD §6): velocidad longitudinal vf y lateral
 * vl en el marco del auto, agarre que mata vl, derrape con freno de
 * mano, nitro con tanque y recarga. Sin three, sin reloj, sin azar:
 * corre igual en Node (tests/IA) y en el navegador.
 */
export class VehicleController{
  constructor(def,params){this.def=def;this.params=params;}
  createState(id,pose={x:0,z:0,heading:0}){
    return {id,x:pose.x,z:pose.z,heading:pose.heading,vf:0,vl:0,
      steerAngle:0,drift:0,nitro:this.params.nitroCapacity,shield:0,
      s:pose.s??0,d:pose.d??0,lap:1,checkpoint:0,finished:false};
  }
  step(state,input,env,dt){
    const p=this.params;
    const gripScale=env?.gripScale??1,dragScale=env?.dragScale??1;
    const speedNorm=clamp(Math.abs(state.vf)/p.maxSpeed,0,1);
    const steerAuthority=1-0.55*speedNorm;
    state.steerAngle=input.steer*0.55*steerAuthority;
    const drifting=input.handbrake&&Math.abs(state.vf)>6;
    state.drift=clamp(state.drift+(drifting?dt*3:-dt*2),0,1);
    const yaw=input.steer*p.yawRate*steerAuthority
      *clamp(state.vf/7,-1,1)*(drifting?p.driftYawBoost:1);
    state.heading+=yaw*dt;
    const nitroOn=input.nitro&&state.nitro>0&&input.throttle>0;
    if(nitroOn)state.nitro=Math.max(0,state.nitro-dt);
    else state.nitro=Math.min(p.nitroCapacity,state.nitro+p.nitroRegen*dt);
    const topSpeed=p.maxSpeed+(nitroOn?p.nitroBoost:0);
    if(input.throttle>0){
      const falloff=clamp(1-state.vf/topSpeed,0,1);
      state.vf+=p.acceleration*(0.35+0.65*falloff)*input.throttle*dt;
    }
    if(input.brake>0){
      if(state.vf>0.5)state.vf-=p.brake*input.brake*dt;
      else state.vf=Math.max(-p.maxReverse,state.vf-p.acceleration*0.55*dt);
    }
    if(input.handbrake)state.vf-=state.vf*0.55*dt;
    state.vf-=state.vf*0.012*dragScale*dt*10;
    if(!input.throttle&&!input.brake)state.vf-=state.vf*0.35*dt;
    const grip=(drifting?p.driftGrip:p.grip)*gripScale;
    state.vl*=Math.exp(-grip*dt);
    state.vl+=-yaw*state.vf*dt*(drifting?0.55:0.18);
    const f=forwardOf(state.heading),l=leftOf(state.heading);
    state.x+=(f.x*state.vf+l.x*state.vl)*dt;
    state.z+=(f.z*state.vf+l.z*state.vl)*dt;
    if(state.shield>0)state.shield=Math.max(0,state.shield-dt);
    return {nitroOn,drifting};
  }
}
