// @ts-nocheck — herramienta de diseño (datos heterogéneos)
/**
 * Layout paramétrico del M01 Pacific Coast (Blueprint B).
 *
 * El trazado se define con primitivas (rectas y arcos con radio exacto) en
 * lugar de digitalizar el plano a ojo: así los radios, longitudes y
 * pendientes de la especificación se cumplen por construcción y se pueden
 * reajustar sin rehacer el dibujo. Dos rectas libres (`free`) cierran el
 * bucle y una pendiente libre cierra la altura.
 *
 * Convención: x este, z sur (como la imagen del plano), theta en grados
 * desde +x hacia +z; giro positivo = a la derecha (horario en el mapa).
 * Sentido de la vuelta: el del texto de la especificación (S1 recta, Curva
 * de Playa a la izquierda, S2, S3, S4 a la derecha, meta).
 */
const chic=(id,r,deg,grade=0)=>[
  {id:`${id}-a`,type:'A',r,turn:deg,grade},{id:`${id}-b`,type:'A',r,turn:-deg,grade}];
export const PRIMS=[
  // S1 — salida y Curva de Playa (la meta está en el origen)
  {id:'s1-straight',type:'S',len:135},
  {id:'beach-curve',type:'A',r:34,turn:-90},
  {id:'east-run',type:'S',len:60},
  ...chic('e1',90,42),
  {id:'east-mid',type:'S',len:50},
  ...chic('e2',90,-42),
  {id:'east-run2',type:'S',len:60},
  {id:'east-left',type:'A',r:60,turn:-90},
  // S2 — Ruta A (principal, con elevación) hacia el oeste
  {id:'w1',type:'S',len:130,grade:2},
  // Ruta A: desvío tierra adentro (S, recta, S inversa) con desnivel; la Ruta B
  // es el atajo costero, más corto y siempre del mismo lado.
  {id:'a-open',type:'A',r:70,turn:-60,grade:3,mark:'split'},
  {id:'a1',type:'A',r:70,turn:60,grade:3},
  {id:'a-mid',type:'S',len:40,grade:3},
  {id:'a-left',type:'A',r:70,turn:60,grade:2},
  {id:'a-right',type:'A',r:70,turn:-60,grade:2},
  {id:'a-exit',type:'S',len:40,grade:0,mark:'merge'},
  // S3 — bajada 10 %, horquilla R=13, subida 11 %
  {id:'s3-run',type:'S',len:90,grade:0},
  {id:'s3-down',type:'S',len:140,grade:-10,mark:'down'},
  {id:'hairpin',type:'A',r:13,turn:-180,grade:0,mark:'hairpin'},
  {id:'s3-up',type:'S',len:130,grade:11,mark:'up'},
  {id:'s3-top',type:'S',len:30,grade:5},
  // enlace hacia el sur y S4
  {id:'return-right',type:'A',r:70,turn:90,grade:'close'},
  {id:'link-a0',type:'S',len:20,grade:'close'},
  ...chic('l1',100,-38,'close'),
  {id:'link-a1',type:'S',len:20,grade:'close'},
  ...chic('l2',100,38,'close'),
  {id:'link-a',type:'S',free:'a',len:100,grade:'close'},
  {id:'s4-sweep',type:'A',r:60,turn:-120,grade:'close'},
  {id:'s4-bank',type:'A',r:48,turn:30,grade:0,mark:'s4'},
  {id:'link-b',type:'S',free:'b',len:100,grade:0},
];
const rad=(d)=>d*Math.PI/180;
/** Recorre las primitivas; devuelve puntos, marcas y el error de cierre. */
export function walk(prims,{pointEvery=10,arcStepDeg=6,arcStepM=6}={}){
  let x=0,z=0,theta=0,y=0,s=0;
  const pts=[{x,y,z,s}];const marks={};const segs=[];
  const grade=(p)=>(typeof p.grade==='number'?p.grade:0)/100;
  for(const p of prims){
    const s0=s;
    if(p.mark)marks[p.mark]=s;
    if(p.type==='S'){
      const n=Math.max(1,Math.round(p.len/pointEvery)),step=p.len/n;
      for(let k=0;k<n;k++){
        x+=Math.cos(rad(theta))*step;z+=Math.sin(rad(theta))*step;
        y+=grade(p)*step;s+=step;pts.push({x,y,z,s});}
    }else{
      const arc=Math.abs(rad(p.turn))*p.r;
      const n=Math.max(Math.ceil(Math.abs(p.turn)/arcStepDeg),Math.ceil(arc/arcStepM));
      const dth=p.turn/n,chord=2*p.r*Math.sin(Math.abs(rad(dth))/2),ds=arc/n;
      for(let k=0;k<n;k++){
        const mid=theta+dth/2;
        x+=Math.cos(rad(mid))*chord;z+=Math.sin(rad(mid))*chord;
        theta+=dth;y+=grade(p)*ds;s+=ds;pts.push({x,y,z,s});}
    }
    segs.push({id:p.id,from:s0,to:s,theta});
  }
  return {pts,marks,segs,end:{x,z,y,theta,s}};
}
/** Cierra el bucle: ajusta las dos rectas libres y la pendiente libre. */
export function solve(prims){
  const prs=prims.map((p)=>({...p}));
  const freeA=prs.find((p)=>p.free==='a'),freeB=prs.find((p)=>p.free==='b');
  const base=walk(prs);
  const headingAt=(id)=>{
    let th=0;for(const p of prs){if(p.id===id)return th;
      if(p.type==='A')th+=p.turn;}return th;};
  const ta=rad(headingAt(freeA.id)),tb=rad(headingAt(freeB.id));
  const ex=base.end.x,ez=base.end.z;
  const det=Math.cos(ta)*Math.sin(tb)-Math.cos(tb)*Math.sin(ta);
  const da=(-ex*Math.sin(tb)+ez*Math.cos(tb))/det;
  const db=(-Math.cos(ta)*ez+Math.sin(ta)*ex)/det;
  freeA.len+=da;freeB.len+=db;
  const closing=prs.filter((p)=>p.grade==='close');
  prs.forEach((p)=>{if(p.grade==='close')p.grade=0;});
  const w1=walk(prs);
  const lenClose=closing.reduce((a,p)=>a+(p.type==='S'?p.len:Math.abs(rad(p.turn))*p.r),0);
  closing.forEach((p)=>{p.grade=-w1.end.y/lenClose*100;});
  const out=walk(prs);
  return {prims:prs,...out,turnTotal:prs.reduce((a,p)=>a+(p.type==='A'?p.turn:0),0)};
}
