// Revisa vértices de un mundo contra el corredor por el que circula la física.
// El corredor se describe con cortes transversales: centro, lateral y límites.
export const CLEAR=4.5 // gálibo: lo que pasa por encima no estorba
export const FLAT=.25  // pintura, pianos y gravilla

// Medio ancho protegido según lo que se revisa.
const limits={
  // Troncos, roca, gente, vehículos y señales: nada entre las barreras.
  solid:(q,l)=>q.closed?q.half:q.rail[l<0?0:1]-.15,
  // Las barreras son el propio límite: en las curvas sus tramos rectos lo rozan.
  barrier:(q,l)=>q.closed?q.half:q.rail[l<0?0:1]-.4,
  // Copas y matas: pueden asomar sobre el arcén, no sobre el asfalto y el piano.
  foliage:q=>q.closed?q.half:q.half+1.2,
  grass:q=>q.half
}

const CELL=4

export function corridor(){
  const cells=new Map(),found=new Map()

  /** Un corte: {s,x,y,z,rx,rz,half,rail:[izq,der],bank,label?,closed?}. */
  function slice(q){
    const tx=-q.rz,tz=q.rx
    const xs=[],zs=[]
    for(const l of [-q.rail[0]-3,q.rail[1]+3])for(const a of [-.6,.6]){
      xs.push(q.x+q.rx*l+tx*a);zs.push(q.z+q.rz*l+tz*a)
    }
    for(let i=Math.floor(Math.min(...xs)/CELL);i<=Math.floor(Math.max(...xs)/CELL);i++)
      for(let k=Math.floor(Math.min(...zs)/CELL);k<=Math.floor(Math.max(...zs)/CELL);k++){
        const key=i+':'+k
        if(!cells.has(key))cells.set(key,[])
        cells.get(key).push(q)
      }
  }

  function mouth(x,z){
    return (cells.get(Math.floor(x/CELL)+':'+Math.floor(z/CELL))??[]).some(q=>{
      if(q.closed)return false
      const dx=x-q.x,dz=z-q.z,l=dx*q.rx+dz*q.rz,out=Math.abs(l)-q.rail[l<0?0:1]
      return Math.abs(dz*q.rx-dx*q.rz)<=.6&&out>-1&&out<2.5
    })
  }

  /** Cuánto se mete el punto en la pista, o null. */
  function intrusion(x,y,z,kind){
    const list=cells.get(Math.floor(x/CELL)+':'+Math.floor(z/CELL))
    if(!list)return null
    let worst=null
    for(const q of list){
      const dx=x-q.x,dz=z-q.z,l=dx*q.rx+dz*q.rz
      if(Math.abs(dz*q.rx-dx*q.rz)>.6)continue
      const depth=limits[kind](q,l)-Math.abs(l)
      if(depth<=(worst?.depth??0))continue
      const h=y-(q.y+l*q.bank)
      if(h<(kind==='grass'?.05:FLAT)||h>CLEAR)continue
      // La boca de un ramal cerrado se tapa con bloques y aviso sobre la barrera.
      if(q.closed&&mouth(x,z))continue
      worst={depth,h,l,s:q.s,label:q.label}
    }
    return worst
  }

  function report(what,x,y,z,hit){
    const key=what+(hit.label?' en '+hit.label:'')+' s≈'+Math.round(hit.s/10)*10
    const old=found.get(key)
    if(!old||hit.depth>old.depth)found.set(key,{depth:hit.depth,
      text:`${key}: entra ${hit.depth.toFixed(1)} m (l=${hit.l.toFixed(1)}, alto ${hit.h.toFixed(1)}) en [${x.toFixed(0)}, ${z.toFixed(0)}]`})
  }

  // Matriz afín por columnas; la cuarta fila de la vegetación lleva datos.
  function sweep(what,geometry,m,offset,kindOf){
    const p=geometry.attributes.position
    if(!geometry.boundingSphere)geometry.computeBoundingSphere()
    const {center:c,radius}=geometry.boundingSphere
    const o=offset
    const scale=Math.max(Math.hypot(m[o],m[o+1],m[o+2]),Math.hypot(m[o+4],m[o+5],m[o+6]),Math.hypot(m[o+8],m[o+9],m[o+10]))
    const cx=m[o]*c.x+m[o+4]*c.y+m[o+8]*c.z+m[o+12],cz=m[o+2]*c.x+m[o+6]*c.y+m[o+10]*c.z+m[o+14]
    const reach=radius*scale
    let close=reach>60
    for(let i=Math.floor((cx-reach)/CELL);i<=Math.floor((cx+reach)/CELL)&&!close;i++)
      for(let k=Math.floor((cz-reach)/CELL);k<=Math.floor((cz+reach)/CELL)&&!close;k++)close=cells.has(i+':'+k)
    if(!close)return
    for(let v=0;v<p.count;v++){
      const a=p.getX(v),b=p.getY(v),d=p.getZ(v)
      const x=m[o]*a+m[o+4]*b+m[o+8]*d+m[o+12]
      const y=m[o+1]*a+m[o+5]*b+m[o+9]*d+m[o+13]
      const z=m[o+2]*a+m[o+6]*b+m[o+10]*d+m[o+14]
      const hit=intrusion(x,y,z,kindOf(v))
      if(hit)report(what,x,y,z,hit)
    }
  }

  /** Malla suelta o instanciada, ya con su matrixWorld calculada. */
  function sweepMesh(what,mesh,kindOf){
    if(!mesh.isInstancedMesh){sweep(what,mesh.geometry,mesh.matrixWorld.elements,0,kindOf);return}
    for(let i=0;i<mesh.count;i++)sweep(what,mesh.geometry,mesh.instanceMatrix.array,i*16,kindOf)
  }

  /** Invasiones encontradas, de la más honda a la menos. */
  const worst=()=>[...found.values()].sort((a,b)=>b.depth-a.depth)
  const summary=()=>'Invaden la pista:\n'+worst().slice(0,60).map(v=>v.text).join('\n')

  return {slice,intrusion,report,sweep,sweepMesh,worst,summary}
}
