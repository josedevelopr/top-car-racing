import {CatmullRomCurve3,Vector3} from 'three';
/**
 * Único uso de three fuera de presentación: la matemática de la spline.
 * Convierte un TrackDef en muestras uniformes (~1 m) con tangente,
 * normal lateral, ancho, superficie y puertas en metros de arco (s).
 *
 * Extensión para el M01 (aprobada 2026-12-20, todo opcional: un
 * TrackDef sin estos campos se hornea exactamente como antes):
 *  - widthProfile [{at,width}]  ancho por fracción de vuelta (suavizado).
 *  - bankingProfile [{at,percent}]  peralte en % (positivo = sube el lado +d).
 *  - shoulder {width}  berma entre el asfalto y el muro (m).
 *  - curbs [{from,to,side}]  pianos en el borde; side -1|1|0 (ambos).
 *  - escapes [{from,to,side,width}]  zonas de recuperación: berma más ancha
 *    en un lado (sustituye al ancho de berma por defecto en ese rango).
 *  - branches [{id,controlPoints,splitAt,mergeAt,width,surface}]  rutas
 *    alternativas abiertas. Su `s` es el progreso EQUIVALENTE sobre el
 *    bucle principal (mapeo lineal entre empalmes) para que el ranking
 *    compare autos de rutas distintas sin saltos.
 */
const smooth=(t)=>t*t*(3-2*t);
/** Perfil por fracción de vuelta: interpolación suave y cíclica. */
export function profileAt(profile,u,key,fallback){
  if(!profile||profile.length===0)return fallback;
  if(profile.length===1)return profile[0][key];
  const n=profile.length;
  let i=n-1;
  for(let k=0;k<n;k++)if(profile[k].at<=u)i=k;
  const a=profile[i],b=profile[(i+1)%n];
  const span=(((b.at-a.at)%1)+1)%1||1;
  const t=Math.min(1,Math.max(0,((((u-a.at)%1)+1)%1)/span));
  return a[key]+(b[key]-a[key])*smooth(t);
}
function sampleCurve(curve,count,closed){
  const out=[];
  const last=closed?count:count+1;
  for(let i=0;i<last;i++){
    const u=i/count;
    const pos=curve.getPointAt(Math.min(u,1));
    const tan=curve.getTangentAt(Math.min(u,1));tan.y=0;tan.normalize();
    out.push({u,pos,tan});
  }
  return out;
}
function bakeMain(def,sampleSpacing){
  const pts=def.controlPoints.map((p)=>new Vector3(p.x,p.y,p.z));
  const curve=new CatmullRomCurve3(pts,def.closed,'centripetal');
  const length=curve.getLength();
  const count=Math.max(16,Math.round(length/sampleSpacing));
  const raw=sampleCurve(curve,count,def.closed);
  const shoulder=def.shoulder?.width??0;
  const samples=raw.map(({u,pos,tan})=>{
    const surface=(def.surfaces??[]).find((r)=>u>=r.from&&u<r.to)?.surface??'asphalt';
    const width=profileAt(def.widthProfile,u,'width',def.width);
    const percent=profileAt(def.bankingProfile,u,'percent',0);
    const inCurb=(side)=>(def.curbs??[]).some((c)=>u>=c.from&&u<c.to&&(c.side===0||c.side===side));
    const shoulderOn=(side)=>(def.escapes??[]).find((c)=>u>=c.from&&u<c.to&&(c.side===0||c.side===side))?.width??shoulder;
    return {s:u*length,x:pos.x,y:pos.y,z:pos.z,tx:tan.x,tz:tan.z,
      nx:tan.z,nz:-tan.x,halfWidth:width/2,surface,shoulder,
      shoulderNeg:shoulderOn(-1),shoulderPos:shoulderOn(1),
      banking:Math.atan(percent/100),slope:0,
      curbNeg:inCurb(-1),curbPos:inCurb(1),seg:'main',
      heading:Math.atan2(tan.x,tan.z)};
  });
  slopes(samples,length,def.closed);
  return {length,samples};
}
function slopes(samples,length,closed){
  const n=samples.length;
  for(let i=0;i<n;i++){
    const a=samples[closed?(i-1+n)%n:Math.max(i-1,0)];
    const b=samples[closed?(i+1)%n:Math.min(i+1,n-1)];
    const run=Math.hypot(b.x-a.x,b.z-a.z)||1;
    samples[i].slope=(b.y-a.y)/run;
  }
}
function bakeBranch(def,branch,mainLength,sampleSpacing){
  const pts=branch.controlPoints.map((p)=>new Vector3(p.x,p.y,p.z));
  const curve=new CatmullRomCurve3(pts,false,'centripetal');
  const length=curve.getLength();
  const count=Math.max(8,Math.round(length/sampleSpacing));
  const raw=sampleCurve(curve,count,false);
  const splitS=branch.splitAt*mainLength,mergeS=branch.mergeAt*mainLength;
  const samples=raw.map(({u,pos,tan})=>({
    s:splitS+u*(mergeS-splitS),sLocal:u*length,
    x:pos.x,y:pos.y,z:pos.z,tx:tan.x,tz:tan.z,nx:tan.z,nz:-tan.x,
    halfWidth:branch.width/2,surface:branch.surface??'asphalt',
    shoulder:def.shoulder?.width??0,shoulderNeg:def.shoulder?.width??0,
    shoulderPos:def.shoulder?.width??0,banking:0,slope:0,
    curbNeg:false,curbPos:false,seg:branch.id,
    heading:Math.atan2(tan.x,tan.z)}));
  slopes(samples,length,false);
  return {id:branch.id,length,samples,splitS,mergeS,width:branch.width};
}
export function bakeTrack(def,{sampleSpacing=1}={}){
  const {length,samples}=bakeMain(def,sampleSpacing);
  const branches=(def.branches??[]).map((b)=>bakeBranch(def,b,length,sampleSpacing));
  const gates=(def.gates??[]).map((g)=>({id:g.id,s:g.at*length,branch:g.branch??null,route:g.route??'shared'}));
  const startGrid=[];
  const grid=def.startGrid??{rows:3,columns:2,spacing:9,lateral:3.4};
  for(let r=0;r<grid.rows;r++)for(let c=0;c<grid.columns;c++){
    const s=((length-r*grid.spacing)%length+length)%length;
    const d=(c-(grid.columns-1)/2)*grid.lateral+(r%2?0.8:-0.8);
    startGrid.push({s,d});
  }
  return {def,length,samples,branches,gates,startGrid,closed:def.closed};
}
