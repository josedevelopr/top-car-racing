// Efecto visual del nitro, al estilo arcade clásico: un disco incandescente
// en cada escape (núcleo blanco, amarillo y borde naranja, con halo suave),
// un cono de llama corto hacia atrás para las vistas laterales y parpadeo
// de tamaño e intensidad. Entra de golpe y se apaga seco, sin estelas ni
// líneas de velocidad. Todo aditivo y sin escribir el canal alfa, que la
// óptica usa como etiqueta de superficie para el historial temporal.
import * as T from 'three'

const discVertex=/*glsl*/`
  varying vec2 vUv;
  void main(){
    vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const discFragment=/*glsl*/`
  varying vec2 vUv;
  uniform float intensity;
  void main(){
    float r=length(vUv-.5)*2.;
    // Núcleo blanco quemado, amarillo vivo, borde naranja y halo que se
    // derrama un poco fuera del escape.
    vec3 color=mix(vec3(1.,.98,.92),vec3(1.,.82,.25),smoothstep(.08,.42,r));
    color=mix(color,vec3(1.,.42,.05),smoothstep(.42,.78,r));
    float core=1.-smoothstep(.55,.92,r);
    float halo=(1.-smoothstep(.6,1.,r))*.38;
    gl_FragColor=vec4(color*(core+halo)*intensity*2.6,0.);
  }
`
const coneVertex=/*glsl*/`
  varying float vAlong;
  void main(){
    vAlong=clamp(position.y+.5,0.,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const coneFragment=/*glsl*/`
  varying float vAlong;
  uniform float intensity;
  void main(){
    // Base amarilla junto al escape, punta naranja que se apaga.
    vec3 color=mix(vec3(1.,.75,.2),vec3(1.,.35,.04),vAlong);
    float fade=pow(1.-vAlong,1.6);
    gl_FragColor=vec4(color*fade*intensity*1.15,0.);
  }
`

function fxMaterial(vertexShader,fragmentShader){
  return new T.ShaderMaterial({
    vertexShader,fragmentShader,
    uniforms:{intensity:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  })
}

let discGeometry,coneGeometry
function geometries(){
  if(!discGeometry){
    discGeometry=new T.PlaneGeometry(1,1)
    coneGeometry=new T.ConeGeometry(.3,1,20,1,true)
  }
  return [discGeometry,coneGeometry]
}

/** Cuelga el efecto de un auto (una vez) y lo devuelve para actualizarlo. */
export function attachNitroFx(car,layer){
  if(car.userData.nitroFx)return car.userData.nitroFx
  const [disc,cone]=geometries()
  const group=new T.Group()
  group.name='Nitro'
  group.visible=false
  const tail=car.data.tail??2.25
  const spread=(car.data.offset??.84)*.44
  const parts=[]
  for(const side of [-1,1]){
    const glow=new T.Mesh(disc,fxMaterial(discVertex,discFragment))
    glow.position.set(side*spread,.34,tail+.03)
    glow.renderOrder=60
    glow.frustumCulled=false
    const flame=new T.Mesh(cone,fxMaterial(coneVertex,coneFragment))
    // El cono nace en el escape y apunta hacia atrás (+z local es la cola).
    flame.rotation.x=Math.PI/2
    flame.position.set(side*spread,.34,tail+.95)
    flame.scale.set(1,1.9,1)
    flame.renderOrder=59
    flame.frustumCulled=false
    group.add(glow,flame)
    parts.push({glow,flame,side})
  }
  group.traverse(o=>o.layers.set(layer))
  car.add(group)
  const fx={group,parts,intensity:0,time:0,phase:Math.random()*7,
    /** `boost` es el tiempo de nitro que queda; `time` el reloj de la simulación. */
    update(boost,time){
      const dt=Math.min(.05,Math.max(0,time-this.time))
      this.time=time
      const target=boost>0?1:0
      const rate=target>this.intensity?14:20
      this.intensity+=Math.sign(target-this.intensity)*Math.min(Math.abs(target-this.intensity),rate*dt)
      const on=this.intensity>.02
      this.group.visible=on
      if(!on)return
      for(const {glow,flame,side} of this.parts){
        const flicker=1+.07*Math.sin(time*47+this.phase+side)+.05*Math.sin(time*83+side*2.1)
        const size=.82*this.intensity*flicker
        glow.scale.set(size,size,1)
        glow.material.uniforms.intensity.value=this.intensity*(2-flicker)
        flame.scale.set(flicker,1.9*this.intensity*(2-flicker),flicker)
        flame.material.uniforms.intensity.value=this.intensity
      }
    },
    reset(){this.intensity=0;this.group.visible=false}
  }
  car.userData.nitroFx=fx
  return fx
}
