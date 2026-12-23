// Nombre del jugador: se guarda con el resto de los ajustes.
export const NAME_LENGTH=14
/** Deja letras, números, espacios y . _ - para que sirva en el suelo, en las tablas y en HTML. */
export function cleanName(value){
  if(typeof value!=='string')return ''
  return Array.from(value.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ._-]/gu,'').replace(/\s+/g,' ').trim()).slice(0,NAME_LENGTH).join('').trim()
}
