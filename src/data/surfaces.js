/** Superficies: multiplicadores sobre grip y arrastre (GDD §6). */
export const SURFACES={
  asphalt:{gripScale:1,dragScale:1},
  dirt:{gripScale:0.72,dragScale:1.35},
  grass:{gripScale:0.55,dragScale:1.8},
  curb:{gripScale:0.9,dragScale:1.05},
};
export const surfaceInfo=(id)=>SURFACES[id]??SURFACES.asphalt;
