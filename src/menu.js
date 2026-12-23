import {groups,preferenceRows,touchLabels,adjustVolume,lockReason} from './settings.js'
import {qualityNames} from './fidelity.js'
import {difficultyNames} from './race.js'
import {raceTable,raceResult} from './classification.js'
import {icon,brand} from './icons.js'
import {apertures,focusLabels,cabinFocus} from './lens.js'
import {interiorFirst,limitView,photoCount,photoLabels,photoView} from './photo-views.js'
import {OrbitGesture} from './orbit.js'
import {lookouts} from './lookouts.js'
import {sections,LENGTH,STAGE,bridges,tunnels,altitude,clamp,timeStr,finishName} from './route.js'
import {lineup,colours} from './motor.js'
import {garage,shellOf,carIndex} from './cars/registry.js'
import {designOptions,designFor,raceNumbers} from './livery.js'
import {weatherNames} from './climate.js'
import {MAPS,activeMap,circuit,recordKey} from './maps/registry.js'
import {tracks} from './audio.js'
import {asset} from './asset.js'
import {cleanName} from './player.js'
import {brandLogo,carSpecMeta,renderStatBars,mapMeta,drawStageTelemetryMap,sparkGlyph} from './ui/identity.js'
import {facePages,inked,dressing,news,homeMarkup,playMarkup,messageMarkup,nameMarkup,carThumb,pad} from './ui/home.js'
const $=id=>document.getElementById(id)
const row=(id,label,pic,right='')=>'<button class="row" data-action="'+id+'">'+(pic?.startsWith('#')?'<span class="ordinal">'+pic.slice(1)+'</span>':pic?icon(pic):'')+'<span>'+label+'</span>'+(right?'<span class="end">'+right+'</span>':'')+'</button>'
const adjust=(id,label,right,pic)=>row(id,label,pic,icon('left',14)+right+icon('arrow',14))
const hints=(...list)=>'<div class="hints">'+list.map(([id,label,key])=>'<button data-action="'+id+'"><kbd>'+key+'</kbd>'+label+'</button>').join('')+'</div>'
const stats=list=>'<div class="dataRows">'+list.map(([label,val])=>'<div><span>'+label+'</span><b>'+val+'</b></div>').join('')+'</div>'
const labels={
  ...touchLabels,
  layout:['Full','Minimal'],difficulty:difficultyNames,
  quality:qualityNames,frameLimit:['60 FPS','30 FPS','Display'],
  sky:['Journey','Afternoon','Sunset'],weather:weatherNames,
  camera:['Chase','Wide','Hood','Bumper','Cockpit'],
  track:tracks,assist:['Tour','Sport'],gearbox:['Automatic','Paddles'],rival:['Auto','Pace car','Off']
}
// Changing map reloads the page: the route is laid out once, at start.
// The page to show after that reload travels in this session key.
const resumeKey='topcar-menu-page'
function changeMap(id,page){
  if(page)try{sessionStorage.setItem(resumeKey,page)}catch{}
  location.assign('?map='+id)
}
function mapRow(){
  return MAPS.length>1?row('nextMap','Map · '+activeMap.name,'road'):''
}
function drawRoute(s,imperial,bookmark){
  const c=$('routeMap').getContext('2d')
  const W=932,H=224
  c.clearRect(0,0,W,H)
  const points=[]
  for(let i=0;i<=480;i++){
    const d=i*50
    points.push([23+i/480*(W-46),156-.343*altitude(d)])
  }
  c.save()
  c.lineWidth=1.5
  c.strokeStyle='#ffffff21'
  for(let i=0;i<5;i++){
    c.beginPath();c.moveTo(0,40*i+26);c.lineTo(W,40*i+26);c.stroke()
  }
  c.beginPath()
  c.moveTo(23,182)
  points.forEach(([x,y])=>c.lineTo(x,y))
  c.lineTo(W-23,182);c.closePath()
  const g=c.createLinearGradient(0,31,0,H)
  g.addColorStop(0,'#ffb51256');g.addColorStop(1,'#ffb51202');c.fillStyle=g;c.fill()
  // Bars beneath the longitudinal elevation profile share the portal
  // and abutment stations of the actual road meshes.
  for(const [list,tint] of [[bridges,'#84d5eaad'],[tunnels,'#dadfda7a']]){
    c.fillStyle=tint
    for(const [a,b] of list)c.fillRect(23+a*(W-46)/LENGTH,171,(b-a)*(W-46)/LENGTH,6)
  }
  c.lineJoin='round'
  c.lineWidth=5.1
  const p=Math.round(480*s.d/LENGTH)
  for(const [color,arr] of [['#fff9',points],['#ffb512',points.slice(0,p+1)]]){
    c.strokeStyle=color;c.beginPath();arr.forEach(([x,y])=>c.lineTo(x,y));c.stroke()
  }
  for(let j=0;j<=6;j++){
    const [x,y]=points[j*80]
    c.fillStyle=j*80<=p?'#ffb512':'#eee';c.beginPath();c.arc(x,y,7,0,Math.PI*2);c.fill()
    c.font='21px Bahnschrift,Arial';c.textAlign='center';c.fillText(imperial?(4*j*.621371).toFixed(j===0?0:1):String(4*j),x,214)
  }
  if(bookmark){
    const [x,y]=points[Math.round(480*bookmark/LENGTH)]
    c.strokeStyle='#81f3e7';c.lineWidth=4
    c.beginPath();c.moveTo(x,y-12);c.lineTo(x+12,y);c.lineTo(x,y+12);c.lineTo(x-12,y);c.closePath();c.stroke()
  }
  const [x,y]=points[p]
  c.strokeStyle='#ffd854';c.lineWidth=4;c.beginPath();c.arc(x,y,12,0,Math.PI*2);c.stroke()
  c.fillStyle='#ffb512';c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fill()
  c.restore()
}
export class Menu {
  constructor(app){
    this.app=app
    this.root=$('overlay')
    this.index=0;this.page='';this.history=[];this.group=0
    this.root.addEventListener('input',e=>adjustVolume(this,e.target,false))
    this.root.addEventListener('change',e=>adjustVolume(this,e.target,true))
    this.root.addEventListener('keydown',e=>{
      // The global bindings ignore inputs so arrow keys operate the slider.
      if(e.target.id==='driverName'&&(e.key==='Enter'||e.key==='Escape')&&!e.isComposing){
        e.preventDefault()
        e.stopPropagation()
        if(e.key==='Enter')this.act('saveName')
        else if(this.app.prefs.name)this.act('back')
        return
      }
      if(e.target.type==='range'&&e.key==='Escape'){
        e.preventDefault()
        e.stopPropagation()
        this.act('back')
      }
    })
    this.root.addEventListener('focusin',e=>{
      const row=e.target.closest('.row')
      if(row&&this.items?.includes(row))this.highlight(this.items.indexOf(row),false)
    })
    this.root.addEventListener('pointerover',e=>{
      const b=e.target.closest('.row')
      if(b&&e.pointerType!=='touch'&&this.items.includes(b))this.highlight(this.items.indexOf(b),false,false)
    })
    this.root.addEventListener('click',e=>{
      const button=e.target.closest('button[data-action]')
      if(button&&!button.disabled&&button.getAttribute('aria-disabled')!=='true'){
        const {action}=button.dataset
        const end=button.querySelector('.end')
        const less=end?.firstElementChild?.contains(e.target)
        if(this.items?.includes(button))this.index=this.items.indexOf(button)
        this.act(action,less?-1:1)
        button.blur()
      }
    })
    this.gesture=new OrbitGesture()
    const canDrag=()=>['photo','garage','workshop'].includes(this.page)&&!this.app.saving
    this.root.addEventListener('pointerdown',e=>{
      if(!canDrag()||e.target.closest('button,.panel,.hints,.slab,.reel'))return
      if(!this.gesture.start(e.pointerId,e.clientX,e.clientY))return
      this.root.setPointerCapture(e.pointerId)
      this.root.classList.add('dragging')
    })
    this.root.addEventListener('pointermove',e=>{
      if(canDrag()&&this.gesture.move(this.orbit,e.pointerId,e.clientX,e.clientY))this.app.invalidate()
    })
    const release=e=>{
      if(this.gesture.end(e.pointerId))this.root.classList.remove('dragging')
    }
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])this.root.addEventListener(ev,release)
    this.root.addEventListener('wheel',e=>{
      if(!canDrag()||e.target.closest('.panel,.hints,.slab,.reel'))return
      e.preventDefault()
      this.zoom(e.deltaY*.034)
    },{passive:false})
  }
  zoom(step){
    if(this.app.saving)return
    this.orbit.fov=clamp(this.orbit.fov+step,18,72)
    this.app.invalidate()
  }
  // First page after loading: the main menu, or the page left before a map change.
  open(){
    let page
    try{
      page=sessionStorage.getItem(resumeKey)
      sessionStorage.removeItem(resumeKey)
    }catch{}
    // Lo primero de todo es saber quién conduce.
    this.show(this.app.prefs.name?'home':'name')
    if(this.page==='name')return
    if(page==='play')this.go('play')
    if(page==='lobby')this.act('multiplayer')
  }
  // The photograph hides the 3D view, so the renderer can rest.
  get covered(){return !!this.front&&!!dressing(this.page,false,true)?.includes('front')}
  // El garaje se ve en su propio escenario, no en la pista.
  get staged(){return this.page==='garage'||this.page==='workshop'}
  get floorNote(){return 'STAGE '+String(Math.max(0,MAPS.indexOf(activeMap))+1).padStart(2,'0')}
  dress(page,racing){
    if(page==='home'||page==='name'&&!this.app.prefs.name)this.front=true
    if(!page||page==='pause'||page==='finish'||page==='duoFinish')this.front=false
    const backdrop=$('backdrop')
    if(!backdrop)return
    const classes=dressing(page,racing,this.front)
    backdrop.hidden=!classes
    backdrop.className=classes?.join(' ')??''
  }
  show(page,select=0){
    this.app.clearInput()
    this.app.audio.paused(true)
    this.gesture.clear()
    this.page=page
    this.index=select
    this.root.hidden=false
    $('hud').hidden=true
    const narrow=['home','pause','photo'].includes(page)
    const finishRace=page==='finish'&&this.app.state.competing
    this.dress(page,finishRace)
    this.root.className=(page==='garage'?'depot':page)+(narrow?'':' wide')+(finishRace?' raceResults':'')+
      (page!=='garage'&&inked(page,finishRace)?' ink '+(facePages.has(page)?'face':'sheet')+(this.front?' fromHome':''):'')
    if(page==='photo'){
      this.photoIndex=this.app.prefs.camera===4?interiorFirst:0
      this.orbit=photoView(this.photoIndex,shellOf(this.app.state.carId))
    }else if(page==='home'){
      this.orbit={azimuth:-.56,pitch:.19,radius:5.55,height:.88,fov:40,shift:-.22}
    }else if(page==='garage'||page==='workshop'){
      if(!this.orbit?.garage)this.orbit={azimuth:0,pitch:.80,radius:7.45,height:.62,fov:30,shift:.155,garage:true}
    }else if(page==='race'){
      this.orbit={azimuth:-.28,pitch:.21,radius:5.9,height:.98,fov:44,shift:-.16}
    }else if(page==='finish'){
      this.orbit={azimuth:-.412,pitch:.176,radius:5.72,height:1.04,fov:46,shift:.186,finish:true}
    }else this.orbit={azimuth:.137,pitch:.246,radius:5.89,height:.966,fov:43,shift:.194}
    this.build(true)
    this.app.invalidate()
  }
  go(page,select=0){
    this.history.push([this.page,this.index])
    this.show(page,select)
  }
  tell(title,text,rows){
    this.notice=[title,text,rows]
    this.go('notice')
  }
  back(){
    if(!this.page)return
    if(this.page==='lobby')this.app.duo.closeWaiting()
    if(this.page==='duoFinish'){this.app.duo.disconnect();return}
    if(this.history.length){
      const [p,i]=this.history.pop()
      this.show(p,i)
    }else if(this.page==='finish'&&this.app.state.competing)this.act('home')
    else if(this.page==='finish')this.app.restart()
    else this.close()
  }
  close(){
    this.page=''
    this.dress('')
    this.history=[]
    this.root.hidden=true
    this.root.replaceChildren()
    this.app.clearInput()
    this.app.audio.paused(false)
    $('hud').hidden=this.app.hideHud
    this.app.invalidate()
  }
  build(entering=false){
    const {state:s,prefs:p}=this.app
    const event=s.racing||s.competing
    this.root.classList.toggle('enter',entering)
    const labelsMap={lobby:'Private drive',duoFinish:'Punta Stella',exitPair:'End drive?',pause:'Pause',race:'Road race',standings:'Standings',endRace:'Leave race',settings:'Settings',garage:'Garage',workshop:'Design',controls:'Controls',route:'The route',lookouts:'Scenic starts',viewpoint:'Travel',trial:'Time trial',finish:'Finish',splits:'Sector times',restart:'Restart',endTrial:'Leave trial',travel:'Travel',bookmark:'Continue'}
    const km=km=>(km*(p.imperial?.621371:1)).toFixed(1)+(p.imperial?' mi':' km')
    const car=lineup[s.carId]
    const activeIndex=Math.max(0,MAPS.indexOf(activeMap))
    const stageInfo=mapMeta(activeMap,activeIndex)
    const mark=this.app.journey.option(s)
    const bookmark=mark?row('bookmark','Saved drive','pin',km(mark/1000)):''
    const times=s.sectorTimes.length?row('splits','Sector times','flag'):''
    const normalHints=hints(['resume','Drive','W'],['select','Select','Enter'],['back','Back','Esc'])
    const backHint=hints(['select','Select','Enter'],['back','Back','Esc'])
    let body='',footer=normalHints,customFrame=false
    if(this.page==='home'){
      body=homeMarkup()
      customFrame=true
    }
    if(this.page==='play'){
      const rows=s.pair?[['resume','Keep driving','wheel'],['exitPair','End drive','power']]:
        event?[['resume',s.competing?'Resume race':'Resume trial','flags'],[s.competing?'endRace':'endTrial',s.competing?'Leave race':'Leave trial','power']]:
        [['race','Road race','flags'],['trial','Time trial','stopwatch'],['resume','Free drive','wheel'],
          ...(mark?[['bookmark','Saved drive','pin',km(mark/1000)]]:[]),...(circuit?[]:[['route','Route map','pin']])]
      body=playMarkup([...rows,['back','Back','tyre']],MAPS.map(m=>({id:m.id,name:m.name,note:km(m.length/1000),active:m===activeMap})))
      customFrame=true
    }
    if(this.page==='name'){
      body=nameMarkup(p.name,!p.name)
      customFrame=true
    }
    if(this.page==='shop'){
      body=messageMarkup('Online shop','The shop is not open yet. Every car, paint and livery is already free in the garage.',[['customize','Open garage','turbo'],['back','Back','tyre']])
      customFrame=true
    }
    if(this.page==='notice'){
      body=messageMarkup(...this.notice)
      customFrame=true
    }
    if(this.page==='quit'){
      body=messageMarkup('Quit','Leave the paddock? Your garage, settings and best times are saved on this device.',[['back','Stay','flags'],['quitNow','Quit game','power']])
      customFrame=true
    }
    if(this.page==='bye'){
      body=messageMarkup('See you on track','Everything is saved. You can close this tab now.',[['home','Main menu','tyre']],false)
      customFrame=true
    }
    if(this.page==='pause'){
      const challenge=s.competing?row('standings','Standings','chequers',s.race.place+' / '+s.race.total)+row('endRace','Leave race','road'):
        (s.racing?'':row('race','Road race','chequers'))+row('trial',s.racing?'Leave time trial':'Time trial','timer')
      body='<nav>'+row('resume','Resume','resume')+(event&&s.started?'':row('garage','Change car','car'))+
        (!event&&!circuit&&this.app.duo.online?row('lobby','Private drive','duo'):'')+bookmark+(circuit?'':row('route','Route map','pin'))+mapRow()+challenge+times+
        row('photo','Photo mode','photo')+row('settings','Settings','tune')+row('controls','Controls','controls')+row('restart','Restart','restart')+row('home','Main menu','flag')+'</nav>'
      if(s.pair){
        const t=s.pair.peer
        body='<nav>'+row('resume','Resume','resume')+
          (t.active?row('duo-regroup','Regroup','duo'): '')+
          row('photo','Photo mode','photo')+row('settings','Settings','tune')+row('controls','Controls','controls')+
          row('exitPair','End private drive','close')+'</nav>'
      }
      footer=hints(['select','Select','Enter'],['resume','Resume','Esc'])
      if(matchMedia('(pointer:coarse)').matches){
        const shortcuts=[['repairDrive','Repair','R']]
        if(!event)shortcuts.unshift(['pilotDrive',s.autopilot?'Stop cruise':'Cruise','V'])
        footer=hints(...shortcuts)
      }
    }
    if(this.page==='lobby'){
      body=this.app.duo.markup(adjust)
      footer=this.app.duo.waiting?(!this.app.duo.busy?'':hints(['back','Cancel','Esc'])):hints(['back','Back','Esc'])
    }
    if(this.page==='duoFinish'||this.page==='exitPair'){
      const done=this.page==='duoFinish'
      body='<div class="stack"><p class="driveNote">'+(done?'You reached the lighthouse. Stay connected while the other car finishes, or end the drive for both cars.':'Both drivers will return to solo mode.')+'</p>'+
        (done?'':row('resume','Keep driving','resume'))+row('duo-leave','End for both','close')+'</div>'
      footer=done?'':backHint
    }
    if(this.page==='controls'){
      const keys=[['Accelerate',['W','↑']],['Brake / Reverse',['S','↓']],['Steer',['A','D','←','→']],['Handbrake',['Space']],['Nitro (circuits)',['Shift']],['Paddles down / up',['Z','X']],['Recover & repair',['R']],['Camera',['C']],['Look left / right',['Q','E']],['Look back',['B']],['Cruise',['V']],['Photo mode',['P']],['Toggle HUD',['H']],['Sound / Next song',['M','N']],['Fullscreen',['F']],['Pause',['Esc']]]
      body='<div class="stack">'+stats(keys.map(([name,keys])=>[name,keys.map(v=>'<kbd>'+v+'</kbd>').join('')]))+'<div class="detail">Controller · Left stick to steer. Triggers for throttle and brake. Right stick to look around or pull it down to look back. LB and RB shift in Paddles mode. Nitro on LB (automatic) or R3. A for the handbrake, Y for camera, X for recovery and Menu to pause. In Photo mode, press C to cycle through three exterior views and four cabin views. Use F and G or LB and RB for aperture and focus.</div></div>'
      if(matchMedia('(pointer:coarse)').matches){
        const sliding=p.steering===0
        body='<div class="stack touchGuide">'+
          [['steer','Steer',sliding?'Slide the wheel left or right. Release to centre it.':'Hold either direction. Slide between the two buttons to turn.'],
          ['brake','Pedals','Press the tall pedal for power or the wide one to brake. Hold the brake at a stop to reverse. Slide down to ease off.'],
          ['rear','Cameras','Tap the viewfinder to switch views. Hold the mirror to look behind you.'],
          ['tune','Customise','Open Settings and select Touch to move the pedals or change steering and control size.'],
          ['restart','Repair','Tap a damage warning to repair your car. You can also choose Repair from Pause.']].map(([pic,title,desc])=>
            '<div>'+icon(pic)+'<div><b>'+title+'</b><p>'+desc+'</p></div></div>').join('')+'</div>'
      }
      footer=hints(['back','Back','Esc'])
    }
    if(this.page==='settings'){
      body=preferenceRows(this.app,labels,this.group)
      footer=hints(['nextTab','Category','Q / E'],['decrease','Less','←'],['increase','More','→'],['controls','Controls','C'],['back','Back','Esc'])
    }
    if(this.page==='garage'){
      const paint=p.paints[s.carId]
      const spec=carSpecMeta(s.carId)
      const key=(id,label,letter)=>'<button data-action="'+id+'"><span>'+pad(letter)+label+'</span></button>'
      const strip=garage.map(i=>{
        const item=lineup[i],hex=colours[p.paints[i]]?.[1]??'#c81d25',on=s.carId===i
        return '<button class="row carCard'+(on?' activeCar':'')+'" data-action="car-'+i+'" aria-label="'+item.name+'">'+
          (on?'<span class="carTag">Selected <b>//</b> <em>'+item.name+'</em></span>':'')+carThumb(i,hex)+'</button>'
      }).join('')
      body='<div class="stageLogo"><img src="'+asset('./brand/logo-clean.png')+'" alt="TopCar Racing" draggable="false"></div>'+
        '<h1 class="slab stageTitle"><span>Select car <b>//</b> Garage</span></h1>'+
        '<section class="slab carPlate"><i class="treadLine"></i><h2>'+car.name+'</h2><span class="dorsal">'+spec.dorsal+'</span>'+
          '<p>'+[spec.drivetrain,spec.aspiration].join(' <b>//</b> ')+' <b>//</b> '+spec.carClass.replace(/ (\w)$/,' <b>$1</b>')+'</p><i class="treadLine low"></i></section>'+
        '<section class="slab carStats">'+renderStatBars(s.carId,p.imperial)+'</section>'+
        '<section class="slab liveryBar"><span>Livery</span><button class="step" data-action="prevPaint" aria-label="Previous paint">◀</button><div class="swatches">'+
          colours.map(([label,hex],i)=>'<button data-action="paint-'+i+'" aria-label="'+label+'" title="'+label+'" class="swatch '+(i===paint?'on':'')+'" style="--color:'+hex+'"></button>').join('')+
          '</div><button class="step" data-action="nextPaint" aria-label="Next paint">▶</button></section>'+
        '<div class="reel"><i class="treadLine"></i><button class="step" data-action="prevCar" aria-label="Previous car">'+icon('left',22)+'</button><div class="reelCars">'+strip+'</div>'+
          '<button class="step" data-action="nextCar" aria-label="Next car">'+icon('arrow',22)+'</button></div>'+
        '<button class="slab driverTag" data-action="rename" title="Change name (N)"><span>Driver <b>//</b> '+(p.name||'Player 1')+' '+pad('N')+'</span></button>'+
        '<div class="hints stageKeys">'+key('confirmCar',this.entry?'Race':'Select','A')+key('nextPaint','Livery','Y')+key('workshop','Design','X')+key('back','Back','B')+'</div>'
      customFrame=true
    }
    if(this.page==='workshop'){
      const paint=p.paints[s.carId]
      const order=p.designs[s.carId]
      body='<div class="stack"><div class="kicker">Verona &nbsp; / &nbsp; '+car.name+'</div><div class="subhead">'+colours[paint][0]+(order[0]===2?' &nbsp; Nº '+raceNumbers[shellOf(s.carId)]:'')+'</div>'+
        '<div class="swatches">'+colours.map(([label,hex],i)=>'<button data-action="paint-'+i+'" aria-label="'+label+'" title="'+label+'" class="swatch '+(i===paint?'on':'')+'" style="--color:'+hex+'"></button>').join('')+'</div>'+
        adjust('repaint','Colour',colours[paint][0])+
        designOptions.map((choices,i)=>adjust('order-'+i,['Livery','Finish','Wheels'][i],choices[order[i]])).join('')+
        row('factory','Restore original','restart')+'</div>'
      footer=hints(['decrease','Prev','←'],['increase','Next','→'],['front','Rotate','C'],['back','Done','Esc'])
    }
    if(this.page==='route'){
      body='<div class="stack"><div class="kicker">Passo Sera &nbsp; / &nbsp; '+km(24)+'</div><canvas id="routeMap" width="932" height="224"></canvas>'+bookmark+
       (event?'':row('lookouts','Scenic starts','view',icon('arrow',15)))+
       sections.map((v,i)=>row('sector-'+i,v.name,'#0'+(i+1),km(i*4))).join('')+
       '<p class="detail">'+(event?'Finish or leave the event to start from a different section.':'Choose a section to start a new drive there.')+'</p></div>'
      footer=backHint
    }
    if(this.page==='lookouts'){
      body='<div class="stack"><div class="kicker">Passo Sera &nbsp; / &nbsp; '+km(24)+'</div>'+
        lookouts.map(({d,name},i)=>row('site-'+i,name,'#'+String(i+1).padStart(2,'0'),km(d/1000))).join('')+'</div>'
      footer=backHint
    }
    if(this.page==='viewpoint'){
      const site=lookouts[this.site]
      body='<div class="stack"><div class="kicker">'+site.section+' &nbsp; / &nbsp; '+km(site.d/1000)+'</div><div class="subhead">'+site.name+'</div>'+
        '<div class="detail">'+site.description+'</div><br>'+row('siteNow','Start drive','resume')+row('back','Back','left')+'</div>'
      footer=backHint
    }
    if(this.page==='race'){
      const briefingLeft='<div class="briefingSide"><div class="frameTop">'+brandLogo()+'<h1 class="titleStroke">Carrera</h1></div>'+
        '<div class="briefingCard inkFrame">'+
        '<div class="briefingStage">'+stageInfo.stageCode+' · '+activeMap.name+'</div>'+
        '<div class="briefingPill">CONDICIONES</div>'+
        '<div class="briefingCond">'+
          '<div class="condRow"><span>DISTANCIA</span><span class="condArrow">-&gt;</span><strong>'+km(LENGTH/1000)+'</strong><span class="condBadge">'+stageInfo.modeBadge+'</span></div>'+
          '<div class="condRow"><span>SUPERFICIE</span><span class="condArrow">-&gt;</span><strong>'+stageInfo.surface+'</strong><span class="condBadge">'+stageInfo.elevBadge+'</span></div>'+
          '<div class="condRow"><span>CLIMA</span><span class="condArrow">-&gt;</span><strong>'+stageInfo.weather+'</strong><span class="condBadge">'+stageInfo.timeBadge+'</span></div>'+
        '</div>'+
        '<div class="briefingPill">PARRILLA DE SALIDA</div>'+
        raceTable(s,p,'briefing')+'</div>'+
        '<div class="briefingControls">'+
          '<div class="briefingFooter">'+row('raceNow','Iniciar carrera','chequers')+row('back','Volver','left')+'</div>'+
          '<div class="briefingDifficulty">'+adjust('set-difficulty','Difficulty',difficultyNames[p.difficulty])+'</div>'+
        '</div></div>'
      const briefingRight='<div class="briefingRight">'+
        '<div class="titleStroke">Telemetría <b>//</b> Mapa de etapa</div>'+
        '<canvas id="stageTelemetryMap" width="620" height="390"></canvas></div>'
      body='<div class="panel">'+briefingLeft+briefingRight+'</div>'
      customFrame=true
    }
    if(this.page==='standings'){
      body='<div class="stack"><div class="kicker">'+difficultyNames[s.race.difficulty]+' &nbsp; / &nbsp; '+km(LENGTH/1000)+'</div><div class="subhead">'+(s.finished?raceResult(s):timeStr(s.timing))+'</div>'+
        raceTable(s,p)+row('back','Back','left')+'</div>'
      footer=backHint
    }
    if(['restart','trial','endTrial','endRace','travel','bookmark'].includes(this.page)){
      const message={
        restart:['Back to the start','This will restart the entire route.','Restart','restartNow'],
        trial:[circuit?sections.length+' laps against the clock.':'One road. Six sectors.','Drive all '+km(LENGTH/1000)+' to '+finishName+' against the clock. Traffic and cruise are off. Impacts and recoveries add time. The clock starts on throttle.','Start time trial','trialNow'],
        endRace:['Switch to free drive','End this race and continue from here in a repaired car.','Leave race','endRaceNow'],
        endTrial:['Switch to free drive','End this attempt and continue driving from here.','Leave time trial','endTrialNow'],
        bookmark:[sections[Math.floor(mark/STAGE)].name,'Pick up at '+km(mark/1000)+' in the '+car.name+'. You’ll start parked with a repaired car.','Continue drive','bookmarkNow'],
        travel:[sections[this.choice||0].name,'Start a new drive here with your current car and paint.','Start drive','travelNow']
      }[this.page]
      const line=this.app.trial.target(p.rival)
      const rival=line===this.app.trial.best&&line?'Best ghost':line?(p.rival===0?'Auto':'Pace car'):'Off'
      body='<div class="stack"><div class="subhead">'+message[0]+'</div><div class="detail">'+message[1]+'</div>'+
        (this.page==='trial'?stats([['Personal best',p[recordKey(activeMap.id)]?timeStr(p[recordKey(activeMap.id)]):'—']]):'<br>')+
        row(message[3],message[2],'resume')+(this.page==='trial'?adjust('set-rival','Rival',rival+(line?' · '+timeStr(line.duration):'')):'')+row('back','Back','left')+'</div>'
      footer=backHint
    }
    if(this.page==='splits'){
      body='<div class="stack"><div class="kicker">'+(s.competing?'Road race':s.racing?'Time trial':'Free drive')+' &nbsp; / &nbsp; '+car.name+'</div>'+
        this.app.sectors.table(s,this.app.trial,p)+row('back','Back','left')+'</div>'
      footer=backHint
    }
    if(this.page==='finish'&&s.competing){
      const h=s.race.place===1?'Winner':s.race.place+' of '+s.race.total
      labelsMap.finish=h
      const header='<header class="resultsHeader"><h1><span>Resultados de</span> <b>Carrera</b></h1>'+
        '<p class="resultsStrip">'+sparkGlyph()+'<i class="treadMark"></i><span><b>Top '+s.race.total+' • Standings</b> <b>//</b> '+stageInfo.stageCode+': '+activeMap.name+'</span><i class="treadMark"></i>'+sparkGlyph()+'</p></header>'
      const key=(id,label,letter)=>'<button class="row" data-action="'+id+'">'+pad(letter)+'<span>'+label+'</span></button>'
      const actions='<div class="resultsActions"><i class="treadMark"></i>'+[key('nextRace','Continuar','A'),key('restartNow','Repetir','X'),times?key('splits','Detalles','Y'):'',key('photo','Foto','P'),key('home','Salir','B')].filter(Boolean).join('<i class="sep">//</i>')+'<i class="treadMark"></i></div>'
      body='<div class="panel">'+header+'<div class="resultsBoardWrap">'+raceTable(s,p,'finish')+'</div>'+actions+'</div>'
      customFrame=true
    }else if(this.page==='finish'){
      body='<div class="stack"><div class="kicker">'+(s.racing?(this.app.record?'New personal best':'Time trial'):'Drive complete')+'</div><div class="subhead">'+finishName+'</div>'+
        stats([['Distance',km((LENGTH-s.entry)/1000)],['Time',timeStr(s.timing)],['Peak speed',Math.round(s.peak*(p.imperial?.621371:1))+(p.imperial?' mph':' km/h')],s.racing?['Penalties','+'+s.penalty+' s']:['Overtakes',String(s.passes)]])+
        row('restartNow',s.racing?'Retry trial':'Drive again','restart')+times+(s.racing?row('freeNow','Free drive','road'):row('trialNow','Time trial','timer'))+row('photo','Photo mode','photo')+(s.racing||circuit?'':row('route','Route map','pin'))+'</div>'
      footer=hints(['select','Select','Enter'])
    }
    if(this.page==='photo'){
      const seated=!!this.orbit.seat
      const title=photoLabels[this.photoIndex]+(seated?' · Drag to look around':' · Drag to orbit')
      const focus=seated?cabinFocus:focusLabels
      this.root.innerHTML='<div class="tip">'+title+' &nbsp; · &nbsp; Scroll or pinch to zoom</div>'+
        // Circuits draw no depth of field.
        (circuit?'':'<div class="focusRing"><button data-action="aperture" aria-label="Aperture" title="Aperture (F)">'+icon('iris',18)+apertures[this.orbit.aperture]+'</button>'+
        (this.orbit.aperture?'<button data-action="focus" aria-label="Focus distance" title="Focus distance (G)">'+icon('view',17)+focus[this.orbit.focus]+'</button>':'')+'</div>')+'<div class="hints">'+
        [['front','view','Camera'],['set-sky','sun','Light'],['download','save','Save photo'],['back','close','Exit']].filter(([a])=>!(circuit&&a==='set-sky'))
          .map(([a,glyph,label])=>'<button data-action="'+a+'">'+icon(glyph)+' '+label+'</button>').join('')+'</div>'
    }else if(customFrame){
      this.root.innerHTML=body
    }else{
      const meta=car.name+'<i></i><span class="dim">'+km(s.d/1000)+'</span>'
      this.root.innerHTML='<div class="panel">'+brand+'<h1>'+labelsMap[this.page]+'</h1>'+body+'</div><div class="breadcrumb">'+meta+'</div>'+footer
    }
    if(this.page==='name'&&entering&&!matchMedia('(pointer:coarse)').matches)$('driverName').select?.()
    if(this.page==='lobby')this.app.duo.bind()
    if(this.page==='route')drawRoute(s,p.imperial,mark)
    if(this.page==='race')drawStageTelemetryMap($('stageTelemetryMap'),activeMap)
    this.items=Array.from(this.root.querySelectorAll('.row'))
    // Keep headings visible on short screens when opening a page. Otherwise
    // scrolling the first action into view skips the brief above a race grid.
    this.highlight(this.index,false,this.index!==0)
  }
  highlight(i,notify=true,scroll=true){
    if(!this.items?.length)return
    const len=this.items.length
    i=(i+len)%len
    if(i!==this.index&&notify)this.app.audio.cue('tap')
    this.index=i
    this.items.forEach((b,k)=>b.classList.toggle('selected',k===i))
    if(this.page==='settings'){
      const [, ,help]=groups[this.group][1][i]
      const text=this.root.querySelector('.optionHelp')
      if(text)text.textContent=help
    }
    if(scroll&&this.page!=='splits'&&!facePages.has(this.page))this.items[i].scrollIntoView({block:'nearest'})
  }
  // On the full-screen pages up and down walk the list. The cards and the
  // corner buttons share one line below it, walked with left and right.
  roam(dx,dy){
    const {items,index}=this
    const list=[],line=[]
    items.forEach((b,i)=>{
      // Small screens hide some of them.
      if(b.checkVisibility?.()!==false)(b.closest('.feed,.social')?line:list).push(i)
    })
    const at=list.indexOf(index),last=list[list.length-1]
    if(at<0){
      const next=line[line.indexOf(index)+dx]
      if(dy)this.highlight(dy<0?last:list[0])
      else if(next!==undefined)this.highlight(next)
      else if(dx<0)this.highlight(last)
    }else if(line.length&&(dx>0||dy>0&&index===last)){
      const active=line.find(i=>items[i].classList.contains('active'))
      this.highlight(active??(line.length>3?line[1]:line[0]))
    }else if(dy)this.highlight(list[(at+dy+list.length)%list.length])
  }
  move(step){
    if(facePages.has(this.page)){this.roam(0,step);return}
    if(this.page==='photo'){
      if(this.app.saving)return
      this.orbit.pitch+=step*.055
      if(this.orbit.seat)limitView(this.orbit)
      else this.orbit.pitch=clamp(this.orbit.pitch,.034,1.36)
      this.app.invalidate()
    }else if(!this.items?.length||this.page==='splits'){
      const box=this.root.querySelector('.stack')
      if(box)box.scrollTop+=step*64
    }else this.highlight(this.index+step)
  }
  key(code){
    if(this.page==='name'&&!this.app.prefs.name&&code==='Escape')return
    if(this.page==='settings'&&(code==='KeyQ'||code==='KeyE')){
      this.act('tab-'+((this.group+groups.length+(code==='KeyQ'?-1:1))%groups.length))
      return
    }
    if(code==='Escape'||code==='KeyP'&&this.page==='photo'){this.act('back');return}
    if(this.page==='photo'&&(code==='KeyF'||code==='KeyG')){
      this.act(code==='KeyF'?'aperture':'focus');return
    }
    if(this.page==='home'&&(code==='KeyG'||code==='KeyP')){
      this.act(code==='KeyG'?'customize':'photo');return
    }
    // The badges on screen are the buttons of a pad; the same letters work on
    // a keyboard. A pad reports X, Y and B as KeyR, KeyC and Escape.
    if(facePages.has(this.page)){
      const pad=this.app.input?.controller
      if(this.page==='home'){
        if(code==='KeyB'||pad&&code==='Escape'){this.act('news');return}
        if(code==='KeyY'||pad&&code==='KeyC'){this.act('friends');return}
        if(code==='KeyX'||pad&&code==='KeyR'){this.act('shop');return}
      }else if(code==='KeyB'){this.act('back');return}
      if(code==='KeyA'){this.act('select');return}
    }
    if(code==='KeyC'&&this.page==='settings'){this.act('controls');return}
    // En el garaje los autos van en fila: izquierda y derecha cambian de auto,
    // arriba y abajo de pintura. El mando manda X, Y y B como KeyR, KeyC y Escape.
    if(this.page==='garage'){
      const name={ArrowLeft:'prevCar',KeyA:'prevCar',ArrowRight:'nextCar',KeyD:'nextCar',ArrowUp:'prevPaint',KeyW:'prevPaint',ArrowDown:'nextPaint',KeyS:'nextPaint',
        KeyY:'nextPaint',KeyC:'nextPaint',KeyX:'workshop',KeyR:'workshop',KeyN:'rename',KeyB:'back',Enter:'confirmCar',Space:'confirmCar',KeyQ:'turnLeft',KeyE:'turnRight'}[code]
      if(name)this.act(name)
      return
    }
    if(this.page==='finish'&&this.app.state.competing){
      const name={KeyX:'restartNow',KeyR:'restartNow',KeyY:'splits',KeyC:'splits',KeyP:'photo',KeyB:'home',ArrowLeft:'left',ArrowRight:'right'}[code]
      if(name==='left'||name==='right'){this.move(name==='left'?-1:1);return}
      if(name){if(name!=='splits'||this.app.state.sectorTimes.length)this.act(name);return}
    }
    if(code==='KeyC'&&['photo','workshop'].includes(this.page)){this.act('front');return}
    if(code==='KeyW'&&this.page==='pause'){this.act('resume');return}
    if(code==='ArrowDown'||code==='KeyS')this.move(1)
    if(code==='ArrowUp'||code==='KeyW')this.move(-1)
    if(code==='ArrowLeft'||code==='KeyA')this.act('decrease')
    if(code==='ArrowRight'||code==='KeyD')this.act('increase')
    if(code==='Enter'||code==='Space')this.act(this.page==='photo'?'download':'select')
    if(this.page==='photo'&&(code==='Equal'||code==='NumpadAdd'))this.zoom(-2)
    if(this.page==='photo'&&(code==='Minus'||code==='NumpadSubtract'))this.zoom(2)
  }
  async act(name,step=1){
    const app=this.app,p=app.prefs,s=app.state
    const event=s.racing||s.competing
    if(this.busy||this.page==='photo'&&app.saving&&name!=='back'&&name!=='resume')return
    if(this.page==='settings'&&name==='nextTab')name='tab-'+((this.group+1)%groups.length)
    if(this.page==='settings'&&name.startsWith('tab-')){
      const index=Number(name.slice(4))
      if(groups[index]){
        this.group=index;this.index=0;this.build();app.audio.cue('tap')
      }
      return
    }
    if(name.startsWith('duo-')){
      app.audio.cue('tap')
      await app.duo.act(name.slice(4),step)
      return
    }
    if(name==='multiplayer'||name==='friends'){
      const passo=MAPS[0]
      if(event||s.pair)this.tell('Multiplayer',s.pair?'You are already in a private drive.':'Finish or leave the event before opening a private drive.',[['play','Back to the race','flags'],['back','Back','tyre']])
      else if(!app.duo.online)this.tell('Multiplayer','Private drives need the online version of the game.',[['play','Race solo','flags'],['back','Back','tyre']])
      else if(circuit)this.tell('Multiplayer','Private drives for two run on '+passo.name+'. Change track to invite a friend or join with a code.',[['privateDrive','Go to '+passo.name,'pin'],['back','Back','tyre']])
      else{
        if(name==='friends'&&!app.duo.link)app.duo.joinForm=true
        this.go('lobby')
      }
      return
    }
    if(name==='privateDrive'){changeMap(MAPS[0].id,'lobby');return}
    if(name==='lobby'&&(event||s.pair||circuit||!app.duo.online))return
    if(name==='rename'||name==='set-name'){this.go('name');return}
    if(name==='saveName'){
      if(this.page!=='name')return
      const first=!p.name
      p.name=cleanName($('driverName').value)||p.name||'Player 1'
      app.save()
      app.audio.cue('confirm')
      if(first)this.show('home')
      else this.back()
      return
    }
    if(this.page==='garage'){
      if(name==='prevCar'||name==='nextCar'){
        const at=garage.indexOf(s.carId),n=garage.length
        app.audio.cue('tap')
        await this.act('car-'+garage[(at+(name==='nextCar'?1:-1)+n)%n])
        return
      }
      if(name==='prevPaint'||name==='nextPaint'){
        await this.act('paint-'+((p.paints[s.carId]+colours.length+(name==='nextPaint'?1:-1))%colours.length))
        return
      }
      if(name==='turnLeft'||name==='turnRight'){
        this.orbit.azimuth+=name==='turnLeft'?-.26:.26
        app.invalidate()
        return
      }
      // Con una carrera en espera, elegir el auto lleva a la parrilla.
      if(name==='confirmCar'){
        app.audio.cue('confirm')
        if(this.entry)this.go(this.entry)
        else this.back()
        return
      }
    }
    if((name==='race'||name==='trial'&&!s.racing)&&!event&&!s.pair){
      app.audio.cue('confirm')
      this.entry=name
      this.go('garage',s.carId)
      return
    }
    if(name==='customize'){
      if(s.pair||event&&s.started)this.tell('Customize','The car is locked while an event is running. Finish or leave it to open the garage.',[['play','Back to the race','flags'],['back','Back','tyre']])
      else{this.entry='';this.act('garage')}
      return
    }
    if(name==='news'){
      const start=this.items.findIndex(b=>b.classList.contains('news'))
      const now=this.index-start
      this.highlight(start+(now>=0&&now<news.length?(now+1)%news.length:1))
      return
    }
    if(name.startsWith('news-')){
      const item=news[Number(name.slice(5))]
      if(!item)return
      if(item.map){
        if(item.map===activeMap.id)this.go('play')
        else changeMap(item.map,'play')
      }else{
        if(!(s.pair||event&&s.started)){
          this.busy=true
          try{await app.select(carIndex(item.car))}finally{this.busy=false}
        }
        this.act('customize')
      }
      return
    }
    if(name==='quitNow'){
      app.save()
      window.close()
      // Browsers only close tabs opened by a script.
      this.show('bye')
      return
    }
    if(name==='back'&&this.page==='home'){app.audio.cue('back');this.go('quit');return}
    if(name==='back'&&this.page==='bye')name='home'
    // Una carrera terminada se cierra al salir: si no, el garaje y la parrilla seguirían bloqueados.
    const over=s.competing&&s.finished
    if(name==='nextRace'){
      if(!over)return
      app.audio.cue('confirm')
      app.restart(0,'drive')
      this.show('home')
      this.go('play')
      return
    }
    if(name==='home'){
      if(over)app.restart(0,'drive')
      this.history=[]
      this.show('home')
      return
    }
    if(name.startsWith('map-')){
      const id=name.slice(4)
      if(id===activeMap.id)this.highlight(0)
      else if(MAPS.some(m=>m.id===id))changeMap(id,'play')
      return
    }
    if(name==='nextMap'){
      const next=MAPS[(MAPS.indexOf(activeMap)+1)%MAPS.length]
      changeMap(next.id)
      return
    }
    if(s.pair&&['set-traffic','set-sky','set-weather','set-cinematic','set-rival','garage','route','race','trial','restart','restartNow'].includes(name))return
    if(name==='select'){
      if(this.items[this.index])this.act(this.items[this.index].dataset.action,step)
      return
    }
    if(name==='increase'||name==='decrease'){
      const right=name==='increase'
      if(facePages.has(this.page))this.roam(right?1:-1,0)
      else if(this.page==='garage')this.act(right?'nextCar':'prevCar')
      else if(this.page==='photo'){
        this.orbit.azimuth+=right?.139:-.139;limitView(this.orbit);app.invalidate()
      }else if(this.page==='lobby'&&['duo-car','duo-sector'].includes(this.items[this.index]?.dataset.action))this.act('select',right?1:-1)
      else if(this.page==='settings'||this.page==='workshop'&&this.items[this.index]?.dataset.action!=='factory')this.act('select',right?1:-1)
      else if(this.page==='trial')this.act('set-rival',right?1:-1)
      else if(this.page==='race')this.act('set-difficulty',right?1:-1)
      return
    }
    if((name==='repairDrive'||name==='pilotDrive')&&this.page==='pause'){
      this.close()
      app.action(name==='repairDrive'?'recover':'pilot')
      return
    }
    if(name==='back'||name==='resume'){
      app.audio.cue('back')
      if(name==='back')this.back()
      else this.close()
      return
    }
    if(name==='aperture'||name==='focus'){
      if(this.page!=='photo'||app.saving||circuit||name==='focus'&&!this.orbit.aperture)return
      const n=name==='focus'?(this.orbit.seat?cabinFocus:focusLabels).length:apertures.length
      this.orbit[name]=(this.orbit[name]+step+n)%n
      this.build();app.invalidate();app.audio.cue('tap');return
    }
    if(name==='front'){
      if(this.page==='photo'){
        if(app.saving)return
        this.photoIndex=(this.photoIndex+1)%photoCount
        this.orbit=photoView(this.photoIndex,shellOf(s.carId),this.orbit)
        this.build()
      }else this.orbit.azimuth+=Math.PI
      app.invalidate();return
    }
    if(name==='download'){
      app.photo();app.audio.cue('confirm');return
    }
    if(name.startsWith('set-')){
      const key=name.slice(4)
      if(lockReason(app,key))return
      if(event&&(key==='traffic'||key==='cinematic'||key==='difficulty')||s.competing&&key==='rival')return
      if(key==='fullscreen'){await app.fullscreen()}
      else if(key==='sfx'||key==='music'){
        p[key]=clamp(Math.round(100*p[key]+step*5),0,100)/100
        p.muted=false
      }else if(labels[key]){
        const n=labels[key].length
        p[key]=(p[key]+step+n)%n
        if(key==='track'){app.audio.switchTrack(p.track);p.muted=false;if(!p.music)p.music=.35}
      }else if(key==='cinematic'){
        if(!event&&!app.reducedMotion.matches)p.cinematic=!p.cinematic
      }else if(key!=='traffic'||!event)p[key]=!p[key]
      app.applyPrefs()
      this.build();app.audio.cue('tap');return
    }
    app.audio.cue('confirm')
    if(event&&s.started&&(name.startsWith('car-')||name.startsWith('paint-')||name.startsWith('order-')||['factory','repaint','garage','workshop'].includes(name)))return
    if(event&&(name.startsWith('site-')||name.startsWith('sector-')||['siteNow','travelNow','bookmarkNow','race','raceNow','lookouts','trialNow'].includes(name)))return
    if(s.competing&&['trial','endTrial','endTrialNow'].includes(name))return
    if(!s.competing&&['endRace','endRaceNow','standings'].includes(name))return
    if(name==='raceNow'){app.restart(0,'race');return}
    if(name==='endRaceNow'){app.restart(s.d,'drive');return}
    if(name.startsWith('car-')){
      const id=Number(name.slice(4))
      this.busy=true
      try{await app.select(id);this.index=id;this.build()}finally{this.busy=false}
      return
    }
    if(name==='factory'||name==='repaint'||name.startsWith('order-')){
      const id=s.carId
      if(name==='factory'){
        p.designs[id]=designFor()
        p.paints[id]=lineup[id].tint
      }else if(name==='repaint'){
        p.paints[id]=(p.paints[id]+step+colours.length)%colours.length
      }else{
        const slot=Number(name.slice(6)),n=designOptions[slot].length
        p.designs[id][slot]=(p.designs[id][slot]+step+n)%n
      }
      app.setPaint();this.build();return
    }
    if(name.startsWith('paint-')){
      p.paints[s.carId]=Number(name.slice(6))
      app.setPaint();this.build();return
    }
    if(name.startsWith('site-')){
      const i=Number(name.slice(5))
      if(Number.isInteger(i)&&lookouts[i]){this.site=i;this.go('viewpoint')}
      return
    }
    if(name==='siteNow'){
      const site=lookouts[this.site]
      if(site&&this.page==='viewpoint')app.restart(site.d,'drive')
      return
    }
    if(name.startsWith('sector-')){
      this.choice=Number(name.slice(7));this.go('travel');return
    }
    if(name==='trialNow'){app.restart(0,'trial');return}
    if(name==='freeNow'){app.restart(0,'drive');return}
    if(name==='endTrialNow'){s.mode='drive';app.trial.start(s);s.valid=false;s.penalty=0;app.applyPrefs();this.close();return}
    if(name==='restartNow'){app.restart();return}
    if(name==='bookmarkNow'){
      const d=app.journey.option(s)
      if(d)app.restart(d,'drive')
      else this.back()
      return
    }
    if(name==='travelNow'){app.restart(this.choice*STAGE,'drive');return}
    if(name==='garage'){this.entry='';this.go(name,s.carId)}
    else if(name==='trial'&&s.racing)this.go('endTrial')
    else this.go(name)
  }
}
