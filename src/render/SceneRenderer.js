import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
/** Renderer/escena/luces base. Presupuesto: 60 FPS, <=300 draw calls (arquitectura §14). */
export class SceneRenderer{
  constructor(container){
    this.renderer=new THREE.WebGLRenderer({antialias:true});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);
    this.scene=new THREE.Scene();
    this.scene.background=new THREE.Color('#87b5d9');
    this.scene.fog=new THREE.Fog('#87b5d9',180,520);
    const pmrem=new THREE.PMREMGenerator(this.renderer);
    this.scene.environment=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
    this.camera=new THREE.PerspectiveCamera(62,1,0.1,900);
    const sun=new THREE.DirectionalLight('#fff2dd',2.6);
    sun.position.set(80,120,40);sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.camera.left=-90;sun.shadow.camera.right=90;
    sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;
    this.scene.add(sun,new THREE.HemisphereLight('#cfe8ff','#3d5a3a',0.9));
    this.resize=()=>{const w=innerWidth,h=innerHeight;
      this.renderer.setSize(w,h);this.camera.aspect=w/h;
      this.camera.updateProjectionMatrix();};
    addEventListener('resize',this.resize);this.resize();
  }
  render(){this.renderer.render(this.scene,this.camera);}
  get stats(){return {drawCalls:this.renderer.info.render.calls,
    triangles:this.renderer.info.render.triangles};}
}
