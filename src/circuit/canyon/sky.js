// Cielo del cañón: las nubes de STRADA casi despejadas, bruma cálida en el
// horizonte, tres planos de mesetas estratificadas y el suelo del desierto más
// allá de la malla del terreno.
import * as T from 'three'
import {common,airGLSL} from '../../light.js'

const tune=(source,from,to)=>{
  if(!source.includes(from))throw new Error('Sky tune: '+from)
  return source.replace(from,to)
}
const desertAir=[
  ['float strength=min(volume.r,volume.b);','float strength=max(0.,min(volume.r,volume.b)-.3)*.5;'],
  ['float high=paths.b;','float high=paths.b*.45;'],
  ['vec3 day=mix(vec3(.907,.931,.968),vec3(.243,.443,.711),','vec3 day=mix(vec3(.93,.87,.78),vec3(.28,.48,.76),']
].reduce((source,[from,to])=>tune(source,from,to),airGLSL)

const fragment=common+desertAir+/*glsl*/`
varying vec3 vDir;

// Ruido periódico en el acimut (a en [0,1)): sin costura al dar la vuelta.
float ring(float a,float n,float seed){
  float x=a*n,i=floor(x),f=x-i;
  f=f*f*(3.-2.*f);
  return mix(hash21(vec2(mod(i,n),seed)),hash21(vec2(mod(i+1.,n),seed)),f);
}
// Perfil de mesetas: techos planos y cantiles casi verticales.
float skyline(float a,float n,float seed){
  float m=ring(a,n,seed)*.68+ring(a,n*3.,seed+3.)*.32;
  float h=.2+.5*smoothstep(.43,.47,m)+.3*smoothstep(.62,.655,m);
  return h+(ring(a,n*8.,seed+7.)-.5)*.07+(ring(a,n*23.,seed+11.)-.5)*.035;
}

vec3 horizon(vec3 d){
  vec3 sky=air(d,atan(d.x,-d.z)*itau+.5);
  float angle=d.y/max(1.e-4,length(d.xz));
  vec3 haze=fogTint(d);
  sky=mix(sky,haze,exp(-max(0.,angle)*13.)*.78);
  if(angle>.2)return sky;
  float a=fract(atan(d.x,-d.z)*itau+.5);
  float sunSide=fract(atan(sun.x,-sun.z)*itau+.5);
  for(int k=0;k<3;k++){
    float fk=float(k);
    float shift=fract(a+.213*fk);
    float n=k==0?17.:(k==1?23.:31.);
    float height=k==0?.118:(k==1?.086:.055);
    float top=skyline(shift,n,5.+fk*9.)*height;
    if(angle>=top)continue;
    float rel=angle/max(.001,top);
    float bed=angle*(240.+fk*110.)+ring(a,90.,fk+2.)*1.7;
    float pick=hash21(vec2(floor(bed),fk+.5));
    vec3 stone=mix(vec3(.53,.24,.15),vec3(.77,.49,.32),pick);
    stone*=1.-.2*smoothstep(.72,.95,fract(bed));
    stone*=.82+.34*ring(a,620.,fk+4.);
    // Las caras que miran al sol se encienden; las otras quedan en sombra.
    float slope=skyline(fract(shift+.0012),n,5.+fk*9.)-skyline(fract(shift-.0012),n,5.+fk*9.);
    float away=sin((a-sunSide)*6.2831853);
    float lit=sat(.55+slope*away*9.+(ring(a,110.,fk+8.)-.5)*.6);
    stone*=bounce*.72+keyLight*(.22+.48*lit);
    vec3 scree=vec3(.6,.36,.23)*(bounce*.62+keyLight*.4);
    stone=mix(stone,scree,1.-smoothstep(.1,.4,rel+(ring(a,260.,fk)-.5)*.12));
    sky=mix(stone,haze,k==0?.68:(k==1?.5:.32));
  }
  return sky;
}

vec3 desert(vec3 d,vec3 camera){
  float t=(camera.y+60.)/max(.0005,-d.y);
  vec2 p=camera.xz+d.xz*t;
  vec4 big=texture2D(fields,p*.0017),fine=texture2D(fields,p*.012+.3);
  vec3 c=mix(vec3(.5,.27,.17),vec3(.68,.44,.27),big.r)*(.78+.44*fine.g);
  c*=bounce*.92+keyLight*(.3+.34*sun.y);
  c=mix(c,fogTint(d),1.-exp(-t*.0011));
  return mix(horizon(vec3(d.x,0.,d.z)),c,smoothstep(0.,.02,-d.y));
}

void main(){
  vec3 d=normalize(vDir);
  gl_FragColor=vec4(d.y<-.00001?desert(d,cameraPosition):horizon(d),1.);
}`

export function canyonSky(u){
  const mesh=new T.Mesh(new T.BoxGeometry(2,2,2),new T.ShaderMaterial({
    uniforms:{...u},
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
