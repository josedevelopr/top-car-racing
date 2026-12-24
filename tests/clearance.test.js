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
const {corridor}=await import('./helpers/corridor.js')

const road=corridor()
for(let s=0;s<lap;s+=.5){
  const p=at(s),r=right(s)
  road.slice({s,x:p.x,y:p.y,z:p.z,rx:r.x,rz:r.z,half:half(s),rail:[rail(s,-1),rail(s,1)],bank:tilt(s)})
}
// El ramal (Ruta B) está cerrado: se protege su asfalto, que es lo que se ve.
for(const b of branches)for(let i=1;i<b.points.length;i++)for(const t of [0,1/3,2/3]){
  const p=b.points[i-1],q=b.points[i]
  const c=p.p.clone().lerp(q.p,t),n=p.n.clone().lerp(q.n,t).normalize()
  road.slice({s:p.s,x:c.x,y:c.y,z:c.z,rx:n.x,rz:n.z,half:b.width/2,rail:[b.width/2,b.width/2],bank:0,label:b.id,closed:true})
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

test('Nothing solid or leafy stands on the M01 track',()=>{
  for(const layer of world.children)layer.traverse(mesh=>{
    if(!mesh.isMesh)return
    const name=mesh.material.name,what=layer.name+'/'+name
    // Las copas lejanas son carteles de los mismos árboles que se revisan abajo.
    if(name==='plants')return
    // Los potenciadores flotan sobre la calzada a propósito: se recogen.
    if(name==='glow')return
    const tint=name==='palm'&&mesh.geometry.attributes.tint
    const kind=layer.name==='Cierres'?'barrier':'solid'
    const kindOf=tint?v=>tint.getX(v)?'foliage':'solid':()=>kind
    road.sweepMesh(what,mesh,kindOf)
  })
  for(const batch of flora.near){
    const what='Vegetación/'+batch.kind,grass=batch.kind==='grass'||batch.kind==='tall-grass'||batch.kind==='short-grass'||batch.kind==='contact'
    for(const r of batch.records){
      road.sweep(what,batch.mesh.geometry,r,0,()=>grass?'grass':'foliage')
      if(grass)continue
      const base=road.intrusion(r[12],r[13]+1,r[14],'solid')
      if(base)road.report(what+' (tronco)',r[12],r[13],r[14],base)
    }
  }
  // Si el mundo saliera vacío, la revisión no probaría nada.
  assert(flora.counts.trees>2000&&flora.counts.palms>200&&flora.counts.shrubs>2000&&flora.counts.agaves>300&&flora.counts.broadleaf>500&&flora.counts.tallGrass>1000&&flora.counts.pebbles>300,JSON.stringify(flora.counts))
  assert.equal(road.worst().length,0,road.summary())
})
