import * as THREE from 'three';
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
    this.scene.fog=new THREE.Fog('#87b5d9',260,1100);
    this.camera=new THREE.PerspectiveCamera(62,1,0.5,2500);
    const sun=new THREE.DirectionalLight('#fff2dd',2.6);
    this.sun=sun;this.sunOffset=new THREE.Vector3(80,120,40);
    sun.position.copy(this.sunOffset);sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);
    sun.shadow.camera.left=-90;sun.shadow.camera.right=90;
    sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;
    this.scene.add(sun,sun.target,new THREE.HemisphereLight('#cfe8ff','#3d5a3a',0.9));
    this.resize=()=>{const w=innerWidth,h=innerHeight;
      this.renderer.setSize(w,h);this.camera.aspect=w/h;
      this.camera.updateProjectionMatrix();};
    addEventListener('resize',this.resize);this.resize();
  }
  /** La luz y su volumen de sombra acompañan al foco (el auto). */
  focus(x,y,z){this.sun.target.position.set(x,y,z);
    this.sun.position.set(x+this.sunOffset.x,y+this.sunOffset.y,z+this.sunOffset.z);}
  render(){this.renderer.render(this.scene,this.camera);}
  get stats(){return {drawCalls:this.renderer.info.render.calls,
    triangles:this.renderer.info.render.triangles};}
}
