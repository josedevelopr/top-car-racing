// Genera los recursos del menú (public/menu). Uso, desde la raíz del proyecto:
//   node tools/menu-art/build.mjs            todo
//   node tools/menu-art/build.mjs ink web    solo esas etapas
// Etapas: ink (texturas), icons, hero (foto), grit (grava), grade (etalonado de la
// foto con la grava), cards y web (conversión a WebP).
import {spawnSync} from 'node:child_process'
import {copyFileSync,existsSync,mkdirSync,readdirSync,statSync} from 'node:fs'
import {join} from 'node:path'

const app=process.env.BLENDER_APP||'/Applications/Blender.app/Contents'
const blender=join(app,'MacOS/Blender')
const resources=join(app,'Resources/5.2')
const python=join(resources,'python/bin/python3.13')
const raw='temp/menu',out='public/menu'
const stages=process.argv.slice(2)
const wants=name=>!stages.length||stages.includes(name)
function run(cmd,args){
  const r=spawnSync(cmd,args,{encoding:'utf8',maxBuffer:1<<26})
  if(r.status){console.error((r.stdout+r.stderr).split('\n').slice(-25).join('\n'));process.exit(1)}
  return r.stdout
}
const render=(script,...args)=>run(blender,['-b','--factory-startup','--python-exit-code','1','--python','tools/menu-art/'+script,'--',...args])

mkdirSync(raw,{recursive:true})
if(wants('ink'))run(python,['-I','tools/menu-art/ink.py',join(raw,'ink')])
if(wants('icons'))render('icons.py','out='+join(raw,'icons'),'size=384','samples=96')
if(wants('hero'))render('hero.py','out='+join(raw,'hero-photo.png'),'w=2560','samples=110')
if(wants('grit'))render('hero.py','pass=grit','out='+join(raw,'hero-grit.png'),'w=2560','samples=64')
if(wants('hero')||wants('grit')||wants('grade'))render('grade.py','photo='+join(raw,'hero-photo.png'),'grit='+join(raw,'hero-grit.png'),'out='+join(raw,'hero.png'))
if(wants('cards'))render('cards.py','out='+join(raw,'cards'),'samples=80')
if(wants('web')){
  mkdirSync(out,{recursive:true})
  const webp=(from,to,quality,...more)=>run('cwebp',['-quiet','-m','6','-q',String(quality),'-alpha_q','88',...more,join(raw,from),'-o',join(out,to+'.webp')])
  webp('hero.png','hero',82)
  for(const f of readdirSync(join(raw,'ink')).filter(f=>f.endsWith('.png')))webp('ink/'+f,f.slice(0,-4),f.startsWith('panel')||f==='dusk.png'||f==='podium.png'?70:82,...f==='dusk.png'||f==='podium.png'?['-resize','2000','0']:[])
  for(const f of readdirSync(join(raw,'icons')).filter(f=>f.endsWith('.png')))webp('icons/'+f,'icon-'+f.slice(0,-4),86,'-resize','256','0')
  for(const f of readdirSync(join(raw,'cards')).filter(f=>f.endsWith('.png')))webp('cards/'+f,f.slice(0,-4),84)
  // Las vistas de los circuitos son capturas del juego guardadas en temp/menu/tracks.
  const tracks=join(raw,'tracks')
  if(existsSync(tracks))for(const f of readdirSync(tracks).filter(f=>/\.(png|jpg)$/.test(f)))webp('tracks/'+f,'track-'+f.replace(/\.\w+$/,''),84,'-resize','704','0')
  mkdirSync('public/fonts',{recursive:true})
  copyFileSync(join(resources,'datafiles/fonts/NotoSansKhmer-VariableFont_wdth,wght.woff2'),'public/fonts/noto-sans.woff2')
  copyFileSync(join(app,'Resources/text/license/spdx/OFL-1.1.txt'),'public/fonts/OFL-1.1.txt')
  let total=0
  for(const f of readdirSync(out)){const {size}=statSync(join(out,f));total+=size;console.log(String(Math.round(size/1024)).padStart(5)+' KB  '+f)}
  console.log(Math.round(total/1024)+' KB en total')
}
