/**
 * Layer 2 Modular Atmosphere Plugin Registry (21 On-Demand Effects)
 * Each atmosphere lives in its own self-contained plugin file under ./ and is
 * dynamically imported + pre-warmed only when active or queued next.
 */

export const LAYER2_ATMOS_LOADERS = {
  stars: () => import('./stars.js'),
  underwater: () => import('./underwater.js'),
  forest: () => import('./forest.js'),
  snow: () => import('./snow.js'),
  rain: () => import('./rain.js'),
  embers: () => import('./embers.js'),
  comets: () => import('./comets.js'),
  mist: () => import('./mist.js'),
  pollen: () => import('./pollen.js'),
  glyphDust: () => import('./glyphDust.js'),
  goldLeaf: () => import('./goldLeaf.js'),
  pondRipples: () => import('./pondRipples.js'),
  globeGrid: () => import('./globeGrid.js'),
  glyphCascade: () => import('./glyphCascade.js'),
  circuitry: () => import('./circuitry.js'),
  sakura: () => import('./sakura.js'),
  fireflies: () => import('./fireflies.js'),
  soapBubbles: () => import('./soapBubbles.js'),
  lensBokeh: () => import('./lensBokeh.js'),
  constellationThreads: () => import('./constellationThreads.js'),
  astrolabeRings: () => import('./astrolabeRings.js'),
};
