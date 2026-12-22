import {describe,it,expect} from 'vitest';
import {clamp,wrapAngle,forwardOf} from '../src/core/math.js';
import {GameLoop} from '../src/core/GameLoop.js';
import {Prng} from '../src/core/Prng.js';
describe('core',()=>{
  it('clamp y ángulos',()=>{expect(clamp(5,0,3)).toBe(3);
    expect(wrapAngle(Math.PI*1.5)).toBeCloseTo(-Math.PI/2);
    expect(forwardOf(0)).toEqual({x:0,z:1});});
  it('loop a 120 Hz es invariante a la tasa de frame',()=>{
    const run=(fps)=>{const loop=new GameLoop({stepHz:120});let steps=0;
      for(let i=0;i<fps;i++)loop.advance(1/fps,()=>steps++);return steps;};
    expect(run(30)).toBe(120);expect(run(60)).toBe(120);expect(run(144)).toBe(120);});
  it('prng determinista',()=>{const a=new Prng(7),b=new Prng(7);
    expect([a.next(),a.next()]).toEqual([b.next(),b.next()]);});
});
