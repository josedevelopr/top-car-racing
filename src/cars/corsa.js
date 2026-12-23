// Corsa 6S. Unidades: metros, kg, rpm; marchas en km/h.
export default {
  id:'corsa',
  shell:0, // carrocería, cabina y sonido que usa
  info:{name:'Corsa 6S',year:'2025',type:'Twin-turbo flat six',power:518,weight:1510,speed:305,grip:1.08,edge:0.994,tint:0},
  chassis:{wb:2.54,radius:0.352,front:0.421,height:0.465,inertia:1.55,drive:0.34,nose:2.24,tail:2.274,redline:7850,gears:[72,113,159,204,248,283,318],corner:11.2,aero:0.000143,delivery:0.104,spring:1,brakes:0.604,lock:0.487,boost:0.994},
  brakes:{front:4650,rear:4070,skin:0.148,link:237,duct:1,area:0.082,soft:433,hot:698,loss:0.49},
  tyres:{skimStart:33,fold:0.019},
  hub:{x:0.842,front:-1.202,rear:1.338},
  shiftTime:0.151,
  activeWing:true
}
