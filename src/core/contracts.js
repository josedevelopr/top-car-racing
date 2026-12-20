/**
 * Contratos compartidos (arquitectura §5-§9). Solo JSDoc: sin runtime.
 * Convenciones: metros, segundos, +Y arriba, +Z hacia el morro del auto,
 * origen del auto en el centro a nivel del suelo.
 *
 * @typedef {{throttle:number,brake:number,steer:number,handbrake:boolean,
 *   nitro:boolean,useItem:boolean,pause:boolean,reset:boolean}} InputFrame
 * @typedef {{id:string,x:number,z:number,heading:number,vf:number,vl:number,
 *   steerAngle:number,drift:number,nitro:number,shield:number,s:number,d:number,
 *   lap:number,checkpoint:number,finished:boolean}} CarState
 * @typedef {{maxSpeed:number,acceleration:number,brake:number,maxReverse:number,
 *   yawRate:number,grip:number,driftGrip:number,driftYawBoost:number,
 *   nitroBoost:number,nitroCapacity:number,nitroRegen:number,mass:number,
 *   wheelRadius:number,wheelbase:number}} VehicleParams
 * @typedef {{id:string,name:string,number:number,carClass:string,
 *   dims:{length:number,width:number,height:number,wheelbase:number,
 *     overhangFront:number,overhangRear:number,clearance:number,
 *     tireDiameter:number,tireWidth:number,halfTrack:number},
 *   tiers:Record<string,number>,palette:{base:string,stripe:string,accent:string},
 *   dna:Record<string,boolean|number>}} VehicleDef
 * @typedef {{id:string,name:string,closed:boolean,width:number,
 *   controlPoints:{x:number,y:number,z:number}[],
 *   targetLength?:number,
 *   terrain?:{cell:number,margin:number,seaLevel:number},
 *   zones?:{kind:string,from:number,to:number,side:number,offset:number,gap:number}[],
 *   widthProfile?:{at:number,width:number}[],
 *   bankingProfile?:{at:number,percent:number}[],
 *   shoulder?:{width:number},
 *   curbs?:{from:number,to:number,side:number,color?:string}[],
 *   escapes?:{from:number,to:number,side:number,width:number}[],
 *   branches?:{id:string,controlPoints:{x:number,y:number,z:number}[],
 *     splitAt:number,mergeAt:number,width:number,surface:string}[],
 *   gates:{id:string,at:number,route?:string,branch?:string}[],
 *   surfaces:{from:number,to:number,surface:string}[],
 *   signage:{at:number,side:number,kind:string}[],
 *   props:{kind:string,at:number,offset:number,scale:number}[],
 *   startGrid:{rows:number,columns:number,spacing:number,lateral:number}}} TrackDef
 * @typedef {{surface:string,gripScale:number,dragScale:number}} TrackSampleInfo
 */
export {};
