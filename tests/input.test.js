import {describe,it,expect} from 'vitest';
import {InputManager} from '../src/input/InputManager.js';
const device=(codes)=>({isDown:(...c)=>c.some((x)=>codes.has(x))});
describe('InputManager',()=>{
  it('mapea teclado a InputFrame y suaviza dirección',()=>{
    const input=new InputManager(device(new Set(['KeyW','KeyA','ShiftLeft'])));
    let frame;for(let i=0;i<30;i++)frame=input.sample(1/120);
    expect(frame.throttle).toBe(1);expect(frame.steer).toBeGreaterThan(0.9);
    expect(frame.nitro).toBe(true);});
  it('useItem es por flanco y reset exige mantener R',()=>{
    const input=new InputManager(device(new Set(['KeyE','KeyR'])));
    expect(input.sample(0.1).useItem).toBe(true);
    expect(input.sample(0.1).useItem).toBe(false);
    let fired=false;for(let i=0;i<6;i++)fired=fired||input.sample(0.1).reset;
    expect(fired).toBe(true);});
});
