// Polvo ocre que levantan las ruedas traseras sobre la tierra, del jugador y de
// los rivales cercanos.
import * as T from 'three'
import {quad,preserveTags} from '../../weather.js'
import {roadOf,random,smooth,crown} from '../../route.js'

const COUNT=900

const vertexShader=/*glsl*/`
  uniform float seconds;
  uniform vec3 keyLight,bounce;
  attribute vec4 origin,drift,shape;
  varying vec2 at;
  varying vec3 seed;
  varying vec4 tint;
  void main(){
    float t=seconds-origin.w;
    float life=t/max(.01,drift.w);
    if(life<0.||life>=1.||drift.w<.01){gl_Position=vec4(3.,3.,3.,1.);return;}
    // La nube sale arrastrada por el auto y se frena enseguida.
    vec3 center=origin.xyz+drift.xyz*t*(1.-life*.6);
    center.y+=t*.34;
    vec4 P=viewMatrix*vec4(center,1.);
    float radius=shape.x*(1.+life*3.);
    float a=shape.y*6.28+life*(shape.y-.5)*1.7;
    float s=sin(a),c=cos(a);
    at=position.xy;
    seed=vec3(mat2(c,s,-s,c)*position.xy*.2+vec2(shape.y,shape.y*7.3),life);
    P.xy+=position.xy*radius*vec2(1.18,.82);
    float fade=(1.-life)*smoothstep(-.02,.035,life);
    // Más claro que la tierra: si no, la nube se pierde sobre la pista.
    vec3 lit=vec3(.86,.6,.43)*(bounce*.82+keyLight*.56);
    // Junto a la cámara la nube se desvanece: si no, tapa el auto con manchones.
    tint=vec4(lit,shape.z*fade*smoothstep(1.5,5.5,-P.z)*(1.-smoothstep(90.,150.,-P.z)));
    gl_Position=projectionMatrix*P;
  }`

const fragmentShader=/*glsl*/`
  uniform sampler2D fields;
  varying vec2 at;
  varying vec3 seed;
  varying vec4 tint;
  void main(){
    float shape=1.-dot(at,at);
    if(shape<=0.)discard;
    float n=texture2D(fields,seed.xy).r*.65+texture2D(fields,seed.xy*2.7+.3).g*.35;
    float a=min(.85,shape*(.35+.65*shape)*tint.a*1.3)*smoothstep(.28,.7,n+.2*(1.-seed.z));
    gl_FragColor=vec4(tint.rgb*(.86+.28*n),a);
  }`

export function canyonDust(scene,u){
  const uniforms={seconds:{value:0},keyLight:u.keyLight,bounce:u.bounce,fields:u.fields}
  const geometry=quad()
  const attributes=['origin','drift','shape'].map(name=>{
    const a=new T.InstancedBufferAttribute(new Float32Array(4*COUNT),4).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name,a)
    return a
  })
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide,...preserveTags})
  material.forceSinglePass=true
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Polvo'
  mesh.frustumCulled=false
  mesh.renderOrder=187
  mesh.layers.set(7)
  geometry.instanceCount=0
  scene.add(mesh)

  const rnd=random(9157),travelled=new Map(),point=new T.Vector3()
  let cursor=0,previous=-1,expire=-1,dirty=false

  function reset(){
    cursor=0;expire=-1;previous=-1
    travelled.clear()
    geometry.instanceCount=0
    mesh.visible=false
  }

  function puff(time,p,vx,vz,size,alpha){
    const i=cursor++%COUNT,[origin,drift,shape]=attributes
    const life=1.3+rnd()*1.2
    origin.setXYZW(i,p.x,p.y,p.z,time)
    drift.setXYZW(i,vx,.15+rnd()*.75,vz,life)
    shape.setXYZW(i,size,rnd(),alpha,0)
    expire=Math.max(expire,time+life)
    dirty=true
  }

  function emit(car,time,dt,speed,slip,key){
    const road=roadOf(car)
    if(road.surface?.(car.d,car.l)?.kind!=='dirt'||speed<4){travelled.delete(key);return}
    // Una nube cada 0,55 m recorridos, repartida entre las dos ruedas.
    let metres=(travelled.get(key)??0)+speed*dt
    const heading=road.heading(car.d)+(car.yaw||0),fx=Math.sin(heading),fz=-Math.cos(heading)
    let side=cursor&1?1:-1
    for(let n=0;metres>.55&&n<6;n++,metres-=.55){
      side=-side
      const back=1.35+metres*.6,l=car.l+side*(.8+rnd()*.35)
      road.roadPoint(car.d-back,l,.2+rnd()*.25-crown*l*l,point)
      const strength=smooth(4,24,speed),follow=speed*(.45+rnd()*.3),spread=side*(.5+rnd()*1.8)
      puff(time,point,fx*follow-fz*spread,fz*follow+fx*spread,
        .4+rnd()*.42+slip*.32,(.36+.32*strength+.26*slip)*(.7+rnd()*.55))
    }
    travelled.set(key,metres%.55)
  }

  return {
    reset,
    update(s){
      const time=s.time??0
      if(previous<0||time<previous||time-previous>.5){
        if(time<previous||time-previous>.5)reset()
        previous=time
        return
      }
      const dt=time-previous
      previous=time
      uniforms.seconds.value=time
      if(dt>0){
        dirty=false
        const first=cursor
        emit(s,time,dt,Math.abs(s.vel),Math.min(1,Math.abs(s.yaw??0)*2.4+(s.hand??0)),s)
        for(const t of s.nearby??[])if(Math.abs(t.d-s.d)<150)emit(t,time,dt,Math.abs(t.speed),Math.min(1,Math.abs(t.sideVel??0)*.4),t)
        if(dirty){
          geometry.instanceCount=Math.min(COUNT,cursor)
          const n=Math.min(cursor-first,COUNT),start=first%COUNT,head=Math.min(n,COUNT-start)
          for(const a of attributes){
            a.clearUpdateRanges()
            a.addUpdateRange(start*4,head*4)
            if(head<n)a.addUpdateRange(0,(n-head)*4)
            a.needsUpdate=true
          }
        }
      }
      mesh.visible=expire>time&&geometry.instanceCount>0
    }
  }
}
