import {EventBus} from '../core/EventBus.js';
/**
 * Estado mínimo de carrera para la base: cuenta atrás, cronómetro y
 * vueltas por cruce de meta. Ranking/checkpoints completos llegan con
 * TASK-018 sobre esta misma interfaz de eventos.
 */
export class RaceManager{
  constructor(track,{laps=3,countdown=3}={}){
    this.track=track;this.laps=laps;this.countdown=countdown;
    this.phase='countdown';this.time=0;this.events=new EventBus();
    this.prevS=new Map();
  }
  get racing(){return this.phase==='racing';}
  update(dt,cars){
    if(this.phase==='countdown'){
      this.countdown-=dt;
      if(this.countdown<=0){this.phase='racing';this.events.emit('race:start',{});}
      return;
    }
    if(this.phase!=='racing')return;
    this.time+=dt;
    for(const car of cars){
      const prev=this.prevS.get(car.id);
      if(prev!==undefined&&prev>this.track.length*0.85&&car.s<this.track.length*0.15
         &&car.vf>0){
        car.lap++;
        this.events.emit('race:lap',{carId:car.id,lap:car.lap,time:this.time});
        if(car.lap>this.laps){car.finished=true;
          this.events.emit('race:finish',{carId:car.id,time:this.time});}
      }
      this.prevS.set(car.id,car.s);
    }
  }
}
