// Lo que interactúa: rocas en la calzada (mismas posiciones que la física) y
// los potenciadores flotantes, que desaparecen al recogerlos.
import * as T from 'three'
import {at} from '../frame.js'
import {Mesher} from '../geometry.js'
import {rocks,pickups,hazardKey} from '../../hazards.js'
import {forkRoad} from '../../route.js'
import {boulderGeometry} from './rocks.js'

const V=(x,y,z)=>new T.Vector3(x,y,z)
const ORANGE=[1,.56,.06],WHITE=[1,.95,.82],BLUE=[.16,.5,1],PALE=[.72,.9,1],RED=[.85,.12,.1]

// Bombona de nitro: cuerpo, ojiva y dos aros.
function nitroGeometry(){
  const m=new Mesher()
  m.tube(V(0,-.45,0),V(0,.28,0),.27,.27,12,ORANGE)
  m.tube(V(0,.28,0),V(0,.52,0),.27,.09,12,ORANGE)
  m.tube(V(0,.52,0),V(0,.66,0),.07,.07,8,WHITE)
  for(const y of [-.3,.12])m.tube(V(0,y,0),V(0,y+.08,0),.3,.3,12,WHITE,0,0,false)
  return m.geometry()
}
// Escudo: cuerpo grueso (se lee también de canto) y una cruz clara.
function shieldGeometry(){
  const m=new Mesher()
  const outline=[[0,-.62],[.44,-.22],[.48,.38],[0,.56],[-.48,.38],[-.44,-.22]]
  const rings=[1,-1].map(side=>outline.map(([x,y])=>m.v(x,y,.13*side,BLUE)))
  for(const [k,side] of [[0,1],[1,-1]]){
    const centre=m.v(0,0,.21*side,BLUE),ring=rings[k]
    ring.forEach((a,i)=>m.tri(centre,a,ring[(i+1)%ring.length]))
    for(const [w,h,y] of [[.1,.34,0],[.3,.11,.06]]){
      const z=.235*side
      m.quad(m.v(-w,y-h,z,PALE),m.v(w,y-h,z,PALE),m.v(w,y+h,z,PALE),m.v(-w,y+h,z,PALE))
    }
  }
  outline.forEach((point,i)=>{
    const j=(i+1)%outline.length
    m.quad(rings[0][i],rings[0][j],rings[1][j],rings[1][i])
  })
  return m.geometry()
}

// Kit de recuperación: caja roja con asa y cruz blanca.
function recoveryGeometry(){
  const m=new Mesher()
  m.box(0,-.1,0,.95,.62,.55,0,RED,0,0,false)
  m.box(0,.28,0,.6,.1,.3,0,WHITE,0,0,false)
  m.tube(V(-.28,.33,0),V(-.28,.52,0),.05,.05,8,WHITE)
  m.tube(V(.28,.33,0),V(.28,.52,0),.05,.05,8,WHITE)
  m.tube(V(-.28,.52,0),V(.28,.52,0),.05,.05,8,WHITE)
  for(const side of [1,-1]){
    const z=.29*side
    m.quad(m.v(-.07,-.32,z,WHITE),m.v(.07,-.32,z,WHITE),m.v(.07,.12,z,WHITE),m.v(-.07,.12,z,WHITE))
    m.quad(m.v(-.24,-.17,z,WHITE),m.v(.24,-.17,z,WHITE),m.v(.24,-.03,z,WHITE),m.v(-.24,-.03,z,WHITE))
  }
  return m.geometry()
}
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

  const boosts=new T.Group()
  boosts.name='Potenciadores'
  const shapes={nitro:nitroGeometry(),shield:shieldGeometry(),recovery:recoveryGeometry()}
  const items=pickups.map((p,i)=>{
    const mesh=new T.Mesh(shapes[p.kind],canyon.glow)
    const home=p.alt&&forkRoad?forkRoad.point(p.m,p.l,1.1):at(p.s,p.l,1.1)
    mesh.position.copy(home)
    mesh.scale.setScalar(1.15)
    mesh.layers.set(1)
    mesh.matrixAutoUpdate=false
    mesh.updateMatrix()
    boosts.add(mesh)
    return {mesh,home,p,i}
  })
  group.add(stones,boosts)

  return {
    group,
    update(s){
      const time=s.time??0
      for(const {mesh,home,i} of items){
        mesh.visible=!s.taken?.has(hazardKey(s.d,i))
        if(!mesh.visible)continue
        mesh.position.y=home.y+Math.sin(time*2.4+i)*.12
        mesh.rotation.y=time*1.9+i
        mesh.updateMatrix()
        mesh.updateMatrixWorld(true)
      }
    }
  }
}
