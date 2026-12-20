/** Validación de datos sin dependencias (tools/validate-data y tests). */
export function validateVehicle(v){
  const errors=[];
  if(!v.id||!v.name)errors.push('vehículo sin id/nombre');
  for(const k of ['length','width','height','wheelbase','tireDiameter','tireWidth'])
    if(!(v.dims?.[k]>0))errors.push(`${v.id}: dims.${k} inválida`);
  if(v.dims && Math.abs(v.dims.overhangFront+v.dims.wheelbase+v.dims.overhangRear-v.dims.length)>0.02)
    errors.push(`${v.id}: voladizos+batalla != largo`);
  for(const [k,t] of Object.entries(v.tiers??{}))
    if(t<1||t>5)errors.push(`${v.id}: tier ${k}=${t} fuera de 1-5`);
  for(const k of ['base','stripe','accent'])
    if(!/^#[0-9a-f]{6}$/i.test(v.palette?.[k]??''))errors.push(`${v.id}: palette.${k} no es hex`);
  return errors;
}
export function validateTrack(t){
  const errors=[];
  if(!t.id||!t.name)errors.push('pista sin id/nombre');
  if((t.controlPoints?.length??0)<4)errors.push(`${t.id}: faltan puntos de control`);
  if(!(t.width>=8&&t.width<=24))errors.push(`${t.id}: ancho fuera de rango`);
  const ats=(t.gates??[]).map((g)=>g.at);
  if(ats.some((a)=>a<0||a>=1))errors.push(`${t.id}: puerta fuera de [0,1)`);
  if([...ats].sort((a,b)=>a-b).join()!==ats.join())errors.push(`${t.id}: puertas desordenadas`);
  return errors;
}
