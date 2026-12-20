/**
 * Pista de prueba de la base: óvalo técnico corto para validar
 * conducción, cámara y colisión con bordes. NO es un circuito del MVP.
 * Antigravity reemplaza/complementa esto con Pacific Coast y Red Canyon
 * siguiendo el contrato TrackDef (ver handoff de mapas).
 */
export const TEST_TRACK={
  id:'test-track',name:'Pista de prueba',closed:true,width:14,
  controlPoints:[
    {x:0,y:0,z:-120},{x:70,y:0,z:-95},{x:105,y:0,z:-35},{x:95,y:0,z:45},
    {x:45,y:0,z:95},{x:-25,y:0,z:110},{x:-85,y:0,z:70},{x:-105,y:0,z:-10},
    {x:-75,y:0,z:-80},
  ],
  gates:[{id:'start',at:0},{id:'gate-1',at:0.25},{id:'gate-2',at:0.5},{id:'gate-3',at:0.75}],
  surfaces:[{from:0,to:1,surface:'asphalt'}],
  signage:[{at:0.12,side:1,kind:'curve-right'},{at:0.38,side:-1,kind:'curve-left'},
           {at:0.63,side:1,kind:'curve-right'},{at:0.88,side:-1,kind:'curve-left'}],
  props:[{kind:'cone',at:0.05,offset:5,scale:1},{kind:'cone',at:0.3,offset:-5,scale:1},
         {kind:'cone',at:0.55,offset:5,scale:1},{kind:'cone',at:0.8,offset:-5,scale:1}],
  startGrid:{rows:3,columns:2,spacing:9,lateral:3.4},
};
