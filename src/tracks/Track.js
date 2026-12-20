import {bakeTrack} from './bake/bakeTrack.js';
import {surfaceInfo} from '../data/surfaces.js';
/**
 * Consultas sobre la pista horneada: proyección (s,d), muestra por arco
 * y superficie. Es la interfaz que consumen física, IA y reglas; los
 * mapas solo aportan TrackDef, no tocan esta clase.
 *
 * Rutas alternativas: cada rama tiene sus propias muestras, pero su `s`
 * es el progreso equivalente sobre el bucle principal. `project` devuelve
 * el tramo (`seg`) con histéresis para no saltar de ramal por cercanía.
 */
export class Track{
  constructor(def){const baked=bakeTrack(def);
    this.def=baked.def;this.length=baked.length;this.samples=baked.samples;
    this.branches=baked.branches;
    this.gates=baked.gates;this.startGrid=baked.startGrid;this.closed=baked.closed;}
  sampleAt(s){
    const n=this.samples.length;
    const wrapped=((s%this.length)+this.length)%this.length;
    const idx=Math.floor(wrapped/this.length*n)%n;
    return this.samples[idx];
  }
  pointAt(s,d=0){const m=this.sampleAt(s);
    return {x:m.x+m.nx*d,y:m.y,z:m.z+m.nz*d,heading:m.heading};}
  branchById(id){return this.branches.find((b)=>b.id===id);}
  /** Superficie efectiva según la franja lateral (calzada, piano, berma). */
  surfaceAt(m,d){
    const ad=Math.abs(d);
    if(ad<=m.halfWidth||(m.shoulderNeg===0&&m.shoulderPos===0))return m.surface;
    const curb=d<0?m.curbNeg:m.curbPos;
    return curb&&ad<=m.halfWidth+Math.min(1.2,m.shoulder)?'curb':'shoulder';
  }
  project(x,z,hintIndex=-1,hintSeg='main'){
    let best={set:this.samples,i:0,dist:Infinity,seg:'main'};
    const consider=(set,seg,i)=>{const n=set.length;const idx=((i%n)+n)%n;
      const m=set[idx],dx=x-m.x,dz=z-m.z,dist=dx*dx+dz*dz;
      if(dist<best.dist)best={set,i:idx,dist,seg};};
    const scan=(set,seg,center,radius)=>{
      if(radius<0)for(let i=0;i<set.length;i++)consider(set,seg,i);
      else for(let k=-radius;k<=radius;k++)consider(set,seg,center+k);};
    const branchSet=(id)=>this.branches.find((b)=>b.id===id);
    const mainIndexAt=(s)=>Math.round(s/this.length*this.samples.length);
    if(hintIndex>=0){
      const cur=hintSeg==='main'?null:branchSet(hintSeg);
      if(!cur){
        scan(this.samples,'main',hintIndex,24);
        const sMain=this.samples[best.i].s;
        for(const b of this.branches)
          if(sMain>=b.splitS-60&&sMain<=b.mergeS+60)scan(b.samples,b.id,0,-1);
      }else{
        scan(cur.samples,cur.id,hintIndex,24);
        const eq=cur.samples[best.i].s;
        scan(this.samples,'main',mainIndexAt(eq),60);
      }
      if(best.dist>900){best.dist=Infinity;
        scan(this.samples,'main',0,-1);
        for(const b of this.branches)scan(b.samples,b.id,0,-1);}
    }else{
      scan(this.samples,'main',0,-1);
      for(const b of this.branches)scan(b.samples,b.id,0,-1);
    }
    // histéresis: conservar el ramal actual salvo que el otro esté claramente más cerca
    if(hintIndex>=0&&best.seg!==hintSeg){
      const set=hintSeg==='main'?this.samples:branchSet(hintSeg)?.samples;
      if(set){const m=set[Math.min(hintIndex,set.length-1)];
        const dx=x-m.x,dz=z-m.z;
        if(dx*dx+dz*dz<best.dist+4)best={set,i:Math.min(hintIndex,set.length-1),
          dist:dx*dx+dz*dz,seg:hintSeg};}}
    const m=best.set[best.i];
    const d=(x-m.x)*m.nx+(z-m.z)*m.nz;
    const surface=this.surfaceAt(m,d);
    return {index:best.i,seg:best.seg,s:m.s,d,sample:m,
      info:{surface,...surfaceInfo(surface)},
      offTrack:Math.abs(d)>m.halfWidth};
  }
  gridSlot(i){const slot=this.startGrid[i%this.startGrid.length];
    return {...this.pointAt(slot.s,slot.d),s:slot.s,d:slot.d};}
}
