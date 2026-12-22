import {describe,it,expect} from 'vitest';
import {PACIFIC_COAST as DEF} from '../src/data/tracks/pacific-coast.js';
import {validateTrack} from '../src/data/schemas.js';
import {Track} from '../src/tracks/Track.js';
import {profileAt} from '../src/tracks/bake/bakeTrack.js';
import {clampToTrack} from '../src/physics/Collision.js';
import {vehicleById} from '../src/data/vehicles/index.js';
/** Radio de curvatura (m) por circunferencia de 3 puntos separados k muestras. */
function minRadius(samples,k=4){
  let min=Infinity;
  for(let i=k;i<samples.length-k;i++){
    const a=samples[i-k],b=samples[i],c=samples[i+k];
    const cr=Math.abs((b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x));
    const l=Math.hypot(b.x-a.x,b.z-a.z)*Math.hypot(c.x-b.x,c.z-b.z)*Math.hypot(c.x-a.x,c.z-a.z);
    min=Math.min(min,l/(2*cr+1e-9));}
  return min;
}
describe('M01 Pacific Coast — especificación',()=>{
  const t=new Track(DEF);
  const B=t.branchById('route-b');
  it('el TrackDef valida',()=>expect(validateTrack(DEF)).toEqual([]));
  it('longitud por la Ruta A ≈ 2520 m (±5 %)',()=>{
    expect(t.length).toBeGreaterThan(2520*0.95);expect(t.length).toBeLessThan(2520*1.05);});
  it('radio mínimo ≈ 13 m (horquilla) y nada más cerrado',()=>{
    expect(minRadius(t.samples)).toBeGreaterThan(11.5);
    expect(minRadius(t.samples)).toBeLessThan(15);});
  it('pendiente ≤ 11,5 % y peralte máximo ≈ 9 %',()=>{
    const slope=Math.max(...t.samples.map((s)=>Math.abs(s.slope)));
    expect(slope).toBeLessThanOrEqual(0.115);expect(slope).toBeGreaterThan(0.095);
    const bank=Math.max(...t.samples.map((s)=>Math.tan(Math.abs(s.banking))));
    expect(bank).toBeGreaterThan(0.08);expect(bank).toBeLessThanOrEqual(0.101);});
  it('ancho variable 20 → 16 → 15 → 11,5 m',()=>{
    const w=(u)=>profileAt(DEF.widthProfile,u,'width',DEF.width);
    expect(w(0.01)).toBeCloseTo(20,1);
    expect(Math.min(...t.samples.map((s)=>s.halfWidth*2))).toBeCloseTo(11.5,1);
    expect(Math.max(...t.samples.map((s)=>s.halfWidth*2))).toBeCloseTo(20,1);});
  it('cierra el bucle: el último punto enlaza con el primero',()=>{
    const a=t.samples[0],b=t.samples[t.samples.length-1];
    expect(Math.hypot(a.x-b.x,a.z-b.z)).toBeLessThan(3);
    expect(Math.abs(a.y-b.y)).toBeLessThan(0.6);});
  it('Ruta B: más corta que la A, 10,5 m, y separada de ella lejos de la bifurcación',()=>{
    const aLen=B.mergeS-B.splitS;
    expect(B.length).toBeLessThan(aLen-35);expect(B.length).toBeGreaterThan(aLen-70);
    expect(B.width).toBeCloseTo(10.5,1);
    const A=t.samples.filter((s)=>s.s>=B.splitS&&s.s<=B.mergeS);
    let gap=Infinity;
    for(const p of B.samples){if(p.sLocal<60||p.sLocal>B.length-60)continue;
      for(const q of A)gap=Math.min(gap,Math.hypot(p.x-q.x,p.z-q.z));}
    expect(gap).toBeGreaterThan((15+10.5)/2);});
  it('progreso equivalente: la salida de B cae en el mismo s que la A',()=>{
    const first=B.samples[0],last=B.samples[B.samples.length-1];
    expect(first.s).toBeCloseTo(B.splitS,0);expect(last.s).toBeCloseTo(B.mergeS,0);
    for(let i=1;i<B.samples.length;i++)expect(B.samples[i].s).toBeGreaterThanOrEqual(B.samples[i-1].s);});
  it('10 puertas CP1–CP10 ordenadas; CP4 en la Ruta B',()=>{
    const ids=DEF.gates.filter((g)=>g.id.startsWith('CP')).map((g)=>g.id).sort();
    expect(ids).toEqual(['CP1','CP10','CP2','CP3','CP4','CP5','CP6','CP7','CP8','CP9']);
    expect(DEF.gates.find((g)=>g.id==='CP4').branch).toBe('route-b');
    const cp4=DEF.gates.find((g)=>g.id==='CP4').at,sp=B.splitS/t.length,mg=B.mergeS/t.length;
    expect(cp4).toBeGreaterThan(sp);expect(cp4).toBeLessThan(mg);});
  it('la salida tiene recta de 135 m y parrilla 3×4 (6 plazas del MVP dentro de la pista)',()=>{
    expect(DEF.startGrid).toMatchObject({rows:4,columns:3});
    for(let i=0;i<6;i++){const g=t.gridSlot(i);
      expect(Math.abs(g.d)).toBeLessThan(10);}
    const straight=t.samples.filter((s)=>s.s<=125);
    expect(Math.max(...straight.map((s)=>Math.abs(s.heading-straight[0].heading)))).toBeLessThan(0.02);});
  it('superficies laterales: berma 0,7, piano 0,9 y asfalto costero en la Ruta B',()=>{
    const mid=t.samples.find((s)=>s.s>400);
    expect(t.surfaceAt(mid,0)).toBe('asphalt');
    expect(t.surfaceAt(mid,mid.halfWidth+1.5)).toBe('shoulder');
    expect(DEF.branches[0].surface).toBe('coastal');
    const curbS=t.samples.find((s)=>s.curbPos);
    expect(t.surfaceAt(curbS,curbS.halfWidth+0.5)).toBe('curb');});
  it('la berma amplía el límite: el muro queda tras ella',()=>{
    const def=vehicleById('hot-hatch');
    const s=t.samples.find((x)=>x.s>400);
    const out=t.pointAt(s.s,s.halfWidth+1.5);
    const st={x:out.x,z:out.z,vf:20,vl:0};
    clampToTrack(st,t,def,t.project(st.x,st.z));
    const far=t.pointAt(s.s,s.halfWidth+9);
    const st2={x:far.x,z:far.z,vf:20,vl:0};
    expect(clampToTrack(st2,t,def,t.project(st2.x,st2.z))).toBe(true);});
  it('proyección con histéresis: un auto en la Ruta B se mantiene en ella',()=>{
    let hint=-1,seg='main',onB=0;
    for(let i=0;i<B.samples.length;i++){const p=B.samples[i];
      const pr=t.project(p.x,p.z,hint,seg);hint=pr.index;seg=pr.seg;
      if(pr.seg===B.id)onB++;}
    expect(onB/B.samples.length).toBeGreaterThan(0.9);});
});
