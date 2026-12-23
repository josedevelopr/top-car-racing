import {lineup,colours} from './motor.js'
import {raceGrid} from './race.js'
import {timeStr} from './route.js'
import {lengthLabel} from './hud.js'
import {carThumb} from './ui/home.js'
import {teamBadgeSvg,trophyGlyph,SLOT_ACCENTS} from './ui/identity.js'

// Banda de cada piloto: el color de su auto, llevado a un tono donde el texto blanco se lee.
const bands=['#56606e','#cf1f14','#cf7a00','#0c7a66','#8c8478','#2c3444','#1659ab','#8f1733']
// «A. Costa» → A. COSTA, con el apellido en negrita.
function fullName(name){
  const at=name.lastIndexOf(' ')
  return at<0?'<b>'+name+'</b>':name.slice(0,at)+' <b>'+name.slice(at+1)+'</b>'
}

// Keep finished times separate from the live distance to the leader.
// The field freezes the instant you cross. No invented times for cars behind.
export function raceTable(s,p,variant='default'){
  const grid=!s.competing
  const rows=grid?[...raceGrid,{name:'You',player:true,carId:s.carId}]:s.race.order
  const first=rows[0]
  const gap=r=>{
    if(grid)return ''
    if(r===first)return r.finishTime==null?'Leader':timeStr(r.finishTime)
    if(r.finishTime!=null)return '+'+(r.finishTime-first.finishTime).toFixed(3)+' s'
    const d=first.d-r.d
    if(d<.05)return 'Level'
    return lengthLabel(d,p.imperial)+(first.finishTime==null?'':' left')
  }
  if(variant==='briefing'){
    return '<table class="lapChart places"><thead><tr><th>Pos</th><th>Driver</th><th>Car</th><th>Slot</th></tr></thead><tbody>'+
      rows.map((r,i)=>{
        const accent=SLOT_ACCENTS[i%SLOT_ACCENTS.length]
        const label=r.player?(p.name||'You')+' // '+lineup[r.carId].name.toUpperCase():r.name
        return '<tr'+(r.player?' class="playerRow"':'')+' style="--slot-badge:'+accent.badge+'">'+
          '<td>'+(i+1)+'</td><th scope="row">'+label+'</th>'+
          '<td>'+(r.player?'':lineup[r.carId].name)+'</td>'+
          '<td><span class="posPill">P'+(i+1)+'</span></td></tr>'
      }).join('')+'</tbody></table>'
  }
  if(variant==='finish'&&!grid){
    return '<table class="lapChart places podiumBoard"><thead><tr><th>Car</th><th>Pos</th><th>Driver</th><th>Result</th><th>Team</th></tr></thead><tbody>'+
      rows.map((r,i)=>{
        const tint=r.player?p.paints[s.carId]:r.tint
        return '<tr'+(r.player?' class="playerRow"':'')+' style="--band:'+(bands[tint]??bands[1])+';--i:'+i+'">'+
          '<td class="carCell">'+carThumb(r.carId,colours[tint]?.[1]??'#c81d25','top')+'</td>'+
          '<td class="posCell'+(i<3?' p'+(i+1):'')+'"><span><em>'+String(i+1).padStart(2,'0')+' • </em>P'+(i+1)+'</span></td>'+
          '<th scope="row" class="driverCell">'+(i===0?trophyGlyph():'')+'<span>'+fullName(r.player?p.name||'You':r.name)+'</span></th>'+
          '<td class="metaCell">'+lineup[r.carId].name+' <span class="sep">//</span> '+gap(r)+'</td>'+
          '<td class="crestCell">'+teamBadgeSvg(r.grid-1)+'</td></tr>'
      }).join('')+'</tbody></table>'
  }
  return '<table class="lapChart places"><thead><tr><th>Pos</th><th>Driver</th><th>Car</th>'+
    (grid?'':'<th>'+(first.finishTime==null?'Gap':'Result')+'</th>')+'</tr></thead><tbody>'+
    rows.map((r,i)=>{
      const tint=r.player?p.paints[s.carId]:r.tint
      return '<tr'+(r.player?' class="playerRow"':'')+'><td>'+(i+1)+'</td><th scope="row">'+(r.player?p.name||'You':r.name)+'</th>'+
        '<td><i style="--paint:'+colours[tint][1]+'"></i>'+lineup[r.carId].name+'</td>'+
        (grid?'':'<td>'+gap(r)+'</td>')+'</tr>'
    }).join('')+'</tbody></table>'
}
export function raceResult(s){
  const r=s.race
  const pos=['Victory','2nd place','3rd place','4th place','5th place','6th place'][r.place-1]
  return '<span class="raceResult">'+pos+'</span> &nbsp; '+timeStr(s.timing)
}
