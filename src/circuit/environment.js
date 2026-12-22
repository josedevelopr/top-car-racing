// Cielo y luz de entorno desde un HDRI (CC0). Del propio cielo se sacan la
// dirección del sol, para que la luz y las sombras coincidan con él, y el color
// del horizonte, para la niebla. Sin el archivo se ve con un cielo liso.
import * as THREE from 'three'
import {HDRLoader} from 'three/examples/jsm/loaders/HDRLoader.js'
import {hdriUrl} from './assets.js'

function readSky(hdr){
  const {width:W,height:H,data}=hdr.image
  let best=-1,bx=0,by=0,hr=0,hg=0,hb=0,hn=0
  for(let y=0;y<H;y++){
    const el=Math.abs((.5-(y+.5)/H)*Math.PI)
    for(let x=0;x<W;x++){
      const i=(y*W+x)*4,r=data[i],g=data[i+1],b=data[i+2],l=r*.2126+g*.7152+b*.0722
      if(l>best&&el>.02){best=l;bx=x;by=y}
      if(el<.14){hr+=r;hg+=g;hb+=b;hn++}
    }
  }
  const az=((bx+.5)/W-.5)*Math.PI*2,el=Math.abs((.5-(by+.5)/H)*Math.PI)
  const sun=new THREE.Vector3(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el)).normalize()
  const tone=v=>{const c=v/Math.max(hn,1);return c/(1+c)}
  return {sun,haze:new THREE.Color().setRGB(tone(hr),tone(hg),tone(hb),THREE.LinearSRGBColorSpace)}
}

export async function loadEnvironment(renderer,scene,file){
  let sky={sun:new THREE.Vector3(.5,.5,-.7).normalize(),haze:new THREE.Color('#9fbcd4')}
  try{
    const hdr=await new HDRLoader().setDataType(THREE.FloatType).loadAsync(hdriUrl(file))
    hdr.mapping=THREE.EquirectangularReflectionMapping
    sky=readSky(hdr)
    const pmrem=new THREE.PMREMGenerator(renderer)
    scene.environment=pmrem.fromEquirectangular(hdr).texture
    pmrem.dispose()
    scene.environmentIntensity=.85
    scene.background=hdr
    scene.backgroundIntensity=.9
    scene.backgroundBlurriness=.02
  }catch(error){
    console.warn('Sky unavailable; using a plain one.',error)
    scene.background=sky.haze
  }
  sky.haze.multiplyScalar(.92)
  scene.fog=new THREE.Fog(sky.haze,300,1700)
  return sky
}
