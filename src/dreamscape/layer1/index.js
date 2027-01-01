/**
 * Layer 1 Backdrop World Registry (29 On-Demand Modular Shaders)
 * Each world lives in its own tiny file under ./worlds/ and is dynamically imported
 * + compiled on demand, cutting startup GPU compilation by ~95% and isolating errors.
 */

export const LAYER1_WORLD_LOADERS = {
  0: () => import('./worlds/00-julia.js'),
  1: () => import('./worlds/01-kaleidoscope.js'),
  2: () => import('./worlds/02-stainedGlass.js'),
  3: () => import('./worlds/03-nebula.js'),
  4: () => import('./worlds/04-caustics.js'),
  5: () => import('./worlds/05-aurora.js'),
  6: () => import('./worlds/06-liquidOil.js'),
  7: () => import('./worlds/07-prismGeode.js'),
  8: () => import('./worlds/08-mycelium.js'),
  9: () => import('./worlds/09-canopy.js'),
  10: () => import('./worlds/10-cloudscape.js'),
  11: () => import('./worlds/11-silkFire.js'),
  12: () => import('./worlds/12-stormLightning.js'),
  13: () => import('./worlds/13-desertDunes.js'),
  14: () => import('./worlds/14-inkWash.js'),
  15: () => import('./worlds/15-cathedralBeams.js'),
  16: () => import('./worlds/16-watercolorMountains.js'),
  17: () => import('./worlds/17-watercolorCoast.js'),
  18: () => import('./worlds/18-watercolorBlooms.js'),
  19: () => import('./worlds/19-impastoSky.js'),
  20: () => import('./worlds/20-kintsugiLacquer.js'),
  21: () => import('./worlds/21-ukiyoeWaves.js'),
  22: () => import('./worlds/22-peeledPaint.js'),
  23: () => import('./worlds/23-mainframeBokeh.js'),
  24: () => import('./worlds/24-splatterVortex.js'),
  25: () => import('./worlds/25-heartVortex.js'),
  26: () => import('./worlds/26-paintSplatter.js'),
  27: () => import('./worlds/27-cropCircles.js'),
  28: () => import('./worlds/28-livingMosaic.js'),
};
