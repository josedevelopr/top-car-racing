import * as THREE from 'three';
/** Utilidades de vista (solo render): ruido, PRNG determinista y lienzos. */
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smoothstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
/** PRNG determinista (LCG): el mismo mapa se ve igual en cada carga. */
export function rng(seed){let s=(seed>>>0)||1;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};}
const hash=(x,y)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;
  h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;};
/** Ruido de valor 2D en [0,1]. */
export function noise2(x,y){
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi;
  const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
  const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);
  return lerp(lerp(a,b,u),lerp(c,d,u),v);}
export function fbm(x,y,oct=3){let a=0,amp=0.5,f=1;
  for(let i=0;i<oct;i++){a+=noise2(x*f,y*f)*amp;amp*=0.5;f*=2;}return a/0.875;}
/** Lienzo 2D (solo navegador); null en Node. */
export function makeCanvas(w,h){
  if(typeof document==='undefined')return null;
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
/** Normal map procedural de oleaje (tileable). */
export function makeWaterNormal(size=256){
  const c=makeCanvas(size,size);if(!c)return null;
  const ctx=c.getContext('2d'),img=ctx.createImageData(size,size);
  const W=[[3,1,1],[-2,4,0.8],[5,2,0.6],[1,6,0.5],[7,-3,0.35],[4,7,0.28],[9,5,0.2],[-6,8,0.16],[11,-4,0.12]];
  const hgt=(x,y)=>{const u=x/size*Math.PI*2,v=y/size*Math.PI*2;let h=0;
    W.forEach(([kx,ky,a],i)=>{h+=a*Math.sin(kx*u+ky*v+i*1.7+Math.sin(v*2+i)*0.9);});return h;};
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=hgt(x+1,y)-hgt(x-1,y),dy=hgt(x,y+1)-hgt(x,y-1);
    const nx=-dx*1.1,ny=-dy*1.1,nz=1,l=Math.hypot(nx,ny,nz),i=(y*size+x)*4;
    img.data[i]=(nx/l*0.5+0.5)*255;img.data[i+1]=(ny/l*0.5+0.5)*255;img.data[i+2]=(nz/l*0.5+0.5)*255;img.data[i+3]=255;}
  ctx.putImageData(img,0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;}
export const rgb=(hex)=>{const c=new THREE.Color(hex);return [c.r,c.g,c.b];};
