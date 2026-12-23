import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Kit,frame} from './kit.js';
import {rng,noise2} from './util.js';
/**
 * Estructuras del M01 (solo vista), todas paramétricas y fusionadas por
 * material: pórtico de meta, pórtico de bifurcación (rótulos de Ruta A/B),
 * pérgola sobre la Ruta B (gálibo ≥ 6 m), arco de roca, boxes, gradas con
 * público instanciado, carpas y mirador. El realismo viene de los
 * materiales PBR (hormigón, roca) y de la iluminación, no de modelos
 * externos.
 */
const tanB=(m)=>Math.tan(m.banking??0);
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_c=new THREE.Color();
/** Plataformas planas que el terreno debe respetar bajo las estructuras grandes. */
export function padsFor(track){
  const L=track.length,out=[];
  for(const p of track.def.props??[]){
    const rBy={'pit-building':46,'grandstand':40,'grandstand-small':28,tent:12}[p.kind];
    if(!rBy)continue;
    const m=track.sampleAt(p.at*L),side=Math.sign(p.offset)||1,off=Math.abs(p.offset)+(p.kind==='pit-building'?5:p.kind.startsWith('grand')?6:0);
    out.push({x:m.x+m.nx*side*off,z:m.z+m.nz*side*off,r:rBy,blend:26,y:m.y});}
  return out;}
const pt=(track,s,d)=>{const L=track.length,m=track.sampleAt(((s%L)+L)%L);
  return {x:m.x+m.nx*d,y:m.y+tanB(m)*d,z:m.z+m.nz*d,heading:m.heading,m};};
export function buildStructures({track,mats,terrain,group,labels}){
  const L=track.length,kit=new Kit(mats),rand=rng(5),def=track.def;
  const tip=track.branches[0]?(()=>{const b=track.branches[0].samples,bs=b[Math.floor(b.length*0.5)],m=track.sampleAt(bs.s);
    return Math.sign((bs.x-m.x)*m.nx+(bs.z-m.z)*m.nz)||1;})():1;                // lado de la Ruta B respecto a la A
  const crowd=[];
  const gantry=(p,span,labelsList,{lights=false}={})=>{
    const fr=frame(p.x,p.y,p.z,p.heading),beamY=8.6;
    for(const sg of [-1,1]){
      kit.box('concrete',[1.1,9.2,1.1],[sg*span,4.6,0],{frame:fr,color:'#d4d6d8'});
      kit.box('metal',[1.5,0.5,1.5],[sg*span,0.25,0],{frame:fr,color:'#3a3f46'});}
    kit.box('metal',[span*2+1.1,1.5,1.0],[0,beamY,0],{frame:fr,color:'#2b3037'});
    kit.box('plain',[span*2+1.1,0.2,1.15],[0,beamY+0.85,0],{frame:fr,color:'#f2c300'});
    for(const [name,x,w] of labelsList)
      kit.add('labels',labels.plane(name,w,w/4),{pos:[x,beamY,-0.52],rot:[0,Math.PI,0],frame:fr,keepUV:true});
    if(lights)for(let i=-2;i<=2;i++){kit.add('emissive',new THREE.SphereGeometry(0.28,10,8),{pos:[i*1.1,beamY-1.35,-0.5],frame:fr,color:'#ff2a1a'});}
  };
  for(const pr of def.props??[]){
    const sgn=Math.sign(pr.offset)||1,off=Math.abs(pr.offset??0);
    if(pr.kind==='gantry-start'){
      const p=pt(track,pr.at*L,0),m=p.m,span=m.halfWidth+m.shoulderPos+1.4;
      gantry(p,span,[['start',0,Math.min(span*1.5,22)]],{lights:true});
    }else if(pr.kind==='gantry-fork'){
      const p=pt(track,pr.at*L,0),m=p.m,span=m.halfWidth+m.shoulderPos+1.4,w=span*0.9;
      gantry(p,span,[['rb',tip*span*0.5,w],['ra',-tip*span*0.5,w]]);
    }else if(pr.kind==='pergola'){
      const b=track.branchById(pr.branch).samples,i0=Math.floor(b.length*pr.at)-12;
      for(let k=0;k<5;k++){
        const bs=b[Math.max(0,Math.min(b.length-1,i0+k*6))],fr=frame(bs.x,bs.y,bs.z,bs.heading),w=bs.halfWidth+1.5;
        for(const sg of [-1,1]){kit.box('concrete',[0.55,6.7,0.55],[sg*w,3.35,0],{frame:fr,color:'#ece7da'});}
        kit.box('concrete',[w*2+1.2,0.45,0.5],[0,6.8,0],{frame:fr,color:'#ece7da'});
        if(k<4)for(let x=-w;x<=w+0.01;x+=1.5)kit.box('plain',[0.16,0.24,6.2],[x,7.05,3.1],{frame:fr,color:'#cfc6b2'});}
    }else if(pr.kind==='rock-arch'){
      const b=track.branchById('route-b').samples,bs=b[Math.floor(b.length*0.3)];
      const R=12.5,tube=3.6,g=new THREE.TorusGeometry(R,tube,14,34,Math.PI),pa=g.attributes.position,nr=g.attributes.normal,uv=g.attributes.uv;
      for(let i=0;i<pa.count;i++){
        const k=(noise2(pa.getX(i)*0.35+2,pa.getY(i)*0.35+pa.getZ(i)*0.3)-0.5)*3.0;
        pa.setXYZ(i,pa.getX(i)+nr.getX(i)*k,pa.getY(i)+nr.getY(i)*k,pa.getZ(i)+nr.getZ(i)*k*1.2);
        uv.setXY(i,uv.getX(i)*4,uv.getY(i)*8);}
      g.computeVertexNormals();
      const arch=new THREE.Mesh(g,mats.rock);arch.position.set(bs.x,bs.y-1.2,bs.z);arch.rotation.y=bs.heading;
      arch.castShadow=true;arch.receiveShadow=true;group.add(arch);
      for(const sg of [-1,1]){
        const ig=new THREE.IcosahedronGeometry(5.5,2),ip=ig.attributes.position;
        for(let i=0;i<ip.count;i++){const k=0.8+0.45*noise2(ip.getX(i)*0.3+sg*5,ip.getY(i)*0.3+ip.getZ(i)*0.3);ip.setXYZ(i,ip.getX(i)*k,ip.getY(i)*k*0.9,ip.getZ(i)*k*1.15);}
        ig.computeVertexNormals();
        const foot=new THREE.Mesh(ig,mats.rock);
        const fr=frame(bs.x,bs.y-1.2,bs.z,bs.heading),v=new THREE.Vector3(sg*(R+0.4),0.8,0).applyMatrix4(fr);
        foot.position.copy(v);foot.rotation.y=bs.heading+sg;foot.castShadow=true;foot.receiveShadow=true;group.add(foot);}
    }else if(pr.kind==='pit-building'){
      const p=pt(track,pr.at*L,0),fr=frame(p.x,p.y,p.z,p.heading),side=sgn,len=72,xf=side*off,xc=side*(off+5.2);
      kit.box('concrete',[10.4,5.6,len],[xc,2.6,0],{frame:fr,color:'#d9d7d0'});
      kit.box('concrete',[10.4,2.6,len-0.4],[xc,-1.6,0],{frame:fr,color:'#9a9b96'});
      kit.box('plain',[13.4,0.4,len+2],[side*(off+4.6),5.7,0],{frame:fr,color:'#5b6168'});
      kit.box('plain',[4.2,0.22,len+2],[side*(off-1.4),4.7,0],{frame:fr,color:'#e8e6df'});
      for(let k=0;k<8;k++){const z=-len/2+5+k*8.6;
        kit.box('plain',[0.3,3.5,6.4],[xf-0.12,1.9,z],{frame:fr,color:'#252a30'});
        kit.box('plain',[0.34,0.5,6.8],[xf-0.14,3.9,z],{frame:fr,color:['#d0481a','#1b4f9c','#f2c300','#1d8a54'][k%4]});
        kit.cyl('metal',0.08,0.08,4.6,[side*(off-3.2),2.3,z+4.3],{frame:fr,color:'#b9bdc2'});}
      kit.box('concrete',[12.8,0.12,len],[side*(off-6.4+0.0),0.05,0],{frame:fr,color:'#74777b',tile:5});
      kit.add('labels',labels.plane('boxes',9.5,1.78),{pos:[side*(off-3.4),4.35,-4],rot:[0,side>0?-Math.PI/2:Math.PI/2,0],frame:fr,keepUV:true});
    }else if(pr.kind==='grandstand'||pr.kind==='grandstand-small'){
      const big=pr.kind==='grandstand',len=big?60:36,tiers=big?9:6,p=pt(track,pr.at*L,0),fr=frame(p.x,p.y,p.z,p.heading),side=sgn;
      for(let k=0;k<tiers;k++){
        const h=0.55*(k+1),x=side*(off+k*1.25+0.6);
        kit.box('concrete',[1.25,h,len],[x,h/2-0.1,0],{frame:fr,color:'#a9acaf'});
        kit.box('plain',[0.7,0.07,len-0.4],[x-side*0.1,h+0.0,0],{frame:fr,color:['#2c5da8','#1d8a54','#d0481a'][(k+(big?0:1))%3]});
        const n=Math.floor(len/0.95);
        for(let q=0;q<n;q++)if(rand()<0.78)crowd.push([fr,x-side*0.1,h+0.42,-len/2+0.6+q*0.95+(rand()-0.5)*0.25]);}
      const bx=side*(off+tiers*1.25+0.9);
      kit.box('concrete',[0.5,tiers*0.55+4.8,len],[bx,(tiers*0.55+4.8)/2-0.1,0],{frame:fr,color:'#b6b9bc'});
      kit.box('plain',[tiers*1.25+2.4,0.3,len+2],[side*(off+tiers*0.625+0.3),tiers*0.55+4.9,0],{frame:fr,color:'#e9e7e0'});
      kit.add('labels',labels.plane('beach',Math.min(len*0.5,20),Math.min(len*0.5,20)/4),
        {pos:[side*(off-0.9),tiers*0.55+4.7,0],rot:[0,side>0?-Math.PI/2:Math.PI/2,0],frame:fr,keepUV:true});
      for(let z=-len/2+2;z<=len/2;z+=Math.max(8,len/6))kit.cyl('metal',0.17,0.17,tiers*0.55+4.8,[side*(off-0.5),(tiers*0.55+4.8)/2,z],{frame:fr,color:'#868b92'});
    }else if(pr.kind==='tent'){
      const p=pt(track,pr.at*L,sgn*off),fr=frame(p.x,p.y,p.z,p.heading),col=['#c63b2f','#2d5da8','#e8a81a'][Math.floor(rand()*3)];
      kit.box('plain',[4.6,2.4,4.6],[0,1.2,0],{frame:fr,color:'#f0eee6'});
      kit.add('plain',new THREE.ConeGeometry(3.7,1.6,4),{pos:[0,3.2,0],rot:[0,Math.PI/4,0],frame:fr,color:col});
    }else if(pr.kind==='viewpoint'){
      const p=pt(track,pr.at*L,sgn*off),fr0=p,hT=terrain.heightAt(p.x,p.z),y0=Math.max(p.y-0.4,hT+0.3),fr=frame(p.x,y0,p.z,p.heading);
      kit.box('concrete',[12,0.5,8],[0,-0.25,0],{frame:fr,color:'#d9d6cc'});
      for(const [cx,cz] of [[-5.4,-3.4],[5.4,-3.4],[-5.4,3.4],[5.4,3.4]]){
        const h=Math.max(1,y0-terrain.heightAt(...(()=>{const v=new THREE.Vector3(cx,0,cz).applyMatrix4(fr);return [v.x,v.z];})())+1.5);
        kit.box('concrete',[0.8,h,0.8],[cx,-h/2-0.2,cz],{frame:fr,color:'#a8aaad'});
        kit.cyl('metal',0.1,0.1,3.6,[cx,1.8,cz],{frame:fr,color:'#868b92'});}
      kit.box('plain',[13,0.25,9],[0,3.65,0],{frame:fr,color:'#d3cdbd'});
      for(const [w,d,x,z] of [[12,0.06,0,sgn>0?-4:4],[0.06,8,-6,0],[0.06,8,6,0],[12,0.06,0,sgn>0?4:-4]])
        kit.box('glass',[w,1.05,d],[x,0.55,z],{frame:fr,color:'#ffffff'});
      kit.box('metal',[12.2,0.06,0.06],[0,1.1,sgn>0?-4:4],{frame:fr,color:'#c7cbd0'});
      void fr0;
    }
  }
  for(const mesh of kit.build())group.add(mesh);
  // público de las gradas: instancias de torso+cabeza con tinte por instancia
  if(crowd.length){
    const parts=[],body=new THREE.CylinderGeometry(0.17,0.22,0.7,5),head=new THREE.IcosahedronGeometry(0.15,0);
    const paint=(g,hex)=>{const c=new THREE.Color(hex),n=g.attributes.position.count,a=new Float32Array(n*3);
      for(let i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;};
    body.translate(0,0.1,0);head.translate(0,0.6,0);
    parts.push(paint(body.toNonIndexed(),'#ffffff'),paint(head,'#e2b794'));
    const pg=mergeGeometries(parts),people=new THREE.InstancedMesh(pg,mats.plain,crowd.length),
      pal=['#c63b2f','#2d5da8','#e8e6df','#e8a81a','#1d8a54','#222831','#7a3f98','#d9d2b8'];
    people.frustumCulled=false;
    crowd.forEach((c,i)=>{
      const v=new THREE.Vector3(c[1],c[2],c[3]).applyMatrix4(c[0]);
      _m.compose(_p.copy(v),_q.setFromEuler(_e.set(0,0,0)),_s.set(1,0.9+rand()*0.25,1));people.setMatrixAt(i,_m);
      people.setColorAt(i,_c.set(pal[Math.floor(rand()*pal.length)]));});
    people.receiveShadow=true;group.add(people);}
  return [];
}
