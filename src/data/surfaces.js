/** Superficies: multiplicadores sobre grip y arrastre (GDD §6; M01 spec §4). */
export const SURFACES={
  asphalt:{gripScale:1,dragScale:1},
  /** Asfalto costero de la Ruta B del M01: más claro y algo más suelto. */
  coastal:{gripScale:0.95,dragScale:1},
  dirt:{gripScale:0.72,dragScale:1.35},
  grass:{gripScale:0.55,dragScale:1.8},
  curb:{gripScale:0.9,dragScale:1.05},
  /** Berma / zona de escape: pérdida progresiva de velocidad (grip 0,70). */
  shoulder:{gripScale:0.7,dragScale:1.5},
};
export const surfaceInfo=(id)=>SURFACES[id]??SURFACES.asphalt;
