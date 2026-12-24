// Los rombos pintados en Pacific Coast son potenciadores de verdad.
// El mapa se elige al importar la ruta; node --test aísla cada archivo.
process.env.TCR_MAP='pacific-coast'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const {Drive}=await import('../src/drive.js')
const {pickups}=await import('../src/hazards.js')
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const HZ=120

test('Pacific Coast pickups are connected and nitro starts charged',()=>{
  assert.equal(pickups.length,5)
  assert.equal(pickups.filter(p=>p.kind==='nitro').length,3)
  assert.equal(pickups.filter(p=>p.kind==='shield').length,1)
  assert.equal(pickups.filter(p=>p.kind==='recovery').length,1)
  const s=new Drive(()=>{})
  s.trafficEnabled=false;s.reset(0)
  assert.equal(s.nitro,1,'no starting charge')
  const p=pickups.find(p=>p.kind==='nitro')
  s.d=p.s-10;s.l=p.l;s.vel=25;s.started=true;s.nitro=0
  for(let i=0;i<HZ*2&&!s.nitro;i++)
    s.tick({throttle:.5,brake:0,turn:clamp((p.l-s.l)*.4-s.lat*.1,-1,1),hand:0})
  assert.equal(s.nitro,1,'painted pickup not collected at s='+Math.round(p.s))
})
