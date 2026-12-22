// El Hot Hatch #7 (Compacto Rally Grupo B/A AWD). Unidades: metros, kg, rpm; marchas en km/h.
export default {
  id:'hot_hatch',
  shell:2, // cabina/base auxiliar compatible para camara interior y trafico
  custom:true,
  info:{
    name:'El Hot Hatch #7',
    year:'1986',
    type:'Turbocharged inline-4 AWD rally',
    power:345,
    weight:1240,
    speed:242,
    grip:1.12,
    edge:0.9375,
    tint:4
  },
  chassis:{
    wb:2.560,
    radius:0.330,
    front:0.535,
    height:0.515,
    inertia:1.34,
    drive:0.45,
    nose:1.9975,
    tail:1.9975,
    redline:7600,
    gears:[58,94,132,172,212,248],
    corner:11.9,
    aero:0.000128,
    delivery:0.145,
    spring:1.06,
    brakes:0.625,
    lock:0.555,
    boost:1.04
  },
  brakes:{front:3850,rear:3250,skin:0.142,link:205,duct:0.95,area:0.072,soft:410,hot:660,loss:0.48},
  tyres:{skimStart:35,fold:0.024},
  hub:{x:0.797,front:-1.2775,rear:1.2825},
  shiftTime:0.128,
  activeWing:false
}
