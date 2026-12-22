import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {rng,lerp,smoothstep,noise2,makeCanvas} from './util.js';
/**
 * Props instanciados del M01 (solo vista): muros de neumáticos, barriles
 * en la punta de la bifurcación, palmeras y selva (corteza PBR + hojas con
 * alfa), rocas costeras y farolas. Cada familia es 1–2 InstancedMesh.
 * El relleno de selva usa un PRNG sembrado: el mapa es idéntico en cada carga.
 */
const tanB=(m)=>Math.tan(m.banking??0);
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_c=new THREE.Color();
function put(mesh,i,x,y,z,{ry=0,rx=0,rz=0,s=1,sx=s,sy=s,sz=s,color=null}={}){
  _m.compose(_p.set(x,y,z),_q.setFromEuler(_e.set(rx,ry,rz,'YXZ')),_s.set(sx,sy,sz));
  mesh.setMatrixAt(i,_m);if(color)mesh.setColorAt(i,_c.set(color));}
function instanced(geo,mat,n,{shadow=false}={}){
  const mesh=new THREE.InstancedMesh(geo,mat,Math.max(n,1));mesh.count=n;
  mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.frustumCulled=false;return mesh;}
const zonesOf=(track,kind)=>(track.def.zones??[]).filter((z)=>z.kind===kind);
function* along(track,z,gap){
  const L=track.length,a=z.from*L,b=(z.to<z.from?z.to+1:z.to)*L;
  for(let s=a;s<=b;s+=gap)yield ((s%L)+L)%L;}
/** Punta de la bifurcación: donde los bordes de la Ruta A y la B dejan de solaparse. */
export function goreTip(track){
  const b=track.branches[0];if(!b)return null;
  for(const bs of b.samples){
    const m=track.sampleAt(bs.s),d=(bs.x-m.x)*m.nx+(bs.z-m.z)*m.nz,sg=Math.sign(d)||1;
    const gap=Math.abs(d)-m.halfWidth-bs.halfWidth;
    if(gap>=0.4){const off=sg*(m.halfWidth+gap/2);
      return {x:m.x+m.nx*off,y:m.y+tanB(m)*off,z:m.z+m.nz*off,heading:m.heading,side:sg,s:m.s,gap};}}
  return null;}
function foliageTexture(){
  const c=makeCanvas(128,128);if(!c)return null;const ctx=c.getContext('2d'),r=rng(3);
  ctx.fillStyle='#3a5f2c';ctx.fillRect(0,0,128,128);
  for(let i=0;i<900;i++){const g=Math.floor(60+r()*80);ctx.fillStyle=`rgb(${Math.floor(g*0.55)},${g+30},${Math.floor(g*0.35)})`;
    ctx.beginPath();ctx.ellipse(r()*128,r()*128,2+r()*4,1+r()*3,r()*Math.PI,0,7);ctx.fill();}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;}
function frondTexture(){
  const c=makeCanvas(128,256);if(!c)return null;const ctx=c.getContext('2d');
  ctx.clearRect(0,0,128,256);
  const grd=ctx.createLinearGradient(0,256,0,0);grd.addColorStop(0,'#2d5a1f');grd.addColorStop(1,'#5c8f33');
  ctx.strokeStyle='#294d1b';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(64,256);ctx.lineTo(64,6);ctx.stroke();
  ctx.strokeStyle=grd;ctx.lineWidth=3.2;
  for(let y=252;y>8;y-=5.5){const t=1-y/256,len=Math.sin(Math.PI*Math.pow(Math.max(t,0.001),0.65))*58+4;
    for(const sg of [-1,1]){ctx.beginPath();ctx.moveTo(64,y);ctx.quadraticCurveTo(64+sg*len*0.55,y-9,64+sg*len,y+8);ctx.stroke();}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
const flat=(g)=>g.index?g.toNonIndexed():g;
function paint(g,hex){const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);
  for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;}
function palmGeometry(){
  const trunk=new THREE.CylinderGeometry(0.17,0.3,9,8,9,true);
  const p=trunk.attributes.position,uv=trunk.attributes.uv;
  for(let i=0;i<p.count;i++){const t=(p.getY(i)+4.5)/9;p.setX(i,p.getX(i)+1.6*t*t);p.setY(i,p.getY(i)+4.5);
    uv.setXY(i,uv.getX(i)*2,uv.getY(i)*4.5);}
  trunk.computeVertexNormals();
  const parts=[],N=11,SEG=6,topX=1.6,topY=9.0;
  for(let f=0;f<N;f++){
    const ang=f/N*Math.PI*2+(f%2)*0.25,len=3.6+((f*37)%10)/10*1.4,pos=[],uvs=[],idx=[];
    for(let j=0;j<=SEG;j++){
      const t=j/SEG,r=len*t,y=0.55*len*Math.sin(1.35*t*1.4)-0.65*len*t*t*0.9;
      const w=(1.25*Math.sin(Math.PI*Math.pow(Math.max(t,0.001),0.65))*(1-0.25*t)+0.05);
      for(const sg of [-1,1]){pos.push(r,y+Math.abs(sg)*w*0.12,sg*w*0.5);uvs.push(sg<0?0:1,t);}}
    for(let j=0;j<SEG;j++){const a=j*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));g.setIndex(idx);g.computeVertexNormals();
    g.rotateY(ang);g.translate(topX,topY,0);parts.push(g);}
  return {trunk,fronds:mergeGeometries(parts)};}
function treeGeometry(){
  const parts=[];
  const t=flat(new THREE.CylinderGeometry(0.22,0.34,4.4,5));t.translate(0,2.2,0);parts.push(paint(t,'#5a4632'));
  /** @type {[number,number,number,number,string][]} */
  const blobs=[[0,5.4,0,2.7,'#9ec07a'],[1.5,4.3,0.7,1.9,'#b4cf8f'],[-1.3,4.5,-0.6,2.0,'#86ad66']];
  for(const [x,y,z,r,hex] of blobs){
    const g=flat(new THREE.IcosahedronGeometry(r,1));g.scale(1,0.82,1);g.translate(x,y,z);parts.push(paint(g,hex));}
  return mergeGeometries(parts);}
export function buildProps({track,mats,terrain,group}){
  const rand=rng(11),L=track.length,def=track.def;
  // ---------------- muros de neumáticos (rojo/blanco), 2 filas x 3 de alto
  const tireSlots=[];
  for(const z of zonesOf(track,'tire-wall'))for(const s of along(track,z,0.88)){
    const m=track.sampleAt(s),sh=z.side>0?m.shoulderPos:m.shoulderNeg;
    for(let r=0;r<2;r++){const d=z.side*(m.halfWidth+sh+0.5+r*0.88+(r?0.1:0));
      for(let h=0;h<3;h++)tireSlots.push({x:m.x+m.nx*d,y:m.y+tanB(m)*d+0.15+h*0.31,z:m.z+m.nz*d,
        c:((Math.floor(s/2.64)+r)%2)?'#d03a2f':'#ece9e2',ry:rand()*3});}}
  if(tireSlots.length){
    const tires=instanced(new THREE.CylinderGeometry(0.43,0.43,0.3,8,1),mats.tire,tireSlots.length);
    tireSlots.forEach((t,i)=>put(tires,i,t.x,t.y,t.z,{ry:t.ry,color:t.c}));
    group.add(tires);}
  // ---------------- barriles en la punta de la bifurcación
  const tip=goreTip(track),zb=zonesOf(track,'barrels')[0];
  if(tip&&zb){
    const spots=[];
    for(let k=0;k<3;k++)for(let j=0;j<=k;j++)spots.push([-0.9*k,(j-k/2)*0.85]);
    const barrels=instanced(new THREE.CylinderGeometry(0.3,0.3,0.92,12),mats.plain,spots.length,{shadow:true});
    const fx=Math.sin(tip.heading),fz=Math.cos(tip.heading),lx=Math.cos(tip.heading),lz=-Math.sin(tip.heading);
    spots.forEach((sp,i)=>put(barrels,i,tip.x+fx*sp[0]*-1+lx*sp[1],tip.y+0.46,tip.z+fz*sp[0]*-1+lz*sp[1],{color:i%2?'#e0a21a':'#2a62b0'}));
    group.add(barrels);}
  // ---------------- palmeras y selva
  const pg=palmGeometry(),tg=treeGeometry();
  const leaf=new THREE.MeshStandardMaterial({map:frondTexture(),alphaTest:0.5,side:THREE.DoubleSide,roughness:0.75,color:'#ffffff'});
  const fol=new THREE.MeshStandardMaterial({map:foliageTexture(),vertexColors:true,roughness:0.9});
  const slots={palm:[],tree:[]};
  const edgeOf=(m)=>m.halfWidth+Math.max(m.shoulderNeg??0,m.shoulderPos??0);
  for(const z of zonesOf(track,'palms'))for(const s0 of along(track,z,z.gap??16)){
    const s=s0+(rand()-0.5)*5,m=track.sampleAt(s),side=z.side||1,d=side*(edgeOf(m)+4.5+rand()*4);
    const x=m.x+m.nx*d,zz=m.z+m.nz*d,h=terrain.heightAt(x,zz);
    if(Math.abs(h-m.y)<5)slots.palm.push([x,h,zz,rand()*6.28,0.85+rand()*0.45]);}
  // exclusión alrededor de estructuras (el relleno no las tapa)
  const avoid=(def.props??[]).filter((p)=>!p.kind.startsWith('pickup')&&p.kind!=='cone').map((p)=>{
    const q=p.branch?track.branchById(p.branch).samples[Math.floor((p.at)*(track.branchById(p.branch).samples.length-1))]:track.pointAt(p.at*L,p.offset);
    return [q.x,q.z,p.kind.startsWith('gantry')?14:p.kind==='pit-building'?60:p.kind.startsWith('grandstand')?45:30];});
  const {bounds}=terrain;let placed=0,tries=0;
  const target={palm:150,tree:470};let nPalm=0,nTree=0;
  while(tries++<24000&&(nPalm<target.palm||nTree<target.tree)){
    const x=lerp(bounds.X0+200,bounds.X1-200,rand()),z=lerp(bounds.Z0+200,bounds.Z1-200,rand());
    const hit=terrain.nearest(x,z,7);if(!hit||hit.dist<edgeOf(hit.m)+9||hit.dist>150)continue;
    const h=terrain.heightAt(x,z);if(h<terrain.seaLevel+2.4)continue;
    if(terrain.slopeAt(x,z)>0.78)continue;
    if(avoid.some((a)=>Math.hypot(x-a[0],z-a[1])<a[2]))continue;
    // densidad: más en el interior del circuito
    if(rand()>(terrain.inside(x,z)?1:0.55)*(0.45+0.55*noise2(x*0.02,z*0.02)))continue;
    if(h<terrain.seaLevel+9&&rand()<0.55&&nPalm<target.palm){slots.palm.push([x,h-0.2,z,rand()*6.28,0.8+rand()*0.6]);nPalm++;}
    else if(nTree<target.tree){slots.tree.push([x,h-0.3,z,rand()*6.28,0.85+rand()*0.75]);nTree++;}}
  if(slots.palm.length){
    const trunks=instanced(pg.trunk,mats.bark,slots.palm.length),fronds=instanced(pg.fronds,leaf,slots.palm.length);
    slots.palm.forEach((p,i)=>{const o={ry:p[3],s:p[4],rz:(rand()-0.5)*0.08};put(trunks,i,p[0],p[1],p[2],o);put(fronds,i,p[0],p[1],p[2],o);});
    group.add(trunks,fronds);}
  if(slots.tree.length){
    const trees=instanced(tg,fol,slots.tree.length);
    slots.tree.forEach((p,i)=>put(trees,i,p[0],p[1],p[2],{ry:p[3],s:p[4],sy:p[4]*(0.9+rand()*0.5),color:['#ffffff','#e6f0d8','#d4e6c0','#f1ecc8'][i%4]}));
    group.add(trees);}
  // ---------------- rocas en la base de los acantilados
  const rocks=[];let rt=0;
  while(rt++<9000&&rocks.length<70){
    const x=lerp(bounds.X0+160,bounds.X1-160,rand()),z=lerp(bounds.Z0+160,bounds.Z1-160,rand());
    const h=terrain.heightAt(x,z);if(h<-0.8||h>2.6)continue;
    const hit=terrain.nearest(x,z,5);if(!hit||hit.dist>110||hit.dist<edgeOf(hit.m)+4)continue;
    rocks.push([x,h,z,rand()*6.28,1.2+rand()*3.4]);}
  if(rocks.length){
    const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const k=0.78+0.4*noise2(p.getX(i)*1.7+3,p.getZ(i)*1.7+p.getY(i));p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*0.8,p.getZ(i)*k);}
    g.computeVertexNormals();
    const rm=instanced(g,mats.boulder,rocks.length,{shadow:true});
    rocks.forEach((r,i)=>put(rm,i,r[0],r[1]+r[4]*0.25,r[2],{ry:r[3],s:r[4],sy:r[4]*0.8}));
    group.add(rm);}
  // ---------------- farolas de la recta de meta (lado derecho, brazo hacia la pista)
  const lampZ=zonesOf(track,'lamps')[0];
  if(lampZ){
    const parts=[],pole=flat(new THREE.CylinderGeometry(0.09,0.13,8,8));pole.translate(0,4,0);parts.push(paint(pole,'#9aa0a6'));
    const arm=flat(new THREE.BoxGeometry(2.6,0.12,0.14));arm.translate(1.2,7.9,0);parts.push(paint(arm,'#9aa0a6'));
    const head=flat(new THREE.BoxGeometry(0.9,0.14,0.4));head.translate(2.4,7.82,0);parts.push(paint(head,'#f7f2da'));
    const lg=mergeGeometries(parts),slotsL=[];
    for(const s of along(track,lampZ,lampZ.gap??27)){
      const m=track.sampleAt(s),side=lampZ.side||-1,sh=side>0?m.shoulderPos:m.shoulderNeg,d=side*(m.halfWidth+sh+1.2);
      slotsL.push([m.x+m.nx*d,m.y+tanB(m)*d,m.z+m.nz*d,m.heading+(side>0?Math.PI:0)]);}
    const lamps=instanced(lg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.5,metalness:0.6}),slotsL.length,{shadow:true});
    slotsL.forEach((p,i)=>put(lamps,i,p[0],p[1],p[2],{ry:p[3]}));group.add(lamps);}
  return [];
}
