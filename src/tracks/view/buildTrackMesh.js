import * as THREE from 'three';
/**
 * Vista base de pista: cinta de asfalto desde las muestras horneadas,
 * bordes, línea de salida y conos de los props. Antigravity extiende
 * aquí el arte de mapas (terreno, props instanciados, señalización)
 * sin tocar el bake ni las consultas.
 */
export function buildTrackMesh(track){
  const group=new THREE.Group();
  const samples=track.samples;
  const positions=[],indices=[];
  samples.forEach((m,i)=>{
    positions.push(m.x-m.nx*m.halfWidth,0.02,m.z-m.nz*m.halfWidth,
                   m.x+m.nx*m.halfWidth,0.02,m.z+m.nz*m.halfWidth);
    const a=i*2,b=((i+1)%samples.length)*2;
    indices.push(a,b,a+1,b,b+1,a+1);
  });
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const road=new THREE.Mesh(geo,new THREE.MeshStandardMaterial(
    {color:'#2b3038',roughness:0.94}));
  road.receiveShadow=true;group.add(road);
  const edgeMat=new THREE.MeshStandardMaterial({color:'#e8e8e8',roughness:0.8});
  for(const side of [-1,1]){
    const pts=samples.map((m)=>new THREE.Vector3(
      m.x+m.nx*m.halfWidth*side,0.05,m.z+m.nz*m.halfWidth*side));
    const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({color:side<0?'#d7263d':'#f4f4f0'}));
    group.add(line);
  }
  const start=track.pointAt(0,0);
  const startLine=new THREE.Mesh(new THREE.BoxGeometry(track.def.width,0.04,1.2),
    edgeMat);
  startLine.position.set(start.x,0.04,start.z);startLine.rotation.y=start.heading;
  group.add(startLine);
  const coneGeo=new THREE.ConeGeometry(0.32,0.8,14);
  const coneMat=new THREE.MeshStandardMaterial({color:'#e8641c',roughness:0.7});
  for(const prop of track.def.props??[]){
    if(prop.kind!=='cone')continue;
    const p=track.pointAt(prop.at*track.length,prop.offset);
    const cone=new THREE.Mesh(coneGeo,coneMat);
    cone.position.set(p.x,0.4,p.z);cone.scale.setScalar(prop.scale??1);
    cone.castShadow=true;group.add(cone);
  }
  const ground=new THREE.Mesh(new THREE.CircleGeometry(420,48),
    new THREE.MeshStandardMaterial({color:'#3d6b45',roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;group.add(ground);
  return group;
}
