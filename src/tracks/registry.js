import {TEST_TRACK} from '../data/tracks/test-track.js';
import {PACIFIC_COAST} from '../data/tracks/pacific-coast.js';
/** Pistas disponibles por id (`?track=<id>`). La de prueba es la de arranque. */
export const TRACK_DEFS={[TEST_TRACK.id]:TEST_TRACK,[PACIFIC_COAST.id]:PACIFIC_COAST};
export function trackDefById(id){return TRACK_DEFS[id]??TEST_TRACK;}
