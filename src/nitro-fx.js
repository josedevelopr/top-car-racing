// Efecto visual del turbo. La llama no se dibuja por código: es un atlas de
// sprites de fuego de Kenney (Particle Pack, CC0; ver public/assets/CREDITS.md)
// sobre planos cruzados que salen de cada escape, con rampa de color de
// chorro real (núcleo casi blanco, amarillo y punta naranja que se apaga) y
// un brillo chico en la boca del escape, al estilo del disco de Rumble
// Racing pero contenido. Entra de golpe y se apaga seco. Todo aditivo y sin
// escribir el canal alfa, que la óptica usa como etiqueta de superficie.
import * as T from 'three'
import {asset} from './asset.js'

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
    vec3 color=mix(vec3(1.,.97,.9),vec3(1.,.8,.3),smoothstep(.05,.45,r));
    color=mix(color,vec3(1.,.45,.08),smoothstep(.45,.85,r));
    float core=1.-smoothstep(.5,.95,r);
    gl_FragColor=vec4(color*core*intensity*.95,0.);
  }
`
const flameVertex=/*glsl*/`
  varying vec2 vUv;
  void main(){
    vUv=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
// Atlas 4x2 de máscaras de llama; se mezclan dos cuadros seguidos para que
// la turbulencia fluya sin saltos. uv.x va de la boca (0) a la punta (1).
const flameFragment=/*glsl*/`
  varying vec2 vUv;
  uniform sampler2D atlas;
  uniform float intensity,time,phase;
  float frame(float index,vec2 uv){
    vec2 cell=vec2(mod(index,4.),floor(index/4.));
    return texture2D(atlas,(cell+uv)/vec2(4.,2.)).a;
  }
  void main(){
    float step=time*16.+phase;
    float index=mod(floor(step),8.);
    float blend=fract(step);
    vec2 uv=vec2(vUv.x,vUv.y);
    float mask=mix(frame(index,uv),frame(mod(index+1.,8.),uv),blend);
    // La llama se estrecha y se apaga hacia la punta.
    float taper=smoothstep(1.,.25,vUv.x);
    float heat=mask*taper;
    vec3 color=mix(vec3(1.,.38,.05),vec3(1.,.72,.18),smoothstep(.08,.45,heat));
    color=mix(color,vec3(1.,.95,.85),smoothstep(.45,.85,heat));
    // Un toque azulado en la raíz, como el chorro de un turbo real.
    color=mix(vec3(.45,.6,1.),color,smoothstep(0.,.16,vUv.x));
    gl_FragColor=vec4(color*heat*intensity*1.6,0.);
  }
`

function fxMaterial(vertexShader,fragmentShader,uniforms={}){
  return new T.ShaderMaterial({
    vertexShader,fragmentShader,
    uniforms:{intensity:{value:0},...uniforms},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor
  })
}

let discGeometry,flameGeometry,atlasTexture
function shared(){
  if(!discGeometry){
    discGeometry=new T.PlaneGeometry(1,1)
    // Plano a lo largo del escape: origen en la boca, punta hacia atrás (+z).
    flameGeometry=new T.PlaneGeometry(1.15,.42)
    flameGeometry.translate(.575,0,0)
    flameGeometry.rotateY(-Math.PI/2)
    atlasTexture=typeof document==='undefined'
      ?new T.DataTexture(new Uint8Array([0,0,0,0]),1,1)
      :new T.TextureLoader().load(asset('./assets/nitro/flame-atlas.webp'))
    atlasTexture.colorSpace=T.NoColorSpace
    atlasTexture.needsUpdate=true
  }
  return [discGeometry,flameGeometry,atlasTexture]
}

/** Cuelga el efecto de un auto (una vez) y lo devuelve para actualizarlo. */
export function attachNitroFx(car,layer){
  if(car.userData.nitroFx)return car.userData.nitroFx
  const [disc,flame,atlas]=shared()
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
    group.add(glow)
    const tongues=[]
    for(let roll=0;roll<3;roll++){
      const tongue=new T.Mesh(flame,fxMaterial(flameVertex,flameFragment,
        {atlas:{value:atlas},time:{value:0},phase:{value:side*3.7+roll*2.3}}))
      tongue.position.set(side*spread,.34,tail)
      tongue.rotation.z=roll*Math.PI/3
      tongue.renderOrder=59
      tongue.frustumCulled=false
      group.add(tongue)
      tongues.push(tongue)
    }
    parts.push({glow,tongues,side})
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
      for(const {glow,tongues,side} of this.parts){
        const flicker=1+.05*Math.sin(time*41+this.phase+side)+.04*Math.sin(time*71+side*2.1)
        const size=.4*this.intensity*flicker
        glow.scale.set(size,size,1)
        glow.material.uniforms.intensity.value=this.intensity
        for(const tongue of tongues){
          tongue.scale.set(1,this.intensity*flicker,this.intensity)
          tongue.material.uniforms.intensity.value=this.intensity
          tongue.material.uniforms.time.value=time
        }
      }
    },
    reset(){this.intensity=0;this.group.visible=false}
  }
  car.userData.nitroFx=fx
  return fx
}
