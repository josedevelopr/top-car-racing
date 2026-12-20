import * as THREE from 'three';
/**
 * Vista de pista (solo render): calzada con ancho variable y peralte,
 * bermas y pianos, líneas de borde, barreras, ramal alternativo (Ruta B),
 * terreno que sigue la cota de la pista y línea de salida. Todo se
 * agrupa en pocas mallas con color por vértice para respetar el
 * presupuesto de draw calls (arquitectura §14).
 *
 * Convención: d>0 es el lado IZQUIERDO del sentido de marcha. Peralte
 * positivo = el lado izquierdo sube (curva a la derecha).
 */
const rgb=(hex)=>{const c=new THREE.Color(hex);return [c.r,c.g,c.b];};
const COLORS={
  road:rgb('#2b3038'),coastal:rgb('#3a4048'),shoulder:rgb('#8d826a'),
  curbRed:rgb('#c4332d'),curbWhite:rgb('#ece9e2'),line:rgb('#e9e9e4'),
  barrier:rgb('#b4b7ba'),barrierCap:rgb('#d8dadc'),
};
const tanB=(m)=>Math.tan(m.banking??0);
/** Acumula tiras y muros en una sola geometría con color por vértice. */
class Builder{
  constructor(){this.pos=[];this.col=[];this.idx=[];}
  /** Tira entre dos distancias laterales a lo largo de las muestras. */
  strip(samples,closed,dA,dB,lift,color,skip=(_m)=>false){
    const base=this.pos.length/3,n=samples.length;
    samples.forEach((m,i)=>{
      const c=color(m,i);
      for(const d of [dA(m),dB(m)]){
        this.pos.push(m.x+m.nx*d,m.y+tanB(m)*d+lift,m.z+m.nz*d);
        this.col.push(c[0],c[1],c[2]);}
    });
    const last=closed?n:n-1;
    for(let i=0;i<last;i++){
      if(skip(samples[i])||skip(samples[(i+1)%n]))continue;
      const a=base+i*2,b=base+((i+1)%n)*2;
      this.idx.push(a,b,a+1,b,b+1,a+1);}
  }
  /** Muro vertical a distancia lateral fija; `skip` omite tramos. */
  wall(samples,closed,dFn,height,lift,color,skip=(_m)=>false){
    const base=this.pos.length/3,n=samples.length;
    samples.forEach((m,i)=>{
      const d=dFn(m),c=color(m,i),y=m.y+tanB(m)*d+lift;
      this.pos.push(m.x+m.nx*d,y,m.z+m.nz*d,m.x+m.nx*d,y+height,m.z+m.nz*d);
      this.col.push(c[0],c[1],c[2],c[0],c[1],c[2]);
    });
    const last=closed?n:n-1;
    for(let i=0;i<last;i++){
      const j=(i+1)%n;if(skip(samples[i])||skip(samples[j]))continue;
      const a=base+i*2,b=base+j*2;this.idx.push(a,b,a+1,b,b+1,a+1);}
  }
  mesh(material){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.col,3));
    geo.setIndex(this.idx);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,material);
    mesh.receiveShadow=true;return mesh;
  }
}
const mat=(roughness=0.92)=>new THREE.MeshStandardMaterial(
  {vertexColors:true,roughness,side:THREE.DoubleSide});
/** Una calzada (principal o ramal) con bermas, pianos, líneas y barreras. */
function addRoad(group,samples,closed,{roadColor,nearOther}){
  const road=new Builder(),lateral=new Builder(),lines=new Builder(),walls=new Builder();
  const lift=roadColor===COLORS.coastal?0.03:0;
  road.strip(samples,closed,(m)=>-m.halfWidth,(m)=>m.halfWidth,lift,()=>roadColor);
  const curbColor=(flag)=>(m,i)=>flag(m)?(Math.floor(m.s/3)%2?COLORS.curbRed:COLORS.curbWhite):COLORS.shoulder;
  const cw=(m)=>Math.min(1.2,m.shoulder??0);
  for(const side of [1,-1]){
    const sh=(m)=>side>0?m.shoulderPos:m.shoulderNeg;
    const flag=(m)=>side>0?m.curbPos:m.curbNeg;
    // piano (franja junto al asfalto) y berma exterior
    lateral.strip(samples,closed,(m)=>side*m.halfWidth,(m)=>side*(m.halfWidth+Math.min(cw(m),sh(m))),lift,curbColor(flag));
    lateral.strip(samples,closed,(m)=>side*(m.halfWidth+Math.min(cw(m),sh(m))),(m)=>side*(m.halfWidth+sh(m)),lift,()=>COLORS.shoulder);
    // línea de borde
    lines.strip(samples,closed,(m)=>side*(m.halfWidth-0.45),(m)=>side*(m.halfWidth-0.2),lift+0.02,()=>COLORS.line);
    const dWall=(m)=>side*(m.halfWidth+sh(m)+0.25);
    walls.wall(samples,closed,dWall,0.95,lift,()=>COLORS.barrier,nearOther);
    walls.strip(samples,closed,(m)=>side*(m.halfWidth+sh(m)),(m)=>side*(m.halfWidth+sh(m)+0.5),lift+0.95,()=>COLORS.barrierCap,nearOther);
  }
  for(const b of [road,lateral,lines])group.add(b.mesh(mat()));
  group.add(walls.mesh(mat(0.8)));
}
/** Terreno que acompaña la cota de la pista y cae hacia el mar. */
function buildTerrain(track,cfg){
  const all=[...track.samples,...track.branches.flatMap((b)=>b.samples)];
  let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,minY=Infinity;
  for(const m of all){minX=Math.min(minX,m.x);maxX=Math.max(maxX,m.x);
    minZ=Math.min(minZ,m.z);maxZ=Math.max(maxZ,m.z);minY=Math.min(minY,m.y);}
  const {cell=14,margin=300,drop=0.06,maxDrop=14}=cfg;
  minX-=margin;maxX+=margin;minZ-=margin;maxZ+=margin;
  const nx=Math.ceil((maxX-minX)/cell)+1,nz=Math.ceil((maxZ-minZ)/cell)+1;
  // índice espacial para el muestreo más cercano
  const bucket=40,grid=new Map();
  all.forEach((m,i)=>{const k=`${Math.floor(m.x/bucket)},${Math.floor(m.z/bucket)}`;
    (grid.get(k)??grid.set(k,[]).get(k)).push(i);});
  const nearest=(x,z)=>{
    const cx=Math.floor(x/bucket),cz=Math.floor(z/bucket);
    for(let r=1;r<=12;r++){let best=-1,bd=Infinity;
      for(let ix=cx-r;ix<=cx+r;ix++)for(let iz=cz-r;iz<=cz+r;iz++){
        for(const i of grid.get(`${ix},${iz}`)??[]){
          const m=all[i],d=(m.x-x)**2+(m.z-z)**2;if(d<bd){bd=d;best=i;}}}
      if(best>=0&&Math.sqrt(bd)<=(r-1)*bucket+bucket)return {m:all[best],dist:Math.sqrt(bd)};}
    return null;};
  const pos=[],col=[],idx=[],grass=rgb('#58804c'),rock=rgb('#77736a'),sand=rgb('#b8a77e');
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
    const x=minX+i*cell,z=minZ+k*cell,hit=nearest(x,z);
    let y,t;
    if(hit){const m=hit.m;
      const edge=m.halfWidth+Math.max(m.shoulderNeg??0,m.shoulderPos??0)+0.6;
      const over=Math.max(0,hit.dist-edge);
      const d=Math.min(over*drop,maxDrop);
      y=m.y-0.5-Math.abs(tanB(m))*edge-d;t=d/maxDrop;}
    else{y=minY-0.5-maxDrop;t=1;}
    pos.push(x,y,z);
    const c=t<0.35?grass:t<0.8?rock:sand;col.push(c[0],c[1],c[2]);
  }
  for(let k=0;k<nz-1;k++)for(let i=0;i<nx-1;i++){
    const a=k*nx+i,b=a+1,c=a+nx,d=c+1;idx.push(a,c,b,b,c,d);}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  geo.setIndex(idx);geo.computeVertexNormals();
  const terrain=new THREE.Mesh(geo,new THREE.MeshStandardMaterial(
    {vertexColors:true,roughness:1}));
  terrain.receiveShadow=true;
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(8000,8000),
    new THREE.MeshStandardMaterial({color:'#2a6f8f',roughness:0.35,metalness:0.1}));
  sea.rotation.x=-Math.PI/2;sea.position.set((minX+maxX)/2,minY-0.5-maxDrop-0.4,(minZ+maxZ)/2);
  return [terrain,sea];
}
export function buildTrackMesh(track){
  const group=new THREE.Group();
  const branchSamples=track.branches.flatMap((b)=>b.samples);
  /** ¿Hay otro tramo cerca? (zona de bifurcación: sin barrera en medio) */
  const near=(others,reach)=>(m)=>{
    for(const o of others){const dx=o.x-m.x,dz=o.z-m.z;
      if(dx*dx+dz*dz<reach*reach)return true;}return false;};
  const mainNear=branchSamples.length?near(branchSamples,40):()=>false;
  addRoad(group,track.samples,track.closed,{roadColor:COLORS.road,nearOther:mainNear});
  for(const b of track.branches)
    addRoad(group,b.samples,false,{roadColor:COLORS.coastal,
      nearOther:near(track.samples.filter((_,i)=>i%2===0),34)});
  // línea de salida a ancho completo de la calzada en s=0
  const s0=track.samples[0];
  const startLine=new THREE.Mesh(new THREE.BoxGeometry(s0.halfWidth*2,0.04,1.2),
    new THREE.MeshStandardMaterial({color:'#e8e8e8',roughness:0.8}));
  startLine.position.set(s0.x,s0.y+0.05,s0.z);startLine.rotation.y=s0.heading;
  startLine.receiveShadow=true;group.add(startLine);
  const coneGeo=new THREE.ConeGeometry(0.32,0.8,14);
  const coneMat=new THREE.MeshStandardMaterial({color:'#e8641c',roughness:0.7});
  for(const prop of track.def.props??[]){
    if(prop.kind!=='cone')continue;
    const p=track.pointAt(prop.at*track.length,prop.offset);
    const cone=new THREE.Mesh(coneGeo,coneMat);
    cone.position.set(p.x,p.y+0.4,p.z);cone.scale.setScalar(prop.scale??1);
    cone.castShadow=true;group.add(cone);
  }
  if(track.def.terrain)group.add(...buildTerrain(track,track.def.terrain));
  else{
    const ground=new THREE.Mesh(new THREE.CircleGeometry(420,48),
      new THREE.MeshStandardMaterial({color:'#3d6b45',roughness:1}));
    ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;group.add(ground);}
  return group;
}
