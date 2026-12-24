// Materiales del circuito. Comparten con STRADA la luz (LightRig), las sombras
// del sol (SunCache), la niebla y las texturas de grano, así que el decorado y
// los autos se iluminan igual. Escriben color de pantalla y alfa 1 (fondo, para
// el TAA y el desenfoque de movimiento de Optics).
import * as T from 'three'
import {common} from '../light.js'

// Vértice común. `tone` es el color (o datos del material); en instancias,
// `tint` marca qué vértices toman el color de la instancia.
export const vertex=/*glsl*/`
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
#ifdef WALL
  // Derrubio (1) o roca (0) en los bancos del cañón.
  attribute float rubble;
  varying float Rubble;
#endif
// Oclusión horneada al armar el mundo (0 despejado). Las piezas sin el
// atributo, como las instanciadas, reciben 0.
attribute float occ;
varying vec3 P,N,C;
varying vec2 coord;
varying float Occ;
void main(){
  vec3 p=position,n=normal;
  C=tone;Occ=occ;
  #ifdef ROCK
    // Los bloques sueltos se oscurecen donde se apoyan.
    Occ=max(occ,clamp((.05-position.y)*.55,0.,.5));
  #endif
  #ifdef MODEL
    G=gloss;
  #endif
  #ifdef WALL
    Rubble=rubble;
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

export const head=common+/*glsl*/`
varying vec3 P,N,C;
varying vec2 coord;
varying float Occ;
uniform vec3 skyTop,skyEdge,earthBounce;
// Luz del cielo según la orientación: cielo arriba, horizonte en las caras
// verticales y rebote del suelo abajo. La oclusión horneada la apaga.
vec3 skyLight(vec3 n){
  vec3 c=n.y>=0.?mix(skyEdge,skyTop,n.y):mix(skyEdge,earthBounce,-n.y);
  return c*mix(1.,.452,under)*(1.-.5*Occ);
}
// Brillo del sol según la rugosidad (GGX): en ángulo rasante el asfalto, la
// pintura y la piedra devuelven el sol, como en la realidad.
float sunSpec(vec3 n,vec3 v,float rough){
  vec3 h=safeNorm(v+sun);
  float nl=sat(dot(n,sun)),nv=sat(dot(n,v))+1.e-3,nh=sat(dot(n,h)),vh=sat(dot(v,h));
  float a2=sq(rough*rough);
  float d=nh*nh*(a2-1.)+1.;
  float vis=.5/(nl*sqrt(nv*nv*(1.-a2)+a2)+nv*sqrt(nl*nl*(1.-a2)+a2)+1.e-4);
  return min(3.,a2/(3.14159*d*d)*vis*(.04+.96*pow(1.-vh,5.))*nl);
}
`

// Sombra de contacto de los autos sobre el piso (misma idea que la carretera
// de STRADA): una mancha bajo cada carrocería, desplazada según el sol.
export const carShade=/*glsl*/`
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
  // Árido fotográfico: la foto es oscura y pareja (media .12 ± .047), así que
  // se usa su desviación, a dos escalas para que no se note la repetición. Del
  // ruido queda lo justo: antes tapaba el grano y la pista se veía manchada.
  float grain=clamp((dot(texture2D(asphalt,uv*.23).rgb,vec3(.33))-.12)/.047,-2.2,2.2);
  float mottle=clamp((dot(texture2D(asphalt,uv.yx*vec2(.047,.031)+.37).rgb,vec3(.33))-.12)/.047,-2.,2.);
  vec3 base=vec3(.285,.28,.278)*(1.+.14*grain+.055*mottle)+fine*.035+large*.045;
  // Boxes: losa de hormigón clara.
  if(kind>1.5)base=vec3(.5,.485,.45)*(1.+.07*grain)+fine*.08+large*.05;
  if(kind>2.5)base=vec3(.37,.355,.33)*(1.+.12*grain)+fine*.1+large*.09;
  // Goma depositada en la trazada y huellas paralelas de frenadas viejas.
  float streak=texture2D(fields,vec2(lane*.37,d*.0041)).g;
  float wave=texture2D(fields,vec2(lane*.11+.5,d*.017)).r;
  float bed=exp(-sq((lane-line)/1.7))*(kind<.5?1.:kind<2.5?.45:0.);
  float twin=exp(-sq((abs(lane-line-(wave-.5)*1.3)-.78)/.21));
  float rubber=bed*(.55+.75*smoothstep(.35,.8,streak))+twin*smoothstep(.46,.78,streak)*.85*(kind<1.5?1.:0.);
  base*=1.-.24*sat(rubber);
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
  vec4 surf=texture2D(asphaltN,uv*.23);
  vec2 bump=surf.xy*2.-1.;
  float near=1.-smoothstep(30.,110.,dist);
  vec3 nr=normalize(norm+vec3(bump.x*1.7+(rock.r-.5)*.3,0.,-bump.y*1.7+(rock.g-.5)*.3)*.42*near);
  float sh=staticShadow(P+norm*.046+sun*.036);
  float carAO=carsShade(P);
  vec3 c=base*(skyLight(norm)+keyLight*(.06+.8*max(0.,dot(nr,sun)))*sh);
  float rough=clamp(surf.b*.66-.07*sat(rubber),.3,.9);
  c+=keyLight*sunSpec(nr,v,rough)*sh;
  float quartz=smoothstep(.62,.9,rock.b+.2*grit.b);
  c+=keyLight*.09*pow(sat(dot(nr,safeNorm(v+sun))),90.)*quartz*sh*near;
  // Reflejo del cielo en ángulo rasante.
  float fres=pow(1.-sat(dot(norm,v)),5.);
  c=mix(c,mist*.9,fres*(.24+.22*sat(rubber)));
  c=c*carAO+tailGlow(P);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

// Pintura vial: termoplástico gastado sobre el asfalto. tone = color.
const paintFragment=head+carShade+/*glsl*/`
uniform sampler2D chip,weather;
void main(){
  vec3 n=normalize(N);
  vec4 grain=texture2D(chip,P.xz*.6);
  vec4 wear=texture2D(weather,P.xz*.13);
  float keep=smoothstep(.2,.56,grain.b+wear.r*.35-wear.a*.3);
  if(keep<.35)discard;
  vec3 c=C*(.66+(grain.b-.5)*.4+(wear.g-.5)*.14);
  c=mix(vec3(.3,.295,.29),c,.25+.6*keep);
  float sh=staticShadow(P+n*.05+sun*.04);
  c*=skyLight(n)+keyLight*(.06+.8*max(0.,dot(n,sun)))*sh;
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
// Paleta costera de las referencias de Jose: verdes profundos con parches
// secos y tierra, arena cálida con grano y caliza gris-marrón estratificada.
const groundFragment=head+carShade+/*glsl*/`
varying vec4 W; // arena, grava, roca, hojarasca
// OJO samplers: common ya aporta 3 (shadeDepth, shadeLast, fields) y el
// mínimo WebGL2 de unidades de textura en fragmento es 16. Con slate+chip
// eran 17: SwiftShader lo enlazaba, la GPU de Jose no, y el suelo salía
// blanco/translúcido. Quedan 12 propios + 3 = 15 (tests/shader-samplers).
uniform sampler2D sand,sandN,shore,shoreN,gravel,gravelN,grass,grassN,cliff,cliffN,rockFace,rockFaceN;
void main(){
  if(P.y<-.06)discard;
  vec3 n=normalize(N);
  vec3 view=normalize(cameraPosition-P);
  float dist=length(cameraPosition-P);
  vec4 big=texture2D(fields,P.xz*.0063);
  vec4 patchField=texture2D(fields,P.xz*.013+.17);
  vec4 mid=texture2D(fields,P.xz*.037+.31);
  vec4 fine=texture2D(fields,P.xz*.19+.67);
  float jitter=(mid.r-.5)*.9+(big.g-.5)*.5;
  // Ladera abierta: la pendiente y la cara al sol secan el césped y dejan
  // aflorar roca/tierra en manchas legibles desde altura, no solo de cerca.
  float vergeKind=C.x,across=C.y;
  float slope=1.-n.y;
  vec2 aspect=n.xz/max(.001,length(n.xz));
  float sunFace=.5+.5*dot(aspect,normalize(sun.xz));
  float open=1.-sat(W.w);
  float outcrop=smoothstep(.52,.84,patchField.b*.58+mid.a*.42)*smoothstep(.1,.36,slope)*(.4+.6*open);
  float rock=sat(W.z+smoothstep(.86,.58,n.y+(mid.g-.5)*.24)+outcrop*.74);
  // Césped en tres escalas: mata fina, mancha de pradera y ladera. La
  // textura CC0 aporta grano; el color sale de una rampa verde profunda,
  // no del verde lima que salía al multiplicar solo su luminancia.
  vec3 turfFine=texture2D(grass,P.xz*.46).rgb;
  vec3 turfMid=texture2D(grass,P.xz*.085+.37).rgb;
  float tuft=dot(turfFine,vec3(.3,.55,.15));
  // Oclusión y relieve de cada material, que se apagan con la distancia.
  float closeUp=1.-smoothstep(55.,95.,dist);
  vec4 turf=texture2D(grassN,P.xz*.46);
  float meadow=dot(turfMid,vec3(.3,.55,.15));
  float hillside=big.a;
  float vigour=sat(.18+tuft*.72+meadow*.48+hillside*.34+(big.r-.5)*.42+(mid.a-.5)*.3
    +(patchField.r-.5)*.34-(sunFace-.5)*.16-slope*.22);
  vec3 lawn=mix(vec3(.05,.092,.03),vec3(.135,.205,.06),vigour);
  lawn=mix(lawn,vec3(.235,.285,.09),smoothstep(.58,.92,vigour+(fine.g-.5)*.24)*.55);
  // Parches secos a dos escalas: manchas de ladera de decenas de metros y
  // mata amarillenta chica. La cara soleada y el talud secan antes.
  // Escala macro primero (patchField/big: decenas de metros, legible desde
  // la cámara de persecución), detalle fino después.
  float dryField=patchField.g*.52+big.b*.34+mid.b*.2+(fine.b-.5)*.14+(sunFace-.5)*.16+slope*.52+open*.12;
  float dry=smoothstep(.4,.74,dryField);
  lawn=mix(lawn,vec3(.36,.305,.135),dry*.66);
  lawn=mix(lawn,vec3(.45,.385,.2),smoothstep(.68,.92,dryField+(fine.g-.5)*.16)*.5);
  // Tierra asomando y cárcavas: ruido estirado en una dirección, reforzado
  // por pendiente, para que la ladera no sea una alfombra continua.
  float gully=texture2D(fields,vec2((P.x+P.z)*.026,(P.x-P.z)*.007)+.43).a;
  float soil=smoothstep(.5,.84,fine.a*.36+mid.r*.3+gully*.34+slope*.55)*(.4+.6*open);
  lawn=mix(lawn,vec3(.27,.19,.1),soil*.6);
  lawn*=1.-.13*smoothstep(.62,.92,gully)*smoothstep(.12,.4,slope);
  lawn*=.62+.78*tuft+.38*fine.g+.18*fine.r;
  lawn*=mix(1.,turf.a*2.,.8*closeUp);
  // Hojarasca bajo selva: oliva oscuro y marrón, nunca verde plano.
  vec3 leaf=mix(vec3(.055,.075,.028),vec3(.16,.145,.055),sat(meadow*1.25+(fine.r-.5)*.4));
  leaf=mix(leaf,vec3(.23,.16,.075),smoothstep(.62,.9,fine.b)*.45);
  if(vergeKind>1.5){
    // Borde gastado irregular: tierra e hierba pisada junto al piano y al
    // pie del guardarraíl, roto por parche; nunca línea limpia pista-césped.
    float wornEdge=smoothstep(.3,.03,across+(mid.r-.5)*.14);
    float wornWall=smoothstep(.78,1.,across+(mid.g-.5)*.1);
    lawn=mix(lawn,vec3(.34,.26,.15),wornEdge*smoothstep(.32,.72,patchField.a*.55+mid.a*.45)*.48);
    lawn=mix(lawn,vec3(.3,.24,.12),wornWall*smoothstep(.38,.78,mid.b*.55+fine.g*.45)*.55);
    lawn=mix(lawn,vec3(.42,.36,.18),max(wornEdge,wornWall)*smoothstep(.55,.9,fine.b)*.4);
  }
  vec3 col=mix(lawn,leaf,sat(W.w));
  vec3 bend=vec3(0.);
  bend+=vec3(turf.x*2.-1.,0.,1.-turf.y*2.)*.42*(1.-rock)*closeUp;
  // Grava/tierra de escapatoria: cálida, con piedras, surcos y hierba seca
  // colonizando los bordes en vez de una alfombra crema uniforme. En los
  // arcenes tone=(tipo, posición a través, parche) y coord=(lateral, s):
  // eso orienta rastrillado y rodadas con la curva, como en la referencia.
  vec4 worked=texture2D(fields,P.xz*.045+.73);
  vec3 stones=texture2D(gravel,P.xz*.34).rgb;
  vec3 stonesFar=texture2D(gravel,P.xz*.075+.41).rgb;
  float stoneLum=dot(stones,vec3(.33))*.55+dot(stonesFar,vec3(.33))*.25+mid.a*.2;
  vec3 grit=mix(vec3(.27,.23,.17),vec3(.5,.43,.32),sat(stoneLum*1.5-.14+(patchField.a-.5)*.42+(mid.a-.5)*.3));
  grit=mix(grit,stones*vec3(1.02,.96,.86),.3);
  grit=mix(grit,vec3(.4,.32,.22),smoothstep(.52,.86,patchField.r*.55+worked.r*.45)*.5);
  grit=mix(grit,vec3(.55,.48,.36),smoothstep(.55,.88,patchField.g*.55+worked.g*.45)*.42);
  float tracks=smoothstep(.58,.86,texture2D(fields,vec2(P.x*.018+P.z*.11,P.z*.018-P.x*.11)).g);
  float crossTracks=smoothstep(.62,.9,texture2D(fields,vec2(P.x*.09-P.z*.02,P.z*.09+P.x*.02)+.57).b);
  grit*=1.-.16*tracks-.12*crossTracks;
  if(vergeKind>.5){
    float wobble=(texture2D(fields,vec2(coord.y*.008,vergeKind*.37)).r-.5)*1.7;
    float rake=.5+.5*sin((coord.x+wobble*.35)*2.7+patchField.b*3.);
    grit*= .9+.19*rake;
    float rutA=exp(-sq((across-.3-wobble*.025)/.075));
    float rutB=exp(-sq((across-.62+wobble*.02)/.075));
    float rutFade=smoothstep(.05,.2,across)*(1.-smoothstep(.86,.98,across));
    grit*=1.-.42*max(rutA,rutB)*rutFade*(.6+.4*mid.g);
    grit=mix(grit,vec3(.3,.24,.16),smoothstep(.18,.02,across)*.42); // humedad/polvo junto a pista
    grit=mix(grit,vec3(.27,.22,.15),smoothstep(.82,1.,across)*.36); // pie de neumáticos/muro
    grit=mix(grit,vec3(.34,.3,.13),smoothstep(.7,.95,fine.g*.55+mid.b*.45)*smoothstep(.68,1.,across)*.5);
  }
  grit=mix(grit,vec3(.3,.27,.11),smoothstep(.68,.94,fine.g*.6+mid.b*.4)*.34);
  float gravelMix=smoothstep(.18,.78,W.y+jitter*.5*step(.02,W.y));
  col=mix(col,grit,gravelMix);
  // Arena: grano fino y ondulación, tono cálido; junto a roca/agua entra
  // la textura CC0 de orilla con guijarros para coser la transición.
  vec3 beachTex=texture2D(sand,P.xz*.31).rgb;
  vec3 beachFar=texture2D(sand,P.xz*.068+.29).rgb;
  float beachLum=dot(beachTex,vec3(.33))*.58+dot(beachFar,vec3(.33))*.24+mid.g*.18;
  vec3 beach=mix(vec3(.44,.37,.26),vec3(.7,.6,.43),sat(beachLum*1.55-.18+(patchField.a-.5)*.4+(mid.g-.5)*.26));
  beach=mix(beach,beachTex*vec3(1.16,1.06,.92),.26);
  beach=mix(beach,vec3(.39,.31,.21),smoothstep(.52,.88,patchField.r*.55+worked.r*.45)*.46); // tierra mezclada
  beach=mix(beach,vec3(.36,.33,.15),smoothstep(.6,.92,fine.g*.4+patchField.g*.3+worked.g*.3)*.38); // hierba seca
  float shoreMix=sat(rock*.75+(1.-smoothstep(.4,3.4,P.y))*.65);
  vec3 shoreTex=texture2D(shore,P.xz*.16).rgb;
  beach=mix(beach,shoreTex*vec3(1.05,1.,.9),shoreMix*.52);
  beach*= .88+.24*fine.b;
  if(vergeKind>.5){
    float wobble=(texture2D(fields,vec2(coord.y*.009,vergeKind*.41)).g-.5)*1.5;
    float rake=.5+.5*sin((coord.x+wobble*.3)*3.1+patchField.a*4.);
    beach*= .93+.13*rake;
    float rut=exp(-sq((across-.42-wobble*.02)/.07));
    beach*=1.-.26*rut*(.5+.5*mid.r);
    beach=mix(beach,vec3(.34,.28,.19),smoothstep(.16,.02,across)*.38);
    beach=mix(beach,vec3(.3,.26,.17),smoothstep(.84,1.,across)*.3);
  }
  float sandMix=smoothstep(.16,.8,W.x+jitter*.42*step(.02,W.x));
  if(vergeKind>.5&&vergeKind<1.5)sandMix*=.45; // la grava manda en la escapatoria
  col=mix(col,beach,sandMix);
  if(sandMix>.01){
    vec4 b=texture2D(sandN,P.xz*.31),w=texture2D(shoreN,P.xz*.16),m=mix(b,w,shoreMix);
    bend+=vec3(m.x*2.-1.,0.,1.-m.y*2.)*.7*sandMix;
    col*=mix(1.,m.a*2.,.75*sandMix*closeUp);
  }
  if(gravelMix>.01){
    vec4 b=texture2D(gravelN,P.xz*.34);
    bend+=vec3(b.x*2.-1.,0.,1.-b.y*2.)*gravelMix;
    col*=mix(1.,b.a*2.,.85*gravelMix*closeUp);
  }
  if(rock>.01){
    // Caliza triplanar con dos fotos CC0: cliff_side para bancos grandes y
    // rock_face para fractura fina. Estratos por cota deformados por ruido,
    // grietas oscuras, musgo en repisas y humedad al pie.
    vec3 w=pow(abs(n),vec3(5.));w/=w.x+w.y+w.z;
    vec3 stone=texture2D(cliff,P.zy*.062).rgb*w.x+texture2D(cliff,P.xz*.062).rgb*w.y+texture2D(cliff,P.xy*.062).rgb*w.z;
    vec2 faceUV=(w.y>.5?P.xz:(w.x>w.z?P.zy:P.xy))*.21;
    vec3 fracture=texture2D(rockFace,faceUV).rgb;
    vec3 flint=texture2D(fields,P.xz*.031+P.y*vec2(.05,.07)).rgb;
    float bedWarp=(big.b-.5)*1.7+(mid.r-.5)*.55;
    float bed=fract(P.y*.34+bedWarp);
    float strata=smoothstep(.08,.2,bed)*(1.-smoothstep(.58,.86,bed));
    float seam=1.-smoothstep(.015,.075,min(bed,1.-bed));
    float crack=1.-smoothstep(.02,.11,abs(texture2D(fields,vec2((P.x-P.z)*.16,P.y*.035)).r-.5));
    float stoneLum=dot(stone,vec3(.33)),fractureLum=dot(fracture,vec3(.33));
    vec3 face=mix(vec3(.3,.275,.225),vec3(.61,.565,.465),sat(stoneLum*1.55-.18+(big.a-.5)*.38));
    face=mix(face,fracture*vec3(.99,.96,.9),.34);
    face*= .78+.42*fractureLum+.18*flint.b;
    face*=1.05-.22*strata-.36*seam-.32*crack;
    face=mix(face,vec3(.43,.35,.26),smoothstep(.62,.92,mid.a)*.2); // vetas ocres
    float ledge=smoothstep(.48,.9,n.y+(mid.b-.5)*.55+(fine.g-.5)*.25);
    float moss=ledge*smoothstep(.42,.78,mid.g*.6+fine.r*.4)*(1.-W.z*.35);
    vec3 mossCol=mix(vec3(.045,.085,.025),vec3(.16,.2,.055),fine.g);
    face=mix(face,mossCol,moss*.78);
    float damp=(1.-smoothstep(.25,3.2,P.y))*(.45+.55*crack);
    face*=1.-.34*damp;
    col=mix(col,face,rock);
    vec4 b1=texture2D(cliffN,(w.y>.5?P.xz:(w.x>w.z?P.zy:P.xy))*.062);
    vec4 b2=texture2D(rockFaceN,faceUV);
    vec3 b=mix(b1.xyz,b2.xyz,.48)*2.-1.;
    col*=mix(1.,b1.a+b2.a,.85*rock);
    bend+=vec3(b.x,b.y*.55,b.x)*1.5*rock;
  }
  // Arena mojada y rompiente donde la playa toca el agua.
  float surge=.16+.13*sin(clock*1.35+P.x*.055+P.z*.047+big.r*7.);
  float wet=(1.-smoothstep(surge,surge+.55,P.y))*(1.-rock*.5);
  col*=1.-.38*wet;
  float froth=texture2D(fields,P.xz*.31+vec2(clock*.02,0.)).b;
  float foam=(1.-smoothstep(surge-.1,surge+.07,P.y))*smoothstep(.2,.55,froth+.35*(1.-smoothstep(0.,surge,P.y)));
  col=mix(col,vec3(.93,.95,.95),foam*.85);
  n=normalize(n+bend*(1.-smoothstep(45.,150.,dist))*.6);
  float sh=surfaceLight(P,n);
  float nl=max(0.,dot(n,sun));
  col*=skyLight(n)+keyLight*(nl*.93+.03)*sh;
  // Brillo húmedo discreto en arena mojada y roca al pie del mar.
  float wetRock=rock*(1.-smoothstep(.2,3.,P.y));
  col+=keyLight*pow(sat(dot(n,normalize(sun+view))),28.)*(wet*.1+wetRock*.16)*sh;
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
  vec4 pore=texture2D(concreteN,at*.41);
  vec3 bump=pore.xyz*2.-1.;
  c*=mix(1.,pore.a*2.,.7*(1.-coord.x));
  n=normalize(n+vec3(bump.x,bump.y*.4,-bump.x)*.2*(1.-coord.x));
  // Churretones verticales de lluvia y polvo acumulado en caras horizontales.
  float streak=texture2D(fields,vec2((P.x+P.z)*.85,P.y*.045)).g;
  c*=1.-.16*smoothstep(.55,.9,streak)*(1.-a.y);
  c=mix(c,c*vec3(1.06,1.02,.9)+.03,smoothstep(.75,.98,n.y)*smoothstep(.4,.8,speck)*.6);
  // Suciedad de salpicadura: bandas de ruido pegadas a las juntas del suelo
  // se resuelven con las manchas de contacto de la geometría (material skid).
  float sh=surfaceLight(P,n);
  float nl=sat(dot(n,sun));
  c*=skyLight(n)+keyLight*(nl*.92+.03)*sh;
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
  c*=skyLight(n)+keyLight*(nl*.92+.03)*sh;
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
  vec3 c=ink.rgb*(skyLight(n)*1.05+keyLight*(sat(dot(n,sun))*.62+.2)*sh+.06);
  c+=ink.rgb*C.x;
  gl_FragColor=vec4(aerial(min(c,vec3(1.08)),P),1.);
}`

// Malla de simple torsión: alambre fino y oscuro. Con mipmaps el alfa es la
// cobertura media; el recorte con ruido la respeta a cualquier distancia y el
// TAA lo alisa, sin el velo claro de antes.
const fenceFragment=head+/*glsl*/`
uniform sampler2D wire;
void main(){
  float cover=texture2D(wire,coord).a;
  float dist=length(cameraPosition-P);
  float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float cut=mix(.45,noise*.88+.06,smoothstep(5.,22.,dist));
  if(cover*(1.-.4*smoothstep(45.,200.,dist))<cut)discard;
  vec3 c=C*.55*(skyEdge+keyLight*.45*surfaceLight(P,normalize(N)));
  gl_FragColor=vec4(aerial(c,P),1.);
}`

// Pianos: pintura gastada, goma junto a la pista y polvo hacia fuera.
// uv = (metros desde el borde de la calzada, s).
const kerbFragment=head+carShade+/*glsl*/`
uniform sampler2D chip,concrete,concreteN;
void main(){
  vec3 n=normalize(N);
  vec3 v=normalize(cameraPosition-P);
  if(dot(n,v)<0.)n=-n;
  vec4 speck=texture2D(chip,P.xz*.9);
  vec4 wear=texture2D(fields,P.xz*.21);
  vec4 pore=texture2D(concreteN,P.xz*.7);
  float lum=dot(texture2D(concrete,P.xz*.5).rgb,vec3(.33));
  vec3 paint=mix(vec3(dot(C,vec3(.33))),C,.86)*(.72+.34*lum+(speck.b-.5)*.22);
  // Desconchones que dejan ver el hormigón.
  float flake=smoothstep(.64,.8,wear.r+.3*(speck.b-.5));
  vec3 c=mix(paint,vec3(.5,.47,.42)*(.55+.62*lum),flake*.85);
  float streak=texture2D(fields,vec2(coord.x*.9,coord.y*.07)).g;
  float rubber=(1.-smoothstep(.1,.9,coord.x))*smoothstep(.35,.75,streak);
  c=mix(c,vec3(.09,.085,.082),rubber*.6);
  // Polvo del color del suelo, más hacia el borde exterior.
  c=mix(c,earthBounce*1.2,smoothstep(.35,1.25,coord.x)*smoothstep(.35,.75,wear.g)*.55);
  n=normalize(n+vec3(pore.x*2.-1.,0.,1.-pore.y*2.)*.2);
  float sh=surfaceLight(P,n);
  c*=skyLight(n)+keyLight*(sat(dot(n,sun))*.92+.03)*sh;
  c+=keyLight*sunSpec(n,v,.46)*sh*(1.-flake);
  gl_FragColor=vec4(aerial(c*carsShade(P),P),1.);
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
    float rib=.82+.3*sin(coord.x*44.+coord.y*9.);
    c*=(.62+.58*vein)*rib;
    float back=sat(dot(-n,sun))*.55+sat(dot(-v,sun))*.45;
    c*=bounce*(.68+.25*n.y)+keyLight*(.18+.58*abs(dot(n,sun)))*sh+keyLight*vec3(.62,.78,.24)*back*.34*sh;
  }else{
    vec3 bark=texture2D(trunk,vec2(coord.x,coord.y+40.)).rgb;
    vec3 b=texture2D(trunkN,vec2(coord.x,coord.y+40.)).xyz*2.-1.;
    n=normalize(n+vec3(b.x,b.y*.6,b.x)*.48);
    c*=.2+1.*bark*vec3(.96,.89,.79);
    c*=skyLight(n)+keyLight*(sat(dot(n,sun))+.05)*sh;
  }
  gl_FragColor=vec4(aerial(c,P),1.);
}`

const flagFragment=head+/*glsl*/`
void main(){
  vec3 n=normalize(N);
  if(dot(n,cameraPosition-P)<0.)n=-n;
  float band=step(.34,coord.y)*(1.-step(.66,coord.y));
  vec3 c=mix(C,vec3(.92),band*.9);
  c*=skyLight(n)+keyLight*(abs(dot(n,sun))*.6+.3)*surfaceLight(P,n);
  gl_FragColor=vec4(aerial(c,P),1.);
}`

const flagVertex=/*glsl*/`
attribute vec3 tone;
uniform float clock;
varying vec3 P,N,C;
varying vec2 coord;
varying float Occ;
void main(){
  vec3 p=position;
  C=tone;coord=uv;Occ=0.;
  float wave=sin(uv.x*7.-clock*7.3+position.x*.7)*.14+sin(uv.x*13.-clock*11.)*.05;
  p+=normal*wave*uv.x;
  p.y-=uv.x*uv.x*.14;
  P=(modelMatrix*vec4(p,1.)).xyz;
  N=normalize(mat3(modelMatrix)*(normal+vec3(cos(uv.x*7.-clock*7.3)*.5*uv.x)));
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(P-cameraPosition),1.);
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
    glow:make(glowFragment,{side:T.DoubleSide}),
    fence:make(fenceFragment,{side:T.DoubleSide}),
    kerb:make(kerbFragment,{side:T.DoubleSide}),
    palm:make(palmFragment,{defines:{TINT:1,SWAY:1},side:T.DoubleSide}),
    flag:new T.ShaderMaterial({uniforms,vertexShader:flagVertex,fragmentShader:flagFragment,side:T.DoubleSide})
  }
}
