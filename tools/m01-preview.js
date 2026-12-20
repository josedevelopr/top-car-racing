// @ts-nocheck — herramienta de diseño (datos heterogéneos)
/** Previsualización y métricas del layout del M01 (herramienta de diseño). */
import {writeFileSync} from 'node:fs';
import {solve} from './m01-layout.js';
const out=process.argv[2]??'/tmp/m01-layout.svg';
const r=solve((await import('./m01-layout.js')).PRIMS);
const {pts}=r;
const xs=pts.map((p)=>p.x),zs=pts.map((p)=>p.z);
const minX=Math.min(...xs)-40,maxX=Math.max(...xs)+40,minZ=Math.min(...zs)-40,maxZ=Math.max(...zs)+40;
const W=maxX-minX,H=maxZ-minZ,k=1400/W;
const P=(p)=>`${((p.x-minX)*k).toFixed(1)},${((p.z-minZ)*k).toFixed(1)}`;
// distancia mínima entre tramos no contiguos (>150 m de arco)
let minGap=Infinity,at=null;
for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
  const ds=Math.min(pts[j].s-pts[i].s,r.end.s-(pts[j].s-pts[i].s));
  if(ds<320)continue;
  const d=Math.hypot(pts[i].x-pts[j].x,pts[i].z-pts[j].z);
  if(d<minGap){minGap=d;at=[pts[i].s,pts[j].s];}}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${(W*k).toFixed(0)}" height="${(H*k).toFixed(0)}"><rect width="100%" height="100%" fill="#10243a"/><polyline fill="none" stroke="#6fb7e8" stroke-width="${(15*k).toFixed(1)}" stroke-linejoin="round" opacity=".45" points="${pts.map(P).join(' ')} ${P(pts[0])}"/><polyline fill="none" stroke="#fff" stroke-width="2" points="${pts.map(P).join(' ')} ${P(pts[0])}"/><circle cx="${P(pts[0]).split(',')[0]}" cy="${P(pts[0]).split(',')[1]}" r="6" fill="#ffd400"/>${Object.entries(r.marks).map(([n,s])=>{const q=pts.reduce((a,p)=>Math.abs(p.s-s)<Math.abs(a.s-s)?p:a);const [px,py]=P(q).split(',');return `<text x="${px}" y="${py}" fill="#ffd400" font-size="16">${n}</text>`;}).join('')}</svg>`;
writeFileSync(out,svg);
console.log(JSON.stringify({length:+r.end.s.toFixed(1),closure:{x:+r.end.x.toFixed(2),z:+r.end.z.toFixed(2),y:+r.end.y.toFixed(2),thetaDeg:r.end.theta},
 turnTotal:r.turnTotal,bbox:{w:+(W-80).toFixed(0),h:+(H-80).toFixed(0)},minGapM:+minGap.toFixed(1),minGapAtS:at,
 free:r.prims.filter((p)=>p.free).map((p)=>({id:p.id,len:+p.len.toFixed(1)})),
 closeGrade:r.prims.filter((p)=>p.id==='link-a').map((p)=>+p.grade.toFixed(2)),
 marks:Object.fromEntries(Object.entries(r.marks).map(([k2,v])=>[k2,+v.toFixed(0)]))},null,1));
