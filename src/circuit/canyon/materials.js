// Materiales del cañón (M02). Usan la misma luz, sombras y niebla que el resto
// del juego (materials.js). Los colores son de pantalla, sin conversión sRGB,
// como las fotos CC0 que los alimentan.
import * as T from 'three'
import {vertex,head,carShade} from '../materials.js'

// Terreno y roca: tierra roja, grava, patio apisonado de la mina y arenisca
// estratificada (bancos por cota, juntas, grietas y barniz del desierto).
const groundFragment=head+carShade+/*glsl*/`
#ifndef ROCK
  varying vec4 W; // patio, grava, oscuro, —
#endif
uniform sampler2D sand,sandN,gravel,gravelN,cliff,cliffN,rockFace,rockFaceN;
void main(){
  vec3 n=normalize(N);
  if(dot(n,cameraPosition-P)<0.)n=-n;
  float dist=length(cameraPosition-P);
  vec4 big=texture2D(fields,P.xz*.0047);
  vec4 mid=texture2D(fields,P.xz*.031+.31);
  vec4 fine=texture2D(fields,P.xz*.21+.67);
  #ifdef ROCK
    vec4 w4=vec4(0.);
  #else
    vec4 w4=W;
  #endif
  float slope=1.-abs(n.y);
  float soften=smoothstep(22.,110.,dist);
  vec3 earth=mix(texture2D(sand,P.xz*.19).rgb,textureLod(sand,P.xz*.19,12.).rgb,soften);
  float lum=dot(earth,vec3(.33));
  vec3 soil=mix(vec3(.43,.235,.155),vec3(.6,.39,.27),sat(lum*1.5-.25+(big.r-.5)*.9));
  soil=mix(soil,vec3(.62,.46,.33),smoothstep(.56,.86,mid.g)*.45);
  soil*=mix(.84+.32*fine.g,1.,soften*.7);
  // Vetas anchas de tierra clara y manchas de matorral quemado.
  soil=mix(soil,vec3(.66,.47,.32),smoothstep(.55,.8,texture2D(fields,P.xz*.0113+.57).r)*.5);
  soil=mix(soil,vec3(.34,.24,.16),smoothstep(.6,.82,texture2D(fields,P.xz*.0205+.13).b)*.45*soften);
  vec3 stones=mix(texture2D(gravel,P.xz*.33).rgb,textureLod(gravel,P.xz*.33,12.).rgb,soften);
  float gl=dot(stones,vec3(.33));
  vec3 grit=mix(vec3(.27,.14,.095),vec3(.62,.43,.32),sat(gl*1.7-.25+(mid.a-.5)*.5));
  float gravelMix=smoothstep(.3,.72,w4.y+(mid.r-.5)*.7+slope*.5);
  vec3 col=mix(soil,grit,gravelMix);
  float tracks=smoothstep(.6,.9,texture2D(fields,vec2(P.x*.05+P.z*.004,P.z*.004)).g);
  col=mix(col,col*vec3(.82,.79,.78)*(1.-.18*tracks),w4.x);
  col*=1.-.4*w4.z;
  vec3 bend=vec3(0.);
  if(dist<90.){
    vec3 b=texture2D(gravelN,P.xz*.33).xyz*2.-1.;
    bend+=vec3(b.x,0.,-b.y)*(.35+.45*gravelMix)*(1.-smoothstep(50.,90.,dist));
    vec3 s=texture2D(sandN,P.xz*.19).xyz*2.-1.;
    bend+=vec3(s.x,0.,-s.y)*.35*(1.-gravelMix);
  }
  #ifdef ROCK
    float rock=1.;
  #else
    float rock=smoothstep(.16,.38,slope+(mid.r-.5)*.2)*(1.-w4.x);
  #endif
  if(rock>.01){
    vec3 w=pow(abs(n),vec3(4.));w/=w.x+w.y+w.z;
    // Dos escalas giradas rompen la repetición de la foto en los paredones.
    vec3 stone=texture2D(cliff,P.zy*.055).rgb*w.x+texture2D(cliff,P.xz*.055).rgb*w.y+texture2D(cliff,P.xy*.055).rgb*w.z;
    vec3 wide=texture2D(cliff,P.yz*.0163+.37).rgb*w.x+texture2D(cliff,P.zx*.0163+.61).rgb*w.y+texture2D(cliff,P.yx*.0163+.19).rgb*w.z;
    float far=smoothstep(28.,120.,dist);
    stone=mix(stone,wide,.3+.55*far);
    vec2 faceUV=(w.y>.5?P.xz:(w.x>w.z?P.zy:P.xy))*.19;
    // De lejos el detalle fino se vuelve su color medio: sin trama.
    vec3 fracture=mix(texture2D(rockFace,faceUV).rgb,textureLod(rockFace,faceUV,12.).rgb,far);
    float warp=(big.g-.5)*1.5+(mid.b-.5)*.4;
    float bed=P.y*.16+warp;
    float id=floor(bed),band=fract(bed);
    float pick=hash21(vec2(id,7.3));
    vec3 strata=pick<.2?vec3(.42,.2,.14):pick<.46?vec3(.54,.27,.17):pick<.74?vec3(.62,.34,.22):pick<.9?vec3(.68,.45,.32):vec3(.75,.57,.43);
    float layer=fract(P.y*1.1+warp*3.);
    strata*=mix(.9+.2*smoothstep(.3,.7,layer),1.,far);
    float seam=1.-smoothstep(.02,.09,min(band,1.-band));
    float crack=1.-smoothstep(.012,.085,abs(texture2D(fields,vec2((P.x-P.z)*.11,P.y*.019)).r-.5));
    float varnish=smoothstep(.6,.9,texture2D(fields,vec2((P.x+P.z)*.063,P.y*.0055)+.3).b)*(1.-abs(n.y));
    float sl=dot(stone,vec3(.33)),fl=dot(fracture,vec3(.33));
    vec3 face=strata*(.55+.56*sl+.36*fl);
    face*=1.-.3*seam*(1.-.45*far)-.28*crack*(1.-.7*far)-.26*varnish;
    // Polvo y tierra acumulados en las repisas.
    face=mix(face,soil*.95,smoothstep(.7,.95,abs(n.y)+(fine.r-.5)*.3)*.7);
    col=mix(col,face,rock);
    vec3 b=mix(texture2D(cliffN,faceUV*.29).xyz,texture2D(rockFaceN,faceUV).xyz,.5)*2.-1.;
    bend+=vec3(b.x,b.y*.6,b.x)*.85*rock*(1.-.8*far);
  }
  #ifdef ROCK
    col*=C;
  #endif
  n=normalize(n+bend*(1.-smoothstep(60.,220.,dist))*.55);
  float sh=surfaceLight(P,n);
  float nl=max(0.,dot(n,sun));
  col*=ambientLight(n,P)*vec3(1.03,.98,.95)+keyLight*(nl*.78+.06)*sh;
  if(dist<60.)col*=carsShade(P);
  gl_FragColor=vec4(aerial(col,P),1.);
}`

// Calzada: asfalto agrietado y polvoriento que pasa a tierra compactada con
// rodadas. tone = (medio ancho, trazada, cuánta tierra | oscuridad de galería).
const roadFragment=head+carShade+/*glsl*/`
uniform sampler2D chip,weather,asphalt,asphaltN,gravel,gravelN,sand;
void main(){
  float lane=coord.x,d=coord.y;
  float halfW=C.x,line=C.y;
  #ifdef MINE
    float dirtness=0.;
  #else
    float dirtness=C.z;
  #endif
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
  dirtness=smoothstep(.2,.8,dirtness+((shape.g-.5)*.7+(rock.r-.5)*.25)*step(.001,dirtness)*step(dirtness,.999));
  float bed=exp(-sq((lane-line)/1.7));
  float wave=texture2D(fields,vec2(lane*.11+.5,d*.017)).r;
  float twin=exp(-sq((abs(lane-line-(wave-.5)*1.3)-.8)/.22));
  float streak=texture2D(fields,vec2(lane*.37,d*.0041)).g;
  // ----- asfalto viejo con grietas y polvo rojo en los bordes -----
  vec3 photo=texture2D(asphalt,uv*.19).rgb;
  vec3 broad=texture2D(asphalt,uv.yx*vec2(.047,.031)+.37).rgb;
  float lum=dot(mix(photo,broad,.45),vec3(.33));
  vec3 tar=vec3(.318,.305,.297)*(.68+.64*lum)+fine*.2+large*.1;
  float crack=1.-smoothstep(.005,.022,abs(texture2D(fields,uv*vec2(.13,.041)).r-.5));
  float crack2=1.-smoothstep(.004,.017,abs(texture2D(fields,uv.yx*vec2(.07,.19)+.4).g-.5));
  tar*=1.-.3*max(crack,crack2*.7)*smoothstep(.42,.72,top.g);
  float rubber=bed*(.55+.75*smoothstep(.35,.8,streak))+twin*smoothstep(.46,.78,streak)*.85;
  tar*=1.-.2*sat(rubber);
  float fw=max(.004,fwidth(lane));
  #ifndef MINE
    float x=abs(lane)+(fine+large)*.012;
    float paint=(1.-smoothstep(.085-fw*.6,.085+fw*.6,abs(x-(halfW-.36))))*smoothstep(-.52,-.2,fine+.41*large-top.a*.45);
    tar=mix(tar,vec3(.82,.79,.72)+fine*.2,paint*.85);
    float dust=smoothstep(halfW-2.6,halfW-.2,abs(lane)+large*1.6);
    tar=mix(tar,vec3(.52,.32,.22)+fine*.3,dust*.72*(1.-paint*.6));
  #endif
  // ----- tierra compactada -----
  vec3 earth=texture2D(sand,uv*.16).rgb;
  float el=dot(earth,vec3(.33));
  vec3 soil=mix(vec3(.45,.225,.14),vec3(.62,.37,.235),sat(el*1.5-.25+large*.9));
  float swing=texture2D(fields,vec2(lane*.07+.5,d*.013)).r-.5;
  float ruts=exp(-sq((lane-line-.82-swing*.9)/.3))+exp(-sq((lane-line+.82-swing*.9)/.3))
    +.65*(exp(-sq((lane-line-3.2+swing*1.6)/.36))+exp(-sq((lane-line+3.1+swing)/.36)));
  soil*=1.-.17*sat(ruts);
  soil=mix(soil,vec3(.36,.19,.12),sat(ruts)*.24);
  float grooves=texture2D(fields,vec2(lane*.93,d*.0057)).b-.5;
  soil*=1.+grooves*.24;
  vec3 st=texture2D(gravel,uv*.45).rgb;
  float sl=dot(st,vec3(.33));
  float loose=smoothstep(.32,.78,abs(lane)/halfW+large*.5)*(1.-sat(ruts)*.7);
  soil=mix(soil,mix(vec3(.27,.13,.085),vec3(.74,.52,.38),sl),(.18+.55*loose)*smoothstep(.4,.62,sl));
  soil=mix(soil,vec3(.68,.47,.32),smoothstep(halfW-1.7,halfW,abs(lane)+large)*.5);
  vec3 base=mix(tar,soil,dirtness);
  vec3 bumpA=texture2D(asphaltN,uv*.19).xyz*2.-1.;
  vec3 bumpG=texture2D(gravelN,uv*.45).xyz*2.-1.;
  vec3 bump=mix(bumpA,bumpG*1.5,dirtness);
  vec3 nr=normalize(norm+vec3(bump.x+(rock.r-.5)*.4,0.,-bump.y+(rock.g-.5)*.4)*.2);
  float sh=staticShadow(P+norm*.046+sun*.036);
  float ao=carsShade(P);
  vec3 amb=bounce*(.847+.306*norm.y);
  vec3 sunColor=keyLight*(.3+.45*max(0.,dot(nr,sun)));
  vec3 c=base*(amb+sunColor*sh*sh);
  #ifdef MINE
    // Galería: penumbra y charcos de luz ámbar bajo las lámparas.
    float mine=C.z;
    float pool=exp(-sq((fract(d/14.)-.5)*14./4.2));
    vec3 lamps=base*(vec3(.22,.18,.17)+vec3(1.05,.68,.34)*pool*.95);
    c=mix(c,lamps,mine);
    sh=mix(sh,0.,mine);
  #endif
  float fres=pow(1.-sat(dot(norm,v)),3.2);
  vec3 halfWay=normalize(v+sun);
  float nH=sat(dot(nr,halfWay));
  c+=keyLight*(.07*pow(nH,53.)+.12*pow(nH,16.)*sat(rubber))*sh*(1.-dirtness);
  c=mix(c,mist*.92,fres*.13*(1.-dirtness*.6));
  c=c*ao+tailGlow(P);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

// Rejilla de acero del puente: barrotes oxidados sobre un hueco oscuro.
const grateFragment=head+carShade+/*glsl*/`
void main(){
  float lane=coord.x,d=coord.y;
  vec2 g=vec2(lane*5.4,d*5.4);
  vec2 f=abs(fract(g)-.5);
  float soft=sat(fwidth(g.x)*1.6+fwidth(g.y)*.35);
  float bar=smoothstep(.3,.36,max(f.x,f.y));
  bar=mix(bar,.56,soft);
  float frame=max(smoothstep(.465,.48,abs(fract(d/2.9)-.5)),smoothstep(.47,.485,abs(fract(lane/3.4+.5)-.5)));
  float rust=texture2D(fields,P.xz*.47).b;
  vec3 metal=mix(vec3(.25,.18,.15),vec3(.47,.3,.19),smoothstep(.35,.7,rust));
  vec3 c=mix(vec3(.06,.045,.04),metal,max(bar,frame));
  c=mix(c,vec3(.5,.31,.21),smoothstep(.55,.8,texture2D(fields,P.xz*.09).r)*.3);
  float sh=staticShadow(P+vec3(0.,.05,0.)+sun*.036);
  vec3 up=vec3(0.,1.,0.);
  c*=bounce*(.847+.306)+keyLight*(.3+.45*max(0.,dot(up,sun)))*sh*sh;
  vec3 v=normalize(cameraPosition-P);
  c+=keyLight*.22*pow(sat(dot(up,normalize(v+sun))),34.)*max(bar,frame)*sh;
  gl_FragColor=vec4(aerial(c*carsShade(P)+tailGlow(P),P),1.);
}`

// Galería y bocamina: roca y madera en penumbra. uv.x = luz de lámpara
// horneada por vértice, uv.y = emisión.
const mineFragment=head+/*glsl*/`
uniform sampler2D cliff,rockFace;
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(cameraPosition-P);
  if(dot(n,v)<0.)n=-n;
  vec3 a=abs(n);
  vec2 at=a.y>.6?P.xz:(a.x>a.z?P.zy:P.xy);
  float grain=dot(texture2D(rockFace,at*.23).rgb,vec3(.33));
  float crack=dot(texture2D(cliff,at*.071).rgb,vec3(.33));
  vec3 base=C*(.5+.72*grain+.42*crack);
  vec3 c=base*(vec3(.17,.135,.125)*(1.+.25*n.y)+vec3(1.,.64,.29)*coord.x*1.3)+C*coord.y*2.1;
  gl_FragColor=vec4(aerial(c,P),1.);
}`

// Potenciadores flotantes: color propio que late. tone = color.
const glowFragment=head+/*glsl*/`
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(cameraPosition-P);
  float rim=pow(1.-abs(dot(n,v)),2.);
  float beat=.5+.5*sin(clock*4.6+P.x*.3);
  vec3 c=C*(.82+.24*beat+rim*.9);
  gl_FragColor=vec4(c,1.);
}`

export function canyonMaterials(u,maps){
  const uniforms={...u,...maps}
  const make=(fragmentShader,extra={})=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,side:T.FrontSide,...extra})
  const offset=units=>({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:units})
  return {
    ground:make(groundFragment,{defines:{WEIGHTS:1},side:T.DoubleSide}),
    rock:make(groundFragment,{defines:{ROCK:1,TINT:1}}),
    // La principal gana al ramal donde se solapan.
    road:make(roadFragment,offset(-2)),
    branch:make(roadFragment),
    mineRoad:make(roadFragment,{defines:{MINE:1}}),
    grate:make(grateFragment,offset(-4)),
    mine:make(mineFragment,{side:T.DoubleSide}),
    glow:make(glowFragment,{side:T.DoubleSide})
  }
}
