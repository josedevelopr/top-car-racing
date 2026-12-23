// Decorado del M02. Coordenadas de mundo (x este, z sur) o distancias de la
// vuelta por la Ruta A; `side` en la convención de la simulación (+1 derecha).
// Referencias: docs/mapas/M02/ (plano, vista aérea y vistas por sector).
export default {
  // Sol de media tarde desde el suroeste: sombras largas sobre la arenisca.
  sun:{azimuth:4.36,elevation:.74},

  // ----- Relieve -----
  zones:{
    // Patios llanos: mina, paddock y gradas naturales.
    flat:[{x:85,z:-195,rx:105,rz:190},{x:-40,z:-130,rx:42,rz:190},{x:842,z:-170,rx:30,rz:46},
      {x:955,z:40,rx:30,rz:55},{x:4,z:116,rx:28,rz:24}],
    // La montaña que atraviesa el túnel y los espolones entre las dos rutas.
    massif:[
      // La loma de la galería, con su frente de roca visible al bifurcarse.
      {x:205,z:-283,rx:100,rz:36,angle:.785,height:19},
      // Loma de roca con matorral en el interior de la horquilla.
      {x:770,z:-192,rx:19,rz:27,angle:.15,height:12},
      {x:505,z:-277,rx:120,rz:54,angle:-.4,height:23},{x:322,z:-258,rx:78,rz:28,height:13},
      // Cerros y espolones del interior.
      {x:430,z:-112,rx:74,rz:48,angle:.35,height:19},{x:262,z:-96,rx:44,rz:30,angle:-.5,height:10},
      {x:560,z:-170,rx:48,rz:62,angle:.2,height:14},{x:300,z:-22,rx:62,rz:24,height:8}],
    // El tajo que salva el puente de hierro.
    gorge:[{x:619,z:40,rx:82,rz:200,depth:25}]
  },

  // Peñascos [x, z, radio] en las islas entre la Ruta A y la Ruta B.
  outcrops:[[731,-353,8],[777,-187,8],[770,-196,5]],
  // Peñascos entre las dos rutas: con los escaneos son paredes de bloques.
  bluffs:[[175,-353,6],[197,-338,9],[227,-319,11],[262,-296,8]],
  // Bifurcación que se viste con los escaneos: Ruta A en s, Ruta B en m, y el
  // giro con que las paredes miran a quien llega.
  dressing:{face:-2.36,main:[400,760],branch:[0,118]},

  // Matorral apretado [x, z, radio, matas] sobre las lomas que se ven de cerca.
  patches:[[204,-284,42,60],[773,-190,22,90],[505,-277,60,70],[262,-96,30,40]],

  // ----- Cierres (lo que no se cite es baranda de acero) -----
  barriers:[
    {from:2940,to:262,side:-1,kind:'jersey'},
    {from:6,to:330,side:1,kind:'railTyres',color:'black'},
    {from:392,to:468,side:-1,kind:'tyres',color:'black'},
    {from:1455,to:1510,side:-1,kind:'tyres',color:'paint'},
    {from:1872,to:2015,side:-1,kind:'tyres',color:'paint'},
    {from:2838,to:2935,side:-1,kind:'tyres',color:'black'}
  ],
  fences:[
    {from:118,to:250,side:-1,back:1.3},
    {from:1440,to:1530,side:-1,back:1.7},
    {from:1640,to:1722,side:1,back:1.4},
    {from:1866,to:2028,side:-1,back:1.8},
    {from:2838,to:2934,side:-1,back:1.9}
  ],
  // Galones y flechas en el exterior de las curvas.
  turns:[
    {from:396,to:466,side:-1,name:'turnR',step:14,back:2.3},
    {from:770,to:920,side:1,name:'turnL',step:30},
    {from:1122,to:1238,side:-1,name:'chevR',step:19},
    {from:1462,to:1498,side:-1,name:'turnR',step:8,back:2.6},
    {from:1656,to:1712,side:1,name:'turnL',step:14},
    {from:1882,to:2006,side:-1,name:'turnR',step:24,back:2.6},
    {from:2408,to:2474,side:1,name:'chevL',step:22,back:1.3},
    {from:2848,to:2920,side:-1,name:'turnR',step:18,back:2.6}
  ],
  banners:[
    {from:30,to:232,side:1,step:19,width:3.2,back:.34,height:.62},
    {from:1754,to:1860,side:-1,step:21},
    {from:2610,to:2800,side:1,step:24},
    {from:966,to:1080,side:1,step:28}
  ],
  skids:[
    {from:14,to:120,count:9,spread:5,length:30,alpha:.34},
    {from:384,to:466,count:16,length:30},
    {from:2420,to:2500,count:8,length:28,alpha:.34},
    // S3: frenadas de la bajada y surcos curvos de la horquilla.
    {from:1366,to:1442,count:12,length:34,alpha:.3},
    {from:1430,to:1516,count:18,length:28,alpha:.24,spread:4.2,swirl:3.2},
    {from:2826,to:2920,count:14,length:30}
  ],

  // ----- Recinto junto a la recta -----
  venue:{
    pitLanes:[{x0:-22.6,x1:-13.5,z0:-104,z1:10}],
    garages:[{x:-23,z0:-100,z1:-14,depth:9}],
    grandstand:{x:-19.6,z0:-250,z1:-112,rows:9},
    lights:[[-36,-8,26],[-36,-106,26],[-33,-262,26],[17,44,22]],
    flags:[[-12.9,-16],[-12.9,-33],[-12.9,-50],[-12.9,-67],[-12.9,-92],[-15.4,-118],[-15.4,-146],[-15.4,-214],[-15.4,-244]],
    ledges:[
      {x:838,z:-176,yaw:-1.5708,width:18,height:2.6,count:18},
      {x:953,z:40,yaw:-1.5708,width:22,height:3,count:18},
      {x:1,z:118,yaw:2.45,width:16,height:2.4,count:14}
    ],
    crowds:[
      [831,-153,-2.34,10,13],
      [-20.6,-293,1.5708,12,20],
      [750,56,.03,9,11],
      [938,74,-2.2,8,10]
    ],
    tents:[[-40,-22,0],[-40,-42,0],[-40,-62,.1]],
    vehicles:[
      ['trailer-curtain',-47,-76,0],['trailer-dry',-47,-96,0],['luton',-40,-122,1.57],
      ['car-sedan',-37,-44,1.57],['car-offroader',-37,-9,-1.57],['car-retro',-17.5,-90,0]
    ]
  },

  // ----- Complejo minero, dentro del circuito -----
  mine:{
    silos:[[47,-314,10,27],[75,-338,9,24]],
    towers:[
      {x:40,z:-112,deck:13,width:8,depth:8,height:7},
      {x:56,z:-196,yaw:.2,deck:16,width:9,depth:9,height:7.5},
      {x:118,z:-232,yaw:-.3,deck:11,width:7,depth:7,height:6}
    ],
    conveyors:[
      [{x:68,z:-68,y:2},{tower:0}],
      [{tower:0},{tower:1}],
      [{tower:1},{silo:0}],
      [{tower:2},{tower:1}],
      [{x:160,z:-206,y:2},{tower:2}],
      [{silo:1},{x:150,z:-300,y:6}]
    ],
    sheds:[
      // Planta de trituración: tres cuerpos escalonados.
      {x:104,z:-282,yaw:.3,width:22,depth:16,height:13},
      {x:122,z:-274,yaw:.3,width:14,depth:14,height:9},
      {x:92,z:-292,yaw:.3,width:10,depth:10,height:19},
      {x:176,z:-112,yaw:1.2,width:24,depth:11,height:6,doors:4},
      {x:204,z:-188,yaw:-.4,width:16,depth:10,height:5},
      {x:146,z:-52,yaw:.05,width:20,depth:10,height:5,doors:3},
      {x:98,z:-126,width:22,depth:12,height:6.5,doors:3},
      {x:112,z:-198,yaw:1.5708,width:20,depth:10,height:5.5},
      {x:128,z:-298,yaw:.3,width:16,depth:9,height:5},
      {x:56,z:-34,yaw:-1.5708,width:14,depth:9,height:4.5,doors:2}
    ],
    trucks:[[30,-62,.5],[36,-152,-2.6],[72,-262,1.9]],
    excavators:[[38,-88,-1.1],[82,-150,2.4]],
    // [x, z, radio, altura, tierra]
    piles:[[24,-128,5,3.4,0],[26,-238,6.5,4.4,1],[66,-86,8,5.5,0],[140,-246,11,7,1],[154,-168,9,6,0],
      [182,-236,13,8.5,1],[196,-142,7,4.5,0],[118,-28,9,5.5,1]],
    // [x, z, rumbo, apilado]
    containers:[[22,-28,0,0],[28,-28,.03,1],[36,-268,1.6,0],[102,-58,1.57,1],[109,-58,1.57,0],
      [166,-84,.2,1],[174,-86,.2,0],[134,-156,-.6,1]],
    tanks:[[70,-182,3.2,5],[72,-167,2.2,4],[138,-296,5,9],[150,-284,3.5,7]],
    waterTowers:[[144,-110,12],[196,-278,15]],
    vehicles:[
      ['car-offroader',21,-12,.15],['luton',33,-76,1.5],['trailer-curtain',92,-66,1.57],
      ['car-offroader',38,-252,3],['car-sedan',21,-292,-.2],['trailer-dry',160,-132,.4],
      ['car-offroader',120,-160,-1.2],['luton',150,-200,2.4]
    ]
  }
}
