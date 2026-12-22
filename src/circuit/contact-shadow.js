// La sombra de contacto bajo cada auto. La del sol queda casi siempre bajo la
// carrocería o fuera de cuadro y, sin esta mancha, los autos parecen flotar.
import * as T from 'three'

const W=32,H=64
// Negro con un borde suave: un rectángulo redondeado en el canal alfa.
function blot(){
  const data=new Uint8Array(W*H*4)
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=Math.abs((x+.5)/W*2-1),v=Math.abs((y+.5)/H*2-1)
    const edge=Math.min(1,Math.hypot(Math.max(u-.66,0)/.34,Math.max(v-.78,0)/.22))
    data[(y*W+x)*4+3]=Math.round(255*(1-edge*edge*(3-2*edge)))
  }
  const texture=new T.DataTexture(data,W,H)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

export class ContactShadows{
  constructor(scene){
    this.scene=scene
    this.plane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
    this.material=new T.MeshBasicMaterial({map:blot(),transparent:true,depthWrite:false,opacity:.82,
      polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
    this.pool=[]
  }
  // `cars` son los autos dibujados este cuadro (el del jugador y los demás).
  update(cars){
    let used=0
    for(const car of cars){
      if(!car.visible)continue
      let mesh=this.pool[used]
      if(!mesh){
        mesh=this.pool[used]=new T.Mesh(this.plane,this.material)
        mesh.renderOrder=3
        mesh.layers.set(2)
        this.scene.add(mesh)
      }
      const {offset,front,rear}=car.data
      mesh.scale.set(offset*2+1,1,Math.abs(rear-front)+2.75)
      mesh.quaternion.copy(car.quaternion)
      mesh.position.set(0,.02,(front+rear)/2).applyQuaternion(car.quaternion).add(car.position)
      mesh.visible=true
      used++
    }
    while(used<this.pool.length)this.pool[used++].visible=false
  }
}
