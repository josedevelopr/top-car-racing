// Portada del juego: menú principal, elección de carrera, avisos y noticias.
// La composición y los tamaños están en src/menu.css; las imágenes se generan
// con tools/menu-art. Este módulo solo escribe el marcado.
import {asset} from '../asset.js'
import {NAME_LENGTH} from '../player.js'
import {shellOf} from '../cars/registry.js'

const picture=name=>asset('./menu/'+name+'.webp')
// Las direcciones que usa el CSS van completas: así valen igual en la web y en la edición portátil.
const link=name=>'url("'+new URL(picture(name),document.baseURI).href+'")'

const textures=['hero','panel','splash','feed','flecks','grain','plate','card','brush-1','brush-2','brush-3','brush-red','tread','dusk','podium','band','lane','skid']
// Solo se descarga si la pantalla está en vertical.
const upright='panel-tall'
const shells=['corsa','falco','strale']
const thumbs=shells.flatMap(name=>['car','top'].flatMap(view=>[view+'-'+name+'-base',view+'-'+name+'-tint']))

// Páginas a pantalla completa con el logotipo grande.
export const facePages=new Set(['home','play','shop','notice','name','quit','bye'])
// Garaje, parrilla y resultados tienen su propio marco (src/identity.css).
const framed=new Set(['garage','photo','race'])
export const inked=(page,racing)=>!!page&&!framed.has(page)&&!(page==='finish'&&racing)
// El garaje tiene su propio escenario y su tinta morada.
// El auto se elige y se pinta viéndolo: aquí la foto de portada no tapa la escena.
const showroom=new Set(['garage','workshop','photo','race'])
// Clases del fondo: `front` pone la foto; las demás dicen cuánto ocupa el rojo.
export function dressing(page,racing,front){
  if(!page||page==='photo')return null
  if(page==='garage')return ['dusk']
  const size=facePages.has(page)||page==='workshop'?'':page==='finish'&&racing?'podium':page==='race'?'slim':'aside'
  return [front&&!showroom.has(page)?'front':'',size].filter(Boolean)
}

// Cada noticia lleva a un sitio del juego: un auto del garaje o una pista.
export const news=[
  {image:'news-drift',lead:'Corsa 6S Drift',text:'in the garage!',car:'corsa-drift'},
  {image:'news-falco',lead:'New car',text:'available!',car:'falco'},
  {image:'track-red-canyon',lead:'New track',text:'available!',map:'red-canyon'}
]

// Sin una referencia viva, el navegador suelta la imagen y el CSS la vuelve a pedir.
const kept=[]
function fetchPicture(name){
  const img=new Image()
  kept.push(img)
  img.src=picture(name)
  return img.decode().catch(()=>{})
}
function fetchFont(){
  try{
    const face=new FontFace('TopCar','url("'+new URL(asset('./fonts/noto-sans.woff2'),document.baseURI).href+'")',{weight:'100 900',stretch:'62.5% 100%'})
    document.fonts.add(face)
    return face.load().catch(()=>{})
  }catch{}
}
let pending
// `dressed` avisa en cuanto está lo que se ve durante la carga; el resto llega detrás.
export function prepareMenu(dressed){
  return pending??=(async()=>{
    const style=document.documentElement.style
    for(const name of [...textures,...thumbs,upright])style.setProperty('--m-'+name,link(name))
    const tall=matchMedia('(orientation:portrait)').matches
    const cover=['hero',tall?upright:'panel','splash','brush-2']
    const icons=['tyre','trophy','turbo','gear','power','helmet','car','flags','stopwatch','wheel','pin'].map(name=>'icon-'+name)
    const rest=[...textures,...thumbs,...icons,...news.map(n=>n.image)].filter(name=>!cover.includes(name))
    const first=Promise.all([...cover.map(fetchPicture),fetchFont()]).then(dressed)
    await Promise.all([first,...rest.map(fetchPicture)])
  })()
}

export const pad=key=>'<kbd class="pad">'+key+'</kbd>'
export const stroke=(action,label,icon,i,key='',note='')=>
  '<button class="row stroke" data-action="'+action+'" style="--i:'+i+'"><i class="badgePlate"></i><img class="badge" src="'+picture('icon-'+icon)+'" alt="" draggable="false">'+
  '<span>'+(key?pad(key):'')+'<b>'+label+'</b>'+(note?'<small>'+note+'</small>':'')+'</span></button>'
const strokes=list=>'<nav class="strokes'+(list.length>5?' dense':'')+'" style="--n:'+list.length+'">'+list.map(([action,label,icon,note],i)=>stroke(action,label,icon,i,'',note)).join('')+'</nav>'
const emblem='<i class="splash"></i><div class="logo"><img src="'+asset('./brand/logo-clean.png')+'" alt="TopCar Racing" draggable="false"></div>'
const footer=(...list)=>'<div class="hints">'+list.map(([action,label,key])=>'<button data-action="'+action+'">'+pad(key)+label+'</button>').join('')+'</div>'

function card(action,image,caption,i,extra=''){
  return '<button class="row news'+extra+'" data-action="'+action+'" style="--i:'+i+'"><span class="shot"><img src="'+picture(image)+'" alt="" draggable="false"></span>'+
    '<span class="caption">'+caption+'</span></button>'
}

export function homeMarkup(){
  return emblem+
    strokes([['play','Race','tyre'],['multiplayer','Multiplayer','trophy'],['customize','Customize','turbo'],['settings','Settings','gear'],['quit','Quit','power']])+
    '<section class="feed" aria-label="News feed"><button class="feedTitle" data-action="news" tabindex="-1">News feed '+pad('B')+'</button><div class="cards">'+
      news.map((n,i)=>card('news-'+i,n.image,'<b>'+n.lead+'</b> '+n.text,i)).join('')+'</div></section>'+
    '<div class="social">'+stroke('friends','Friends','helmet',0,'Y')+stroke('shop','Online shop','car',1,'X')+'</div>'+
    footer(['select','Select','A'])
}

// `tracks`: {id,name,note,active}. Cambiar de pista recarga la página.
export function playMarkup(rows,tracks){
  return emblem+strokes(rows)+
    '<section class="feed tracks" aria-label="Tracks"><span class="feedTitle">Track</span><div class="cards">'+
      tracks.map((t,i)=>card('map-'+t.id,'track-'+t.id,'<b>'+t.name+'</b> '+t.note,i,t.active?' active':'')).join('')+'</div></section>'+
    footer(['select','Select','A'],['back','Back','B'])
}

export function messageMarkup(title,text,rows,back=true){
  return emblem+'<div class="message"><h1>'+title+'</h1><p>'+text+'</p></div>'+strokes(rows)+
    footer(['select','Select','A'],...(back?[['back','Back','B']]:[]))
}

// El nombre se pide antes de la primera partida y se cambia desde el garaje o los ajustes.
export function nameMarkup(name,first){
  return emblem+'<div class="message"><h1>Driver name</h1><p>'+(first?'Who is driving? Your name is painted on the garage floor and shown in the results.':'Change the name painted on the garage floor and shown in the results.')+'</p>'+
    '<input id="driverName" type="text" value="'+name+'" maxlength="'+NAME_LENGTH+'" placeholder="Player 1" aria-label="Driver name" autocomplete="nickname" autocapitalize="characters" spellcheck="false" enterkeyhint="done"></div>'+
    strokes([['saveName',first?'Continue':'Save name','flags'],...(first?[]:[['back','Back','tyre']])])
}

// Dos fotos por carrocería: `base` con pintura negra y `tint`, lo que suma la
// pintura blanca. El CSS tiñe la segunda, así sirve para cualquier color.
export function carThumb(carId,colour,view='car'){
  const name=view+'-'+shells[shellOf(carId)]
  return '<span class="carThumb" style="--paint:'+colour+'"><img src="'+picture(name+'-base')+'" alt="" draggable="false">'+
    '<i style="--shape:var(--m-'+name+'-base);--tint:var(--m-'+name+'-tint)"></i></span>'
}
