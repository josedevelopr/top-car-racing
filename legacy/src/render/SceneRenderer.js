import * as THREE from 'three';
/** Renderer/escena/luces base. Presupuesto: 60 FPS, <=300 draw calls (arquitectura §14). */
export class SceneRenderer{
  constructor(container){
    this.renderer=new THREE.WebGLRenderer({antialias:true});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=0.95;
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);
    this.scene=new THREE.Scene();
    this.scene.background=new THREE.Color('#87b5d9');
    this.scene.fog=new THREE.Fog('#87b5d9',260,1100);
    this.camera=new THREE.PerspectiveCamera(62,1,0.5,2500);
    const sun=new THREE.DirectionalLight('#fff2dd',2.6);
    this.sun=sun;this.sunOffset=new THREE.Vector3(80,120,40);
    sun.position.copy(this.sunOffset);sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.near=1;sun.shadow.camera.far=420;sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.05;
    sun.shadow.camera.left=-90;sun.shadow.camera.right=90;
    sun.shadow.camera.top=90;sun.shadow.camera.bottom=-90;
    this.scene.add(sun,sun.target,new THREE.HemisphereLight('#cfe8ff','#3d5a3a',0.3));
    this.resize=()=>{const w=innerWidth,h=innerHeight;
      this.renderer.setSize(w,h);this.camera.aspect=w/h;
      this.camera.updateProjectionMatrix();};
    addEventListener('resize',this.resize);this.resize();
  }
  /** Dirección del sol (del HDRI): la luz y su sombra la siguen. */
  setSun(dir,color='#ffe0b0',intensity=3.4){
    this.sunOffset.copy(dir).multiplyScalar(160);
    this.sun.color.set(color);this.sun.intensity=intensity;}
  /** La luz y su volumen de sombra acompañan al foco (el auto). */
  focus(x,y,z){this.sun.target.position.set(x,y,z);
    this.sun.position.set(x+this.sunOffset.x,y+this.sunOffset.y,z+this.sunOffset.z);}
  render(){this.renderer.render(this.scene,this.camera);}
  get stats(){return {drawCalls:this.renderer.info.render.calls,
    triangles:this.renderer.info.render.triangles};}
}
