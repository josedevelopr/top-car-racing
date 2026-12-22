// Ningún fragmento del circuito puede pasar de 16 samplers contando los
// de `common` (shadeDepth, shadeLast, fields): 16 es el mínimo WebGL2 de
// unidades de textura en fragmento. El shader de suelo llegó a 17 en la
// ronda de materiales naturales; SwiftShader lo enlazaba y las capturas
// salían bien, pero en la GPU de Jose el programa no enlazaba y el césped
// alrededor de la pista se veía blanco/translúcido.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const samplers=src=>{
  const out=[]
  for(const m of src.matchAll(/uniform\s+sampler\w+\s+([^;]+);/g))
    out.push(...m[1].split(',').map(s=>s.trim()))
  return out
}

test('fragmentos del circuito dentro del límite de samplers WebGL2',()=>{
  const common=samplers(read('src/light.js').split('export const common=')[1].split('`')[1])
  const materials=read('src/circuit/materials.js')
  const fragments=[...materials.matchAll(/const (\w+Fragment)=/g)].map(m=>m[1])
  assert.ok(fragments.length>=8,'fragmentos encontrados: '+fragments.join(','))
  for(const name of fragments){
    const body=materials.split('const '+name+'=')[1].split(/\nconst \w+=/)[0]
    const own=samplers(body)
    const total=new Set([...common,...own]).size
    assert.ok(total<=16,
      `${name}: ${total} samplers (${common.join('+')} + ${own.join(',')}) > 16`)
  }
})

test('sombreadores del cañón dentro del mismo límite',async()=>{
  const {canyonMaterials}=await import('../src/circuit/canyon/materials.js')
  const materials=Object.entries(canyonMaterials({},{}))
  assert.ok(materials.length>=8,'materiales: '+materials.map(([name])=>name).join(','))
  // Se cuenta el sombreador ya armado, con lo común y lo propio.
  for(const [name,material] of materials){
    const total=new Set(samplers(material.fragmentShader).map(s=>s.replace(/\[.*$/,''))).size
    assert.ok(total>0&&total<=16,`${name}: ${total} samplers`)
  }
})
