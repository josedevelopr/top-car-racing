import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
/**
 * Carga un modelo GLB de tienda adaptado y lo normaliza a las medidas
 * del VehicleDef (largo exacto, suelo en y=0, frente hacia +Z).
 * Devuelve null si el archivo no existe: el builder procedural es el
 * fallback. Las ruedas separadas por nombre (wheel_FL...) se exponen
 * para dirección/giro cuando el modelo las trae.
 */
const LIVERY={sunagakure:{base:'#d8c39e',stripe:'#2f5241',accent:'#c8232c',roof:'#1e1e1e',banner:'SUNAGAKURE RACING',side:'KAZEKAGE'},
tricolor:{base:'#f4f4f0',stripe:'#00916e',accent:'#d7263d',roof:'#f4f4f0',banner:'VIENTO RACING',side:'VIENTO'}};
function decalTexture(draw,w=512,h=256){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const tex=new THREE.CanvasTexture(c);tex.anisotropy=8;tex.colorSpace=THREE.SRGBColorSpace;return tex;
}

/** Envuelve cada rueda GLB en un pivote de dirección: steer gira en Y
 *  sobre el grupo y spin en X sobre el nodo, sin mezclar Euler. */
function wheelPivots(model){
  const wheels={};
  for(const key of ['fl','fr','rl','rr']){
    const node=model.getObjectByName(`wheel_${key.toUpperCase()}`)
      ??model.getObjectByName(`Wheel_${key.toUpperCase()}`);
    if(!node||!node.parent)continue;
    const pivot=new THREE.Group();pivot.name=`steer_${key.toUpperCase()}`;
    pivot.position.copy(node.position);pivot.quaternion.copy(node.quaternion);
    node.parent.add(pivot);pivot.add(node);
    node.position.set(0,0,0);node.quaternion.identity();
    wheels[key]={steer:pivot,spin:node};
  }
  return wheels;
}
/** @returns {Promise<any>} */
export async function loadVehicleModel(def,url,liveryName='sunagakure'){
  try{
    const gltf=await new GLTFLoader().loadAsync(url);
    const model=gltf.scene;
    let box=new THREE.Box3().setFromObject(model);
    let size0=box.getSize(new THREE.Vector3());
    if(size0.x>size0.z){model.rotation.y=Math.PI/2;box=new THREE.Box3().setFromObject(model);}
    const size=box.getSize(new THREE.Vector3());
    const scale=def.dims.length/size.z;
    model.scale.setScalar(scale);
    const scaled=new THREE.Box3().setFromObject(model);
    const center=scaled.getCenter(new THREE.Vector3());
    model.position.set(-center.x,-scaled.min.y,-center.z);
    const group=new THREE.Group();group.name=def.id;
    group.add(model);
    // Adaptación a nuestro diseño: librea por materiales nombrados.
    // Los GLB propios (carKit/Strada) ya traen librea/decals: no superponer nada.
    if(url.includes('carkit')||url.includes('strada')){
      const wheels=wheelPivots(model);
      group.traverse((o)=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
      return {group,body:model,wheels,materials:{},livery:null,source:url};
    }
    const liv=LIVERY[liveryName]??LIVERY.sunagakure;
    model.traverse((o)=>{
      if(!(o instanceof THREE.Mesh))return;
      const mats=Array.isArray(o.material)?o.material:[o.material];
      for(const m of mats){
        const n=(m.name??'').toLowerCase();
        if(!('color' in m))continue;
        if(n.includes('stripe')||n.includes('rally_blue'))m.color.set(liv.stripe);
        else if(n.includes('alloy'))m.color.set('#f4f4f4');
        else if(n.includes('roof'))m.color.set(liv.roof);
        else if(n.includes('paint')||n.includes('body'))m.color.set(liv.base);
        else if(n.includes('accent')||n.includes('mudflap'))m.color.set(liv.accent);
        if('clearcoat' in m){m.clearcoat=0.8;m.roughness=Math.min(m.roughness??0.3,0.25);}
      }
    });
    // Dorsal #7 en puertas y banner de parabrisas (calcomanías).
    const plate=decalTexture((x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);
      x.fillStyle='#111';x.font='900 190px Arial';x.textAlign='center';x.textBaseline='middle';
      x.fillText('#7',w/2,h/2+8);});
    const plateMat=new THREE.MeshStandardMaterial({map:plate,roughness:0.4,polygonOffset:true,polygonOffsetFactor:-2});
    const hw=def.dims.width/2;
    for(const side of [1,-1]){
      const p=new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.28),plateMat);
      p.position.set(side*(hw*0.96),0.72,0.05);p.rotation.y=side*Math.PI/2;group.add(p);
      const kaz=new THREE.Mesh(new THREE.PlaneGeometry(0.72,0.13),
        new THREE.MeshStandardMaterial({transparent:true,roughness:0.4,polygonOffset:true,polygonOffsetFactor:-2,
          map:decalTexture((x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle=liv.stripe;
            x.font='900 92px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(liv.side,w/2,h/2);})}));
      kaz.position.set(side*(hw*0.94),0.98,-1.18);kaz.rotation.y=side*Math.PI/2;group.add(kaz);
    }
    const dark=new THREE.MeshStandardMaterial({color:liv.roof,roughness:0.75,metalness:0.05});
    const olive=new THREE.MeshStandardMaterial({color:liv.stripe,roughness:0.25,metalness:0.05});
    const wing=new THREE.Group();wing.name='chassis_aero_wing';
    for(const [y,z,tilt] of [[1.36,-1.84,-0.18],[1.25,-1.78,-0.12]]){
      const plane=new THREE.Mesh(new THREE.BoxGeometry(1.42,0.035,0.30),olive);
      plane.position.set(0,y,z);plane.rotation.x=tilt;plane.castShadow=true;wing.add(plane);
    }
    for(const sx of [0.58,-0.58]){
      const mount=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.34,0.16),dark);
      mount.position.set(sx,1.16,-1.80);wing.add(mount);
      const end=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.20,0.36),olive);
      end.position.set(sx*1.22,1.30,-1.81);wing.add(end);
    }
    group.add(wing);
    const banner=new THREE.Mesh(new THREE.PlaneGeometry(0.98,0.13),
      new THREE.MeshStandardMaterial({roughness:0.5,polygonOffset:true,polygonOffsetFactor:-2,
        map:decalTexture((x,w,h)=>{x.fillStyle='#1e1e1e';x.fillRect(0,0,w,h);x.fillStyle='#fff';
          x.font='900 64px Arial';x.textAlign='center';x.textBaseline='middle';x.fillText(liv.banner,w/2,h/2);},1024,128)}));
    banner.position.set(0,1.235,0.63);banner.rotation.x=-0.55;group.add(banner);
    const wheels=wheelPivots(model);
    group.traverse((o)=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;}});
    return {group,body:model,wheels,materials:{},livery:liv,source:url};
  }catch{return null;}
}
