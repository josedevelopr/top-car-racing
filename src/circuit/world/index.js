import * as THREE from 'three';
import {createMaterials,TILE} from './materials.js';
import {buildTerrain} from './terrain.js';
import {buildProps} from './props.js';
import {buildStructures,padsFor} from './structures.js';
import {buildSignage,createLabels,createDecals} from './signage.js';
import {rgb,noise2} from './util.js';
/**
 * Vista de pista (solo render). Compone: calzada con ancho variable,
 * peralte, pianos, bermas de grava, líneas y barreras de hormigón (con
 * materiales PBR), el ramal alternativo (Ruta B), terreno + mar, props
 * instanciados, estructuras y señalización. Devuelve un Group con
 * `userData.tick(t)` para las animaciones (mar, potenciadores).
 *
 * Convención: d>0 es el lado IZQUIERDO del sentido de marcha. Peralte
 * positivo = el lado izquierdo sube (curva a la derecha).
 */
const COLORS={
  curbRed:rgb('#d23a32'),curbWhite:rgb('#f1eee6'),curbBlue:rgb('#2f67b8'),line:rgb('#f2f2ee'),
  gravel:rgb('#cdbf9f'),barrier:rgb('#c9ccce'),barrierCap:rgb('#e4e6e8'),
};
const tanB=(m)=>Math.tan(m.banking??0);
const vOf=(m)=>m.sLocal??m.s;
/** Acumula tiras y muros con UV en metros de mundo y color por vértice. */
class Builder{
  constructor(total){this.pos=[];this.col=[];this.uv=[];this.idx=[];this.total=total;}
  /** Tira entre dos distancias laterales; u = d/tile, v = s/tile (cierra el lazo con un vértice extra). */
  strip(samples,closed,dA,dB,lift,color,tile,skip=(_m)=>false){
    const base=this.pos.length/3,list=closed?[...samples,samples[0]]:samples;
    list.forEach((m,i)=>{
      const c=color(m,i),wrap=closed&&i===samples.length,v=(wrap?this.total:vOf(m))/tile;
      for(const d of [dA(m),dB(m)]){
        this.pos.push(m.x+m.nx*d,m.y+tanB(m)*d+lift,m.z+m.nz*d);
        this.col.push(c[0],c[1],c[2]);this.uv.push(d/tile,v);}});
    for(let i=0;i<list.length-1;i++){
      if(skip(list[i])||skip(list[i+1]))continue;
      const a=base+i*2,b=a+2;this.idx.push(a,b,a+1,b,b+1,a+1);}
  }
  /** Muro vertical a distancia lateral fija; u = s/tile, v = altura/tile. */
  wall(samples,closed,dFn,height,lift,color,tile,skip=(_m)=>false){
    const base=this.pos.length/3,list=closed?[...samples,samples[0]]:samples;
    list.forEach((m,i)=>{
      const d=dFn(m),c=color(m,i),y=m.y+tanB(m)*d+lift,wrap=closed&&i===samples.length,u=(wrap?this.total:vOf(m))/tile;
      this.pos.push(m.x+m.nx*d,y,m.z+m.nz*d,m.x+m.nx*d,y+height,m.z+m.nz*d);
      this.col.push(c[0],c[1],c[2],c[0],c[1],c[2]);
      this.uv.push(u,0,u,height/tile);});
    for(let i=0;i<list.length-1;i++){
      if(skip(list[i])||skip(list[i+1]))continue;
      const a=base+i*2,b=a+2;this.idx.push(a,b,a+1,b,b+1,a+1);}
  }
  mesh(material,{receive=true,cast=false}={}){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.col,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    geo.setIndex(this.idx);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=receive;mesh.castShadow=cast;return mesh;
  }
}
/** Marcas de zona: ¿esta muestra cae en una zona `kind` de ese lado? (para omitir barrera donde hay neumáticos) */
function zoneCover(track,kind){
  const L=track.length,zs=(track.def.zones??[]).filter((z)=>z.kind===kind);
  return (side)=>(m)=>zs.some((z)=>{
    if(z.side!==side)return false;
    const f=m.s/L,a=z.from,b=z.to<z.from?z.to+1:z.to;return (f>=a&&f<=b)||(f+1>=a&&f+1<=b);});
}
/** Una calzada (principal o ramal) con bermas, pianos, líneas y barreras. */
function addRoad(group,mats,samples,closed,{coastal,nearOther,hidden,total}){
  const road=new Builder(total),lateral=new Builder(total),curbs=new Builder(total),lines=new Builder(total),walls=new Builder(total);
  const lift=coastal?0.04:0,tile=coastal?TILE.coastal:TILE.road;
  // tinte de baja frecuencia para romper la repetición del asfalto
  const tint=(m)=>{const k=0.84+0.22*noise2(vOf(m)*0.018,coastal?7.3:1.9);return [k,k,k*1.01];};
  road.strip(samples,closed,(m)=>-m.halfWidth,(m)=>m.halfWidth,lift,tint,tile);
  const curbColor=(flag)=>(m)=>{const f=flag(m);
    if(!f)return COLORS.gravel;
    return Math.floor(vOf(m)/3)%2?(f===2?COLORS.curbBlue:COLORS.curbRed):COLORS.curbWhite;};
  const cw=(m)=>Math.min(1.2,m.shoulder??0);
  for(const side of [1,-1]){
    const sh=(m)=>side>0?m.shoulderPos:m.shoulderNeg;
    const flag=(m)=>(side>0?m.curbPos:m.curbNeg)?1:0;
    curbs.strip(samples,closed,(m)=>side*m.halfWidth,(m)=>side*(m.halfWidth+Math.min(cw(m),sh(m))),lift+0.01,curbColor(flag),TILE.concrete);
    lateral.strip(samples,closed,(m)=>side*(m.halfWidth+Math.min(cw(m),sh(m))),(m)=>side*(m.halfWidth+sh(m)),lift,()=>COLORS.gravel,TILE.gravel);
    lines.strip(samples,closed,(m)=>side*(m.halfWidth-0.5),(m)=>side*(m.halfWidth-0.22),lift+0.015,()=>COLORS.line,2);
    const dWall=(m)=>side*(m.halfWidth+sh(m)+0.25),skip=(m)=>nearOther(m)||hidden(side)(m);
    walls.wall(samples,closed,dWall,0.95,lift,()=>COLORS.barrier,4,skip);
    walls.strip(samples,closed,(m)=>side*(m.halfWidth+sh(m)),(m)=>side*(m.halfWidth+sh(m)+0.5),lift+0.95,()=>COLORS.barrierCap,TILE.concrete,skip);
  }
  group.add(road.mesh(coastal?mats.coastal:mats.road),lateral.mesh(mats.gravel),curbs.mesh(mats.concrete),
    lines.mesh(mats.paint),walls.mesh(mats.concrete,{cast:true}));
}
// `shortcuts:false` deja los ramales a la vista pero cerrados: la física aún no
// sabe tomarlos, así que el muro principal no se abre en sus empalmes.
export function buildTrackMesh(track,{shortcuts=true}={}){
  const group=new THREE.Group(),mats=createMaterials(),total=track.length;
  const branchSamples=track.branches.flatMap((b)=>b.samples);
  const near=(others,reach)=>(m)=>{
    for(const o of others){const dx=o.x-m.x,dz=o.z-m.z;if(dx*dx+dz*dz<reach*reach)return true;}return false;};
  const mainNear=shortcuts&&branchSamples.length?near(branchSamples,40):()=>false;
  const hidden=zoneCover(track,'tire-wall');
  addRoad(group,mats,track.samples,track.closed,{coastal:false,nearOther:mainNear,hidden,total});
  for(const b of track.branches)
    addRoad(group,mats,b.samples,false,{coastal:true,nearOther:near(track.samples.filter((_,i)=>i%2===0),34),hidden:()=>()=>false,total:b.length??total});
  const ticks=[];
  if(track.def.terrain){
    const labels=createLabels({shortcuts}),decals=createDecals();
    mats.labels=new THREE.MeshStandardMaterial({map:labels.texture,vertexColors:true,roughness:0.55,side:THREE.DoubleSide});
    mats.decals=new THREE.MeshStandardMaterial({map:decals.texture,vertexColors:true,transparent:true,depthWrite:false,roughness:0.8,
      polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
    const terrain=buildTerrain(track,track.def.terrain,padsFor(track));
    group.add(...terrain.meshes);ticks.push(terrain.tick);
    const ctx={track,mats,terrain,group,labels,decals,shortcuts};
    ticks.push(...buildProps(ctx),...buildStructures(ctx),...buildSignage(ctx));
  }else{
    const ground=new THREE.Mesh(new THREE.CircleGeometry(420,48),new THREE.MeshStandardMaterial({color:'#3d6b45',roughness:1}));
    ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;group.add(ground);}
  group.userData.tick=(t)=>{for(const f of ticks)f&&f(t);};
  return group;
}
