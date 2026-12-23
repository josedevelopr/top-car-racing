// Estilo especial de ejemplo: el Corsa 6S a propulsión, con la zaga suelta.
import corsa from './corsa.js'
import {defineVariant} from './variant.js'

export default defineVariant(corsa,{
  id:'corsa-drift',
  info:{name:'Corsa 6S Drift',grip:1.0,tint:1},
  chassis:{drive:0,front:.445,lock:.56}
})
