// Materiales del circuito. Comparten con STRADA la luz (LightRig), las sombras
// del sol (SunCache), la niebla y las texturas de grano, así que el decorado y
// los autos se iluminan igual. Escriben color de pantalla y alfa 1 (fondo, para
// el TAA y el desenfoque de movimiento de Optics).
import * as T from 'three'
import {common} from '../light.js'

// Vértice común. `tone` es el color (o datos del material); en instancias,
// `tint` marca qué vértices toman el color de la instancia.
const vertex=/*glsl*/`
attribute vec3 tone;
#ifdef TINT
  attribute float tint;
#endif
#ifdef MODEL
  attribute float tint;
  attribute float gloss;
  varying float G;
#endif
#ifdef WEIGHTS
  attribute vec4 weights;
  varying vec4 W;
#endif
#ifdef SWAY
  attribute float flex;
  uniform float clock;
#endif
varying vec3 P,N,C;
varying vec2 coord;
void main(){
  vec3 p=position,n=normal;
  C=tone;
  #ifdef MODEL
    G=gloss;
  #endif
  #ifdef USE_INSTANCING
    mat3 m=mat3(instanceMatrix);
    n=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));
    vec3 q=instanceMatrix[3].xyz;
    p=m*p;
    #ifdef SWAY
      float gust=sin(clock*1.7+q.x*.31+q.z*.17)+.45*sin(clock*3.9+q.z*.29+position.x);
      p.x+=flex*gust*.055;p.z+=flex*gust*.035;p.y+=flex*sin(clock*2.6+q.x+position.z)*.03;
    #endif
    p+=q;
    #if defined(TINT) && defined(USE_INSTANCING_COLOR)
      C*=mix(vec3(1.),instanceColor,tint);
    #endif
    #if defined(MODEL) && defined(USE_INSTANCING_COLOR)
      C*=mix(vec3(1.),instanceColor,tint);
    #endif
  #endif
  P=(modelMatrix*vec4(p,1.)).xyz;
  N=normalize(mat3(modelMatrix)*n);
  coord=uv;
  #ifdef WEIGHTS
    W=weights;
  #endif
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`

const head=common+/*glsl*/`
varying vec3 P,N,C;
varying vec2 coord;
`

// Sombra de contacto de los autos sobre el piso (misma idea que la carretera
// de STRADA): una mancha bajo cada carrocería, desplazada según el sol.
const carShade=/*glsl*/`
uniform vec4 cars[6];
uniform vec3 axes[6];
uniform float brakePower,lampsOn;
float bodyShade(vec3 w,vec3 p,vec3 axis){
  vec2 q=vec2(dot(w.xz-p.xz,vec2(-axis.z,axis.x)),dot(w.xz-p.xz,axis.xz));
  float d=abs(q.x);
  float mask=1.-smoothstep(.73,1.5,length(max(abs(q)-vec2(.12,1.25),vec2(0.))));
  float blob=(1.-smoothstep(.52,1.26,d))*(1.-smoothstep(1.43,2.52,abs(q.y)));
  float contact=(1.-smoothstep(.76,1.14,d))*(1.-smoothstep(1.742,2.351,abs(q.y)));
  return (1.-.86*blob)*(1.-.45*mask)*(1.-.66*contact);
}
float carsShade(vec3 w){
  float ao=bodyShade(w,playerPos,playerDir);
  for(int i=0;i<6;i++){
    vec3 delta=cars[i].xyz-w;
    if(dot(delta,delta)<64.)ao*=bodyShade(w,cars[i].xyz,axes[i]);
  }
  return ao;
}
vec3 tailGlow(vec3 w){
  vec2 q=vec2(dot(w.xz-playerPos.xz,vec2(-playerDir.z,playerDir.x)),dot(w.xz-playerPos.xz,playerDir.xz));
  float fall=exp(-abs(q.y+2.3)*1.5)*exp(-sq(abs(q.x)-.72)*4.);
  return vec3(1.,.05,.02)*fall*(.08+.5*brakePower);
}
`

const roadFragment=head+carShade+/*glsl*/`
uniform sampler2D chip,weather,asphalt,asphaltN;
// tone = (medio ancho, desplazamiento de la trazada, tipo: 0 pista, 1 ramal,
// 1.4 asfalto sin líneas, 2 boxes, 3 camino de servicio)
void main(){
  float lane=coord.x,d=coord.y;
  float halfW=C.x,line=C.y,kind=C.z;
  vec3 norm=normalize(N);
  vec3 v=cameraPosition-P;
  float dist=length(v);v/=dist;
  vec2 uv=vec2(lane,d);
  vec4 rock=texture2D(chip,uv*.359);
  vec4 grit=texture2D(chip,uv*vec2(.129,.166)+.418);
  vec4 top=texture2D(weather,uv*vec2(.087,.071));
  vec4 shape=texture2D(fields,uv*vec2(.044,.018));
  float fine=(rock.b-.5)*.8+(grit.b-.5)*.58;
  float large=(top.r-.5)*.55+(shape.z-.5)*.45;
  // Árido fotográfico a dos escalas para que no se note la repetición.
  vec3 photo=texture2D(asphalt,uv*.19).rgb;
  vec3 broad=texture2D(asphalt,uv.yx*vec2(.047,.031)+.37).rgb;
  float lum=dot(mix(photo,broad,.45),vec3(.33));
  vec3 base=vec3(.318,.313,.31)*(.7+.62*lum)+fine*.2+large*.085;
  // Boxes: losa de hormigón clara.
  if(kind>1.5)base=vec3(.5,.485,.45)*(.8+.42*lum)+fine*.12+large*.05;
  if(kind>2.5)base=vec3(.37,.355,.33)*(.72+.56*lum)+fine*.16+large*.09;
  // Goma depositada en la trazada y huellas paralelas de frenadas viejas.
  float streak=texture2D(fields,vec2(lane*.37,d*.0041)).g;
  float wave=texture2D(fields,vec2(lane*.11+.5,d*.017)).r;
  float bed=exp(-sq((lane-line)/1.7))*(kind<.5?1.:kind<2.5?.45:0.);
  float twin=exp(-sq((abs(lane-line-(wave-.5)*1.3)-.78)/.21));
  float rubber=bed*(.55+.75*smoothstep(.35,.8,streak))+twin*smoothstep(.46,.78,streak)*.85*(kind<1.5?1.:0.);
  base*=1.-.2*sat(rubber);
  float fw=max(.004,fwidth(lane));
  float paintLine=0.;
  if(halfW<40.&&kind<1.3){
    float x=abs(lane)+(fine+large)*.012;
    paintLine=1.-smoothstep(.085-fw*.6,.085+fw*.6,abs(x-(halfW-.34)));
    paintLine*=smoothstep(-.52,-.2,fine+.41*large-top.a*.45);
    base=mix(base,vec3(.84,.825,.76)+fine*.2,paintLine*.9);
    // Polvo y piedrecillas acumulados junto al borde.
    float dust=smoothstep(halfW-1.4,halfW,abs(lane)+large);
    base=mix(base,vec3(.43,.385,.3)+fine*.45,dust*.35*(1.-paintLine));
    // Gravilla y arena arrastradas al borde, y la línea oscura de contacto
    // donde la rueda ya no pisa: el borde deja de ser un corte limpio.
    float edge=halfW-abs(lane);
    float gravel=smoothstep(.7,.04,edge)*smoothstep(.52,.86,rock.b+.3*grit.b);
    base=mix(base,vec3(.58,.52,.42)+fine*.5,gravel*.55*(1.-paintLine));
    base*=1.-.2*exp(-sq((abs(lane)-(halfW-.06))/.09))*(1.-paintLine);
    base=mix(base,vec3(.3,.34,.16),smoothstep(.16,-.05,edge)*smoothstep(.45,.8,shape.g)*.5);
  }
  vec3 bump=texture2D(asphaltN,uv*.19).xyz*2.-1.;
  vec3 nr=normalize(norm+vec3(bump.x+(rock.r-.5)*.5,0.,-bump.y+(rock.g-.5)*.5)*.2);
  float sh=staticShadow(P+norm*.046+sun*.036);
  float ao=carsShade(P);
  vec3 amb=bounce*(.847+.306*norm.y);
  vec3 sunColor=keyLight*(.32+.43*max(0.,dot(nr,sun)));
  vec3 c=base*(amb+sunColor*sh*sh);
  float fres=pow(1.-sat(dot(norm,v)),3.2);
  vec3 halfWay=normalize(v+sun);
  float nH=sat(dot(nr,halfWay));
  float quartz=smoothstep(.601,.891,rock.b+.204*grit.b);
  c+=keyLight*(.09*pow(nH,53.)+.24*pow(nH,114.)*quartz+.2*pow(nH,16.)*sat(rubber))*sh;
  c=mix(c,mist*.92,fres*.17*(.6+sat(rubber)));
  c=c*ao+tailGlow(P);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

// Pintura vial: termoplástico gastado sobre el asfalto. tone = color.
const paintFragment=head+carShade+/*glsl*/`
uniform sampler2D chip,weather;
void main(){
  vec3 n=normalize(N);
  vec4 grain=texture2D(chip,P.xz*.6);
  vec4 wear=texture2D(weather,P.xz*.13);
  float keep=smoothstep(.2,.52,grain.b+wear.r*.35-wear.a*.3);
  if(keep<.35)discard;
  vec3 c=C*(.86+(grain.b-.5)*.45+(wear.g-.5)*.12);
  c=mix(vec3(.33,.32,.31),c,.35+.65*keep);
  float sh=staticShadow(P+n*.05+sun*.04);
  c*=bounce*(.847+.306*n.y)+keyLight*(.32+.43*max(0.,dot(n,sun)))*sh*sh;
  gl_FragColor=vec4(aerial(c*carsShade(P),P),1.);
}`

// Huellas de derrape: oscurecen el asfalto con los dos surcos del neumático.
const skidFragment=head+/*glsl*/`
uniform sampler2D chip;
void main(){
  float across=coord.x;
  float grain=texture2D(chip,P.xz*1.7).b;
  float tread=.72+.28*smoothstep(.2,.8,abs(fract(across*4.)-.5)*2.);
  float soft=smoothstep(0.,.18,across)*(1.-smoothstep(.82,1.,across));
  float a=C.x*soft*tread*(.55+.75*grain);
  gl_FragColor=vec4(vec3(.055,.05,.048),sat(a));
}`

// Terreno: césped, hojarasca, grava, arena y roca según pesos y pendiente.
const groundFragment=head+carShade+/*glsl*/`
varying vec4 W; // arena, grava, roca, hojarasca
uniform sampler2D sand,sandN,gravel,gravelN,grass,cliff,cliffN,slate,chip;
void main(){
  if(P.y<-.06)discard;
  vec3 n=normalize(N);
  float dist=length(cameraPosition-P);
  vec4 big=texture2D(fields,P.xz*.0071);
  vec4 mid=texture2D(fields,P.xz*.043+.31);
  float jitter=(mid.r-.5)*.9+(big.g-.5)*.5;
  float rock=sat(W.z+smoothstep(.84,.6,n.y+(mid.g-.5)*.2));
  vec2 g1=P.xz*.13,g2=P.xz*.031+.37;
  vec3 green=mix(texture2D(grass,g1).rgb,texture2D(grass,g2).rgb,.42);
  float tuft=dot(green,vec3(.3,.55,.15));
  vec3 lawn=mix(vec3(.105,.165,.045),vec3(.36,.41,.13),sat(tuft*1.7-.2+big.r-.45));
  lawn=mix(lawn,vec3(.46,.39,.2),smoothstep(.62,.9,mid.b+jitter*.3)*.6);
  lawn*=.72+1.05*tuft;
  vec3 leaf=lawn*vec3(.52,.55,.5);
  vec3 col=mix(lawn,leaf,sat(W.w));
  vec3 stones=texture2D(gravel,P.xz*.27).rgb;
  vec3 grit=mix(vec3(.5,.43,.32),vec3(.71,.62,.47),mid.a)*(.45+1.25*dot(stones,vec3(.33)));
  float gravelMix=smoothstep(.25,.75,W.y+jitter*.55*step(.02,W.y));
  col=mix(col,grit,gravelMix);
  vec3 beach=texture2D(sand,P.xz*.19).rgb;
  beach=mix(vec3(.82,.7,.49),vec3(.93,.83,.62),mid.g)*(.45+1.1*dot(beach,vec3(.33)));
  float sandMix=smoothstep(.2,.8,W.x+jitter*.45*step(.02,W.x));
  col=mix(col,beach,sandMix);
  vec3 bend=vec3(0.);
  if(sandMix>.01){vec3 b=texture2D(sandN,P.xz*.19).xyz*2.-1.;bend+=vec3(b.x,0.,-b.y)*.55*sandMix;}
  if(gravelMix>.01){vec3 b=texture2D(gravelN,P.xz*.27).xyz*2.-1.;bend+=vec3(b.x,0.,-b.y)*.8*gravelMix;}
  if(rock>.01){
    vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
    vec3 stone=texture2D(cliff,P.zy*.075).rgb*w.x+texture2D(cliff,P.xz*.075).rgb*w.y+texture2D(cliff,P.xy*.075).rgb*w.z;
    vec3 flint=texture2D(slate,P.xz*.031+P.y*vec2(.05,.07)).rgb;
    float strata=smoothstep(.45,.7,texture2D(fields,vec2(P.y*.093+(big.b-.5)*.25,(P.x+P.z)*.0036)).a);
    vec3 face=mix(vec3(.46,.42,.36),vec3(.69,.6,.47),big.a)*(.3+1.55*dot(stone,vec3(.33)))*(.82+.36*flint.b);
    face*=1.04-.2*strata;
    float moss=smoothstep(.55,.95,n.y+(mid.b-.5)*.5)*(1.-W.z*.6);
    face=mix(face,lawn*.8,moss*.75);
    col=mix(col,face,rock);
    vec3 b=texture2D(cliffN,(w.y>.5?P.xz:(w.x>w.z?P.zy:P.xy))*.075).xyz*2.-1.;
    bend+=vec3(b.x,b.y*.5,b.x)*.7*rock;
  }
  // Arena mojada y rompiente donde la playa toca el agua.
  float surge=.16+.13*sin(clock*1.35+P.x*.055+P.z*.047+big.r*7.);
  float wet=(1.-smoothstep(surge,surge+.55,P.y))*(1.-rock*.5);
  col*=1.-.34*wet;
  float froth=texture2D(chip,P.xz*.31+vec2(clock*.02,0.)).b;
  float foam=(1.-smoothstep(surge-.1,surge+.07,P.y))*smoothstep(.2,.55,froth+.35*(1.-smoothstep(0.,surge,P.y)));
  col=mix(col,vec3(.93,.95,.95),foam*.85);
  n=normalize(n+bend*(1.-smoothstep(40.,140.,dist))*.55);
  float sh=surfaceLight(P,n);
  float nl=max(0.,dot(n,sun));
  col*=ambientLight(n,P)+keyLight*(nl*.86+.08)*sh;
  if(dist<60.)col*=carsShade(P);
  gl_FragColor=vec4(aerial(col,P),1.);
}`

// Estructuras, pianos, barreras, neumáticos y público. uv = (brillo, emisión).
const solidFragment=head+/*glsl*/`
uniform sampler2D concrete,concreteN;
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(cameraPosition-P);
  if(dot(n,v)<0.)n=-n;
  vec3 a=abs(n);
  vec2 at=a.y>.6?P.xz:(a.x>a.z?P.zy:P.xy);
  float lum=dot(texture2D(concrete,at*.41).rgb,vec3(.33));
  float speck=texture2D(fields,at*.37).b;
  vec3 c=C*(.8+.4*lum+(speck-.5)*.12);
  // Relieve fino del hormigón/chapa: rompe el plano perfecto de las cajas.
  vec3 bump=texture2D(concreteN,at*.41).xyz*2.-1.;
  n=normalize(n+vec3(bump.x,bump.y*.4,-bump.x)*.14*(1.-coord.x));
  // Churretones verticales de lluvia y polvo acumulado en caras horizontales.
  float streak=texture2D(fields,vec2((P.x+P.z)*.85,P.y*.045)).g;
  c*=1.-.16*smoothstep(.55,.9,streak)*(1.-a.y);
  c=mix(c,c*vec3(1.06,1.02,.9)+.03,smoothstep(.75,.98,n.y)*smoothstep(.4,.8,speck)*.6);
  // Suciedad de salpicadura: bandas de ruido pegadas a las juntas del suelo
  // se resuelven con las manchas de contacto de la geometría (material skid).
  float sh=surfaceLight(P,n);
  float nl=sat(dot(n,sun));
  c*=ambientLight(n,P)+keyLight*(nl*.86+.08)*sh;
  vec3 r=reflect(-v,n);
  c+=coord.x*(keyLight*pow(sat(dot(r,sun)),24.)*sh+mist*.16*smoothstep(-.1,.6,r.y));
  c+=C*coord.y;
  gl_FragColor=vec4(aerial(c,P),1.);
}`


// Modelos de fondo horneados (pack M01): atlas compartido, color por vértice
// e instancia (librea), brillo por vértice y grano de hormigón CC0 encima
// para que la geometría de vinish.dev no se lea plana (re-material PBR).
const modelFragment=head+/*glsl*/`
uniform sampler2D modelAtlas,concrete;
varying float G;
void main(){
  vec4 ink=texture2D(modelAtlas,coord);
  if(ink.a<.4)discard;
  vec3 n=normalize(N);
  vec3 v=normalize(cameraPosition-P);
  if(dot(n,v)<0.)n=-n;
  vec3 a=abs(n);
  vec2 at=a.y>.6?P.xz:(a.x>a.z?P.zy:P.xy);
  float lum=dot(texture2D(concrete,at*.41).rgb,vec3(.33));
  vec3 c=ink.rgb*C*(.86+.28*lum);
  float streak=texture2D(fields,vec2((P.x+P.z)*.85,P.y*.045)).g;
  c*=1.-.10*smoothstep(.55,.9,streak)*(1.-a.y);
  float sh=surfaceLight(P,n);
  float nl=sat(dot(n,sun));
  c*=ambientLight(n,P)+keyLight*(nl*.86+.08)*sh;
  vec3 r=reflect(-v,n);
  c+=G*(keyLight*pow(sat(dot(r,sun)),28.)*sh+mist*.18*smoothstep(-.1,.6,r.y));
  gl_FragColor=vec4(aerial(c,P),1.);
}`

const signFragment=head+/*glsl*/`
uniform sampler2D atlas;
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(cameraPosition-P);
  if(dot(n,v)<0.)n=-n;
  vec4 ink=texture2D(atlas,coord);
  if(ink.a<.4)discard;
  float sh=surfaceLight(P+n*.05,n);
  vec3 c=ink.rgb*(ambientLight(n,P)*1.05+keyLight*(sat(dot(n,sun))*.62+.2)*sh+.06);
  c+=ink.rgb*C.x;
  gl_FragColor=vec4(aerial(min(c,vec3(1.08)),P),1.);
}`

// Malla de simple torsión: recorte por alfa.
const fenceFragment=head+/*glsl*/`
uniform sampler2D wire;
void main(){
  float a=texture2D(wire,coord).a;
  float dist=length(cameraPosition-P);
  // Lejos la malla se vuelve un velo tenue en vez de parpadear.
  float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  if(dist<38.){if(a<.42)discard;}else if(noise>.13*(1.-smoothstep(120.,320.,dist)))discard;
  vec3 c=C*(bounce*.95+keyLight*.55*surfaceLight(P,normalize(N)));
  gl_FragColor=vec4(aerial(c,P),1.);
}`

// Palmeras y plantas modeladas: hojas con luz a contraluz, tronco con corteza.
const palmFragment=head+/*glsl*/`
uniform sampler2D trunk,trunkN;
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(cameraPosition-P);
  if(dot(n,v)<0.)n=-n;
  vec3 c=C;
  float leaf=step(-.5,coord.y);
  float sh=surfaceLight(P,n*.4+vec3(0.,.6,0.));
  if(leaf>.5){
    float vein=texture2D(fields,vec2(coord.x*.7,coord.y*3.)+P.xz*.05).g;
    c*=.78+.5*vein;
    float back=sat(dot(-n,sun))*.55+sat(dot(-v,sun))*.45;
    c*=bounce*(.75+.25*n.y)+keyLight*(.22+.62*abs(dot(n,sun)))*sh+keyLight*vec3(.8,.95,.3)*back*.42*sh;
  }else{
    vec3 bark=texture2D(trunk,vec2(coord.x,coord.y+40.)).rgb;
    vec3 b=texture2D(trunkN,vec2(coord.x,coord.y+40.)).xyz*2.-1.;
    n=normalize(n+vec3(b.x,b.y*.6,b.x)*.35);
    c*=.35+1.45*bark;
    c*=ambientLight(n,P)+keyLight*(sat(dot(n,sun))+.08)*sh;
  }
  gl_FragColor=vec4(aerial(c,P),1.);
}`

const flagFragment=head+/*glsl*/`
void main(){
  vec3 n=normalize(N);
  if(dot(n,cameraPosition-P)<0.)n=-n;
  float band=step(.34,coord.y)*(1.-step(.66,coord.y));
  vec3 c=mix(C,vec3(.92),band*.9);
  c*=ambientLight(n,P)+keyLight*(abs(dot(n,sun))*.6+.3)*surfaceLight(P,n);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

const flagVertex=/*glsl*/`
attribute vec3 tone;
uniform float clock;
varying vec3 P,N,C;
varying vec2 coord;
void main(){
  vec3 p=position;
  C=tone;coord=uv;
  float wave=sin(uv.x*7.-clock*7.3+position.x*.7)*.14+sin(uv.x*13.-clock*11.)*.05;
  p+=normal*wave*uv.x;
  p.y-=uv.x*uv.x*.14;
  P=(modelMatrix*vec4(p,1.)).xyz;
  N=normalize(mat3(modelMatrix)*(normal+vec3(cos(uv.x*7.-clock*7.3)*.5*uv.x)));
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
}`

export function circuitMaterials(u,maps){
  const uniforms={...u,...maps}
  const make=(fragmentShader,extra={})=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,side:T.FrontSide,...extra})
  const offset=units=>({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:units})
  return {
    // La principal gana a los ramales donde se solapan.
    road:make(roadFragment,offset(-2)),
    branch:make(roadFragment),
    paint:make(paintFragment,offset(-6)),
    // Mezcla solo el color: el alfa del destino marca "fondo" para Optics.
    skid:make(skidFragment,{transparent:true,depthWrite:false,blending:T.CustomBlending,
      blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,...offset(-4)}),
    ground:make(groundFragment,{defines:{WEIGHTS:1}}),
    solid:make(solidFragment,{side:T.DoubleSide}),
    tinted:make(solidFragment,{defines:{TINT:1},side:T.DoubleSide}),
    model:make(modelFragment,{defines:{MODEL:1},side:T.DoubleSide}),
    sign:make(signFragment,{side:T.DoubleSide}),
    fence:make(fenceFragment,{side:T.DoubleSide}),
    palm:make(palmFragment,{defines:{TINT:1,SWAY:1},side:T.DoubleSide}),
    flag:new T.ShaderMaterial({uniforms,vertexShader:flagVertex,fragmentShader:flagFragment,side:T.DoubleSide})
  }
}
