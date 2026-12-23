// Suelo del cañón: malla de alturas por teselas, con vértices descuadrados lejos
// de la pista para que los cantiles no dibujen la cuadrícula.
import * as T from 'three'
import {noise2,smooth,clamp,lerp} from '../noise.js'
import {DOMAIN} from './shape.js'
import {horizonOcclusion} from '../occlusion.js'

const CELL=3.5
const TILE_X=96,TILE_Z=80
// Celda del punto y sus vecinas: el descuadre no llega a media celda.
const AROUND=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]

export function canyonTerrain(material,shape){
  const {x0,x1,z0,z1}=DOMAIN
  const nx=Math.round((x1-x0)/CELL)+1,nz=Math.round((z1-z0)/CELL)+1
  const heights=new Float32Array(nx*nz),edges=new Float32Array(nx*nz)
  const px=new Float32Array(nx*nz),pz=new Float32Array(nx*nz),yards=new Float32Array(nx*nz)
  const loose=new T.Vector2()
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
    const n=k*nx+i
    let x=x0+i*CELL,z=z0+k*CELL
    const rough=shape.clearance(x,z)
    const jitter=smooth(3,9,rough)
    loose.set(noise2(i*.73,k*.73)-.5,noise2(i*.73+31,k*.73+17)-.5)
    x+=loose.x*3.4*jitter;z+=loose.y*3.4*jitter
    const s=shape.sample(x,z)
    heights[n]=s.h;edges[n]=s.edge;px[n]=x;pz[n]=z
    yards[n]=shape.yard(x,z)
  }

  const shaded=horizonOcclusion(heights,nx,nz,CELL)
  const slopeX=(i,k)=>(heights[k*nx+Math.min(nx-1,i+1)]-heights[k*nx+Math.max(0,i-1)])/(2*CELL)
  const slopeZ=(i,k)=>(heights[Math.min(nz-1,k+1)*nx+i]-heights[Math.max(0,k-1)*nx+i])/(2*CELL)

  const group=new T.Group()
  group.name='Terreno'
  const normal=new T.Vector3()
  for(let tz=0;tz<nz-1;tz+=TILE_Z)for(let tx=0;tx<nx-1;tx+=TILE_X){
    const w=Math.min(TILE_X,nx-1-tx)+1,h=Math.min(TILE_Z,nz-1-tz)+1
    const position=new Float32Array(w*h*3),normals=new Float32Array(w*h*3)
    const uv=new Float32Array(w*h*2),tone=new Float32Array(w*h*3).fill(1),weights=new Float32Array(w*h*4)
    const occ=new Float32Array(w*h)
    for(let k=0;k<h;k++)for(let i=0;i<w;i++){
      const gi=tx+i,gk=tz+k,n=gk*nx+gi,v=k*w+i
      position.set([px[n],heights[n],pz[n]],v*3)
      normal.set(-slopeX(gi,gk),1,-slopeZ(gi,gk)).normalize()
      normals.set([normal.x,normal.y,normal.z],v*3)
      uv.set([px[n],pz[n]],v*2)
      const verge=1-smooth(.5,7,edges[n]),yard=yards[n]
      const patch=noise2(px[n]*.07,pz[n]*.07)
      // patio apisonado, grava, oscuro (contacto), —
      weights.set([yard,clamp(verge*.62+yard*smooth(.45,.8,patch)*.7,0,1),0,0],v*4)
      occ[v]=shaded[n]
    }
    const index=[]
    for(let k=0;k<h-1;k++)for(let i=0;i<w-1;i++){
      const a=k*w+i,b=a+1,c=a+w+1,d=a+w
      // La diagonal sigue la arista más horizontal: los escalones quedan limpios.
      if(Math.abs(position[a*3+1]-position[c*3+1])<=Math.abs(position[b*3+1]-position[d*3+1]))index.push(a,c,b,a,d,c)
      else index.push(a,d,b,b,d,c)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(position,3))
    g.setAttribute('normal',new T.BufferAttribute(normals,3))
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    g.setAttribute('tone',new T.BufferAttribute(tone,3))
    g.setAttribute('weights',new T.BufferAttribute(weights,4))
    g.setAttribute('occ',new T.BufferAttribute(occ,1))
    g.setIndex(index)
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material)
    mesh.matrixAutoUpdate=false
    group.add(mesh)
  }

  const grid=(data,x,z)=>{
    const fx=clamp((x-x0)/CELL,0,nx-1.001),fz=clamp((z-z0)/CELL,0,nz-1.001)
    const i=Math.floor(fx),k=Math.floor(fz),u=fx-i,v=fz-k
    return lerp(lerp(data[k*nx+i],data[k*nx+i+1],u),lerp(data[(k+1)*nx+i],data[(k+1)*nx+i+1],u),v)
  }
  // Altura de la malla que se dibuja, con sus vértices descuadrados: con la
  // rejilla ideal las piezas quedaban flotando delante de los cantiles.
  const heightAt=(x,z)=>{
    const ci=Math.floor((x-x0)/CELL),ck=Math.floor((z-z0)/CELL)
    for(const [di,dk] of AROUND){
      const i=ci+di,k=ck+dk
      if(i<0||k<0||i>=nx-1||k>=nz-1)continue
      const a=k*nx+i,b=a+1,c=a+nx+1,d=a+nx
      const flat=Math.abs(heights[a]-heights[c])<=Math.abs(heights[b]-heights[d])
      const y=flat?inTriangle(x,z,a,c,b)??inTriangle(x,z,a,d,c):inTriangle(x,z,a,d,b)??inTriangle(x,z,b,d,c)
      if(y!==null)return y
    }
    return grid(heights,x,z)
  }
  const inTriangle=(x,z,a,b,c)=>{
    const det=(pz[b]-pz[c])*(px[a]-px[c])+(px[c]-px[b])*(pz[a]-pz[c])
    if(Math.abs(det)<1e-6)return null
    const u=((pz[b]-pz[c])*(x-px[c])+(px[c]-px[b])*(z-pz[c]))/det
    const v=((pz[c]-pz[a])*(x-px[c])+(px[a]-px[c])*(z-pz[c]))/det
    const w=1-u-v
    return u>-1e-6&&v>-1e-6&&w>-1e-6?u*heights[a]+v*heights[b]+w*heights[c]:null
  }
  const occAt=(x,z)=>grid(shaded,x,z)
  const edgeAt=(x,z)=>grid(edges,x,z)
  const slopeAt=(x,z)=>Math.hypot(heightAt(x+CELL,z)-heightAt(x-CELL,z),heightAt(x,z+CELL)-heightAt(x,z-CELL))/(2*CELL)
  return {group,heightAt,occAt,edgeAt,slopeAt}
}
