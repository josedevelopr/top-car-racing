import * as THREE from 'three';
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js';
import {hdriUrl} from './Assets.js';
/**
 * Cielo + iluminación de entorno desde un HDRI (CC0). Del propio HDRI se
 * extrae la dirección del sol (píxel más brillante) para que la luz
 * direccional y las sombras coincidan con el cielo, y el color del
 * horizonte para la niebla.
 */
export async function loadEnvironment(view,file){
  const hdr=await new HDRLoader().setDataType(THREE.FloatType).loadAsync(hdriUrl(file));
  hdr.mapping=THREE.EquirectangularReflectionMapping;
  const {width:W,height:H,data}=hdr.image;
  let best=-1,bx=0,by=0,hr=0,hg=0,hb=0,hn=0;
  for(let y=0;y<H;y++){
    const el=Math.abs((0.5-(y+0.5)/H)*Math.PI);          // elevación del texel
    for(let x=0;x<W;x++){
      const i=(y*W+x)*4,r=data[i],g=data[i+1],b=data[i+2],l=r*0.2126+g*0.7152+b*0.0722;
      if(l>best&&el>0.02){best=l;bx=x;by=y;}
      if(el<0.14){hr+=r;hg+=g;hb+=b;hn++;}                // banda del horizonte
    }
  }
  const az=((bx+0.5)/W-0.5)*Math.PI*2,el=Math.abs((0.5-(by+0.5)/H)*Math.PI);
  const sunDir=new THREE.Vector3(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)).normalize();
  const tone=(v)=>{const c=v/Math.max(hn,1);return c/(1+c);};
  const fog=new THREE.Color().setRGB(tone(hr),tone(hg),tone(hb),THREE.LinearSRGBColorSpace);
  const pmrem=new THREE.PMREMGenerator(view.renderer);
  const env=pmrem.fromEquirectangular(hdr).texture;pmrem.dispose();
  view.scene.environment=env;view.scene.environmentIntensity=0.85;
  view.scene.background=hdr;view.scene.backgroundIntensity=0.9;view.scene.backgroundBlurriness=0.02;
  view.scene.fog=new THREE.Fog(fog.clone().multiplyScalar(0.92),300,1700);
  view.setSun(sunDir);
  return {sunDir,fog,sunLuminance:best};
}
