// Modelos de fondo del M01 (vehículos, tribuna, boxes, público, props):
// pack binario horneado offline desde fuentes gratuitas con licencia clara
// (vinish.dev CC BY 4.0, Poly Haven CC0, kkyqr CC0, Microsoft Rocketbox MIT;
// ver public/assets/CREDITS.md y tools/m01-models/). Cada modelo es una
// geometría fusionada por material con un atlas compartido: `tone` es el
// color base, `tint` marca qué vértices toman el color de la instancia
// (librea/pintura) y `gloss` el brillo especular. Sin pack, el circuito
// cae a las piezas procedurales de structures.js.
import * as T from 'three'
import {binary,asset} from '../asset.js'

const VERTEX=24 // pos i16x3, nor i8x3+pad, uv u16x2, tone u8x3, tint u8, gloss u8, pad

/** Parsea pack.bin a geometrías listas para el material `model`. */
export function parseModelPack(buffer){
  const bytes=new Uint8Array(buffer)
  const magic=String.fromCharCode(...bytes.subarray(0,5))
  if(magic!=='TCRM1')throw Error('Pack de modelos no reconocido')
  const view=new DataView(buffer)
  const headerLength=view.getUint32(5,true)
  const header=JSON.parse(new TextDecoder().decode(bytes.subarray(9,9+headerLength)))
  const base=9+headerLength
  const geometries={}
  for(const [name,info] of Object.entries(header.models)){
    const {bbox,verts,indexCount}=info
    const position=new Float32Array(verts*3),normal=new Float32Array(verts*3)
    const uv=new Float32Array(verts*2),tone=new Float32Array(verts*3)
    const tint=new Float32Array(verts),gloss=new Float32Array(verts)
    for(let i=0;i<verts;i++){
      const o=base+info.offset+i*VERTEX
      for(let k=0;k<3;k++){
        position[i*3+k]=bbox[0][k]+view.getUint16(o+k*2,true)/65535*(bbox[1][k]-bbox[0][k])
        normal[i*3+k]=view.getInt8(o+6+k)/127
        tone[i*3+k]=bytes[o+14+k]/255
      }
      uv[i*2]=view.getUint16(o+10,true)/65535
      uv[i*2+1]=view.getUint16(o+12,true)/65535
      tint[i]=bytes[o+17]/255
      gloss[i]=bytes[o+18]/255
    }
    const index=new Uint16Array(buffer,base+info.indexOffset,indexCount)
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(position,3))
    geometry.setAttribute('normal',new T.BufferAttribute(normal,3))
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    geometry.setAttribute('tone',new T.BufferAttribute(tone,3))
    geometry.setAttribute('tint',new T.BufferAttribute(tint,1))
    geometry.setAttribute('gloss',new T.BufferAttribute(gloss,1))
    geometry.setIndex(new T.BufferAttribute(index.slice(),1))
    geometry.computeBoundingSphere()
    geometry.userData.bbox=bbox
    geometries[name]=geometry
  }
  return geometries
}

async function loadPack(folder,images,step){
  try{
    const loader=new T.TextureLoader()
    const [packResponse,...textures]=await Promise.all([
      binary(folder+'pack.bin'),
      ...images.map(name=>loader.loadAsync(asset(folder+name)))
    ])
    if(!packResponse.ok)throw Error('pack.bin '+packResponse.status)
    const geometries=parseModelPack(await packResponse.arrayBuffer())
    for(const texture of textures){
      texture.colorSpace=T.NoColorSpace
      texture.anisotropy=8
    }
    step()
    return {geometries,textures}
  }catch(error){
    console.warn(`Sin los modelos de ${folder}, se usa el procedural:`,error.message)
    step()
    return null
  }
}

/** Carga pack + atlas; si falta algo devuelve null y se usa el procedural. */
export async function loadCircuitModels(step=()=>{}){
  const pack=await loadPack('./assets/m01/models/',['atlas.webp'],step)
  return pack&&{geometries:pack.geometries,atlas:pack.textures[0]}
}

/** Escaneos del cañón (M02): pared, peñascos y matorral, con su relieve. */
export async function loadScans(step=()=>{}){
  const pack=await loadPack('./assets/m02/models/',['atlas.webp','normal.webp'],step)
  return pack&&{geometries:pack.geometries,color:pack.textures[0],normal:pack.textures[1]}
}
