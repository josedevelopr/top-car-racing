// El efecto del turbo: llama con atlas de sprites en los escapes, entrada de
// golpe, apagado seco y sin escribir el canal alfa que la óptica usa como
// etiqueta de superficie.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import * as T from 'three'
const {attachNitroFx}=await import('../src/nitro-fx.js')

test('Turbo flame sits on both exhausts, flickers and switches off abruptly',()=>{
  assert(existsSync(new URL('../public/assets/nitro/flame-atlas.webp',import.meta.url)),
    'flame atlas asset missing')
  const credits=readFileSync(new URL('../public/assets/CREDITS.md',import.meta.url),'utf8')
  assert(credits.includes('flame-atlas.webp')&&credits.includes('Kenney'),'atlas not credited')
  const car=new T.Group()
  car.data={tail:2.27,offset:.84}
  const fx=attachNitroFx(car,2)
  assert.equal(attachNitroFx(car,2),fx,'attached twice')
  assert.equal(fx.parts.length,2)
  for(const {glow,tongues,side} of fx.parts){
    assert(Math.abs(glow.position.x-side*.37)<.01)
    assert(Math.abs(glow.position.z-2.3)<.01)
    assert.equal(tongues.length,3,'crossed flame planes')
    for(const mesh of [glow,...tongues]){
      assert.equal(mesh.material.blendSrcAlpha,T.ZeroFactor)
      assert.equal(mesh.material.blendDstAlpha,T.OneFactor)
      assert.equal(mesh.material.depthWrite,false)
      assert.equal(mesh.layers.mask,1<<2)
    }
    for(const tongue of tongues)
      assert(tongue.material.uniforms.atlas.value,'flame without atlas texture')
  }
  assert(!fx.group.visible)
  fx.update(2.6,0)
  for(let i=1;i<=6;i++)fx.update(2.6-i/60,i/60)
  assert(fx.group.visible&&fx.intensity>.9,'did not ignite at once: '+fx.intensity)
  const sizes=new Set()
  for(let i=0;i<30;i++){fx.update(2-i*.05,.1+i/60);sizes.add(fx.parts[0].glow.scale.x.toFixed(3))}
  assert(sizes.size>10,'no flicker')
  for(let i=0;i<=6;i++)fx.update(0,1+i/60)
  assert(!fx.group.visible,'did not switch off abruptly')
})
