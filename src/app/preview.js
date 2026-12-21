import * as THREE from 'three';
import {vehicleById} from '../data/vehicles/index.js';
import {buildVehicleMesh} from '../vehicles/view/buildVehicleMesh.js';
import {loadVehicleModel} from '../vehicles/view/loadVehicleModel.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
/**
 * Estudio de diseño: un auto solo, luz de estudio y cámaras fijas
 * para comparar contra el plano. Uso: /preview.html?car=hot-hatch&view=hero
 * Vistas: hero, front, side, rear, top, chase.
 */
const params=new URLSearchParams(location.search);
const def=vehicleById(params.get('car')??'hot-hatch');
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=0.95;
document.getElementById('app').appendChild(renderer.domElement);
const scene=new THREE.Scene();
const studio=params.get('studio')==='1';
scene.background=new THREE.Color(studio?'#101216':'#dfe5ea');
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
const camera=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,0.1,100);
/** @type {Record<string,{pos:[number,number,number],look:[number,number,number]}>} */
const views={
  hero:{pos:[4.6,2.0,5.2],look:[0,0.55,0]},
  front:{pos:[0,1.0,7.2],look:[0,0.65,0]},
  side:{pos:[7.4,1.0,0],look:[0,0.6,0]},
  rear:{pos:[-4.4,2.0,-5.4],look:[0,0.6,0]},
  top:{pos:[0.01,9.5,0.01],look:[0,0,0]},
  chase:{pos:[1.6,2.4,-6.5],look:[0,0.7,2]},
};
const view=views[params.get('view')??'hero']??views.hero;
camera.position.set(...view.pos);camera.lookAt(...view.look);
// Cámara libre: arrastrar gira, rueda acerca, botón derecho desplaza.
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(...view.look);
controls.enableDamping=true;controls.dampingFactor=0.08;
controls.minDistance=2.5;controls.maxDistance=18;
controls.maxPolarAngle=Math.PI*0.52;
controls.update();
const sun=new THREE.DirectionalLight('#fff4e0',2.6);
sun.position.set(6,9,4);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-5;sun.shadow.camera.right=5;
sun.shadow.camera.top=5;sun.shadow.camera.bottom=-5;
scene.add(sun,new THREE.HemisphereLight('#eaf4ff','#8a8f96',1.1));
const fill=new THREE.DirectionalLight('#dfeaff',0.9);
fill.position.set(-6,4,-5);scene.add(fill);
const ground=new THREE.Mesh(new THREE.CircleGeometry(14,64),
  new THREE.MeshStandardMaterial({color:studio?'#1a1d22':'#c9d1d8',roughness:studio?0.35:1,metalness:studio?0.1:0}));
ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
if(!studio){
  const grid=new THREE.GridHelper(16,32,'#9aa6b0','#b7c1ca');
  grid.position.y=0.001;scene.add(grid);
}else{
  // Estudio tipo Gemini: barras de luz emisivas para leer la pintura.
  for(const [x,y,z,ry] of [[-4.5,3.2,0,Math.PI/2],[4.5,3.2,0,-Math.PI/2],[0,5.2,-2,0]]){
    const bar=new THREE.Mesh(new THREE.PlaneGeometry(6,0.7),
      new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide}));
    bar.position.set(x,y,z);bar.rotation.y=ry;bar.lookAt(0,0.6,0);scene.add(bar);
    const l=new THREE.PointLight('#ffffff',60,20);l.position.set(x*0.8,y,z);scene.add(l);
  }
}
const mesh=params.get('model')==='glb'
  ? await loadVehicleModel(def,`/assets/vehicles/${params.get('file')??def.id}.glb`,params.get('livery')??'sunagakure')
    ?? buildVehicleMesh(def,{livery:params.get('livery')??undefined})
  : buildVehicleMesh(def,{livery:params.get('livery')??undefined});
scene.add(mesh.group);
renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
globalThis.__ready=true;
