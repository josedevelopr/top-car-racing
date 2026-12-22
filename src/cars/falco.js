// Falco R. Unidades: metros, kg, rpm; marchas en km/h.
export default {
  id:'falco',
  shell:1, // carrocería, cabina y sonido que usa
  info:{name:'Falco R',year:'2026',type:'Naturally aspirated V10',power:702,weight:1430,speed:335,grip:1.16,edge:1.04,tint:1},
  chassis:{wb:2.77,radius:0.364,front:0.438,height:0.412,inertia:1.624,drive:0,nose:2.305,tail:2.36,redline:8850,gears:[89,132,180,228,273,313,349],corner:12.4,aero:0.000196,delivery:0.068,spring:1.115,brakes:0.615,lock:0.441,boost:0.969},
  brakes:{front:5090,rear:4550,skin:0.167,link:316,duct:1.26,area:0.091,soft:527,hot:799,loss:0.43},
  tyres:{skimStart:30.5,fold:0.019},
  hub:{x:0.885,front:-1.317,rear:1.453},
  shiftTime:0.092,
  activeWing:false
}
