// @ts-nocheck — herramienta de diseño
/** Previsualización y métricas del layout del M02. Uso: node tools/m02/preview.js [salida.svg] */
import {writeFileSync} from 'node:fs'
import {layout,TUNNEL_X,BRIDGE_X,START_PX} from './layout.js'

const out=process.argv[2]??'/tmp/m02-layout.svg'
const {k,main,branch,split,merge}=layout()
const toPx=p=>[p.x*k+START_PX.x,p.z*k+START_PX.y]
const line=pts=>pts.map(p=>toPx(p).map(v=>v.toFixed(1)).join(',')).join(' ')
// Separación mínima entre tramos no contiguos de la vuelta.
let gap=Infinity,at=null
for(let i=0;i<main.pts.length;i+=2)for(let j=i+2;j<main.pts.length;j+=2){
  const ds=Math.min(main.pts[j].s-main.pts[i].s,main.L-(main.pts[j].s-main.pts[i].s))
  if(ds<120)continue
  const d=Math.hypot(main.pts[i].x-main.pts[j].x,main.pts[i].z-main.pts[j].z)
  if(d<gap){gap=d;at=[+main.pts[i].s.toFixed(0),+main.pts[j].s.toFixed(0)]}
}
const mark=(p,colour,text)=>{const [x,y]=toPx(p);return `<circle cx="${x}" cy="${y}" r="9" fill="${colour}"/><text x="${x+12}" y="${y-8}" fill="${colour}" font-size="24">${text}</text>`}
const near=(s,path=main)=>path.pts.reduce((b,p)=>Math.abs(p.s-s)<Math.abs(b.s-s)?p:b)
writeFileSync(out,`<svg xmlns="http://www.w3.org/2000/svg" width="1344" height="756" viewBox="0 0 2688 1512"><rect width="100%" height="100%" fill="#10243a"/>
<polyline fill="none" stroke="#c9855a" stroke-width="${14.5*k}" stroke-linejoin="round" opacity=".55" points="${line(main.pts)}"/>
<polyline fill="none" stroke="#7a8699" stroke-width="${11*k}" stroke-linejoin="round" opacity=".7" points="${line(branch.pts)}"/>
<polyline fill="none" stroke="#fff" stroke-width="3" points="${line(main.pts)}"/><polyline fill="none" stroke="#ffd400" stroke-width="3" points="${line(branch.pts)}"/>
${mark(near(0),'#e33','start')}${mark(near(split),'#0f0','split')}${mark(near(merge),'#0ff','merge')}
<line x1="${TUNNEL_X[0]}" y1="500" x2="${TUNNEL_X[0]}" y2="900" stroke="#f80" stroke-width="3"/><line x1="${TUNNEL_X[1]}" y1="450" x2="${TUNNEL_X[1]}" y2="850" stroke="#f80" stroke-width="3"/>
<line x1="${BRIDGE_X[0]}" y1="1150" x2="${BRIDGE_X[0]}" y2="1350" stroke="#f80" stroke-width="3"/><line x1="${BRIDGE_X[1]}" y1="1100" x2="${BRIDGE_X[1]}" y2="1300" stroke="#f80" stroke-width="3"/>
</svg>`)
// Separación entre los dos caminos fuera de las bocas.
let sep=Infinity,sepAt=0
for(const q of branch.pts){
  if(q.s<110||q.s>branch.L-110)continue
  for(const p of main.pts){
    const d=Math.hypot(p.x-q.x,p.z-q.z)
    if(d<sep){sep=d;sepAt=+q.s.toFixed(0)}
  }
}
console.log(JSON.stringify({branchSeparationM:+sep.toFixed(1),branchSeparationAtS:sepAt,pxPerM:+k.toFixed(3),lap:+main.L.toFixed(1),branch:+branch.L.toFixed(1),
  routeASpan:+(merge-split).toFixed(1),split:+split.toFixed(1),merge:+merge.toFixed(1),minGapM:+gap.toFixed(1),minGapAtS:at,
  warnings:[...main.warn,...branch.warn],
  arcs:main.segs.filter(q=>q.type==='A').map(q=>`${q.id} R${q.R} ${q.turn.toFixed(0)}° @${q.from.toFixed(0)}-${q.to.toFixed(0)}`),
  straights:main.segs.filter(q=>q.type==='S'&&q.to-q.from>60).map(q=>`${q.id} ${(q.to-q.from).toFixed(0)} m @${q.from.toFixed(0)}`),
  branchArcs:branch.segs.filter(q=>q.type==='A').map(q=>`${q.id} R${q.R} ${q.turn.toFixed(0)}° @${q.from.toFixed(0)}-${q.to.toFixed(0)}`)},null,1))
