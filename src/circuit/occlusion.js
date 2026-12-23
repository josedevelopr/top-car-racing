// Oclusión horneada al armar el mundo: cuánto cielo tapa el relieve alrededor de
// cada punto y la sombra de contacto al pie de las paredes. Viaja como atributo
// `occ` (0 despejado) y apaga la luz del cielo en los materiales del circuito.
import * as T from 'three'
import {clamp,smooth} from './noise.js'

const RAYS=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]]
const STEPS=[1,2,4,7,11] // celdas de la rejilla

/** Oclusión por horizonte de una rejilla de alturas (0 despejado, 1 encerrado). */
export function horizonOcclusion(height,nx,nz,cell){
  const out=new Float32Array(nx*nz)
  for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
    const h=height[k*nx+i]
    let sum=0
    for(const [dx,dz] of RAYS){
      const step=Math.hypot(dx,dz)*cell
      let top=0
      for(const r of STEPS){
        const x=i+dx*r,z=k+dz*r
        if(x<0||z<0||x>=nx||z>=nz)break
        const slope=(height[z*nx+x]-h)/(r*step)
        if(slope>top)top=slope
      }
      sum+=top/Math.sqrt(1+top*top) // seno del ángulo del horizonte
    }
    out[k*nx+i]=clamp(sum/RAYS.length*1.4-.04,0,1)
  }
  return out
}

/** Reparte la oclusión del relieve y el contacto con el suelo entre las mallas
    fijas. Las que ya traen `occ` (el terreno) y las instanciadas se saltan. */
export function bakeOcclusion(root,{heightAt,occAt}){
  root.updateMatrixWorld(true)
  const p=new T.Vector3(),n=new T.Vector3(),turn=new T.Matrix3()
  root.traverse(mesh=>{
    if(!mesh.isMesh||mesh.isInstancedMesh)return
    const {position,normal,occ}=mesh.geometry.attributes
    if(!position||!normal||occ)return
    turn.getNormalMatrix(mesh.matrixWorld)
    const value=new Float32Array(position.count)
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)
      n.fromBufferAttribute(normal,i).applyMatrix3(turn).normalize()
      const above=p.y-heightAt(p.x,p.z)
      const land=occAt(p.x,p.z)*(1-smooth(1,6,above))
      // Contacto: solo en caras verticales y junto al suelo.
      const contact=above>-1?.5*(1-smooth(.1,1.6,above))*(1-smooth(.55,.9,Math.abs(n.y))):0
      value[i]=clamp(land+contact,0,1)
    }
    mesh.geometry.setAttribute('occ',new T.BufferAttribute(value,1))
  })
}
