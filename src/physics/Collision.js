import {clamp} from '../core/math.js';
/**
 * Colisión arcade sin daño: el auto es un rectángulo orientado
 * simplificado a dos círculos (morro y cola) para auto-auto, y la
 * pista limita por proyección (s,d) contra el semiancho.
 */
export function collideCars(a,b,defA,defB){
  const ra=defA.dims.width*0.42,rb=defB.dims.width*0.42;
  const dx=b.x-a.x,dz=b.z-a.z,dist=Math.hypot(dx,dz),min=ra+rb;
  if(dist===0||dist>=min)return false;
  const push=(min-dist)/2,nx=dx/dist,nz=dz/dist;
  a.x-=nx*push;a.z-=nz*push;b.x+=nx*push;b.z+=nz*push;
  const rel=(b.vf-a.vf)*0.35;a.vf+=rel;b.vf-=rel;
  return true;
}
export function clampToTrack(state,track,def,projection){
  const m0=projection.sample;
  // el muro está tras la berma: asfalto + berma (0 si el mapa no la define)
  const shoulder=projection.d<0?(m0.shoulderNeg??m0.shoulder??0):(m0.shoulderPos??m0.shoulder??0);
  const limit=m0.halfWidth+shoulder-def.dims.width/2;
  if(Math.abs(projection.d)<=limit)return false;
  const d=clamp(projection.d,-limit,limit);
  const m=projection.sample;
  state.x=m.x+m.nx*d;state.z=m.z+m.nz*d;
  state.vf*=0.82;state.vl*=-0.25;
  return true;
}
