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
const photo=(id,map,res='1k')=>loader.loadAsync(asset(`./assets/m01/textures/${id}/${id}_${res}_${map}.jpg`))
  .then(tune)
  .catch(()=>{
    // Sin binarios, un píxel neutro: el mundo se ve plano pero se puede jugar.
    console.warn(`Falta la textura ${id}_${map}`)
    const flat=map==='nor_gl'?[128,128,255,255]:[150,142,128,255]
    const t=new T.DataTexture(new Uint8Array(flat),1,1)
    t.needsUpdate=true
    return tune(t)
  })

export async function circuitTextures(step=()=>{}){
  const list={
    asphalt:['asphalt_track','diff','2k'],asphaltN:['asphalt_track','nor_gl','2k'],
    sand:['coast_sand_04','diff'],sandN:['coast_sand_04','nor_gl'],
    shore:['coast_sand_rocks_02','diff'],shoreN:['coast_sand_rocks_02','nor_gl'],
    gravel:['sandy_gravel_02','diff'],gravelN:['sandy_gravel_02','nor_gl'],
    grass:['aerial_grass_rock','diff'],grassN:['aerial_grass_rock','nor_gl'],
    cliff:['cliff_side','diff'],cliffN:['cliff_side','nor_gl'],
    rockFace:['rock_face','diff'],rockFaceN:['rock_face','nor_gl'],
    concrete:['rough_concrete','diff'],concreteN:['rough_concrete','nor_gl'],
    trunk:['palm_tree_bark','diff'],trunkN:['palm_tree_bark','nor_gl']
  }
  const entries=await Promise.all(Object.entries(list).map(async([key,args])=>{
    const t=await photo(...args)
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
