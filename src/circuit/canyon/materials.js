// Materiales del cañón (M02). Usan la misma luz, sombras y niebla que el resto
// del juego (materials.js). Los colores son de pantalla, sin conversión sRGB,
// como las fotos CC0 que los alimentan.
import * as T from 'three'
import {vertex,head,carShade} from '../materials.js'

// Terreno y roca: tierra roja, grava, patio apisonado de la mina y arenisca
// estratificada (bancos por cota, juntas, grietas y barniz del desierto). Con
// WALL son los bancos de bloques de strata.js: la geometría ya dibuja las juntas.
// Su derrubio (Rubble) es tierra y piedra suelta, sin roca.
const groundFragment=head+carShade+/*glsl*/`
#ifdef WALL
  varying float Rubble;
#elif !defined(ROCK)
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
  #ifdef WALL
    vec4 w4=vec4(0.,.62*Rubble,0.,0.);
  #elif defined(ROCK)
    vec4 w4=vec4(0.);
  #else
    vec4 w4=W;
  #endif
  float slope=1.-abs(n.y);
  float soften=smoothstep(22.,110.,dist);
  // Grano y piedrecillas de la foto de laterita, relativos a su color medio.
  vec3 stain=texture2D(sand,P.xz*.36).rgb/max(textureLod(sand,P.xz*.36,12.).rgb,vec3(.05));
  vec3 soil=mix(vec3(.4,.26,.19),vec3(.54,.39,.3),sat(.28+(big.r-.5)*.9));
  soil=mix(soil,vec3(.62,.49,.37),smoothstep(.56,.86,mid.g)*.45);
  soil*=mix(clamp(stain,.45,1.9),vec3(1.),soften*.85);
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
  // Relieve y oclusión de la grava y la tierra, que se apagan con la distancia.
  float closeUp=1.-smoothstep(50.,95.,dist);
  vec4 pebbles=texture2D(gravelN,P.xz*.33),grain=texture2D(sandN,P.xz*.36);
  bend+=vec3(pebbles.x*2.-1.,0.,1.-pebbles.y*2.)*(.45+.55*gravelMix)*closeUp;
  bend+=vec3(grain.x*2.-1.,0.,1.-grain.y*2.)*.5*(1.-gravelMix)*closeUp;
  col*=mix(1.,mix(grain.a,pebbles.a,gravelMix)*2.,.8*closeUp);
  #ifdef WALL
    float rock=1.-step(.5,Rubble);
  #elif defined(ROCK)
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
    vec3 strata=pick<.2?vec3(.46,.22,.15):pick<.46?vec3(.54,.27,.17):pick<.74?vec3(.6,.32,.21):pick<.9?vec3(.64,.39,.27):vec3(.69,.49,.36);
    float layer=fract(P.y*1.1+warp*3.);
    strata*=mix(.9+.2*smoothstep(.3,.7,layer),1.,far);
    #ifdef WALL
      // Las franjas cruzan de un bloque a otro y atan las capas.
      strata=mix(vec3(.58,.31,.205),strata,mix(.8,1.,smoothstep(45.,150.,dist)));
    #endif
    float seam=1.-smoothstep(.02,.09,min(band,1.-band));
    float crack=1.-smoothstep(.012,.085,abs(texture2D(fields,vec2((P.x-P.z)*.11,P.y*.019)).r-.5));
    float varnish=smoothstep(.6,.9,texture2D(fields,vec2((P.x+P.z)*.063,P.y*.0055)+.3).b)*(1.-abs(n.y));
    #ifdef WALL
      // Vetas y juntas pintadas pesan mucho sobre caras ya talladas.
      crack*=.45;varnish*=.5;seam*=.4;
    #endif
    float sl=dot(stone,vec3(.33)),fl=dot(fracture,vec3(.33));
    vec3 face=strata*(.55+.56*sl+.36*fl);
    face*=1.-.3*seam*(1.-.45*far)-.28*crack*(1.-.7*far)-.26*varnish;
    #ifdef WALL
      // Surcos entre lechos: sombra bajo cada labio y canto claro encima.
      float course=fract(P.y*.66+warp*1.9+(fine.g-.5)*.22);
      float groove=smoothstep(.8,.96,course),lip=smoothstep(.16,0.,course);
      float upright=1.-smoothstep(.35,.7,abs(n.y));
      face*=1.-(.34*groove-.13*lip)*upright*(1.-.55*far);
      bend.y+=(lip-groove)*.5*upright*(1.-far);
    #endif
    #ifndef WALL
    // Bloques: juntas verticales desplazadas en cada banco, con chaflán hacia
    // la junta. Las juntas en x cortan las caras que miran en z y viceversa.
    float course=P.y*.27+warp*1.4;
    float row=floor(course);
    vec2 cell=P.xz/4.6+vec2(hash21(vec2(row,3.1)),hash21(vec2(row,9.7)))*13.+(mid.rg-.5)*.6;
    vec2 jf=abs(fract(cell)-.5)*2.;
    vec2 facing=smoothstep(.3,.75,abs(n.zx));
    float bw=(fwidth(cell.x)+fwidth(cell.y))*.5;
    float cf=abs(fract(course)-.5)*2.;
    float joint=max(smoothstep(.9-bw,.99,jf.x)*facing.x,smoothstep(.9-bw,.99,jf.y)*facing.y);
    float shelf=smoothstep(.86-fwidth(course),.99,cf);
    face*=.85+.3*hash21(floor(cell)+row*17.);
    // Cada banco sobresale: sombra debajo de la repisa y canto claro encima.
    face*=1.-(.3*smoothstep(.7,1.,fract(course))-.14*smoothstep(.16,0.,fract(course)))*(1.-.7*far)*max(facing.x,facing.y);
    face*=1.-(.45*joint+.26*shelf)*(1.-.75*far);
    vec2 lean=sign(fract(cell)-.5)*smoothstep(.5,.95,jf)*facing;
    bend+=vec3(lean.x,sign(fract(course)-.5)*smoothstep(.55,.95,cf),lean.y)*.6*rock*(1.-far);
    #endif
    // Polvo y tierra acumulados en las repisas.
    face=mix(face,soil*.95,smoothstep(.7,.95,abs(n.y)+(fine.r-.5)*.3)*.7);
    col=mix(col,face,rock);
    vec4 b1=texture2D(cliffN,faceUV*.29),b2=texture2D(rockFaceN,faceUV);
    vec3 b=mix(b1.xyz,b2.xyz,.5)*2.-1.;
    col*=mix(1.,b1.a+b2.a,.85*rock*(1.-far));
    bend+=vec3(b.x,b.y*.6,b.x)*1.25*rock*(1.-.8*far);
  }
  #ifdef WALL
    // Cantos sueltos y matas secas sobre el derrubio; las matas pintadas solo de
    // lejos, que de cerca están las escaneadas.
    vec2 down=vec2(P.x+P.y*.7,P.z-P.y*.5);
    float speck=texture2D(fields,down*.14).r,scrub=texture2D(fields,down*.083+.29).g;
    vec3 loose=col*(.8+.4*smoothstep(.34,.68,speck));
    loose=mix(loose,vec3(.25,.23,.14),smoothstep(.68,.8,scrub)*.55*smoothstep(30.,90.,dist));
    col=mix(col,loose,step(.5,Rubble));
  #endif
  #if defined(ROCK)||defined(WALL)
    col*=C;
  #endif
  #ifdef WALL
    col*=1.-.34*Occ;
    // Facetas: parte de la normal sale de la cara dibujada, no de la suavizada.
    vec3 facet=safeNorm(cross(dFdx(P),dFdy(P)));
    if(dot(facet,cameraPosition-P)<0.)facet=-facet;
    n=normalize(mix(n,facet,.42));
  #endif
  n=normalize(n+bend*(1.-smoothstep(60.,220.,dist))*.55);
  float sh=surfaceLight(P,n);
  float nl=max(0.,dot(n,sun));
  col*=skyLight(n)+keyLight*(nl*.9+.02)*sh;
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
  float bed=exp(-sq((lane-line)/1.7));
  float wave=texture2D(fields,vec2(lane*.11+.5,d*.017)).r;
  float twin=exp(-sq((abs(lane-line-(wave-.5)*1.3)-.8)/.22));
  float streak=texture2D(fields,vec2(lane*.37,d*.0041)).g;
  #ifndef MINE
    // Del asfalto a la tierra: las ruedas arrastran polvo sobre el asfalto antes
    // del borde, que se deshace en parches y no corta en línea.
    float progress=dirtness;
    float breakup=((shape.g-.5)*.62+(rock.r-.5)*.34+(grit.g-.5)*.26)*step(.001,progress)*step(progress,.999);
    float cover=smoothstep(.43,.63,progress+breakup);
    float trail=exp(-sq((abs(lane-line)-.82)/.5));
    float smear=trail*smoothstep(.02,.5,progress)*(.4+.6*streak)*.75;
    dirtness=sat(cover+smear*(1.-cover));
  #endif
  // ----- asfalto viejo con grietas finas y polvo rojo en los bordes -----
  float grain=clamp((dot(texture2D(asphalt,uv*.23).rgb,vec3(.33))-.12)/.047,-2.2,2.2);
  float mottle=clamp((dot(texture2D(asphalt,uv.yx*vec2(.047,.031)+.37).rgb,vec3(.33))-.12)/.047,-2.,2.);
  vec3 tar=vec3(.275,.268,.268)*(1.+.19*grain+.07*mottle)+fine*.035+large*.05;
  float crack=1.-smoothstep(.003,.012,abs(texture2D(fields,uv*vec2(.13,.041)).r-.5));
  float crack2=1.-smoothstep(.003,.01,abs(texture2D(fields,uv.yx*vec2(.07,.19)+.4).g-.5));
  tar*=1.-.24*max(crack,crack2*.4)*smoothstep(.5,.76,top.g);
  float rubber=bed*(.55+.75*smoothstep(.35,.8,streak))+twin*smoothstep(.46,.78,streak)*.85;
  tar*=1.-.2*sat(rubber);
  float fw=max(.004,fwidth(lane));
  #ifndef MINE
    float x=abs(lane)+(fine+large)*.012;
    float paint=(1.-smoothstep(.085-fw*.6,.085+fw*.6,abs(x-(halfW-.36))))*smoothstep(-.52,-.2,fine+.41*large-top.a*.45);
    tar=mix(tar,vec3(.82,.79,.72)+fine*.2,paint*.85);
    float dust=smoothstep(halfW-2.6,halfW-.2,abs(lane)+large*1.6);
    tar=mix(tar,vec3(.5,.32,.23)+fine*.3,dust*.62*(1.-paint*.6));
  #endif
  // ----- tierra compactada -----
  vec3 stain=texture2D(sand,uv*.36).rgb/max(textureLod(sand,uv*.36,12.).rgb,vec3(.05));
  vec3 soil=mix(vec3(.4,.275,.205),vec3(.54,.4,.3),sat(.28+large*.9))*mix(vec3(1.),clamp(stain,.45,1.9),.75);
  float swing=texture2D(fields,vec2(lane*.07+.5,d*.013)).r-.5;
  float ruts=exp(-sq((lane-line-.82-swing*.9)/.3))+exp(-sq((lane-line+.82-swing*.9)/.3))
    +.65*(exp(-sq((lane-line-3.2+swing*1.6)/.36))+exp(-sq((lane-line+3.1+swing)/.36)));
  soil*=1.-.17*sat(ruts);
  soil=mix(soil,vec3(.37,.235,.165),sat(ruts)*.26);
  float grooves=texture2D(fields,vec2(lane*.93,d*.0057)).b-.5;
  soil*=1.+grooves*.24;
  vec3 st=texture2D(gravel,uv*.45).rgb;
  float sl=dot(st,vec3(.33));
  float loose=smoothstep(.32,.78,abs(lane)/halfW+large*.5)*(1.-sat(ruts)*.7);
  soil=mix(soil,mix(vec3(.3,.19,.13),vec3(.74,.58,.45),sl),(.18+.55*loose)*smoothstep(.4,.62,sl));
  soil=mix(soil,vec3(.67,.5,.37),smoothstep(halfW-1.7,halfW,abs(lane)+large)*.5);
  vec4 sa=texture2D(asphaltN,uv*.23),gn=texture2D(gravelN,uv*.45);
  soil*=mix(1.,gn.a*2.,.8*(.4+.6*loose));
  // Piedrecillas sueltas con su sombra pegada, que se apagan a lo lejos.
  float closeUp=1.-smoothstep(30.,80.,dist);
  float pebble=smoothstep(.76,.86,texture2D(chip,uv*.83).b);
  float pit=smoothstep(.76,.86,texture2D(chip,uv*.83+vec2(.028,.017)).b)*(1.-pebble);
  soil*=1.-.45*pit*loose*closeUp;
  soil=mix(soil,vec3(.74,.6,.48),pebble*(.3+.6*loose)*closeUp);
  vec3 base=mix(tar,soil,dirtness);
  vec2 bump=mix((sa.xy*2.-1.)*1.7,(gn.xy*2.-1.)*1.5,dirtness);
  float near=1.-smoothstep(30.,110.,dist);
  vec3 nr=normalize(norm+vec3(bump.x+(rock.r-.5)*.3,0.,-bump.y+(rock.g-.5)*.3)*.42*near);
  float sh=staticShadow(P+norm*.046+sun*.036);
  float ao=carsShade(P);
  vec3 c=base*(skyLight(norm)+keyLight*(.06+.8*max(0.,dot(nr,sun)))*sh);
  #ifdef MINE
    // Galería: penumbra y charcos de luz ámbar bajo las lámparas.
    float mine=C.z;
    float pool=exp(-sq((fract(d/14.)-.5)*14./4.2));
    vec3 lamps=base*(vec3(.22,.18,.17)+vec3(1.05,.68,.34)*pool*.95);
    c=mix(c,lamps,mine);
    sh=mix(sh,0.,mine);
  #endif
  float rough=mix(clamp(sa.b*.66-.07*sat(rubber),.3,.9),.86,dirtness);
  c+=keyLight*sunSpec(nr,v,rough)*sh*(1.-.7*dirtness);
  float fres=pow(1.-sat(dot(norm,v)),5.);
  c=mix(c,mist*.9,fres*.22*(1.-dirtness*.6));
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
  c*=skyLight(up)+keyLight*(.06+.8*max(0.,dot(up,sun)))*sh;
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

// Marco tangente a partir de las derivadas de pantalla: ni los escaneos ni la
// madera guardan tangentes. `m` es la normal del mapa.
const relieved=/*glsl*/`
vec3 relieved(vec3 n,vec3 m,vec2 uv){
  vec3 dp1=dFdx(P),dp2=dFdy(P);
  vec2 du1=dFdx(uv),du2=dFdy(uv);
  vec3 a=cross(dp2,n),b=cross(n,dp1);
  vec3 t=a*du1.x+b*du2.x,s=a*du1.y+b*du2.y;
  float inv=inversesqrt(max(max(dot(t,t),dot(s,s)),1.e-20));
  return safeNorm(mat3(t*inv,s*inv,n)*m);
}
`

// Escaneos (pared, peñascos, piedra suelta): color y relieve salen del atlas.
const scanFragment=head+carShade+relieved+/*glsl*/`
uniform sampler2D scanColor,scanNormal;
void main(){
  vec3 n=normalize(N);
  if(!gl_FrontFacing)n=-n;
  float dist=length(cameraPosition-P);
  vec3 col=texture2D(scanColor,coord).rgb*C;
  n=relieved(n,texture2D(scanNormal,coord).xyz*2.-1.,coord);
  // Polvo rojo sobre lo que mira arriba.
  col=mix(col,vec3(.55,.35,.23),smoothstep(.55,.95,n.y)*.35);
  float sh=surfaceLight(P,n);
  col*=skyLight(n)+keyLight*(max(0.,dot(n,sun))*.9+.02)*sh;
  if(dist<60.)col*=carsShade(P);
  gl_FragColor=vec4(aerial(col,P),1.);
}`

// Matorral escaneado: hojas recortadas (alfa en el mapa normal), luz que
// envuelve la mata y contraluz.
const foliageFragment=head+/*glsl*/`
uniform sampler2D scanColor,scanNormal;
void main(){
  if(texture2D(scanNormal,coord).a<.34)discard;
  vec3 n=normalize(N);
  vec3 v=normalize(cameraPosition-P);
  vec3 col=texture2D(scanColor,coord).rgb*C*1.2;
  float sh=surfaceLight(P,vec3(0.,1.,0.));
  float wrap=sat(dot(n,sun)*.6+.4),back=sat(dot(-v,sun));
  col*=skyLight(n)+keyLight*(wrap*.8+back*back*.45)*sh;
  gl_FragColor=vec4(aerial(col,P),1.);
}`

// Madera vieja de la bocamina y chapa oxidada: foto en tres planos.
// En la madera, uv.x = 1 en las piezas verticales, para que la veta las siga.
const trimFragment=head+relieved+/*glsl*/`
#ifdef IRON
  uniform sampler2D rust,rustN;
#else
  uniform sampler2D planks,planksN;
#endif
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(cameraPosition-P);
  if(dot(n,v)<0.)n=-n;
  vec3 a=abs(n);
  vec2 at=a.y>.7?P.xz:(a.x>a.z?P.zy:P.xy);
  #ifdef IRON
    at*=.45;
    vec3 base=texture2D(rust,at).rgb*C;
    vec4 relief=texture2D(rustN,at);
  #else
    // Las tablas de la foto van en vertical: en las vigas se tumban.
    if(coord.x<.5&&a.y<=.7)at=at.yx;
    at*=.55;
    vec3 wood=texture2D(planks,at).rgb;
    vec3 base=C*mix(vec3(dot(wood,vec3(.33))),wood,.65)*vec3(1.5,1.22,1.);
    vec4 relief=texture2D(planksN,at);
  #endif
  vec2 lean=relief.xy*2.-1.;
  n=relieved(n,vec3(lean,sqrt(max(.1,1.-dot(lean,lean)))),at);
  base*=mix(1.,relief.a*2.,.6);
  float sh=surfaceLight(P,n);
  vec3 c=base*(skyLight(n)+keyLight*(sat(dot(n,sun))*.88+.04)*sh);
  c+=keyLight*sunSpec(n,v,clamp(relief.b,.35,.9))*sh*.6;
  gl_FragColor=vec4(aerial(c,P),1.);
}`

export function canyonMaterials(u,maps){
  const uniforms={...u,...maps}
  const make=(fragmentShader,extra={})=>new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,side:T.FrontSide,...extra})
  const offset=units=>({polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:units})
  return {
    ground:make(groundFragment,{defines:{WEIGHTS:1},side:T.DoubleSide}),
    rock:make(groundFragment,{defines:{ROCK:1,TINT:1}}),
    wall:make(groundFragment,{defines:{WALL:1},side:T.DoubleSide}),
    // La principal gana al ramal donde se solapan.
    road:make(roadFragment,offset(-2)),
    branch:make(roadFragment),
    mineRoad:make(roadFragment,{defines:{MINE:1}}),
    grate:make(grateFragment,offset(-4)),
    mine:make(mineFragment,{side:T.DoubleSide}),
    glow:make(glowFragment,{side:T.DoubleSide}),
    scan:make(scanFragment,{defines:{TINT:1},side:T.DoubleSide}),
    foliage:make(foliageFragment,{defines:{TINT:1},side:T.DoubleSide}),
    timber:make(trimFragment,{side:T.DoubleSide}),
    iron:make(trimFragment,{defines:{IRON:1},side:T.DoubleSide})
  }
}
