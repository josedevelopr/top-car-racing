import {CatmullRomCurve3,Vector3} from 'three';
/**
 * Único uso de three fuera de presentación: la matemática de la spline.
 * Convierte un TrackDef en muestras uniformes (~1 m) con tangente,
 * normal lateral, ancho, superficie y puertas en metros de arco (s).
 */
export function bakeTrack(def,{sampleSpacing=1}={}){
  const pts=def.controlPoints.map((p)=>new Vector3(p.x,p.y,p.z));
  const curve=new CatmullRomCurve3(pts,def.closed,'centripetal');
  const length=curve.getLength();
  const count=Math.max(16,Math.round(length/sampleSpacing));
  const samples=[];
  for(let i=0;i<count;i++){
    const u=i/count;
    const pos=curve.getPointAt(u);
    const tan=curve.getTangentAt(u);tan.y=0;tan.normalize();
    const s=u*length;
    const surface=(def.surfaces??[]).find((r)=>u>=r.from&&u<r.to)?.surface??'asphalt';
    samples.push({s,x:pos.x,y:pos.y,z:pos.z,tx:tan.x,tz:tan.z,
      nx:tan.z,nz:-tan.x,halfWidth:def.width/2,surface,
      heading:Math.atan2(tan.x,tan.z)});
  }
  const gates=(def.gates??[]).map((g)=>({id:g.id,s:g.at*length}));
  const startGrid=[];
  const grid=def.startGrid??{rows:3,columns:2,spacing:9,lateral:3.4};
  for(let r=0;r<grid.rows;r++)for(let c=0;c<grid.columns;c++){
    const s=((length-r*grid.spacing)%length+length)%length;
    const d=(c-(grid.columns-1)/2)*grid.lateral+(r%2?0.8:-0.8);
    startGrid.push({s,d});
  }
  return {def,length,samples,gates,startGrid,closed:def.closed};
}
