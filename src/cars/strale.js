// Strale 82. Unidades: metros, kg, rpm; marchas en km/h.
export default {
  id:'strale',
  shell:2, // carrocería, cabina y sonido que usa
  info:{name:'Strale 82',year:'1982',type:'Turbocharged V6',power:362,weight:1150,speed:278,grip:0.98,edge:0.955,tint:3},
  chassis:{wb:2.49,radius:0.334,front:0.484,height:0.528,inertia:1.47,drive:0,nose:2.215,tail:2.208,redline:7440,gears:[82,133,191,243,292],corner:10.1,aero:0.000089,delivery:0.235,spring:0.873,brakes:0.646,lock:0.524,boost:0.941},
  brakes:{front:3220,rear:2900,skin:0.132,link:172,duct:0.81,area:0.061,soft:395,hot:623,loss:0.533},
  tyres:{skimStart:34,fold:0.028},
  hub:{x:0.823,front:-1.177,rear:1.313},
  shiftTime:0.243,
  activeWing:false
}
