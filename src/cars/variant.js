// Un estilo especial es un auto derivado: hereda todo y cambia solo lo que declara.
const sections=['info','chassis','brakes','tyres','hub']
export function defineVariant(base,changes){
  const car={...base,...changes}
  for(const key of sections)car[key]={...base[key],...changes[key]}
  return car
}
