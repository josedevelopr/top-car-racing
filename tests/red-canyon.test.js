// El mapa se elige al importar la ruta; node --test aísla cada archivo en su proceso.
process.env.TCR_MAP='red-canyon'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
const {Drive}=await import('../src/drive.js')
const route=await import('../src/route.js')
const {SHIELD,rocks,pickups}=await import('../src/hazards.js')
const lap=route.STAGE,fork=route.forkRoad
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const HZ=120

// Conduce con el piloto automático, corrigiendo el volante para meterse al túnel.
function throughTunnel(s){
  s.autopilot=true
  const control={...s.pace(1/HZ)}
  s.autopilot=false
  const u=s.d%lap
  if(u>fork.split-110&&u<fork.noseOut+9){
    const mouth=u>fork.split-20?Math.abs(fork.offset(u+16)):0
    const lane=fork.side*Math.min(Math.max(4.6,mouth),route.mainRoad.walls(s.d,fork.side)-2.4)
    control.turn=clamp((lane-s.l)*.466-s.lat*.108,-.96,.96)
  }
  s.tick(control)
}
const where=s=>route.roadOf(s).roadPoint(s.d,s.l,0,new Vector3())

test('Red Canyon closes its lap and its two routes meet at the same height',()=>{
  assert.equal(route.LENGTH,lap*3+route.LINE)
  for(const d of [0,lap,lap*2])
    assert(route.roadPoint(d-.01).distanceTo(route.roadPoint(d+.01))<.05,'gap at '+d)
  assert(fork,'no tunnel route')
  assert(fork.split<fork.noseOut&&fork.noseOut<fork.noseIn&&fork.noseIn<fork.merge)
  for(const u of [fork.split,fork.noseOut,fork.noseIn,fork.merge]){
    const main=route.altitude(u)+route.bank(u)*fork.offset(u)
    assert(Math.abs(fork.roadPoint(u).y-main)<.06,'step between routes at '+u)
  }
  assert(fork.shade(fork.split+fork.back((fork.tunnel.from+fork.tunnel.to)/2))>.99,'tunnel is not dark')
  assert.equal(fork.shade(fork.split),0)
})

test('The cruise driver completes three laps on the dirt route and collects its power-ups',()=>{
  const events=[],s=new Drive((name,data)=>events.push([name,data]))
  s.trafficEnabled=false;s.reset(0);s.autopilot=true
  for(let i=0;i<HZ*600&&!s.finished;i++){
    s.tick({throttle:0,brake:0,turn:0,hand:0})
    assert.equal(s.alt,0)
  }
  assert(s.finished,'did not finish: '+s.d.toFixed(0))
  assert(!events.some(e=>e[0]==='impact'),'hit a barrier')
  assert(events.some(e=>e[0]==='pickup'&&e[1]==='nitro'))
})

test('Steering into the mine mouth takes the tunnel three times without jumping',()=>{
  const events=[],s=new Drive(name=>events.push(name))
  s.trafficEnabled=false;s.reset(0)
  let prev=where(s),switches=0,was=0,step=0,rise=0,onTunnel=0
  for(let i=0;i<HZ*600&&!s.finished;i++){
    throughTunnel(s)
    const p=where(s)
    step=Math.max(step,Math.hypot(p.x-prev.x,p.z-prev.z))
    rise=Math.max(rise,Math.abs(p.y-prev.y))
    prev=p
    if(s.alt!==was){switches++;was=s.alt}
    onTunnel+=s.alt
    const side=Math.sign(s.l)||1
    assert(Math.abs(s.l)<=route.roadOf(s).walls(s.d,side)+.3,'outside the walls at '+s.d.toFixed(0))
  }
  assert(s.finished,'did not finish: '+s.d.toFixed(0))
  assert.equal(switches,6)
  assert(onTunnel>HZ*60,'barely used the tunnel route')
  assert(step<.6,'position jump of '+step.toFixed(2)+' m')
  assert(rise<.12,'height jump of '+rise.toFixed(2)+' m')
  assert(!events.includes('impact'),'hit a barrier')
})

test('Five rivals finish the canyon race and use both routes',()=>{
  const s=new Drive(()=>{})
  s.reset(0,'race')
  const used=new Set()
  for(let i=0;i<HZ*420;i++){
    s.tick({throttle:i<HZ?1:0,brake:0,turn:0,hand:0})
    for(const t of s.traffic){
      const u=t.d%lap
      if(u>900&&u<905)used.add(t.alt)
    }
  }
  for(const r of s.race.order)if(!r.player){
    assert(r.finishTime,r.name+' stuck at '+Math.round(r.d))
    assert.equal(r.car.repairs,0,r.name+' was destroyed')
  }
  assert.deepEqual([...used].sort(),[0,1])
})

test('A rock slows an unshielded car and the shield blocks it',()=>{
  const rock=rocks[0]
  const run=shield=>{
    const events=[],s=new Drive((name,data)=>events.push([name,data]))
    s.trafficEnabled=false;s.reset(0)
    s.d=rock.s-12;s.l=rock.l;s.vel=30;s.shield=shield
    for(let i=0;i<HZ;i++)s.tick({throttle:.5,brake:0,turn:0,hand:0})
    return events.find(e=>e[0]==='rock')?.[1]
  }
  assert.equal(run(0)?.blocked,false)
  assert.equal(run(SHIELD)?.blocked,true)
})

test('Nitro starts charged, pushes while coasting and the shortcut refills it',()=>{
  const events=[],s=new Drive((name,data)=>events.push([name,data]))
  s.trafficEnabled=false;s.reset(0)
  assert.equal(s.nitro,1,'no starting charge')
  s.d=100;s.vel=140/3.6;s.started=true
  const before=s.kmh
  s.tick({throttle:0,brake:0,turn:0,hand:0,boost:1})
  assert(s.boost>0&&s.nitro===0,'nitro did not fire')
  for(let i=0;i<HZ*2;i++)s.tick({throttle:0,brake:0,turn:0,hand:0})
  assert(s.kmh>before,'coasting nitro did not push: '+before.toFixed(0)+' -> '+s.kmh.toFixed(0))
  // El atajo repone su propio nitro a la salida del túnel.
  const forkPickup=pickups.find(p=>p.alt)
  assert(forkPickup,'no pickup on the shortcut')
  s.reset(0);s.d=forkPickup.s-8;s.l=forkPickup.l;s.alt=1;s.vel=25;s.started=true;s.nitro=0
  for(let i=0;i<HZ*2&&!s.nitro;i++)s.tick({throttle:.5,brake:0,turn:0,hand:0})
  assert.equal(s.nitro,1,'shortcut pickup not collected')
  // Y el de la Ruta A no se recoge a través de la pared desde el atajo.
  const mainPickup=pickups.find(p=>!p.alt&&p.kind==='nitro')
  s.reset(0);s.d=mainPickup.s-8;s.l=mainPickup.l;s.alt=1;s.vel=25;s.started=true;s.nitro=0
  for(let i=0;i<HZ*2;i++)s.tick({throttle:.5,brake:0,turn:0,hand:0})
  assert.equal(s.nitro,0,'main-route pickup collected from the shortcut')
})

test('The chase camera does not jump when the car takes or leaves the shortcut',()=>{
  const s=new Drive(()=>{})
  s.trafficEnabled=false;s.reset(0)
  let prev=null,worst=0,switches=0,was=0
  for(let i=0;i<HZ*240&&s.d<1500;i++){
    throughTunnel(s)
    const road=route.roadOf(s),a=road.heading(s.d)
    const lead=road.heading(s.d+12+route.smooth(2,70,Math.abs(s.vel))*8)-a
    // Posición y mirada de la cámara de persecución, como en chase-camera.js.
    const rot=a+s.camYaw*.42+(s.camOffset||0)+.196*(lead+(s.camLead||0))
    if(prev!==null&&s.alt!==was){worst=Math.max(worst,Math.abs(rot-prev));switches++}
    was=s.alt;prev=rot
  }
  assert.equal(switches,2)
  assert(worst<.015,'camera jump of '+(worst*57.3).toFixed(2)+' degrees at the fork')
})

test('The 3×4 grid holds twelve cars on the asphalt without overlap',async()=>{
  const {gridPosition}=await import('../src/race.js')
  const {half}=await import('../src/circuit/frame.js')
  const slots=Array.from({length:12},(_,i)=>gridPosition(i))
  for(const [i,a] of slots.entries()){
    assert(a.d>0&&a.d<route.LINE,'slot '+i+' is not behind the line: '+a.d)
    assert(Math.abs(a.l)+1.05<half(a.d),'slot '+i+' is off the asphalt: '+a.l)
    // Un auto ocupa unos 4,7 × 2,1 m.
    for(const b of slots.slice(i+1))
      assert(Math.abs(a.d-b.d)>=5||Math.abs(a.l-b.l)>=2.4,'two cars share a slot near '+a.d+', '+a.l)
  }
})

test('Cars on different routes still collide where the fork converges',async()=>{
  const {vehicleContact}=await import('../src/contact.js')
  const events=[],s=new Drive(k=>events.push(k))
  s.trafficEnabled=false;s.select(0);s.reset(0,'race');s.tick({throttle:.1})
  // Jugador saliendo del atajo y rival en la principal, solapados en el mundo.
  Object.assign(s,{d:fork.merge-6,l:1.2,vel:30,alt:1})
  const t=s.traffic[0]
  Object.assign(t,{d:fork.merge-3,l:1.2,speed:20,alt:0})
  const p=route.roadOf(s).roadPoint(s.d,s.l),q=route.roadOf(t).roadPoint(t.d,t.l)
  assert(Math.hypot(p.x-q.x,p.z-q.z)<4.5,'cars are not actually overlapping')
  vehicleContact(s,t)
  assert(s.contact?.traffic,'no contact across the converging routes')
  assert(events.includes('impact'))
  // Separados por la roca a mitad del ramal, el mismo d/l no debe chocar.
  const s2=new Drive(()=>{})
  s2.trafficEnabled=false;s2.select(0);s2.reset(0,'race');s2.tick({throttle:.1})
  Object.assign(s2,{d:fork.split+400,l:0,vel:30,alt:1})
  const t2=s2.traffic[0]
  Object.assign(t2,{d:fork.split+402,l:0,speed:20,alt:0})
  vehicleContact(s2,t2)
  assert(!s2.contact,'phantom contact through the rock')
})

test('recovery kit pickup grants a charge that repairs without waiting',()=>{
  const s=new Drive(()=>{})
  s.trafficEnabled=false;s.select(0);s.reset(0,'race')
  const kit=pickups.find(p=>p.kind==='recovery')
  assert(kit,'no recovery pickup on the map')
  s.tick({throttle:.1})
  Object.assign(s,{d:kit.s-1,l:kit.l,vel:20})
  for(let i=0;i<30&&!s.repairCharges;i++)s.tick({throttle:.5})
  assert.equal(s.repairCharges,1)
  const velBefore=s.vel,dBefore=s.d
  s.damage=.6
  Object.assign(s.ride.wheels[0],{burst:true,pressure:0,shred:.8,fold:.05,leak:1})
  s.ride.burstMask=1
  s.recover()
  assert.equal(s.repairCharges,0,'kit not consumed')
  assert.equal(s.recovery,0,'kit repair still waited')
  assert.equal(s.vel,velBefore,'kit repair stopped the car')
  assert.equal(s.d,dBefore,'kit repair teleported the car')
  assert.equal(s.damage,0,'kit did not repair')
  assert(s.ride.wheels.every(w=>!w.burst&&w.pressure===1&&!w.shred),'kit left tyres burst or flat')
  assert.equal(s.ride.burstMask,0)
})
