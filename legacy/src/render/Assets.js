import * as THREE from 'three';
/**
 * Carga de texturas PBR (Poly Haven, CC0; ver public/assets/CREDITS.md).
 * Todo es asíncrono y tolerante a fallos: el material arranca con su color
 * plano y, cuando llega cada mapa, se activa. Si un archivo falta (p. ej.
 * una rama sin los binarios) el juego sigue con colores planos.
 * Presupuesto de memoria: cada mapa se reduce a `maxSize` al cargarlo
 * (los JPG vienen a 1K/2K; ver arquitectura §14).
 */
const BASE='./assets/m01/';
const cache=new Map();
function loadImage(url){
  return new Promise((resolve,reject)=>{
    const img=new Image();img.decoding='async';
    img.onload=()=>resolve(img);img.onerror=()=>reject(new Error(`no se pudo cargar ${url}`));
    img.src=url;});
}
/**
 * Textura con carga diferida; `onReady` recibe la textura ya con imagen.
 * @param {string} path
 * @param {{srgb?:boolean,maxSize?:number,anisotropy?:number}} [opts]
 * @param {(t:THREE.Texture)=>void} [onReady]
 */
export function loadTexture(path,{srgb=false,maxSize=1024,anisotropy=8}={},onReady=(_t)=>{}){
  const key=`${path}|${srgb}|${maxSize}`;
  const hit=cache.get(key);
  if(hit){hit.ready.then(onReady,()=>{});return hit.tex;}
  const tex=new THREE.Texture();
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;
  tex.anisotropy=anisotropy;tex.generateMipmaps=true;
  tex.minFilter=THREE.LinearMipmapLinearFilter;tex.magFilter=THREE.LinearFilter;
  const ready=loadImage(BASE+path).then((img)=>{
    let src=img;
    if(Math.max(img.width,img.height)>maxSize){
      const k=maxSize/Math.max(img.width,img.height);
      const c=document.createElement('canvas');
      c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);src=c;}
    tex.image=src;tex.needsUpdate=true;return tex;});
  ready.then(onReady,()=>{});
  cache.set(key,{tex,ready});
  return tex;
}
/**
 * Aplica el set PBR `<id>` (diff, arm, nor_gl) a un MeshStandardMaterial.
 * `tile` = metros por repetición (sirve para calcular UV en mundo).
 */
export function applyPBR(mat,id,{res='1k',maxDiff=1024,maxOther=512,normalScale=1,useDiffuse=true,useArm=true}={}){
  const f=(suf)=>`textures/${id}/${id}_${res}_${suf}.jpg`;
  if(useDiffuse)loadTexture(f('diff'),{srgb:true,maxSize:maxDiff},(t)=>{mat.map=t;mat.needsUpdate=true;});
  loadTexture(f('nor_gl'),{maxSize:maxOther},(t)=>{mat.normalMap=t;mat.normalScale=new THREE.Vector2(normalScale,normalScale);mat.needsUpdate=true;});
  if(useArm)loadTexture(f('arm'),{maxSize:maxOther},(t)=>{
    mat.aoMap=t;mat.roughnessMap=t;mat.metalnessMap=t;mat.roughness=1;mat.metalness=1;mat.needsUpdate=true;});
  return mat;
}
export const hdriUrl=(name)=>`${BASE}hdri/${name}`;
