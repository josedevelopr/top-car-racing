import {clamp,damp} from '../core/math.js';
/**
 * Convierte dispositivos en InputFrame. Teclado en el MVP (D-05);
 * GamepadDevice se enchufa aquí sin tocar la simulación.
 */
export class InputManager{
  constructor(device){this.device=device;this.steer=0;this.prev={};this.resetHeld=0;}
  sample(dt){
    const d=this.device;
    const throttle=d.isDown('KeyW','ArrowUp')?1:0;
    const brake=d.isDown('KeyS','ArrowDown')?1:0;
    const steerTarget=(d.isDown('KeyA','ArrowLeft')?1:0)-(d.isDown('KeyD','ArrowRight')?1:0);
    this.steer=damp(this.steer,steerTarget,steerTarget===0?14:10,dt);
    const held={useItem:d.isDown('KeyE'),pause:d.isDown('Escape'),reset:d.isDown('KeyR')};
    this.resetHeld=held.reset?this.resetHeld+dt:0;
    const frame={throttle,brake,steer:clamp(this.steer,-1,1),
      handbrake:d.isDown('Space'),nitro:d.isDown('ShiftLeft','ShiftRight'),
      useItem:held.useItem&&!this.prev.useItem,
      pause:held.pause&&!this.prev.pause,
      reset:this.resetHeld>=0.5};
    if(frame.reset)this.resetHeld=0;
    this.prev=held;return frame;
  }
}
export const neutralInput=()=>({throttle:0,brake:0,steer:0,handbrake:false,
  nitro:false,useItem:false,pause:false,reset:false});
