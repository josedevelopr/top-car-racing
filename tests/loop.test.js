// El mapa se elige al importar la ruta; node --test aísla cada archivo en su proceso.
process.env.TCR_MAP='pacific-coast'
import {test} from 'node:test'
import assert from 'node:assert/strict'
const {Drive}=await import('../src/drive.js')
const route=await import('../src/route.js')
const lap=route.STAGE

test('The M01 loop closes: position and heading stay continuous across the line',()=>{
  assert.equal(route.LENGTH,lap*3+route.LINE)
  for(const d of [0,lap,lap*2]){
    assert(route.roadPoint(d-.01).distanceTo(route.roadPoint(d+.01))<.05,'gap at '+d)
    assert(Math.abs(route.heading(d+.01)-route.heading(d-.01))<.01,'heading jump at '+d)
  }
  assert(route.roadPoint(17).distanceTo(route.roadPoint(lap+17))<1e-6)
  assert(Math.abs(Math.abs(route.heading(lap)-route.heading(0))-2*Math.PI)<1e-6)
})
test('The M01 starts on a 3×4 grid behind the finish line and counts laps at it',()=>{
  const s=new Drive(()=>{})
  s.reset(0,'race')
  const cars=[...s.race.order].map(r=>r.player?{d:s.d,l:s.l}:r.car)
  for(const c of cars)assert(c.d<route.LINE,'car ahead of the line at '+c.d)
  for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++)
    assert(Math.abs(cars[i].d-cars[j].d)>=8.4||Math.abs(cars[i].l-cars[j].l)>=4.4,'overlapping slots')
  assert.equal(route.stageAt(lap),0)
  assert.equal(route.stageAt(lap+route.LINE),1)
})
test('The cruise driver completes three laps without hitting the barriers',()=>{
  const events=[],s=new Drive(n=>events.push(n))
  s.trafficEnabled=false;s.reset(0);s.autopilot=true
  for(let i=0;i<120*400&&!s.finished;i++)s.tick({throttle:0,brake:0,turn:0,hand:0})
  assert(s.finished)
  assert.equal(events.filter(e=>e==='impact').length,0)
})
test('All five race rivals finish three laps of the M01',()=>{
  const s=new Drive(()=>{})
  s.reset(0,'race')
  for(let i=0;i<120*400;i++)s.tick({throttle:i<120?1:0,brake:0,turn:0,hand:0})
  const rivals=s.race.order.filter(r=>!r.player)
  assert.equal(rivals.length,5)
  for(const r of rivals)assert.equal(Math.round(r.d),route.LENGTH,r.name)
})
