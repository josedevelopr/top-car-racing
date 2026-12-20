import {VEHICLES} from '../src/data/vehicles/index.js';
import {TEST_TRACK} from '../src/data/tracks/test-track.js';
import {PACIFIC_COAST} from '../src/data/tracks/pacific-coast.js';
import {validateVehicle,validateTrack} from '../src/data/schemas.js';
const TRACKS=[TEST_TRACK,PACIFIC_COAST];
const errors=[...VEHICLES.flatMap(validateVehicle),...TRACKS.flatMap(validateTrack)];
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log(`OK: ${VEHICLES.length} vehículos, pistas ${TRACKS.map((t)=>t.id).join(', ')}`);
