// Nada del decorado puede ocupar la pista. Se monta el mundo igual que el juego
// y se revisa cada vértice contra el corredor por el que circula la física.
process.env.TCR_MAP='pacific-coast'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// habitatData() lee los modelos con fetch; en Node salen de public/.
globalThis.fetch=async path=>new Response(readFileSync(new URL('../public/'+String(path).replace(/^\.\//,''),import.meta.url)))

const T=await import('three')
const {habitatData}=await import('../src/nature.js')
const {buildCircuitWorld}=await import('../src/circuit/world.js')
const {parseModelPack}=await import('../src/circuit/models.js')
const {at,right,half,rail,lap,tilt,branches}=await import('../src/circuit/frame.js')

const CLEAR=4.5 // gálibo: lo que pasa por encima no estorba
const FLAT=.25  // pintura, pianos y gravilla

// Cortes transversales cada medio metro, repartidos en celdas de 4 m.
const CELL=4,cells=new Map()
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
for(let s=0;s<lap;s+=.5){
  const p=at(s),r=right(s)
  slice({s,x:p.x,y:p.y,z:p.z,rx:r.x,rz:r.z,half:half(s),rail:[rail(s,-1),rail(s,1)],bank:tilt(s)})
}
// El ramal (Ruta B) está cerrado: se protege su asfalto, que es lo que se ve.
for(const b of branches)for(let i=1;i<b.points.length;i++)for(const t of [0,1/3,2/3]){
  const p=b.points[i-1],q=b.points[i]
  const c=p.p.clone().lerp(q.p,t),n=p.n.clone().lerp(q.n,t).normalize()
  slice({s:p.s,x:c.x,y:c.y,z:c.z,rx:n.x,rz:n.z,half:b.width/2,rail:[b.width/2,b.width/2],bank:0,branch:b.id})
}

// Medio ancho protegido según lo que se revisa.
const limits={
  // Troncos, roca, gente, vehículos y señales: nada entre las barreras.
  solid:(q,l)=>q.branch?q.half:q.rail[l<0?0:1]-.15,
  // Las barreras son el propio límite: en las curvas sus tramos rectos lo rozan.
  barrier:(q,l)=>q.branch?q.half:q.rail[l<0?0:1]-.4,
  // Copas y matas: pueden asomar sobre el arcén, no sobre el asfalto y el piano.
  foliage:q=>q.branch?q.half:q.half+1.2,
  grass:q=>q.half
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
    // La boca del ramal se tapa con bloques y aviso sobre la barrera principal.
    if(q.branch&&mouth(x,z))continue
    worst={depth,h,l,s:q.s,branch:q.branch}
  }
  return worst
}
function mouth(x,z){
  return (cells.get(Math.floor(x/CELL)+':'+Math.floor(z/CELL))??[]).some(q=>{
    if(q.branch)return false
    const dx=x-q.x,dz=z-q.z,l=dx*q.rx+dz*q.rz,out=Math.abs(l)-q.rail[l<0?0:1]
    return Math.abs(dz*q.rx-dx*q.rz)<=.6&&out>-1&&out<2.5
  })
}

const named=name=>Object.assign(new T.MeshBasicMaterial(),{name})
const materials=new Proxy({},{get:(cache,key)=>cache[key]??=named(key)})
// El pack de modelos de fondo se revisa igual que en el juego: si falta,
// el test debe fallar, no pasar con el fondo procedural.
const pack=readFileSync(new URL('../public/assets/m01/models/pack.bin',import.meta.url))
const models={geometries:parseModelPack(pack.buffer.slice(pack.byteOffset,pack.byteOffset+pack.byteLength))}
const {world,flora}=buildCircuitWorld({materials,plants:{mat:named('plants'),rock:named('rock')},
  habitat:await habitatData(),u:{},models})
world.updateMatrixWorld(true)

const found=new Map()
function report(what,x,y,z,hit){
  const key=what+(hit.branch?' en '+hit.branch:'')+' s≈'+Math.round(hit.s/10)*10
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

test('Nothing solid or leafy stands on the M01 track',()=>{
  for(const layer of world.children)layer.traverse(mesh=>{
    if(!mesh.isMesh)return
    const name=mesh.material.name,what=layer.name+'/'+name
    // Las copas lejanas son carteles de los mismos árboles que se revisan abajo.
    if(name==='plants')return
    const tint=name==='palm'&&mesh.geometry.attributes.tint
    const kind=layer.name==='Cierres'?'barrier':'solid'
    const kindOf=tint?v=>tint.getX(v)?'foliage':'solid':()=>kind
    if(!mesh.isInstancedMesh){sweep(what,mesh.geometry,mesh.matrixWorld.elements,0,kindOf);return}
    for(let i=0;i<mesh.count;i++)sweep(what,mesh.geometry,mesh.instanceMatrix.array,i*16,kindOf)
  })
  for(const batch of flora.near){
    const what='Vegetación/'+batch.kind,grass=batch.kind==='grass'||batch.kind==='tall-grass'||batch.kind==='short-grass'||batch.kind==='contact'
    for(const r of batch.records){
      sweep(what,batch.mesh.geometry,r,0,()=>grass?'grass':'foliage')
      if(grass)continue
      const base=intrusion(r[12],r[13]+1,r[14],'solid')
      if(base)report(what+' (tronco)',r[12],r[13],r[14],base)
    }
  }
  // Si el mundo saliera vacío, la revisión no probaría nada.
  assert(flora.counts.trees>2000&&flora.counts.palms>200&&flora.counts.shrubs>2000&&flora.counts.agaves>300&&flora.counts.broadleaf>500&&flora.counts.tallGrass>1000&&flora.counts.pebbles>300,JSON.stringify(flora.counts))
  const worst=[...found.values()].sort((a,b)=>b.depth-a.depth)
  assert.equal(worst.length,0,'Invaden la pista:\n'+worst.slice(0,60).map(v=>v.text).join('\n'))
})
