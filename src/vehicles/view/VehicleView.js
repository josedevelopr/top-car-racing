import {damp} from '../../core/math.js';
/** Sincroniza CarState -> malla: posición, dirección, giro de ruedas y balanceo. */
export class VehicleView{
  constructor(mesh,def){this.mesh=mesh;this.def=def;this.wheelAngle=0;this.roll=0;this.pitch=0;}
  sync(state,dt){
    const {group,body,wheels}=this.mesh;
    group.position.set(state.x,0,state.z);
    group.rotation.y=state.heading;
    this.wheelAngle+=state.vf/this.def.dims.tireDiameter*2*dt;
    for(const key of ['fl','fr'])wheels[key].steer.rotation.y=state.steerAngle;
    for(const wheel of Object.values(wheels))wheel.spin.rotation.x=this.wheelAngle;
    this.roll=damp(this.roll,-state.vl*0.012-state.steerAngle*Math.abs(state.vf)*0.0012,8,dt);
    this.pitch=damp(this.pitch,state.drift*0.02,8,dt);
    body.rotation.z=this.roll;body.rotation.x=this.pitch;
  }
}
