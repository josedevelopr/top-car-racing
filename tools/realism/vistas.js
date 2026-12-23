// Cada mapa en los encuadres de sus imágenes de referencia, con las cifras de
// un cuadro conduciendo. Con el servidor de desarrollo abierto:
// /tools/realism/vistas.html
const RUN=30 // metros a velocidad antes de la foto: flora, sombras y reflejos como al conducir
const ref=name=>'/docs/mapas/referencia/'+name
const ref2=name=>'/docs/mapas/M02/referencia/'+name
const view=(id,name,d,image,azimuth,pitch,radius,fov,height)=>
  ({id,name,d,image,orbit:{azimuth,pitch,radius,fov,height}})

const MAPS={
  'pacific-coast':{label:'M01 Pacific Coast',views:[
    view('S1','Salida',30,ref('sector-01.jpeg'),0,.22,11,60,1.1),
    view('S2','Bifurcación',742,ref('sector-02.jpeg'),0,.3,13,60,1.2),
    view('S3','Horquilla',1668,ref('sector-03.jpeg'),-.5,.75,34,65,0),
    view('S4','Curva final',1895,ref('sector-04.jpeg'),0,.24,12,62,1.2)
  ]},
  'red-canyon':{label:'M02 Red Canyon',views:[
    view('S1','Salida',30,ref2('sector-1-salida-meta.jpg'),0,.2,11,60,1.1),
    view('S2','Bifurcación',528,ref2('sector-2-bifurcacion.jpg'),0,.34,14,66,1.2),
    view('S3','Horquilla',1466,ref2('sector-3-horquilla-tierra.jpg'),-.45,.42,18,66,.6),
    view('S4','Puente',2196,ref2('sector-4-puente-hierro.jpg'),0,.2,11,64,1.3)
  ]}
}

const params=new URLSearchParams(location.search)
const out=document.getElementById('out')
window.results={}

const load=id=>new Promise((resolve,reject)=>{
  const iframe=document.createElement('iframe')
  iframe.width=1280;iframe.height=720
  iframe.src=`/?map=${id}&test=1`
  document.body.appendChild(iframe)
  const started=Date.now()
  const poll=setInterval(()=>{
    const w=iframe.contentWindow
    if(w?.show&&w.game){clearInterval(poll);resolve(iframe)}
    else if(Date.now()-started>120000){clearInterval(poll);reject(new Error('El mapa no cargó: '+id))}
  },250)
})

function capture(w,{d,orbit}){
  const g=w.game,s=w.state,r=g.r,gl=r.getContext(),pixel=new Uint8Array(4),orb={...orbit}
  // Leer un píxel obliga a esperar a la GPU antes de parar el reloj.
  const wait=()=>{r.setRenderTarget(null);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)}
  w.show(d-RUN,'afternoon',0,orb)
  let ms=0,calls=0,tris=0,n=0
  for(let i=1;i<=RUN;i++){
    s.d=d-RUN+i;s.vel=35;s.time+=1/60
    const t=performance.now()
    g.draw(s,1/60,orb)
    const c=r.info.render.calls,tri=r.info.render.triangles
    wait()
    if(i>RUN/3){ms+=performance.now()-t;calls+=c;tris+=tri;n++}
  }
  s.vel=0;g.force=true;g.draw(s,0,orb);g.draw(s,0,orb)
  return {image:r.domElement.toDataURL('image/jpeg',.92),
    calls:Math.round(calls/n),triangles:Math.round(tris/n),ms:+(ms/n).toFixed(1)}
}

function figure(src,alt){
  const img=new Image()
  img.src=src;img.alt=alt
  return img
}

async function run(){
  for(const [id,map] of Object.entries(MAPS)){
    if(params.get('map')&&params.get('map')!==id)continue
    const title=document.createElement('h2')
    title.textContent=map.label+' · cargando…'
    out.appendChild(title)
    const iframe=await load(id)
    title.textContent=map.label
    for(const v of map.views){
      if(params.get('vista')&&params.get('vista')!==v.id)continue
      const shot=capture(iframe.contentWindow,v)
      window.results[`${id}/${v.id}`]={calls:shot.calls,triangles:shot.triangles,ms:shot.ms}
      const row=document.createElement('div')
      row.className='vista'
      const save=document.createElement('a')
      save.href=shot.image;save.download=`${id}-${v.id}.jpg`
      save.appendChild(figure(shot.image,`${map.label} ${v.id}`))
      row.append(figure(v.image,`Referencia ${v.id}`),save)
      const note=document.createElement('p')
      note.textContent=`${v.id} ${v.name} · d=${v.d} · ${shot.calls} llamadas · ${(shot.triangles/1e6).toFixed(2)} M triángulos · ${shot.ms} ms por cuadro`
      out.append(row,note)
      await new Promise(next=>setTimeout(next,50))
    }
    iframe.remove()
  }
  window.done=true
}

run().catch(error=>{
  const p=document.createElement('p')
  p.textContent=String(error)
  out.appendChild(p)
  window.done=true
})
