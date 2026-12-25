import {climate} from './climate.js'
import {stepCoat} from './patina.js'
import {RailHistory} from './rails.js'
import {resetRide} from './ride.js'
import {newCasing} from './casing.js'
import {lineup} from './motor.js'
import {clamp,stageAt,STAGE,LENGTH,LINE,roadOf} from './route.js'
import {steerRoute} from './branch.js'
import {resetHazards,stepHazards} from './hazards.js'
import {setup,resetChassis,setRatio,stepChassis,suspension} from './chassis.js'
import {barrierContact,vehicleContact,mechanicalDamage,WRECK_DELTA_V} from './contact.js'
import {resetTraffic,updateTraffic,cruiseControls} from './traffic.js'
import {scoreRace,gridPosition,raceGrid} from './race.js'

const {abs,ceil,cos,exp,max,min,sin}=Math
export const TICK=1/120
const emptyInput={throttle:0,brake:0,turn:0,hand:0}

// Reserve extra solver steps only when fast-moving hulls could touch.
// Even a head-on encounter then advances about 20 cm per contact test.
function subdivisions(s,dt){
  let speed=0
  for(const other of s.nearby){
    if(abs(other.d-s.d)>7.1)break
    if(abs(other.l-s.l)>2.43+abs(sin(s.yaw))*2.3+abs(sin(other.yaw))*2.3)continue
    speed=max(speed,abs(s.vel-other.sign*other.speed)+abs(s.lat)+abs(other.sideVel))
  }
  if(abs(s.l)>1.6)speed=max(speed,abs(s.lat)+abs(s.rot)*2.4)
  return clamp(ceil(speed*dt/.202),1,8)
}

export class Drive {
  constructor(event=()=>{}){
    this.event=event
    this.hitHistory=new Map()
    this.assist='tour'
    this.difficulty=0
    this.manual=false
    this.trafficEnabled=true
    this.wetness=1
    this.weather=null
    this.rain=0
    // Optional CPU sampler shared with the wheel spray and sound. Takes
    // (lateral metres, distance metres), returns a 0..1 standing water mask.
    this.sampleWater=null
    this.carId=0
    this.mode='drive'
    this.reset()
  }
  select(i){
    const changed=i!==this.carId
    if(changed&&this.competing&&this.started&&!this.finished)return
    if(changed&&!this.racing){
      // A replacement body keeps the road position and wheel motion.
      this.bodyWear=this.alignment=this.damage=this.hitTimer=this.scrape=this.grinding=0
      this.engineDamage=0
      this.tyreDamage=[0,0,0,0]
      this.hitHistory.clear()
      this.wrecked=false
      this.wreckTime=0
      this.incident=null
      this.contact=null
    }
    this.carId=i
    if(this.competing&&this.race)this.race.player.carId=i
    if(changed)resetRide(this)
    this.gear=1
    this.shift=0
    this.rpm=clamp(this.setRatio(true),955,this.maxRPM)
  }
  reset(distance=0,mode=this.mode){
    if(mode!=='pair')this.pair=null
    const d=mode==='race'?gridPosition(raceGrid.length).d:clamp(distance,0,LENGTH)
    this.hitHistory.clear()
    this.rails=new RailHistory()
    Object.assign(this,{mode,d,l:1.38,alt:0,time:0,idle:0,penalty:0,runTime:0,peak:0,
      started:false,finished:false,recovery:0,sector:stageAt(d),entry:d,passes:0,
      sectorTimes:[],sectorPeaks:[],legPeak:0,lastGate:0,autopilot:false,valid:mode==='race'||d===0,prevHeading:roadOf(this).heading(d)})
    if(this.weather!=null)climate(this,this.weather,d)
    resetChassis(this)
    resetHazards(this)
    resetTraffic(this,d)
    this.select(this.carId)
    this.updateTraffic(0)
  }
  get car(){return lineup[this.carId]}
  get maxRPM(){return setup[this.carId].redline}
  get kmh(){return abs(this.vel)*3.6}
  get timing(){return this.runTime+this.penalty}
  get racing(){return this.mode==='trial'}
  get competing(){return this.mode==='race'}
  recover(){
    if(this.finished||this.recovery>0)return
    this.hitHistory.clear()
    this.pair?.resetCar()
    const forced=this.wrecked
    // Con kit de recuperación guardado, reparar por elección no espera ni
    // penaliza: el ítem se consume. Tras un siniestro no se gasta.
    const kit=!forced&&this.repairCharges>0
    if(kit){
      // El kit repara en movimiento: limpia el daño sin teletransportar
      // ni detener el auto, y sin penalización.
      this.repairCharges--
      this.damage=0;this.bodyWear=0;this.alignment=0;this.engineDamage=0
      this.tyreDamage=[0,0,0,0];this.incident=null;this.hitTimer=0
      this.scrape=0;this.grinding=0
      // Las llantas también: carcasa nueva en cada esquina (presión,
      // reventón, deshilachado) sin perder la geometría de la rueda.
      if(this.ride){
        for(const w of this.ride.wheels)Object.assign(w,newCasing())
        this.ride.burstMask=0
      }
      this.event('recover',{penalty:0,kit:true})
      return
    }
    const penalty=this.racing&&this.started&&!forced?5:0
    this.penalty+=penalty
    // Search backwards, never skip metres of the timed course. Stay in
    // the forward lane and clear both wrecks and following traffic.
    const l=this.pair?.host?-1.786:1.786
    let d=this.d
    for(let i=0;i<21;i++){
      const occupied=this.nearby.some(t=>{
        if(!t.active||abs(t.l-l)>2.57)return false
        const gap=(d-t.d)*t.sign
        if(t.wrecked)return abs(gap)<18
        return gap> -6.2&&gap<7.4+max(0,t.speed)*1.31
      })
      if(!occupied||d<=0)break
      d=max(0,d-2.65)
    }
    this.d=d
    this.l=l
    if(this.weather!=null)climate(this,this.weather,d)
    resetChassis(this)
    // Recuperarse por elección no es un atajo: el auto vuelve detenido y
    // sin control 2 segundos, así que usarlo para evitar un derrape o
    // ganar tiempo sale más caro que seguir conduciendo. Si la reparación
    // la obliga el juego tras un choque grave, no hay espera extra: ya se
    // pagó el tiempo del siniestro.
    this.vel=0
    this.recovery=forced?0:2
    this.rpm=clamp(this.setRatio(true),955,this.maxRPM)
    this.prevHeading=roadOf(this).heading(d)
    this.passing=null
    this.nextPlan=0
    this.cruiseLane=l
    this.updateTraffic(0)
    this.event('recover',{penalty})
  }
  toggleCruise(){
    if(this.racing||this.competing||this.finished||this.wrecked)return false
    this.autopilot=!this.autopilot
    this.passing=null
    this.nextPlan=0
    this.cruiseLane=this.l
    if(this.autopilot)this.valid=false
    this.event('pilot',this.autopilot)
    return this.autopilot
  }
  paddle(direction){
    if(!this.manual||this.wrecked||this.finished||this.gear<0||!this.started)return false
    if(this.autopilot)this.toggleCruise()
    if(this.request||Math.abs(direction)!==1)return false
    this.request=direction
    return true
  }
  setRatio(snap=false){return setRatio(this,snap)}
  pace(dt=TICK){return cruiseControls(this,dt)}
  updateTraffic(dt){updateTraffic(this,dt)}

  // The event's point and normal use each car's own frame, +X right, +Y up,
  // +Z rear. Normal points from body to contact. Speed is signed forward
  // speed before the impulse, closing is relative normal speed, deltaV and
  // otherDeltaV are impulse magnitudes divided by each mass, all in m/s.
  // energyJ is the kinetic energy lost by the pair, including rotation.
  // normalImpulse and tangentImpulse are in N·s. The signed tangent and
  // pre-contact slipSpeed (m/s) use local [-normal.z, 0, normal.x].
  // force is normalized for audio. "critical" fires once at deltaV >= 15 m/s.
  // side is ±1 for panning. A traffic hit has traffic=true, other references
  // the traffic body, and otherPoint/otherNormal use that body's local frame.
  // scrape marks tangential rubs, and penalty is the time actually added in
  // seconds. A critical hit includes the subsequent repair in its 8 s charge.
  notifyContact(data){
    // Keep distinct cooldowns for a vehicle and the adjacent rail. When
    // squeezed between them, alternating contact callbacks must not keep
    // retriggering sparks, impact audio and time penalties every substep.
    const key=data.other??data.side
    const last=this.hitHistory.get(key)
    if(this.hitTimer>0&&!data.critical&&last&&last.until>this.time&&
       data.deltaV<max(1.3,last.deltaV*1.6))return
    for(const [target,hit] of this.hitHistory)if(hit.until<=this.time)this.hitHistory.delete(target)
    const wasWrecked=this.wrecked
    if(data.critical){
      if(this.autopilot)this.toggleCruise()
      this.wrecked=true
      this.wreckTime=0
      this.shift=0
      this.driveLoad=0
      this.throttle=0
    }
    this.contact=data
    if(!wasWrecked)this.pair?.rail?.(data,this.time)
    this.hitTimer=data.traffic ? .42:.364
    this.hitHistory.set(key,{until:this.time+this.hitTimer,deltaV:data.deltaV})
    this.damage=max(this.damage,data.force)
    // Keep wear separate from the short camera shake. A blow near the
    // steering axle can introduce a slight pull, capped at 5% of input.
    const severity=clamp((data.deltaV-1.65)/17.8,0,.65)
    this.bodyWear+=(1-this.bodyWear)*severity
    if(data.point[2]<-.48&&abs(data.point[0])>.48){
      this.alignment=clamp(this.alignment+data.side*severity*.071,-.05,.05)
    }
    const penalize=!wasWrecked&&this.racing&&this.started&&data.deltaV>=1
    data.penalty=penalize?(data.critical?8:data.traffic?3:1):0
    this.penalty+=data.penalty
    this.event('impact',data)
  }
  // Compatibility entry point for diagnostics that inject a synthetic hit.
  // Physical contacts use the hull solver, which applies both impulses first.
  impact(force,side,traffic=false){
    const deltaV=max(0,force)
    const point=[side*this.car.edge,.549,0]
    mechanicalDamage(this,this.carId,point,deltaV)
    this.notifyContact({
      force:clamp(.065+deltaV/12.3,.065,1),side,traffic,
      point,normal:[side,0,0],energyJ:.5*this.car.weight*deltaV**2,
      normalImpulse:this.car.weight*deltaV,tangentImpulse:0,slipSpeed:0,
      speed:this.vel,deltaV,other:null,otherPoint:null,otherNormal:null,
      otherDeltaV:0,scrape:false,closing:deltaV,critical:deltaV>=WRECK_DELTA_V&&!this.wrecked
    })
  }
  tick(control=emptyInput,dt=TICK){
    if(this.finished||dt<=0||!Number.isFinite(dt))return
    if(dt>TICK+1e-10){
      const count=ceil(dt/TICK-1e-10)
      for(let i=0;i<count&&!this.finished;i++)this.tick(control,dt/count)
      return
    }
    const active=control.throttle||control.brake||control.hand||abs(control.turn)>.12
    if(this.competing){
      this.autopilot=false
      if(!this.started&&!(control.throttle>.01)){
        this.time+=dt
        this.idle+=dt
        stepCoat(this,dt)
        return
      }
    }
    if(active&&this.autopilot)this.toggleCruise()
    if(this.autopilot)control=this.pace(dt)
    if(this.recovery>0){
      this.recovery=max(0,this.recovery-dt)
      control={throttle:0,brake:0,hand:1,turn:0}
    }
    if(!this.started&&(control.throttle>.01||this.vel>.21)){
      this.started=true
      this.event('start')
    }
    this.time+=dt
    if(this.started)this.runTime+=dt
    this.idle=active?0:this.idle+dt
    this.hitTimer=max(0,this.hitTimer-dt)
    this.damage*=exp(-dt*5.7)
    this.scrape*=exp(-dt*9.71)
    this.grinding=clamp(this.grinding+(this.scrape>.33?1.31:-2.42)*dt,0,1)
    if(this.wrecked)this.wreckTime+=dt
    const count=subdivisions(this,dt)
    const h=dt/count
    for(let i=0;i<count;i++){
      const before=this.d
      stepChassis(this,control,h)
      steerRoute(this)
      stepHazards(this,control,h)
      this.updateTraffic(h)
      for(const other of this.nearby){
        if(abs(other.d-this.d)>5.49)break
        // Un rival que ya terminó sigue siendo sólido mientras está en pista.
        if(other.active!==false&&(!other.remote||this.pair?.solid))vehicleContact(this,other)
      }
      barrierContact(this)
      this.lat=this.vel*sin(this.yaw)+this.sideVel*cos(this.yaw)
      suspension(this,h)
      if(this.competing){
        scoreRace(this,before,h)
        if(this.race.player.finishTime!=null)break
      }
    }
    if(this.weather!=null)climate(this,this.weather,this.d)
    stepCoat(this,dt)
    this.peak=max(this.peak,this.kmh)
    this.legPeak=max(this.legPeak,this.kmh)
    this.prevHeading=roadOf(this).heading(this.d)
    if(!this.wrecked&&this.d>=min(LENGTH,(this.sector+1)*STAGE+LINE)){
      const split=this.timing-this.lastGate
      this.sectorTimes.push(split)
      this.sectorPeaks.push(this.legPeak)
      this.legPeak=0
      this.lastGate=this.timing
      this.sector++
      if(this.d>=LENGTH){
        this.finished=true
        this.autopilot=false
        this.vel=this.lat=this.sideVel=this.rot=0
        this.throttle=0
        this.brake=this.brakeLight=1
        this.rpm=985
        this.gear=1
        this.event('finish')
      }else this.event('split',split)
    }
  }
}
