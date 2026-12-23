// Nada del decorado del M02 puede ocupar la pista ni el túnel. Las rocas de la
// Ruta A y los potenciadores están en la calzada a propósito y no se revisan.
process.env.TCR_MAP='red-canyon'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const T=await import('three')
const {buildCanyonWorld}=await import('../src/circuit/canyon/world.js')
const {parseModelPack}=await import('../src/circuit/models.js')
const {at,right,half,rail,lap,tilt}=await import('../src/circuit/frame.js')
const {forkRoad}=await import('../src/route.js')
const {activeMap}=await import('../src/maps/registry.js')
const {corridor}=await import('./helpers/corridor.js')

const road=corridor()
for(let s=0;s<lap;s+=.5){
  const p=at(s),r=right(s)
  road.slice({s,x:p.x,y:p.y,z:p.z,rx:r.x,rz:r.z,half:half(s),rail:[rail(s,-1),rail(s,1)],bank:tilt(s)})
}
// La Ruta B se conduce: se protege hasta sus muros, también dentro de la mina.
for(let m=0;m<forkRoad.length;m+=.5){
  const s=forkRoad.split+forkRoad.back(m)
  const p=forkRoad.point(m,0,0).clone(),q=forkRoad.point(m,1,0).clone()
  const span=Math.hypot(q.x-p.x,q.z-p.z),limit=activeMap.fork.rail(m)
  road.slice({s,x:p.x,y:p.y,z:p.z,rx:(q.x-p.x)/span,rz:(q.z-p.z)/span,half:activeMap.fork.half(m),
    rail:[limit,limit],bank:forkRoad.bank(s),label:'Ruta B'})
}

const named=name=>Object.assign(new T.MeshBasicMaterial(),{name})
const proxy=()=>new Proxy({},{get:(cache,key)=>cache[key]??=named(key)})
const load=map=>{
  const pack=readFileSync(new URL(`../public/assets/${map}/models/pack.bin`,import.meta.url))
  return {geometries:parseModelPack(pack.buffer.slice(pack.byteOffset,pack.byteOffset+pack.byteLength))}
}
const {world}=buildCanyonWorld({materials:proxy(),canyon:proxy(),models:load('m01'),scans:load('m02')})
world.updateMatrixWorld(true)

const ON_TRACK=new Set(['Obstáculos','Potenciadores'])
const meshes=(node,into=[])=>{
  if(ON_TRACK.has(node.name))return into
  if(node.isMesh)into.push(node)
  for(const child of node.children)meshes(child,into)
  return into
}

test('Nothing solid or leafy stands on the M02 track or inside its tunnel',()=>{
  const counted={}
  for(const layer of world.children){
    const list=meshes(layer)
    counted[layer.name]=list.length
    for(const mesh of list){
      // Las matas bajas van en la capa 1 y el matorral alto en la 0.
      const kind=layer.name==='Cierres'?'barrier':layer.name!=='Vegetación'?'solid':mesh.layers.isEnabled(1)?'grass':'foliage'
      road.sweepMesh(layer.name+'/'+mesh.material.name,mesh,()=>kind)
    }
  }
  // Si el mundo saliera vacío, la revisión no probaría nada.
  for(const name of ['Terreno','Estratos','Calzada','Cierres','Obras','Puente','Rocas','Vegetación','Escaneos','Galería'])
    assert(counted[name]>0,'sin mallas en '+name+': '+JSON.stringify(counted))
  assert.equal(road.worst().length,0,road.summary())
})
