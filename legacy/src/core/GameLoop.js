/** Bucle de simulación a paso fijo (120 Hz) con interpolación de render. */
export class GameLoop{
  constructor({stepHz=120,maxSteps=8}={}){this.step=1/stepHz;this.maxSteps=maxSteps;
    this.accumulator=0;this.time=0;this.running=false;this.last=0;this.raf=0;}
  advance(frameSeconds,onStep){
    this.accumulator+=Math.min(frameSeconds,0.25);let steps=0;
    while(this.accumulator>=this.step-1e-9&&steps<this.maxSteps){
      onStep(this.step,this.time);this.time+=this.step;
      this.accumulator-=this.step;steps++;}
    if(steps===this.maxSteps)this.accumulator=0;
    return {steps,alpha:this.accumulator/this.step,time:this.time};
  }
  start(onStep,onRender){
    this.stop();this.running=true;this.last=performance.now();
    const tick=(now)=>{if(!this.running)return;
      const frame=(now-this.last)/1000;this.last=now;
      const r=this.advance(frame,onStep);onRender(r.alpha,r.time);
      this.raf=requestAnimationFrame(tick);};
    this.raf=requestAnimationFrame(tick);
  }
  stop(){this.running=false;if(this.raf)cancelAnimationFrame(this.raf);this.raf=0;}
}
