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
  const inUnit=(a)=>a>=0&&a<=1;
  for(const w of t.widthProfile??[]){
    if(!inUnit(w.at))errors.push(`${t.id}: widthProfile.at fuera de [0,1]`);
    if(!(w.width>=8&&w.width<=24))errors.push(`${t.id}: widthProfile ${w.width} m fuera de 8–24`);}
  for(const b of t.bankingProfile??[]){
    if(!inUnit(b.at))errors.push(`${t.id}: bankingProfile.at fuera de [0,1]`);
    if(Math.abs(b.percent)>12)errors.push(`${t.id}: peralte ${b.percent}% > 12%`);}
  for(const c of [...(t.curbs??[]),...(t.escapes??[])])
    if(!inUnit(c.from)||!inUnit(c.to)||c.from>c.to)errors.push(`${t.id}: rango de piano/zona inválido`);
  for(const br of t.branches??[]){
    if(!br.id||(br.controlPoints?.length??0)<2)errors.push(`${t.id}: rama sin id o puntos`);
    if(!(br.splitAt>=0&&br.mergeAt<=1&&br.splitAt<br.mergeAt))errors.push(`${t.id}: rama ${br.id} con split/merge inválidos`);
    if(!(br.width>=8&&br.width<=24))errors.push(`${t.id}: ancho de rama ${br.id} fuera de rango`);}
  const ids=new Set((t.branches??[]).map((b)=>b.id));
  for(const g of t.gates??[])
    if(g.branch&&!ids.has(g.branch))errors.push(`${t.id}: puerta ${g.id} apunta a rama inexistente`);
  return errors;
}
