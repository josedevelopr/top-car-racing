import {speedKmh} from '../core/math.js';
/** HUD de depuración de la base; el HUD del juego lo reemplaza en TASK-019. */
export class DebugHud{
  constructor(el){this.el=el;}
  render({state,race,stats,fps}){
    const phase=race.phase==='countdown'
      ?`Salida en ${Math.max(0,race.countdown).toFixed(1)}`
      :`Vuelta ${Math.min(state.lap,race.laps)}/${race.laps} · ${race.time.toFixed(1)} s`;
    this.el.innerHTML=
      `<b>${Math.round(speedKmh(Math.abs(state.vf)))}</b> km/h`+
      `<small>${phase} · nitro ${state.nitro.toFixed(1)} s`+
      `${state.drift>0.2?' · ¡derrape!':''}</small>`+
      `<small>W/S acelerar/frenar · A/D girar · Espacio derrape · Shift nitro · R (mantener) reiniciar</small>`+
      `<small>${fps.toFixed(0)} FPS · ${stats.drawCalls} draw calls · `+
      `${Math.round(stats.triangles/1000)}k triángulos · ?debug=1 panel de ajuste</small>`;
  }
}
