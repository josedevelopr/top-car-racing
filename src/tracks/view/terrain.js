import * as THREE from 'three';
import {loadTexture} from '../../render/Assets.js';
import {clamp,lerp,smoothstep,fbm,makeWaterNormal} from './util.js';
/**
 * Terreno del M01 (solo vista): malla de alturas que sigue la cota de la
 * pista, con selva elevada dentro del circuito, acantilados y playa hacia
 * el mar (este y sur de la recta de meta) y una isla que cae al agua en el
 * borde. El mezclado hierba/roca/arena es un shader (pesos por vértice;
 * roca triplanar). El mar son dos mallas: una rejilla fina cerca de la
 * costa (color por profundidad y espuma) y un plano grande de aguas hondas.
 */
const tanB=(m)=>Math.tan(m.banking??0);
export function buildTerrain(track,cfg,pads=[]){
  const all=[...track.samples,...track.branches.flatMap((b)=>b.samples)];
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
  for(const m of all){minX=Math.min(minX,m.x);maxX=Math.max(maxX,m.x);minZ=Math.min(minZ,m.z);maxZ=Math.max(maxZ,m.z);}
  const {cell=10,margin=420,seaLevel=0}=cfg;
  const X0=minX-margin,X1=maxX+margin,Z0=minZ-margin,Z1=maxZ+margin;
  const nx=Math.ceil((X1-X0)/cell)+1,nz=Math.ceil((Z1-Z0)/cell)+1;
  // índice espacial para la muestra de pista más cercana
  const bucket=40,grid=new Map();
  all.forEach((m,i)=>{const k=`${Math.floor(m.x/bucket)},${Math.floor(m.z/bucket)}`;(grid.get(k)??grid.set(k,[]).get(k)).push(i);});
  const nearest=(x,z,maxR=12)=>{
    const cx=Math.floor(x/bucket),cz=Math.floor(z/bucket);
    for(let r=1;r<=maxR;r++){let best=-1,bd=Infinity;
      for(let ix=cx-r;ix<=cx+r;ix++)for(let iz=cz-r;iz<=cz+r;iz++)
        for(const i of grid.get(`${ix},${iz}`)??[]){const m=all[i],d=(m.x-x)**2+(m.z-z)**2;if(d<bd){bd=d;best=i;}}
      if(best>=0&&Math.sqrt(bd)<=(r-1)*bucket+bucket)return {m:all[best],dist:Math.sqrt(bd)};}
    return null;};
  const poly=track.samples.filter((_,i)=>i%3===0);
  const inside=(x,z)=>{let c=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)c=!c;}
    return c;};
  // el mar queda al este del circuito y al sur de la recta de meta
  const seaW=(x,z)=>Math.max(smoothstep(maxX-110,maxX-30,x),smoothstep(8,50,z)*smoothstep(-300,-130,x));
  const cxm=(X0+X1)/2,czm=(Z0+Z1)/2,axm=(X1-X0)/2,azm=(Z1-Z0)/2;
  const hs=new Float32Array(nx*nz);
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
    const x=X0+i*cell,z=Z0+k*cell,hit=nearest(x,z);let h;
    if(hit){
      const m=hit.m,edge=m.halfWidth+Math.max(m.shoulderNeg??0,m.shoulderPos??0)+0.9;
      const over=Math.max(0,hit.dist-edge),base=m.y-0.9-Math.abs(tanB(m))*edge;
      const nz1=fbm(x*0.012,z*0.012),nz2=fbm(x*0.04+9,z*0.04);
      const ins=inside(x,z);
      const hJungle=base+Math.min(over*(ins?0.14:0.07),ins?18:7)+(nz1-0.5)*smoothstep(6,50,over)*(ins?16:9)+nz2*1.2*smoothstep(3,20,over);
      const hSea=Math.max(base-over*0.9+nz2*1.5-0.6,seaLevel-7);
      h=ins?hJungle:lerp(hJungle,hSea,seaW(x,z));
    }else h=seaLevel-6;
    for(const q of pads){const w=1-smoothstep(q.r,q.r+q.blend,Math.hypot(x-q.x,z-q.z));if(w>0)h=lerp(h,q.y-0.35,w);}
    // costa irregular: elipse + ruido, solo lejos de la pista (la pista siempre queda en tierra)
    const e=Math.hypot((x-cxm)/axm,(z-czm)/azm)+(fbm(x*0.0045+5,z*0.0045)-0.5)*0.55;
    h=lerp(h,seaLevel-5,smoothstep(0.58,0.84,e)*(hit?smoothstep(90,230,hit.dist):1));
    hs[k*nx+i]=h;
  }
  const heightAt=(x,z)=>{
    const fx=clamp((x-X0)/cell,0,nx-1.001),fz=clamp((z-Z0)/cell,0,nz-1.001);
    const i=Math.floor(fx),k=Math.floor(fz),u=fx-i,v=fz-k;
    return lerp(lerp(hs[k*nx+i],hs[k*nx+i+1],u),lerp(hs[(k+1)*nx+i],hs[(k+1)*nx+i+1],u),v);};
  const slopeAt=(x,z)=>Math.hypot(heightAt(x+3,z)-heightAt(x-3,z),heightAt(x,z+3)-heightAt(x,z-3))/6;
  // ---- malla de terreno con pesos hierba/roca/arena en el color de vértice
  const pos=new Float32Array(nx*nz*3),col=new Float32Array(nx*nz*3);
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
    const j=k*nx+i,x=X0+i*cell,z=Z0+k*cell,h=hs[j];
    pos[j*3]=x;pos[j*3+1]=h;pos[j*3+2]=z;
    const sl=slopeAt(x,z),above=h-seaLevel;
    const sand=(1-smoothstep(1.4,3.6,above))*(1-smoothstep(0.35,0.75,sl)),
      rock=smoothstep(0.6,1.15,sl),
      grass=Math.max(0,1-sand-rock),sum=sand+rock+grass||1;
    col[j*3]=grass/sum;col[j*3+1]=rock/sum;col[j*3+2]=sand/sum;}
  const idx=[];
  for(let k=0;k<nz-1;k++)for(let i=0;i<nx-1;i++){const a=k*nx+i,b=a+1,c=a+nx,d=c+1;idx.push(a,c,b,b,c,d);}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  const TEX={grass:'aerial_grass_rock',rock:'cliff_side',sand:'coast_sand_04'},tx={},ready=new THREE.Vector3(0,0,0);
  ['grass','rock','sand'].forEach((n,i)=>{
    tx[n]=loadTexture(`textures/${TEX[n]}/${TEX[n]}_1k_diff.jpg`,{srgb:true,maxSize:1024},()=>ready.setComponent(i,1));});
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.96,metalness:0,
    polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:2});
  mat.onBeforeCompile=(sh)=>{
    sh.uniforms.tGrass={value:tx.grass};sh.uniforms.tRock={value:tx.rock};sh.uniforms.tSand={value:tx.sand};
    sh.uniforms.uReady={value:ready};
    sh.uniforms.cGrass={value:new THREE.Color('#5a7d3c')};sh.uniforms.cRock={value:new THREE.Color('#857b6c')};
    sh.uniforms.cSand={value:new THREE.Color('#cdb98c')};
    sh.vertexShader=sh.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.0)).xyz;\nvWN=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader=sh.fragmentShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWP;\nvarying vec3 vWN;\nuniform sampler2D tGrass;\nuniform sampler2D tRock;\nuniform sampler2D tSand;\nuniform vec3 uReady;\nuniform vec3 cGrass;\nuniform vec3 cRock;\nuniform vec3 cSand;')
      .replace('#include <color_fragment>','')
      .replace('#include <map_fragment>',`
        vec3 w=vColor.rgb;
        vec3 g=mix(cGrass,texture2D(tGrass,vWP.xz/11.0).rgb*vec3(0.78,1.02,0.62)*mix(vec3(1.0),texture2D(tGrass,vWP.xz/57.0).rgb*1.6,0.45),uReady.x);
        vec3 sd=mix(cSand,texture2D(tSand,vWP.xz/9.0).rgb,uReady.z);
        vec3 nn=pow(abs(normalize(vWN)),vec3(5.0));nn/=(nn.x+nn.y+nn.z);
        vec3 rk=texture2D(tRock,vWP.zy/9.0).rgb*nn.x+texture2D(tRock,vWP.xz/9.0).rgb*nn.y+texture2D(tRock,vWP.xy/9.0).rgb*nn.z;
        rk=mix(cRock,rk,uReady.y);
        float macro=0.88+0.24*sin(vWP.x*0.011+sin(vWP.z*0.007)*2.0)*sin(vWP.z*0.013);
        diffuseColor.rgb*=(g*w.r+rk*w.g+sd*w.b)*macro;`);
  };
  const terrain=new THREE.Mesh(geo,mat);terrain.receiveShadow=true;
  // ---- mar cercano: rejilla fina con color por profundidad (espuma en la orilla)
  const foam=new THREE.Color('#e9f3f2'),shallow=new THREE.Color('#2fb3ae'),mid=new THREE.Color('#157f9a'),deep=new THREE.Color('#06344f');
  const seaPos=[],seaCol=[],seaUv=[],seaIdx=[],tmp=new THREE.Color();
  const colorAt=(h)=>{const d=seaLevel-h;
    if(d<0.6)return tmp.copy(foam).lerp(shallow,smoothstep(0,0.6,d)*0.55);
    if(d<3.5)return tmp.copy(shallow).lerp(mid,smoothstep(0.6,3.5,d));
    return tmp.copy(mid).lerp(deep,smoothstep(3.5,11,d));};
  const vmap=new Map();
  const vert=(x,z)=>{const key=`${x},${z}`;let v=vmap.get(key);
    if(v===undefined){v=seaPos.length/3;seaPos.push(x,seaLevel,z);
      const c=colorAt(heightAt(x,z));seaCol.push(c.r,c.g,c.b);seaUv.push(x/38,z/38);vmap.set(key,v);}return v;};
  for(let k=0;k<nz-1;k++)for(let i=0;i<nx-1;i++){
    const hh=[hs[k*nx+i],hs[k*nx+i+1],hs[(k+1)*nx+i],hs[(k+1)*nx+i+1]];
    if(Math.min(...hh)>seaLevel+1.6||Math.max(...hh)<seaLevel-11)continue;
    const cxq=X0+i*cell+cell/2,czq=Z0+k*cell+cell/2,hit=nearest(cxq,czq,8),fine=hit&&hit.dist<240,n=fine?2:1,st=cell/n;
    for(let a=0;a<n;a++)for(let b=0;b<n;b++){
      const x=X0+i*cell+a*st,z=Z0+k*cell+b*st;
      const v00=vert(x,z),v10=vert(x+st,z),v01=vert(x,z+st),v11=vert(x+st,z+st);
      seaIdx.push(v00,v01,v10,v10,v01,v11);}}
  const wn=makeWaterNormal();
  const seaMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.1,metalness:0.0,envMapIntensity:1.2,
    normalMap:wn,normalScale:new THREE.Vector2(0.4,0.4),polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const seaGeo=new THREE.BufferGeometry();
  seaGeo.setAttribute('position',new THREE.Float32BufferAttribute(seaPos,3));
  seaGeo.setAttribute('color',new THREE.Float32BufferAttribute(seaCol,3));
  seaGeo.setAttribute('uv',new THREE.Float32BufferAttribute(seaUv,2));
  seaGeo.setIndex(seaIdx);seaGeo.computeVertexNormals();
  const seaNear=new THREE.Mesh(seaGeo,seaMat);seaNear.receiveShadow=true;
  // ---- aguas hondas hasta el horizonte
  const farGeo=new THREE.PlaneGeometry(9000,9000,1,1);farGeo.rotateX(-Math.PI/2);
  const fp=farGeo.attributes.position,fuv=new Float32Array(fp.count*2);
  for(let q=0;q<fp.count;q++){fuv[q*2]=fp.getX(q)/38;fuv[q*2+1]=fp.getZ(q)/38;}
  farGeo.setAttribute('uv',new THREE.BufferAttribute(fuv,2));
  const seaFar=new THREE.Mesh(farGeo,new THREE.MeshStandardMaterial({color:'#0a4a66',roughness:0.12,metalness:0,envMapIntensity:1.0,
    normalMap:wn,normalScale:new THREE.Vector2(0.3,0.3)}));
  seaFar.position.set((X0+X1)/2,seaLevel-0.05,(Z0+Z1)/2);
  const tick=(t)=>{if(wn){wn.offset.set((t*0.012)%1,(t*0.007)%1);}};
  return {meshes:[terrain,seaNear,seaFar],heightAt,slopeAt,inside,nearest,tick,seaLevel,bounds:{X0,X1,Z0,Z1}};
}
