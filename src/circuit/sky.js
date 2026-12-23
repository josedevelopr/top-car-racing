// Cielo y mar del circuito. Las nubes son las de STRADA (mismas tablas), con un
// horizonte de cabos verdes y un Pacífico abierto: agua turquesa en los bajos,
// rompiente en la orilla, reflejo del cielo y brillo del sol.
import * as T from 'three'
import {common,airGLSL} from '../light.js'

// Cielo de costa: las nubes de STRADA, más abiertas, sin tocar su cielo.
const tune=(source,from,to)=>{
  if(!source.includes(from))throw new Error('Sky tune: '+from)
  return source.replace(from,to)
}
const coastAir=[
  ['float strength=min(volume.r,volume.b);','float strength=max(0.,min(volume.r,volume.b)-.42)*.45;'],
  ['float high=paths.b;','float high=paths.b*.4;'],
  ['vec3 day=mix(vec3(.907,.931,.968),vec3(.243,.443,.711),','vec3 day=mix(vec3(.87,.89,.9),vec3(.22,.45,.78),']
].reduce((source,[from,to])=>tune(source,from,to),airGLSL)

const fragment=common+coastAir+/*glsl*/`
uniform sampler2D onda,shoreMap,chip;
uniform vec4 shoreFrame;
uniform vec4 headlands[5]; // acimut, medio ancho, altura angular, -
varying vec3 vDir;

float wrapAngle(float a){return mod(a+3.14159265,6.2831853)-3.14159265;}
vec3 clouds(vec3 d){return air(d,atan(d.x,-d.z)*itau+.5);}

// Cielo con los cabos lejanos: dos planos de lomas cubiertas de selva.
vec3 horizon(vec3 d){
  vec3 sky=clouds(d);
  float flatLength=max(1.e-4,length(d.xz));
  float angle=d.y/flatLength;
  if(angle>.16)return sky;
  float az=atan(d.x,-d.z);
  float far=0.,near=0.;
  for(int i=0;i<5;i++){
    float delta=wrapAngle(az-headlands[i].x)/max(.001,headlands[i].y);
    if(abs(delta)>=1.)continue;
    float shape=pow(1.-delta*delta,.7);
    vec4 roll=texture2D(fields,vec2(delta*.31+float(i)*.37,.21+float(i)*.11));
    float h=headlands[i].z*shape*(.62+.7*roll.r+.22*roll.g);
    if(mod(float(i),2.)<.5)near=max(near,h*.78);
    far=max(far,h);
  }
  if(far<=0.)return sky;
  float turn=az*itau; // múltiplos enteros: sin costura al dar la vuelta
  float crown=textureLod(fields,vec2(turn*19.,angle*9.),1.).b-.5;
  float tuft=textureLod(fields,vec2(turn*69.,angle*31.),.5).g-.5;
  float bumps=crown*.006+tuft*.0035;
  vec3 haze=fogTint(d);
  if(angle<far+bumps){
    vec3 wood=mix(vec3(.19,.3,.19),vec3(.34,.43,.24),sat(.5+crown*1.6+tuft));
    sky=mix(wood*(bounce*.55+keyLight*.5),haze,.62);
  }
  if(angle<near+bumps*1.5){
    vec3 wood=mix(vec3(.12,.21,.09),vec3(.33,.4,.17),sat(.5+crown*2.+tuft*1.4));
    float cliff=.6*(1.-smoothstep(.002,.008,angle))*smoothstep(.3,.7,textureLod(fields,vec2(turn*3.,.7),2.).a);
    wood=mix(wood,vec3(.55,.47,.35),cliff);
    sky=mix(wood*(bounce*.7+keyLight*.62),haze,.36);
  }
  return sky;
}

float shoreDistance(vec2 p){
  vec2 uv=(p-shoreFrame.xy)*shoreFrame.zw;
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return 90.;
  return texture2D(shoreMap,uv).r*90.;
}

vec3 sea(vec3 d,vec3 camera){
  float t=-camera.y/min(-.0001,d.y);
  vec2 p=camera.xz+d.xz*t;
  float epoch=clock/2048.;
  vec4 swell=texture2D(onda,p/61.-vec2(46.,93.)*epoch);
  vec2 chop=texture2D(onda,p/15.+vec2(58.,-132.)*epoch).ba-.5;
  vec4 gust=texture2D(fields,p*.0041-vec2(7.,18.)*epoch);
  vec2 cap=texture2D(onda,mat2(.844,.536,-.536,.844)*p/6.1-vec2(61.,207.)*epoch).ba-.5;
  float rough=.65+.7*smoothstep(.22,.78,gust.b);
  vec2 ripples=(swell.rg-.5)*.26+rough*(.2*chop+.11*cap);
  // Oleaje largo que todavía se distingue cerca del horizonte.
  float distant=smoothstep(160.,900.,t)*smoothstep(0.,.03,-d.y);
  vec2 quarter=vec2(atan(d.x,-d.z)*itau,log(.028-d.y));
  vec4 swellFar=textureLod(onda,quarter*vec2(2.,.241)+camera.xz*vec2(.00018,.00014)+vec2(-1.,4.)*epoch,.4)-.5;
  ripples=ripples*(1.-distant*.55)+distant*(swellFar.rg*.04+swellFar.ba*.05);
  // Desde arriba las ondas cortas dibujarían una trama repetida.
  float aloft=smoothstep(45.,240.,camera.y);
  ripples*=1.-.72*aloft;
  vec3 norm=normalize(vec3(ripples.x,1.,ripples.y));
  vec3 ray=reflect(d,norm);
  ray.y=abs(ray.y);
  vec3 sky=clouds(ray);
  float grazing=1.-sat(-dot(d,norm));
  float fresnel=.025+.975*grazing*grazing*grazing*grazing*grazing;

  float shore=shoreDistance(p)+(gust.g-.5)*9.+(swell.r-.5)*4.;
  vec4 reef=texture2D(fields,p*.0107+.23);
  // Agua del Pacífico: arena clara bajo los primeros metros, verde esmeralda
  // en la plataforma y azul profundo mar adentro, con manchas de arrecife.
  vec3 body=mix(vec3(.42,.73,.66),vec3(.03,.47,.52),smoothstep(2.,17.,shore));
  body=mix(body,vec3(.012,.235,.385),smoothstep(17.,60.,shore));
  body=mix(body,vec3(.008,.165,.31),smoothstep(60.,90.,shore)*smoothstep(.3,.75,gust.r)*(1.-aloft));
  float dark=smoothstep(.55,.72,reef.a+.3*(reef.r-.5))*(1.-smoothstep(26.,55.,shore))*smoothstep(3.,8.,shore);
  body=mix(body,body*vec3(.45,.62,.6),dark);
  body*=(bounce*.95+keyLight*(.42+.3*max(0.,dot(norm,sun))));
  body*=1.+(swell.g-.5)*.22*(1.-aloft)+(gust.x-.5)*.14*(1.-.6*aloft);
  vec3 c=mix(body,sky,sat(.03+.46*sqrt(fresnel)));
  // Reflejo del sol partido en escamas.
  float align=sat(dot(ray,sun));
  float spread=smoothstep(40.,520.,t);
  float glint=pow(align,mix(900.,230.,spread));
  float path=pow(max(0.,dot(normalize(ray.xz),normalize(sun.xz))),60.)*exp(-abs(ray.y-sun.y)*6.);
  float sparkle=smoothstep(.62,.93,texture2D(chip,p*.19+vec2(clock*.011,clock*.017)).b+cap.x*.7);
  c+=vec3(1.,.87,.66)*(1.7*glint+path*(.07+.55*sparkle*(1.-spread*.6)));

  // Rompiente: líneas de ola que avanzan hacia la orilla y espuma al pie.
  if(shore<30.){
    vec4 lace=texture2D(chip,p*.083+vec2(clock*.006,-clock*.004));
    vec4 lace2=texture2D(chip,p*.31-vec2(clock*.012,clock*.009));
    float line=fract(shore/11.5+clock*.085+(gust.a-.5)*.9);
    float crest=smoothstep(.74,.95,line)*(1.-smoothstep(.95,1.,line))*(1.-smoothstep(7.,26.,shore));
    float wash=1.-smoothstep(.4,3.6+2.2*sin(clock*.9+p.x*.05+p.y*.037),shore);
    float foam=sat(crest*1.3+wash);
    foam*=smoothstep(.3,.62,lace.b*.62+lace2.b*.5+foam*.18);
    vec3 white=vec3(.93,.96,.96)*(bounce*.62+keyLight*.72);
    c=mix(c,white,sat(foam));
    c=mix(c,white,.18*(1.-smoothstep(2.,12.,shore))*lace.a);
  }else{
    // Borreguillos sueltos con el viento.
    float caps=smoothstep(.79,.9,texture2D(chip,p*.021+vec2(clock*.004,0.)).b+.25*(gust.b-.5))
      *smoothstep(.55,.8,texture2D(fields,p*.009-vec2(clock*.0007)).g);
    c=mix(c,vec3(.9),caps*.55*(1.-smoothstep(500.,1500.,t)));
  }
  c=mix(c,fogTint(d),.62*smoothstep(350.,4200.,t));
  if(d.y>-.006)c=mix(horizon(d),c,smoothstep(0.,.006,-d.y));
  return c;
}

void main(){
  vec3 d=normalize(vDir);
  vec3 c=d.y<-.00001&&cameraPosition.y>0.?sea(d,cameraPosition):horizon(d);
  gl_FragColor=vec4(c,1.);
}`

export function circuitSky(u,shore,headlands){
  const uniforms={...u,
    shoreMap:{value:shore.texture},shoreFrame:{value:shore.frame},
    headlands:{value:Array.from({length:5},(_,i)=>new T.Vector4(...(headlands[i]??[0,.001,0]),0))}
  }
  const mesh=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
    uniforms,
    vertexShader:/*glsl*/`
      varying vec3 vDir;
      void main(){
        vDir=position;
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position=clip.xyww;
      }`,
    fragmentShader:fragment,side:T.BackSide,depthWrite:false,depthTest:true
  }))
  mesh.renderOrder=100
  mesh.frustumCulled=false
  return mesh
}
