// Medidas compartidas por las piezas del cañón.
import * as T from 'three'
import {map,at,forward,right} from '../frame.js'
import {mainRoad,forkRoad} from '../../route.js'
import {Mesher} from '../geometry.js'

export const RUST=[.45,.24,.16],RUSTY=[.52,.29,.18],IRON=[.3,.2,.16],STEEL=[.46,.47,.48],DARK=[.085,.08,.078]
export const WOOD=[.34,.22,.14],CONCRETE=[.62,.57,.5],ZINC=[.55,.52,.48],SHEET=[.6,.54,.48]
export const YELLOW=[.88,.63,.07],WHITE=[.87,.84,.79],RED=[.68,.12,.08],BLACK=[.05,.047,.045]

/** Nariz de la isla: el primer punto con `gap` metros entre los dos muros. */
export function forkNose(merging=false,gap=4.6){
  if(!forkRoad)return null
  const from=merging?forkRoad.noseIn:forkRoad.noseOut,dir=merging?-1:1,side=forkRoad.side
  for(let k=0;k<110;k+=.5){
    const s=from+dir*k,m=forkRoad.metres(s)
    if(m<0)break
    const wall=mainRoad.walls(s,side),inner=side*forkRoad.offset(s)-map.fork.rail(m)
    if(inner-wall>gap)return {s,l:side*(wall+inner)/2,side,gap:inner-wall}
  }
  return null
}

/** Marco sobre la vuelta: avanzar, apartarse (+ derecha) y subir. */
export function frameAt(s,l,lift=0){
  const origin=at(s,l,lift),f=forward(s),r=right(s)
  return {origin,f,r,yaw:Math.atan2(f.x,f.z),
    point:(along,out,y)=>new T.Vector3(origin.x+f.x*along+r.x*out,origin.y+y,origin.z+f.z*along+r.z*out)}
}

/** Mallas repartidas por teselas del mundo para que la cámara descarte. */
export class Tiles{
  constructor(size,options){this.size=size;this.options=options;this.map=new Map()}
  at(x,z){
    const key=Math.floor(x/this.size)+':'+Math.floor(z/this.size)
    let mesher=this.map.get(key)
    if(!mesher)this.map.set(key,mesher=new Mesher(this.options))
    return mesher
  }
  meshes(material,layer=0){
    return [...this.map.values()].filter(m=>m.count).map(m=>m.mesh(material,layer))
  }
}

