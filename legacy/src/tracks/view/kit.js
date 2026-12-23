import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
/**
 * Colector de geometría para estructuras paramétricas: acumula piezas con
 * color de vértice y UV triplanares en metros (para que las texturas PBR
 * mantengan su escala en cualquier caja) y las fusiona por material, de
 * modo que cada estructura cuesta pocas draw calls.
 */
const _p=new THREE.Vector3(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(1,1,1),_c=new THREE.Color();
/** Marco local: origen (x,y,z), eje +z en el sentido de marcha (heading), +x a la izquierda. */
export function frame(x,y,z,heading=0){
  return new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,heading,0)),new THREE.Vector3(1,1,1));}
export class Kit{
  constructor(mats){this.mats=mats;this.parts=new Map();}
  add(key,geo,{pos=[0,0,0],rot=[0,0,0],order='XYZ',scale=1,frame:fr=null,color='#ffffff',tile=3,keepUV=false}={}){
    const g=geo.index?geo.toNonIndexed():geo.clone();
    const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
    if(!keepUV)for(let i=0;i<p.count;i++){
      const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
      if(ay>=ax&&ay>=az){uv[i*2]=p.getX(i)/tile;uv[i*2+1]=p.getZ(i)/tile;}
      else if(ax>=az){uv[i*2]=p.getZ(i)/tile;uv[i*2+1]=p.getY(i)/tile;}
      else{uv[i*2]=p.getX(i)/tile;uv[i*2+1]=p.getY(i)/tile;}}
    if(!keepUV)g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    const m=new THREE.Matrix4().compose(_p.set(pos[0],pos[1],pos[2]),_q.setFromEuler(_e.set(rot[0],rot[1],rot[2],/** @type {any} */(order))),_s.set(scale,scale,scale));
    if(fr)m.premultiply(fr);
    g.applyMatrix4(m);
    _c.set(color);
    const col=new Float32Array(p.count*3);
    for(let i=0;i<p.count;i++){col[i*3]=_c.r;col[i*3+1]=_c.g;col[i*3+2]=_c.b;}
    g.setAttribute('color',new THREE.BufferAttribute(col,3));
    for(const k of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(k))g.deleteAttribute(k);
    (this.parts.get(key)??this.parts.set(key,[]).get(key)).push(g);
  }
  box(key,size,pos,opts={}){this.add(key,new THREE.BoxGeometry(...size),{...opts,pos});}
  cyl(key,r0,r1,h,pos,opts={},seg=10){this.add(key,new THREE.CylinderGeometry(r0,r1,h,seg),{...opts,pos});}
  /** Mallas fusionadas, una por material. */
  build({shadow=true}={}){
    const out=[];
    for(const [key,list] of this.parts){
      const geo=mergeGeometries(list,false);if(!geo)continue;
      const mesh=new THREE.Mesh(geo,this.mats[key]);
      mesh.castShadow=shadow&&key!=='glass';mesh.receiveShadow=true;out.push(mesh);}
    return out;}
}
