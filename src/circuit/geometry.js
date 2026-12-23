// Constructor de mallas del circuito: acumula vértices con color (`tone`),
// coordenadas y, para el terreno, pesos; después entrega una BufferGeometry.
import * as T from 'three'

export class Mesher{
  // `enamel` añade el atributo que pide el sombreador de metal de STRADA.
  constructor({weights=false,enamel=false}={}){
    this.p=[];this.t=[];this.u=[];this.i=[]
    this.w=weights?[]:null
    this.enamel=enamel
  }
  get count(){return this.p.length/3}
  v(x,y,z,tone=[1,1,1],u=0,v=0,weight=null){
    this.p.push(x,y,z)
    this.t.push(tone[0],tone[1],tone[2])
    this.u.push(u,v)
    if(this.w)this.w.push(...(weight??[0,0,0,0]))
    return this.count-1
  }
  point(p,tone,u,v,weight){return this.v(p.x,p.y,p.z,tone,u,v,weight)}
  tri(a,b,c){this.i.push(a,b,c)}
  /** a-b-c-d en anillo. */
  quad(a,b,c,d){this.i.push(a,b,c,a,c,d)}
  /** Cara plana con vértices propios. */
  face(a,b,c,d,tone,u=0,v=0){
    this.quad(this.point(a,tone,u,v),this.point(b,tone,u,v),this.point(c,tone,u,v),this.point(d,tone,u,v))
  }
  /** Caja centrada en (x,y,z), girada `yaw` sobre la vertical. +z local es el frente. */
  box(x,y,z,sx,sy,sz,yaw,tone,u=0,v=0,skipBottom=true){
    const c=Math.cos(yaw),s=Math.sin(yaw),hx=sx/2,hy=sy/2,hz=sz/2
    const q=(lx,ly,lz)=>({x:x+lx*c+lz*s,y:y+ly,z:z-lx*s+lz*c})
    const a=q(-hx,-hy,-hz),b=q(hx,-hy,-hz),d=q(hx,-hy,hz),e=q(-hx,-hy,hz)
    const f=q(-hx,hy,-hz),g=q(hx,hy,-hz),h=q(hx,hy,hz),k=q(-hx,hy,hz)
    this.face(a,b,g,f,tone,u,v);this.face(b,d,h,g,tone,u,v)
    this.face(d,e,k,h,tone,u,v);this.face(e,a,f,k,tone,u,v)
    this.face(f,g,h,k,tone,u,v)
    if(!skipBottom)this.face(e,d,b,a,tone,u,v)
  }
  /** Mancha de contacto sobre el suelo (material `skid`): oscurece el pie de
      una pieza para que no flote. El alfa vive en tone.x y se apaga al borde. */
  contact(x,y,z,rx,rz,yaw=0,alpha=.5){
    const c=Math.cos(yaw),s=Math.sin(yaw),n=16
    const centre=this.v(x,y+.02,z,[alpha,0,0],.5,0)
    let previous=null
    for(let i=0;i<=n;i++){
      const a=i/n*Math.PI*2,lx=Math.cos(a)*rx,lz=Math.sin(a)*rz
      const idx=this.v(x+lx*c+lz*s,y+.02,z-lx*s+lz*c,[0,0,0],(Math.cos(a)+1)/2,0)
      if(previous!==null)this.tri(centre,previous,idx)
      previous=idx
    }
  }
  /** Tubo entre dos puntos con radios r0 y r1. */
  tube(a,b,r0,r1,sides,tone,u=0,v=0,cap=true){
    const axis=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z).normalize()
    const side=new T.Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize()
    const other=new T.Vector3().crossVectors(axis,side)
    const ring=(p,r)=>Array.from({length:sides},(_,i)=>{
      const t=i/sides*Math.PI*2,x=Math.cos(t)*r,y=Math.sin(t)*r
      return this.v(p.x+side.x*x+other.x*y,p.y+side.y*x+other.y*y,p.z+side.z*x+other.z*y,tone,u,v)
    })
    const low=ring(a,r0),high=ring(b,r1)
    for(let i=0;i<sides;i++){const j=(i+1)%sides;this.quad(low[i],low[j],high[j],high[i])}
    if(cap&&r1>.001){
      const top=this.point(b,tone,u,v)
      for(let i=0;i<sides;i++)this.tri(high[i],high[(i+1)%sides],top)
    }
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('tone',new T.Float32BufferAttribute(this.t,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(this.u,2))
    if(this.w)g.setAttribute('weights',new T.Float32BufferAttribute(this.w,4))
    if(this.enamel)g.setAttribute('enamel',new T.Float32BufferAttribute(new Float32Array(this.count*4),4))
    g.setIndex(this.i)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
  mesh(material,layer=0){
    const mesh=new T.Mesh(this.geometry(),material)
    mesh.matrixAutoUpdate=false
    mesh.layers.set(layer)
    return mesh
  }
}

/** Reparte piezas de la vuelta en tramos para que la cámara pueda descartarlos. */
export class Sections{
  constructor(length,size,make){
    this.size=size;this.make=make;this.list=new Array(Math.ceil(length/size)).fill(null)
  }
  at(s){
    const i=Math.min(this.list.length-1,Math.max(0,Math.floor(s/this.size)))
    return this.list[i]??(this.list[i]=this.make())
  }
  meshes(material,layer=0){
    return this.list.filter(m=>m&&m.count).map(m=>m.mesh(material,layer))
  }
}

/** Instancias estáticas de una geometría: [{x,y,z,yaw,sx,sy,sz,color,tilt,roll}]. */
export function instances(geometry,material,list,layer=0){
  const mesh=new T.InstancedMesh(geometry,material,Math.max(1,list.length))
  const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),c=new T.Color()
  list.forEach((item,i)=>{
    q.setFromEuler(e.set(item.tilt??0,item.yaw??0,item.roll??0,'YXZ'))
    m.compose(p.set(item.x,item.y,item.z),q,s.set(item.sx??item.scale??1,item.sy??item.scale??1,item.sz??item.scale??1))
    mesh.setMatrixAt(i,m)
    mesh.setColorAt(i,c.fromArray(item.color??[1,1,1]))
  })
  mesh.count=list.length
  mesh.matrixAutoUpdate=false
  mesh.layers.set(layer)
  mesh.computeBoundingSphere()
  return mesh
}
