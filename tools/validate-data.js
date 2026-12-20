import {VEHICLES} from '../src/data/vehicles/index.js';
import {TEST_TRACK} from '../src/data/tracks/test-track.js';
import {validateVehicle,validateTrack} from '../src/data/schemas.js';
const errors=[...VEHICLES.flatMap(validateVehicle),...validateTrack(TEST_TRACK)];
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log(`OK: ${VEHICLES.length} vehículos, pista ${TEST_TRACK.id}`);
