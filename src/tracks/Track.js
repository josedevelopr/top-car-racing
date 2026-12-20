import {bakeTrack} from './bake/bakeTrack.js';
import {surfaceInfo} from '../data/surfaces.js';
/**
 * Consultas sobre la pista horneada: proyección (s,d), muestra por arco
 * y superficie. Es la interfaz que consumen física, IA y reglas; los
 * mapas de Antigravity solo aportan TrackDef, no tocan esta clase.
 */
export class Track{
  constructor(def){const baked=bakeTrack(def);
    this.def=baked.def;this.length=baked.length;this.samples=baked.samples;
    this.gates=baked.gates;this.startGrid=baked.startGrid;this.closed=baked.closed;}
  sampleAt(s){
    const n=this.samples.length;
    const wrapped=((s%this.length)+this.length)%this.length;
    const idx=Math.floor(wrapped/this.length*n)%n;
    return this.samples[idx];
  }
  pointAt(s,d=0){const m=this.sampleAt(s);
    return {x:m.x+m.nx*d,y:m.y,z:m.z+m.nz*d,heading:m.heading};}
  project(x,z,hintIndex=-1){
    const n=this.samples.length;let best=0,bestDist=Infinity;
    const search=(i)=>{const m=this.samples[((i%n)+n)%n];
      const dx=x-m.x,dz=z-m.z,dist=dx*dx+dz*dz;
      if(dist<bestDist){bestDist=dist;best=((i%n)+n)%n;}};
    if(hintIndex>=0){for(let k=-24;k<=24;k++)search(hintIndex+k);
      if(bestDist>900){bestDist=Infinity;for(let i=0;i<n;i++)search(i);}}
    else for(let i=0;i<n;i++)search(i);
    const m=this.samples[best];
    const d=(x-m.x)*m.nx+(z-m.z)*m.nz;
    return {index:best,s:m.s,d,sample:m,
      info:{surface:m.surface,...surfaceInfo(m.surface)},
      offTrack:Math.abs(d)>m.halfWidth};
  }
  gridSlot(i){const slot=this.startGrid[i%this.startGrid.length];
    return {...this.pointAt(slot.s,slot.d),s:slot.s,d:slot.d};}
}
