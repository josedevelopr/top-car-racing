import {Vector3, MathUtils, CatmullRomCurve3} from 'three'
import {activeMap as map} from './maps/registry.js'
export const {clamp,lerp}=MathUtils
export const mix=lerp
export const TAU=Math.PI*2
export const LENGTH=map.length, STAGE=map.stage, CHUNK=80, PAVE=4.25, RAIL=4.68
export const sections=map.sections
export const finishName=map.finishName
export const tunnels=map.tunnels
export const bridges=map.bridges
export const towns=map.towns
export const creeks=map.creeks
export const forests=map.forests
// A map may bring its own road: a circuit is banked and walled, with its own
// width. Without one this is the two-lane mountain road, crowned at the centre.
const road=map.road??null
export const crown=road?0:.00117
export const dry=!!map.dry
export const traffic=map.traffic!==false
// Donde un ramal comparte boca con la vía principal, los dos corredores son uno.
let joint=null
export const pave=road?(d,side)=>joint?joint.pave(d,side,road.half(d)):road.half(d):()=>PAVE
// Distance from the centre line to the wall face on one side (+1 right).
export const walls=road?(d,side)=>joint?joint.rail(d,side,road.rail(d,side)):road.rail(d,side):null
export const ranges=(d,arr,pad=0)=>{
  for(let i=0;i<arr.length;i++){
    const a=arr[i]
    if(d<a[0]-pad)return null
    if(d<=a[1]+pad)return a
  }
  return null
}
export function smooth(a,b,x){
  const f=clamp((x-a)/(b-a),0,1)
  return f*f*(3-2*f)
}
export function blend(d,list,pad){
  const m=ranges(d,list,pad)
  return m?smooth(-pad,0,Math.min(d-m[0],m[1]-d)):0
}
export function random(seed){
  let x=seed|0
  return ()=>{
    x=x+0x6d2b79f5|0
    let t=Math.imul(x^x>>>15,1|x)
    t=t+Math.imul(t^t>>>7,61|t)^t
    return ((t^t>>>14)>>>0)/4294967296
  }
}
function hash(i){
  let k=Math.imul(i^0x51b7028f,0x68e31da4)
  k=Math.imul(k^(k>>>14),0x1b56c4e9)
  return ((k^k>>>13)>>>0)/2147483648-1
}
export function noise(x,z){
  const i=Math.floor(x),j=Math.floor(z),fx=smooth(0,1,x-i),fz=smooth(0,1,z-j)
  const k=i+j*9311
  return mix(mix(hash(k),hash(k+1),fx),mix(hash(k+9311),hash(k+9312),fx),fz)
}
// En circuitos la línea de meta puede estar unos metros por delante de la salida.
export const LINE=map.line??0
export const stageAt=d=>clamp(Math.floor((d-LINE)/STAGE),0,sections.length-1)
export function timeStr(t){
  if(!(t>=0)||!Number.isFinite(t))return '–:––.–––'
  const ms=Math.floor(t*1000+1e-6)
  return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0')
}
// All world queries share the same arc length table. Positive offset is the uphill shoulder.
// A circuit stores one lap; distance keeps growing and only the lookups wrap.
const loop=map.loop??null
const pad=1600, size=loop?loop.lap:LENGTH+pad*2+10
const X=new Float64Array(size), Z=new Float64Array(size), Y=new Float64Array(size),
      A=new Float64Array(size), K=new Float64Array(size), S=new Float64Array(size), B=new Float64Array(size)
function sampleSpline(points,d,i){
  const [a,y]=points[i], [b,t]=points[i+1], [c,r]=points[Math.max(0,i-1)], [e,q]=points[Math.min(i+2,points.length-1)]
  const f=(d-a)/(b-a)
  const m0=(t-r)*(b-a)/(b-c),m1=(q-y)*(b-a)/(e-a)
  return mix(y,t,f*f*(3-2*f))+f*(1-f)*((1-f)*m0-f*m1)
}
function buildPath(){
  const nodes=map.path.heading.slice()
  const rng=random(map.path.seed)
  let [d,a]=nodes[nodes.length-1]
  while(d<LENGTH+pad+20){
    const sec=stageAt(d)
    const twist=map.path.twist[sec]
    const b=rng()>.73?a*.48+(rng()-.5)*.51:-Math.sign(a||1)*(.15+rng()*.57)*twist
    const span=Math.max(Math.abs(a-b)*map.path.span[sec],(74+rng()**2*125)/twist)
    d+=span
    nodes.push([d,b]);a=b
    if(rng()<.21){
      d+=28+26*rng()
      a*=.945; nodes.push([d,a])
    }
  }
  let gi=0,hi=0
  for(let i=0;i<size;i++){
    const d=i-pad
    while(d>nodes[gi+1][0])gi++
    while(d>map.elevation[hi+1][0])hi++
    A[i]=sampleSpline(nodes,d,gi)
    Y[i]=sampleSpline(map.elevation,d,hi)+1.55*Math.sin(.019*d+.16)+.8*Math.sin(.0083*d+.51)+.117*Math.sin(d*.047)
    if(i>0){
      const theta=(A[i-1]+A[i])*.5
      const len=Math.sqrt(1-(Y[i]-Y[i-1])**2)
      X[i]=X[i-1]+Math.sin(theta)*len;Z[i]=Z[i-1]-Math.cos(theta)*len
    }
  }
  for(let i=1;i<size-1;i++){
    S[i]=(Y[i+1]-Y[i-1])*.5
    K[i]=(A[i+1]-A[i-1])*.5
    B[i]=clamp((A[Math.min(size-1,i+15)]-A[Math.max(0,i-15)])*-.114,-.065,.065)
  }
  const ox=X[pad],oz=Z[pad]
  for(let i=0;i<size;i++){X[i]-=ox;Z[i]-=oz}
}
// Heading gained in one lap (±2π), so it stays continuous across the line.
let turn=0
// Traslado que deja el inicio de la vuelta en el origen del mundo.
const origin={x:0,z:0}
function buildLoop(){
  const curve=new CatmullRomCurve3(loop.points.map(p=>new Vector3(...p)),true,'centripetal')
  curve.arcLengthDivisions=size*4
  const at=Array.from({length:size},(_,i)=>curve.getPointAt(i/size))
  const next=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))
  at.forEach((p,i)=>{
    const before=at[(i+size-1)%size],after=at[(i+1)%size]
    const a=Math.atan2(after.x-before.x,before.z-after.z)
    X[i]=p.x-at[0].x;Y[i]=p.y;Z[i]=p.z-at[0].z
    A[i]=i?next(A[i-1],a):a
  })
  origin.x=at[0].x;origin.z=at[0].z
  turn=next(A[size-1],A[0])-A[0]
  const wrapped=(data,i,gain)=>i<0?data[i+size]-gain:i>=size?data[i-size]+gain:data[i]
  for(let i=0;i<size;i++){
    S[i]=(wrapped(Y,i+1,0)-wrapped(Y,i-1,0))*.5
    K[i]=(wrapped(A,i+1,turn)-wrapped(A,i-1,turn))*.5
    B[i]=road?road.bank(i):clamp((wrapped(A,i+15,turn)-wrapped(A,i-15,turn))*-.114,-.065,.065)
  }
}
if(loop)buildLoop();else buildPath()
function get(data,d){
  if(loop){
    const w=((d%size)+size)%size,i=Math.floor(w)%size,j=(i+1)%size
    return mix(data[i],data[j]+(data===A&&j===0?turn:0),w-Math.floor(w))
  }
  const a=clamp(d+pad,1,size-3),i=Math.floor(a);return mix(data[i],data[i+1],a-i)
}
export const heading=d=>get(A,d)+(loop?Math.floor(d/size)*turn:0), grade=d=>get(S,d), altitude=d=>get(Y,d), curve=d=>get(K,d), bank=d=>get(B,d)
export function roadPoint(d,l=0,h=0,target=new Vector3()){
  const a=heading(d)
  return target.set(get(X,d)+l*Math.cos(a),get(Y,d)+h+l*bank(d),get(Z,d)+l*Math.sin(a))
}
export function direction(d,target=new Vector3()){
  const a=heading(d)
  return target.set(Math.sin(a),grade(d),-Math.cos(a)).normalize()
}
export function sidePoint(d,l,h=0,target=new Vector3()){
  const limited=clamp(l,-32,32)
  roadPoint(d,limited,h,target)
  target.x+=l-limited
  return target
}
export const creekExtent=d=>blend(d,creeks,31)
export const creekWidth=d=>10.84+1.38*noise(d*.034,932)+.516*noise(d*.093,388)
// Sample the longitudinal profile through a monotone warp. Closely
// spaced contours form little pools and rapids without reversing the flow.
export const creekHead=d=>altitude(d+1.538*Math.sin(.45*d)+.171*Math.sin(1.34*d))-.388+bank(d)*5.25
// Uneven banks left by the plough. Their height also controls the snow
// coverage in the ground material. Keep the kerbs and bridge joints clear.
export function drift(d,l){
  if(d<16732||d>18344)return 0
  const width=Math.abs(l)
  if(width<4.53||width>8.38)return 0
  const verge=smooth(4.53,5.25,width)*(1-smooth(5.41,8.38,width))
  const line=smooth(16732,16926,d)*(1-smooth(17980,18344,d))*(1-blend(d,bridges,35))
  const pile=noise(d*.056,Math.sign(l)*8+.047*width)+.313*noise(d*.311,l*.651)
  return (.023+.287*smooth(-.223,.794,pile))*line*verge
}
export function terrainHeight(d,l){
  // The circuit world draws its own ground; effects only need the run-off.
  if(road)return altitude(d)+bank(d)*clamp(l,-32,32)-.038
  if(l< -32){
    // Continue the road section down to the actual water level. The old
    // profile resumed climbing offshore and was cut off at a constant
    // offset, leaving angular yellow wedges across the mouth of a bay.
    if(l<=-166)return -7
    const edge=terrainHeight(d,-32)
    if(edge<0)return -7
    const wood=blend(d,forests,76)
    const broad=noise(d*.0082,62.59),bay=noise(d*.021,19.36)
    const span=clamp(7+Math.pow(edge,.863)*1.32+wood*18+broad*18+bay*9,13,142)
    const x=-l-32
    const along=noise(d*.052,x*.039)+.47*noise(d*.119,x*.092)
    const f=(x+smooth(0,22,x)*(along*4.32+2.35*noise(d*.155,x*.182)))/span
    const rough=(3.47*along+7.82*broad+4.31*bay+2.64*noise(d*.029,x*.031))*smooth(0,13,x)
    // Shadowed ribs alternate with lower coves. Even in heavily wooded
    // areas the outermost points meet the lake on an irregular contour.
    const rib=1.-Math.abs(noise(.034*d+x*.006,x*.032))
    // Vertical curtains at the end of a gallery used to read as straight
    // triangular ramps across the lake. Interleave a short crest, steeper
    // joint faces and a longer foot of loose stone. The surface still
    // shares its first point with the regularly spaced verge survey.
    const cap=smooth(47,108,edge)
    const fault=noise(d*.031+x*.014,104.31+x*.022)
    const offset=.107*cap*fault+.041*noise(d*.137,x*.053)
    const front=f+offset*smooth(0,.26,f)
    const scar=.221*smooth(-.04,.261,front)+.493*smooth(.192,.424,front)+
               .213*smooth(.373,.767,front)+.073*smooth(.61,.931,front)
    const fall=mix(f,scar,.802*cap*smooth(0,7,x))
    const fluting=(rib-.558)*6.7+noise(d*.162,x*.263)*2.61
    const base=rough*(1.-smooth(.78,1.08,f))
    const shoulder=smooth(0,.157,f)*(1.-smooth(.54,1.,f))
    const y0=edge*(1.-fall)+base+shoulder*(rib*7.9-6.+cap*fluting*1.72)
    return mix(clamp(y0,-7,Math.max(6,edge+3)), -7, smooth(107,134,x))
  }
  const a=Math.max(0,Math.abs(l)-PAVE)
  const rocky=(noise(d/21,l/9)+.55*noise(d/7,l/3)+.2*noise(d/2,l/1.26))*Math.min(3.1,.07+a*.128)
  const viaduct=blend(d,bridges,24)
  const village=blend(d,towns,32)
  const wood=blend(d,forests,76)
  const cliff=blend(d,tunnels,35)
  const gradeBias=bank(d)*clamp(l,-32,32)
  let height
  if(l>0){
    const strength=.87+.31*Math.cos(d*.021)+.56*noise(d/83,15)
    height=.043+Math.max(0,a-.95)*(.78+.36*strength)*Math.max(.16,strength)
    height+=rocky+.14*noise(d*.24,l*.2)
    height+=smooth(.6,10,a)*cliff*11.6
    height=mix(height,Math.max(0,a-14)*1.07+.01+rocky*.16,village)
    if(d>3686&&d<5296&&l<21){
      const ext=creekExtent(d)
      if(ext>0){
        const end=creekWidth(d)
        const channel=smooth(5.03,6.55,l)*(1-smooth(end-1.62,end+.57,l))
        const flood=creekHead(d)-altitude(d)-gradeBias-.44+rocky*.212
        const rise=.113+Math.max(0,l-end)*(.87+strength*.722)+rocky*.678
        const slope=mix(rise,height,smooth(end+2.35,20.,l))
        height=mix(height,mix(slope,flood,channel),ext*smooth(4.93,5.51,l))
      }
    }
  }else{
    const slope=1.09+.35*noise(d*.009,52)
    height=.01-Math.max(0,a-1.11)*slope+rocky
    height=mix(height,Math.max(0,a-1.32)*(.35+noise(d*.019,42)*.32)+rocky*1.29,wood*.98)
    height=mix(height,.01+rocky*.11-Math.max(0,a-14)*1.17,village*.78)
    height=mix(height,Math.max(0,a-.33)*1.41+rocky+11*smooth(.8,8,a),cliff)
  }
  const y=altitude(d)+gradeBias-.038+smooth(0,.84,a)*height+drift(d,l)
  // The cut under a bridge is full width beneath the deck. Farther
  // out, gullies meet it at oblique angles. Keep the abutments fixed.
  const west=smooth(10,32,-l)
  let notch=viaduct
  if(west&&ranges(d,bridges,56)){
    const swale=blend(d,bridges,39+12*noise(d*.038,l*.147))
    notch=mix(viaduct,swale,west)
  }
  let final=mix(y,Math.min(-3,y-51),notch)
  if(l>25){
    const p=sidePoint(d,l)
    const n=noise(p.x*.006,p.z*.006)
    const far=altitude(d)+10+Math.min(126,l*.433)*(.68+.56*n)+noise(d*.019,l*.052)*6
    final=mix(final,far,smooth(25,84,l))
  }
  if(l< -29)final-=(-(l+29)/54)*Math.max(0,final+5)*.81
  return final
}
export function groundPoint(d,l,h=0){
  const v=sidePoint(d,l);v.y=terrainHeight(d,l)+h
  return v
}
export function tunnelShade(d){
  const m=ranges(d,tunnels,9)
  return m?smooth(-7,9,Math.min(d-m[0],m[1]-d)):0
}

// ------------------------------------------------------------------- ramales
// Un circuito puede declarar un camino alternativo (`map.fork`, la Ruta B) que
// comparte la distancia d de la vuelta entre `split` y `merge`. Cada auto lo
// toma o no según su `alt` (ver branch.js). Todas las consultas del ramal
// devuelven la vía principal fuera de ese tramo, así que sirven para mirar
// por delante. Las distancias propias del ramal son sus «metros» m.
const mainRoad={
  alt:0,heading,grade,altitude,curve,bank,roadPoint,direction,pave,walls,
  shade:tunnelShade,stretch:()=>1,surface:road?.surface??null
}
function buildFork(fork){
  const path=new CatmullRomCurve3(fork.points.map(p=>new Vector3(...p)),false,'centripetal')
  path.arcLengthDivisions=fork.points.length*32
  const length=path.getLength(),n=Math.round(length),step=length/n
  const table=()=>new Float64Array(n+1)
  const Xb=table(),Yb=table(),Zb=table(),Ab=table(),Kb=table(),Sb=table()
  for(let i=0;i<=n;i++){
    const p=path.getPointAt(i/n)
    Xb[i]=p.x-origin.x;Yb[i]=p.y;Zb[i]=p.z-origin.z
  }
  const {split,merge}=fork
  const next=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))
  for(let i=0;i<=n;i++){
    const a=Math.max(0,i-1),b=Math.min(n,i+1)
    Ab[i]=next(i?Ab[i-1]:get(A,split),Math.atan2(Xb[b]-Xb[a],Zb[a]-Zb[b]))
  }
  for(let i=0;i<=n;i++){
    const a=Math.max(0,i-1),b=Math.min(n,i+1)
    Kb[i]=(Ab[b]-Ab[a])/((b-a)*step)
  }
  // Metros del ramal para cada metro de vuelta: a la par en las bocas y
  // comprimido en medio, para que ambos caminos lleguen a la vez al final.
  const span=merge-split,ease=Math.min(90,span*.14),fade=Math.min(60,span*.1)
  const middle=(length-2*ease-fade)/(span-2*ease-fade)
  const head=x=>{
    if(x<=ease)return x
    if(x>=ease+fade)return ease+fade+(middle-1)*fade*.5+middle*(x-ease-fade)
    const t=(x-ease)/fade
    return x+(middle-1)*fade*(t*t*t-.5*t*t*t*t)
  }
  const along=x=>x<=span*.5?head(x):length-head(span-x)
  const back=m=>{
    let lo=0,hi=span
    for(let i=0;i<36;i++){const mid=(lo+hi)*.5;if(along(mid)<m)lo=mid;else hi=mid}
    return (lo+hi)*.5
  }
  const local=d=>((d%size)+size)%size
  // Metros del ramal a la distancia d, o -1 fuera de su tramo.
  const metres=d=>{const u=local(d);return u>=split&&u<=merge?along(u-split):-1}
  const sample=(data,m)=>{const f=clamp(m/step,0,n),i=Math.min(n-1,Math.floor(f));return mix(data[i],data[i+1],f-i)}
  const headingB=d=>{const m=metres(d);return m<0?heading(d):sample(Ab,m)+Math.floor(d/size)*turn}
  const gradeB=d=>{const m=metres(d);return m<0?grade(d):sample(Sb,m)}
  const nearestMetre=p=>{
    let best=Infinity,found=0
    for(let i=0;i<=n;i++){const q=(Xb[i]-p.x)**2+(Zb[i]-p.z)**2;if(q<best){best=q;found=i}}
    // Ajuste sobre la tangente: la proyección, no la muestra más cercana.
    const a=Ab[found]
    return clamp(found*step+(p.x-Xb[found])*Math.sin(a)-(p.z-Zb[found])*Math.cos(a),0,length)
  }
  // Desplazamiento lateral del ramal visto desde la principal en la vuelta u.
  const probe=new Vector3()
  const lateral=u=>{
    roadPoint(u,0,0,probe)
    const a=heading(u),m=nearestMetre(probe)
    return (sample(Xb,m)-probe.x)*Math.cos(a)+(sample(Zb,m)-probe.z)*Math.sin(a)
  }
  const reach=Math.min(200,span*.4)
  const side=Math.sign(lateral(split+reach*.8))||1
  const out=[],back2=[]
  for(let i=0;i<=reach;i++){out.push(lateral(split+i));back2.push(lateral(merge-i))}
  // La nariz es donde los muros de los dos corredores dejan de tocarse.
  const apart=(u,off)=>Math.abs(off)>road.rail(u,side)+fork.rail(along(u-split),-side)+.6
  const noseAt=(list,u0,dir)=>{
    const i=list.findIndex((off,k)=>k>8&&apart(u0+dir*k,off))
    if(i<0)throw Error('Fork never separates from the main road')
    return u0+dir*i
  }
  const noseOut=noseAt(out,split,1),noseIn=noseAt(back2,merge,-1)
  const offset=u=>{
    const inOut=u<=split+reach,x=clamp(inOut?u-split:merge-u,0,reach-1),i=Math.floor(x)
    const list=inOut?out:back2
    return mix(list[i],list[i+1],x-i)
  }
  // En las bocas el ramal va a ras de la principal (misma cota y peralte) y
  // recupera su perfil propio pasada la nariz.
  const level=u=>u<split||u>merge?0:Math.max(1-smooth(noseOut,noseOut+60,u),smooth(noseIn-60,noseIn,u))
  for(let i=0;i<=n;i++){
    const u=split+back(i*step),w=level(u)
    if(w>0)Yb[i]=mix(Yb[i],altitude(u)+bank(u)*offset(u),w)
  }
  for(let i=0;i<=n;i++){
    const a=Math.max(0,i-1),b=Math.min(n,i+1)
    Sb[i]=(Yb[b]-Yb[a])/((b-a)*step)
  }
  const bankB=d=>metres(d)<0?bank(d):bank(d)*level(local(d))
  const joined=u=>u>=split&&u<noseOut||u>noseIn&&u<=merge
  // En las bocas cada camino llega hasta el muro exterior del otro: la vía
  // principal hacia el lado del ramal y el ramal hacia el lado contrario.
  const widen=(toward,extra)=>(d,s,base)=>{
    const u=local(d)
    return s===toward&&joined(u)?Math.max(base,Math.abs(offset(u))+extra(u,s)):base
  }
  joint={
    rail:widen(side,(u,s)=>fork.rail(along(u-split),s)),
    pave:widen(side,u=>fork.half(along(u-split)))
  }
  const inner={
    rail:widen(-side,(u,s)=>road.rail(u,s)),
    pave:widen(-side,u=>road.half(u))
  }
  const tunnel=fork.tunnel
  return {
    alt:1,split,merge,length,side,noseOut,noseIn,tunnel,offset,along,back,metres,nearestMetre,
    heading:headingB,grade:gradeB,
    altitude:d=>{const m=metres(d);return m<0?altitude(d):sample(Yb,m)},
    curve:d=>{const m=metres(d);return m<0?curve(d):sample(Kb,m)},
    bank:bankB,
    roadPoint(d,l=0,h=0,target=new Vector3()){
      const m=metres(d)
      if(m<0)return roadPoint(d,l,h,target)
      const a=headingB(d)
      return target.set(sample(Xb,m)+l*Math.cos(a),sample(Yb,m)+h+l*bankB(d),sample(Zb,m)+l*Math.sin(a))
    },
    direction(d,target=new Vector3()){
      const a=headingB(d)
      return target.set(Math.sin(a),gradeB(d),-Math.cos(a)).normalize()
    },
    // Punto del ramal por sus propios metros (decorado, muros y pruebas).
    point(m,l=0,h=0,target=new Vector3()){
      const a=sample(Ab,m)
      return target.set(sample(Xb,m)+l*Math.cos(a),sample(Yb,m)+h,sample(Zb,m)+l*Math.sin(a))
    },
    angle:m=>sample(Ab,m),
    pave:(d,s)=>{const m=metres(d);return m<0?pave(d,s):inner.pave(d,s,fork.half(m))},
    walls:(d,s)=>{const m=metres(d);return m<0?walls(d,s):inner.rail(d,s,fork.rail(m,s))},
    shade:d=>{
      const m=metres(d)
      if(m<0||!tunnel)return tunnelShade(d)
      return smooth(-7,9,Math.min(m-tunnel.from,tunnel.to-m))
    },
    stretch:d=>{
      const u=local(d)
      if(u<split||u>merge)return 1
      return 1+(middle-1)*smooth(ease,ease+fade,Math.min(u-split,merge-u))
    },
    surface:fork.surface?(d,l)=>{const m=metres(d);return m<0?mainRoad.surface?.(d,l):fork.surface(m,l)}:mainRoad.surface
  }
}
export const forkRoad=loop&&map.fork?buildFork(map.fork):null
export {mainRoad}
/** El camino que sigue un auto: la principal o el ramal que ha tomado. */
export const roadOf=car=>car?.alt&&forkRoad?forkRoad:mainRoad
