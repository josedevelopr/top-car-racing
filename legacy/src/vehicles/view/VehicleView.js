import {damp} from '../../core/math.js';
/** Sincroniza CarState -> malla: posición, dirección, giro de ruedas y balanceo. */
export class VehicleView{
  constructor(mesh,def){this.mesh=mesh;this.def=def;this.wheelAngle=0;this.roll=0;this.pitch=0;}
  sync(state,dt,ground={y:0,pitch:0,roll:0}){
    const {group,body,wheels}=this.mesh;
    this.gy=this.gy===undefined?ground.y:damp(this.gy,ground.y,24,dt);
    this.gp=damp(this.gp??ground.pitch,ground.pitch,10,dt);
    this.gr=damp(this.gr??ground.roll,ground.roll,10,dt);
    group.position.set(state.x,this.gy,state.z);
    group.rotation.set(this.gp,state.heading,this.gr,'YXZ');
    this.wheelAngle+=state.vf/this.def.dims.tireDiameter*2*dt;
    for(const key of ['fl','fr'])wheels[key].steer.rotation.y=state.steerAngle;
    for(const wheel of Object.values(wheels))wheel.spin.rotation.x=this.wheelAngle;
    this.roll=damp(this.roll,-state.vl*0.012-state.steerAngle*Math.abs(state.vf)*0.0012,8,dt);
    this.pitch=damp(this.pitch,state.drift*0.02,8,dt);
    body.rotation.z=this.roll;body.rotation.x=this.pitch;
  }
}
