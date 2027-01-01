/**
 * Gimme TV Dreamscape — Shared Catalogs, Palettes, Timing Presets & ShuffleDeck
 */
import * as THREE from 'three';

// Rotating poetic mode names
export const MODE_NAMES = ['AETHER', 'LUCID', 'PRISM', 'REVERIE', 'DRIFT'];

// 12 Contrasting Curated Cosine Color Palettes across 6 distinct hue families
// color(t) = a + b * cos(2π(c * t + d))
export const PALETTES = [
  {
    name: 'James Webb',
    mood: 'Astral',
    family: 'astral',
    a: new THREE.Vector3(0.18, 0.16, 0.28),
    b: new THREE.Vector3(0.45, 0.36, 0.44),
    c: new THREE.Vector3(1.0, 0.9, 0.85),
    d: new THREE.Vector3(0.08, 0.26, 0.56),
    key: new THREE.Color('#ffd39e'),
    rim: new THREE.Color('#63b3ff'),
    accent: new THREE.Color('#e27d60'),
    fog: new THREE.Color('#070914'),
  },
  {
    name: 'Molten Corona',
    mood: 'Solar',
    family: 'warm',
    a: new THREE.Vector3(0.30, 0.12, 0.08),
    b: new THREE.Vector3(0.50, 0.34, 0.22),
    c: new THREE.Vector3(1.0, 0.9, 0.75),
    d: new THREE.Vector3(0.02, 0.16, 0.36),
    key: new THREE.Color('#ffbe76'),
    rim: new THREE.Color('#ff5e57'),
    accent: new THREE.Color('#f9ca24'),
    fog: new THREE.Color('#140608'),
  },
  {
    name: 'Bioluminescent Abyss',
    mood: 'Abyssal',
    family: 'abyssal',
    a: new THREE.Vector3(0.05, 0.22, 0.32),
    b: new THREE.Vector3(0.22, 0.44, 0.48),
    c: new THREE.Vector3(0.9, 1.0, 0.95),
    d: new THREE.Vector3(0.48, 0.14, 0.24),
    key: new THREE.Color('#4fffe0'),
    rim: new THREE.Color('#38bdf8'),
    accent: new THREE.Color('#14b8a6'),
    fog: new THREE.Color('#030d18'),
  },
  {
    name: 'Emerald Canopy',
    mood: 'Verdant',
    family: 'botanical',
    a: new THREE.Vector3(0.08, 0.26, 0.16),
    b: new THREE.Vector3(0.28, 0.46, 0.30),
    c: new THREE.Vector3(0.85, 1.0, 0.8),
    d: new THREE.Vector3(0.28, 0.06, 0.42),
    key: new THREE.Color('#86efac'),
    rim: new THREE.Color('#fde047'),
    accent: new THREE.Color('#10b981'),
    fog: new THREE.Color('#04120c'),
  },
  {
    name: 'Cathedral Amethyst',
    mood: 'Velvet',
    family: 'royal',
    a: new THREE.Vector3(0.26, 0.11, 0.28),
    b: new THREE.Vector3(0.44, 0.30, 0.42),
    c: new THREE.Vector3(1.0, 0.85, 1.0),
    d: new THREE.Vector3(0.86, 0.18, 0.42),
    key: new THREE.Color('#f7b2d9'),
    rim: new THREE.Color('#c084fc'),
    accent: new THREE.Color('#f59e0b'),
    fog: new THREE.Color('#100618'),
  },
  {
    name: 'Copper & Verdigris',
    mood: 'Patina',
    family: 'mineral',
    a: new THREE.Vector3(0.22, 0.20, 0.18),
    b: new THREE.Vector3(0.42, 0.36, 0.32),
    c: new THREE.Vector3(0.95, 0.85, 0.9),
    d: new THREE.Vector3(0.05, 0.38, 0.52),
    key: new THREE.Color('#f59e6c'),
    rim: new THREE.Color('#2dd4bf'),
    accent: new THREE.Color('#d97706'),
    fog: new THREE.Color('#0b1012'),
  },
  {
    name: 'Sakura Pearl',
    mood: 'Blossom',
    family: 'royal',
    a: new THREE.Vector3(0.32, 0.18, 0.24),
    b: new THREE.Vector3(0.42, 0.34, 0.36),
    c: new THREE.Vector3(0.9, 0.85, 0.95),
    d: new THREE.Vector3(0.94, 0.22, 0.34),
    key: new THREE.Color('#fbcfe8'),
    rim: new THREE.Color('#fde68a'),
    accent: new THREE.Color('#f472b6'),
    fog: new THREE.Color('#160a12'),
  },
  {
    name: 'Boreal Aurora',
    mood: 'Boreal',
    family: 'botanical',
    a: new THREE.Vector3(0.08, 0.25, 0.26),
    b: new THREE.Vector3(0.28, 0.48, 0.44),
    c: new THREE.Vector3(0.95, 1.0, 1.1),
    d: new THREE.Vector3(0.32, 0.08, 0.52),
    key: new THREE.Color('#6ee7b7'),
    rim: new THREE.Color('#818cf8'),
    accent: new THREE.Color('#34d399'),
    fog: new THREE.Color('#041118'),
  },
  {
    name: 'Desert Terracotta',
    mood: 'Ochre',
    family: 'warm',
    a: new THREE.Vector3(0.32, 0.16, 0.12),
    b: new THREE.Vector3(0.44, 0.32, 0.26),
    c: new THREE.Vector3(0.9, 0.85, 0.8),
    d: new THREE.Vector3(0.04, 0.22, 0.44),
    key: new THREE.Color('#fdba74'),
    rim: new THREE.Color('#fb7185'),
    accent: new THREE.Color('#ea580c'),
    fog: new THREE.Color('#160a08'),
  },
  {
    name: 'Gilded Obsidian',
    mood: 'Gilded',
    family: 'mineral',
    a: new THREE.Vector3(0.24, 0.19, 0.11),
    b: new THREE.Vector3(0.46, 0.38, 0.22),
    c: new THREE.Vector3(1.0, 0.92, 0.78),
    d: new THREE.Vector3(0.06, 0.14, 0.32),
    key: new THREE.Color('#fde68a'),
    rim: new THREE.Color('#f59e0b'),
    accent: new THREE.Color('#fef3c7'),
    fog: new THREE.Color('#0c0905'),
  },
  {
    name: 'Pelagic Indigo',
    mood: 'Pelagic',
    family: 'abyssal',
    a: new THREE.Vector3(0.08, 0.16, 0.32),
    b: new THREE.Vector3(0.26, 0.38, 0.48),
    c: new THREE.Vector3(1.0, 0.95, 0.9),
    d: new THREE.Vector3(0.55, 0.24, 0.10),
    key: new THREE.Color('#7dd3fc'),
    rim: new THREE.Color('#a78bfa'),
    accent: new THREE.Color('#0ea5e9'),
    fog: new THREE.Color('#040918'),
  },
  {
    name: 'Opaline Glass',
    mood: 'Opaline',
    family: 'astral',
    a: new THREE.Vector3(0.22, 0.22, 0.30),
    b: new THREE.Vector3(0.38, 0.36, 0.42),
    c: new THREE.Vector3(1.0, 1.0, 1.0),
    d: new THREE.Vector3(0.0, 0.33, 0.67),
    key: new THREE.Color('#f5d0fe'),
    rim: new THREE.Color('#67e8f9'),
    accent: new THREE.Color('#c4b5fd'),
    fog: new THREE.Color('#090b16'),
  },
];

// ============================================================
// 3-LAYER VISUAL FOUNDATION (Back -> Middle -> Front)
// Strictly 1 Canvas + 1 Atmosphere + 1 Subject/Open Vista at a time
// ============================================================

// Layer 1: Canvas — Full-Screen Procedural Foundation Graphics (0..15)
export const SHADER_WORLDS = [
  { id: 0, key: 'julia', noun: 'Filament', realm: 'abstract', aquatic: false },
  { id: 1, key: 'kaleidoscope', noun: 'Mandala', realm: 'abstract', aquatic: false },
  { id: 2, key: 'stainedGlass', noun: 'Cathedral', realm: 'abstract', aquatic: false },
  { id: 3, key: 'nebula', noun: 'Supernova', realm: 'space', aquatic: false },
  { id: 4, key: 'caustics', noun: 'Caustics', realm: 'sea', aquatic: true },
  { id: 5, key: 'aurora', noun: 'Aurora', realm: 'space', aquatic: false },
  { id: 6, key: 'liquidOil', noun: 'Mirage', realm: 'abstract', aquatic: false },
  { id: 7, key: 'prismGeode', noun: 'Prism', realm: 'abstract', aquatic: false },
  { id: 8, key: 'mycelium', noun: 'Mycelium', realm: 'earth', aquatic: false },
  { id: 9, key: 'canopy', noun: 'Canopy', realm: 'earth', aquatic: false },
  { id: 10, key: 'cloudscape', noun: 'Cirrus', realm: 'earth', aquatic: false },
  { id: 11, key: 'silkFire', noun: 'Ember', realm: 'abstract', aquatic: false },
  { id: 12, key: 'stormLightning', noun: 'Tempest', realm: 'earth', aquatic: false },
  { id: 13, key: 'dunes', noun: 'Dunes', realm: 'earth', aquatic: false },
  { id: 14, key: 'inkWash', noun: 'Sumi', realm: 'abstract', aquatic: false },
  { id: 15, key: 'cathedralBeams', noun: 'Solstice', realm: 'earth', aquatic: false },
  { id: 16, key: 'watercolorMountains', noun: 'Aquarelle', realm: 'earth', aquatic: false },
  { id: 17, key: 'watercolorCoast', noun: 'Estuary', realm: 'sea', aquatic: true },
  { id: 18, key: 'watercolorBlooms', noun: 'Wash', realm: 'abstract', aquatic: false },
  { id: 19, key: 'impastoSky', noun: 'Impasto', realm: 'abstract', aquatic: false },
  { id: 20, key: 'kintsugiLacquer', noun: 'Kintsugi', realm: 'abstract', aquatic: false },
  { id: 21, key: 'ukiyoeWaves', noun: 'Ukiyo', realm: 'sea', aquatic: true },
  { id: 22, key: 'peeledPaint', noun: 'Patina', realm: 'abstract', aquatic: false },
  { id: 23, key: 'mainframeBokeh', noun: 'Relay', realm: 'science', aquatic: false },
  { id: 24, key: 'splatterVortex', noun: 'Seasons', isSpectralVortex: true, realm: 'space', aquatic: false },
  { id: 25, key: 'heartVortex', noun: 'Heartflow', isHeartVortex: true, realm: 'abstract', aquatic: false },
  { id: 26, key: 'paintSplatter', noun: 'Splatter', realm: 'abstract', aquatic: false },
  { id: 27, key: 'cropCircles', noun: 'Crop Circles', realm: 'earth', aquatic: false },
  { id: 28, key: 'livingMosaic', noun: 'Living Mosaic', realm: 'abstract', aquatic: false },
];

// Layer 2: Atmosphere — Middle Environmental Layer Keys (0..20)
export const ATMOS_TYPES = [
  'stars', 'underwater', 'forest', 'snow', 'rain', 'embers',
  'comets', 'mist', 'pollen', 'glyphDust', 'goldLeaf', 'pondRipples', 'globeGrid', 'glyphCascade', 'circuitry',
  'sakura', 'fireflies', 'soapBubbles', 'lensBokeh', 'constellationThreads', 'astrolabeRings',
];

export const ATMOS_LABELS = {
  stars: 'Starfield',
  underwater: 'Abyssal Drift',
  forest: 'Forest Spores',
  snow: 'Snowfall',
  rain: 'Rain Veil',
  embers: 'Embers',
  comets: 'Comets',
  mist: 'Night Mist',
  pollen: 'Golden Pollen',
  glyphDust: 'Glyph Dust',
  goldLeaf: 'Gold Leaf',
  pondRipples: 'Pond Ripples',
  globeGrid: 'Globe Grid',
  glyphCascade: 'Glyph Cascade',
  circuitry: 'Circuitry',
  sakura: 'Sakura Petals',
  fireflies: 'Firefly Meadow',
  soapBubbles: 'Soap Bubbles',
  lensBokeh: 'Lens Bokeh',
  constellationThreads: 'Constellation Threads',
  astrolabeRings: 'Astrolabe Rings',
};

// Layer 3: Subjects — Top Interchangeable Translucent 3D Elements (0..23)
export const THREE_WORLDS = [
  { id: 0, key: 'tunnel', noun: 'Sanctuary', realm: 'science', aquatic: false },
  { id: 1, key: 'planet', noun: 'Horizon', realm: 'space', aquatic: false },
  { id: 2, key: 'biolum', noun: 'Reef', realm: 'sea', aquatic: true },
  { id: 3, key: 'supernova', noun: 'Singularity', realm: 'space', aquatic: false },
  { id: 4, key: 'orrery', noun: 'Orrery', realm: 'space', aquatic: false },
  { id: 5, key: 'openVista', noun: 'Expanse', realm: 'vista', aquatic: false },
  { id: 6, key: 'mushrooms', noun: 'Mycelia', realm: 'earth', aquatic: false },
  { id: 7, key: 'willow', noun: 'Willow', realm: 'earth', aquatic: false },
  { id: 8, key: 'icicles', noun: 'Glacier', realm: 'earth', aquatic: false },
  { id: 9, key: 'galaxy', noun: 'Andromeda', realm: 'space', aquatic: false },
  { id: 10, key: 'hearts', noun: 'Pulse', realm: 'artifacts', aquatic: false },
  { id: 11, key: 'constellations', noun: 'Constellation', realm: 'space', aquatic: false },
  { id: 12, key: 'eclipse', noun: 'Corona', realm: 'space', aquatic: false },
  { id: 13, key: 'manta', noun: 'Manta', realm: 'sea', aquatic: true },
  { id: 14, key: 'melody', noun: 'Melody', realm: 'artifacts', aquatic: false },
  { id: 15, key: 'glassFish', noun: 'Shoal', realm: 'sea', aquatic: true },
  { id: 16, key: 'dandelion', noun: 'Wishes', realm: 'earth', aquatic: false },
  { id: 17, key: 'seashells', noun: 'Shells', realm: 'sea', aquatic: true },
  { id: 18, key: 'woodland', noun: 'Woodland', realm: 'earth', aquatic: false },
  { id: 19, key: 'arcana', noun: 'Arcana', realm: 'artifacts', aquatic: false },
  { id: 20, key: 'raptors', noun: 'Raptors', realm: 'sky', aquatic: false },
  { id: 21, key: 'skyLanterns', noun: 'Lanterns', realm: 'artifacts', aquatic: false },
  { id: 22, key: 'wireframeEarth', noun: 'Terra', realm: 'space', aquatic: false },
  { id: 23, key: 'parlor', noun: 'Parlor', realm: 'artifacts', aquatic: false },
  { id: 24, key: 'looseChange', noun: 'Loose Change', realm: 'artifacts', aquatic: false },
  { id: 25, key: 'starfish', noun: 'Starfish', realm: 'sea', aquatic: true },
  { id: 26, key: 'meadowWings', noun: 'Meadow Wings', realm: 'sky', aquatic: false },
  { id: 27, key: 'sunflowers', noun: 'Sunflowers', realm: 'earth', aquatic: false },
  { id: 28, key: 'whales', noun: 'Whales', realm: 'sea', aquatic: true },
  { id: 29, key: 'dolphins', noun: 'Dolphins', realm: 'sea', aquatic: true },
  { id: 30, key: 'sharks', noun: 'Sharks', realm: 'sea', aquatic: true },
  { id: 31, key: 'cephalopods', noun: 'Deep Drift', realm: 'sea', aquatic: true },
  { id: 32, key: 'skywardAscent', noun: 'Skyward Ascent', realm: 'sky', aquatic: false },
  { id: 33, key: 'silkArchitect', noun: 'Silk Architect', realm: 'earth', aquatic: false },
  { id: 34, key: 'fireworks', noun: 'Fireworks', realm: 'sky', aquatic: false },
  { id: 35, key: 'livingBranch', noun: 'Living Branch', realm: 'earth', aquatic: false },
];

// 4-Clock Asynchronous Polyrhythmic Timings (prime-offset durations + +/-7..9s jitter per transition)
// Each layer draws from its own shuffled deck and bleeds organically into the next out of phase.
export const LAYER_CLOCK_SPEC = {
  canvas:  { baseSec: 137.0, jitterSec: 8.0, fadeSec: 20.0 },
  atmos:   { baseSec: 97.0,  jitterSec: 7.0, fadeSec: 16.0 },
  subject: { baseSec: 113.0, jitterSec: 9.0, fadeSec: 18.0 },
  palette: { baseSec: 157.0, jitterSec: 9.0, fadeSec: 32.0 },
};

export const DEFAULT_LAYER_TIMINGS = {
  canvas: 137,
  atmos: 97,
  subject: 113,
  palette: 157,
};

export function makeClockSpecFromBase(baseSec, key) {
  const clamped = Math.round(Math.min(300, Math.max(20, Number(baseSec) || LAYER_CLOCK_SPEC[key].baseSec)));
  const fadeRatio = key === 'palette' ? 0.20 : 0.16;
  const fadeSec = Math.round(Math.min(Math.max(clamped * fadeRatio, 4.0), Math.min(28.0, clamped * 0.42)));
  const jitterSec = Math.min(8.0, Math.max(1.5, clamped * 0.06));
  return { baseSec: clamped, jitterSec, fadeSec };
}

// Wide-stage off-center gallery zones for Layer 3 3D subjects (intentionally avoids dead center
// and respects the right-side Ambient HUD clock/weather column in landscape).
export const SUBJECT_GALLERY_ZONES = [
  { id: 'upperLeft',     xMin: -6.4, xMax: -3.2, yMin:  1.7, yMax:  3.2 },
  { id: 'lowerLeft',     xMin: -6.2, xMax: -3.0, yMin: -3.1, yMax: -1.6 },
  { id: 'midFarLeft',    xMin: -7.2, xMax: -4.4, yMin: -1.0, yMax:  1.2 },
  { id: 'upperMidRight', xMin:  0.8, xMax:  3.0, yMin:  1.8, yMax:  3.2 },
  { id: 'lowerMidRight', xMin:  0.8, xMax:  3.2, yMin: -3.1, yMax: -1.6 },
  { id: 'lowerCenter',   xMin: -2.6, xMax:  0.5, yMin: -3.2, yMax: -1.9 },
];

// Full-frame symmetric 16:9 broadcast zones used automatically when Weather/Time HUD is hidden
export const SUBJECT_GALLERY_ZONES_CENTERED = [
  { id: 'upperLeft',     xMin: -6.0, xMax: -2.4, yMin:  1.6, yMax:  3.1 },
  { id: 'lowerLeft',     xMin: -5.8, xMax: -2.2, yMin: -3.0, yMax: -1.5 },
  { id: 'midFarLeft',    xMin: -6.6, xMax: -3.4, yMin: -1.1, yMax:  1.1 },
  { id: 'upperRight',    xMin:  2.4, xMax:  6.0, yMin:  1.6, yMax:  3.1 },
  { id: 'lowerRight',    xMin:  2.2, xMax:  5.8, yMin: -3.0, yMax: -1.5 },
  { id: 'midFarRight',   xMin:  3.4, xMax:  6.6, yMin: -1.1, yMax:  1.1 },
];

// Wide off-center breathing focal territories for Layer 1 backdrops (span full widescreen including soft glow behind HUD)
export const BG_FOCAL_ZONES = [
  { xMin: -1.35, xMax: -0.45, yMin:  0.22, yMax:  0.74 }, // Upper-left
  { xMin: -1.35, xMax: -0.45, yMin: -0.74, yMax: -0.22 }, // Lower-left
  { xMin: -0.25, xMax:  0.75, yMin:  0.26, yMax:  0.78 }, // Upper-mid-right
  { xMin: -0.25, xMax:  0.75, yMin: -0.78, yMax: -0.26 }, // Lower-mid-right
  { xMin:  0.55, xMax:  1.35, yMin: -0.58, yMax:  0.58 }, // Far-right soft HUD glow
  { xMin: -1.45, xMax: -0.85, yMin: -0.35, yMax:  0.35 }, // Far-left edge
];

// Fisher-Yates No-Repeat Shuffled Deck (plays every card once before reshuffling, never repeating across seam)
export class ShuffleDeck {
  constructor(items) {
    this.items = items.slice();
    this.bag = [];
    this.lastItem = null;
  }

  _refill() {
    this.bag = this.items.slice();
    for (let i = this.bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = this.bag[i];
      this.bag[i] = this.bag[j];
      this.bag[j] = tmp;
    }
    // Avoid immediate back-to-back repeat across reshuffle boundary
    if (this.bag.length > 1 && this.bag[this.bag.length - 1] === this.lastItem) {
      const swapIdx = Math.floor(Math.random() * (this.bag.length - 1));
      const tmp = this.bag[this.bag.length - 1];
      this.bag[this.bag.length - 1] = this.bag[swapIdx];
      this.bag[swapIdx] = tmp;
    }
  }

  next(avoidPredicate = null) {
    if (this.bag.length === 0) this._refill();
    if (typeof avoidPredicate === 'function') {
      for (let i = this.bag.length - 1; i >= 0; i--) {
        if (!avoidPredicate(this.bag[i])) {
          const picked = this.bag.splice(i, 1)[0];
          this.lastItem = picked;
          return picked;
        }
      }
    }
    const picked = this.bag.pop();
    this.lastItem = picked;
    return picked;
  }

  pushFront(item) {
    if (item === undefined || item === null) return;
    this.bag.push(item);
  }

  peek(count = 3) {
    if (this.bag.length === 0) this._refill();
    const out = [];
    for (let i = this.bag.length - 1; i >= 0 && out.length < count; i--) {
      out.push(this.bag[i]);
    }
    return out;
  }
}

export function rollClockDuration(spec) {
  return spec.baseSec + (Math.random() * 2.0 - 1.0) * spec.jitterSec;
}

// Silent automatic dynamic resolution tiers (smoothly scales GPU load on Smart TVs / tablets)
export const RENDER_TIERS = [0.44, 0.54, 0.66, 0.80, 1.0, 1.25, 1.5];
