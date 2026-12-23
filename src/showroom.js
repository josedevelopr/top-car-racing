// Escenario de la elección de auto: suelo rojo con el nombre del jugador
// pintado, el auto elegido y su piloto. Es una escena propia, igual en todas
// las pistas; toma del mundo el WebGLRenderer, las mallas y las texturas.
import * as T from 'three'
import {asset} from './asset.js'
import {common} from './light.js'
import {Motor} from './motor.js'
import {shellOf} from './cars/registry.js'

const U=value=>({value})
const FLOOR=20 // metros que cubren las marcas; igual que tools/driver/floor.py
const NAME=5.5 // metros que cubre el lienzo del nombre
const YAW=1.02 // giro del auto con el morro arriba a la izquierda
// Combinaciones de mono y casco; cada arranque del juego toma una al azar.
export const outfits=[
  {suit:'#16161a',accent:'#a5121b',visor:'#7a1512'},
  {suit:'#15161b',accent:'#c9c9cf',visor:'#1c2430'},
  {suit:'#17151c',accent:'#5a3fa0',visor:'#2b1a52'},
  {suit:'#141618',accent:'#d58a12',visor:'#6b3a08'},
  {suit:'#1a1416',accent:'#0f8a8a',visor:'#0c3c44'}
]
const srgb=hex=>new T.Color(hex).convertLinearToSRGB()

/** Reparte el nombre: con dos palabras cada una va en su línea; si no, se repite. */
export function nameRows(name){
  const words=name.trim().toUpperCase().split(/\s+/).filter(Boolean)
  if(!words.length)words.push('PLAYER 1')
  if(words.length===1)return [words[0],words[0]]
  const cut=Math.ceil(words.length/2)
  return [words.slice(0,cut).join(' '),words.slice(cut).join(' ')]
}
export function paintName(canvas,name,note){
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  const face=(weight,size)=>weight+' '+size+'px TopCar,"Arial Black","Helvetica Neue",Arial,sans-serif'
  c.clearRect(0,0,W,H)
  c.fillStyle='#fff'
  c.textBaseline='alphabetic'
  // Cada línea se estira o encoge para llenar el ancho sin deformarse demasiado.
  const line=(text,y,tall,width)=>{
    c.save()
    c.font=face(900,200)
    const box=c.measureText(text),cap=(box.actualBoundingBoxAscent||144)
    const sy=tall/cap
    const sx=Math.min(sy*1.32,width/Math.max(1,box.width))
    // Un nombre largo baja de altura antes de quedar ilegible de estrecho.
    const squeeze=Math.min(1,sx/(sy*.52))
    c.translate(W*.035,y-tall*(1-squeeze)*.5)
    c.scale(sx,sy*squeeze)
    c.fillText(text,0,0)
    c.restore()
  }
  const [a,b]=nameRows(name)
  line(a,H*.385,H*.335,W*.93)
  line(note,H*.515,H*.085,W*.60)
  line(b,H*.895,H*.335,W*.93)
}
async function image(name){
  const t=await new T.TextureLoader().loadAsync(asset('./driver/'+name+'.webp'))
  t.colorSpace=T.NoColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=8
  return t
}
export function parseDriver(buffer){
  const bytes=new Uint8Array(buffer)
  if(String.fromCharCode(...bytes.subarray(0,4))!=='TCD1')throw Error('Invalid driver data')
  const size=new Uint32Array(buffer,4,1)[0]
  const {vertices:n,indices,poses}=JSON.parse(new TextDecoder().decode(bytes.subarray(8,8+size)))
  let p=8+size
  const take=(Type,count)=>{
    const a=new Type(buffer,p,count)
    p+=Math.ceil(a.byteLength/4)*4
    return a
  }
  const index=take(Uint32Array,indices),uv=take(Uint16Array,n*2),side=take(Float32Array,n),part=take(Uint8Array,n)
  return Array.from({length:poses},()=>{
    const position=Float32Array.from(take(Int16Array,n*3),v=>v/10000)
    const normal=take(Int8Array,n*3)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(position,3))
    g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
    g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
    g.setAttribute('side',new T.BufferAttribute(side,1))
    g.setAttribute('part',new T.BufferAttribute(part,1))
    g.setIndex(new T.BufferAttribute(index,1))
    g.computeBoundingSphere()
    return g
  })
}

const world=/*glsl*/`
varying vec3 vP,vN;
varying vec2 vUv;
void main(){
  vUv=uv;
  vN=mat3(modelMatrix)*normal;
  vP=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`
const floorShader=common+/*glsl*/`
uniform sampler2D asphalt,marks,lettering;
uniform mat4 toCar;
uniform float carLength;
uniform vec4 letterFrame;
varying vec3 vP;
float smax(float a,float b){return length(max(vec2(a,b),0.))+min(max(a,b),0.);}
void main(){
  vec2 p=vP.xz;
  vec3 V=normalize(cameraPosition-vP);
  vec3 g1=texture2D(asphalt,p*.62).rgb,g2=texture2D(asphalt,mat2(.8,-.6,.6,.8)*p*.171).rgb;
  vec3 k=texture2D(marks,p/${FLOOR.toFixed(1)}+.5).rgb;
  float far=smoothstep(6.,20.,length(p));
  float grain=mix(g1.r,.5,.25*far)*.62+g2.r*.38;
  vec3 N=normalize(vec3((g1.g-.5)*1.5+(g2.g-.5)*.8,1.,-(g1.b-.5)*1.5-(g2.b-.5)*.8));
  vec3 red=mix(vec3(.585,.115,.135),vec3(.76,.225,.225),smoothstep(.22,.78,k.b));
  red*=.70+.60*grain;
  red=mix(red,vec3(.80,.50,.46),smoothstep(.70,.95,grain)*.35);
  // Nombre: el lienzo da la forma; grietas y desconchones dejan ver el suelo.
  vec2 q=mat2(letterFrame.x,letterFrame.y,-letterFrame.y,letterFrame.x)*(p-letterFrame.zw);
  vec2 at=q/${NAME.toFixed(1)}+.5;
  float ink=0.;
  if(at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.)ink=texture2D(lettering,vec2(at.x,1.-at.y)).a;
  float bite=smoothstep(.60,.36,ink-.42*smoothstep(.55,.85,grain)*(1.-ink)-k.g*.5);
  float coat=(1.-bite)*(1.-.90*k.g)*(1.-.55*smoothstep(.30,.12,grain));
  vec3 white=vec3(.905,.885,.865)*(.86+.24*grain);
  vec3 base=mix(red,white,coat);
  base=mix(base,mix(vec3(.17,.10,.12),base*.42,.35),k.r*(.62+.2*coat)*smoothstep(.15,.5,grain+.12));
  float shade=surfaceLight(vP,vec3(0.,1.,0.));
  // Contacto bajo el auto: caja redondeada en su propio marco.
  vec3 c=(toCar*vec4(vP,1.)).xyz;
  float d=smax(abs(c.x)-.62,abs(c.z)-carLength);
  float contact=mix(.16,1.,smoothstep(-.42,.46,d));
  vec3 lit=base*(ambientLight(N,vP)*contact+keyLight*max(0.,dot(N,sun))*shade);
  vec3 H=normalize(V+sun);
  lit+=keyLight*shade*(.045+.05*coat+.10*k.r)*pow(max(0.,dot(N,H)),24.);
  gl_FragColor=vec4(lit,1.);
}`
const driverVertex=/*glsl*/`
attribute float side,part;
varying vec3 vP,vN;
varying vec2 vUv;
varying float vSide,vPart;
void main(){
  vUv=uv;vSide=side;vPart=part;
  vN=mat3(modelMatrix)*normal;
  vP=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}`
const driverShader=common+/*glsl*/`
uniform sampler2D suitMap,foldMap;
uniform samplerCube probe;
uniform vec3 suit,accent,visor;
varying vec3 vP,vN;
varying vec2 vUv;
varying float vSide,vPart;
void main(){
  vec3 V=normalize(cameraPosition-vP),N=normalize(vN);
  int part=int(vPart+.5);
  vec3 base=vec3(.05);
  float gloss=.3,occ=1.;
  if(part==0){
    vec3 s=texture2D(suitMap,vUv).rgb,t=texture2D(foldMap,vUv).rgb*2.-1.;
    // Marco tangente a partir de las derivadas: la malla no trae tangentes.
    vec3 px=dFdx(vP),py=dFdy(vP);
    vec2 ux=dFdx(vUv),uy=dFdy(vUv);
    vec3 a=cross(py,N),b=cross(N,px);
    vec3 Tn=a*ux.x+b*uy.x,B=a*ux.y+b*uy.y;
    float m=inversesqrt(max(1.e-12,max(dot(Tn,Tn),dot(B,B))));
    N=normalize(Tn*m*t.x*1.25+B*m*t.y*1.25+N*t.z);
    base=mix(suit*(.40+1.75*s.r),accent*(.55+.9*s.r),smoothstep(.25,.75,s.g));
    gloss=s.b;
    occ=.62+.38*smoothstep(.05,.45,s.r);
  }else if(part==1){
    // Casco satinado: franja central fina y filo del color del mono.
    vec2 h=(vUv-.5)/.3;
    float x=abs(vSide),line=smoothstep(.016,.0,abs(x-.165)-.022)*step(-.1,h.y);
    float wing=smoothstep(.016,.0,abs(h.y-.42*h.x+.28)-.028)*step(-.55,h.x);
    base=mix(suit*.95,accent,max(line,wing*.9));
    gloss=.93;
  }else if(part==2){base=visor*.35;gloss=1.;}
  else if(part==3){base=vec3(.035);gloss=.35;}
  else base=suit*.55;
  float shade=surfaceLight(vP,N),nl=max(0.,dot(N,sun)),nv=max(0.,dot(N,V));
  vec3 H=normalize(V+sun);
  float f=pow(1.-nv,5.);
  vec3 env=textureLod(probe,reflect(-V,N),mix(5.2,.4,gloss)).rgb;
  vec3 color=base*(ambientLight(N,vP)*2.1*occ+keyLight*nl*shade*1.35);
  color+=env*(mix(.09,.26,gloss)+f*(part==2?.85:.45)*gloss)*occ;
  color+=keyLight*shade*nl*(gloss*gloss*.85*pow(max(0.,dot(N,H)),mix(14.,260.,gloss*gloss)));
  if(part==2)color+=visor*.22;
  gl_FragColor=vec4(color,1.);
}`
// Lo que refleja el auto: suelo rojo abajo y un cielo gris con nubes anchas.
const skyShader=/*glsl*/`
uniform sampler2D fields;
uniform vec3 sun;
varying vec3 vP;
void main(){
  vec3 d=normalize(vP);
  vec2 p=d.xz/(.32+abs(d.y));
  vec3 n=texture2D(fields,p*.061+.21).rgb,m=texture2D(fields,p*.19+.6).rgb;
  float cloud=smoothstep(.36,.68,n.r*.66+m.g*.34);
  vec3 up=mix(vec3(.20,.21,.245),vec3(1.08,1.09,1.12),cloud*smoothstep(.02,.45,d.y));
  up=mix(vec3(.40,.17,.20),up,smoothstep(.0,.34,d.y));
  float s=max(0.,dot(d,sun));
  up+=vec3(1.,.93,.84)*(.30*pow(s,14.)+1.8*pow(s,420.));
  vec3 down=vec3(.55,.105,.115)*mix(1.,.45,smoothstep(-.35,-1.,d.y));
  gl_FragColor=vec4(d.y>0.?up:down,1.);
}`
const printShader=/*glsl*/`
uniform sampler2D frame;
uniform vec2 px;
varying vec2 at;
float grain(vec2 p){return fract(52.98*fract(dot(p,vec2(.0671,.00584))));}
void main(){
  vec3 c=texture2D(frame,at).rgb;
  vec3 s=texture2D(frame,at+vec2(px.x,0.)).rgb+texture2D(frame,at-vec2(px.x,0.)).rgb+
    texture2D(frame,at+vec2(0.,px.y)).rgb+texture2D(frame,at-vec2(0.,px.y)).rgb;
  c+=clamp(c-s*.25,-.1,.1)*.45;
  c=(c-.40)*1.10+.395;
  float y=dot(c,vec3(.31,.565,.125)),over=max(0.,y-.80);
  c*=1.-(over-.24*over/(.24+over))/max(.001,y);
  c+=(grain(gl_FragCoord.xy)-.5)*.012;
  gl_FragColor=vec4(max(c,0.),1.);
}`

export class Showroom{
  constructor(game){
    this.game=game
    this.cars=new Map()
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(28,1.77,.5,60)
    this.stage=new T.Group() // auto y piloto giran juntos; el nombre se queda
    this.scene.add(this.stage)
    this.spin=0
    this.outfit=outfits[Math.floor(Math.random()*outfits.length)]
    this.written=''
  }
  static async open(game){
    const room=new Showroom(game)
    const [asphalt,marks,suit,folds,driver]=await Promise.all([
      image('asphalt'),image('marks'),image('suit'),image('folds'),
      fetch(asset('./driver/driver.bin')).then(r=>{if(!r.ok)throw Error('Driver unavailable');return r.arrayBuffer()})
    ])
    room.build({asphalt,marks,suit,folds},parseDriver(driver))
    return room
  }
  build(maps,poses){
    const g=this.game,sun=new T.Vector3(.20,.80,-.565).normalize()
    this.depth=new T.WebGLRenderTarget(2048,2048,{depthTexture:new T.DepthTexture(2048,2048,T.UnsignedIntType),
      format:T.RedFormat,generateMipmaps:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
    const map=this.depth.depthTexture
    map.compareFunction=T.LessEqualCompare
    map.minFilter=map.magFilter=T.LinearFilter
    this.cube=new T.WebGLCubeRenderTarget(256,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    // Mismos nombres que la luz del mundo, con valores propios y fijos: ni la
    // lluvia ni el atardecer de la pista llegan aquí.
    const u=this.u={...g.u,
      sun:U(sun),keyLight:U(new T.Vector3(1.08,1.02,.94)),bounce:U(new T.Vector3(.335,.315,.36)),mist:U(new T.Vector3(.5,.2,.22)),
      shadeVP:U(new T.Matrix4()),shadeDepth:U(map),shadeLast:U(map),shadeLastVP:U(new T.Matrix4()),shadeHistory:U(0),shadePixel:U(1/2600),
      passId:U(0),dusk:U(0),clock:U(0),rangeShift:U(0),under:U(0),sight:U(4000),forest:U(0),rainCloud:U(0),damp:U(0),rain:U(0),
      odometer:U(0),probe:U(this.cube.texture),eyePos:U(new T.Vector3()),playerPos:U(new T.Vector3()),playerDir:U(new T.Vector3(0,0,-1)),
      brakePower:U(0),lampsOn:U(0)}
    const angle=.23
    this.lettering=document.createElement('canvas')
    this.lettering.width=this.lettering.height=2048
    const text=this.letterMap=new T.CanvasTexture(this.lettering)
    text.colorSpace=T.NoColorSpace;text.anisotropy=8;text.flipY=true
    this.floorU={...u,asphalt:U(maps.asphalt),marks:U(maps.marks),lettering:U(text),toCar:U(new T.Matrix4()),carLength:U(1.95),
      letterFrame:U(new T.Vector4(Math.cos(angle),Math.sin(angle),.12,-.42))}
    const plane=new T.PlaneGeometry(70,70).rotateX(-Math.PI/2)
    this.floor=new T.Mesh(plane,new T.ShaderMaterial({uniforms:this.floorU,vertexShader:world,fragmentShader:floorShader}))
    this.scene.add(this.floor)
    this.driverU={...u,suitMap:U(maps.suit),foldMap:U(maps.folds),suit:U(srgb('#16161a')),accent:U(srgb('#a5121b')),visor:U(srgb('#7a1512'))}
    this.poses=poses
    this.driver=new T.Mesh(poses[0],new T.ShaderMaterial({uniforms:this.driverU,vertexShader:driverVertex,fragmentShader:driverShader}))
    this.stage.add(this.driver)
    this.dress(this.outfit)
    this.shadowCamera=new T.OrthographicCamera(-4.4,4.4,4.4,-4.4,1,30)
    this.shadowMaterial=new T.MeshDepthMaterial({side:T.DoubleSide,colorWrite:false,polygonOffset:true,polygonOffsetFactor:1.2,polygonOffsetUnits:3})
    this.frame=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4,generateMipmaps:false})
    this.printU={frame:U(this.frame.texture),px:U(new T.Vector2())}
    const sheet=new T.BufferGeometry()
    sheet.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
    this.print=new T.Mesh(sheet,new T.ShaderMaterial({uniforms:this.printU,depthTest:false,depthWrite:false,
      vertexShader:'varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:printShader}))
    this.print.frustumCulled=false
    this.flat=new T.OrthographicCamera(-1,1,1,-1,0,1)
    this.reflect(sun)
  }
  dress(outfit){
    for(const key of ['suit','accent','visor'])this.driverU[key].value.copy(srgb(outfit[key]))
  }
  reflect(sun){
    const sky=new T.Scene(),r=this.game.r
    const dome=new T.Mesh(new T.BoxGeometry(20,20,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
      uniforms:{fields:this.u.fields,sun:U(sun)},vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:skyShader}))
    sky.add(dome)
    const eye=new T.CubeCamera(.1,40,this.cube)
    eye.update(r,sky)
    r.setRenderTarget(null)
    dome.geometry.dispose();dome.material.dispose()
  }
  write(name,note){
    const key=name+'|'+note
    if(this.written===key)return
    this.written=key
    paintName(this.lettering,name,note)
    this.letterMap.needsUpdate=true
  }
  /** Cambia el auto expuesto; `turn` lo hace entrar girando. */
  show({carId,tint,design},turn){
    const shell=shellOf(carId),data=this.game.data[shell]
    if(!data)return false
    let car=this.cars.get(shell)
    if(!car){
      car=new Motor(data,this.u,common,tint,this.game.data[0])
      car.pose(0,.30,0,0,0,0,0)
      // Recién lavado y seco.
      car.params.coatState?.value.set(0,0,0,0)
      car.params.sillState?.value.set(0,0,0)
      this.cars.set(shell,car)
    }
    if(this.car!==car){
      this.car?.removeFromParent()
      this.stage.add(this.car=car)
      this.driver.geometry=this.poses[shell]??this.poses[0]
    }
    car.setPaint(tint)
    car.setDesign(design)
    if(turn&&this.carId!==undefined&&this.carId!==carId)this.spin=-1.15
    this.carId=carId
    return true
  }
  get moving(){return Math.abs(this.spin)>.0008}
  aim(orbit,aspect){
    const cam=this.camera,pitch=Math.min(1.25,Math.max(.22,orbit.pitch))
    const tall=aspect<1
    const distance=9.4
    cam.aspect=aspect
    cam.fov=Math.min(70,2*Math.atan(Math.tan(orbit.fov*Math.PI/360)*(tall?1.5/aspect**.62:Math.max(1,1.62/aspect)))*180/Math.PI)
    cam.position.set(0,Math.sin(pitch)*distance,Math.cos(pitch)*distance)
    cam.lookAt(0,.42,0)
    // setViewOffset fija la proporción de la cámara: el tamaño va en esa unidad.
    // El panel ocupa la izquierda (o la parte baja en vertical).
    if(tall)cam.setViewOffset(aspect,1,0,.165,aspect,1)
    else cam.setViewOffset(aspect,1,-(orbit.shift??.155)*aspect,-.015,aspect,1)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
  }
  draw(orbit,seconds=0){
    const {game:{r},scene,stage,u}=this
    if(!this.car)return
    this.spin*=Math.exp(-Math.min(.1,seconds)*6.2)
    if(!this.moving)this.spin=0
    stage.rotation.y=YAW+orbit.azimuth+this.spin
    // El conjunto gira sobre el centro del auto.
    this.car.position.set(0,.004,-(this.car.data.rear+this.car.data.front)*.5)
    this.driver.position.z=this.car.position.z
    scene.updateMatrixWorld()
    u.playerPos.value.setFromMatrixPosition(this.car.matrixWorld)
    u.playerDir.value.set(0,0,-1).applyAxisAngle(this.car.up,stage.rotation.y)
    this.floorU.toCar.value.copy(this.car.matrixWorld).invert()
    r.info.reset()
    const auto=r.autoClear
    r.autoClear=true
    const c=this.shadowCamera
    c.position.copy(u.sun.value).multiplyScalar(14)
    c.lookAt(0,0,0)
    c.updateMatrixWorld()
    u.shadeVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    this.floor.visible=false
    scene.overrideMaterial=this.shadowMaterial
    r.setRenderTarget(this.depth)
    r.render(scene,c)
    scene.overrideMaterial=null
    this.floor.visible=true
    const size=r.getDrawingBufferSize(new T.Vector2())
    if(this.frame.width!==size.x||this.frame.height!==size.y){
      this.frame.setSize(size.x,size.y)
      this.printU.px.value.set(1/size.x,1/size.y)
    }
    this.aim(orbit,size.x/size.y)
    u.eyePos.value.copy(this.camera.position)
    r.setRenderTarget(this.frame)
    r.render(scene,this.camera)
    r.setRenderTarget(null)
    r.render(this.print,this.flat)
    r.autoClear=auto
  }
  rest(){
    // Al salir del garaje solo se sueltan los búferes grandes.
    this.frame.dispose()
  }
}
