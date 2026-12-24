// Lo que interactúa en el cañón: rocas en la calzada (mismas posiciones
// que la física) y los potenciadores flotantes compartidos.
import * as T from 'three'
import {at} from '../frame.js'
import {rocks} from '../../hazards.js'
import {boulderGeometry} from './rocks.js'
import {buildPickups} from '../pickups.js'

export function canyonProps(canyon){
  const group=new T.Group()
  group.name='Interactivos'
  const stones=new T.Group()
  stones.name='Obstáculos'
  rocks.forEach((rock,i)=>{
    const geometry=boulderGeometry(31+i*5,4)
    const mesh=new T.Mesh(geometry,canyon.rock)
    mesh.position.copy(at(rock.s,rock.l,rock.r*.34))
    mesh.rotation.set(0,i*2.4,0)
    mesh.scale.set(rock.r*.95,rock.r*.82,rock.r*.95)
    mesh.layers.set(0)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate=false
    stones.add(mesh)
  })
  const boosts=buildPickups(canyon.glow)
  group.add(stones,boosts.group)
  return {group,update:s=>boosts.update(s)}
}
