// Texturas del circuito. Los sombreadores de STRADA trabajan en el espacio de la
// pantalla (sin conversión sRGB), así que los mapas fotográficos se cargan con
// sus valores tal cual. Fuentes CC0: ver public/assets/CREDITS.md.
import * as T from 'three'
import {asset} from '../asset.js'

const loader=new T.TextureLoader()
function tune(t,repeat=true){
  t.colorSpace=T.NoColorSpace
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=8
  return t
}
function flat(rgba){
  const t=new T.DataTexture(new Uint8Array(rgba),1,1)
  t.needsUpdate=true
  return tune(t)
}
// Sin binarios, un píxel neutro: el mundo se ve plano pero se puede jugar.
const missing=name=>{console.warn('Falta la textura '+name);return flat([150,142,128,255])}

const photo=(id,map,res='1k')=>loader.loadAsync(asset(`./assets/m01/textures/${id}/${id}_${res}_${map}.jpg`))
  .then(tune)
  .catch(()=>missing(`${id}_${map}`))

// Los sombreadores solo usan x e y de cada normal, así que la rugosidad y la
// oclusión de la foto viajan en los canales libres de la misma textura: no
// gastan unidades de textura (el mínimo de WebGL2 es 16) ni memoria.
// R,G = normal · B = rugosidad · A = oclusión relativa a su media (0.5 = media),
// para dar volumen a las juntas sin oscurecer el conjunto.
async function pixels(url,size){
  const response=await fetch(url)
  if(!response.ok)throw Error(url)
  const image=await createImageBitmap(await response.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none',
    ...size&&{resizeWidth:size,resizeHeight:size,resizeQuality:'high'}})
  const canvas=document.createElement('canvas')
  canvas.width=image.width;canvas.height=image.height
  const g=canvas.getContext('2d',{willReadFrequently:true})
  g.drawImage(image,0,0)
  image.close()
  return g.getImageData(0,0,canvas.width,canvas.height)
}
function relief(data,width,height){
  const t=new T.DataTexture(data,width,height)
  t.magFilter=T.LinearFilter
  t.minFilter=T.LinearMipmapLinearFilter
  t.generateMipmaps=true
  t.needsUpdate=true
  return tune(t)
}
const surface=(id,res='1k')=>packed(map=>asset(`./assets/m01/textures/${id}/${id}_${res}_${map}.jpg`),id)
async function packed(url,id,size){
  try{
    const [nor,arm]=await Promise.all([pixels(url('nor_gl'),size),pixels(url('arm'),size).catch(()=>null)])
    const {width,height}=nor,out=new Uint8Array(width*height*4)
    let mean=0
    if(arm){
      for(let i=0;i<width*height;i++)mean+=arm.data[i*4]
      mean/=width*height
    }
    // La fila 0 de la textura es la de abajo, como con TextureLoader.
    for(let y=0;y<height;y++){
      let from=(height-1-y)*width*4,to=y*width*4
      for(let x=0;x<width;x++,from+=4,to+=4){
        out[to]=nor.data[from]
        out[to+1]=nor.data[from+1]
        out[to+2]=arm?arm.data[from+1]:210
        out[to+3]=arm&&mean>0?Math.min(255,Math.round(arm.data[from]/mean*127.5)):128
      }
    }
    return relief(out,width,height)
  }catch{
    console.warn(`Falta la textura ${id}_nor_gl`)
    return relief(new Uint8Array([128,128,210,128]),1,1)
  }
}

// Texturas propias del cañón (M02). La tierra laterita ocupa el lugar de la
// arena de costa; madera y chapa van a 512 para no pasar del tope de memoria.
const canyonUrl=(id,map)=>asset(`./assets/m02/textures/${id}/${id}_${map}_1k.jpg`)
async function canyonPhoto(id,size){
  try{
    const data=await pixels(canyonUrl(id,'diff'),size)
    const {width,height}=data,out=new Uint8Array(data.data.length)
    for(let y=0;y<height;y++)out.set(data.data.subarray((height-1-y)*width*4,(height-y)*width*4),y*width*4)
    return relief(out,width,height)
  }catch{return missing(id+'_diff')}
}

export async function canyonTextures(step=()=>{}){
  const soil='red_laterite_soil_stones'
  const list={
    sand:()=>canyonPhoto(soil),sandN:()=>packed(map=>canyonUrl(soil,map),soil),
    planks:()=>canyonPhoto('weathered_planks',512),planksN:()=>packed(map=>canyonUrl('weathered_planks',map),'weathered_planks',512),
    rust:()=>canyonPhoto('rusty_metal_02',512),rustN:()=>packed(map=>canyonUrl('rusty_metal_02',map),'rusty_metal_02',512)
  }
  const entries=await Promise.all(Object.entries(list).map(async([key,load])=>{
    const t=await load()
    step()
    return [key,{value:t}]
  }))
  return Object.fromEntries(entries)
}

export async function circuitTextures(step=()=>{}){
  const list={
    asphalt:()=>photo('asphalt_track','diff','2k'),asphaltN:()=>surface('asphalt_track','2k'),
    sand:()=>photo('coast_sand_04','diff'),sandN:()=>surface('coast_sand_04'),
    shore:()=>photo('coast_sand_rocks_02','diff'),shoreN:()=>surface('coast_sand_rocks_02'),
    gravel:()=>photo('sandy_gravel_02','diff'),gravelN:()=>surface('sandy_gravel_02'),
    grass:()=>photo('aerial_grass_rock','diff'),grassN:()=>surface('aerial_grass_rock'),
    cliff:()=>photo('cliff_side','diff'),cliffN:()=>surface('cliff_side'),
    rockFace:()=>photo('rock_face','diff'),rockFaceN:()=>surface('rock_face'),
    concrete:()=>photo('rough_concrete','diff'),concreteN:()=>surface('rough_concrete'),
    trunk:()=>photo('palm_tree_bark','diff'),trunkN:()=>surface('palm_tree_bark')
  }
  const entries=await Promise.all(Object.entries(list).map(async([key,load])=>{
    const t=await load()
    step()
    return [key,{value:t}]
  }))
  return Object.fromEntries(entries)
}

/** Textura dibujada en un canvas (carteles, malla de alambre…). */
export function canvasTexture(width,height,draw,{repeat=false,mips=true}={}){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  const g=c.getContext('2d')
  draw(g,width,height)
  const t=new T.CanvasTexture(c)
  tune(t,repeat)
  t.generateMipmaps=mips
  if(!mips)t.minFilter=T.LinearFilter
  return t
}
