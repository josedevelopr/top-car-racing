import * as THREE from 'three';
import {Kit} from './kit.js';
import {makeCanvas} from './util.js';
import {goreTip} from './props.js';
/**
 * Señalización del M01 (solo vista): atlas de rótulos (patrocinadores
 * FICTICIOS, carteles de distancia, pórticos de ruta) y atlas de marcas
 * pintadas sobre el asfalto (chevrones del gore, flechas de S4, marcas de
 * frenada, casillas de parrilla), más los potenciadores animados.
 * Todo se fusiona por material: 2–3 draw calls en total.
 */
const tanB=(m)=>Math.tan(m.banking??0);
function atlas(W,H,entries,{transparent=false}={}){
  const c=makeCanvas(W,H);
  if(!c)return {texture:null,rects:{},plane:()=>new THREE.PlaneGeometry(1,1)};
  const g=c.getContext('2d'),rects={};let x=0,y=0,rowH=0;
  if(!transparent){g.fillStyle='#222';g.fillRect(0,0,W,H);}
  for(const [name,w,h,draw] of entries){
    if(x+w>W){x=0;y+=rowH+4;rowH=0;}
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();draw(g,w,h);g.restore();
    rects[name]={u0:x/W,u1:(x+w)/W,v0:1-(y+h)/H,v1:1-y/H};x+=w+4;rowH=Math.max(rowH,h);}
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const plane=(name,w,h)=>{const r=rects[name],geo=new THREE.PlaneGeometry(w,h),uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,r.u0+(r.u1-r.u0)*uv.getX(i),r.v0+(r.v1-r.v0)*uv.getY(i));return geo;};
  return {texture,rects,plane};
}
const txt=(g,s,x,y,size,color='#fff',weight=800)=>{g.font=`${weight} ${size}px Arial, Helvetica, sans-serif`;
  g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);};
const arrow=(g,x,y,dir,size,color)=>{g.fillStyle=color;g.beginPath();
  g.moveTo(x+dir*size,y);g.lineTo(x-dir*size*0.2,y-size*0.8);g.lineTo(x-dir*size*0.2,y-size*0.3);g.lineTo(x-dir*size,y-size*0.3);
  g.lineTo(x-dir*size,y+size*0.3);g.lineTo(x-dir*size*0.2,y+size*0.3);g.lineTo(x-dir*size*0.2,y+size*0.8);g.closePath();g.fill();};
const banner=(bg,fg,t1,t2)=>(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(0,h-12,w,12);
  txt(g,t1,w/2,t2?h*0.42:h/2,t2?52:60,fg);if(t2)txt(g,t2,w/2,h*0.78,26,fg,600);};
const board=(n)=>(g,w,h)=>{g.fillStyle='#f4f2ec';g.fillRect(0,0,w,h);g.fillStyle='#c4352d';g.fillRect(0,0,w,h*0.22);
  g.strokeStyle='#111';g.lineWidth=6;g.strokeRect(3,3,w-6,h-6);txt(g,n,w/2,h*0.58,58,'#111');txt(g,'m',w/2,h*0.88,24,'#111',600);};
const chevBoard=(dir)=>(g,w,h)=>{g.fillStyle='#111';g.fillRect(0,0,w,h);g.fillStyle='#f2c300';g.fillRect(0,0,w,10);g.fillRect(0,h-10,w,10);
  g.strokeStyle='#f6f6f0';g.lineWidth=26;g.lineJoin='miter';
  for(let i=0;i<3;i++){const cx=w/2+(i-1)*58*dir*-1,y=h/2;g.beginPath();g.moveTo(cx-dir*18,y-56);g.lineTo(cx+dir*22,y);g.lineTo(cx-dir*18,y+56);g.stroke();}};
const fork=(bLeft)=>(g,w,h)=>{g.fillStyle='#1b4f9c';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(w/2-3,10,6,h-20);
  const [la,lb]=bLeft?['B','A']:['A','B'],lcol=bLeft?['#e8621f','#ffffff']:['#ffffff','#e8621f'];
  txt(g,la,w*0.25,h*0.64,70,lcol[0]);txt(g,lb,w*0.75,h*0.64,70,lcol[1]);
  arrow(g,w*0.25,h*0.2,-1,22,'#fff');arrow(g,w*0.75,h*0.2,1,22,'#fff');};
export function createLabels({shortcuts=true}={}){
  return atlas(2048,1024,[
    ['start',512,128,(g,w,h)=>{g.fillStyle='#0d0d10';g.fillRect(0,0,w,h);
      for(let i=0;i<2;i++)for(let r=0;r<8;r++)for(let q=0;q<4;q++){g.fillStyle=(r+q)%2?'#fff':'#111';
        g.fillRect((i?w-64:0)+q*16,r*16,16,16);}
      txt(g,'START / FINISH',w/2,h/2,58,'#fff');}],
    ['ra',512,128,banner('#1b4f9c','#fff','RUTA A','PRINCIPAL')],
    ['rb',512,128,shortcuts?banner('#d0481a','#fff','RUTA B','ATAJO · GÁLIBO 6,0 m'):banner('#6b6f76','#fff','RUTA B','CERRADA')],
    ['d130',128,128,board('130')],['d100',128,128,board('100')],['d10',128,128,board('10')],
    ['chevL',256,256,chevBoard(-1)],['chevR',256,256,chevBoard(1)],
    ['forkBL',256,128,fork(true)],['forkBR',256,128,fork(false)],
    ['sp1',512,128,banner('#e87a1c','#fff','PACIFIC OIL')],
    ['sp2',512,128,banner('#1d8a54','#fff','VOLTA TIRES')],
    ['sp3',512,128,banner('#1790b8','#fff','AQUAMAR')],
    ['sp4',512,128,banner('#5a2f9c','#fff','NITROX')],
    ['boxes',512,96,banner('#2d3238','#f2c300','BOXES · PIT LANE')],
    ['beach',512,128,banner('#0f6f86','#fff','TOP CAR RACING','COSTA PACÍFICO')],
  ]);
}
export function createDecals(){
  return atlas(1024,512,[
    ['chev',256,256,(g,w,h)=>{g.strokeStyle='#f2c300';g.lineWidth=26;g.lineJoin='miter';
      for(let i=0;i<4;i++){const y=26+i*62;g.beginPath();g.moveTo(14,y+56);g.lineTo(w/2,y);g.lineTo(w-14,y+56);g.stroke();}}],
    ['arrow',128,256,(g,w,h)=>{g.fillStyle='rgba(245,245,240,.92)';g.fillRect(w*0.4,h*0.42,w*0.2,h*0.55);
      g.beginPath();g.moveTo(w/2,8);g.lineTo(w-10,h*0.46);g.lineTo(10,h*0.46);g.closePath();g.fill();}],
    ['brake',256,256,(g,w,h)=>{for(const x of [w*0.3,w*0.62]){const gr=g.createLinearGradient(0,h,0,0);
      gr.addColorStop(0,'rgba(8,8,8,0)');gr.addColorStop(0.35,'rgba(8,8,8,.5)');gr.addColorStop(1,'rgba(8,8,8,.1)');
      g.fillStyle=gr;g.fillRect(x-14,0,28,h);}}],
    ['check',256,64,(g,w,h)=>{const q=16;for(let r=0;r<h/q;r++)for(let c=0;c<w/q;c++){g.fillStyle=(r+c)%2?'#f4f4f0':'#16161a';g.fillRect(c*q,r*q,q,q);}}],
    ['slot',128,256,(g,w,h)=>{g.strokeStyle='rgba(245,245,240,.95)';g.lineWidth=7;g.strokeRect(8,8,w-16,h-16);
      g.fillStyle='rgba(245,245,240,.95)';g.fillRect(8,h-34,w-16,10);}],
  ],{transparent:true});
}
export function buildSignage({track,mats,terrain,group,labels,decals,shortcuts=true}){
  const L=track.length,def=track.def,kit=new Kit(mats),dkit=new Kit(mats);
  const pt=(s,d)=>{const m=track.sampleAt(((s%L)+L)%L);
    return {x:m.x+m.nx*d,y:m.y+tanB(m)*d,z:m.z+m.nz*d,heading:m.heading,m,pitch:-Math.atan(m.slope??0),roll:m.banking??0};};
  const edge=(m,side)=>m.halfWidth+(side>0?m.shoulderPos:m.shoulderNeg)+0.8;
  const decal=(name,w,len,s,d,lift=0.07)=>{const p=pt(s,d);
    dkit.add('decals',decals.plane(name,w,len).rotateX(-Math.PI/2).rotateY(Math.PI),
      {pos:[p.x,p.y+lift,p.z],rot:[p.pitch,p.heading,p.roll],order:'YXZ',keepUV:true});};
  const tip=goreTip(track),bLeft=tip?tip.side>0:true;
  for(const sg of def.signage??[]){
    const s=sg.at*L;
    if(sg.kind.startsWith('distance-board')){
      const n=sg.kind.split('-').pop(),p=pt(s,(sg.side||-1)*edge(track.sampleAt(s),sg.side||-1)+(sg.side||-1)*0.8);
      kit.cyl('metal',0.05,0.05,2.6,[p.x-0.55,p.y+1.3,p.z],{color:'#8a9096'});kit.cyl('metal',0.05,0.05,2.6,[p.x+0.55,p.y+1.3,p.z],{color:'#8a9096'});
      kit.add('labels',labels.plane(`d${n}`,1.3,1.3),{pos:[p.x,p.y+2.2,p.z],rot:[0,p.heading+Math.PI,0],keepUV:true});
    }else if(sg.kind==='fork-arrows'&&shortcuts){
      const side=sg.side||1,p=pt(s,side*edge(track.sampleAt(s),side)+side*1.6);
      kit.cyl('metal',0.07,0.07,3.4,[p.x,p.y+1.7,p.z],{color:'#8a9096'});
      kit.add('labels',labels.plane(bLeft?'forkBL':'forkBR',3.0,1.5),{pos:[p.x,p.y+3.4,p.z],rot:[0,p.heading+Math.PI,0],keepUV:true});
    }else if(sg.kind==='chevron-board'){
      const inside=sg.side,out=-inside;
      for(let i=0;i<4;i++){const p=pt(s+i*16,out*(edge(track.sampleAt(s+i*16),out)+2.2));
        kit.cyl('metal',0.06,0.06,2.4,[p.x,p.y+1.2,p.z],{color:'#8a9096'});
        kit.add('labels',labels.plane(inside>0?'chevL':'chevR',1.6,1.6),{pos:[p.x,p.y+2.5,p.z],rot:[0,p.heading+Math.PI,0],keepUV:true});}
    }else if(sg.kind==='gore-chevrons'&&tip&&shortcuts){decal('chev',6.5,16,tip.s-20,0);}
    else if(sg.kind==='brake-marks'){decal('brake',3.2,14,s,-3.2);decal('brake',3.2,14,s+6,2.6);}
    else if(sg.kind==='bank-arrows'){for(let i=0;i<5;i++)decal('arrow',2.0,5.5,s+i*13,0);}
  }
  decal('check',track.samples[0].halfWidth*2,2.4,0,0,0.075);
  // casillas de parrilla (3 columnas x 4 filas)
  for(let i=0;i<track.startGrid.length;i++){const sl=track.gridSlot(i),p=pt(sl.s,sl.d);
    dkit.add('decals',decals.plane('slot',2.6,5.4).rotateX(-Math.PI/2).rotateY(Math.PI),
      {pos:[sl.x,p.y+0.065,sl.z],rot:[p.pitch,sl.heading??p.heading,p.roll],order:'YXZ',keepUV:true});}
  // banners de patrocinadores FICTICIOS a lo largo de la recta de meta
  const names=['sp1','sp2','sp3','sp4'];let k=0;
  for(let s=L-150;s<L+130;s+=9.2){
    for(const side of [-1,1]){
      const p=pt(s,side*(edge(track.sampleAt(s),side)+0.1));
      kit.add('labels',labels.plane(names[(k++)%4],8.4,1.05),
        {pos:[p.x,p.y+1.5,p.z],rot:[0,p.heading+(side<0?Math.PI/2:-Math.PI/2),0],keepUV:true});}}
  for(const mesh of kit.build({shadow:false}))group.add(mesh);
  for(const mesh of dkit.build({shadow:false})){mesh.castShadow=false;mesh.renderOrder=2;group.add(mesh);}
  // ---------------- potenciadores (solo vista; la lógica llega con la IA)
  const pickups=[],ringGeo=new THREE.TorusGeometry(0.85,0.05,6,24);
  const nitroM=new THREE.MeshStandardMaterial({color:'#2b7bff',emissive:'#2b7bff',emissiveIntensity:1.6,roughness:0.3});
  const shieldM=new THREE.MeshStandardMaterial({color:'#38e0e8',emissive:'#38e0e8',emissiveIntensity:1.3,roughness:0.25,transparent:true,opacity:0.85});
  for(const pr of def.props??[]){
    if(!pr.kind.startsWith('pickup'))continue;
    const p=pt(pr.at*L,pr.offset??0),nitro=pr.kind==='pickup-nitro';
    const g=new THREE.Group(),core=new THREE.Mesh(nitro?new THREE.OctahedronGeometry(0.5):new THREE.IcosahedronGeometry(0.55,0),nitro?nitroM:shieldM);
    if(nitro)core.scale.set(0.8,1.5,0.8);
    const ring=new THREE.Mesh(ringGeo,nitro?nitroM:shieldM);ring.rotation.x=Math.PI/2;ring.position.y=-0.75;
    g.add(core,ring);g.position.set(p.x,p.y+1.25,p.z);group.add(g);pickups.push({g,core,ph:pickups.length*1.3});}
  return [(t)=>{for(const p of pickups){p.core.rotation.y=t*1.8+p.ph;p.g.position.y+=(Math.sin(t*2.2+p.ph)*0.003);}}];
}
