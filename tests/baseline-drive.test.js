import {describe,it,expect} from 'vitest';
import {driveLap} from '../tools/pilot.js';
import {VEHICLES} from '../src/data/vehicles/index.js';
/**
 * Foto de la conducción previa a la refactorización (docs/replanteamiento-strada.md).
 * Si un cambio altera estos números a propósito: `npx vitest run -u tests/baseline-drive.test.js`.
 */
describe('línea base de conducción',()=>{
  it('M01: tiempos de vuelta por auto (Ruta A) y por Ruta B',()=>{
    const rows=VEHICLES.map((v)=>driveLap('pacific-coast','a',v.id));
    rows.push(driveLap('pacific-coast','b','hot-hatch'));
    expect(rows.map((r)=>`${r.car} ${r.route} ${r.lapTime}s ${r.avgSpeedKmh}km/h muro=${r.wallHitSteps}`))
      .toMatchSnapshot();
  },90000);
});
