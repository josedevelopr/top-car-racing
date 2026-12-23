// @ts-nocheck — herramienta de diseño (datos heterogéneos)
/**
 * Layout del M01 Pacific Coast (Blueprint B) trazado SOBRE EL PLANO.
 *
 * Los vértices están en píxeles del plano (`docs/mapas/referencia/
 * vista-aerea-tipo-plano.jpeg`, 2576 px de ancho; la línea de 135 m mide
 * ≈485 px ⇒ ≈3,6 px/m; pero a esa escala el circuito mide ≈1 540 m y la
 * especificación pide ≈2 520 m: se escala el plano a ≈2,2 px/m para respetar la
 * longitud, y las medidas finas (radios, anchos, recta de 135 m) van en metros). Cada vértice lleva un radio de empalme en metros:
 * el trazado son rectas y arcos exactos (los radios de la especificación
 * salen por construcción), no una spline a ojo. Dos transformaciones:
 *  - Sentido: se recorre en el orden de la especificación (S1 → Curva de
 *    Playa → S2 → S3 → S4 → meta), que en el plano es el sentido horario.
 *  - Espejo horizontal: así la recta sale hacia el este, el pit queda a la
 *    izquierda (vista sector-01) y la Curva de Playa gira a la izquierda.
 * Mundo: x este, z sur (como la imagen), giro positivo = a la derecha.
 */
export const PX_PER_M=2.05;
export const START_PX={x:803,y:1165};
// [id, x px, y px, radio m]. Orden = sentido de marcha (horario en el plano).
export const CORNERS=[
  ['start',803,1165,0],
  ['bend48',395,1165,48],          // curva peraltada abajo-izquierda
  ['left1',415,830,150],
  ['left2',350,640,100],
  ['left3',400,470,90],
  ['playa',330,285,34],            // Curva de Playa R≈34
  ['top1',560,300,120],
  ['a-open',760,440,70],           // bifurcación: la Ruta A baja
  ['a-low1',790,760,60],
  ['a-low2',1020,830,90],
  ['a-rise',1240,780,90],
  ['a-close',1345,780,70],         // convergencia
  ['down1',1500,880,90],
  ['hp1',2235,775,13],             // horquilla R=13
  ['hp2',2235,832,13],
  ['ret1',1990,905,70],
  ['s4a',1880,1262,48],            // curva final peraltada
  ['s4b',1640,1275,100],
  ["runin",1080,1168,150],
];
const toWorld=(x,y)=>({x:(START_PX.x-x)/PX_PER_M,z:(y-START_PX.y)/PX_PER_M});
/** Recorre los vértices con empalmes circulares; devuelve puntos, segmentos y marcas. */
export function walk(corners=CORNERS,{pointEvery=10,arcStepDeg=6}={}){
  const V=corners.map(([id,x,y,R])=>({id,R,...toWorld(x,y)}));
  const n=V.length,warn=[];
  const unit=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);return {x:dx/l,z:dz/l,l};};
  const info=V.map((v,i)=>{
    const p=V[(i-1+n)%n],q=V[(i+1)%n],d1=unit(p,v),d2=unit(v,q);
    const cross=d1.x*d2.z-d1.z*d2.x,dot=Math.max(-1,Math.min(1,d1.x*d2.x+d1.z*d2.z));
    const theta=Math.acos(dot),sign=cross>0?1:-1; // +1 = giro a la derecha
    return {d1,d2,theta,sign,t:v.R>0?v.R*Math.tan(theta/2):0};});
  V.forEach((v,i)=>{const j=(i+1)%n,need=info[i].t+info[j].t;
    if(need>info[i].d2.l+0.01)warn.push(`${v.id}→${V[j].id}: tangentes ${need.toFixed(0)} m > tramo ${info[i].d2.l.toFixed(0)} m`);});
  const pts=[],segs=[],marks={};let s=0;
  let cx=V[0].x,cz=V[0].z;pts.push({x:cx,z:cz,s});
  for(let k=1;k<=n;k++){
    const i=k%n,v=V[i],inf=info[i];
    const tx=v.x-inf.d1.x*inf.t,tz=v.z-inf.d1.z*inf.t;      // inicio del arco
    const len=Math.hypot(tx-cx,tz-cz),nst=Math.max(1,Math.round(len/pointEvery)),sS=s;
    for(let q=1;q<=nst;q++){s+=len/nst;pts.push({x:cx+(tx-cx)*q/nst,z:cz+(tz-cz)*q/nst,s});}
    segs.push({id:`${V[(i-1+n)%n].id}>${v.id}`,from:sS,to:s,type:'S'});
    if(i===0)break;
    if(v.R>0&&inf.theta>1e-3){
      marks[`${v.id}:in`]=s;
      const rx=-inf.d1.z,rz=inf.d1.x;                       // vector a la derecha del rumbo
      const ccx=tx+rx*v.R*inf.sign,ccz=tz+rz*v.R*inf.sign;  // centro del arco
      const a0=Math.atan2(tz-ccz,tx-ccx),steps=Math.max(2,Math.ceil(inf.theta*180/Math.PI/arcStepDeg)),sA=s;
      for(let q=1;q<=steps;q++){
        s+=inf.theta*v.R/steps;
        const a=a0+inf.sign*inf.theta*q/steps;
        pts.push({x:ccx+Math.cos(a)*v.R,z:ccz+Math.sin(a)*v.R,s});
        if(q===Math.round(steps/2))marks[`${v.id}:mid`]=s;}
      marks[`${v.id}:out`]=s;
      segs.push({id:v.id,from:sA,to:s,type:'A',R:v.R,turn:inf.sign*inf.theta*180/Math.PI});
      cx=pts[pts.length-1].x;cz=pts[pts.length-1].z;
    }else{cx=tx;cz=tz;}
  }
  pts[pts.length-1]={...pts[0],s};                           // cierre exacto
  return {pts,segs,marks,L:s,warn,V,info};
}
