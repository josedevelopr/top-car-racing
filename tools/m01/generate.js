// @ts-nocheck — herramienta de diseño (datos heterogéneos)
/**
 * Genera src/maps/pacific-coast/track-def.js (TrackDef del M01) desde el
 * layout de tools/m01/layout.js (trazado sobre el plano). Uso:
 * `npm run gen:m01`. El archivo generado es DATOS puros: para cambiar el
 * trazado, la cota o la ubicación de props se edita este generador o el
 * layout, no el archivo de datos.
 */
import {writeFileSync} from 'node:fs';
import {walk} from './layout.js';
const r=walk();
if(r.warn.length)throw new Error('layout inválido: '+r.warn.join('; '));
const L=r.L,m=r.marks;
const f=(s)=>+(((s%L)+L)%L/L).toFixed(5);
const round=(v)=>+v.toFixed(2);
const seg=(id)=>r.segs.find((q)=>q.id===id);
const turnSign=(id)=>Math.sign(seg(id).turn); // +1 derecha, -1 izquierda
const insideSide=(id)=>(turnSign(id)>0?-1:1);   // +d = izquierda del sentido de marcha
const outsideSide=(id)=>-insideSide(id);
// ---------------------------------------------------------- cota (anchors)
const hp1in=m['hp1:in'],hp2out=m['hp2:out'];
const ANCHORS=[
  [0,0],[m['bend48:out'],0],[m['left3:mid'],2],[m['playa:mid'],3],
  [m['a-open:in'],4],[m['a-low1:mid'],9],[m['a-low2:out'],8.5],[m['a-close:out'],7],
  [m['down1:out'],7],[hp1in-140,7],[hp1in,-7],[hp2out,-7],[hp2out+135,6.3],
  [m['s4a:in'],4],[m['runin:out'],1],[L,0],
].sort((a,b)=>a[0]-b[0]);
const yAnchor=(s)=>{let i=0;while(i<ANCHORS.length-2&&ANCHORS[i+1][0]<=s)i++;
  const [s0,y0]=ANCHORS[i],[s1,y1]=ANCHORS[i+1];return y0+(y1-y0)*Math.min(1,Math.max(0,(s-s0)/(s1-s0||1)));};
const Y0=10; // la salida está 10 m sobre el nivel del mar (seaLevel=0)
r.pts.forEach((p)=>{p.y=Y0+yAnchor(p.s);});
// Suaviza la altura (media móvil de ±SM m con cierre) para redondear los
// cambios de pendiente sin pasar de 11 %.
{const SM=14,n=r.pts.length-1,N=Math.ceil(L),step=L/N,half=Math.round(SM/step);
  const yAt=(q)=>{const u=((q%L)+L)%L;let i=0;while(i<n-1&&r.pts[i+1].s<=u)i++;
    const a=r.pts[i],b=r.pts[i+1],t=(u-a.s)/((b.s-a.s)||1);return a.y+(b.y-a.y)*t;};
  const grid=Array.from({length:N},(_,k)=>yAt(k*step));
  const sm=grid.map((_,k)=>{let sum=0;for(let d=-half;d<=half;d++)sum+=grid[((k+d)%N+N)%N];return sum/(2*half+1);});
  const sAt=(q)=>{const u=((q%L)+L)%L/step,k=Math.floor(u),t=u-k;return sm[k%N]*(1-t)+sm[(k+1)%N]*t;};
  r.pts.forEach((p)=>{p.y=sAt(p.s);});r.pts[n].y=r.pts[0].y;}
const at=(s)=>r.pts.reduce((best,p)=>Math.abs(p.s-s)<Math.abs(best.s-s)?p:best,r.pts[0]);
const headingAt=(s)=>{const a=at(s-14),b=at(s+14);return Math.atan2(b.z-a.z,b.x-a.x);};
const controlPoints=r.pts.slice(0,-1).map((p)=>({x:round(p.x),y:round(p.y),z:round(p.z)}));
// ------------------------------------------------------------- Ruta B
const sSplit=m['a-open:in'],sMerge=m['a-close:out'];
const P0=at(sSplit),P3=at(sMerge),th0=headingAt(sSplit),th3=headingAt(sMerge);
const chord=Math.hypot(P3.x-P0.x,P3.z-P0.z),h=chord*0.3;
// lado del desvío de la Ruta A respecto a la cuerda; la B se abomba hacia el opuesto
const aMid=at(sSplit+(sMerge-sSplit)*0.45);
const cr=(P3.x-P0.x)*(aMid.z-P0.z)-(P3.z-P0.z)*(aMid.x-P0.x);
const out={x:-(P3.z-P0.z)/chord*(cr>0?-1:1),z:(P3.x-P0.x)/chord*(cr>0?-1:1)};
const bezK=(k)=>(t)=>{const u=1-t,c1={x:P0.x+Math.cos(th0)*h+out.x*k,z:P0.z+Math.sin(th0)*h+out.z*k},
  c2={x:P3.x-Math.cos(th3)*h+out.x*k,z:P3.z-Math.sin(th3)*h+out.z*k};
  return {x:u**3*P0.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t**3*P3.x,z:u**3*P0.z+3*u*u*t*c1.z+3*u*t*t*c2.z+t**3*P3.z,y:P0.y+(P3.y-P0.y)*t};};
const lenOf=(fn)=>{let l=0,q=fn(0);for(let i=1;i<=200;i++){const p=fn(i/200);l+=Math.hypot(p.x-q.x,p.z-q.z);q=p;}return l;};
const wantB=(sMerge-sSplit)-45;           // la Ruta B es ≈45 m más corta que la A
let lo=0,hi=400;for(let i=0;i<40;i++){const k=(lo+hi)/2;if(lenOf(bezK(k))<wantB)lo=k;else hi=k;}
const bez=bezK((lo+hi)/2);
const nB=Math.max(10,Math.round(wantB/12));
const routeB=Array.from({length:nB+1},(_,i)=>{const p=bez(i/nB);return {x:round(p.x),y:round(p.y),z:round(p.z)};});
// -------------------------------------------------------- ancho y peralte
const widthProfile=[
  {at:0,width:20},{at:f(m['bend48:out']),width:19},{at:f(m['left3:mid']),width:17},
  {at:f(m['playa:in']),width:16},{at:f(m['playa:out']+30),width:16},
  {at:f(m['top1:out']),width:15},{at:f(hp1in-40),width:15},{at:f(hp1in-6),width:11.5},
  {at:f(hp2out+6),width:11.5},{at:f(hp2out+40),width:15},
  {at:f(m['s4b:out']),width:17},{at:f(m['runin:in']),width:20},{at:f(L-1),width:20},
].sort((a,b)=>a.at-b.at);
const bankArc=(id,pct)=>{const sg=turnSign(id),sg0=seg(id);
  return [{at:f(sg0.from-25),percent:0},{at:f(sg0.from+15),percent:pct*sg},{at:f(sg0.to-15),percent:pct*sg},{at:f(sg0.to+25),percent:0}];};
const bankingProfile=[{at:0,percent:0},...bankArc('bend48',8),...bankArc('s4a',9)].sort((a,b)=>a.at-b.at);
// ----------------------------------------------------- pianos y escapes
const curb=(id,side=null,color='blue')=>({from:f(seg(id).from),to:f(seg(id).to),side:side??insideSide(id),color});
const curbs=[curb('bend48'),curb('playa'),curb('left3'),curb('a-open'),curb('a-low1'),curb('a-low2'),
  curb('a-close'),curb('down1'),{from:f(hp1in-45),to:f(hp2out+20),side:0,color:'red'},
  curb('ret1'),curb('s4a'),{...curb('s4a'),side:outsideSide('s4a')},curb('s4b'),curb('runin')];
const escapes=[
  {from:f(hp1in+8),to:f(hp2out+70),side:outsideSide('hp1'),width:12},   // grava de la horquilla (S3)
  {from:f(seg('s4a').from),to:f(seg('s4a').to+10),side:outsideSide('s4a'),width:8}, // zona de recuperación S4
  {from:f(seg('bend48').from+4),to:f(seg('bend48').to),side:outsideSide('bend48'),width:9},
];
// --------------------------------------------------------- puntos de control
const sMidA=(sSplit+sMerge)/2;
const gates=[
  {id:'start',at:0,route:'shared'},
  {id:'CP1',at:f(m['left1:mid']),route:'shared'},
  {id:'CP2',at:f(m['playa:out']+40),route:'shared'},
  {id:'CP3',at:f(sSplit+60),route:'a'},
  {id:'CP4',at:f(sSplit+(sMerge-sSplit)*0.5),route:'b',branch:'route-b'},
  {id:'CP5',at:f(sMerge-30),route:'a'},
  {id:'CP6',at:f(m['down1:out']+30),route:'shared'},
  {id:'CP7',at:f(hp1in-90),route:'shared'},
  {id:'CP8',at:f(hp2out+90),route:'shared'},
  {id:'CP9',at:f(m['s4a:mid']),route:'shared'},
  {id:'CP10',at:f(m['runin:out']+40),route:'shared'},
].sort((a,b)=>a.at-b.at);
// ------------------------------------------------- props, estructuras y zonas
const hpMid=(hp1in+hp2out)/2,s1=0;
const props=[
  // potenciadores (2 nitro + 1 escudo en Ruta A, 1 nitro a la salida de S4)
  {kind:'pickup-nitro',at:f(sSplit+80),offset:-3,scale:1,route:'a'},
  {kind:'pickup-nitro',at:f(sSplit+80),offset:3,scale:1,route:'a'},
  {kind:'pickup-shield',at:f(sSplit+150),offset:0,scale:1,route:'a'},
  {kind:'pickup-nitro',at:f(m['s4b:out']+20),offset:0,scale:1},
  // estructuras
  {kind:'gantry-start',at:f(0),offset:0,scale:1},
  {kind:'gantry-fork',at:f(sSplit-34),offset:0,scale:1},
  {kind:'pergola',at:0.5,offset:0,scale:1,branch:'route-b'},
  {kind:'rock-arch',at:f(sSplit+(sMerge-sSplit)*0.5),offset:-52,scale:1},
  {kind:'pit-building',at:f(L-70),offset:26,scale:1},
  {kind:'grandstand',at:f(30),offset:-24,scale:1},
  {kind:'grandstand-small',at:f(L-150),offset:-26,scale:1},
  {kind:'viewpoint',at:f(hpMid),offset:-34,scale:1},
  {kind:'viewpoint',at:f(sSplit+(sMerge-sSplit)*0.5),offset:36,scale:1},
  {kind:'tent',at:f(L-120),offset:30,scale:1},
  {kind:'tent',at:f(L-104),offset:30,scale:1},
];
const zones=[
  {kind:'tire-wall',from:f(hp1in-30),to:f(hp2out+50),side:outsideSide('hp1'),offset:21,gap:0},
  {kind:'tire-wall',from:f(seg('s4a').from),to:f(seg('s4a').to),side:outsideSide('s4a'),offset:14,gap:0},
  {kind:'tire-wall',from:f(seg('bend48').from+10),to:f(seg('bend48').to-10),side:outsideSide('bend48'),offset:15,gap:0},
  {kind:'barrels',from:f(sSplit-6),to:f(sSplit+10),side:0,offset:0,gap:2},
  {kind:'lamps',from:f(L-135),to:f(40),side:-1,offset:13,gap:27},
  {kind:'palms',from:f(L-140),to:f(m['bend48:out']+40),side:-1,offset:19,gap:14},
  {kind:'palms',from:f(m['left1:in']),to:f(m['playa:in']),side:outsideSide('left2'),offset:16,gap:22},
];
const signage=[
  {at:f(L-50),side:1,kind:'start-lights'},
  {at:f(m['playa:in']-40),side:insideSide('playa'),kind:'chevron-board'},
  {at:f(sSplit-60),side:1,kind:'fork-arrows'},
  {at:f(hp1in-130),side:-1,kind:'distance-board-130'},
  {at:f(hp1in-100),side:-1,kind:'distance-board-100'},
  {at:f(hp1in-10),side:-1,kind:'distance-board-10'},
  {at:f(hp1in-60),side:0,kind:'brake-marks'},
  {at:f(seg('s4a').from-30),side:0,kind:'bank-arrows'},
  {at:f(sSplit-12),side:0,kind:'gore-chevrons'},
  {at:f(m['bend48:out']+40),side:1,kind:'beach-banner'},
];
const def={
  id:'pacific-coast',name:'Pacific Coast',closed:true,width:15,
  terrain:{cell:10,margin:420,seaLevel:0},
  targetLength:2520,controlPoints,widthProfile,bankingProfile,
  shoulder:{width:2.5},curbs,escapes,
  surfaces:[{from:0,to:1,surface:'asphalt'}],
  branches:[{id:'route-b',controlPoints:routeB,splitAt:f(sSplit),mergeAt:f(sMerge),width:10.5,surface:'coastal'}],
  gates,signage,props,zones,
  startGrid:{rows:4,columns:3,spacing:8.5,lateral:4.5},
};
const header=`/**
 * Mapa 01 — Pacific Coast (Blueprint B). GENERADO por tools/m01/generate.js a
 * partir de tools/m01/layout.js (trazado sobre el plano): no editar a mano.
 * Especificación: docs/mapas/M01/M01_track_spec_pacific_coast_blueprint_b.md.
 * Longitud ${L.toFixed(0)} m por la Ruta A; 'route-b' es un ramal abierto cuyo
 * progreso es equivalente al tramo A entre split y merge.
 */
`;
writeFileSync(new URL('../../src/maps/pacific-coast/track-def.js',import.meta.url),
  `${header}export const PACIFIC_COAST=${JSON.stringify(def,null,1)};\n`);
console.log(`track-def.js: ${controlPoints.length} puntos, L=${L.toFixed(1)} m, Ruta A ${(sMerge-sSplit).toFixed(0)} m, B≈${chord.toFixed(0)} m`);
