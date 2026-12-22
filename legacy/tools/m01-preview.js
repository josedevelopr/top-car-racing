// @ts-nocheck — herramienta de diseño
/** Previsualización y métricas del layout del M01. Uso: node tools/m01-preview.js [salida.svg] */
import {writeFileSync} from 'node:fs';
import {walk,PX_PER_M} from './m01-layout.js';
const out=process.argv[2]??'/tmp/m01-layout.svg';
const r=walk();
const {pts}=r;
const xs=pts.map((p)=>p.x),zs=pts.map((p)=>p.z);
const minX=Math.min(...xs)-40,maxX=Math.max(...xs)+40,minZ=Math.min(...zs)-40,maxZ=Math.max(...zs)+40;
const W=maxX-minX,H=maxZ-minZ,k=1400/W;
const P=(p)=>`${((p.x-minX)*k).toFixed(1)},${((p.z-minZ)*k).toFixed(1)}`;
let minGap=Infinity,at=null;
for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){
  const ds=Math.min(pts[j].s-pts[i].s,r.L-(pts[j].s-pts[i].s));if(ds<250)continue;
  const d=Math.hypot(pts[i].x-pts[j].x,pts[i].z-pts[j].z);
  if(d<minGap){minGap=d;at=[+pts[i].s.toFixed(0),+pts[j].s.toFixed(0)];}}
const labels=r.V.map((v)=>`<text x="${((v.x-minX)*k+6).toFixed(0)}" y="${((v.z-minZ)*k-6).toFixed(0)}" fill="#ffd400" font-size="14">${v.id}</text><circle cx="${((v.x-minX)*k).toFixed(0)}" cy="${((v.z-minZ)*k).toFixed(0)}" r="3" fill="#ffd400"/>`).join('');
writeFileSync(out,`<svg xmlns="http://www.w3.org/2000/svg" width="${(W*k).toFixed(0)}" height="${(H*k).toFixed(0)}"><rect width="100%" height="100%" fill="#10243a"/><polyline fill="none" stroke="#6fb7e8" stroke-width="${(15*k).toFixed(1)}" stroke-linejoin="round" opacity=".45" points="${pts.map(P).join(' ')}"/><polyline fill="none" stroke="#fff" stroke-width="2" points="${pts.map(P).join(' ')}"/>${labels}<circle cx="${P(pts[0]).split(',')[0]}" cy="${P(pts[0]).split(',')[1]}" r="7" fill="#e33"/></svg>`);
console.log(JSON.stringify({length:+r.L.toFixed(1),px_per_m:PX_PER_M,bbox:{w:+(W-80).toFixed(0),h:+(H-80).toFixed(0)},minGapM:+minGap.toFixed(1),minGapAtS:at,warnings:r.warn,
 arcs:r.segs.filter((q)=>q.type==='A').map((q)=>`${q.id} R${q.R} ${q.turn.toFixed(0)}°`).join(' | ')},null,1));
