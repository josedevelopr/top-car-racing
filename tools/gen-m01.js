// @ts-nocheck — herramienta de diseño (datos heterogéneos)
/**
 * Genera src/data/tracks/pacific-coast.js (TrackDef del M01) desde el
 * layout paramétrico de tools/m01-layout.js. Uso: node tools/gen-m01.js
 * El archivo generado es DATOS puros; para cambiar el trazado se edita el
 * layout y se vuelve a generar, no el archivo a mano.
 */
import {writeFileSync} from 'node:fs';
import {PRIMS,solve} from './m01-layout.js';
const r=solve(PRIMS);
const L=r.end.s;
const f=(s)=>+(s/L).toFixed(5);
const round=(v)=>+v.toFixed(2);
const m=r.marks;
// Suaviza la altura (media móvil de ±SM m, con cierre) para redondear los
// cambios de pendiente: evita que la spline sobrepase el 11 % del pliego.
const SM=14;
{const n=r.pts.length-1,N=Math.ceil(L);
  const yAt=(q)=>{ // y bruta (lineal a trozos en s), con cierre
    const u=((q%L)+L)%L;let i=0;while(i<n-1&&r.pts[i+1].s<=u)i++;
    const a=r.pts[i],b=r.pts[i+1],t=(u-a.s)/((b.s-a.s)||1);return a.y+(b.y-a.y)*t;};
  const grid=Array.from({length:N},(_,k)=>yAt(k*L/N));
  const step=L/N,half=Math.round(SM/step);
  const sm=grid.map((_,k)=>{let sum=0;
    for(let d=-half;d<=half;d++)sum+=grid[((k+d)%N+N)%N];return sum/(2*half+1);});
  const sAt=(q)=>{const u=((q%L)+L)%L/step,k=Math.floor(u),t=u-k;
    return sm[k%N]*(1-t)+sm[(k+1)%N]*t;};
  r.pts.forEach((p)=>{p.y=sAt(p.s);});
  r.pts[n].y=r.pts[0].y;}
const segEnd=(id)=>r.segs.find((q)=>q.id===id);
const at=(s)=>{let best=r.pts[0];
  for(const p of r.pts)if(Math.abs(p.s-s)<Math.abs(best.s-s))best=p;return best;};
/** Puntos de control: el último punto del recorrido coincide con el primero. */
const controlPoints=r.pts.slice(0,-1).map((p)=>({x:round(p.x),y:round(p.y),z:round(p.z)}));
// --- Ruta B: Bézier cúbica desde el punto de bifurcación hasta el empalme
const P0=at(m.split),P3=at(m.merge);
const theta0=segEnd('w1').theta*Math.PI/180;
const theta3=segEnd('a-exit').theta*Math.PI/180;
const chord=Math.hypot(P3.x-P0.x,P3.z-P0.z);
const h=chord*0.36;
const B=(t)=>{const u=1-t;
  const c1={x:P0.x+Math.cos(theta0)*h,z:P0.z+Math.sin(theta0)*h};
  const c2={x:P3.x-Math.cos(theta3)*h,z:P3.z-Math.sin(theta3)*h};
  const x=u**3*P0.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t**3*P3.x;
  const z=u**3*P0.z+3*u*u*t*c1.z+3*u*t*t*c2.z+t**3*P3.z;
  return {x,z,y:P0.y+(P3.y-P0.y)*t};};
const nB=Math.max(6,Math.round(chord/14));
const routeB=[];for(let i=0;i<=nB;i++){const p=B(i/nB);
  routeB.push({x:round(p.x),y:round(p.y),z:round(p.z)});}
routeB[0]={x:round(P0.x),y:round(P0.y),z:round(P0.z)};
routeB[nB]={x:round(P3.x),y:round(P3.y),z:round(P3.z)};
// --- perfiles y zonas (fracciones de vuelta)
const sS1=135,sBeachEnd=segEnd('beach-curve').to;
const hp=r.segs.find((q)=>q.id==='hairpin'),up=r.segs.find((q)=>q.id==='s3-up');
const s4s=r.segs.find((q)=>q.id==='s4-sweep'),s4b=r.segs.find((q)=>q.id==='s4-bank');
const down=r.segs.find((q)=>q.id==='s3-down');
const widthProfile=[
  {at:0,width:20},{at:f(sS1),width:20},{at:f(sS1+40),width:16},
  {at:f(sBeachEnd+20),width:15},
  {at:f(hp.from-30),width:15},{at:f(hp.from-4),width:11.5},
  {at:f(hp.to+4),width:11.5},{at:f(hp.to+30),width:15},
  {at:f(s4b.to-10),width:15},{at:f(s4b.to+50),width:20},
];
const bankingProfile=[{at:0,percent:0},{at:f(s4b.from-25),percent:0},
  {at:f(s4b.from+15),percent:9},{at:f(s4b.to-15),percent:9},
  {at:f(s4b.to+25),percent:0}];
const arc=(id)=>r.segs.find((q)=>q.id===id);
const curbsOf=(id,side,color)=>({from:f(arc(id).from),to:f(arc(id).to),side,color});
const curbs=[
  curbsOf('beach-curve',1,'blue'),curbsOf('beach-curve',-1,'blue'),
  curbsOf('east-left',1,'blue'),curbsOf('a-open',1,'blue'),curbsOf('a-left',-1,'blue'),
  {from:f(hp.from-60),to:f(hp.to+20),side:0,color:'red'},
  curbsOf('s4-sweep',1,'blue'),curbsOf('s4-bank',-1,'blue'),curbsOf('s4-bank',1,'blue'),
];
// zona de recuperación: exterior de la salida de la horquilla (curva a la izquierda => exterior = lado -1)
const escapes=[{from:f((hp.from+hp.to)/2),to:f(up.from+60),side:-1,width:12}];
const gates=[
  {id:'start',at:0,route:'shared'},
  {id:'CP1',at:f(sBeachEnd+60),route:'shared'},
  {id:'CP2',at:f(m.split+90),route:'a'},
  {id:'CP4',at:f(m.split+165),route:'b',branch:'route-b'},
  {id:'CP3',at:f(m.split+235),route:'a'},
  {id:'CP5',at:f(m.merge-20),route:'a'},
  {id:'CP6',at:f(down.from+10),route:'shared'},
  {id:'CP7',at:f((hp.from+hp.to)/2),route:'shared'},
  {id:'CP8',at:f(up.from+40),route:'shared'},
  {id:'CP9',at:f(s4s.from+5),route:'shared'},
  {id:'CP10',at:f(L-110),route:'shared'},
];
const props=[
  {kind:'bollard-row',at:f(m.split+4),offset:0,scale:1},
  {kind:'pickup-nitro',at:f(m.split+110),offset:-2.5,scale:1},
  {kind:'pickup-nitro',at:f(m.split+205),offset:2.5,scale:1},
  {kind:'pickup-shield',at:f(m.split+160),offset:0,scale:1},
  {kind:'pickup-nitro',at:f(s4b.to+30),offset:0,scale:1},
  {kind:'tire-wall',at:f(hp.from+8),offset:-17,scale:1},
  {kind:'pergola',at:0.5,offset:0,scale:1,branch:'route-b'},
];
const signage=[
  {at:f(sS1-60),side:1,kind:'curve-left'},
  {at:f(m.split-80),side:1,kind:'fork-arrows'},
  {at:f(down.from+5),side:-1,kind:'brake-marks'},
  {at:f(down.to-130),side:1,kind:'distance-board-130'},
  {at:f(down.to-100),side:1,kind:'distance-board-100'},
  {at:f(down.to-10),side:1,kind:'distance-board-10'},
  {at:f(s4b.from-10),side:1,kind:'bank-arrows'},
];
const def={
  id:'pacific-coast',name:'Pacific Coast',closed:true,width:15,
  terrain:{cell:14,margin:300,drop:0.06,maxDrop:14},
  targetLength:2520,controlPoints,widthProfile,bankingProfile,
  shoulder:{width:2.5},curbs,escapes,
  surfaces:[{from:0,to:1,surface:'asphalt'}],
  branches:[{id:'route-b',controlPoints:routeB,splitAt:f(m.split),mergeAt:f(m.merge),
    width:10.5,surface:'coastal'}],
  gates,signage,props,
  startGrid:{rows:4,columns:3,spacing:8.5,lateral:4.5},
};
const header=`/**
 * Mapa 01 — Pacific Coast (Blueprint B). GENERADO por tools/gen-m01.js a
 * partir de tools/m01-layout.js: no editar a mano. Especificación:
 * docs/mapas/M01/M01_track_spec_pacific_coast_blueprint_b.md.
 * Longitud ${L.toFixed(0)} m por la Ruta A; la Ruta B ('route-b') es un ramal
 * abierto cuyo progreso es equivalente al tramo A entre split y merge.
 */
`;
writeFileSync(new URL('../src/data/tracks/pacific-coast.js',import.meta.url),
  `${header}export const PACIFIC_COAST=${JSON.stringify(def,null,1)};\n`);
console.log(`pacific-coast.js: ${controlPoints.length} puntos, L=${L.toFixed(1)} m, Ruta A ${(m.merge-m.split).toFixed(0)} m, chord B ${chord.toFixed(0)} m`);
