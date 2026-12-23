// @ts-nocheck
/** Uso: node tools/drive-lap.js [pista] [a|b] [auto] — una vuelta con el piloto de pruebas. */
import {driveLap} from './pilot.js';
const [trackId,route,carId]=process.argv.slice(2);
console.log(JSON.stringify(driveLap(trackId,route,carId)));
