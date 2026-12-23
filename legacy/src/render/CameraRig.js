import * as THREE from 'three';
import {clamp,damp,forwardOf} from '../core/math.js';
/** Cámara de persecución híbrida (D-01): distancia/altura/FOV por velocidad. */
export class CameraRig{
  constructor(camera,params={}){this.camera=camera;
    this.params={distance:6.5,height:2.4,lookAhead:6,fovMin:62,fovMax:78,
      nitroFov:6,...params};
    this.pos=new THREE.Vector3(0,3,-9);}
  update(state,dt,{nitro=false,maxSpeed=50,groundY=0}={}){
    const p=this.params,f=forwardOf(state.heading);
    const target=new THREE.Vector3(
      state.x-f.x*p.distance,groundY+p.height,state.z-f.z*p.distance);
    const lambda=dt>0?5:1;
    this.pos.x=damp(this.pos.x,target.x,lambda,Math.max(dt,1/240));
    this.pos.y=damp(this.pos.y,target.y,lambda,Math.max(dt,1/240));
    this.pos.z=damp(this.pos.z,target.z,lambda,Math.max(dt,1/240));
    this.camera.position.copy(this.pos);
    this.camera.lookAt(state.x+f.x*p.lookAhead,groundY+1.1,state.z+f.z*p.lookAhead);
    const speedNorm=clamp(Math.abs(state.vf)/maxSpeed,0,1);
    const fov=p.fovMin+(p.fovMax-p.fovMin)*speedNorm+(nitro?p.nitroFov:0);
    if(Math.abs(fov-this.camera.fov)>0.05){
      this.camera.fov=damp(this.camera.fov,fov,4,Math.max(dt,1/240));
      this.camera.updateProjectionMatrix();}
  }
  snap(state,groundY=0){const p=this.params,f=forwardOf(state.heading);
    this.pos.set(state.x-f.x*p.distance,groundY+p.height,state.z-f.z*p.distance);}
}
