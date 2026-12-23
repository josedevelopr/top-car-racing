import {test} from 'node:test'
import assert from 'node:assert/strict'
import {MAPS,validateMap,activeMap} from '../src/maps/registry.js'
import {routePrint} from '../tools/route-print.mjs'

test('Passo Sera keeps the exact geometry it had before becoming a map package',()=>{
  assert.equal(activeMap.id,'passo-sera')
  assert.equal(routePrint(),'4423ec0ee70c401fcd5345b00d7c9df1cea29a13afe3464abea259bdb1c2c1d8')
})
test('Map validation rejects incomplete or inconsistent definitions',()=>{
  const map=MAPS[0]
  assert.throws(()=>validateMap({...map,length:map.length+1}),/cover/)
  assert.throws(()=>validateMap({...map,tunnels:undefined}),/tunnels/)
  assert.throws(()=>validateMap({...map,elevation:[[5,0],[1,0]]}),/increase/)
})
