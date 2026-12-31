/**
 * Layer 3 Modular 3D World Registry (35 On-Demand 3D Subject Plugins; World 5 = Open Vista)
 * Each 3D world lives in its own self-contained chunk under ./worlds/ and is dynamically
 * imported + pre-warmed only when active or queued next.
 */

export const LAYER3_WORLD_LOADERS = {
  0: () => import('./worlds/00-sacredTunnel.js'),
  1: () => import('./worlds/01-exoplanet.js'),
  2: () => import('./worlds/02-bioluminescence.js'),
  3: () => import('./worlds/03-supernovaVortex.js'),
  4: () => import('./worlds/04-celestialOrrery.js'),
  // 5 = Open Vista (no 3D meshes)
  6: () => import('./worlds/06-mushroomGrove.js'),
  7: () => import('./worlds/07-willowVeil.js'),
  8: () => import('./worlds/08-icicleSanctuary.js'),
  9: () => import('./worlds/09-spiralGalaxy.js'),
  10: () => import('./worlds/10-luminousHearts.js'),
  11: () => import('./worlds/11-constellations.js'),
  12: () => import('./worlds/12-solarEclipse.js'),
  13: () => import('./worlds/13-mantaRay.js'),
  14: () => import('./worlds/14-musicalNotes.js'),
  15: () => import('./worlds/15-glassFish.js'),
  16: () => import('./worlds/16-dandelionClock.js'),
  17: () => import('./worlds/17-seashells.js'),
  18: () => import('./worlds/18-woodlandAutumn.js'),
  19: () => import('./worlds/19-playingCards.js'),
  20: () => import('./worlds/20-soaringRaptors.js'),
  21: () => import('./worlds/21-skyLanterns.js'),
  22: () => import('./worlds/22-wireframeEarth.js'),
  23: () => import('./worlds/23-parlorGames.js'),
  24: () => import('./worlds/24-looseChange.js'),
  25: () => import('./worlds/25-starfish.js'),
  26: () => import('./worlds/26-meadowWings.js'),
  27: () => import('./worlds/27-sunflowers.js'),
  28: () => import('./worlds/28-whales.js'),
  29: () => import('./worlds/29-dolphins.js'),
  30: () => import('./worlds/30-sharks.js'),
  31: () => import('./worlds/31-cephalopods.js'),
  32: () => import('./worlds/32-skywardAscent.js'),
  33: () => import('./worlds/33-silkArchitect.js'),
  34: () => import('./worlds/34-fireworks.js'),
  35: () => import('./worlds/35-livingBranch.js'),
};
