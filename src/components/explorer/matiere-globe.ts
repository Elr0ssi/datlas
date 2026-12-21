// Même teinte de terrain et mêmes transparences en 3D pendant le dépliage
// et une fois à plat. La texture 2D est dérivée du relief 4K existant.
export const RELIEF_PLAN = "/explorer/relief-2d.webp";
export const TEINTE_NUIT = "#7a83b4";
export const OPACITE_DONNEE = .5;
export const bordGlobe = (nuit: boolean) => nuit
  ? { couleur: "#aab4ff", opacite: .3, selection: "#b9a6ff" }
  : { couleur: "#5b4bb0", opacite: .24, selection: "#5b3df0" };

export const voileChoix = (nuit: boolean) => nuit
  ? { rgb: "140,110,255", opacite: .3 } : { rgb: "104,72,240", opacite: .14 };
