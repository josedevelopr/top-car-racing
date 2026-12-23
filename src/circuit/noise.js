// Ruido determinista para colocar cosas: el mismo mapa se ve igual en cada carga.
export const clamp=(v,a,b)=>v<a?a:v>b?b:v
export const lerp=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
const hash=(x,y,z=0)=>{
  let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1442695041)|0
  h=Math.imul(h^h>>>13,1274126177)
  return ((h^h>>>16)>>>0)/4294967296
}
export function noise2(x,y){
  const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi
  const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf)
  return lerp(lerp(hash(xi,yi),hash(xi+1,yi),u),lerp(hash(xi,yi+1),hash(xi+1,yi+1),u),v)
}
export function noise3(x,y,z){
  const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi
  const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf)
  const plane=k=>lerp(lerp(hash(xi,yi,k),hash(xi+1,yi,k),u),lerp(hash(xi,yi+1,k),hash(xi+1,yi+1,k),u),v)
  return lerp(plane(zi),plane(zi+1),w)
}
export function fbm(x,y,octaves=3){
  let sum=0,amp=.5,f=1,total=0
  for(let i=0;i<octaves;i++){sum+=noise2(x*f+i*19.19,y*f-i*7.73)*amp;total+=amp;amp*=.5;f*=2.03}
  return sum/total
}
export function fbm3(x,y,z,octaves=3){
  let sum=0,amp=.5,f=1,total=0
  for(let i=0;i<octaves;i++){sum+=noise3(x*f+i*5.1,y*f+i*9.7,z*f-i*3.3)*amp;total+=amp;amp*=.5;f*=2.07}
  return sum/total
}
