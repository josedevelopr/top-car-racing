// Dirección de arte del M01 Pacific Coast, traducida de docs/mapas/referencia/.
// Son datos: la geografía y la puesta de cada sector. El motor de circuitos
// (src/circuit/) los interpreta, así otro mapa solo necesita su propio archivo.
//
// Mundo en metros: x este, z sur, y arriba, mar en y=0. Las posiciones sobre la
// pista usan `s` (metros de vuelta) y `l` (lateral, + derecha). `side` es −1
// izquierda y +1 derecha; los tramos {from,to} pueden cruzar la meta.

// Caminos asfaltados del interior y del exterior; `yard` es hormigón.
const ROADS=[
  {kind:'yard',width:26,points:[[-116,-42],[-20,-42],[68,-42]]},
  {kind:'asphalt',width:6,points:[[-110,-46],[-150,-60],[-184,-94],[-182,-128],[-142,-147],
    [-92,-142],[-46,-149],[-18,-132],[18,-102],[52,-80],[64,-52]]},
  {kind:'asphalt',width:6,points:[[64,-48],[104,-62],[138,-98],[128,-140],[98,-174],[74,-210],
    [64,-250],[80,-290],[108,-316],[118,-346]]},
  {kind:'asphalt',width:6,points:[[-184,-96],[-238,-116],[-300,-130],[-362,-130],[-420,-124],
    [-480,-114],[-522,-90],[-530,-56],[-508,-22],[-470,-4]]},
  {kind:'asphalt',width:6,points:[[-204,64],[-80,40],[40,36],[146,42],
    [228,20],[244,-32]]}
]

export default {
  // Sol alto de mediodía claro al noreste, sobre el mar (referencia de
  // Jose: sombras cortas y duras); acimut desde el norte hacia el este.
  sun:{azimuth:.42,elevation:.92},
  // Línea de costa (tierra dentro). Norte, este y oeste dan al Pacífico.
  coast:[
    [-731,-138],[-733,-212],[-697,-224],[-645,-214],[-592,-228],[-545,-222],[-486,-206],[-420,-194],
    [-360,-192],[-322,-199],[-298,-216],[-278,-252],[-240,-302],[-194,-344],[-145,-373],[-90,-388],
    [-34,-394],[26,-399],[62,-452],[140,-458],[208,-450],[244,-424],[258,-378],[244,-322],
    [262,-276],[250,-214],[264,-150],[252,-92],[246,-44],[258,8],[298,52],[338,128],
    [318,236],[238,322],[40,372],[-220,392],[-452,370],[-620,282],[-706,190],[-716,96],
    [-672,42],[-650,4],[-668,-48],[-708,-100]
  ],
  // Tramos con playa (el resto cae en acantilado): [x, z, radio].
  beaches:[
    [250,-355,58],[252,-250,62],[258,-150,60],[248,-55,58],[300,60,70],[330,150,90],
    [96,-456,44],[-10,-414,26]
  ],
  // Cala interior con playa: queda a la izquierda al salir de la curva final.
  lagoons:[{x:-322,z:-72,rx:104,rz:42}],
  // Espina de roca en la isla de la horquilla.
  spines:[{from:[-679,-170],to:[-618,-163],width:6.5,height:10},
    // Peñasco en la isla de la bifurcación, tras los bidones.
    {from:[12,-359],to:[-34,-340],width:9,height:12}],
  // Acantilado continuo en el exterior de la curva final, con terraza al pie.
  walls:[{from:1896,to:2092,side:1,offset:13.5,height:17}],
  // Colinas: [x, z, radio x, radio z, altura sobre el mar].
  hills:[
    // Selva al sur de la recta: la pared derecha de la salida.
    [40,120,210,76,46],[-190,160,200,100,52],[-400,150,180,90,48],[150,150,110,110,34],
    [-40,260,300,130,66],[-330,300,260,120,58],
    // Ladera al exterior de la curva final, con público sobre la roca.
    [-560,110,90,70,36],[-640,40,56,64,27],
    // Cerro entre la Ruta A y la Ruta B.
    [-70,-292,70,58,49],[-138,-262,74,52,42],[-40,-240,50,54,36],[-205,-232,56,32,28],
    // Isla de roca dentro de la horquilla.
    [-646,-158,34,10,24],[-614,-144,40,16,27],[-590,-126,26,22,24],
    // Lomas del interior.
    [-430,-60,150,66,26],[110,-190,66,120,26],[105,-330,62,56,22],[-290,-90,80,60,24],
    [-450,-120,120,30,24]
  ],
  // Promontorios planos: [x, z, radio, cota].
  terraces:[[-668,-211,10,8.6]],
  // Acantilados con roca modelada a lo largo de la costa: tramos de la línea
  // [índice inicial, índice final] y altura de la pared.
  cliffs:[
    {from:0,to:8},{from:9,to:16},{from:16,to:18},{from:42,to:44},{from:39,to:42}
  ],
  // Farallones en el mar: [x, z, ancho, alto].
  stacks:[
    [-742,-120,21,25],[-724,-82,13,17],[-748,-196,11,13],[-756,-168,6,6],[-724,-246,9,8],[-600,-258,14,17],[-578,-272,6,7],
    [-452,-236,8,9],[-318,-252,13,15],[-262,-330,7,8],[-170,-398,10,9],[-92,-430,8,11],
    [14,-462,6,6],[268,-442,13,16],[296,-428,6,7],[286,-228,5,5],[-700,32,12,14],[-726,-70,8,9]
  ],
  // Cabos lejanos en el horizonte (silueta): [acimut, ancho, altura angular].
  headlands:[[1.5708,.95,.07],[3.1416,1.35,.085],[-2.25,.7,.075],[.62,.24,.035],[-.95,.16,.022]],
  // Cuánta selva cubre cada zona (0..1): el resto es césped, arena o roca.
  clearings:[
    // Paddock, boxes, aparcamiento y gradas.
    [-110,-34,125,26],[30,-44,96,30],[140,-30,40,28],
    // Escape y público de la horquilla.
    [-690,-165,45,42],[-668,-211,22,16],
    // Vista al mar desde el ramal y desde las calas.
    [-70,-392,118,13],[-178,-355,40,20],[34,-392,42,11],
    [-300,-28,112,28],[-400,-26,90,36],[-425,8,74,27]
  ],
  // Caminos de servicio y explanada del paddock, como en la vista aérea.
  roads:ROADS,
  paths:ROADS.map(road=>road.points),
  // Senderos de tierra de servicio en laderas abiertas (solo peso de grava
  // en el terreno y claro de flora; no tocan trazado ni física).
  dirtPaths:[
    [[-668,-211],[-645,-232],[-618,-248],[-590,-255]],
    [[70,-360],[105,-382],[145,-402]],
    [[-520,80],[-555,102],[-595,96],[-625,70]]
  ],
  // Coches aparcados en la explanada: [x, z, giro].
  parked:[[-96,-53,0],[-92,-53,0],[-84,-53,0],[-80,-53,0],[-68,-53,0],[-52,-53,0],
    [-48,-53,0],[-30,-53,0],[-18,-53,0],[-14,-53,0],[6,-53,0],[22,-53,0],[26,-53,0],[44,-53,0]],
  // Arco natural sobre la Ruta B: distancia sobre el ramal.
  arch:{branch:'route-b',at:92},

  // Franjas llanas a la cota de la pista (boxes y tribunas).
  aprons:[
    {from:2405,to:118,side:-1,width:38},
    {from:150,to:232,side:-1,width:20},
    {from:2095,to:2200,side:-1,width:22},
    {from:1884,to:2104,side:1,width:13}
  ],
  // Cierres sobre el muro; donde no se indica nada hay baranda de doble onda.
  barriers:[
    {side:-1,kind:'blocks',from:2405,to:126},
    {side:1,kind:'tyres',color:'black',from:158,to:216},
    {side:1,kind:'blocks',from:815,to:884},
    {side:1,kind:'tyres',color:'redwhite',from:1640,to:1750},
    {side:1,kind:'wall',from:1750,to:1852},
    {side:-1,kind:'tyres',color:'black',from:1906,to:1922}
  ],
  // Mallas de protección con el remate curvado hacia la pista.
  fences:[
    {side:-1,from:58,to:150},
    {side:1,from:2440,to:232},
    {side:1,from:300,to:560},
    {side:-1,from:690,to:1060},
    {side:1,from:700,to:772},
    {side:1,from:1540,to:1850,back:1.25},
    {side:1,from:1852,to:2130},
    {side:-1,from:1870,to:2090}
  ],
  branchFences:[1],
  // Pianos rojos que se ven en las vistas además de los del trazado.
  curbs:[
    {side:-1,color:'red',from:2440,to:140},
    {side:1,color:'red',from:2440,to:140},
    {side:1,color:'red',from:726,to:772},
    {side:-1,color:'red',from:738,to:774}
  ],
  sandVerges:[
    {side:1,from:700,to:772},{side:-1,from:778,to:905},{side:-1,from:1850,to:2000}
  ],
  arrows:[733],
  gores:[{from:752,to:789,apex:5.4,left:1.9,right:7.2}],
  chevrons:[{from:1884,to:2072}],
  overheadA:905,
  boards:[{s:1531,side:1,name:'m130'},{s:1562,side:1,name:'m100'},{s:1652,side:1,name:'m10'}],
  turns:[
    {from:176,to:218,step:14,turn:-1,back:1.6},
    {from:506,to:536,step:15,turn:1},
    {from:1662,to:1718,step:14,turn:-1,back:2.6,height:2.35},
    {from:1976,to:2024,step:16,turn:-1,back:1.7}
  ],
  banners:[
    {side:-1,from:2441,to:110,step:14},
    {side:1,from:1658,to:1722,step:9},
    {side:1,from:116,to:150,step:9},
    {side:1,from:2110,to:2180,step:17}
  ],
  beachBanner:{s:266,side:1},

  // ----- Boxes a la izquierda de la recta -----
  pit:{
    from:2410,to:112,depth:20,lane:14,
    garages:[2427,2441,2455,2469,2483,2497,2511,8,22,36,50,64],
    tents:[[78,-18,[.9,.9,.88]],[87,-23,[.09,.09,.1]],[2416,-17,[.09,.09,.1]]],
    trucks:[[2424,-38,[.86,.86,.84]],[2430,-38,[.12,.2,.42]],[2436,-38,[.86,.86,.84]],
      [2452,-39,[.66,.1,.08]],[2458,-39,[.86,.86,.84]],[2486,-38,[.13,.13,.15]],[2492,-38,[.86,.86,.84]]]
  },
  // Tribuna principal cubierta tras los boxes y dos gradas pequeñas abiertas.
  stands:[
    {from:92,to:156,l:34,rows:9,roof:true,side:-1},
    {from:172,to:214,l:24,rows:5,roof:false,side:-1},
    {from:2122,to:2182,l:25,rows:5,roof:false,side:-1}
  ],
  // Público de pie: tras la valla de la recta, en la ladera final y en la horquilla.
  crowds:[
    {side:1,from:2450,to:220,count:120,back:1.6,depth:2.4},
    {side:1,from:1900,to:2088,count:150,back:4.5,depth:5.5},
    {side:1,from:1800,to:1860,count:30,back:2,depth:2,ground:true}
  ],
  viewpoints:[
    {x:-668,z:-210,radius:8.5,y:9.2,people:34,s:1660},
    {x:-160,z:-402,radius:8,people:12,s:960}
  ],
  marshals:[
    {s:1668,side:-1,back:1.8,count:2,umbrella:true},
    {s:1700,side:-1,back:1.6,count:1},
    {s:1634,side:1,back:2.1,count:3},
    {s:1622,side:-1,back:1.7,count:1},
    {s:2496,side:1,back:1.5,count:2}
  ],
  crestPalms:[[-607,-150],[-584,-139],[-70,-292],[-118,-270]],
  // Goma en el asfalto: frenadas, derrapes y remolinos de la horquilla.
  skids:[
    {from:92,to:158,count:16,length:30,spread:4},
    {from:146,to:224,count:12,length:34,spread:3.4,swirl:2.6},
    {from:540,to:636,count:9,length:30},
    {from:734,to:798,count:10,length:26,spread:3},
    {from:1578,to:1650,count:18,length:34,spread:2.4,alpha:.52},
    {from:1636,to:1736,count:34,length:24,spread:3,swirl:4,alpha:.5},
    {from:1925,to:2048,count:22,length:34,spread:3.4,swirl:2}
  ]
}
