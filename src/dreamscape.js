/**
 * Gimme TV — Three.js Multi-Layer Generative Dreamscape Engine
 * Combines 11 full-screen morphing GLSL shader worlds (Julia Fractals, Sacred Kaleidoscopes,
 * Luminous Stained Glass, Cosmic Nebulae/Supernovas, Underwater Caustics, Silk Aurora Curtains,
 * Liquid Oil/Iridescent Mercury, Prism Crystal Geode, Luminous Mycelial Web, Fractal Fern Canopy,
 * and Drifting Cloudscape) with 9 translucent 3D foreground modes (Sacred Geometry Tunnels,
 * Ringed Exoplanet fly-by, Underwater Bioluminescence Reef, Supernova Accretion Vortex,
 * Celestial Crystal Orrery, Open Vista, Psychedelic Bioluminescent Mushroom Grove,
 * Swaying Weeping Willow & Fern Veil, and Crystalline Icicle Sanctuary) plus 6 modular
 * Atmospheric FX Layers (Time-Warp Starfield, Underwater Bubbles & Ribbons, Forest Spores/Fireflies
 * & Drifting Leaves/Petals, Drifting Snowfall, Luminous Rain, and Rising Fire Wisps & Embers),
 * 12 contrasting Cosine Color Palettes, anti-repeat director, and silent dynamic resolution scaling.
 */

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Rotating poetic mode names
const MODE_NAMES = ['AETHER', 'LUCID', 'PRISM', 'REVERIE', 'DRIFT'];

// 12 Contrasting Curated Cosine Color Palettes across 6 distinct hue families
// color(t) = a + b * cos(2π(c * t + d))
const PALETTES = [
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
const SHADER_WORLDS = [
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
];

// Layer 2: Atmosphere — Middle Environmental Layer Keys (0..14)
const ATMOS_TYPES = [
  'stars', 'underwater', 'forest', 'snow', 'rain', 'embers',
  'comets', 'mist', 'pollen', 'glyphDust', 'goldLeaf', 'pondRipples', 'globeGrid', 'glyphCascade', 'circuitry',
];

const ATMOS_LABELS = {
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
};

// Layer 3: Subjects — Top Interchangeable Translucent 3D Elements (0..23)
const THREE_WORLDS = [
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
];

// 4-Clock Asynchronous Polyrhythmic Timings (prime-offset durations + +/-7..9s jitter per transition)
// Each layer draws from its own shuffled deck and bleeds organically into the next out of phase.
const LAYER_CLOCK_SPEC = {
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

function makeClockSpecFromBase(baseSec, key) {
  const clamped = Math.round(Math.min(300, Math.max(20, Number(baseSec) || LAYER_CLOCK_SPEC[key].baseSec)));
  const fadeRatio = key === 'palette' ? 0.20 : 0.16;
  const fadeSec = Math.round(Math.min(Math.max(clamped * fadeRatio, 4.0), Math.min(28.0, clamped * 0.42)));
  const jitterSec = Math.min(8.0, Math.max(1.5, clamped * 0.06));
  return { baseSec: clamped, jitterSec, fadeSec };
}

// Wide-stage off-center gallery zones for Layer 3 3D subjects (intentionally avoids dead center
// and respects the right-side Ambient HUD clock/weather column in landscape).
const SUBJECT_GALLERY_ZONES = [
  { id: 'upperLeft',     xMin: -6.4, xMax: -3.2, yMin:  1.7, yMax:  3.2 },
  { id: 'lowerLeft',     xMin: -6.2, xMax: -3.0, yMin: -3.1, yMax: -1.6 },
  { id: 'midFarLeft',    xMin: -7.2, xMax: -4.4, yMin: -1.0, yMax:  1.2 },
  { id: 'upperMidRight', xMin:  0.8, xMax:  3.0, yMin:  1.8, yMax:  3.2 },
  { id: 'lowerMidRight', xMin:  0.8, xMax:  3.2, yMin: -3.1, yMax: -1.6 },
  { id: 'lowerCenter',   xMin: -2.6, xMax:  0.5, yMin: -3.2, yMax: -1.9 },
];

// Full-frame symmetric 16:9 broadcast zones used automatically when Weather/Time HUD is hidden
const SUBJECT_GALLERY_ZONES_CENTERED = [
  { id: 'upperLeft',     xMin: -6.0, xMax: -2.4, yMin:  1.6, yMax:  3.1 },
  { id: 'lowerLeft',     xMin: -5.8, xMax: -2.2, yMin: -3.0, yMax: -1.5 },
  { id: 'midFarLeft',    xMin: -6.6, xMax: -3.4, yMin: -1.1, yMax:  1.1 },
  { id: 'upperRight',    xMin:  2.4, xMax:  6.0, yMin:  1.6, yMax:  3.1 },
  { id: 'lowerRight',    xMin:  2.2, xMax:  5.8, yMin: -3.0, yMax: -1.5 },
  { id: 'midFarRight',   xMin:  3.4, xMax:  6.6, yMin: -1.1, yMax:  1.1 },
];

// Wide off-center breathing focal territories for Layer 1 backdrops (span full widescreen including soft glow behind HUD)
const BG_FOCAL_ZONES = [
  { xMin: -1.35, xMax: -0.45, yMin:  0.22, yMax:  0.74 }, // Upper-left
  { xMin: -1.35, xMax: -0.45, yMin: -0.74, yMax: -0.22 }, // Lower-left
  { xMin: -0.25, xMax:  0.75, yMin:  0.26, yMax:  0.78 }, // Upper-mid-right
  { xMin: -0.25, xMax:  0.75, yMin: -0.78, yMax: -0.26 }, // Lower-mid-right
  { xMin:  0.55, xMax:  1.35, yMin: -0.58, yMax:  0.58 }, // Far-right soft HUD glow
  { xMin: -1.45, xMax: -0.85, yMin: -0.35, yMax:  0.35 }, // Far-left edge
];

// Fisher-Yates No-Repeat Shuffled Deck (plays every card once before reshuffling, never repeating across seam)
class ShuffleDeck {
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

function rollClockDuration(spec) {
  return spec.baseSec + (Math.random() * 2.0 - 1.0) * spec.jitterSec;
}

// Silent automatic dynamic resolution tiers (smoothly scales GPU load on Smart TVs / tablets)
const RENDER_TIERS = [0.44, 0.54, 0.66, 0.80, 1.0, 1.25, 1.5];

function detectSoftwareWebGL() {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch (_err) {
    return false;
  }
}

function createSoftGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.24, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.18)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Sculpted organic curved leaf / blossom petal geometry for drifting Forest FX
function createCurvedLeafGeometry() {
  const geo = new THREE.PlaneGeometry(0.46, 0.92, 4, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const yn = (y + 0.46) / 0.92; // 0..1 base to tip
    // Taper smoothly into a graceful pointed willow leaf / petal silhouette
    const widthProfile = Math.sin(yn * Math.PI) * (0.4 + 0.65 * Math.sin(yn * Math.PI * 0.85));
    const nx = x * widthProfile;
    // Gentle organic cup & arc curl
    const nz = Math.sin(yn * Math.PI) * 0.11 - Math.abs(nx) * 0.16;
    pos.setXYZ(i, nx, y, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

// ============================================================
// LAYER 1: FULL-SCREEN MORPHING GLSL BACKDROP SHADER (11 WORLDS)
// ============================================================
const BACKDROP_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

const BACKDROP_FRAGMENT_SHADER = `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform float uBgTime;
  uniform float uColorTime;
  uniform vec2 uMoonPos;
  uniform vec2 uResolution;
  uniform float uSceneA;
  uniform float uSceneB;
  uniform float uMorph;
  uniform float uTwist;
  uniform float uKaleido;
  uniform float uQuality;
  uniform float uUnderwater;
  uniform vec3 uPalA;
  uniform vec3 uPalB;
  uniform vec3 uPalC;
  uniform vec3 uPalD;
  uniform vec4 uFocal0;
  uniform vec4 uFocal1;
  uniform vec4 uFocal2;
  uniform float uHudMask;

  #define PI 3.14159265359
  #define TAU 6.28318530718

  mat2 rot(float a) {
    float c = cos(a), s = sin(a);
    return mat2(c, -s, s, c);
  }

  vec3 palette(float t) {
    return clamp(uPalA + uPalB * cos(TAU * (uPalC * t + uPalD)), 0.0, 1.35);
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec2 hash22(vec2 p) {
    vec3 a = fract(p.xyx * vec3(123.34, 234.34, 345.65));
    a += dot(a, a + 34.45);
    return fract(vec2(a.x * a.y, a.y * a.z));
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    int oct = uQuality > 0.65 ? 5 : (uQuality > 0.30 ? 4 : 3);
    for (int i = 0; i < 5; i++) {
      if (i >= oct) break;
      v += a * vnoise(p);
      p = m * p * 2.02 + vec2(0.13, -0.17);
      a *= 0.5;
    }
    return v;
  }

  // Lightweight 2- and 3-octave FBM helpers for fast painterly granulation & washes
  float fbm2(vec2 p) {
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    float v = 0.55 * vnoise(p);
    p = m * p * 2.02 + vec2(0.13, -0.17);
    v += 0.32 * vnoise(p);
    return v;
  }

  float fbm3(vec2 p) {
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    float v = 0.52 * vnoise(p);
    p = m * p * 2.02 + vec2(0.13, -0.17);
    v += 0.28 * vnoise(p);
    p = m * p * 2.02 + vec2(0.13, -0.17);
    v += 0.16 * vnoise(p);
    return v;
  }

  // World 0: Velvet Silk Julia Fractal (zoomed-in, off-center drifting gossamer filaments over smoky obsidian core)
  vec3 renderJulia(vec2 p, float t) {
    // Zoom in (~1.9x) and glide slowly along a sweeping off-center spiral arm instead of a dead-center knot
    vec2 drift = vec2(-0.30 + sin(t * 0.026) * 0.24, 0.14 + cos(t * 0.021) * 0.18);
    vec2 z = p * (0.62 + 0.08 * sin(t * 0.062)) * rot(t * 0.022) + drift;
    vec2 c = vec2(-0.742, 0.184) + 0.030 * vec2(cos(t * 0.045), sin(t * 0.039));

    float trapMin = 10.0;
    float trapLine = 10.0;
    float iterSmooth = 0.0;
    float didEscape = 0.0;
    int maxIter = uQuality > 0.65 ? 42 : (uQuality > 0.30 ? 32 : 24);

    for (int i = 0; i < 42; i++) {
      if (i >= maxIter) break;
      z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
      float r2 = dot(z, z);
      trapMin = min(trapMin, r2);
      trapLine = min(trapLine, abs(z.x * z.y));
      if (r2 > 24.0) {
        iterSmooth = float(i) - log2(log2(r2)) + 4.0;
        didEscape = 1.0;
        break;
      }
      iterSmooth = float(i);
    }

    float n = clamp(iterSmooth / float(maxIter), 0.0, 1.0);
    float trapGlow = exp(-3.4 * sqrt(trapMin));
    float trapSilk = exp(-8.5 * trapLine);

    // Exterior: soft misty twilight wash that blooms into delicate gossamer filaments along the fractal shoreline
    vec3 extBase = palette(n * 1.15 + uColorTime * 0.012 + 0.12);
    vec3 extRim  = palette(n * 0.85 + trapGlow * 0.35 + uColorTime * 0.014 + 0.38);
    float outerWash = pow(n, 0.92) * 0.42;
    float shoreMist = smoothstep(0.18, 0.86, n) * (1.0 - smoothstep(0.86, 1.0, n) * 0.45);
    vec3 extCol = vec3(0.012, 0.015, 0.026)
      + extBase * (0.06 + outerWash)
      + extRim * (shoreMist * 0.34 + trapGlow * 0.18 + trapSilk * 0.16);

    // Interior: deep velvety midnight obsidian with faint whisper-thin internal silk veins (never blown-out solid cyan)
    vec3 intTint = palette(trapGlow * 0.55 + uColorTime * 0.012 + 0.25);
    vec3 intCol = vec3(0.014, 0.017, 0.030)
      + intTint * (0.07 + trapGlow * 0.19 + trapSilk * 0.17);

    // Seamless blend between velvet interior and smoky exterior shoreline
    vec3 col = mix(intCol, extCol, didEscape);

    // Gentle TV-safe desaturation & photographic highlight shoulder so Layer 2 & 3 stay crisp and restful
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(luma), 0.24);
    col = col / (1.0 + col * 0.82);
    return col * 0.72;
  }

  // World 1: Sacred Kaleidoscope Mandala (softly backlit silk tones, easy on the eyes)
  vec3 renderKaleidoscope(vec2 p, float t) {
    vec2 q = p * rot(t * 0.024);
    float r = length(q);
    float a = atan(q.y, q.x);
    float petals = 6.0 + 2.0 * floor(0.5 + 0.5 * sin(t * 0.04) * 2.0 + 1.0);
    float seg = TAU / max(petals, 6.0);
    a = mod(a + PI, seg);
    a = abs(a - seg * 0.5);
    vec2 kp = vec2(cos(a), sin(a)) * r;

    vec2 w1 = vec2(fbm(kp * 2.1 + t * 0.035), fbm(kp * 2.1 - t * 0.030 + 4.2));
    float field = fbm(kp * 2.8 + w1 * 1.65 - vec2(t * 0.025, 0.0));
    float rings = 0.5 + 0.5 * sin(r * 9.5 - t * 0.14 + field * 5.2);
    float filigree = pow(1.0 - abs(sin(kp.y * 12.0 + field * 3.5)), 5.0);

    vec3 col = palette(field * 1.15 + r * 0.30 + uColorTime * 0.013);
    col *= (0.32 + 0.46 * rings);
    col += palette(field + 0.38) * filigree * 0.24;
    col *= smoothstep(1.95, 0.15, r * 0.85);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(luma), 0.20);
    col = col / (1.0 + col * 0.65);
    return col * 0.72;
  }

  // World 2: Luminous Stained Glass Cathedral
  vec3 renderStainedGlass(vec2 p, float t) {
    vec2 q = p * rot(t * 0.018);
    float r = length(q);
    float a = atan(q.y, q.x);
    float fold = TAU / 8.0;
    vec2 rose = vec2(cos(abs(mod(a + PI, fold) - fold * 0.5)), sin(abs(mod(a + PI, fold) - fold * 0.5))) * r;
    vec2 uv = mix(q, rose, 0.42 + 0.25 * sin(t * 0.05)) * 2.75;
    uv += vec2(sin(t * 0.04) * 0.4, cos(t * 0.035) * 0.4);

    vec2 n = floor(uv);
    vec2 f = fract(uv);

    float md1 = 8.0;
    float md2 = 8.0;
    vec2 bestCell = vec2(0.0);

    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        o = 0.5 + 0.42 * sin(t * 0.18 + TAU * o);
        vec2 diff = g + o - f;
        float d = length(diff);
        if (d < md1) {
          md2 = md1;
          md1 = d;
          bestCell = n + g;
        } else if (d < md2) {
          md2 = d;
        }
      }
    }

    float edge = md2 - md1;
    float leadLine = smoothstep(0.025, 0.095, edge);
    float bevelGlow = exp(-edge * 14.0) * 0.55;
    float cellId = hash21(bestCell);
    float glassLight = 0.55 + 0.45 * sin(md1 * 5.0 - t * 0.2 + cellId * TAU);

    vec3 glassCol = palette(cellId * 1.15 + r * 0.25 + uColorTime * 0.014);
    float shimmer = fbm(uv * 1.8 + vec2(t * 0.06, -t * 0.04));
    glassCol *= (0.55 + 0.72 * glassLight * (0.7 + 0.5 * shimmer));
    glassCol += palette(cellId + 0.5) * bevelGlow;
    vec3 col = mix(vec3(0.02, 0.02, 0.04), glassCol, leadLine);
    col *= (0.7 + 0.55 * exp(-r * 0.95));
    return col * 0.88;
  }

  // World 3: Cosmic Nebula & Supernova Shockwave
  vec3 renderNebula(vec2 p, float t) {
    vec2 q = p * rot(t * 0.015);
    float r = length(q);

    vec2 warp1 = vec2(
      fbm(q * 1.45 + vec2(t * 0.024, -t * 0.018)),
      fbm(q * 1.45 + vec2(-t * 0.02, t * 0.026) + 5.2)
    );
    vec2 warp2 = vec2(
      fbm(q * 2.1 + warp1 * 1.7 + vec2(1.7, 9.2) + t * 0.015),
      fbm(q * 2.1 + warp1 * 1.7 + vec2(8.3, 2.8) - t * 0.014)
    );
    float cloud = fbm(q * 1.8 + warp2 * 1.65);

    float wavePhase = fract(t * 0.018);
    float waveR = wavePhase * 1.75;
    float shock = exp(-pow((r - waveR) * 8.5, 2.0)) * (1.0 - wavePhase) * (0.5 + 0.8 * cloud);
    float core = exp(-r * 2.6) * (0.65 + 0.5 * warp1.x);

    vec3 col = palette(cloud * 1.4 + warp2.x * 0.45 + uColorTime * 0.014);
    col *= smoothstep(0.18, 0.88, cloud) * 0.95;
    col += palette(warp1.y + 0.35) * shock * 0.9;
    col += palette(0.15 + uColorTime * 0.014) * core * 0.72;

    vec2 sg = floor(q * 28.0);
    vec2 sf = fract(q * 28.0) - 0.5;
    float rnd = hash21(sg);
    if (rnd > 0.965) {
      float twinkle = 0.55 + 0.45 * sin(uTime * 1.8 + rnd * 90.0);
      float star = smoothstep(0.14, 0.01, length(sf)) * twinkle;
      col += vec3(0.95, 0.97, 1.0) * star * 0.85;
    }

    return col;
  }

  // World 4: Underwater Bioluminescent Caustics & Ocean Wave Current
  vec3 renderCaustics(vec2 p, float t) {
    vec2 waveOffset = vec2(
      sin(p.y * 2.6 + t * 0.36) * 0.045 + cos(p.x * 1.8 - t * 0.24) * 0.025,
      cos(p.x * 2.2 + t * 0.30) * 0.035
    );
    vec2 q = (p + waveOffset) * 1.32;
    q.y -= t * 0.024;
    vec2 drift = vec2(sin(t * 0.05) * 0.34, cos(t * 0.04) * 0.22);

    vec2 c1 = q * 2.35 + drift;
    vec2 c2 = (q * rot(0.52)) * 2.85 - drift * 1.18;

    float w1 = fbm(c1 + vec2(fbm(c1 + t * 0.065), fbm(c1 - t * 0.052)));
    float w2 = fbm(c2 + vec2(fbm(c2 - t * 0.058), fbm(c2 + t * 0.048)));
    float caustic = pow(1.0 - abs(w1 - w2) * 1.9, 5.0);
    float deepWater = fbm(q * 1.15 + vec2(0.0, t * 0.032));

    float rayAngle = p.x * 4.4 + p.y * 1.35 + sin(t * 0.14) * 0.85;
    float rays = pow(0.5 + 0.5 * sin(rayAngle + fbm(p * 1.4 + t * 0.045) * 3.4), 4.0);
    rays *= smoothstep(-0.95, 0.98, p.y);
    float surfaceGlow = exp(-pow((1.05 - p.y) * 2.2, 2.0)) * (0.35 + 0.65 * caustic);

    vec3 abyss = palette(0.68 + deepWater * 0.35 + uColorTime * 0.012) * (0.26 + 0.40 * deepWater);
    vec3 web = palette(0.22 + caustic * 0.45 + uColorTime * 0.014) * caustic * 0.96;
    vec3 rayCol = palette(0.40 + uColorTime * 0.013) * (rays * 0.38 + surfaceGlow * 0.45);
    return abyss + web + rayCol;
  }

  // World 5: Silk Aurora Curtains
  vec3 renderAurora(vec2 p, float t) {
    vec3 col = palette(0.75 + p.y * 0.18 + uColorTime * 0.010) * (0.14 + 0.16 * smoothstep(-1.0, 0.9, p.y));

    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float xFlow = p.x * (1.25 + fi * 0.38) + sin(t * 0.055 + fi * 2.1) * 0.45;
      float ribbonCurve = sin(xFlow * 1.9 + t * (0.11 + fi * 0.025)) * 0.28
        + cos(xFlow * 0.85 - t * 0.07 + fi) * 0.18;
      float yRel = (p.y - ribbonCurve + 0.12 - fi * 0.16);

      float fold = fbm(vec2(xFlow * 2.6 + t * 0.04, yRel * 0.65 - t * 0.025));
      float curtain = exp(-abs(yRel - fold * 0.32) * (3.6 + fi * 0.7));
      float upwardTrail = smoothstep(-0.45, 0.25, yRel) * exp(-max(yRel, 0.0) * 1.45);
      float shimmer = 0.55 + 0.45 * sin(xFlow * 11.0 + fold * 7.0 - t * 0.22);

      vec3 ribbonCol = palette(0.18 + fi * 0.27 + fold * 0.55 + yRel * 0.35 + uColorTime * 0.014);
      col += ribbonCol * (curtain * 0.55 + upwardTrail * fold * 0.42) * shimmer * (0.72 - fi * 0.12);
    }

    float horizon = exp(-pow((p.y + 0.82) * 3.0, 2.0));
    col += palette(0.35 + uColorTime * 0.012) * horizon * 0.22;
    return col * 0.92;
  }

  // World 6: Liquid Oil & Iridescent Mercury
  vec3 renderLiquidOil(vec2 p, float t) {
    vec2 q = p * 1.18;
    vec2 v1 = vec2(
      fbm(q * 1.35 + vec2(t * 0.032, -t * 0.024)),
      fbm(q * 1.35 + vec2(-t * 0.028, t * 0.034) + 3.7)
    );
    vec2 v2 = vec2(
      fbm(q * 1.9 + v1 * 2.4 + vec2(t * 0.02, 5.1)),
      fbm(q * 1.9 + v1 * 2.4 + vec2(8.4, -t * 0.022))
    );
    float pool = fbm(q * 1.65 + v2 * 2.2);

    float contour = 0.5 + 0.5 * sin(pool * 13.5 + v1.x * 5.0 - t * 0.14);
    float ridge = pow(smoothstep(0.45, 0.96, contour), 3.0);
    float sheen = pow(max(0.0, 1.0 - abs(v2.x - v2.y) * 2.8), 4.0);

    vec3 base = palette(pool * 1.55 + v1.y * 0.55 + uColorTime * 0.014);
    vec3 irid = palette(pool * 2.2 + 0.42 + v2.x * 0.5);
    vec3 col = base * (0.44 + 0.62 * contour) + irid * (ridge * 0.42 + sheen * 0.58);
    return col * 0.86;
  }

  // World 7: Prism Crystal Geode
  vec3 renderPrismGeode(vec2 p, float t) {
    vec2 q = p * rot(t * 0.014) * 2.35;
    q += vec2(sin(t * 0.035) * 0.35, cos(t * 0.03) * 0.35);

    vec2 n = floor(q);
    vec2 f = fract(q);
    float md1 = 8.0;
    float md2 = 8.0;
    vec2 bestVec = vec2(0.0);
    vec2 bestCell = vec2(0.0);

    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        o = 0.5 + 0.38 * sin(t * 0.11 + TAU * o);
        vec2 diff = g + o - f;
        float d = dot(diff, diff);
        if (d < md1) {
          md2 = md1;
          md1 = d;
          bestVec = diff;
          bestCell = n + g;
        } else if (d < md2) {
          md2 = d;
        }
      }
    }

    float d1 = sqrt(md1);
    float d2 = sqrt(md2);
    float facetEdge = d2 - d1;
    float cellId = hash21(bestCell);

    vec2 facetN = normalize(bestVec + vec2(0.0001));
    vec2 beamDir = vec2(cos(t * 0.16), sin(t * 0.13));
    float spec = pow(max(0.0, dot(facetN, beamDir)), 3.2);
    float edgeHighlight = exp(-facetEdge * 18.0);

    vec3 facetCol = palette(cellId * 1.3 + dot(facetN, vec2(0.5, 0.8)) * 0.22 + uColorTime * 0.013);
    vec3 prismSpark = palette(cellId + spec * 0.55 + 0.33);
    vec3 col = facetCol * (0.34 + 0.44 * (1.0 - d1 * 0.62))
      + prismSpark * (spec * 0.36 + edgeHighlight * 0.28);

    float depthVignette = smoothstep(2.15, 0.2, length(p));
    col *= (0.58 + 0.42 * depthVignette);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(luma), 0.18);
    col = col / (1.0 + col * 0.60);
    return col * 0.74;
  }

  // World 8: Luminous Mycelial Web (pulsing organic bioluminescent fungal network)
  vec3 renderMycelium(vec2 p, float t) {
    vec2 q = p * 2.15 + vec2(sin(t * 0.028) * 0.4, cos(t * 0.022) * 0.35);
    vec2 warp = vec2(fbm(q * 0.85 + t * 0.024), fbm(q * 0.85 - t * 0.021 + 4.8));
    vec2 uv = q + warp * 1.35;

    vec2 n = floor(uv);
    vec2 f = fract(uv);
    float md1 = 8.0;
    float md2 = 8.0;
    vec2 bestCell = vec2(0.0);

    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        o = 0.5 + 0.42 * sin(t * 0.12 + TAU * o);
        vec2 diff = g + o - f;
        float d = length(diff);
        if (d < md1) {
          md2 = md1;
          md1 = d;
          bestCell = n + g;
        } else if (d < md2) {
          md2 = d;
        }
      }
    }

    // Primary thick mycelium filaments + fine secondary root tendrils
    float ridge = md2 - md1;
    float strandMain = exp(-ridge * 14.5);
    float strandSoft = exp(-ridge * 4.5);
    float fineThreads = pow(1.0 - abs(fbm(uv * 2.4 + t * 0.03) * 2.0 - 1.0), 5.0);

    // Slow travelling bioluminescent nutrient pulses gliding along the fungal web
    float pulse = 0.45 + 0.55 * sin(length(p) * 3.8 - t * 0.34 + warp.x * 5.0);
    float sporeNode = exp(-md1 * 7.0) * (0.5 + 0.5 * sin(t * 0.42 + hash21(bestCell) * TAU));

    vec3 soil = palette(0.72 + warp.y * 0.32 + uColorTime * 0.010) * (0.16 + 0.24 * warp.x);
    vec3 webCol = palette(0.24 + warp.x * 0.5 + pulse * 0.28 + uColorTime * 0.014);
    vec3 col = soil
      + webCol * (strandMain * (0.75 + 0.65 * pulse) + strandSoft * 0.28)
      + palette(0.55 + warp.y * 0.4) * (fineThreads * 0.42 + sporeNode * 0.85);
    return col * 0.90;
  }

  // World 9: Unfurling Fractal Fern Canopy (golden-angle botanical spirals & sunlit foliage)
  vec3 renderCanopy(vec2 p, float t) {
    vec2 q = p * rot(sin(t * 0.035) * 0.14);
    float r = length(q);
    float a = atan(q.y, q.x);

    // Layered botanical logarithmic fern spiral + frond ribs
    float spiral1 = sin(log(max(r, 0.02)) * 7.5 - a * 5.0 - t * 0.22);
    float spiral2 = sin(log(max(r, 0.02)) * 12.0 + a * 8.0 + t * 0.16);
    float sway = fbm(q * 1.9 + vec2(t * 0.03, -t * 0.025));

    // Delicate feather-like fern leaflet venation
    float leafCoord = (a * 6.0 + log(max(r, 0.02)) * 4.0 + sway * 2.6);
    float frond = pow(0.5 + 0.5 * sin(leafCoord), 2.5);
    float pinnae = pow(0.5 + 0.5 * sin(r * 24.0 + spiral1 * 2.4 - t * 0.3), 3.0);
    float veins = frond * (0.45 + 0.55 * pinnae);

    // Dappled forest sunlight beams piercing through moving leaves
    float sunDapple = pow(fbm(q * 2.3 + vec2(sin(t * 0.04) * 0.6, cos(t * 0.035) * 0.5)), 2.2) * 1.6;
    float bokeh = exp(-abs(spiral1 + spiral2 * 0.5) * 3.2) * 0.45;

    vec3 foliage = palette(0.32 + sway * 0.52 + veins * 0.35 + uColorTime * 0.013) * (0.30 + 0.72 * veins);
    vec3 sunlit = palette(0.12 + sunDapple * 0.4 + uColorTime * 0.015) * (sunDapple * 0.55 + bokeh * 0.55);
    return (foliage + sunlit) * 0.88;
  }

  // World 10: Drifting Volumetric Cloudscape & Sunlit Mist
  vec3 renderCloudscape(vec2 p, float t) {
    // Slow wind-driven multi-depth cloud layers (high cirrus + billowing cumulus)
    vec2 windSlow = vec2(t * 0.026, sin(t * 0.018) * 0.06);
    vec2 windFast = vec2(t * 0.048, -cos(t * 0.015) * 0.05);

    vec2 q1 = p * vec2(0.85, 1.25) - windSlow;
    vec2 warp = vec2(fbm(q1 * 1.15 + 1.4), fbm(q1 * 1.15 + 6.7));
    float cumulus = fbm(q1 * 1.55 + warp * 1.35);

    vec2 q2 = p * vec2(1.35, 1.95) - windFast;
    float cirrus = fbm(q2 * 1.85 + vec2(warp.y * 0.9, -warp.x * 0.7));

    // Soft backlit silver-lining rim along cloud tops
    float lightSample = fbm((q1 + vec2(-0.08, 0.10)) * 1.55 + warp * 1.35);
    float silverLining = clamp((cumulus - lightSample) * 4.2, 0.0, 1.0);
    float cloudMask = smoothstep(0.30, 0.82, cumulus);
    float wispMask = smoothstep(0.42, 0.85, cirrus) * 0.55;

    // Sky twilight vertical gradient
    vec3 sky = palette(0.68 + p.y * 0.22 + uColorTime * 0.012) * (0.28 + 0.26 * smoothstep(-1.0, 1.0, p.y));
    vec3 cloudBody = palette(0.28 + cumulus * 0.55 + uColorTime * 0.014) * (0.45 + 0.65 * cloudMask);
    vec3 rimGlow = palette(0.08 + uColorTime * 0.015) * (silverLining * 0.78 + wispMask * 0.45);

    vec3 col = mix(sky, cloudBody, cloudMask * 0.82) + rimGlow;
    return col * 0.92;
  }

  // World 11: Silk Fire / Solar Flames (slow-motion undulating liquid flame ribbons rising into dark velvet sky)
  vec3 renderSilkFire(vec2 p, float t) {
    float rise1 = t * 0.14;
    float rise2 = t * 0.21;

    // Gentle upward vertical fade so upper screen remains calm and open
    float heightFade = smoothstep(1.05, -0.82, p.y);
    float emberBase = smoothstep(0.35, -1.05, p.y);

    // Two layered slow-motion warped silk ribbons
    vec2 q1 = vec2(p.x * 1.15 + sin(p.y * 1.6 - rise1) * 0.18, p.y * 0.9 - rise1);
    float w1 = fbm(q1 * 1.65 + vec2(fbm(q1 * 1.2 + 2.3), -rise1 * 0.4));

    vec2 q2 = vec2(p.x * 1.65 - cos(p.y * 2.0 - rise2) * 0.14, p.y * 1.15 - rise2);
    float w2 = fbm(q2 * 2.05 + vec2(-w1 * 0.85, w1 * 0.55));

    float flameVeil = smoothstep(0.28, 0.84, w1 * 0.62 + w2 * 0.52) * heightFade;
    float hotCore = pow(clamp(flameVeil * (0.65 + 0.55 * emberBase), 0.0, 1.0), 2.1);
    float silkEdge = smoothstep(0.42, 0.72, w2) * smoothstep(0.92, -0.55, p.y) * 0.45;

    // Velvety dark backdrop enriched by active palette warmed toward molten amber/crimson
    vec3 deepBg = palette(0.74 + p.y * 0.14 + uColorTime * 0.010) * (0.14 + 0.16 * emberBase);
    vec3 fireMid = mix(palette(0.18 + w1 * 0.45 + uColorTime * 0.013), vec3(0.95, 0.34, 0.12), 0.36);
    vec3 fireGold = mix(palette(0.06 + w2 * 0.25 + uColorTime * 0.015), vec3(1.0, 0.78, 0.38), 0.42);

    vec3 col = deepBg + fireMid * flameVeil * 0.78 + fireGold * (hotCore * 0.85 + silkEdge * 0.42);
    return col * 0.92;
  }

  // World 12: Deep Storm & Silent Heat Lightning (side-flank angled strikes, sky crawlers, twin leaders & sheet glow)
  vec3 renderStormLightning(vec2 p, float t) {
    vec2 drift1 = vec2(t * 0.024, sin(t * 0.014) * 0.04);
    vec2 drift2 = vec2(t * 0.042, -cos(t * 0.012) * 0.03);

    vec2 q1 = p * vec2(0.88, 1.25) - drift1;
    vec2 warp = vec2(fbm(q1 * 1.1 + 3.1), fbm(q1 * 1.1 + 7.9));
    float cloudA = fbm(q1 * 1.6 + warp * 1.25);
    float cloudB = fbm((p * vec2(1.4, 1.9) - drift2) * 1.7 + warp * 0.65);

    // Organic non-metronomic storm rhythm (~7–10s per cycle on real uTime so lightning remains crisp & natural)
    float cycle = uTime * 0.122 + sin(uTime * 0.043) * 0.34;
    float epoch = floor(cycle);
    float phase = fract(cycle);

    float hSpecies = hash21(vec2(epoch, 7.13));
    float hSide = hash21(vec2(epoch, 19.7));
    float hPos = hash21(vec2(epoch, 31.4));
    float hAng = hash21(vec2(epoch, 47.9));
    float hJag = hash21(vec2(epoch, 61.2));
    float hTint = hash21(vec2(epoch, 83.6));

    // Vary dwell & fade profile subtly per strike (never harsh strobing)
    float peakEnd = 0.44 + hJag * 0.20;
    float arcEnv = smoothstep(0.05, 0.19, phase) * (1.0 - smoothstep(0.22, peakEnd, phase));
    float afterglow = smoothstep(0.03, 0.24, phase) * (1.0 - smoothstep(0.24, 0.84, phase));

    // Push origins away from dead center onto the left or right flanks (wide-screen composition)
    float sideSign = hSide < 0.56 ? -1.0 : 1.0;
    float flankX = sideSign * (0.64 + hPos * 0.78);

    // 4 Distinct Lightning Species:
    //   A (< 0.36): Angled side-flank spider bolt with 2 distinct branches
    //   B (< 0.64): High horizontal / shallow-angled cloud-to-cloud anvil crawler
    //   C (< 0.85): Steeper diagonal twin-leader ribbon bolt on the outer wing
    //   D (>= 0.85): Distant silent sheet-lightning cloud-belly bloom (no harsh bolt)
    bool isCrawler = (hSpecies >= 0.36 && hSpecies < 0.64);
    bool isTwin = (hSpecies >= 0.64 && hSpecies < 0.85);
    bool isSheet = (hSpecies >= 0.85);

    vec2 origin;
    float theta;
    float boltLen;
    if (isCrawler) {
      // Sweep horizontally or at a shallow diagonal across upper/mid clouds inward from a side edge
      origin = vec2(sideSign * (1.08 + hPos * 0.42), 0.18 + hAng * 0.68);
      theta = -sideSign * (1.12 + hAng * 0.38);
      boltLen = 1.25 + hJag * 0.55;
    } else if (isTwin) {
      origin = vec2(flankX, 0.82 + hAng * 0.24);
      theta = -sideSign * (0.28 + hAng * 0.42);
      boltLen = 1.35 + hJag * 0.42;
    } else {
      origin = vec2(flankX, 0.86 + hAng * 0.20);
      float inward = (hAng - 0.35) * 0.88;
      theta = -sideSign * (0.22 + abs(inward) * 0.58) * (hAng > 0.78 ? -1.0 : 1.0);
      boltLen = 1.28 + hJag * 0.48;
    }

    // Transform pixel into rotated local bolt coordinates (along = travel axis, across = lateral offset)
    vec2 lp = rot(theta) * (p - origin);
    float along = -lp.y;
    float across = lp.x;
    float uAlong = clamp(along / max(boltLen, 0.01), 0.0, 1.0);
    float spanMask = smoothstep(-0.06, 0.14, along) * smoothstep(boltLen + 0.12, boltLen * 0.72, along);

    // Per-strike randomized jaggedness frequency, kink amplitude, and core crispness
    float jagFreq = 2.8 + hJag * 3.2;
    float jagAmp = (isCrawler ? 0.34 : 0.24) + hPos * 0.26;
    float jagCoarse = (fbm(vec2(along * jagFreq + epoch * 4.7, epoch * 1.9)) - 0.5) * jagAmp;
    float jagFine = (vnoise(vec2(along * jagFreq * 2.5 + epoch * 2.3, 3.7)) - 0.5) * (jagAmp * 0.32);
    float boltPath = (jagCoarse + jagFine) * smoothstep(0.0, 0.22, uAlong);
    float dMain = abs(across - boltPath);

    float coreSharp = 30.0 + hPos * 26.0;
    float mainCore = exp(-dMain * coreSharp) * spanMask;
    float mainAura = exp(-dMain * (5.2 + hJag * 3.0)) * spanMask;

    // Fork 1 (primary side branch splitting at randomized height & angle)
    float f1Start = 0.18 + hash21(vec2(epoch, 9.1)) * 0.28;
    float f1Dir = hash21(vec2(epoch, 63.2)) > 0.5 ? 1.0 : -1.0;
    float f1Len = 0.34 + hash21(vec2(epoch, 27.5)) * 0.32;
    float f1T = uAlong - f1Start;
    float f1Mask = smoothstep(0.0, 0.05, f1T) * smoothstep(f1Len, 0.02, f1T) * spanMask;
    float f1Jag = (vnoise(vec2(along * 6.4 + epoch * 3.1, 2.7)) - 0.5) * 0.17;
    float f1Path = boltPath + f1Dir * max(f1T, 0.0) * (0.58 + hAng * 0.45) + f1Jag * smoothstep(0.0, 0.16, f1T);
    float fork1Core = exp(-abs(across - f1Path) * (coreSharp * 1.28)) * f1Mask;

    // Fork 2 (secondary opposing or trailing tendril — especially expressive on spider & crawler strikes)
    float f2Start = 0.42 + hash21(vec2(epoch, 51.8)) * 0.24;
    float f2Dir = -f1Dir;
    float f2Len = 0.24 + hash21(vec2(epoch, 74.1)) * 0.28;
    float f2T = uAlong - f2Start;
    float f2Mask = smoothstep(0.0, 0.05, f2T) * smoothstep(f2Len, 0.02, f2T) * spanMask;
    float f2Jag = (vnoise(vec2(along * 7.8 + epoch * 5.9, 8.1)) - 0.5) * 0.14;
    float f2Path = boltPath + f2Dir * max(f2T, 0.0) * (0.48 + hJag * 0.42) + f2Jag * smoothstep(0.0, 0.14, f2T);
    float fork2Core = exp(-abs(across - f2Path) * (coreSharp * 1.45)) * f2Mask;

    // Twin leader partner filament (for Species C twin-ribbon bolts)
    float twinCore = 0.0;
    if (isTwin) {
      float sep = (0.09 + 0.11 * sin(uAlong * 4.2 + epoch)) * smoothstep(0.0, 0.25, uAlong);
      float twinJag = (vnoise(vec2(along * (jagFreq * 1.4) + epoch * 6.3, 9.4)) - 0.5) * 0.14;
      float dTwin = abs(across - (boltPath + f1Dir * sep + twinJag));
      twinCore = exp(-dTwin * (coreSharp * 1.15)) * spanMask * 0.78;
    }

    float boltEnergy = isSheet
      ? 0.0
      : (mainAura * 0.40 + (mainCore + fork1Core * 0.72 + fork2Core * 0.52 + twinCore) * 1.08) * arcEnv;

    // Internal cloud scatter positioned along the active flank (sheet lightning gets twin lush cloud-belly blooms)
    vec2 midCloud = origin + vec2(sin(theta), -cos(theta)) * (boltLen * 0.45);
    float cloudScatter = exp(-length(p - midCloud) * 1.18) * (0.42 + 0.68 * cloudA);
    if (isSheet) {
      vec2 sheetLobeB = vec2(flankX * 0.85, -0.15 + hAng * 0.72);
      cloudScatter += exp(-length(p - sheetLobeB) * 1.05) * (0.45 + 0.72 * cloudB) * 0.85;
    }

    vec3 twilightSky = palette(0.76 + p.y * 0.18 + uColorTime * 0.010) * 0.22;
    vec3 stormClouds = palette(0.54 + cloudA * 0.32 + cloudB * 0.16) * (0.20 + 0.38 * smoothstep(0.28, 0.82, cloudA));
    vec3 spectralShift = mix(vec3(0.78, 0.90, 1.0), vec3(0.95, 0.84, 1.0), hTint);
    vec3 boltTint = mix(palette(0.14 + hTint * 0.18 + uColorTime * 0.012), spectralShift, 0.54);

    vec3 col = mix(twilightSky, stormClouds, 0.78);
    col += boltTint * cloudScatter * afterglow * (isSheet ? 0.86 : 0.64);
    col += boltTint * boltEnergy;
    return col * 0.90;
  }

  // World 13: Desert Heat Dunes (layered wind-sculpted twilight sand ridges & gentle thermal horizon shimmer)
  vec3 renderDesertDunes(vec2 p, float t) {
    // Subtle rising heat-mirage shimmer close to the horizon
    float mirageZone = exp(-abs(p.y + 0.08) * 3.8);
    vec2 sp = p;
    sp.x += sin(p.y * 18.0 - t * 1.15 + p.x * 3.0) * 0.012 * mirageZone;

    // Warm desert twilight sky gradient with a soft glowing horizon band
    float skyT = smoothstep(-0.25, 1.0, sp.y);
    vec3 skyTop = palette(0.72 + uColorTime * 0.010) * 0.28;
    vec3 skyHorizon = mix(palette(0.14 + uColorTime * 0.012), vec3(0.98, 0.64, 0.34), 0.36) * 0.78;
    vec3 col = mix(skyHorizon, skyTop, pow(skyT, 0.78));

    // Soft low desert sun/moon aura gliding steadily right-to-left across the twilight sky
    float sunDist = length(sp - vec2(uMoonPos.x, max(0.22, uMoonPos.y - 0.10)));
    col += mix(palette(0.08), vec3(1.0, 0.86, 0.56), 0.48) * exp(-sunDist * 2.9) * 0.45;

    // 4 parallax receding sculpted sand ridges with wind-ripple shading
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float drift = t * (0.014 + fi * 0.011);
      float xCoord = sp.x * (0.85 + fi * 0.32) + drift + fi * 2.1;
      float ridgeY = 0.06 - fi * 0.24
        + sin(xCoord * 1.35) * (0.14 - fi * 0.015)
        + cos(xCoord * 2.45 + fi * 1.4) * 0.055
        + (fbm(vec2(xCoord * 0.9, fi * 3.1)) - 0.5) * 0.08;

      float mask = smoothstep(ridgeY + 0.022, ridgeY - 0.012, sp.y);
      float crestRim = exp(-abs(sp.y - ridgeY) * 24.0) * smoothstep(ridgeY + 0.05, ridgeY - 0.02, sp.y);
      float slopeShadow = smoothstep(ridgeY, ridgeY - 0.42, sp.y);
      float ripples = 0.88 + 0.12 * sin((sp.x * 16.0 + sp.y * 28.0) * (1.0 + fi * 0.2) + fbm(sp * 4.5 + fi) * 4.0);

      vec3 duneTone = mix(
        mix(palette(0.24 + fi * 0.11 + uColorTime * 0.010), vec3(0.76, 0.42, 0.22), 0.35),
        palette(0.68 + fi * 0.06) * 0.22,
        slopeShadow * 0.72 + (3.0 - fi) * 0.08
      ) * ripples;
      vec3 rimLight = mix(palette(0.08 + uColorTime * 0.012), vec3(1.0, 0.82, 0.50), 0.42) * crestRim * (0.35 + fi * 0.12);

      col = mix(col, duneTone + rimLight, mask);
    }

    return col * 0.92;
  }

  // World 14: Ink-in-Water Wash (calm painterly sumi-e & watercolor plumes unfurling in liquid light)
  vec3 renderInkWash(vec2 p, float t) {
    float slow = t * 0.052;
    vec2 q = p * 0.78;
    // Double domain-warped liquid ink diffusion
    vec2 warp1 = vec2(
      fbm(q * 1.25 + vec2(slow, -slow * 0.6) + 1.7),
      fbm(q * 1.25 + vec2(-slow * 0.7, slow * 0.5) + 5.2)
    );
    vec2 warp2 = vec2(
      fbm(q * 1.75 + warp1 * 1.65 + vec2(0.0, slow * 0.4)),
      fbm(q * 1.75 + warp1 * 1.65 + vec2(3.4, -slow * 0.35))
    );
    float plume = fbm(q * 1.45 + warp2 * 1.85);
    float veil = fbm(q * 2.2 - warp1 * 1.15 + slow * 0.25);

    // Delicate dark sumi ink core surrounded by luminous watercolor bloom edges
    float inkDensity = smoothstep(0.34, 0.78, plume);
    float pigmentEdge = smoothstep(0.28, 0.48, plume) * (1.0 - smoothstep(0.50, 0.74, plume));
    float washSilk = smoothstep(0.38, 0.82, veil) * 0.55;

    vec3 paperLight = palette(0.78 + p.y * 0.12 + uColorTime * 0.010) * 0.26 + vec3(0.04, 0.05, 0.08);
    vec3 inkCore = palette(0.62 + warp2.x * 0.25) * 0.16;
    vec3 bloomTint = palette(0.16 + warp1.y * 0.48 + uColorTime * 0.013) * (0.72 + 0.35 * washSilk);
    vec3 goldVein = palette(0.05 + veil * 0.25) * pow(pigmentEdge, 1.4) * 0.78;

    vec3 col = mix(paperLight, bloomTint, smoothstep(0.24, 0.66, plume) * 0.75);
    col = mix(col, inkCore, inkDensity * 0.58);
    col += goldVein + bloomTint * washSilk * 0.28;
    return col * 0.94;
  }

  // World 15: Sunlit Cathedral Beams (diagonal volumetric god-rays streaming gently through deep atmospheric haze)
  vec3 renderCathedralBeams(vec2 p, float t) {
    // Rotate coordinates to align with serene diagonal light shafts drifting slowly across the wide nave
    vec2 rp = rot(-0.56) * (p - vec2(uFocal1.x * 0.52, 0.55));

    // Multi-scale parallel shaft bands softly undulating in slow motion
    float shaftA = 0.5 + 0.5 * sin(rp.x * 5.8 + sin(t * 0.12) * 0.9);
    float shaftB = 0.5 + 0.5 * sin(rp.x * 11.4 - t * 0.16 + fbm(vec2(rp.x * 2.2, t * 0.04)) * 2.2);
    float shaftC = 0.5 + 0.5 * cos(rp.x * 3.1 + t * 0.08);
    float beams = pow(shaftA * 0.55 + shaftB * 0.30 + shaftC * 0.15, 2.2);

    // Distance attenuation along the ray axis + atmospheric dust haze modulation
    float alongRay = smoothstep(-1.45, 0.85, rp.y);
    float haze = 0.55 + 0.45 * fbm(p * 1.45 + vec2(t * 0.025, -t * 0.018));
    float rayIntensity = beams * alongRay * haze;

    // Deep velvety cathedral interior backdrop
    vec3 deepAir = palette(0.74 + p.y * 0.18 + uColorTime * 0.010) * (0.16 + 0.14 * smoothstep(-1.0, 1.0, p.y));
    vec3 warmShaft = mix(palette(0.10 + shaftC * 0.18 + uColorTime * 0.012), vec3(1.0, 0.88, 0.62), 0.44);
    vec3 haloBounce = palette(0.32 + haze * 0.3) * 0.22 * alongRay;

    vec3 col = deepAir + haloBounce + warmShaft * rayIntensity * 0.98;
    return col * 0.92;
  }

  // Shared fast fine-art cold-press cotton / mulberry paper tooth helper (1 vnoise + analytical fiber)
  float paperGrain(vec2 p) {
    float coarse = vnoise(p * 24.0) * 0.72;
    float fiber = (0.5 + 0.5 * sin(p.x * 130.0 + sin(p.y * 42.0))) * 0.28;
    return (coarse + fiber) - 0.5;
  }

  // World 16: Wet-on-Wet Watercolor Misty Mountains (twilight cold-press paper & layered bleeding ridges)
  vec3 renderWatercolorMountains(vec2 p, float t) {
    float grain = paperGrain(p);
    float skyT = smoothstep(-0.35, 1.05, p.y);

    // Damp twilight cold-press paper base with soft wet-on-wet sky pigment washes
    float skyWash = fbm3(p * vec2(1.15, 1.45) + vec2(t * 0.014, -t * 0.008));
    float skyBloom = smoothstep(0.32, 0.72, skyWash);
    float skyTideEdge = exp(-abs(skyWash - 0.52) * 14.0) * 0.32;

    vec3 paperSkyLow = mix(palette(0.16 + uColorTime * 0.010), vec3(0.46, 0.38, 0.44), 0.30) * 0.62;
    vec3 paperSkyHigh = palette(0.72 + uColorTime * 0.008) * 0.28;
    vec3 col = mix(paperSkyLow, paperSkyHigh, pow(skyT, 0.78));
    col = mix(col, palette(0.28 + skyWash * 0.25 + uColorTime * 0.011) * 0.54, skyBloom * 0.38);
    // Subtle darker capillary tide-mark where upper wet sky wash pools
    col *= (1.0 - skyTideEdge * 0.24);

    // Soft watercolor moon/sun bleed gliding right-to-left through damp mist
    vec2 sunPos = uMoonPos;
    float sunWash = exp(-length(p - sunPos) * 2.25);
    col += mix(palette(0.08 + uColorTime * 0.011), vec3(1.0, 0.88, 0.72), 0.48) * sunWash * 0.40;

    // Shared wet paper granulation evaluated once outside the ridge loop
    float sharedGran = fbm2(p * 3.1 + vec2(t * 0.014, -t * 0.008));

    // 4 Layered wet-on-wet watercolor mountain ridges fading downward into misty valleys
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float drift = t * (0.010 + fi * 0.007) * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0);
      float xCoord = p.x * (0.72 + fi * 0.24) + drift + fi * 4.3;
      float ridge = 0.26 - fi * 0.26
        + (fbm2(vec2(xCoord, fi * 2.1 + 1.3)) - 0.42) * (0.48 - fi * 0.06)
        + sin(xCoord * 1.4 + fi) * 0.06;

      // Soft bleeding wet ridge edge (fuzzier in back, crisper in foreground)
      float bleedW = 0.065 - fi * 0.011;
      float underRidge = smoothstep(ridge + bleedW, ridge - bleedW, p.y);
      // Authentic darker watercolor pigment tide-mark along the upper crest
      float crestRim = exp(-abs(p.y - ridge) * (24.0 + fi * 8.0));
      // Pigment fades softly into pale valley fog near the foot of each ridge
      float depthBelow = clamp((ridge - p.y) * 2.4, 0.0, 1.0);
      float valleyMist = smoothstep(0.18, 0.95, depthBelow) * (0.55 - fi * 0.10);
      float wetGran = 0.84 + 0.30 * (0.5 + 0.5 * sin(sharedGran * 5.0 + fi * 1.9 + p.x * 1.6));

      vec3 ridgePigment = palette(0.56 + fi * 0.11 + uColorTime * 0.010) * (0.48 - fi * 0.085) * wetGran;
      vec3 mistTone = mix(palette(0.24 + uColorTime * 0.009), vec3(0.76, 0.80, 0.92), 0.35) * 0.42;
      vec3 layerCol = mix(ridgePigment, mistTone, valleyMist);
      layerCol *= (1.0 - crestRim * 0.36);

      col = mix(col, layerCol, underRidge * (0.76 + fi * 0.07));
    }

    col *= (1.0 + grain * 0.14);
    return col * 0.94;
  }

  // World 17: Watercolor Coastal Horizon (Turner-inspired wet dusk sky melting into tidal reflections)
  vec3 renderWatercolorCoast(vec2 p, float t) {
    float grain = paperGrain(p);
    float horizonY = -0.06 + sin(p.x * 0.6 + t * 0.04) * 0.018;
    float isWater = smoothstep(horizonY + 0.045, horizonY - 0.045, p.y);

    // Wide horizontal wet-on-wet sky washes
    vec2 skyP = vec2(p.x * 0.65 - t * 0.018, p.y * 1.65);
    float washA = fbm3(skyP * 1.35 + 2.1);
    float washB = fbm2(skyP * 2.4 - vec2(t * 0.025, 4.7));
    float skyBand = smoothstep(-0.1, 0.95, p.y);

    vec3 duskZenith = palette(0.74 + uColorTime * 0.009) * 0.28;
    vec3 duskAmber = mix(palette(0.12 + washA * 0.16 + uColorTime * 0.011), vec3(0.95, 0.66, 0.48), 0.34) * 0.72;
    vec3 cloudPigment = palette(0.44 + washB * 0.22 + uColorTime * 0.009) * 0.46;

    vec3 skyCol = mix(duskAmber, duskZenith, pow(skyBand, 0.72));
    skyCol = mix(skyCol, cloudPigment, smoothstep(0.38, 0.76, washA) * 0.48);
    float cloudEdge = exp(-abs(washA - 0.56) * 16.0);
    skyCol *= (1.0 - cloudEdge * 0.22);

    // Glowing twilight sun/moon wash gliding right-to-left above horizon
    float glowX = uMoonPos.x;
    float sunGlow = exp(-length(vec2((p.x - glowX) * 0.78, (p.y - max(horizonY + 0.20, uMoonPos.y - 0.08)) * 1.15)) * 2.1);
    vec3 warmBloom = mix(palette(0.08 + uColorTime * 0.012), vec3(1.0, 0.86, 0.66), 0.45);
    skyCol += warmBloom * sunGlow * 0.46;

    // Wet reflected coastal tidebands below the horizon with soft horizontal brush streaks
    float waterDepth = clamp(horizonY - p.y, 0.0, 1.2);
    vec2 wUv = vec2(p.x * 0.55 + t * 0.022, waterDepth * 5.2 - t * 0.05);
    float tideStreak = fbm2(wUv + vec2(washB * 0.6, 0.0));
    float rippleBrush = 0.5 + 0.5 * sin(waterDepth * 38.0 - t * 0.36 + tideStreak * 5.2);

    vec3 seaDeep = palette(0.66 + waterDepth * 0.18 + uColorTime * 0.010) * (0.34 - waterDepth * 0.12);
    vec3 seaRefl = mix(duskAmber * 0.72, cloudPigment * 0.85, smoothstep(0.0, 0.65, waterDepth));
    vec3 waterCol = mix(seaRefl, seaDeep, 0.38 + 0.48 * smoothstep(0.05, 0.95, waterDepth));
    waterCol += warmBloom * exp(-abs(p.x - glowX) * (1.85 - waterDepth * 0.65)) * (0.22 + 0.42 * rippleBrush) * exp(-waterDepth * 1.15);
    waterCol *= (0.88 + 0.24 * tideStreak);

    float horizonBleed = exp(-abs(p.y - horizonY) * 16.0);
    vec3 col = mix(skyCol, waterCol, isWater);
    col = mix(col, mix(duskAmber, warmBloom, 0.35) * 0.68, horizonBleed * 0.36);

    col *= (1.0 + grain * 0.15);
    return col * 0.94;
  }

  // World 18: Nocturnal Wet-on-Wet Pigment Blooms (drops of watercolor bleeding across damp paper from 3 off-center spots)
  vec3 renderWatercolorBlooms(vec2 p, float t) {
    float grain = paperGrain(p);
    vec3 col = palette(0.76 + p.y * 0.10 + uColorTime * 0.008) * (0.17 + 0.05 * grain);

    // Shared organic domain-warp & granulation computed once outside loop for 60fps smoothness
    vec2 baseWarp = vec2(
      fbm2(p * 1.45 + vec2(t * 0.024, 3.7)),
      fbm2(p * 1.45 + vec2(-t * 0.020, 7.1))
    ) - 0.44;
    float baseGran = fbm2(p * 3.1 + baseWarp * 1.4);

    // 3 asynchronous off-center pigment blooms driven by uFocal0..2
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      vec4 foc = (i == 0) ? uFocal0 : ((i == 1) ? uFocal1 : uFocal2);
      vec2 center = foc.xy;
      float swell = foc.z;
      vec2 d = p - center;

      vec2 warp = rot(fi * 2.1) * baseWarp;
      float warpedR = length(d + warp * 0.56);
      float targetRadius = 0.52 + swell * 0.54;

      // Soft translucent pigment interior + concentrated capillary wet-edge ring
      float inside = smoothstep(targetRadius + 0.16, targetRadius - 0.20, warpedR);
      float wetEdge = exp(-pow((warpedR - targetRadius * 0.92) / 0.095, 2.0));
      float granulation = 0.74 + 0.38 * (0.5 + 0.5 * sin(baseGran * 6.0 + fi * 2.2));

      vec3 washTint = palette(0.14 + fi * 0.28 + warp.x * 0.18 + uColorTime * 0.012);
      vec3 bodyCol = washTint * (0.42 + 0.22 * swell) * granulation;
      vec3 edgeCol = mix(washTint * 0.85, palette(0.05 + fi * 0.30 + uColorTime * 0.012), 0.35) * 0.78;

      col = mix(col, col * 0.52 + bodyCol, inside * 0.72);
      col += edgeCol * wetEdge * (0.34 + 0.26 * swell);
    }

    float backrun = smoothstep(0.54, 0.78, baseGran);
    col += palette(0.32 + uColorTime * 0.011) * backrun * 0.14;
    col *= (1.0 + grain * 0.16);
    return col * 0.94;
  }

  // World 19: Swirling Impasto Oil Brushstrokes (meditative thick palette-knife sky on woven linen)
  vec3 renderImpastoSky(vec2 p, float t) {
    vec2 flow = vec2(0.45, 0.08 * sin(p.x * 1.5 + t * 0.08));
    vec2 d0 = p - uFocal0.xy;
    vec2 d1 = p - uFocal1.xy;
    float r0 = length(d0) + 0.18;
    float r1 = length(d1) + 0.18;
    flow += vec2(-d0.y, d0.x) * (0.75 * exp(-r0 * 1.05));
    flow -= vec2(-d1.y, d1.x) * (0.68 * exp(-r1 * 1.10));
    float ang = atan(flow.y, flow.x);

    vec2 sp = rot(-ang) * p;
    vec2 strokeUv = vec2(sp.x * 7.5 - t * 0.12, sp.y * 26.0);
    vec2 cellId = floor(strokeUv);
    vec2 cellF = fract(strokeUv);

    float hStroke = hash21(cellId);
    float hShift = hash21(cellId + 19.3);
    float dabMask = smoothstep(0.04, 0.20, cellF.x) * smoothstep(0.96, 0.78, cellF.x)
                  * smoothstep(0.06, 0.28, cellF.y) * smoothstep(0.94, 0.72, cellF.y);
    float bristles = 0.5 + 0.5 * sin(cellF.y * 22.0 + hShift * 6.28);
    float ridgeLight = smoothstep(0.45, 0.88, cellF.y) * (0.55 + 0.45 * bristles) * dabMask;

    vec2 strokeUv2 = vec2(sp.x * 5.2 + 3.7 - t * 0.08, sp.y * 18.0 + 4.1);
    vec2 cellId2 = floor(strokeUv2);
    vec2 cellF2 = fract(strokeUv2);
    float hStroke2 = hash21(cellId2 + 31.7);
    float dabMask2 = smoothstep(0.05, 0.22, cellF2.x) * smoothstep(0.95, 0.76, cellF2.x)
                   * smoothstep(0.08, 0.30, cellF2.y) * smoothstep(0.92, 0.70, cellF2.y);

    float swirlEnergy = exp(-r0 * 1.25) + exp(-r1 * 1.30);
    vec3 baseCoat = palette(0.72 + fbm2(p * 1.1 + t * 0.015) * 0.24 + uColorTime * 0.010) * 0.26;
    vec3 dabCol1 = palette(0.14 + hStroke * 0.42 + swirlEnergy * 0.24 + uColorTime * 0.011) * (0.48 + 0.38 * swirlEnergy);
    vec3 dabCol2 = palette(0.32 + hStroke2 * 0.38 + p.y * 0.15 + uColorTime * 0.011) * (0.42 + 0.32 * swirlEnergy);

    vec3 col = mix(baseCoat, dabCol2, dabMask2 * 0.62);
    col = mix(col, dabCol1, dabMask * 0.76);
    col += mix(dabCol1, vec3(1.0, 0.94, 0.80), 0.38) * ridgeLight * 0.26;
    float linen = (sin(p.x * 140.0) * sin(p.y * 140.0)) * 0.035;
    col *= (1.0 + linen);
    return col * 0.92;
  }

  // Fast single-pass 3x3 Voronoi (9 iterations total) returning (edgeDist = d2-d1, d1, cellHash)
  vec3 voronoiFast(vec2 x, float t) {
    vec2 n = floor(x);
    vec2 f = fract(x);
    float d1 = 8.0;
    float d2 = 8.0;
    float cellHash = 0.0;

    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        float h1 = hash21(n + g);
        float h2 = hash21(n + g + 37.2);
        vec2 o = 0.5 + 0.42 * sin(t * 0.065 + TAU * vec2(h1, h2));
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          cellHash = h1;
        } else if (d < d2) {
          d2 = d;
        }
      }
    }
    float s1 = sqrt(d1);
    float s2 = sqrt(d2);
    return vec3(s2 - s1, s1, cellHash);
  }

  // World 20: Antique Gold-Leaf Kintsugi & Lacquer Wash (deep ceramic pigment shards joined by subtle burnished gold hairlines)
  vec3 renderKintsugiLacquer(vec2 p, float t) {
    float grain = paperGrain(p);
    vec2 warp = vec2(
      fbm2(p * 1.4 + vec2(t * 0.015, 2.1)),
      fbm2(p * 1.4 + vec2(-t * 0.012, 8.7))
    ) - 0.44;
    vec2 kp = p * 1.65 + warp * 0.46;
    vec3 vMain = voronoiFast(kp, t);
    float seamD = vMain.x;
    float cellId = vMain.z;

    // Fast ridged hairline craquelure (replaces a second heavy Voronoi loop)
    float glazeMottle = fbm2(p * 2.8 + cellId * 5.0 + vec2(t * 0.01, -t * 0.008));
    float fineRidge = abs(glazeMottle - 0.44);

    vec3 plateCol = palette(0.54 + cellId * 0.28 + glazeMottle * 0.14 + uColorTime * 0.010) * (0.17 + 0.15 * glazeMottle);
    plateCol *= smoothstep(0.0, 0.08, seamD) * 0.62 + 0.38;

    // Slow diagonal raking light so seams rest dim and only catch a soft gallery glint as light drifts across
    float rakingLight = pow(0.5 + 0.5 * sin(p.x * 1.45 - p.y * 0.95 - t * 0.14 + warp.y * 2.2), 2.6);
    float microGlint = 0.5 + 0.5 * sin(p.x * 4.2 + p.y * 3.1 - t * 0.32 + warp.x * 3.5);

    float mainVein = exp(-seamD * 64.0) * (0.34 + 0.46 * rakingLight * (0.65 + 0.35 * microGlint));
    float mainHalo = exp(-seamD * 22.0) * (0.04 + 0.06 * rakingLight);
    float hairlineVein = exp(-fineRidge * 78.0) * (0.06 + 0.08 * rakingLight * microGlint);

    vec3 goldBase = mix(vec3(0.54, 0.38, 0.17), palette(0.14 + uColorTime * 0.011), 0.38);
    vec3 goldGlint = mix(vec3(0.76, 0.59, 0.30), palette(0.08 + uColorTime * 0.011), 0.32);
    vec3 seamCol = mix(goldBase, goldGlint, rakingLight);

    vec3 col = plateCol + goldBase * mainHalo + seamCol * (mainVein * 0.72 + hairlineVein);
    col *= (1.0 + grain * 0.09);
    return col * 0.92;
  }

  // World 21: Ukiyo-e Woodblock Mist & Waves (layered Japanese woodblock swells on mulberry washi paper)
  vec3 renderUkiyoeWaves(vec2 p, float t) {
    float grain = paperGrain(p * vec2(0.75, 1.45));
    // Soft twilight mulberry washi sky with classic woodblock bokashi gradient
    float skyGrad = smoothstep(-0.25, 1.0, p.y);
    vec3 skyLow = mix(palette(0.16 + uColorTime * 0.010), vec3(0.74, 0.66, 0.58), 0.28) * 0.56;
    vec3 skyHigh = palette(0.70 + uColorTime * 0.009) * 0.26;
    vec3 col = mix(skyLow, skyHigh, pow(skyGrad, 0.76));

    // Pale woodblock moon/sun disc gliding right-to-left behind horizontal mist bands
    vec2 discPos = uMoonPos;
    float discMask = smoothstep(0.30, 0.275, length(p - discPos));
    vec3 discCol = mix(vec3(0.96, 0.88, 0.74), palette(0.08 + uColorTime * 0.011), 0.24) * 0.86;
    col = mix(col, discCol, discMask * 0.82);

    // Classic horizontal drifting woodblock mist ribbons (kasumi) across upper sky
    float mistBand1 = exp(-pow((p.y - 0.34 - sin(p.x * 0.8 + t * 0.06) * 0.03) / 0.085, 2.0))
                    * smoothstep(-0.2, 0.7, sin(p.x * 1.15 - t * 0.08 + 1.0));
    float mistBand2 = exp(-pow((p.y - 0.14 - cos(p.x * 0.9 - t * 0.05) * 0.025) / 0.070, 2.0))
                    * smoothstep(-0.3, 0.7, cos(p.x * 1.35 + t * 0.06));
    vec3 kasumiCol = mix(palette(0.22 + uColorTime * 0.010), vec3(0.84, 0.82, 0.78), 0.36) * 0.54;
    col = mix(col, kasumiCol, clamp(mistBand1 * 0.44 + mistBand2 * 0.38, 0.0, 0.55));

    // 4 Layered stylized rolling Ukiyo-e woodblock ocean swells with crisp ink crest lines & pale foam lace
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      float dir = mod(fi, 2.0) < 0.5 ? 1.0 : -1.0;
      float phase = p.x * (1.85 + fi * 0.42) - t * (0.20 + fi * 0.06) * dir + fi * 2.4;
      // Characteristic asymmetric curling woodblock wave silhouette (sharp crests, wide troughs)
      float swell = sin(phase) + 0.30 * sin(phase * 2.0 - 0.65 * dir) + 0.10 * sin(phase * 3.0);
      float waveY = 0.04 - fi * 0.25 + swell * (0.11 + fi * 0.015);

      float belowWave = smoothstep(waveY + 0.012, waveY - 0.012, p.y);
      float depthInWave = clamp((waveY - p.y) * 3.4, 0.0, 1.0);
      // Curved interior woodblock water-rib striations following the wave contour
      float woodblockRibs = 0.5 + 0.5 * sin((waveY - p.y) * 44.0 + sin(phase) * 1.4);

      vec3 waveTop = mix(palette(0.46 + fi * 0.08 + uColorTime * 0.010), vec3(0.32, 0.54, 0.68), 0.32) * (0.58 - fi * 0.06);
      vec3 waveDeep = palette(0.68 + fi * 0.06 + uColorTime * 0.010) * (0.28 - fi * 0.03);
      vec3 waveCol = mix(waveTop, waveDeep, smoothstep(0.0, 0.85, depthInWave));
      waveCol *= (0.90 + 0.16 * woodblockRibs);

      // Pale woodblock foam trim & fine dark sumi ink outline right along each wave crest
      float foamTrim = smoothstep(0.055, 0.010, abs(p.y - (waveY - 0.018))) * smoothstep(0.15, 0.85, swell);
      float inkLine = exp(-abs(p.y - waveY) * 105.0);
      vec3 foamCol = mix(vec3(0.95, 0.93, 0.88), palette(0.10 + uColorTime * 0.011), 0.16) * 0.84;

      vec3 layerCol = mix(waveCol, foamCol, foamTrim * 0.72);
      layerCol = mix(layerCol, vec3(0.05, 0.07, 0.12), inkLine * 0.75);
      col = mix(col, layerCol, belowWave);
    }

    // Subtle fibrous mulberry washi paper tooth
    col *= (1.0 + grain * 0.15);
    return col * 0.94;
  }

  // World 22: Aged / Peeled Layered Paint Patina (weathered multi-coat overpainted strata with meditative
  // time-lapse peeling fronts, gentle wall pan, living craquelure, sweeping raking-light shadows & rust blooms)
  float peeledElevation(vec2 wp, float rt, float crackEdge) {
    vec2 evo = vec2(rt * 0.024, -rt * 0.018);
    vec2 warp = vec2(
      fbm2(wp * 1.15 + evo + vec2(3.1, 7.4)),
      fbm2(wp * 1.15 - evo * 0.82 + vec2(11.3, 2.6))
    ) - 0.45;
    float broadPeel = fbm3(wp * 1.32 + warp * 0.66 + vec2(0.0, rt * 0.015));
    float fineFlake = fbm2(wp * 4.3 + warp * 0.88 - evo * 1.15);
    // Vertical weathered wood/metal grain pull so peels tear naturally along weathered streaks
    float verticalGrain = fbm2(vec2(wp.x * 5.4 + warp.x * 0.42, wp.y * 1.05 + rt * 0.012));
    // Fractures pull the elevation sharply downward along Voronoi craquelure fissures
    float fissureCut = smoothstep(0.0, 0.13, crackEdge);
    return broadPeel * 0.62 + fineFlake * 0.23 + verticalGrain * 0.15 - (1.0 - fissureCut) * 0.17;
  }

  vec3 renderPeeledPaint(vec2 p, float t) {
    // Use real seconds (uTime) so meditative weathering rhythms (~25-40s) stay clearly alive within a ~2m scene stay
    float rt = uTime;

    // Gentle meditative gallery-wall pan + organic micro-sway so endless weathered strata glide slowly past
    vec2 wallPan = vec2(
      rt * 0.018 + sin(rt * 0.048) * 0.055,
      -rt * 0.011 + cos(rt * 0.040) * 0.045
    );
    vec2 wp = p + wallPan;

    float grain = paperGrain(wp * 1.35);
    float colShift = rt * 0.022;

    // Living craquelure / alligatoring paint-flake fracture web (~34s meditative flex cycle)
    vec2 crackWarp = vec2(
      fbm2(wp * 1.55 + vec2(rt * 0.022, 4.2)),
      fbm2(wp * 1.55 + vec2(-rt * 0.018, 9.5))
    ) - 0.45;
    vec3 vCrack = voronoiFast(wp * 3.05 + crackWarp * 0.58, rt * 2.8);
    float crackEdge = vCrack.x;
    float flakeId = vCrack.z;

    // Slowly sweeping oblique raking sunlight (~34s arc) so cast shadows & lifted edges breathe in 3D relief
    float lightAng = 2.35 + sin(rt * 0.185) * 0.64;
    float shadowReach = 0.029 + 0.011 * cos(rt * 0.145);
    vec2 lightOffset = vec2(cos(lightAng), sin(lightAng)) * shadowReach;

    // Sample peel height at wp AND along the sweeping raking-light vector
    float h = peeledElevation(wp, rt, crackEdge);
    float hShadow = peeledElevation(wp + lightOffset, rt, crackEdge);
    float facingLight = clamp(0.55 + (h - hShadow) * 4.2, 0.28, 1.35);

    // Evolving rust & moisture discoloration fields (~24-35s blooming crawl)
    float rustStain = fbm2(vec2(wp.x * 3.6 + crackWarp.x * 0.55, wp.y * 1.25 - rt * 0.028));
    float waterMottle = fbm2(wp * 2.35 - vec2(rt * 0.024, -rt * 0.020));

    // Organic time-lapse weathering fronts sweeping across the wall (~28-38s meditative peel-and-reveal waves)
    float peelWave = sin(wp.x * 1.08 - wp.y * 0.68 + rt * 0.21) * 0.115
                   + cos(wp.x * 0.64 + wp.y * 1.15 - rt * 0.165 + 1.4) * 0.088;
    float localErode = peelWave * (0.68 + 0.52 * waterMottle);

    float thCoat1 = 0.34 + localErode * 0.85;
    float thCoat2 = 0.50 + localErode * 0.92 + cos(rt * 0.175 + 1.1) * 0.048;
    float thCoat3 = 0.63 - localErode * 0.78 + sin(rt * 0.155 + 2.3) * 0.052;

    // 4 Weather-worn geological paint strata blending authentic patina tones with the active palette
    // Layer 0 (deepest exposed substrate): oxidized iron-oxide rust, aged timber & dark scorched mineral base
    vec3 rustBase = mix(vec3(0.17, 0.075, 0.052), vec3(0.45, 0.165, 0.075), smoothstep(0.26, 0.76, rustStain));
    vec3 substrateCol = mix(rustBase, palette(0.76 + colShift) * 0.34, 0.30);

    // Layer 1 (aged undercoat): weathered verdigris / oxidized slate-teal / mineral plaster stain
    vec3 underNatural = mix(vec3(0.19, 0.38, 0.36), vec3(0.45, 0.36, 0.24), smoothstep(0.30, 0.72, waterMottle));
    vec3 coat1Col = mix(underNatural, palette(0.56 + colShift + flakeId * 0.09) * 0.60, 0.44);

    // Layer 2 (bold weathered mid pigment coat): sun-baked vermilion / aged cobalt-ochre enamel (~33s hue wave)
    float midShift = 0.5 + 0.5 * sin(rt * 0.19 + wp.x * 0.55 - wp.y * 0.30);
    vec3 midNatural = mix(vec3(0.64, 0.20, 0.12), vec3(0.22, 0.45, 0.54), midShift);
    vec3 coat2Col = mix(midNatural, palette(0.26 + colShift + flakeId * 0.10) * 0.68, 0.46);
    // Sun-faded discoloration bloom drifting across mid coat
    coat2Col = mix(coat2Col, coat2Col * vec3(0.84, 0.78, 0.68), smoothstep(0.40, 0.78, waterMottle) * 0.48);

    // Layer 3 (flaking outer cream / parchment / pale enamel crust)
    vec3 topNatural = mix(vec3(0.75, 0.69, 0.57), vec3(0.57, 0.64, 0.62), smoothstep(0.34, 0.74, rustStain));
    vec3 coat3Col = mix(topNatural, palette(0.10 + colShift + flakeId * 0.06) * 0.78, 0.34);

    // Gently breathing fine internal alligatoring crack lines inside dried enamel coats
    float crackTight = 24.0 + 7.5 * sin(rt * 0.22 + wp.y * 0.85);
    float fineCrackle = exp(-crackEdge * crackTight);
    coat3Col = mix(coat3Col, substrateCol * 0.52, fineCrackle * 0.64);
    coat2Col = mix(coat2Col, substrateCol * 0.60, fineCrackle * 0.36);

    // Crisp peel step masks (tight anti-aliased edge for authentic torn paint flakes)
    float m1 = smoothstep(thCoat1 - 0.014, thCoat1 + 0.014, h);
    float m2 = smoothstep(thCoat2 - 0.014, thCoat2 + 0.014, h);
    float m3 = smoothstep(thCoat3 - 0.014, thCoat3 + 0.014, h);

    // Sweeping oblique cast drop-shadows from overhanging lifted paint coats onto the lower exposed layer
    float s1 = smoothstep(thCoat1 - 0.012, thCoat1 + 0.022, hShadow) * (1.0 - m1);
    float s2 = smoothstep(thCoat2 - 0.012, thCoat2 + 0.022, hShadow) * (1.0 - m2);
    float s3 = smoothstep(thCoat3 - 0.012, thCoat3 + 0.022, hShadow) * (1.0 - m3);

    // Breathing burned / scorched dark patina hugging each receding peel border
    float scorchPulse = 0.78 + 0.28 * sin(rt * 0.24 + wp.x * 0.9);
    float scorch1 = exp(-abs(h - thCoat1) * 32.0) * (0.45 + 0.55 * waterMottle) * scorchPulse;
    float scorch2 = exp(-abs(h - thCoat2) * 32.0) * (0.45 + 0.55 * rustStain) * scorchPulse;
    float scorch3 = exp(-abs(h - thCoat3) * 36.0) * (0.45 + 0.55 * waterMottle) * scorchPulse;

    // Bright chipped-paint curl highlight catching the sweeping raking sunlight along each lifted lip
    float lip1 = smoothstep(0.019, 0.0, abs(h - (thCoat1 + 0.012))) * m1 * facingLight;
    float lip2 = smoothstep(0.019, 0.0, abs(h - (thCoat2 + 0.012))) * m2 * facingLight;
    float lip3 = smoothstep(0.021, 0.0, abs(h - (thCoat3 + 0.013))) * m3 * facingLight;

    // Composite strata bottom-to-top with sweeping cast shadows, scorched rims & chipped highlights
    vec3 col = substrateCol;
    col *= (1.0 - s1 * 0.60);
    col = mix(col, coat1Col, m1);
    col = mix(col, vec3(0.05, 0.035, 0.03), clamp(scorch1 * 0.54, 0.0, 0.82));
    col += vec3(0.15, 0.13, 0.10) * lip1 * 0.58;

    col *= (1.0 - s2 * 0.64);
    col = mix(col, coat2Col, m2);
    col = mix(col, vec3(0.06, 0.035, 0.025), clamp(scorch2 * 0.58, 0.0, 0.85));
    col += vec3(0.19, 0.16, 0.12) * lip2 * 0.62;

    col *= (1.0 - s3 * 0.68);
    col = mix(col, coat3Col, m3);
    col = mix(col, vec3(0.07, 0.04, 0.03), clamp(scorch3 * 0.60, 0.0, 0.86));
    col += vec3(0.25, 0.22, 0.18) * lip3 * 0.74;

    // Slowly blooming iron-oxide rust bleed stains & aged mineral chalkiness across exposed strata
    float rustBreath = 0.72 + 0.34 * sin(rt * 0.20 + wp.y * 0.8);
    float rustBleed = smoothstep(0.58, 0.86, rustStain) * (1.0 - m3 * 0.52) * rustBreath;
    col = mix(col, vec3(0.48, 0.17, 0.06), clamp(rustBleed * 0.32, 0.0, 0.55));

    // Tactile plaster / flaky mineral tooth anchored to the gliding wall
    col *= (1.0 + grain * 0.16);
    return col * 0.86;
  }

  // Helper: Signed distance to a soft-cornered vintage indicator rectangle/square
  float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + vec2(r);
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  // World 23: Mid-Century Thinking Mainframe Bokeh ("Relay")
  // Soft-focus 1950s–60s wall of frosted rectangular & square indicator tiles in dull greens, reds, blues & smoked amber,
  // contemplating calmly across a dimly lit nocturnal room with creamy lens bokeh haze.
  vec3 renderMainframeBokeh(vec2 p, float breathPool, float t) {
    float rt = uTime;

    // Very gentle contemplative camera drift across the darkened mainframe room
    vec2 wp = p * 1.05 + vec2(rt * 0.018 + sin(rt * 0.031) * 0.12, cos(rt * 0.024) * 0.08);

    // Subtle dark matte enamel wall & warm nocturnal room haze
    vec3 palHint = palette(0.22 + uColorTime * 0.012);
    float roomHaze = fbm2(wp * 0.95 + vec2(rt * 0.008, -rt * 0.005));
    vec3 col = mix(vec3(0.020, 0.024, 0.029), vec3(0.036, 0.042, 0.048), roomHaze);
    col += palHint * (0.028 + 0.022 * roomHaze);

    // Whispered out-of-focus console rack bays in the darkness (never sharp hardware)
    float baySeamX = smoothstep(0.06, 0.0, abs(fract(wp.x * 0.42) - 0.5));
    float baySeamY = smoothstep(0.08, 0.0, abs(fract(wp.y * 0.52) - 0.5));
    col *= (1.0 - baySeamX * 0.24 - baySeamY * 0.18);

    // 1. Far-background creamy bokeh layer (deeper darkened hall banks out of focus)
    vec2 farGrid = wp * vec2(2.1, 3.1) + vec2(4.7, -2.3);
    vec2 farId = floor(farGrid);
    vec2 farLocal = fract(farGrid) - 0.5;
    float farRnd = hash21(farId + vec2(19.3, 7.1));
    float farCycle = 7.5 + farRnd * 9.0;
    float farPhase = fract(rt / farCycle + hash21(farId * 1.7 + 3.1));
    float farPulse = smoothstep(0.0, 0.26, farPhase) * (1.0 - smoothstep(0.38, 0.88, farPhase));
    float farActive = step(0.58, hash21(farId + vec2(floor(rt / farCycle) * 1.37, 5.2)));
    float farDist = sdRoundedBox(farLocal, vec2(0.34, 0.24), 0.10);
    float farBokeh = exp(-max(farDist, 0.0) * 5.2) * (0.06 + 0.22 * farPulse * farActive);
    vec3 farTint = farRnd < 0.34
      ? vec3(0.28, 0.58, 0.38)
      : (farRnd < 0.64 ? vec3(0.66, 0.22, 0.20) : vec3(0.24, 0.44, 0.72));
    col += mix(farTint, palHint, 0.18) * farBokeh * 0.42;

    // 2. Main soft-focus vintage rectangular & square indicator tile wall (3x3 bokeh neighborhood gather)
    // Rows alternate organically between square register lamps & wider vintage status rectangles
    float rowScale = 4.6;
    float gy = wp.y * rowScale;
    float baseRow = floor(gy);

    // Soft-focus depth-of-field: breathing pools bring regions gently closer to soft focus while shadows stay creamier bokeh
    float localDefocus = mix(0.24, 0.115, clamp(breathPool * 0.78, 0.0, 1.0));
    vec3 lightAccum = vec3(0.0);

    for (int dy = -1; dy <= 1; dy++) {
      float rIdx = baseRow + float(dy);
      float rowHash = hash21(vec2(rIdx * 1.37, 11.7));

      // Quiet dark console-divider bands every ~5th row for authentic mid-century bay rhythm
      float isDividerRow = step(0.86, fract(rowHash * 4.3));
      if (isDividerRow > 0.5) continue;

      // Mix of vintage horizontal status rectangles (~55%) and square register tiles (~45%)
      float isWideRect = step(0.45, rowHash);
      float colScale = mix(4.35, 2.55, isWideRect);
      vec2 tileHalf = mix(vec2(0.27, 0.26), vec2(0.33, 0.22), isWideRect);
      float cornerR = mix(0.075, 0.065, isWideRect);

      // Slow horizontal binary-register wave sweeping gently along each row
      float rowSpeed = (rowHash < 0.5 ? 1.0 : -1.0) * (0.18 + fract(rowHash * 7.3) * 0.26);
      float rowWavePos = rt * rowSpeed + rowHash * 23.0;

      float gx = wp.x * colScale + rowHash * 0.7;
      float baseCol = floor(gx);

      for (int dx = -1; dx <= 1; dx++) {
        float cIdx = baseCol + float(dx);
        vec2 cellId = vec2(cIdx, rIdx);
        float h1 = hash21(cellId + vec2(3.7, 9.1));
        float h2 = hash21(cellId * 1.91 + vec2(17.3, 2.9));

        // Occasional unpopulated bezel spaces (~14%) so indicator banks feel organic
        if (h1 < 0.14) continue;

        // Cell-local coordinates in [-1.5..1.5] so bokeh halos bleed cleanly into neighboring cells!
        vec2 localPos = vec2(gx - (cIdx + 0.5), gy - (rIdx + 0.5));
        // Normalize box aspect so bokeh halo spreads symmetrically in screen space
        vec2 aspectFix = vec2(rowScale / colScale, 1.0);
        vec2 dVec = localPos * aspectFix;
        vec2 boxHalf = tileHalf * aspectFix;
        float dBox = sdRoundedBox(dVec, boxHalf, cornerR);

        // Distinct color "personalities" grouped in small 3-tile cognitive banks (dull greens, reds, blues, smoked amber)
        vec2 bankId = vec2(floor(cIdx / 3.0), rIdx);
        float bankHue = hash21(bankId + vec2(29.4, 5.8));
        // 22% chance a single tile carries its own contrasting personality accent
        float personaSeed = h2 > 0.78 ? fract(bankHue + 0.37) : bankHue;

        vec3 dullGreen = vec3(0.30, 0.66, 0.43);
        vec3 dullRed   = vec3(0.76, 0.25, 0.21);
        vec3 dullBlue  = vec3(0.25, 0.49, 0.78);
        vec3 dullAmber = vec3(0.76, 0.58, 0.31);

        vec3 tileCol = dullGreen;
        if (personaSeed < 0.30) {
          tileCol = mix(dullGreen, vec3(0.24, 0.58, 0.50), h2 * 0.35);
        } else if (personaSeed < 0.57) {
          tileCol = mix(dullRed, vec3(0.72, 0.34, 0.22), h2 * 0.30);
        } else if (personaSeed < 0.84) {
          tileCol = mix(dullBlue, vec3(0.32, 0.56, 0.74), h2 * 0.35);
        } else {
          tileCol = dullAmber;
        }
        // Subtle 14% harmony with active Dreamscape palette so transitions always feel cohesive
        tileCol = mix(tileCol, palHint * 0.88, 0.14);

        // "Slowly thinking..." cognitive rhythm:
        // Combine an unhurried individual tungsten cycle (5s..14s) + gentle horizontal register ripples
        float period = 5.2 + h1 * 8.8;
        float cycleTime = rt + h2 * 41.0;
        float epoch = floor(cycleTime / period);
        float fracC = fract(cycleTime / period);

        // Not every epoch fires — quiet contemplative pauses make each illumination feel deliberate
        float willThink = smoothstep(0.46, 0.62, hash21(vec2(epoch * 1.13 + cIdx * 0.71, rIdx * 2.17 + h1 * 9.0)));
        // Authentic tungsten thermal attack (~0.9s glow-up, calm hold, slow lingering ember decay)
        float tungstenEnv = smoothstep(0.0, 0.17, fracC) * (1.0 - smoothstep(0.42, 0.94, fracC));

        // Subtle horizontal register ripple passing thoughtfully across adjacent cells
        float rippleWave = exp(-pow(sin((cIdx - rowWavePos) * 0.42), 2.0) * 14.0)
                         * (0.5 + 0.5 * sin(rt * 0.22 + rIdx * 1.9));
        float bankRipple = smoothstep(0.45, 0.92, rippleWave) * 0.58;

        // Sleepy resting ember floor (~0.04..0.11) + active thinking bloom
        float filamentHum = 0.96 + 0.04 * sin(rt * 2.4 + h1 * 37.0);
        float restGlow = 0.035 + 0.075 * step(0.62, h2);
        float thinkIntensity = clamp(restGlow + (willThink * tungstenEnv * 0.84 + bankRipple) * filamentHum, 0.0, 1.0);

        // Creamy out-of-focus bokeh lens disc + soft frosted inner tungsten core + wide atmospheric room bleed
        float bokehBody = 1.0 - smoothstep(-localDefocus * 0.45, localDefocus * 1.05, dBox);
        float warmCore = 1.0 - smoothstep(-0.08, localDefocus * 0.55, dBox);
        float wideHalo = exp(-max(dBox, 0.0) / (0.18 + localDefocus * 1.35));

        // Slight warm incandescent brightening in the very center of active frosted tiles
        vec3 litTile = tileCol * (bokehBody * 0.72 + wideHalo * 0.34)
                     + mix(tileCol, vec3(0.95, 0.88, 0.74), 0.32) * warmCore * thinkIntensity * 0.28;

        lightAccum += litTile * thinkIntensity;
      }
    }

    col += lightAccum * 0.78;

    // Gentle vignette & soft atmospheric room-dust depth so edges dissolve gracefully into darkness
    float vig = smoothstep(2.25, 0.35, length(p * vec2(0.75, 0.95)));
    col *= (0.64 + 0.36 * vig);
    return col;
  }

  // Helper: Dedicated 6-pigment palette lookup for World 24 (Tilted Spectral Spiral Vortex)
  // 0 = New England Autumn, 1 = Independence Day, 2 = Cinco de Mayo, 3 = Arizona Dusk
  void getVortexPalette(
    float idx,
    out vec3 cDeep,
    out vec3 cRich,
    out vec3 cMid,
    out vec3 cBright,
    out vec3 cCloud,
    out vec3 cDust
  ) {
    if (idx < 0.5) {
      // 0: New England Autumn — maple crimson, mulled apple-cider orange, golden birch, pine-slate dusk
      cDeep   = vec3(0.14, 0.18, 0.13);
      cRich   = vec3(0.75, 0.18, 0.11);
      cMid    = vec3(0.84, 0.42, 0.13);
      cBright = vec3(0.90, 0.70, 0.28);
      cCloud  = vec3(0.68, 0.46, 0.34);
      cDust   = vec3(0.45, 0.58, 0.66);
    } else if (idx < 1.5) {
      // 1: Independence Day — July twilight navy, bunting crimson, rocket cobalt, sparkler silver-gold
      cDeep   = vec3(0.08, 0.14, 0.36);
      cRich   = vec3(0.78, 0.16, 0.22);
      cMid    = vec3(0.20, 0.44, 0.82);
      cBright = vec3(0.92, 0.87, 0.74);
      cCloud  = vec3(0.56, 0.68, 0.88);
      cDust   = vec3(0.78, 0.66, 0.38);
    } else if (idx < 2.5) {
      // 2: Cinco de Mayo — hibiscus/papel-picado magenta, fresh lime emerald, marigold gold, Talavera turquoise
      cDeep   = vec3(0.06, 0.22, 0.21);
      cRich   = vec3(0.82, 0.17, 0.38);
      cMid    = vec3(0.18, 0.66, 0.38);
      cBright = vec3(0.90, 0.68, 0.16);
      cCloud  = vec3(0.25, 0.72, 0.72);
      cDust   = vec3(0.82, 0.42, 0.54);
    } else {
      // 3: Arizona Dusk — Sedona terracotta, prickly-pear rose, apricot sunset, desert turquoise, Sonoran violet
      cDeep   = vec3(0.18, 0.09, 0.29);
      cRich   = vec3(0.76, 0.27, 0.18);
      cMid    = vec3(0.80, 0.32, 0.48);
      cBright = vec3(0.90, 0.60, 0.33);
      cCloud  = vec3(0.32, 0.66, 0.65);
      cDust   = vec3(0.58, 0.46, 0.80);
    }
  }

  // World 24: Tilted Spectral Spiral Universe Vortex
  // Oblique 3D perspective-tilted flocculent spiral galaxy painted in velvety splatter-paint clouds,
  // dark cosmic dust lanes, and fine aerosol stipple—cycling smoothly through New England Autumn,
  // Independence Day, Cinco de Mayo, and Arizona Dusk during its timed journey.
  vec3 renderSplatterVortex(vec2 p, float breathPool, float t) {
    float rt = uTime;

    // 1. Smoothly cycle through all 4 seasonal/regional palettes across the ~137s stay (~32s per palette:
    //    ~19s pure showcase + ~13s silky crossfade into the next)
    float cyc = mod(rt / 32.0, 4.0);
    float idxA = floor(cyc);
    float idxB = mod(idxA + 1.0, 4.0);
    float palMix = smoothstep(0.58, 1.0, fract(cyc));

    vec3 aDeep, aRich, aMid, aBright, aCloud, aDust;
    vec3 bDeep, bRich, bMid, bBright, bCloud, bDust;
    getVortexPalette(idxA, aDeep, aRich, aMid, aBright, aCloud, aDust);
    getVortexPalette(idxB, bDeep, bRich, bMid, bBright, bCloud, bDust);

    vec3 cDeep   = mix(aDeep,   bDeep,   palMix);
    vec3 cRich   = mix(aRich,   bRich,   palMix);
    vec3 cMid    = mix(aMid,    bMid,    palMix);
    vec3 cBright = mix(aBright, bBright, palMix);
    vec3 cCloud  = mix(aCloud,  bCloud,  palMix);
    vec3 cDust   = mix(aDust,   bDust,   palMix);

    // 2. Deep obsidian cosmic void & crisp multi-scale background starfield
    vec3 col = vec3(0.007, 0.008, 0.013);

    vec2 starGrid1 = p * 44.0 + vec2(rt * 0.008, -rt * 0.006);
    vec2 sId1 = floor(starGrid1);
    vec2 sUv1 = fract(starGrid1) - 0.5;
    float sHash1 = hash21(sId1 + 3.1);
    if (sHash1 > 0.905) {
      vec2 sOff = vec2(hash21(sId1 + 11.7), hash21(sId1 + 29.3)) - 0.5;
      float sDist = length(sUv1 - sOff * 0.62);
      float twinkle = 0.58 + 0.42 * sin(rt * (1.1 + fract(sHash1 * 19.0) * 1.6) + sHash1 * 47.0);
      float starCore = exp(-sDist * 15.0) * twinkle;
      vec3 starCol = sHash1 > 0.968 ? mix(vec3(0.96, 0.94, 0.88), cBright, 0.40)
                   : (sHash1 > 0.938 ? mix(vec3(0.84, 0.91, 1.0), cCloud, 0.38) : mix(cDust, vec3(0.90), 0.35));
      col += starCol * starCore * 0.72;
    }

    vec2 starGrid2 = p * 88.0 + vec2(-rt * 0.006, rt * 0.005);
    vec2 sId2 = floor(starGrid2);
    vec2 sUv2 = fract(starGrid2) - 0.5;
    float sHash2 = hash21(sId2 + 51.4);
    if (sHash2 > 0.93) {
      float sDist2 = length(sUv2);
      float twinkle2 = 0.52 + 0.48 * sin(rt * 1.7 + sHash2 * 63.0);
      col += mix(vec3(0.88, 0.90, 0.96), cMid, 0.28) * exp(-sDist2 * 17.0) * twinkle2 * 0.42;
    }

    // Fine chalky / aerosol overspray stipple grain (keeps the painterly splatter-cloud texture alive!)
    float stippleFine = hash21(floor(p * 230.0) + floor(rt * 0.30) * 0.07);
    float stippleMed  = hash21(floor(p * 115.0) + 17.3);
    float grain = paperGrain(p * 1.45);
    float sprayDither = (stippleFine * 0.65 + stippleMed * 0.35) - 0.5;

    // 3. Oblique 3D Perspective-Tilted Galactic Plane Projection (inspired by Hubble NGC 4414)
    // Gently offset slightly left to balance the right-side TV HUD (auto-centers to 0.0 when HUD is hidden)
    vec2 center = vec2(-0.12 * uHudMask + sin(rt * 0.036) * 0.05, 0.02 + cos(rt * 0.029) * 0.035);
    vec2 q = p - center;

    float rollAngle = 0.42 + sin(rt * 0.022) * 0.07; // Diagonal major axis (top-left to bottom-right)
    vec2 qr = q * rot(rollAngle);

    float tiltInc = 0.96 + sin(rt * 0.028) * 0.07; // ~55 deg oblique view (clearly tilted, never straight-on)
    float cosTilt = max(cos(tiltInc), 0.36);

    // Perspective foreshortening: near rim (qr.y < 0) sweeps closer/wider; far rim (qr.y > 0) recedes into space
    float persp = 1.0 / max(0.54, 1.0 - qr.y * 0.24);
    vec2 disk = vec2(qr.x * persp, (qr.y / cosTilt) * persp);
    // Near-to-far 3D depth factor (1.0 = near sweeping edge, 0.0 = far receding horizon)
    float depthZ = clamp(0.54 - qr.y * 0.62, 0.0, 1.0);

    float r = length(disk);
    float ang = atan(disk.y, disk.x);

    // 4. Flocculent Spectral Spiral Arms & Marbled Paint-Pour Structure in Tilted Disk Space
    // Logarithmic spiral twist with slow majestic galactic rotation
    float logR = log(r + 0.14);
    float spiralAngle = ang + logR * 4.45 - rt * 0.11;
    vec2 sp = vec2(cos(spiralAngle), sin(spiralAngle)) * r;

    // Organic domain warp so arms break into feathered cosmic filaments & wispy paint clouds
    vec2 armWarp = vec2(
      fbm2(sp * 2.15 + vec2(rt * 0.018, 2.3)),
      fbm2(sp * 2.15 + vec2(-rt * 0.015, 7.9))
    ) - 0.5;
    vec2 spWarped = sp + armWarp * (0.28 + 0.18 * r);

    // Multi-scale flocculent spiral density (2 grand sweeping arms + finer patchy secondary filaments)
    float grandArms = 0.5 + 0.5 * sin(spiralAngle * 2.0 + fbm2(spWarped * 2.4) * 3.1);
    float subArms   = 0.5 + 0.5 * sin(spiralAngle * 4.0 + 1.4 + fbm2(spWarped * 3.8) * 2.6);
    float clumpTex  = fbm2(spWarped * 4.6 + vec2(1.7, -3.1));
    float fineFloc  = fbm2(spWarped * 9.5 + armWarp * 1.4);

    // Elliptical galactic halo envelope + billowy outer splatter-cloud rim
    float rimNoise = fbm2(vec2(cos(ang * 2.0), sin(ang * 2.0)) * 1.7 + armWarp * 1.5);
    float outerBound = 1.18 + 0.26 * rimNoise;
    float diskHalo = exp(-r * r * 1.12);
    float diskEnv = (1.0 - smoothstep(outerBound * 0.42, outerBound * 1.08, r + sprayDither * 0.11));

    // Combined flocculent cloud mass (richly textured like NGC 4414's wispy star-cloud arms)
    float armDensity = (grandArms * 0.52 + subArms * 0.26 + clumpTex * 0.42) * (0.58 + 0.52 * fineFloc);
    float galaxyBody = smoothstep(0.24, 0.82, armDensity + diskHalo * 0.42 + sprayDither * 0.09) * diskEnv;

    // Sculptural dark cosmic dust lanes weaving along the inner trailing edge of the spiral arms
    float dustRidge = 0.5 + 0.5 * sin(spiralAngle * 2.0 - 1.25 + fbm2(spWarped * 3.1 + 4.2) * 3.4);
    float dustVeins = smoothstep(0.46, 0.84, dustRidge * clumpTex * 1.35)
                    * smoothstep(0.12, 0.36, r) * (1.0 - smoothstep(0.72, 1.22, r));

    // Radial spectral pigment transition: warm luminous core -> rich marbled mid-arms -> dreamy outer cloud wings
    float coreProx = exp(-r * 2.6);
    float midBand  = smoothstep(0.14, 0.48, r) * (1.0 - smoothstep(0.68, 1.15, r));
    float outerBand = smoothstep(0.44, 1.05, r);

    vec3 galaxyCol = mix(cDeep, cRich, smoothstep(0.20, 0.78, grandArms * 0.65 + clumpTex * 0.45));
    galaxyCol = mix(galaxyCol, cMid, smoothstep(0.32, 0.84, subArms * 0.6 + fineFloc * 0.5) * (0.65 + 0.35 * midBand));
    galaxyCol = mix(galaxyCol, cCloud, smoothstep(0.38, 0.84, clumpTex) * outerBand * 0.85);
    galaxyCol = mix(galaxyCol, cBright, smoothstep(0.45, 0.90, fineFloc * armDensity) * (0.35 + 0.55 * coreProx));

    // Carve dark velvety dust lanes into the tilted arms (dramatic 3D depth like the Hubble reference)
    galaxyCol = mix(galaxyCol, cDeep * 0.22 + vec3(0.025, 0.015, 0.012), dustVeins * 0.68);

    // Subtle atmospheric outer splatter-fog halo extending gently beyond the main spiral wings
    float outerMist = smoothstep(0.34, 0.86, fbm2(disk * 1.65 + armWarp * 1.1) + sprayDither * 0.14)
                    * smoothstep(0.42, 0.88, r) * (1.0 - smoothstep(0.95, 1.68, r));
    vec3 mistCol = mix(cDust, cCloud, 0.52) * 0.42;
    col += mistCol * outerMist * (0.65 + 0.35 * depthZ);

    // Composite tilted spiral galaxy with subtle near-to-far 3D perspective luminance
    float depthShade = 0.78 + 0.28 * depthZ;
    col = mix(col, galaxyCol * depthShade * (0.86 + 0.14 * breathPool), clamp(galaxyBody * 0.92, 0.0, 0.95));

    // 5. Star-Forming Spectral Paint Knots sparkling along the tilted spiral ridges
    vec2 knotGrid = spWarped * 18.0;
    vec2 kId = floor(knotGrid);
    vec2 kUv = fract(knotGrid) - 0.5;
    float kHash = hash21(kId + 13.7);
    if (kHash > 0.76) {
      float kDist = length(kUv);
      float knotGlow = exp(-kDist * 9.5) * smoothstep(0.38, 0.80, armDensity) * diskEnv * smoothstep(0.14, 0.38, r);
      vec3 knotCol = kHash > 0.89 ? mix(vec3(0.96, 0.93, 0.86), cBright, 0.55) : mix(cCloud, cMid, 0.45);
      col += knotCol * knotGlow * (0.32 + 0.22 * depthZ);
    }

    // 6. Luminous Spectral Galactic Bulge + Subtle Swirling Vortex Heart (softly capped so TV never glares)
    float bulgeGlow = exp(-r * r * 14.5);
    float innerHalo = exp(-r * 3.8) * (0.48 + 0.52 * fineFloc);
    vec3 coreCol = mix(cBright, vec3(0.94, 0.89, 0.78), 0.42);
    col += coreCol * (bulgeGlow * 0.58 + innerHalo * 0.26);

    // Subtle hypnotic spiral singularity swirl right inside the tilted core
    float coreEye = exp(-r * r * 115.0);
    float coreSwirl = pow(0.5 + 0.5 * sin(ang + logR * 8.5 - rt * 0.34), 4.0);
    col = mix(col, cDeep * 0.16, coreEye * 0.45);
    col += mix(cBright, cMid, 0.35) * coreSwirl * exp(-r * r * 26.0) * 0.24;

    // Velvety painterly tooth & gentle TV-safe headroom so Layer 3 glides cleanly above the tilted universe
    col *= (1.0 + grain * 0.09);
    return col * 0.90;
  }

  // Helper: Exact smooth organic heart signed distance field (visual center shifted to origin, lobes at +-0.25, +0.20)
  float sdHeartArt(vec2 hp) {
    vec2 q = hp + vec2(0.0, 0.54);
    q.x = abs(q.x);
    if (q.y + q.x > 1.0) {
      return sqrt(dot(q - vec2(0.25, 0.75), q - vec2(0.25, 0.75))) - 0.35355339;
    }
    vec2 m = q - vec2(0.5 * max(q.x + q.y, 0.0));
    vec2 c = q - vec2(0.0, 1.0);
    return sqrt(min(dot(c, c), dot(m, m))) * sign(q.x - q.y);
  }

  // Helper: 4 Curated Painting-Inspired Palettes for World 25 (Heartflow)
  // 0 = Sunburst Carnival, 1 = Midnight Halo (bold dark navy/charcoal stroke), 2 = Orchid Pulse, 3 = Turquoise & Amber
  void getHeartVortexPalette(
    float idx,
    out vec3 cGround,
    out vec3 cWashWarm,
    out vec3 cWashCool,
    out vec3 cCore,
    out vec3 cAccent,
    out vec3 cStroke,
    out float strokeAmt
  ) {
    if (idx < 0.5) {
      // 0: Sunburst Carnival — warm lemon-peach center, strawberry crimson & magenta wash, cerulean turquoise arcs
      cGround   = vec3(0.16, 0.09, 0.22);
      cWashWarm = vec3(0.84, 0.20, 0.36);
      cWashCool = vec3(0.14, 0.56, 0.68);
      cCore     = vec3(0.95, 0.80, 0.38);
      cAccent   = vec3(0.92, 0.44, 0.22);
      cStroke   = vec3(0.28, 0.08, 0.24);
      strokeAmt = 0.18;
    } else if (idx < 1.5) {
      // 1: Midnight Halo — luminous pale-gold core embraced by bold Prussian-navy/charcoal calligraphic sweep
      cGround   = vec3(0.09, 0.15, 0.22);
      cWashWarm = vec3(0.76, 0.16, 0.24);
      cWashCool = vec3(0.10, 0.38, 0.48);
      cCore     = vec3(0.94, 0.86, 0.54);
      cAccent   = vec3(0.88, 0.46, 0.16);
      cStroke   = vec3(0.03, 0.05, 0.12);
      strokeAmt = 0.92;
    } else if (idx < 2.5) {
      // 2: Orchid Pulse — velvety royal purple & luminous fuchsia spirals with canary-gold & sky-cerulean wash
      cGround   = vec3(0.14, 0.06, 0.24);
      cWashWarm = vec3(0.86, 0.16, 0.56);
      cWashCool = vec3(0.28, 0.52, 0.84);
      cCore     = vec3(0.94, 0.82, 0.34);
      cAccent   = vec3(0.56, 0.18, 0.72);
      cStroke   = vec3(0.14, 0.04, 0.22);
      strokeAmt = 0.26;
    } else {
      // 3: Turquoise & Amber — sunlit golden-ochre, coral-rose & olive-emerald sweeps interlaced with aqua ribbons
      cGround   = vec3(0.10, 0.18, 0.16);
      cWashWarm = vec3(0.80, 0.28, 0.34);
      cWashCool = vec3(0.14, 0.68, 0.68);
      cCore     = vec3(0.92, 0.78, 0.32);
      cAccent   = vec3(0.46, 0.60, 0.24);
      cStroke   = vec3(0.08, 0.22, 0.26);
      strokeAmt = 0.22;
    }
  }

  // Helper: Organic meditative heart-breath / pulse wave (~10.5s tranquil inhale -> soft echo -> serene rest)
  float heartPulseWave(float tSec) {
    float ph = fract(tSec / 10.5);
    float primary = smoothstep(0.0, 0.22, ph) * (1.0 - smoothstep(0.22, 0.56, ph));
    float echoBeat = smoothstep(0.22, 0.35, ph) * (1.0 - smoothstep(0.35, 0.68, ph)) * 0.42;
    return clamp(primary + echoBeat, 0.0, 1.0);
  }

  // Helper: Pick one of 3 well-separated anchor positions inside a quadrant pocket (zero overlap)
  vec2 pickPocketAnchor(float cycleId, vec2 a0, vec2 a1, vec2 a2) {
    float sel = mod(cycleId, 3.0);
    if (sel < 0.5) return a0;
    if (sel < 1.5) return a1;
    return a2;
  }

  // Helper: Soft hand-painted blooming concentric spiral ring with flowing pigment & wispy marbled trails
  vec3 paintSpiralRing(
    vec2 p,
    vec2 center,
    float radius,
    float spinDir,
    float rt,
    float bloom,
    float melt,
    float localEcho,
    vec2 marbleVec,
    vec2 marbleFlow,
    float wispFilament,
    vec3 colOuter,
    vec3 colInner,
    vec3 colEye,
    vec3 colStroke,
    float strokeAmt,
    vec3 baseCol
  ) {
    if (bloom < 0.005) return baseCol;

    // Sympathetic swell from the hero heart's echoing pulse + blossoming scale
    float effRadius = radius * (0.78 + 0.22 * bloom) * (1.0 + localEcho * 0.045);
    vec2 d = p - center;
    float r = length(d);
    if (r > effRadius * 2.15) return baseCol;

    float nr = r / effRadius;
    float ang = atan(d.y, d.x);

    // 1. Wispy wet-on-wet pigment trails teased off the outer edge by the marbled current
    vec2 trailOffset = marbleFlow * (0.58 + melt * 0.95);
    float rTrail = length(d - trailOffset) / effRadius;
    float rTrailFar = length(d - trailOffset * 1.85) / effRadius;
    float wispNear = exp(-max(rTrail - 0.58, 0.0) * 3.1) * smoothstep(0.35, 0.95, nr);
    float wispFar  = exp(-max(rTrailFar - 0.52, 0.0) * 2.3) * smoothstep(0.55, 1.25, nr);
    float ringWisps = (wispNear * 0.58 + wispFar * 0.34) * wispFilament * bloom * (0.85 + 0.55 * melt + 0.25 * localEcho);
    vec3 trailCol = mix(colOuter, colInner, 0.45 + 0.35 * sin(ang + rt * 0.18));
    vec3 outCol = mix(baseCol, trailCol, clamp(ringWisps * 0.55, 0.0, 0.48));

    if (r > effRadius * 1.48) return outCol;

    // 2. Organic hand-painted wobble + flowing marble advection (softens outward as it melts)
    float wobble = (fbm2(vec2(ang * 2.2, nr * 2.4) + marbleVec * (0.9 + melt * 0.6)) - 0.5) * (0.14 + melt * 0.10);
    float rW = max(0.001, nr + wobble);

    // Animated pigment flowing along the swirling spiral path
    float spiralPhase = ang * spinDir + rW * 13.5 - rt * 0.28 * spinDir;
    float rings = 0.5 + 0.5 * sin(spiralPhase + marbleVec.x * 2.2);
    float pigmentFlow = 0.5 + 0.5 * sin(ang * spinDir * 2.0 - rt * 0.52 * spinDir + rW * 5.5 + marbleVec.y * 2.4);
    float bristle = 0.5 + 0.5 * sin(ang * 16.0 * spinDir + rW * 24.0 - rt * 0.36 * spinDir + marbleVec.y * 3.5);
    float mask = smoothstep(1.18, 0.34, rW) * (0.64 + 0.36 * rings) * bloom;

    vec3 ringPigment = mix(colOuter, colInner, clamp(smoothstep(0.95, 0.26, rW) * (0.78 + 0.32 * pigmentFlow), 0.0, 1.0));
    ringPigment = mix(ringPigment, colEye, exp(-rW * rW * 5.0) * (0.74 + 0.22 * localEcho));
    // Animated flowing dry-brush spiral contour
    float arcStroke = smoothstep(0.58 - 0.08 * pigmentFlow, 0.90, rings) * smoothstep(1.08, 0.52, rW) * smoothstep(0.16, 0.44, rW);
    ringPigment = mix(ringPigment, colStroke, arcStroke * (0.15 + 0.38 * strokeAmt) * (0.58 + 0.42 * bristle) * (0.75 + 0.35 * pigmentFlow));

    return mix(outCol, ringPigment, mask * 0.74);
  }

  // Helper: Soft blooming companion mini-heart with flowing contour pigment & wispy marbled bleeding
  vec3 paintMiniHeart(
    vec2 p,
    vec2 center,
    float baseScale,
    float tilt,
    float rt,
    float bloom,
    float melt,
    float localEcho,
    vec2 heartWarp,
    vec2 marbleFlow,
    float marble,
    float wispFilament,
    vec3 cWashWarm,
    vec3 cWashCool,
    vec3 cCore,
    vec3 cAccent,
    vec3 cStroke,
    float strokeAmt,
    vec3 baseCol
  ) {
    if (bloom < 0.005) return baseCol;

    float effScale = baseScale * (0.76 + 0.24 * bloom) * (1.0 + localEcho * 0.05);
    vec2 mp = ((p - center) * rot(tilt)) / effScale;
    if (length(mp) > 2.25) return baseCol;

    float dMini = sdHeartArt(mp + heartWarp * (0.75 + melt * 0.55));
    float mAng = atan(mp.y, mp.x);

    // 1. Wispy wet-on-wet color trails teased off the mini-heart by the marbled canvas currents
    vec2 mFlow = (marbleFlow * rot(tilt)) / effScale;
    float dTrail1 = sdHeartArt(mp - mFlow * (0.85 + melt * 1.15) + heartWarp * 0.65);
    float dTrail2 = sdHeartArt(mp - mFlow * (1.65 + melt * 1.85) + heartWarp * 0.95);
    float mWisp = (exp(-max(dTrail1, 0.0) * 3.0) * 0.55 + exp(-max(dTrail2, 0.0) * 2.1) * 0.32)
                * smoothstep(-0.04, 0.26, dMini) * wispFilament * bloom * (0.82 + 0.55 * melt + 0.25 * localEcho);
    vec3 mWispCol = mix(cAccent, cWashWarm, 0.52 + 0.35 * sin(mAng - rt * 0.24));
    vec3 outCol = mix(baseCol, mWispCol, clamp(mWisp * 0.58, 0.0, 0.50));

    if (length(mp) > 1.42) return outCol;

    // 2. Soft glowing halo & marbled interior with animated flowing pigment
    float miniInside = smoothstep(0.14, -0.10, dMini) * bloom;
    float miniHalo = exp(-max(dMini, 0.0) * 3.3) * (0.40 + 0.22 * localEcho) * bloom;
    float mFlowWave = 0.5 + 0.5 * sin(mAng * 2.0 - rt * 0.44 + marble * 3.8);
    vec3 miniCol = mix(cWashCool, cWashWarm, 0.48 + 0.48 * sin(mp.x * 2.5 + marble * 4.0 - rt * 0.20));
    miniCol = mix(miniCol, cAccent, mFlowWave * 0.26);
    miniCol = mix(miniCol, cCore, exp(-dot(mp, mp) * 4.2) * (0.60 + 0.28 * localEcho));

    outCol = mix(outCol, mix(cAccent, cWashWarm, 0.5), miniHalo * 0.65);
    outCol = mix(outCol, miniCol, miniInside * 0.85);

    // Flowing painterly contour stroke
    float strokeW = 0.052 + 0.018 * mFlowWave;
    float bristle = 0.72 + 0.28 * sin(mAng * 22.0 - rt * 0.48 + dMini * 34.0);
    float miniOutline = exp(-pow(dMini / strokeW, 2.0)) * (0.22 + 0.56 * strokeAmt) * bristle * bloom;
    outCol = mix(outCol, cStroke, miniOutline * 0.82);
    return outCol;
  }

  // World 25: Heartflow — Living Expressionist Spiral-Heart Marbled Pigment Wash
  // Combines silky double-domain-warped fluid marbling, an organic heart-pulse & delayed radial echo ripple,
  // animated pigment flowing along curved brushstrokes, wispy wet-on-wet marbled trails, and asynchronously
  // blooming & dissolving non-overlapping companion mini-hearts & spiral rings across 4 painting palettes.
  vec3 renderHeartVortex(vec2 p, float breathPool, float t) {
    float rt = uTime;

    // 1. Smoothly cycle through all 4 painting-inspired palettes (~32s per theme with silky crossfade)
    float cyc = mod(rt / 32.0, 4.0);
    float idxA = floor(cyc);
    float idxB = mod(idxA + 1.0, 4.0);
    float palMix = smoothstep(0.56, 1.0, fract(cyc));

    vec3 aGnd, aWarm, aCool, aCore, aAcc, aStr;
    vec3 bGnd, bWarm, bCool, bCore, bAcc, bStr;
    float aStrAmt, bStrAmt;
    getHeartVortexPalette(idxA, aGnd, aWarm, aCool, aCore, aAcc, aStr, aStrAmt);
    getHeartVortexPalette(idxB, bGnd, bWarm, bCool, bCore, bAcc, bStr, bStrAmt);

    vec3 cGround   = mix(aGnd,  bGnd,  palMix);
    vec3 cWashWarm = mix(aWarm, bWarm, palMix);
    vec3 cWashCool = mix(aCool, bCool, palMix);
    vec3 cCore     = mix(aCore, bCore, palMix);
    vec3 cAccent   = mix(aAcc,  bAcc,  palMix);
    vec3 cStroke   = mix(aStr,  bStr,  palMix);
    float strokeAmt = mix(aStrAmt, bStrAmt, palMix);

    // 2. Unified Silky "Washy" Fluid-Marble Canvas (calm, subtle flowing oil/watercolor advection)
    vec2 mq = p * 0.92;
    vec2 mw1 = vec2(
      fbm(mq * 1.15 + vec2(rt * 0.017, -rt * 0.013)),
      fbm(mq * 1.15 + vec2(-rt * 0.015, rt * 0.019) + 3.9)
    );
    vec2 mw2 = vec2(
      fbm(mq * 1.55 + mw1 * 2.05 + vec2(rt * 0.011, 5.7)),
      fbm(mq * 1.55 + mw1 * 2.05 + vec2(8.6, -rt * 0.012))
    );
    float marble = fbm(mq * 1.28 + mw2 * 1.85);
    float marbleVein = 0.5 + 0.5 * sin(marble * 9.5 + mw1.x * 3.8 - rt * 0.10);

    // Local liquid current vector & silky wispy filament field for teasing wet pigment off motif edges
    vec2 marbleFlow = (mw2 - 0.5) * 0.30 + (mw1 - 0.5) * 0.16;
    float wispFilament = smoothstep(0.26, 0.84, fbm2(p * 3.0 - marbleFlow * 4.2 + vec2(rt * 0.026, -rt * 0.018)));

    // Base unified marbled wash across the full widescreen canvas
    vec3 col = mix(cGround, cWashCool, smoothstep(0.24, 0.76, marble) * 0.72);
    col = mix(col, cWashWarm, smoothstep(0.42, 0.88, mw2.x) * 0.52);
    col = mix(col, cAccent, smoothstep(0.55, 0.92, marbleVein * mw2.y) * 0.36);

    // Subtle canvas weave & soft translucent wash grain
    float canvasTooth = (hash21(floor(p * 185.0)) - 0.5) * 0.055;
    float softMist = fbm2(p * 2.6 + mw1 * 1.2);

    // 3. HERO SPIRAL-HEART & LIVING HEART-PULSE ECHO WAVE
    vec2 heroCenter = vec2(-0.12 + sin(rt * 0.068) * 0.032, -0.02 + cos(rt * 0.052) * 0.024);
    float corePulse = heartPulseWave(rt);
    float distFromHero = length(p - heroCenter);
    // Delayed luminous heart-pulse wave traveling softly outward across the marbled wash (~0.60 units/sec)
    float ripplePulse = heartPulseWave(rt - distFromHero * 1.65);
    float rippleRing = ripplePulse * exp(-distFromHero * 0.72) * smoothstep(0.18, 0.55, distFromHero);

    // Gentle luminous wash carried outward through the marbled background by the heart's echo wave
    vec3 echoWashCol = mix(cAccent, cCore, 0.55);
    col = mix(col, echoWashCol, rippleRing * (0.14 + 0.12 * wispFilament));

    float heroTilt = 0.14 + sin(rt * 0.058) * 0.035;
    float heroBreath = 1.0 + corePulse * 0.042 + sin(rt * 0.09) * 0.015;
    vec2 hp = ((p - heroCenter) * rot(heroTilt)) / (0.89 * heroBreath);

    // Gently marble-warp the heart field so edges bleed like wet pigment rather than rigid vectors
    vec2 heartWarp = (mw2 - 0.5) * 0.11 + (mw1 - 0.5) * 0.055;
    float dHeart = sdHeartArt(hp + heartWarp);
    float dHeartClean = sdHeartArt(hp + heartWarp * 0.55);

    // 3A. Wispy wet-on-wet pigment trails teased off the hero heart's outer halo along the marbled current
    vec2 hFlow = (marbleFlow * rot(heroTilt)) / (0.89 * heroBreath);
    float dHeroTrail1 = sdHeartArt(hp - hFlow * 0.78 + heartWarp * 0.85);
    float dHeroTrail2 = sdHeartArt(hp - hFlow * 1.55 + heartWarp * 1.15);
    float heroTrailMask = (exp(-max(dHeroTrail1, 0.0) * 3.0) * 0.56 + exp(-max(dHeroTrail2, 0.0) * 2.15) * 0.34)
                        * smoothstep(-0.04, 0.24, dHeart) * wispFilament * (0.80 + 0.36 * ripplePulse);
    vec3 heroWispCol = mix(cWashWarm, cAccent, smoothstep(0.24, 0.80, marbleVein));
    heroWispCol = mix(heroWispCol, cWashCool, smoothstep(0.50, 0.92, mw2.y) * 0.45);
    heroWispCol = mix(heroWispCol, cCore, ripplePulse * 0.28);
    col = mix(col, heroWispCol, clamp(heroTrailMask * 0.62, 0.0, 0.56));

    // 3B. Radiating sweeping concentric bristle halo with animated pigment flowing along the arcs
    float heroAng = atan(hp.y, hp.x);
    float haloBand = exp(-max(dHeart, 0.0) * 2.40) * smoothstep(-0.08, 0.22, dHeart);
    float sweepArc = 0.5 + 0.5 * sin(dHeart * 15.0 - rt * 0.28 + heroAng * 1.0 + mw1.y * 2.6);
    float haloPigmentFlow = 0.5 + 0.5 * sin(heroAng * 2.0 - rt * 0.44 - dHeart * 6.0 + mw2.y * 2.2);
    float bristleComb = 0.5 + 0.5 * sin(heroAng * 22.0 - rt * 0.38 + dHeart * 34.0 + mw2.x * 4.2);
    vec3 haloPigment = mix(cWashWarm, cAccent, smoothstep(0.22, 0.82, sweepArc * 0.65 + haloPigmentFlow * 0.35));
    haloPigment = mix(haloPigment, cWashCool, smoothstep(0.52, 0.94, 0.5 + 0.5 * sin(heroAng * 2.0 - dHeart * 7.0 + rt * 0.16)) * 0.56);
    haloPigment = mix(haloPigment, cCore, clamp(smoothstep(0.66, 0.98, sweepArc * bristleComb) * 0.28 + ripplePulse * 0.24, 0.0, 0.62));
    col = mix(col, haloPigment, haloBand * (0.48 + 0.34 * sweepArc) * (0.82 + 0.18 * bristleComb));

    // 3C. Soft glowing marbled interior of the hero heart + counter-rotating lobe vortices
    float insideMask = smoothstep(0.11, -0.09, dHeart);
    vec2 lobeL = hp - vec2(-0.24, 0.19);
    vec2 lobeR = hp - vec2(0.24, 0.19);
    float rL = length(lobeL);
    float rR = length(lobeR);
    float swirlL = 0.5 + 0.5 * sin(atan(lobeL.y, lobeL.x) * 2.0 + rL * 18.0 - rt * 0.30 + mw1.x * 2.0);
    float swirlR = 0.5 + 0.5 * sin(-atan(lobeR.y, lobeR.x) * 2.0 + rR * 18.0 - rt * 0.28 + mw1.y * 2.0);
    float lobePattern = mix(swirlL, swirlR, smoothstep(-0.12, 0.12, hp.x));
    float lobeGlow = exp(-rL * rL * 7.5) + exp(-rR * rR * 7.5);
    float innerFlow = 0.5 + 0.5 * sin(heroAng * 1.0 - rt * 0.34 + marble * 4.2);

    vec3 innerCol = mix(cWashWarm, cCore, smoothstep(0.0, -0.34, dHeart) * (0.68 + 0.14 * corePulse) + marble * 0.20);
    innerCol = mix(innerCol, cWashCool, smoothstep(0.56, 0.94, lobePattern) * 0.36 * smoothstep(-0.28, -0.02, dHeart));
    innerCol = mix(innerCol, cAccent, smoothstep(0.32, 0.85, marbleVein * 0.65 + innerFlow * 0.35) * 0.30);
    // Warm luminous moonlit core right in the heart's cradling center — blooms gently on each heart-pulse
    float coreCenter = exp(-dot(hp - vec2(0.0, -0.04), hp - vec2(0.0, -0.04)) * (8.2 - 1.4 * corePulse));
    innerCol = mix(innerCol, cCore, clamp(coreCenter * (0.76 + 0.22 * corePulse) + lobeGlow * (0.22 + 0.10 * corePulse), 0.0, 0.94));
    col = mix(col, innerCol, insideMask * 0.90);

    // 3D. Expressive sweeping calligraphic heart brushstroke with animated pigment flowing along the contour
    float cleftAccent = exp(-dot(hp - vec2(0.0, 0.42), hp - vec2(0.0, 0.42)) * 9.5);
    float strokeFlow = 0.5 + 0.5 * sin(heroAng * 2.0 - rt * 0.46 + mw1.x * 2.4);
    float strokeSurge = 0.5 + 0.5 * sin(heroAng - rt * 0.28 + mw2.y * 2.2);
    float strokeWidth = 0.034 + 0.020 * strokeFlow + 0.010 * strokeSurge + cleftAccent * 0.016;
    float bristleSplit = 0.70 + 0.30 * sin(heroAng * 38.0 - rt * 0.42 + dHeartClean * 65.0 + mw1.x * 5.0);
    float mainStroke = exp(-pow(dHeartClean / strokeWidth, 2.0)) * bristleSplit;
    // Feathered secondary sweeping tail with wet pigment gliding downward along the inner cleft curve
    float tailFlow = 0.5 + 0.5 * sin(hp.y * 7.5 + rt * 0.52 + mw1.y * 2.4);
    float innerTail = exp(-pow((dHeartClean + 0.09) / (0.024 + 0.010 * tailFlow), 2.0)) * smoothstep(-0.22, 0.55, hp.y) * (0.48 + 0.28 * tailFlow);
    float totalStroke = clamp((mainStroke + innerTail * (0.5 + 0.5 * softMist)) * strokeAmt * (0.86 + 0.22 * strokeSurge), 0.0, 0.94);
    vec3 liveStrokeCol = mix(cStroke, mix(cStroke, cAccent, 0.28), strokeFlow * (1.0 - strokeAmt * 0.65));
    col = mix(col, liveStrokeCol, totalStroke);

    // 4. ASYNCHRONOUSLY BLOOMING & DISSOLVING NON-OVERLAPPING COMPANION POCKETS (4 Open Quadrants)
    // Each pocket gently blooms out of the marbled wash, swells sympathetically to the hero's echoing pulse,
    // and softly melts back into wispy liquid trails before re-emerging at a fresh non-overlapping spot.

    // Pocket 0 (Lower-Left): Blooming Companion Mini-Heart (~38s lifecycle)
    float p0Raw = rt / 38.0 + 0.22;
    float p0Life = fract(p0Raw);
    float p0Cyc  = floor(p0Raw);
    float p0Bloom = smoothstep(0.0, 0.24, p0Life) * (1.0 - smoothstep(0.74, 1.0, p0Life));
    float p0Melt  = smoothstep(0.68, 0.98, p0Life);
    vec2 p0Base = pickPocketAnchor(p0Cyc, vec2(-1.24, -0.44), vec2(-1.08, -0.54), vec2(-1.34, -0.30));
    vec2 p0Pos  = p0Base + vec2(sin(rt * 0.062 + 1.4) * 0.032, cos(rt * 0.048 + 0.8) * 0.024);
    float p0Echo = heartPulseWave(rt - length(p0Pos - heroCenter) * 1.65);
    col = paintMiniHeart(
      p, p0Pos, 0.34, -0.18 + cos(rt * 0.05) * 0.035, rt, p0Bloom, p0Melt, p0Echo,
      heartWarp, marbleFlow, marble, wispFilament,
      cWashWarm, cWashCool, cCore, cAccent, cStroke, strokeAmt, col
    );

    // Pocket 1 (Upper-Right): Alternates each bloom between a Spiral Ring & a second Mini-Heart (~44s lifecycle)
    float p1Raw = rt / 44.0 + 0.48;
    float p1Life = fract(p1Raw);
    float p1Cyc  = floor(p1Raw);
    float p1Bloom = smoothstep(0.0, 0.24, p1Life) * (1.0 - smoothstep(0.74, 1.0, p1Life));
    float p1Melt  = smoothstep(0.68, 0.98, p1Life);
    vec2 p1Base = pickPocketAnchor(p1Cyc, vec2(1.02, 0.46), vec2(1.22, 0.36), vec2(0.88, 0.54));
    vec2 p1Pos  = p1Base + vec2(cos(rt * 0.058 + 0.5) * 0.034, sin(rt * 0.046) * 0.024);
    float p1Echo = heartPulseWave(rt - length(p1Pos - heroCenter) * 1.65);
    if (mod(p1Cyc, 2.0) < 0.5) {
      col = paintSpiralRing(
        p, p1Pos, 0.29, 1.0, rt, p1Bloom, p1Melt, p1Echo,
        mw2, marbleFlow, wispFilament,
        cWashCool, cWashWarm, cCore, cStroke, strokeAmt, col
      );
    } else {
      col = paintMiniHeart(
        p, p1Pos, 0.31, 0.20 + sin(rt * 0.052 + 1.1) * 0.035, rt, p1Bloom, p1Melt, p1Echo,
        heartWarp, marbleFlow, marble, wispFilament,
        cAccent, cWashCool, cCore, cWashWarm, cStroke, strokeAmt, col
      );
    }

    // Pocket 2 (Lower-Right): Blooming Counter-Clockwise Spiral Ring (~34s lifecycle)
    float p2Raw = rt / 34.0 + 0.72;
    float p2Life = fract(p2Raw);
    float p2Cyc  = floor(p2Raw);
    float p2Bloom = smoothstep(0.0, 0.24, p2Life) * (1.0 - smoothstep(0.74, 1.0, p2Life));
    float p2Melt  = smoothstep(0.68, 0.98, p2Life);
    vec2 p2Base = pickPocketAnchor(p2Cyc, vec2(1.10, -0.44), vec2(0.92, -0.54), vec2(1.26, -0.32));
    vec2 p2Pos  = p2Base + vec2(sin(rt * 0.054 + 2.3) * 0.030, cos(rt * 0.060) * 0.024);
    float p2Echo = heartPulseWave(rt - length(p2Pos - heroCenter) * 1.65);
    col = paintSpiralRing(
      p, p2Pos, 0.26, -1.0, rt, p2Bloom, p2Melt, p2Echo,
      mw1, marbleFlow, wispFilament,
      cWashWarm, cAccent, cCore, cStroke, strokeAmt, col
    );

    // Pocket 3 (Upper-Left): Blooming Clockwise Spiral Ring (~41s lifecycle, gently emerging on entry)
    float p3Raw = rt / 41.0 + 0.08;
    float p3Life = fract(p3Raw);
    float p3Cyc  = floor(p3Raw);
    float p3Bloom = smoothstep(0.0, 0.24, p3Life) * (1.0 - smoothstep(0.74, 1.0, p3Life));
    float p3Melt  = smoothstep(0.68, 0.98, p3Life);
    vec2 p3Base = pickPocketAnchor(p3Cyc, vec2(-1.20, 0.48), vec2(-1.04, 0.56), vec2(-1.34, 0.34));
    vec2 p3Pos  = p3Base + vec2(cos(rt * 0.048 + 4.1) * 0.030, sin(rt * 0.056) * 0.024);
    float p3Echo = heartPulseWave(rt - length(p3Pos - heroCenter) * 1.65);
    col = paintSpiralRing(
      p, p3Pos, 0.23, 1.0, rt, p3Bloom, p3Melt, p3Echo,
      mw2, marbleFlow, wispFilament,
      cAccent, cWashCool, cCore, cStroke, strokeAmt, col
    );

    // 5. Soft painterly breath & gentle TV-safe ceiling so Layer 2/3 shine cleanly above
    col *= (0.86 + 0.16 * breathPool) * (1.0 + canvasTooth);
    // Soft highlight rolloff preserves rich pigment saturation without white glare
    col = col / (1.0 + col * 0.16);
    return col * 0.92;
  }

  vec3 sampleWorld(float id, vec2 pHorizon, vec2 pRadial, float breathPool, float t) {
    // Radial / organic focal worlds bloom off-center from multiple asynchronous breathing focal spots
    float radialBreath = 0.64 + 0.46 * breathPool;
    // Horizon / fluid worlds preserve natural gravity while gently swelling across breathing light pools
    float horizonBreath = 0.78 + 0.30 * breathPool;

    if (id < 0.5) return renderJulia(pRadial, t) * radialBreath;
    if (id < 1.5) return renderKaleidoscope(pRadial, t) * radialBreath;
    if (id < 2.5) return renderStainedGlass(pRadial, t) * radialBreath;
    if (id < 3.5) return renderNebula(pRadial, t) * radialBreath;
    if (id < 4.5) return renderCaustics(pHorizon, t) * horizonBreath;
    if (id < 5.5) return renderAurora(pHorizon, t) * horizonBreath;
    if (id < 6.5) return renderLiquidOil(pHorizon, t) * horizonBreath;
    if (id < 7.5) return renderPrismGeode(pRadial, t) * radialBreath;
    if (id < 8.5) return renderMycelium(pRadial, t) * radialBreath;
    if (id < 9.5) return renderCanopy(pRadial, t) * radialBreath;
    if (id < 10.5) return renderCloudscape(pHorizon, t) * horizonBreath;
    if (id < 11.5) return renderSilkFire(pHorizon, t) * horizonBreath;
    if (id < 12.5) return renderStormLightning(pHorizon, t) * horizonBreath;
    if (id < 13.5) return renderDesertDunes(pHorizon, t) * horizonBreath;
    if (id < 14.5) return renderInkWash(pHorizon, t) * horizonBreath;
    if (id < 15.5) return renderCathedralBeams(pHorizon, t) * horizonBreath;
    if (id < 16.5) return renderWatercolorMountains(pHorizon, t) * horizonBreath;
    if (id < 17.5) return renderWatercolorCoast(pHorizon, t) * horizonBreath;
    if (id < 18.5) return renderWatercolorBlooms(pHorizon, t) * horizonBreath;
    if (id < 19.5) return renderImpastoSky(pHorizon, t) * horizonBreath;
    if (id < 20.5) return renderKintsugiLacquer(pHorizon, t) * horizonBreath;
    if (id < 21.5) return renderUkiyoeWaves(pHorizon, t) * horizonBreath;
    if (id < 22.5) return renderPeeledPaint(pHorizon, t) * horizonBreath;
    if (id < 23.5) return renderMainframeBokeh(pHorizon, breathPool, t) * (0.86 + 0.22 * breathPool);
    if (id < 24.5) return renderSplatterVortex(pHorizon, breathPool, t) * (0.88 + 0.18 * breathPool);
    return renderHeartVortex(pHorizon, breathPool, t);
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (vUv - 0.5) * 2.0 * aspect;

    // Gentle liquid underwater wave sway when aquatic atmosphere is active (calm 2x slower bg tempo)
    if (uUnderwater > 0.01) {
      p.x += sin(p.y * 2.8 + uBgTime * 0.48) * 0.028 * uUnderwater;
      p.y += cos(p.x * 2.3 - uBgTime * 0.38) * 0.020 * uUnderwater;
    }

    // 3 Asynchronous off-center breathing focal pools (never going fully dark; staggered swells across wide canvas)
    float d0 = length(p - uFocal0.xy);
    float d1 = length(p - uFocal1.xy);
    float d2 = length(p - uFocal2.xy);
    float b0 = exp(-d0 * d0 * uFocal0.w) * uFocal0.z;
    float b1 = exp(-d1 * d1 * uFocal1.w) * uFocal1.z;
    float b2 = exp(-d2 * d2 * uFocal2.w) * uFocal2.z;
    float breathPool = clamp(b0 + b1 + b2, 0.0, 1.35);

    // Gaussian-weighted nearest breathing focal origin so radial worlds (fractals, mandalas, nebulae)
    // emerge organically from multiple off-center regions and gently expand/recede at offset tempos
    float fw0 = exp(-d0 * 1.32) * (0.26 + 0.74 * uFocal0.z);
    float fw1 = exp(-d1 * 1.32) * (0.26 + 0.74 * uFocal1.z);
    float fw2 = exp(-d2 * 1.32) * (0.26 + 0.74 * uFocal2.z);
    float fwSum = fw0 + fw1 + fw2 + 0.0001;
    vec2 activeCenter = (uFocal0.xy * fw0 + uFocal1.xy * fw1 + uFocal2.xy * fw2) / fwSum;
    float activeBreath = (uFocal0.z * fw0 + uFocal1.z * fw1 + uFocal2.z * fw2) / fwSum;

    vec2 radialBase = (p - activeCenter) * (1.14 - 0.22 * activeBreath);
    float rDist = length(radialBase);
    float twistAngle = uTwist * sin(rDist * 1.35 - uBgTime * 0.065) * 0.45;
    vec2 wpRadial = radialBase * rot(twistAngle);

    if (uKaleido > 0.01) {
      float a = atan(wpRadial.y, wpRadial.x);
      float seg = TAU / 8.0;
      float fa = abs(mod(a + PI, seg) - seg * 0.5);
      vec2 kp = vec2(cos(fa), sin(fa)) * length(wpRadial);
      wpRadial = mix(wpRadial, kp, uKaleido * 0.36);
    }

    float dist = length(p);
    vec2 wpHorizon = p * rot(uTwist * 0.20 * sin(dist * 1.15 - uBgTime * 0.055));

    // Keep at most 2 sampleWorld() call sites (instead of 4) so GPU shader compilation stays lean & fast
    float idA = uMorph > 0.996 ? uSceneB : uSceneA;
    vec3 colA = sampleWorld(idA, wpHorizon, wpRadial, breathPool, uBgTime);
    vec3 color = colA;
    if (uMorph > 0.004 && uMorph < 0.996) {
      vec3 colB = sampleWorld(uSceneB, wpHorizon, wpRadial, breathPool, uBgTime);

      float maskNoise = fbm2(p * 1.45 + vec2(uBgTime * 0.025, -uBgTime * 0.02));
      float lumB = dot(colB, vec3(0.299, 0.587, 0.114));
      float dissolve = smoothstep(
        uMorph * 1.45 - 0.45,
        uMorph * 1.45 + 0.10,
        maskNoise * 0.72 + lumB * 0.28
      );
      float blendW = 1.0 - dissolve;

      vec3 baseMix = mix(colA, colB, blendW);
      float overlapAmt = sin(clamp(uMorph, 0.0, 1.0) * PI);
      vec3 screenBlend = 1.0 - (1.0 - colA * 0.85) * (1.0 - colB * 0.85);
      color = mix(baseMix, screenBlend, overlapAmt * 0.42);
    }

    // Gentle wide-canvas vignette so off-center TV/tablet regions stay bright & open
    float vig = smoothstep(2.45, 0.45, dist);
    color *= (0.72 + 0.32 * vig);

    // Gentle HUD legibility guardrail under top-right clock/weather column (fades cleanly to 0 in full-frame mode)
    float hudMask = smoothstep(0.70, 0.96, vUv.x) * smoothstep(0.22, 0.82, vUv.y);
    color *= mix(1.0, 0.62, hudMask * uHudMask);

    gl_FragColor = vec4(max(color, 0.0), 1.0);
  }
`;

// ============================================================
// CUSTOM 3D SHADERS
// ============================================================
const PLANET_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewPos;
  void main() {
    vLocalPos = normalize(position);
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PLANET_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewPos;

  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uKeyColor;
  uniform vec3 uRimColor;
  uniform vec3 uAccentColor;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
          mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
          mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = p * 2.05 + vec3(0.4, -0.3, 0.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    vec3 lightDir = normalize(vec3(-0.75, 0.45, 0.65));

    float swirl = fbm3(vLocalPos * 3.2 + vec3(uTime * 0.04, 0.0, -uTime * 0.03));
    float bands = sin(vLocalPos.y * 14.0 + swirl * 4.2) * 0.5 + 0.5;
    float fine = fbm3(vLocalPos * 7.0 + vec3(swirl * 2.0, uTime * 0.02, 0.0));

    vec3 colA = mix(uAccentColor * 0.45, uKeyColor, bands);
    vec3 surface = mix(colA, uRimColor * 0.9, fine * 0.48);

    float diff = smoothstep(-0.22, 0.95, dot(n, lightDir));
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.2);

    vec3 lit = surface * (0.12 + 0.95 * diff) + uRimColor * fresnel * (0.45 + 0.85 * diff);
    gl_FragColor = vec4(lit, uOpacity);
  }
`;

const RING_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RING_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uKeyColor;
  uniform vec3 uRimColor;

  void main() {
    vec2 centered = vUv - 0.5;
    float r = length(centered) * 2.0;
    if (r < 0.46 || r > 1.0) discard;

    float t = (r - 0.46) / 0.54;
    float fineBands = 0.5 + 0.5 * sin(t * 58.0 + sin(t * 14.0) * 1.5);
    float cassiniGap = smoothstep(0.02, 0.06, abs(t - 0.62));
    float edgeFade = smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.82, t);
    float angle = atan(centered.y, centered.x);
    float shimmer = 0.8 + 0.2 * sin(angle * 3.0 + uTime * 0.15);

    vec3 col = mix(uRimColor, uKeyColor, 0.35 + 0.65 * fineBands);
    float alpha = edgeFade * cassiniGap * (0.28 + 0.55 * fineBands) * shimmer * uOpacity * 0.78;
    gl_FragColor = vec4(col, alpha);
  }
`;

const FRESNEL_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPulse;
  void main() {
    vUv = uv;
    vec3 pos = position;
    if (uPulse > 0.001) {
      float wave = sin(uTime * 0.95 - pos.y * 2.6) * 0.08 * uPulse;
      pos.x *= (1.0 + wave);
      pos.z *= (1.0 + wave);
    }
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRESNEL_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uPower;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), uPower);
    vec3 col = mix(uColorA, uColorB, clamp(fres + vUv.y * 0.35, 0.0, 1.0));
    float alpha = clamp((0.14 + 0.86 * fres) * uOpacity, 0.0, 0.95);
    gl_FragColor = vec4(col * (1.1 + fres * 0.6), alpha);
  }
`;

// Psychedelic Bioluminescent Mushroom Cap Shader (fluted gills + glowing spots + iridescent rim)
const MUSHROOM_CAP_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vLocalPos = position;
    vec3 pos = position;
    // Gentle organic breathing pulsation along cap rim
    float rimFactor = smoothstep(0.2, 1.2, length(pos.xz));
    float breath = sin(uTime * 0.75 + atan(pos.z, pos.x) * 3.0) * 0.045 * rimFactor;
    pos.y += breath;
    pos.xz *= (1.0 + breath * 0.45);
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MUSHROOM_CAP_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.9);

    float angle = atan(vLocalPos.z, vLocalPos.x);
    float radial = length(vLocalPos.xz);
    // Radial fluted gill striations + soft bioluminescent spots
    float gills = 0.5 + 0.5 * sin(angle * 28.0 + radial * 4.0);
    float spots = pow(max(0.0, sin(angle * 7.0 + uTime * 0.15) * sin(radial * 9.5 - uTime * 0.25)), 4.0);
    float pulse = 0.78 + 0.22 * sin(uTime * 0.85 - radial * 2.5);

    vec3 capCol = mix(uColorA, uColorB, clamp(fres * 0.85 + radial * 0.45, 0.0, 1.0));
    capCol += uColorC * (spots * 0.85 + gills * 0.24) * pulse;
    float alpha = clamp((0.20 + 0.72 * fres + gills * 0.14) * uOpacity, 0.0, 0.90);
    gl_FragColor = vec4(capCol * (0.95 + fres * 0.55), alpha);
  }
`;

const ETHEREAL_POLY_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vViewDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ETHEREAL_POLY_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.55);
    float farFade = smoothstep(64.0, 24.0, vViewDist);
    float nearFade = smoothstep(2.4, 11.8, vViewDist);
    float depthFade = farFade * nearFade;
    vec3 col = mix(uColorA, uColorB, 0.25 + 0.75 * fres);
    float alpha = (0.32 + 0.68 * fres) * depthFade * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

const ETHEREAL_LINE_VERTEX_SHADER = `
  varying float vViewDist;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ETHEREAL_LINE_FRAGMENT_SHADER = `
  precision highp float;
  varying float vViewDist;
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    float farFade = smoothstep(62.0, 22.0, vViewDist);
    float nearFade = smoothstep(3.0, 12.5, vViewDist);
    float alpha = farFade * nearFade * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

// Translucent Glassy Underwater Bubble Shader (InstancedMesh compatible)
const BUBBLE_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  void main() {
    vec4 localPos = vec4(position, 1.0);
    vec3 localNormal = normal;
    #ifdef USE_INSTANCING
      localPos = instanceMatrix * localPos;
      localNormal = mat3(instanceMatrix) * localNormal;
    #endif
    vNormal = normalize(normalMatrix * localNormal);
    vec4 mvPos = modelViewMatrix * localPos;
    vViewPos = -mvPos.xyz;
    vViewDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const BUBBLE_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float ndv = max(dot(n, v), 0.0);
    float rim = pow(1.0 - ndv, 2.75);
    vec3 lightDir = normalize(vec3(-0.45, 0.78, 0.55));
    vec3 halfVec = normalize(lightDir + v);
    float spec = pow(max(dot(n, halfVec), 0.0), 26.0);
    float depthFade = smoothstep(32.0, 12.0, vViewDist) * smoothstep(1.2, 4.2, vViewDist);

    vec3 col = mix(uColorA, uColorB, rim * 0.75) * (0.85 + 0.65 * rim) + vec3(0.95, 0.99, 1.0) * spec * 1.15;
    float alpha = clamp((rim * 0.72 + spec * 0.85 + 0.04) * depthFade * uOpacity, 0.0, 0.92);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Translucent Veined Leaf / Blossom Petal Shader (InstancedMesh compatible)
const LEAF_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  void main() {
    vUv = uv;
    vec4 localPos = vec4(position, 1.0);
    vec3 localNormal = normal;
    #ifdef USE_INSTANCING
      localPos = instanceMatrix * localPos;
      localNormal = mat3(instanceMatrix) * localNormal;
    #endif
    vNormal = normalize(normalMatrix * localNormal);
    vec4 mvPos = modelViewMatrix * localPos;
    vViewPos = -mvPos.xyz;
    vViewDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LEAF_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.6);
    // Delicate central midrib & feathery side veins
    float midrib = exp(-abs(vUv.x - 0.5) * 28.0);
    float veins = pow(0.5 + 0.5 * sin((vUv.y * 16.0 - abs(vUv.x - 0.5) * 14.0)), 4.0) * 0.4;
    float edgeSoft = sin(vUv.x * 3.14159265) * sin(vUv.y * 3.14159265);
    float depthFade = smoothstep(30.0, 10.0, vViewDist) * smoothstep(1.5, 4.5, vViewDist);

    vec3 col = mix(uColorA, uColorB, vUv.y * 0.7 + fres * 0.3) * (0.85 + midrib * 0.65 + veins);
    float alpha = clamp((0.26 + 0.44 * fres + midrib * 0.35) * smoothstep(0.0, 0.22, edgeSoft) * depthFade * uOpacity, 0.0, 0.85);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Swaying Underwater Light Curtain / Willow Veil / Rising Fire Wisp Ribbon Shader
const FLOW_RIBBON_VERTEX_SHADER = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPhase;
  uniform float uSwayAmp;
  uniform float uSpeed;
  uniform float uAnchorTop;
  void main() {
    vUv = uv;
    vec3 pos = position;
    // If anchored at top (willow veil), top stays still while lower tips sway gracefully
    float mobility = uAnchorTop > 0.5 ? (1.0 - uv.y) : (0.3 + uv.y * 0.9);
    float sway = sin(pos.y * 0.45 + uTime * uSpeed + uPhase) * uSwayAmp
      + cos(pos.y * 0.9 - uTime * uSpeed * 0.65 + uPhase * 1.7) * (uSwayAmp * 0.4);
    pos.x += sway * mobility;
    pos.z += cos(pos.y * 0.5 + uTime * uSpeed * 0.8 + uPhase) * (uSwayAmp * 0.55) * mobility;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FLOW_RIBBON_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uPhase;
  uniform float uVeinsFreq;
  void main() {
    float edgeX = sin(vUv.x * 3.14159265);
    float edgeY = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
    float veins = 0.52 + 0.48 * sin(vUv.x * uVeinsFreq + vUv.y * 9.0 - uTime * 0.16 + uPhase);
    vec3 col = mix(uColorA, uColorB, vUv.y);
    float alpha = pow(edgeX, 1.65) * edgeY * veins * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Faceted Translucent Ice Crystal / Icicle Refraction Shader
const ICE_CRYSTAL_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ICE_CRYSTAL_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 2.2);
    vec3 lightDir = normalize(vec3(sin(uTime * 0.18) * 0.7, 0.65, 0.6));
    float spec = pow(max(dot(n, normalize(lightDir + v)), 0.0), 22.0);
    float shimmer = 0.75 + 0.25 * sin(vUv.y * 14.0 - uTime * 0.45);

    vec3 col = mix(uColorA, uColorB, fres * 0.7 + vUv.y * 0.3) * (0.75 + 0.55 * fres)
      + vec3(0.92, 0.98, 1.0) * spec * 1.1;
    float alpha = clamp((0.18 + 0.65 * fres + spec * 0.6) * shimmer * uOpacity, 0.0, 0.88);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Layer 3 World 21: Handcrafted Translucent Yi Peng / Kongming Paper Sky Lantern Shader
const SKY_LANTERN_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SKY_LANTERN_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  uniform sampler2D uPaperTex;
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uColorHot;
  uniform vec3 uColorMid;
  uniform vec3 uColorTop;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float ndotv = abs(dot(n, v));
    float fres = pow(1.0 - ndotv, 1.75);

    // Sample mulberry rice-paper fiber & bamboo seam texture (R=paper translucency/fibers, G=bamboo ribs/ink motif)
    vec4 paper = texture2D(uPaperTex, vUv);
    float fiberLight = paper.r;
    float seamMask = paper.g; // 1.0 on open rice paper, lower on dark vertical bamboo ribs & faint ink motif

    // Live warm candle-flame breathing inside the bottom opening (vUv.y = 0 bottom mouth -> 1 dome top)
    float flicker = 0.90 + 0.06 * sin(uTime * 3.1 + uPhase * 7.3)
                  + 0.04 * cos(uTime * 5.3 + uPhase * 13.1);

    // Internal upward thermal light falloff from glowing fuel cell to rich warm amber/vermilion upper crown
    float hotCore = pow(smoothstep(0.72, 0.02, vUv.y), 1.55) * flicker;
    float midGlow = smoothstep(0.98, 0.14, vUv.y);
    float innerWall = gl_FrontFacing ? 1.0 : 1.18; // Warm glowing interior visible through the open mouth!

    vec3 shellCol = mix(uColorTop, uColorMid, midGlow);
    shellCol = mix(shellCol, uColorHot, clamp(hotCore * 0.86, 0.0, 1.0));
    // Mulberry paper pulp texture & delicate vertical bamboo ribs
    shellCol *= (0.76 + 0.32 * fiberLight) * mix(0.46, 1.0, seamMask) * innerWall;
    // Soft warm backlit edge halo along curved lantern walls
    shellCol += uColorHot * (hotCore * 0.36 + fres * 0.18 * midGlow);

    // Graceful rice-paper translucency (~0.74-0.84) so stars, clouds & backdrops softly shimmer through
    float paperAlpha = mix(0.68, 0.86, clamp(hotCore * 0.5 + (1.0 - seamMask) * 0.45 + fres * 0.35, 0.0, 1.0));
    float alpha = clamp(paperAlpha * uOpacity, 0.0, 0.90);
    gl_FragColor = vec4(shellCol, alpha);
  }
`;

// Translucent Wireframe Cartographic Earth Shader (shared by Layer 3 Hero Terra & Layer 2 Giant Blueprint Globe)
const WIREFRAME_EARTH_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const WIREFRAME_EARTH_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  uniform sampler2D uEarthTex;
  uniform float uTime;
  uniform vec3 uColorLine;
  uniform vec3 uColorFill;
  uniform vec3 uColorRim;
  uniform float uBackFade;
  uniform float uOpacity;
  void main() {
    if (uOpacity < 0.004) discard;
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float ndotv = abs(dot(n, v));
    float fres = pow(1.0 - ndotv, 2.2);

    // Channel encoding: R = crisp continent coastlines, G = country borders & lat/lon grid, B = translucent landmass fill
    vec4 m = texture2D(uEarthTex, vUv);
    float coast = m.r;
    float bordersGrid = m.g;
    float landFill = m.b;

    // Front hemisphere glows crisply; back hemisphere shows through as a ghosted holographic wireframe!
    float faceVis = gl_FrontFacing ? 1.0 : uBackFade;
    float scanShimmer = 0.90 + 0.10 * sin(vUv.y * 18.0 - uTime * 0.45 + vUv.x * 6.28318);

    vec3 col = uColorFill * (landFill * 0.48 + fres * 0.24);
    col += uColorLine * (coast * 1.15 + bordersGrid * 0.62) * scanShimmer;
    col += uColorRim * (fres * 0.72 + coast * 0.25);

    float rawAlpha = clamp(
      coast * 0.92 + bordersGrid * 0.46 + landFill * 0.16 + fres * 0.34,
      0.0,
      0.94
    );
    float alpha = rawAlpha * faceVis * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Solar Eclipse & Diamond Corona Disc Shader
const ECLIPSE_CORONA_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ECLIPSE_CORONA_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColorCore;
  uniform vec3 uColorHalo;
  uniform float uOpacity;
  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    float r = length(uv);
    float ang = atan(uv.y, uv.x);

    // Inner lunar edge radius ~ 0.305
    float limb = 0.305;
    float outside = smoothstep(limb - 0.02, limb + 0.015, r);

    // Sweeping equatorial & polar corona plasma streamers
    float stream1 = 0.55 + 0.45 * sin(ang * 2.0 + uTime * 0.09);
    float stream2 = 0.50 + 0.50 * sin(ang * 5.0 - uTime * 0.14 + r * 3.8);
    float fineRays = 0.65 + 0.35 * sin(ang * 13.0 + uTime * 0.22 - r * 5.2);
    float coronaDecay = exp(-(r - limb) * (3.6 - 1.35 * stream1));
    float innerRing = exp(-abs(r - limb) * 34.0);

    // Slowly orbiting Diamond Ring specular flare right on the lunar limb
    float diamondAngle = uTime * 0.16 + 0.85;
    vec2 diamondPos = vec2(cos(diamondAngle), sin(diamondAngle)) * (limb + 0.008);
    float dDist = length(uv - diamondPos);
    float diamondPulse = 0.75 + 0.25 * sin(uTime * 0.65);
    float diamondCore = exp(-dDist * 22.0) * diamondPulse;
    float diamondStar = exp(-dDist * 7.5) * (0.45 + 0.55 * pow(abs(cos((atan(uv.y - diamondPos.y, uv.x - diamondPos.x) - diamondAngle) * 2.0)), 6.0)) * diamondPulse;

    float edgeFade = smoothstep(1.0, 0.65, r);
    float coronaMask = coronaDecay * (0.42 + 0.58 * stream2 * fineRays) * outside * edgeFade;

    vec3 col = mix(uColorHalo, uColorCore, clamp(innerRing * 0.8 + coronaDecay * 0.55, 0.0, 1.0));
    col = col * (coronaMask * 0.95 + innerRing * 0.95)
      + mix(uColorCore, vec3(1.0, 0.98, 0.92), 0.7) * (diamondCore * 1.4 + diamondStar * 0.55);

    float alpha = clamp((coronaMask * 0.82 + innerRing * 0.85 + diamondCore * 1.1 + diamondStar * 0.4) * edgeFade * uOpacity, 0.0, 0.95);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Undulating Bioluminescent Manta Ray Shader
const MANTA_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform float uTime;
  uniform float uPhase;
  void main() {
    vUv = uv;
    vec3 pos = position;
    // Traveling undulating wingbeat from nose (+z) to trailing edge (-z) and outward along wingspan (|x|)
    float span = abs(pos.x);
    float wingFactor = smoothstep(0.18, 2.75, span);
    float wavePhase = uTime * 1.35 + uPhase - span * 0.72 + pos.z * 0.45;
    float flap = sin(wavePhase) * 0.52 * wingFactor * wingFactor;
    pos.y += flap;

    // Gentle whip-tail trailing sine wave behind the body (z < -0.75)
    float tailFactor = smoothstep(-0.65, -2.55, pos.z);
    pos.y += sin(uTime * 1.55 + uPhase + pos.z * 1.65) * 0.24 * tailFactor;
    pos.x += cos(uTime * 1.05 + uPhase + pos.z * 1.25) * 0.16 * tailFactor;

    vLocalPos = pos;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const MANTA_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform float uTime;
  uniform vec3 uColorBody;
  uniform vec3 uColorGlow;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.85);

    // Subtle bioluminescent wing markings & spine pulse
    float spine = exp(-abs(vLocalPos.x) * 3.8) * smoothstep(-2.4, 0.85, vLocalPos.z);
    float wingEdge = smoothstep(1.15, 2.55, abs(vLocalPos.x));
    float spotWave = pow(max(0.0, sin(vLocalPos.x * 5.8) * cos(vLocalPos.z * 5.2 + uTime * 0.35)), 4.0)
      * smoothstep(0.25, 1.45, abs(vLocalPos.x)) * smoothstep(-1.1, 0.5, vLocalPos.z);
    float pulse = 0.78 + 0.22 * sin(uTime * 0.85 - abs(vLocalPos.x) * 1.1);

    vec3 col = mix(uColorBody, uColorGlow, clamp(fres * 0.65 + wingEdge * 0.4 + spine * 0.45, 0.0, 1.0));
    col += uColorGlow * (spotWave * 0.85 + spine * 0.38) * pulse;
    float alpha = clamp((0.22 + 0.56 * fres + 0.24 * wingEdge + 0.22 * spine + spotWave * 0.3) * uOpacity, 0.0, 0.84);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Layer 3 World 20: Twilight Ink-Wash Soaring Raptors (sculpted thermal wingbeat, wingtip aero-flex & sunlit translucent rims)
const RAPTOR_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform float uTime;
  uniform float uPhase;
  uniform float uBeat;
  uniform float uBeatVel;
  uniform float uBank;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float ax = abs(pos.x);
    // Smooth shoulder hinge to flexible outer primary wingtips
    float wingT = smoothstep(0.24, 2.55, ax);
    float outerT = smoothstep(1.35, 2.55, ax);

    // Occasional deep majestic wingbeat with natural outer-feather trailing lag (near-zero during serene thermal glide)
    float innerStroke = uBeat * 0.58 * pow(wingT, 1.35);
    float tipLag = -uBeatVel * 0.24 * pow(outerT, 1.55);
    // Subtle thermal updraft micro-flutter right on the splayed primary wingtip "fingers"
    float tipFlutter = sin(uTime * 2.1 + uPhase + ax * 2.4 + pos.y * 1.8) * 0.036 * outerT;
    // Slight wingtip inward curl during downstroke so silhouette stays organically aerodynamic
    pos.z += innerStroke + tipLag + tipFlutter;
    pos.x -= sign(pos.x) * abs(uBeat) * 0.14 * outerT;

    // Gentle fanned-tail rudder tilt steering subtly into thermal banks
    float tailT = smoothstep(-0.28, -1.25, pos.y);
    pos.z += uBank * pos.x * 0.22 * tailT;
    pos.z += sin(uTime * 0.95 + uPhase) * 0.032 * tailT;

    vLocalPos = pos;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const RAPTOR_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform sampler2D uTex;
  uniform vec3 uColorCore;
  uniform vec3 uColorMid;
  uniform vec3 uColorRim;
  uniform float uOpacity;
  void main() {
    vec4 tex = texture2D(uTex, vUv);
    if (tex.a < 0.03) discard;

    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.9);

    // R = dense ink-wash plumage core, G = fine feather barb/barring texture, B = sunlit translucent rim & wingtip fingers
    float inkDensity = tex.r;
    float featherGrain = tex.g;
    float sunlitRim = tex.b;

    // Twilight ink-wash shading: deep smoky umber/slate body bleeding into warm sunlit translucent feathers
    vec3 col = mix(uColorMid, uColorCore, smoothstep(0.18, 0.88, inkDensity));
    // Subtle feather shaft & underwing barring detail
    col *= (0.86 + 0.24 * featherGrain);
    // Warm twilight backlight transmitting right through splayed primary tips, trailing edges & fanned tail
    float rimAmt = clamp(sunlitRim * 0.88 + fres * 0.42 * (1.0 - inkDensity * 0.45), 0.0, 1.0);
    col = mix(col, uColorRim, rimAmt * 0.82);
    col += uColorRim * (sunlitRim * sunlitRim * 0.26 + fres * 0.14);

    // Translucent ink-wash density: denser smoky torso (~0.84) thinning softly to glowing translucent tips (~0.56)
    float featherAlpha = mix(0.56, 0.86, inkDensity);
    float alpha = clamp(tex.a * featherAlpha * uOpacity, 0.0, 0.90);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Living Star-Map Constellation Line Shader (continuous shimmering gossamer starlight edges that never blink out)
const CONSTELLATION_LINE_VERTEX_SHADER = `
  attribute float aProgress;
  attribute float aSeed;
  varying float vProgress;
  varying float vSeed;
  void main() {
    vProgress = aProgress;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CONSTELLATION_LINE_FRAGMENT_SHADER = `
  precision highp float;
  varying float vProgress;
  varying float vSeed;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    float wave = 0.68 + 0.32 * sin(vProgress * 6.28318 - uTime * 0.52 + vSeed * 19.0);
    float breathe = 0.64 + 0.28 * sin(uTime * 0.24 + vSeed * 11.3);
    vec3 col = mix(uColorA, uColorB, vProgress * 0.55 + 0.22 * wave);
    float alpha = clamp(wave * breathe * uOpacity, 0.0, 0.56);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Real-Sky Constellation Star Shader (per-star apparent magnitude, true spectral tints & crisp 4-point diffraction flares)
const CONSTELLATION_STAR_VERTEX_SHADER = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aFlare;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vFlare;
  varying float vTwinkle;
  void main() {
    vColor = aColor;
    vFlare = aFlare;
    float tw = 0.88 + 0.12 * sin(uTime * 1.45 + aPhase) * cos(uTime * 0.72 + aPhase * 1.7);
    vTwinkle = tw;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp(aSize * tw * uPixelRatio * (340.0 / max(-mvPosition.z, 1.0)), 7.0, 96.0);
  }
`;

const CONSTELLATION_STAR_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vColor;
  varying float vFlare;
  varying float vTwinkle;
  uniform float uOpacity;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float edgeMask = smoothstep(0.5, 0.32, d);
    if (edgeMask <= 0.001) discard;

    // Luminous pinpoint core + soft atmospheric bloom halo
    float core = exp(-d * d * 155.0);
    float halo = exp(-d * d * 22.0) * 0.78;
    // Delicate 4-point celestial diffraction rays on brighter 1st-magnitude anchor stars
    float spikeH = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 6.4);
    float spikeV = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 6.4);
    float flare = (spikeH + spikeV) * vFlare * 0.62;

    float intensity = (core * 1.15 + halo + flare) * edgeMask;
    vec3 col = mix(vColor, vec3(1.0, 0.99, 0.97), clamp(core * 0.88 + flare * 0.35, 0.0, 1.0));
    float alpha = clamp(intensity * vTwinkle * uOpacity, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Layer 2 Atmosphere: Soft Drifting Mist & Cloud Wisps Shader
const MIST_WISP_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const MIST_WISP_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSeed;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  void main() {
    vec2 c = (vUv - 0.5) * 2.0;
    float r = length(c * vec2(0.95, 1.25));
    float radial = smoothstep(1.0, 0.12, r);
    vec2 q = vUv * vec2(3.2, 2.2) + vec2(uTime * 0.045 + uSeed * 7.3, uSeed * 3.1);
    float n1 = vnoise(q);
    float n2 = vnoise(q * 2.1 - vec2(uTime * 0.03, n1 * 0.8));
    float wisp = smoothstep(0.24, 0.86, n1 * 0.62 + n2 * 0.48) * radial * radial;
    vec3 col = mix(uColorA, uColorB, vUv.y * 0.65 + n2 * 0.35);
    float alpha = clamp(wisp * uOpacity, 0.0, 0.52);
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Layer 2 Atmosphere: Instanced Faint Mathematical Glyph Stardust Shader
const GLYPH_DUST_VERTEX_SHADER = `
  attribute vec2 aCellOffset;
  attribute float aSeed;
  varying vec2 vAtlasUv;
  varying float vSeed;
  void main() {
    vAtlasUv = uv * vec2(0.25, 0.5) + aCellOffset;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

const GLYPH_DUST_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vAtlasUv;
  varying float vSeed;
  uniform sampler2D uAtlas;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec4 tex = texture2D(uAtlas, vAtlasUv);
    float twinkle = 0.52 + 0.48 * sin(uTime * 0.55 + vSeed * 29.0);
    vec3 col = mix(uColorA, uColorB, fract(vSeed * 7.13));
    float alpha = tex.a * twinkle * uOpacity;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(col * tex.rgb, alpha);
  }
`;

// Layer 2 Atmosphere: Subtle Palette-Harmonic Charcuterie Glyph Cascade Shader
// Fixed-grid vertical luminous rain: each cell rests calmly in place, glows pearl-soft
// as the falling dewdrop wave passes through, gently transmutes symbols, and fades to velvet.
const GLYPH_CASCADE_VERTEX_SHADER = `
  attribute vec4 aStreamInfo; // x: baseX, y: baseZ, z: fallSpeed (rows/sec), w: streamPhase (0..1)
  attribute vec4 aSlotInfo;   // x: rowIdx (0..17), y: trailLen, z: glyphOffset (0..63), w: depthTier (0=far, 1=mid)
  attribute vec2 aStyle;      // x: quadSize, y: colorSeed (0..1)

  uniform float uTime;
  uniform float uStageScaleX;

  varying vec2 vAtlasUv;
  varying float vEnergy;
  varying float vHeadGlint;
  varying float vColorMix;
  varying float vDepthDim;
  varying float vCenterFade;
  varying float vTwinkle;

  float gcHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    float streamX = aStreamInfo.x;
    float streamZ = aStreamInfo.y;
    float fallSpeed = aStreamInfo.z;
    float streamPhase = aStreamInfo.w;

    float rowIdx = aSlotInfo.x;
    float trailLen = aSlotInfo.y;
    float glyphOffset = aSlotInfo.z;
    float depthTier = aSlotInfo.w;

    // Staggered quiet breathing gaps between cascades (totalCycle 29..41 rows for 18 visible rows)
    float totalCycle = 29.0 + fract(streamPhase * 13.37) * 12.0;
    float waveRaw = uTime * fallSpeed + streamPhase * totalCycle;
    float headPos = mod(waveRaw, totalCycle);
    float cycleNum = floor(waveRaw / totalCycle);

    float dist = headPos - rowIdx;
    if (dist < 0.0) {
      dist += totalCycle;
    }

    float inTrail = step(0.0, dist) * step(dist, trailLen);
    float leadIn = smoothstep(0.0, 0.42, dist);
    float tailFrac = clamp(1.0 - dist / max(trailLen, 1.0), 0.0, 1.0);
    float tailCurve = pow(tailFrac, 2.2);
    float headGlint = smoothstep(0.0, 0.28, dist) * (1.0 - smoothstep(0.32, 1.45, dist));
    float energy = inTrail * leadIn * (tailCurve * 0.78 + headGlint * 0.56);

    // Deterministic charcuterie glyph selection across all 64 symbols (4 families)
    // Plus serene slow transmutation on ~28% of visible glyphs
    float cellRand = gcHash(vec2(rowIdx * 3.17 + streamPhase * 71.9, cycleNum * 11.3 + glyphOffset * 0.37));
    float morphStep = cellRand > 0.72
      ? floor(uTime * (0.24 + (cellRand - 0.72) * 0.65) + cellRand * 31.0)
      : 0.0;
    float glyphIdx = mod(floor(cellRand * 64.0 + morphStep * 9.0 + glyphOffset), 64.0);
    float atlasCol = mod(glyphIdx, 8.0);
    float atlasRow = floor(glyphIdx / 8.0);
    // Slight 4% inset avoids any mip/linear bleed across 8x8 atlas borders
    vec2 cellLocal = mix(vec2(0.04), vec2(0.96), uv);
    vAtlasUv = (cellLocal + vec2(atlasCol, 7.0 - atlasRow)) * 0.125;

    // Gentle vertical grid spacing matched to perspective depth plane (full top-to-bottom 16:9 framing)
    float rowNorm = rowIdx / 19.0; // 0 top .. 1 bottom (20 rows per column)
    float rowSpanY = mix(13.4, 10.5, depthTier);
    float rowY = mix(rowSpanY, -rowSpanY, rowNorm);
    float edgeFade = smoothstep(0.0, 0.12, rowNorm) * smoothstep(1.0, 0.88, rowNorm);

    // Ultra-calm horizontal atmospheric sway (keeps text effortless to watch)
    float swayX = sin(uTime * 0.19 + streamPhase * 6.2831 + rowIdx * 0.22) * (0.09 + 0.05 * depthTier);
    float worldX = streamX * uStageScaleX + swayX;

    // Gentle center-stage courtesy so Layer 3 hero subjects remain crisp and calm
    float distFromCenter = length(vec2((worldX + 0.8) / max(10.5 * uStageScaleX, 4.0), rowY / 8.5));
    vCenterFade = mix(0.56, 1.0, smoothstep(0.18, 0.95, distFromCenter));

    vEnergy = energy * edgeFade;
    vHeadGlint = headGlint;
    vColorMix = fract(aStyle.y + rowNorm * 0.22 + sin(uTime * 0.08 + streamPhase * 6.28) * 0.12);
    vDepthDim = mix(0.56, 1.0, depthTier);
    vTwinkle = 0.84 + 0.16 * sin(uTime * (0.9 + cellRand * 0.8) + cellRand * 41.0);

    // Collapse fully dark cells to zero area so GPU skips fragment work cleanly
    float quadScale = vEnergy > 0.004 ? aStyle.x * (0.94 + 0.12 * headGlint) : 0.0;
    vec3 worldPos = vec3(worldX + position.x * quadScale, rowY + position.y * quadScale, streamZ);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
  }
`;

const GLYPH_CASCADE_FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D uAtlas;
  uniform vec3 uColorKey;
  uniform vec3 uColorRim;
  uniform vec3 uColorAccent;
  uniform float uOpacity;

  varying vec2 vAtlasUv;
  varying float vEnergy;
  varying float vHeadGlint;
  varying float vColorMix;
  varying float vDepthDim;
  varying float vCenterFade;
  varying float vTwinkle;

  void main() {
    if (vEnergy < 0.004) discard;
    vec4 tex = texture2D(uAtlas, vAtlasUv);
    if (tex.a < 0.01) discard;

    // Active-palette harmony: silky rim/accent tail rising to a soft pearlescent key highlight at the lead drop
    vec3 tailCol = mix(uColorRim, uColorAccent, clamp(vColorMix, 0.0, 1.0));
    tailCol = mix(tailCol, uColorKey, 0.18);
    vec3 headCol = mix(uColorKey, vec3(0.96, 0.98, 1.0), 0.44);
    vec3 col = mix(tailCol, headCol, clamp(vHeadGlint * 0.88, 0.0, 1.0));

    float alpha = tex.a * vEnergy * vDepthDim * vCenterFade * vTwinkle * uOpacity;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(col * (0.92 + 0.28 * vHeadGlint), alpha);
  }
`;

// Layer 3 Subject: Instanced Shimmering Glass Fish Shader (silky sinusoidal swimming undulation)
const GLASS_FISH_VERTEX_SHADER = `
  attribute float aSeed;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying float vSeed;
  uniform float uTime;
  void main() {
    vSeed = aSeed;
    vec3 pos = position;
    // Nose at +z, tail at -z: amplitude increases cleanly toward tail fin
    float tailFactor = smoothstep(0.35, -0.95, pos.z);
    float swish = sin(uTime * 3.4 + aSeed * 19.0 + pos.z * 3.8) * 0.19 * tailFactor;
    pos.x += swish;
    vLocalPos = pos;

    mat4 mvMat = modelViewMatrix * instanceMatrix;
    vec4 mvPos = mvMat * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(mat3(mvMat) * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const GLASS_FISH_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying float vSeed;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.9);
    float irid = 0.5 + 0.5 * sin(vLocalPos.z * 5.0 + vSeed * 14.0 - uTime * 0.9);
    float dorsalGlow = smoothstep(-0.1, 0.25, vLocalPos.y) * 0.35;
    vec3 col = mix(uColorA, uColorB, fres * 0.65 + irid * 0.35) * (0.72 + 0.65 * fres)
      + vec3(0.88, 0.96, 1.0) * (fres * fres * 0.6 + dorsalGlow);
    float alpha = clamp((0.20 + 0.62 * fres + dorsalGlow * 0.4) * uOpacity, 0.0, 0.84);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Layer 2: Top-Down Pond Water Droplets & Ripples Shader (serene concentric pond rings + glistening drop splashes)
const POND_RIPPLE_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const POND_RIPPLE_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    if (uOpacity < 0.005) discard;
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (vUv - 0.5) * 2.0 * aspect;

    // Sum wave height, 2D analytical surface slope (for specular pond sheen), and splash sparkles across 6 calm async drops
    float heightSum = 0.0;
    vec2 gradSum = vec2(0.0);
    float ringGlowSum = 0.0;
    float splashSum = 0.0;

    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      // Prime-offset serene pond drop periods (7.6s..11.4s) with a quiet breathing pause after each ripple fades
      float period = 7.6 + mod(fi * 1.53, 3.8);
      float phase = fi * 2.71 + 0.9;
      float cycleTime = uTime + phase;
      float epoch = floor(cycleTime / period);
      float cycleFrac = fract(cycleTime / period);
      if (cycleFrac >= 0.80) continue;
      float age = cycleFrac / 0.80;

      // Stratified non-clumping 3x2 pond zones + fresh per-epoch random offset
      float colIdx = mod(fi, 3.0);
      float rowIdx = floor(fi / 3.0);
      float hX = hash12(vec2(epoch + fi * 13.7, fi * 3.1 + 1.9));
      float hY = hash12(vec2(fi * 7.3 + 4.2, epoch + fi * 19.1));
      float baseX = ((colIdx + 0.18 + hX * 0.64) / 3.0 - 0.5) * 2.0 * aspect.x * 0.88;
      float baseY = ((rowIdx + 0.16 + hY * 0.68) / 2.0 - 0.5) * 2.0 * 0.86;
      vec2 dropPos = vec2(baseX, baseY);

      vec2 dVec = p - dropPos;
      float dist = length(dVec);
      vec2 dir = dist > 0.0005 ? (dVec / dist) : vec2(0.0, 1.0);

      // Smooth expanding concentric pond wave packet (3–4 soft fading rings radiating calmly outward)
      float maxRadius = 0.68 + 0.28 * hash12(vec2(epoch + 9.1, fi * 5.7));
      float waveFront = pow(age, 0.86) * maxRadius;
      float bandWidth = 0.11 + age * 0.14;
      float behindFront = dist - waveFront;
      float packetEnv = exp(-(behindFront * behindFront) / (bandWidth * bandWidth))
                      * smoothstep(0.0, 0.035, age)
                      * pow(1.0 - age, 1.45)
                      * smoothstep(0.004, 0.045, dist);

      float waveFreq = 34.0 - age * 8.0;
      float phaseArg = behindFront * waveFreq;
      float waveVal = cos(phaseArg) * packetEnv;
      float waveSlope = -sin(phaseArg) * packetEnv;

      heightSum += waveVal;
      gradSum += dir * waveSlope;
      ringGlowSum += smoothstep(0.18, 0.95, waveVal) * packetEnv;

      // Mixed variety: half of drops (even indices) also show a delicate glistening top-down splash bead & micro-crown
      if (mod(fi, 2.0) < 0.5) {
        float splashEnv = smoothstep(0.0, 0.025, age) * (1.0 - smoothstep(0.06, 0.24, age));
        if (splashEnv > 0.001) {
          // Central rebounding liquid droplet bead
          float centerBead = exp(-(dist * dist) / (0.00045 + age * 0.0014)) * splashEnv;
          // 6 tiny glistening micro-droplet crown pearls radiating gently from impact point
          float ang = atan(dVec.y, dVec.x) + hX * 6.28318;
          float crownR = 0.020 + age * 0.34;
          float crownRing = exp(-pow((dist - crownR) / 0.011, 2.0));
          float crownBeads = pow(max(0.0, cos(ang * 3.0)), 6.0) * crownRing * splashEnv * 0.85;
          splashSum += centerBead * 1.15 + crownBeads;
        }
      }
    }

    // Subtle oblique skylight reflection off curved pond water ripples (true translucent water-surface feel)
    vec3 normal = normalize(vec3(-gradSum.x * 1.65, -gradSum.y * 1.65, 1.0));
    vec3 lightDirA = normalize(vec3(-0.45, 0.62, 0.72));
    vec3 lightDirB = normalize(vec3(0.55, -0.38, 0.74));

    float specA = pow(max(dot(normal, lightDirA), 0.0), 14.0);
    float specB = pow(max(dot(normal, lightDirB), 0.0), 10.0);
    float slopeMag = clamp(length(gradSum), 0.0, 1.4);

    // Subtle dark trough shadow + shimmering palette-tinted crest highlights + crisp splash pearls
    vec3 waterTint = mix(uColorA, vec3(0.76, 0.92, 1.0), 0.42);
    vec3 highlightTint = mix(vec3(0.95, 0.98, 1.0), uColorB, 0.30);

    float troughShadow = clamp(-heightSum * 0.42, 0.0, 0.24);
    float crestLight = clamp(ringGlowSum * 0.48 + (specA * 0.72 + specB * 0.34) * smoothstep(0.03, 0.42, slopeMag), 0.0, 1.0);

    vec3 col = mix(waterTint * 0.68, highlightTint, clamp(crestLight * 0.85 + splashSum * 0.65, 0.0, 1.0));
    col += vec3(1.0, 0.99, 0.96) * splashSum * 0.55;
    // Slight dark tint in deep troughs for authentic top-down pond refraction depth
    col = mix(col, vec3(0.03, 0.08, 0.14), troughShadow * (1.0 - clamp(crestLight + splashSum, 0.0, 1.0)));

    float alpha = clamp((crestLight * 0.52 + troughShadow * 0.42 + splashSum * 0.72) * uOpacity, 0.0, 0.82);
    gl_FragColor = vec4(col, alpha);
  }
`;

// ============================================================
// DREAMSCAPE ENGINE CLASS
// ============================================================
export class DreamscapeEngine {
  constructor(container, { onTitleChange, layerTimings, fullFrame = false, maxDpr = 1.5 } = {}) {
    this.container = container;
    this.onTitleChange = typeof onTitleChange === 'function' ? onTitleChange : null;
    this.fullFrameMode = Boolean(fullFrame);
    this.hudMaskFactor = this.fullFrameMode ? 0.0 : 1.0;
    this.cameraLookX = this.fullFrameMode ? 0.0 : -1.1;

    this.clockSpecs = {
      canvas:  makeClockSpecFromBase(layerTimings?.canvas  ?? LAYER_CLOCK_SPEC.canvas.baseSec,  'canvas'),
      atmos:   makeClockSpecFromBase(layerTimings?.atmos   ?? LAYER_CLOCK_SPEC.atmos.baseSec,   'atmos'),
      subject: makeClockSpecFromBase(layerTimings?.subject ?? LAYER_CLOCK_SPEC.subject.baseSec, 'subject'),
      palette: makeClockSpecFromBase(layerTimings?.palette ?? LAYER_CLOCK_SPEC.palette.baseSec, 'palette'),
    };

    this.isSoftwareGl = detectSoftwareWebGL();
    this.isRunning = false;
    this.isDisposed = false;
    this.frameId = 0;

    // Reusable scratch objects (zero GC in render loop)
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();
    this._whiteColor = new THREE.Color(0xffffff);
    this._warmEmberA = new THREE.Color('#ff9f43');
    this._warmEmberB = new THREE.Color('#ff4d4d');
    this._iceTint = new THREE.Color('#e0f2fe');
    this._lanternWarm = new THREE.Color('#ffbe6b');
    this._eclipseGold = new THREE.Color('#fde68a');
    this._heartRose = new THREE.Color('#fb7185');
    this._mantaGlow = new THREE.Color('#38bdf8');
    this._pollenGold = new THREE.Color('#fef08a');
    this._stoneGlow = new THREE.Color('#a8a29e');
    this._ownedTextures = [];
    this._curPalA = new THREE.Vector3();
    this._curPalB = new THREE.Vector3();
    this._curPalC = new THREE.Vector3();
    this._curPalD = new THREE.Vector3();
    this._curKey = new THREE.Color();
    this._curRim = new THREE.Color();
    this._curAccent = new THREE.Color();
    this._curFog = new THREE.Color();

    // Silent automatic dynamic resolution & shader quality scaling state
    const capDpr = Number.isFinite(Number(maxDpr)) ? Math.min(Math.max(Number(maxDpr), 0.5), 1.5) : 1.5;
    this.maxNativeDpr = Math.min(window.devicePixelRatio || 1, capDpr);
    this.availableTiers = RENDER_TIERS.filter((r) => r <= this.maxNativeDpr + 0.02);
    if (this.availableTiers.length === 0) this.availableTiers = [0.66, 1.0];
    this.tierIdx = this._pickInitialTierIndex();
    this.currentScale = this.availableTiers[this.tierIdx];
    this.shaderQuality = this._scaleToQuality(this.currentScale);
    this.targetShaderQuality = this.shaderQuality;
    this.perfWarmupSec = 0;
    this.perfWindowSec = 0;
    this.perfWindowFrames = 0;
    this.lowFpsStreak = 0;
    this.highFpsStreak = 0;
    this.upgradeCount = 0;

    // 4-Clock Asynchronous Shuffled Decks (Eno-style polyrhythmic generative loops)
    this.canvasDeck = new ShuffleDeck(SHADER_WORLDS.map((w) => w.id));
    this.atmosDeck = new ShuffleDeck(ATMOS_TYPES);
    this.subjectDeck = new ShuffleDeck(THREE_WORLDS.map((w) => w.id));
    this.paletteDeck = new ShuffleDeck(PALETTES.map((_, idx) => idx));

    // Independent asynchronous clocks — staggered initial offsets so no two layers transition together
    this._lastFrameMs = 0;
    this.elapsed = Math.random() * 140;
    this.stepCounter = 0;
    this.nudgeParity = 0;
    this.nudgeBoost = 0.0;

    // 3 Asynchronous off-center breathing focal pools for Layer 1 backdrops (calm prime-offset periods: 59s, 79s, 107s)
    // Staggered phases guarantee one bloom is always swelling while another ebbs softly (never dark)
    const focalConfigs = [
      { period: 59.0, phase: 0.15, falloff: 0.52, zoneIdx: 0 },
      { period: 79.0, phase: 0.48, falloff: 0.46, zoneIdx: 3 },
      { period: 107.0, phase: 0.81, falloff: 0.58, zoneIdx: 4 },
    ];
    this.bgFocals = focalConfigs.map((cfg) => {
      const z = BG_FOCAL_ZONES[cfg.zoneIdx];
      const sx = z.xMin + Math.random() * (z.xMax - z.xMin);
      const sy = z.yMin + Math.random() * (z.yMax - z.yMin);
      return {
        period: cfg.period,
        elapsed: cfg.period * cfg.phase,
        falloff: cfg.falloff,
        zoneIdx: cfg.zoneIdx,
        fromX: sx,
        fromY: sy,
        toX: sx,
        toY: sy,
        x: sx,
        y: sy,
        breath: 0.5,
        driftPhase: Math.random() * Math.PI * 2,
      };
    });
    this._subjAnchorA = new THREE.Vector2(-3.6, 1.8);
    this._subjAnchorB = new THREE.Vector2(1.8, -2.0);
    this._subjAnchorFallback = new THREE.Vector2(-3.2, 0.0);

    const initCanvasA = this._makeCanvasState(this.canvasDeck.next());
    const initCanvasB = this._makeCanvasState(this.canvasDeck.next((id) => id === initCanvasA.shader));
    this._lastVortexThemeIdx = -1;
    const canvasDur = rollClockDuration(this.clockSpecs.canvas);
    this.canvasClock = {
      current: initCanvasA,
      next: initCanvasB,
      history: [],
      elapsed: canvasDur * (0.08 + Math.random() * 0.28),
      duration: canvasDur,
      fadeSec: this.clockSpecs.canvas.fadeSec,
      blend: 0.0,
    };

    const initAtmosA = this.atmosDeck.next();
    const initAtmosB = this.atmosDeck.next((a) => a === initAtmosA);
    const atmosDur = rollClockDuration(this.clockSpecs.atmos);
    this.atmosClock = {
      current: initAtmosA,
      next: initAtmosB,
      history: [],
      elapsed: atmosDur * (0.25 + Math.random() * 0.35),
      duration: atmosDur,
      fadeSec: this.clockSpecs.atmos.fadeSec,
      blend: 0.0,
    };

    const initSubjectA = this._makeSubjectState(this.subjectDeck.next());
    const initSubjectB = this._makeSubjectState(this.subjectDeck.next((id) => id === initSubjectA.world3d), initSubjectA.endZoneIdx);
    const subjectDur = rollClockDuration(this.clockSpecs.subject);
    this.subjectClock = {
      current: initSubjectA,
      next: initSubjectB,
      history: [],
      elapsed: subjectDur * (0.45 + Math.random() * 0.30),
      duration: subjectDur,
      fadeSec: this.clockSpecs.subject.fadeSec,
      blend: 0.0,
    };

    const initPalA = this.paletteDeck.next();
    const initPalB = this.paletteDeck.next((idx) => PALETTES[idx].family === PALETTES[initPalA].family);
    const palDur = rollClockDuration(this.clockSpecs.palette);
    this.paletteClock = {
      current: initPalA,
      next: initPalB,
      history: [],
      elapsed: palDur * (0.12 + Math.random() * 0.40),
      duration: palDur,
      fadeSec: this.clockSpecs.palette.fadeSec,
      blend: 0.0,
    };

    this.modeNameIdx = Math.floor(Math.random() * MODE_NAMES.length);
    this.lastTitleKey = '';

    // Layer 3 Subject weights (0..20) & Layer 2 Atmosphere weights (0..10)
    this.worldWeights = new Array(THREE_WORLDS.length).fill(0);
    this.worldWeights[this.subjectClock.current.world3d] = 1.0;
    this.atmosWeights = {
      stars: 0,
      underwater: 0,
      forest: 0,
      snow: 0,
      rain: 0,
      embers: 0,
      comets: 0,
      mist: 0,
      pollen: 0,
      glyphDust: 0,
      goldLeaf: 0,
      pondRipples: 0,
      globeGrid: 0,
      glyphCascade: 0,
      circuitry: 0,
    };
    this.atmosWeights[this.atmosClock.current] = 1.0;
    this.warpClock = Math.random() * 110;

    this._initRenderer();
    this._initScene();
    this._initBackdrop();

    // Layer 2: 15 Modular Atmospheric Middle Layers
    this._initWarpStarfield();
    this._initUnderwaterFX();
    this._initForestFX();
    this._initSnowFX();
    this._initRainFX();
    this._initEmberFX();
    this._initCometFX();
    this._initMistFX();
    this._initPollenFX();
    this._initGlyphDustFX();
    this._initGoldLeafFX();
    this._initPondRipples();
    this._initGlobeGridFX();
    this._initGlyphCascadeFX();
    this._initCircuitryFX();

    // Layer 3: 22 Active 3D Top Subjects (+ world 5 Open Vista = 23 cards)
    this._initSacredTunnel();
    this._initExoplanet();
    this._initBioluminescence();
    this._initSupernovaVortex();
    this._initCelestialOrrery();
    this._initMushroomGrove();
    this._initWillowVeil();
    this._initIcicleSanctuary();
    this._initSpiralGalaxy();
    this._initLuminousHearts();
    this._initConstellations();
    this._initSolarEclipse();
    this._initMantaRay();
    this._initMusicalNotes();
    this._initGlassFish();
    this._initDandelionClock();
    this._initSeashells();
    this._initWoodlandAutumn();
    this._initPlayingCards();
    this._initSoaringRaptors();
    this._initSkyLanterns();
    this._initWireframeEarth();
    this._initParlorGames();
    this._initLooseChange();
    this._initStarfish();
    this._initMeadowWings();
    this._initSunflowers();
    this._initWhales();
    this._initDolphins();
    this._initSharks();
    this._initCephalopods();

    this._onResize = this._handleResize.bind(this);
    window.addEventListener('resize', this._onResize);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this._emitTitle(true);
  }

  _pickInitialTierIndex() {
    if (this.isSoftwareGl) {
      const idx = this.availableTiers.findIndex((r) => r >= 0.65);
      return idx >= 0 ? idx : 0;
    }
    const cores = navigator.hardwareConcurrency || 4;
    const largeScreen = Math.max(window.innerWidth, window.innerHeight) >= 1800;
    const targetStart = (cores <= 4 || largeScreen) ? 0.80 : Math.min(this.maxNativeDpr, 1.25);
    let bestIdx = 0;
    let bestDiff = Infinity;
    for (let i = 0; i < this.availableTiers.length; i++) {
      const diff = Math.abs(this.availableTiers[i] - targetStart);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  _scaleToQuality(scale) {
    if (scale <= 0.48) return 0.22;
    if (scale <= 0.58) return 0.42;
    if (scale <= 0.70) return 0.68;
    return 1.0;
  }

  _applyRenderTier(newIdx) {
    const clamped = Math.max(0, Math.min(this.availableTiers.length - 1, newIdx));
    if (clamped === this.tierIdx) return;
    this.tierIdx = clamped;
    this.currentScale = this.availableTiers[this.tierIdx];
    this.targetShaderQuality = this._scaleToQuality(this.currentScale);
    if (this.renderer && !this.isDisposed) {
      this.renderer.setPixelRatio(this.currentScale);
      this.renderer.setSize(window.innerWidth, Math.max(window.innerHeight, 1), false);
    }
  }

  _monitorPerformance(rawDt) {
    if (this.isSoftwareGl || document.hidden) return;
    if (rawDt <= 0) return;

    // Clamp severe single-frame stalls so slow GPU frames still register and step down tier
    const sampledDt = Math.min(rawDt, 0.25);

    if (this.perfWarmupSec < 3.5) {
      this.perfWarmupSec += sampledDt;
      return;
    }

    this.perfWindowSec += sampledDt;
    this.perfWindowFrames += 1;

    if (this.perfWindowSec >= 2.2) {
      const avgFps = this.perfWindowFrames / this.perfWindowSec;
      this.perfWindowSec = 0;
      this.perfWindowFrames = 0;

      if (avgFps < 27.5) {
        this.lowFpsStreak += 1;
        this.highFpsStreak = 0;
        if (this.lowFpsStreak >= 2 && this.tierIdx > 0) {
          this.lowFpsStreak = 0;
          this._applyRenderTier(this.tierIdx - 1);
        }
      } else if (avgFps > 52.0) {
        this.highFpsStreak += 1;
        this.lowFpsStreak = 0;
        if (this.highFpsStreak >= 3 && this.tierIdx < this.availableTiers.length - 1 && this.upgradeCount < 2) {
          this.highFpsStreak = 0;
          this.upgradeCount += 1;
          this._applyRenderTier(this.tierIdx + 1);
        }
      } else {
        this.lowFpsStreak = 0;
        this.highFpsStreak = 0;
      }
    }
  }

  _makeCanvasState(shader) {
    // Keep architectural/horizon, painterly & splatter-vortex backdrops poised while letting fractals/fluid worlds gently swirl
    const twist = (shader === 13 || shader === 15 || shader === 16 || shader === 17 || shader === 21 || shader >= 24)
      ? 0.02 + Math.random() * 0.03
      : (shader === 4 || shader === 5 || shader === 9 || shader === 10 || shader === 11 || shader === 12 || shader === 14 || shader === 18 || shader === 19 || shader === 20 || shader === 23)
        ? 0.04 + Math.random() * 0.06
        : 0.12 + Math.random() * 0.22;
    const kaleido = shader === 1
      ? 0.65 + Math.random() * 0.35
      : (shader >= 23 ? 0.0 : (shader === 2 || shader === 7 ? Math.random() * 0.30 : (Math.random() < 0.12 ? 0.15 : 0.0)));
    return { shader, twist, kaleido };
  }

  _makeSubjectState(world3d, avoidZoneIdx = -1) {
    // Pick an off-center gallery start zone counter-balancing Layer 1's currently brightest breathing bloom
    let domFocal = this.bgFocals ? this.bgFocals[0] : null;
    if (this.bgFocals) {
      for (let i = 1; i < this.bgFocals.length; i++) {
        if (this.bgFocals[i].breath > domFocal.breath) domFocal = this.bgFocals[i];
      }
    }
    const domWorldX = domFocal ? domFocal.x * 4.5 : -2.0;
    const domWorldY = domFocal ? domFocal.y * 3.0 : 0.0;

    // Rank zones by separation from dominant Layer 1 bloom (and avoid repeating the previous zone)
    const zones = this.fullFrameMode ? SUBJECT_GALLERY_ZONES_CENTERED : SUBJECT_GALLERY_ZONES;
    const candidates = [];
    for (let i = 0; i < zones.length; i++) {
      if (i === avoidZoneIdx) continue;
      const z = zones[i];
      const cx = (z.xMin + z.xMax) * 0.5;
      const cy = (z.yMin + z.yMax) * 0.5;
      const sep = Math.hypot(cx - domWorldX, cy - domWorldY) + Math.random() * 2.4;
      candidates.push({ idx: i, sep });
    }
    candidates.sort((a, b) => b.sep - a.sep);
    // Choose among the top 3 well-separated off-center zones for organic variety
    const startZoneIdx = candidates[Math.floor(Math.random() * Math.min(3, candidates.length))].idx;
    const sz = zones[startZoneIdx];
    const startX = sz.xMin + Math.random() * (sz.xMax - sz.xMin);
    const startY = sz.yMin + Math.random() * (sz.yMax - sz.yMin);

    // Choose a distinct off-center end zone so the subject slowly glides across the wide frame
    let endZoneIdx = (startZoneIdx + 2) % zones.length;
    const endCandidates = [];
    for (let i = 0; i < zones.length; i++) {
      if (i === startZoneIdx) continue;
      const z = zones[i];
      const cx = (z.xMin + z.xMax) * 0.5;
      const cy = (z.yMin + z.yMax) * 0.5;
      if (Math.hypot(cx - startX, cy - startY) >= 3.4) {
        endCandidates.push(i);
      }
    }
    if (endCandidates.length > 0) {
      endZoneIdx = endCandidates[Math.floor(Math.random() * endCandidates.length)];
    }
    const ez = zones[endZoneIdx];
    const endX = ez.xMin + Math.random() * (ez.xMax - ez.xMin);
    const endY = ez.yMin + Math.random() * (ez.yMax - ez.yMin);

    return {
      world3d,
      startZoneIdx,
      endZoneIdx,
      startX,
      startY,
      endX,
      endY,
      arcBow: (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.55),
    };
  }

  _evalSubjectAnchor(state, progress, stageScaleX, outVec) {
    const p = THREE.MathUtils.clamp(progress, 0, 1);
    // Smooth continuous glide (never static at ends, never mechanical)
    const ease = p * 0.58 + THREE.MathUtils.smootherstep(p, 0, 1) * 0.42;
    const gx = THREE.MathUtils.lerp(state.startX, state.endX, ease);
    const gy = THREE.MathUtils.lerp(state.startY, state.endY, ease);
    // Gentle organic arc perpendicular to the glide vector
    const dx = state.endX - state.startX;
    const dy = state.endY - state.startY;
    const len = Math.hypot(dx, dy) + 0.001;
    const arc = Math.sin(ease * Math.PI) * state.arcBow;
    outVec.set(
      (gx + (-dy / len) * arc) * stageScaleX,
      gy + (dx / len) * arc * 0.55
    );
    return outVec;
  }

  _getWorldAnchor(worldId) {
    if (worldId === this.subjectClock.current.world3d) return this._subjAnchorA;
    if (worldId === this.subjectClock.next.world3d) return this._subjAnchorB;
    return this._subjAnchorFallback;
  }

  _advanceAsyncClock(clockObj, dt, spec, drawNextFn, onCommit) {
    clockObj.elapsed += dt;
    if (clockObj.elapsed >= clockObj.duration) {
      clockObj.elapsed = Math.min(clockObj.elapsed - clockObj.duration, 1.0);
      if (Array.isArray(clockObj.history)) {
        clockObj.history.push(clockObj.current);
        if (clockObj.history.length > 24) clockObj.history.shift();
      }
      clockObj.current = clockObj.next;
      clockObj.next = drawNextFn(clockObj.current);
      clockObj.duration = rollClockDuration(spec);
      clockObj.fadeSec = spec.fadeSec;
      clockObj.blend = 0.0;
      if (onCommit) onCommit();
      return true;
    }
    const holdSec = Math.max(clockObj.duration - clockObj.fadeSec, 1.0);
    if (clockObj.elapsed <= holdSec) {
      clockObj.blend = 0.0;
    } else {
      const t = (clockObj.elapsed - holdSec) / Math.max(clockObj.fadeSec, 0.001);
      clockObj.blend = THREE.MathUtils.smootherstep(THREE.MathUtils.clamp(t, 0, 1), 0, 1);
    }
    return false;
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.currentScale >= 0.8,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.currentScale);
    this.renderer.setSize(window.innerWidth, Math.max(window.innerHeight, 1), false);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this._onContextLost = (e) => {
      e.preventDefault();
      this._wasRunningBeforeContextLoss = this.isRunning;
      this.pause();
    };
    this._onContextRestored = () => {
      this._lastResizeW = 0;
      this._handleResize();
      if (this._wasRunningBeforeContextLoss && !this.isDisposed) {
        this.start();
      }
    };
    this.renderer.domElement.addEventListener('webglcontextlost', this._onContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this._onContextRestored, false);
    this.container.appendChild(this.renderer.domElement);
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x070914, 0.018);

    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      150
    );
    this.camera.position.set(0, 0, 12);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0x88ccff, 0x1e1b4b, 0.85);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffd39e, 1.65);
    this.keyLight.position.set(-10, 7, 10);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x63b3ff, 1.1);
    this.rimLight.position.set(10, -5, -8);
    this.scene.add(this.rimLight);

    this.glowTex = createSoftGlowTexture();
  }

  _initBackdrop() {
    const geo = new THREE.PlaneGeometry(2, 2);
    this.backdropMat = new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader: BACKDROP_FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uBgTime: { value: 0 },
        uColorTime: { value: 0 },
        uMoonPos: { value: new THREE.Vector2(0.45, 0.44) },
        uResolution: { value: new THREE.Vector2(window.innerWidth, Math.max(window.innerHeight, 1)) },
        uSceneA: { value: this.canvasClock.current.shader },
        uSceneB: { value: this.canvasClock.next.shader },
        uMorph: { value: 0 },
        uTwist: { value: 0.15 },
        uKaleido: { value: 0.0 },
        uQuality: { value: this.shaderQuality },
        uUnderwater: { value: 0.0 },
        uPalA: { value: new THREE.Vector3(0.18, 0.16, 0.28) },
        uPalB: { value: new THREE.Vector3(0.45, 0.36, 0.44) },
        uPalC: { value: new THREE.Vector3(1.0, 0.9, 0.85) },
        uPalD: { value: new THREE.Vector3(0.08, 0.26, 0.56) },
        uFocal0: { value: new THREE.Vector4(-0.85, 0.42, 0.85, 0.52) },
        uFocal1: { value: new THREE.Vector4(0.32, -0.45, 0.45, 0.46) },
        uFocal2: { value: new THREE.Vector4(0.95, 0.25, 0.62, 0.58) },
        uHudMask: { value: this.hudMaskFactor },
      },
    });
    this.backdropMesh = new THREE.Mesh(geo, this.backdropMat);
    this.backdropMesh.frustumCulled = false;
    this.backdropMesh.renderOrder = -100;
    this.scene.add(this.backdropMesh);
  }

  // ============================================================
  // LAYER 3: 6 MODULAR ATMOSPHERIC FX LAYERS
  // ============================================================

  // 3A: Slow Time-Warp 3D Starfield
  _initWarpStarfield() {
    this.starGroup = new THREE.Group();
    const count = 380;
    this.starCount = count;
    this.starData = [];

    const headPositions = new Float32Array(count * 3);
    const headColors = new Float32Array(count * 3);
    const streakPositions = new Float32Array(count * 2 * 3);
    const streakColors = new Float32Array(count * 2 * 3);

    const starTints = [
      new THREE.Color('#fff9eb'),
      new THREE.Color('#dbeafe'),
      new THREE.Color('#fde68a'),
      new THREE.Color('#e0e7ff'),
      new THREE.Color('#fbcfe8'),
    ];

    for (let i = 0; i < count; i++) {
      let x = (Math.random() - 0.5) * 62;
      let y = (Math.random() - 0.5) * 40;
      if (Math.hypot(x, y) < 2.2) x += (x >= 0 ? 2.5 : -2.5);
      const z = -Math.random() * 76 + 10;
      const speed = 0.65 + Math.random() * 0.95;
      const tint = starTints[i % starTints.length];

      this.starData.push({ x, y, z, speed });

      headPositions[i * 3] = x;
      headPositions[i * 3 + 1] = y;
      headPositions[i * 3 + 2] = z;

      headColors[i * 3] = tint.r;
      headColors[i * 3 + 1] = tint.g;
      headColors[i * 3 + 2] = tint.b;

      const s6 = i * 6;
      streakPositions[s6] = x;
      streakPositions[s6 + 1] = y;
      streakPositions[s6 + 2] = z;
      streakPositions[s6 + 3] = x;
      streakPositions[s6 + 4] = y;
      streakPositions[s6 + 5] = z - 0.5;

      streakColors[s6] = tint.r;
      streakColors[s6 + 1] = tint.g;
      streakColors[s6 + 2] = tint.b;
      streakColors[s6 + 3] = tint.r * 0.08;
      streakColors[s6 + 4] = tint.g * 0.12;
      streakColors[s6 + 5] = tint.b * 0.20;
    }

    this.starHeadPosAttr = new THREE.BufferAttribute(headPositions, 3);
    const headGeo = new THREE.BufferGeometry();
    headGeo.setAttribute('position', this.starHeadPosAttr);
    headGeo.setAttribute('color', new THREE.BufferAttribute(headColors, 3));

    this.starMat = new THREE.PointsMaterial({
      map: this.glowTex,
      size: 0.36,
      vertexColors: true,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.starField = new THREE.Points(headGeo, this.starMat);
    this.starField.frustumCulled = false;

    this.starStreakPosAttr = new THREE.BufferAttribute(streakPositions, 3);
    const streakGeo = new THREE.BufferGeometry();
    streakGeo.setAttribute('position', this.starStreakPosAttr);
    streakGeo.setAttribute('color', new THREE.BufferAttribute(streakColors, 3));

    this.starStreakMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.starStreaks = new THREE.LineSegments(streakGeo, this.starStreakMat);
    this.starStreaks.frustumCulled = false;

    this.starGroup.add(this.starField, this.starStreaks);
    this.scene.add(this.starGroup);
  }

  // 3B: Underwater Glass Bubbles & Swaying Abyssal Ribbons
  _initUnderwaterFX() {
    this.underwaterGroup = new THREE.Group();

    const bubbleCount = 145;
    const bubbleGeo = new THREE.SphereGeometry(0.28, 14, 10);
    this.bubbleMat = new THREE.ShaderMaterial({
      vertexShader: BUBBLE_VERTEX_SHADER,
      fragmentShader: BUBBLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color('#67e8f9') },
        uColorB: { value: new THREE.Color('#c4b5fd') },
        uOpacity: { value: 0.0 },
      },
    });
    this.bubbleMesh = new THREE.InstancedMesh(bubbleGeo, this.bubbleMat, bubbleCount);
    this.bubbleMesh.frustumCulled = false;

    this.bubbleVents = [];
    for (let v = 0; v < 8; v++) {
      this.bubbleVents.push({
        baseX: -12 + v * 3.2 + (Math.random() - 0.5) * 1.4,
        z: -3 - Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.bubbleData = [];
    for (let i = 0; i < bubbleCount; i++) {
      const ventIdx = i % this.bubbleVents.length;
      const tier = Math.random();
      const radiusScale = tier < 0.58
        ? 0.18 + Math.random() * 0.24
        : (tier < 0.88 ? 0.45 + Math.random() * 0.42 : 0.95 + Math.random() * 0.72);

      this.bubbleData.push({
        ventIdx,
        offsetX: (Math.random() - 0.5) * 3.4,
        y: -11 + Math.random() * 22,
        offsetZ: (Math.random() - 0.5) * 3.0,
        scale: radiusScale,
        riseSpeed: (0.42 + Math.random() * 0.58) * (0.7 + 0.5 / Math.max(radiusScale, 0.35)),
        wobbleFreq: 0.7 + Math.random() * 1.1,
        wobbleAmp: 0.28 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        isHero: tier >= 0.88,
      });
    }
    this.underwaterGroup.add(this.bubbleMesh);

    this.abyssRibbons = [];
    const ribbonGeo = new THREE.PlaneGeometry(1.4, 15.5, 4, 20);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLOW_RIBBON_VERTEX_SHADER,
        fragmentShader: FLOW_RIBBON_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: i * 1.37 },
          uSwayAmp: { value: 0.65 },
          uSpeed: { value: 0.17 },
          uAnchorTop: { value: 0.0 },
          uVeinsFreq: { value: 16.0 },
          uColorA: { value: new THREE.Color('#2dd4bf') },
          uColorB: { value: new THREE.Color('#38bdf8') },
          uOpacity: { value: 0.0 },
        },
      });
      const ribbon = new THREE.Mesh(ribbonGeo, mat);
      ribbon.position.set(
        -10.5 + i * 3.6 + (Math.random() - 0.5) * 1.4,
        -1.5 + (i % 2) * 1.4,
        -11.5 - (i % 3) * 3.5
      );
      ribbon.rotation.y = (Math.random() - 0.5) * 0.7;
      this.underwaterGroup.add(ribbon);
      this.abyssRibbons.push({ mesh: ribbon, mat });
    }

    this.underwaterGroup.visible = false;
    this.scene.add(this.underwaterGroup);
  }

  // 3C: Living Forest FX (Luminous Spores, Pulsing Fireflies & Floating Translucent Leaves/Petals)
  _initForestFX() {
    this.forestGroup = new THREE.Group();

    // 1. 120 Spores & Pulsing Fireflies
    const sporeCount = 120;
    const sporeGeo = new THREE.OctahedronGeometry(0.10, 0);
    this.sporeMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sporeMesh = new THREE.InstancedMesh(sporeGeo, this.sporeMat, sporeCount);
    this.sporeMesh.frustumCulled = false;
    this.sporeData = [];

    for (let i = 0; i < sporeCount; i++) {
      const isFirefly = i < 38;
      this.sporeData.push({
        x: (Math.random() - 0.5) * 28 - 1.0,
        y: (Math.random() - 0.5) * 18,
        z: -Math.random() * 19 + 3,
        scale: isFirefly ? (0.85 + Math.random() * 0.85) : (0.32 + Math.random() * 0.45),
        riseSpeed: isFirefly ? (0.06 + Math.random() * 0.14) : (0.14 + Math.random() * 0.28),
        driftX: (Math.random() - 0.5) * 0.25,
        phase: Math.random() * Math.PI * 2,
        blinkRate: isFirefly ? (0.85 + Math.random() * 1.25) : (0.35 + Math.random() * 0.45),
        isFirefly,
      });
      this._tmpColor.setHSL(isFirefly ? (0.12 + Math.random() * 0.08) : (0.38 + Math.random() * 0.22), 0.9, 0.72);
      this.sporeMesh.setColorAt(i, this._tmpColor);
    }
    this.sporeMesh.instanceColor.needsUpdate = true;
    this.forestGroup.add(this.sporeMesh);

    // 2. 48 Floating Translucent Willow Leaves & Blossom Petals tumbling gently in 3D breeze
    const leafCount = 48;
    const leafGeo = createCurvedLeafGeometry();
    this.leafMat = new THREE.ShaderMaterial({
      vertexShader: LEAF_VERTEX_SHADER,
      fragmentShader: LEAF_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color('#86efac') },
        uColorB: { value: new THREE.Color('#fbcfe8') },
        uOpacity: { value: 0.0 },
      },
    });
    this.leafMesh = new THREE.InstancedMesh(leafGeo, this.leafMat, leafCount);
    this.leafMesh.frustumCulled = false;
    this.leafData = [];

    for (let i = 0; i < leafCount; i++) {
      const isPetal = i % 3 === 0;
      this.leafData.push({
        x: (Math.random() - 0.5) * 30,
        y: (Math.random() - 0.5) * 20,
        z: -Math.random() * 16 + 2.5,
        scaleX: isPetal ? (0.85 + Math.random() * 0.55) : (0.55 + Math.random() * 0.4),
        scaleY: isPetal ? (0.65 + Math.random() * 0.4) : (0.95 + Math.random() * 0.65),
        fallSpeed: 0.28 + Math.random() * 0.36,
        glideX: 0.35 + Math.random() * 0.48,
        tumbleSpeedX: (Math.random() - 0.5) * 0.95,
        tumbleSpeedY: (Math.random() - 0.5) * 1.15,
        tumbleSpeedZ: (Math.random() - 0.5) * 0.75,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.forestGroup.add(this.leafMesh);

    this.forestGroup.visible = false;
    this.scene.add(this.forestGroup);
  }

  // 3D: Drifting Snowfall & Frost Motes
  _initSnowFX() {
    this.snowGroup = new THREE.Group();
    const count = 170;
    const flakeGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.snowMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowMesh = new THREE.InstancedMesh(flakeGeo, this.snowMat, count);
    this.snowMesh.frustumCulled = false;
    this.snowData = [];

    for (let i = 0; i < count; i++) {
      this.snowData.push({
        x: (Math.random() - 0.5) * 30,
        y: (Math.random() - 0.5) * 22,
        z: -Math.random() * 20 + 3.5,
        scale: 0.35 + Math.random() * 1.05,
        fallSpeed: 0.48 + Math.random() * 0.65,
        swayFreq: 0.4 + Math.random() * 0.65,
        swayAmp: 0.6 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.snowGroup.add(this.snowMesh);
    this.snowGroup.visible = false;
    this.scene.add(this.snowGroup);
  }

  // 3E: Luminous Diagonal Rain Shower (ultra-lightweight LineSegments)
  _initRainFX() {
    this.rainGroup = new THREE.Group();
    const count = 175;
    this.rainCount = count;
    this.rainData = [];

    const positions = new Float32Array(count * 2 * 3);
    const colors = new Float32Array(count * 2 * 3);

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 32;
      const y = (Math.random() - 0.5) * 22;
      const z = -Math.random() * 18 + 3.5;
      const speed = 7.5 + Math.random() * 5.5;
      const len = 0.85 + Math.random() * 1.15;
      this.rainData.push({ x, y, z, speed, len });

      const s6 = i * 6;
      positions[s6] = x;
      positions[s6 + 1] = y;
      positions[s6 + 2] = z;
      positions[s6 + 3] = x + len * 0.18;
      positions[s6 + 4] = y + len;
      positions[s6 + 5] = z;

      // Soft brighter droplet head, fading tail
      colors[s6] = 0.92;
      colors[s6 + 1] = 0.96;
      colors[s6 + 2] = 1.0;
      colors[s6 + 3] = 0.25;
      colors[s6 + 4] = 0.35;
      colors[s6 + 5] = 0.48;
    }

    this.rainPosAttr = new THREE.BufferAttribute(positions, 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', this.rainPosAttr);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.rainMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      color: 0xbfe7ff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.rainLines = new THREE.LineSegments(geo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainGroup.add(this.rainLines);
    this.rainGroup.visible = false;
    this.scene.add(this.rainGroup);
  }

  // 3F: Rising Fire Wisps & Swirling Glowing Embers
  _initEmberFX() {
    this.emberGroup = new THREE.Group();

    // 1. 110 Swirling glowing embers rising on warm thermal updrafts
    const emberCount = 110;
    const emberGeo = new THREE.OctahedronGeometry(0.095, 0);
    this.emberMat = new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.emberMesh = new THREE.InstancedMesh(emberGeo, this.emberMat, emberCount);
    this.emberMesh.frustumCulled = false;
    this.emberData = [];

    for (let i = 0; i < emberCount; i++) {
      this.emberData.push({
        x: (Math.random() - 0.5) * 28 - 1.0,
        y: -11 + Math.random() * 22,
        z: -Math.random() * 18 + 3,
        scale: 0.38 + Math.random() * 0.95,
        riseSpeed: 0.72 + Math.random() * 1.15,
        swirlRadius: 0.45 + Math.random() * 1.15,
        swirlFreq: 0.65 + Math.random() * 0.95,
        phase: Math.random() * Math.PI * 2,
      });
      this._tmpColor.copy(this._warmEmberA).lerp(this._warmEmberB, Math.random());
      this.emberMesh.setColorAt(i, this._tmpColor);
    }
    this.emberMesh.instanceColor.needsUpdate = true;
    this.emberGroup.add(this.emberMesh);

    // 2. 7 Gossamer curling flame/wisp ribbons rising lazily in the mist
    this.fireWisps = [];
    const wispGeo = new THREE.PlaneGeometry(1.15, 11.5, 4, 18);
    for (let i = 0; i < 7; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLOW_RIBBON_VERTEX_SHADER,
        fragmentShader: FLOW_RIBBON_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: i * 1.9 },
          uSwayAmp: { value: 0.95 },
          uSpeed: { value: 0.28 },
          uAnchorTop: { value: 0.0 },
          uVeinsFreq: { value: 12.0 },
          uColorA: { value: new THREE.Color('#ff6b6b') },
          uColorB: { value: new THREE.Color('#fde047') },
          uOpacity: { value: 0.0 },
        },
      });
      const wisp = new THREE.Mesh(wispGeo, mat);
      wisp.position.set(
        -9.5 + i * 2.9 + (Math.random() - 0.5) * 1.2,
        -2.5 + (i % 2) * 1.5,
        -9.0 - (i % 3) * 3.2
      );
      wisp.rotation.y = (Math.random() - 0.5) * 0.8;
      this.emberGroup.add(wisp);
      this.fireWisps.push({ mesh: wisp, mat });
    }

    this.emberGroup.visible = false;
    this.scene.add(this.emberGroup);
  }

  // ATMOS H: Slow Shooting Stars & Comets (sparse serene comets gliding lazily across open sky)
  _initCometFX() {
    this.cometGroup = new THREE.Group();
    const count = 14;

    const tailPositions = new Float32Array(count * 2 * 3);
    const tailColors = new Float32Array(count * 2 * 3);
    const tailGeo = new THREE.BufferGeometry();
    tailGeo.setAttribute('position', new THREE.BufferAttribute(tailPositions, 3));
    tailGeo.setAttribute('color', new THREE.BufferAttribute(tailColors, 3));
    this.cometTailPosAttr = tailGeo.attributes.position;
    this.cometTailColAttr = tailGeo.attributes.color;

    this.cometTailMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cometTails = new THREE.LineSegments(tailGeo, this.cometTailMat);
    this.cometTails.frustumCulled = false;
    this.cometGroup.add(this.cometTails);

    const headPositions = new Float32Array(count * 3);
    const headGeo = new THREE.BufferGeometry();
    headGeo.setAttribute('position', new THREE.BufferAttribute(headPositions, 3));
    this.cometHeadPosAttr = headGeo.attributes.position;

    this.cometHeadMat = new THREE.PointsMaterial({
      map: this.glowTex,
      color: 0xffffff,
      size: 0.62,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cometHeads = new THREE.Points(headGeo, this.cometHeadMat);
    this.cometHeads.frustumCulled = false;
    this.cometGroup.add(this.cometHeads);

    this.cometData = [];
    for (let i = 0; i < count; i++) {
      this.cometData.push(this._makeCometSpec(i, true));
    }

    this.cometGroup.visible = false;
    this.scene.add(this.cometGroup);
  }

  _makeCometSpec(idx, staggerInitial = false) {
    const dirSign = Math.random() > 0.25 ? 1 : -1;
    const startX = dirSign > 0 ? -16 - Math.random() * 8 : 14 + Math.random() * 8;
    const startY = 2.5 + Math.random() * 9.5;
    const startZ = -6.5 - Math.random() * 14;
    const vx = dirSign * (3.2 + Math.random() * 2.4);
    const vy = -(1.1 + Math.random() * 1.4);
    const vz = (Math.random() - 0.5) * 0.6;
    const duration = 3.8 + Math.random() * 2.6;
    const rest = 4.0 + Math.random() * 9.5;
    return {
      startX,
      startY,
      startZ,
      vx,
      vy,
      vz,
      tailLen: 2.2 + Math.random() * 2.4,
      duration,
      rest,
      age: staggerInitial ? -(Math.random() * (duration + rest) + idx * 0.45) : -rest,
    };
  }

  // ATMOS I: Drifting Mist & Cloud Wisps (18 layered translucent parallax fog banks)
  _initMistFX() {
    this.mistGroup = new THREE.Group();
    this.mistWisps = [];
    const geo = new THREE.PlaneGeometry(9.2, 4.6);

    for (let i = 0; i < 18; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: MIST_WISP_VERTEX_SHADER,
        fragmentShader: MIST_WISP_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uSeed: { value: i * 1.37 + Math.random() * 2.0 },
          uColorA: { value: new THREE.Color('#94a3b8') },
          uColorB: { value: new THREE.Color('#e2e8f0') },
          uOpacity: { value: 0 },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      const scale = 0.72 + Math.random() * 0.95;
      mesh.scale.set(scale * 1.35, scale * 0.75, 1);
      const x = (Math.random() - 0.5) * 32;
      const y = (Math.random() - 0.5) * 12.5;
      const z = -4.5 - Math.random() * 14.5;
      mesh.position.set(x, y, z);
      this.mistGroup.add(mesh);
      this.mistWisps.push({
        mesh,
        mat,
        x,
        baseY: y,
        z,
        speed: (0.16 + Math.random() * 0.28) * (i % 3 === 0 ? -1 : 1),
        bobAmp: 0.25 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.mistGroup.visible = false;
    this.scene.add(this.mistGroup);
  }

  // ATMOS J: Falling Golden Dust & Pollen (120 weightless warm sunlit motes drifting gently on air currents)
  _initPollenFX() {
    this.pollenGroup = new THREE.Group();
    const count = 120;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.pollenData = [];
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 28 - 1.0;
      const y = (Math.random() - 0.5) * 20;
      const z = -2.5 - Math.random() * 16;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      c.setHSL(0.11 + Math.random() * 0.05, 0.78, 0.72 + Math.random() * 0.22);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      this.pollenData.push({
        x,
        y,
        z,
        fallSpeed: 0.14 + Math.random() * 0.26,
        swayAmp: 0.35 + Math.random() * 0.75,
        swayFreq: 0.22 + Math.random() * 0.32,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.pollenPosAttr = geo.attributes.position;

    this.pollenMat = new THREE.PointsMaterial({
      map: this.glowTex,
      size: 0.24,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.pollenPoints = new THREE.Points(geo, this.pollenMat);
    this.pollenPoints.frustumCulled = false;
    this.pollenGroup.add(this.pollenPoints);

    this.pollenGroup.visible = false;
    this.scene.add(this.pollenGroup);
  }

  // ATMOS K: Faint Mathematical Glyph Stardust (42 whisper-soft translucent micro-glyphs in 1 InstancedMesh)
  _initGlyphDustFX() {
    this.glyphDustGroup = new THREE.Group();
    const count = 42;

    // Procedural 4x2 high-resolution CanvasTexture atlas of classic mathematical & scientific symbols
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 256);
    const glyphs = ['π', 'φ', '∞', 'Σ', 'Δ', 'Ω', '∫', '√'];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '300 84px Georgia, "Times New Roman", serif';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffffff';

    for (let i = 0; i < glyphs.length; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const cx = col * 128 + 64;
      const cy = row * 128 + 64;
      ctx.fillText(glyphs[i], cx, cy);
    }

    this.glyphAtlasTex = new THREE.CanvasTexture(canvas);
    this.glyphAtlasTex.colorSpace = THREE.SRGBColorSpace;
    this.glyphAtlasTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.glyphAtlasTex.needsUpdate = true;

    const geo = new THREE.PlaneGeometry(0.54, 0.54);
    const cellOffsets = new Float32Array(count * 2);
    const seeds = new Float32Array(count);
    this.glyphDustData = [];

    for (let i = 0; i < count; i++) {
      const glyphIdx = i % glyphs.length;
      const col = glyphIdx % 4;
      const row = Math.floor(glyphIdx / 4);
      cellOffsets[i * 2] = col * 0.25;
      // Canvas row 0 is top -> flipY=true maps top to v=0.5..1.0
      cellOffsets[i * 2 + 1] = row === 0 ? 0.5 : 0.0;
      seeds[i] = Math.random();

      this.glyphDustData.push({
        x: (Math.random() - 0.5) * 26 - 1.0,
        y: (Math.random() - 0.5) * 18,
        z: -4.0 - Math.random() * 14.5,
        driftSpeed: 0.10 + Math.random() * 0.18,
        swayAmp: 0.35 + Math.random() * 0.55,
        scale: 0.55 + Math.random() * 0.82,
        tiltSpeed: (Math.random() - 0.5) * 0.16,
        phase: Math.random() * Math.PI * 2,
      });
    }

    geo.setAttribute('aCellOffset', new THREE.InstancedBufferAttribute(cellOffsets, 2));
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));

    this.glyphDustMat = new THREE.ShaderMaterial({
      vertexShader: GLYPH_DUST_VERTEX_SHADER,
      fragmentShader: GLYPH_DUST_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uAtlas: { value: this.glyphAtlasTex },
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#fef08a') },
        uColorB: { value: new THREE.Color('#bae6fd') },
        uOpacity: { value: 0 },
      },
    });

    this.glyphDustMesh = new THREE.InstancedMesh(geo, this.glyphDustMat, count);
    this.glyphDustMesh.frustumCulled = false;
    this.glyphDustGroup.add(this.glyphDustMesh);

    this.glyphDustGroup.visible = false;
    this.scene.add(this.glyphDustGroup);
  }

  // ATMOS L: Drifting Gold-Leaf Flecks (56 fluttering torn metallic gold-foil flakes in 1 InstancedMesh)
  _initGoldLeafFX() {
    this.goldLeafGroup = new THREE.Group();
    const count = 56;

    // Procedural torn-edge hammered gold-leaf foil texture
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);

    // Organic irregular torn gold-foil silhouette
    ctx.save();
    ctx.beginPath();
    const pts = 11;
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const r = 34 + Math.sin(i * 2.7 + 0.6) * 14 + Math.cos(i * 4.1) * 8;
      const px = 64 + Math.cos(a) * r;
      const py = 64 + Math.sin(a) * r * 0.84;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(18, 18, 110, 110);
    grad.addColorStop(0.0, '#fff7cc');
    grad.addColorStop(0.32, '#facc15');
    grad.addColorStop(0.68, '#eab308');
    grad.addColorStop(1.0, '#fef08a');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(253, 224, 71, 0.55)';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.clip();

    // Subtle hammered metallic leaf creases
    ctx.shadowBlur = 0;
    for (let k = 0; k < 28; k++) {
      const rx = 20 + Math.random() * 88;
      const ry = 20 + Math.random() * 88;
      ctx.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.24)' : 'rgba(161,98,7,0.22)';
      ctx.fillRect(rx, ry, 8 + Math.random() * 14, 3 + Math.random() * 5);
    }
    ctx.restore();

    const goldLeafTex = new THREE.CanvasTexture(canvas);
    goldLeafTex.colorSpace = THREE.SRGBColorSpace;
    goldLeafTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    goldLeafTex.needsUpdate = true;
    this._ownedTextures.push(goldLeafTex);

    const geo = new THREE.PlaneGeometry(0.36, 0.36);
    this.goldLeafMat = new THREE.MeshStandardMaterial({
      map: goldLeafTex,
      color: 0xfde047,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.82,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.goldLeafMesh = new THREE.InstancedMesh(geo, this.goldLeafMat, count);
    this.goldLeafMesh.frustumCulled = false;

    this.goldLeafData = [];
    for (let i = 0; i < count; i++) {
      this.goldLeafData.push({
        x: (Math.random() - 0.5) * 28,
        y: (Math.random() - 0.5) * 19,
        z: -3.2 - Math.random() * 14.5,
        fallSpeed: 0.14 + Math.random() * 0.24,
        driftX: (Math.random() < 0.5 ? 1 : -1) * (0.08 + Math.random() * 0.16),
        swayAmp: 0.35 + Math.random() * 0.72,
        swayFreq: 0.24 + Math.random() * 0.34,
        flutterX: (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.65),
        flutterY: (Math.random() < 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.55),
        flutterZ: (Math.random() < 0.5 ? 1 : -1) * (0.20 + Math.random() * 0.35),
        scale: 0.42 + Math.random() * 0.92,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.goldLeafGroup.add(this.goldLeafMesh);
    this.goldLeafGroup.visible = false;
    this.scene.add(this.goldLeafGroup);
  }

  // ATMOS M: Top-Down Pond Water Droplets & Ripples (full-stage calm pond surface with mixed concentric ripples & splashes)
  _initPondRipples() {
    const geo = new THREE.PlaneGeometry(2, 2);
    this.pondRippleMat = new THREE.ShaderMaterial({
      vertexShader: POND_RIPPLE_VERTEX_SHADER,
      fragmentShader: POND_RIPPLE_FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(window.innerWidth, Math.max(window.innerHeight, 1)) },
        uColorA: { value: new THREE.Color(0x93c5fd) },
        uColorB: { value: new THREE.Color(0xfef9c3) },
        uOpacity: { value: 0.0 },
      },
    });
    this.pondRippleMesh = new THREE.Mesh(geo, this.pondRippleMat);
    this.pondRippleMesh.frustumCulled = false;
    this.pondRippleMesh.renderOrder = -40;
    this.pondRippleMesh.visible = false;
    this.scene.add(this.pondRippleMesh);
  }

  // Shared Procedural 2048x1024 Equirectangular Real-World Cartography Texture
  // Encodes: R = crisp continent coastlines, G = country borders + lat/lon graticules, B = translucent landmass fill
  _getEarthCartographyTexture() {
    if (this._earthMapTex) return this._earthMapTex;

    const W = 2048;
    const H = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    const toXY = (lon, lat) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H];

    // 1. Delicate equirectangular latitude/longitude wireframe graticules (G channel)
    ctx.save();
    for (let lon = -180; lon <= 180; lon += 15) {
      const [x] = toXY(lon, 0);
      const isMajor = lon % 45 === 0;
      ctx.strokeStyle = isMajor ? 'rgba(0, 145, 0, 0.65)' : 'rgba(0, 95, 0, 0.36)';
      ctx.lineWidth = isMajor ? 1.4 : 0.9;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let lat = -75; lat <= 75; lat += 15) {
      const [, y] = toXY(0, lat);
      const isEq = lat === 0;
      ctx.strokeStyle = isEq ? 'rgba(0, 210, 0, 0.85)' : 'rgba(0, 105, 0, 0.42)';
      ctx.lineWidth = isEq ? 2.0 : 1.0;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    // Subtle dashed Tropics of Cancer & Capricorn (±23.5°)
    ctx.setLineDash([8, 10]);
    ctx.strokeStyle = 'rgba(0, 150, 0, 0.45)';
    ctx.lineWidth = 1.1;
    for (const trop of [23.5, -23.5]) {
      const [, ty] = toXY(0, trop);
      ctx.beginPath();
      ctx.moveTo(0, ty);
      ctx.lineTo(W, ty);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // 2. Recognizable Real-World Continents & Major Islands ([lon, lat] polygons)
    const landmasses = [
      // North & Central America
      [
        [-166, 65], [-161, 70], [-141, 70], [-125, 70], [-110, 68], [-94, 69], [-83, 63],
        [-78, 53], [-75, 62], [-64, 60], [-55, 52], [-60, 46], [-67, 45], [-70, 42], [-75, 38],
        [-76, 35], [-81, 31], [-80, 25], [-82, 26], [-84, 30], [-90, 29], [-97, 26], [-96, 19],
        [-90, 21], [-87, 21], [-88, 16], [-83, 15], [-83, 10], [-78, 8], [-82, 8], [-86, 11],
        [-92, 15], [-104, 19], [-109, 25], [-114, 31], [-110, 23], [-112, 24], [-117, 32],
        [-121, 35], [-124, 41], [-124, 48], [-131, 55], [-138, 59], [-148, 60], [-156, 56],
        [-162, 55], [-166, 60],
      ],
      // Greenland
      [
        [-52, 60], [-42, 60], [-36, 66], [-22, 70], [-18, 77], [-25, 82], [-44, 83],
        [-62, 81], [-72, 77], [-58, 72], [-53, 66],
      ],
      // Cuba & Caribbean
      [[-85, 22], [-80, 23], [-74, 20], [-77, 20], [-82, 22]],
      // South America
      [
        [-78, 9], [-72, 12], [-62, 10], [-52, 5], [-49, 0], [-41, -3], [-35, -6], [-35, -10],
        [-39, -15], [-41, -22], [-48, -26], [-53, -34], [-58, -38], [-64, -42], [-66, -48],
        [-68, -54], [-73, -54], [-75, -46], [-72, -36], [-71, -24], [-70, -18], [-77, -12],
        [-81, -5], [-80, 1], [-78, 5],
      ],
      // Europe (Mainland + Iberia + Italy + Greece + Scandinavia)
      [
        [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 57], [12, 56], [11, 58],
        [5, 61], [10, 64], [18, 69], [28, 71], [32, 69], [29, 66], [22, 65], [20, 60], [28, 60],
        [24, 57], [19, 54], [14, 54], [24, 59], [30, 60], [42, 66], [60, 68], [60, 50], [48, 46],
        [40, 45], [34, 45], [30, 46], [28, 42], [24, 40], [23, 37], [20, 39], [16, 43], [13, 45],
        [16, 40], [18, 40], [15, 38], [12, 42], [9, 44], [5, 43], [3, 42], [0, 39], [-5, 36],
      ],
      // United Kingdom & Ireland
      [[-5, 50], [1, 51], [1, 53], [-2, 56], [-3, 58], [-6, 58], [-5, 54], [-4, 52]],
      [[-10, 52], [-6, 52], [-6, 55], [-9, 55]],
      // Iceland
      [[-24, 64], [-15, 64], [-14, 66], [-22, 66]],
      // Africa
      [
        [-17, 15], [-16, 21], [-10, 31], [-6, 36], [3, 37], [11, 37], [11, 33], [20, 32],
        [25, 32], [32, 31], [35, 25], [40, 16], [43, 12], [51, 11], [49, 4], [41, -2],
        [40, -11], [35, -20], [32, -26], [28, -33], [20, -35], [18, -34], [15, -26],
        [12, -16], [12, -6], [9, 4], [2, 6], [-8, 5], [-14, 9], [-17, 12],
      ],
      // Madagascar
      [[44, -25], [47, -25], [50, -15], [49, -12], [44, -18]],
      // Asia (Arabia, India, SE Asia, China, Siberia, Kamchatka, Korea)
      [
        [27, 40], [36, 42], [42, 42], [48, 40], [54, 42], [60, 50], [60, 68], [72, 72],
        [88, 74], [105, 77], [128, 72], [148, 71], [168, 69], [178, 66], [170, 60], [162, 55],
        [156, 51], [154, 58], [142, 59], [140, 52], [135, 44], [129, 40], [129, 35], [126, 35],
        [126, 39], [122, 40], [122, 36], [120, 31], [122, 27], [115, 22], [109, 21], [109, 12],
        [104, 10], [100, 13], [103, 2], [100, 5], [98, 16], [92, 22], [88, 22], [80, 14],
        [77, 8], [73, 18], [68, 24], [61, 25], [56, 27], [51, 26], [56, 22], [59, 21],
        [52, 16], [44, 13], [39, 22], [35, 29], [35, 36], [30, 37],
      ],
      // Japan
      [[130, 31], [132, 34], [136, 34], [140, 36], [142, 41], [145, 44], [141, 45], [139, 39], [135, 36], [130, 34]],
      // Indonesia / Maritime SE Asia (Sumatra, Java, Borneo, New Guinea, Philippines)
      [[96, 5], [105, -5], [103, -6], [95, 2]],
      [[106, -6], [115, -8], [114, -9], [106, -7]],
      [[109, 1], [116, 6], [118, 1], [116, -3], [111, -3]],
      [[120, 18], [123, 15], [126, 7], [122, 7], [120, 13]],
      [[132, -1], [141, -3], [150, -10], [144, -9], [136, -5]],
      // Australia & Tasmania
      [
        [114, -22], [122, -18], [130, -12], [136, -12], [137, -15], [142, -11], [146, -18],
        [153, -26], [151, -34], [147, -38], [140, -38], [135, -34], [129, -32], [115, -34],
        [113, -27],
      ],
      [[145, -41], [148, -41], [147, -43], [145, -43]],
      // New Zealand
      [[173, -35], [178, -38], [175, -41], [172, -40]],
      [[167, -46], [171, -43], [174, -41], [171, -46]],
      // Antarctica
      [
        [-180, -72], [-150, -76], [-110, -73], [-75, -70], [-60, -64], [-55, -67], [-30, -72],
        [0, -70], [40, -68], [80, -68], [120, -67], [155, -70], [175, -75], [180, -72],
        [180, -88], [-180, -88],
      ],
    ];

    // Paint subtle translucent landmass interior fill (B channel)
    ctx.save();
    ctx.fillStyle = 'rgb(0, 0, 215)';
    for (let p = 0; p < landmasses.length; p++) {
      const poly = landmasses[p];
      ctx.beginPath();
      for (let k = 0; k < poly.length; k++) {
        const [x, y] = toXY(poly[k][0], poly[k][1]);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Paint major internal country / regional wireframe borders (G channel, clipped cleanly inside landmasses)
    const countryBorders = [
      // US / Canada & US / Mexico
      [[-124, 49], [-95, 49], [-83, 45], [-74, 45], [-67, 45]],
      [[-117, 32], [-108, 31], [-104, 29], [-97, 26]],
      // Alaska border
      [[-141, 70], [-141, 60]],
      // South America major borders (Brazil, Argentina, Chile, Peru, Colombia)
      [[-70, -18], [-68, -24], [-71, -36], [-72, -52]],
      [[-60, 4], [-70, 2], [-73, -4], [-70, -10], [-60, -16], [-58, -22], [-54, -27], [-53, -34]],
      [[-58, -22], [-66, -22], [-68, -32], [-58, -36]],
      // Europe regional borders (Iberia, France, Germany, Poland, Ukraine, Scandinavia)
      [[-2, 43], [3, 42]],
      [[2, 51], [6, 49], [7, 46], [5, 43]],
      [[8, 54], [14, 54], [15, 49], [10, 47], [7, 48]],
      [[14, 54], [23, 54], [24, 49], [17, 49]],
      [[24, 54], [36, 52], [40, 47], [30, 46]],
      [[11, 59], [14, 64], [20, 68]],
      [[21, 60], [25, 65], [28, 69]],
      // Africa major borders (Sahara, West, East, Central, Southern)
      [[-16, 21], [-6, 25], [10, 24], [25, 22], [35, 22]],
      [[-12, 12], [2, 14], [14, 13], [24, 15], [36, 15], [42, 12]],
      [[10, 2], [20, 3], [30, 2], [40, -1]],
      [[12, -16], [24, -18], [32, -18], [35, -20]],
      [[16, -28], [22, -26], [30, -25]],
      // Asia major borders (Russia/Kazakhstan/Mongolia/China, India, Middle East, SE Asia)
      [[48, 48], [62, 53], [80, 51], [95, 50], [116, 49], [134, 48]],
      [[52, 42], [68, 41], [80, 42], [90, 44], [105, 42], [120, 46]],
      [[70, 35], [78, 34], [88, 28], [97, 28], [100, 22], [108, 22]],
      [[61, 25], [66, 30], [72, 34]],
      [[36, 37], [44, 37], [48, 30], [54, 27]],
      [[38, 32], [45, 29], [52, 23], [56, 22]],
      // Australia state boundaries
      [[129, -15], [129, -32]],
      [[138, -17], [138, -26], [141, -26], [141, -38]],
      [[129, -26], [153, -26]],
      [[141, -34], [150, -37]],
    ];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(0, 175, 0, 0.72)';
    ctx.lineWidth = 1.45;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (let b = 0; b < countryBorders.length; b++) {
      const line = countryBorders[b];
      ctx.beginPath();
      for (let k = 0; k < line.length; k++) {
        const [x, y] = toXY(line[k][0], line[k][1]);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // 3. Razor-Crisp Glowing Wireframe Coastlines (R channel — soft outer aura + crisp bright core line)
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass === 0 ? 'rgba(180, 0, 0, 0.42)' : 'rgba(255, 0, 0, 0.98)';
      ctx.lineWidth = pass === 0 ? 5.2 : 2.1;
      for (let p = 0; p < landmasses.length; p++) {
        const poly = landmasses[p];
        ctx.beginPath();
        for (let k = 0; k < poly.length; k++) {
          const [x, y] = toXY(poly[k][0], poly[k][1]);
          if (k === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
    this._ownedTextures.push(tex);
    this._earthMapTex = tex;
    return tex;
  }

  // Helper: Build crisp 3D vector wireframe meridian/parallel sphere cage
  _buildGlobeWireframeCage(radius, lonStepDeg, latStepDeg, segs = 72) {
    const pts = [];
    const DEG = Math.PI / 180;
    // Parallels (latitude rings)
    for (let lat = -90 + latStepDeg; lat <= 90 - latStepDeg; lat += latStepDeg) {
      const theta = (90 - lat) * DEG;
      const rLat = radius * Math.sin(theta);
      const y = radius * Math.cos(theta);
      for (let s = 0; s < segs; s++) {
        const a0 = (s / segs) * Math.PI * 2;
        const a1 = ((s + 1) / segs) * Math.PI * 2;
        pts.push(
          -rLat * Math.cos(a0), y, rLat * Math.sin(a0),
          -rLat * Math.cos(a1), y, rLat * Math.sin(a1)
        );
      }
    }
    // Meridians (longitude great-circle arcs)
    for (let lon = 0; lon < 180; lon += lonStepDeg) {
      const phi = lon * DEG;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      for (let s = 0; s < segs; s++) {
        const t0 = (s / segs) * Math.PI * 2;
        const t1 = ((s + 1) / segs) * Math.PI * 2;
        pts.push(
          -radius * cosP * Math.sin(t0), radius * Math.cos(t0), radius * sinP * Math.sin(t0),
          -radius * cosP * Math.sin(t1), radius * Math.cos(t1), radius * sinP * Math.sin(t1)
        );
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return geo;
  }

  // ATMOS N: Ultra-Faint Giant Background Cartographic Globe (deep whispering architectural blueprint behind Layer 3)
  _initGlobeGridFX() {
    this.globeGridGroup = new THREE.Group();
    this.globeGridTilt = new THREE.Group();
    this.globeGridTilt.rotation.z = -23.5 * (Math.PI / 180); // Earth's authentic 23.5° axial tilt
    this.globeGridGroup.add(this.globeGridTilt);

    const earthTex = this._getEarthCartographyTexture();
    const R = 12.6;

    this.globeGridMat = new THREE.ShaderMaterial({
      vertexShader: WIREFRAME_EARTH_VERTEX_SHADER,
      fragmentShader: WIREFRAME_EARTH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uEarthTex: { value: earthTex },
        uTime: { value: 0 },
        uColorLine: { value: new THREE.Color('#7dd3fc') },
        uColorFill: { value: new THREE.Color('#1e3a5f') },
        uColorRim: { value: new THREE.Color('#bae6fd') },
        uBackFade: { value: 0.28 },
        uOpacity: { value: 0.0 },
      },
    });
    this.globeGridSphere = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 40), this.globeGridMat);
    this.globeGridTilt.add(this.globeGridSphere);

    this.globeGridCageMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#7dd3fc'),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cageGeo = this._buildGlobeWireframeCage(R * 1.003, 30, 30, 64);
    this.globeGridCage = new THREE.LineSegments(cageGeo, this.globeGridCageMat);
    this.globeGridTilt.add(this.globeGridCage);

    // Subtle inclined ecliptic/armillary halo ring
    this.globeGridRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#e0f2fe'),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.globeGridRing = new THREE.Mesh(new THREE.TorusGeometry(R * 1.12, 0.022, 8, 128), this.globeGridRingMat);
    this.globeGridRing.rotation.x = Math.PI * 0.5;
    this.globeGridTilt.add(this.globeGridRing);

    this.globeGridGroup.position.set(-1.6, 0.25, -20.5);
    this.globeGridGroup.visible = false;
    this.scene.add(this.globeGridGroup);
  }

  // ATMOS O: Glyph Cascade — Subtle Palette-Harmonic "Charcuterie" Falling Symbol Rain
  // 64 handcrafted vector-drawn symbols across 4 families (Celestial & Alchemical, Music & Harmonics,
  // Ancient Runes & Sacred Sigils, Minimal Constellations & Gimme Elements) falling gently in 2 depth planes
  // with fixed-grid luminous wave reveal inside a single GPU InstancedMesh (1 draw call, zero CPU churn).
  _initGlyphCascadeFX() {
    this.glyphCascadeGroup = new THREE.Group();

    // Build crisp 1024x1024 (8x8 grid, 128px cells) vector CanvasTexture atlas
    // Pure Canvas 2D path drawing guarantees zero tofu boxes or emoji fallbacks on any Smart TV OS
    const atlasSize = 1024;
    const cellPx = 128;
    const canvas = document.createElement('canvas');
    canvas.width = atlasSize;
    canvas.height = atlasSize;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, atlasSize, atlasSize);

    const drawCell = (idx, drawFn) => {
      const col = idx % 8;
      const row = Math.floor(idx / 8);
      const cx = col * cellPx + cellPx * 0.5;
      const cy = row * cellPx + cellPx * 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.72)';
      ctx.shadowBlur = 9;
      drawFn(ctx);
      ctx.restore();
    };

    const dot = (c, x, y, r = 3.2) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    };
    const line = (c, x1, y1, x2, y2) => {
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    };
    const ring = (c, x, y, r) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
    };

    // ---- FAMILY 0 (0..15): CELESTIAL & ALCHEMICAL ----
    // 0: Crescent Moon
    drawCell(0, (c) => {
      c.beginPath();
      c.arc(2, 0, 26, 0.65, Math.PI * 2 - 0.65);
      c.arc(12, 0, 21, Math.PI * 2 - 0.85, 0.85, true);
      c.closePath();
      c.stroke();
    });
    // 1: Solar Disc (☉)
    drawCell(1, (c) => {
      ring(c, 0, 0, 25);
      dot(c, 0, 0, 4.5);
    });
    // 2: Four-Point Star (✦)
    drawCell(2, (c) => {
      c.beginPath();
      c.moveTo(0, -30);
      c.quadraticCurveTo(3, -3, 30, 0);
      c.quadraticCurveTo(3, 3, 0, 30);
      c.quadraticCurveTo(-3, 3, -30, 0);
      c.quadraticCurveTo(-3, -3, 0, -30);
      c.closePath();
      c.stroke();
    });
    // 3: Eight-Ray Compass Star
    drawCell(3, (c) => {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 28 : 16;
        line(c, 0, 0, Math.cos(a) * r, Math.sin(a) * r);
      }
      dot(c, 0, 0, 3.6);
    });
    // 4: Saturn Ringed Planet
    drawCell(4, (c) => {
      ring(c, 0, 0, 15);
      c.beginPath();
      c.ellipse(0, 0, 32, 10, -0.35, 0, Math.PI * 2);
      c.stroke();
    });
    // 5: Mercury Alchemical Sigil
    drawCell(5, (c) => {
      ring(c, 0, -2, 13);
      c.beginPath();
      c.arc(0, -23, 10, 0.2 * Math.PI, 0.8 * Math.PI);
      c.stroke();
      line(c, 0, 11, 0, 30);
      line(c, -10, 21, 10, 21);
    });
    // 6: Venus / Lunar Mirror
    drawCell(6, (c) => {
      ring(c, 0, -10, 15);
      line(c, 0, 5, 0, 29);
      line(c, -11, 18, 11, 18);
    });
    // 7: Ascending Orbital Node (☊)
    drawCell(7, (c) => {
      c.beginPath();
      c.arc(0, 2, 18, Math.PI * 0.85, Math.PI * 2.15);
      c.stroke();
      ring(c, -17, 17, 6);
      ring(c, 17, 17, 6);
    });
    // 8: Alchemical Fire (△)
    drawCell(8, (c) => {
      c.beginPath();
      c.moveTo(0, -26);
      c.lineTo(25, 22);
      c.lineTo(-25, 22);
      c.closePath();
      c.stroke();
    });
    // 9: Alchemical Water (▽)
    drawCell(9, (c) => {
      c.beginPath();
      c.moveTo(0, 26);
      c.lineTo(25, -22);
      c.lineTo(-25, -22);
      c.closePath();
      c.stroke();
    });
    // 10: Alchemical Air (△ + crossbar)
    drawCell(10, (c) => {
      c.beginPath();
      c.moveTo(0, -26);
      c.lineTo(25, 22);
      c.lineTo(-25, 22);
      c.closePath();
      c.stroke();
      line(c, -21, -2, 21, -2);
    });
    // 11: Alchemical Earth (▽ + crossbar)
    drawCell(11, (c) => {
      c.beginPath();
      c.moveTo(0, 26);
      c.lineTo(25, -22);
      c.lineTo(-25, -22);
      c.closePath();
      c.stroke();
      line(c, -21, 3, 21, 3);
    });
    // 12: Solar Eclipse Ring
    drawCell(12, (c) => {
      ring(c, 0, 0, 22);
      c.beginPath();
      c.arc(6, -5, 19, -Math.PI * 0.6, Math.PI * 0.25);
      c.stroke();
      dot(c, 19, -14, 3.8);
    });
    // 13: Comet Arc
    drawCell(13, (c) => {
      dot(c, -14, -14, 5.2);
      c.beginPath();
      c.moveTo(-10, -10);
      c.quadraticCurveTo(8, 2, 26, 24);
      c.moveTo(-14, -6);
      c.quadraticCurveTo(0, 10, 16, 26);
      c.stroke();
    });
    // 14: Armillary Sphere
    drawCell(14, (c) => {
      ring(c, 0, 0, 24);
      c.beginPath();
      c.ellipse(0, 0, 24, 9, 0.35, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, 9, 24, 0.35, 0, Math.PI * 2);
      c.stroke();
    });
    // 15: Galactic Double Spiral
    drawCell(15, (c) => {
      for (let arm = 0; arm < 2; arm++) {
        c.beginPath();
        for (let s = 0; s <= 24; s++) {
          const ang = (s / 24) * Math.PI * 2.1 + arm * Math.PI;
          const rad = 3 + (s / 24) * 23;
          const x = Math.cos(ang) * rad;
          const y = Math.sin(ang) * rad;
          if (s === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();
      }
    });

    // ---- FAMILY 1 (16..31): MUSIC & HARMONICS ----
    // 16: Eighth Note (♪)
    drawCell(16, (c) => {
      c.beginPath();
      c.ellipse(-6, 17, 10, 7, -0.35, 0, Math.PI * 2);
      c.stroke();
      line(c, 3, 15, 3, -24);
      c.beginPath();
      c.moveTo(3, -24);
      c.quadraticCurveTo(22, -16, 17, 1);
      c.stroke();
    });
    // 17: Beamed Double Eighth Notes (♫)
    drawCell(17, (c) => {
      c.beginPath();
      c.ellipse(-16, 18, 8.5, 6, -0.35, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.ellipse(12, 13, 8.5, 6, -0.35, 0, Math.PI * 2);
      c.stroke();
      line(c, -8, 16, -8, -19);
      line(c, 20, 11, 20, -24);
      line(c, -8, -19, 20, -24);
      line(c, -8, -12, 20, -17);
    });
    // 18: Half Note with Grace Halo
    drawCell(18, (c) => {
      c.beginPath();
      c.ellipse(-4, 16, 10, 7, -0.35, 0, Math.PI * 2);
      c.stroke();
      line(c, 5, 14, 5, -24);
      c.beginPath();
      c.arc(5, -24, 7, Math.PI, Math.PI * 2);
      c.stroke();
    });
    // 19: Treble-Inspired Harmonic Clef
    drawCell(19, (c) => {
      c.beginPath();
      c.moveTo(4, -28);
      c.bezierCurveTo(18, -22, 16, -4, 0, 2);
      c.bezierCurveTo(-18, 8, -16, 26, 2, 26);
      c.bezierCurveTo(16, 26, 17, 8, 2, 7);
      c.bezierCurveTo(-7, 7, -7, 16, 0, 18);
      c.stroke();
      line(c, 2, -29, -4, 30);
    });
    // 20: Sharp (♯)
    drawCell(20, (c) => {
      line(c, -8, -26, -8, 26);
      line(c, 8, -26, 8, 26);
      line(c, -20, -7, 20, -13);
      line(c, -20, 13, 20, 7);
    });
    // 21: Flat (♭)
    drawCell(21, (c) => {
      line(c, -8, -28, -8, 24);
      c.beginPath();
      c.moveTo(-8, 2);
      c.bezierCurveTo(16, -8, 18, 14, -8, 24);
      c.stroke();
    });
    // 22: Natural Sign (♮)
    drawCell(22, (c) => {
      line(c, -9, -28, -9, 12);
      line(c, 9, -12, 9, 28);
      line(c, -9, -7, 9, -12);
      line(c, -9, 12, 9, 7);
    });
    // 23: Infinity / Lemniscate (∞)
    drawCell(23, (c) => {
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const denom = 1 + Math.sin(a) * Math.sin(a);
        const x = (28 * Math.cos(a)) / denom;
        const y = (24 * Math.sin(a) * Math.cos(a)) / denom;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.stroke();
    });
    // 24: Golden Ratio Phi (φ)
    drawCell(24, (c) => {
      c.beginPath();
      c.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
      c.stroke();
      line(c, 0, -28, 0, 28);
    });
    // 25: Pi (π)
    drawCell(25, (c) => {
      c.beginPath();
      c.moveTo(-24, -14);
      c.quadraticCurveTo(0, -20, 24, -15);
      c.stroke();
      c.beginPath();
      c.moveTo(-10, -16);
      c.quadraticCurveTo(-11, 10, -16, 22);
      c.moveTo(10, -16);
      c.quadraticCurveTo(10, 12, 16, 22);
      c.stroke();
    });
    // 26: Sigma (Σ)
    drawCell(26, (c) => {
      c.beginPath();
      c.moveTo(20, -22);
      c.lineTo(-18, -22);
      c.lineTo(4, 0);
      c.lineTo(-18, 22);
      c.lineTo(20, 22);
      c.stroke();
    });
    // 27: Omega (Ω)
    drawCell(27, (c) => {
      c.beginPath();
      c.arc(0, -3, 20, Math.PI * 0.72, Math.PI * 2.28);
      c.stroke();
      line(c, -24, 21, -11, 21);
      line(c, 11, 21, 24, 21);
      line(c, -11, 13, -11, 21);
      line(c, 11, 13, 11, 21);
    });
    // 28: Integral Curve (∫)
    drawCell(28, (c) => {
      c.beginPath();
      c.moveTo(11, -24);
      c.bezierCurveTo(2, -31, -2, -16, 0, 0);
      c.bezierCurveTo(2, 16, -2, 31, -11, 24);
      c.stroke();
    });
    // 29: Harmonic Sine Wave
    drawCell(29, (c) => {
      c.beginPath();
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        const x = (u - 0.5) * 56;
        const y = Math.sin(u * Math.PI * 2) * 16;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    });
    // 30: Acoustic Tuning Fork
    drawCell(30, (c) => {
      c.beginPath();
      c.moveTo(-12, -26);
      c.lineTo(-12, -2);
      c.arc(0, -2, 12, Math.PI, 0, true);
      c.lineTo(12, -26);
      c.stroke();
      line(c, 0, 10, 0, 28);
      dot(c, 0, 28, 3.2);
    });
    // 31: Fermata Pause Arc
    drawCell(31, (c) => {
      c.beginPath();
      c.arc(0, 12, 24, Math.PI * 1.08, Math.PI * 1.92);
      c.stroke();
      dot(c, 0, 10, 5.2);
    });

    // ---- FAMILY 2 (32..47): ANCIENT RUNES & SACRED GEOMETRIC SIGILS ----
    // 32: Fehu Rune
    drawCell(32, (c) => {
      line(c, -8, -28, -8, 28);
      line(c, -8, -2, 16, -24);
      line(c, -8, 12, 14, -8);
    });
    // 33: Ansuz Rune
    drawCell(33, (c) => {
      line(c, -8, -28, -8, 28);
      line(c, -8, -24, 16, -8);
      line(c, -8, -6, 16, 10);
    });
    // 34: Raido Rune
    drawCell(34, (c) => {
      line(c, -10, -28, -10, 28);
      c.beginPath();
      c.moveTo(-10, -26);
      c.lineTo(14, -10);
      c.lineTo(-10, 4);
      c.lineTo(16, 26);
      c.stroke();
    });
    // 35: Algiz Rune
    drawCell(35, (c) => {
      line(c, 0, -28, 0, 28);
      line(c, 0, -4, -19, -24);
      line(c, 0, -4, 19, -24);
    });
    // 36: Othala Rune
    drawCell(36, (c) => {
      c.beginPath();
      c.moveTo(-16, 26);
      c.lineTo(18, -8);
      c.lineTo(0, -26);
      c.lineTo(-18, -8);
      c.lineTo(16, 26);
      c.stroke();
    });
    // 37: Sowilo Rune
    drawCell(37, (c) => {
      c.beginPath();
      c.moveTo(14, -26);
      c.lineTo(-14, 0);
      c.lineTo(14, 2);
      c.lineTo(-14, 26);
      c.stroke();
    });
    // 38: Berkano Rune
    drawCell(38, (c) => {
      line(c, -10, -28, -10, 28);
      c.beginPath();
      c.moveTo(-10, -26);
      c.lineTo(14, -13);
      c.lineTo(-10, 0);
      c.lineTo(14, 13);
      c.lineTo(-10, 26);
      c.stroke();
    });
    // 39: Tiwaz Rune
    drawCell(39, (c) => {
      line(c, 0, -26, 0, 28);
      line(c, -18, -8, 0, -26);
      line(c, 18, -8, 0, -26);
    });
    // 40: Dagaz Rune
    drawCell(40, (c) => {
      c.beginPath();
      c.moveTo(-22, -20);
      c.lineTo(-22, 20);
      c.lineTo(22, -20);
      c.lineTo(22, 20);
      c.closePath();
      c.stroke();
    });
    // 41: Gebo Rune
    drawCell(41, (c) => {
      line(c, -19, -24, 19, 24);
      line(c, 19, -24, -19, 24);
    });
    // 42: Inguz Rune
    drawCell(42, (c) => {
      c.beginPath();
      c.moveTo(0, -26);
      c.lineTo(19, 0);
      c.lineTo(0, 26);
      c.lineTo(-19, 0);
      c.closePath();
      c.stroke();
      dot(c, 0, 0, 3.2);
    });
    // 43: Laguz Rune
    drawCell(43, (c) => {
      line(c, -6, -28, -6, 28);
      line(c, -6, -26, 16, -6);
    });
    // 44: Vesica Piscis
    drawCell(44, (c) => {
      ring(c, -10, 0, 18);
      ring(c, 10, 0, 18);
    });
    // 45: Sacred Hexagram
    drawCell(45, (c) => {
      c.beginPath();
      c.moveTo(0, -25);
      c.lineTo(22, 13);
      c.lineTo(-22, 13);
      c.closePath();
      c.stroke();
      c.beginPath();
      c.moveTo(0, 25);
      c.lineTo(22, -13);
      c.lineTo(-22, -13);
      c.closePath();
      c.stroke();
    });
    // 46: Diamond-in-Circle Seal
    drawCell(46, (c) => {
      ring(c, 0, 0, 24);
      c.beginPath();
      c.moveTo(0, -24);
      c.lineTo(24, 0);
      c.lineTo(0, 24);
      c.lineTo(-24, 0);
      c.closePath();
      c.stroke();
    });
    // 47: Triquetra Knot
    drawCell(47, (c) => {
      for (let i = 0; i < 3; i++) {
        c.save();
        c.rotate((i * Math.PI * 2) / 3);
        c.beginPath();
        c.moveTo(0, -26);
        c.quadraticCurveTo(18, -2, 0, 14);
        c.quadraticCurveTo(-18, -2, 0, -26);
        c.stroke();
        c.restore();
      }
    });

    // ---- FAMILY 3 (48..63): MINIMAL CONSTELLATIONS, DOTS, DASHES & GIMME ELEMENTS ----
    // 48: 3-Star Constellation Arc
    drawCell(48, (c) => {
      line(c, -22, 14, -2, -16);
      line(c, -2, -16, 22, 2);
      dot(c, -22, 14, 4.2);
      dot(c, -2, -16, 4.8);
      dot(c, 22, 2, 4.0);
    });
    // 49: 4-Star Kite Constellation
    drawCell(49, (c) => {
      c.beginPath();
      c.moveTo(0, -24);
      c.lineTo(18, -4);
      c.lineTo(0, 24);
      c.lineTo(-16, -2);
      c.closePath();
      c.stroke();
      dot(c, 0, -24, 3.8);
      dot(c, 18, -4, 3.8);
      dot(c, 0, 24, 3.8);
      dot(c, -16, -2, 3.8);
    });
    // 50: Concentric Pond Ripples
    drawCell(50, (c) => {
      ring(c, 0, 0, 25);
      ring(c, 0, 0, 14);
      dot(c, 0, 0, 3.6);
    });
    // 51: Faceted Diamond Lozenge (◈)
    drawCell(51, (c) => {
      c.beginPath();
      c.moveTo(0, -24);
      c.lineTo(20, 0);
      c.lineTo(0, 24);
      c.lineTo(-20, 0);
      c.closePath();
      c.stroke();
      c.beginPath();
      c.moveTo(0, -10);
      c.lineTo(8, 0);
      c.lineTo(0, 10);
      c.lineTo(-8, 0);
      c.closePath();
      c.fill();
    });
    // 52: Hollow Celestial Ring (○)
    drawCell(52, (c) => {
      ring(c, 0, 0, 21);
    });
    // 53: Vertical Triple Dots (⋮)
    drawCell(53, (c) => {
      dot(c, 0, -20, 4.5);
      dot(c, 0, 0, 5.2);
      dot(c, 0, 20, 4.5);
    });
    // 54: Diagonal Stardust Trio (⋱)
    drawCell(54, (c) => {
      dot(c, -18, -18, 4.5);
      dot(c, 0, 0, 5.0);
      dot(c, 18, 18, 4.5);
    });
    // 55: Double Downward Chevron
    drawCell(55, (c) => {
      c.beginPath();
      c.moveTo(-18, -14);
      c.lineTo(0, 2);
      c.lineTo(18, -14);
      c.moveTo(-18, 4);
      c.lineTo(0, 20);
      c.lineTo(18, 4);
      c.stroke();
    });
    // 56: Teardrop Dewdrop
    drawCell(56, (c) => {
      c.beginPath();
      c.moveTo(0, -26);
      c.bezierCurveTo(18, -4, 19, 22, 0, 24);
      c.bezierCurveTo(-19, 22, -18, -4, 0, -26);
      c.stroke();
    });
    // 57: Sky Lantern Silhouette
    drawCell(57, (c) => {
      c.beginPath();
      c.moveTo(-15, -18);
      c.quadraticCurveTo(0, -26, 15, -18);
      c.lineTo(11, 18);
      c.lineTo(-11, 18);
      c.closePath();
      c.stroke();
      dot(c, 0, 12, 3.6);
    });
    // 58: Bi-Metallic Coin Mark (nod to Loose Change!)
    drawCell(58, (c) => {
      ring(c, 0, 0, 25);
      ring(c, 0, 0, 13);
      dot(c, 0, -19, 2.4);
      dot(c, 0, 19, 2.4);
      dot(c, -19, 0, 2.4);
      dot(c, 19, 0, 2.4);
    });
    // 59: Nautilus Shell Spiral
    drawCell(59, (c) => {
      c.beginPath();
      for (let i = 0; i <= 36; i++) {
        const ang = (i / 36) * Math.PI * 3.4;
        const rad = 2.5 + Math.pow(i / 36, 1.35) * 24;
        const x = Math.cos(ang) * rad;
        const y = Math.sin(ang) * rad;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    });
    // 60: Botanical Leaf Vein
    drawCell(60, (c) => {
      c.beginPath();
      c.moveTo(0, -26);
      c.quadraticCurveTo(22, -4, 0, 24);
      c.quadraticCurveTo(-22, -4, 0, -26);
      c.stroke();
      line(c, 0, -22, 0, 28);
    });
    // 61: Six-Point Snowflake Crystal
    drawCell(61, (c) => {
      for (let i = 0; i < 6; i++) {
        c.save();
        c.rotate((i * Math.PI) / 3);
        line(c, 0, 0, 0, -25);
        line(c, 0, -15, -6, -20);
        line(c, 0, -15, 6, -20);
        c.restore();
      }
    });
    // 62: Feather Quill Curve
    drawCell(62, (c) => {
      c.beginPath();
      c.moveTo(-16, 24);
      c.quadraticCurveTo(-2, -6, 20, -24);
      c.stroke();
      c.beginPath();
      c.moveTo(-8, 12);
      c.quadraticCurveTo(-12, -10, 20, -24);
      c.quadraticCurveTo(16, 6, -4, 14);
      c.stroke();
    });
    // 63: Dotted Crosshair Sigil
    drawCell(63, (c) => {
      ring(c, 0, 0, 9);
      dot(c, 0, -22, 3.8);
      dot(c, 0, 22, 3.8);
      dot(c, -22, 0, 3.8);
      dot(c, 22, 0, 3.8);
    });

    const atlasTex = new THREE.CanvasTexture(canvas);
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    atlasTex.wrapS = THREE.ClampToEdgeWrapping;
    atlasTex.wrapT = THREE.ClampToEdgeWrapping;
    atlasTex.needsUpdate = true;
    this._ownedTextures.push(atlasTex);

    // 28 uncrowded vertical streams across 2 atmospheric depth planes × 20 fixed rows = 560 quads in 1 draw call
    const colCount = 28;
    const rowsPerCol = 20;
    const totalInstances = colCount * rowsPerCol;

    const geo = new THREE.PlaneGeometry(1.0, 1.0);
    const streamInfos = new Float32Array(totalInstances * 4);
    const slotInfos = new Float32Array(totalInstances * 4);
    const styles = new Float32Array(totalInstances * 2);

    let inst = 0;
    for (let c = 0; c < colCount; c++) {
      // Interleave far whisper plane (0) and soft mid plane (1) for balanced stereoscopic parallax
      const depthTier = c % 2;
      const frac = (c + 0.5) / colCount;
      // Full edge-to-edge 16:9 spread tailored to each depth plane's frustum width
      const baseX = depthTier === 0
        ? THREE.MathUtils.lerp(-23.0, 21.5, frac) + (Math.random() - 0.5) * 0.85
        : THREE.MathUtils.lerp(-18.4, 16.8, frac) + (Math.random() - 0.5) * 0.65;
      const baseZ = depthTier === 0
        ? -15.0 - Math.random() * 3.8   // Far whisper plane
        : -8.4 - Math.random() * 3.4;   // Mid translucent veil plane
      // Calm meditative cascade pace (~1.1 to 2.4 rows/sec — ~3x gentler than movie Matrix code)
      const fallSpeed = depthTier === 0
        ? 1.05 + Math.random() * 0.65
        : 1.45 + Math.random() * 0.90;
      const streamPhase = Math.random();
      const trailLen = depthTier === 0
        ? 8.0 + Math.random() * 4.5
        : 9.0 + Math.random() * 5.0;
      const glyphOffset = Math.floor(Math.random() * 64);
      const quadSize = depthTier === 0
        ? 0.68 + Math.random() * 0.16
        : 0.74 + Math.random() * 0.16;
      const colorSeed = Math.random();

      for (let r = 0; r < rowsPerCol; r++) {
        const i4 = inst * 4;
        const i2 = inst * 2;
        streamInfos[i4] = baseX;
        streamInfos[i4 + 1] = baseZ;
        streamInfos[i4 + 2] = fallSpeed;
        streamInfos[i4 + 3] = streamPhase;

        slotInfos[i4] = r;
        slotInfos[i4 + 1] = trailLen;
        slotInfos[i4 + 2] = glyphOffset;
        slotInfos[i4 + 3] = depthTier;

        styles[i2] = quadSize;
        styles[i2 + 1] = colorSeed;
        inst++;
      }
    }

    geo.setAttribute('aStreamInfo', new THREE.InstancedBufferAttribute(streamInfos, 4));
    geo.setAttribute('aSlotInfo', new THREE.InstancedBufferAttribute(slotInfos, 4));
    geo.setAttribute('aStyle', new THREE.InstancedBufferAttribute(styles, 2));

    this.glyphCascadeMat = new THREE.ShaderMaterial({
      vertexShader: GLYPH_CASCADE_VERTEX_SHADER,
      fragmentShader: GLYPH_CASCADE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uAtlas: { value: atlasTex },
        uTime: { value: 0 },
        uStageScaleX: { value: 1.0 },
        uColorKey: { value: new THREE.Color('#fef08a') },
        uColorRim: { value: new THREE.Color('#7dd3fc') },
        uColorAccent: { value: new THREE.Color('#c084fc') },
        uOpacity: { value: 0.0 },
      },
    });

    this.glyphCascadeMesh = new THREE.InstancedMesh(geo, this.glyphCascadeMat, totalInstances);
    this.glyphCascadeMesh.frustumCulled = false;
    // Initialize identity instance matrices (all positioning is computed on GPU in vertex shader)
    const idMat = new THREE.Matrix4();
    for (let i = 0; i < totalInstances; i++) {
      this.glyphCascadeMesh.setMatrixAt(i, idMat);
    }
    this.glyphCascadeMesh.instanceMatrix.needsUpdate = true;

    this.glyphCascadeGroup.add(this.glyphCascadeMesh);
    this.glyphCascadeGroup.visible = false;
    this.scene.add(this.glyphCascadeGroup);
  }

  // ATMOS 16: "Circuitry" — Substrate-Free Top-Down PCB Traces, Silkscreen Components & Map-Traffic Electricity
  // Whispered 45° mitered copper buses, recessed inner-layer traces, airy IC/resistor/capacitor/diode/via outlines,
  // corner-hugging glowing charge packets, reactive component illumination, and occasional delicate micro-sparks.
  _initCircuitryFX() {
    this.circuitryGroup = new THREE.Group();
    this.circuitryGroup.position.set(0, 0, -15.6);

    // Soft radial bloom texture shared by reactive component glows, packet heads & micro-spark flashes
    const gCanvas = document.createElement('canvas');
    gCanvas.width = 128;
    gCanvas.height = 128;
    const gCtx = gCanvas.getContext('2d');
    const gGrad = gCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gGrad.addColorStop(0.00, 'rgba(255, 255, 255, 1.0)');
    gGrad.addColorStop(0.16, 'rgba(255, 248, 232, 0.85)');
    gGrad.addColorStop(0.42, 'rgba(255, 232, 192, 0.32)');
    gGrad.addColorStop(0.75, 'rgba(255, 215, 160, 0.08)');
    gGrad.addColorStop(1.00, 'rgba(255, 215, 160, 0.0)');
    gCtx.fillStyle = gGrad;
    gCtx.fillRect(0, 0, 128, 128);
    const circGlowTex = new THREE.CanvasTexture(gCanvas);
    circGlowTex.colorSpace = THREE.SRGBColorSpace;
    circGlowTex.needsUpdate = true;
    this._ownedTextures.push(circGlowTex);

    // Deterministic RNG so the engineered PCB layout stays balanced & architectural every launch
    let seed = 42197;
    const rand = () => {
      seed = (seed * 48271) % 2147483647;
      return (seed & 0xffff) / 0xffff;
    };

    // Soft elliptical board edge fade (dissolves peripheral traces gently into Layer 1 with zero boxy borders)
    const edgeFade = (x, y) => {
      const nx = x / 21.8;
      const ny = y / 12.2;
      const d = Math.hypot(nx, ny);
      return 1.0 - THREE.MathUtils.smoothstep(d, 0.70, 1.12);
    };

    // 1. Five Architectural IC Microchip Hubs placed in balanced open pockets (generous breathing room)
    const ics = [
      { id: 0, x: -8.6, y:  3.8, w: 2.8, h: 2.8, pinsPerSide: 7, energy: 0.0 }, // Main Processor QFP
      { id: 1, x:  7.8, y:  4.2, w: 2.3, h: 2.3, pinsPerSide: 5, energy: 0.0 }, // Clock / Signal Hub
      { id: 2, x: -6.8, y: -4.6, w: 2.3, h: 2.3, pinsPerSide: 5, energy: 0.0 }, // Power / Driver IC
      { id: 3, x:  8.8, y: -4.0, w: 2.7, h: 2.7, pinsPerSide: 7, energy: 0.0 }, // Telemetry Bus IC
      { id: 4, x:  0.4, y: -0.2, w: 1.8, h: 1.4, pinsPerSide: 4, energy: 0.0 }, // Compact Bridge SOIC
    ];

    // Helper: Build authentic 45° chamfered PCB polyline between two points
    const route45 = (x0, y0, x1, y1, firstHoriz = true, doglegFrac = 0.5) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);
      const pts = [[x0, y0]];
      if (adx < 0.04 || ady < 0.04) {
        pts.push([x1, y1]);
        return pts;
      }
      const diag = Math.min(adx, ady);
      const sx = Math.sign(dx);
      const sy = Math.sign(dy);
      if (firstHoriz) {
        if (adx >= ady) {
          const lead = (adx - diag) * doglegFrac;
          if (lead > 0.05) pts.push([x0 + sx * lead, y0]);
          pts.push([x0 + sx * (lead + diag), y1]);
          if (Math.abs(x1 - (x0 + sx * (lead + diag))) > 0.05) pts.push([x1, y1]);
        } else {
          const lead = (ady - diag) * doglegFrac;
          if (lead > 0.05) pts.push([x0, y0 + sy * lead]);
          pts.push([x1, y0 + sy * (lead + diag)]);
          if (Math.abs(y1 - (y0 + sy * (lead + diag))) > 0.05) pts.push([x1, y1]);
        }
      } else {
        if (ady >= adx) {
          const lead = (ady - diag) * doglegFrac;
          if (lead > 0.05) pts.push([x0, y0 + sy * lead]);
          pts.push([x1, y0 + sy * (lead + diag)]);
          if (Math.abs(y1 - (y0 + sy * (lead + diag))) > 0.05) pts.push([x1, y1]);
        } else {
          const lead = (adx - diag) * doglegFrac;
          if (lead > 0.05) pts.push([x0 + sx * lead, y0]);
          pts.push([x0 + sx * (lead + diag), y1]);
          if (Math.abs(x1 - (x0 + sx * (lead + diag))) > 0.05) pts.push([x1, y1]);
        }
      }
      return pts;
    };

    const traces = [];
    const underTraces = [];
    const components = []; // Inline resistors, capacitors, diodes & reactive vias seated along traces
    const vias = [];

    const addTrace = (pts, meta = {}) => {
      if (pts.length < 2) return null;
      const cumDist = [0];
      let totalLen = 0;
      for (let i = 1; i < pts.length; i++) {
        totalLen += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        cumDist.push(totalLen);
      }
      if (totalLen < 0.4) return null;
      const tr = {
        idx: traces.length,
        pts,
        cumDist,
        totalLen,
        startIc: meta.startIc ?? -1,
        endIc: meta.endIc ?? -1,
        busLane: meta.busLane ?? 0,
        speedBias: meta.speedBias ?? 1.0,
        compIndices: [],
      };
      traces.push(tr);
      return tr;
    };

    // Helper: Sample exact (x, y, tx, ty) at arc-length distance d along a routed 45° polyline
    const sampleTrace = (tr, d, out) => {
      const clamped = THREE.MathUtils.clamp(d, 0, tr.totalLen);
      const cd = tr.cumDist;
      let seg = 0;
      while (seg < cd.length - 2 && cd[seg + 1] < clamped) seg++;
      const segLen = Math.max(0.0001, cd[seg + 1] - cd[seg]);
      const f = (clamped - cd[seg]) / segLen;
      const p0 = tr.pts[seg];
      const p1 = tr.pts[seg + 1];
      out.x = p0[0] + (p1[0] - p0[0]) * f;
      out.y = p0[1] + (p1[1] - p0[1]) * f;
      out.tx = (p1[0] - p0[0]) / segLen;
      out.ty = (p1[1] - p0[1]) / segLen;
      return out;
    };

    // 2. Route Engineered Multi-Lane 45° Data Buses Between All IC Hubs & Board Margins
    const busSpace = 0.36;

    // 4-lane East-West Upper Highway: IC 0 <-> IC 1
    for (let l = 0; l < 4; l++) {
      const off = (l - 1.5) * busSpace;
      const tr = addTrace(
        route45(ics[0].x + 1.55, ics[0].y + off, ics[1].x - 1.30, ics[1].y + off, true, 0.35 + l * 0.08),
        { startIc: 0, endIc: 1, busLane: l, speedBias: 1.05 + (l % 2) * 0.22 }
      );
      if (tr) {
        vias.push({ x: tr.pts[0][0], y: tr.pts[0][1] });
        vias.push({ x: tr.pts[tr.pts.length - 1][0], y: tr.pts[tr.pts.length - 1][1] });
      }
    }

    // 3-lane East-West Lower Highway: IC 2 <-> IC 3
    for (let l = 0; l < 3; l++) {
      const off = (l - 1.0) * busSpace;
      const tr = addTrace(
        route45(ics[2].x + 1.30, ics[2].y + off, ics[3].x - 1.50, ics[3].y + off, true, 0.42 + l * 0.09),
        { startIc: 2, endIc: 3, busLane: l, speedBias: 0.96 + l * 0.14 }
      );
      if (tr) {
        vias.push({ x: tr.pts[0][0], y: tr.pts[0][1] });
        vias.push({ x: tr.pts[tr.pts.length - 1][0], y: tr.pts[tr.pts.length - 1][1] });
      }
    }

    // 3-lane Diagonal Cross-Bus: IC 0 <-> IC 4 (Center Bridge) <-> IC 3
    for (let l = 0; l < 3; l++) {
      const off = (l - 1.0) * busSpace;
      addTrace(
        route45(ics[0].x + off, ics[0].y - 1.55, ics[4].x - 1.05, ics[4].y + off * 0.85, false, 0.45 + l * 0.06),
        { startIc: 0, endIc: 4, busLane: l, speedBias: 1.15 }
      );
      addTrace(
        route45(ics[4].x + 1.05, ics[4].y + off * 0.85, ics[3].x - 1.50, ics[3].y + 0.65 + off, true, 0.38 + l * 0.07),
        { startIc: 4, endIc: 3, busLane: l, speedBias: 1.12 }
      );
    }

    // 2-lane Counter-Diagonal Cross-Bus: IC 2 <-> IC 4 <-> IC 1
    for (let l = 0; l < 2; l++) {
      const off = (l - 0.5) * busSpace;
      addTrace(
        route45(ics[2].x + 1.30, ics[2].y + 0.55 + off, ics[4].x + off, ics[4].y - 0.85, true, 0.46 + l * 0.09),
        { startIc: 2, endIc: 4, busLane: l, speedBias: 1.02 }
      );
      addTrace(
        route45(ics[4].x + off, ics[4].y + 0.85, ics[1].x - 1.30, ics[1].y - 0.45 + off, false, 0.48 + l * 0.08),
        { startIc: 4, endIc: 1, busLane: l, speedBias: 1.08 }
      );
    }

    // 3-lane Vertical West Trunk: IC 0 <-> IC 2
    for (let l = 0; l < 3; l++) {
      const off = (l - 1.0) * busSpace;
      addTrace(
        route45(ics[0].x - 0.6 + off, ics[0].y - 1.55, ics[2].x - 0.4 + off, ics[2].y + 1.30, false, 0.40 + l * 0.08),
        { startIc: 0, endIc: 2, busLane: l, speedBias: 0.92 + l * 0.12 }
      );
    }

    // 3-lane Vertical East Trunk: IC 1 <-> IC 3
    for (let l = 0; l < 3; l++) {
      const off = (l - 1.0) * busSpace;
      addTrace(
        route45(ics[1].x + 0.3 + off, ics[1].y - 1.30, ics[3].x + 0.3 + off, ics[3].y + 1.50, false, 0.36 + l * 0.09),
        { startIc: 1, endIc: 3, busLane: l, speedBias: 0.98 + l * 0.14 }
      );
    }

    // Peripheral Outer Feeders fanning gracefully toward the 4 widescreen edges (with natural 45° elbows)
    const feeders = [
      // Left edge feeders from IC 0 & IC 2
      [ics[0].x - 1.55, ics[0].y + 0.55, -20.5,  6.2, true,  0.42, 0],
      [ics[0].x - 1.55, ics[0].y + 0.00, -20.8,  3.8, true,  0.50, 0],
      [ics[0].x - 1.55, ics[0].y - 0.55, -19.8,  1.2, true,  0.55, 0],
      [ics[2].x - 1.30, ics[2].y + 0.45, -20.4, -2.6, true,  0.48, 2],
      [ics[2].x - 1.30, ics[2].y - 0.15, -20.6, -4.75, true, 0.50, 2],
      [ics[2].x - 1.30, ics[2].y - 0.65, -19.2, -8.4, true,  0.44, 2],
      // Right edge feeders from IC 1 & IC 3
      [ics[1].x + 1.30, ics[1].y + 0.55,  20.4,  6.8, true,  0.44, 1],
      [ics[1].x + 1.30, ics[1].y + 0.00,  20.8,  4.2, true,  0.50, 1],
      [ics[1].x + 1.30, ics[1].y - 0.55,  19.8,  1.4, true,  0.52, 1],
      [ics[3].x + 1.50, ics[3].y + 0.55,  20.6, -1.6, true,  0.46, 3],
      [ics[3].x + 1.50, ics[3].y - 0.05,  20.8, -4.05, true, 0.50, 3],
      [ics[3].x + 1.50, ics[3].y - 0.65,  19.4, -8.2, true,  0.42, 3],
      // Top & Bottom crown buses
      [ics[0].x - 0.40, ics[0].y + 1.55, -11.4, 10.6, false, 0.45, 0],
      [ics[0].x + 0.35, ics[0].y + 1.55,  -4.2, 10.8, false, 0.52, 0],
      [ics[1].x - 0.35, ics[1].y + 1.30,   3.6, 10.8, false, 0.48, 1],
      [ics[1].x + 0.40, ics[1].y + 1.30,  11.8, 10.5, false, 0.44, 1],
      [ics[2].x - 0.35, ics[2].y - 1.30, -10.8,-10.6, false, 0.48, 2],
      [ics[2].x + 0.35, ics[2].y - 1.30,  -2.4,-10.8, false, 0.54, 2],
      [ics[3].x - 0.40, ics[3].y - 1.50,   4.4,-10.8, false, 0.46, 3],
      [ics[3].x + 0.40, ics[3].y - 1.50,  12.6,-10.5, false, 0.44, 3],
    ];
    for (let f = 0; f < feeders.length; f++) {
      const fd = feeders[f];
      const tr = addTrace(route45(fd[0], fd[1], fd[2], fd[3], fd[4], fd[5]), {
        startIc: fd[6],
        endIc: -1,
        busLane: f % 3,
        speedBias: 0.90 + (f % 4) * 0.11,
      });
      if (tr) vias.push({ x: tr.pts[0][0], y: tr.pts[0][1] });
    }

    // 3. Recessed Inner-Copper Under-Layer Traces (z = -0.55 behind top plane for subtle 2-layer PCB parallax)
    const underPairs = [
      [-16.5,  8.2,  -1.5,  8.2],
      [  2.2,  7.6,  16.8,  7.6],
      [-15.8, -7.8,  -1.2, -7.8],
      [  1.8, -8.0,  16.4, -8.0],
      [-14.2,  6.4, -14.2, -6.2],
      [ 14.6,  6.2,  14.6, -6.4],
      [ -3.4,  8.8,  -3.4, -8.6],
      [  4.2,  8.6,   4.2, -8.4],
      [-12.2,  0.6,  -2.6,  0.6],
      [  3.2, -0.8,  13.8, -0.8],
      [-17.4,  1.8, -11.6, -2.4],
      [ 11.8,  2.2,  17.6, -2.0],
    ];
    for (let u = 0; u < underPairs.length; u++) {
      const up = underPairs[u];
      underTraces.push(route45(up[0], up[1], up[2], up[3], u % 2 === 0, 0.45));
    }

    // 4. Seat Inline Resistors, Capacitors, Diodes & Mid-Route Vias Directly ON Straight Trace Segments!
    // Each component records its exact traceIdx & distAlongTrace so passing electrical packets illuminate it live!
    const tmpS = { x: 0, y: 0, tx: 1, ty: 0 };
    const compKinds = ['resistor', 'capacitor', 'diode', 'resistor', 'via', 'capacitor', 'diode'];
    let kindCursor = 0;
    for (let ti = 0; ti < traces.length; ti++) {
      const tr = traces[ti];
      if (tr.totalLen < 3.6) continue;
      const slots = tr.totalLen > 9.5 ? [0.30, 0.66] : [0.48];
      for (let s = 0; s < slots.length; s++) {
        const d = tr.totalLen * slots[s];
        sampleTrace(tr, d, tmpS);
        // Only place components on clean horizontal or vertical segments (not mid-45° bends) and clear of extreme edge
        const isOrtho = Math.abs(tmpS.tx) > 0.95 || Math.abs(tmpS.ty) > 0.95;
        if (!isOrtho || edgeFade(tmpS.x, tmpS.y) < 0.35) continue;
        // Ensure zero crowding between adjacent parallel-bus components
        let tooClose = false;
        for (let c = 0; c < components.length; c++) {
          if (Math.hypot(components[c].x - tmpS.x, components[c].y - tmpS.y) < 1.35) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        // Also keep clear of IC footprints
        for (let icIdx = 0; icIdx < ics.length; icIdx++) {
          const ic = ics[icIdx];
          if (Math.abs(tmpS.x - ic.x) < ic.w * 0.72 && Math.abs(tmpS.y - ic.y) < ic.h * 0.72) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const kind = compKinds[kindCursor % compKinds.length];
        kindCursor++;
        const compIdx = components.length;
        const comp = {
          kind,
          x: tmpS.x,
          y: tmpS.y,
          angle: Math.atan2(tmpS.ty, tmpS.tx),
          traceIdx: ti,
          dist: d,
          energy: 0.0,
          decayRate: kind === 'capacitor' ? 1.55 : kind === 'diode' ? 3.4 : kind === 'resistor' ? 2.1 : 2.8,
          glowSize: kind === 'capacitor' ? 1.25 : kind === 'diode' ? 0.95 : kind === 'resistor' ? 1.08 : 0.78,
          isSparkSite: kind === 'capacitor' || kind === 'via' || kind === 'diode',
        };
        components.push(comp);
        tr.compIndices.push(compIdx);
      }
    }

    // 5. Build Whispered Etched Copper Trace & Silkscreen Component Line Geometry (2 Lightweight Draw Calls)
    const topPos = [];
    const topCol = [];
    const pushSeg = (arrP, arrC, x0, y0, z0, x1, y1, z1, r, g, b, fadeBoost = 1.0) => {
      const f0 = edgeFade(x0, y0) * fadeBoost;
      const f1 = edgeFade(x1, y1) * fadeBoost;
      if (f0 < 0.01 && f1 < 0.01) return;
      arrP.push(x0, y0, z0, x1, y1, z1);
      arrC.push(r * f0, g * f0, b * f0, r * f1, g * f1, b * f1);
    };

    // Helper: push a small circle/ring of segments (for vias & cylindrical capacitors)
    const pushRing = (arrP, arrC, cx, cy, z, radius, segs, r, g, b, boost = 1.0) => {
      for (let k = 0; k < segs; k++) {
        const a0 = (k / segs) * Math.PI * 2;
        const a1 = ((k + 1) / segs) * Math.PI * 2;
        pushSeg(
          arrP, arrC,
          cx + Math.cos(a0) * radius, cy + Math.sin(a0) * radius, z,
          cx + Math.cos(a1) * radius, cy + Math.sin(a1) * radius, z,
          r, g, b, boost
        );
      }
    };

    // Helper: rotated local segment onto component pose
    const pushCompSeg = (comp, lx0, ly0, lx1, ly1, r, g, b, boost = 1.25) => {
      const ca = Math.cos(comp.angle);
      const sa = Math.sin(comp.angle);
      pushSeg(
        topPos, topCol,
        comp.x + lx0 * ca - ly0 * sa, comp.y + lx0 * sa + ly0 * ca, 0.02,
        comp.x + lx1 * ca - ly1 * sa, comp.y + lx1 * sa + ly1 * ca, 0.02,
        r, g, b, boost
      );
    };

    // 5A. Top-layer etched copper traces (whispered warm copper-gold base)
    for (let ti = 0; ti < traces.length; ti++) {
      const pts = traces[ti].pts;
      for (let k = 1; k < pts.length; k++) {
        pushSeg(topPos, topCol, pts[k - 1][0], pts[k - 1][1], 0, pts[k][0], pts[k][1], 0, 0.86, 0.72, 0.56, 0.92);
      }
      // Subtle elbow corner vias at bend points
      for (let k = 1; k < pts.length - 1; k++) {
        pushRing(topPos, topCol, pts[k][0], pts[k][1], 0.01, 0.095, 10, 0.96, 0.82, 0.58, 1.15);
      }
    }

    // 5B. Gold via pad rings at bus junctions
    for (let v = 0; v < vias.length; v++) {
      pushRing(topPos, topCol, vias[v].x, vias[v].y, 0.01, 0.11, 10, 1.0, 0.84, 0.56, 1.25);
    }

    // 5C. Airy Silkscreen IC Microchip Outlines + Inner Silicon Die + Gull-Wing Pins
    for (let i = 0; i < ics.length; i++) {
      const ic = ics[i];
      const hw = ic.w * 0.5;
      const hh = ic.h * 0.5;
      const bevel = 0.24;
      // Outer package chamfered frame (pin-1 chamfer on top-left corner)
      const frame = [
        [ic.x - hw + bevel, ic.y + hh], [ic.x + hw, ic.y + hh],
        [ic.x + hw, ic.y - hh], [ic.x - hw, ic.y - hh], [ic.x - hw, ic.y + hh - bevel],
      ];
      for (let k = 0; k < frame.length; k++) {
        const p0 = frame[k];
        const p1 = frame[(k + 1) % frame.length];
        pushSeg(topPos, topCol, p0[0], p0[1], 0.02, p1[0], p1[1], 0.02, 0.95, 0.86, 0.72, 1.35);
      }
      // Inner silicon die outline
      const iw = hw * 0.54;
      const ih = hh * 0.54;
      pushSeg(topPos, topCol, ic.x - iw, ic.y + ih, 0.02, ic.x + iw, ic.y + ih, 0.02, 0.78, 0.88, 0.98, 1.05);
      pushSeg(topPos, topCol, ic.x + iw, ic.y + ih, 0.02, ic.x + iw, ic.y - ih, 0.02, 0.78, 0.88, 0.98, 1.05);
      pushSeg(topPos, topCol, ic.x + iw, ic.y - ih, 0.02, ic.x - iw, ic.y - ih, 0.02, 0.78, 0.88, 0.98, 1.05);
      pushSeg(topPos, topCol, ic.x - iw, ic.y - ih, 0.02, ic.x - iw, ic.y + ih, 0.02, 0.78, 0.88, 0.98, 1.05);
      // Pin-1 silkscreen index dot
      pushRing(topPos, topCol, ic.x - hw + 0.34, ic.y + hh - 0.34, 0.02, 0.085, 8, 1.0, 0.86, 0.60, 1.35);
      // Fine metallic gull-wing pins along all 4 sides
      const n = ic.pinsPerSide;
      for (let p = 0; p < n; p++) {
        const t = n > 1 ? (p / (n - 1) - 0.5) * 2.0 : 0.0;
        const px = ic.x + t * (hw - 0.34);
        const py = ic.y + t * (hh - 0.34);
        const pinLen = 0.28;
        pushSeg(topPos, topCol, px, ic.y + hh, 0.02, px, ic.y + hh + pinLen, 0.02, 1.0, 0.84, 0.56, 1.25);
        pushSeg(topPos, topCol, px, ic.y - hh, 0.02, px, ic.y - hh - pinLen, 0.02, 1.0, 0.84, 0.56, 1.25);
        pushSeg(topPos, topCol, ic.x + hw, py, 0.02, ic.x + hw + pinLen, py, 0.02, 1.0, 0.84, 0.56, 1.25);
        pushSeg(topPos, topCol, ic.x - hw, py, 0.02, ic.x - hw - pinLen, py, 0.02, 1.0, 0.84, 0.56, 1.25);
      }
    }

    // 5D. Airy Silkscreen Discrete Components (Resistors, Capacitors, Diodes, Vias)
    for (let c = 0; c < components.length; c++) {
      const cp = components[c];
      if (cp.kind === 'resistor') {
        // Axial resistor pill body + 3 color-band ticks + metallic solder end caps
        const rw = 0.42;
        const rh = 0.16;
        pushCompSeg(cp, -rw,  rh,  rw,  rh, 0.96, 0.84, 0.66, 1.35);
        pushCompSeg(cp,  rw,  rh,  rw, -rh, 0.96, 0.84, 0.66, 1.35);
        pushCompSeg(cp,  rw, -rh, -rw, -rh, 0.96, 0.84, 0.66, 1.35);
        pushCompSeg(cp, -rw, -rh, -rw,  rh, 0.96, 0.84, 0.66, 1.35);
        // 3 internal resistor color-code stripes
        pushCompSeg(cp, -0.20, -rh * 0.88, -0.20, rh * 0.88, 1.0, 0.68, 0.44, 1.30);
        pushCompSeg(cp, -0.02, -rh * 0.88, -0.02, rh * 0.88, 0.62, 0.90, 1.0, 1.25);
        pushCompSeg(cp,  0.18, -rh * 0.88,  0.18, rh * 0.88, 1.0, 0.84, 0.46, 1.30);
        // End-cap solder pads
        pushRing(topPos, topCol, cp.x - Math.cos(cp.angle) * (rw + 0.10), cp.y - Math.sin(cp.angle) * (rw + 0.10), 0.02, 0.075, 8, 1.0, 0.84, 0.58, 1.2);
        pushRing(topPos, topCol, cp.x + Math.cos(cp.angle) * (rw + 0.10), cp.y + Math.sin(cp.angle) * (rw + 0.10), 0.02, 0.075, 8, 1.0, 0.84, 0.58, 1.2);
      } else if (cp.kind === 'capacitor') {
        // Cylindrical electrolytic capacitor outline + concentric dielectric ring + polarity '+' mark
        pushRing(topPos, topCol, cp.x, cp.y, 0.02, 0.30, 16, 0.82, 0.94, 1.0, 1.38);
        pushRing(topPos, topCol, cp.x, cp.y, 0.02, 0.17, 12, 0.98, 0.84, 0.60, 1.15);
        // Twin internal parallel-plate symbol
        pushCompSeg(cp, -0.07, -0.14, -0.07, 0.14, 1.0, 0.92, 0.78, 1.30);
        pushCompSeg(cp,  0.07, -0.14,  0.07, 0.14, 1.0, 0.92, 0.78, 1.30);
        // Tiny '+' polarity tick
        pushCompSeg(cp, -0.36, 0.18, -0.24, 0.18, 1.0, 0.86, 0.62, 1.25);
        pushCompSeg(cp, -0.30, 0.12, -0.30, 0.24, 1.0, 0.86, 0.62, 1.25);
      } else if (cp.kind === 'diode') {
        // Directional diode schematic triangle + crisp cathode bar
        pushCompSeg(cp, -0.22, -0.18, -0.22,  0.18, 0.98, 0.86, 0.72, 1.38);
        pushCompSeg(cp, -0.22,  0.18,  0.18,  0.00, 0.98, 0.86, 0.72, 1.38);
        pushCompSeg(cp,  0.18,  0.00, -0.22, -0.18, 0.98, 0.86, 0.72, 1.38);
        pushCompSeg(cp,  0.20, -0.20,  0.20,  0.20, 1.0,  0.80, 0.54, 1.48);
      } else {
        // Double-ringed gold junction via pad
        pushRing(topPos, topCol, cp.x, cp.y, 0.02, 0.17, 12, 1.0, 0.84, 0.56, 1.35);
        pushRing(topPos, topCol, cp.x, cp.y, 0.02, 0.08, 8,  0.86, 0.92, 1.0, 1.15);
      }
    }

    const topGeo = new THREE.BufferGeometry();
    topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
    topGeo.setAttribute('color', new THREE.Float32BufferAttribute(topCol, 3));
    this.circuitryTraceMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.circuitryTopLines = new THREE.LineSegments(topGeo, this.circuitryTraceMat);
    this.circuitryGroup.add(this.circuitryTopLines);

    // Recessed inner-copper layer at z = -0.55 (subtle parallax depth)
    const underPos = [];
    const underCol = [];
    for (let u = 0; u < underTraces.length; u++) {
      const pts = underTraces[u];
      for (let k = 1; k < pts.length; k++) {
        pushSeg(underPos, underCol, pts[k - 1][0], pts[k - 1][1], -0.55, pts[k][0], pts[k][1], -0.55, 0.62, 0.78, 0.88, 0.72);
      }
    }
    const underGeo = new THREE.BufferGeometry();
    underGeo.setAttribute('position', new THREE.Float32BufferAttribute(underPos, 3));
    underGeo.setAttribute('color', new THREE.Float32BufferAttribute(underCol, 3));
    this.circuitryUnderMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.circuitryUnderLines = new THREE.LineSegments(underGeo, this.circuitryUnderMat);
    this.circuitryGroup.add(this.circuitryUnderLines);

    // 6. Dynamic Polyline-Hugging Electrical Traffic Pulses (42 luminous tapered comet streaks)
    // Pre-allocated dynamic quad-strip triangle buffer so every pulse bends cleanly around 45° corners!
    const packetCount = 42;
    const segsPerPacket = 13; // 14 spine samples -> 13 thin tapered ribbon quads -> 78 vertices per packet
    const vertsPerPacket = segsPerPacket * 6;
    const totalPacketVerts = packetCount * vertsPerPacket;
    const pktPos = new Float32Array(totalPacketVerts * 3);
    const pktCol = new Float32Array(totalPacketVerts * 3);
    const pktGeo = new THREE.BufferGeometry();
    pktGeo.setAttribute('position', new THREE.BufferAttribute(pktPos, 3));
    pktGeo.setAttribute('color', new THREE.BufferAttribute(pktCol, 3));
    this.circuitryPacketMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.circuitryPacketMesh = new THREE.Mesh(pktGeo, this.circuitryPacketMat);
    this.circuitryPacketMesh.frustumCulled = false;
    this.circuitryGroup.add(this.circuitryPacketMesh);

    const packets = [];
    for (let i = 0; i < packetCount; i++) {
      const ti = i % traces.length;
      const tr = traces[ti];
      // Opposing traffic directions on alternating multi-lane highways (true night map-traffic feel!)
      const dir = (tr.busLane + i) % 2 === 0 ? 1 : -1;
      packets.push({
        traceIdx: ti,
        dir,
        dist: rand() * tr.totalLen,
        speed: (1.55 + rand() * 2.15) * tr.speedBias,
        tailLen: 1.55 + rand() * 1.95,
        tone: i % 3, // 0 = key-gold, 1 = rim-cyan, 2 = accent-warm
        bright: 0.72 + rand() * 0.28,
      });
    }

    // 7. Instanced Soft Radial Glow Halos for Reactive Components, IC Hubs, Packet Heads & Spark Flashes
    const maxGlows = ics.length + components.length + packetCount + 6;
    const glowQuadGeo = new THREE.PlaneGeometry(1.0, 1.0);
    this.circuitryGlowMat = new THREE.MeshBasicMaterial({
      map: circGlowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.circuitryGlowMesh = new THREE.InstancedMesh(glowQuadGeo, this.circuitryGlowMat, maxGlows);
    this.circuitryGlowMesh.frustumCulled = false;
    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    const whiteCol = new THREE.Color(1, 1, 1);
    for (let i = 0; i < maxGlows; i++) {
      this.circuitryGlowMesh.setMatrixAt(i, zeroMat);
      this.circuitryGlowMesh.setColorAt(i, whiteCol);
    }
    this.circuitryGlowMesh.instanceMatrix.needsUpdate = true;
    this.circuitryGlowMesh.instanceColor.needsUpdate = true;
    this.circuitryGroup.add(this.circuitryGlowMesh);

    // 8. Occasional Subtle Micro-Sparks Pool (6 delicate burst slots, 5 jagged electric filaments each)
    const sparkPoolCount = 6;
    const raysPerSpark = 5;
    const segsPerRay = 3; // 3 jagged micro-segments per ray
    const sparkVertCount = sparkPoolCount * raysPerSpark * segsPerRay * 2;
    const sparkPos = new Float32Array(sparkVertCount * 3);
    const sparkCol = new Float32Array(sparkVertCount * 3);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
    this.circuitrySparkMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.circuitrySparkLines = new THREE.LineSegments(sparkGeo, this.circuitrySparkMat);
    this.circuitrySparkLines.frustumCulled = false;
    this.circuitryGroup.add(this.circuitrySparkLines);

    const sparks = [];
    for (let s = 0; s < sparkPoolCount; s++) {
      sparks.push({
        active: false,
        x: 0,
        y: 0,
        age: 0,
        life: 0.34,
        rays: [],
      });
    }

    // Map each IC hub to all traces connected to it so packets seamlessly route across the board at hubs
    const icTraces = ics.map(() => []);
    for (let ti = 0; ti < traces.length; ti++) {
      const tr = traces[ti];
      if (tr.startIc >= 0) icTraces[tr.startIc].push({ traceIdx: ti, startAtZero: true });
      if (tr.endIc >= 0) icTraces[tr.endIc].push({ traceIdx: ti, startAtZero: false });
    }

    this.circuitryState = {
      ics,
      traces,
      icTraces,
      components,
      packets,
      sparks,
      segsPerPacket,
      pktPos,
      pktCol,
      pktGeo,
      sparkPos,
      sparkCol,
      sparkGeo,
      raysPerSpark,
      segsPerRay,
      sampleTrace,
      edgeFade,
      sparkCooldown: 1.6,
      dummyObj: new THREE.Object3D(),
      tmpColA: new THREE.Color(),
      tmpColB: new THREE.Color(),
      tmpColC: new THREE.Color(),
      tmpWorkCol: new THREE.Color(),
      tmpCopper: new THREE.Color('#e6b87c'),
      tmpSample: { x: 0, y: 0, tx: 1, ty: 0 },
      spinePts: Array.from({ length: segsPerPacket + 1 }, () => ({ x: 0, y: 0, tx: 1, ty: 0 })),
    };

    this.circuitryGroup.visible = false;
    this.scene.add(this.circuitryGroup);
  }

  // ============================================================
  // LAYER 3: TOP INTERCHANGEABLE 3D SUBJECTS (0..22)
  // ============================================================

  // 3D WORLD 0: Sanctuary — 3-Portal Sacred Geometry Symphony
  // Splits into 3 distinct eruption portals (Crystalline Monolith, Harmonic Polygons, Astral Filigree)
  // with unique geometric families, sizes, velocity curves, crossed-angle constellation trajectories,
  // palette harmony voices, and an out-of-phase 3-voice breathing canon.
  _initSacredTunnel() {
    this.tunnelGroup = new THREE.Group();
    this.tunnelPortals = [];
    this.tunnelArchetypes = [];

    const tetraEdges = new THREE.EdgesGeometry(new THREE.TetrahedronGeometry(3.25, 0));
    const octaEdges = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(3.35, 0));
    const dodecaEdges = new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(3.4, 0));
    const icosaEdges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(3.45, 0));

    const portalDefs = [
      {
        id: 'monolith',
        ringCount: 8,
        span: 66,
        scaleMult: 1.14,
        baseSpeed: 1.05,
        velocityMode: 'steady',
        spinBase: 0.024,
        spinVar: 0.008,
        eccentricScale: 0.85,
        tiltScale: 0.72,
        canonRate: 0.068,
        canonPhase: 0.0,
        orbitPhase: 0.0,
        orbitRx: 3.1,
        orbitRy: 1.85,
        crossFarX: -1.6,
        crossFarY: 0.8,
        crossNearX: -0.4,
        crossNearY: -0.2,
        colorVoice: 'keyRim',
        archetypes: [
          { outer: new THREE.TorusGeometry(4.15, 0.028, 6, 3), inner: new THREE.TorusGeometry(3.35, 0.019, 6, 3), innerRot: Math.PI, filigree: tetraEdges },
          { outer: new THREE.TorusGeometry(4.25, 0.028, 6, 4), inner: new THREE.TorusGeometry(2.95, 0.019, 6, 4), innerRot: Math.PI / 4, filigree: octaEdges },
          { outer: new THREE.TorusGeometry(4.30, 0.026, 6, 3), inner: new THREE.TorusGeometry(2.85, 0.018, 6, 4), innerRot: Math.PI / 4, filigree: octaEdges },
        ],
      },
      {
        id: 'harmonic',
        ringCount: 8,
        span: 62,
        scaleMult: 0.84,
        baseSpeed: 1.62,
        velocityMode: 'accel',
        spinBase: 0.042,
        spinVar: 0.012,
        eccentricScale: 1.05,
        tiltScale: 1.0,
        canonRate: 0.093,
        canonPhase: (Math.PI * 2) / 3,
        orbitPhase: (Math.PI * 2) / 3,
        orbitRx: 4.1,
        orbitRy: 2.35,
        crossFarX: 3.4,
        crossFarY: -2.1,
        crossNearX: -1.8,
        crossNearY: 1.25,
        colorVoice: 'accentKey',
        archetypes: [
          { outer: new THREE.TorusGeometry(4.2, 0.026, 6, 5), inner: new THREE.TorusGeometry(2.85, 0.018, 6, 5), innerRot: Math.PI / 5, filigree: dodecaEdges },
          { outer: new THREE.TorusGeometry(4.25, 0.026, 6, 6), inner: new THREE.TorusGeometry(2.8, 0.018, 6, 6), innerRot: Math.PI / 6, filigree: icosaEdges },
          { outer: new THREE.TorusGeometry(4.2, 0.025, 6, 7), inner: new THREE.TorusGeometry(2.85, 0.017, 6, 7), innerRot: Math.PI / 7, filigree: dodecaEdges },
          { outer: new THREE.TorusGeometry(4.3, 0.025, 6, 8), inner: new THREE.TorusGeometry(2.95, 0.017, 6, 8), innerRot: Math.PI / 8, filigree: octaEdges },
        ],
      },
      {
        id: 'filigree',
        ringCount: 8,
        span: 58,
        scaleMult: 0.56,
        baseSpeed: 2.35,
        velocityMode: 'pulse',
        spinBase: 0.078,
        spinVar: 0.018,
        eccentricScale: 1.28,
        tiltScale: 1.35,
        canonRate: 0.123,
        canonPhase: (Math.PI * 4) / 3,
        orbitPhase: (Math.PI * 4) / 3,
        orbitRx: 4.5,
        orbitRy: 2.6,
        crossFarX: -3.6,
        crossFarY: -1.9,
        crossNearX: 2.35,
        crossNearY: 1.5,
        colorVoice: 'rimAccent',
        archetypes: [
          { outer: new THREE.TorusGeometry(4.3, 0.022, 6, 10), inner: new THREE.TorusKnotGeometry(2.55, 0.017, 64, 5, 2, 3), innerRot: 0, filigree: icosaEdges },
          { outer: new THREE.TorusGeometry(4.35, 0.021, 6, 12), inner: new THREE.TorusKnotGeometry(2.45, 0.015, 72, 5, 3, 5), innerRot: 0, filigree: dodecaEdges },
          { outer: new THREE.TorusGeometry(4.35, 0.019, 6, 20), inner: new THREE.TorusKnotGeometry(2.5, 0.015, 72, 5, 2, 5), innerRot: 0, filigree: icosaEdges },
        ],
      },
    ];

    for (let pIdx = 0; pIdx < portalDefs.length; pIdx++) {
      const def = portalDefs[pIdx];
      this.tunnelArchetypes.push(...def.archetypes);

      const outerMat = new THREE.ShaderMaterial({
        vertexShader: ETHEREAL_POLY_VERTEX_SHADER,
        fragmentShader: ETHEREAL_POLY_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColorA: { value: new THREE.Color('#93c5fd') },
          uColorB: { value: new THREE.Color('#38bdf8') },
          uOpacity: { value: 0.0 },
        },
      });

      const innerMat = new THREE.ShaderMaterial({
        vertexShader: ETHEREAL_POLY_VERTEX_SHADER,
        fragmentShader: ETHEREAL_POLY_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColorA: { value: new THREE.Color('#f0abfc') },
          uColorB: { value: new THREE.Color('#ffd39e') },
          uOpacity: { value: 0.0 },
        },
      });

      const lineMat = new THREE.ShaderMaterial({
        vertexShader: ETHEREAL_LINE_VERTEX_SHADER,
        fragmentShader: ETHEREAL_LINE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color('#e0f2fe') },
          uOpacity: { value: 0.0 },
        },
      });

      const rings = [];
      const initialFamily = Math.floor(Math.random() * def.archetypes.length);

      for (let i = 0; i < def.ringCount; i++) {
        const archIdx = (initialFamily + i) % def.archetypes.length;
        const arch = def.archetypes[archIdx];

        const ringGroup = new THREE.Group();
        const outer = new THREE.Mesh(arch.outer, outerMat);
        const inner = new THREE.Mesh(arch.inner, innerMat);
        inner.rotation.z = arch.innerRot;
        const lattice = new THREE.LineSegments(arch.filigree, lineMat);
        lattice.scale.set(0.95, 0.95, 0.14);

        ringGroup.add(outer, inner, lattice);
        const zPos = -i * (def.span / def.ringCount) + 6 - pIdx * 2.4;
        ringGroup.position.set(0, 0, zPos);
        ringGroup.rotation.z = i * 0.42 + pIdx * 1.1;
        ringGroup.userData = {
          index: i,
          outerMesh: outer,
          innerMesh: inner,
          latticeMesh: lattice,
          baseRot: i * 0.42 + pIdx * 1.1,
          spinDir: (i + pIdx) % 2 === 0 ? 1 : -1,
          spinSpeed: def.spinBase + (i % 4) * def.spinVar,
          eccentricRadius: (0.42 + (i % 3) * 0.34) * def.eccentricScale,
          eccentricPhase: i * 1.29 + pIdx * 2.1,
          tiltAmp: (0.07 + (i % 3) * 0.055) * def.tiltScale,
        };
        this.tunnelGroup.add(ringGroup);
        rings.push(ringGroup);
      }

      this.tunnelPortals.push({
        ...def,
        outerMat,
        innerMat,
        lineMat,
        rings,
      });
    }

    this.tunnelGroup.visible = false;
    this.scene.add(this.tunnelGroup);
  }

  // 3D WORLD 1: Procedural Ringed Exoplanet & Moons (grand fly-by arc)
  _initExoplanet() {
    this.planetGroup = new THREE.Group();

    const planetGeo = new THREE.SphereGeometry(2.45, 44, 32);
    this.planetCoreMat = new THREE.ShaderMaterial({
      vertexShader: PLANET_VERTEX_SHADER,
      fragmentShader: PLANET_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uKeyColor: { value: new THREE.Color('#ffd39e') },
        uRimColor: { value: new THREE.Color('#63b3ff') },
        uAccentColor: { value: new THREE.Color('#e27d60') },
      },
    });
    this.planetSphere = new THREE.Mesh(planetGeo, this.planetCoreMat);
    this.planetGroup.add(this.planetSphere);

    const atmoGeo = new THREE.SphereGeometry(2.76, 36, 28);
    this.planetAtmoMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color('#38bdf8') },
        uColorB: { value: new THREE.Color('#f0abfc') },
        uOpacity: { value: 0 },
        uPower: { value: 3.1 },
      },
    });
    this.planetAtmo = new THREE.Mesh(atmoGeo, this.planetAtmoMat);
    this.planetAtmo.renderOrder = 4;
    this.planetGroup.add(this.planetAtmo);

    const ringGeo = new THREE.PlaneGeometry(11.4, 11.4, 1, 1);
    this.planetRingMat = new THREE.ShaderMaterial({
      vertexShader: RING_VERTEX_SHADER,
      fragmentShader: RING_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uKeyColor: { value: new THREE.Color('#ffd39e') },
        uRimColor: { value: new THREE.Color('#63b3ff') },
      },
    });
    this.planetRing = new THREE.Mesh(ringGeo, this.planetRingMat);
    this.planetRing.rotation.x = Math.PI * 0.42;
    this.planetRing.rotation.y = 0.24;
    this.planetRing.renderOrder = 3;
    this.planetGroup.add(this.planetRing);

    this.moonMatA = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.25,
      roughness: 0.72,
      metalness: 0.15,
      transparent: true,
      opacity: 0,
    });
    this.moonMatB = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.65,
      transparent: true,
      opacity: 0,
    });

    this.moonA = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 3), this.moonMatA);
    this.moonB = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 2), this.moonMatB);
    this.planetGroup.add(this.moonA, this.moonB);

    this.planetGroup.position.set(-2.2, 0.2, -5.0);
    this.planetGroup.visible = false;
    this.scene.add(this.planetGroup);
  }

  // 3D WORLD 2: Underwater Bioluminescence Reef
  _initBioluminescence() {
    this.biolumGroup = new THREE.Group();
    this.jellies = [];

    const bellPts = [
      new THREE.Vector2(0.01, 1.05),
      new THREE.Vector2(0.42, 0.96),
      new THREE.Vector2(0.84, 0.68),
      new THREE.Vector2(1.06, 0.22),
      new THREE.Vector2(1.02, -0.18),
      new THREE.Vector2(0.82, -0.12),
    ];
    const bellGeo = new THREE.LatheGeometry(bellPts, 24);
    const coreGeo = new THREE.SphereGeometry(0.42, 18, 14);

    this.jellyBellMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 1.0 },
        uColorA: { value: new THREE.Color('#2dd4bf') },
        uColorB: { value: new THREE.Color('#a78bfa') },
        uOpacity: { value: 0 },
        uPower: { value: 2.1 },
      },
    });

    this.jellyCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.1,
      roughness: 0.25,
      metalness: 0.1,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    this.tentacleMat = new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const jellyConfigs = [
      { pos: [-6.8,  2.1, -4.2], scale: 1.24, phase: 0.0, speed: 0.16 },
      { pos: [ 2.8,  2.4, -7.0], scale: 0.98, phase: 2.1, speed: 0.14 },
      { pos: [-4.6, -2.5, -8.6], scale: 0.88, phase: 4.3, speed: 0.13 },
      { pos: [ 1.6, -2.3, -10.8], scale: 0.80, phase: 5.4, speed: 0.15 },
    ];

    jellyConfigs.forEach((cfg) => {
      const jelly = new THREE.Group();
      const bell = new THREE.Mesh(bellGeo, this.jellyBellMat);
      const core = new THREE.Mesh(coreGeo, this.jellyCoreMat);
      core.position.y = 0.25;
      core.scale.set(0.85, 1.15, 0.85);
      jelly.add(bell, core);

      for (let t = 0; t < 6; t++) {
        const ang = (t / 6) * Math.PI * 2;
        const rad = 0.35 + (t % 2) * 0.24;
        const curvePts = [];
        for (let k = 0; k <= 7; k++) {
          const frac = k / 7;
          curvePts.push(
            new THREE.Vector3(
              Math.cos(ang) * rad + Math.sin(frac * 4.5 + t) * 0.22 * frac,
              -0.1 - frac * 3.1,
              Math.sin(ang) * rad + Math.cos(frac * 4.0 + t) * 0.22 * frac
            )
          );
        }
        const curve = new THREE.CatmullRomCurve3(curvePts);
        const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.022, 5, false);
        jelly.add(new THREE.Mesh(tubeGeo, this.tentacleMat));
      }

      jelly.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      jelly.scale.setScalar(cfg.scale);
      jelly.userData = { ...cfg, basePos: new THREE.Vector3(...cfg.pos) };
      this.biolumGroup.add(jelly);
      this.jellies.push(jelly);
    });

    const planktonCount = 220;
    const moteGeo = new THREE.OctahedronGeometry(0.085, 1);
    this.planktonMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.25,
      roughness: 0.3,
      metalness: 0.1,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.planktonMesh = new THREE.InstancedMesh(moteGeo, this.planktonMat, planktonCount);
    this.planktonMesh.frustumCulled = false;

    this.planktonData = [];
    for (let i = 0; i < planktonCount; i++) {
      this.planktonData.push({
        x: (Math.random() - 0.5) * 24 - 1.0,
        y: (Math.random() - 0.5) * 16,
        z: -Math.random() * 18 + 2,
        scale: 0.55 + Math.random() * 0.95,
        speed: 0.18 + Math.random() * 0.32,
        phase: Math.random() * Math.PI * 2,
      });
      this._tmpColor.setHSL(0.46 + Math.random() * 0.22, 0.85, 0.65);
      this.planktonMesh.setColorAt(i, this._tmpColor);
    }
    this.planktonMesh.instanceColor.needsUpdate = true;
    this.biolumGroup.add(this.planktonMesh);

    this.biolumGroup.visible = false;
    this.scene.add(this.biolumGroup);
  }

  // 3D WORLD 3: Supernova & Relativistic Accretion Vortex
  _initSupernovaVortex() {
    this.vortexGroup = new THREE.Group();

    const count = 1900;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cInner = new THREE.Color('#fff5e6');
    const cMid = new THREE.Color('#38bdf8');
    const cOuter = new THREE.Color('#c084fc');

    for (let i = 0; i < count; i++) {
      const arm = i % 4;
      const radius = 0.8 + Math.pow(Math.random(), 1.35) * 9.5;
      const spin = radius * 0.85 + (arm * Math.PI * 2) / 4;
      const spread = (Math.random() - 0.5) * (0.28 + radius * 0.12);
      const ySpread = (Math.random() - 0.5) * (0.45 * Math.exp(-radius * 0.16) + 0.12);

      positions[i * 3] = Math.cos(spin) * radius + spread;
      positions[i * 3 + 1] = ySpread;
      positions[i * 3 + 2] = Math.sin(spin) * radius + spread;

      const t = THREE.MathUtils.clamp((radius - 0.8) / 9.5, 0, 1);
      if (t < 0.4) {
        this._tmpColor.copy(cInner).lerp(cMid, t / 0.4);
      } else {
        this._tmpColor.copy(cMid).lerp(cOuter, (t - 0.4) / 0.6);
      }
      colors[i * 3] = this._tmpColor.r;
      colors[i * 3 + 1] = this._tmpColor.g;
      colors[i * 3 + 2] = this._tmpColor.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.vortexPointsMat = new THREE.PointsMaterial({
      map: this.glowTex,
      size: 0.38,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.vortexPoints = new THREE.Points(pGeo, this.vortexPointsMat);
    this.vortexGroup.add(this.vortexPoints);

    this.vortexCoreMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color('#ffbe76') },
        uColorB: { value: new THREE.Color('#c084fc') },
        uOpacity: { value: 0 },
        uPower: { value: 1.8 },
      },
    });
    this.vortexCore = new THREE.Mesh(new THREE.SphereGeometry(1.15, 28, 22), this.vortexCoreMat);

    this.vortexRingMat = new THREE.MeshStandardMaterial({
      color: 0xffd39e,
      emissive: 0xf472b6,
      emissiveIntensity: 0.9,
      metalness: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.vortexRingA = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.055, 10, 72), this.vortexRingMat);
    this.vortexRingB = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.04, 10, 84), this.vortexRingMat);
    this.vortexRingB.rotation.x = Math.PI * 0.46;

    this.vortexGroup.add(this.vortexCore, this.vortexRingA, this.vortexRingB);
    this.vortexGroup.position.set(-1.6, 0.1, -4.5);
    this.vortexGroup.rotation.x = 0.55;
    this.vortexGroup.visible = false;
    this.scene.add(this.vortexGroup);
  }

  // 3D WORLD 4: Celestial Crystal Orrery
  _initCelestialOrrery() {
    this.orreryGroup = new THREE.Group();

    this.orreryRingMat = new THREE.ShaderMaterial({
      vertexShader: ETHEREAL_POLY_VERTEX_SHADER,
      fragmentShader: ETHEREAL_POLY_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color('#fde68a') },
        uColorB: { value: new THREE.Color('#38bdf8') },
        uOpacity: { value: 0.0 },
      },
    });

    this.orreryRings = [];
    const ringRadii = [2.2, 3.35, 4.55, 5.75];
    for (let i = 0; i < ringRadii.length; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(ringRadii[i], 0.026 - i * 0.002, 8, 96),
        this.orreryRingMat
      );
      ring.rotation.x = i * 0.72;
      ring.rotation.y = i * 0.55;
      this.orreryGroup.add(ring);
      this.orreryRings.push(ring);
    }

    this.orreryStarMatA = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color('#fff5e6') },
        uColorB: { value: new THREE.Color('#ffd39e') },
        uOpacity: { value: 0.0 },
        uPower: { value: 1.6 },
      },
    });
    this.orreryStarMatB = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color('#67e8f9') },
        uColorB: { value: new THREE.Color('#a78bfa') },
        uOpacity: { value: 0.0 },
        uPower: { value: 1.8 },
      },
    });
    this.orreryStarA = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 18), this.orreryStarMatA);
    this.orreryStarB = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), this.orreryStarMatB);
    this.orreryGroup.add(this.orreryStarA, this.orreryStarB);

    this.orreryShardMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color('#f5d0fe') },
        uColorB: { value: new THREE.Color('#7dd3fc') },
        uOpacity: { value: 0.0 },
        uPower: { value: 2.0 },
      },
    });
    const shardGeo = new THREE.OctahedronGeometry(0.32, 0);
    this.orreryShards = [];
    for (let i = 0; i < 18; i++) {
      const shard = new THREE.Mesh(shardGeo, this.orreryShardMat);
      shard.scale.set(0.65, 1.75 + (i % 3) * 0.45, 0.65);
      shard.userData = {
        orbitRadius: 2.3 + (i % 5) * 0.92,
        orbitSpeed: (0.07 + (i % 4) * 0.03) * (i % 2 === 0 ? 1 : -1),
        inclination: (Math.random() - 0.5) * 1.15,
        phase: (i / 18) * Math.PI * 2,
      };
      this.orreryGroup.add(shard);
      this.orreryShards.push(shard);
    }

    this.orreryGroup.position.set(-1.8, 0.2, -5.0);
    this.orreryGroup.visible = false;
    this.scene.add(this.orreryGroup);
  }

  // 3D WORLD 6: Psychedelic Bioluminescent Mushroom Grove
  _initMushroomGrove() {
    this.mushroomGroup = new THREE.Group();
    this.mushrooms = [];

    // Sculpted graceful parasol mushroom cap profile
    const capPts = [
      new THREE.Vector2(0.01, 0.88),
      new THREE.Vector2(0.42, 0.82),
      new THREE.Vector2(0.95, 0.56),
      new THREE.Vector2(1.42, 0.16),
      new THREE.Vector2(1.56, -0.06),
      new THREE.Vector2(1.18, -0.02),
      new THREE.Vector2(0.45, 0.14),
      new THREE.Vector2(0.16, 0.04),
    ];
    const capGeo = new THREE.LatheGeometry(capPts, 32);

    this.mushroomCapMat = new THREE.ShaderMaterial({
      vertexShader: MUSHROOM_CAP_VERTEX_SHADER,
      fragmentShader: MUSHROOM_CAP_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#c084fc') },
        uColorB: { value: new THREE.Color('#2dd4bf') },
        uColorC: { value: new THREE.Color('#fde047') },
        uOpacity: { value: 0.0 },
      },
    });

    this.mushroomStemMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0.0 },
        uColorA: { value: new THREE.Color('#86efac') },
        uColorB: { value: new THREE.Color('#f5d0fe') },
        uOpacity: { value: 0.0 },
        uPower: { value: 1.85 },
      },
    });

    // 5 organically scattered bioluminescent mushrooms arranged across varied radii & angles
    // (never a row, never a rigid ring) revolving slowly like a glowing constellation wheel
    const DEG = Math.PI / 180;
    const configs = [
      {
        orbitRx: 2.4, orbitRy: 1.55, orbitAngle: 148 * DEG, zBase: -4.2,
        scale: 1.16, capTilt: 0.10, baseTiltZ: 0.52, baseTiltX: -0.18, baseYaw: 0.24,
        phase: 0.0, bend: 0.54, capScaleXZ: 1.06, capScaleY: 0.98,
      },
      {
        orbitRx: 8.0, orbitRy: 4.40, orbitAngle: 22 * DEG, zBase: -5.6,
        scale: 0.96, capTilt: -0.09, baseTiltZ: -0.52, baseTiltX: 0.18, baseYaw: -0.22,
        phase: 1.35, bend: -0.48, capScaleXZ: 1.04, capScaleY: 0.96,
      },
      {
        orbitRx: 7.2, orbitRy: 4.30, orbitAngle: 216 * DEG, zBase: -3.5,
        scale: 1.05, capTilt: 0.11, baseTiltZ: 0.50, baseTiltX: 0.16, baseYaw: 0.18,
        phase: 2.65, bend: 0.50, capScaleXZ: 0.96, capScaleY: 1.10,
      },
      {
        orbitRx: 6.2, orbitRy: 4.40, orbitAngle: 310 * DEG, zBase: -4.8,
        scale: 0.88, capTilt: -0.10, baseTiltZ: -0.54, baseTiltX: -0.21, baseYaw: -0.28,
        phase: 3.90, bend: -0.44, capScaleXZ: 0.98, capScaleY: 1.06,
      },
      {
        orbitRx: 7.0, orbitRy: 4.50, orbitAngle: 88 * DEG, zBase: -6.2,
        scale: 0.84, capTilt: 0.11, baseTiltZ: 0.53, baseTiltX: -0.16, baseYaw: 0.20,
        phase: 5.15, bend: 0.46, capScaleXZ: 1.02, capScaleY: 1.04,
      },
    ];

    configs.forEach((cfg) => {
      const shroom = new THREE.Group();

      // Organic curving stem pivoted around mid-stem so a ~30° tilt feels weightless and balanced
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -1.6, 0),
        new THREE.Vector3(cfg.bend * 0.45, -0.4, cfg.bend * 0.2),
        new THREE.Vector3(cfg.bend * 0.25, 0.9, -cfg.bend * 0.15),
        new THREE.Vector3(0, 2.0, 0),
      ]);
      const stemGeo = new THREE.TubeGeometry(stemCurve, 20, 0.14, 10, false);
      const stem = new THREE.Mesh(stemGeo, this.mushroomStemMat);

      const cap = new THREE.Mesh(capGeo, this.mushroomCapMat);
      cap.position.set(0, 1.92, 0);
      cap.rotation.z = cfg.capTilt;
      cap.scale.set(cfg.capScaleXZ, cfg.capScaleY, cfg.capScaleXZ);

      shroom.add(stem, cap);
      const startX = -0.9 + Math.cos(cfg.orbitAngle) * cfg.orbitRx;
      const startY = 0.15 + Math.sin(cfg.orbitAngle) * cfg.orbitRy;
      shroom.position.set(startX, startY, cfg.zBase);
      shroom.rotation.set(cfg.baseTiltX, cfg.baseYaw, cfg.baseTiltZ);
      shroom.scale.setScalar(cfg.scale);
      shroom.userData = { ...cfg };
      this.mushroomGroup.add(shroom);
      this.mushrooms.push(shroom);
    });

    this.mushroomGroup.visible = false;
    this.scene.add(this.mushroomGroup);
  }

  // 3D WORLD 7: Swaying Weeping Willow Veil & Unfurling Fractal Fern Fronds
  _initWillowVeil() {
    this.willowGroup = new THREE.Group();
    this.willowStrands = [];
    this.fernFronds = [];

    // 1. 12 Cascading translucent weeping willow curtains hanging from above
    const curtainGeo = new THREE.PlaneGeometry(0.95, 12.5, 4, 22);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLOW_RIBBON_VERTEX_SHADER,
        fragmentShader: FLOW_RIBBON_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: i * 0.92 },
          uSwayAmp: { value: 0.78 + (i % 3) * 0.22 },
          uSpeed: { value: 0.15 + (i % 4) * 0.02 },
          uAnchorTop: { value: 1.0 },
          uVeinsFreq: { value: 22.0 },
          uColorA: { value: new THREE.Color('#34d399') },
          uColorB: { value: new THREE.Color('#fde68a') },
          uOpacity: { value: 0.0 },
        },
      });
      const strand = new THREE.Mesh(curtainGeo, mat);
      const xPos = -11.5 + i * 1.95 + (Math.random() - 0.5) * 0.65;
      const yPos = 3.2 + (i % 3) * 0.8;
      const zPos = -4.5 - (i % 4) * 2.8;
      strand.position.set(xPos, yPos, zPos);
      strand.rotation.y = (Math.random() - 0.5) * 0.5;
      strand.scale.set(0.65 + (i % 3) * 0.25, 0.85 + (i % 4) * 0.18, 1);
      this.willowGroup.add(strand);
      this.willowStrands.push({ mesh: strand, mat });
    }

    // 2. 4 Unfurling 3D Fibonacci Spiral Fern Fronds framing the lower-left foreground
    this.fernMat = new THREE.ShaderMaterial({
      vertexShader: ETHEREAL_POLY_VERTEX_SHADER,
      fragmentShader: ETHEREAL_POLY_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color('#86efac') },
        uColorB: { value: new THREE.Color('#38bdf8') },
        uOpacity: { value: 0.0 },
      },
    });

    const frondConfigs = [
      { pos: [-6.8, -5.2, -3.0], rotZ: -0.35, scale: 1.15, phase: 0.0 },
      { pos: [-4.0, -5.8, -5.5], rotZ: -0.15, scale: 1.35, phase: 1.5 },
      { pos: [-8.5, -4.4, -7.0], rotZ: -0.55, scale: 1.0, phase: 3.1 },
      { pos: [0.5, -6.0, -7.8], rotZ: 0.22, scale: 1.1, phase: 4.4 },
    ];

    frondConfigs.forEach((cfg) => {
      const frondGroup = new THREE.Group();
      // Main curving fiddlehead fern spiral spine
      const pts = [];
      for (let k = 0; k <= 24; k++) {
        const u = k / 24;
        const spiralAngle = u * Math.PI * 2.65;
        const curlAmt = Math.pow(u, 2.2) * 1.45;
        const x = Math.sin(u * 1.4) * 1.6 + Math.cos(spiralAngle) * curlAmt * 0.45;
        const y = u * 5.6 + Math.sin(spiralAngle) * curlAmt * 0.42;
        const z = Math.sin(u * Math.PI) * 0.45;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const spineCurve = new THREE.CatmullRomCurve3(pts);
      const spineMesh = new THREE.Mesh(new THREE.TubeGeometry(spineCurve, 32, 0.045, 6, false), this.fernMat);
      frondGroup.add(spineMesh);

      // Pair of delicate branching fern pinnae along the spine
      for (let k = 3; k < 20; k += 2) {
        const u = k / 24;
        const pt = spineCurve.getPoint(u);
        const leafLen = (1.0 - u * 0.72) * 1.15;
        for (const side of [-1, 1]) {
          const pinnaCurve = new THREE.CatmullRomCurve3([
            pt,
            new THREE.Vector3(pt.x + side * leafLen * 0.55, pt.y + 0.22, pt.z + 0.1),
            new THREE.Vector3(pt.x + side * leafLen, pt.y + 0.38, pt.z - 0.08),
          ]);
          const pinnaMesh = new THREE.Mesh(new THREE.TubeGeometry(pinnaCurve, 8, 0.024, 5, false), this.fernMat);
          frondGroup.add(pinnaMesh);
        }
      }

      frondGroup.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      frondGroup.rotation.z = cfg.rotZ;
      frondGroup.scale.setScalar(cfg.scale);
      frondGroup.userData = { ...cfg };
      this.willowGroup.add(frondGroup);
      this.fernFronds.push(frondGroup);
    });

    this.willowGroup.visible = false;
    this.scene.add(this.willowGroup);
  }

  // 3D WORLD 8: Crystalline Icicle Sanctuary (hanging glass icicles + floating ice prism shards)
  _initIcicleSanctuary() {
    this.icicleGroup = new THREE.Group();
    this.icicles = [];
    this.icePrisms = [];

    this.iceCrystalMat = new THREE.ShaderMaterial({
      vertexShader: ICE_CRYSTAL_VERTEX_SHADER,
      fragmentShader: ICE_CRYSTAL_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#bae6fd') },
        uColorB: { value: new THREE.Color('#c4b5fd') },
        uOpacity: { value: 0.0 },
      },
    });

    // 1. 18 Hanging faceted icicle stalactites along the upper frozen canopy
    const icicleGeo = new THREE.ConeGeometry(0.28, 3.6, 6, 1, false);
    for (let i = 0; i < 18; i++) {
      const icicle = new THREE.Mesh(icicleGeo, this.iceCrystalMat);
      icicle.rotation.x = Math.PI; // Point downward
      const lenScale = 0.55 + Math.random() * 1.25;
      const radScale = 0.45 + Math.random() * 0.75;
      icicle.scale.set(radScale, lenScale, radScale);
      const x = -11.5 + i * 1.32 + (Math.random() - 0.5) * 0.5;
      const y = 6.2 - lenScale * 0.9 + (Math.random() - 0.5) * 0.8;
      const z = -2.5 - (i % 4) * 2.6;
      icicle.position.set(x, y, z);
      icicle.userData = { baseY: y, phase: i * 0.85 };
      this.icicleGroup.add(icicle);
      this.icicles.push(icicle);
    }

    // 2. 14 Slowly rotating floating faceted crystal ice prisms drifting in & out of depth
    const prismGeo = new THREE.CylinderGeometry(0.02, 0.36, 1.45, 6);
    for (let i = 0; i < 14; i++) {
      const prism = new THREE.Group();
      const top = new THREE.Mesh(prismGeo, this.iceCrystalMat);
      top.position.y = 0.72;
      const bot = new THREE.Mesh(prismGeo, this.iceCrystalMat);
      bot.rotation.x = Math.PI;
      bot.position.y = -0.72;
      prism.add(top, bot);

      const basePos = new THREE.Vector3(
        -8.5 + (i % 7) * 2.3 + (Math.random() - 0.5) * 1.2,
        -2.8 + Math.random() * 5.2,
        -3.5 - Math.random() * 11
      );
      prism.position.copy(basePos);
      prism.scale.setScalar(0.45 + Math.random() * 0.65);
      prism.userData = {
        basePos,
        spinX: (Math.random() - 0.5) * 0.18,
        spinY: (Math.random() - 0.5) * 0.25,
        phase: Math.random() * Math.PI * 2,
      };
      this.icicleGroup.add(prism);
      this.icePrisms.push(prism);
    }

    this.icicleGroup.visible = false;
    this.scene.add(this.icicleGroup);
  }

  // 3D WORLD 9: Grand Tilted Spiral Galaxy (2-arm barred spiral cloud + luminous core + outer dust halo)
  _initSpiralGalaxy() {
    this.galaxyGroup = new THREE.Group();
    this.galaxyPivot = new THREE.Group();
    this.galaxyPivot.rotation.set(1.08, 0.16, -0.22);
    this.galaxyGroup.add(this.galaxyPivot);

    // 1. 2,000-star 2-arm logarithmic spiral particle cloud
    const starCount = 2000;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const coreCol = new THREE.Color('#fff4d6');
    const armColA = new THREE.Color('#7dd3fc');
    const armColB = new THREE.Color('#c084fc');
    const c = new THREE.Color();

    for (let i = 0; i < starCount; i++) {
      const arm = i % 2;
      const rNorm = Math.pow(Math.random(), 1.35);
      const r = 0.25 + rNorm * 6.4;
      const spiralTwist = r * 0.92;
      const armAngle = arm * Math.PI + spiralTwist;
      const spread = (0.18 + rNorm * 0.92) * (Math.random() - 0.5) * 1.45;
      const angle = armAngle + spread;
      const diskThickness = (1.0 - rNorm * 0.72) * (Math.random() - 0.5) * 0.62;

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = diskThickness;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      c.copy(coreCol).lerp(arm === 0 ? armColA : armColB, Math.min(1, rNorm * 1.15));
      const lum = 0.55 + Math.random() * 0.45;
      colors[i * 3] = c.r * lum;
      colors[i * 3 + 1] = c.g * lum;
      colors[i * 3 + 2] = c.b * lum;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.galaxyStarsMat = new THREE.PointsMaterial({
      map: this.glowTex,
      size: 0.24,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.galaxyStars = new THREE.Points(starGeo, this.galaxyStarsMat);
    this.galaxyPivot.add(this.galaxyStars);

    // 2. Translucent glowing oblate galactic core bulge
    const coreGeo = new THREE.SphereGeometry(1.15, 28, 22);
    coreGeo.scale(1.35, 0.48, 1.0);
    this.galaxyCoreMat = new THREE.ShaderMaterial({
      vertexShader: ICE_CRYSTAL_VERTEX_SHADER,
      fragmentShader: `
        precision highp float;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        void main() {
          vec3 n = normalize(vNormal);
          vec3 v = normalize(vViewPos);
          float facing = pow(max(abs(dot(n, v)), 0.0), 1.45);
          vec3 col = mix(uColorB, uColorA, facing) * (0.7 + 0.8 * facing);
          float alpha = clamp(facing * 0.78 * uOpacity, 0.0, 0.85);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color('#fff7d6') },
        uColorB: { value: new THREE.Color('#818cf8') },
        uOpacity: { value: 0.0 },
      },
    });
    this.galaxyCore = new THREE.Mesh(coreGeo, this.galaxyCoreMat);
    this.galaxyPivot.add(this.galaxyCore);

    // 3. Soft outer gossamer halo ring
    const haloGeo = new THREE.TorusGeometry(4.4, 0.04, 10, 84);
    haloGeo.rotateX(Math.PI / 2);
    this.galaxyHaloMat = new THREE.MeshBasicMaterial({
      color: 0xa5b4fc,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.galaxyHalo = new THREE.Mesh(haloGeo, this.galaxyHaloMat);
    this.galaxyPivot.add(this.galaxyHalo);

    this.galaxyGroup.visible = false;
    this.scene.add(this.galaxyGroup);
  }

  // 3D WORLD 10: Luminous Sculpted Hearts (3 translucent ribbon-light & crystalline sculpted hearts with calm heartbeat)
  _initLuminousHearts() {
    this.heartsGroup = new THREE.Group();
    this.sculptedHearts = [];

    // Smooth parametric 3D sculptural heart curve (classic curve + gentle 3D z-undulation)
    const outerPts = [];
    const innerPts = [];
    const steps = 64;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(a), 3) * 0.095;
      const hy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.095;
      const hz = Math.sin(a * 2) * 0.22;
      outerPts.push(new THREE.Vector3(hx, hy, hz));
      innerPts.push(new THREE.Vector3(hx * 0.68, hy * 0.68, -hz * 0.85));
    }
    const outerCurve = new THREE.CatmullRomCurve3(outerPts, true);
    const innerCurve = new THREE.CatmullRomCurve3(innerPts, true);
    const outerTubeGeo = new THREE.TubeGeometry(outerCurve, 96, 0.055, 10, true);
    const innerTubeGeo = new THREE.TubeGeometry(innerCurve, 76, 0.032, 8, true);

    // Beveled translucent crystalline inner heart core
    const heartShape = new THREE.Shape();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const sx = 16 * Math.pow(Math.sin(a), 3) * 0.052;
      const sy = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 0.052;
      if (i === 0) heartShape.moveTo(sx, sy);
      else heartShape.lineTo(sx, sy);
    }
    const coreGeo = new THREE.ExtrudeGeometry(heartShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.10,
      bevelSegments: 3,
      curveSegments: 16,
    });
    coreGeo.center();

    this.heartRibbonMat = new THREE.ShaderMaterial({
      vertexShader: ICE_CRYSTAL_VERTEX_SHADER,
      fragmentShader: ICE_CRYSTAL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#fb7185') },
        uColorB: { value: new THREE.Color('#fbcfe8') },
        uOpacity: { value: 0.0 },
      },
    });

    this.heartCoreMat = new THREE.MeshPhysicalMaterial({
      color: 0xfb7185,
      emissive: 0xec4899,
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const configs = [
      { basePos: new THREE.Vector3(-1.4, 0.35, -7.2), scale: 1.38, phase: 0.0, rotSpeed: 0.13 },
      { basePos: new THREE.Vector3(-5.8, 2.25, -11.5), scale: 0.78, phase: 2.1, rotSpeed: -0.16 },
      { basePos: new THREE.Vector3(2.8, -1.95, -13.0), scale: 0.66, phase: 4.3, rotSpeed: 0.11 },
    ];

    for (let i = 0; i < configs.length; i++) {
      const cfg = configs[i];
      const holder = new THREE.Group();
      const outerMesh = new THREE.Mesh(outerTubeGeo, this.heartRibbonMat);
      const innerMesh = new THREE.Mesh(innerTubeGeo, this.heartRibbonMat);
      innerMesh.rotation.y = 0.28;
      const coreMesh = new THREE.Mesh(coreGeo, this.heartCoreMat);
      holder.add(outerMesh, innerMesh, coreMesh);
      holder.position.copy(cfg.basePos);
      holder.scale.setScalar(cfg.scale);
      holder.userData = {
        basePos: cfg.basePos,
        baseScale: cfg.scale,
        phase: cfg.phase,
        rotSpeed: cfg.rotSpeed,
        innerMesh,
      };
      this.heartsGroup.add(holder);
      this.sculptedHearts.push(holder);
    }

    this.heartsGroup.visible = false;
    this.scene.add(this.heartsGroup);
  }

  // 3D WORLD 11: Real-Sky Circumpolar Star-Map Constellations (8 iconic astronomically recognizable
  // constellations turning naturally in a loose celestial wheel centered on Polaris / North Star)
  _initConstellations() {
    this.constellationGroup = new THREE.Group();
    // Single celestial-dome pivot centered on Polaris so all constellations turn naturally with the sky wheel
    this.constellationWheel = new THREE.Group();
    this.constellationGroup.add(this.constellationWheel);
    this.constellationItems = [];

    // Authentic stellar spectral tints (O/B sapphire-white, A pure white, F cream-gold, K amber-orange, M ruby-orange)
    const S_BLUE   = '#b8dcff';
    const S_WHITE  = '#f4f8ff';
    const S_CREAM  = '#fff3d6';
    const S_GOLD   = '#ffd28a';
    const S_ORANGE = '#ff9c63';
    const S_RUBY   = '#ff744d';
    const S_NEBULA = '#f5b8e8';

    // 8 real constellations arranged loosely around Polaris (0, 0) at varied organic radii (never a rigid circle
    // and never rows): Little Dipper anchors directly on Polaris; Big Dipper & Cassiopeia sit opposite across
    // the pole (with Dubhe & Merak perpetually pointing straight at Polaris!); outer constellations sweep wide arcs.
    // Each star entry: [x, y, z, size(magnitude), hexColor, flare(0..1)]
    const DEG = Math.PI / 180;
    const defs = [
      {
        // The Little Dipper (Ursa Minor — Polaris sits at exact rotational hub (0, 0) while the cup pivots around it!)
        name: 'Little Dipper',
        orbitRadius: 0.0,
        orbitAngle: 0.0,
        zOffset: 0.25,
        baseRotZ: 0.0,
        scale: 1.05,
        stars: [
          [ 0.00,  0.00, 0.14, 1.50, S_CREAM,  1.00], // 0: Polaris (radiant North Star hub!)
          [ 0.78, -0.22, 0.04, 0.66, S_BLUE,   0.14], // 1: Yildun
          [ 1.46, -0.58, 0.00, 0.68, S_CREAM,  0.16], // 2: Epsilon UMi
          [ 2.08, -0.92, -0.02, 0.68, S_WHITE, 0.16], // 3: Zeta UMi
          [ 2.26, -1.62, -0.04, 0.58, S_CREAM, 0.10], // 4: Eta UMi (faintest bowl corner)
          [ 3.02, -1.44, 0.02, 0.86, S_WHITE,  0.34], // 5: Pherkad
          [ 2.94, -0.64, 0.06, 1.14, S_ORANGE, 0.74], // 6: Kochab (warm orange Guardian of the Pole!)
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
      },
      {
        // The Big Dipper (Ursa Major — inner-mid arc; Merak -> Dubhe pointer stars aimed straight at Polaris!)
        name: 'Big Dipper',
        orbitRadius: 5.5,
        orbitAngle: 218 * DEG,
        zOffset: 0.45,
        baseRotZ: -0.68, // Locks Merak -> Dubhe pointer vector directly toward Polaris (0, 0)
        scale: 1.12,
        stars: [
          [-2.35,  0.30, 0.04, 1.12, S_BLUE,   0.68], // 0: Alkaid (handle tip)
          [-1.50,  0.68, 0.05, 1.06, S_WHITE,  0.58], // 1: Mizar (handle bend)
          [-0.74,  0.50, 0.07, 1.20, S_WHITE,  0.78], // 2: Alioth (brightest Big Dipper star)
          [-0.02,  0.14, 0.02, 0.74, S_WHITE,  0.18], // 3: Megrez (famously dimmer bowl join)
          [ 0.30, -0.78, 0.00, 0.96, S_WHITE,  0.44], // 4: Phecda (lower inner bowl)
          [ 1.52, -0.66, 0.03, 1.04, S_BLUE,   0.56], // 5: Merak (lower pointer star)
          [ 1.76,  0.36, 0.08, 1.24, S_GOLD,   0.84], // 6: Dubhe (warm golden upper pointer star!)
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
      },
      {
        // Cassiopeia (The Queen — directly opposite Big Dipper across Polaris, crisp asymmetric "W")
        name: 'Cassiopeia',
        orbitRadius: 5.1,
        orbitAngle: 44 * DEG,
        zOffset: -0.35,
        baseRotZ: -0.72,
        scale: 1.06,
        stars: [
          [-2.08,  0.38, 0.03, 1.02, S_CREAM,  0.55], // 0: Caph
          [-1.08, -0.52, 0.06, 1.14, S_GOLD,   0.72], // 1: Schedar (warm K0 giant)
          [ 0.02,  0.24, 0.05, 1.10, S_BLUE,   0.68], // 2: Gamma Cassiopeiae
          [ 0.98, -0.58, 0.02, 0.94, S_WHITE,  0.42], // 3: Ruchbah
          [ 2.12,  0.16, 0.00, 0.84, S_BLUE,   0.26], // 4: Segin
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
      },
      {
        // Cygnus (The Northern Cross / Celestial Swan — soaring along upper-left mid-outer Milky Way arc)
        name: 'Cygnus',
        orbitRadius: 7.4,
        orbitAngle: 116 * DEG,
        zOffset: -0.65,
        baseRotZ: -0.42,
        scale: 1.08,
        stars: [
          [ 0.00,  2.02, 0.08, 1.38, S_WHITE,  0.96], // 0: Deneb (brilliant luminous tail star!)
          [ 0.00,  0.42, 0.05, 1.08, S_CREAM,  0.62], // 1: Sadr (central heart)
          [ 0.00, -1.78, 0.03, 0.94, S_GOLD,   0.46], // 2: Albireo (warm golden beak)
          [-1.24,  0.66, 0.04, 0.98, S_GOLD,   0.48], // 3: Gienah (inner left wing)
          [-2.28,  0.18, 0.00, 0.76, S_CREAM,  0.18], // 4: Zeta Cygni (outer left wing)
          [ 1.22,  0.72, 0.04, 0.94, S_BLUE,   0.42], // 5: Fawaris / Delta (inner right wing)
          [ 2.22,  0.36, 0.00, 0.74, S_CREAM,  0.16], // 6: Kappa Cygni (outer right wing)
        ],
        edges: [[0, 1], [1, 2], [4, 3], [3, 1], [1, 5], [5, 6]],
      },
      {
        // Leo (The Lion — iconic backwards "?" Sickle & triangle hindquarters on a loose wide western arc)
        name: 'Leo',
        orbitRadius: 8.7,
        orbitAngle: 168 * DEG,
        zOffset: 0.70,
        baseRotZ: 0.24,
        scale: 1.06,
        stars: [
          [-1.38, -0.58, 0.06, 1.34, S_BLUE,   0.92], // 0: Regulus (bright sapphire heart)
          [-1.44,  0.08, 0.02, 0.76, S_WHITE,  0.18], // 1: Eta Leonis
          [-1.12,  0.64, 0.04, 1.08, S_GOLD,   0.62], // 2: Algieba (golden-orange giant)
          [-1.32,  1.18, 0.00, 0.74, S_CREAM,  0.15], // 3: Adhafera
          [-1.76,  1.38, -0.02, 0.78, S_GOLD,  0.20], // 4: Rasalas
          [-2.08,  1.02, -0.04, 0.82, S_GOLD,  0.24], // 5: Algenubi
          [ 0.64,  0.54, 0.03, 0.92, S_WHITE,  0.40], // 6: Zosma
          [ 0.60, -0.44, -0.02, 0.78, S_WHITE, 0.20], // 7: Chertan
          [ 2.02, -0.06, 0.05, 1.14, S_BLUE,   0.72], // 8: Denebola (bright tail star)
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [0, 7], [6, 7], [6, 8], [7, 8]],
      },
      {
        // Scorpius (The Scorpion — wide southern outer arc with fiery red Antares & sweeping J-hook stinger)
        name: 'Scorpius',
        orbitRadius: 9.6,
        orbitAngle: 266 * DEG,
        zOffset: -0.45,
        baseRotZ: 0.16,
        scale: 1.08,
        stars: [
          [-1.66,  1.38, 0.02, 0.90, S_BLUE,   0.35], // 0: Graffias (Acrab)
          [-1.92,  0.80, 0.04, 0.96, S_BLUE,   0.45], // 1: Dschubba
          [-1.76,  0.22, 0.00, 0.78, S_BLUE,   0.20], // 2: Pi Scorpii
          [-1.12,  0.84, 0.03, 0.78, S_WHITE,  0.20], // 3: Sigma Scorpii (Alniyat)
          [-0.60,  0.62, 0.08, 1.46, S_RUBY,   1.00], // 4: Antares (fiery red supergiant heart!)
          [-0.26,  0.20, 0.02, 0.80, S_BLUE,   0.22], // 5: Tau Scorpii
          [ 0.10, -0.46, 0.00, 0.94, S_GOLD,   0.42], // 6: Epsilon Scorpii (Larawag)
          [ 0.50, -1.24, -0.02, 0.82, S_CREAM, 0.22], // 7: Zeta Scorpii
          [ 1.18, -1.44, 0.02, 1.00, S_CREAM,  0.52], // 8: Sargas
          [ 1.82, -1.04, 0.06, 1.26, S_BLUE,   0.85], // 9: Shaula (bright stinger!)
          [ 1.58, -0.82, 0.03, 0.86, S_BLUE,   0.30], // 10: Lesath
        ],
        edges: [[0, 3], [1, 3], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10]],
      },
      {
        // Orion (The Hunter — Betelgeuse, Bellatrix, crisp 3-star Belt, rosy Sword Nebula & Rigel!)
        name: 'Orion',
        orbitRadius: 8.5,
        orbitAngle: 314 * DEG,
        zOffset: 0.55,
        baseRotZ: -0.28,
        scale: 1.10,
        stars: [
          [-1.08,  1.56, 0.08, 1.44, S_RUBY,   1.00], // 0: Betelgeuse (fiery red-orange shoulder!)
          [ 0.98,  1.32, 0.04, 1.08, S_BLUE,   0.64], // 1: Bellatrix (blue-white shoulder)
          [-0.08,  2.02, 0.00, 0.74, S_BLUE,   0.18], // 2: Meissa (head)
          [-0.46, -0.10, 0.05, 1.06, S_BLUE,   0.60], // 3: Alnitak (left belt)
          [ 0.02,  0.02, 0.06, 1.16, S_BLUE,   0.74], // 4: Alnilam (bright center belt)
          [ 0.48,  0.14, 0.04, 0.98, S_BLUE,   0.48], // 5: Mintaka (right belt)
          [-0.90, -1.62, 0.03, 1.00, S_BLUE,   0.52], // 6: Saiph (left foot)
          [ 1.14, -1.52, 0.09, 1.46, S_BLUE,   1.00], // 7: Rigel (brilliant sapphire-white foot!)
          [-0.18, -0.60, 0.04, 0.82, S_NEBULA, 0.34], // 8: Orion Nebula (M42 soft rosy sword glow)
          [-0.14, -0.94, 0.02, 0.74, S_BLUE,   0.18], // 9: Hatysa (sword tip)
        ],
        edges: [[0, 2], [1, 2], [0, 1], [0, 3], [1, 5], [3, 4], [4, 5], [3, 6], [5, 7], [6, 7], [4, 8], [8, 9]],
      },
      {
        // Crux (The Southern Cross — jewel-like kite cross in the open eastern mid-outer pocket)
        name: 'Crux',
        orbitRadius: 7.7,
        orbitAngle: 358 * DEG,
        zOffset: -0.25,
        baseRotZ: -0.18,
        scale: 1.02,
        stars: [
          [ 0.08,  1.48, 0.06, 1.24, S_ORANGE, 0.84], // 0: Gacrux (warm red-orange top!)
          [-0.14, -1.48, 0.08, 1.38, S_BLUE,   0.96], // 1: Acrux (brilliant blue-white foot!)
          [ 1.06,  0.24, 0.06, 1.28, S_BLUE,   0.88], // 2: Mimosa (bright east arm)
          [-0.98,  0.44, 0.03, 0.94, S_BLUE,   0.42], // 3: Imai (west arm)
          [-0.48, -0.36, 0.01, 0.70, S_GOLD,   0.16], // 4: Ginan (Epsilon Crucis tucked inside!)
        ],
        edges: [[0, 1], [2, 3]],
      },
    ];

    const c = new THREE.Color();

    for (let d = 0; d < defs.length; d++) {
      const def = defs[d];
      const itemGroup = new THREE.Group();
      const linePositions = [];
      const lineProgress = [];
      const lineSeeds = [];
      const starPositions = [];
      const starSizes = [];
      const starColors = [];
      const starPhases = [];
      const starFlares = [];

      for (let s = 0; s < def.stars.length; s++) {
        const [sx, sy, sz, sSize, sHex, sFlare] = def.stars[s];
        starPositions.push(sx, sy, sz);
        starSizes.push(sSize);
        c.set(sHex);
        starColors.push(c.r, c.g, c.b);
        starPhases.push(d * 2.13 + s * 1.37);
        starFlares.push(sFlare);
      }
      for (let e = 0; e < def.edges.length; e++) {
        const [aIdx, bIdx] = def.edges[e];
        const pa = def.stars[aIdx];
        const pb = def.stars[bIdx];
        const seed = (d * 0.23 + e * 0.11) % 1.0;
        linePositions.push(pa[0], pa[1], pa[2], pb[0], pb[1], pb[2]);
        lineProgress.push(0.0, 1.0);
        lineSeeds.push(seed, seed);
      }

      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
      lineGeo.setAttribute('aProgress', new THREE.Float32BufferAttribute(lineProgress, 1));
      lineGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(lineSeeds, 1));

      const lineMat = new THREE.ShaderMaterial({
        vertexShader: CONSTELLATION_LINE_VERTEX_SHADER,
        fragmentShader: CONSTELLATION_LINE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color('#fef08a') },
          uColorB: { value: new THREE.Color('#7dd3fc') },
          uOpacity: { value: 0.0 },
        },
      });
      const lines = new THREE.LineSegments(lineGeo, lineMat);
      itemGroup.add(lines);

      const starGeo = new THREE.BufferGeometry();
      starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
      starGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(starSizes, 1));
      starGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(starColors, 3));
      starGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(starPhases, 1));
      starGeo.setAttribute('aFlare', new THREE.Float32BufferAttribute(starFlares, 1));

      const starMat = new THREE.ShaderMaterial({
        vertexShader: CONSTELLATION_STAR_VERTEX_SHADER,
        fragmentShader: CONSTELLATION_STAR_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: this.renderer ? this.renderer.getPixelRatio() : 1.0 },
          uOpacity: { value: 0.0 },
        },
      });
      const stars = new THREE.Points(starGeo, starMat);
      itemGroup.add(stars);

      const lx = Math.cos(def.orbitAngle) * def.orbitRadius;
      const ly = Math.sin(def.orbitAngle) * def.orbitRadius;
      itemGroup.position.set(lx, ly, def.zOffset);
      itemGroup.rotation.z = def.baseRotZ;
      itemGroup.scale.setScalar(def.scale);
      this.constellationWheel.add(itemGroup);
      this.constellationItems.push({
        name: def.name,
        group: itemGroup,
        lineMat,
        starMat,
        localX: lx,
        localY: ly,
        zOffset: def.zOffset,
        orbitRadius: def.orbitRadius,
        phase: d * 1.45 + 0.6,
        curMoonDim: 1.0,
      });
    }

    // Subtle background celestial astrolabe arcs centered right on Polaris
    this.astrolabeMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.astrolabeRingA = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.015, 8, 96), this.astrolabeMat);
    this.astrolabeRingA.position.set(-2.2, 0.45, -13.5);
    this.astrolabeRingB = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.013, 8, 84), this.astrolabeMat);
    this.astrolabeRingB.position.set(-2.2, 0.45, -13.5);
    this.astrolabeRingB.rotation.set(0.58, 0.42, 0.2);
    this.constellationGroup.add(this.astrolabeRingA, this.astrolabeRingB);

    this.constellationGroup.visible = false;
    this.scene.add(this.constellationGroup);
  }

  // 3D WORLD 12: Solar Eclipse & Diamond Corona (dark velvety moon + sweeping plasma corona + orbiting diamond flare)
  _initSolarEclipse() {
    this.eclipseGroup = new THREE.Group();

    // 1. Procedural solar corona streamer & diamond-ring disc
    const coronaGeo = new THREE.PlaneGeometry(11.6, 11.6);
    this.eclipseCoronaMat = new THREE.ShaderMaterial({
      vertexShader: ECLIPSE_CORONA_VERTEX_SHADER,
      fragmentShader: ECLIPSE_CORONA_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorCore: { value: new THREE.Color('#fef3c7') },
        uColorHalo: { value: new THREE.Color('#f59e0b') },
        uOpacity: { value: 0.0 },
      },
    });
    this.eclipseCorona = new THREE.Mesh(coronaGeo, this.eclipseCoronaMat);
    this.eclipseGroup.add(this.eclipseCorona);

    // 2. Dark velvety eclipsing lunar disc (deep twilight matte sphere so silhouette feels tactile)
    const moonGeo = new THREE.SphereGeometry(1.75, 40, 32);
    this.eclipseMoonMat = new THREE.MeshStandardMaterial({
      color: 0x05070e,
      emissive: 0x070a14,
      emissiveIntensity: 0.35,
      roughness: 0.92,
      metalness: 0.08,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.eclipseMoon = new THREE.Mesh(moonGeo, this.eclipseMoonMat);
    this.eclipseMoon.position.z = 0.06;
    this.eclipseGroup.add(this.eclipseMoon);

    // 3. Delicate prominence limb ring
    const rimGeo = new THREE.TorusGeometry(1.77, 0.024, 10, 80);
    this.eclipseRimMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.eclipseRim = new THREE.Mesh(rimGeo, this.eclipseRimMat);
    this.eclipseRim.position.z = 0.08;
    this.eclipseGroup.add(this.eclipseRim);

    this.eclipseGroup.visible = false;
    this.scene.add(this.eclipseGroup);
  }

  // 3D WORLD 13: Gliding Bioluminescent Manta Ray (1 hero + 1 distant companion sculpting diamond wings & whip tail)
  _initMantaRay() {
    this.mantaGroup = new THREE.Group();
    this.mantas = [];

    // Sculpt a subdivided PlaneGeometry into a graceful diamond-wing manta ray with cephalic fins & whip tail
    const geo = new THREE.PlaneGeometry(5.6, 4.4, 34, 24);
    geo.rotateX(-Math.PI / 2); // Lie flat in XZ plane (+z nose, -z tail, +-x wings)
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / 2.8; // -1..1 across wingspan
      const v = pos.getZ(i) / 2.2; // -1 (tail tip) .. +1 (cephalic nose)
      const au = Math.abs(u);

      // Compute graceful tapered wingspan silhouette along body length v
      let spanProfile = 0.0;
      if (v > 0.45) {
        // Forward head & twin cephalic horn fins
        const headT = (v - 0.45) / 0.55;
        const horn = Math.exp(-Math.pow((au - 0.24) * 5.2, 2)) * 0.22 * (1.0 - headT * 0.3);
        spanProfile = Math.max(0.06, (1.0 - headT * 0.72) * 0.38 + horn);
      } else if (v > -0.32) {
        // Swept diamond pectoral wings peaking near v = 0.08
        const wingT = THREE.MathUtils.clamp((v + 0.32) / 0.77, 0, 1); // 0..1 back-to-front of wings
        spanProfile = 0.14 + Math.pow(Math.max(0, Math.sin(wingT * Math.PI)), 0.72) * 0.88;
      } else {
        // Slender tapering body transitioning into delicate whip tail
        const tailT = Math.max(0, (v + 1.0) / 0.68); // 0 at tip .. 1 at wing root
        spanProfile = 0.014 + Math.pow(tailT, 2.35) * 0.16;
      }

      const nx = u * 2.85 * spanProfile;
      // Sweep outer wingtips gracefully backward
      const sweepZ = -Math.pow(au, 1.55) * 0.55 * (v > -0.35 ? 1.0 : 0.0);
      const nz = v * 2.45 + sweepZ;
      // Subtle organic dorsal arch across central body spine
      const bodyArch = Math.exp(-au * au * 4.5) * Math.max(0, 1.0 - Math.abs(v - 0.08) * 1.6) * 0.22;
      pos.setXYZ(i, nx, bodyArch, nz);
    }
    geo.computeVertexNormals();

    // Subtle dorsal bioluminescent spine filament curve
    const spinePts = [
      new THREE.Vector3(0, 0.24, 1.15),
      new THREE.Vector3(0, 0.27, 0.25),
      new THREE.Vector3(0, 0.14, -0.85),
      new THREE.Vector3(0, 0.02, -2.35),
    ];
    const spineGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spinePts), 32, 0.026, 6, false);

    const configs = [
      { scale: 1.12, phase: 0.0, offset: new THREE.Vector3(-2.4,  0.9, -7.8), radiusX: 5.2, radiusY: 1.9, radiusZ: 3.6, speed: 0.12 },
      { scale: 0.68, phase: Math.PI, offset: new THREE.Vector3( 2.2, -1.5, -13.2), radiusX: 5.8, radiusY: 1.7, radiusZ: 3.2, speed: 0.095 },
    ];

    for (let i = 0; i < configs.length; i++) {
      const cfg = configs[i];
      const mat = new THREE.ShaderMaterial({
        vertexShader: MANTA_VERTEX_SHADER,
        fragmentShader: MANTA_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: cfg.phase },
          uColorBody: { value: new THREE.Color('#0284c7') },
          uColorGlow: { value: new THREE.Color('#38bdf8') },
          uOpacity: { value: 0.0 },
        },
      });
      const spineMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const holder = new THREE.Group();
      const bodyMesh = new THREE.Mesh(geo, mat);
      const spineMesh = new THREE.Mesh(spineGeo, spineMat);
      holder.add(bodyMesh, spineMesh);
      holder.scale.setScalar(cfg.scale);
      holder.userData = { cfg, mat, spineMat };
      this.mantaGroup.add(holder);
      this.mantas.push(holder);
    }

    this.mantaGroup.visible = false;
    this.scene.add(this.mantaGroup);
  }

  // 3D WORLD 14: Floating Champagne-Gold Musical Notes (single, dual & triple staff notes drifting aimlessly into a loose heart)
  _initMusicalNotes() {
    this.melodyGroup = new THREE.Group();
    this.melodyNotes = [];
    this.melodyLocalTime = 0;

    // 1. Procedural satin-brushed champagne-gold metallic albedo texture
    const goldCanvas = document.createElement('canvas');
    goldCanvas.width = 256;
    goldCanvas.height = 256;
    const gCtx = goldCanvas.getContext('2d');
    const gGrad = gCtx.createLinearGradient(0, 0, 256, 256);
    gGrad.addColorStop(0.0, '#fffaf0');
    gGrad.addColorStop(0.28, '#f6dfb2');
    gGrad.addColorStop(0.58, '#e6c27a');
    gGrad.addColorStop(0.84, '#f3d8a0');
    gGrad.addColorStop(1.0, '#d8ae62');
    gCtx.fillStyle = gGrad;
    gCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const sheen = 0.04 + 0.05 * Math.sin(y * 0.22);
      gCtx.fillStyle = `rgba(255, 250, 238, ${sheen})`;
      gCtx.fillRect(0, y, 256, 1);
    }
    const champagneTex = new THREE.CanvasTexture(goldCanvas);
    champagneTex.colorSpace = THREE.SRGBColorSpace;
    champagneTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    champagneTex.needsUpdate = true;
    this._ownedTextures.push(champagneTex);

    // 2. Sculpted champagne-gold body material + luminous pearl-gold Fresnel rim glow
    this.noteGoldMat = new THREE.MeshStandardMaterial({
      map: champagneTex,
      color: 0xfbe9c7,
      emissive: 0xd9a857,
      emissiveIntensity: 0.44,
      roughness: 0.24,
      metalness: 0.68,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.noteGlowMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 1.0 },
        uColorA: { value: new THREE.Color('#fff4d6') },
        uColorB: { value: new THREE.Color('#e8be72') },
        uOpacity: { value: 0.0 },
        uPower: { value: 2.35 },
      },
    });

    // 3. Shared calligraphic 3D note primitives (oval notehead, slender stem, curved S-flag, beveled beam)
    const headGeo = new THREE.SphereGeometry(0.24, 18, 14);
    headGeo.scale(1.32, 0.90, 0.62);
    headGeo.rotateZ(0.36);

    const stemGeo = new THREE.CylinderGeometry(0.036, 0.042, 1.0, 10);

    // Sculpted sweeping calligraphic eighth-note flag (origin at top of stem)
    const flagShape = new THREE.Shape();
    flagShape.moveTo(0.0, 0.02);
    flagShape.bezierCurveTo(0.24, -0.06, 0.56, -0.28, 0.50, -0.66);
    flagShape.bezierCurveTo(0.46, -0.84, 0.34, -0.96, 0.22, -1.02);
    flagShape.bezierCurveTo(0.32, -0.84, 0.38, -0.66, 0.34, -0.48);
    flagShape.bezierCurveTo(0.29, -0.30, 0.14, -0.18, 0.0, -0.15);
    flagShape.closePath();

    const flagGeo = new THREE.ExtrudeGeometry(flagShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 2,
      curveSegments: 14,
    });
    flagGeo.translate(0, 0, -0.025);

    const beamUnitGeo = new THREE.BoxGeometry(1.0, 0.145, 0.095);

    // Helper: add a gold solid mesh + subtle luminous champagne-pearl Fresnel rim shell
    const addGoldPart = (parent, geo, px, py, pz, sx = 1, sy = 1, sz = 1, rz = 0) => {
      const solid = new THREE.Mesh(geo, this.noteGoldMat);
      solid.position.set(px, py, pz);
      solid.scale.set(sx, sy, sz);
      solid.rotation.z = rz;
      parent.add(solid);

      const rim = new THREE.Mesh(geo, this.noteGlowMat);
      rim.position.set(px, py, pz);
      rim.scale.set(sx * 1.07, sy * 1.07, sz * 1.12);
      rim.rotation.z = rz;
      parent.add(rim);
    };

    // Helper: connect a sequence of noteheads [{x, y}] with vertical stems and a slanted top beam (plus optional sub-beam)
    const buildBeamedPhrase = (heads, stemBaseLen, addSubBeam = false) => {
      const g = new THREE.Group();
      const first = heads[0];
      const last = heads[heads.length - 1];
      const slope = (last.y - first.y) / Math.max(Math.abs(last.x - first.x), 0.001);
      // Ensure every stem clears its notehead comfortably even on arched middle notes
      let topOffset = stemBaseLen;
      for (let i = 0; i < heads.length; i++) {
        const lineY = first.y + (heads[i].x - first.x) * slope + topOffset;
        const needed = heads[i].y + 0.88 - lineY;
        if (needed > 0) topOffset += needed;
      }

      const stemOffsetX = 0.255;
      const topPts = [];
      for (let i = 0; i < heads.length; i++) {
        const h = heads[i];
        addGoldPart(g, headGeo, h.x, h.y, 0);
        const sx = h.x + stemOffsetX;
        const topY = first.y + (h.x - first.x) * slope + topOffset;
        const stemH = Math.max(0.75, topY - h.y);
        addGoldPart(g, stemGeo, sx, h.y + stemH * 0.5, 0, 1, stemH, 1, 0);
        topPts.push({ x: sx, y: topY });
      }

      const pA = topPts[0];
      const pB = topPts[topPts.length - 1];
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const beamLen = Math.hypot(dx, dy) + 0.085;
      const beamAng = Math.atan2(dy, dx);
      const midX = (pA.x + pB.x) * 0.5;
      const midY = (pA.y + pB.y) * 0.5;

      addGoldPart(g, beamUnitGeo, midX, midY, 0, beamLen, 1.0, 1.0, beamAng);
      if (addSubBeam) {
        addGoldPart(g, beamUnitGeo, midX, midY - 0.22, 0, beamLen * 0.96, 0.72, 0.92, beamAng);
      }

      // Re-center group visually around its bounding midpoint so 3D rotation pivots cleanly
      const centerX = (first.x + last.x) * 0.5 + 0.08;
      const centerY = ((first.y + last.y) * 0.5 + midY) * 0.5;
      g.children.forEach((child) => {
        child.position.x -= centerX;
        child.position.y -= centerY;
      });
      return g;
    };

    // Helper: assemble one of 6 sculpted note styles (single quarter, single flagged eighth, dual up/down, triple up/arched)
    const buildNoteByStyle = (styleIdx) => {
      if (styleIdx === 0) {
        // Single Quarter Note
        const g = new THREE.Group();
        addGoldPart(g, headGeo, 0, -0.58, 0);
        addGoldPart(g, stemGeo, 0.255, 0.08, 0, 1, 1.32, 1, 0);
        return g;
      }
      if (styleIdx === 1) {
        // Single Flagged Eighth Note
        const g = new THREE.Group();
        addGoldPart(g, headGeo, -0.10, -0.60, 0);
        addGoldPart(g, stemGeo, 0.155, 0.08, 0, 1, 1.36, 1, 0);
        addGoldPart(g, flagGeo, 0.165, 0.74, 0, 1.04, 1.04, 1.0, 0);
        return g;
      }
      if (styleIdx === 2) {
        // Dual Beamed Notes (Rising)
        return buildBeamedPhrase([{ x: -0.44, y: -0.15 }, { x: 0.44, y: 0.16 }], 1.24, false);
      }
      if (styleIdx === 3) {
        // Dual Beamed Notes (Falling with double-bar sixteenth accent)
        return buildBeamedPhrase([{ x: -0.44, y: 0.16 }, { x: 0.44, y: -0.15 }], 1.28, true);
      }
      if (styleIdx === 4) {
        // Triple Beamed Staff Phrase (Ascending Triplet)
        return buildBeamedPhrase(
          [{ x: -0.76, y: -0.22 }, { x: 0.0, y: 0.02 }, { x: 0.76, y: 0.24 }],
          1.28,
          false
        );
      }
      // Style 5: Triple Beamed Staff Phrase (Lyrical Arch / Cadence)
      return buildBeamedPhrase(
        [{ x: -0.76, y: -0.16 }, { x: 0.0, y: 0.18 }, { x: 0.76, y: -0.06 }],
        1.26,
        true
      );
    };

    // 4. Create 20 well-spaced sculpted notes (balanced mix of single, dual & triple phrases)
    //    Each note owns a non-overlapping wide-stage wander cell AND a loose organic heart slot
    const count = 20;
    const styleSequence = [
      1, 2, 0, 4, 1, 3, 5, 0, 2, 1,
      4, 3, 1, 5, 0, 2, 4, 1, 3, 5,
    ];

    // Pre-assign shuffled stratified 5x4 wander grid slots so aimless floating uses the entire canvas cleanly
    const gridSlots = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        gridSlots.push({ col, row });
      }
    }
    // Deterministic harmonious permutation so adjacent heart notes disperse to opposite regions of the canvas
    for (let i = 0; i < count; i++) {
      const styleIdx = styleSequence[i % styleSequence.length];
      const noteMesh = buildNoteByStyle(styleIdx);

      // Evenly distributed loose heart silhouette (offset slightly off the exact 0/PI pinch points for airy spacing)
      const heartTheta = ((i + 0.5) / count) * Math.PI * 2;
      const hxNorm = 16 * Math.pow(Math.sin(heartTheta), 3);
      const hyNorm = 13 * Math.cos(heartTheta) - 5 * Math.cos(2 * heartTheta)
        - 2 * Math.cos(3 * heartTheta) - Math.cos(4 * heartTheta);

      // Loose organic radial variation so the gathered heart feels poetic & airy rather than rigid
      const looseScale = 0.90 + 0.20 * (0.5 + 0.5 * Math.sin(i * 2.71 + 0.8));
      const heartX = hxNorm * 0.295 * looseScale + Math.sin(i * 4.13) * 0.34;
      const heartY = (hyNorm + 1.8) * 0.265 * looseScale + Math.cos(i * 3.17) * 0.30;
      const heartZ = -8.6 + Math.sin(i * 1.9 + 0.4) * 1.7;

      // Stratified wide-canvas wander home cell (permuted across canvas so heart blooms from all directions)
      const slot = gridSlots[(i * 7 + 3) % count];
      const wanderX = -9.0 + (slot.col / 4) * 16.2 + ((i % 2 === 0 ? 1 : -1) * 0.45);
      const wanderY = -3.7 + (slot.row / 3) * 7.2 + ((i % 3 === 0 ? 1 : -1) * 0.28);
      const wanderZ = -11.6 + (i % 5) * 1.35;

      const baseScale = (styleIdx >= 4
        ? (0.68 + (i % 3) * 0.08)
        : (styleIdx >= 2 ? (0.78 + (i % 3) * 0.09) : (0.86 + (i % 3) * 0.10))) * 0.85;

      noteMesh.scale.setScalar(baseScale);
      noteMesh.position.set(wanderX, wanderY, wanderZ);
      this.melodyGroup.add(noteMesh);

      this.melodyNotes.push({
        mesh: noteMesh,
        styleIdx,
        baseScale,
        wanderX,
        wanderY,
        wanderZ,
        heartX,
        heartY,
        heartZ,
        phase: i * 1.17 + 0.4,
        driftFreqX: 0.085 + (i % 5) * 0.016,
        driftFreqY: 0.095 + (i % 4) * 0.018,
        driftFreqZ: 0.062 + (i % 3) * 0.015,
        wanderSpinX: (i % 2 === 0 ? 1 : -1) * (0.09 + (i % 3) * 0.03),
        wanderSpinY: (i % 3 === 0 ? -1 : 1) * (0.14 + (i % 4) * 0.03),
        wanderTiltZ: (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 3) * 0.06),
        gatherDelay: ((i * 5) % count) / count * 0.12 - 0.06,
      });
    }

    this.melodyGroup.visible = false;
    this.scene.add(this.melodyGroup);
  }

  // 3D WORLD 19: Schools of Glass Fish (18 translucent glass fish weaving calmly in a single InstancedMesh)
  _initGlassFish() {
    this.fishGroup = new THREE.Group();
    const count = 12;

    // Sculpt a graceful fusiform glass fish with flared dorsal & forked caudal tail fin (nose at +z, tail at -z)
    const geo = new THREE.SphereGeometry(0.45, 18, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const zn = z / 0.45; // -1 (tail) .. +1 (nose)
      let nx = x * 0.34;
      let ny = y * 0.78;
      let nz = zn * 0.88;

      if (zn < -0.35) {
        // Taper into narrow caudal peduncle, then flare into forked tail fin
        const tailT = (-zn - 0.35) / 0.65; // 0..1
        const pinch = 1.0 - Math.sin(Math.min(tailT * 1.4, 1.0) * Math.PI) * 0.72;
        const flare = Math.pow(tailT, 2.2) * 1.25;
        nx *= Math.max(0.18, 1.0 - tailT * 0.75);
        ny = ny * (pinch + flare);
        nz -= tailT * 0.28;
      } else if (zn > 0.35) {
        // Smooth tapered snout
        const snoutT = (zn - 0.35) / 0.65;
        ny *= (1.0 - snoutT * 0.42);
      }
      // Subtle dorsal crest ridge
      if (y > 0.16 && zn > -0.3 && zn < 0.35) {
        ny += (1.0 - Math.abs(zn) * 2.5) * 0.16;
      }
      pos.setXYZ(i, nx, ny, nz);
    }
    geo.computeVertexNormals();

    // Stratified wide-canvas lanes so every fish glides in open water instead of bunching in one knot
    const seeds = new Float32Array(count);
    this.fishData = [];
    for (let i = 0; i < count; i++) {
      seeds[i] = Math.random();
      const row = i % 3;
      const col = Math.floor(i / 3);
      const fracX = (col / 3) * 2.0 - 1.0; // -1 .. +1 across 4 wide columns
      const fracY = (row - 1);              // -1, 0, +1 across 3 heights
      this.fishData.push({
        phaseOffset: (i / count) * Math.PI * 2.0,
        laneX: fracX * 5.0 + ((i % 2 === 0 ? 1 : -1) * 0.45),
        laneY: fracY * 2.65 + ((col % 2 === 0 ? 1 : -1) * 0.22),
        laneZ: -3.2 + (i % 4) * 2.2,
        scale: 0.74 + (i % 4) * 0.14,
        speedScale: 0.94 + (i % 3) * 0.04,
      });
    }
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));

    this.fishMat = new THREE.ShaderMaterial({
      vertexShader: GLASS_FISH_VERTEX_SHADER,
      fragmentShader: GLASS_FISH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#38bdf8') },
        uColorB: { value: new THREE.Color('#e0f2fe') },
        uOpacity: { value: 0.0 },
      },
    });

    this.fishMesh = new THREE.InstancedMesh(geo, this.fishMat, count);
    this.fishMesh.frustumCulled = false;
    this.fishGroup.add(this.fishMesh);

    this.fishGroup.visible = false;
    this.scene.add(this.fishGroup);
  }

  // 3D WORLD 16: Fluffy Dandelion Seed Stage Clock (luminous Fibonacci puffball orb + drifting feathery pappus seeds)
  _initDandelionClock() {
    this.dandelionGroup = new THREE.Group();
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // 1. Procedural Radial Feathery Pappus Crown CanvasTexture (gossamer star filaments + delicate halo)
    const pappusCanvas = document.createElement('canvas');
    pappusCanvas.width = 256;
    pappusCanvas.height = 256;
    const pCtx = pappusCanvas.getContext('2d');
    pCtx.clearRect(0, 0, 256, 256);

    const coreGlow = pCtx.createRadialGradient(128, 128, 2, 128, 128, 118);
    coreGlow.addColorStop(0.0, 'rgba(255, 252, 238, 0.92)');
    coreGlow.addColorStop(0.18, 'rgba(255, 250, 230, 0.45)');
    coreGlow.addColorStop(0.55, 'rgba(235, 246, 255, 0.14)');
    coreGlow.addColorStop(0.84, 'rgba(255, 252, 240, 0.18)');
    coreGlow.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    pCtx.fillStyle = coreGlow;
    pCtx.fillRect(0, 0, 256, 256);

    const rayCount = 34;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + (i % 2) * 0.04;
      const len = 84 + (i % 3) * 14 + Math.sin(i * 2.7) * 8;
      const ex = 128 + Math.cos(a) * len;
      const ey = 128 + Math.sin(a) * len;
      const rayGrad = pCtx.createLinearGradient(128, 128, ex, ey);
      rayGrad.addColorStop(0.0, 'rgba(255, 253, 240, 0.92)');
      rayGrad.addColorStop(0.65, 'rgba(248, 252, 255, 0.55)');
      rayGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      pCtx.strokeStyle = rayGrad;
      pCtx.lineWidth = i % 2 === 0 ? 1.8 : 1.1;
      pCtx.beginPath();
      pCtx.moveTo(128, 128);
      pCtx.lineTo(ex, ey);
      pCtx.stroke();

      // Tiny feathery barbule wisps near filament outer third
      const bx = 128 + Math.cos(a) * (len * 0.66);
      const by = 128 + Math.sin(a) * (len * 0.66);
      pCtx.strokeStyle = 'rgba(255, 253, 244, 0.34)';
      pCtx.lineWidth = 0.9;
      pCtx.beginPath();
      pCtx.moveTo(bx, by);
      pCtx.lineTo(bx + Math.cos(a + 0.55) * 16, by + Math.sin(a + 0.55) * 16);
      pCtx.moveTo(bx, by);
      pCtx.lineTo(bx + Math.cos(a - 0.55) * 16, by + Math.sin(a - 0.55) * 16);
      pCtx.stroke();
    }
    const pappusTex = new THREE.CanvasTexture(pappusCanvas);
    pappusTex.colorSpace = THREE.SRGBColorSpace;
    pappusTex.anisotropy = maxAniso;
    pappusTex.needsUpdate = true;
    this._ownedTextures.push(pappusTex);

    // 2. Procedural Side-Profile Drifting Parachute Seed CanvasTexture (fluffy V-fan plume + slender stem + teardrop achene)
    const seedCanvas = document.createElement('canvas');
    seedCanvas.width = 256;
    seedCanvas.height = 384;
    const sCtx = seedCanvas.getContext('2d');
    sCtx.clearRect(0, 0, 256, 384);

    // Soft glowing mist around upper feathery parachute fan
    const fanGlow = sCtx.createRadialGradient(128, 108, 8, 128, 108, 118);
    fanGlow.addColorStop(0.0, 'rgba(255, 252, 236, 0.55)');
    fanGlow.addColorStop(0.55, 'rgba(236, 248, 255, 0.16)');
    fanGlow.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    sCtx.fillStyle = fanGlow;
    sCtx.fillRect(0, 0, 256, 240);

    // Slender translucent beak/stalk rising from teardrop seed to pappus crown
    const stemGrad = sCtx.createLinearGradient(128, 326, 128, 134);
    stemGrad.addColorStop(0.0, 'rgba(253, 230, 138, 0.95)');
    stemGrad.addColorStop(0.5, 'rgba(255, 251, 235, 0.72)');
    stemGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.95)');
    sCtx.strokeStyle = stemGrad;
    sCtx.lineWidth = 3.2;
    sCtx.beginPath();
    sCtx.moveTo(128, 324);
    sCtx.lineTo(128, 136);
    sCtx.stroke();

    // Warm golden teardrop achene (seed kernel) at bottom
    sCtx.fillStyle = 'rgba(254, 240, 138, 0.95)';
    sCtx.shadowColor = 'rgba(253, 224, 71, 0.85)';
    sCtx.shadowBlur = 10;
    sCtx.beginPath();
    sCtx.moveTo(128, 314);
    sCtx.quadraticCurveTo(141, 336, 128, 360);
    sCtx.quadraticCurveTo(115, 336, 128, 314);
    sCtx.fill();
    sCtx.shadowBlur = 0;

    // 22 delicate upward-flared feathery parachute filaments radiating from (128, 138)
    for (let i = 0; i < 22; i++) {
      const f = (i / 21) * 2.0 - 1.0; // -1..1 fan sweep
      const ang = -Math.PI * 0.5 + f * 1.18;
      const len = 96 + (1.0 - Math.abs(f) * 0.32) * 26;
      const cx = 128 + Math.cos(ang) * (len * 0.55);
      const cy = 138 + Math.sin(ang) * (len * 0.55) - 10;
      const ex = 128 + Math.cos(ang) * len;
      const ey = 138 + Math.sin(ang) * len;

      const fGrad = sCtx.createLinearGradient(128, 138, ex, ey);
      fGrad.addColorStop(0.0, 'rgba(255, 253, 242, 0.92)');
      fGrad.addColorStop(0.68, 'rgba(244, 250, 255, 0.58)');
      fGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      sCtx.strokeStyle = fGrad;
      sCtx.lineWidth = i % 2 === 0 ? 2.0 : 1.25;
      sCtx.beginPath();
      sCtx.moveTo(128, 138);
      sCtx.quadraticCurveTo(cx, cy, ex, ey);
      sCtx.stroke();
    }
    const seedProfileTex = new THREE.CanvasTexture(seedCanvas);
    seedProfileTex.colorSpace = THREE.SRGBColorSpace;
    seedProfileTex.anisotropy = maxAniso;
    seedProfileTex.needsUpdate = true;
    this._ownedTextures.push(seedProfileTex);

    // 3. Shared Dandelion Materials
    this.dandCoreMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0.35 },
        uColorA: { value: new THREE.Color('#fef3c7') },
        uColorB: { value: new THREE.Color('#e0f2fe') },
        uOpacity: { value: 0.0 },
        uPower: { value: 1.85 },
      },
    });
    this.dandAuraMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0.2 },
        uColorA: { value: new THREE.Color('#fffbeb') },
        uColorB: { value: new THREE.Color('#bae6fd') },
        uOpacity: { value: 0.0 },
        uPower: { value: 2.6 },
      },
    });
    this.dandStalkMat = new THREE.LineBasicMaterial({
      color: 0xfef9e7,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dandAcheneMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dandFluffMat = new THREE.MeshBasicMaterial({
      map: pappusTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.dandDriftProfileMat = new THREE.MeshBasicMaterial({
      map: seedProfileTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.dandDriftCapMat = new THREE.MeshBasicMaterial({
      map: pappusTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // Helper to build a composite sculptural Dandelion Clock puffball (stem + reflexed calyx + core + Fibonacci radial stalks + achenes + feathery fluff crowns)
    const buildPuffball = (seedCount, orbRadius, includeStem) => {
      const grp = new THREE.Group();

      // Domed luminous receptacle core
      const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.30, 2), this.dandCoreMat);
      grp.add(coreMesh);

      // Soft translucent outer fluff halo shell
      const auraMesh = new THREE.Mesh(new THREE.SphereGeometry(orbRadius * 1.12, 24, 18), this.dandAuraMat);
      grp.add(auraMesh);

      if (includeStem) {
        // Graceful curving hollow botanical stem descending from receptacle
        const stemCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.0, -0.22, 0.0),
          new THREE.Vector3(-0.18, -1.65, 0.08),
          new THREE.Vector3(-0.55, -3.55, -0.10),
          new THREE.Vector3(-1.10, -5.60, -0.25),
        ]);
        const stemMesh = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 28, 0.055, 8, false), this.dandCoreMat);
        grp.add(stemMesh);

        // Reflexed downward sepal calyx ring tucked beneath seedhead
        const calyxPts = [
          new THREE.Vector2(0.08, -0.20),
          new THREE.Vector2(0.28, -0.26),
          new THREE.Vector2(0.42, -0.44),
          new THREE.Vector2(0.32, -0.68),
          new THREE.Vector2(0.14, -0.56),
        ];
        const calyxMesh = new THREE.Mesh(new THREE.LatheGeometry(calyxPts, 14), this.dandCoreMat);
        grp.add(calyxMesh);
      }

      // Golden-angle Fibonacci sphere distribution (skip tiny bottom stem socket cone)
      const goldenAngle = Math.PI * (3.0 - Math.sqrt(5.0));
      const lineVerts = [];
      const acheneGeo = new THREE.ConeGeometry(0.032, 0.14, 5);
      const fluffGeo = new THREE.PlaneGeometry(0.68, 0.68);
      const acheneInst = new THREE.InstancedMesh(acheneGeo, this.dandAcheneMat, seedCount);
      const fluffInst = new THREE.InstancedMesh(fluffGeo, this.dandFluffMat, seedCount);

      const dir = new THREE.Vector3();
      const upVec = new THREE.Vector3(0, 1, 0);
      const zVec = new THREE.Vector3(0, 0, 1);
      const q = new THREE.Quaternion();
      const m = new THREE.Matrix4();
      const sVec = new THREE.Vector3();
      const pVec = new THREE.Vector3();

      let placed = 0;
      for (let i = 0; i < seedCount; i++) {
        const y = 1.0 - ((i + 0.5) / seedCount) * 1.84; // leaves delicate socket open at bottom
        const rSlice = Math.sqrt(Math.max(0, 1.0 - y * y));
        const theta = goldenAngle * i;
        dir.set(Math.cos(theta) * rSlice, y, Math.sin(theta) * rSlice).normalize();

        // Leave 2–3 airy natural "already blown away" gaps on the windward upper-right cheek
        const windGap = dir.x > 0.55 && dir.y > 0.25 && (i % 3 === 0);
        if (windGap) {
          sVec.set(0.0001, 0.0001, 0.0001);
          m.compose(pVec.set(0, 0, 0), q.identity(), sVec);
          acheneInst.setMatrixAt(placed, m);
          fluffInst.setMatrixAt(placed, m);
          placed += 1;
          continue;
        }

        const rInner = 0.26;
        const rOuter = orbRadius * (0.94 + (i % 5) * 0.025);
        lineVerts.push(
          dir.x * rInner, dir.y * rInner, dir.z * rInner,
          dir.x * rOuter, dir.y * rOuter, dir.z * rOuter
        );

        // Achene seed kernel nestled near receptacle
        pVec.copy(dir).multiplyScalar(0.36);
        q.setFromUnitVectors(upVec, dir);
        sVec.set(1, 1, 1);
        m.compose(pVec, q, sVec);
        acheneInst.setMatrixAt(placed, m);

        // Tangential feathery pappus crown disc perched at outer tip of stalk
        pVec.copy(dir).multiplyScalar(rOuter);
        q.setFromUnitVectors(zVec, dir);
        const fScale = 0.85 + (i % 4) * 0.11;
        sVec.set(fScale, fScale, fScale);
        m.compose(pVec, q, sVec);
        fluffInst.setMatrixAt(placed, m);

        placed += 1;
      }

      acheneInst.instanceMatrix.needsUpdate = true;
      fluffInst.instanceMatrix.needsUpdate = true;

      const stalkGeo = new THREE.BufferGeometry();
      stalkGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
      const stalks = new THREE.LineSegments(stalkGeo, this.dandStalkMat);

      grp.add(stalks, acheneInst, fluffInst);
      return grp;
    };

    this.dandelionHero = buildPuffball(108, 1.52, true);
    this.dandelionHero.scale.setScalar(1.12);

    this.dandelionEcho = buildPuffball(64, 1.32, true);
    this.dandelionEcho.scale.setScalar(0.54);

    // 4. 28 Free-Floating 3D Dandelion Parachute Seeds peeling off into the breeze
    // Build a 2-plane crossed vertical profile geometry (for true 3D silhouette from every angle)
    const buildCrossedProfileGeo = (w, h) => {
      const hw = w * 0.5;
      const hh = h * 0.5;
      const positions = new Float32Array([
        // Plane 1 (XY)
        -hw, -hh, 0,   hw, -hh, 0,   hw, hh, 0,
        -hw, -hh, 0,   hw,  hh, 0,  -hw, hh, 0,
        // Plane 2 (ZY, rotated 90 deg around Y)
        0, -hh, -hw,   0, -hh,  hw,  0, hh,  hw,
        0, -hh, -hw,   0,  hh,  hw,  0, hh, -hw,
      ]);
      const uvs = new Float32Array([
        0, 0,  1, 0,  1, 1,   0, 0,  1, 1,  0, 1,
        0, 0,  1, 0,  1, 1,   0, 0,  1, 1,  0, 1,
      ]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      return g;
    };

    const driftCount = 28;
    const driftProfileGeo = buildCrossedProfileGeo(0.74, 1.12);
    const driftCapGeo = new THREE.PlaneGeometry(0.68, 0.68);
    driftCapGeo.rotateX(-Math.PI / 2);
    driftCapGeo.translate(0, 0.28, 0);

    this.dandDriftProfileMesh = new THREE.InstancedMesh(driftProfileGeo, this.dandDriftProfileMat, driftCount);
    this.dandDriftProfileMesh.frustumCulled = false;
    this.dandDriftCapMesh = new THREE.InstancedMesh(driftCapGeo, this.dandDriftCapMat, driftCount);
    this.dandDriftCapMesh.frustumCulled = false;

    this.dandSeeds = [];
    for (let i = 0; i < driftCount; i++) {
      this.dandSeeds.push({
        age: (i / driftCount), // staggered 0..1 lifecycle across the breeze stream
        speed: 0.036 + Math.random() * 0.028,
        driftX: 5.5 + Math.random() * 7.5,
        driftY: -1.4 + Math.random() * 4.8,
        driftZ: -2.2 + Math.random() * 5.2,
        launchAngle: -0.35 + Math.random() * 1.5,
        launchZ: (Math.random() - 0.5) * 1.2,
        swayFreq: 0.45 + Math.random() * 0.55,
        swayAmp: 0.35 + Math.random() * 0.55,
        spinSpeed: (Math.random() < 0.5 ? 1 : -1) * (0.18 + Math.random() * 0.25),
        scale: 0.52 + Math.random() * 0.64,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.dandelionGroup.add(
      this.dandelionHero,
      this.dandelionEcho,
      this.dandDriftProfileMesh,
      this.dandDriftCapMesh
    );
    this.dandelionGroup.visible = false;
    this.scene.add(this.dandelionGroup);
  }

  // 3D WORLD 18: Drifting Ribbed Seashells (mixed hinged fluted scallops, ribbed clams opening/closing & tumbling spiral conches)
  _initSeashells() {
    this.seashellGroup = new THREE.Group();
    this.seashellHeroes = [];
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // 1. Shared linear bump map for crisp sculpted radial ribs & concentric growth ridges
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 512;
    bCanvas.height = 512;
    const bCtx = bCanvas.getContext('2d');
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    const ribCount = 15;
    for (let x = 0; x < 512; x += 2) {
      const u = x / 512;
      const rib = Math.cos(u * ribCount * Math.PI * 2);
      const fineStriation = Math.sin(u * ribCount * 6 * Math.PI * 2) * 0.25;
      const h = rib * 0.72 + fineStriation * 0.28;
      const bv = Math.max(0, Math.min(255, Math.floor(128 + h * 76)));
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, 0, 2, 512);
    }
    for (let y = 0; y < 512; y += 2) {
      const v = y / 512;
      const band = Math.sin(v * 34 * Math.PI) * 0.55 + Math.sin(v * 92 * Math.PI) * 0.30 + Math.sin(v * 11 * Math.PI) * 0.35;
      const majorRing = Math.pow(Math.max(0, Math.sin(v * 14 * Math.PI + 0.4)), 6.0);
      const ringBump = Math.max(0, Math.min(255, Math.floor(128 + band * 44 - majorRing * 54)));
      bCtx.fillStyle = `rgba(${ringBump},${ringBump},${ringBump}, 0.55)`;
      bCtx.fillRect(0, y, 512, 2);
    }
    const shellBumpTex = new THREE.CanvasTexture(bCanvas);
    shellBumpTex.wrapS = THREE.RepeatWrapping;
    shellBumpTex.wrapT = THREE.ClampToEdgeWrapping;
    shellBumpTex.needsUpdate = true;
    this._ownedTextures.push(shellBumpTex);

    // Helper: create rich, high-contrast natural coastal shell albedo texture (coral, tawny-sienna, mahogany-rose, abalone)
    const createShellAlbedoTex = (stops, grooveRgba, ringRgba, crestRgba, chevronTint = null) => {
      const sCanvas = document.createElement('canvas');
      sCanvas.width = 512;
      sCanvas.height = 512;
      const sCtx = sCanvas.getContext('2d');

      const baseGrad = sCtx.createLinearGradient(0, 0, 0, 512);
      baseGrad.addColorStop(0.0, stops[0]);
      baseGrad.addColorStop(0.35, stops[1]);
      baseGrad.addColorStop(0.72, stops[2]);
      baseGrad.addColorStop(1.0, stops[3]);
      sCtx.fillStyle = baseGrad;
      sCtx.fillRect(0, 0, 512, 512);

      // Rich radial flute shading (darker grooves & sunlit rib crests so intricate flutes stand out sharply)
      for (let x = 0; x < 512; x += 2) {
        const u = x / 512;
        const rib = Math.cos(u * ribCount * Math.PI * 2);
        const fine = Math.sin(u * ribCount * 6 * Math.PI * 2) * 0.24;
        const h = rib * 0.76 + fine * 0.24;
        if (h > 0) {
          sCtx.fillStyle = crestRgba(h * 0.30);
        } else {
          sCtx.fillStyle = grooveRgba(-h * 0.42);
        }
        sCtx.fillRect(x, 0, 2, 512);
      }

      // Organic concentric growth-ring color bands & natural shell mottling
      for (let y = 0; y < 512; y += 2) {
        const v = y / 512;
        const band = Math.sin(v * 32 * Math.PI) * 0.55 + Math.sin(v * 86 * Math.PI) * 0.28 + Math.sin(v * 11 * Math.PI) * 0.38;
        const majorRing = Math.pow(Math.max(0, Math.sin(v * 14 * Math.PI + 0.4)), 5.0);
        if (majorRing > 0.28) {
          sCtx.fillStyle = ringRgba(majorRing * 0.54);
          sCtx.fillRect(0, y, 512, 4);
        } else if (band > 0.12) {
          sCtx.fillStyle = crestRgba(band * 0.20);
          sCtx.fillRect(0, y, 512, 2);
        } else {
          sCtx.fillStyle = grooveRgba(-band * 0.24);
          sCtx.fillRect(0, y, 512, 2);
        }
      }

      // Optional natural tiger/chevron speckle bands (authentic coastal cockle & conch markings)
      if (chevronTint) {
        sCtx.strokeStyle = chevronTint;
        sCtx.lineWidth = 4.5;
        for (let row = 0; row < 9; row++) {
          const yBase = 48 + row * 50;
          sCtx.beginPath();
          for (let x = 0; x <= 512; x += 16) {
            const zig = ((x / 16) % 2 === 0 ? -10 : 10) + Math.sin(row * 1.9 + x * 0.04) * 5;
            if (x === 0) sCtx.moveTo(x, yBase + zig);
            else sCtx.lineTo(x, yBase + zig);
          }
          sCtx.stroke();
        }
      }

      const tex = new THREE.CanvasTexture(sCanvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // 4 Authentic Natural Coastal Shell Finishes (Sunset Coral, Tawny Sienna, Mahogany Rose Conch, Abalone Sea-Lavender)
    const coralScallopTex = createShellAlbedoTex(
      ['#f7e2d0', '#e89b78', '#c96248', '#8f3828'],
      (a) => `rgba(92, 32, 22, ${a})`,
      (a) => `rgba(116, 40, 26, ${a})`,
      (a) => `rgba(255, 240, 224, ${a})`
    );
    const tawnyClamTex = createShellAlbedoTex(
      ['#f2dec2', '#d49d6a', '#a86234', '#6b381a'],
      (a) => `rgba(74, 38, 16, ${a})`,
      (a) => `rgba(88, 44, 18, ${a})`,
      (a) => `rgba(252, 236, 206, ${a})`,
      'rgba(96, 42, 16, 0.34)'
    );
    const roseConchTex = createShellAlbedoTex(
      ['#eed4c8', '#d08b7a', '#9e4c42', '#5c2424'],
      (a) => `rgba(68, 22, 24, ${a})`,
      (a) => `rgba(84, 30, 28, ${a})`,
      (a) => `rgba(252, 232, 222, ${a})`,
      'rgba(108, 44, 34, 0.28)'
    );

    // Authentic Tiger-Striped Chambered Nautilus Texture (warm ivory cream with burnt-sienna flame stripes along the spiral)
    const createNautilusTex = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 512, 0);
      g.addColorStop(0.0, '#d8b496');
      g.addColorStop(0.45, '#f2e0ca');
      g.addColorStop(0.85, '#f8efe2');
      g.addColorStop(1.0, '#fbf6ee');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);

      // Flame-shaped burnt-sienna & mahogany tiger stripes sweeping across the outer spiral (u = x along spiral)
      for (let i = 0; i < 34; i++) {
        const x0 = (i / 34) * 512;
        const stripeW = 5 + (i % 3) * 2.5;
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        for (let y = 0; y <= 512; y += 32) {
          const wave = Math.sin(y * 0.024 + i * 0.7) * 9.0;
          ctx.lineTo(x0 + wave + stripeW, y);
        }
        for (let y = 512; y >= 0; y -= 32) {
          const wave = Math.sin(y * 0.024 + i * 0.7) * 9.0;
          ctx.lineTo(x0 + wave - stripeW * 0.55, y);
        }
        ctx.closePath();
        const sg = ctx.createLinearGradient(0, 0, 0, 512);
        sg.addColorStop(0.0, 'rgba(138, 52, 24, 0.86)');
        sg.addColorStop(0.32, 'rgba(168, 72, 34, 0.78)');
        sg.addColorStop(0.62, 'rgba(182, 92, 48, 0.42)');
        sg.addColorStop(0.84, 'rgba(182, 92, 48, 0.08)');
        sg.addColorStop(1.0, 'rgba(248, 238, 224, 0.0)');
        ctx.fillStyle = sg;
        ctx.fill();
      }

      // Fine coastal growth lines along spiral length
      for (let x = 0; x < 512; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? 'rgba(110, 58, 32, 0.14)' : 'rgba(255, 252, 246, 0.14)';
        ctx.fillRect(x, 0, 2, 512);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };
    const nautilusTigerTex = createNautilusTex();

    // Authentic Weathered Oceanic Abalone Exterior Texture (coastal sea-teal, slate-bronze, pearl growth bands)
    const abaloneOuterTex = createShellAlbedoTex(
      ['#ccf0ea', '#449e9c', '#22747c', '#164c58'],
      (a) => `rgba(14, 58, 68, ${a})`,
      (a) => `rgba(38, 86, 82, ${a * 0.85})`,
      (a) => `rgba(204, 250, 244, ${a})`,
      'rgba(32, 118, 118, 0.28)'
    );

    // Authentic Oceanic Sea-Jade & Turquoise Crowned Murex Texture (luminous blue-green aqua, deep teal bands & seafoam spine crests)
    const murexTealTex = createShellAlbedoTex(
      ['#d2f7f2', '#38b2ac', '#147b86', '#0d4e5c'],
      (a) => `rgba(10, 52, 64, ${a})`,
      (a) => `rgba(18, 92, 96, ${a * 0.90})`,
      (a) => `rgba(214, 254, 248, ${a})`,
      'rgba(20, 124, 126, 0.34)'
    );

    // Iridescent Paua / Abalone Mother-of-Pearl Interior Texture (swirling peacock turquoise, sapphire, amethyst & seafoam)
    const createAbaloneNacreTex = () => {
      const aCanvas = document.createElement('canvas');
      aCanvas.width = 256;
      aCanvas.height = 256;
      const aCtx = aCanvas.getContext('2d');
      const aGrad = aCtx.createLinearGradient(0, 0, 256, 256);
      aGrad.addColorStop(0.0, '#14b8a6');
      aGrad.addColorStop(0.24, '#38bdf8');
      aGrad.addColorStop(0.48, '#818cf8');
      aGrad.addColorStop(0.72, '#c084fc');
      aGrad.addColorStop(0.88, '#2dd4bf');
      aGrad.addColorStop(1.0, '#67e8f9');
      aCtx.fillStyle = aGrad;
      aCtx.fillRect(0, 0, 256, 256);

      // Silky flowing iridescent nacre bands across the abalone bowl
      for (let i = 0; i < 18; i++) {
        aCtx.beginPath();
        const y0 = (i / 18) * 256;
        aCtx.moveTo(0, y0);
        for (let x = 0; x <= 256; x += 16) {
          const wave = Math.sin(x * 0.045 + i * 0.9) * 14 + Math.cos(x * 0.022 - i * 0.5) * 8;
          aCtx.lineTo(x, y0 + wave);
        }
        aCtx.strokeStyle = i % 3 === 0
          ? 'rgba(103, 232, 249, 0.26)'
          : i % 3 === 1
            ? 'rgba(192, 132, 252, 0.24)'
            : 'rgba(110, 231, 183, 0.25)';
        aCtx.lineWidth = 6;
        aCtx.stroke();
      }
      const tex = new THREE.CanvasTexture(aCanvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };
    const abaloneNacreTex = createAbaloneNacreTex();

    // 2. Procedural silky iridescent mother-of-pearl nacre interior texture
    const nCanvas = document.createElement('canvas');
    nCanvas.width = 256;
    nCanvas.height = 256;
    const nCtx = nCanvas.getContext('2d');
    const nGrad = nCtx.createLinearGradient(0, 0, 256, 256);
    nGrad.addColorStop(0.0, '#ffedd5');
    nGrad.addColorStop(0.28, '#fbcfe8');
    nGrad.addColorStop(0.56, '#bae6fd');
    nGrad.addColorStop(0.82, '#fde68a');
    nGrad.addColorStop(1.0, '#e9d5ff');
    nCtx.fillStyle = nGrad;
    nCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      const shimmer = 0.08 + 0.08 * Math.sin(y * 0.16);
      nCtx.fillStyle = `rgba(255,255,255,${shimmer})`;
      nCtx.fillRect(0, y, 256, 2);
    }
    const shellNacreTex = new THREE.CanvasTexture(nCanvas);
    shellNacreTex.colorSpace = THREE.SRGBColorSpace;
    shellNacreTex.anisotropy = maxAniso;
    shellNacreTex.needsUpdate = true;
    this._ownedTextures.push(shellNacreTex);

    const makeOuterShellMat = (albedoTex, baseHex, doubleSided = false) => ({
      baseColor: new THREE.Color(baseHex),
      mat: new THREE.MeshStandardMaterial({
        map: albedoTex,
        bumpMap: shellBumpTex,
        bumpScale: 0.085,
        color: baseHex,
        emissive: 0x2c1e24,
        emissiveIntensity: 0.22,
        roughness: 0.42,
        metalness: 0.10,
        side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }),
    });

    this.shellVariantMats = [
      makeOuterShellMat(coralScallopTex, '#f4d2c4', false),
      makeOuterShellMat(tawnyClamTex, '#ecd2b4', false),
      makeOuterShellMat(roseConchTex, '#e8c4b8', true),
      makeOuterShellMat(nautilusTigerTex, '#f4e4d2', false),
      makeOuterShellMat(abaloneOuterTex, '#a6ece4', false),
      makeOuterShellMat(murexTealTex, '#9beee6', false),
    ];

    this.abaloneInnerMat = new THREE.MeshStandardMaterial({
      map: abaloneNacreTex,
      color: 0xd8fbff,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.36,
      roughness: 0.14,
      metalness: 0.44,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.shellInnerMat = new THREE.MeshStandardMaterial({
      map: shellNacreTex,
      color: 0xffeef4,
      emissive: 0xf9a8d4,
      emissiveIntensity: 0.30,
      roughness: 0.16,
      metalness: 0.36,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.shellPearlMat = new THREE.MeshStandardMaterial({
      color: 0xfff7e6,
      emissive: 0xfde68a,
      emissiveIntensity: 0.62,
      roughness: 0.08,
      metalness: 0.28,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    // Species A: Sculpted Fluted Scallop Valve (hinge at origin, fan along +Y, convex outside at +Z)
    const buildScallopValveGeo = () => {
      const uSegs = 40;
      const vSegs = 22;
      const verts = [];
      const uvs = [];
      const indices = [];
      const maxAng = 1.24; // ~71 deg each side = 142 deg fan

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs; // 0 = umbo hinge, 1 = scalloped outer margin
        for (let i = 0; i <= uSegs; i++) {
          const u = i / uSegs;
          const ang = (u - 0.5) * 2.0 * maxAng;

          // Classic scallop profile with delicate hinge ears (auricles) near v < 0.22
          const fanOutline = 0.94 + 0.10 * Math.cos(ang * 1.15);
          const scallopWave = 0.042 * Math.cos(u * 15.0 * Math.PI * 2.0) * Math.pow(v, 1.4);
          let r = (0.04 + v * 1.18) * (fanOutline + scallopWave);

          // Small wing-like auricles right beside the hinge
          const earMask = Math.exp(-Math.pow((v - 0.12) / 0.10, 2.0)) * Math.pow(Math.abs(u - 0.5) * 2.0, 2.4);
          const x = Math.sin(ang) * r + Math.sign(ang || 1) * earMask * 0.24;
          const y = Math.cos(ang) * r;

          // Domed convex cup + 15 real 3D radial flutes + subtle concentric growth steps
          const dome = Math.sin(v * Math.PI * 0.92) * (0.28 + 0.08 * Math.cos(ang * 1.2)) * (1.0 - 0.35 * Math.pow(Math.abs(u - 0.5) * 2.0, 2.0));
          const flutes = Math.cos(u * 15.0 * Math.PI * 2.0) * 0.046 * Math.pow(v, 0.9) * (1.0 - earMask * 0.7);
          const growthRings = Math.sin(v * 24.0 * Math.PI) * 0.009 * v;
          const z = Math.max(0.0, dome + flutes + growthRings);

          verts.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const row = uSegs + 1;
      for (let j = 0; j < vSegs; j++) {
        for (let i = 0; i < uSegs; i++) {
          const a = j * row + i;
          const b = j * row + (i + 1);
          const c = (j + 1) * row + (i + 1);
          const d = (j + 1) * row + i;
          // CCW winding: (+u = +X) x (+v = +Y) = +Z outward normal
          indices.push(a, b, d, b, c, d);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Species B: Deeper-Cupped Ribbed Cockle / Heart Clam Valve (hinge at origin, convex outside at +Z)
    const buildClamValveGeo = () => {
      const uSegs = 36;
      const vSegs = 22;
      const verts = [];
      const uvs = [];
      const indices = [];
      const maxAng = 1.38;

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        for (let i = 0; i <= uSegs; i++) {
          const u = i / uSegs;
          const ang = (u - 0.5) * 2.0 * maxAng;
          const edgeShape = 0.88 + 0.16 * Math.cos(ang * 0.95);
          const r = (0.04 + Math.pow(v, 0.92) * 1.06) * edgeShape;
          const x = Math.sin(ang) * r * 1.08;
          const y = Math.cos(ang) * r * 0.96;

          // Plumper, heart-like dome with 18 softer radial ribs & pronounced concentric growth bands
          const dome = Math.sin(Math.pow(v, 0.78) * Math.PI * 0.96) * 0.42 * (0.68 + 0.32 * Math.cos(ang * 1.1));
          const ribs = Math.cos(u * 18.0 * Math.PI * 2.0) * 0.024 * Math.pow(v, 0.85);
          const bands = Math.sin(v * 18.0 * Math.PI) * 0.015 * v;
          const z = Math.max(0.0, dome + ribs + bands);

          verts.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const row = uSegs + 1;
      for (let j = 0; j < vSegs; j++) {
        for (let i = 0; i < uSegs; i++) {
          const a = j * row + i;
          const b = j * row + (i + 1);
          const c = (j + 1) * row + (i + 1);
          const d = (j + 1) * row + i;
          indices.push(a, b, d, b, c, d);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Species C: Sculpted Spiral Ribbed Auger / Whelk Conch Shell (4.4 whorls tapering to spire point)
    const buildSpiralConchGeo = () => {
      const uSegs = 92; // along spiral length
      const vSegs = 16; // around whorl tube
      const maxTurns = 4.35;
      const verts = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= uSegs; i++) {
        const u = i / uSegs; // 0 = sharp spire apex, 1 = wide aperture lip
        const theta = u * maxTurns * Math.PI * 2.0;
        const axisY = -1.05 + u * 2.05;
        const coilR = 0.02 + Math.pow(u, 1.45) * 0.44;
        const tubeR = 0.018 + Math.pow(u, 1.50) * 0.40;
        // Slight flared aperture lip at very end
        const flare = u > 0.88 ? 1.0 + Math.pow((u - 0.88) / 0.12, 2.0) * 0.28 : 1.0;

        const cx = Math.cos(theta) * coilR;
        const cz = Math.sin(theta) * coilR;
        const rx = Math.cos(theta);
        const rz = Math.sin(theta);

        // Sculpted axial growth ribs around each whorl
        const axialRib = 1.0 + 0.095 * Math.sin(theta * 8.0) * Math.pow(u, 0.5);

        for (let j = 0; j <= vSegs; j++) {
          const v = j / vSegs;
          const phi = v * Math.PI * 2.0;
          const spiralCord = 1.0 + 0.055 * Math.sin(phi * 5.0);
          const rr = tubeR * flare * axialRib * spiralCord;

          const px = cx + rx * Math.cos(phi) * rr;
          const py = axisY + Math.sin(phi) * rr * 0.88;
          const pz = cz + rz * Math.cos(phi) * rr;

          verts.push(px, py, pz);
          uvs.push(v, u);
        }
      }

      const row = vSegs + 1;
      for (let i = 0; i < uSegs; i++) {
        for (let j = 0; j < vSegs; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          // Outward CCW winding around the spiral tube
          indices.push(a, d, b, b, d, c);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Species D: Sculpted Chambered Nautilus Shell (smooth logarithmic spiral matching our coastal shell aesthetic)
    const buildNautilusShellGeo = () => {
      const a = 0.036;
      const b = 0.195;
      const uSegs = 88;
      const vSegs = 24;
      const maxTheta = Math.PI * 5.65;
      const verts = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= uSegs; i++) {
        const u = i / uSegs;
        const theta = u * maxTheta;
        const rCenter = a * Math.exp(b * theta);
        const tubeR = rCenter * 0.58;
        const cx = Math.cos(theta) * rCenter;
        const cy = Math.sin(theta) * rCenter;
        const rx = Math.cos(theta);
        const ry = Math.sin(theta);

        for (let j = 0; j <= vSegs; j++) {
          const v = j / vSegs;
          const phi = v * Math.PI * 2.0;
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);
          const px = cx + rx * (cosP * tubeR);
          const py = cy + ry * (cosP * tubeR);
          const pz = sinP * tubeR * 0.72;
          verts.push(px, py, pz);
          uvs.push(u, v);
        }
      }

      const row = vSegs + 1;
      for (let i = 0; i < uSegs; i++) {
        for (let j = 0; j < vSegs; j++) {
          const aIdx = i * row + j;
          const bIdx = (i + 1) * row + j;
          const cIdx = (i + 1) * row + (j + 1);
          const dIdx = i * row + (j + 1);
          // Outward CCW winding around the logarithmic spiral whorl
          indices.push(aIdx, bIdx, dIdx, bIdx, cIdx, dIdx);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Species E: Sculpted Iridescent Abalone / Paua Ear Shell (asymmetrical coastal bowl with spiral beak & rim pores)
    const buildAbaloneShellGeo = () => {
      const uSegs = 48; // around rim
      const vSegs = 22; // apex to outer margin
      const verts = [];
      const uvs = [];
      const indices = [];

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs; // 0 = offset spiral beak/apex, 1 = outer undulating ear rim
        for (let i = 0; i <= uSegs; i++) {
          const u = i / uSegs;
          const theta = u * Math.PI * 2.0;

          // Asymmetric ear-shell silhouette (offset apex flaring into a wide gently scalloped coastal bowl)
          const rimWave = 1.0 + 0.048 * Math.sin(theta * 5.0 - 0.6) * v + 0.024 * Math.cos(theta * 11.0) * v;
          const rimX = Math.cos(theta) * 1.18 * rimWave;
          const rimY = Math.sin(theta) * 0.84 * rimWave * (1.0 + 0.12 * Math.cos(theta - 0.4));
          const apexX = -0.44;
          const apexY = -0.18;

          const radialEase = Math.pow(v, 0.90);
          const x = apexX + (rimX - apexX) * radialEase;
          const y = apexY + (rimY - apexY) * radialEase;

          // Arched dorsal shell back + sweeping spiral ribs + concentric growth steps + 6 signature respiratory pores
          const dome = Math.cos(v * Math.PI * 0.5) * 0.38 * (1.0 + 0.14 * Math.cos(theta - 0.55));
          const spiralRibs = Math.sin(theta * 9.0 - v * 6.5) * 0.022 * Math.sin(v * Math.PI);
          const growthSteps = Math.sin(v * 20.0 * Math.PI) * 0.011 * v;

          // Row of 6 sculpted raised respiratory pore rims arcing along the upper-front ridge
          let poreBump = 0.0;
          if (v > 0.52 && v < 0.88 && theta > 0.10 && theta < 1.65) {
            for (let pIdx = 0; pIdx < 6; pIdx++) {
              const pTheta = 0.24 + pIdx * 0.24;
              const pV = 0.72 - pIdx * 0.015;
              const dT = (theta - pTheta) / 0.068;
              const dV = (v - pV) / 0.068;
              const dist2 = dT * dT + dV * dV;
              if (dist2 < 4.0) {
                poreBump += (Math.exp(-dist2 * 0.85) * 0.055 - Math.exp(-dist2 * 3.8) * 0.042);
              }
            }
          }

          const lipCurl = Math.pow(v, 3.0) * 0.045 * Math.sin(theta * 2.0 + 0.5);
          const z = Math.max(-0.04, dome + spiralRibs + growthSteps + poreBump + lipCurl);

          verts.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const row = uSegs + 1;
      for (let j = 0; j < vSegs; j++) {
        for (let i = 0; i < uSegs; i++) {
          const a = j * row + i;
          const b = j * row + (i + 1);
          const c = (j + 1) * row + (i + 1);
          const d = (j + 1) * row + i;
          // Outward CCW winding: (+v radial) x (+u CCW tangent) = +Z convex dorsal normal
          indices.push(a, d, b, b, d, c);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Species F: Sculpted Sea-Jade Crowned Murex / Spiny Turban Shell (plump stepped whorls with 3 sculpted frilled spine varices)
    const buildCrownedMurexGeo = () => {
      const uSegs = 96; // along 3.25 whorls
      const vSegs = 26; // around whorl cross-section
      const maxTurns = 3.25;
      const verts = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= uSegs; i++) {
        const u = i / uSegs; // 0 = crowned spire tip, 1 = wide plump body whorl & flared lip
        const theta = u * maxTurns * Math.PI * 2.0;
        const axisY = -0.82 + Math.pow(u, 1.28) * 1.48;
        const coilR = 0.03 + Math.pow(u, 1.45) * 0.46;
        const tubeR = 0.025 + Math.pow(u, 1.38) * 0.50;
        const flare = u > 0.86 ? 1.0 + Math.pow((u - 0.86) / 0.14, 2.0) * 0.34 : 1.0;

        const cx = Math.cos(theta) * coilR;
        const cz = Math.sin(theta) * coilR;
        const rx = Math.cos(theta);
        const rz = Math.sin(theta);

        // Iconic 3-column murex frilled varices (sculpted winged ribs spaced 120 deg apart along the spiral)
        const varix = Math.pow(Math.max(0.0, Math.cos(theta * 3.0)), 6.0) * Math.pow(u, 0.55);

        for (let j = 0; j <= vSegs; j++) {
          const v = j / vSegs;
          const phi = v * Math.PI * 2.0;
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);

          // Spiral cords + graceful outward-flaring coastal crown spines along each varix shoulder
          const spiralCord = 1.0 + 0.046 * Math.sin(phi * 9.0);
          const outerHalf = Math.max(0.0, cosP * 0.82 + 0.25);
          const spineLobes = Math.pow(Math.max(0.0, Math.sin(phi * 3.0 + 0.75)), 3.0);
          const crownSpine = 1.0 + varix * outerHalf * (0.28 + 0.62 * spineLobes);

          const rr = tubeR * flare * spiralCord * crownSpine;
          const px = cx + rx * cosP * rr;
          const py = axisY + sinP * rr * 0.92 + varix * spineLobes * 0.06 * u;
          const pz = cz + rz * cosP * rr;

          verts.push(px, py, pz);
          uvs.push(v, u);
        }
      }

      const row = vSegs + 1;
      for (let i = 0; i < uSegs; i++) {
        for (let j = 0; j < vSegs; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          // Outward CCW winding around the spiral whorl tube
          indices.push(a, d, b, b, d, c);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    const scallopGeo = buildScallopValveGeo();
    const clamGeo = buildClamValveGeo();
    const conchGeo = buildSpiralConchGeo();
    const nautilusGeo = buildNautilusShellGeo();
    const abaloneGeo = buildAbaloneShellGeo();
    const murexGeo = buildCrownedMurexGeo();
    const pearlGeo = new THREE.SphereGeometry(0.115, 14, 12);

    // Helper: Assemble a hinged bivalve (upper + lower valve pivoting cleanly around hinge X-axis + inner pearl)
    const createBivalve = (valveGeo, outerMat, hasPearl) => {
      const root = new THREE.Group();

      const topHinge = new THREE.Group();
      const topOuter = new THREE.Mesh(valveGeo, outerMat);
      const topInner = new THREE.Mesh(valveGeo, this.shellInnerMat);
      topHinge.add(topOuter, topInner);

      const botHinge = new THREE.Group();
      const botWrap = new THREE.Group();
      botWrap.rotation.y = Math.PI; // Flips convex outside to -Z and concave nacre inside to +Z while preserving +Y fan
      const botOuter = new THREE.Mesh(valveGeo, outerMat);
      const botInner = new THREE.Mesh(valveGeo, this.shellInnerMat);
      botWrap.add(botOuter, botInner);
      botHinge.add(botWrap);

      // Center visual pivot slightly forward along the fan so spin/flip looks balanced around the shell's center of mass
      topHinge.position.y = -0.52;
      botHinge.position.y = -0.52;
      root.add(topHinge, botHinge);

      if (hasPearl) {
        const pearl = new THREE.Mesh(pearlGeo, this.shellPearlMat);
        pearl.position.set(0, -0.10, 0);
        root.add(pearl);
      }

      return { root, topHinge, botHinge };
    };

    const createConch = (outerMat) => {
      const root = new THREE.Group();
      const mesh = new THREE.Mesh(conchGeo, outerMat);
      root.add(mesh);
      return { root, topHinge: null, botHinge: null };
    };

    const createNautilus = (outerMat) => {
      const root = new THREE.Group();
      const outerMesh = new THREE.Mesh(nautilusGeo, outerMat);
      const innerMesh = new THREE.Mesh(nautilusGeo, this.shellInnerMat);
      root.add(outerMesh, innerMesh);
      return { root, topHinge: null, botHinge: null };
    };

    const createAbalone = (outerMat) => {
      const root = new THREE.Group();
      const outerMesh = new THREE.Mesh(abaloneGeo, outerMat);
      const innerMesh = new THREE.Mesh(abaloneGeo, this.abaloneInnerMat);
      root.add(outerMesh, innerMesh);
      return { root, topHinge: null, botHinge: null };
    };

    const createMurex = (outerMat) => {
      const root = new THREE.Group();
      const outerMesh = new THREE.Mesh(murexGeo, outerMat);
      const innerMesh = new THREE.Mesh(murexGeo, this.abaloneInnerMat);
      root.add(outerMesh, innerMesh);
      return { root, topHinge: null, botHinge: null };
    };

    // 6 Evenly Spaced Sculpted Coastal Seashell Species orbiting counterclockwise in a balanced 6-point ring
    // (2 distinct oceanic blue-green shapes — Abalone & Crowned Murex — placed opposite each other across the ring)
    const heroSpecs = [
      { kind: 'scallop',  matIdx: 0, scale: 1.66, orbitAngle: (0 / 6) * Math.PI * 2 + 0.25, oz:  0.65, phase: 0.0, spinX:  0.07, spinY:  0.16, spinZ:  0.05, breatheFreq: 0.30, maxOpen: 0.68 },
      { kind: 'abalone',  matIdx: 4, scale: 1.56, orbitAngle: (1 / 6) * Math.PI * 2 + 0.25, oz:  0.35, phase: 1.1, spinX:  0.08, spinY:  0.14, spinZ: -0.06, breatheFreq: 0.0,  maxOpen: 0.0  },
      { kind: 'conch',    matIdx: 2, scale: 1.68, orbitAngle: (2 / 6) * Math.PI * 2 + 0.25, oz: -1.10, phase: 2.2, spinX:  0.06, spinY:  0.18, spinZ: -0.07, breatheFreq: 0.0,  maxOpen: 0.0  },
      { kind: 'clam',     matIdx: 1, scale: 1.58, orbitAngle: (3 / 6) * Math.PI * 2 + 0.25, oz: -0.60, phase: 3.3, spinX:  0.08, spinY: -0.14, spinZ:  0.05, breatheFreq: 0.26, maxOpen: 0.62 },
      { kind: 'murex',    matIdx: 5, scale: 1.56, orbitAngle: (4 / 6) * Math.PI * 2 + 0.25, oz:  0.45, phase: 4.4, spinX: -0.07, spinY:  0.17, spinZ:  0.06, breatheFreq: 0.0,  maxOpen: 0.0  },
      { kind: 'nautilus', matIdx: 3, scale: 1.44, orbitAngle: (5 / 6) * Math.PI * 2 + 0.25, oz: -0.55, phase: 5.5, spinX: -0.06, spinY: -0.15, spinZ:  0.06, breatheFreq: 0.0,  maxOpen: 0.0  },
    ];
    for (let i = 0; i < heroSpecs.length; i++) {
      const sp = heroSpecs[i];
      const outerMat = this.shellVariantMats[sp.matIdx].mat;
      const built = sp.kind === 'scallop'
        ? createBivalve(scallopGeo, outerMat, true)
        : sp.kind === 'clam'
          ? createBivalve(clamGeo, outerMat, true)
          : sp.kind === 'conch'
            ? createConch(outerMat)
            : sp.kind === 'nautilus'
              ? createNautilus(outerMat)
              : sp.kind === 'abalone'
                ? createAbalone(outerMat)
                : createMurex(outerMat);
      built.root.scale.setScalar(sp.scale);
      this.seashellGroup.add(built.root);
      this.seashellHeroes.push({ ...built, ...sp });
    }

    this.seashellGroup.visible = false;
    this.scene.add(this.seashellGroup);
  }

  // 3D WORLD 19: Woodland Autumn (sculpted 3D maple leaves, oak & birch leaves, and capped acorns
  // in natural burnished autumn colors softly tinted by the active palette across wide non-overlapping lanes)
  _initWoodlandAutumn() {
    this.woodlandGroup = new THREE.Group();
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // Helper: create procedural veined autumn leaf CanvasTexture (palmate for maple, pinnate for oak/birch)
    const createLeafTexture = (baseHex, edgeHex, veinHex, palmate) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');

      // Rich radial/linear autumn pigment blend with warm mottling
      const bg = ctx.createRadialGradient(128, 178, 14, 128, 120, 155);
      bg.addColorStop(0.0, baseHex);
      bg.addColorStop(0.68, baseHex);
      bg.addColorStop(1.0, edgeHex);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 256);

      // Subtle sun-dappled autumnal color mottling
      for (let i = 0; i < 42; i++) {
        const px = ((i * 73) % 240) + 8;
        const py = ((i * 137) % 240) + 8;
        const r = 14 + (i % 5) * 7;
        const g = ctx.createRadialGradient(px, py, 2, px, py, r);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(255, 226, 140, 0.16)' : 'rgba(92, 24, 8, 0.16)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
      }

      // Crisp botanical venation
      ctx.strokeStyle = veinHex;
      ctx.lineCap = 'round';
      if (palmate) {
        const rays = [
          { x: 128, y: 18, w: 3.4 },
          { x: 42, y: 84, w: 2.8 },
          { x: 214, y: 84, w: 2.8 },
          { x: 34, y: 174, w: 2.2 },
          { x: 222, y: 174, w: 2.2 },
        ];
        for (let i = 0; i < rays.length; i++) {
          const ray = rays[i];
          ctx.lineWidth = ray.w;
          ctx.beginPath();
          ctx.moveTo(128, 224);
          ctx.lineTo(ray.x, ray.y);
          ctx.stroke();

          // Fine branching lateral veins off each palmate rib
          ctx.lineWidth = 1.25;
          for (let k = 1; k <= 4; k++) {
            const frac = k * 0.20;
            const bx = 128 + (ray.x - 128) * frac;
            const by = 224 + (ray.y - 224) * frac;
            const dx = (ray.x - 128) * 0.16;
            const dy = (ray.y - 224) * 0.16;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx - dy * 0.85 + dx * 0.55, by + dx * 0.85 + dy * 0.55);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + dy * 0.85 + dx * 0.55, by - dx * 0.85 + dy * 0.55);
            ctx.stroke();
          }
        }
      } else {
        // Central midrib + graceful pinnate branching veins
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(128, 236);
        ctx.lineTo(128, 20);
        ctx.stroke();

        ctx.lineWidth = 1.65;
        for (let k = 0; k < 7; k++) {
          const y0 = 208 - k * 26;
          const span = 78 * Math.sin(((k + 1) / 8) * Math.PI);
          ctx.beginPath();
          ctx.moveTo(128, y0);
          ctx.quadraticCurveTo(128 - span * 0.55, y0 - 10, 128 - span, y0 - 26);
          ctx.moveTo(128, y0);
          ctx.quadraticCurveTo(128 + span * 0.55, y0 - 10, 128 + span, y0 - 26);
          ctx.stroke();
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Helper: create procedural acorn nut-grain & cross-hatched cupule cap CanvasTextures
    const createAcornNutTex = () => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0.0, '#6b2f10');
      g.addColorStop(0.42, '#92400e');
      g.addColorStop(0.85, '#78350f');
      g.addColorStop(1.0, '#451a03');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      // Subtle vertical oak-nut luster striations
      for (let i = 0; i < 36; i++) {
        const x = (i / 36) * 128;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 178, 0.10)' : 'rgba(38, 14, 4, 0.14)';
        ctx.fillRect(x, 0, 2, 128);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    const createAcornCapTex = () => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(0, 0, 128, 128);
      // Tactile diamond-scale cupule weave
      ctx.strokeStyle = 'rgba(20, 8, 2, 0.65)';
      ctx.lineWidth = 2.0;
      for (let y = -128; y < 256; y += 14) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(128, y + 96);
        ctx.moveTo(128, y);
        ctx.lineTo(0, y + 96);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(180, 118, 68, 0.24)';
      for (let row = 0; row < 12; row++) {
        for (let col = 0; col < 12; col++) {
          const cx = col * 11 + (row % 2) * 5.5;
          const cy = row * 11;
          ctx.beginPath();
          ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Helper: normalize planar ShapeGeometry UVs to [0,1] and add organic 3D leaf camber/wind-cupping
    const sculptCurvedLeafGeo = (shape, cupAmp = 0.095, archAmp = 0.08) => {
      const geo = new THREE.ShapeGeometry(shape, 10);
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      const sx = Math.max(bb.max.x - bb.min.x, 0.001);
      const sy = Math.max(bb.max.y - bb.min.y, 0.001);
      const pos = geo.attributes.position;
      const uvs = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const u = (x - bb.min.x) / sx;
        const v = (y - bb.min.y) / sy;
        uvs[i * 2] = u;
        uvs[i * 2 + 1] = v;
        const nx = (u - 0.5) * 2.0;
        const ny = v;
        const z = Math.sin(ny * Math.PI) * archAmp
          - (nx * nx) * cupAmp
          + Math.sin(nx * 4.2 + ny * 2.4) * 0.025;
        pos.setZ(i, z);
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return geo;
    };

    // Species A: Authentic 5-Lobed Sugar Maple Leaf silhouette
    const buildMapleLeafGeo = () => {
      const s = new THREE.Shape();
      s.moveTo(0.0, 0.0);
      // Right lower lobe
      s.lineTo(0.24, 0.02);
      s.lineTo(0.50, -0.05);
      s.lineTo(0.38, 0.12);
      s.lineTo(0.64, 0.24);
      s.lineTo(0.42, 0.30);
      s.lineTo(0.32, 0.34);
      // Right main lateral lobe
      s.lineTo(0.62, 0.44);
      s.lineTo(0.56, 0.56);
      s.lineTo(0.84, 0.72);
      s.lineTo(0.58, 0.76);
      s.lineTo(0.62, 0.90);
      s.lineTo(0.34, 0.80);
      s.lineTo(0.25, 0.74);
      // Center tall crown lobe
      s.lineTo(0.36, 1.04);
      s.lineTo(0.20, 1.02);
      s.lineTo(0.24, 1.24);
      s.lineTo(0.10, 1.18);
      s.lineTo(0.0, 1.44);
      // Mirror left half symmetrically
      s.lineTo(-0.10, 1.18);
      s.lineTo(-0.24, 1.24);
      s.lineTo(-0.20, 1.02);
      s.lineTo(-0.36, 1.04);
      s.lineTo(-0.25, 0.74);
      s.lineTo(-0.34, 0.80);
      s.lineTo(-0.62, 0.90);
      s.lineTo(-0.58, 0.76);
      s.lineTo(-0.84, 0.72);
      s.lineTo(-0.56, 0.56);
      s.lineTo(-0.62, 0.44);
      s.lineTo(-0.32, 0.34);
      s.lineTo(-0.42, 0.30);
      s.lineTo(-0.64, 0.24);
      s.lineTo(-0.38, 0.12);
      s.lineTo(-0.50, -0.05);
      s.lineTo(-0.24, 0.02);
      s.closePath();
      return sculptCurvedLeafGeo(s, 0.10, 0.09);
    };

    // Species B: Deeply Scalloped Autumn Oak Leaf silhouette
    const buildOakLeafGeo = () => {
      const s = new THREE.Shape();
      s.moveTo(0.0, 0.0);
      s.bezierCurveTo(0.18, 0.06, 0.32, 0.14, 0.28, 0.24);
      s.bezierCurveTo(0.22, 0.30, 0.15, 0.34, 0.20, 0.40);
      s.bezierCurveTo(0.38, 0.44, 0.52, 0.54, 0.44, 0.66);
      s.bezierCurveTo(0.36, 0.72, 0.20, 0.72, 0.24, 0.80);
      s.bezierCurveTo(0.44, 0.86, 0.54, 0.98, 0.42, 1.10);
      s.bezierCurveTo(0.34, 1.16, 0.18, 1.14, 0.20, 1.22);
      s.bezierCurveTo(0.30, 1.32, 0.18, 1.48, 0.0, 1.52);
      // Left mirror
      s.bezierCurveTo(-0.18, 1.48, -0.30, 1.32, -0.20, 1.22);
      s.bezierCurveTo(-0.18, 1.14, -0.34, 1.16, -0.42, 1.10);
      s.bezierCurveTo(-0.54, 0.98, -0.44, 0.86, -0.24, 0.80);
      s.bezierCurveTo(-0.20, 0.72, -0.36, 0.72, -0.44, 0.66);
      s.bezierCurveTo(-0.52, 0.54, -0.38, 0.44, -0.20, 0.40);
      s.bezierCurveTo(-0.15, 0.34, -0.22, 0.30, -0.28, 0.24);
      s.bezierCurveTo(-0.32, 0.14, -0.18, 0.06, 0.0, 0.0);
      return sculptCurvedLeafGeo(s, 0.085, 0.08);
    };

    // Species C: Graceful Tapered Golden Birch Leaf silhouette
    const buildBirchLeafGeo = () => {
      const s = new THREE.Shape();
      s.moveTo(0.0, 0.0);
      s.bezierCurveTo(0.34, 0.08, 0.54, 0.36, 0.44, 0.68);
      s.bezierCurveTo(0.36, 0.96, 0.16, 1.22, 0.0, 1.42);
      s.bezierCurveTo(-0.16, 1.22, -0.36, 0.96, -0.44, 0.68);
      s.bezierCurveTo(-0.54, 0.36, -0.34, 0.08, 0.0, 0.0);
      return sculptCurvedLeafGeo(s, 0.075, 0.07);
    };

    // Curved slender botanical petiole stem for leaves
    const petioleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.05, 0.0),
      new THREE.Vector3(0.03, -0.16, -0.02),
      new THREE.Vector3(0.09, -0.36, -0.05),
    ]);
    const petioleGeo = new THREE.TubeGeometry(petioleCurve, 10, 0.018, 6, false);

    // Sculpted 3D Acorn Lathe Geometries (smooth pointed nut + wider textured cupule cap + curved twig)
    const nutPts = [
      new THREE.Vector2(0.001, -0.50), // sharp bottom nib
      new THREE.Vector2(0.055, -0.44),
      new THREE.Vector2(0.18, -0.32),
      new THREE.Vector2(0.29, -0.10),
      new THREE.Vector2(0.31, 0.12),
      new THREE.Vector2(0.27, 0.28),
      new THREE.Vector2(0.001, 0.30),
    ];
    const acornNutGeo = new THREE.LatheGeometry(nutPts, 24);

    const capPts = [
      new THREE.Vector2(0.325, 0.08),
      new THREE.Vector2(0.355, 0.16),
      new THREE.Vector2(0.345, 0.27),
      new THREE.Vector2(0.285, 0.37),
      new THREE.Vector2(0.16, 0.44),
      new THREE.Vector2(0.045, 0.47),
      new THREE.Vector2(0.001, 0.47),
    ];
    const acornCapGeo = new THREE.LatheGeometry(capPts, 24);

    const acornTwigCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.45, 0.0),
      new THREE.Vector3(0.02, 0.58, 0.01),
      new THREE.Vector3(0.08, 0.72, -0.02),
    ]);
    const acornTwigGeo = new THREE.TubeGeometry(acornTwigCurve, 8, 0.028, 6, false);

    const mapleGeo = buildMapleLeafGeo();
    const oakGeo = buildOakLeafGeo();
    const birchGeo = buildBirchLeafGeo();

    // Rich natural autumn textures & shared materials (burnished amber, crimson, russet, golden ochre, oak brown)
    const mapleCrimsonTex = createLeafTexture('#c8281c', '#7c1212', 'rgba(255, 206, 128, 0.58)', true);
    const mapleAmberTex = createLeafTexture('#e07b16', '#9a2f08', 'rgba(255, 232, 165, 0.62)', true);
    const oakRussetTex = createLeafTexture('#b54714', '#6d2409', 'rgba(248, 198, 130, 0.52)', false);
    const birchGoldTex = createLeafTexture('#d89c14', '#9a5b0c', 'rgba(255, 244, 186, 0.58)', false);
    const acornNutTex = createAcornNutTex();
    const acornCapTex = createAcornCapTex();

    this.woodlandLeafMats = [
      {
        baseHex: new THREE.Color('#dc3826'),
        emissiveHex: new THREE.Color('#991b1b'),
        mat: new THREE.MeshStandardMaterial({
          map: mapleCrimsonTex,
          color: 0xdc3826,
          emissive: 0x991b1b,
          emissiveIntensity: 0.30,
          roughness: 0.44,
          metalness: 0.06,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        }),
      },
      {
        baseHex: new THREE.Color('#ea8c1e'),
        emissiveHex: new THREE.Color('#b45309'),
        mat: new THREE.MeshStandardMaterial({
          map: mapleAmberTex,
          color: 0xea8c1e,
          emissive: 0xb45309,
          emissiveIntensity: 0.32,
          roughness: 0.42,
          metalness: 0.08,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        }),
      },
      {
        baseHex: new THREE.Color('#c25018'),
        emissiveHex: new THREE.Color('#7c2d12'),
        mat: new THREE.MeshStandardMaterial({
          map: oakRussetTex,
          color: 0xc25018,
          emissive: 0x7c2d12,
          emissiveIntensity: 0.28,
          roughness: 0.48,
          metalness: 0.05,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        }),
      },
      {
        baseHex: new THREE.Color('#e0a61c'),
        emissiveHex: new THREE.Color('#a16207'),
        mat: new THREE.MeshStandardMaterial({
          map: birchGoldTex,
          color: 0xe0a61c,
          emissive: 0xa16207,
          emissiveIntensity: 0.30,
          roughness: 0.40,
          metalness: 0.08,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        }),
      },
    ];

    this.woodlandStemMat = new THREE.MeshStandardMaterial({
      color: 0x5c2e14,
      emissive: 0x2b1206,
      emissiveIntensity: 0.20,
      roughness: 0.78,
      metalness: 0.04,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.acornNutMat = new THREE.MeshStandardMaterial({
      map: acornNutTex,
      color: 0xa85520,
      emissive: 0x451a03,
      emissiveIntensity: 0.24,
      roughness: 0.24,
      metalness: 0.10,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.acornCapMat = new THREE.MeshStandardMaterial({
      map: acornCapTex,
      color: 0x6b3a1e,
      emissive: 0x271005,
      emissiveIntensity: 0.20,
      roughness: 0.84,
      metalness: 0.02,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    // 12 Free-wandering woodland elements (5 Maple, 2 Oak, 2 Birch, 3 Capped Acorns) with varied sizes,
    // random initial orientations & organic non-gridded scatter across the full canvas
    const woodlandSpecs = [
      { kind: 'maple', matIdx: 0, scale: 1.18 },
      { kind: 'acorn', matIdx: 0, scale: 0.94 },
      { kind: 'birch', matIdx: 3, scale: 0.84 },
      { kind: 'maple', matIdx: 1, scale: 0.92 },
      { kind: 'oak',   matIdx: 2, scale: 1.14 },
      { kind: 'maple', matIdx: 1, scale: 1.24 },
      { kind: 'acorn', matIdx: 0, scale: 1.10 },
      { kind: 'birch', matIdx: 3, scale: 1.06 },
      { kind: 'acorn', matIdx: 0, scale: 0.82 },
      { kind: 'maple', matIdx: 0, scale: 0.80 },
      { kind: 'oak',   matIdx: 2, scale: 0.96 },
      { kind: 'maple', matIdx: 1, scale: 1.08 },
    ];

    this.woodlandItems = [];
    for (let i = 0; i < woodlandSpecs.length; i++) {
      const cfg = woodlandSpecs[i];
      const root = new THREE.Group();

      if (cfg.kind === 'acorn') {
        const nut = new THREE.Mesh(acornNutGeo, this.acornNutMat);
        const cap = new THREE.Mesh(acornCapGeo, this.acornCapMat);
        const twig = new THREE.Mesh(acornTwigGeo, this.woodlandStemMat);
        root.add(nut, cap, twig);
      } else {
        const leafGeo = cfg.kind === 'maple' ? mapleGeo : (cfg.kind === 'oak' ? oakGeo : birchGeo);
        const blade = new THREE.Mesh(leafGeo, this.woodlandLeafMats[cfg.matIdx].mat);
        blade.position.y = -0.52;
        const stem = new THREE.Mesh(petioleGeo, this.woodlandStemMat);
        stem.position.y = -0.52;
        root.add(blade, stem);
      }

      root.scale.setScalar(cfg.scale);
      this.woodlandGroup.add(root);

      // Organic non-gridded starting scatter (rejection-spaced so nothing starts overlapping)
      let sx = (Math.random() - 0.5) * 14.0;
      let sy = (Math.random() - 0.5) * 7.2;
      for (let attempt = 0; attempt < 24; attempt++) {
        let ok = true;
        for (let j = 0; j < this.woodlandItems.length; j++) {
          if (Math.hypot(sx - this.woodlandItems[j].x, sy - this.woodlandItems[j].y) < 2.35) {
            ok = false;
            break;
          }
        }
        if (ok) break;
        sx = (Math.random() - 0.5) * 14.4;
        sy = (Math.random() - 0.5) * 7.4;
      }

      const isAcorn = cfg.kind === 'acorn';
      const dirAng = Math.random() * Math.PI * 2;
      const speed = isAcorn ? (0.20 + Math.random() * 0.14) : (0.24 + Math.random() * 0.18);
      this.woodlandItems.push({
        root,
        isAcorn,
        x: sx,
        y: sy,
        z: (Math.random() - 0.5) * 2.6,
        vx: Math.cos(dirAng) * speed,
        vy: Math.sin(dirAng) * speed,
        speed,
        baseScale: cfg.scale,
        radius: 1.18 * cfg.scale,
        baseAngleZ: (Math.random() - 0.5) * Math.PI * 1.6,
        phase: Math.random() * Math.PI * 2,
        wanderFreq: 0.14 + Math.random() * 0.14,
        spinX: (Math.random() < 0.5 ? 1 : -1) * (isAcorn ? 0.12 : 0.18),
        spinY: (Math.random() < 0.5 ? 1 : -1) * (isAcorn ? 0.18 : 0.24),
        spinZ: (Math.random() < 0.5 ? 1 : -1) * (isAcorn ? 0.08 : 0.14),
      });
    }

    this.woodlandGroup.visible = false;
    this.scene.add(this.woodlandGroup);
  }

  // 3D WORLD 20: Paper-Thin Translucent Playing Cards (8 flat glass A/K/Q/J cards wandering freely
  // at varied sizes & angles with occasional weightless flat flips and zero card back)
  _initPlayingCards() {
    this.arcanaGroup = new THREE.Group();
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // Paper-thin flat rounded-rectangle outline & single flat card plane (zero 3D slab thickness)
    const cardW = 1.24;
    const cardH = 1.78;
    const cardR = 0.12;
    const makeRoundedRectShape = (w, h, r) => {
      const hw = w * 0.5;
      const hh = h * 0.5;
      const s = new THREE.Shape();
      s.moveTo(-hw + r, -hh);
      s.lineTo(hw - r, -hh);
      s.quadraticCurveTo(hw, -hh, hw, -hh + r);
      s.lineTo(hw, hh - r);
      s.quadraticCurveTo(hw, hh, hw - r, hh);
      s.lineTo(-hw + r, hh);
      s.quadraticCurveTo(-hw, hh, -hw, hh - r);
      s.lineTo(-hw, -hh + r);
      s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      return s;
    };

    const rimShape = makeRoundedRectShape(cardW, cardH, cardR);
    const rimPts2D = rimShape.getSpacedPoints(56);
    const rimPts3D = rimPts2D.map((pt) => new THREE.Vector3(pt.x, pt.y, 0.0));
    const rimLineGeo = new THREE.BufferGeometry().setFromPoints(rimPts3D);

    const facePlaneGeo = new THREE.PlaneGeometry(cardW, cardH);

    // Crisp vector Bezier suit renderer (Hearts, Diamonds, Spades, Clubs — identical on every OS/browser)
    const drawSuitPath = (ctx, suit, cx, cy, size) => {
      ctx.beginPath();
      if (suit === 'hearts') {
        const topY = cy - size * 0.24;
        ctx.moveTo(cx, cy + size * 0.62);
        ctx.bezierCurveTo(cx - size * 0.12, cy + size * 0.42, cx - size * 0.62, cy + size * 0.12, cx - size * 0.62, topY);
        ctx.bezierCurveTo(cx - size * 0.62, cy - size * 0.66, cx - size * 0.08, cy - size * 0.66, cx, cy - size * 0.28);
        ctx.bezierCurveTo(cx + size * 0.08, cy - size * 0.66, cx + size * 0.62, cy - size * 0.66, cx + size * 0.62, topY);
        ctx.bezierCurveTo(cx + size * 0.62, cy + size * 0.12, cx + size * 0.12, cy + size * 0.42, cx, cy + size * 0.62);
        ctx.closePath();
      } else if (suit === 'diamonds') {
        ctx.moveTo(cx, cy - size * 0.66);
        ctx.quadraticCurveTo(cx + size * 0.24, cy - size * 0.22, cx + size * 0.56, cy);
        ctx.quadraticCurveTo(cx + size * 0.24, cy + size * 0.22, cx, cy + size * 0.66);
        ctx.quadraticCurveTo(cx - size * 0.24, cy + size * 0.22, cx - size * 0.56, cy);
        ctx.quadraticCurveTo(cx - size * 0.24, cy - size * 0.22, cx, cy - size * 0.66);
        ctx.closePath();
      } else if (suit === 'spades') {
        // Inverted heart blade + tapered royal stem base
        ctx.moveTo(cx, cy - size * 0.66);
        ctx.bezierCurveTo(cx + size * 0.14, cy - size * 0.42, cx + size * 0.60, cy - size * 0.10, cx + size * 0.60, cy + size * 0.18);
        ctx.bezierCurveTo(cx + size * 0.60, cy + size * 0.46, cx + size * 0.18, cy + size * 0.48, cx + size * 0.09, cy + size * 0.26);
        ctx.quadraticCurveTo(cx + size * 0.12, cy + size * 0.48, cx + size * 0.26, cy + size * 0.64);
        ctx.lineTo(cx - size * 0.26, cy + size * 0.64);
        ctx.quadraticCurveTo(cx - size * 0.12, cy + size * 0.48, cx - size * 0.09, cy + size * 0.26);
        ctx.bezierCurveTo(cx - size * 0.18, cy + size * 0.48, cx - size * 0.60, cy + size * 0.46, cx - size * 0.60, cy + size * 0.18);
        ctx.bezierCurveTo(cx - size * 0.60, cy - size * 0.10, cx - size * 0.14, cy - size * 0.42, cx, cy - size * 0.66);
        ctx.closePath();
      } else {
        // Clubs: 3 sculpted trefoil lobes + tapered royal base
        const r = size * 0.285;
        ctx.arc(cx, cy - size * 0.28, r, 0, Math.PI * 2);
        ctx.moveTo(cx - size * 0.30 + r, cy + size * 0.10);
        ctx.arc(cx - size * 0.30, cy + size * 0.10, r, 0, Math.PI * 2);
        ctx.moveTo(cx + size * 0.30 + r, cy + size * 0.10);
        ctx.arc(cx + size * 0.30, cy + size * 0.10, r, 0, Math.PI * 2);
        ctx.moveTo(cx, cy + size * 0.06);
        ctx.lineTo(cx + size * 0.24, cy + size * 0.64);
        ctx.lineTo(cx - size * 0.24, cy + size * 0.64);
        ctx.closePath();
      }
    };

    const fillSuitStyled = (ctx, suit, cx, cy, size, isRed, isHero) => {
      ctx.save();
      drawSuitPath(ctx, suit, cx, cy, size);
      const grad = ctx.createLinearGradient(cx - size * 0.5, cy - size * 0.6, cx + size * 0.5, cy + size * 0.6);
      if (isRed) {
        grad.addColorStop(0.0, 'rgba(255, 72, 102, 0.90)');
        grad.addColorStop(0.5, 'rgba(220, 24, 62, 0.86)');
        grad.addColorStop(1.0, 'rgba(154, 14, 42, 0.90)');
      } else {
        grad.addColorStop(0.0, 'rgba(42, 48, 64, 0.90)');
        grad.addColorStop(0.5, 'rgba(14, 17, 26, 0.92)');
        grad.addColorStop(1.0, 'rgba(4, 6, 10, 0.94)');
      }
      ctx.fillStyle = grad;
      ctx.fill();

      // Luminous rim outline so both crimson & obsidian suits stay jewel-crisp over dark or bright backdrops
      ctx.lineWidth = isHero ? 3.2 : 1.6;
      ctx.strokeStyle = isRed
        ? 'rgba(255, 214, 220, 0.72)'
        : 'rgba(248, 230, 188, 0.88)';
      ctx.stroke();

      // Subtle glossy specular crescent glint on the hero emblem
      if (isHero) {
        ctx.save();
        ctx.clip();
        const spec = ctx.createLinearGradient(cx - size * 0.6, cy - size * 0.6, cx + size * 0.2, cy + size * 0.2);
        spec.addColorStop(0.0, 'rgba(255, 255, 255, 0.30)');
        spec.addColorStop(0.55, 'rgba(255, 255, 255, 0.05)');
        spec.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
        ctx.fillStyle = spec;
        ctx.fillRect(cx - size, cy - size, size * 2, size * 2);
        ctx.restore();
      }
      ctx.restore();
    };

    const roundedRectPath2D = (ctx, x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    // High-resolution procedural translucent glass playing card face CanvasTexture
    const createCardFaceTexture = (rank, suit) => {
      const W = 320;
      const H = 448;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, W, H);

      const isRed = suit === 'hearts' || suit === 'diamonds';

      // Soft translucent frosted-glass card silhouette wash
      ctx.save();
      roundedRectPath2D(ctx, 6, 6, W - 12, H - 12, 28);
      const glassGrad = ctx.createLinearGradient(0, 0, W, H);
      glassGrad.addColorStop(0.0, 'rgba(255, 252, 246, 0.26)');
      glassGrad.addColorStop(0.45, 'rgba(235, 242, 255, 0.11)');
      glassGrad.addColorStop(1.0, 'rgba(248, 232, 200, 0.20)');
      ctx.fillStyle = glassGrad;
      ctx.fill();

      // Subtle diagonal glass reflection sheen streak
      ctx.clip();
      const sheen = ctx.createLinearGradient(0, 40, W, H - 80);
      sheen.addColorStop(0.0, 'rgba(255,255,255,0.0)');
      sheen.addColorStop(0.42, 'rgba(255,255,255,0.14)');
      sheen.addColorStop(0.50, 'rgba(255,255,255,0.03)');
      sheen.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Outer beveled glass border + delicate inner filigree hairline frame
      roundedRectPath2D(ctx, 8, 8, W - 16, H - 16, 26);
      ctx.strokeStyle = 'rgba(252, 238, 208, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      roundedRectPath2D(ctx, 20, 20, W - 40, H - 40, 18);
      ctx.strokeStyle = isRed
        ? 'rgba(255, 168, 182, 0.42)'
        : 'rgba(240, 224, 184, 0.44)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Subtle translucent ornamental halo ring behind the center suit
      ctx.save();
      ctx.strokeStyle = isRed
        ? 'rgba(255, 180, 194, 0.34)'
        : 'rgba(248, 230, 188, 0.36)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.5, 92, 0, Math.PI * 2);
      ctx.stroke();
      if (rank === 'A') {
        // Ornate rotated diamond halo for Aces
        ctx.beginPath();
        ctx.moveTo(W * 0.5, H * 0.5 - 114);
        ctx.lineTo(W * 0.5 + 88, H * 0.5);
        ctx.lineTo(W * 0.5, H * 0.5 + 114);
        ctx.lineTo(W * 0.5 - 88, H * 0.5);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      // Corner indices helper (top-left upright & bottom-right inverted 180 deg)
      const drawCorner = () => {
        ctx.font = '700 48px Georgia, "Times New Roman", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isRed ? 'rgba(235, 34, 72, 0.94)' : 'rgba(16, 20, 30, 0.95)';
        ctx.strokeStyle = isRed ? 'rgba(255, 218, 224, 0.72)' : 'rgba(248, 232, 194, 0.90)';
        ctx.lineWidth = 2.0;
        ctx.strokeText(rank, 54, 62);
        ctx.fillText(rank, 54, 62);
        fillSuitStyled(ctx, suit, 54, 108, 23, isRed, false);
      };

      drawCorner();
      ctx.save();
      ctx.translate(W, H);
      ctx.rotate(Math.PI);
      drawCorner();
      ctx.restore();

      // Large sculptural center suit emblem
      fillSuitStyled(ctx, suit, W * 0.5, H * 0.5, 88, isRed, true);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // 8 Paper-thin translucent playing cards (A, K, Q, J x Hearts, Diamonds, Spades, Clubs)
    // Varied natural sizes, varied random angles, free-wandering trajectories & occasional weightless flat flips
    const cardDeckSpec = [
      { rank: 'A', suit: 'spades',   scale: 1.16 },
      { rank: 'K', suit: 'hearts',   scale: 0.86 },
      { rank: 'Q', suit: 'diamonds', scale: 1.04 },
      { rank: 'J', suit: 'clubs',    scale: 0.78 },
      { rank: 'A', suit: 'hearts',   scale: 0.94 },
      { rank: 'K', suit: 'clubs',    scale: 1.12 },
      { rank: 'Q', suit: 'spades',   scale: 0.82 },
      { rank: 'J', suit: 'diamonds', scale: 1.00 },
    ];

    this.arcanaCards = [];
    this.arcanaFaceMats = [];
    this.arcanaRimMats = [];

    for (let i = 0; i < cardDeckSpec.length; i++) {
      const spec = cardDeckSpec[i];
      const tex = createCardFaceTexture(spec.rank, spec.suit);
      // Unlit flat translucent material so cards always read crisp and paper-thin (never shaded like a 3D block)
      const faceMat = new THREE.MeshBasicMaterial({
        map: tex,
        color: 0xffffff,
        side: THREE.FrontSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      this.arcanaFaceMats.push(faceMat);

      const rimMat = new THREE.LineBasicMaterial({
        color: 0xf7e3b5,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.arcanaRimMats.push(rimMat);

      const root = new THREE.Group();
      root.rotation.order = 'ZYX';

      // Razor-coplanar front & reverse faces (zero thickness, zero card back, A/K/Q/J readable on both sides when flipped)
      const frontFace = new THREE.Mesh(facePlaneGeo, faceMat);
      frontFace.position.z = 0.0005;
      root.add(frontFace);

      const backFace = new THREE.Mesh(facePlaneGeo, faceMat);
      backFace.position.z = -0.0005;
      backFace.rotation.y = Math.PI;
      root.add(backFace);

      const flatRim = new THREE.LineLoop(rimLineGeo, rimMat);
      root.add(flatRim);

      root.scale.setScalar(spec.scale);
      this.arcanaGroup.add(root);

      // Rejection-spaced organic starting scatter across the canvas (zero grid/rows)
      let sx = (Math.random() - 0.5) * 14.0;
      let sy = (Math.random() - 0.5) * 6.8;
      for (let attempt = 0; attempt < 28; attempt++) {
        let ok = true;
        for (let j = 0; j < this.arcanaCards.length; j++) {
          if (Math.hypot(sx - this.arcanaCards[j].x, sy - this.arcanaCards[j].y) < 3.1) {
            ok = false;
            break;
          }
        }
        if (ok) break;
        sx = (Math.random() - 0.5) * 14.4;
        sy = (Math.random() - 0.5) * 7.0;
      }

      const dirAng = Math.random() * Math.PI * 2;
      const speed = 0.22 + Math.random() * 0.18;
      this.arcanaCards.push({
        root,
        faceMat,
        rimMat,
        x: sx,
        y: sy,
        z: (Math.random() - 0.5) * 1.4,
        vx: Math.cos(dirAng) * speed,
        vy: Math.sin(dirAng) * speed,
        speed,
        baseScale: spec.scale,
        radius: 1.42 * spec.scale,
        baseAngleZ: (Math.random() - 0.5) * 1.15,
        tiltFreq: 0.12 + Math.random() * 0.10,
        tiltAmp: 0.14 + Math.random() * 0.14,
        wanderFreq: 0.13 + Math.random() * 0.12,
        phase: Math.random() * Math.PI * 2,
        // Staggered asynchronous flat flip cadence (~18..30s between flips, smooth ~2.8s flip duration)
        flipPeriod: 18.0 + i * 2.1 + Math.random() * 4.0,
        flipOffset: i * 3.7 + Math.random() * 6.0,
        flipDir: i % 2 === 0 ? 1 : -1,
      });
    }

    // 2 Pairs (4 total) of Proportionally Sized Frosted-Crystal Translucent Dice
    // Matched to the playing cards' frosted-glass aesthetic: 1 pair crimson-pip (Hearts/Diamonds)
    // and 1 pair obsidian-gold-pip (Spades/Clubs), wandering independently with moderate 3D spin & twirl.
    const dieSize = 0.44; // ~35% of cardW (1.24), true-to-scale beside standard playing cards
    const dieGeo = new THREE.BoxGeometry(dieSize, dieSize, dieSize);
    const dieEdgesGeo = new THREE.EdgesGeometry(dieGeo);

    const PIP_LAYOUTS = {
      1: [[0.50, 0.50]],
      2: [[0.285, 0.285], [0.715, 0.715]],
      3: [[0.285, 0.285], [0.50, 0.50], [0.715, 0.715]],
      4: [[0.285, 0.285], [0.715, 0.285], [0.285, 0.715], [0.715, 0.715]],
      5: [[0.285, 0.285], [0.715, 0.285], [0.50, 0.50], [0.285, 0.715], [0.715, 0.715]],
      6: [[0.285, 0.285], [0.715, 0.285], [0.285, 0.50], [0.715, 0.50], [0.285, 0.715], [0.715, 0.715]],
    };

    const createDieFaceTexture = (pips, isRed) => {
      const S = 256;
      const c = document.createElement('canvas');
      c.width = S;
      c.height = S;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, S, S);

      // Soft frosted crystal-glass face wash matching the playing cards
      ctx.save();
      roundedRectPath2D(ctx, 8, 8, S - 16, S - 16, 28);
      const glassGrad = ctx.createLinearGradient(0, 0, S, S);
      glassGrad.addColorStop(0.0, 'rgba(255, 252, 246, 0.29)');
      glassGrad.addColorStop(0.46, 'rgba(235, 242, 255, 0.13)');
      glassGrad.addColorStop(1.0, 'rgba(248, 232, 200, 0.22)');
      ctx.fillStyle = glassGrad;
      ctx.fill();

      // Subtle diagonal crystal glass bevel sheen
      ctx.save();
      ctx.clip();
      const sheen = ctx.createLinearGradient(0, 0, S * 0.78, S * 0.78);
      sheen.addColorStop(0.0, 'rgba(255, 255, 255, 0.18)');
      sheen.addColorStop(0.48, 'rgba(255, 255, 255, 0.02)');
      sheen.addColorStop(1.0, 'rgba(255, 248, 232, 0.08)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, S, S);
      ctx.restore();

      // Delicate inner champagne-gold pinstripe chamfer
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = 'rgba(248, 230, 188, 0.36)';
      ctx.stroke();
      ctx.restore();

      // Jewel-styled pips (crimson w/ rose-pearl rim or obsidian w/ warm gold rim)
      const coords = PIP_LAYOUTS[pips] || PIP_LAYOUTS[1];
      const baseR = pips === 1 ? S * 0.112 : S * 0.086;
      for (let k = 0; k < coords.length; k++) {
        const px = coords[k][0] * S;
        const py = coords[k][1] * S;

        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, baseR, 0, Math.PI * 2);
        const pGrad = ctx.createLinearGradient(px - baseR, py - baseR, px + baseR, py + baseR);
        if (isRed) {
          pGrad.addColorStop(0.0, 'rgba(255, 76, 108, 0.94)');
          pGrad.addColorStop(0.5, 'rgba(220, 24, 62, 0.90)');
          pGrad.addColorStop(1.0, 'rgba(154, 14, 42, 0.94)');
        } else {
          pGrad.addColorStop(0.0, 'rgba(46, 54, 72, 0.92)');
          pGrad.addColorStop(0.5, 'rgba(14, 17, 26, 0.94)');
          pGrad.addColorStop(1.0, 'rgba(4, 6, 10, 0.96)');
        }
        ctx.fillStyle = pGrad;
        ctx.fill();

        ctx.lineWidth = pips === 1 ? 3.2 : 2.4;
        ctx.strokeStyle = isRed
          ? 'rgba(255, 218, 224, 0.80)'
          : 'rgba(248, 230, 188, 0.90)';
        ctx.stroke();

        // Tiny glossy specular crescent on each pip
        ctx.beginPath();
        ctx.arc(px - baseR * 0.28, py - baseR * 0.28, baseR * 0.26, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.fill();
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Authentic die face order for BoxGeometry [+X, -X, +Y, -Y, +Z, -Z]: opposite faces sum to 7
    const DIE_FACE_ORDER = [1, 6, 2, 5, 3, 4];
    const redDieTextures = DIE_FACE_ORDER.map((n) => createDieFaceTexture(n, true));
    const blackDieTextures = DIE_FACE_ORDER.map((n) => createDieFaceTexture(n, false));

    const diceSpec = [
      { isRed: true,  scale: 1.06 },
      { isRed: true,  scale: 0.92 },
      { isRed: false, scale: 1.00 },
      { isRed: false, scale: 0.88 },
    ];

    this.arcanaDice = [];
    const existingPositions = this.arcanaCards.map((c) => ({ x: c.x, y: c.y }));

    for (let i = 0; i < diceSpec.length; i++) {
      const spec = diceSpec[i];
      const texSet = spec.isRed ? redDieTextures : blackDieTextures;

      // Per-die face material array (shares textures, independent edgeFade opacity)
      const faceMats = texSet.map((tex) => new THREE.MeshBasicMaterial({
        map: tex,
        color: 0xffffff,
        side: THREE.FrontSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }));

      const edgeMat = new THREE.LineBasicMaterial({
        color: 0xf7e3b5,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';

      const cubeMesh = new THREE.Mesh(dieGeo, faceMats);
      root.add(cubeMesh);

      const cubeEdges = new THREE.LineSegments(dieEdgesGeo, edgeMat);
      root.add(cubeEdges);

      root.scale.setScalar(spec.scale);
      this.arcanaGroup.add(root);

      // Rejection-spaced organic starting scatter avoiding both cards and other dice
      let sx = (Math.random() - 0.5) * 14.0;
      let sy = (Math.random() - 0.5) * 6.8;
      for (let attempt = 0; attempt < 32; attempt++) {
        let ok = true;
        for (let j = 0; j < existingPositions.length; j++) {
          if (Math.hypot(sx - existingPositions[j].x, sy - existingPositions[j].y) < 2.45) {
            ok = false;
            break;
          }
        }
        if (ok) break;
        sx = (Math.random() - 0.5) * 14.4;
        sy = (Math.random() - 0.5) * 7.0;
      }
      existingPositions.push({ x: sx, y: sy });

      const dirAng = Math.random() * Math.PI * 2;
      const speed = 0.24 + Math.random() * 0.18;
      const sSignX = i % 2 === 0 ? 1 : -1;
      const sSignY = i < 2 ? 1 : -1;
      const sSignZ = (i === 1 || i === 2) ? 1 : -1;

      this.arcanaDice.push({
        root,
        faceMats,
        edgeMat,
        x: sx,
        y: sy,
        z: (Math.random() - 0.5) * 1.4,
        vx: Math.cos(dirAng) * speed,
        vy: Math.sin(dirAng) * speed,
        speed,
        baseScale: spec.scale,
        radius: 0.72 * spec.scale,
        wanderFreq: 0.14 + Math.random() * 0.12,
        phase: Math.random() * Math.PI * 2,
        // Moderate continuous 3-axis weightless spin + occasional graceful twirl flourish
        baseRotX: Math.random() * Math.PI * 2,
        baseRotY: Math.random() * Math.PI * 2,
        baseRotZ: Math.random() * Math.PI * 2,
        spinX: sSignX * (0.20 + Math.random() * 0.16),
        spinY: sSignY * (0.24 + Math.random() * 0.18),
        spinZ: sSignZ * (0.14 + Math.random() * 0.14),
        twirlPeriod: 15.0 + i * 2.4 + Math.random() * 4.0,
        twirlOffset: i * 4.1 + Math.random() * 5.0,
        twirlDir: i % 2 === 0 ? 1 : -1,
      });
    }

    // Unified wanderer pool so all 8 playing cards & 4 dice gracefully curve around each other
    this.arcanaWanderers = [...this.arcanaCards, ...this.arcanaDice];

    this.arcanaGroup.visible = false;
    this.scene.add(this.arcanaGroup);
  }

  // 3D WORLD 20: Horizon-Gliding 3D Raptors & Nocturnal Owls
  // Golden Eagle, Red-Tailed Hawk, Peregrine Falcon + Barn Owl, Great Horned Owl & Snowy Owl
  // gliding in true 3D banked horizon thermal orbits with sculpted 3D bodies & translucent feathered wings
  _initSoaringRaptors() {
    this.raptorGroup = new THREE.Group();
    this.raptors = [];

    // Helper: Paint crisp 1024x512 procedural feather atlas encoding:
    //   R = ink-wash plumage density (high in torso/coverts, soft at outer wingtips/tail)
    //   G = feather barb/shaft striations & natural underwing barring
    //   B = sunlit translucent backlight mask (strong along primary tips, trailing edge & fanned tail)
    //   A = razor-sharp feathered wing & tail silhouette alpha mask
    const createRaptorFeatherTex = (variant) => {
      const W = 1024;
      const H = 512;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, W, H);

      const cx = W * 0.5;
      const isFalcon = variant === 'falcon';
      const isOwl = variant === 'owl';

      // Helper to paint one tapered individual feather (quill + translucent sunlit edges)
      const drawFeather = (x0, y0, angle, len, halfW, inkR, grainG, rimB, alpha = 1.0) => {
        ctx.save();
        ctx.translate(x0, y0);
        ctx.rotate(angle);
        const grad = ctx.createLinearGradient(0, 0, len, 0);
        const r0 = Math.round(inkR * 255);
        const r1 = Math.round(Math.max(22, inkR * 0.42 * 255));
        const g0 = Math.round(grainG * 255);
        const b0 = Math.round(Math.min(255, rimB * 0.55 * 255));
        const b1 = Math.round(Math.min(255, Math.max(150, rimB * 255)));
        grad.addColorStop(0.0, `rgba(${r0}, ${g0}, ${b0}, ${alpha})`);
        grad.addColorStop(0.62, `rgba(${Math.round((r0 + r1) * 0.5)}, ${Math.min(255, g0 + 24)}, ${Math.round((b0 + b1) * 0.6)}, ${alpha})`);
        grad.addColorStop(1.0, `rgba(${r1}, ${Math.min(255, g0 + 38)}, ${b1}, ${alpha * 0.92})`);
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.moveTo(0, -halfW * 0.72);
        ctx.bezierCurveTo(len * 0.35, -halfW * 1.06, len * 0.78, -halfW * 0.85, len, 0);
        ctx.bezierCurveTo(len * 0.78, halfW * 0.85, len * 0.35, halfW * 1.06, 0, halfW * 0.72);
        ctx.closePath();
        ctx.fill();

        // Delicate sunlit feather rachis (central quill shaft)
        ctx.strokeStyle = `rgba(${Math.max(15, r1 - 15)}, 228, ${Math.min(255, b1 + 20)}, ${alpha * 0.34})`;
        ctx.lineWidth = Math.max(1.2, halfW * 0.14);
        ctx.beginPath();
        ctx.moveTo(len * 0.08, 0);
        ctx.lineTo(len * 0.92, 0);
        ctx.stroke();
        ctx.restore();
      };

      // 1. Fanned Tail (broad fanned eagle/hawk, sleek wedge falcon, soft rounded compact owl tail)
      const tailRootY = isFalcon ? 318 : (isOwl ? 314 : 326);
      const tailCount = isFalcon ? 7 : (isOwl ? 9 : 9);
      const tailSpread = isFalcon ? 0.34 : (isOwl ? 0.54 : 0.78);
      const tailLenBase = isFalcon ? 168 : (isOwl ? 124 : 158);
      for (let i = 0; i < tailCount; i++) {
        const u = tailCount > 1 ? (i / (tailCount - 1)) * 2 - 1 : 0;
        const ang = Math.PI * 0.5 + u * tailSpread;
        const fLen = tailLenBase * (1.0 - Math.abs(u) * (isFalcon ? 0.10 : (isOwl ? 0.18 : 0.13)));
        const fW = isFalcon ? 13.5 : (isOwl ? 22.0 : 19.5);
        const rimGlow = 0.74 + Math.abs(u) * 0.22;
        drawFeather(cx + u * (isFalcon ? 8 : 14), tailRootY, ang, fLen, fW, 0.56, 0.58 + (i % 2) * 0.14, rimGlow, 0.96);
      }

      // 2. Sculpted Wings (symmetric left & right)
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(cx, 0);
        ctx.scale(side, 1);

        if (isOwl) {
          // --- Broad, Rounded Moth-Silent Owl Wings ---
          const oGrad = ctx.createLinearGradient(0, 120, 0, 305);
          oGrad.addColorStop(0.0, 'rgba(224, 150, 74, 0.98)');   // Soft plush leading edge
          oGrad.addColorStop(0.55, 'rgba(154, 185, 145, 0.96)'); // Broad silent flight feathers
          oGrad.addColorStop(0.85, 'rgba(105, 210, 212, 0.94)'); // Luminous soft-fringed trailing edge
          oGrad.addColorStop(1.0, 'rgba(72, 232, 248, 0.92)');
          ctx.fillStyle = oGrad;

          ctx.beginPath();
          ctx.moveTo(14, 142);
          ctx.bezierCurveTo(112, 114, 248, 108, 368, 134);
          ctx.bezierCurveTo(432, 148, 464, 184, 456, 224);
          ctx.bezierCurveTo(444, 266, 376, 294, 276, 298);
          ctx.bezierCurveTo(168, 302, 74, 294, 14, 268);
          ctx.closePath();
          ctx.fill();

          // Soft rounded scalloped secondary & outer owl feathers
          for (let s = 0; s < 12; s++) {
            const st = s / 11;
            const sx = 42 + st * 340;
            const sy = 268 - Math.pow(st, 1.7) * 44 + Math.sin(st * Math.PI) * 14;
            const sLen = 40 + Math.sin(st * Math.PI) * 16;
            const sAng = Math.PI * 0.5 + 0.10 - st * 0.36;
            drawFeather(sx, sy, sAng, sLen, 19.0, 0.46, 0.68 + (s % 2) * 0.14, 0.90, 0.95);
          }

          // Broad rounded owl wingtip primaries (softly notched, not razor-pointed)
          const owlTips = [
            { x: 412, y: 152, ang: -0.10, len: 74, w: 15.5 },
            { x: 422, y: 174, ang:  0.04, len: 80, w: 16.5 },
            { x: 418, y: 198, ang:  0.18, len: 78, w: 16.5 },
            { x: 404, y: 222, ang:  0.34, len: 72, w: 16.0 },
            { x: 382, y: 244, ang:  0.50, len: 64, w: 15.5 },
          ];
          for (let p = 0; p < owlTips.length; p++) {
            const pr = owlTips[p];
            drawFeather(pr.x, pr.y, pr.ang, pr.len, pr.w, 0.42, 0.72, 0.98, 0.96);
          }

          // Iconic concentric owl underwing barring bands
          ctx.strokeStyle = 'rgba(230, 88, 36, 0.28)';
          ctx.lineWidth = 7.0;
          for (let band = 0; band < 4; band++) {
            const by = 166 + band * 30;
            ctx.beginPath();
            ctx.moveTo(42, by);
            ctx.quadraticCurveTo(230, by - 14, 412 - band * 16, by + 18);
            ctx.stroke();
          }
        } else if (!isFalcon) {
          // --- Broad Thermal Soarer (Golden Eagle / Red-Tailed Hawk) ---
          const wGrad = ctx.createLinearGradient(0, 125, 0, 295);
          wGrad.addColorStop(0.0, 'rgba(235, 130, 55, 0.98)');
          wGrad.addColorStop(0.54, 'rgba(162, 165, 125, 0.96)');
          wGrad.addColorStop(0.84, 'rgba(110, 195, 198, 0.94)');
          wGrad.addColorStop(1.0, 'rgba(72, 220, 248, 0.92)');
          ctx.fillStyle = wGrad;

          ctx.beginPath();
          ctx.moveTo(14, 146);
          ctx.bezierCurveTo(108, 128, 224, 108, 326, 120);
          ctx.bezierCurveTo(366, 125, 396, 138, 412, 154);
          ctx.bezierCurveTo(404, 196, 386, 232, 356, 256);
          ctx.bezierCurveTo(286, 282, 178, 292, 86, 286);
          ctx.bezierCurveTo(48, 282, 24, 272, 12, 258);
          ctx.closePath();
          ctx.fill();

          const secCount = 11;
          for (let s = 0; s < secCount; s++) {
            const st = s / (secCount - 1);
            const sx = 46 + st * 298;
            const sy = 258 - Math.pow(st, 1.45) * 28 + Math.sin(st * Math.PI) * 10;
            const sLen = 42 + Math.sin(st * Math.PI) * 14;
            const sAng = Math.PI * 0.5 + 0.14 - st * 0.24;
            drawFeather(sx, sy, sAng, sLen, 16.5, 0.48, 0.62 + (s % 2) * 0.10, 0.88, 0.95);
          }

          const primaries = [
            { x: 374, y: 134, ang: -0.22, len: 108, w: 11.0 },
            { x: 386, y: 150, ang: -0.09, len: 120, w: 11.8 },
            { x: 386, y: 170, ang:  0.04, len: 122, w: 12.0 },
            { x: 378, y: 192, ang:  0.17, len: 116, w: 11.8 },
            { x: 365, y: 214, ang:  0.31, len: 104, w: 11.5 },
            { x: 348, y: 234, ang:  0.46, len:  90, w: 11.2 },
          ];
          for (let p = 0; p < primaries.length; p++) {
            const pr = primaries[p];
            drawFeather(pr.x, pr.y, pr.ang, pr.len, pr.w, 0.44, 0.66, 0.98, 0.97);
          }

          const covGrad = ctx.createLinearGradient(0, 118, 0, 218);
          covGrad.addColorStop(0.0, 'rgba(245, 115, 36, 0.65)');
          covGrad.addColorStop(1.0, 'rgba(180, 140, 80, 0.0)');
          ctx.fillStyle = covGrad;
          ctx.beginPath();
          ctx.moveTo(16, 146);
          ctx.bezierCurveTo(118, 128, 232, 110, 344, 126);
          ctx.bezierCurveTo(306, 184, 182, 208, 18, 210);
          ctx.closePath();
          ctx.fill();
        } else {
          // --- Sleek Swept Scythe Wings (Peregrine Falcon) ---
          const fGrad = ctx.createLinearGradient(0, 118, 460, 255);
          fGrad.addColorStop(0.0, 'rgba(232, 132, 58, 0.98)');
          fGrad.addColorStop(0.55, 'rgba(148, 178, 142, 0.95)');
          fGrad.addColorStop(1.0, 'rgba(72, 224, 246, 0.93)');
          ctx.fillStyle = fGrad;

          ctx.beginPath();
          ctx.moveTo(12, 148);
          ctx.bezierCurveTo(92, 124, 168, 108, 224, 122);
          ctx.bezierCurveTo(316, 146, 412, 184, 492, 236);
          ctx.bezierCurveTo(398, 232, 304, 224, 216, 242);
          ctx.bezierCurveTo(136, 258, 62, 266, 12, 250);
          ctx.closePath();
          ctx.fill();

          for (let p = 0; p < 5; p++) {
            const pt = p / 4;
            const px = 278 + pt * 124;
            const py = 186 + pt * 32;
            drawFeather(px, py, 0.34 + pt * 0.05, 86 - pt * 10, 9.5, 0.48, 0.72, 0.95, 0.84);
          }
        }

        // Delicate underwing feather-barb striations
        ctx.strokeStyle = 'rgba(42, 215, 195, 0.22)';
        ctx.lineWidth = 2.0;
        for (let b = 0; b < 14; b++) {
          const bt = b / 13;
          const bx = 42 + bt * (isFalcon ? 320 : 310);
          ctx.beginPath();
          ctx.moveTo(bx, 144 + bt * (isFalcon ? 45 : 8));
          ctx.lineTo(bx + (isFalcon ? 36 : 10), 270 - bt * (isFalcon ? 32 : 24));
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Wing-Root Torso Bridge (blends seamlessly with the sculpted 3D avian torso!)
      const bodyGrad = ctx.createLinearGradient(0, 82, 0, 350);
      bodyGrad.addColorStop(0.0, 'rgba(235, 138, 92, 0.99)');
      bodyGrad.addColorStop(0.32, 'rgba(248, 124, 46, 1.0)');
      bodyGrad.addColorStop(0.76, 'rgba(222, 140, 68, 0.98)');
      bodyGrad.addColorStop(1.0, 'rgba(165, 165, 122, 0.95)');
      ctx.fillStyle = bodyGrad;

      const bodyHalfW = isFalcon ? 24 : (isOwl ? 38 : 32);
      ctx.beginPath();
      if (isOwl) {
        ctx.ellipse(cx, 206, bodyHalfW, 126, 0, 0, Math.PI * 2);
      } else {
        ctx.moveTo(cx + 3, 62);
        ctx.bezierCurveTo(cx + 12, 72, cx + 16, 92, cx + 15, 112);
        ctx.bezierCurveTo(cx + bodyHalfW * 0.95, 138, cx + bodyHalfW, 200, cx + bodyHalfW * 0.72, 276);
        ctx.bezierCurveTo(cx + 18, 316, cx + 14, 338, cx, 348);
        ctx.bezierCurveTo(cx - 14, 338, cx - 18, 316, cx - bodyHalfW * 0.72, 276);
        ctx.bezierCurveTo(cx - bodyHalfW, 200, cx - bodyHalfW * 0.95, 138, cx - 15, 112);
        ctx.bezierCurveTo(cx - 16, 88, cx - 10, 72, cx - 3, 66);
        ctx.closePath();
      }
      ctx.fill();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    const broadTex = createRaptorFeatherTex('broad');
    const falconTex = createRaptorFeatherTex('falcon');
    const owlTex = createRaptorFeatherTex('owl');

    // Sculpted 3D aerodynamic wing-and-tail mesh (+Y = forward, +-X = wingspan, -Z = dorsal UP, +Z = ventral)
    const buildRaptorGeo = (dihedralCurl, camberDepth) => {
      const geo = new THREE.PlaneGeometry(5.2, 2.6, 44, 24);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const ax = Math.abs(x) / 2.6;
        const ny = y / 1.3;
        const breast = Math.exp(-ax * ax * 9.0) * Math.exp(-Math.pow((ny - 0.10) * 2.1, 2)) * camberDepth;
        const wingCamber = Math.exp(-Math.pow((ny - 0.16) * 2.4, 2)) * (1.0 - ax * 0.65) * 0.10;
        const wingDihedral = -Math.pow(ax, 1.85) * dihedralCurl;
        const tipUpcurl = -Math.pow(Math.max(0, ax - 0.68) / 0.32, 2.0) * 0.18;
        pos.setZ(i, breast + wingCamber + wingDihedral + tipUpcurl);
      }
      geo.computeVertexNormals();
      return geo;
    };

    const broadGeo = buildRaptorGeo(0.26, 0.18);
    const falconGeo = buildRaptorGeo(0.16, 0.14);
    const owlGeo = buildRaptorGeo(0.20, 0.20);

    // Helper: Build sculpted 3D avian torso + head + beak + owl facial disc/ear tufts/eyes
    // Built in holder space (+X = forward, +Y = dorsal UP, +-Z = width) so horizon silhouettes have real 3D volume!
    const buildSculptedBirdBody = (spec) => {
      const bodyGrp = new THREE.Group();
      const bodyMats = [];
      const bodyMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.bodyHex),
        roughness: 0.68,
        metalness: 0.06,
        emissive: new THREE.Color(spec.midHex),
        emissiveIntensity: 0.26,
        transparent: true,
        opacity: 0.0,
        depthWrite: true,
      });
      bodyMats.push({ mat: bodyMat, maxOp: 0.94 });

      // Aerodynamic 3D torso fuselage along +X
      const torsoLen = spec.isOwl ? 1.18 : 1.34;
      const torsoGeo = this._buildLoftedMarineBody(torsoLen, 22, 16, (u) => {
        const hull = Math.sin(Math.pow(u, 0.78) * Math.PI);
        const chest = Math.exp(-Math.pow((u - 0.62) / 0.24, 2)) * (spec.isOwl ? 0.075 : 0.055);
        const r = Math.max(0.018, hull * (spec.isOwl ? 0.22 : 0.17) + chest);
        return {
          rz: r * (spec.isOwl ? 0.95 : 0.84),
          ryTop: r * 0.82,
          ryBot: r * (spec.isOwl ? 1.05 : 0.95),
          yCenter: -0.02,
        };
      });
      torsoGeo.translate(0.06, -0.02, 0);
      bodyGrp.add(new THREE.Mesh(torsoGeo, bodyMat));

      // Sculpted Head
      const headMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.headHex || spec.bodyHex),
        roughness: 0.62,
        metalness: 0.06,
        emissive: new THREE.Color(spec.rimHex),
        emissiveIntensity: spec.isOwl ? 0.22 : 0.14,
        transparent: true,
        opacity: 0.0,
        depthWrite: true,
      });
      bodyMats.push({ mat: headMat, maxOp: 0.96 });

      const headR = spec.isOwl ? 0.205 : 0.135;
      const headGeo = new THREE.SphereGeometry(headR, 14, 12);
      headGeo.scale(spec.isOwl ? 0.88 : 1.18, spec.isOwl ? 0.96 : 0.88, spec.isOwl ? 1.12 : 0.86);
      const headX = spec.isOwl ? 0.68 : 0.78;
      const headY = spec.isOwl ? 0.04 : 0.06;
      headGeo.translate(headX, headY, 0);
      bodyGrp.add(new THREE.Mesh(headGeo, headMat));

      // Hooked Raptor Beak or Tucked Owl Beak
      const beakMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.beakHex || '#e5b84b'),
        roughness: 0.34,
        metalness: 0.18,
        emissive: new THREE.Color('#6b4d14'),
        emissiveIntensity: 0.20,
        transparent: true,
        opacity: 0.0,
      });
      bodyMats.push({ mat: beakMat, maxOp: 0.96 });

      const beakCurve = new THREE.CatmullRomCurve3(
        spec.isOwl
          ? [
              new THREE.Vector3(headX + 0.15, headY - 0.01, 0),
              new THREE.Vector3(headX + 0.22, headY - 0.04, 0),
              new THREE.Vector3(headX + 0.21, headY - 0.09, 0),
            ]
          : [
              new THREE.Vector3(headX + 0.12, headY + 0.02, 0),
              new THREE.Vector3(headX + 0.25, headY + 0.01, 0),
              new THREE.Vector3(headX + 0.31, headY - 0.07, 0),
            ]
      );
      const beakGeo = new THREE.TubeGeometry(beakCurve, 8, spec.isOwl ? 0.030 : 0.036, 7, false);
      const bPos = beakGeo.attributes.position;
      for (let k = 0; k < bPos.count; k++) {
        const bx = bPos.getX(k);
        const bt = THREE.MathUtils.clamp((bx - (headX + 0.12)) / 0.20, 0, 1);
        const shrink = 1.0 - bt * 0.72;
        bPos.setZ(k, bPos.getZ(k) * shrink);
      }
      beakGeo.computeVertexNormals();
      bodyGrp.add(new THREE.Mesh(beakGeo, beakMat));

      // Owl-Specific Signature Anatomy: Luminous Facial Disc, Twin Ear Tufts & Glowing Amber Eyes!
      if (spec.isOwl) {
        if (spec.faceDiscHex) {
          const discMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(spec.faceDiscHex),
            roughness: 0.55,
            metalness: 0.04,
            emissive: new THREE.Color(spec.faceDiscHex),
            emissiveIntensity: 0.26,
            transparent: true,
            opacity: 0.0,
          });
          bodyMats.push({ mat: discMat, maxOp: 0.95 });
          const discGeo = new THREE.SphereGeometry(0.175, 12, 10);
          discGeo.scale(0.35, 0.92, 1.06);
          discGeo.translate(headX + 0.13, headY, 0);
          bodyGrp.add(new THREE.Mesh(discGeo, discMat));
        }

        if (spec.hasEarTufts) {
          for (const side of [-1, 1]) {
            const tuftGeo = new THREE.ConeGeometry(0.046, 0.19, 7);
            tuftGeo.rotateZ(0.32);
            tuftGeo.rotateX(side * 0.42);
            tuftGeo.translate(headX - 0.02, headY + 0.19, side * 0.14);
            bodyGrp.add(new THREE.Mesh(tuftGeo, headMat));
          }
        }

        const eyeMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(spec.eyeHex || '#fbbf24'),
          roughness: 0.12,
          metalness: 0.15,
          emissive: new THREE.Color(spec.eyeHex || '#f59e0b'),
          emissiveIntensity: 0.65,
          transparent: true,
          opacity: 0.0,
        });
        bodyMats.push({ mat: eyeMat, maxOp: 0.98 });
        for (const side of [-1, 1]) {
          const eyeGeo = new THREE.SphereGeometry(0.042, 8, 8);
          eyeGeo.translate(headX + 0.14, headY + 0.03, side * 0.095);
          bodyGrp.add(new THREE.Mesh(eyeGeo, eyeMat));
        }
      } else {
        // Sharp dark golden-rimmed raptor eyes
        const eyeMat = new THREE.MeshStandardMaterial({
          color: 0x111318,
          roughness: 0.10,
          metalness: 0.25,
          emissive: 0x3b2c10,
          emissiveIntensity: 0.30,
          transparent: true,
          opacity: 0.0,
        });
        bodyMats.push({ mat: eyeMat, maxOp: 0.96 });
        for (const side of [-1, 1]) {
          const eyeGeo = new THREE.SphereGeometry(0.026, 8, 8);
          eyeGeo.translate(headX + 0.06, headY + 0.03, side * 0.095);
          bodyGrp.add(new THREE.Mesh(eyeGeo, eyeMat));
        }
      }

      return { bodyGrp, bodyMats };
    };

    // Exact basis rotation mapping feather-plane local (+X wing, +Y beak, -Z dorsal) -> holder (+X beak, +Y dorsal, -Z left wing)
    const wingBasisMat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, 0, -1),
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, -1, 0)
    );
    const wingOrientQuat = new THREE.Quaternion().setFromRotationMatrix(wingBasisMat);

    // 6 Horizon-Gliding Birds of Prey (3 Diurnal Raptors + 3 Nocturnal Owls) across staggered 3D canyon orbits!
    const raptorSpecs = [
      {
        name: 'Golden Eagle',
        isOwl: false,
        geo: broadGeo,
        tex: broadTex,
        scale: 1.06,
        centerX: -1.6,
        centerY: 1.15,
        baseZ: -7.8,
        radiusX: 7.4,
        radiusY: 0.95,
        radiusZ: 3.4,
        speed: 0.155,
        dir: 1,
        phase: 0.35,
        beatPeriod: 13.5,
        beatDur: 3.1,
        beatOffset: 1.8,
        baseOpacity: 0.92,
        bodyHex: '#332318',
        headHex: '#5c3f24', // Golden-naped crown
        beakHex: '#e6b84c',
        coreHex: '#1f1612',
        midHex:  '#463124',
        rimHex:  '#f4be74',
      },
      {
        name: 'Barn Owl',
        isOwl: true,
        geo: owlGeo,
        tex: owlTex,
        scale: 0.88,
        centerX: -0.6,
        centerY: -0.35,
        baseZ: -6.8,
        radiusX: 6.8,
        radiusY: 0.85,
        radiusZ: 2.9,
        speed: 0.145,
        dir: -1,
        phase: 2.15,
        beatPeriod: 8.6,    // Owls glide silently with soft slow buoyant wingbeats
        beatDur: 2.9,
        beatOffset: 3.4,
        baseOpacity: 0.94,
        bodyHex: '#e6d8c3', // Creamy pearl-ivory breast
        headHex: '#c89b66', // Warm golden-ochre cloak
        faceDiscHex: '#faf6ef', // Iconic luminous heart-shaped white Barn Owl face!
        beakHex: '#e2c99e',
        eyeHex: '#1c1410',  // Deep dark liquid Barn Owl eyes
        coreHex: '#b48752',
        midHex:  '#efe4d4',
        rimHex:  '#fff6e6',
      },
      {
        name: 'Great Horned Owl',
        isOwl: true,
        geo: owlGeo,
        tex: owlTex,
        scale: 0.96,
        centerX: -1.8,
        centerY: 0.25,
        baseZ: -9.8,
        radiusX: 8.0,
        radiusY: 1.05,
        radiusZ: 3.6,
        speed: 0.132,
        dir: 1,
        phase: 4.10,
        beatPeriod: 9.8,
        beatDur: 3.2,
        beatOffset: 6.2,
        baseOpacity: 0.90,
        hasEarTufts: true,
        bodyHex: '#4f3d2e',
        headHex: '#5c4635',
        faceDiscHex: '#9c7d5c',
        beakHex: '#2c2622',
        eyeHex: '#fbbf24',  // Glowing golden-amber hunter eyes
        coreHex: '#2e231b',
        midHex:  '#6b533e',
        rimHex:  '#e8c48e',
      },
      {
        name: 'Red-Tailed Hawk',
        isOwl: false,
        geo: broadGeo,
        tex: broadTex,
        scale: 0.86,
        centerX: -0.4,
        centerY: -1.05,
        baseZ: -11.2,
        radiusX: 8.6,
        radiusY: 1.10,
        radiusZ: 3.8,
        speed: 0.142,
        dir: -1,
        phase: 5.35,
        beatPeriod: 15.0,
        beatDur: 3.0,
        beatOffset: 8.0,
        baseOpacity: 0.86,
        bodyHex: '#4a2b20',
        headHex: '#3c241b',
        beakHex: '#d8a642',
        coreHex: '#281815',
        midHex:  '#5c3426',
        rimHex:  '#ec9361',
      },
      {
        name: 'Snowy Owl',
        isOwl: true,
        geo: owlGeo,
        tex: owlTex,
        scale: 0.90,
        centerX: -1.0,
        centerY: 1.75,
        baseZ: -12.6,
        radiusX: 9.0,
        radiusY: 0.90,
        radiusZ: 3.9,
        speed: 0.138,
        dir: 1,
        phase: 1.45,
        beatPeriod: 9.2,
        beatDur: 3.0,
        beatOffset: 0.9,
        baseOpacity: 0.90,
        bodyHex: '#eef4fa', // Gleaming Arctic snowy plumage
        headHex: '#f6faff',
        faceDiscHex: '#ffffff',
        beakHex: '#262a32',
        eyeHex: '#facc15',  // Crisp bright lemon-gold Snowy Owl eyes
        coreHex: '#cbd8e6',
        midHex:  '#e9f1f8',
        rimHex:  '#ffffff',
      },
      {
        name: 'Peregrine Falcon',
        isOwl: false,
        geo: falconGeo,
        tex: falconTex,
        scale: 0.72,
        centerX: -1.2,
        centerY: 0.75,
        baseZ: -14.2,
        radiusX: 9.4,
        radiusY: 1.15,
        radiusZ: 4.2,
        speed: 0.195,
        dir: 1,
        figureEight: true,
        phase: 3.25,
        beatPeriod: 11.2,
        beatDur: 2.3,
        beatOffset: 4.8,
        baseOpacity: 0.82,
        bodyHex: '#2d3748',
        headHex: '#1b2230',
        beakHex: '#d4a848',
        coreHex: '#1a202c',
        midHex:  '#3a485c',
        rimHex:  '#e2d4b8',
      },
    ];

    for (let i = 0; i < raptorSpecs.length; i++) {
      const spec = raptorSpecs[i];
      const mat = new THREE.ShaderMaterial({
        vertexShader: RAPTOR_VERTEX_SHADER,
        fragmentShader: RAPTOR_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: spec.phase },
          uBeat: { value: 0 },
          uBeatVel: { value: 0 },
          uBank: { value: 0 },
          uTex: { value: spec.tex },
          uColorCore: { value: new THREE.Color(spec.coreHex) },
          uColorMid: { value: new THREE.Color(spec.midHex) },
          uColorRim: { value: new THREE.Color(spec.rimHex) },
          uOpacity: { value: 0.0 },
        },
      });

      const holder = new THREE.Group();
      holder.rotation.order = 'YZX'; // True 3D horizon orientation: Y = compass heading, Z = climb pitch, X = wing bank!

      // Feathered translucent wing & tail airfoil rotated cleanly into +X forward / +Y up horizon space
      const wingPivot = new THREE.Group();
      wingPivot.quaternion.copy(wingOrientQuat);
      const wingMesh = new THREE.Mesh(spec.geo, mat);
      wingPivot.add(wingMesh);
      holder.add(wingPivot);

      // Sculpted 3D torso, head, hooked beak / owl facial disc, ear tufts & eyes
      const { bodyGrp, bodyMats } = buildSculptedBirdBody(spec);
      holder.add(bodyGrp);

      holder.scale.setScalar(spec.scale);
      this.raptorGroup.add(holder);

      this.raptors.push({
        holder,
        mat,
        bodyMats,
        spec,
        baseCore: new THREE.Color(spec.coreHex),
        baseMid: new THREE.Color(spec.midHex),
        baseRim: new THREE.Color(spec.rimHex),
        curYaw: 0,
        curPitch: 0,
        curBank: 0,
      });
    }

    this.raptorGroup.visible = false;
    this.scene.add(this.raptorGroup);
  }

  // 3D WORLD 21: Rising Paper Sky Lanterns (Yi Peng / Kongming miniature rice-paper hot-air balloons
  // with sculpted 8-ribbed mulberry paper shells, visible dark bamboo rims, wire cross-frames & flickering inner flames)
  _initSkyLanterns() {
    this.skyLanternGroup = new THREE.Group();
    this.skyLanterns = [];

    // 1. Procedural 512x512 Mulberry Washi Rice-Paper Texture (R = organic paper fibers, G = vertical bamboo ribs + optional ink blossom)
    const createRicePaperTex = (withBlossom) => {
      const W = 512;
      const H = 512;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // Base warm translucent mulberry paper (R=208, G=255 open paper)
      ctx.fillStyle = 'rgb(208, 255, 255)';
      ctx.fillRect(0, 0, W, H);

      // Soft organic washi pulp cloud mottling & fine crisscross mulberry fibers
      for (let i = 0; i < 420; i++) {
        const rx = Math.random() * W;
        const ry = Math.random() * H;
        const rad = 10 + Math.random() * 32;
        const bright = Math.random() > 0.48 ? 242 : 162;
        const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, rad);
        g.addColorStop(0.0, `rgba(${bright}, 255, 255, 0.16)`);
        g.addColorStop(1.0, `rgba(${bright}, 255, 255, 0.0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(rx, ry, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(135, 245, 255, 0.16)';
      ctx.lineWidth = 1.0;
      for (let i = 0; i < 240; i++) {
        const fx = Math.random() * W;
        const fy = Math.random() * H;
        const fa = Math.random() * Math.PI * 2;
        const fl = 12 + Math.random() * 34;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl);
        ctx.stroke();
      }

      // 8 Crisp vertical bamboo-rib seam panels & 2 subtle horizontal reinforcement paper folds
      for (let r = 0; r < 8; r++) {
        const x = (r / 8) * W;
        const ribGrad = ctx.createLinearGradient(x - 7, 0, x + 7, 0);
        ribGrad.addColorStop(0.0, 'rgba(200, 255, 255, 0.0)');
        ribGrad.addColorStop(0.5, 'rgba(130, 72, 255, 0.82)');
        ribGrad.addColorStop(1.0, 'rgba(200, 255, 255, 0.0)');
        ctx.fillStyle = ribGrad;
        ctx.fillRect(x - 7, 0, 14, H);
      }
      // Subtle horizontal paper-ring fold seams + slightly thicker paper collar at bottom mouth (vUv.y = 0 -> canvas bottom)
      for (const yFold of [H * 0.28, H * 0.64]) {
        ctx.fillStyle = 'rgba(165, 165, 255, 0.34)';
        ctx.fillRect(0, yFold - 2, W, 4);
      }
      const collarGrad = ctx.createLinearGradient(0, H - 30, 0, H);
      collarGrad.addColorStop(0.0, 'rgba(180, 255, 255, 0.0)');
      collarGrad.addColorStop(1.0, 'rgba(120, 95, 255, 0.68)');
      ctx.fillStyle = collarGrad;
      ctx.fillRect(0, H - 30, W, 30);

      // Optional whisper-delicate sumi-ink plum blossom branch painted faintly on hero rice paper
      if (withBlossom) {
        ctx.save();
        ctx.strokeStyle = 'rgba(140, 128, 255, 0.46)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(W * 0.14, H * 0.66);
        ctx.bezierCurveTo(W * 0.26, H * 0.56, W * 0.38, H * 0.44, W * 0.56, H * 0.38);
        ctx.stroke();
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(W * 0.34, H * 0.50);
        ctx.quadraticCurveTo(W * 0.42, H * 0.54, W * 0.48, H * 0.49);
        ctx.stroke();
        // Delicate 5-petal blossom clusters
        const buds = [
          [W * 0.28, H * 0.53, 8],
          [W * 0.42, H * 0.43, 10],
          [W * 0.52, H * 0.40, 7],
          [W * 0.47, H * 0.50, 7],
          [W * 0.78, H * 0.52, 8],
        ];
        ctx.fillStyle = 'rgba(155, 150, 255, 0.42)';
        for (const [bx, by, br] of buds) {
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(bx + Math.cos(pa) * br * 0.72, by + Math.sin(pa) * br * 0.72, br * 0.48, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    const plainPaperTex = createRicePaperTex(false);
    const blossomPaperTex = createRicePaperTex(true);

    // 2. Sculpted Iconic Yi Peng / Kongming Balloon Envelope (open circular bottom mouth -> full paper belly -> domed crown)
    const profilePts = [
      new THREE.Vector2(0.35, -0.82), // Open bamboo mouth bottom rim
      new THREE.Vector2(0.41, -0.62),
      new THREE.Vector2(0.51, -0.34),
      new THREE.Vector2(0.62, -0.02),
      new THREE.Vector2(0.69,  0.28), // Classic high shoulder swell
      new THREE.Vector2(0.71,  0.52),
      new THREE.Vector2(0.66,  0.71),
      new THREE.Vector2(0.52,  0.84),
      new THREE.Vector2(0.28,  0.91),
      new THREE.Vector2(0.01,  0.93), // Soft domed closed crown
    ];
    const shellGeo = new THREE.LatheGeometry(profilePts, 32);
    // Subtle 8-panel fluted rice-paper pillowing between vertical bamboo ribs
    const sPos = shellGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const x = sPos.getX(i);
      const y = sPos.getY(i);
      const z = sPos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 0.04) {
        const ang = Math.atan2(z, x);
        const hMask = Math.sin(THREE.MathUtils.clamp((y + 0.82) / 1.75, 0, 1) * Math.PI);
        // Gentle outward billow between the 8 bamboo seam ribs
        const pillow = 1.0 + 0.032 * Math.abs(Math.sin(ang * 4.0)) * hMask;
        sPos.setXYZ(i, x * pillow, y, z * pillow);
      }
    }
    shellGeo.computeVertexNormals();

    // 3. Visible Dark Bamboo Rim Hoop + Crossed Wire Fuel Frame + Tiny Wax Fuel Pad
    const rimGeo = new THREE.TorusGeometry(0.355, 0.022, 10, 32);
    rimGeo.rotateX(Math.PI * 0.5);
    const wireGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.70, 6);
    wireGeo.rotateZ(Math.PI * 0.5);
    const fuelPadGeo = new THREE.BoxGeometry(0.11, 0.035, 0.11);

    // 4. Sculpted Teardrop Inner Candle Flame
    const flameGeo = new THREE.SphereGeometry(0.075, 10, 10);
    const fPos = flameGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const x = fPos.getX(i);
      const y = fPos.getY(i);
      const z = fPos.getZ(i);
      const ny = THREE.MathUtils.clamp((y + 0.075) / 0.15, 0, 1); // 0 bottom .. 1 tip
      const taper = 1.0 - Math.pow(ny, 1.4) * 0.72;
      fPos.setXYZ(i, x * taper, y * 1.75, z * taper);
    }
    fPos.needsUpdate = true;
    flameGeo.computeVertexNormals();
    flameGeo.computeBoundingSphere();

    // Shared bamboo & wire materials (opacity animated uniformly with wSkyLanterns)
    this.skyLanternBambooMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3a2214'),
      roughness: 0.78,
      metalness: 0.08,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.skyLanternWireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#2a1a10'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    // 10 Spaciously Staggered Rising Lanterns (foreground heroes -> midground -> soft high-sky companions)
    const specs = [
      // 3 Foreground Hero Lanterns (richly readable bamboo hoops, inner flames & faint ink blossoms)
      { x: -5.6, y: -3.2, z: -6.0, scale: 0.98, speed: 0.30, swayAmp: 0.52, swayFreq: 0.17, spin: 0.10, blossom: true,  warmTone: 'gold',    baseAlpha: 0.94 },
      { x: -1.4, y:  2.4, z: -6.8, scale: 0.92, speed: 0.27, swayAmp: 0.48, swayFreq: 0.15, spin: -0.09, blossom: true, warmTone: 'amber',   baseAlpha: 0.92 },
      { x:  2.6, y: -5.8, z: -7.2, scale: 0.86, speed: 0.31, swayAmp: 0.45, swayFreq: 0.18, spin: 0.08, blossom: true,  warmTone: 'peach',   baseAlpha: 0.88 },
      // 4 Mid-Sky Lanterns
      { x: -7.8, y:  3.8, z: -9.4, scale: 0.70, speed: 0.25, swayAmp: 0.58, swayFreq: 0.14, spin: -0.11, blossom: false, warmTone: 'amber',  baseAlpha: 0.82 },
      { x: -3.4, y: -7.4, z: -10.2, scale: 0.68, speed: 0.28, swayAmp: 0.50, swayFreq: 0.16, spin: 0.12, blossom: false, warmTone: 'gold',   baseAlpha: 0.80 },
      { x:  0.8, y:  5.6, z: -9.8, scale: 0.64, speed: 0.24, swayAmp: 0.44, swayFreq: 0.15, spin: -0.08, blossom: false, warmTone: 'saffron', baseAlpha: 0.78 },
      { x:  5.2, y: -0.8, z: -10.8, scale: 0.60, speed: 0.26, swayAmp: 0.42, swayFreq: 0.17, spin: 0.09, blossom: false, warmTone: 'peach',  baseAlpha: 0.70 },
      // 3 Soft Distant Festival Lanterns for deep atmospheric parallax
      { x: -6.2, y: -0.6, z: -13.6, scale: 0.48, speed: 0.21, swayAmp: 0.60, swayFreq: 0.13, spin: 0.07, blossom: false, warmTone: 'gold',   baseAlpha: 0.64 },
      { x: -0.6, y: -4.2, z: -14.4, scale: 0.44, speed: 0.20, swayAmp: 0.54, swayFreq: 0.12, spin: -0.07, blossom: false, warmTone: 'amber', baseAlpha: 0.60 },
      { x:  3.6, y:  4.2, z: -13.8, scale: 0.42, speed: 0.22, swayAmp: 0.48, swayFreq: 0.14, spin: 0.08, blossom: false, warmTone: 'saffron', baseAlpha: 0.56 },
    ];

    const toneMap = {
      gold:    { hot: '#fff6cc', mid: '#ffb84d', top: '#d96f24' },
      amber:   { hot: '#fff3c4', mid: '#ff9d3b', top: '#c4511d' },
      peach:   { hot: '#fff5d6', mid: '#ffad66', top: '#d96b43' },
      saffron: { hot: '#fff8d4', mid: '#ffc44d', top: '#cc7a1f' },
    };

    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const pal = toneMap[sp.warmTone];
      const phase = i * 1.93 + 0.5;

      const root = new THREE.Group();
      const shellMat = new THREE.ShaderMaterial({
        vertexShader: SKY_LANTERN_VERTEX_SHADER,
        fragmentShader: SKY_LANTERN_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uPaperTex: { value: sp.blossom ? blossomPaperTex : plainPaperTex },
          uTime: { value: 0 },
          uPhase: { value: phase },
          uColorHot: { value: new THREE.Color(pal.hot) },
          uColorMid: { value: new THREE.Color(pal.mid) },
          uColorTop: { value: new THREE.Color(pal.top) },
          uOpacity: { value: 0.0 },
        },
      });
      const shellMesh = new THREE.Mesh(shellGeo, shellMat);

      // Visible dark bamboo hoop & crossed fuel wires at the open bottom mouth
      const rimMesh = new THREE.Mesh(rimGeo, this.skyLanternBambooMat);
      rimMesh.position.y = -0.82;
      const wireA = new THREE.Mesh(wireGeo, this.skyLanternWireMat);
      wireA.position.y = -0.815;
      const wireB = new THREE.Mesh(wireGeo, this.skyLanternWireMat);
      wireB.position.y = -0.815;
      wireB.rotation.y = Math.PI * 0.5;
      const fuelPad = new THREE.Mesh(fuelPadGeo, this.skyLanternWireMat);
      fuelPad.position.y = -0.81;

      // Glowing flickering teardrop flame right inside the bamboo crossbars
      const flameMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#fff4c4'),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flameMesh = new THREE.Mesh(flameGeo, flameMat);
      flameMesh.position.y = -0.68;

      // Soft warm golden-amber lantern glow halo radiating into the night air
      const haloMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: new THREE.Color(pal.mid),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloSprite = new THREE.Sprite(haloMat);
      haloSprite.position.y = -0.22;
      haloSprite.scale.set(2.55, 2.75, 1.0);

      root.add(haloSprite, shellMesh, rimMesh, wireA, wireB, fuelPad, flameMesh);
      root.scale.setScalar(sp.scale);
      this.skyLanternGroup.add(root);

      this.skyLanterns.push({
        root,
        shellMat,
        flameMesh,
        flameMat,
        haloMat,
        baseX: sp.x,
        y: sp.y,
        baseZ: sp.z,
        speed: sp.speed,
        swayAmp: sp.swayAmp,
        swayFreq: sp.swayFreq,
        spin: sp.spin,
        baseAlpha: sp.baseAlpha,
        phase,
        baseHot: new THREE.Color(pal.hot),
        baseMid: new THREE.Color(pal.mid),
        baseTop: new THREE.Color(pal.top),
      });
    }

    this.skyLanternGroup.visible = false;
    this.scene.add(this.skyLanternGroup);
  }

  // 3D WORLD 22: Spinning Translucent Wireframe Earth ("Terra" — tilted 23.5°, glowing real-world continents
  // & country borders, crisp 3D meridian/parallel cage, twinkling world cities & subtle orbital ring)
  _initWireframeEarth() {
    this.wireEarthGroup = new THREE.Group();
    this.wireEarthTilt = new THREE.Group();
    this.wireEarthTilt.rotation.z = -23.5 * (Math.PI / 180); // Authentic 23.5° axial tilt
    this.wireEarthTilt.rotation.x = 0.18;                    // Gentle northern-view oblique angle
    this.wireEarthGroup.add(this.wireEarthTilt);

    this.wireEarthSpin = new THREE.Group();
    this.wireEarthTilt.add(this.wireEarthSpin);

    const earthTex = this._getEarthCartographyTexture();
    const R = 3.05;

    // 1. Holographic translucent continent & country-border sphere (front crisp, back ghosted see-through!)
    this.wireEarthMat = new THREE.ShaderMaterial({
      vertexShader: WIREFRAME_EARTH_VERTEX_SHADER,
      fragmentShader: WIREFRAME_EARTH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uEarthTex: { value: earthTex },
        uTime: { value: 0 },
        uColorLine: { value: new THREE.Color('#7dd3fc') },
        uColorFill: { value: new THREE.Color('#0ea5e9') },
        uColorRim: { value: new THREE.Color('#fef08a') },
        uBackFade: { value: 0.24 },
        uOpacity: { value: 0.0 },
      },
    });
    const sphereMesh = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), this.wireEarthMat);
    this.wireEarthSpin.add(sphereMesh);

    // 2. Crisp 3D vector wireframe meridian & parallel cage around the globe
    this.wireEarthCageMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#bae6fd'),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cageGeo = this._buildGlobeWireframeCage(R * 1.005, 30, 30, 72);
    const cageMesh = new THREE.LineSegments(cageGeo, this.wireEarthCageMat);
    this.wireEarthSpin.add(cageMesh);

    // 3. Delicate glowing Equator ring + tilted orbital telemetry arc
    this.wireEarthEqMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fef08a'),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const eqRing = new THREE.Mesh(new THREE.TorusGeometry(R * 1.012, 0.014, 8, 96), this.wireEarthEqMat);
    eqRing.rotation.x = Math.PI * 0.5;
    this.wireEarthSpin.add(eqRing);

    this.wireEarthOrbitMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#7dd3fc'),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.wireEarthOrbitRing = new THREE.Mesh(new THREE.TorusGeometry(R * 1.24, 0.011, 8, 112), this.wireEarthOrbitMat);
    this.wireEarthOrbitRing.rotation.set(Math.PI * 0.42, 0.35, 0.0);
    this.wireEarthTilt.add(this.wireEarthOrbitRing);

    // 4. Twinkling Major World Cities placed at true astronomical (lat, lon) coordinates!
    const cities = [
      [40.7, -74.0],   // New York
      [34.0, -118.2],  // Los Angeles
      [41.9, -87.6],   // Chicago
      [43.7, -79.4],   // Toronto
      [37.8, -122.4],  // San Francisco
      [19.4, -99.1],   // Mexico City
      [-22.9, -43.2],  // Rio de Janeiro
      [-34.6, -58.4],  // Buenos Aires
      [-12.0, -77.0],  // Lima
      [4.7, -74.1],    // Bogota
      [51.5, -0.1],    // London
      [48.9, 2.3],     // Paris
      [40.4, -3.7],    // Madrid
      [41.9, 12.5],    // Rome
      [52.5, 13.4],    // Berlin
      [59.3, 18.1],    // Stockholm
      [64.1, -21.9],   // Reykjavik
      [55.8, 37.6],    // Moscow
      [41.0, 29.0],    // Istanbul
      [30.0, 31.2],    // Cairo
      [6.5, 3.4],      // Lagos
      [-1.3, 36.8],    // Nairobi
      [-33.9, 18.4],   // Cape Town
      [25.2, 55.3],    // Dubai
      [19.1, 72.9],    // Mumbai
      [28.6, 77.2],    // New Delhi
      [13.8, 100.5],   // Bangkok
      [1.3, 103.8],    // Singapore
      [39.9, 116.4],   // Beijing
      [31.2, 121.5],   // Shanghai
      [37.6, 127.0],   // Seoul
      [35.7, 139.7],   // Tokyo
      [-33.9, 151.2],  // Sydney
      [-36.8, 174.8],  // Auckland
    ];
    const DEG = Math.PI / 180;
    const cityPos = [];
    const citySizes = [];
    const cityColors = [];
    const cityPhases = [];
    const cityFlares = [];
    const cWarm = new THREE.Color('#fff1b8');
    const cCool = new THREE.Color('#bae6fd');
    const cTmp = new THREE.Color();

    for (let i = 0; i < cities.length; i++) {
      const [lat, lon] = cities[i];
      const phi = (lon + 180) * DEG;
      const theta = (90 - lat) * DEG;
      const rc = R * 1.015;
      cityPos.push(
        -rc * Math.cos(phi) * Math.sin(theta),
        rc * Math.cos(theta),
        rc * Math.sin(phi) * Math.sin(theta)
      );
      citySizes.push(0.46 + (i % 3) * 0.14);
      cTmp.copy(i % 4 === 0 ? cCool : cWarm);
      cityColors.push(cTmp.r, cTmp.g, cTmp.b);
      cityPhases.push(i * 1.73 + 0.4);
      cityFlares.push(i % 5 === 0 ? 0.55 : 0.18);
    }

    const cityGeo = new THREE.BufferGeometry();
    cityGeo.setAttribute('position', new THREE.Float32BufferAttribute(cityPos, 3));
    cityGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(citySizes, 1));
    cityGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(cityColors, 3));
    cityGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(cityPhases, 1));
    cityGeo.setAttribute('aFlare', new THREE.Float32BufferAttribute(cityFlares, 1));

    this.wireEarthCityMat = new THREE.ShaderMaterial({
      vertexShader: CONSTELLATION_STAR_VERTEX_SHADER,
      fragmentShader: CONSTELLATION_STAR_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer ? this.renderer.getPixelRatio() : 1.0 },
        uOpacity: { value: 0.0 },
      },
    });
    const cityPts = new THREE.Points(cityGeo, this.wireEarthCityMat);
    this.wireEarthSpin.add(cityPts);

    this.wireEarthGroup.visible = false;
    this.scene.add(this.wireEarthGroup);
  }

  // 3D WORLD 23: Translucent Vintage Parlor & Tabletop Heirlooms ("Parlor")
  // Warm translucent antique pewter, brushed brass, smoked alabaster & obsidian glass miniatures:
  // 4 classic 6-prong metal jacks, 4 chess pieces (pawn, rook, bishop, knight — NO kings/queens),
  // 3 fluted checkers (single ruby, single obsidian, stacked kinged alabaster), 2 twelve-sided D12 dice,
  // and 4 vintage tabletop tokens (top hat, vintage roadster car, battleship, high-button boot).
  // Strictly 8 pieces active at once; pieces smoothly fade in & out from the 17-piece pool to keep variety rich and uncrowded.
  _initParlorGames() {
    this.parlorGroup = new THREE.Group();
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    const FINISH_PRESETS = {
      brass: {
        color: 0xdcb264,
        emissive: 0x5c3e14,
        specular: 0xfff2cc,
        shininess: 94,
        edgeColor: 0xfae3aa,
        bodyOpacity: 0.44,
        edgeOpacity: 0.62,
      },
      pewter: {
        color: 0xbcc2cc,
        emissive: 0x3b404a,
        specular: 0xf7f0e4,
        shininess: 88,
        edgeColor: 0xebe3d5,
        bodyOpacity: 0.46,
        edgeOpacity: 0.64,
      },
      alabaster: {
        color: 0xf0e6d2,
        emissive: 0x5d503c,
        specular: 0xfffbf0,
        shininess: 82,
        edgeColor: 0xf7e3b5,
        bodyOpacity: 0.44,
        edgeOpacity: 0.60,
      },
      obsidian: {
        color: 0x262e3f,
        emissive: 0x181f2e,
        specular: 0xd0d8e6,
        shininess: 108,
        edgeColor: 0xf5dc9e,
        bodyOpacity: 0.56,
        edgeOpacity: 0.72,
      },
      ruby: {
        color: 0xb92642,
        emissive: 0x4e0d1a,
        specular: 0xffd4de,
        shininess: 96,
        edgeColor: 0xffc8d2,
        bodyOpacity: 0.50,
        edgeOpacity: 0.66,
      },
    };

    const makePieceMaterials = (finishKey) => {
      const p = FINISH_PRESETS[finishKey] || FINISH_PRESETS.pewter;
      const bodyMat = new THREE.MeshPhongMaterial({
        color: p.color,
        emissive: p.emissive,
        specular: p.specular,
        shininess: p.shininess,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const edgeMat = new THREE.LineBasicMaterial({
        color: p.edgeColor,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      return {
        bodyMat,
        edgeMat,
        baseEdgeColor: new THREE.Color(p.edgeColor),
        bodyOpacity: p.bodyOpacity,
        edgeOpacity: p.edgeOpacity,
      };
    };

    const addPart = (parent, geo, bodyMat, edgeMat, edgeThreshold = 20) => {
      const mesh = new THREE.Mesh(geo, bodyMat);
      parent.add(mesh);
      if (edgeMat && edgeThreshold >= 0) {
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, edgeThreshold), edgeMat);
        mesh.add(edges);
      }
      return mesh;
    };

    // Shared D12 face number CanvasTextures (1..12 with authentic underline under 6 & 9)
    const d12LightTextures = {};
    const d12DarkTextures = {};
    const createD12NumberTexture = (num, isDarkBody) => {
      const S = 128;
      const c = document.createElement('canvas');
      c.width = S;
      c.height = S;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, S, S);

      // Subtle engraved pentagon inner hairline ring
      ctx.save();
      ctx.translate(S * 0.5, S * 0.5);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI * 0.5 + (i / 5) * Math.PI * 2;
        const rx = Math.cos(a) * S * 0.44;
        const ry = Math.sin(a) * S * 0.44;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.lineWidth = 2.0;
      ctx.strokeStyle = isDarkBody ? 'rgba(248, 226, 168, 0.34)' : 'rgba(130, 96, 48, 0.32)';
      ctx.stroke();

      ctx.font = '700 54px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isDarkBody ? 'rgba(255, 240, 202, 0.96)' : 'rgba(42, 30, 18, 0.92)';
      ctx.fillText(String(num), 0, 2);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = isDarkBody ? 'rgba(255, 214, 130, 0.55)' : 'rgba(255, 246, 224, 0.72)';
      ctx.strokeText(String(num), 0, 2);

      // Authentic RPG D12 orientation underline beneath 6 and 9
      if (num === 6 || num === 9) {
        ctx.beginPath();
        ctx.moveTo(-16, 30);
        ctx.lineTo(16, 30);
        ctx.lineWidth = 4.0;
        ctx.lineCap = 'round';
        ctx.strokeStyle = isDarkBody ? 'rgba(255, 232, 178, 0.92)' : 'rgba(56, 38, 20, 0.88)';
        ctx.stroke();
      }
      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    for (let n = 1; n <= 12; n++) {
      d12LightTextures[n] = createD12NumberTexture(n, false);
      d12DarkTextures[n] = createD12NumberTexture(n, true);
    }

    // Shared reusable primitives for jacks & D12
    const jackRodGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.86, 10);
    const jackHubGeo = new THREE.SphereGeometry(0.082, 10, 8);
    const jackKnobGeo = new THREE.SphereGeometry(0.094, 10, 8);
    const jackTipGeo = new THREE.ConeGeometry(0.050, 0.14, 10);
    const d12Geo = new THREE.DodecahedronGeometry(0.49, 0);
    const d12EdgesGeo = new THREE.EdgesGeometry(d12Geo, 15);
    const d12LabelGeo = new THREE.PlaneGeometry(0.32, 0.32);

    // Precompute exact 12 pentagonal face centers & outward normals directly from Three.js DodecahedronGeometry
    // and pair opposite faces so opposing numerals sum to 13 (1-12, 2-11, 3-10, 4-9, 5-8, 6-7)
    const d12Faces = [];
    {
      const posAttr = d12Geo.attributes.position;
      const vA = new THREE.Vector3();
      const vB = new THREE.Vector3();
      const vC = new THREE.Vector3();
      const e1 = new THREE.Vector3();
      const e2 = new THREE.Vector3();
      const triN = new THREE.Vector3();
      const triC = new THREE.Vector3();
      for (let i = 0; i < posAttr.count; i += 3) {
        vA.fromBufferAttribute(posAttr, i);
        vB.fromBufferAttribute(posAttr, i + 1);
        vC.fromBufferAttribute(posAttr, i + 2);
        e1.subVectors(vB, vA);
        e2.subVectors(vC, vA);
        triN.crossVectors(e1, e2).normalize();
        triC.copy(vA).add(vB).add(vC).multiplyScalar(1 / 3);
        let group = null;
        for (let g = 0; g < d12Faces.length; g++) {
          if (d12Faces[g].normal.dot(triN) > 0.985) {
            group = d12Faces[g];
            break;
          }
        }
        if (group) {
          group.center.add(triC);
          group.count += 1;
        } else {
          d12Faces.push({ normal: triN.clone(), center: triC.clone(), count: 1, num: 1 });
        }
      }
      for (let g = 0; g < d12Faces.length; g++) {
        d12Faces[g].center.divideScalar(d12Faces[g].count);
        d12Faces[g].normal.normalize();
      }
      const used = new Array(d12Faces.length).fill(false);
      let nextLow = 1;
      for (let g = 0; g < d12Faces.length; g++) {
        if (used[g]) continue;
        used[g] = true;
        d12Faces[g].num = nextLow;
        let oppIdx = -1;
        let minDot = 1.0;
        for (let h = g + 1; h < d12Faces.length; h++) {
          if (used[h]) continue;
          const d = d12Faces[g].normal.dot(d12Faces[h].normal);
          if (d < minDot) {
            minDot = d;
            oppIdx = h;
          }
        }
        if (oppIdx >= 0) {
          used[oppIdx] = true;
          d12Faces[oppIdx].num = 13 - nextLow;
        }
        nextLow += 1;
      }
    }

    // 1. Classic 6-Pronged Metal Jack (3 orthogonal arms, 4 ball-knob tips + 2 tapered finials)
    const buildJack = (mats) => {
      const g = new THREE.Group();
      const rodY = addPart(g, jackRodGeo, mats.bodyMat, mats.edgeMat, 28);
      const rodX = addPart(g, jackRodGeo, mats.bodyMat, mats.edgeMat, 28);
      rodX.rotation.z = Math.PI * 0.5;
      const rodZ = addPart(g, jackRodGeo, mats.bodyMat, mats.edgeMat, 28);
      rodZ.rotation.x = Math.PI * 0.5;
      addPart(g, jackHubGeo, mats.bodyMat, null, -1);

      const knobCoords = [
        [0.44, 0, 0], [-0.44, 0, 0],
        [0, 0, 0.44], [0, 0, -0.44],
      ];
      for (let k = 0; k < knobCoords.length; k++) {
        const knob = addPart(g, jackKnobGeo, mats.bodyMat, mats.edgeMat, 30);
        knob.position.set(knobCoords[k][0], knobCoords[k][1], knobCoords[k][2]);
      }
      const tipTop = addPart(g, jackTipGeo, mats.bodyMat, mats.edgeMat, 28);
      tipTop.position.set(0, 0.48, 0);
      const tipBot = addPart(g, jackTipGeo, mats.bodyMat, mats.edgeMat, 28);
      tipBot.position.set(0, -0.48, 0);
      tipBot.rotation.z = Math.PI;
      return { group: g, decalMats: [] };
    };

    // 2. Classic Chess Pawn (turned lathe silhouette — NO kings or queens!)
    const buildChessPawn = (mats) => {
      const g = new THREE.Group();
      const pts = [
        [0.00, -0.56], [0.35, -0.56], [0.36, -0.50], [0.31, -0.44],
        [0.25, -0.37], [0.16, -0.18], [0.12,  0.08], [0.22,  0.14],
        [0.22,  0.18], [0.11,  0.22], [0.17,  0.30], [0.19,  0.40],
        [0.14,  0.50], [0.06,  0.56], [0.00,  0.58],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const geo = new THREE.LatheGeometry(pts, 20);
      addPart(g, geo, mats.bodyMat, mats.edgeMat, 24);
      return { group: g, decalMats: [] };
    };

    // 3. Classic Chess Rook (turned castle tower + 6 crenellated crown battlements)
    const buildChessRook = (mats) => {
      const g = new THREE.Group();
      const pts = [
        [0.00, -0.58], [0.37, -0.58], [0.38, -0.50], [0.32, -0.44],
        [0.26, -0.36], [0.21, -0.04], [0.19,  0.20], [0.30,  0.28],
        [0.31,  0.38], [0.22,  0.38], [0.22,  0.30], [0.00,  0.30],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const bodyGeo = new THREE.LatheGeometry(pts, 20);
      addPart(g, bodyGeo, mats.bodyMat, mats.edgeMat, 24);

      const merlonGeo = new THREE.BoxGeometry(0.11, 0.16, 0.085);
      for (let m = 0; m < 6; m++) {
        const a = (m / 6) * Math.PI * 2;
        const merlon = addPart(g, merlonGeo, mats.bodyMat, mats.edgeMat, 20);
        merlon.position.set(Math.cos(a) * 0.255, 0.45, Math.sin(a) * 0.255);
        merlon.rotation.y = -a + Math.PI * 0.5;
      }
      return { group: g, decalMats: [] };
    };

    // 4. Classic Chess Bishop (turned slender waist, pointed ovoid miter head + diagonal cleft ring)
    const buildChessBishop = (mats) => {
      const g = new THREE.Group();
      const pts = [
        [0.00, -0.62], [0.35, -0.62], [0.36, -0.55], [0.30, -0.48],
        [0.24, -0.40], [0.14, -0.14], [0.12,  0.04], [0.23,  0.10],
        [0.23,  0.14], [0.12,  0.18], [0.21,  0.30], [0.21,  0.42],
        [0.14,  0.54], [0.05,  0.60], [0.075, 0.64], [0.06,  0.69],
        [0.00,  0.71],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const geo = new THREE.LatheGeometry(pts, 20);
      addPart(g, geo, mats.bodyMat, mats.edgeMat, 24);

      // Iconic diagonal miter cleft highlight band
      const cleftGeo = new THREE.TorusGeometry(0.18, 0.014, 6, 20, Math.PI * 0.85);
      const cleft = addPart(g, cleftGeo, mats.bodyMat, mats.edgeMat, 30);
      cleft.position.set(0.03, 0.40, 0.0);
      cleft.rotation.set(0.35, 0.25, -0.68);
      return { group: g, decalMats: [] };
    };

    // 5. Classic Chess Knight (turned circular pedestal + sculpted beveled horse-head silhouette)
    const buildChessKnight = (mats) => {
      const g = new THREE.Group();
      const basePts = [
        [0.00, -0.60], [0.36, -0.60], [0.37, -0.52], [0.31, -0.44],
        [0.26, -0.34], [0.27, -0.26], [0.20, -0.22], [0.00, -0.22],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      addPart(g, new THREE.LatheGeometry(basePts, 20), mats.bodyMat, mats.edgeMat, 24);

      const s = new THREE.Shape();
      s.moveTo(-0.22, -0.24);
      s.quadraticCurveTo(-0.26, 0.02, -0.22, 0.26);  // arched mane back
      s.quadraticCurveTo(-0.18, 0.48, -0.02, 0.58);  // upper crest
      s.lineTo(0.05, 0.66);                          // alert pointed ear tip
      s.lineTo(0.10, 0.54);                          // forehead
      s.quadraticCurveTo(0.22, 0.44, 0.34, 0.26);    // proud bridge of nose
      s.quadraticCurveTo(0.37, 0.18, 0.28, 0.14);    // rounded muzzle
      s.lineTo(0.14, 0.18);                          // tucked jaw
      s.quadraticCurveTo(0.06, 0.12, 0.14, -0.04);   // arched throat
      s.quadraticCurveTo(0.24, -0.14, 0.22, -0.24);  // chest into pedestal
      s.closePath();

      const headGeo = new THREE.ExtrudeGeometry(s, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.036,
        bevelSize: 0.026,
        bevelSegments: 2,
      });
      headGeo.translate(0, 0, -0.09);
      addPart(g, headGeo, mats.bodyMat, mats.edgeMat, 24);
      return { group: g, decalMats: [] };
    };

    // 6. Fluted Checker Piece (single disc or stacked "kinged" double-disc)
    const buildChecker = (mats, isKinged) => {
      const g = new THREE.Group();
      const discGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.14, 24);
      const outerRingGeo = new THREE.TorusGeometry(0.34, 0.018, 6, 24);
      const innerRingGeo = new THREE.TorusGeometry(0.19, 0.015, 6, 20);

      const makeDisc = (yOff, xOff = 0) => {
        const dg = new THREE.Group();
        dg.position.set(xOff, yOff, 0);
        addPart(dg, discGeo, mats.bodyMat, mats.edgeMat, 22);
        for (const side of [-1, 1]) {
          const r1 = addPart(dg, outerRingGeo, mats.bodyMat, mats.edgeMat, 35);
          r1.rotation.x = Math.PI * 0.5;
          r1.position.y = side * 0.072;
          const r2 = addPart(dg, innerRingGeo, mats.bodyMat, mats.edgeMat, 35);
          r2.rotation.x = Math.PI * 0.5;
          r2.position.y = side * 0.072;
        }
        g.add(dg);
      };

      if (isKinged) {
        makeDisc(-0.075, -0.02);
        makeDisc(0.075, 0.03);
      } else {
        makeDisc(0, 0);
      }
      return { group: g, decalMats: [] };
    };

    // 7. Twelve-Sided D12 Die (true dodecahedron + luminous pentagonal edges + 1..12 face decals summing to 13)
    const buildD12 = (mats, isDarkBody) => {
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(d12Geo, mats.bodyMat);
      g.add(mesh);
      const edges = new THREE.LineSegments(d12EdgesGeo, mats.edgeMat);
      g.add(edges);

      const texLookup = isDarkBody ? d12DarkTextures : d12LightTextures;
      const decalMats = [];
      const lookTarget = new THREE.Vector3();

      for (let f = 0; f < d12Faces.length; f++) {
        const face = d12Faces[f];
        const decalMat = new THREE.MeshBasicMaterial({
          map: texLookup[face.num],
          color: 0xffffff,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
          side: THREE.FrontSide,
        });
        decalMats.push(decalMat);
        const plane = new THREE.Mesh(d12LabelGeo, decalMat);
        plane.position.copy(face.center).addScaledVector(face.normal, 0.008);
        lookTarget.copy(plane.position).add(face.normal);
        plane.lookAt(lookTarget);
        g.add(plane);
      }
      return { group: g, decalMats };
    };

    // 8. Vintage Monopoly-Style Top Hat (sweeping brim, flared crown & brass ribbon band)
    const buildTopHat = (mats) => {
      const g = new THREE.Group();
      const pts = [
        [0.00, -0.28], [0.28, -0.28], [0.44, -0.27], [0.54, -0.23],
        [0.54, -0.19], [0.43, -0.22], [0.30, -0.22], [0.29, -0.12],
        [0.31,  0.14], [0.36,  0.36], [0.34,  0.39], [0.00,  0.39],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      addPart(g, new THREE.LatheGeometry(pts, 24), mats.bodyMat, mats.edgeMat, 22);

      // Subtle silk hatband contour ring right above the brim
      const bandGeo = new THREE.CylinderGeometry(0.304, 0.296, 0.095, 24, 1, true);
      const band = addPart(g, bandGeo, mats.bodyMat, mats.edgeMat, 20);
      band.position.y = -0.165;
      return { group: g, decalMats: [] };
    };

    // 9. Vintage 1930s Roadster Car Token (curved hood, open cockpit, boat-tail rear + 4 spoked wheels)
    const buildVintageCar = (mats) => {
      const g = new THREE.Group();
      const s = new THREE.Shape();
      s.moveTo(-0.56, -0.12);
      s.lineTo(0.56, -0.12);                         // lower chassis line
      s.lineTo(0.58, 0.04);                          // front radiator grille
      s.quadraticCurveTo(0.56, 0.14, 0.42, 0.15);    // rounded front hood nose
      s.lineTo(0.14, 0.16);                          // long classic engine hood
      s.lineTo(0.07, 0.28);                          // slanted raked windshield
      s.lineTo(0.02, 0.28);
      s.lineTo(0.07, 0.12);                          // open roadster cockpit dip
      s.lineTo(-0.18, 0.10);                         // seat floor
      s.quadraticCurveTo(-0.28, 0.22, -0.36, 0.20);  // leather seatback crest
      s.quadraticCurveTo(-0.52, 0.16, -0.58, 0.02);  // sloping vintage boat-tail rear
      s.closePath();

      const bodyGeo = new THREE.ExtrudeGeometry(s, {
        depth: 0.34,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.022,
        bevelSegments: 2,
      });
      bodyGeo.translate(0, 0, -0.17);
      addPart(g, bodyGeo, mats.bodyMat, mats.edgeMat, 22);

      const wheelGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.068, 16);
      wheelGeo.rotateX(Math.PI * 0.5);
      const wheelCoords = [
        [ 0.34, -0.14,  0.20], [ 0.34, -0.14, -0.20],
        [-0.34, -0.14,  0.20], [-0.34, -0.14, -0.20],
      ];
      for (let w = 0; w < wheelCoords.length; w++) {
        const wh = addPart(g, wheelGeo, mats.bodyMat, mats.edgeMat, 24);
        wh.position.set(wheelCoords[w][0], wheelCoords[w][1], wheelCoords[w][2]);
      }
      return { group: g, decalMats: [] };
    };

    // 10. Miniature Vintage Battleship Token (pointed naval hull, tiered bridge, twin funnels & dual gun turrets)
    const buildBattleship = (mats) => {
      const g = new THREE.Group();
      // Pointed top-down naval hull extruded vertically
      const hull = new THREE.Shape();
      hull.moveTo(0.64, 0.0);                         // sharp bow prow
      hull.quadraticCurveTo(0.32, 0.17, -0.12, 0.16);
      hull.quadraticCurveTo(-0.48, 0.14, -0.60, 0.06);
      hull.lineTo(-0.60, -0.06);
      hull.quadraticCurveTo(-0.48, -0.14, -0.12, -0.16);
      hull.quadraticCurveTo(0.32, -0.17, 0.64, 0.0);
      hull.closePath();

      const hullGeo = new THREE.ExtrudeGeometry(hull, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.018,
        bevelSegments: 1,
      });
      hullGeo.rotateX(Math.PI * 0.5);
      hullGeo.translate(0, 0.0, 0);
      addPart(g, hullGeo, mats.bodyMat, mats.edgeMat, 22);

      // Stepped midship superstructure & conning tower
      const deck1 = addPart(g, new THREE.BoxGeometry(0.56, 0.11, 0.18), mats.bodyMat, mats.edgeMat, 20);
      deck1.position.set(-0.04, 0.06, 0);
      const bridge = addPart(g, new THREE.BoxGeometry(0.18, 0.16, 0.13), mats.bodyMat, mats.edgeMat, 20);
      bridge.position.set(0.08, 0.18, 0);

      // Twin classic cruiser smokestacks + slender radio mast
      const funnelGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.18, 10);
      const f1 = addPart(g, funnelGeo, mats.bodyMat, mats.edgeMat, 26);
      f1.position.set(-0.06, 0.19, 0);
      f1.rotation.z = 0.12;
      const f2 = addPart(g, funnelGeo, mats.bodyMat, mats.edgeMat, 26);
      f2.position.set(-0.18, 0.18, 0);
      f2.rotation.z = 0.12;
      const mast = addPart(g, new THREE.CylinderGeometry(0.012, 0.018, 0.24, 6), mats.bodyMat, mats.edgeMat, 30);
      mast.position.set(0.08, 0.34, 0);

      // Fore & aft gun turrets with miniature barrels
      const turretGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.06, 10);
      const barrelGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6);
      barrelGeo.rotateZ(Math.PI * 0.5);
      for (const tx of [0.36, -0.40]) {
        const dir = tx > 0 ? 1 : -1;
        const tMesh = addPart(g, turretGeo, mats.bodyMat, mats.edgeMat, 24);
        tMesh.position.set(tx, 0.04, 0);
        for (const bz of [-0.022, 0.022]) {
          const br = addPart(g, barrelGeo, mats.bodyMat, mats.edgeMat, 30);
          br.position.set(tx + dir * 0.10, 0.055, bz);
        }
      }
      return { group: g, decalMats: [] };
    };

    // 11. Vintage High-Button Boot Token (stacked heel, arched sole, rounded toe cap & scalloped ankle cuff)
    const buildBoot = (mats) => {
      const g = new THREE.Group();
      const s = new THREE.Shape();
      s.moveTo(-0.36, -0.44);                        // back of heel
      s.lineTo(-0.14, -0.44);                        // heel bottom
      s.lineTo(-0.12, -0.35);                        // heel breast / arch
      s.quadraticCurveTo(0.04, -0.36, 0.16, -0.42);  // instep arch
      s.lineTo(0.42, -0.42);                         // forefoot sole
      s.quadraticCurveTo(0.50, -0.38, 0.46, -0.26);  // rounded Victorian toe cap
      s.quadraticCurveTo(0.32, -0.18, 0.16, -0.06);  // vamp slope
      s.quadraticCurveTo(0.08, 0.10, 0.12, 0.42);    // front laced ankle shin
      s.quadraticCurveTo(-0.08, 0.48, -0.28, 0.42);  // scalloped top cuff
      s.quadraticCurveTo(-0.24, 0.10, -0.34, -0.16); // ankle back & Achilles curve
      s.quadraticCurveTo(-0.38, -0.30, -0.36, -0.44);// heel counter
      s.closePath();

      const bootGeo = new THREE.ExtrudeGeometry(s, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.036,
        bevelSize: 0.024,
        bevelSegments: 2,
      });
      bootGeo.translate(0, 0, -0.12);
      addPart(g, bootGeo, mats.bodyMat, mats.edgeMat, 22);
      return { group: g, decalMats: [] };
    };

    // Curated 17-piece tabletop pool (8 active at a time with smooth fade-in / fade-out rotation)
    const parlorPoolSpec = [
      // 2 Twelve-Sided D12 Dice
      { category: 'd12',     finish: 'alabaster', scale: 1.02, build: (m) => buildD12(m, false) },
      { category: 'd12',     finish: 'obsidian',  scale: 0.96, build: (m) => buildD12(m, true) },
      // 4 Classic Brushed-Brass Jacks
      { category: 'jack',    finish: 'brass',     scale: 1.04, build: buildJack },
      { category: 'jack',    finish: 'brass',     scale: 0.90, build: buildJack },
      { category: 'jack',    finish: 'brass',     scale: 0.98, build: buildJack },
      { category: 'jack',    finish: 'brass',     scale: 0.84, build: buildJack },
      // 4 Classic Chess Pieces (Pawn, Rook, Bishop, Knight — strictly NO Kings or Queens)
      { category: 'board',   finish: 'alabaster', scale: 1.08, build: buildChessPawn },
      { category: 'board',   finish: 'obsidian',  scale: 1.12, build: buildChessRook },
      { category: 'board',   finish: 'alabaster', scale: 1.10, build: buildChessBishop },
      { category: 'board',   finish: 'obsidian',  scale: 1.12, build: buildChessKnight },
      // 3 Fluted Checkers (ruby single, obsidian single, alabaster kinged double)
      { category: 'board',   finish: 'ruby',      scale: 0.96, build: (m) => buildChecker(m, false) },
      { category: 'board',   finish: 'obsidian',  scale: 0.94, build: (m) => buildChecker(m, false) },
      { category: 'board',   finish: 'alabaster', scale: 0.94, build: (m) => buildChecker(m, true) },
      // 4 Vintage Pewter Monopoly-Style Tokens (Top Hat, Vintage Car, Battleship, Boot)
      { category: 'token',   finish: 'pewter',    scale: 1.06, build: buildTopHat },
      { category: 'token',   finish: 'pewter',    scale: 1.12, build: buildVintageCar },
      { category: 'token',   finish: 'pewter',    scale: 1.14, build: buildBattleship },
      { category: 'token',   finish: 'pewter',    scale: 1.04, build: buildBoot },
    ];

    this.parlorPieces = [];
    this.parlorTargetActive = 8;
    this._parlorSpawnSeq = 0;

    for (let i = 0; i < parlorPoolSpec.length; i++) {
      const spec = parlorPoolSpec[i];
      const mats = makePieceMaterials(spec.finish);
      const built = spec.build(mats);

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      root.add(built.group);
      root.scale.setScalar(spec.scale);
      root.visible = false;
      this.parlorGroup.add(root);

      const sSignX = i % 2 === 0 ? 1 : -1;
      const sSignY = (i % 3 === 0) ? -1 : 1;
      const sSignZ = (i % 4 < 2) ? 1 : -1;

      this.parlorPieces.push({
        id: i,
        category: spec.category,
        root,
        bodyMat: mats.bodyMat,
        edgeMat: mats.edgeMat,
        decalMats: built.decalMats,
        baseEdgeColor: mats.baseEdgeColor,
        bodyOpacity: mats.bodyOpacity,
        edgeOpacity: mats.edgeOpacity,
        x: 0,
        y: 0,
        z: (Math.random() - 0.5) * 1.6,
        vx: 0.2,
        vy: 0.1,
        speed: 0.22 + Math.random() * 0.16,
        radius: (spec.category === 'jack' ? 0.82 : 0.96) * spec.scale,
        wanderFreq: 0.12 + Math.random() * 0.11,
        phase: Math.random() * Math.PI * 2,
        edgeFade: 1.0,
        // Gentle weightless 3-axis spin + occasional moderate twirl
        baseRotX: Math.random() * Math.PI * 2,
        baseRotY: Math.random() * Math.PI * 2,
        baseRotZ: Math.random() * Math.PI * 2,
        spinX: sSignX * (0.16 + Math.random() * 0.16),
        spinY: sSignY * (0.20 + Math.random() * 0.18),
        spinZ: sSignZ * (0.11 + Math.random() * 0.13),
        twirlPeriod: 16.0 + (i % 5) * 2.5 + Math.random() * 4.0,
        twirlOffset: i * 3.1 + Math.random() * 4.0,
        twirlDir: i % 2 === 0 ? 1 : -1,
        // Fade-in / fade-out rotating ensemble lifecycle
        state: 'dormant',
        age: 0,
        fadeInDur: 4.2,
        holdDur: 20.0 + Math.random() * 10.0,
        fadeOutDur: 4.6,
        presence: 0.0,
        lastHiddenSeq: -100 + i,
      });
    }

    // Seed initial 8 well-balanced pieces with staggered ages so new pieces gracefully fade in every few seconds
    for (let s = 0; s < this.parlorTargetActive; s++) {
      this._spawnNextParlorPiece(true, s);
    }

    this.parlorGroup.visible = false;
    this.scene.add(this.parlorGroup);
  }

  _spawnNextParlorPiece(isInitial = false, initialSlot = 0) {
    const activePieces = this.parlorPieces.filter((p) => p.state === 'active');
    const dormant = this.parlorPieces.filter((p) => p.state === 'dormant');
    if (dormant.length === 0) return;

    // Maintain a balanced tabletop mix on screen: at least 1 D12, 2 jacks, 2 chess/checkers, 2 vintage tokens
    const counts = { d12: 0, jack: 0, board: 0, token: 0 };
    for (let i = 0; i < activePieces.length; i++) {
      counts[activePieces[i].category] = (counts[activePieces[i].category] || 0) + 1;
    }

    const desiredMin = { d12: 1, jack: 2, board: 2, token: 2 };
    const maxCap = { d12: 2, jack: 3, board: 3, token: 3 };

    let candidates = dormant.filter((p) => counts[p.category] < (desiredMin[p.category] || 0));
    if (candidates.length === 0) {
      candidates = dormant.filter((p) => counts[p.category] < (maxCap[p.category] || 3));
    }
    if (candidates.length === 0) candidates = dormant;

    // Prefer pieces that have rested longest so every single one of the 17 pieces gets equal spotlight
    candidates.sort((a, b) => a.lastHiddenSeq - b.lastHiddenSeq);
    const pickSpan = Math.min(3, candidates.length);
    const chosen = candidates[Math.floor(Math.random() * pickSpan)];

    // Find an open, uncrowded spot away from all currently visible pieces
    let sx = (Math.random() - 0.5) * 12.6;
    let sy = (Math.random() - 0.5) * 6.0;
    for (let attempt = 0; attempt < 30; attempt++) {
      let ok = true;
      for (let j = 0; j < activePieces.length; j++) {
        if (Math.hypot(sx - activePieces[j].x, sy - activePieces[j].y) < 2.9) {
          ok = false;
          break;
        }
      }
      if (ok) break;
      sx = (Math.random() - 0.5) * 13.0;
      sy = (Math.random() - 0.5) * 6.2;
    }

    const dirAng = Math.random() * Math.PI * 2;
    const speed = 0.21 + Math.random() * 0.16;
    chosen.x = sx;
    chosen.y = sy;
    chosen.z = (Math.random() - 0.5) * 1.5;
    chosen.vx = Math.cos(dirAng) * speed;
    chosen.vy = Math.sin(dirAng) * speed;
    chosen.speed = speed;
    chosen.state = 'active';
    chosen.holdDur = 19.0 + Math.random() * 11.0;
    chosen.age = isInitial ? (initialSlot * 3.1 + Math.random() * 2.0) : 0.0;
    chosen.presence = isInitial ? THREE.MathUtils.smoothstep(chosen.age, 0.0, chosen.fadeInDur) : 0.0;
    chosen.edgeFade = 1.0;
  }

  // 3D WORLD 24: "Loose Change" — 14 Rare, Bi-Metallic, Center-Holed, Scalloped & Imperfect Ancient Coins
  // (Strictly NO paper bills — antique translucent pewter, brushed brass, burnished copper, silver-nickel & smoked glass)
  _initLooseChange() {
    this.looseChangeGroup = new THREE.Group();

    const COIN_METALS = {
      silverNickel: { color: '#cbd5e1', emissive: '#334155', edge: '#e2e8f0', sheen: '#f1f5f9', bodyOp: 0.72, edgeOp: 0.56, rough: 0.28, metal: 0.68 },
      pewter:       { color: '#b6c0cc', emissive: '#283040', edge: '#dce3ec', sheen: '#e2e8f0', bodyOp: 0.74, edgeOp: 0.54, rough: 0.34, metal: 0.62 },
      brass:        { color: '#d8b46a', emissive: '#4d3610', edge: '#f2d99a', sheen: '#fde68a', bodyOp: 0.74, edgeOp: 0.58, rough: 0.27, metal: 0.72 },
      bronzeGold:   { color: '#c89b4b', emissive: '#422c0c', edge: '#e8c47a', sheen: '#fcd34d', bodyOp: 0.75, edgeOp: 0.56, rough: 0.32, metal: 0.66 },
      copper:       { color: '#c47b54', emissive: '#452010', edge: '#e4a782', sheen: '#fdba74', bodyOp: 0.75, edgeOp: 0.54, rough: 0.35, metal: 0.64 },
      verdigris:    { color: '#8f9879', emissive: '#1f352e', edge: '#b8c9a8', sheen: '#99f6e4', bodyOp: 0.76, edgeOp: 0.50, rough: 0.44, metal: 0.52 },
      antiqueGold:  { color: '#d4a644', emissive: '#4f3509', edge: '#f5d47a', sheen: '#fef08a', bodyOp: 0.76, edgeOp: 0.60, rough: 0.30, metal: 0.74 },
    };

    const makeMetalMaterial = (metalKey) => {
      const m = COIN_METALS[metalKey] || COIN_METALS.silverNickel;
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(m.color),
        emissive: new THREE.Color(m.emissive),
        emissiveIntensity: 0.36,
        metalness: m.metal,
        roughness: m.rough,
        clearcoat: 0.68,
        clearcoatRoughness: 0.24,
        sheen: 0.28,
        sheenColor: new THREE.Color(m.sheen),
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const edgeMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(m.edge),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      return {
        bodyMat,
        edgeMat,
        baseEdgeColor: new THREE.Color(m.edge),
        bodyOpacity: m.bodyOp,
        edgeOpacity: m.edgeOp,
      };
    };

    // Procedural 256x256 embossed obverse/reverse coin face texture with authentic patina & subtle wear
    const createCoinFaceTexture = (coinSpec, isReverse) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const cx = size * 0.5;
      const cy = size * 0.5;
      const rOuter = size * 0.46;

      const mOuter = COIN_METALS[coinSpec.outerMetal] || COIN_METALS.silverNickel;
      const mInner = coinSpec.innerMetal ? (COIN_METALS[coinSpec.innerMetal] || mOuter) : mOuter;

      // Clip to coin silhouette so irregular / scalloped / holed faces stay crisp
      ctx.save();
      ctx.beginPath();
      if (coinSpec.shape === 'dodecagon') {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + Math.PI / 12;
          const px = cx + Math.cos(a) * rOuter;
          const py = cy + Math.sin(a) * rOuter;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (coinSpec.shape === 'scallop') {
        const steps = 96;
        for (let k = 0; k <= steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          const rr = rOuter * (0.94 + 0.062 * Math.cos(a * 12));
          const px = cx + Math.cos(a) * rr;
          const py = cy + Math.sin(a) * rr;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (coinSpec.shape === 'handStruck') {
        const steps = 64;
        const seed = coinSpec.seed || 1.7;
        for (let k = 0; k <= steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          const rr = rOuter * (0.90 + 0.068 * Math.sin(2 * a + seed) + 0.048 * Math.cos(3 * a - seed * 1.4) + 0.025 * Math.sin(5 * a + seed * 2.1));
          const px = cx + Math.cos(a) * rr;
          const py = cy + Math.sin(a) * rr;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      }
      ctx.clip();

      // 1. Brushed antique radial metallic sheen + warm off-center patina wear
      const grad = ctx.createRadialGradient(cx - 26, cy - 28, 12, cx, cy, rOuter * 1.15);
      grad.addColorStop(0.0, mOuter.sheen);
      grad.addColorStop(0.45, mOuter.color);
      grad.addColorStop(1.0, mOuter.emissive);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Subtle circulation patina mottling & faint hairlines (imperfect, lived-in pocket change!)
      const seedBase = (coinSpec.seed || 1.3) * 19.7 + (isReverse ? 7.3 : 0.0);
      for (let w = 0; w < 9; w++) {
        const ang = (w * 2.39996 + seedBase) % (Math.PI * 2);
        const dist = ((w * 37.3 + seedBase * 11) % 72) + 12;
        const wx = cx + Math.cos(ang) * dist;
        const wy = cy + Math.sin(ang) * dist;
        const wr = 18 + (w % 4) * 12;
        const pat = ctx.createRadialGradient(wx, wy, 2, wx, wy, wr);
        pat.addColorStop(0, w % 2 === 0 ? 'rgba(18, 16, 14, 0.16)' : 'rgba(255, 248, 226, 0.11)');
        pat.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = pat;
        ctx.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
      }

      // Faint pocket-wear micro-scratches
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.lineWidth = 0.8;
      for (let sc = 0; sc < 7; sc++) {
        const a1 = (sc * 1.9 + seedBase) % (Math.PI * 2);
        const r1 = 22 + (sc * 17) % 68;
        const x1 = cx + Math.cos(a1) * r1;
        const y1 = cy + Math.sin(a1) * r1;
        const a2 = a1 + 0.55 + (sc % 3) * 0.3;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + Math.cos(a2) * 26, y1 + Math.sin(a2) * 26);
        ctx.stroke();
      }

      // 2. Bi-metallic contrast inner disc ("coin in the middle"!)
      if (coinSpec.bimetallic) {
        const rCore = rOuter * (coinSpec.coreRatio || 0.64);
        const cGrad = ctx.createRadialGradient(cx - 16, cy - 18, 6, cx, cy, rCore * 1.15);
        cGrad.addColorStop(0.0, mInner.sheen);
        cGrad.addColorStop(0.55, mInner.color);
        cGrad.addColorStop(1.0, mInner.emissive);
        ctx.beginPath();
        ctx.arc(cx, cy, rCore, 0, Math.PI * 2);
        ctx.fillStyle = cGrad;
        ctx.fill();

        // Crisp stamped bi-metallic seam ring (light + shadow bevel)
        ctx.beginPath();
        ctx.arc(cx, cy, rCore, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(12, 14, 22, 0.55)';
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, rCore - 2.0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // 3. Raised outer minted rim & denticles
      if (coinSpec.shape === 'round') {
        ctx.beginPath();
        ctx.arc(cx, cy, rOuter - 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, rOuter - 9.5, 0, Math.PI * 2);
        ctx.setLineDash([2.5, 4.5]);
        ctx.strokeStyle = 'rgba(20, 22, 30, 0.36)';
        ctx.lineWidth = 2.0;
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (coinSpec.shape === 'dodecagon') {
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + Math.PI / 12;
          const px = cx + Math.cos(a) * (rOuter - 6);
          const py = cy + Math.sin(a) * (rOuter - 6);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2.8;
        ctx.stroke();
      } else if (coinSpec.shape === 'handStruck') {
        ctx.beginPath();
        ctx.arc(cx + 4, cy - 3, rOuter * 0.77, 0, Math.PI * 2);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255, 248, 220, 0.34)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Helper for embossed highlight + dark relief shadow drawing
      const emboss = (drawFn) => {
        ctx.save();
        ctx.translate(1.5, 1.8);
        ctx.fillStyle = 'rgba(12, 14, 22, 0.48)';
        ctx.strokeStyle = 'rgba(12, 14, 22, 0.48)';
        drawFn();
        ctx.restore();
        ctx.save();
        ctx.translate(-1.0, -1.1);
        ctx.fillStyle = 'rgba(255, 252, 240, 0.76)';
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.76)';
        drawFn();
        ctx.restore();
      };

      const drawCurvedText = (str, radius, startAng, spreadAng, fontPx = 15) => {
        ctx.font = `600 ${fontPx}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const chars = str.split('');
        const step = chars.length > 1 ? spreadAng / (chars.length - 1) : 0;
        for (let i = 0; i < chars.length; i++) {
          const a = startAng + i * step;
          ctx.save();
          ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
          ctx.rotate(a + Math.PI * 0.5);
          ctx.fillText(chars[i], 0, 0);
          ctx.restore();
        }
      };

      const drawStar = (sx, sy, sr) => {
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI) / 5 - Math.PI * 0.5;
          const r = k % 2 === 0 ? sr : sr * 0.44;
          const px = sx + Math.cos(a) * r;
          const py = sy + Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      };

      // 4. Unique Iconic Relief Art for Each Coin (Obverse & Reverse)
      const id = coinSpec.key;

      if (id === 'buffalo') {
        if (!isReverse) {
          // Obverse: Classic Profile Cameo + Feathers + LIBERTY 1936
          emboss(() => {
            ctx.beginPath();
            ctx.moveTo(cx - 24, cy + 44);
            ctx.quadraticCurveTo(cx - 32, cy + 8, cx - 20, cy - 26);
            ctx.quadraticCurveTo(cx - 4, cy - 52, cx + 22, cy - 40);
            ctx.quadraticCurveTo(cx + 38, cy - 26, cx + 32, cy - 8);
            ctx.lineTo(cx + 40, cy + 2);
            ctx.lineTo(cx + 28, cy + 12);
            ctx.quadraticCurveTo(cx + 26, cy + 32, cx + 10, cy + 46);
            ctx.closePath();
            ctx.fill();
            // Twin sweeping feathers at back of head
            ctx.lineWidth = 4.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx - 18, cy - 24);
            ctx.quadraticCurveTo(cx - 50, cy - 4, cx - 54, cy + 36);
            ctx.moveTo(cx - 22, cy - 10);
            ctx.quadraticCurveTo(cx - 48, cy + 14, cx - 42, cy + 48);
            ctx.stroke();
            drawCurvedText('LIBERTY', rOuter * 0.78, -Math.PI * 0.72, Math.PI * 0.44, 15);
            ctx.font = '600 14px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('1936', cx - 36, cy + 56);
          });
        } else {
          // Reverse: Iconic American Bison standing on mound + FIVE CENTS
          emboss(() => {
            ctx.beginPath();
            ctx.moveTo(cx - 64, cy + 6);
            ctx.quadraticCurveTo(cx - 56, cy - 34, cx - 22, cy - 40); // Massive shoulder hump
            ctx.quadraticCurveTo(cx + 8, cy - 40, cx + 30, cy - 22);  // Back slope
            ctx.quadraticCurveTo(cx + 56, cy - 16, cx + 62, cy + 2);  // Haunch
            ctx.lineTo(cx + 54, cy + 28);
            ctx.lineTo(cx + 42, cy + 28);
            ctx.lineTo(cx + 38, cy + 12);
            ctx.lineTo(cx + 4, cy + 14);
            ctx.lineTo(cx - 10, cy + 30);
            ctx.lineTo(cx - 24, cy + 30);
            ctx.lineTo(cx - 26, cy + 16);
            ctx.lineTo(cx - 48, cy + 22); // Shaggy beard & head
            ctx.quadraticCurveTo(cx - 66, cy + 18, cx - 64, cy + 6);
            ctx.closePath();
            ctx.fill();
            // Prairie mound line
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(cx - 72, cy + 34);
            ctx.quadraticCurveTo(cx, cy + 26, cx + 72, cy + 34);
            ctx.stroke();
            drawCurvedText('UNITED STATES', rOuter * 0.79, -Math.PI * 0.84, Math.PI * 0.68, 12);
            ctx.font = '600 13px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('FIVE CENTS', cx, cy + 58);
          });
        }
      } else if (id === 'sba') {
        // Susan B. Anthony Dollar: Unmistakable 11-sided inner hendecagon border on BOTH sides!
        emboss(() => {
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (let k = 0; k < 11; k++) {
            const a = (k / 11) * Math.PI * 2 - Math.PI * 0.5;
            const px = cx + Math.cos(a) * (rOuter * 0.85);
            const py = cy + Math.sin(a) * (rOuter * 0.85);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        });
        if (!isReverse) {
          emboss(() => {
            // Portrait cameo with pulled-back bun
            ctx.beginPath();
            ctx.arc(cx - 4, cy - 10, 26, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(cx - 30, cy - 12, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx - 32, cy + 44);
            ctx.quadraticCurveTo(cx - 26, cy + 16, cx - 2, cy + 14);
            ctx.quadraticCurveTo(cx + 24, cy + 16, cx + 32, cy + 44);
            ctx.closePath();
            ctx.fill();
            for (let s = 0; s < 11; s++) {
              const a = -Math.PI * 0.82 + (s / 10) * Math.PI * 1.64;
              if (Math.abs(a) < 0.45) continue;
              drawStar(cx + Math.cos(a) * (rOuter * 0.72), cy + Math.sin(a) * (rOuter * 0.72), 4.2);
            }
            ctx.font = '600 13px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('LIBERTY', cx, cy - 58);
            ctx.fillText('1979', cx, cy + 62);
          });
        } else {
          // Reverse: Apollo 11 Eagle landing on the Moon
          emboss(() => {
            // Lunar arc
            ctx.beginPath();
            ctx.arc(cx, cy + 78, 56, Math.PI * 1.18, Math.PI * 1.82);
            ctx.lineWidth = 4.0;
            ctx.stroke();
            // Spread eagle wings
            ctx.beginPath();
            ctx.moveTo(cx, cy + 14);
            ctx.quadraticCurveTo(cx - 22, cy - 6, cx - 54, cy - 26);
            ctx.quadraticCurveTo(cx - 30, cy - 36, cx - 8, cy - 12);
            ctx.lineTo(cx, cy - 26);
            ctx.lineTo(cx + 8, cy - 12);
            ctx.quadraticCurveTo(cx + 30, cy - 36, cx + 54, cy - 26);
            ctx.quadraticCurveTo(cx + 22, cy - 6, cx, cy + 14);
            ctx.closePath();
            ctx.fill();
            // Tiny Earth above left wing
            ctx.beginPath();
            ctx.arc(cx - 34, cy - 42, 7.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '600 12px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('ONE DOLLAR', cx, cy + 56);
          });
        }
      } else if (id === 'euro2') {
        emboss(() => {
          // 12 European stars in outer silver ring
          for (let s = 0; s < 12; s++) {
            const a = (s / 12) * Math.PI * 2;
            drawStar(cx + Math.cos(a) * (rOuter * 0.80), cy + Math.sin(a) * (rOuter * 0.80), 5.2);
          }
          if (!isReverse) {
            ctx.font = '700 62px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('2', cx - 18, cy + 2);
            ctx.font = '600 16px Georgia, serif';
            ctx.fillText('EURO', cx + 28, cy + 6);
            // Vertical meridian stripes
            ctx.lineWidth = 1.6;
            for (let l = -1; l <= 1; l++) {
              ctx.beginPath();
              ctx.moveTo(cx + 26 + l * 10, cy - 46);
              ctx.lineTo(cx + 26 + l * 10, cy + 46);
              ctx.stroke();
            }
          } else {
            // Oak branch / stylized tree of life inside center brass core
            ctx.lineWidth = 4.0;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx, cy + 42);
            ctx.lineTo(cx, cy - 34);
            ctx.moveTo(cx, cy + 12);
            ctx.lineTo(cx - 26, cy - 12);
            ctx.moveTo(cx, cy + 6);
            ctx.lineTo(cx + 26, cy - 16);
            ctx.moveTo(cx, cy - 14);
            ctx.lineTo(cx - 18, cy - 32);
            ctx.moveTo(cx, cy - 14);
            ctx.lineTo(cx + 18, cy - 32);
            ctx.stroke();
          }
        });
      } else if (id === 'toonie') {
        emboss(() => {
          drawCurvedText('CANADA', rOuter * 0.81, -Math.PI * 0.72, Math.PI * 0.44, 14);
          drawCurvedText('2 DOLLARS', rOuter * 0.81, Math.PI * 0.24, Math.PI * 0.52, 13);
          if (!isReverse) {
            // Polar bear silhouette inside center bronze-gold disc
            ctx.beginPath();
            ctx.moveTo(cx - 42, cy + 12);
            ctx.quadraticCurveTo(cx - 38, cy - 16, cx - 10, cy - 22);
            ctx.quadraticCurveTo(cx + 18, cy - 24, cx + 38, cy - 12);
            ctx.lineTo(cx + 46, cy - 4);
            ctx.lineTo(cx + 38, cy + 6);
            ctx.lineTo(cx + 26, cy + 20);
            ctx.lineTo(cx + 14, cy + 20);
            ctx.lineTo(cx + 10, cy + 8);
            ctx.lineTo(cx - 12, cy + 8);
            ctx.lineTo(cx - 16, cy + 20);
            ctx.lineTo(cx - 30, cy + 20);
            ctx.closePath();
            ctx.fill();
            // Ice floe bar
            ctx.fillRect(cx - 46, cy + 22, 92, 5);
          } else {
            // Maple leaf crest
            ctx.beginPath();
            ctx.moveTo(cx, cy - 38);
            ctx.lineTo(cx + 12, cy - 14);
            ctx.lineTo(cx + 34, cy - 18);
            ctx.lineTo(cx + 22, cy + 4);
            ctx.lineTo(cx + 32, cy + 14);
            ctx.lineTo(cx + 6, cy + 14);
            ctx.lineTo(cx + 4, cy + 36);
            ctx.lineTo(cx - 4, cy + 36);
            ctx.lineTo(cx - 6, cy + 14);
            ctx.lineTo(cx - 32, cy + 14);
            ctx.lineTo(cx - 22, cy + 4);
            ctx.lineTo(cx - 34, cy - 18);
            ctx.lineTo(cx - 12, cy - 14);
            ctx.closePath();
            ctx.fill();
          }
        });
      } else if (id === 'peso10') {
        emboss(() => {
          // Concentric Aztec Sun Stone calendar rays across both silver core & bronze outer ring
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter * 0.42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter * 0.22, 0, Math.PI * 2);
          ctx.fill();
          for (let ray = 0; ray < 16; ray++) {
            const a = (ray / 16) * Math.PI * 2;
            const r1 = rOuter * 0.44;
            const r2 = ray % 2 === 0 ? rOuter * 0.78 : rOuter * 0.62;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
            ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
            ctx.stroke();
          }
          if (!isReverse) {
            ctx.font = '700 18px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('$10', cx, cy - rOuter * 0.72);
            drawCurvedText('DIEZ PESOS', rOuter * 0.80, Math.PI * 0.22, Math.PI * 0.56, 12);
          } else {
            drawCurvedText('ESTADOS UNIDOS', rOuter * 0.80, -Math.PI * 0.84, Math.PI * 0.68, 11);
          }
        });
      } else if (id === 'pound12') {
        emboss(() => {
          if (!isReverse) {
            // Royal crown + four-quadrant botanical emblem inside silver center
            ctx.beginPath();
            ctx.moveTo(cx - 28, cy + 16);
            ctx.lineTo(cx - 34, cy - 16);
            ctx.lineTo(cx - 14, cy - 4);
            ctx.lineTo(cx, cy - 28);
            ctx.lineTo(cx + 14, cy - 4);
            ctx.lineTo(cx + 34, cy - 16);
            ctx.lineTo(cx + 28, cy + 16);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(cx - 28, cy + 20, 56, 7);
            drawCurvedText('ONE POUND', rOuter * 0.80, Math.PI * 0.22, Math.PI * 0.56, 13);
          } else {
            ctx.font = '700 44px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('£1', cx, cy + 2);
            drawCurvedText('2017', rOuter * 0.80, -Math.PI * 0.62, Math.PI * 0.24, 14);
          }
        });
      } else if (id === 'yen5') {
        // Japanese 5-Yen Brass Coin (circular center hole punched out at end!)
        emboss(() => {
          // Gear-tooth ring encircling the center hole
          ctx.lineWidth = 3.0;
          for (let g = 0; g < 18; g++) {
            const a = (g / 18) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * (rOuter * 0.34), cy + Math.sin(a) * (rOuter * 0.34));
            ctx.lineTo(cx + Math.cos(a) * (rOuter * 0.44), cy + Math.sin(a) * (rOuter * 0.44));
            ctx.stroke();
          }
          // Curved rice stalk sweeping along right arc
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter * 0.68, -Math.PI * 0.65, Math.PI * 0.55);
          ctx.stroke();
          for (let k = 0; k < 8; k++) {
            const a = -Math.PI * 0.55 + (k / 7) * Math.PI * 0.95;
            const gx = cx + Math.cos(a) * (rOuter * 0.68);
            const gy = cy + Math.sin(a) * (rOuter * 0.68);
            ctx.beginPath();
            ctx.ellipse(gx + Math.cos(a + 0.5) * 9, gy + Math.sin(a + 0.5) * 9, 7, 3.2, a + 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.font = '700 26px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isReverse ? '5' : '五', cx - rOuter * 0.64, cy - 12);
          ctx.fillText(isReverse ? 'YEN' : '円', cx - rOuter * 0.64, cy + 18);
        });
      } else if (id === 'cash') {
        // Ancient Square-Hole Bronze Cash Coin (square center hole punched out at end!)
        emboss(() => {
          const hs = rOuter * 0.33;
          ctx.lineWidth = 4.2;
          ctx.strokeRect(cx - hs, cy - hs, hs * 2, hs * 2);
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter * 0.84, 0, Math.PI * 2);
          ctx.stroke();
          // Four stylized calligraphic seal marks in the cardinal quadrants
          const marks = isReverse ? ['寶', '通', '元', '開'] : ['開', '元', '通', '寶'];
          ctx.font = '700 26px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(marks[0], cx, cy - rOuter * 0.60);
          ctx.fillText(marks[1], cx, cy + rOuter * 0.60);
          ctx.fillText(marks[2], cx - rOuter * 0.60, cy);
          ctx.fillText(marks[3], cx + rOuter * 0.60, cy);
        });
      } else if (id === 'wheat') {
        emboss(() => {
          if (!isReverse) {
            ctx.beginPath();
            ctx.arc(cx, cy - 12, 24, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx - 28, cy + 44);
            ctx.quadraticCurveTo(cx - 22, cy + 14, cx, cy + 12);
            ctx.quadraticCurveTo(cx + 22, cy + 14, cx + 28, cy + 44);
            ctx.closePath();
            ctx.fill();
            ctx.font = '600 13px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('1909', cx + 44, cy + 18);
            drawCurvedText('IN GOD WE TRUST', rOuter * 0.78, -Math.PI * 0.85, Math.PI * 0.70, 11);
          } else {
            // Iconic twin curved Wheat Ears framing ONE CENT
            ctx.lineWidth = 3.6;
            for (const side of [-1, 1]) {
              ctx.beginPath();
              ctx.arc(cx, cy, rOuter * 0.68, side < 0 ? Math.PI * 0.68 : -Math.PI * 0.36, side < 0 ? Math.PI * 1.36 : Math.PI * 0.32);
              ctx.stroke();
              for (let g = 0; g < 7; g++) {
                const a = side < 0 ? Math.PI * 0.75 + g * 0.095 : -Math.PI * 0.25 + g * 0.095;
                const gx = cx + Math.cos(a) * (rOuter * 0.68);
                const gy = cy + Math.sin(a) * (rOuter * 0.68);
                ctx.beginPath();
                ctx.ellipse(gx, gy, 7.5, 3.2, a + Math.PI * 0.35 * side, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.font = '700 22px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('ONE', cx, cy - 10);
            ctx.fillText('CENT', cx, cy + 16);
          }
        });
      } else if (id === 'mercury') {
        emboss(() => {
          if (!isReverse) {
            // Winged-Cap Liberty Dime ("Mercury Dime")
            ctx.beginPath();
            ctx.arc(cx - 4, cy - 6, 26, 0, Math.PI * 2);
            ctx.fill();
            // Sweeping temple wing on cap
            ctx.beginPath();
            ctx.moveTo(cx + 8, cy - 12);
            ctx.quadraticCurveTo(cx + 42, cy - 36, cx + 56, cy - 12);
            ctx.quadraticCurveTo(cx + 34, cy - 2, cx + 10, cy + 4);
            ctx.closePath();
            ctx.fill();
            ctx.font = '600 14px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('1942', cx, cy + 56);
            drawCurvedText('LIBERTY', rOuter * 0.78, -Math.PI * 0.78, Math.PI * 0.56, 14);
          } else {
            // Vertical bundle + olive branch
            ctx.fillRect(cx - 8, cy - 46, 16, 92);
            ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(cx - 28, cy + 28);
            ctx.quadraticCurveTo(cx + 6, cy, cx + 28, cy - 30);
            ctx.stroke();
            drawCurvedText('ONE DIME', rOuter * 0.78, Math.PI * 0.25, Math.PI * 0.50, 14);
          }
        });
      } else if (id === 'morgan') {
        emboss(() => {
          if (!isReverse) {
            // Radiant Crowned Liberty & Sunbeams
            for (let b = 0; b < 9; b++) {
              const a = -Math.PI * 0.88 + (b / 8) * Math.PI * 0.76;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
              ctx.lineTo(cx + Math.cos(a) * 76, cy + Math.sin(a) * 76);
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(cx, cy + 4, 28, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '600 15px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('1921', cx, cy + 62);
            for (let s = 0; s < 7; s++) {
              const a = Math.PI * 0.12 + (s / 6) * Math.PI * 0.76;
              drawStar(cx + Math.cos(a) * (rOuter * 0.79), cy + Math.sin(a) * (rOuter * 0.79), 4.6);
            }
          } else {
            // Heraldic Eagle + Wreath
            ctx.beginPath();
            ctx.moveTo(cx, cy + 24);
            ctx.quadraticCurveTo(cx - 32, cy - 4, cx - 64, cy - 34);
            ctx.quadraticCurveTo(cx - 24, cy - 34, cx, cy - 12);
            ctx.quadraticCurveTo(cx + 24, cy - 34, cx + 64, cy - 34);
            ctx.quadraticCurveTo(cx + 32, cy - 4, cx, cy + 24);
            ctx.closePath();
            ctx.fill();
            drawCurvedText('ONE DOLLAR', rOuter * 0.79, Math.PI * 0.20, Math.PI * 0.60, 14);
          }
        });
      } else if (id === 'scallop') {
        emboss(() => {
          // 12-petal scalloped foreign coin floral rosette + numeral
          ctx.lineWidth = 2.4;
          for (let p = 0; p < 12; p++) {
            const a = (p / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44, 14, 6, a, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.font = '700 44px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isReverse ? '❀' : '10', cx, cy + 2);
        });
      } else if (id === 'owl') {
        // Ancient Athenian Silver Owl Tetradrachm (hand-struck imperfect!)
        emboss(() => {
          if (!isReverse) {
            // Iconic Wide-Eyed Owl + Olive Sprig + ΑΘΕ
            ctx.beginPath();
            ctx.ellipse(cx - 4, cy + 8, 24, 34, -0.14, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(cx - 10, cy - 28, 22, 0, Math.PI * 2);
            ctx.fill();
            // Owl eyes (cut-in circles)
            ctx.fillStyle = 'rgba(15, 18, 28, 0.58)';
            ctx.beginPath();
            ctx.arc(cx - 18, cy - 30, 5.5, 0, Math.PI * 2);
            ctx.arc(cx - 2, cy - 29, 5.5, 0, Math.PI * 2);
            ctx.fill();
            // Greek letters Α Θ Ε
            ctx.fillStyle = 'rgba(255, 252, 240, 0.78)';
            ctx.font = '700 18px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('Α', cx + 44, cy - 26);
            ctx.fillText('Θ', cx + 46, cy + 2);
            ctx.fillText('Ε', cx + 42, cy + 30);
            // Tiny crescent moon top-left
            ctx.beginPath();
            ctx.arc(cx - 48, cy - 32, 11, 0.6, Math.PI * 1.5);
            ctx.lineWidth = 3.5;
            ctx.stroke();
          } else {
            // Crested Helmet Profile
            ctx.beginPath();
            ctx.arc(cx, cy - 6, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 6.0;
            ctx.beginPath();
            ctx.arc(cx - 6, cy - 12, 42, Math.PI * 0.82, Math.PI * 1.88);
            ctx.stroke();
          }
        });
      } else if (id === 'doubloon') {
        // Hammered Spanish Gold Doubloon / Piece of Eight (cob coin!)
        emboss(() => {
          // Bold Jerusalem Maritime Cross with crossbars + quadrant pellets
          ctx.lineWidth = 9.0;
          ctx.lineCap = 'square';
          ctx.beginPath();
          ctx.moveTo(cx, cy - 58);
          ctx.lineTo(cx, cy + 58);
          ctx.moveTo(cx - 58, cy);
          ctx.lineTo(cx + 58, cy);
          ctx.stroke();
          ctx.lineWidth = 4.5;
          for (const [tx, ty, horiz] of [[0, -56, true], [0, 56, true], [-56, 0, false], [56, 0, false]]) {
            ctx.beginPath();
            if (horiz) {
              ctx.moveTo(cx + tx - 14, cy + ty);
              ctx.lineTo(cx + tx + 14, cy + ty);
            } else {
              ctx.moveTo(cx + tx, cy + ty - 14);
              ctx.lineTo(cx + tx, cy + ty + 14);
            }
            ctx.stroke();
          }
          // Quadrant heraldic emblems (castles/dots)
          for (const [qx, qy] of [[-26, -26], [26, -26], [-26, 26], [26, 26]]) {
            ctx.beginPath();
            ctx.arc(cx + qx, cy + qy, 8, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      ctx.restore();

      // 5. Punch REAL transparent center holes for center-hole coins (Japanese 5-Yen & Ancient Cash Coin!)
      if (coinSpec.hole === 'circle') {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(cx, cy, rOuter * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (coinSpec.hole === 'square') {
        const hs = rOuter * 0.24;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillRect(cx - hs, cy - hs, hs * 2, hs * 2);
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Build custom 2D perimeter Shape for round, 12-sided, scalloped, or imperfect hand-struck coins
    const makeCoinPerimeterShape = (coinSpec, radius) => {
      const shape = new THREE.Shape();
      if (coinSpec.shape === 'dodecagon') {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + Math.PI / 12;
          const px = Math.cos(a) * radius;
          const py = Math.sin(a) * radius;
          if (k === 0) shape.moveTo(px, py);
          else shape.lineTo(px, py);
        }
        shape.closePath();
      } else if (coinSpec.shape === 'scallop') {
        const steps = 72;
        for (let k = 0; k <= steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          const rr = radius * (0.94 + 0.062 * Math.cos(a * 12));
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (k === 0) shape.moveTo(px, py);
          else shape.lineTo(px, py);
        }
        shape.closePath();
      } else if (coinSpec.shape === 'handStruck') {
        const steps = 48;
        const seed = coinSpec.seed || 1.7;
        for (let k = 0; k <= steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          const rr = radius * (0.90 + 0.068 * Math.sin(2 * a + seed) + 0.048 * Math.cos(3 * a - seed * 1.4) + 0.025 * Math.sin(5 * a + seed * 2.1));
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (k === 0) shape.moveTo(px, py);
          else shape.lineTo(px, py);
        }
        shape.closePath();
      } else {
        shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
      }

      if (coinSpec.hole === 'circle') {
        const hole = new THREE.Path();
        hole.absarc(0, 0, radius * 0.25, 0, Math.PI * 2, true);
        shape.holes.push(hole);
      } else if (coinSpec.hole === 'square') {
        const hs = radius * 0.24;
        const hole = new THREE.Path();
        hole.moveTo(-hs, -hs);
        hole.lineTo(hs, -hs);
        hole.lineTo(hs, hs);
        hole.lineTo(-hs, hs);
        hole.closePath();
        shape.holes.push(hole);
      } else if (coinSpec.bimetallic) {
        const hole = new THREE.Path();
        hole.absarc(0, 0, radius * (coinSpec.coreRatio || 0.64), 0, Math.PI * 2, true);
        shape.holes.push(hole);
      }
      return shape;
    };

    const buildCoinMesh = (coinSpec) => {
      const g = new THREE.Group();
      const R = coinSpec.radius;
      const thick = coinSpec.thickness;
      const outerPack = makeMetalMaterial(coinSpec.outerMetal);
      const bodyMats = [{ mat: outerPack.bodyMat, maxOp: outerPack.bodyOpacity }];
      const edgeMats = [{ mat: outerPack.edgeMat, baseColor: outerPack.baseEdgeColor, maxOp: outerPack.edgeOpacity }];

      // 1. Main outer 3D coin body (extruded along Z with soft beveled rim)
      const outerShape = makeCoinPerimeterShape(coinSpec, R);
      const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
        depth: thick,
        bevelEnabled: true,
        bevelThickness: thick * 0.24,
        bevelSize: R * 0.032,
        bevelSegments: 2,
        curveSegments: 32,
      });
      outerGeo.translate(0, 0, -thick * 0.5);
      const outerMesh = new THREE.Mesh(outerGeo, outerPack.bodyMat);
      g.add(outerMesh);

      // Subtle milled rim wireframe accent along silhouette edge
      const rimLines = new THREE.LineSegments(new THREE.EdgesGeometry(outerGeo, 32), outerPack.edgeMat);
      g.add(rimLines);

      // 2. Bi-Metallic Inner Coin Core ("coin in the middle"!)
      if (coinSpec.bimetallic) {
        const innerPack = makeMetalMaterial(coinSpec.innerMetal);
        bodyMats.push({ mat: innerPack.bodyMat, maxOp: innerPack.bodyOpacity });
        edgeMats.push({ mat: innerPack.edgeMat, baseColor: innerPack.baseEdgeColor, maxOp: innerPack.edgeOpacity });

        const coreR = R * (coinSpec.coreRatio || 0.64);
        const coreGeo = new THREE.CylinderGeometry(coreR, coreR, thick * 1.18, 32);
        coreGeo.rotateX(Math.PI * 0.5);
        const coreMesh = new THREE.Mesh(coreGeo, innerPack.bodyMat);
        g.add(coreMesh);

        // Delicate seam highlight ring where inner coin meets outer ring
        const seamGeo = new THREE.TorusGeometry(coreR, 0.011, 6, 36);
        const seamFront = new THREE.Mesh(seamGeo, innerPack.bodyMat);
        seamFront.position.z = thick * 0.62;
        const seamBack = new THREE.Mesh(seamGeo, innerPack.bodyMat);
        seamBack.position.z = -thick * 0.62;
        g.add(seamFront, seamBack);
      }

      // 3. Embossed Obverse & Reverse Face Planes (offset cleanly outside bevel for zero Z-fighting)
      const faceSpan = R * 2.16;
      const faceGeo = new THREE.PlaneGeometry(faceSpan, faceSpan);
      const obvTex = createCoinFaceTexture(coinSpec, false);
      const revTex = createCoinFaceTexture(coinSpec, true);

      const obvMat = new THREE.MeshStandardMaterial({
        map: obvTex,
        metalness: 0.52,
        roughness: 0.34,
        transparent: true,
        opacity: 0.0,
        alphaTest: 0.03,
        depthWrite: false,
      });
      const revMat = new THREE.MeshStandardMaterial({
        map: revTex,
        metalness: 0.52,
        roughness: 0.34,
        transparent: true,
        opacity: 0.0,
        alphaTest: 0.03,
        depthWrite: false,
      });

      const zFace = thick * 0.74 + 0.008;
      const obvMesh = new THREE.Mesh(faceGeo, obvMat);
      obvMesh.position.z = zFace;
      const revMesh = new THREE.Mesh(faceGeo, revMat);
      revMesh.position.z = -zFace;
      revMesh.rotation.y = Math.PI;
      g.add(obvMesh, revMesh);

      return {
        group: g,
        bodyMats,
        edgeMats,
        faceMats: [obvMat, revMat],
      };
    };

    // 14 Curated Rare & World Coins (NO paper bills!)
    const coinCatalog = [
      // Classic Rare US Coins
      { key: 'buffalo',  category: 'classic',   shape: 'round',      outerMetal: 'silverNickel', bimetallic: false, radius: 0.72, thickness: 0.075, scale: 1.00, seed: 1.1 },
      { key: 'sba',      category: 'classic',   shape: 'round',      outerMetal: 'pewter',       bimetallic: false, radius: 0.78, thickness: 0.080, scale: 1.04, seed: 2.3 },
      { key: 'wheat',    category: 'classic',   shape: 'round',      outerMetal: 'copper',       bimetallic: false, radius: 0.64, thickness: 0.068, scale: 0.94, seed: 3.4 },
      { key: 'mercury',  category: 'classic',   shape: 'round',      outerMetal: 'silverNickel', bimetallic: false, radius: 0.60, thickness: 0.062, scale: 0.90, seed: 4.5 },
      { key: 'morgan',   category: 'classic',   shape: 'round',      outerMetal: 'pewter',       bimetallic: false, radius: 0.88, thickness: 0.092, scale: 1.10, seed: 5.6 },
      // Bi-Metallic "Coin in the Middle" World Coins
      { key: 'euro2',    category: 'bimetallic', shape: 'round',     outerMetal: 'silverNickel', innerMetal: 'brass',        bimetallic: true, coreRatio: 0.64, radius: 0.78, thickness: 0.082, scale: 1.04, seed: 6.7 },
      { key: 'toonie',   category: 'bimetallic', shape: 'round',     outerMetal: 'pewter',       innerMetal: 'bronzeGold',   bimetallic: true, coreRatio: 0.62, radius: 0.82, thickness: 0.084, scale: 1.06, seed: 7.8 },
      { key: 'peso10',   category: 'bimetallic', shape: 'round',     outerMetal: 'bronzeGold',   innerMetal: 'silverNickel', bimetallic: true, coreRatio: 0.65, radius: 0.84, thickness: 0.086, scale: 1.08, seed: 8.9 },
      { key: 'pound12',  category: 'bimetallic', shape: 'dodecagon', outerMetal: 'brass',        innerMetal: 'silverNickel', bimetallic: true, coreRatio: 0.60, radius: 0.76, thickness: 0.086, scale: 1.02, seed: 9.2 },
      // Center-Holed & Scalloped Foreign Coins
      { key: 'yen5',     category: 'shaped',    shape: 'round',      hole: 'circle', outerMetal: 'brass',     bimetallic: false, radius: 0.74, thickness: 0.072, scale: 1.02, seed: 10.4 },
      { key: 'cash',     category: 'shaped',    shape: 'round',      hole: 'square', outerMetal: 'verdigris', bimetallic: false, radius: 0.80, thickness: 0.078, scale: 1.05, seed: 11.5 },
      { key: 'scallop',  category: 'shaped',    shape: 'scallop',    outerMetal: 'brass',        bimetallic: false, radius: 0.76, thickness: 0.074, scale: 1.02, seed: 12.6 },
      // Imperfect Hand-Struck Ancient Coins
      { key: 'owl',      category: 'ancient',   shape: 'handStruck', outerMetal: 'pewter',       bimetallic: false, radius: 0.80, thickness: 0.105, scale: 1.05, seed: 13.7 },
      { key: 'doubloon', category: 'ancient',   shape: 'handStruck', outerMetal: 'antiqueGold',  bimetallic: false, radius: 0.84, thickness: 0.098, scale: 1.08, seed: 14.8 },
    ];

    this.looseCoins = [];
    this.looseTargetActive = 7;
    this._looseSpawnSeq = 0;

    for (let i = 0; i < coinCatalog.length; i++) {
      const spec = coinCatalog[i];
      const built = buildCoinMesh(spec);

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      root.add(built.group);
      root.scale.setScalar(spec.scale);
      root.visible = false;
      this.looseChangeGroup.add(root);

      const sSignX = i % 2 === 0 ? 1 : -1;
      const sSignY = i % 3 === 0 ? -1 : 1;
      const sSignZ = i % 4 < 2 ? 1 : -1;

      this.looseCoins.push({
        id: i,
        key: spec.key,
        category: spec.category,
        root,
        bodyMats: built.bodyMats,
        edgeMats: built.edgeMats,
        faceMats: built.faceMats,
        x: 0,
        y: 0,
        z: (Math.random() - 0.5) * 1.6,
        vx: 0.2,
        vy: 0.1,
        speed: 0.20 + Math.random() * 0.15,
        radius: (spec.radius + 0.24) * spec.scale,
        wanderFreq: 0.11 + Math.random() * 0.10,
        phase: Math.random() * Math.PI * 2,
        edgeFade: 1.0,
        baseRotX: (Math.random() - 0.5) * 0.7,
        baseRotY: Math.random() * Math.PI * 2,
        baseRotZ: (Math.random() - 0.5) * 0.6,
        spinX: sSignX * (0.14 + Math.random() * 0.14),
        spinY: sSignY * (0.28 + Math.random() * 0.22),
        spinZ: sSignZ * (0.09 + Math.random() * 0.10),
        flipPeriod: 14.0 + (i % 5) * 2.6 + Math.random() * 4.5,
        flipOffset: i * 2.9 + Math.random() * 4.0,
        flipDir: i % 2 === 0 ? 1 : -1,
        state: 'dormant',
        age: 0,
        fadeInDur: 4.0,
        holdDur: 21.0 + Math.random() * 10.0,
        fadeOutDur: 4.4,
        presence: 0.0,
        lastHiddenSeq: -100 + i,
      });
    }

    for (let s = 0; s < this.looseTargetActive; s++) {
      this._spawnNextLooseCoin(true, s);
    }

    this.looseChangeGroup.visible = false;
    this.scene.add(this.looseChangeGroup);
  }

  _spawnNextLooseCoin(isInitial = false, initialSlot = 0) {
    const activeCoins = this.looseCoins.filter((c) => c.state === 'active');
    const dormant = this.looseCoins.filter((c) => c.state === 'dormant');
    if (dormant.length === 0) return;

    // Keep an eclectic mix on screen: classic US + bi-metallic + holed/scalloped + ancient
    const counts = { classic: 0, bimetallic: 0, shaped: 0, ancient: 0 };
    for (let i = 0; i < activeCoins.length; i++) {
      counts[activeCoins[i].category] = (counts[activeCoins[i].category] || 0) + 1;
    }

    const desiredMin = { classic: 2, bimetallic: 2, shaped: 2, ancient: 1 };
    const maxCap = { classic: 3, bimetallic: 3, shaped: 2, ancient: 2 };

    let candidates = dormant.filter((c) => counts[c.category] < (desiredMin[c.category] || 0));
    if (candidates.length === 0) {
      candidates = dormant.filter((c) => counts[c.category] < (maxCap[c.category] || 3));
    }
    if (candidates.length === 0) candidates = dormant;

    candidates.sort((a, b) => a.lastHiddenSeq - b.lastHiddenSeq);
    const pickSpan = Math.min(3, candidates.length);
    const chosen = candidates[Math.floor(Math.random() * pickSpan)];

    let sx = (Math.random() - 0.5) * 12.6;
    let sy = (Math.random() - 0.5) * 6.0;
    for (let attempt = 0; attempt < 30; attempt++) {
      let ok = true;
      for (let j = 0; j < activeCoins.length; j++) {
        if (Math.hypot(sx - activeCoins[j].x, sy - activeCoins[j].y) < 3.0) {
          ok = false;
          break;
        }
      }
      if (ok) break;
      sx = (Math.random() - 0.5) * 13.0;
      sy = (Math.random() - 0.5) * 6.2;
    }

    const dirAng = Math.random() * Math.PI * 2;
    const speed = 0.20 + Math.random() * 0.15;
    chosen.x = sx;
    chosen.y = sy;
    chosen.z = (Math.random() - 0.5) * 1.5;
    chosen.vx = Math.cos(dirAng) * speed;
    chosen.vy = Math.sin(dirAng) * speed;
    chosen.speed = speed;
    chosen.state = 'active';
    chosen.holdDur = 20.0 + Math.random() * 11.0;
    chosen.age = isInitial ? (initialSlot * 3.4 + Math.random() * 2.0) : 0.0;
    chosen.presence = isInitial ? THREE.MathUtils.smoothstep(chosen.age, 0.0, chosen.fadeInDur) : 0.0;
    chosen.edgeFade = 1.0;
  }

  // 3D WORLD 25: "Starfish" — 8 Sculpted 3D Sea Stars (5..9 arms, raised dorsal ridges, nodular ossicle beads,
  // coral/ochre/cobalt/chocolate-chip/sunburst/lavender/emerald/ivory species, up to 5 gliding smoothly at once)
  _initStarfish() {
    this.starfishGroup = new THREE.Group();

    // Procedural 256x256 radial calcareous sea-star skin + bump texture
    const createStarfishSkinTexture = (spec) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const cx = size * 0.5;
      const cy = size * 0.5;

      // Soft organic radial color gradient from central disc out to arm tips
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.52);
      grad.addColorStop(0.0, spec.centerHex);
      grad.addColorStop(0.45, spec.midHex);
      grad.addColorStop(0.82, spec.tipHex);
      grad.addColorStop(1.0, spec.edgeHex);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Subtle mottled calcareous pores & organic speckles
      let s = Math.floor(spec.seed * 9973) + 17;
      const rand = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
      for (let i = 0; i < 420; i++) {
        const ang = rand() * Math.PI * 2;
        const dist = Math.sqrt(rand()) * (size * 0.48);
        const px = cx + Math.cos(ang) * dist;
        const py = cy + Math.sin(ang) * dist;
        const r = 1.1 + rand() * 3.2;
        ctx.fillStyle = rand() > 0.48
          ? `rgba(255, 252, 245, ${(0.08 + rand() * 0.16).toFixed(3)})`
          : `rgba(18, 12, 24, ${(0.07 + rand() * 0.14).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Delicate radial ridge markings & beaded rows radiating along each arm
      for (let a = 0; a < spec.arms; a++) {
        const baseAng = (a / spec.arms) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(baseAng);

        // Luminous dorsal carinal stripe
        ctx.strokeStyle = spec.stripeRgba;
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(size * 0.45, 0);
        ctx.stroke();

        // Fine chevron cross-bands & pearl dots along flanks
        for (let step = 1; step <= 8; step++) {
          const rx = 18 + step * 12.2;
          const spread = Math.max(3.5, 16.0 - step * 1.45);
          ctx.fillStyle = spec.spotRgba;
          ctx.beginPath();
          ctx.arc(rx, 0, Math.max(1.8, 3.6 - step * 0.2), 0, Math.PI * 2);
          ctx.arc(rx - 3, spread, 1.8, 0, Math.PI * 2);
          ctx.arc(rx - 3, -spread, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Central pentaradial rosette ring + off-center madreporite button
      ctx.strokeStyle = spec.spotRgba;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 248, 232, 0.55)';
      ctx.beginPath();
      ctx.arc(cx + 8, cy - 6, 4.5, 0, Math.PI * 2);
      ctx.fill();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Sculpted closed 3D starfish BufferGeometry (dorsal dome + arm carinal ridges + grooved underside + organic arm curl)
    const buildStarfishGeometry = (spec) => {
      const arms = spec.arms;
      const radialRings = 16;
      const segsPerArm = 16;
      const thetaSteps = arms * segsPerArm;
      const ringVerts = thetaSteps + 1;
      const surfaceVerts = (radialRings + 1) * ringVerts;
      const totalVerts = surfaceVerts * 2; // dorsal + ventral

      const positions = new Float32Array(totalVerts * 3);
      const uvs = new Float32Array(totalVerts * 2);
      const indices = [];

      // Subtle per-arm organic variation so no starfish looks mechanically stamped
      const armLenJitter = [];
      const armCurlPhase = [];
      for (let k = 0; k < arms; k++) {
        armLenJitter.push(1.0 + Math.sin(spec.seed * 7.3 + k * 2.41) * 0.055);
        armCurlPhase.push(Math.cos(spec.seed * 5.1 + k * 1.93));
      }

      const sectorAngle = (Math.PI * 2) / arms;
      const evalStarPoint = (s, theta) => {
        const normTheta = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const armIdx = Math.floor(normTheta / sectorAngle) % arms;
        const localFrac = (normTheta - armIdx * sectorAngle) / sectorAngle; // 0..1
        // Center of arm at localFrac = 0 (arm axis along angle 0, 2pi/arms, ...)
        const distFromAxis = Math.min(localFrac, 1.0 - localFrac) * 2.0; // 0 on arm spine, 1 in valley

        const lobeCos = Math.max(0, Math.cos(distFromAxis * Math.PI * 0.5));
        const lobe = Math.pow(lobeCos, spec.armSharpness);
        const jitter = armLenJitter[armIdx];
        const edgeR = (spec.coreR + (spec.armLen - spec.coreR) * lobe) * jitter;
        const r = s * edgeR;

        // Subtle sinuous lateral tip curve on longer arms
        const bendAngle = spec.armSway * s * s * armCurlPhase[armIdx];
        const finalTheta = theta + bendAngle;
        const x = Math.cos(finalTheta) * r;
        const y = Math.sin(finalTheta) * r;

        // Gentle organic 3D curling of arm tips in Z
        const curlZ = Math.sin(s * Math.PI * 0.9) * spec.armCurl * (0.65 + 0.35 * armCurlPhase[armIdx])
          + s * s * spec.tipLift * armCurlPhase[armIdx];

        // Dorsal thickness: smooth central dome + rounded spinal ridge along each arm
        const radialTaper = Math.sqrt(Math.max(0.0, 1.0 - s * s));
        const ridgeProfile = Math.pow(Math.max(0.0, 1.0 - distFromAxis), 1.35);
        const dorsalH = spec.thick * radialTaper * (0.48 + 0.52 * ridgeProfile + 0.28 * (1.0 - s));
        // Subtle nodular ripple along arm spine
        const ripple = Math.sin(s * Math.PI * 7.0) * 0.014 * ridgeProfile * radialTaper;

        // Ventral underside: flatter with subtle ambulacral feeding groove along each arm centerline
        const groove = Math.pow(Math.max(0.0, 1.0 - distFromAxis * 2.6), 2.0) * s * (1.0 - s) * 0.06;
        const ventralH = Math.max(0.0, spec.thick * 0.36 * radialTaper - groove);

        return {
          x,
          y,
          zTop: curlZ + dorsalH + ripple,
          zBot: curlZ - ventralH,
          u: THREE.MathUtils.clamp(0.5 + x / (spec.armLen * 2.08), 0.01, 0.99),
          v: THREE.MathUtils.clamp(0.5 + y / (spec.armLen * 2.08), 0.01, 0.99),
        };
      };

      for (let ri = 0; ri <= radialRings; ri++) {
        const s = ri / radialRings;
        for (let ti = 0; ti <= thetaSteps; ti++) {
          const theta = (ti / thetaSteps) * Math.PI * 2;
          const pt = evalStarPoint(s, theta);
          const idxTop = ri * ringVerts + ti;
          const idxBot = surfaceVerts + idxTop;

          positions[idxTop * 3] = pt.x;
          positions[idxTop * 3 + 1] = pt.y;
          positions[idxTop * 3 + 2] = pt.zTop;
          uvs[idxTop * 2] = pt.u;
          uvs[idxTop * 2 + 1] = pt.v;

          positions[idxBot * 3] = pt.x;
          positions[idxBot * 3 + 1] = pt.y;
          positions[idxBot * 3 + 2] = pt.zBot;
          uvs[idxBot * 2] = pt.u;
          uvs[idxBot * 2 + 1] = pt.v;
        }
      }

      for (let ri = 0; ri < radialRings; ri++) {
        for (let ti = 0; ti < thetaSteps; ti++) {
          const t00 = ri * ringVerts + ti;
          const t10 = (ri + 1) * ringVerts + ti;
          const t01 = t00 + 1;
          const t11 = t10 + 1;
          // Dorsal outward (+Z)
          indices.push(t00, t10, t11, t00, t11, t01);

          // Ventral outward (-Z)
          const b00 = surfaceVerts + t00;
          const b10 = surfaceVerts + t10;
          const b01 = surfaceVerts + t01;
          const b11 = surfaceVerts + t11;
          indices.push(b00, b11, b10, b00, b01, b11);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      return { geo, evalStarPoint };
    };

    // 8 Real-World Inspired Sea Star Species
    const starCatalog = [
      {
        key: 'crimsonOchre', arms: 5, coreR: 0.34, armLen: 1.04, armSharpness: 1.65, thick: 0.24,
        armCurl: 0.08, tipLift: 0.05, armSway: 0.08, scale: 1.06, knobby: false, seed: 1.3,
        centerHex: '#d9534f', midHex: '#e66b4c', tipHex: '#f08c5b', edgeHex: '#b83d38',
        stripeRgba: 'rgba(255, 224, 194, 0.42)', spotRgba: 'rgba(255, 245, 230, 0.72)',
        beadColor: '#fff1e0', emissive: '#6e1d18', rimColor: '#fda4af',
      },
      {
        key: 'blueLinckia', arms: 5, coreR: 0.26, armLen: 1.12, armSharpness: 2.15, thick: 0.21,
        armCurl: 0.10, tipLift: 0.07, armSway: 0.14, scale: 1.04, knobby: false, seed: 2.7,
        centerHex: '#1d6fa8', midHex: '#2589c7', tipHex: '#52b2e8', edgeHex: '#144d78',
        stripeRgba: 'rgba(186, 230, 253, 0.36)', spotRgba: 'rgba(224, 242, 254, 0.65)',
        beadColor: '#bae6fd', emissive: '#0c3b66', rimColor: '#7dd3fc',
      },
      {
        key: 'chocolateChip', arms: 5, coreR: 0.38, armLen: 0.98, armSharpness: 1.55, thick: 0.27,
        armCurl: 0.06, tipLift: 0.04, armSway: 0.05, scale: 1.08, knobby: true, seed: 3.9,
        centerHex: '#e6cfa8', midHex: '#d9bc8c', tipHex: '#c9a675', edgeHex: '#9c7849',
        stripeRgba: 'rgba(92, 54, 28, 0.30)', spotRgba: 'rgba(74, 41, 18, 0.68)',
        beadColor: '#4a2812', emissive: '#4a351c', rimColor: '#fde68a',
      },
      {
        key: 'sunburst', arms: 9, coreR: 0.38, armLen: 1.14, armSharpness: 2.35, thick: 0.19,
        armCurl: 0.11, tipLift: 0.06, armSway: 0.11, scale: 1.02, knobby: false, seed: 4.5,
        centerHex: '#f59e0b', midHex: '#fb923c', tipHex: '#fde047', edgeHex: '#c2410c',
        stripeRgba: 'rgba(255, 249, 196, 0.48)', spotRgba: 'rgba(254, 243, 199, 0.78)',
        beadColor: '#fef3c7', emissive: '#6e3408', rimColor: '#fcd34d',
      },
      {
        key: 'lavenderBat', arms: 5, coreR: 0.46, armLen: 0.96, armSharpness: 1.18, thick: 0.23,
        armCurl: 0.07, tipLift: 0.05, armSway: 0.06, scale: 1.05, knobby: false, seed: 5.8,
        centerHex: '#9364b8', midHex: '#b27ad6', tipHex: '#e2a3d9', edgeHex: '#6b3f8f',
        stripeRgba: 'rgba(245, 208, 254, 0.38)', spotRgba: 'rgba(250, 232, 255, 0.68)',
        beadColor: '#f5d0fe', emissive: '#3e1a5c', rimColor: '#e879f9',
      },
      {
        key: 'emeraldCushion', arms: 5, coreR: 0.36, armLen: 1.02, armSharpness: 1.60, thick: 0.24,
        armCurl: 0.08, tipLift: 0.05, armSway: 0.09, scale: 1.02, knobby: false, seed: 6.4,
        centerHex: '#158f80', midHex: '#2ab39d', tipHex: '#6ee7b7', edgeHex: '#0f5e57',
        stripeRgba: 'rgba(209, 250, 229, 0.40)', spotRgba: 'rgba(236, 253, 245, 0.72)',
        beadColor: '#d1fae5', emissive: '#0c4a42', rimColor: '#5eead4',
      },
      {
        key: 'roseBrittle', arms: 6, coreR: 0.24, armLen: 1.18, armSharpness: 2.85, thick: 0.16,
        armCurl: 0.14, tipLift: 0.09, armSway: 0.22, scale: 1.00, knobby: false, seed: 7.2,
        centerHex: '#d4748a', midHex: '#e894a6', tipHex: '#fbd0c5', edgeHex: '#9d435a',
        stripeRgba: 'rgba(255, 241, 242, 0.45)', spotRgba: 'rgba(255, 228, 230, 0.78)',
        beadColor: '#ffe4e6', emissive: '#5e1d30', rimColor: '#fbcfe8',
      },
      {
        key: 'arcticIvory', arms: 7, coreR: 0.32, armLen: 1.08, armSharpness: 2.05, thick: 0.20,
        armCurl: 0.09, tipLift: 0.06, armSway: 0.10, scale: 1.02, knobby: false, seed: 8.6,
        centerHex: '#dbeafe', midHex: '#e2e8f0', tipHex: '#bae6fd', edgeHex: '#94a3b8',
        stripeRgba: 'rgba(255, 255, 255, 0.56)', spotRgba: 'rgba(240, 249, 255, 0.85)',
        beadColor: '#f8fafc', emissive: '#1e3a5f', rimColor: '#e0f2fe',
      },
    ];

    const pearlBeadGeo = new THREE.SphereGeometry(0.036, 8, 6);
    const hornKnobGeo = new THREE.ConeGeometry(0.048, 0.105, 8);
    hornKnobGeo.rotateX(Math.PI * 0.5); // point along +Z dorsal normal

    this.starfishItems = [];
    this.starfishTargetActive = 5;
    this._starfishSpawnSeq = 0;

    for (let i = 0; i < starCatalog.length; i++) {
      const spec = starCatalog[i];
      const skinTex = createStarfishSkinTexture(spec);
      const { geo, evalStarPoint } = buildStarfishGeometry(spec);

      const bodyMat = new THREE.MeshPhysicalMaterial({
        map: skinTex,
        color: 0xffffff,
        emissive: new THREE.Color(spec.emissive),
        emissiveIntensity: 0.38,
        roughness: 0.52,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.34,
        sheen: 0.35,
        sheenColor: new THREE.Color(spec.rimColor),
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });

      const beadMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(spec.beadColor),
        emissive: new THREE.Color(spec.knobby ? '#241208' : spec.emissive),
        emissiveIntensity: spec.knobby ? 0.18 : 0.45,
        roughness: spec.knobby ? 0.38 : 0.24,
        metalness: 0.12,
        clearcoat: 0.65,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });

      const g = new THREE.Group();
      const bodyMesh = new THREE.Mesh(geo, bodyMat);
      g.add(bodyMesh);

      // Sculpted dorsal ossicle beads / chocolate-chip horns positioned cleanly along every arm spine
      const beadPositions = [];
      const beadScales = [];
      // Central disc crown ring
      for (let c = 0; c < spec.arms; c++) {
        const ang = ((c + 0.5) / spec.arms) * Math.PI * 2;
        const pt = evalStarPoint(0.20, ang);
        beadPositions.push(pt);
        beadScales.push(spec.knobby ? 1.15 : 1.0);
      }
      // Radial spine rows down each arm
      const spineSteps = spec.knobby ? 5 : 7;
      for (let a = 0; a < spec.arms; a++) {
        const ang = (a / spec.arms) * Math.PI * 2;
        for (let st = 1; st <= spineSteps; st++) {
          const sFrac = 0.16 + (st / (spineSteps + 1)) * 0.72;
          const pt = evalStarPoint(sFrac, ang);
          beadPositions.push(pt);
          const taper = 1.18 - sFrac * 0.62;
          beadScales.push(taper);
        }
      }

      const beadInst = new THREE.InstancedMesh(
        spec.knobby ? hornKnobGeo : pearlBeadGeo,
        beadMat,
        beadPositions.length
      );
      beadInst.frustumCulled = false;
      const bDummy = new THREE.Object3D();
      for (let b = 0; b < beadPositions.length; b++) {
        const pt = beadPositions[b];
        const sc = beadScales[b];
        bDummy.position.set(pt.x, pt.y, pt.zTop + (spec.knobby ? 0.025 : 0.008));
        bDummy.rotation.set(0, 0, 0);
        bDummy.scale.set(sc, sc, sc * (spec.knobby ? 1.05 : 0.75));
        bDummy.updateMatrix();
        beadInst.setMatrixAt(b, bDummy.matrix);
      }
      beadInst.instanceMatrix.needsUpdate = true;
      g.add(beadInst);

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      root.add(g);
      root.scale.setScalar(spec.scale);
      root.visible = false;
      this.starfishGroup.add(root);

      this.starfishItems.push({
        id: i,
        key: spec.key,
        root,
        meshGroup: g,
        bodyMat,
        beadMat,
        baseEmissive: new THREE.Color(spec.emissive),
        rimColor: new THREE.Color(spec.rimColor),
        baseScale: spec.scale,
        x: 0,
        y: 0,
        z: (Math.random() - 0.5) * 1.8,
        vx: 0.16,
        vy: 0.08,
        speed: 0.15 + Math.random() * 0.11,
        radius: (spec.armLen + 0.30) * spec.scale,
        wanderFreq: 0.09 + Math.random() * 0.08,
        phase: Math.random() * Math.PI * 2,
        edgeFade: 1.0,
        baseRotX: (Math.random() - 0.5) * 0.55,
        baseRotY: (Math.random() - 0.5) * 0.75,
        baseRotZ: Math.random() * Math.PI * 2,
        spinX: (i % 2 === 0 ? 1 : -1) * (0.11 + Math.random() * 0.09),
        spinY: (i % 3 === 0 ? -1 : 1) * (0.16 + Math.random() * 0.12),
        spinZ: (i % 2 === 0 ? 1 : -1) * (0.08 + Math.random() * 0.09),
        state: 'dormant',
        age: 0,
        fadeInDur: 4.4,
        holdDur: 23.0 + Math.random() * 11.0,
        fadeOutDur: 4.8,
        presence: 0.0,
        lastHiddenSeq: -100 + i,
      });
    }

    for (let s = 0; s < this.starfishTargetActive; s++) {
      this._spawnNextStarfish(true, s);
    }

    this.starfishGroup.visible = false;
    this.scene.add(this.starfishGroup);
  }

  _spawnNextStarfish(isInitial = false, initialSlot = 0) {
    const active = this.starfishItems.filter((it) => it.state === 'active');
    const dormant = this.starfishItems.filter((it) => it.state === 'dormant');
    if (dormant.length === 0) return;

    dormant.sort((a, b) => a.lastHiddenSeq - b.lastHiddenSeq);
    const pickSpan = Math.min(3, dormant.length);
    const chosen = dormant[Math.floor(Math.random() * pickSpan)];

    let sx = (Math.random() - 0.5) * 12.4;
    let sy = (Math.random() - 0.5) * 5.8;
    for (let attempt = 0; attempt < 28; attempt++) {
      let ok = true;
      for (let j = 0; j < active.length; j++) {
        if (Math.hypot(sx - active[j].x, sy - active[j].y) < 3.4) {
          ok = false;
          break;
        }
      }
      if (ok) break;
      sx = (Math.random() - 0.5) * 12.8;
      sy = (Math.random() - 0.5) * 6.0;
    }

    const dirAng = Math.random() * Math.PI * 2;
    const speed = 0.14 + Math.random() * 0.11;
    chosen.x = sx;
    chosen.y = sy;
    chosen.z = (Math.random() - 0.5) * 1.8;
    chosen.vx = Math.cos(dirAng) * speed;
    chosen.vy = Math.sin(dirAng) * speed;
    chosen.speed = speed;
    chosen.state = 'active';
    chosen.holdDur = 22.0 + Math.random() * 12.0;
    chosen.age = isInitial ? (initialSlot * 4.2 + Math.random() * 2.2) : 0.0;
    chosen.presence = isInitial ? THREE.MathUtils.smoothstep(chosen.age, 0.0, chosen.fadeInDur) : 0.0;
    chosen.edgeFade = 1.0;
  }

  // 3D WORLD 26: "Meadow Wings" — Sculpted 3D Butterflies & Iridescent Dragonflies
  // 6 articulated butterfly species (Monarch, Blue Morpho, Luna Swallowtail, Rose Glasswing, Gilded Tiger,
  // Twilight Peacock) + 4 iridescent jewel dragonfly species (Sapphire Darner, Emerald Hawker, Ruby Skimmer,
  // Amethyst Glider) sharing serene non-colliding aerial flight (up to 7 active at once: 4 butterflies + 3 dragonflies).
  _initMeadowWings() {
    this.meadowWingsGroup = new THREE.Group();

    // Normalize ShapeGeometry UVs cleanly to [0..1] along local wing bounding box
    const normalizeShapeUVs = (geo) => {
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      const spanX = Math.max(bb.max.x - bb.min.x, 0.001);
      const spanY = Math.max(bb.max.y - bb.min.y, 0.001);
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(
          i,
          THREE.MathUtils.clamp((pos.getX(i) - bb.min.x) / spanX, 0.0, 1.0),
          THREE.MathUtils.clamp((pos.getY(i) - bb.min.y) / spanY, 0.0, 1.0)
        );
      }
      uv.needsUpdate = true;
      return geo;
    };

    // Build curved 3D butterfly wing silhouette in local XY (hinge at y=0, tip extending along +y; later rotated to +Z)
    const buildButterflyWingGeo = (isSwallowtail) => {
      // Forewing + Hindwing unified graceful silhouette extending from hinge (y=0) outward to y~1.05
      // x > 0 = nose/leading edge, x < 0 = tail/trailing edge
      const sh = new THREE.Shape();
      sh.moveTo(0.06, 0.0);
      // Sweeping forewing leading edge
      sh.bezierCurveTo(0.42, 0.16, 0.68, 0.62, 0.44, 0.98);
      // Forewing outer scalloped margin
      sh.bezierCurveTo(0.24, 1.12, -0.02, 0.92, -0.10, 0.62);
      // Cleft between forewing and hindwing
      sh.quadraticCurveTo(-0.14, 0.50, -0.22, 0.56);
      if (isSwallowtail) {
        // Trailing swallowtail hindwing with delicate streamer
        sh.bezierCurveTo(-0.46, 0.68, -0.66, 0.52, -0.62, 0.28);
        sh.quadraticCurveTo(-0.88, 0.22, -0.84, 0.14);
        sh.quadraticCurveTo(-0.62, 0.14, -0.50, 0.05);
      } else {
        // Lush rounded hindwing
        sh.bezierCurveTo(-0.48, 0.66, -0.68, 0.44, -0.56, 0.16);
      }
      sh.quadraticCurveTo(-0.34, 0.02, -0.14, 0.0);
      sh.closePath();

      const geo = new THREE.ShapeGeometry(sh, 18);
      normalizeShapeUVs(geo);
      // Rotate from XY plane into XZ plane (+PI/2 maps +Y to +Z so wing extends outward from hinge z=0)
      geo.rotateX(Math.PI * 0.5);
      // Add subtle natural wing camber (gentle upward dome along span)
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i);
        const camber = Math.sin(THREE.MathUtils.clamp(z / 1.1, 0, 1) * Math.PI) * 0.045;
        pos.setY(i, camber);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    };

    // Procedural stained-glass butterfly wing CanvasTexture (veins, border spots, eyespots, gradient sheen)
    const createButterflyWingTexture = (spec) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);

      // Rich radial wing field gradient (hinge bottom-center -> wingtips top/outer)
      const grad = ctx.createRadialGradient(size * 0.56, size * 0.94, 14, size * 0.48, size * 0.45, size * 0.88);
      grad.addColorStop(0.0, spec.innerHex);
      grad.addColorStop(0.55, spec.midHex);
      grad.addColorStop(0.84, spec.outerHex);
      grad.addColorStop(1.0, spec.borderHex);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Velvety dark margin frame along outer edge
      ctx.strokeStyle = spec.borderHex;
      ctx.lineWidth = 24;
      ctx.strokeRect(4, 4, size - 8, size - 8);

      // Crisp radiating stained-glass venation ribs
      ctx.strokeStyle = spec.veinRgba;
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      const hingeX = size * 0.56;
      const hingeY = size * 0.94;
      const veinTargets = [
        [0.95, 0.25], [0.88, 0.08], [0.70, 0.05], [0.52, 0.14],
        [0.36, 0.28], [0.22, 0.42], [0.10, 0.58], [0.06, 0.78],
      ];
      for (let v = 0; v < veinTargets.length; v++) {
        const [tx, ty] = veinTargets[v];
        ctx.beginPath();
        ctx.moveTo(hingeX, hingeY);
        ctx.quadraticCurveTo(
          (hingeX + tx * size) * 0.5 + (v < 4 ? 14 : -12),
          (hingeY + ty * size) * 0.5 - 10,
          tx * size,
          ty * size
        );
        ctx.stroke();
      }

      // Luminous pearl border dots (Monarch / Morpho elegance)
      ctx.fillStyle = spec.dotRgba;
      for (let d = 0; d < 11; d++) {
        const f = d / 10;
        const dx = THREE.MathUtils.lerp(size * 0.10, size * 0.90, f);
        const dy = size * (0.12 + Math.sin(f * Math.PI) * 0.04);
        ctx.beginPath();
        ctx.arc(dx, dy, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Signature wing eyespots (for Peacock, Luna, Swallowtail)
      if (spec.eyespots) {
        for (const [ex, ey, er] of [[0.72, 0.30, 19], [0.30, 0.58, 15]]) {
          const cx = ex * size;
          const cy = ey * size;
          ctx.fillStyle = spec.eyeOuter;
          ctx.beginPath();
          ctx.arc(cx, cy, er, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = spec.eyeInner;
          ctx.beginPath();
          ctx.arc(cx, cy, er * 0.58, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(cx + er * 0.18, cy - er * 0.18, er * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Build elongated crystalline dragonfly wing ShapeGeometry in XZ plane (extends along +Z)
    const buildDragonflyWingGeo = (length, width, sweepX) => {
      const sh = new THREE.Shape();
      sh.moveTo(0.0, 0.0);
      sh.bezierCurveTo(width * 0.52, length * 0.22, width * 0.56 + sweepX, length * 0.72, sweepX * 0.85, length);
      sh.bezierCurveTo(-width * 0.42 + sweepX, length * 0.96, -width * 0.58, length * 0.48, -width * 0.20, length * 0.12);
      sh.quadraticCurveTo(-width * 0.08, length * 0.04, 0.0, 0.0);
      sh.closePath();

      const geo = new THREE.ShapeGeometry(sh, 16);
      normalizeShapeUVs(geo);
      geo.rotateX(Math.PI * 0.5);
      geo.computeVertexNormals();
      return geo;
    };

    // Procedural translucent dragonfly gossamer lace venation CanvasTexture
    const createDragonflyWingTexture = (spec) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);

      // Iridescent translucent membrane sheen
      const grad = ctx.createLinearGradient(0, size, 0, 0);
      grad.addColorStop(0.0, spec.wingBaseRgba);
      grad.addColorStop(0.55, spec.wingMidRgba);
      grad.addColorStop(1.0, spec.wingTipRgba);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Fine longitudinal veins
      ctx.strokeStyle = spec.laceRgba;
      ctx.lineWidth = 2.0;
      for (const fx of [0.18, 0.36, 0.54, 0.72, 0.86]) {
        ctx.beginPath();
        ctx.moveTo(size * 0.50, size);
        ctx.quadraticCurveTo(size * fx, size * 0.52, size * (0.28 + fx * 0.52), 8);
        ctx.stroke();
      }
      // Delicate geometric cross-vein ladder (iconic dragonfly lace!)
      ctx.lineWidth = 1.25;
      for (let row = 1; row <= 13; row++) {
        const y = (row / 14) * size;
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(size - 16, y + (row % 2 === 0 ? 4 : -4));
        ctx.stroke();
      }
      // Leading-edge dark pterostigma patch near wingtip
      ctx.fillStyle = spec.stigmaRgba;
      ctx.fillRect(size * 0.62, size * 0.14, size * 0.24, size * 0.08);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    const stdWingGeo = buildButterflyWingGeo(false);
    const swallowWingGeo = buildButterflyWingGeo(true);
    const dfForeGeo = buildDragonflyWingGeo(1.02, 0.27, 0.10);
    const dfHindGeo = buildDragonflyWingGeo(0.94, 0.32, -0.14);

    // Shared slender body primitives
    const bfThoraxGeo = new THREE.CapsuleGeometry(0.048, 0.24, 6, 10);
    bfThoraxGeo.rotateZ(Math.PI * 0.5);
    const bfAbdomenGeo = new THREE.CapsuleGeometry(0.036, 0.32, 6, 10);
    bfAbdomenGeo.rotateZ(Math.PI * 0.5);
    const headSphereGeo = new THREE.SphereGeometry(0.055, 10, 8);
    const dfThoraxGeo = new THREE.CapsuleGeometry(0.068, 0.18, 6, 10);
    dfThoraxGeo.rotateZ(Math.PI * 0.5);
    const dfEyeGeo = new THREE.SphereGeometry(0.058, 10, 8);
    const dfTailSegGeo = new THREE.CapsuleGeometry(0.026, 0.14, 4, 8);
    dfTailSegGeo.rotateZ(Math.PI * 0.5);

    const antennaCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.20, 0.01, 0.02),
      new THREE.Vector3(0.34, 0.08, 0.09),
      new THREE.Vector3(0.46, 0.11, 0.16),
    ]);
    const antennaCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.20, 0.01, -0.02),
      new THREE.Vector3(0.34, 0.08, -0.09),
      new THREE.Vector3(0.46, 0.11, -0.16),
    ]);
    const antennaGeoR = new THREE.TubeGeometry(antennaCurveR, 10, 0.007, 5, false);
    const antennaGeoL = new THREE.TubeGeometry(antennaCurveL, 10, 0.007, 5, false);

    // 6 Sculpted Butterfly Species
    const butterflySpecs = [
      {
        key: 'monarch', kind: 'butterfly', swallowtail: false, scale: 0.92,
        innerHex: '#f97316', midHex: '#fb923c', outerHex: '#f59e0b', borderHex: '#18181b',
        veinRgba: 'rgba(20, 18, 22, 0.84)', dotRgba: 'rgba(255, 252, 245, 0.90)',
        eyespots: false, bodyHex: '#272226', emissiveHex: '#9a3412', maxOp: 0.86,
      },
      {
        key: 'morpho', kind: 'butterfly', swallowtail: false, scale: 0.96,
        innerHex: '#0284c7', midHex: '#38bdf8', outerHex: '#67e8f9', borderHex: '#0f172a',
        veinRgba: 'rgba(12, 34, 68, 0.62)', dotRgba: 'rgba(224, 242, 254, 0.88)',
        eyespots: false, bodyHex: '#1e293b', emissiveHex: '#0369a1', maxOp: 0.88,
      },
      {
        key: 'luna', kind: 'butterfly', swallowtail: true, scale: 1.00,
        innerHex: '#bbf7d0', midHex: '#86efac', outerHex: '#6ee7b7', borderHex: '#a7f3d0',
        veinRgba: 'rgba(220, 252, 231, 0.62)', dotRgba: 'rgba(254, 249, 195, 0.85)',
        eyespots: true, eyeOuter: '#fde047', eyeInner: '#7c2d12',
        bodyHex: '#ecfdf5', emissiveHex: '#15803d', maxOp: 0.84,
      },
      {
        key: 'roseGlasswing', kind: 'butterfly', swallowtail: false, scale: 0.86,
        innerHex: '#fda4af', midHex: '#fbcfe8', outerHex: '#fde68a', borderHex: '#9f1239',
        veinRgba: 'rgba(255, 241, 242, 0.74)', dotRgba: 'rgba(255, 251, 235, 0.85)',
        eyespots: false, bodyHex: '#4c1d3d', emissiveHex: '#9d174d', maxOp: 0.72,
      },
      {
        key: 'gildedSwallowtail', kind: 'butterfly', swallowtail: true, scale: 0.96,
        innerHex: '#fef08a', midHex: '#facc15', outerHex: '#fde047', borderHex: '#1c1917',
        veinRgba: 'rgba(28, 25, 23, 0.80)', dotRgba: 'rgba(254, 240, 138, 0.92)',
        eyespots: true, eyeOuter: '#38bdf8', eyeInner: '#e11d48',
        bodyHex: '#292524', emissiveHex: '#854d0e', maxOp: 0.86,
      },
      {
        key: 'twilightPeacock', kind: 'butterfly', swallowtail: false, scale: 0.94,
        innerHex: '#7e22ce', midHex: '#a855f7', outerHex: '#c084fc', borderHex: '#1e1b4b',
        veinRgba: 'rgba(30, 27, 75, 0.72)', dotRgba: 'rgba(243, 232, 255, 0.84)',
        eyespots: true, eyeOuter: '#22d3ee', eyeInner: '#fef08a',
        bodyHex: '#1e1b4b', emissiveHex: '#581c87', maxOp: 0.86,
      },
    ];

    // 4 Sculpted Iridescent Jewel Dragonfly Species
    const dragonflySpecs = [
      {
        key: 'sapphireDarner', kind: 'dragonfly', scale: 0.96,
        bodyHex: '#0284c7', tailAccentHex: '#38bdf8', emissiveHex: '#0369a1',
        wingBaseRgba: 'rgba(186, 230, 253, 0.44)', wingMidRgba: 'rgba(224, 242, 254, 0.34)',
        wingTipRgba: 'rgba(125, 211, 252, 0.46)', laceRgba: 'rgba(240, 249, 255, 0.72)',
        stigmaRgba: 'rgba(12, 74, 110, 0.78)', maxOp: 0.82,
      },
      {
        key: 'emeraldHawker', kind: 'dragonfly', scale: 0.94,
        bodyHex: '#059669', tailAccentHex: '#34d399', emissiveHex: '#047857',
        wingBaseRgba: 'rgba(209, 250, 229, 0.42)', wingMidRgba: 'rgba(254, 249, 195, 0.32)',
        wingTipRgba: 'rgba(110, 231, 183, 0.44)', laceRgba: 'rgba(254, 243, 199, 0.74)',
        stigmaRgba: 'rgba(6, 78, 59, 0.78)', maxOp: 0.80,
      },
      {
        key: 'rubySkimmer', kind: 'dragonfly', scale: 0.90,
        bodyHex: '#e11d48', tailAccentHex: '#fb7185', emissiveHex: '#9f1239',
        wingBaseRgba: 'rgba(254, 205, 211, 0.42)', wingMidRgba: 'rgba(254, 243, 199, 0.32)',
        wingTipRgba: 'rgba(253, 164, 175, 0.44)', laceRgba: 'rgba(255, 241, 242, 0.72)',
        stigmaRgba: 'rgba(136, 19, 55, 0.78)', maxOp: 0.80,
      },
      {
        key: 'amethystGlider', kind: 'dragonfly', scale: 0.95,
        bodyHex: '#9333ea', tailAccentHex: '#d8b4fe', emissiveHex: '#6b21a8',
        wingBaseRgba: 'rgba(243, 232, 255, 0.44)', wingMidRgba: 'rgba(224, 231, 255, 0.34)',
        wingTipRgba: 'rgba(216, 180, 254, 0.48)', laceRgba: 'rgba(250, 245, 255, 0.75)',
        stigmaRgba: 'rgba(76, 29, 149, 0.78)', maxOp: 0.82,
      },
    ];

    const allSpecs = [...butterflySpecs, ...dragonflySpecs];
    this.meadowWingItems = [];
    this.meadowTargetActive = 7; // 4 butterflies + 3 dragonflies gliding together
    this._meadowSpawnSeq = 0;

    for (let i = 0; i < allSpecs.length; i++) {
      const spec = allSpecs[i];
      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      const bodyTilt = new THREE.Group();
      root.add(bodyTilt);

      const mats = [];
      let wingPivots = null;

      if (spec.kind === 'butterfly') {
        const wingTex = createButterflyWingTexture(spec);
        const wingMat = new THREE.MeshPhysicalMaterial({
          map: wingTex,
          color: 0xffffff,
          emissive: new THREE.Color(spec.emissiveHex),
          emissiveIntensity: 0.42,
          roughness: 0.34,
          metalness: 0.14,
          clearcoat: 0.55,
          iridescence: 0.65,
          iridescenceIOR: 1.35,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        const bodyMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(spec.bodyHex),
          emissive: new THREE.Color(spec.emissiveHex),
          emissiveIntensity: 0.25,
          roughness: 0.55,
          metalness: 0.18,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        mats.push({ mat: wingMat, maxOp: spec.maxOp });
        mats.push({ mat: bodyMat, maxOp: 0.92 });

        const thorax = new THREE.Mesh(bfThoraxGeo, bodyMat);
        thorax.position.set(0.04, 0, 0);
        const abdomen = new THREE.Mesh(bfAbdomenGeo, bodyMat);
        abdomen.position.set(-0.24, -0.02, 0);
        abdomen.rotation.z = -0.10;
        const head = new THREE.Mesh(headSphereGeo, bodyMat);
        head.position.set(0.21, 0.01, 0);
        const antR = new THREE.Mesh(antennaGeoR, bodyMat);
        const antL = new THREE.Mesh(antennaGeoL, bodyMat);
        bodyTilt.add(thorax, abdomen, head, antR, antL);

        const wGeo = spec.swallowtail ? swallowWingGeo : stdWingGeo;
        const rightPivot = new THREE.Group();
        rightPivot.position.set(0.02, 0.01, 0.03);
        rightPivot.add(new THREE.Mesh(wGeo, wingMat));

        const leftPivot = new THREE.Group();
        leftPivot.position.set(0.02, 0.01, -0.03);
        const leftMesh = new THREE.Mesh(wGeo, wingMat);
        leftMesh.scale.z = -1; // mirror cleanly across Z axis
        leftPivot.add(leftMesh);

        bodyTilt.add(rightPivot, leftPivot);
        wingPivots = { rightFore: rightPivot, leftFore: leftPivot };
      } else {
        // Iridescent Jewel Dragonfly: metallic thorax, compound eyes, 7-segment slender needle tail, 4 gossamer wings
        const wingTex = createDragonflyWingTexture(spec);
        const wingMat = new THREE.MeshPhysicalMaterial({
          map: wingTex,
          color: 0xffffff,
          emissive: new THREE.Color(spec.tailAccentHex),
          emissiveIntensity: 0.36,
          roughness: 0.16,
          metalness: 0.22,
          clearcoat: 0.90,
          iridescence: 0.95,
          iridescenceIOR: 1.42,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        const bodyMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(spec.bodyHex),
          emissive: new THREE.Color(spec.emissiveHex),
          emissiveIntensity: 0.44,
          roughness: 0.22,
          metalness: 0.78,
          clearcoat: 0.85,
          iridescence: 0.75,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        const accentMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(spec.tailAccentHex),
          emissive: new THREE.Color(spec.emissiveHex),
          emissiveIntensity: 0.52,
          roughness: 0.24,
          metalness: 0.68,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        mats.push({ mat: wingMat, maxOp: spec.maxOp });
        mats.push({ mat: bodyMat, maxOp: 0.94 });
        mats.push({ mat: accentMat, maxOp: 0.92 });

        const thorax = new THREE.Mesh(dfThoraxGeo, bodyMat);
        thorax.position.set(0.08, 0.01, 0);
        const eyeR = new THREE.Mesh(dfEyeGeo, accentMat);
        eyeR.position.set(0.24, 0.02, 0.045);
        const eyeL = new THREE.Mesh(dfEyeGeo, accentMat);
        eyeL.position.set(0.24, 0.02, -0.045);
        bodyTilt.add(thorax, eyeR, eyeL);

        // 7-segment slender metallic needle-tail with delicate downward curve
        for (let seg = 0; seg < 7; seg++) {
          const segMesh = new THREE.Mesh(dfTailSegGeo, seg % 2 === 0 ? bodyMat : accentMat);
          const taper = 1.0 - seg * 0.07;
          segMesh.scale.set(1.0, taper, taper);
          segMesh.position.set(-0.08 - seg * 0.145, -seg * seg * 0.004, 0);
          segMesh.rotation.z = -seg * 0.022;
          bodyTilt.add(segMesh);
        }

        const rightFore = new THREE.Group();
        rightFore.position.set(0.11, 0.04, 0.04);
        rightFore.add(new THREE.Mesh(dfForeGeo, wingMat));

        const leftFore = new THREE.Group();
        leftFore.position.set(0.11, 0.04, -0.04);
        const lfMesh = new THREE.Mesh(dfForeGeo, wingMat);
        lfMesh.scale.z = -1;
        leftFore.add(lfMesh);

        const rightHind = new THREE.Group();
        rightHind.position.set(0.01, 0.03, 0.04);
        rightHind.add(new THREE.Mesh(dfHindGeo, wingMat));

        const leftHind = new THREE.Group();
        leftHind.position.set(0.01, 0.03, -0.04);
        const lhMesh = new THREE.Mesh(dfHindGeo, wingMat);
        lhMesh.scale.z = -1;
        leftHind.add(lhMesh);

        bodyTilt.add(rightFore, leftFore, rightHind, leftHind);
        wingPivots = { rightFore, leftFore, rightHind, leftHind };
      }

      root.scale.setScalar(spec.scale);
      root.visible = false;
      this.meadowWingsGroup.add(root);

      const isBf = spec.kind === 'butterfly';
      this.meadowWingItems.push({
        id: i,
        key: spec.key,
        kind: spec.kind,
        root,
        bodyTilt,
        wingPivots,
        mats,
        baseEmissive: new THREE.Color(spec.emissiveHex),
        x: 0,
        y: 0,
        z: (Math.random() - 0.5) * 2.2,
        vx: 0.35,
        vy: 0.12,
        curYaw: 0,
        curPitch: 0,
        curBank: 0,
        speed: isBf ? (0.34 + Math.random() * 0.16) : (0.50 + Math.random() * 0.24),
        radius: isBf ? 1.15 : 1.25,
        wanderFreq: isBf ? (0.24 + Math.random() * 0.14) : (0.18 + Math.random() * 0.12),
        flapRate: isBf ? (1.45 + Math.random() * 0.55) : (7.5 + Math.random() * 2.5),
        glidePeriod: isBf ? (6.5 + Math.random() * 4.0) : (5.5 + Math.random() * 3.5),
        phase: Math.random() * Math.PI * 2,
        edgeFade: 1.0,
        state: 'dormant',
        age: 0,
        fadeInDur: 3.4,
        holdDur: 20.0 + Math.random() * 11.0,
        fadeOutDur: 3.8,
        presence: 0.0,
        lastHiddenSeq: -100 + i,
      });
    }

    for (let s = 0; s < this.meadowTargetActive; s++) {
      this._spawnNextMeadowWing(true, s);
    }

    this.meadowWingsGroup.visible = false;
    this.scene.add(this.meadowWingsGroup);
  }

  _spawnNextMeadowWing(isInitial = false, initialSlot = 0) {
    const active = this.meadowWingItems.filter((it) => it.state === 'active');
    const dormant = this.meadowWingItems.filter((it) => it.state === 'dormant');
    if (dormant.length === 0) return;

    // Maintain balanced aerial mix: 4 Butterflies + 3 Dragonflies on screen
    const bfActive = active.filter((it) => it.kind === 'butterfly').length;
    const dfActive = active.filter((it) => it.kind === 'dragonfly').length;
    let candidates = dormant;
    if (bfActive < 4 && dfActive >= 3) {
      candidates = dormant.filter((it) => it.kind === 'butterfly');
    } else if (dfActive < 3 && bfActive >= 4) {
      candidates = dormant.filter((it) => it.kind === 'dragonfly');
    }
    if (candidates.length === 0) candidates = dormant;

    candidates.sort((a, b) => a.lastHiddenSeq - b.lastHiddenSeq);
    const pickSpan = Math.min(3, candidates.length);
    const chosen = candidates[Math.floor(Math.random() * pickSpan)];

    let sx = (Math.random() - 0.5) * 13.0;
    let sy = (Math.random() - 0.5) * 6.0;
    for (let attempt = 0; attempt < 28; attempt++) {
      let ok = true;
      for (let j = 0; j < active.length; j++) {
        if (Math.hypot(sx - active[j].x, sy - active[j].y) < 3.0) {
          ok = false;
          break;
        }
      }
      if (ok) break;
      sx = (Math.random() - 0.5) * 13.4;
      sy = (Math.random() - 0.5) * 6.2;
    }

    const dirAng = Math.random() * Math.PI * 2;
    const isBf = chosen.kind === 'butterfly';
    const speed = isBf ? (0.34 + Math.random() * 0.16) : (0.50 + Math.random() * 0.24);
    chosen.x = sx;
    chosen.y = sy;
    chosen.z = (Math.random() - 0.5) * 2.2;
    chosen.vx = Math.cos(dirAng) * speed;
    chosen.vy = Math.sin(dirAng) * speed;
    chosen.curYaw = chosen.vx >= 0 ? 0.0 : Math.PI;
    chosen.curPitch = 0.0;
    chosen.curBank = 0.0;
    chosen.speed = speed;
    chosen.state = 'active';
    chosen.holdDur = 19.0 + Math.random() * 12.0;
    chosen.age = isInitial ? (initialSlot * 3.1 + Math.random() * 1.8) : 0.0;
    chosen.presence = isInitial ? THREE.MathUtils.smoothstep(chosen.age, 0.0, chosen.fadeInDur) : 0.0;
    chosen.edgeFade = 1.0;
  }

  // 3D WORLD 27: "Sunflowers" — Classic Warm Sunlit-Gold 3D Sunflowers + Visiting Jewel Hummingbirds
  // 5 grounded botanical sunflowers with Fibonacci 137.5° golden-angle seed discs, double backlit golden
  // petal crowns, veined heart-shaped leaves, and 3 jewel-throated hummingbirds that dart between blooms,
  // hover poised in front of seed heads to sip nectar (nudging the flower to nod softly), and arc through the sky.
  _initSunflowers() {
    this.sunflowersGroup = new THREE.Group();

    const normalizeShapeUVs = (geo) => {
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      const spanX = Math.max(bb.max.x - bb.min.x, 0.001);
      const spanY = Math.max(bb.max.y - bb.min.y, 0.001);
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(
          i,
          THREE.MathUtils.clamp((pos.getX(i) - bb.min.x) / spanX, 0.0, 1.0),
          THREE.MathUtils.clamp((pos.getY(i) - bb.min.y) / spanY, 0.0, 1.0)
        );
      }
      uv.needsUpdate = true;
      return geo;
    };

    // 1. Procedural 256x256 Classic Sunlit-Gold Translucent Sunflower Petal CanvasTexture
    const createPetalTexture = (warmShift = 0) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);

      // Base (bottom of canvas, v=0) rich saffron-amber -> mid luminous sunflower gold -> tip sunlit lemon-cream
      const grad = ctx.createLinearGradient(0, size, 0, 0);
      grad.addColorStop(0.0, warmShift > 0 ? '#c2410c' : '#d97706');
      grad.addColorStop(0.22, warmShift > 0 ? '#ea580c' : '#f59e0b');
      grad.addColorStop(0.58, '#facc15');
      grad.addColorStop(0.88, '#fde047');
      grad.addColorStop(1.0, '#fef9c3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Fine longitudinal silk-petal botanical striations
      ctx.strokeStyle = 'rgba(180, 83, 9, 0.20)';
      ctx.lineWidth = 2.0;
      for (let k = 1; k < 10; k++) {
        const bx = (k / 10) * size;
        ctx.beginPath();
        ctx.moveTo(size * 0.5 + (bx - size * 0.5) * 0.35, size);
        ctx.quadraticCurveTo(bx, size * 0.5, size * 0.5 + (bx - size * 0.5) * 0.25, 0);
        ctx.stroke();
      }
      // Sunlit center highlight rib
      ctx.strokeStyle = 'rgba(255, 251, 235, 0.36)';
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.96);
      ctx.lineTo(size * 0.5, size * 0.08);
      ctx.stroke();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // 2. Procedural 256x256 Fibonacci Golden-Angle (137.508°) Seed Disc CanvasTexture
    const createSeedDiscTexture = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const cx = size * 0.5;
      const cy = size * 0.5;

      // Deep velvety espresso center -> roasted sienna -> golden-ochre pollen rim
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.5);
      grad.addColorStop(0.0, '#1c1008');
      grad.addColorStop(0.42, '#3b1e0e');
      grad.addColorStop(0.74, '#5c2e12');
      grad.addColorStop(0.90, '#b45309');
      grad.addColorStop(1.0, '#f59e0b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Authentic Fibonacci phyllotaxis spirals (260 seeds at 137.508° golden angle)
      const goldenAngle = Math.PI * (3.0 - Math.sqrt(5.0));
      const count = 260;
      for (let i = 0; i < count; i++) {
        const f = i / count;
        const r = Math.sqrt(f) * (size * 0.45);
        const ang = i * goldenAngle;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        const seedR = 1.6 + Math.sqrt(f) * 3.1;

        if (f > 0.72) {
          // Outer golden-pollen open floret ring
          ctx.fillStyle = f > 0.86 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(245, 158, 11, 0.78)';
        } else {
          // Deep espresso & amber-highlighted seed achenes
          ctx.fillStyle = i % 3 === 0 ? 'rgba(120, 62, 24, 0.82)' : 'rgba(24, 13, 6, 0.90)';
        }
        ctx.beginPath();
        ctx.arc(px, py, seedR, 0, Math.PI * 2);
        ctx.fill();

        if (f > 0.25 && f <= 0.76) {
          ctx.fillStyle = 'rgba(217, 119, 6, 0.34)';
          ctx.beginPath();
          ctx.arc(px - seedR * 0.25, py - seedR * 0.25, seedR * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // 3. Procedural 256x256 Heart-Shaped Sunflower Leaf CanvasTexture
    const createLeafTexture = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      const grad = ctx.createLinearGradient(0, size, 0, 0);
      grad.addColorStop(0.0, '#1e4620');
      grad.addColorStop(0.55, '#2f6b2f');
      grad.addColorStop(1.0, '#4d8b3b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Luminous central midrib & branching lateral veins
      ctx.strokeStyle = 'rgba(187, 247, 208, 0.34)';
      ctx.lineCap = 'round';
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size);
      ctx.lineTo(size * 0.5, size * 0.08);
      ctx.stroke();

      ctx.lineWidth = 2.4;
      for (let v = 1; v <= 6; v++) {
        const y0 = size * (0.90 - v * 0.12);
        const span = size * (0.42 - v * 0.045);
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(size * 0.5, y0);
          ctx.quadraticCurveTo(size * 0.5 + side * span * 0.55, y0 - 14, size * 0.5 + side * span, y0 - 34);
          ctx.stroke();
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // 4. Procedural 256x256 Hummingbird Motion-Blur Gossamer Wing CanvasTexture
    const createHummingbirdWingTexture = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);

      // Soft backlit feathered blur gradient (stronger along leading edge, gossamer-sheer at trailing edge)
      const grad = ctx.createLinearGradient(size * 0.9, size * 0.5, size * 0.05, size * 0.5);
      grad.addColorStop(0.0, 'rgba(226, 232, 240, 0.78)');
      grad.addColorStop(0.35, 'rgba(203, 213, 225, 0.54)');
      grad.addColorStop(0.75, 'rgba(224, 242, 254, 0.28)');
      grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.08)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Swept translucent primary feather streaks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 2.4;
      for (let f = 0; f < 11; f++) {
        const u = f / 10;
        ctx.beginPath();
        ctx.moveTo(size * (0.46 + u * 0.16), size);
        ctx.quadraticCurveTo(size * (0.14 + u * 0.76), size * 0.45, size * (0.18 + u * 0.74), 8);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Sculpted cupped lanceolate Sunflower Petal geometry (base at y=0, tip at y=1.0)
    const buildPetalGeo = () => {
      const sh = new THREE.Shape();
      sh.moveTo(0.0, 0.0);
      sh.bezierCurveTo(0.16, 0.18, 0.21, 0.62, 0.0, 1.02);
      sh.bezierCurveTo(-0.21, 0.62, -0.16, 0.18, 0.0, 0.0);
      sh.closePath();

      const geo = new THREE.ShapeGeometry(sh, 10);
      normalizeShapeUVs(geo);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const ny = THREE.MathUtils.clamp(y / 1.02, 0.0, 1.0);
        // Gentle botanical forward-then-reflex curve + subtle lengthwise V-cup
        const archZ = Math.sin(ny * Math.PI) * 0.11 - ny * ny * 0.08 + Math.abs(x) * 0.14;
        pos.setZ(i, archZ);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    };

    // Sculpted broad heart-shaped Sunflower Leaf geometry (petiole base at y=0, tip at y=1.25)
    const buildLeafGeo = () => {
      const sh = new THREE.Shape();
      sh.moveTo(0.0, 0.0);
      sh.bezierCurveTo(0.46, -0.06, 0.68, 0.42, 0.42, 0.88);
      sh.quadraticCurveTo(0.22, 1.12, 0.0, 1.32);
      sh.quadraticCurveTo(-0.22, 1.12, -0.42, 0.88);
      sh.bezierCurveTo(-0.68, 0.42, -0.46, -0.06, 0.0, 0.0);
      sh.closePath();

      const geo = new THREE.ShapeGeometry(sh, 14);
      normalizeShapeUVs(geo);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const ny = THREE.MathUtils.clamp(y / 1.32, 0.0, 1.0);
        // Graceful botanical droop & midrib trough
        const droopZ = -ny * ny * 0.28 + Math.abs(x) * 0.16;
        pos.setZ(i, droopZ);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    };

    // Scythe-shaped Hummingbird Wing geometry in XZ plane (extends along +Z via +PI/2 rotation!)
    const buildHumWingGeo = () => {
      const sh = new THREE.Shape();
      sh.moveTo(0.04, 0.0);
      sh.bezierCurveTo(0.14, 0.16, 0.12, 0.54, -0.08, 0.72);
      sh.bezierCurveTo(-0.20, 0.56, -0.18, 0.22, -0.06, 0.0);
      sh.closePath();
      const geo = new THREE.ShapeGeometry(sh, 12);
      normalizeShapeUVs(geo);
      geo.rotateX(Math.PI * 0.5);
      geo.computeVertexNormals();
      return geo;
    };

    const petalTexGold = createPetalTexture(0);
    const petalTexWarm = createPetalTexture(1);
    const seedDiscTex = createSeedDiscTexture();
    const leafTex = createLeafTexture();
    const humWingTex = createHummingbirdWingTexture();

    const petalGeo = buildPetalGeo();
    const leafGeo = buildLeafGeo();
    const humWingGeo = buildHumWingGeo();
    const sepalGeo = new THREE.ConeGeometry(0.11, 0.40, 5);
    sepalGeo.translate(0, 0.20, 0);
    const pollenBeadGeo = new THREE.SphereGeometry(0.022, 6, 5);

    // Shared Classic Botanical Materials (warm classic colors with backlit translucent elegance)
    this.sfMaterials = [];
    const registerSfMat = (mat, maxOp) => {
      this.sfMaterials.push({ mat, maxOp });
      return mat;
    };

    const petalMatOuter = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: petalTexGold,
      color: 0xffffff,
      emissive: new THREE.Color('#b45309'),
      emissiveIntensity: 0.42,
      roughness: 0.36,
      metalness: 0.04,
      clearcoat: 0.28,
      sheen: 0.45,
      sheenColor: new THREE.Color('#fef08a'),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.90);

    const petalMatInner = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: petalTexWarm,
      color: 0xffffff,
      emissive: new THREE.Color('#c2410c'),
      emissiveIntensity: 0.38,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.25,
      sheen: 0.42,
      sheenColor: new THREE.Color('#fde047'),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.92);

    const discMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: seedDiscTex,
      color: 0xffffff,
      emissive: new THREE.Color('#451a03'),
      emissiveIntensity: 0.32,
      roughness: 0.78,
      metalness: 0.06,
      sheen: 0.22,
      sheenColor: new THREE.Color('#d97706'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.96);

    const pollenMat = registerSfMat(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fde047'),
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.72,
      roughness: 0.32,
      metalness: 0.08,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.90);

    const stalkMat = registerSfMat(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3a7338'),
      emissive: new THREE.Color('#143518'),
      emissiveIntensity: 0.30,
      roughness: 0.65,
      metalness: 0.04,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.92);

    const leafMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: leafTex,
      color: 0xffffff,
      emissive: new THREE.Color('#163f1e'),
      emissiveIntensity: 0.34,
      roughness: 0.52,
      metalness: 0.04,
      sheen: 0.32,
      sheenColor: new THREE.Color('#86efac'),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.86);

    // 5 Grounded Classic Sunflowers (widely spaced across the full meadow with zero overlap, clear of top-right HUD)
    const flowerSpecs = [
      { baseX: -10.4, baseY: -6.9, baseZ: -7.2, height: 7.6, leanX: -0.35, leanZ: 0.35, headR: 0.88, yaw:  0.32, pitch: -0.10, petalCup: 0.06, swayAmp: 0.050, swayFreq: 0.22, phase: 3.1 },
      { baseX:  -6.2, baseY: -6.9, baseZ: -6.0, height: 9.4, leanX:  0.28, leanZ: 0.48, headR: 1.06, yaw:  0.18, pitch: -0.09, petalCup: 0.0,  swayAmp: 0.046, swayFreq: 0.24, phase: 0.0 },
      { baseX:  -2.0, baseY: -7.2, baseZ: -7.6, height: 6.5, leanX: -0.18, leanZ: 0.38, headR: 0.72, yaw:  0.08, pitch: -0.14, petalCup: 0.28, swayAmp: 0.038, swayFreq: 0.33, phase: 2.3 }, // Young opening bud in its own clear pocket!
      { baseX:   2.3, baseY: -7.0, baseZ: -5.8, height: 8.4, leanX:  0.22, leanZ: 0.52, headR: 0.98, yaw: -0.16, pitch: -0.07, petalCup: 0.0,  swayAmp: 0.042, swayFreq: 0.28, phase: 1.6 },
      { baseX:   6.5, baseY: -7.2, baseZ: -7.0, height: 6.9, leanX: -0.25, leanZ: 0.42, headR: 0.85, yaw: -0.28, pitch: -0.09, petalCup: 0.04, swayAmp: 0.044, swayFreq: 0.26, phase: 4.5 },
    ];

    this.sunflowerPlants = [];
    const goldenAngle = Math.PI * (3.0 - Math.sqrt(5.0));

    for (let i = 0; i < flowerSpecs.length; i++) {
      const sp = flowerSpecs[i];
      const swayPivot = new THREE.Group();
      swayPivot.position.set(sp.baseX, sp.baseY, sp.baseZ);

      // Curved botanical stalk from (0,0,0) up to bloom attachment point
      const stalkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(sp.leanX * 0.28, sp.height * 0.36, sp.leanZ * 0.25),
        new THREE.Vector3(sp.leanX * 0.72, sp.height * 0.74, sp.leanZ * 0.62),
        new THREE.Vector3(sp.leanX, sp.height, sp.leanZ),
      ]);
      const stalkMesh = new THREE.Mesh(
        new THREE.TubeGeometry(stalkCurve, 22, 0.095 * sp.headR, 8, false),
        stalkMat
      );
      swayPivot.add(stalkMesh);

      // 3 Broad heart-shaped veined sunflower leaves stepping alternately up the stalk
      const leafSteps = [0.28, 0.50, 0.72];
      for (let lf = 0; lf < leafSteps.length; lf++) {
        const u = leafSteps[lf];
        const pt = stalkCurve.getPoint(u);
        const side = (lf + i) % 2 === 0 ? 1 : -1;
        const leafHolder = new THREE.Group();
        leafHolder.position.copy(pt);
        const leafMesh = new THREE.Mesh(leafGeo, leafMat);
        const lfScale = (1.15 - u * 0.36) * sp.headR;
        leafMesh.scale.setScalar(lfScale);
        leafHolder.rotation.set(0.32 + lf * 0.08, side * 0.45, -side * (1.02 - lf * 0.12));
        leafHolder.add(leafMesh);
        swayPivot.add(leafHolder);
      }

      // Bloom Head Assembly (mounted on a gentle nodPivot so visiting hummingbirds make the flower nod!)
      const nodPivot = new THREE.Group();
      const topPt = stalkCurve.getPoint(1.0);
      nodPivot.position.copy(topPt);
      nodPivot.rotation.set(sp.pitch, sp.yaw, 0);

      // Back green sepal calyx crown
      const sepalCount = 12;
      for (let s = 0; s < sepalCount; s++) {
        const ang = (s / sepalCount) * Math.PI * 2;
        const sep = new THREE.Mesh(sepalGeo, stalkMat);
        sep.position.set(Math.cos(ang) * sp.headR * 0.42, Math.sin(ang) * sp.headR * 0.42, -0.09);
        sep.rotation.z = ang - Math.PI * 0.5;
        sep.rotation.x = 0.25;
        sep.scale.setScalar(sp.headR * 0.85);
        nodPivot.add(sep);
      }

      // Receptacle cushion dome with Fibonacci seed-spiral texture
      const discR = sp.headR * 0.54;
      const discGeo = new THREE.SphereGeometry(discR, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56);
      discGeo.rotateX(Math.PI * 0.5);
      discGeo.scale(1.0, 1.0, 0.34);
      // Planar radial UVs on front face so Fibonacci spiral maps cleanly center-out
      const dPos = discGeo.attributes.position;
      const dUv = discGeo.attributes.uv;
      for (let v = 0; v < dPos.count; v++) {
        dUv.setXY(
          v,
          THREE.MathUtils.clamp(0.5 + dPos.getX(v) / (discR * 2.02), 0.01, 0.99),
          THREE.MathUtils.clamp(0.5 + dPos.getY(v) / (discR * 2.02), 0.01, 0.99)
        );
      }
      dUv.needsUpdate = true;
      const discMesh = new THREE.Mesh(discGeo, discMat);
      discMesh.position.z = 0.02;
      nodPivot.add(discMesh);

      // 3D Fibonacci golden-angle pollen floret beads ringing the outer perimeter of the seed disc
      const beadCount = 42;
      const pollenInst = new THREE.InstancedMesh(pollenBeadGeo, pollenMat, beadCount);
      pollenInst.frustumCulled = false;
      const pDummy = new THREE.Object3D();
      for (let b = 0; b < beadCount; b++) {
        const frac = 0.56 + (b / beadCount) * 0.42;
        const rad = Math.sqrt(frac) * discR * 0.96;
        const ang = b * goldenAngle;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        const zDome = Math.sqrt(Math.max(0.0, 1.0 - Math.min(0.98, (rad / discR) * (rad / discR)))) * discR * 0.34;
        pDummy.position.set(px, py, 0.035 + zDome);
        pDummy.scale.setScalar((0.78 + 0.45 * (b % 3) * 0.5) * sp.headR);
        pDummy.updateMatrix();
        pollenInst.setMatrixAt(b, pDummy.matrix);
      }
      pollenInst.instanceMatrix.needsUpdate = true;
      nodPivot.add(pollenInst);

      // Double staggered crown of translucent sunlit golden petals (outer 18 + inner 16 = 34 petals)
      const outerCount = 18;
      const innerCount = 16;
      const outerPetalInst = new THREE.InstancedMesh(petalGeo, petalMatOuter, outerCount);
      const innerPetalInst = new THREE.InstancedMesh(petalGeo, petalMatInner, innerCount);
      outerPetalInst.frustumCulled = false;
      innerPetalInst.frustumCulled = false;

      for (let p = 0; p < outerCount; p++) {
        const ang = (p / outerCount) * Math.PI * 2 + Math.sin(p * 3.1 + i) * 0.04;
        pDummy.position.set(Math.cos(ang) * discR * 0.86, Math.sin(ang) * discR * 0.86, -0.02);
        pDummy.rotation.set(0, 0, ang - Math.PI * 0.5);
        pDummy.rotateX(sp.petalCup * 0.65 - 0.14 + Math.sin(p * 2.3 + i) * 0.07);
        const pLen = sp.headR * (0.76 + Math.sin(p * 4.7 + i) * 0.06);
        const pWid = sp.headR * 0.78;
        pDummy.scale.set(pWid, pLen, sp.headR * 0.75);
        pDummy.updateMatrix();
        outerPetalInst.setMatrixAt(p, pDummy.matrix);
      }
      outerPetalInst.instanceMatrix.needsUpdate = true;

      for (let p = 0; p < innerCount; p++) {
        const ang = ((p + 0.5) / innerCount) * Math.PI * 2 + Math.cos(p * 2.7 + i) * 0.05;
        pDummy.position.set(Math.cos(ang) * discR * 0.82, Math.sin(ang) * discR * 0.82, 0.03);
        pDummy.rotation.set(0, 0, ang - Math.PI * 0.5);
        pDummy.rotateX(sp.petalCup * 0.95 + 0.14 + Math.cos(p * 3.1 + i) * 0.08);
        const pLen = sp.headR * (0.64 + Math.cos(p * 5.3 + i) * 0.05);
        const pWid = sp.headR * 0.70;
        pDummy.scale.set(pWid, pLen, sp.headR * 0.70);
        pDummy.updateMatrix();
        innerPetalInst.setMatrixAt(p, pDummy.matrix);
      }
      innerPetalInst.instanceMatrix.needsUpdate = true;

      nodPivot.add(outerPetalInst, innerPetalInst);
      swayPivot.add(nodPivot);
      this.sunflowersGroup.add(swayPivot);

      this.sunflowerPlants.push({
        id: i,
        spec: sp,
        swayPivot,
        nodPivot,
        headLocal: topPt.clone(),
        worldHead: new THREE.Vector3(sp.baseX + topPt.x, sp.baseY + topPt.y, sp.baseZ + topPt.z),
        nodCurrent: 0.0,
        nodTarget: 0.0,
        visitorId: -1,
        beeVisitorId: -1,
      });
    }

    // ---- 3 JEWEL-THROATED 3D HUMMINGBIRDS LIVING IN THE SUNFLOWER GROVE ----
    const humBodyGeo = new THREE.CapsuleGeometry(0.11, 0.28, 8, 12);
    humBodyGeo.rotateZ(Math.PI * 0.5);
    const humHeadGeo = new THREE.SphereGeometry(0.095, 12, 10);
    const humGorgetGeo = new THREE.SphereGeometry(0.086, 10, 8);
    humGorgetGeo.scale(1.05, 0.95, 0.92);
    const humEyeGeo = new THREE.SphereGeometry(0.020, 6, 6);
    const beakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.28, 0.06, 0),
      new THREE.Vector3(0.46, 0.055, 0),
      new THREE.Vector3(0.64, 0.032, 0),
    ]);
    const humBeakGeo = new THREE.TubeGeometry(beakCurve, 10, 0.013, 6, false);
    const tailBladeGeo = new THREE.ConeGeometry(0.052, 0.34, 5);
    tailBladeGeo.rotateZ(Math.PI * 0.5);
    tailBladeGeo.scale(1.0, 0.25, 1.0);

    const humWingMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: humWingTex,
      color: new THREE.Color('#f1f5f9'),
      emissive: new THREE.Color('#94a3b8'),
      emissiveIntensity: 0.32,
      roughness: 0.22,
      metalness: 0.16,
      iridescence: 0.85,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.64);

    const beakMat = registerSfMat(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#18181b'),
      roughness: 0.30,
      metalness: 0.45,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.94);

    const humSpecies = [
      { key: 'rubyThroat',    backHex: '#10b981', gorgetHex: '#e11d48', gorgetEm: '#9f1239', bellyHex: '#ecfdf5', tailHex: '#065f46', scale: 0.96, startFlower: 1 },
      { key: 'sapphireJewel', backHex: '#0d9488', gorgetHex: '#2563eb', gorgetEm: '#1d4ed8', bellyHex: '#e0f2fe', tailHex: '#1e3a8a', scale: 0.92, startFlower: 3 },
      { key: 'annasRose',     backHex: '#65a30d', gorgetHex: '#db2777', gorgetEm: '#9d174d', bellyHex: '#fef3c7', tailHex: '#3f6212', scale: 0.90, startFlower: 0 },
    ];

    this.hummingbirds = [];
    for (let h = 0; h < humSpecies.length; h++) {
      const hs = humSpecies[h];
      const backMat = registerSfMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(hs.backHex),
        emissive: new THREE.Color(hs.tailHex),
        emissiveIntensity: 0.42,
        roughness: 0.24,
        metalness: 0.72,
        clearcoat: 0.85,
        iridescence: 0.95,
        iridescenceIOR: 1.45,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }), 0.95);

      const gorgetMat = registerSfMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(hs.gorgetHex),
        emissive: new THREE.Color(hs.gorgetEm),
        emissiveIntensity: 0.76,
        roughness: 0.16,
        metalness: 0.86,
        clearcoat: 1.0,
        iridescence: 1.0,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }), 0.96);

      const bellyMat = registerSfMat(new THREE.MeshStandardMaterial({
        color: new THREE.Color(hs.bellyHex),
        emissive: new THREE.Color(hs.backHex),
        emissiveIntensity: 0.18,
        roughness: 0.55,
        metalness: 0.15,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }), 0.90);

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      const bodyGroup = new THREE.Group();
      root.add(bodyGroup);

      const torso = new THREE.Mesh(humBodyGeo, backMat);
      torso.scale.set(1.0, 0.92, 0.88);
      const belly = new THREE.Mesh(humBodyGeo, bellyMat);
      belly.position.set(0.01, -0.042, 0);
      belly.scale.set(0.84, 0.68, 0.76);
      const head = new THREE.Mesh(humHeadGeo, backMat);
      head.position.set(0.22, 0.065, 0);
      const gorget = new THREE.Mesh(humGorgetGeo, gorgetMat);
      gorget.position.set(0.22, 0.012, 0);
      const eyeR = new THREE.Mesh(humEyeGeo, beakMat);
      eyeR.position.set(0.27, 0.095, 0.068);
      const eyeL = new THREE.Mesh(humEyeGeo, beakMat);
      eyeL.position.set(0.27, 0.095, -0.068);
      const beak = new THREE.Mesh(humBeakGeo, beakMat);

      // Fanned 3-blade swallowtail on a tailPivot for gentle hovering balance bobs
      const tailPivot = new THREE.Group();
      tailPivot.position.set(-0.20, -0.03, 0);
      for (const [tz, ry] of [[0, 0], [0.04, 0.24], [-0.04, -0.24]]) {
        const blade = new THREE.Mesh(tailBladeGeo, backMat);
        blade.position.set(-0.15, 0, tz);
        blade.rotation.y = ry;
        tailPivot.add(blade);
      }

      // Articulated gossamer wings
      const rightWingPivot = new THREE.Group();
      rightWingPivot.position.set(0.05, 0.055, 0.075);
      rightWingPivot.add(new THREE.Mesh(humWingGeo, humWingMat));

      const leftWingPivot = new THREE.Group();
      leftWingPivot.position.set(0.05, 0.055, -0.075);
      const lwMesh = new THREE.Mesh(humWingGeo, humWingMat);
      lwMesh.scale.z = -1;
      leftWingPivot.add(lwMesh);

      bodyGroup.add(torso, belly, head, gorget, eyeR, eyeL, beak, tailPivot, rightWingPivot, leftWingPivot);
      root.scale.setScalar(hs.scale);
      this.sunflowersGroup.add(root);

      const startFl = this.sunflowerPlants[hs.startFlower];
      startFl.visitorId = h;
      const initPos = new THREE.Vector3(
        startFl.worldHead.x + (h % 2 === 0 ? 1.15 : -1.15),
        startFl.worldHead.y + 0.55,
        startFl.worldHead.z + 1.05
      );

      const initCtrl = initPos.clone().add(new THREE.Vector3(h === 2 ? -2.2 : 0.8, 1.3, 0.7));
      const initTarget = h === 2
        ? new THREE.Vector3(-4.2, 2.8, -5.8)
        : initPos.clone();

      this.hummingbirds.push({
        id: h,
        root,
        bodyGroup,
        tailPivot,
        rightWingPivot,
        leftWingPivot,
        pos: initPos.clone(),
        vel: new THREE.Vector3(0, 0, 0),
        startPos: initPos.clone(),
        ctrlPos: initCtrl,
        targetPos: initTarget,
        mode: h === 0 ? 'hoverSip' : (h === 1 ? 'transit' : 'cruise'),
        modeTime: h * 1.1,
        modeDur: h === 0 ? 5.8 : (h === 1 ? 3.8 : 5.2),
        targetFlowerIdx: hs.startFlower,
        curYaw: h % 2 === 0 ? Math.PI : 0,
        curPitch: 0.35,
        curRoll: 0,
        wingRate: 19.5 + h * 2.2,
        phase: h * 2.1,
      });
    }

    // ---- 3 SCULPTED 3D HONEY BEES FORAGING ALONGSIDE THE HUMMINGBIRDS ----
    const createBeeAbdomenTexture = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');
      // Rich sunlit honey-gold base
      const baseGrad = ctx.createLinearGradient(0, 0, 0, 128);
      baseGrad.addColorStop(0.0, '#f59e0b');
      baseGrad.addColorStop(0.35, '#fbbf24');
      baseGrad.addColorStop(0.75, '#d97706');
      baseGrad.addColorStop(1.0, '#1c1208');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, 256, 128);

      // Authentic velvety dark espresso-black honeybee abdominal bands + dark tapered tail tip
      const bands = [
        { y: 14, h: 15 },
        { y: 42, h: 17 },
        { y: 72, h: 18 },
        { y: 100, h: 28 },
      ];
      for (const b of bands) {
        const bg = ctx.createLinearGradient(0, b.y - 3, 0, b.y + b.h + 3);
        bg.addColorStop(0.0, 'rgba(32, 20, 10, 0.0)');
        bg.addColorStop(0.18, 'rgba(24, 15, 7, 0.94)');
        bg.addColorStop(0.82, 'rgba(18, 11, 5, 0.96)');
        bg.addColorStop(1.0, 'rgba(32, 20, 10, 0.0)');
        ctx.fillStyle = bg;
        ctx.fillRect(0, b.y - 3, 256, b.h + 6);
      }

      // Delicate golden fuzz striations across segments so the abdomen feels plush
      for (let i = 0; i < 220; i++) {
        const fx = (i * 53) % 256;
        const fy = (i * 29) % 102;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.34)' : 'rgba(245, 158, 11, 0.22)';
        ctx.fillRect(fx, fy, 2.2, 4.5);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    const createBeeWingTexture = () => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 128, 128);

      // Translucent pearlescent amber-tinted membrane
      const mg = ctx.createRadialGradient(54, 112, 8, 64, 58, 72);
      mg.addColorStop(0.0, 'rgba(255, 250, 232, 0.78)');
      mg.addColorStop(0.55, 'rgba(235, 246, 255, 0.44)');
      mg.addColorStop(0.85, 'rgba(254, 243, 199, 0.36)');
      mg.addColorStop(1.0, 'rgba(255, 255, 255, 0.08)');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, 128, 128);

      // Delicate amber-brown insect venation
      ctx.strokeStyle = 'rgba(180, 120, 48, 0.52)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(56, 122);
      ctx.quadraticCurveTo(82, 74, 72, 16);
      ctx.stroke();

      ctx.lineWidth = 1.25;
      ctx.strokeStyle = 'rgba(160, 110, 52, 0.40)';
      for (const [cx, cy, ex, ey] of [
        [68, 88, 36, 56],
        [72, 66, 38, 34],
        [74, 48, 52, 18],
        [66, 92, 92, 62],
        [72, 62, 94, 34],
      ]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const buildBeeWingGeo = () => {
      const sh = new THREE.Shape();
      sh.moveTo(0.02, 0.0);
      sh.bezierCurveTo(0.11, 0.08, 0.12, 0.27, 0.02, 0.38);
      sh.bezierCurveTo(-0.08, 0.35, -0.12, 0.16, -0.03, 0.0);
      sh.closePath();
      const geo = new THREE.ShapeGeometry(sh, 10);
      normalizeShapeUVs(geo);
      geo.rotateX(Math.PI * 0.5);
      geo.computeVertexNormals();
      return geo;
    };

    // Tapered honeybee abdomen (Lathe along Y rotated so +X = waist, -X = pointed stinger tip)
    const beeAbdPts = [
      new THREE.Vector2(0.004, -0.165),
      new THREE.Vector2(0.038, -0.135),
      new THREE.Vector2(0.074, -0.075),
      new THREE.Vector2(0.092, -0.005),
      new THREE.Vector2(0.084,  0.068),
      new THREE.Vector2(0.048,  0.118),
      new THREE.Vector2(0.014,  0.132),
    ];
    const beeAbdomenGeo = new THREE.LatheGeometry(beeAbdPts, 18);
    beeAbdomenGeo.rotateZ(-Math.PI * 0.5);

    const beeThoraxGeo = new THREE.SphereGeometry(0.084, 12, 10);
    beeThoraxGeo.scale(1.12, 0.98, 0.94);
    const beeHeadGeo = new THREE.SphereGeometry(0.062, 12, 10);
    beeHeadGeo.scale(0.84, 0.96, 1.04);
    const beeEyeGeo = new THREE.SphereGeometry(0.026, 8, 6);
    beeEyeGeo.scale(0.68, 1.35, 0.65);
    const beeWingGeo = buildBeeWingGeo();
    const beeLegGeo = new THREE.CylinderGeometry(0.007, 0.005, 0.10, 5);
    const beePollenSacGeo = new THREE.SphereGeometry(0.025, 8, 6);
    const beeAntCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.045, 0.028, 0.024),
      new THREE.Vector3(0.085, 0.012, 0.048),
    ]);
    const beeAntGeoR = new THREE.TubeGeometry(beeAntCurveR, 7, 0.0055, 5, false);
    const beeAntCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.045, 0.028, -0.024),
      new THREE.Vector3(0.085, 0.012, -0.048),
    ]);
    const beeAntGeoL = new THREE.TubeGeometry(beeAntCurveL, 7, 0.0055, 5, false);

    const beeAbdomenTex = createBeeAbdomenTexture();
    const beeWingTex = createBeeWingTexture();

    const beeAbdomenMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: beeAbdomenTex,
      color: 0xffffff,
      emissive: new THREE.Color('#92400e'),
      emissiveIntensity: 0.34,
      roughness: 0.62,
      metalness: 0.05,
      sheen: 0.68,
      sheenColor: new THREE.Color('#fef08a'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.96);

    const beeThoraxMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e29a1e'),
      emissive: new THREE.Color('#92400e'),
      emissiveIntensity: 0.36,
      roughness: 0.72,
      metalness: 0.04,
      sheen: 0.85,
      sheenColor: new THREE.Color('#fde68a'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.96);

    const beeChitinMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#1c140e'),
      emissive: new THREE.Color('#271a0c'),
      emissiveIntensity: 0.20,
      roughness: 0.24,
      metalness: 0.22,
      clearcoat: 0.75,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.96);

    const beeWingMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: beeWingTex,
      color: new THREE.Color('#fffbeb'),
      emissive: new THREE.Color('#fef3c7'),
      emissiveIntensity: 0.38,
      roughness: 0.18,
      metalness: 0.12,
      iridescence: 0.90,
      iridescenceIOR: 1.38,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.66);

    const beeSpecs = [
      { scale: 0.96, startFlower: 2, startMode: 'forage',   wingRate: 30.0, phase: 0.5 },
      { scale: 0.88, startFlower: 4, startMode: 'forage',   wingRate: 33.5, phase: 2.6 },
      { scale: 0.92, startFlower: 0, startMode: 'bobDrift', wingRate: 31.8, phase: 4.7 },
    ];

    this.honeyBees = [];
    for (let b = 0; b < beeSpecs.length; b++) {
      const bs = beeSpecs[b];
      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      const bodyGroup = new THREE.Group();
      root.add(bodyGroup);

      // Composite honey bee: striped abdomen + fuzzy amber thorax + dark head + eyes + antennae + pollen legs + coupled wings
      const abdomen = new THREE.Mesh(beeAbdomenGeo, beeAbdomenMat);
      abdomen.position.set(-0.145, -0.012, 0);
      abdomen.rotation.z = 0.12; // Classic gently tucked honeybee posture

      const thorax = new THREE.Mesh(beeThoraxGeo, beeThoraxMat);
      thorax.position.set(0.035, 0.010, 0);

      const head = new THREE.Mesh(beeHeadGeo, beeChitinMat);
      head.position.set(0.145, 0.002, 0);

      const eyeR = new THREE.Mesh(beeEyeGeo, beeChitinMat);
      eyeR.position.set(0.155, 0.012, 0.052);
      const eyeL = new THREE.Mesh(beeEyeGeo, beeChitinMat);
      eyeL.position.set(0.155, 0.012, -0.052);

      const antR = new THREE.Mesh(beeAntGeoR, beeChitinMat);
      antR.position.set(0.182, 0.025, 0.018);
      const antL = new THREE.Mesh(beeAntGeoL, beeChitinMat);
      antL.position.set(0.182, 0.025, -0.018);

      // Dangling hind legs with golden pollen baskets (corbiculae)
      const legR = new THREE.Mesh(beeLegGeo, beeChitinMat);
      legR.position.set(-0.025, -0.082, 0.042);
      legR.rotation.set(0.28, 0, -0.42);
      const legL = new THREE.Mesh(beeLegGeo, beeChitinMat);
      legL.position.set(-0.025, -0.082, -0.042);
      legL.rotation.set(-0.28, 0, -0.42);
      const pollenR = new THREE.Mesh(beePollenSacGeo, pollenMat);
      pollenR.position.set(-0.045, -0.105, 0.050);
      const pollenL = new THREE.Mesh(beePollenSacGeo, pollenMat);
      pollenL.position.set(-0.045, -0.105, -0.050);

      // Articulated coupled forewing + hindwing pivots
      const rightWingPivot = new THREE.Group();
      rightWingPivot.position.set(0.030, 0.075, 0.042);
      const rFore = new THREE.Mesh(beeWingGeo, beeWingMat);
      rFore.rotation.y = -0.22;
      const rHind = new THREE.Mesh(beeWingGeo, beeWingMat);
      rHind.position.set(-0.045, -0.004, 0.0);
      rHind.scale.setScalar(0.68);
      rHind.rotation.y = -0.45;
      rightWingPivot.add(rFore, rHind);

      const leftWingPivot = new THREE.Group();
      leftWingPivot.position.set(0.030, 0.075, -0.042);
      const lFore = new THREE.Mesh(beeWingGeo, beeWingMat);
      lFore.scale.z = -1;
      lFore.rotation.y = 0.22;
      const lHind = new THREE.Mesh(beeWingGeo, beeWingMat);
      lHind.position.set(-0.045, -0.004, 0.0);
      lHind.scale.set(0.68, 0.68, -0.68);
      lHind.rotation.y = 0.45;
      leftWingPivot.add(lFore, lHind);

      bodyGroup.add(
        abdomen, thorax, head, eyeR, eyeL, antR, antL,
        legR, legL, pollenR, pollenL, rightWingPivot, leftWingPivot
      );
      root.scale.setScalar(bs.scale);
      this.sunflowersGroup.add(root);

      const startFl = this.sunflowerPlants[bs.startFlower];
      if (bs.startMode === 'forage') {
        startFl.beeVisitorId = b;
      }
      const initPos = new THREE.Vector3(
        startFl.worldHead.x + (b % 2 === 0 ? -0.35 : 0.35),
        startFl.worldHead.y + (bs.startMode === 'bobDrift' ? 1.35 : 0.15),
        startFl.worldHead.z + 0.55
      );
      const initTarget = bs.startMode === 'bobDrift'
        ? new THREE.Vector3(-4.0 + b * 2.5, 0.85, -5.8)
        : initPos.clone();
      const initCtrl = initPos.clone().lerp(initTarget, 0.5).add(new THREE.Vector3(0, 0.95, 0.85));

      this.honeyBees.push({
        id: b,
        root,
        bodyGroup,
        rightWingPivot,
        leftWingPivot,
        pos: initPos.clone(),
        startPos: initPos.clone(),
        ctrlPos: initCtrl,
        targetPos: initTarget,
        mode: bs.startMode,
        modeTime: b * 1.4,
        modeDur: bs.startMode === 'forage' ? (5.4 + b * 1.1) : 4.6,
        targetFlowerIdx: bs.startFlower,
        forageAngle: b * 2.1,
        forageDir: b % 2 === 0 ? 1 : -1,
        curYaw: b % 2 === 0 ? 0.4 : -2.6,
        curPitch: 0.08,
        curRoll: 0.0,
        wingRate: bs.wingRate,
        phase: bs.phase,
      });
    }

    this.sunflowersGroup.visible = false;
    this.scene.add(this.sunflowersGroup);
  }

  // ============================================================
  // SHARED 3D MARINE SCULPTING, SKIN TEXTURE & GPU SWIM HELPERS
  // Used across World 28 (Whales), World 29 (Dolphins), and World 30 (Sharks)
  // ============================================================

  _createMarineSwimMaterial({
    map = null,
    color = 0xffffff,
    roughness = 0.42,
    metalness = 0.08,
    emissive = 0x0b1624,
    emissiveIntensity = 0.24,
    maxOp = 0.92,
    bodyLen = 2.6,
    swimAmp = 0.26,
    swimAxis = 0.0, // 0.0 = vertical fluke beat (whales/dolphins), 1.0 = lateral S-curve (sharks)
    waveFreq = 4.6,
    sharedUniforms = null,
    side = THREE.FrontSide,
  }) {
    const uniforms = sharedUniforms || {
      uSwimPhase: { value: 0.0 },
      uSwimAmp: { value: swimAmp },
      uBodyLen: { value: bodyLen },
      uSwimAxis: { value: swimAxis },
      uWaveFreq: { value: waveFreq },
    };

    const mat = new THREE.MeshStandardMaterial({
      map,
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
      transparent: true,
      opacity: 0.0,
      depthWrite: true,
      side,
    });

    mat.customProgramCacheKey = () => 'marine-swim-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSwimPhase = uniforms.uSwimPhase;
      shader.uniforms.uSwimAmp = uniforms.uSwimAmp;
      shader.uniforms.uBodyLen = uniforms.uBodyLen;
      shader.uniforms.uSwimAxis = uniforms.uSwimAxis;
      shader.uniforms.uWaveFreq = uniforms.uWaveFreq;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uSwimPhase;
          uniform float uSwimAmp;
          uniform float uBodyLen;
          uniform float uSwimAxis;
          uniform float uWaveFreq;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float mNormX = transformed.x / max(uBodyLen, 0.1);
          float mTailT = clamp((0.32 - mNormX) / 0.86, 0.0, 1.48);
          float mTailPow = mTailT * mTailT;
          float mWave = sin(uSwimPhase - mTailT * uWaveFreq) * mTailPow * uSwimAmp;
          float mHeadRecoil = sin(uSwimPhase + 1.35) * max(0.0, mNormX) * uSwimAmp * 0.11;
          float mDisp = mWave - mHeadRecoil;
          transformed.y += mDisp * (1.0 - uSwimAxis);
          transformed.z += mDisp * uSwimAxis;`
        );
    };

    mat.userData.swimUniforms = uniforms;
    mat.userData.maxOp = maxOp;
    return mat;
  }

  _buildLoftedMarineBody(length, segX, segTheta, profileFn) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const ringStride = segTheta + 1;

    for (let i = 0; i <= segX; i++) {
      const u = i / segX; // 0 = tail peduncle tip (-L/2), 1 = nose tip (+L/2)
      const x = (u - 0.5) * length;
      const p = profileFn(u);
      const rz = Math.max(0.0035, p.rz);
      const ryTop = Math.max(0.0035, p.ryTop);
      const ryBot = Math.max(0.0035, p.ryBot);
      const yCenter = p.yCenter || 0;
      const keelBias = p.keelBias || 0;

      for (let j = 0; j <= segTheta; j++) {
        const v = j / segTheta;
        const theta = v * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        let y = yCenter + (sinT >= 0 ? ryTop * sinT : ryBot * sinT);
        let z = rz * cosT;

        // Optional slight dorsal crest or belly flattening
        if (keelBias !== 0 && sinT < 0) {
          y += Math.abs(sinT) * keelBias * ryBot * 0.25;
        }
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }

    for (let i = 0; i < segX; i++) {
      for (let j = 0; j < segTheta; j++) {
        const a = i * ringStride + j;
        const b = a + 1;
        const c = (i + 1) * ringStride + j;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(c, d, b);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  _buildMarineFinGeo(points2D, thickness, bevelSize, rotX = 0, rotY = 0, rotZ = 0, tx = 0, ty = 0, tz = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(points2D[0][0], points2D[0][1]);
    for (let i = 1; i < points2D.length; i++) {
      shape.lineTo(points2D[i][0], points2D[i][1]);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevelSize,
      bevelSize: bevelSize,
      bevelSegments: 2,
      curveSegments: 8,
    });
    geo.translate(0, 0, -thickness * 0.5);
    if (rotX) geo.rotateX(rotX);
    if (rotY) geo.rotateY(rotY);
    if (rotZ) geo.rotateZ(rotZ);
    if (tx || ty || tz) geo.translate(tx, ty, tz);
    geo.computeVertexNormals();
    return geo;
  }

  _buildMarineSkinTexture(drawFn) {
    const w = 512;
    const h = 256;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    drawFn(ctx, w, h);

    // Subtle organic underwater caustic micro-shimmer across every species
    ctx.save();
    ctx.globalAlpha = 0.055;
    for (let i = 0; i < 48; i++) {
      const rx = ((i * 73) % w);
      const ry = ((i * 41) % h);
      const r = 10 + (i % 5) * 7;
      const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, r);
      g.addColorStop(0, '#e0f7ff');
      g.addColorStop(1, 'rgba(224,247,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    const maxAniso = this.renderer && this.renderer.capabilities ? this.renderer.capabilities.getMaxAnisotropy() : 1;
    tex.anisotropy = Math.min(4, maxAniso);
    tex.needsUpdate = true;
    return tex;
  }

  _paintMarineCountershade(ctx, w, h, dorsalCol, flankCol, bellyCol) {
    // v = 0.25 is dorsal spine, v = 0.75 is belly, v = 0 / 0.5 / 1.0 are lateral flanks
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, flankCol);
    grad.addColorStop(0.25, dorsalCol);
    grad.addColorStop(0.50, flankCol);
    grad.addColorStop(0.75, bellyCol);
    grad.addColorStop(1.0, flankCol);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  _addMarineEyePair(root, eyeX, eyeY, eyeZ, eyeR, uniforms, matsArray, tintHex = 0x0b1018) {
    const eyeMat = this._createMarineSwimMaterial({
      color: tintHex,
      roughness: 0.08,
      metalness: 0.22,
      emissive: 0x0a1320,
      emissiveIntensity: 0.18,
      maxOp: 0.96,
      sharedUniforms: uniforms,
    });
    matsArray.push(eyeMat);

    const gR = new THREE.SphereGeometry(eyeR, 10, 8);
    gR.translate(eyeX, eyeY, eyeZ);
    const gL = new THREE.SphereGeometry(eyeR, 10, 8);
    gL.translate(eyeX, eyeY, -eyeZ);
    root.add(new THREE.Mesh(gR, eyeMat));
    root.add(new THREE.Mesh(gL, eyeMat));
  }

  // ============================================================
  // LAYER 3 WORLD 28: "Whales" — 6 Sculpted Cetacean Giants
  // Humpback · Orca · Blue Whale · Narwhal · Beluga · Sperm Whale
  // Slow majestic vertical-fluke sweeps across staggered pelagic lanes
  // ============================================================
  _initWhales() {
    this.whalesGroup = new THREE.Group();
    this.whaleItems = [];
    this.whaleTargetActive = 3;
    this._whaleSpawnSeq = 0;

    const specs = [
      {
        id: 'humpback',
        length: 3.35,
        swimAmp: 0.30,
        swimFreq: 0.84,
        waveFreq: 4.1,
        speed: 0.52,
        scale: 1.04,
        dorsal: '#24344c',
        flank: '#374c66',
        belly: '#cfdce8',
        finColor: 0x2a3b52,
        pecColor: 0xdbe7f2,
        profile: (u) => {
          const nose = Math.pow(Math.max(0, 1 - Math.max(0, u - 0.72) / 0.28), 0.52);
          const tail = Math.pow(Math.min(1, u / 0.55), 0.95);
          const bellyCurve = Math.sin(Math.pow(u, 0.85) * Math.PI);
          const peduncle = u < 0.24 ? (0.045 + u * 0.28) : 1.0;
          const rBase = Math.max(0.032, bellyCurve * nose * tail * 0.44);
          return {
            rz: Math.max(0.025, rBase * (u < 0.28 ? 0.52 : 0.94)),
            ryTop: Math.max(0.026, rBase * (u > 0.62 ? 0.64 : 0.78)),
            ryBot: Math.max(0.024, rBase * (u > 0.45 ? 1.18 : 0.82) * (u < 0.22 ? peduncle : 1.0)),
            yCenter: u > 0.72 ? 0.04 * (u - 0.72) / 0.28 : 0,
          };
        },
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#1d2d44', '#314660', '#d4e2ee');
          // Ventral throat pleats along front belly (u = 0.45..0.95, v around 0.75)
          ctx.strokeStyle = 'rgba(32, 48, 70, 0.42)';
          ctx.lineWidth = 2.0;
          for (let p = -6; p <= 6; p++) {
            const py = h * 0.75 + p * 4.5;
            ctx.beginPath();
            ctx.moveTo(w * 0.48, py);
            ctx.lineTo(w * 0.94, h * 0.75 + p * 2.1);
            ctx.stroke();
          }
          // Knobby pale tubercles on top of rostrum
          ctx.fillStyle = 'rgba(215, 232, 245, 0.55)';
          for (let k = 0; k < 10; k++) {
            const kx = w * (0.76 + (k % 5) * 0.042);
            const ky = h * (0.18 + Math.floor(k / 5) * 0.14);
            ctx.beginPath();
            ctx.arc(kx, ky, 3.2, 0, Math.PI * 2);
            ctx.fill();
          }
        },
        dorsalFin: [[0.14, 0], [0.02, 0.13], [-0.08, 0.12], [-0.22, 0]],
        dorsalX: -0.35,
        dorsalY: 0.21,
        pecPts: [[0.16, 0], [0.05, -0.32], [-0.14, -0.92], [-0.30, -1.16], [-0.36, -0.96], [-0.22, -0.44], [-0.12, 0]],
        pecX: 0.55,
        pecY: -0.14,
        pecZ: 0.28,
        flukeSpan: 0.95,
        eye: [1.14, 0.02, 0.23, 0.032],
      },
      {
        id: 'orca',
        length: 3.05,
        swimAmp: 0.28,
        swimFreq: 1.05,
        waveFreq: 4.3,
        speed: 0.64,
        scale: 1.0,
        finColor: 0x11151d,
        pecColor: 0x131822,
        profile: (u) => {
          const hull = Math.sin(Math.pow(u, 0.78) * Math.PI);
          const taper = u < 0.25 ? 0.25 + (u / 0.25) * 0.75 : 1.0;
          const r = Math.max(0.028, hull * taper * 0.42);
          return {
            rz: Math.max(0.022, r * (u < 0.24 ? 0.48 : 0.88)),
            ryTop: Math.max(0.024, r * (u > 0.70 ? 0.96 : 0.90)),
            ryBot: Math.max(0.022, r * 0.76),
            yCenter: 0,
          };
        },
        paint: (ctx, w, h) => {
          ctx.fillStyle = '#11161f';
          ctx.fillRect(0, 0, w, h);
          // Crisp snowy white underside & sweeping posterior flank patches
          ctx.fillStyle = '#f2f7fc';
          ctx.beginPath();
          ctx.moveTo(w * 0.93, h * 0.75);
          ctx.bezierCurveTo(w * 0.82, h * 0.62, w * 0.52, h * 0.63, w * 0.42, h * 0.60);
          ctx.bezierCurveTo(w * 0.34, h * 0.54, w * 0.26, h * 0.56, w * 0.22, h * 0.66);
          ctx.lineTo(w * 0.22, h * 0.84);
          ctx.bezierCurveTo(w * 0.26, h * 0.94, w * 0.34, h * 0.96, w * 0.42, h * 0.90);
          ctx.bezierCurveTo(w * 0.52, h * 0.87, w * 0.82, h * 0.88, w * 0.93, h * 0.75);
          ctx.closePath();
          ctx.fill();
          // Iconic oval white eye patches on both flanks (v ≈ 0.07 & v ≈ 0.43)
          const drawPatch = (cy) => {
            ctx.save();
            ctx.translate(w * 0.80, cy);
            ctx.rotate(cy < h * 0.25 ? -0.14 : 0.14);
            ctx.beginPath();
            ctx.ellipse(0, 0, w * 0.065, h * 0.042, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          };
          drawPatch(h * 0.09);
          drawPatch(h * 0.41);
          // Soft mist-grey saddle patch behind dorsal fin (v ≈ 0.25)
          ctx.fillStyle = 'rgba(175, 192, 210, 0.52)';
          ctx.beginPath();
          ctx.ellipse(w * 0.43, h * 0.25, w * 0.07, h * 0.11, 0, 0, Math.PI * 2);
          ctx.fill();
        },
        dorsalFin: [[0.18, 0], [0.07, 0.68], [-0.04, 0.72], [-0.14, 0.22], [-0.20, 0]],
        dorsalX: 0.05,
        dorsalY: 0.31,
        pecPts: [[0.15, 0], [0.10, -0.32], [-0.05, -0.44], [-0.20, -0.36], [-0.18, -0.10], [-0.12, 0]],
        pecX: 0.60,
        pecY: -0.14,
        pecZ: 0.25,
        flukeSpan: 0.84,
        eye: [1.14, 0.03, 0.21, 0.028],
      },
      {
        id: 'blue',
        length: 3.85,
        swimAmp: 0.30,
        swimFreq: 0.70,
        waveFreq: 3.9,
        speed: 0.48,
        scale: 1.05,
        finColor: 0x355c80,
        pecColor: 0x4b779e,
        profile: (u) => {
          const hull = Math.sin(Math.pow(u, 0.82) * Math.PI);
          const slim = 0.33 * hull;
          return {
            rz: Math.max(0.022, slim * (u < 0.28 ? 0.45 : 0.84)),
            ryTop: Math.max(0.022, slim * (u > 0.72 ? 0.55 : 0.76)),
            ryBot: Math.max(0.022, slim * (u > 0.42 ? 0.96 : 0.76)),
            yCenter: 0,
          };
        },
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#2d587f', '#4879a4', '#9ec2dc');
          // Delicate pale-blue pelagic mottling across back and flanks
          ctx.fillStyle = 'rgba(182, 222, 245, 0.24)';
          for (let i = 0; i < 95; i++) {
            const mx = ((i * 53 + 17) % (w * 0.86)) + w * 0.08;
            const my = ((i * 37 + 9) % (h * 0.56));
            ctx.beginPath();
            ctx.ellipse(mx, my, 8 + (i % 5) * 4, 3 + (i % 3) * 2, 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
          // Fine pleated ventral grooves
          ctx.strokeStyle = 'rgba(32, 62, 92, 0.32)';
          ctx.lineWidth = 1.4;
          for (let p = -8; p <= 8; p++) {
            ctx.beginPath();
            ctx.moveTo(w * 0.44, h * 0.75 + p * 3.4);
            ctx.lineTo(w * 0.95, h * 0.75 + p * 1.6);
            ctx.stroke();
          }
        },
        dorsalFin: [[0.10, 0], [-0.02, 0.11], [-0.14, 0.07], [-0.18, 0]],
        dorsalX: -0.78,
        dorsalY: 0.16,
        pecPts: [[0.14, 0], [0.02, -0.26], [-0.20, -0.58], [-0.30, -0.54], [-0.14, -0.16], [-0.10, 0]],
        pecX: 0.66,
        pecY: -0.10,
        pecZ: 0.22,
        flukeSpan: 1.02,
        eye: [1.38, -0.01, 0.20, 0.028],
      },
      {
        id: 'narwhal',
        length: 2.70,
        swimAmp: 0.26,
        swimFreq: 0.96,
        waveFreq: 4.3,
        speed: 0.56,
        scale: 0.96,
        finColor: 0x627386,
        pecColor: 0x58697c,
        hasTusk: true,
        profile: (u) => {
          const hull = Math.sin(Math.pow(u, 0.72) * Math.PI);
          const melon = u > 0.84 ? Math.pow((1 - u) / 0.16, 0.42) : 1.0;
          const r = Math.max(0.024, hull * melon * 0.37);
          return {
            rz: Math.max(0.020, r * (u < 0.24 ? 0.46 : 0.88)),
            ryTop: Math.max(0.022, r * (u > 0.75 ? 1.04 : 0.86)),
            ryBot: Math.max(0.022, r * 0.84),
            yCenter: 0,
          };
        },
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#485a70', '#8fa3b6', '#e4edf4');
          // Arctic dappled charcoal-slate spots along the back and upper flanks
          for (let i = 0; i < 120; i++) {
            const sx = ((i * 61 + 13) % (w * 0.88)) + w * 0.06;
            const sy = ((i * 29 + 11) % (h * 0.54));
            ctx.fillStyle = i % 3 === 0 ? 'rgba(232, 242, 250, 0.48)' : 'rgba(34, 48, 66, 0.45)';
            ctx.beginPath();
            ctx.ellipse(sx, sy, 5 + (i % 4) * 3, 3 + (i % 3) * 1.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        },
        dorsalFin: null, // Authentic: narwhals have no dorsal fin
        pecPts: [[0.11, 0], [0.06, -0.22], [-0.08, -0.32], [-0.18, -0.22], [-0.10, 0]],
        pecX: 0.46,
        pecY: -0.10,
        pecZ: 0.22,
        flukeSpan: 0.74,
        eye: [1.04, 0.01, 0.18, 0.025],
      },
      {
        id: 'beluga',
        length: 2.65,
        swimAmp: 0.25,
        swimFreq: 0.92,
        waveFreq: 4.2,
        speed: 0.54,
        scale: 0.98,
        finColor: 0xdce8f2,
        pecColor: 0xe3eef7,
        profile: (u) => {
          const hull = Math.sin(Math.pow(u, 0.74) * Math.PI);
          // Distinct domed melon forehead & subtle neck pinch
          const melonBump = Math.exp(-Math.pow((u - 0.88) / 0.08, 2)) * 0.11;
          const neckDip = 1.0 - Math.exp(-Math.pow((u - 0.77) / 0.045, 2)) * 0.08;
          const r = Math.max(0.024, hull * neckDip * 0.39);
          return {
            rz: Math.max(0.020, r * (u < 0.24 ? 0.46 : 0.90)),
            ryTop: Math.max(0.022, r * 0.88 + melonBump),
            ryBot: Math.max(0.022, r * 0.84),
            yCenter: 0,
          };
        },
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#dfe9f2', '#ecf4fa', '#f7fbff');
          // Soft translucent pearl sheen bands
          const g = ctx.createLinearGradient(0, 0, w, 0);
          g.addColorStop(0, 'rgba(182, 206, 228, 0.22)');
          g.addColorStop(0.5, 'rgba(255, 255, 255, 0.12)');
          g.addColorStop(1, 'rgba(210, 232, 248, 0.20)');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        },
        dorsalFin: null, // Authentic: belugas have a smooth dorsal ridge, no dorsal fin
        pecPts: [[0.12, 0], [0.09, -0.24], [-0.04, -0.34], [-0.18, -0.26], [-0.12, 0]],
        pecX: 0.46,
        pecY: -0.11,
        pecZ: 0.24,
        flukeSpan: 0.76,
        eye: [1.02, 0.02, 0.19, 0.024],
      },
      {
        id: 'sperm',
        length: 3.45,
        swimAmp: 0.27,
        swimFreq: 0.74,
        waveFreq: 4.0,
        speed: 0.49,
        scale: 1.02,
        finColor: 0x393d46,
        pecColor: 0x3f444f,
        profile: (u) => {
          // Iconic blocky spermaceti forehead at front (u = 0.65..0.98) + slim underslung jaw
          const tail = Math.pow(Math.min(1, u / 0.52), 0.92);
          const noseCap = u > 0.94 ? Math.pow((1 - u) / 0.06, 0.42) : 1.0;
          const blockyTop = u > 0.56 ? 0.37 : 0.37 * Math.sin(Math.pow(u / 0.56, 0.85) * Math.PI * 0.5);
          const slimJaw = u > 0.72 ? THREE.MathUtils.lerp(0.28, 0.10, (u - 0.72) / 0.28) : 0.30 * tail;
          const rz = u > 0.65 ? THREE.MathUtils.lerp(0.32, 0.21, (u - 0.65) / 0.35) : 0.32 * tail;
          return {
            rz: Math.max(0.024, rz * noseCap),
            ryTop: Math.max(0.024, blockyTop * noseCap),
            ryBot: Math.max(0.020, slimJaw * noseCap),
            yCenter: u > 0.65 ? 0.07 * ((u - 0.65) / 0.35) : 0,
          };
        },
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#2d313a', '#434852', '#646a75');
          // Subtle deep-sea corrugated skin wrinkles & pale giant-squid scar marks near head
          ctx.strokeStyle = 'rgba(20, 22, 28, 0.30)';
          ctx.lineWidth = 2.0;
          for (let i = 0; i < 24; i++) {
            const x = w * (0.22 + i * 0.026);
            ctx.beginPath();
            ctx.moveTo(x, h * 0.08);
            ctx.quadraticCurveTo(x + 6, h * 0.25, x, h * 0.45);
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(196, 208, 220, 0.26)';
          ctx.lineWidth = 1.4;
          for (let s = 0; s < 8; s++) {
            const sx = w * (0.76 + (s % 4) * 0.045);
            const sy = h * (0.14 + (s % 3) * 0.16);
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + 18, sy + 7);
            ctx.stroke();
          }
        },
        dorsalFin: [[0.16, 0], [0.02, 0.12], [-0.14, 0.08], [-0.26, 0]],
        dorsalX: -0.48,
        dorsalY: 0.24,
        pecPts: [[0.11, 0], [0.06, -0.22], [-0.08, -0.28], [-0.16, -0.18], [-0.10, 0]],
        pecX: 0.42,
        pecY: -0.16,
        pecZ: 0.24,
        flukeSpan: 0.90,
        eye: [0.95, 0.03, 0.24, 0.024],
      },
    ];

    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const root = new THREE.Group();
      root.rotation.order = 'YZX';
      const mats = [];

      const skinTex = this._buildMarineSkinTexture(sp.paint);
      const bodyMat = this._createMarineSwimMaterial({
        map: skinTex,
        color: 0xffffff,
        roughness: sp.id === 'orca' ? 0.24 : 0.40,
        metalness: 0.10,
        emissive: 0x0c1b2c,
        emissiveIntensity: 0.24,
        maxOp: 0.93,
        bodyLen: sp.length,
        swimAmp: sp.swimAmp,
        swimAxis: 0.0, // Vertical dorso-ventral whale tail beat
        waveFreq: sp.waveFreq,
      });
      const uniforms = bodyMat.userData.swimUniforms;
      mats.push(bodyMat);

      const bodyGeo = this._buildLoftedMarineBody(sp.length, 38, 22, sp.profile);
      root.add(new THREE.Mesh(bodyGeo, bodyMat));

      const finMat = this._createMarineSwimMaterial({
        color: sp.finColor,
        roughness: 0.36,
        metalness: 0.10,
        emissive: 0x0c1b2c,
        emissiveIntensity: 0.22,
        maxOp: 0.92,
        sharedUniforms: uniforms,
      });
      mats.push(finMat);

      // Dorsal fin (if species has one)
      if (sp.dorsalFin) {
        const dGeo = this._buildMarineFinGeo(sp.dorsalFin, 0.036, 0.016, 0, 0, 0, sp.dorsalX, sp.dorsalY, 0);
        root.add(new THREE.Mesh(dGeo, finMat));
      }

      // Paired pectoral flippers (right & left, angled smoothly out from shoulders)
      const pecMat = this._createMarineSwimMaterial({
        color: sp.pecColor,
        roughness: 0.38,
        metalness: 0.08,
        emissive: 0x0d1d2f,
        emissiveIntensity: 0.24,
        maxOp: 0.92,
        sharedUniforms: uniforms,
      });
      mats.push(pecMat);

      const pRight = this._buildMarineFinGeo(sp.pecPts, 0.032, 0.014, -Math.PI * 0.36, 0.12, 0.08, sp.pecX, sp.pecY, sp.pecZ);
      const pLeft = this._buildMarineFinGeo(sp.pecPts, 0.032, 0.014, Math.PI * 0.36, -0.12, 0.08, sp.pecX, sp.pecY, -sp.pecZ);
      root.add(new THREE.Mesh(pRight, pecMat));
      root.add(new THREE.Mesh(pLeft, pecMat));

      // Horizontal crescent tail flukes with signature center notch (aligned in X-Z plane at tail x = -L/2)
      const fs = sp.flukeSpan;
      const flukePts = [
        [0.14, 0.0],
        [-0.04, fs * 0.56],
        [-0.22, fs],
        [-0.30, fs * 0.90],
        [-0.18, fs * 0.36],
        [-0.08, 0.03],
        [-0.14, 0.0],
        [-0.08, -0.03],
        [-0.18, -fs * 0.36],
        [-0.30, -fs * 0.90],
        [-0.22, -fs],
        [-0.04, -fs * 0.56],
      ];
      const flukeGeo = this._buildMarineFinGeo(flukePts, 0.026, 0.012, Math.PI * 0.5, 0, 0, -sp.length * 0.49, 0, 0);
      root.add(new THREE.Mesh(flukeGeo, finMat));

      // Signature Narwhal spiral ivory tusk!
      if (sp.hasTusk) {
        const tuskLen = sp.length * 0.44;
        const tuskPts = [];
        const tuskSegs = 28;
        for (let k = 0; k <= tuskSegs; k++) {
          const f = k / tuskSegs;
          const r = THREE.MathUtils.lerp(0.034, 0.004, f) * (1.0 + Math.sin(f * Math.PI * 16) * 0.10);
          tuskPts.push(new THREE.Vector2(r, f * tuskLen));
        }
        const tuskGeo = new THREE.LatheGeometry(tuskPts, 10);
        tuskGeo.rotateZ(-Math.PI * 0.5);
        tuskGeo.translate(sp.length * 0.48, 0.01, 0.0);
        tuskGeo.computeVertexNormals();
        const tuskMat = this._createMarineSwimMaterial({
          color: 0xf4ecdc,
          roughness: 0.28,
          metalness: 0.14,
          emissive: 0x3b352a,
          emissiveIntensity: 0.22,
          maxOp: 0.95,
          sharedUniforms: uniforms,
        });
        mats.push(tuskMat);
        root.add(new THREE.Mesh(tuskGeo, tuskMat));
      }

      // Glossy wet obsidian eyes
      this._addMarineEyePair(root, sp.eye[0], sp.eye[1], sp.eye[2], sp.eye[3], uniforms, mats);

      root.scale.setScalar(sp.scale);
      root.visible = false;
      this.whalesGroup.add(root);

      this.whaleItems.push({
        id: sp.id,
        root,
        mats,
        uniforms,
        swimFreq: sp.swimFreq,
        speed: sp.speed,
        baseScale: sp.scale,
        state: 'dormant',
        dir: i % 2 === 0 ? 1 : -1,
        x: 0,
        y: 0,
        z: -5.5,
        baseY: 0,
        bobAmp: 0.45 + (i % 3) * 0.18,
        bobFreq: 0.16 + (i % 3) * 0.04,
        phase: i * 1.45,
        swimPhase: i * 1.8,
        curYaw: 0,
        curPitch: 0,
        curRoll: 0,
        fadeAlpha: 0,
        lastHiddenSeq: i,
      });
    }

    // Activate initial 3 staggered whale giants across non-overlapping depth lanes
    const whaleLanes = [
      { x: -3.2, y: 1.55, z: -4.8, dir: 1 },
      { x: 2.2, y: -1.65, z: -6.8, dir: -1 },
      { x: -6.8, y: -0.15, z: -8.2, dir: 1 },
    ];
    for (let s = 0; s < this.whaleTargetActive; s++) {
      const it = this.whaleItems[s];
      const lane = whaleLanes[s];
      it.state = 'active';
      it.dir = lane.dir;
      it.x = lane.x;
      it.baseY = lane.y;
      it.y = lane.y;
      it.z = lane.z;
      it.curYaw = lane.dir > 0 ? 0 : Math.PI;
      it.fadeAlpha = 1.0;
      it.root.visible = true;
    }

    this.whalesGroup.visible = false;
    this.scene.add(this.whalesGroup);
  }

  // ============================================================
  // LAYER 3 WORLD 29: "Dolphins" — 6 Playful Oceanic & River Varieties
  // Bottlenose · Spinner · Pacific White-Sided · Commerson's · Pink River · Risso's
  // Agile curving swell arcs, synchronized pod banking & Spinner barrel rolls
  // ============================================================
  _initDolphins() {
    this.dolphinsGroup = new THREE.Group();
    this.dolphinItems = [];

    const specs = [
      {
        id: 'bottlenose',
        length: 1.95,
        swimAmp: 0.20,
        swimFreq: 2.55,
        scale: 1.02,
        finColor: 0x526a80,
        beakLen: 0.14,
        hasDorsal: true,
        isSpinner: false,
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#486077', '#7b94aa', '#e5eef5');
        },
      },
      {
        id: 'spinner',
        length: 1.78,
        swimAmp: 0.21,
        swimFreq: 2.95,
        scale: 0.96,
        finColor: 0x2c4057,
        beakLen: 0.18,
        hasDorsal: true,
        isSpinner: true,
        paint: (ctx, w, h) => {
          // Crisp tricolor oceanic spinner bands
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0.0, '#7c94a8');
          g.addColorStop(0.14, '#2a3d54');
          g.addColorStop(0.25, '#213347');
          g.addColorStop(0.36, '#2a3d54');
          g.addColorStop(0.50, '#7c94a8');
          g.addColorStop(0.64, '#e6eff6');
          g.addColorStop(0.75, '#f2f7fc');
          g.addColorStop(0.86, '#e6eff6');
          g.addColorStop(1.0, '#7c94a8');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        },
      },
      {
        id: 'pacificWhiteSided',
        length: 1.85,
        swimAmp: 0.20,
        swimFreq: 2.75,
        scale: 0.98,
        finColor: 0x202834,
        beakLen: 0.08,
        hasDorsal: true,
        isSpinner: false,
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#1b222d', '#2b3544', '#eef4fa');
          // Signature sweeping pale-silver flank suspender stripes on both sides
          ctx.strokeStyle = 'rgba(222, 234, 245, 0.85)';
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          for (const cy of [h * 0.06, h * 0.44]) {
            ctx.beginPath();
            ctx.moveTo(w * 0.82, cy);
            ctx.quadraticCurveTo(w * 0.48, cy + (cy < h * 0.25 ? 16 : -16), w * 0.16, cy);
            ctx.stroke();
          }
        },
      },
      {
        id: 'commerson',
        length: 1.62,
        swimAmp: 0.18,
        swimFreq: 3.10,
        scale: 0.92,
        finColor: 0x131720,
        beakLen: 0.05,
        hasDorsal: true,
        isSpinner: false,
        paint: (ctx, w, h) => {
          // Iconic piebald black-and-white tuxedo pattern
          ctx.fillStyle = '#f3f7fb';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#141922';
          // Jet-black head hood & jet-black tail third
          ctx.fillRect(w * 0.72, 0, w * 0.28, h);
          ctx.fillRect(0, 0, w * 0.27, h);
          // Smooth organic saddle curve at hood & tail
          ctx.beginPath();
          ctx.ellipse(w * 0.72, h * 0.25, w * 0.07, h * 0.30, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(w * 0.27, h * 0.25, w * 0.06, h * 0.28, 0, 0, Math.PI * 2);
          ctx.fill();
        },
      },
      {
        id: 'pinkRiver',
        length: 1.88,
        swimAmp: 0.19,
        swimFreq: 2.35,
        scale: 0.98,
        finColor: 0xdca0b2,
        beakLen: 0.20,
        hasDorsal: false, // Authentic: Amazon river dolphin has a low dorsal ridge instead of tall fin
        isSpinner: false,
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#d792a6', '#e8afc0', '#f9dce4');
          // Soft pearlescent blush mottling
          ctx.fillStyle = 'rgba(255, 232, 240, 0.32)';
          for (let i = 0; i < 40; i++) {
            ctx.beginPath();
            ctx.ellipse((i * 59) % w, (i * 37) % h, 14, 7, 0.15, 0, Math.PI * 2);
            ctx.fill();
          }
        },
      },
      {
        id: 'risso',
        length: 2.02,
        swimAmp: 0.20,
        swimFreq: 2.45,
        scale: 1.0,
        finColor: 0x6f798c,
        beakLen: 0.0, // Blunt bulbous forehead
        hasDorsal: true,
        isSpinner: false,
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#6f798c', '#9da6b8', '#e2e7f0');
          // Iconic pale silvery sea-story rake striations
          ctx.strokeStyle = 'rgba(244, 248, 255, 0.52)';
          ctx.lineWidth = 1.6;
          for (let i = 0; i < 38; i++) {
            const sx = w * (0.20 + ((i * 37) % 68) * 0.01);
            const sy = ((i * 23) % Math.floor(h * 0.56));
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + 16 + (i % 4) * 6, sy + 5);
            ctx.stroke();
          }
        },
      },
    ];

    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const root = new THREE.Group();
      root.rotation.order = 'YZX';
      const mats = [];

      const skinTex = this._buildMarineSkinTexture(sp.paint);
      const bodyMat = this._createMarineSwimMaterial({
        map: skinTex,
        color: 0xffffff,
        roughness: 0.26,
        metalness: 0.12,
        emissive: 0x0d1f33,
        emissiveIntensity: 0.24,
        maxOp: 0.94,
        bodyLen: sp.length,
        swimAmp: sp.swimAmp,
        swimAxis: 0.0, // Vertical playful dolphin fluke beat
        waveFreq: 4.8,
      });
      const uniforms = bodyMat.userData.swimUniforms;
      mats.push(bodyMat);

      const beakStart = 1.0 - sp.beakLen;
      const bodyGeo = this._buildLoftedMarineBody(sp.length, 34, 20, (u) => {
        if (sp.beakLen > 0.02 && u > beakStart) {
          // Slender tapered dolphin rostrum beak
          const bt = (u - beakStart) / sp.beakLen;
          const rBeak = THREE.MathUtils.lerp(0.068, 0.016, Math.pow(bt, 0.78));
          return {
            rz: rBeak * 0.92,
            ryTop: rBeak * 0.78,
            ryBot: rBeak * 0.72,
            yCenter: -0.025,
          };
        }
        const uNorm = sp.beakLen > 0.02 ? u / beakStart : u;
        const hull = Math.sin(Math.pow(uNorm, 0.78) * Math.PI);
        const melon = sp.beakLen > 0.02
          ? Math.exp(-Math.pow((uNorm - 0.90) / 0.11, 2)) * 0.055
          : Math.exp(-Math.pow((uNorm - 0.92) / 0.09, 2)) * 0.065;
        const r = Math.max(0.020, hull * 0.235);
        return {
          rz: Math.max(0.016, r * (u < 0.26 ? 0.45 : 0.84)),
          ryTop: Math.max(0.018, r * 0.90 + melon),
          ryBot: Math.max(0.018, r * 0.80),
          yCenter: 0,
        };
      });
      root.add(new THREE.Mesh(bodyGeo, bodyMat));

      const finMat = this._createMarineSwimMaterial({
        color: sp.finColor,
        roughness: 0.28,
        metalness: 0.12,
        emissive: 0x0d1f33,
        emissiveIntensity: 0.22,
        maxOp: 0.93,
        sharedUniforms: uniforms,
      });
      mats.push(finMat);

      // Falcate curved dorsal fin (or low ridge for Pink River dolphin)
      if (sp.hasDorsal) {
        const dPts = [[0.14, 0], [0.02, 0.16], [-0.08, 0.28], [-0.14, 0.25], [-0.09, 0.12], [-0.12, 0]];
        const dGeo = this._buildMarineFinGeo(dPts, 0.020, 0.009, 0, 0, 0, 0.02, 0.19, 0);
        root.add(new THREE.Mesh(dGeo, finMat));
      } else {
        const rPts = [[0.20, 0], [0.02, 0.065], [-0.16, 0.045], [-0.24, 0]];
        const rGeo = this._buildMarineFinGeo(rPts, 0.020, 0.009, 0, 0, 0, -0.05, 0.18, 0);
        root.add(new THREE.Mesh(rGeo, finMat));
      }

      // Paired curved pectoral flippers
      const pecPts = [[0.09, 0], [0.02, -0.18], [-0.09, -0.32], [-0.15, -0.27], [-0.07, -0.09], [-0.06, 0]];
      const pRight = this._buildMarineFinGeo(pecPts, 0.018, 0.008, -Math.PI * 0.34, 0.14, 0.06, 0.34, -0.08, 0.15);
      const pLeft = this._buildMarineFinGeo(pecPts, 0.018, 0.008, Math.PI * 0.34, -0.14, 0.06, 0.34, -0.08, -0.15);
      root.add(new THREE.Mesh(pRight, finMat));
      root.add(new THREE.Mesh(pLeft, finMat));

      // Horizontal crescent dolphin flukes
      const fs = 0.46;
      const flukePts = [
        [0.09, 0.0],
        [-0.03, fs * 0.54],
        [-0.14, fs],
        [-0.19, fs * 0.90],
        [-0.11, fs * 0.36],
        [-0.05, 0.02],
        [-0.09, 0.0],
        [-0.05, -0.02],
        [-0.11, -fs * 0.36],
        [-0.19, -fs * 0.90],
        [-0.14, -fs],
        [-0.03, -fs * 0.54],
      ];
      const flukeGeo = this._buildMarineFinGeo(flukePts, 0.016, 0.007, Math.PI * 0.5, 0, 0, -sp.length * 0.49, 0, 0);
      root.add(new THREE.Mesh(flukeGeo, finMat));

      // Glossy dark eyes
      this._addMarineEyePair(root, sp.length * 0.34, 0.02, 0.13, 0.020, uniforms, mats);

      root.scale.setScalar(sp.scale);
      this.dolphinsGroup.add(root);

      // Staggered pod choreography: graceful curving swell arcs across the full 16:9 canvas
      const dir = i < 3 ? 1 : -1;
      const laneIdx = i % 3;
      this.dolphinItems.push({
        id: sp.id,
        root,
        mats,
        uniforms,
        swimFreq: sp.swimFreq,
        isSpinner: sp.isSpinner,
        dir,
        speed: 1.05 + (i % 3) * 0.18,
        x: -7.5 + i * 2.8,
        baseY: (laneIdx - 1) * 1.45 + (dir > 0 ? 0.35 : -0.35),
        z: -4.2 - i * 0.72,
        arcAmp: 0.72 + (i % 3) * 0.22,
        arcFreq: 0.52 + (i % 3) * 0.09,
        phase: i * 1.15,
        swimPhase: i * 1.3,
        spinRoll: 0,
        curYaw: dir > 0 ? 0 : Math.PI,
        curPitch: 0,
        curRoll: 0,
      });
    }

    this.dolphinsGroup.visible = false;
    this.scene.add(this.dolphinsGroup);
  }

  // ============================================================
  // LAYER 3 WORLD 30: "Sharks" — 6 Sculpted Apex & Gentle Pelagic Varieties
  // Great White · Hammerhead · Whale Shark · Thresher · Tiger · Shortfin Mako
  // Hypnotic horizontal S-curve lateral tail propulsion across calm patrol lanes
  // ============================================================
  _initSharks() {
    this.sharksGroup = new THREE.Group();
    this.sharkItems = [];
    this.sharkTargetActive = 4;
    this._sharkSpawnSeq = 0;

    const drawGills = (ctx, w, h, gxStart) => {
      ctx.strokeStyle = 'rgba(15, 22, 32, 0.62)';
      ctx.lineWidth = 2.0;
      for (const cy of [h * 0.04, h * 0.46, h * 0.96]) {
        for (let g = 0; g < 5; g++) {
          const x = w * (gxStart - g * 0.017);
          ctx.beginPath();
          ctx.moveTo(x, cy - 11);
          ctx.lineTo(x - 3, cy + 11);
          ctx.stroke();
        }
      }
    };

    const specs = [
      {
        id: 'greatWhite',
        length: 2.95,
        swimAmp: 0.25,
        swimFreq: 1.65,
        waveFreq: 5.0,
        speed: 0.74,
        scale: 1.02,
        finColor: 0x455669,
        dorsalPts: [[0.20, 0], [0.02, 0.44], [-0.08, 0.42], [-0.14, 0.14], [-0.20, 0]],
        dorsalX: 0.16,
        dorsalY: 0.25,
        pecPts: [[0.14, 0], [0.02, -0.24], [-0.18, -0.58], [-0.25, -0.52], [-0.12, -0.14], [-0.10, 0]],
        caudalPts: [[0.12, 0], [-0.16, 0.54], [-0.28, 0.64], [-0.20, 0.22], [-0.08, 0.02], [-0.20, -0.44], [-0.26, -0.48], [-0.08, -0.12]],
        profile: (u) => {
          const hull = Math.sin(Math.pow(u, 0.80) * Math.PI);
          const snout = u > 0.82 ? Math.pow((1 - u) / 0.18, 0.62) : 1.0;
          const r = Math.max(0.022, hull * snout * 0.34);
          return {
            rz: Math.max(0.018, r * (u < 0.25 ? 0.42 : 0.86)),
            ryTop: Math.max(0.020, r * 0.88),
            ryBot: Math.max(0.018, r * 0.78),
            yCenter: 0,
            keelBias: 0.18,
          };
        },
        paint: (ctx, w, h) => {
          // Sharp countershading: steely slate-blue top vs snowy white belly
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0.0, '#4a5d70');
          g.addColorStop(0.25, '#3b4c5e');
          g.addColorStop(0.50, '#4a5d70');
          g.addColorStop(0.56, '#dce6ef');
          g.addColorStop(0.75, '#f0f5fa');
          g.addColorStop(0.94, '#dce6ef');
          g.addColorStop(1.0, '#4a5d70');
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
          drawGills(ctx, w, h, 0.77);
        },
        eye: [1.14, 0.02, 0.14, 0.022],
      },
      {
        id: 'hammerhead',
        length: 2.75,
        swimAmp: 0.26,
        swimFreq: 1.85,
        waveFreq: 5.2,
        speed: 0.78,
        scale: 1.0,
        finColor: 0x5c6659,
        isHammerhead: true,
        dorsalPts: [[0.18, 0], [0.05, 0.56], [-0.07, 0.58], [-0.10, 0.22], [-0.16, 0]],
        dorsalX: 0.18,
        dorsalY: 0.21,
        pecPts: [[0.12, 0], [-0.01, -0.22], [-0.18, -0.52], [-0.24, -0.46], [-0.10, -0.10], [-0.09, 0]],
        caudalPts: [[0.10, 0], [-0.24, 0.62], [-0.36, 0.68], [-0.22, 0.24], [-0.08, 0.02], [-0.18, -0.32], [-0.22, -0.34], [-0.06, -0.09]],
        profile: (u) => {
          const hull = Math.sin(Math.pow(u, 0.76) * Math.PI);
          const r = Math.max(0.020, hull * 0.265);
          return {
            rz: Math.max(0.016, r * (u < 0.28 ? 0.40 : 0.80)),
            ryTop: Math.max(0.018, r * 0.86),
            ryBot: Math.max(0.018, r * 0.72),
            yCenter: 0,
            keelBias: 0.15,
          };
        },
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#525c50', '#707b6e', '#e2e6de');
          drawGills(ctx, w, h, 0.78);
        },
        eye: [1.14, 0.01, 0.45, 0.024], // Perched right on the outer hammerhead cephalofoil wingtips!
      },
      {
        id: 'whaleShark',
        length: 3.35,
        swimAmp: 0.24,
        swimFreq: 1.28,
        waveFreq: 4.5,
        speed: 0.54,
        scale: 1.06,
        finColor: 0x264152,
        dorsalPts: [[0.18, 0], [0.02, 0.34], [-0.09, 0.32], [-0.16, 0]],
        dorsalX: -0.08,
        dorsalY: 0.27,
        pecPts: [[0.16, 0], [0.04, -0.28], [-0.20, -0.68], [-0.28, -0.62], [-0.14, -0.16], [-0.12, 0]],
        caudalPts: [[0.12, 0], [-0.20, 0.62], [-0.30, 0.70], [-0.20, 0.24], [-0.08, 0.02], [-0.18, -0.40], [-0.24, -0.44], [-0.08, -0.10]],
        profile: (u) => {
          // Broad flattened wide-mouth head tapering smoothly to muscular peduncle
          const tail = Math.pow(Math.min(1, u / 0.55), 0.90);
          const cap = u > 0.94 ? Math.pow((1 - u) / 0.06, 0.45) : 1.0;
          const headWide = u > 0.65 ? THREE.MathUtils.lerp(0.36, 0.32, (u - 0.65) / 0.35) : 0.36 * tail;
          const headFlat = u > 0.65 ? THREE.MathUtils.lerp(0.28, 0.14, (u - 0.65) / 0.35) : 0.30 * tail;
          return {
            rz: Math.max(0.022, headWide * cap),
            ryTop: Math.max(0.020, headFlat * cap),
            ryBot: Math.max(0.020, headFlat * 0.85 * cap),
            yCenter: 0,
            keelBias: 0.22,
          };
        },
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#203a4b', '#335368', '#d7e4ec');
          // Signature pale ivory-gold Whale Shark checkerboard lattice & starry spots!
          ctx.strokeStyle = 'rgba(235, 240, 224, 0.34)';
          ctx.lineWidth = 1.6;
          for (let col = 0; col < 15; col++) {
            const lx = w * (0.14 + col * 0.055);
            ctx.beginPath();
            ctx.moveTo(lx, h * 0.04);
            ctx.lineTo(lx, h * 0.46);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(246, 244, 226, 0.72)';
          for (let col = 0; col < 22; col++) {
            for (let row = 0; row < 6; row++) {
              const sx = w * (0.10 + col * 0.040) + ((row % 2) * 5);
              const sy = h * (0.06 + row * 0.075);
              ctx.beginPath();
              ctx.arc(sx, sy, 2.2 + ((col + row) % 2) * 1.1, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          drawGills(ctx, w, h, 0.76);
        },
        eye: [1.46, 0.01, 0.26, 0.022],
      },
      {
        id: 'thresher',
        length: 2.55,
        swimAmp: 0.29,
        swimFreq: 1.92,
        waveFreq: 5.5,
        speed: 0.82,
        scale: 1.0,
        finColor: 0x2a5076,
        dorsalPts: [[0.14, 0], [0.01, 0.34], [-0.08, 0.32], [-0.14, 0]],
        dorsalX: 0.14,
        dorsalY: 0.20,
        pecPts: [[0.12, 0], [0.0, -0.26], [-0.20, -0.58], [-0.26, -0.50], [-0.10, -0.10], [-0.08, 0]],
        // Unmistakable ultra-long curving scythe upper tail lobe!
        caudalPts: [
          [0.10, 0.0],
          [-0.28, 0.36],
          [-0.78, 0.62],
          [-1.36, 0.72],
          [-1.68, 0.66],
          [-1.40, 0.56],
          [-0.82, 0.44],
          [-0.24, 0.16],
          [-0.08, 0.0],
          [-0.18, -0.24],
          [-0.22, -0.26],
          [-0.06, -0.07],
        ],
        profile: (u) => {
          const hull = Math.sin(Math.pow(u, 0.76) * Math.PI);
          const r = Math.max(0.018, hull * 0.25);
          return {
            rz: Math.max(0.015, r * (u < 0.28 ? 0.42 : 0.82)),
            ryTop: Math.max(0.018, r * 0.86),
            ryBot: Math.max(0.018, r * 0.78),
            yCenter: 0,
          };
        },
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#22476d', '#3e6d99', '#e8f1f8');
          drawGills(ctx, w, h, 0.78);
        },
        eye: [1.02, 0.02, 0.12, 0.026],
      },
      {
        id: 'tiger',
        length: 2.90,
        swimAmp: 0.25,
        swimFreq: 1.56,
        waveFreq: 4.9,
        speed: 0.70,
        scale: 1.0,
        finColor: 0x555e59,
        dorsalPts: [[0.18, 0], [0.02, 0.36], [-0.09, 0.34], [-0.18, 0]],
        dorsalX: 0.14,
        dorsalY: 0.23,
        pecPts: [[0.13, 0], [0.01, -0.22], [-0.18, -0.52], [-0.24, -0.46], [-0.10, -0.12], [-0.09, 0]],
        caudalPts: [[0.10, 0], [-0.22, 0.56], [-0.34, 0.64], [-0.20, 0.22], [-0.08, 0.02], [-0.18, -0.34], [-0.24, -0.36], [-0.07, -0.09]],
        profile: (u) => {
          const hull = Math.sin(Math.pow(u, 0.78) * Math.PI);
          const blunt = u > 0.90 ? Math.pow((1 - u) / 0.10, 0.45) : 1.0;
          const r = Math.max(0.020, hull * blunt * 0.31);
          return {
            rz: Math.max(0.017, r * (u < 0.25 ? 0.42 : 0.88)),
            ryTop: Math.max(0.018, r * 0.84),
            ryBot: Math.max(0.018, r * 0.78),
            yCenter: 0,
            keelBias: 0.16,
          };
        },
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#4f5954', '#727c75', '#e4e7df');
          // Unmistakable dark vertical tiger-stripe bars along upper flanks
          ctx.fillStyle = 'rgba(30, 36, 34, 0.58)';
          for (let b = 0; b < 13; b++) {
            const bx = w * (0.18 + b * 0.048);
            const bw = 6 + (b % 3) * 2;
            ctx.beginPath();
            ctx.ellipse(bx, h * 0.25, bw, h * 0.22, 0.08, 0, Math.PI * 2);
            ctx.fill();
          }
          drawGills(ctx, w, h, 0.79);
        },
        eye: [1.18, 0.02, 0.16, 0.022],
      },
      {
        id: 'mako',
        length: 2.60,
        swimAmp: 0.23,
        swimFreq: 2.15,
        waveFreq: 5.3,
        speed: 0.92,
        scale: 0.96,
        finColor: 0x1d4b7c,
        dorsalPts: [[0.16, 0], [0.02, 0.38], [-0.07, 0.36], [-0.14, 0]],
        dorsalX: 0.16,
        dorsalY: 0.21,
        pecPts: [[0.12, 0], [0.0, -0.22], [-0.16, -0.46], [-0.22, -0.40], [-0.09, -0.10], [-0.08, 0]],
        caudalPts: [[0.10, 0], [-0.14, 0.48], [-0.24, 0.56], [-0.16, 0.18], [-0.06, 0.0], [-0.16, -0.42], [-0.22, -0.48], [-0.07, -0.10]],
        profile: (u) => {
          const hull = Math.sin(Math.pow(u, 0.82) * Math.PI);
          const sharpNose = u > 0.78 ? Math.pow((1 - u) / 0.22, 0.74) : 1.0;
          const r = Math.max(0.018, hull * sharpNose * 0.27);
          return {
            rz: Math.max(0.015, r * (u < 0.24 ? 0.44 : 0.84)),
            ryTop: Math.max(0.018, r * 0.86),
            ryBot: Math.max(0.018, r * 0.80),
            yCenter: 0,
          };
        },
        paint: (ctx, w, h) => {
          this._paintMarineCountershade(ctx, w, h, '#194575', '#2f6ea8', '#edf4fa');
          drawGills(ctx, w, h, 0.77);
        },
        eye: [1.02, 0.01, 0.12, 0.022],
      },
    ];

    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const root = new THREE.Group();
      root.rotation.order = 'YZX';
      const mats = [];

      const skinTex = this._buildMarineSkinTexture(sp.paint);
      const bodyMat = this._createMarineSwimMaterial({
        map: skinTex,
        color: 0xffffff,
        roughness: sp.id === 'mako' ? 0.24 : 0.36,
        metalness: sp.id === 'mako' ? 0.20 : 0.12,
        emissive: 0x0a1826,
        emissiveIntensity: 0.22,
        maxOp: 0.93,
        bodyLen: sp.length,
        swimAmp: sp.swimAmp,
        swimAxis: 1.0, // Horizontal S-curve lateral shark tail propulsion!
        waveFreq: sp.waveFreq,
      });
      const uniforms = bodyMat.userData.swimUniforms;
      mats.push(bodyMat);

      const bodyGeo = this._buildLoftedMarineBody(sp.length, 38, 22, sp.profile);
      root.add(new THREE.Mesh(bodyGeo, bodyMat));

      const finMat = this._createMarineSwimMaterial({
        color: sp.finColor,
        roughness: 0.32,
        metalness: 0.14,
        emissive: 0x0a1826,
        emissiveIntensity: 0.20,
        maxOp: 0.92,
        sharedUniforms: uniforms,
      });
      mats.push(finMat);

      // 1st Dorsal Fin
      const dGeo = this._buildMarineFinGeo(sp.dorsalPts, 0.026, 0.012, 0, 0, 0, sp.dorsalX, sp.dorsalY, 0);
      root.add(new THREE.Mesh(dGeo, finMat));

      // Small 2nd Dorsal Fin & Pelvic Fins (classic shark silhouette detail)
      const d2Pts = [[0.07, 0], [-0.01, 0.11], [-0.07, 0.09], [-0.09, 0]];
      const d2Geo = this._buildMarineFinGeo(d2Pts, 0.016, 0.007, 0, 0, 0, -sp.length * 0.28, 0.10, 0);
      root.add(new THREE.Mesh(d2Geo, finMat));

      const pelvPts = [[0.06, 0], [-0.02, -0.14], [-0.10, -0.13], [-0.07, 0]];
      const pvR = this._buildMarineFinGeo(pelvPts, 0.015, 0.006, -Math.PI * 0.35, 0, 0, -sp.length * 0.12, -0.12, 0.09);
      const pvL = this._buildMarineFinGeo(pelvPts, 0.015, 0.006, Math.PI * 0.35, 0, 0, -sp.length * 0.12, -0.12, -0.09);
      root.add(new THREE.Mesh(pvR, finMat));
      root.add(new THREE.Mesh(pvL, finMat));

      // Wide Sweeping Shark Pectoral Wings
      const pRight = this._buildMarineFinGeo(sp.pecPts, 0.024, 0.010, -Math.PI * 0.38, 0.12, 0.05, sp.length * 0.16, -0.12, 0.18);
      const pLeft = this._buildMarineFinGeo(sp.pecPts, 0.024, 0.010, Math.PI * 0.38, -0.12, 0.05, sp.length * 0.16, -0.12, -0.18);
      root.add(new THREE.Mesh(pRight, finMat));
      root.add(new THREE.Mesh(pLeft, finMat));

      // Vertical Asymmetric Heterocercal Shark Caudal Tail Fin (X-Y plane at x = -L/2)
      const caudalGeo = this._buildMarineFinGeo(sp.caudalPts, 0.022, 0.010, 0, 0, 0, -sp.length * 0.48, 0, 0);
      root.add(new THREE.Mesh(caudalGeo, finMat));

      // Signature Sculpted Hammerhead Cephalofoil T-Head!
      if (sp.isHammerhead) {
        const hamPts = [
          [0.14, 0.0],
          [0.12, 0.36],
          [0.06, 0.47],
          [-0.06, 0.46],
          [-0.10, 0.34],
          [-0.08, 0.08],
          [-0.08, -0.08],
          [-0.10, -0.34],
          [-0.06, -0.46],
          [0.06, -0.47],
          [0.12, -0.36],
        ];
        const hamGeo = this._buildMarineFinGeo(hamPts, 0.075, 0.026, Math.PI * 0.5, 0, 0, sp.length * 0.42, 0.01, 0);
        root.add(new THREE.Mesh(hamGeo, finMat));
      }

      // Glossy dark eyes
      this._addMarineEyePair(root, sp.eye[0], sp.eye[1], sp.eye[2], sp.eye[3], uniforms, mats);

      root.scale.setScalar(sp.scale);
      root.visible = false;
      this.sharksGroup.add(root);

      this.sharkItems.push({
        id: sp.id,
        root,
        mats,
        uniforms,
        swimFreq: sp.swimFreq,
        speed: sp.speed,
        baseScale: sp.scale,
        state: 'dormant',
        dir: i % 2 === 0 ? 1 : -1,
        x: 0,
        y: 0,
        z: -5.5,
        baseY: 0,
        bobAmp: 0.35 + (i % 3) * 0.16,
        bobFreq: 0.24 + (i % 3) * 0.06,
        phase: i * 1.35,
        swimPhase: i * 1.6,
        curYaw: 0,
        curPitch: 0,
        curRoll: 0,
        fadeAlpha: 0,
        lastHiddenSeq: i,
      });
    }

    // Activate initial 4 patrolling sharks on calm non-overlapping lanes
    const sharkLanes = [
      { x: -4.2, y: 1.65, z: -4.6, dir: 1 },
      { x: 3.6, y: -1.55, z: -6.2, dir: -1 },
      { x: -1.4, y: -0.15, z: -7.6, dir: 1 },
      { x: 6.2, y: 0.75, z: -8.6, dir: -1 },
    ];
    for (let s = 0; s < this.sharkTargetActive; s++) {
      const it = this.sharkItems[s];
      const lane = sharkLanes[s];
      it.state = 'active';
      it.dir = lane.dir;
      it.x = lane.x;
      it.baseY = lane.y;
      it.y = lane.y;
      it.z = lane.z;
      it.curYaw = lane.dir > 0 ? 0 : Math.PI;
      it.fadeAlpha = 1.0;
      it.root.visible = true;
    }

    this.sharksGroup.visible = false;
    this.scene.add(this.sharksGroup);
  }

  // GPU Vertex-Deformed Cephalopod Material with Living Shimmering Chromatophore Skin
  _createCephalopodMaterial({
    map = null,
    color = 0xffffff,
    roughness = 0.36,
    metalness = 0.08,
    emissive = 0x160c14,
    emissiveIntensity = 0.24,
    maxOp = 0.92,
    sharedUniforms = null,
    side = THREE.FrontSide,
  }) {
    const uniforms = sharedUniforms || {
      uSwimPhase: { value: 0.0 },
      uChromaPhase: { value: 0.0 },
      uChromaColor: { value: new THREE.Color('#f59e0b') },
      uChromaStrength: { value: 0.72 },
      uFlareAmt: { value: 0.24 },
      uWaveAmp: { value: 0.22 },
      uFinAmp: { value: 0.16 },
    };

    const mat = new THREE.MeshStandardMaterial({
      map,
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
      transparent: true,
      opacity: 0.0,
      depthWrite: true,
      side,
    });

    mat.customProgramCacheKey = () => 'cephalopod-drift-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSwimPhase = uniforms.uSwimPhase;
      shader.uniforms.uChromaPhase = uniforms.uChromaPhase;
      shader.uniforms.uChromaColor = uniforms.uChromaColor;
      shader.uniforms.uChromaStrength = uniforms.uChromaStrength;
      shader.uniforms.uFlareAmt = uniforms.uFlareAmt;
      shader.uniforms.uWaveAmp = uniforms.uWaveAmp;
      shader.uniforms.uFinAmp = uniforms.uFinAmp;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute vec4 aCephMeta;
          uniform float uSwimPhase;
          uniform float uFlareAmt;
          uniform float uWaveAmp;
          uniform float uFinAmp;
          varying vec3 vCephLocalPos;
          varying vec4 vCephMeta;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vCephMeta = aCephMeta;
          float cArmT = aCephMeta.x;
          float cPhase = aCephMeta.y;
          float cFinW = aCephMeta.z;
          float cKind = aCephMeta.w;

          if (cKind > 2.5) {
            // Smooth rhythmic jet-propulsion mantle breathing
            float mPulse = sin(uSwimPhase);
            float mBreath = 1.0 + mPulse * 0.072 * cFinW;
            transformed.y *= mBreath;
            transformed.z *= mBreath;
            transformed.x -= mPulse * 0.036 * cFinW;
          } else if (cKind > 1.5) {
            // Silky continuous ribbon wave along squid diamond side fins
            float finWave = sin(uSwimPhase * 2.25 - transformed.x * 5.2 + cPhase) * cFinW * uFinAmp;
            transformed.y += finWave;
          } else if (cKind > 0.5) {
            // Articulated 3D traveling wave + jet-glide billow/tuck + curling distal tips
            float armPow = cArmT * cArmT;
            float armEase = pow(max(cArmT, 0.0001), 1.32);
            vec2 radialYZ = vec2(transformed.y, transformed.z);
            float rLen = length(radialYZ);
            vec2 rDir = rLen > 0.001 ? radialYZ / rLen : vec2(cos(cPhase), sin(cPhase));
            float flarePulse = (0.30 + 0.70 * sin(uSwimPhase - cArmT * 1.45)) * uFlareAmt * armEase;
            transformed.y += rDir.x * flarePulse;
            transformed.z += rDir.y * flarePulse;

            float wY = sin(uSwimPhase * 1.18 - cArmT * 5.2 + cPhase) * uWaveAmp * armPow;
            float wZ = cos(uSwimPhase * 0.94 - cArmT * 4.4 + cPhase * 1.35) * uWaveAmp * 0.85 * armPow;
            transformed.y += wY;
            transformed.z += wZ;

            float tipCurl = smoothstep(0.58, 1.0, cArmT);
            transformed.y += sin(uSwimPhase * 0.82 + cPhase + cArmT * 3.6) * tipCurl * uWaveAmp * 0.34;
            transformed.x += (1.0 - cos(tipCurl * 0.82)) * 0.09;
          }
          vCephLocalPos = transformed;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uChromaPhase;
          uniform vec3 uChromaColor;
          uniform float uChromaStrength;
          varying vec3 vCephLocalPos;
          varying vec4 vCephMeta;

          vec2 evalCephChroma(vec3 lp, float ph) {
            float w1 = 0.5 + 0.5 * sin(lp.x * 4.3 - ph * 1.65 + sin(lp.y * 5.2 + lp.z * 5.2) * 0.95);
            float w2 = 0.5 + 0.5 * sin(lp.x * 7.6 + lp.z * 6.0 - ph * 2.30);
            float band = smoothstep(0.26, 0.92, w1 * 0.68 + w2 * 0.32);
            float irid = pow(0.5 + 0.5 * sin(lp.x * 16.0 - lp.y * 13.5 + ph * 1.95), 4.0);
            return vec2(band, irid);
          }`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec2 cephCh = evalCephChroma(vCephLocalPos, uChromaPhase);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.78 + uChromaColor * 0.42, cephCh.x * uChromaStrength * 0.24);`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec2 cephChEm = evalCephChroma(vCephLocalPos, uChromaPhase);
          float cephGlowMask = (0.30 + 0.70 * cephChEm.x) * uChromaStrength;
          totalEmissiveRadiance += uChromaColor * (cephGlowMask * 0.36 + cephChEm.y * uChromaStrength * 0.16);`
        );
    };

    mat.userData.cephUniforms = uniforms;
    mat.userData.maxOp = maxOp;
    return mat;
  }

  // 3D WORLD 31: "Deep Drift" — Natural Reef Octopuses & Reef Squids (crystal-clear swimming + living shimmering chromatophore skin)
  _initCephalopods() {
    this.cephGroup = new THREE.Group();
    this.cephItems = [];
    this.cephTargetActive = 5;
    this._cephSpawnSeq = 10;
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // Procedural Rich Natural Reef Chromatophore Skin Texture (mottled spots, organic dorsal-to-ventral shading, & sucker rows for arms)
    const createCephSkinTex = ({ dorsalTop, dorsalMid, ventral, spotDark, spotLight, isArm = false, isSquid = false }) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');

      // v (y in canvas) wraps around cross-section theta: top/dorsal around y=128, bottom/ventral around y=384
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0.00, dorsalMid);
      grad.addColorStop(0.24, dorsalTop);
      grad.addColorStop(0.48, dorsalMid);
      grad.addColorStop(0.66, ventral);
      grad.addColorStop(0.84, ventral);
      grad.addColorStop(1.00, dorsalMid);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Organic mottled reef chromatophore flecks & soft dermal dappling (deterministic pseudo-random)
      let seed = (dorsalTop.charCodeAt(1) * 73 + ventral.charCodeAt(2) * 31 + (isArm ? 19 : 7)) % 997;
      const rand = () => {
        seed = (seed * 48271) % 2147483647;
        return (seed & 0xffff) / 0xffff;
      };

      const spotCount = isSquid ? 260 : 210;
      for (let i = 0; i < spotCount; i++) {
        const sx = rand() * 512;
        const sy = rand() * 512;
        // Concentrate rich pigment spots dorsally & laterally, keep underside softer
        const ventralMask = Math.exp(-Math.pow((sy - 384) / 84, 2.0));
        if (ventralMask > 0.55 && rand() < 0.72) continue;
        const rx = (isSquid ? 3.5 : 5.0) + rand() * (isSquid ? 9.5 : 15.0);
        const ry = rx * (0.55 + rand() * 0.65);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rand() * Math.PI);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = rand() < 0.58 ? spotDark : spotLight;
        ctx.fill();
        // Subtle organic ocellus ring on occasional octopus dorsal patches
        if (!isSquid && !isArm && rand() > 0.84) {
          ctx.strokeStyle = spotLight;
          ctx.lineWidth = 2.0;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Soft natural dermal ripples / chromatophore bands
      for (let i = 0; i < 24; i++) {
        const x0 = (i / 24) * 512;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,240,224,0.06)' : 'rgba(18,8,14,0.08)';
        ctx.fillRect(x0, 0, 10, 310);
      }

      // Crisp double rows of pale ivory-cream suckers along the ventral underside of octopus arms
      if (isArm && !isSquid) {
        for (let i = 0; i < 22; i++) {
          const t = i / 22;
          const sx = 24 + t * 468;
          const r = Math.max(2.6, (1.0 - t * 0.68) * 10.5);
          for (let side = -1; side <= 1; side += 2) {
            const sy = 384 + side * (r * 1.18 + 3.0);
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(252, 238, 222, 0.88)';
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = 'rgba(120, 62, 48, 0.45)';
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(sx, sy, r * 0.44, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(168, 104, 86, 0.52)';
            ctx.fill();
          }
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Expressive Cephalopod Eye Textures (horizontal-bar pupil for octopus, pearlescent gold-rimmed obsidian for squid)
    const createCephEyeTex = (isSquid) => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      if (isSquid) {
        const g = ctx.createRadialGradient(64, 64, 16, 64, 64, 62);
        g.addColorStop(0.0, '#060812');
        g.addColorStop(0.56, '#0c1628');
        g.addColorStop(0.70, '#7dd3fc');
        g.addColorStop(0.84, '#fcd34d');
        g.addColorStop(1.0, '#1e293b');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
        ctx.beginPath();
        ctx.arc(50, 48, 9, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.fill();
      } else {
        const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 64);
        g.addColorStop(0.0, '#fef08a');
        g.addColorStop(0.45, '#d97706');
        g.addColorStop(0.82, '#7c2d12');
        g.addColorStop(1.0, '#3b150c');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
        // Iconic horizontal octopus slit pupil (cross-browser rounded pill path for Smart TV compatibility)
        ctx.fillStyle = '#09070a';
        ctx.beginPath();
        ctx.arc(32, 64, 10, Math.PI * 0.5, Math.PI * 1.5);
        ctx.lineTo(96, 54);
        ctx.arc(96, 64, 10, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(46, 52, 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,252,240,0.68)';
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    const octoEyeTex = createCephEyeTex(false);
    const squidEyeTex = createCephEyeTex(true);

    // Helper: Lofted body mesh with per-vertex aCephMeta attribute (mantle breathing on kindFlag = 3)
    const buildCephBodyGeo = (xStart, xEnd, segX, segTheta, profileFn) => {
      const verts = [];
      const uvs = [];
      const metas = [];
      const indices = [];
      const row = segTheta + 1;

      for (let i = 0; i <= segX; i++) {
        const u = i / segX; // 0 = arm crown end (-X), 1 = leading mantle apex (+X)
        const x = xStart + u * (xEnd - xStart);
        const pr = profileFn(u);
        const rz = Math.max(0.004, pr.rz);
        const ryTop = Math.max(0.004, pr.ryTop);
        const ryBot = Math.max(0.004, pr.ryBot);
        const yCenter = pr.yCenter || 0;
        const breathW = pr.breathW || 0;
        const kindFlag = breathW > 0.001 ? 3.0 : 0.0;

        for (let j = 0; j <= segTheta; j++) {
          const v = j / segTheta;
          const theta = v * Math.PI * 2.0; // 0 = +Z right, PI/2 = +Y dorsal top, PI = -Z left, 3PI/2 = -Y ventral
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);

          // Optional brow ridge bumps over octopus eyes
          const brow = (pr.browAmt || 0) * Math.pow(Math.max(0, Math.sin(theta)), 2.0) * Math.pow(Math.abs(cosT), 1.4);
          const y = yCenter + (sinT >= 0 ? (ryTop + brow) * sinT : ryBot * sinT);
          const z = rz * cosT;

          verts.push(x, y, z);
          uvs.push(u, v);
          metas.push(0.0, 0.0, breathW, kindFlag);
        }
      }

      for (let i = 0; i < segX; i++) {
        for (let j = 0; j < segTheta; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          // Outward CCW winding around +X axis
          indices.push(a, b, d, b, c, d);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aCephMeta', new THREE.Float32BufferAttribute(metas, 4));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Helper: Build a single tapered 3D arm or club-tipped feeding tentacle trailing from base toward -X
    const buildCephArmGeo = ({
      length,
      baseR,
      tipR,
      radialAng,
      rootR,
      spreadOut,
      phase,
      hasSuckers = true,
      hasClub = false,
      segLen = 30,
      segRad = 12,
    }) => {
      const verts = [];
      const uvs = [];
      const metas = [];
      const indices = [];
      const row = segRad + 1;
      const dirY = Math.sin(radialAng);
      const dirZ = Math.cos(radialAng);

      for (let i = 0; i <= segLen; i++) {
        const u = i / segLen; // 0 = head crown attachment, 1 = slender distal tip
        const cx = -0.08 - u * length;
        const arch = rootR + Math.sin(u * Math.PI * 0.78) * spreadOut + u * spreadOut * 0.35;
        const cy = dirY * arch;
        const cz = dirZ * arch;

        let rBase = baseR * Math.pow(1.0 - u, 1.08) + tipR;
        // Squid feeding-tentacle flattened oval paddle club near distal end
        let clubY = 1.0;
        let clubZ = 1.0;
        if (hasClub && u > 0.76) {
          const ct = (u - 0.76) / 0.24;
          const clubBell = Math.sin(ct * Math.PI);
          rBase += clubBell * 0.052;
          clubY = 1.0 + clubBell * 0.65;
          clubZ = 1.0 - clubBell * 0.32;
        }

        for (let j = 0; j <= segRad; j++) {
          const v = j / segRad;
          const phi = v * Math.PI * 2.0;
          // Align phi = 3PI/2 (ventral texture strip at v=0.75) toward the inner center of the crown
          const localAng = phi + radialAng - Math.PI * 0.5;
          let rr = rBase;

          // Subtle sculpted ventral double-row sucker bumps along underside of octopus arms
          if (hasSuckers && u > 0.06 && u < 0.92) {
            const innerAlign = Math.max(0.0, -Math.sin(phi));
            const twinRow = Math.pow(Math.max(0.0, Math.cos((phi - Math.PI * 1.5) * 2.6)), 2.0);
            const suckerWave = Math.pow(Math.max(0.0, Math.sin(u * 22.0 * Math.PI)), 2.0);
            rr += innerAlign * twinRow * suckerWave * rBase * 0.24;
          }

          const py = cy + Math.sin(localAng) * rr * clubY;
          const pz = cz + Math.cos(localAng) * rr * clubZ;
          verts.push(cx, py, pz);
          uvs.push(u, v);
          metas.push(u, phase, 0.0, 1.0);
        }
      }

      for (let i = 0; i < segLen; i++) {
        for (let j = 0; j < segRad; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          // Outward CCW winding along -X arm tube
          indices.push(a, d, b, b, d, c);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aCephMeta', new THREE.Float32BufferAttribute(metas, 4));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Helper: Scalloped webbed skirt connecting the bases of the 8 octopus arms
    const buildOctoSkirtGeo = () => {
      const segU = 10;
      const segV = 40;
      const verts = [];
      const uvs = [];
      const metas = [];
      const indices = [];
      const row = segV + 1;

      for (let i = 0; i <= segU; i++) {
        const u = i / segU; // 0 = crown root, 1 = scalloped outer web margin
        for (let j = 0; j <= segV; j++) {
          const v = j / segV;
          const theta = v * Math.PI * 2.0;
          const scallop = 1.0 - 0.14 * Math.pow(Math.abs(Math.sin(theta * 4.0)), 1.6) * u;
          const x = -0.04 - u * 0.44 * scallop;
          const r = 0.24 + u * 0.24 * scallop;
          const y = Math.sin(theta) * r;
          const z = Math.cos(theta) * r;
          verts.push(x, y, z);
          uvs.push(u * 0.35, v);
          metas.push(u * 0.24, theta, 0.0, 1.0);
        }
      }

      for (let i = 0; i < segU; i++) {
        for (let j = 0; j < segV; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          indices.push(a, d, b, b, d, c);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aCephMeta', new THREE.Float32BufferAttribute(metas, 4));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Helper: Broad sculpted diamond/arrow side fins for reef squids (side = +1 or -1)
    const buildSquidFinGeo = (side) => {
      const segU = 22; // along mantle length
      const segV = 10; // root to outer ribbon edge
      const verts = [];
      const uvs = [];
      const metas = [];
      const indices = [];
      const row = segV + 1;

      for (let i = 0; i <= segU; i++) {
        const u = i / segU; // 0 = rear fin attachment, 1 = leading mantle apex tip
        const x = 0.62 + u * 1.18;
        // Broad diamond/heart-shaped Caribbean/Bigfin reef squid silhouette
        const span = Math.pow(Math.sin(u * Math.PI), 0.78) * (0.64 - 0.14 * u);
        const mantleEdgeZ = Math.max(0.012, 0.26 * Math.sin((0.28 + u * 0.72) * Math.PI));

        for (let j = 0; j <= segV; j++) {
          const v = j / segV; // 0 = mantle root, 1 = outer feathered fin tip
          const z = side * (mantleEdgeZ * 0.78 + v * span);
          const y = 0.02 + Math.sin(v * Math.PI) * 0.04 - v * 0.02;
          verts.push(x, y, z);
          uvs.push(u, v * 0.45);
          metas.push(0.0, side > 0 ? 0.0 : 0.45, Math.pow(v, 1.35), 2.0);
        }
      }

      for (let i = 0; i < segU; i++) {
        for (let j = 0; j < segV; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          if (side > 0) indices.push(a, d, b, b, d, c);
          else indices.push(a, b, d, b, c, d);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aCephMeta', new THREE.Float32BufferAttribute(metas, 4));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Shared Sculpted Geometries for Octopuses & Squids
    const octoBodyGeo = buildCephBodyGeo(-0.12, 1.56, 36, 26, (u) => {
      // u=0 arm crown -> u=0.20 expressive eye head -> u=0.34 neck -> u=0.68 bulbous mantle -> u=1.0 apex
      if (u < 0.34) {
        const k = u / 0.34;
        const headSwell = Math.sin(k * Math.PI);
        return {
          rz: 0.25 + headSwell * 0.11,
          ryTop: 0.25 + headSwell * 0.12,
          ryBot: 0.22 + headSwell * 0.04,
          yCenter: 0.02 * headSwell,
          browAmt: Math.exp(-Math.pow((k - 0.56) / 0.24, 2.0)) * 0.085,
          breathW: 0.0,
        };
      }
      const m = (u - 0.34) / 0.66;
      const sac = Math.pow(Math.sin(m * Math.PI), 0.72);
      const neckBlend = 1.0 - THREE.MathUtils.smoothstep(m, 0.0, 0.24);
      return {
        rz: 0.23 * neckBlend + sac * 0.50,
        ryTop: 0.24 * neckBlend + sac * 0.57,
        ryBot: 0.21 * neckBlend + sac * 0.35,
        yCenter: Math.sin(m * Math.PI) * 0.13,
        browAmt: 0.0,
        breathW: Math.sin(m * Math.PI),
      };
    });
    const octoSkirtGeo = buildOctoSkirtGeo();
    const octoArmGeos = [];
    for (let a = 0; a < 8; a++) {
      const radialAng = ((a + 0.5) / 8) * Math.PI * 2.0;
      const isUpper = Math.sin(radialAng) > 0;
      octoArmGeos.push(
        buildCephArmGeo({
          length: isUpper ? 2.68 : 2.42,
          baseR: 0.138,
          tipR: 0.012,
          radialAng,
          rootR: 0.23,
          spreadOut: isUpper ? 0.42 : 0.34,
          phase: a * 0.92,
          hasSuckers: true,
          hasClub: false,
          segLen: 30,
          segRad: 12,
        })
      );
    }

    const squidBodyGeo = buildCephBodyGeo(-0.22, 1.84, 38, 24, (u) => {
      if (u < 0.24) {
        const k = u / 0.24;
        const headBulb = Math.sin(k * Math.PI);
        return {
          rz: 0.16 + headBulb * 0.095,
          ryTop: 0.15 + headBulb * 0.085,
          ryBot: 0.15 + headBulb * 0.075,
          yCenter: 0.0,
          breathW: 0.0,
        };
      }
      const m = (u - 0.24) / 0.76;
      const collarFlare = Math.exp(-Math.pow((m - 0.05) / 0.08, 2.0)) * 0.045;
      const torpedo = Math.pow(Math.sin(Math.pow(m, 0.76) * Math.PI), 0.68);
      return {
        rz: 0.012 + torpedo * 0.29 + collarFlare,
        ryTop: 0.012 + torpedo * 0.25 + collarFlare * 0.85,
        ryBot: 0.012 + torpedo * 0.24 + collarFlare * 0.85,
        yCenter: 0.0,
        breathW: Math.sin(m * Math.PI),
      };
    });
    const squidFinLGeo = buildSquidFinGeo(1);
    const squidFinRGeo = buildSquidFinGeo(-1);
    const squidArmGeos = [];
    for (let a = 0; a < 8; a++) {
      const radialAng = ((a + 0.5) / 8) * Math.PI * 2.0;
      squidArmGeos.push(
        buildCephArmGeo({
          length: 1.08 + (a % 2) * 0.14,
          baseR: 0.068,
          tipR: 0.009,
          radialAng,
          rootR: 0.125,
          spreadOut: 0.12,
          phase: a * 0.78,
          hasSuckers: false,
          hasClub: false,
          segLen: 20,
          segRad: 10,
        })
      );
    }
    const squidTentacleGeos = [
      buildCephArmGeo({
        length: 1.98,
        baseR: 0.042,
        tipR: 0.010,
        radialAng: -0.45,
        rootR: 0.11,
        spreadOut: 0.20,
        phase: 2.1,
        hasSuckers: false,
        hasClub: true,
        segLen: 26,
        segRad: 10,
      }),
      buildCephArmGeo({
        length: 1.98,
        baseR: 0.042,
        tipR: 0.010,
        radialAng: Math.PI + 0.45,
        rootR: 0.11,
        spreadOut: 0.20,
        phase: 5.2,
        hasSuckers: false,
        hasClub: true,
        segLen: 26,
        segRad: 10,
      }),
    ];

    const octoEyeGeo = new THREE.SphereGeometry(0.115, 16, 12);
    const squidEyeGeo = new THREE.SphereGeometry(0.102, 16, 12);

    // 6 Natural Rich Reef Cephalopod Varieties (3 Octopuses + 3 Reef Squids)
    const cephSpecs = [
      {
        id: 'pacificOctopus',
        isSquid: false,
        scale: 1.18,
        speed: 0.94,
        swimFreq: 0.62,
        chromaSpeed: 0.85,
        chromaColor: '#fb923c',
        chromaStrength: 0.68,
        dorsalTop: '#9a3412',
        dorsalMid: '#c2410c',
        ventral: '#f3cfb4',
        spotDark: 'rgba(84, 24, 12, 0.56)',
        spotLight: 'rgba(251, 191, 136, 0.42)',
        emissive: 0x260d06,
      },
      {
        id: 'caribbeanSquid',
        isSquid: true,
        scale: 1.12,
        speed: 1.24,
        swimFreq: 0.86,
        chromaSpeed: 1.15,
        chromaColor: '#f59e0b',
        chromaStrength: 0.74,
        dorsalTop: '#883430',
        dorsalMid: '#c26d5c',
        ventral: '#efe0d2',
        spotDark: 'rgba(96, 26, 24, 0.52)',
        spotLight: 'rgba(252, 211, 160, 0.45)',
        emissive: 0x1e0e10,
      },
      {
        id: 'indigoOctopus',
        isSquid: false,
        scale: 1.14,
        speed: 0.88,
        swimFreq: 0.58,
        chromaSpeed: 0.92,
        chromaColor: '#a78bfa',
        chromaStrength: 0.72,
        dorsalTop: '#312e81',
        dorsalMid: '#6b2158',
        ventral: '#e5d4e2',
        spotDark: 'rgba(38, 16, 56, 0.60)',
        spotLight: 'rgba(216, 160, 218, 0.42)',
        emissive: 0x140b24,
      },
      {
        id: 'bigfinSquid',
        isSquid: true,
        scale: 1.08,
        speed: 1.30,
        swimFreq: 0.92,
        chromaSpeed: 1.25,
        chromaColor: '#38bdf8',
        chromaStrength: 0.76,
        dorsalTop: '#1e3a6d',
        dorsalMid: '#4c3a7a',
        ventral: '#dbe8f0',
        spotDark: 'rgba(20, 32, 74, 0.55)',
        spotLight: 'rgba(147, 197, 253, 0.46)',
        emissive: 0x0b162a,
      },
      {
        id: 'crimsonSquid',
        isSquid: true,
        scale: 1.16,
        speed: 1.18,
        swimFreq: 0.82,
        chromaSpeed: 1.05,
        chromaColor: '#fb7185',
        chromaStrength: 0.74,
        dorsalTop: '#7f1d2d',
        dorsalMid: '#b4482c',
        ventral: '#f0d8c4',
        spotDark: 'rgba(72, 14, 22, 0.58)',
        spotLight: 'rgba(253, 186, 116, 0.44)',
        emissive: 0x220a10,
      },
      {
        id: 'ochreOctopus',
        isSquid: false,
        scale: 1.12,
        speed: 0.90,
        swimFreq: 0.60,
        chromaSpeed: 0.88,
        chromaColor: '#eab308',
        chromaStrength: 0.70,
        dorsalTop: '#784212',
        dorsalMid: '#b97722',
        ventral: '#f5e2bf',
        spotDark: 'rgba(66, 30, 8, 0.58)',
        spotLight: 'rgba(253, 224, 142, 0.46)',
        emissive: 0x201305,
      },
    ];

    for (let i = 0; i < cephSpecs.length; i++) {
      const sp = cephSpecs[i];
      const root = new THREE.Group();
      const mats = [];

      const uniforms = {
        uSwimPhase: { value: i * 1.4 },
        uChromaPhase: { value: i * 2.1 },
        uChromaColor: { value: new THREE.Color(sp.chromaColor) },
        uChromaStrength: { value: sp.chromaStrength },
        uFlareAmt: { value: sp.isSquid ? 0.085 : 0.25 },
        uWaveAmp: { value: sp.isSquid ? 0.13 : 0.24 },
        uFinAmp: { value: sp.isSquid ? 0.17 : 0.0 },
      };

      const bodyTex = createCephSkinTex({
        dorsalTop: sp.dorsalTop,
        dorsalMid: sp.dorsalMid,
        ventral: sp.ventral,
        spotDark: sp.spotDark,
        spotLight: sp.spotLight,
        isArm: false,
        isSquid: sp.isSquid,
      });

      const bodyMat = this._createCephalopodMaterial({
        map: bodyTex,
        color: 0xffffff,
        roughness: sp.isSquid ? 0.28 : 0.38,
        metalness: sp.isSquid ? 0.12 : 0.06,
        emissive: sp.emissive,
        emissiveIntensity: 0.28,
        maxOp: sp.isSquid ? 0.90 : 0.94,
        sharedUniforms: uniforms,
      });
      mats.push(bodyMat);

      if (sp.isSquid) {
        const bodyMesh = new THREE.Mesh(squidBodyGeo, bodyMat);
        root.add(bodyMesh);

        const finMat = this._createCephalopodMaterial({
          map: bodyTex,
          color: 0xf4f0ec,
          roughness: 0.24,
          metalness: 0.14,
          emissive: sp.emissive,
          emissiveIntensity: 0.34,
          maxOp: 0.80,
          sharedUniforms: uniforms,
          side: THREE.DoubleSide,
        });
        mats.push(finMat);
        root.add(new THREE.Mesh(squidFinLGeo, finMat));
        root.add(new THREE.Mesh(squidFinRGeo, finMat));

        for (let a = 0; a < squidArmGeos.length; a++) {
          root.add(new THREE.Mesh(squidArmGeos[a], bodyMat));
        }
        for (let tIdx = 0; tIdx < squidTentacleGeos.length; tIdx++) {
          root.add(new THREE.Mesh(squidTentacleGeos[tIdx], bodyMat));
        }

        const eyeMat = new THREE.MeshStandardMaterial({
          map: squidEyeTex,
          roughness: 0.10,
          metalness: 0.22,
          emissive: 0x0c1b2a,
          emissiveIntensity: 0.32,
          transparent: true,
          opacity: 0.0,
          depthWrite: true,
        });
        eyeMat.userData.maxOp = 0.96;
        mats.push(eyeMat);
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(squidEyeGeo, eyeMat);
          eye.position.set(0.05, 0.02, side * 0.21);
          eye.rotation.y = side > 0 ? 0 : Math.PI;
          root.add(eye);
        }
      } else {
        const armTex = createCephSkinTex({
          dorsalTop: sp.dorsalTop,
          dorsalMid: sp.dorsalMid,
          ventral: sp.ventral,
          spotDark: sp.spotDark,
          spotLight: sp.spotLight,
          isArm: true,
          isSquid: false,
        });
        const armMat = this._createCephalopodMaterial({
          map: armTex,
          color: 0xffffff,
          roughness: 0.40,
          metalness: 0.05,
          emissive: sp.emissive,
          emissiveIntensity: 0.26,
          maxOp: 0.94,
          sharedUniforms: uniforms,
        });
        const skirtMat = this._createCephalopodMaterial({
          map: bodyTex,
          color: 0xffffff,
          roughness: 0.36,
          metalness: 0.06,
          emissive: sp.emissive,
          emissiveIntensity: 0.26,
          maxOp: 0.86,
          sharedUniforms: uniforms,
          side: THREE.DoubleSide,
        });
        mats.push(armMat, skirtMat);

        root.add(new THREE.Mesh(octoBodyGeo, bodyMat));
        root.add(new THREE.Mesh(octoSkirtGeo, skirtMat));
        for (let a = 0; a < octoArmGeos.length; a++) {
          root.add(new THREE.Mesh(octoArmGeos[a], armMat));
        }

        const eyeMat = new THREE.MeshStandardMaterial({
          map: octoEyeTex,
          roughness: 0.14,
          metalness: 0.14,
          emissive: 0x261408,
          emissiveIntensity: 0.28,
          transparent: true,
          opacity: 0.0,
          depthWrite: true,
        });
        eyeMat.userData.maxOp = 0.96;
        mats.push(eyeMat);
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(octoEyeGeo, eyeMat);
          eye.position.set(0.22, 0.25, side * 0.26);
          eye.rotation.y = side > 0 ? 0 : Math.PI;
          root.add(eye);
        }
      }

      root.scale.setScalar(sp.scale);
      root.visible = false;
      this.cephGroup.add(root);

      this.cephItems.push({
        id: sp.id,
        isSquid: sp.isSquid,
        root,
        mats,
        uniforms,
        baseChromaColor: new THREE.Color(sp.chromaColor),
        swimFreq: sp.swimFreq,
        chromaSpeed: sp.chromaSpeed,
        speed: sp.speed,
        baseScale: sp.scale,
        state: 'dormant',
        dir: i % 2 === 0 ? 1 : -1,
        x: 0,
        y: 0,
        z: -6.0,
        baseY: 0,
        bobAmp: sp.isSquid ? 0.34 : 0.52,
        bobFreq: sp.isSquid ? 0.28 : 0.21,
        phase: i * 1.45,
        swimPhase: i * 1.65,
        chromaPhase: i * 2.2,
        curYaw: 0,
        curPitch: 0,
        curRoll: 0,
        fadeAlpha: 0,
        lastHiddenSeq: i,
      });
    }

    // Activate initial 5 natural reef cephalopods (2 Octopuses + 3 Squids) on well-separated depth & height lanes
    const cephLanes = [
      { x: -3.8, y:  0.65, z: -4.6, dir:  1 }, // Giant Pacific Octopus
      { x:  4.2, y:  2.20, z: -5.5, dir: -1 }, // Caribbean Reef Squid
      { x:  2.8, y: -1.35, z: -6.2, dir: -1 }, // Royal Indigo Octopus
      { x: -5.4, y: -2.25, z: -7.5, dir:  1 }, // Opalescent Bigfin Squid
      { x:  0.6, y:  1.45, z: -8.5, dir:  1 }, // Crimson-Ochre Squid
    ];
    for (let s = 0; s < this.cephTargetActive; s++) {
      const it = this.cephItems[s];
      const lane = cephLanes[s];
      it.state = 'active';
      it.dir = lane.dir;
      it.x = lane.x;
      it.baseY = lane.y;
      it.y = lane.y;
      it.z = lane.z;
      it.curYaw = lane.dir > 0 ? 0 : Math.PI;
      it.fadeAlpha = 1.0;
      it.root.visible = true;
    }

    this.cephGroup.visible = false;
    this.scene.add(this.cephGroup);
  }

  // Helper: Organic free-wandering drift with smooth edge wrap + soft pairwise repulsion (strict zero overlap)
  _stepFreeWandering(items, dt, t, halfW, halfH, basePad, hasBgMoon, moonX, moonY) {
    const wrapW = halfW + 1.45;
    const wrapH = halfH + 1.25;

    // 1. Gentle organic meandering & velocity integration
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      a.vx += Math.sin(t * a.wanderFreq + a.phase) * 0.055 * dt;
      a.vy += Math.cos(t * a.wanderFreq * 0.89 + a.phase * 1.3) * 0.055 * dt;

      // Softly steer around Layer 1 sky moon whenever present
      if (hasBgMoon) {
        const mdx = a.x - moonX;
        const mdy = a.y - moonY;
        const md = Math.hypot(mdx, mdy) || 0.001;
        const moonClear = a.radius + 2.45;
        if (md < moonClear) {
          const push = (moonClear - md) / moonClear;
          a.vx += (mdx / md) * push * 0.95 * dt;
          a.vy += (mdy / md) * push * 0.95 * dt;
        }
      }
    }

    // 2. Pairwise personal-space repulsion so wandering items curve around each other and NEVER overlap
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      for (let j = i + 1; j < items.length; j++) {
        const b = items[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.hypot(dx, dy) || 0.001;
        const minSep = a.radius + b.radius + basePad;
        if (dist < minSep) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minSep - dist) / minSep;
          const steer = overlap * 0.90 * dt;
          a.vx += nx * steer;
          a.vy += ny * steer;
          b.vx -= nx * steer;
          b.vy -= ny * steer;

          // Gentle positional cushion if very close so silhouettes stay cleanly separated
          if (dist < minSep * 0.86) {
            const sepPush = (minSep * 0.86 - dist) * 0.22;
            a.x += nx * sepPush;
            a.y += ny * sepPush;
            b.x -= nx * sepPush;
            b.y -= ny * sepPush;
          }
        }
      }
    }

    // 3. Speed normalization, position advance, smooth off-screen wrap & edge fade computation
    for (let i = 0; i < items.length; i++) {
      const a = items[i];
      const curSpd = Math.hypot(a.vx, a.vy) || 0.001;
      const targetSpd = THREE.MathUtils.lerp(curSpd, a.speed, Math.min(1.0, dt * 1.4));
      a.vx = (a.vx / curSpd) * targetSpd;
      a.vy = (a.vy / curSpd) * targetSpd;

      a.x += a.vx * dt;
      a.y += a.vy * dt;

      if (a.x > wrapW) {
        a.x = -wrapW + 0.15;
        a.y = (Math.random() - 0.5) * halfH * 1.65;
      } else if (a.x < -wrapW) {
        a.x = wrapW - 0.15;
        a.y = (Math.random() - 0.5) * halfH * 1.65;
      }
      if (a.y > wrapH) {
        a.y = -wrapH + 0.15;
        a.x = (Math.random() - 0.5) * halfW * 1.65;
      } else if (a.y < -wrapH) {
        a.y = wrapH - 0.15;
        a.x = (Math.random() - 0.5) * halfW * 1.65;
      }

      const marginX = wrapW - Math.abs(a.x);
      const marginY = wrapH - Math.abs(a.y);
      const minMargin = Math.min(marginX, marginY);
      a.edgeFade = THREE.MathUtils.smoothstep(minMargin, 0.0, 1.35);
    }
  }

  _emitTitle(force = false) {
    if (!this.onTitleChange) return;
    const activePalIdx = this.paletteClock.blend > 0.55 ? this.paletteClock.next : this.paletteClock.current;
    const activeShaderId = this.canvasClock.blend > 0.55 ? this.canvasClock.next.shader : this.canvasClock.current.shader;
    const activeWorldId = this.subjectClock.blend > 0.55 ? this.subjectClock.next.world3d : this.subjectClock.current.world3d;

    const pal = PALETTES[activePalIdx];
    const shaderMeta = SHADER_WORLDS[activeShaderId];
    const world3dMeta = THREE_WORLDS[activeWorldId];
    const modeName = MODE_NAMES[this.modeNameIdx % MODE_NAMES.length];

    // Prefer the active Layer 3 Subject noun unless Open Vista is shining solo;
    // when dedicated multi-theme backdrops (Seasons / Heartflow) are active, display their signature theme name
    const noun = world3dMeta.id === 5 ? shaderMeta.noun : world3dMeta.noun;
    const dedicatedName = shaderMeta.isSpectralVortex ? 'Seasons' : (shaderMeta.isHeartVortex ? 'Heartflow' : null);
    const subtitle = dedicatedName
      ? (world3dMeta.id === 5 ? dedicatedName : `${dedicatedName} · ${noun}`)
      : `${pal.mood} ${noun}`;
    const key = `${modeName}|${subtitle}`;

    if (force || key !== this.lastTitleKey) {
      this.lastTitleKey = key;
      this.onTitleChange({ modeName, subtitle, paletteName: dedicatedName || pal.name });
    }
  }

  getCurrentTitle() {
    const pal = PALETTES[this.paletteClock.current];
    const modeName = MODE_NAMES[this.modeNameIdx % MODE_NAMES.length];
    const world3dMeta = THREE_WORLDS[this.subjectClock.current.world3d];
    const shaderMeta = SHADER_WORLDS[this.canvasClock.current.shader];
    const noun = world3dMeta.id === 5 ? shaderMeta.noun : world3dMeta.noun;
    const dedicatedName = shaderMeta.isSpectralVortex ? 'Seasons' : (shaderMeta.isHeartVortex ? 'Heartflow' : null);
    const subtitle = dedicatedName
      ? (world3dMeta.id === 5 ? dedicatedName : `${dedicatedName} · ${noun}`)
      : `${pal.mood} ${noun}`;
    return { modeName, subtitle };
  }

  nudgeNext() {
    // Gently fast-forward the Top Subject into its fade, plus alternate nudging Canvas or Atmosphere
    // so manual exploration feels immediate while preserving the asynchronous polyrhythmic drift
    const subjHold = Math.max(this.subjectClock.duration - this.subjectClock.fadeSec, 1.0);
    if (this.subjectClock.elapsed < subjHold) {
      this.subjectClock.elapsed = subjHold + 0.25;
    }

    this.nudgeParity = (this.nudgeParity + 1) % 3;
    if (this.nudgeParity === 0) {
      const canHold = Math.max(this.canvasClock.duration - this.canvasClock.fadeSec, 1.0);
      if (this.canvasClock.elapsed < canHold) this.canvasClock.elapsed = canHold + 0.25;
    } else if (this.nudgeParity === 1) {
      const atmHold = Math.max(this.atmosClock.duration - this.atmosClock.fadeSec, 1.0);
      if (this.atmosClock.elapsed < atmHold) this.atmosClock.elapsed = atmHold + 0.25;
    } else {
      const palHold = Math.max(this.paletteClock.duration - this.paletteClock.fadeSec, 1.0);
      if (this.paletteClock.elapsed < palHold) this.paletteClock.elapsed = palHold + 0.25;
    }
    this.nudgeBoost = 1.0;
  }

  setFullFrameMode(enabled) {
    this.fullFrameMode = Boolean(enabled);
  }

  getLayerTimings() {
    return {
      canvas: this.clockSpecs.canvas.baseSec,
      atmos: this.clockSpecs.atmos.baseSec,
      subject: this.clockSpecs.subject.baseSec,
      palette: this.clockSpecs.palette.baseSec,
    };
  }

  setLayerTimings(partial = {}) {
    const entries = [
      ['canvas', this.canvasClock],
      ['atmos', this.atmosClock],
      ['subject', this.subjectClock],
      ['palette', this.paletteClock],
    ];
    for (const [key, clockObj] of entries) {
      if (partial[key] === undefined || partial[key] === null) continue;
      const nextSpec = makeClockSpecFromBase(partial[key], key);
      this.clockSpecs[key] = nextSpec;
      const prevRatio = THREE.MathUtils.clamp(clockObj.elapsed / Math.max(clockObj.duration, 1.0), 0, 0.99);
      const nextDur = rollClockDuration(nextSpec);
      clockObj.duration = nextDur;
      clockObj.fadeSec = nextSpec.fadeSec;
      clockObj.elapsed = prevRatio * nextDur;
      const holdSec = Math.max(clockObj.duration - clockObj.fadeSec, 1.0);
      if (clockObj.elapsed <= holdSec) {
        clockObj.blend = 0.0;
      } else {
        const t = (clockObj.elapsed - holdSec) / Math.max(clockObj.fadeSec, 0.001);
        clockObj.blend = THREE.MathUtils.smootherstep(THREE.MathUtils.clamp(t, 0, 1), 0, 1);
      }
    }
  }

  _pushClockHistory(clockObj) {
    if (!Array.isArray(clockObj.history)) clockObj.history = [];
    clockObj.history.push(clockObj.current);
    if (clockObj.history.length > 24) clockObj.history.shift();
  }

  advanceLayer(layerKey) {
    if (layerKey === 'canvas') {
      this._pushClockHistory(this.canvasClock);
      this.canvasClock.current = this.canvasClock.next;
      this.canvasClock.next = this._makeCanvasState(this.canvasDeck.next((id) => id === this.canvasClock.current.shader));
      this.canvasClock.duration = rollClockDuration(this.clockSpecs.canvas);
      this.canvasClock.fadeSec = this.clockSpecs.canvas.fadeSec;
      this.canvasClock.elapsed = 0;
      this.canvasClock.blend = 0;
      this._emitTitle(false);
    } else if (layerKey === 'atmos') {
      this._pushClockHistory(this.atmosClock);
      this.atmosClock.current = this.atmosClock.next;
      this.atmosClock.next = this.atmosDeck.next((a) => a === this.atmosClock.current);
      this.atmosClock.duration = rollClockDuration(this.clockSpecs.atmos);
      this.atmosClock.fadeSec = this.clockSpecs.atmos.fadeSec;
      this.atmosClock.elapsed = 0;
      this.atmosClock.blend = 0;
    } else if (layerKey === 'subject') {
      this._pushClockHistory(this.subjectClock);
      this.subjectClock.current = this.subjectClock.next;
      this.subjectClock.next = this._makeSubjectState(
        this.subjectDeck.next((id) => id === this.subjectClock.current.world3d),
        this.subjectClock.current.endZoneIdx
      );
      this.subjectClock.duration = rollClockDuration(this.clockSpecs.subject);
      this.subjectClock.fadeSec = this.clockSpecs.subject.fadeSec;
      this.subjectClock.elapsed = 0;
      this.subjectClock.blend = 0;
      this.stepCounter += 1;
      this.modeNameIdx = (this.modeNameIdx + 1) % MODE_NAMES.length;
      this._emitTitle(false);
    } else if (layerKey === 'palette') {
      this._pushClockHistory(this.paletteClock);
      this.paletteClock.current = this.paletteClock.next;
      this.paletteClock.next = this.paletteDeck.next((idx) => PALETTES[idx].family === PALETTES[this.paletteClock.current].family);
      this.paletteClock.duration = rollClockDuration(this.clockSpecs.palette);
      this.paletteClock.fadeSec = this.clockSpecs.palette.fadeSec;
      this.paletteClock.elapsed = 0;
      this.paletteClock.blend = 0;
      this._emitTitle(false);
    }
  }

  retreatLayer(layerKey) {
    if (layerKey === 'canvas') {
      if (!this.canvasClock.history || this.canvasClock.history.length === 0) return false;
      const prev = this.canvasClock.history.pop();
      this.canvasDeck.pushFront(this.canvasClock.next.shader);
      this.canvasClock.next = this.canvasClock.current;
      this.canvasClock.current = prev;
      this.canvasClock.duration = rollClockDuration(this.clockSpecs.canvas);
      this.canvasClock.fadeSec = this.clockSpecs.canvas.fadeSec;
      this.canvasClock.elapsed = 0;
      this.canvasClock.blend = 0;
      this._emitTitle(false);
      return true;
    }
    if (layerKey === 'atmos') {
      if (!this.atmosClock.history || this.atmosClock.history.length === 0) return false;
      const prev = this.atmosClock.history.pop();
      this.atmosDeck.pushFront(this.atmosClock.next);
      this.atmosClock.next = this.atmosClock.current;
      this.atmosClock.current = prev;
      this.atmosClock.duration = rollClockDuration(this.clockSpecs.atmos);
      this.atmosClock.fadeSec = this.clockSpecs.atmos.fadeSec;
      this.atmosClock.elapsed = 0;
      this.atmosClock.blend = 0;
      return true;
    }
    if (layerKey === 'subject') {
      if (!this.subjectClock.history || this.subjectClock.history.length === 0) return false;
      const prev = this.subjectClock.history.pop();
      this.subjectDeck.pushFront(this.subjectClock.next.world3d);
      this.subjectClock.next = this.subjectClock.current;
      this.subjectClock.current = prev;
      this.subjectClock.duration = rollClockDuration(this.clockSpecs.subject);
      this.subjectClock.fadeSec = this.clockSpecs.subject.fadeSec;
      this.subjectClock.elapsed = 0;
      this.subjectClock.blend = 0;
      this._emitTitle(false);
      return true;
    }
    if (layerKey === 'palette') {
      if (!this.paletteClock.history || this.paletteClock.history.length === 0) return false;
      const prev = this.paletteClock.history.pop();
      this.paletteDeck.pushFront(this.paletteClock.next);
      this.paletteClock.next = this.paletteClock.current;
      this.paletteClock.current = prev;
      this.paletteClock.duration = rollClockDuration(this.clockSpecs.palette);
      this.paletteClock.fadeSec = this.clockSpecs.palette.fadeSec;
      this.paletteClock.elapsed = 0;
      this.paletteClock.blend = 0;
      this._emitTitle(false);
      return true;
    }
    return false;
  }

  getLayerStates() {
    const shaderName = (id) => SHADER_WORLDS[id]?.noun || `Canvas ${id}`;
    const atmosName = (k) => ATMOS_LABELS[k] || k;
    const subjectName = (id) => THREE_WORLDS[id]?.noun || `World ${id}`;
    const palName = (id) => PALETTES[id]?.name || `Palette ${id}`;

    const buildInfo = (key, orderLabel, name, clockObj, spec, curName, nextName, peekRaw, mapFn, totalCount) => {
      const duration = Math.max(clockObj.duration, 1.0);
      const progress = THREE.MathUtils.clamp(clockObj.elapsed / duration, 0, 1);
      const holdFrac = THREE.MathUtils.clamp((duration - clockObj.fadeSec) / duration, 0.5, 0.96);
      return {
        key,
        orderLabel,
        name,
        currentName: curName,
        nextName,
        queueNames: peekRaw.map(mapFn),
        canGoBack: Array.isArray(clockObj.history) && clockObj.history.length > 0,
        totalCount,
        baseSec: spec.baseSec,
        duration,
        elapsed: clockObj.elapsed,
        fadeSec: clockObj.fadeSec,
        progress,
        holdFrac,
        inFade: clockObj.blend > 0.01,
        blend: clockObj.blend,
      };
    };

    const curCanvasLabel = shaderName(this.canvasClock.current.shader);

    return [
      buildInfo(
        'canvas',
        'LAYER 1',
        'Backdrop Canvas',
        this.canvasClock,
        this.clockSpecs.canvas,
        curCanvasLabel,
        shaderName(this.canvasClock.next.shader),
        this.canvasDeck.peek(2),
        shaderName,
        SHADER_WORLDS.length
      ),
      buildInfo(
        'atmos',
        'LAYER 2',
        'Atmosphere',
        this.atmosClock,
        this.clockSpecs.atmos,
        atmosName(this.atmosClock.current),
        atmosName(this.atmosClock.next),
        this.atmosDeck.peek(2),
        atmosName,
        ATMOS_TYPES.length
      ),
      buildInfo(
        'subject',
        'LAYER 3',
        '3D Subjects',
        this.subjectClock,
        this.clockSpecs.subject,
        subjectName(this.subjectClock.current.world3d),
        subjectName(this.subjectClock.next.world3d),
        this.subjectDeck.peek(2),
        subjectName,
        THREE_WORLDS.length
      ),
      buildInfo(
        'palette',
        'CLOCK 4',
        'Color Palette',
        this.paletteClock,
        this.clockSpecs.palette,
        palName(this.paletteClock.current),
        palName(this.paletteClock.next),
        this.paletteDeck.peek(2),
        palName,
        PALETTES.length
      ),
    ];
  }

  start() {
    if (this.isRunning || this.isDisposed) return;
    this.isRunning = true;
    this.perfWarmupSec = 0;
    this.perfWindowSec = 0;
    this.perfWindowFrames = 0;
    this._lastFrameMs = performance.now();
    this._handleResize();
    if (this.isSoftwareGl) {
      this._afterDraw(this._tick);
    } else {
      this.frameId = requestAnimationFrame(this._tick);
    }
  }

  pause() {
    this.isRunning = false;
    this._lastFrameMs = 0;
    if (this.frameId) {
      cancelAnimationFrame(this.frameId);
      clearTimeout(this.frameId);
      this.frameId = 0;
    }
  }

  _handleResize() {
    if (this.isDisposed) return;
    const w = window.innerWidth;
    const h = Math.max(window.innerHeight, 1);
    const pr = this.currentScale;
    if (this._lastResizeW === w && this._lastResizeH === h && this._lastResizePr === pr) {
      return;
    }
    this._lastResizeW = w;
    this._lastResizeH = h;
    this._lastResizePr = pr;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.backdropMat.uniforms.uResolution.value.set(w, h);
    if (this.pondRippleMat) {
      this.pondRippleMat.uniforms.uResolution.value.set(w, h);
    }
  }

  _afterDraw(cb) {
    const gl = this.renderer.getContext();
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!this.isRunning || this.isDisposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  _update(rawDt) {
    // Silent automatic dynamic resolution & shader quality monitor
    this._monitorPerformance(rawDt);

    const safeDt = Math.min(rawDt, 0.12);
    this.elapsed += safeDt;
    this.warpClock += safeDt;
    this.shaderQuality = THREE.MathUtils.damp(this.shaderQuality, this.targetShaderQuality, 1.2, safeDt);

    // Smooth manual nudge multiplier (gently glides active fades forward over ~2.5s)
    let clockScale = 1.0;
    if (this.nudgeBoost > 0.001) {
      clockScale = THREE.MathUtils.lerp(1.0, 6.5, this.nudgeBoost);
      this.nudgeBoost = THREE.MathUtils.damp(this.nudgeBoost, 0, 1.25, safeDt);
    }
    const layerDt = safeDt * clockScale;

    // Advance all 4 Asynchronous Polyrhythmic Shuffled Clocks independently
    let titleDirty = false;
    if (this._advanceAsyncClock(
      this.canvasClock,
      layerDt,
      this.clockSpecs.canvas,
      (cur) => this._makeCanvasState(this.canvasDeck.next((id) => id === cur.shader))
    )) {
      titleDirty = true;
    }

    this._advanceAsyncClock(
      this.atmosClock,
      layerDt,
      this.clockSpecs.atmos,
      (cur) => this.atmosDeck.next((a) => a === cur)
    );

    if (this._advanceAsyncClock(
      this.subjectClock,
      layerDt,
      this.clockSpecs.subject,
      (cur) => this._makeSubjectState(this.subjectDeck.next((id) => id === cur.world3d), cur.endZoneIdx),
      () => {
        this.stepCounter += 1;
        this.modeNameIdx = (this.modeNameIdx + 1) % MODE_NAMES.length;
        this.nudgeBoost = 0;
      }
    )) {
      titleDirty = true;
    }

    if (this._advanceAsyncClock(
      this.paletteClock,
      layerDt,
      this.clockSpecs.palette,
      (cur) => this.paletteDeck.next((idx) => PALETTES[idx].family === PALETTES[cur].family)
    )) {
      titleDirty = true;
    }

    if (titleDirty) this._emitTitle(false);

    const smoothCanvas = this.canvasClock.blend;
    const smoothAtmos = this.atmosClock.blend;
    const smoothSubject = this.subjectClock.blend;
    const smoothPal = this.paletteClock.blend;

    // 1. Interpolate Cosine Color Palette vectors & 3D scene lights (Clock 4)
    const pA = PALETTES[this.paletteClock.current];
    const pB = PALETTES[this.paletteClock.next];
    this._curPalA.lerpVectors(pA.a, pB.a, smoothPal);
    this._curPalB.lerpVectors(pA.b, pB.b, smoothPal);
    this._curPalC.lerpVectors(pA.c, pB.c, smoothPal);
    this._curPalD.lerpVectors(pA.d, pB.d, smoothPal);

    this._curKey.copy(pA.key).lerp(pB.key, smoothPal);
    this._curRim.copy(pA.rim).lerp(pB.rim, smoothPal);
    this._curAccent.copy(pA.accent).lerp(pB.accent, smoothPal);
    this._curFog.copy(pA.fog).lerp(pB.fog, smoothPal);

    this.scene.fog.color.copy(this._curFog);
    this.keyLight.color.copy(this._curKey);
    this.rimLight.color.copy(this._curRim);
    this.hemiLight.color.copy(this._curRim);

    // Compute smoothly damped weights across all 11 Layer 2 Atmospheric FX (Clock 2)
    for (let i = 0; i < ATMOS_TYPES.length; i++) {
      const key = ATMOS_TYPES[i];
      let target = 0;
      if (this.atmosClock.current === key) target += 1.0 - smoothAtmos;
      if (this.atmosClock.next === key) target += smoothAtmos;
      this.atmosWeights[key] = THREE.MathUtils.damp(this.atmosWeights[key], target, 0.9, safeDt);
    }

    const wStars = this.atmosWeights.stars;
    const wUnderwater = this.atmosWeights.underwater;
    const wForest = this.atmosWeights.forest;
    const wSnow = this.atmosWeights.snow;
    const wRain = this.atmosWeights.rain;
    const wEmbers = this.atmosWeights.embers;
    const wComets = this.atmosWeights.comets;
    const wMist = this.atmosWeights.mist;
    const wPollen = this.atmosWeights.pollen;
    const wGlyphDust = this.atmosWeights.glyphDust;
    const wGoldLeaf = this.atmosWeights.goldLeaf;
    const wPondRipples = this.atmosWeights.pondRipples;
    const wGlobeGrid = this.atmosWeights.globeGrid;
    const wGlyphCascade = this.atmosWeights.glyphCascade;
    const wCircuitry = this.atmosWeights.circuitry;

    // 2. Update Layer 1 GLSL Canvas Backdrop Uniforms (Clock 1 + 3 Asynchronous Off-Center Breathing Focals)
    const aspectX = THREE.MathUtils.clamp(
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.65,
      2.2
    );
    const stageScaleX = THREE.MathUtils.clamp(aspectX / 1.65, 0.38, 1.18);
    const focalScaleX = aspectX / 1.68;
    for (let i = 0; i < this.bgFocals.length; i++) {
      const f = this.bgFocals[i];
      f.elapsed += safeDt;
      if (f.elapsed >= f.period) {
        f.elapsed -= f.period;
        // At the softest ebb of this spot's breath, pick a new off-center territory so fractals/mandalas
        // re-emerge in fresh places across the wide screen without jumping visibly
        f.fromX = f.toX;
        f.fromY = f.toY;
        const nextZoneIdx = (f.zoneIdx + 1 + Math.floor(Math.random() * (BG_FOCAL_ZONES.length - 1))) % BG_FOCAL_ZONES.length;
        f.zoneIdx = nextZoneIdx;
        const z = BG_FOCAL_ZONES[nextZoneIdx];
        f.toX = z.xMin + Math.random() * (z.xMax - z.xMin);
        f.toY = z.yMin + Math.random() * (z.yMax - z.yMin);
      }
      const pCycle = f.elapsed / f.period;
      // Soft ebb-and-swell breath envelope (0.26..1.0 — never goes fully dark)
      f.breath = 0.26 + 0.74 * (0.5 - 0.5 * Math.cos(pCycle * Math.PI * 2));
      const moveEase = THREE.MathUtils.smootherstep(pCycle, 0.0, 0.35);
      const wanderX = Math.sin(this.elapsed * 0.022 + f.driftPhase) * 0.16;
      const wanderY = Math.cos(this.elapsed * 0.019 + f.driftPhase * 1.3) * 0.12;
      f.x = (THREE.MathUtils.lerp(f.fromX, f.toX, moveEase) + wanderX) * focalScaleX;
      f.y = THREE.MathUtils.lerp(f.fromY, f.toY, moveEase) + wanderY;
    }

    // Serene right-to-left celestial transit for backdrop sky moons (dunes, watercolor, ukiyo-e)
    // Stays calmly in the upper sky lane whenever any Layer 3 subject (other than Open Vista) is active
    const moonSpanX = Math.max(1.25, aspectX * 0.92);
    const moonFrac = ((this.elapsed * 0.0068 + 0.28) % 1.0 + 1.0) % 1.0;
    const moonX = THREE.MathUtils.lerp(moonSpanX, -moonSpanX, moonFrac);
    const activeLayer3Prev = this.worldWeights
      ? Math.max(0, 1.0 - (this.worldWeights[5] || 0))
      : 0;
    const moonY = THREE.MathUtils.lerp(0.42, 0.60, activeLayer3Prev) + Math.sin(this.elapsed * 0.018) * 0.04;
    this._backdropMoonNdcX = moonX / Math.max(aspectX, 0.5);
    this._backdropMoonNdcY = moonY;

    const u = this.backdropMat.uniforms;
    u.uTime.value = this.elapsed;
    u.uBgTime.value = this.elapsed * 0.21;    // Ultra-calm ~2.4x slower surface ripples & aurora/oil waves (15-30s+ breathing tempo)
    u.uColorTime.value = this.elapsed * 0.26; // Meditative color-wave sweeps (3+ min per hue cycle)
    u.uMoonPos.value.set(moonX, moonY);
    u.uSceneA.value = this.canvasClock.current.shader;
    u.uSceneB.value = this.canvasClock.next.shader;
    u.uMorph.value = smoothCanvas;
    u.uTwist.value = THREE.MathUtils.lerp(this.canvasClock.current.twist, this.canvasClock.next.twist, smoothCanvas);
    u.uKaleido.value = THREE.MathUtils.lerp(this.canvasClock.current.kaleido, this.canvasClock.next.kaleido, smoothCanvas);
    u.uQuality.value = this.shaderQuality;
    u.uUnderwater.value = wUnderwater;
    u.uPalA.value.copy(this._curPalA);
    u.uPalB.value.copy(this._curPalB);
    u.uPalC.value.copy(this._curPalC);
    u.uPalD.value.copy(this._curPalD);
    u.uFocal0.value.set(this.bgFocals[0].x, this.bgFocals[0].y, this.bgFocals[0].breath, this.bgFocals[0].falloff);
    u.uFocal1.value.set(this.bgFocals[1].x, this.bgFocals[1].y, this.bgFocals[1].breath, this.bgFocals[1].falloff);
    u.uFocal2.value.set(this.bgFocals[2].x, this.bgFocals[2].y, this.bgFocals[2].breath, this.bgFocals[2].falloff);

    // Smoothly transition between TV HUD-offset framing and full-frame centered 16:9 broadcast framing
    const targetHudMask = this.fullFrameMode ? 0.0 : 1.0;
    const targetLookX = this.fullFrameMode ? 0.0 : -1.1;
    this.hudMaskFactor = THREE.MathUtils.damp(this.hudMaskFactor, targetHudMask, 2.4, safeDt);
    this.cameraLookX = THREE.MathUtils.damp(this.cameraLookX, targetLookX, 2.2, safeDt);
    u.uHudMask.value = this.hudMaskFactor;

    // 3. Gentle meditative camera float
    const t = this.elapsed;
    this.camera.position.x = Math.sin(t * 0.052) * 0.95;
    this.camera.position.y = Math.cos(t * 0.041) * 0.65;
    this.camera.position.z = 11.8 + Math.sin(t * 0.029) * 0.9;
    this.camera.lookAt(this.cameraLookX, 0, -4.0);

    // 4A. ATMOS: Slow Time-Warp Starfield
    this.starGroup.visible = wStars > 0.015;
    if (this.starGroup.visible) {
      const warpCycle = (this.warpClock % 185.0) / 185.0;
      const surgeWindow = warpCycle > 0.62 && warpCycle < 0.86
        ? Math.sin(((warpCycle - 0.62) / 0.24) * Math.PI)
        : 0.0;
      const warpIntensity = Math.pow(surgeWindow, 1.35) * wStars;

      const forwardVel = THREE.MathUtils.lerp(1.35, 15.5, warpIntensity);
      const streakTailLen = THREE.MathUtils.lerp(0.08, 4.6, warpIntensity);
      const bankX = Math.sin(t * 0.08) * 0.65 * warpIntensity;
      const bankY = Math.cos(t * 0.065) * 0.45 * warpIntensity;

      const headArr = this.starHeadPosAttr.array;
      const streakArr = this.starStreakPosAttr.array;

      for (let i = 0; i < this.starCount; i++) {
        const s = this.starData[i];
        s.z += safeDt * forwardVel * s.speed;
        if (s.z > 13.5) {
          s.z -= 78.0;
          s.x = (Math.random() - 0.5) * 62;
          s.y = (Math.random() - 0.5) * 40;
          if (Math.hypot(s.x, s.y) < 2.2) s.x += (s.x >= 0 ? 2.5 : -2.5);
        }

        const px = s.x + bankX * (13.5 - s.z) * 0.03;
        const py = s.y + bankY * (13.5 - s.z) * 0.03;

        headArr[i * 3] = px;
        headArr[i * 3 + 1] = py;
        headArr[i * 3 + 2] = s.z;

        if (warpIntensity > 0.02) {
          const s6 = i * 6;
          streakArr[s6] = px;
          streakArr[s6 + 1] = py;
          streakArr[s6 + 2] = s.z;
          streakArr[s6 + 3] = px - bankX * 0.14;
          streakArr[s6 + 4] = py - bankY * 0.14;
          streakArr[s6 + 5] = s.z - streakTailLen * s.speed;
        }
      }

      this.starHeadPosAttr.needsUpdate = true;
      this.starMat.opacity = wStars * (0.58 + 0.22 * warpIntensity);
      this.starMat.color.copy(this._curKey).lerp(this._curRim, 0.5).lerp(this._whiteColor, 0.55);

      this.starStreaks.visible = warpIntensity > 0.02;
      if (this.starStreaks.visible) {
        this.starStreakPosAttr.needsUpdate = true;
        this.starStreakMat.opacity = warpIntensity * 0.62;
      }
      this.starGroup.rotation.z = t * 0.006 + Math.sin(t * 0.03) * 0.05 * warpIntensity;
    }

    // 4B. ATMOS: Underwater Bubbles & Swaying Ribbons
    this.underwaterGroup.visible = wUnderwater > 0.015;
    if (this.underwaterGroup.visible) {
      this.bubbleMat.uniforms.uOpacity.value = wUnderwater * 0.72;
      this.bubbleMat.uniforms.uColorA.value.copy(this._curRim);
      this.bubbleMat.uniforms.uColorB.value.copy(this._curKey);

      for (let i = 0; i < this.bubbleData.length; i++) {
        const b = this.bubbleData[i];
        const vent = this.bubbleVents[b.ventIdx];
        b.y += safeDt * b.riseSpeed;
        if (b.y > 11.5) {
          b.y = -11.5 - Math.random() * 2.5;
          b.offsetX = (Math.random() - 0.5) * 3.8;
          b.phase = Math.random() * Math.PI * 2;
        }
        const ventDrift = Math.sin(t * 0.08 + vent.phase) * 1.4;
        const swayX = Math.sin(t * b.wobbleFreq + b.phase + b.y * 0.35) * b.wobbleAmp;
        const swayZ = Math.cos(t * b.wobbleFreq * 0.8 + b.phase) * b.wobbleAmp * 0.5;
        const squish = b.isHero ? Math.sin(t * 2.2 + b.phase) * 0.14 : Math.sin(t * 1.5 + b.phase) * 0.05;

        this._dummy.position.set(vent.baseX + ventDrift + b.offsetX + swayX, b.y, vent.z + b.offsetZ + swayZ);
        this._dummy.rotation.set(0, 0, swayX * 0.25);
        this._dummy.scale.set(
          b.scale * (1.0 + squish),
          b.scale * (1.0 - squish * 0.85),
          b.scale * (1.0 + squish * 0.5)
        );
        this._dummy.updateMatrix();
        this.bubbleMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.bubbleMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < this.abyssRibbons.length; i++) {
        const r = this.abyssRibbons[i];
        r.mat.uniforms.uTime.value = t;
        r.mat.uniforms.uOpacity.value = wUnderwater * 0.16;
        r.mat.uniforms.uColorA.value.copy(this._curAccent);
        r.mat.uniforms.uColorB.value.copy(this._curRim);
      }
    }

    // 4C. ATMOS: Living Forest (Drifting Spores, Pulsing Fireflies & Floating Translucent Leaves/Petals)
    this.forestGroup.visible = wForest > 0.015;
    if (this.forestGroup.visible) {
      this.sporeMat.opacity = wForest * 0.82;
      this.sporeMat.color.copy(this._curKey).lerp(this._whiteColor, 0.35);

      for (let i = 0; i < this.sporeData.length; i++) {
        const sp = this.sporeData[i];
        sp.y += safeDt * sp.riseSpeed;
        sp.x += safeDt * sp.driftX;
        if (sp.y > 10.5) sp.y = -10.5;
        if (sp.x > 15.0) sp.x = -15.0;
        if (sp.x < -15.0) sp.x = 15.0;

        const curlX = Math.sin(t * 0.42 + sp.phase) * (sp.isFirefly ? 1.15 : 0.65);
        const curlY = Math.cos(t * 0.36 + sp.phase) * (sp.isFirefly ? 0.65 : 0.25);
        // Organic firefly glow-pulse vs gentle spore shimmer
        const blink = sp.isFirefly
          ? Math.pow(0.5 + 0.5 * Math.sin(t * sp.blinkRate + sp.phase), 2.5)
          : (0.65 + 0.35 * Math.sin(t * sp.blinkRate + sp.phase));

        this._dummy.position.set(sp.x + curlX, sp.y + curlY, sp.z);
        this._dummy.rotation.set(t * 0.3 + sp.phase, t * 0.2, 0);
        this._dummy.scale.setScalar(sp.scale * (0.25 + 0.95 * blink));
        this._dummy.updateMatrix();
        this.sporeMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.sporeMesh.instanceMatrix.needsUpdate = true;

      this.leafMat.uniforms.uOpacity.value = wForest * 0.68;
      this.leafMat.uniforms.uColorA.value.copy(this._curAccent);
      this.leafMat.uniforms.uColorB.value.copy(this._curKey);

      for (let i = 0; i < this.leafData.length; i++) {
        const lf = this.leafData[i];
        lf.y -= safeDt * lf.fallSpeed;
        lf.x += safeDt * lf.glideX;
        if (lf.y < -11.5) {
          lf.y = 11.5 + Math.random() * 2.0;
          lf.x = -16 + Math.random() * 26;
        }
        if (lf.x > 16.5) lf.x = -16.5;

        const flutterX = Math.sin(t * 0.85 + lf.phase) * 0.85;
        const flutterZ = Math.cos(t * 0.65 + lf.phase) * 0.65;
        this._dummy.position.set(lf.x + flutterX, lf.y, lf.z + flutterZ);
        this._dummy.rotation.set(
          t * lf.tumbleSpeedX + lf.phase,
          t * lf.tumbleSpeedY + lf.phase * 0.7,
          t * lf.tumbleSpeedZ + Math.sin(t * 0.9 + lf.phase) * 0.6
        );
        this._dummy.scale.set(lf.scaleX, lf.scaleY, 1.0);
        this._dummy.updateMatrix();
        this.leafMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.leafMesh.instanceMatrix.needsUpdate = true;
    }

    // 4D. ATMOS: Drifting Snowfall & Frost Motes
    this.snowGroup.visible = wSnow > 0.015;
    if (this.snowGroup.visible) {
      this.snowMat.opacity = wSnow * 0.74;
      this.snowMat.color.copy(this._iceTint).lerp(this._curRim, 0.25);

      const windGust = Math.sin(t * 0.14) * 0.55;
      for (let i = 0; i < this.snowData.length; i++) {
        const fl = this.snowData[i];
        fl.y -= safeDt * fl.fallSpeed;
        fl.x += safeDt * windGust;
        if (fl.y < -11.5) {
          fl.y = 11.5;
          fl.x = (Math.random() - 0.5) * 30;
        }
        if (fl.x > 16.5) fl.x = -16.5;
        if (fl.x < -16.5) fl.x = 16.5;

        const swayX = Math.sin(t * fl.swayFreq + fl.phase) * fl.swayAmp;
        const swayZ = Math.cos(t * fl.swayFreq * 0.75 + fl.phase) * 0.45;
        this._dummy.position.set(fl.x + swayX, fl.y, fl.z + swayZ);
        this._dummy.rotation.set(t * 0.5 + fl.phase, t * 0.35, t * 0.2);
        this._dummy.scale.setScalar(fl.scale * (0.75 + 0.25 * Math.sin(t * 1.4 + fl.phase)));
        this._dummy.updateMatrix();
        this.snowMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.snowMesh.instanceMatrix.needsUpdate = true;
    }

    // 4E. ATMOS: Luminous Diagonal Rain Shower
    this.rainGroup.visible = wRain > 0.015;
    if (this.rainGroup.visible) {
      this.rainMat.opacity = wRain * 0.40;
      this.rainMat.color.copy(this._curRim).lerp(this._whiteColor, 0.55);

      const rainArr = this.rainPosAttr.array;
      const slant = 0.20 + Math.sin(t * 0.12) * 0.06;
      for (let i = 0; i < this.rainCount; i++) {
        const r = this.rainData[i];
        r.y -= safeDt * r.speed;
        r.x -= safeDt * r.speed * slant;
        if (r.y < -12.0) {
          r.y = 12.0 + Math.random() * 3.0;
          r.x = (Math.random() - 0.5) * 34 + 2.0;
        }
        const s6 = i * 6;
        rainArr[s6] = r.x;
        rainArr[s6 + 1] = r.y;
        rainArr[s6 + 2] = r.z;
        rainArr[s6 + 3] = r.x + r.len * slant;
        rainArr[s6 + 4] = r.y + r.len;
        rainArr[s6 + 5] = r.z;
      }
      this.rainPosAttr.needsUpdate = true;
    }

    // 4F. ATMOS: Rising Fire Wisps & Embers
    this.emberGroup.visible = wEmbers > 0.015;
    if (this.emberGroup.visible) {
      this.emberMat.opacity = wEmbers * 0.85;
      this.emberMat.color.copy(this._curKey).lerp(this._warmEmberA, 0.45);

      for (let i = 0; i < this.emberData.length; i++) {
        const em = this.emberData[i];
        em.y += safeDt * em.riseSpeed;
        if (em.y > 11.5) {
          em.y = -11.5 - Math.random() * 2.0;
          em.x = (Math.random() - 0.5) * 28 - 1.0;
        }
        const swirlX = Math.sin(t * em.swirlFreq + em.phase + em.y * 0.25) * em.swirlRadius;
        const swirlZ = Math.cos(t * em.swirlFreq * 0.85 + em.phase) * em.swirlRadius * 0.6;
        const flicker = 0.55 + 0.45 * Math.sin(t * 3.2 + em.phase);

        this._dummy.position.set(em.x + swirlX, em.y, em.z + swirlZ);
        this._dummy.rotation.set(t * 0.8 + em.phase, t * 0.6, 0);
        this._dummy.scale.setScalar(em.scale * flicker);
        this._dummy.updateMatrix();
        this.emberMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.emberMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < this.fireWisps.length; i++) {
        const w = this.fireWisps[i];
        w.mat.uniforms.uTime.value = t;
        w.mat.uniforms.uOpacity.value = wEmbers * 0.15;
        w.mat.uniforms.uColorA.value.copy(this._curAccent).lerp(this._warmEmberB, 0.35);
        w.mat.uniforms.uColorB.value.copy(this._curKey).lerp(this._warmEmberA, 0.35);
      }
    }

    // 4H. ATMOS: Slow Shooting Stars & Comets
    this.cometGroup.visible = wComets > 0.015;
    if (this.cometGroup.visible) {
      this.cometTailMat.opacity = wComets * 0.72;
      this.cometHeadMat.opacity = wComets * 0.88;
      this.cometHeadMat.color.copy(this._whiteColor).lerp(this._curKey, 0.3);

      const tPos = this.cometTailPosAttr.array;
      const tCol = this.cometTailColAttr.array;
      const hPos = this.cometHeadPosAttr.array;
      const cHeadR = 0.92 + 0.08 * this._curKey.r;
      const cHeadG = 0.94 + 0.06 * this._curKey.g;
      const cHeadB = 0.98;
      const cTailR = this._curRim.r * 0.25;
      const cTailG = this._curRim.g * 0.25;
      const cTailB = this._curRim.b * 0.35;

      for (let i = 0; i < this.cometData.length; i++) {
        const cm = this.cometData[i];
        cm.age += safeDt;
        if (cm.age > cm.duration) {
          this.cometData[i] = this._makeCometSpec(i, false);
        }
        const active = this.cometData[i];
        const i6 = i * 6;
        const i3 = i * 3;

        if (active.age < 0) {
          // Dormant comet parked off-camera so sky remains peaceful and sparse
          tPos[i6] = tPos[i6 + 3] = 0;
          tPos[i6 + 1] = tPos[i6 + 4] = 9999;
          tPos[i6 + 2] = tPos[i6 + 5] = -50;
          hPos[i3] = 0;
          hPos[i3 + 1] = 9999;
          hPos[i3 + 2] = -50;
        } else {
          const p = active.age / active.duration;
          const fade = Math.sin(p * Math.PI);
          const hx = active.startX + active.vx * active.age;
          const hy = active.startY + active.vy * active.age - 0.16 * active.age * active.age;
          const hz = active.startZ + active.vz * active.age;
          const speedLen = Math.hypot(active.vx, active.vy, active.vz) || 1;
          const tx = hx - (active.vx / speedLen) * active.tailLen * fade;
          const ty = hy - (active.vy / speedLen) * active.tailLen * fade;
          const tz = hz - (active.vz / speedLen) * active.tailLen * fade;

          tPos[i6] = hx;
          tPos[i6 + 1] = hy;
          tPos[i6 + 2] = hz;
          tPos[i6 + 3] = tx;
          tPos[i6 + 4] = ty;
          tPos[i6 + 5] = tz;

          tCol[i6] = cHeadR * fade;
          tCol[i6 + 1] = cHeadG * fade;
          tCol[i6 + 2] = cHeadB * fade;
          tCol[i6 + 3] = cTailR * fade * 0.08;
          tCol[i6 + 4] = cTailG * fade * 0.08;
          tCol[i6 + 5] = cTailB * fade * 0.08;

          hPos[i3] = hx;
          hPos[i3 + 1] = hy;
          hPos[i3 + 2] = hz;
        }
      }
      this.cometTailPosAttr.needsUpdate = true;
      this.cometTailColAttr.needsUpdate = true;
      this.cometHeadPosAttr.needsUpdate = true;
    }

    // 4I. ATMOS: Drifting Mist & Cloud Wisps
    this.mistGroup.visible = wMist > 0.015;
    if (this.mistGroup.visible) {
      for (let i = 0; i < this.mistWisps.length; i++) {
        const mw = this.mistWisps[i];
        mw.x += safeDt * mw.speed;
        if (mw.x > 18) mw.x = -18;
        else if (mw.x < -18) mw.x = 18;
        mw.mesh.position.set(
          mw.x,
          mw.baseY + Math.sin(t * 0.14 + mw.phase) * mw.bobAmp,
          mw.z
        );
        mw.mat.uniforms.uTime.value = t;
        mw.mat.uniforms.uOpacity.value = wMist * 0.24;
        mw.mat.uniforms.uColorA.value.copy(this._curRim).lerp(this._whiteColor, 0.35);
        mw.mat.uniforms.uColorB.value.copy(this._curKey).lerp(this._iceTint, 0.45);
      }
    }

    // 4J. ATMOS: Falling Golden Dust & Pollen
    this.pollenGroup.visible = wPollen > 0.015;
    if (this.pollenGroup.visible) {
      this.pollenMat.opacity = wPollen * 0.68;
      this.pollenMat.color.copy(this._pollenGold).lerp(this._curKey, 0.32);
      const pArr = this.pollenPosAttr.array;

      for (let i = 0; i < this.pollenData.length; i++) {
        const pl = this.pollenData[i];
        pl.y -= safeDt * pl.fallSpeed;
        if (pl.y < -10.5) {
          pl.y = 10.5 + Math.random() * 1.5;
          pl.x = (Math.random() - 0.5) * 28 - 1.0;
        }
        const i3 = i * 3;
        pArr[i3] = pl.x + Math.sin(t * pl.swayFreq + pl.phase) * pl.swayAmp;
        pArr[i3 + 1] = pl.y;
        pArr[i3 + 2] = pl.z + Math.cos(t * pl.swayFreq * 0.7 + pl.phase) * pl.swayAmp * 0.5;
      }
      this.pollenPosAttr.needsUpdate = true;
    }

    // 4K. ATMOS: Faint Mathematical Glyph Stardust
    this.glyphDustGroup.visible = wGlyphDust > 0.015;
    if (this.glyphDustGroup.visible) {
      this.glyphDustMat.uniforms.uTime.value = t;
      this.glyphDustMat.uniforms.uOpacity.value = wGlyphDust * 0.36;
      this.glyphDustMat.uniforms.uColorA.value.copy(this._eclipseGold).lerp(this._curKey, 0.4);
      this.glyphDustMat.uniforms.uColorB.value.copy(this._iceTint).lerp(this._curRim, 0.45);

      for (let i = 0; i < this.glyphDustData.length; i++) {
        const gd = this.glyphDustData[i];
        gd.y += safeDt * gd.driftSpeed;
        if (gd.y > 10.2) {
          gd.y = -10.2 - Math.random() * 1.5;
          gd.x = (Math.random() - 0.5) * 26 - 1.0;
        }
        this._dummy.position.set(
          gd.x + Math.sin(t * 0.18 + gd.phase) * gd.swayAmp,
          gd.y,
          gd.z + Math.cos(t * 0.14 + gd.phase) * gd.swayAmp * 0.45
        );
        this._dummy.rotation.set(0, 0, Math.sin(t * gd.tiltSpeed + gd.phase) * 0.24);
        this._dummy.scale.setScalar(gd.scale);
        this._dummy.updateMatrix();
        this.glyphDustMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.glyphDustMesh.instanceMatrix.needsUpdate = true;
    }

    // 4L. ATMOS: Drifting Gold-Leaf Flecks (fluttering metallic foil catching warm specular glints)
    this.goldLeafGroup.visible = wGoldLeaf > 0.015;
    if (this.goldLeafGroup.visible) {
      this.goldLeafMat.opacity = wGoldLeaf * 0.82;
      this.goldLeafMat.color.copy(this._eclipseGold).lerp(this._curKey, 0.22);
      this.goldLeafMat.emissive.copy(this._pollenGold).lerp(this._curKey, 0.28);

      for (let i = 0; i < this.goldLeafData.length; i++) {
        const gl = this.goldLeafData[i];
        gl.y -= safeDt * gl.fallSpeed;
        gl.x += safeDt * gl.driftX;
        if (gl.y < -10.4) {
          gl.y = 10.4 + Math.random() * 1.5;
          gl.x = (Math.random() - 0.5) * 28;
        }
        if (gl.x > 16.0) gl.x = -16.0;
        else if (gl.x < -16.0) gl.x = 16.0;

        this._dummy.position.set(
          gl.x + Math.sin(t * gl.swayFreq + gl.phase) * gl.swayAmp,
          gl.y + Math.cos(t * gl.swayFreq * 0.8 + gl.phase) * 0.22,
          gl.z + Math.cos(t * gl.swayFreq * 0.65 + gl.phase) * gl.swayAmp * 0.45
        );
        this._dummy.rotation.set(
          t * gl.flutterX + gl.phase,
          t * gl.flutterY + gl.phase * 0.7,
          t * gl.flutterZ
        );
        this._dummy.scale.set(gl.scale, gl.scale * (0.78 + 0.28 * Math.sin(gl.phase)), gl.scale);
        this._dummy.updateMatrix();
        this.goldLeafMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.goldLeafMesh.instanceMatrix.needsUpdate = true;
    }

    // 4M. ATMOS: Top-Down Pond Water Droplets & Ripples (calm concentric rings + glistening drop splashes over Layer 1)
    this.pondRippleMesh.visible = wPondRipples > 0.01;
    if (this.pondRippleMesh.visible) {
      this.pondRippleMat.uniforms.uTime.value = t;
      this.pondRippleMat.uniforms.uOpacity.value = wPondRipples * 0.92;
      this.pondRippleMat.uniforms.uColorA.value.copy(this._curRim);
      this.pondRippleMat.uniforms.uColorB.value.copy(this._curKey);
    }

    // 5. Compute strict zero-overlap Layer 3 Subject weights & off-center slow-glide paths (Clock 3, 0..22; world 5 = Open Vista)
    // Strict dip-to-clear handoff: outgoing Layer 3 element fades completely out (0..0.46) with a calm breath before
    // the incoming Layer 3 element fades in (0.54..1.0), guaranteeing ZERO overlap between any two Layer 3 worlds.
    const subjOut = smoothSubject <= 0.001 ? 1.0 : 1.0 - THREE.MathUtils.smootherstep(smoothSubject, 0.0, 0.46);
    const subjIn = smoothSubject <= 0.001 ? 0.0 : THREE.MathUtils.smootherstep(smoothSubject, 0.54, 1.0);
    for (let i = 0; i < THREE_WORLDS.length; i++) {
      let target = 0;
      if (this.subjectClock.current.world3d === i) target += subjOut;
      if (this.subjectClock.next.world3d === i) target += subjIn;
      this.worldWeights[i] = THREE.MathUtils.clamp(target, 0, 1);
    }

    // 4N. ATMOS: Ultra-Faint Giant Background Cartographic Globe (timed orbital-approach journey:
    // emerges small & distant, steadily grows across its ~97s stay until reaching full architectural scale at handoff;
    // courtesy-dims smoothly on the exact same frame as Exoplanet/Orrery/Eclipse/Terra)
    this.globeGridGroup.visible = wGlobeGrid > 0.01;
    if (this.globeGridGroup.visible) {
      let globeLife = 1.0;
      if (this.atmosClock.current === 'globeGrid') {
        const frac = THREE.MathUtils.clamp(this.atmosClock.elapsed / Math.max(this.atmosClock.duration, 1.0), 0, 1);
        globeLife = 0.14 + 0.86 * frac;
      } else if (this.atmosClock.next === 'globeGrid') {
        globeLife = smoothAtmos * 0.14;
      }
      const growEase = THREE.MathUtils.lerp(globeLife, THREE.MathUtils.smootherstep(globeLife, 0.0, 1.0), 0.35);
      const globeScale = THREE.MathUtils.lerp(0.24, 1.22, growEase);
      const globeZ = THREE.MathUtils.lerp(-28.0, -19.2, growEase);

      const sphericalConflict = Math.max(
        this.worldWeights[1] || 0,  // Exoplanet
        this.worldWeights[4] || 0,  // Orrery
        this.worldWeights[12] || 0, // Eclipse
        this.worldWeights[22] || 0  // Wireframe Earth (Terra)
      );
      const courtesy = 1.0 - sphericalConflict * 0.72;
      const presenceSwell = 0.78 + 0.28 * THREE.MathUtils.smoothstep(growEase, 0.05, 0.85);
      const vis = wGlobeGrid * courtesy * presenceSwell;

      this.globeGridGroup.position.set(
        THREE.MathUtils.lerp(-0.9, -1.75, growEase) * stageScaleX,
        THREE.MathUtils.lerp(-0.25, 0.30, growEase) + Math.sin(t * 0.022) * 0.30,
        globeZ
      );
      this.globeGridGroup.scale.setScalar(globeScale);
      this.globeGridTilt.rotation.x = THREE.MathUtils.lerp(-0.10, 0.16, growEase);
      this.globeGridSphere.rotation.y = t * 0.024;
      this.globeGridCage.rotation.y = t * 0.024;
      this.globeGridRing.rotation.x = Math.PI * (0.42 + growEase * 0.14);
      this.globeGridRing.rotation.z = t * 0.014;

      this.globeGridMat.uniforms.uTime.value = t;
      this.globeGridMat.uniforms.uOpacity.value = vis * 0.17;
      this.globeGridMat.uniforms.uColorLine.value.copy(this._curRim).lerp(this._whiteColor, 0.28);
      this.globeGridMat.uniforms.uColorFill.value.copy(this._curAccent);
      this.globeGridMat.uniforms.uColorRim.value.copy(this._curKey);
      this.globeGridCageMat.opacity = vis * 0.08;
      this.globeGridCageMat.color.copy(this._curRim);
      this.globeGridRingMat.opacity = vis * 0.10;
      this.globeGridRingMat.color.copy(this._curKey);
    }

    // 4O. ATMOS: Glyph Cascade — Subtle Palette-Harmonic Charcuterie Symbol Rain
    this.glyphCascadeGroup.visible = wGlyphCascade > 0.012;
    if (this.glyphCascadeGroup.visible) {
      const gcU = this.glyphCascadeMat.uniforms;
      gcU.uTime.value = t;
      gcU.uStageScaleX.value = stageScaleX;
      gcU.uOpacity.value = wGlyphCascade * 0.44;
      gcU.uColorKey.value.copy(this._curKey).lerp(this._whiteColor, 0.18);
      gcU.uColorRim.value.copy(this._curRim);
      gcU.uColorAccent.value.copy(this._curAccent).lerp(this._curRim, 0.25);
    }

    // 4P. ATMOS: Circuitry — Subtle Substrate-Free Top-Down PCB Traces, Map-Traffic Pulses & Reactive Components
    this.circuitryGroup.visible = wCircuitry > 0.012;
    if (this.circuitryGroup.visible && this.circuitryState) {
      const cs = this.circuitryState;
      const vis = wCircuitry;
      // Scale board gracefully to widescreen aspect so traces stay centered & balanced across phones/tablets/TVs
      this.circuitryGroup.scale.set(stageScaleX, 1.0, 1.0);

      // Palette-harmonic metallic copper-gold trace tint + luminous traffic colors
      const colTrace = cs.tmpColA.copy(this._curRim).lerp(cs.tmpCopper, 0.46);
      const colKey   = cs.tmpColB.copy(this._curKey).lerp(this._whiteColor, 0.24);
      const colAcc   = cs.tmpColC.copy(this._curAccent).lerp(this._curRim, 0.35);

      this.circuitryTraceMat.opacity = vis * 0.19;
      this.circuitryTraceMat.color.copy(colTrace);
      this.circuitryUnderMat.opacity = vis * 0.085;
      this.circuitryUnderMat.color.copy(this._curRim);
      this.circuitryPacketMat.opacity = vis * 0.72;
      this.circuitryGlowMat.opacity = vis * 0.66;
      this.circuitrySparkMat.opacity = vis * 0.85;

      // Decay IC hub & inline component reactive energies smoothly
      for (let i = 0; i < cs.ics.length; i++) {
        cs.ics[i].energy = Math.max(0.0, cs.ics[i].energy - safeDt * 1.35);
      }
      for (let c = 0; c < cs.components.length; c++) {
        const cp = cs.components[c];
        cp.energy = Math.max(0.0, cp.energy - safeDt * cp.decayRate);
      }

      // Advance electrical traffic packets along 45° routed traces & update corner-hugging tapered ribbons
      const segs = cs.segsPerPacket;
      const spine = cs.spinePts;
      const pktPos = cs.pktPos;
      const pktCol = cs.pktCol;
      let vIdx = 0;
      let glowIdx = 0;
      const dummy = cs.dummyObj;

      for (let p = 0; p < cs.packets.length; p++) {
        const pk = cs.packets[p];
        let tr = cs.traces[pk.traceIdx];
        const prevDist = pk.dist;
        pk.dist += pk.dir * pk.speed * safeDt;

        // Trigger reactive component glows the exact moment a charge packet crosses them!
        for (let ci = 0; ci < tr.compIndices.length; ci++) {
          const cp = cs.components[tr.compIndices[ci]];
          const crossed = pk.dir > 0
            ? (prevDist <= cp.dist && pk.dist >= cp.dist)
            : (prevDist >= cp.dist && pk.dist <= cp.dist);
          if (crossed) {
            cp.energy = Math.min(1.0, cp.energy + 0.92);
          }
        }

        // Seamless routing at trace endpoints: excite connected IC hub & dispatch down a connected outgoing bus
        if (pk.dist > tr.totalLen + pk.tailLen || pk.dist < -pk.tailLen) {
          const arrivedIc = pk.dir > 0 ? tr.endIc : tr.startIc;
          if (arrivedIc >= 0) {
            cs.ics[arrivedIc].energy = Math.min(1.0, cs.ics[arrivedIc].energy + 0.78);
            const links = cs.icTraces[arrivedIc];
            if (links && links.length > 0) {
              const pick = links[Math.floor(Math.random() * links.length)];
              pk.traceIdx = pick.traceIdx;
              tr = cs.traces[pk.traceIdx];
              pk.dir = pick.startAtZero ? 1 : -1;
              pk.dist = pick.startAtZero ? 0 : tr.totalLen;
            } else {
              pk.dir = -pk.dir;
              pk.dist = pk.dir > 0 ? 0 : tr.totalLen;
            }
          } else {
            // Re-enter cleanly from board margin or another feeder
            const nextIdx = (pk.traceIdx + 7 + Math.floor(Math.random() * 11)) % cs.traces.length;
            pk.traceIdx = nextIdx;
            tr = cs.traces[nextIdx];
            pk.dir = Math.random() < 0.5 ? 1 : -1;
            pk.dist = pk.dir > 0 ? 0 : tr.totalLen;
          }
        }

        // Pick subtle palette-harmonic packet color
        const pCol = pk.tone === 0 ? colKey : pk.tone === 1 ? colTrace : colAcc;
        const pR = pCol.r * pk.bright;
        const pG = pCol.g * pk.bright;
        const pB = pCol.b * pk.bright;

        // Sample 14 spine points backward along the exact 45° polyline for the comet tail
        for (let s = 0; s <= segs; s++) {
          const frac = s / segs; // 0 = bright head, 1 = faded tail
          const sd = pk.dist - pk.dir * frac * pk.tailLen;
          cs.sampleTrace(tr, sd, spine[s]);
        }

        // Write thin camera-facing quad strip along the corner-hugging spine
        for (let s = 0; s < segs; s++) {
          const f0 = s / segs;
          const f1 = (s + 1) / segs;
          const d0 = pk.dist - pk.dir * f0 * pk.tailLen;
          const d1 = pk.dist - pk.dir * f1 * pk.tailLen;
          const inBounds0 = (d0 >= 0 && d0 <= tr.totalLen) ? 1.0 : 0.0;
          const inBounds1 = (d1 >= 0 && d1 <= tr.totalLen) ? 1.0 : 0.0;

          const p0 = spine[s];
          const p1 = spine[s + 1];
          const ef0 = cs.edgeFade(p0.x, p0.y) * inBounds0;
          const ef1 = cs.edgeFade(p1.x, p1.y) * inBounds1;

          const w0 = (0.068 * (1.0 - f0 * 0.72)) * (ef0 > 0.01 ? 1.0 : 0.0);
          const w1 = (0.068 * (1.0 - f1 * 0.72)) * (ef1 > 0.01 ? 1.0 : 0.0);

          const nx0 = -p0.ty * w0;
          const ny0 =  p0.tx * w0;
          const nx1 = -p1.ty * w1;
          const ny1 =  p1.tx * w1;

          const a0 = Math.pow(1.0 - f0, 1.75) * ef0;
          const a1 = Math.pow(1.0 - f1, 1.75) * ef1;
          // Hot pearlescent highlight right at the leading head tip
          const headBoost0 = s === 0 ? 0.35 : 0.0;
          const r0 = Math.min(1.0, (pR + headBoost0) * a0);
          const g0 = Math.min(1.0, (pG + headBoost0) * a0);
          const b0 = Math.min(1.0, (pB + headBoost0) * a0);
          const r1 = pR * a1;
          const g1 = pG * a1;
          const b1 = pB * a1;

          const z = 0.04;
          const base = vIdx * 3;
          // Tri 1
          pktPos[base]      = p0.x - nx0; pktPos[base + 1]  = p0.y - ny0; pktPos[base + 2]  = z;
          pktPos[base + 3]  = p0.x + nx0; pktPos[base + 4]  = p0.y + ny0; pktPos[base + 5]  = z;
          pktPos[base + 6]  = p1.x + nx1; pktPos[base + 7]  = p1.y + ny1; pktPos[base + 8]  = z;
          // Tri 2
          pktPos[base + 9]  = p0.x - nx0; pktPos[base + 10] = p0.y - ny0; pktPos[base + 11] = z;
          pktPos[base + 12] = p1.x + nx1; pktPos[base + 13] = p1.y + ny1; pktPos[base + 14] = z;
          pktPos[base + 15] = p1.x - nx1; pktPos[base + 16] = p1.y - ny1; pktPos[base + 17] = z;

          pktCol[base]      = r0; pktCol[base + 1]  = g0; pktCol[base + 2]  = b0;
          pktCol[base + 3]  = r0; pktCol[base + 4]  = g0; pktCol[base + 5]  = b0;
          pktCol[base + 6]  = r1; pktCol[base + 7]  = g1; pktCol[base + 8]  = b1;
          pktCol[base + 9]  = r0; pktCol[base + 10] = g0; pktCol[base + 11] = b0;
          pktCol[base + 12] = r1; pktCol[base + 13] = g1; pktCol[base + 14] = b1;
          pktCol[base + 15] = r1; pktCol[base + 16] = g1; pktCol[base + 17] = b1;

          vIdx += 6;
        }

        // Tiny bright pinpoint halo at the packet's leading head
        const headIn = pk.dist >= 0 && pk.dist <= tr.totalLen;
        const headEf = headIn ? cs.edgeFade(spine[0].x, spine[0].y) : 0.0;
        const hSize = headEf > 0.04 ? (0.34 + 0.14 * pk.bright) * headEf : 0.0;
        dummy.position.set(spine[0].x, spine[0].y, 0.05);
        dummy.scale.set(hSize, hSize, 1.0);
        dummy.updateMatrix();
        this.circuitryGlowMesh.setMatrixAt(glowIdx, dummy.matrix);
        this.circuitryGlowMesh.setColorAt(glowIdx, pCol);
        glowIdx++;
      }
      cs.pktGeo.attributes.position.needsUpdate = true;
      cs.pktGeo.attributes.color.needsUpdate = true;

      // Reactive IC Hub Blooms
      for (let i = 0; i < cs.ics.length; i++) {
        const ic = cs.ics[i];
        const pulse = ic.energy * 0.72 + (0.08 + 0.06 * Math.sin(t * 0.9 + i * 1.7));
        const sz = (ic.w * 0.72) * Math.min(1.0, pulse + 0.25);
        dummy.position.set(ic.x, ic.y, 0.03);
        dummy.scale.set(sz, sz, 1.0);
        dummy.updateMatrix();
        this.circuitryGlowMesh.setMatrixAt(glowIdx, dummy.matrix);
        cs.tmpWorkCol.copy(cs.tmpCopper).lerp(colKey, 0.55).multiplyScalar(pulse * 0.85);
        this.circuitryGlowMesh.setColorAt(glowIdx, cs.tmpWorkCol);
        glowIdx++;
      }

      // Reactive Discrete Component Glows (Capacitor charge bloom, Diode blink, Resistor warm shimmer)
      for (let c = 0; c < cs.components.length; c++) {
        const cp = cs.components[c];
        const e = cp.energy;
        const sz = e > 0.02 ? cp.glowSize * (0.45 + 0.65 * e) : 0.0;
        dummy.position.set(cp.x, cp.y, 0.05);
        dummy.scale.set(sz, sz, 1.0);
        dummy.updateMatrix();
        this.circuitryGlowMesh.setMatrixAt(glowIdx, dummy.matrix);
        const baseC = cp.kind === 'capacitor' ? colAcc : cp.kind === 'diode' ? colKey : colTrace;
        cs.tmpWorkCol.copy(baseC).multiplyScalar(e * 0.95);
        this.circuitryGlowMesh.setColorAt(glowIdx, cs.tmpWorkCol);
        glowIdx++;
      }

      // Occasional Delicate Micro-Sparks (fires every ~2.0-4.2s at a recently energized via or capacitor)
      cs.sparkCooldown -= safeDt;
      if (cs.sparkCooldown <= 0) {
        cs.sparkCooldown = 2.0 + Math.random() * 2.2;
        // Prefer an energized spark site, else any sparkable component
        let site = null;
        for (let c = 0; c < cs.components.length; c++) {
          const cand = cs.components[c];
          if (cand.isSparkSite && cand.energy > 0.25 && Math.random() < 0.55) {
            site = cand;
            break;
          }
        }
        if (!site && cs.components.length > 0) {
          site = cs.components[Math.floor(Math.random() * cs.components.length)];
        }
        if (site) {
          for (let s = 0; s < cs.sparks.length; s++) {
            const sp = cs.sparks[s];
            if (!sp.active) {
              sp.active = true;
              sp.x = site.x;
              sp.y = site.y;
              sp.age = 0.0;
              sp.life = 0.28 + Math.random() * 0.16;
              sp.rays = [];
              for (let r = 0; r < cs.raysPerSpark; r++) {
                const ang = (r / cs.raysPerSpark) * Math.PI * 2 + (Math.random() - 0.5) * 0.65;
                const len = 0.30 + Math.random() * 0.34;
                const j1 = (Math.random() - 0.5) * 0.18;
                const j2 = (Math.random() - 0.5) * 0.22;
                sp.rays.push({ ang, len, j1, j2 });
              }
              break;
            }
          }
        }
      }

      // Update Micro-Spark jagged hairline filaments & tiny spark-pad flash
      const spPos = cs.sparkPos;
      const spCol = cs.sparkCol;
      let sv = 0;
      for (let s = 0; s < cs.sparks.length; s++) {
        const sp = cs.sparks[s];
        if (sp.active) {
          sp.age += safeDt;
          if (sp.age >= sp.life) {
            sp.active = false;
          }
        }
        const spFade = sp.active ? Math.pow(1.0 - sp.age / sp.life, 1.55) : 0.0;
        const grow = sp.active ? Math.min(1.0, (sp.age / sp.life) * 3.2) : 0.0;
        const flashSz = spFade > 0.02 ? 0.68 * spFade : 0.0;
        dummy.position.set(sp.x, sp.y, 0.07);
        dummy.scale.set(flashSz, flashSz, 1.0);
        dummy.updateMatrix();
        this.circuitryGlowMesh.setMatrixAt(glowIdx, dummy.matrix);
        cs.tmpWorkCol.copy(this._whiteColor).lerp(colKey, 0.35).multiplyScalar(spFade);
        this.circuitryGlowMesh.setColorAt(glowIdx, cs.tmpWorkCol);
        glowIdx++;

        for (let r = 0; r < cs.raysPerSpark; r++) {
          const ray = sp.rays[r];
          for (let seg = 0; seg < cs.segsPerRay; seg++) {
            const b = sv * 3;
            if (!sp.active || !ray) {
              spPos[b] = spPos[b + 1] = spPos[b + 2] = 0;
              spPos[b + 3] = spPos[b + 4] = spPos[b + 5] = 0;
              spCol[b] = spCol[b + 1] = spCol[b + 2] = 0;
              spCol[b + 3] = spCol[b + 4] = spCol[b + 5] = 0;
            } else {
              const t0 = (seg / cs.segsPerRay) * grow;
              const t1 = ((seg + 1) / cs.segsPerRay) * grow;
              const ca = Math.cos(ray.ang);
              const sa = Math.sin(ray.ang);
              const px = -sa;
              const py = ca;
              const off0 = seg === 0 ? 0 : seg === 1 ? ray.j1 : ray.j2;
              const off1 = seg === 0 ? ray.j1 : seg === 1 ? ray.j2 : ray.j2 * 0.5;
              const x0 = sp.x + ca * ray.len * t0 + px * off0;
              const y0 = sp.y + sa * ray.len * t0 + py * off0;
              const x1 = sp.x + ca * ray.len * t1 + px * off1;
              const y1 = sp.y + sa * ray.len * t1 + py * off1;
              const br0 = spFade * (1.0 - (seg / cs.segsPerRay) * 0.45);
              const br1 = spFade * (1.0 - ((seg + 1) / cs.segsPerRay) * 0.65);

              spPos[b]     = x0; spPos[b + 1] = y0; spPos[b + 2] = 0.08;
              spPos[b + 3] = x1; spPos[b + 4] = y1; spPos[b + 5] = 0.08;
              spCol[b]     = br0; spCol[b + 1] = br0 * 0.96; spCol[b + 2] = br0 * 0.86;
              spCol[b + 3] = br1 * colKey.r; spCol[b + 4] = br1 * colKey.g; spCol[b + 5] = br1 * colKey.b;
            }
            sv += 2;
          }
        }
      }
      cs.sparkGeo.attributes.position.needsUpdate = true;
      cs.sparkGeo.attributes.color.needsUpdate = true;
      this.circuitryGlowMesh.instanceMatrix.needsUpdate = true;
      this.circuitryGlowMesh.instanceColor.needsUpdate = true;
    }

    const subjProgA = THREE.MathUtils.clamp(this.subjectClock.elapsed / Math.max(this.subjectClock.duration, 1.0), 0, 1);
    const subjProgB = smoothSubject * 0.18;
    this._evalSubjectAnchor(this.subjectClock.current, subjProgA, stageScaleX, this._subjAnchorA);
    this._evalSubjectAnchor(this.subjectClock.next, subjProgB, stageScaleX, this._subjAnchorB);

    // Universal Layer 3 vs. Layer 1 Sky Moon no-overlap clearance:
    // Whenever a backdrop sky moon (Dunes / Watercolor / Ukiyo-e) is visible, gently keep every Layer 3
    // subject anchor clear of the moon's upper-sky silhouette so top-layer elements never stack over the moon.
    const curBgShader = this.canvasClock.current.shader;
    const nextBgShader = this.canvasClock.next.shader;
    const hasBgMoon = (
      curBgShader === 13 || curBgShader === 16 || curBgShader === 17 || curBgShader === 21 ||
      (smoothCanvas > 0.02 && (nextBgShader === 13 || nextBgShader === 16 || nextBgShader === 17 || nextBgShader === 21))
    );
    const bgMoonWorldX = (this._backdropMoonNdcX || 0) * 11.2 * stageScaleX - 0.8;
    const bgMoonWorldY = (this._backdropMoonNdcY || 0.58) * 6.2;
    if (hasBgMoon) {
      const clearAnchorFromMoon = (anchVec) => {
        const dx = anchVec.x - bgMoonWorldX;
        const prox = Math.exp(-(dx * dx) / 30.0);
        const dy = anchVec.y - bgMoonWorldY;
        const minSepY = 4.6;
        if (prox > 0.01 && Math.abs(dy) < minSepY) {
          anchVec.y -= (minSepY - Math.abs(dy)) * prox;
          anchVec.y = THREE.MathUtils.clamp(anchVec.y, -3.6, 3.4);
        }
      };
      clearAnchorFromMoon(this._subjAnchorA);
      clearAnchorFromMoon(this._subjAnchorB);
    }

    // World 0: Sacred Geometry Tunnel (roaming off-center vanishing axis)
    const wTunnel = this.worldWeights[0];
    this.tunnelGroup.visible = wTunnel > 0.008;
    if (this.tunnelGroup.visible) {
      const anch = this._getWorldAnchor(0);
      // Respect right-side TV HUD when visible, open full-frame symmetrically when HUD is hidden
      const hudBiasX = -0.85 * this.hudMaskFactor;
      const constellationAngle = t * 0.026;

      for (let pIdx = 0; pIdx < this.tunnelPortals.length; pIdx++) {
        const portal = this.tunnelPortals[pIdx];

        // 3-Voice Musical Canon: gentle out-of-phase brightness swells so one portal leads while two echo
        const canonWave = 0.5 + 0.5 * Math.sin(t * portal.canonRate + portal.canonPhase);
        const canonVoice = 0.38 + 0.62 * canonWave;

        // Distinct color harmony voice per portal drawn from active palette
        if (portal.colorVoice === 'keyRim') {
          portal.outerMat.uniforms.uColorA.value.copy(this._curKey);
          portal.outerMat.uniforms.uColorB.value.copy(this._curRim);
          portal.innerMat.uniforms.uColorA.value.copy(this._curRim);
          portal.innerMat.uniforms.uColorB.value.copy(this._curKey);
          portal.lineMat.uniforms.uColor.value.copy(this._curKey);
        } else if (portal.colorVoice === 'accentKey') {
          portal.outerMat.uniforms.uColorA.value.copy(this._curAccent);
          portal.outerMat.uniforms.uColorB.value.copy(this._curKey);
          portal.innerMat.uniforms.uColorA.value.copy(this._curKey);
          portal.innerMat.uniforms.uColorB.value.copy(this._curAccent);
          portal.lineMat.uniforms.uColor.value.copy(this._curAccent);
        } else {
          portal.outerMat.uniforms.uColorA.value.copy(this._curRim);
          portal.outerMat.uniforms.uColorB.value.copy(this._curAccent);
          portal.innerMat.uniforms.uColorA.value.copy(this._curAccent);
          portal.innerMat.uniforms.uColorB.value.copy(this._curRim);
          portal.lineMat.uniforms.uColor.value.copy(this._curRim);
        }

        portal.outerMat.uniforms.uOpacity.value = wTunnel * 0.25 * canonVoice;
        portal.innerMat.uniforms.uOpacity.value = wTunnel * 0.19 * canonVoice;
        portal.lineMat.uniforms.uOpacity.value = wTunnel * 0.12 * canonVoice;

        // Slowly revolving triangular constellation + crossed-angle depth streams
        const orbAng = constellationAngle + portal.orbitPhase;
        const orbOffX = Math.cos(orbAng) * portal.orbitRx;
        const orbOffY = Math.sin(orbAng) * portal.orbitRy;

        const farCenterX = anch.x * 0.65 + hudBiasX + orbOffX + portal.crossFarX + Math.sin(t * 0.031 + pIdx * 1.7) * 1.1;
        const farCenterY = anch.y * 0.60 + orbOffY + portal.crossFarY + Math.cos(t * 0.027 + pIdx * 2.1) * 0.85;
        const nearCenterX = anch.x * 0.45 + hudBiasX + orbOffX * 0.52 + portal.crossNearX + Math.sin(t * 0.024 + pIdx * 2.4) * 0.9;
        const nearCenterY = anch.y * 0.45 + orbOffY * 0.52 + portal.crossNearY + Math.cos(t * 0.021 + pIdx * 1.5) * 0.7;

        const archCount = portal.archetypes.length;
        const rollingFamily = Math.floor(t * (0.028 + pIdx * 0.011)) % archCount;
        const pulseMult = portal.velocityMode === 'pulse'
          ? 0.72 + 0.56 * (0.5 + 0.5 * Math.sin(t * 0.48 + pIdx * 1.9))
          : 1.0;

        for (let i = 0; i < portal.rings.length; i++) {
          const ring = portal.rings[i];
          const ud = ring.userData;

          const zFactorPre = THREE.MathUtils.clamp((ring.position.z + (portal.span - 10.5)) / portal.span, 0, 1);
          const accelMult = portal.velocityMode === 'accel'
            ? 0.74 + 0.68 * zFactorPre * zFactorPre
            : 1.0;

          ring.position.z += safeDt * portal.baseSpeed * accelMult * pulseMult;

          if (ring.position.z > 10.5) {
            ring.position.z -= portal.span;
            const nextArchIdx = (rollingFamily + (i % archCount)) % archCount;
            const arch = portal.archetypes[nextArchIdx];
            ud.outerMesh.geometry = arch.outer;
            ud.innerMesh.geometry = arch.inner;
            ud.innerMesh.rotation.z = arch.innerRot;
            ud.latticeMesh.geometry = arch.filigree;
            ud.eccentricPhase += 0.79;
          }

          const zFactor = THREE.MathUtils.clamp((ring.position.z + (portal.span - 10.5)) / portal.span, 0, 1);
          const curveT = THREE.MathUtils.smoothstep(zFactor, 0.0, 1.0);

          const spineX = THREE.MathUtils.lerp(farCenterX, nearCenterX, curveT) +
            Math.sin(ring.position.z * (0.055 + pIdx * 0.016) + t * (0.085 + pIdx * 0.022) + pIdx * 2.0) * (1.15 - pIdx * 0.14);
          const spineY = THREE.MathUtils.lerp(farCenterY, nearCenterY, curveT) +
            Math.cos(ring.position.z * (0.050 + pIdx * 0.014) + t * (0.075 + pIdx * 0.020) + pIdx * 1.4) * (0.90 - pIdx * 0.10);

          const orbX = Math.cos(t * (0.048 + pIdx * 0.015) + ud.eccentricPhase) * ud.eccentricRadius;
          const orbY = Math.sin(t * (0.042 + pIdx * 0.014) + ud.eccentricPhase) * ud.eccentricRadius * 0.75;

          ring.position.x = spineX + orbX;
          ring.position.y = spineY + orbY;

          ring.rotation.z = ud.baseRot + t * ud.spinSpeed * ud.spinDir;
          ring.rotation.x = Math.sin(t * (0.065 + pIdx * 0.022) + ud.eccentricPhase) * ud.tiltAmp;
          ring.rotation.y = Math.cos(t * (0.058 + pIdx * 0.020) + ud.eccentricPhase) * ud.tiltAmp;

          // Smooth bloom in from deep space & dissolve gently near camera
          const spawnEnv = THREE.MathUtils.smoothstep(zFactor, 0.0, 0.14);
          const exitEnv = 1.0 - THREE.MathUtils.smoothstep(zFactor, 0.90, 1.0);
          const breathScale = (0.72 + 0.44 * Math.sin(zFactor * Math.PI)) * portal.scaleMult * (0.28 + 0.72 * spawnEnv * exitEnv);
          ring.scale.setScalar(breathScale);
        }
      }
    }

    // World 1: Procedural Ringed Exoplanet (off-center wide slow glide + grand fly-by depth arc)
    const wPlanet = this.worldWeights[1];
    this.planetGroup.visible = wPlanet > 0.008;
    if (this.planetGroup.visible) {
      const anch = this._getWorldAnchor(1);
      const flyWave = 0.5 - 0.5 * Math.cos(t * 0.058);
      const planetZ = THREE.MathUtils.lerp(-16.5, 2.0, flyWave * wPlanet);
      const planetX = anch.x + Math.sin(t * 0.041) * 1.35 - flyWave * 0.45;
      const planetY = anch.y + Math.cos(t * 0.036) * 0.85;

      this.planetCoreMat.uniforms.uTime.value = t;
      this.planetCoreMat.uniforms.uOpacity.value = wPlanet * 0.92;
      this.planetCoreMat.uniforms.uKeyColor.value.copy(this._curKey);
      this.planetCoreMat.uniforms.uRimColor.value.copy(this._curRim);
      this.planetCoreMat.uniforms.uAccentColor.value.copy(this._curAccent);

      this.planetAtmoMat.uniforms.uOpacity.value = wPlanet * 0.72;
      this.planetAtmoMat.uniforms.uColorA.value.copy(this._curRim);
      this.planetAtmoMat.uniforms.uColorB.value.copy(this._curKey);

      this.planetRingMat.uniforms.uTime.value = t;
      this.planetRingMat.uniforms.uOpacity.value = wPlanet * 0.9;
      this.planetRingMat.uniforms.uKeyColor.value.copy(this._curKey);
      this.planetRingMat.uniforms.uRimColor.value.copy(this._curRim);

      this.moonMatA.opacity = wPlanet * 0.9;
      this.moonMatA.emissive.copy(this._curRim);
      this.moonMatB.opacity = wPlanet * 0.9;
      this.moonMatB.emissive.copy(this._curKey);

      this.planetSphere.rotation.y = t * 0.055;
      this.planetRing.rotation.z = t * 0.03;
      this.planetGroup.position.set(planetX, planetY, planetZ);
      this.planetGroup.scale.setScalar(0.68 + 0.34 * wPlanet);

      this.moonA.position.set(Math.cos(t * 0.16) * 4.9, Math.sin(t * 0.16) * 1.25, Math.sin(t * 0.16) * 3.8);
      this.moonB.position.set(Math.cos(-t * 0.24 + 2.0) * 3.8, Math.sin(-t * 0.24 + 2.0) * 1.6, Math.sin(-t * 0.24 + 2.0) * 3.1);
    }

    // World 2: Underwater Bioluminescence Reef (widely spaced pelagic jellyfish across distinct ocean quadrants)
    const wBio = this.worldWeights[2];
    this.biolumGroup.visible = wBio > 0.008;
    if (this.biolumGroup.visible) {
      const anch = this._getWorldAnchor(2);
      this.biolumGroup.position.set(anch.x * 0.24, anch.y * 0.20, 0);

      this.jellyBellMat.uniforms.uTime.value = t;
      this.jellyBellMat.uniforms.uOpacity.value = wBio * 0.85;
      this.jellyBellMat.uniforms.uColorA.value.copy(this._curRim);
      this.jellyBellMat.uniforms.uColorB.value.copy(this._curKey);

      this.jellyCoreMat.opacity = wBio * 0.72;
      this.jellyCoreMat.emissive.copy(this._curKey);
      this.tentacleMat.opacity = wBio * 0.42;
      this.tentacleMat.color.copy(this._curRim).lerp(this._curKey, 0.35);

      for (let i = 0; i < this.jellies.length; i++) {
        const j = this.jellies[i];
        const ud = j.userData;
        const driftY = Math.sin(t * ud.speed + ud.phase) * 0.95;
        const driftX = Math.cos(t * ud.speed * 0.7 + ud.phase) * 0.90;
        const driftZ = Math.sin(t * 0.055 + ud.phase) * 2.8;
        j.position.set(ud.basePos.x * stageScaleX + driftX, ud.basePos.y + driftY, ud.basePos.z + driftZ);
        j.rotation.z = Math.sin(t * 0.22 + ud.phase) * 0.18;
        j.rotation.y = t * 0.07 + ud.phase;
      }

      this.planktonMat.opacity = wBio * 0.78;
      this.planktonMat.emissive.copy(this._curRim).lerp(this._curKey, 0.4);
      for (let i = 0; i < this.planktonData.length; i++) {
        const p = this.planktonData[i];
        p.y += safeDt * p.speed;
        if (p.y > 8.5) p.y = -8.5;
        const swayX = Math.sin(t * 0.35 + p.phase) * 0.45;
        const swayZ = Math.cos(t * 0.28 + p.phase) * 0.35;
        const pulseScale = p.scale * (0.75 + 0.35 * Math.sin(t * 1.1 + p.phase));
        this._dummy.position.set(p.x + swayX, p.y, p.z + swayZ);
        this._dummy.rotation.set(t * 0.2 + p.phase, t * 0.15, 0);
        this._dummy.scale.setScalar(pulseScale);
        this._dummy.updateMatrix();
        this.planktonMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.planktonMesh.instanceMatrix.needsUpdate = true;
    }

    // World 3: Supernova & Relativistic Accretion Vortex (off-center slow glide)
    const wVortex = this.worldWeights[3];
    this.vortexGroup.visible = wVortex > 0.008;
    if (this.vortexGroup.visible) {
      const anch = this._getWorldAnchor(3);
      const vortexDepthWave = 0.5 - 0.5 * Math.cos(t * 0.052 + 1.1);
      const vortexZ = THREE.MathUtils.lerp(-15.0, 1.4, vortexDepthWave * wVortex);
      const vortexX = anch.x + Math.sin(t * 0.038 + 0.7) * 1.3;
      const vortexY = anch.y + Math.cos(t * 0.032) * 0.85;

      this.vortexPointsMat.opacity = wVortex * 0.85;
      this.vortexPoints.rotation.y = t * 0.065;

      this.vortexCoreMat.uniforms.uOpacity.value = wVortex * 0.88;
      this.vortexCoreMat.uniforms.uColorA.value.copy(this._curKey);
      this.vortexCoreMat.uniforms.uColorB.value.copy(this._curAccent);

      this.vortexRingMat.opacity = wVortex * 0.65;
      this.vortexRingMat.color.copy(this._curKey);
      this.vortexRingMat.emissive.copy(this._curRim);

      this.vortexRingA.rotation.x = Math.PI * 0.5 + Math.sin(t * 0.14) * 0.32;
      this.vortexRingA.rotation.y = t * 0.11;
      this.vortexRingB.rotation.y = -t * 0.085;
      this.vortexRingB.rotation.z = Math.cos(t * 0.12) * 0.28;
      this.vortexGroup.position.set(vortexX, vortexY, vortexZ);
      this.vortexGroup.rotation.z = Math.sin(t * 0.04) * 0.24;
      this.vortexGroup.scale.setScalar(0.76 + 0.28 * wVortex);
    }

    // World 4: Celestial Crystal Orrery (off-center slow glide)
    const wOrrery = this.worldWeights[4];
    this.orreryGroup.visible = wOrrery > 0.008;
    if (this.orreryGroup.visible) {
      const anch = this._getWorldAnchor(4);
      const orreryDepthWave = 0.5 - 0.5 * Math.cos(t * 0.055 + 2.3);
      const orreryZ = THREE.MathUtils.lerp(-16.0, 2.0, orreryDepthWave * wOrrery);
      const orreryX = anch.x + Math.cos(t * 0.039) * 1.4;
      const orreryY = anch.y + Math.sin(t * 0.034) * 0.85;

      this.orreryRingMat.uniforms.uOpacity.value = wOrrery * 0.42;
      this.orreryRingMat.uniforms.uColorA.value.copy(this._curKey);
      this.orreryRingMat.uniforms.uColorB.value.copy(this._curRim);

      this.orreryStarMatA.uniforms.uOpacity.value = wOrrery * 0.88;
      this.orreryStarMatA.uniforms.uColorA.value.copy(this._curKey);
      this.orreryStarMatA.uniforms.uColorB.value.copy(this._curAccent);

      this.orreryStarMatB.uniforms.uOpacity.value = wOrrery * 0.84;
      this.orreryStarMatB.uniforms.uColorA.value.copy(this._curRim);
      this.orreryStarMatB.uniforms.uColorB.value.copy(this._curKey);

      this.orreryShardMat.uniforms.uOpacity.value = wOrrery * 0.58;
      this.orreryShardMat.uniforms.uColorA.value.copy(this._curRim);
      this.orreryShardMat.uniforms.uColorB.value.copy(this._curAccent);

      for (let i = 0; i < this.orreryRings.length; i++) {
        const ring = this.orreryRings[i];
        const dir = i % 2 === 0 ? 1 : -1;
        ring.rotation.x += safeDt * (0.04 + i * 0.014) * dir;
        ring.rotation.y += safeDt * (0.055 - i * 0.008) * -dir;
      }

      this.orreryStarA.position.set(Math.cos(t * 0.28) * 0.85, Math.sin(t * 0.22) * 0.35, Math.sin(t * 0.28) * 0.85);
      this.orreryStarB.position.set(-Math.cos(t * 0.28) * 1.15, -Math.sin(t * 0.22) * 0.45, -Math.sin(t * 0.28) * 1.15);

      for (let i = 0; i < this.orreryShards.length; i++) {
        const sh = this.orreryShards[i];
        const ud = sh.userData;
        const ang = t * ud.orbitSpeed + ud.phase;
        const r = ud.orbitRadius;
        sh.position.set(
          Math.cos(ang) * r,
          Math.sin(ang) * r * Math.sin(ud.inclination),
          Math.sin(ang) * r * Math.cos(ud.inclination)
        );
        sh.rotation.y = -ang;
        sh.rotation.z = Math.sin(t * 0.3 + ud.phase) * 0.45;
      }

      this.orreryGroup.position.set(orreryX, orreryY, orreryZ);
      this.orreryGroup.scale.setScalar(0.75 + 0.28 * wOrrery);
    }

    // World 6: Psychedelic Bioluminescent Mushroom Grove (5 scattered mushrooms revolving slowly
    // counter-clockwise like a celestial constellation wheel, with ~30° natural tilts)
    const wMush = this.worldWeights[6];
    this.mushroomGroup.visible = wMush > 0.008;
    if (this.mushroomGroup.visible) {
      const anch = this._getWorldAnchor(6);
      this.mushroomCapMat.uniforms.uTime.value = t;
      this.mushroomCapMat.uniforms.uOpacity.value = wMush * 0.82;
      this.mushroomCapMat.uniforms.uColorA.value.copy(this._curRim);
      this.mushroomCapMat.uniforms.uColorB.value.copy(this._curKey);
      this.mushroomCapMat.uniforms.uColorC.value.copy(this._curAccent);

      this.mushroomStemMat.uniforms.uOpacity.value = wMush * 0.56;
      this.mushroomStemMat.uniforms.uColorA.value.copy(this._curAccent);
      this.mushroomStemMat.uniforms.uColorB.value.copy(this._curRim);

      // Serene counter-clockwise constellation-style wheel hub gently breathing across the frame
      const hubX = -0.9 * stageScaleX + anch.x * 0.18;
      const hubY = 0.15 + anch.y * 0.14;
      const wheelAngle = t * 0.032;
      const groveZ = Math.sin(t * 0.044) * 1.6;

      for (let i = 0; i < this.mushrooms.length; i++) {
        const sh = this.mushrooms[i];
        const ud = sh.userData;
        const ang = ud.orbitAngle + wheelAngle;
        // Subtle organic radial & vertical breathing around each mushroom's wide elliptical sky-wheel path
        const radBreath = 1.0 + Math.sin(t * 0.075 + ud.phase) * 0.07;
        const px = hubX + Math.cos(ang) * ud.orbitRx * radBreath * stageScaleX;
        const py = hubY + Math.sin(ang) * ud.orbitRy * radBreath + Math.sin(t * 0.16 + ud.phase) * 0.32;
        const pz = ud.zBase + groveZ + Math.cos(t * 0.055 + ud.phase * 0.9) * 1.15;

        sh.position.set(px, py, pz);
        // ~30° natural lean with slow dreamy sway and subtle gill-revealing pitch
        sh.rotation.z = ud.baseTiltZ + Math.sin(t * 0.22 + ud.phase) * 0.10;
        sh.rotation.x = ud.baseTiltX + Math.cos(t * 0.17 + ud.phase * 1.1) * 0.09;
        sh.rotation.y = ud.baseYaw + Math.sin(t * 0.13 + ud.phase) * 0.34;
      }
    }

    // World 7: Swaying Weeping Willow Veil & Unfurling Fractal Fern Fronds (gentle wide canopy drift)
    const wWillow = this.worldWeights[7];
    this.willowGroup.visible = wWillow > 0.008;
    if (this.willowGroup.visible) {
      const anch = this._getWorldAnchor(7);
      this.willowGroup.position.set((anch.x + 1.6) * 0.55, anch.y * 0.16, 0);

      for (let i = 0; i < this.willowStrands.length; i++) {
        const st = this.willowStrands[i];
        st.mat.uniforms.uTime.value = t;
        st.mat.uniforms.uOpacity.value = wWillow * 0.26;
        st.mat.uniforms.uColorA.value.copy(this._curAccent);
        st.mat.uniforms.uColorB.value.copy(this._curKey);
      }

      this.fernMat.uniforms.uOpacity.value = wWillow * 0.42;
      this.fernMat.uniforms.uColorA.value.copy(this._curAccent);
      this.fernMat.uniforms.uColorB.value.copy(this._curKey);

      for (let i = 0; i < this.fernFronds.length; i++) {
        const fr = this.fernFronds[i];
        const ud = fr.userData;
        fr.rotation.z = ud.rotZ + Math.sin(t * 0.28 + ud.phase) * 0.11;
        fr.rotation.y = Math.cos(t * 0.18 + ud.phase) * 0.18;
        const unfurl = ud.scale * (0.90 + 0.12 * Math.sin(t * 0.16 + ud.phase));
        fr.scale.setScalar(unfurl);
      }
    }

    // World 8: Crystalline Icicle Sanctuary (gentle lateral glacial drift)
    const wIce = this.worldWeights[8];
    this.icicleGroup.visible = wIce > 0.008;
    if (this.icicleGroup.visible) {
      const anch = this._getWorldAnchor(8);
      this.icicleGroup.position.set((anch.x + 1.6) * 0.55, anch.y * 0.16, 0);

      this.iceCrystalMat.uniforms.uTime.value = t;
      this.iceCrystalMat.uniforms.uOpacity.value = wIce * 0.62;
      this.iceCrystalMat.uniforms.uColorA.value.copy(this._iceTint).lerp(this._curRim, 0.35);
      this.iceCrystalMat.uniforms.uColorB.value.copy(this._curKey).lerp(this._curRim, 0.55);

      for (let i = 0; i < this.icicles.length; i++) {
        const ic = this.icicles[i];
        ic.position.y = ic.userData.baseY + Math.sin(t * 0.22 + ic.userData.phase) * 0.16;
        ic.rotation.y = t * 0.05 + ic.userData.phase;
      }

      for (let i = 0; i < this.icePrisms.length; i++) {
        const pr = this.icePrisms[i];
        const ud = pr.userData;
        const depthSweep = Math.sin(t * 0.055 + ud.phase) * 3.6;
        pr.position.set(
          ud.basePos.x + Math.sin(t * 0.14 + ud.phase) * 0.75,
          ud.basePos.y + Math.cos(t * 0.18 + ud.phase) * 0.65,
          ud.basePos.z + depthSweep
        );
        pr.rotation.x += safeDt * ud.spinX;
        pr.rotation.y += safeDt * ud.spinY;
      }
    }

    // World 9: Grand Tilted Spiral Galaxy (off-center slow glide)
    const wGalaxy = this.worldWeights[9];
    this.galaxyGroup.visible = wGalaxy > 0.008;
    if (this.galaxyGroup.visible) {
      const anch = this._getWorldAnchor(9);
      const depthSweep = Math.sin(t * 0.048) * 3.4;
      this.galaxyGroup.position.set(
        anch.x + Math.sin(t * 0.065) * 0.95,
        anch.y + Math.cos(t * 0.055) * 0.65,
        -10.2 + depthSweep
      );
      this.galaxyPivot.rotation.x = 1.04 + Math.sin(t * 0.045) * 0.16;
      this.galaxyPivot.rotation.z = -0.22 + Math.cos(t * 0.038) * 0.14;
      this.galaxyStars.rotation.y = t * 0.055;
      this.galaxyHalo.rotation.z = -t * 0.03;

      this.galaxyStarsMat.opacity = wGalaxy * 0.82;
      this.galaxyCoreMat.uniforms.uOpacity.value = wGalaxy * 0.72;
      this.galaxyCoreMat.uniforms.uColorA.value.copy(this._eclipseGold).lerp(this._curKey, 0.4);
      this.galaxyCoreMat.uniforms.uColorB.value.copy(this._curAccent).lerp(this._curRim, 0.4);
      this.galaxyHaloMat.opacity = wGalaxy * 0.14;
      this.galaxyHaloMat.color.copy(this._curRim);
    }

    // World 10: Luminous Sculpted Hearts (off-center slow glide + calm meditative heartbeat pulse)
    const wHearts = this.worldWeights[10];
    this.heartsGroup.visible = wHearts > 0.008;
    if (this.heartsGroup.visible) {
      const anch = this._getWorldAnchor(10);
      this.heartRibbonMat.uniforms.uTime.value = t;
      this.heartRibbonMat.uniforms.uOpacity.value = wHearts * 0.72;
      this.heartRibbonMat.uniforms.uColorA.value.copy(this._heartRose).lerp(this._curKey, 0.48);
      this.heartRibbonMat.uniforms.uColorB.value.copy(this._whiteColor).lerp(this._curRim, 0.55);

      this.heartCoreMat.opacity = wHearts * 0.28;
      this.heartCoreMat.color.copy(this._heartRose).lerp(this._curAccent, 0.45);
      this.heartCoreMat.emissive.copy(this._curKey).lerp(this._heartRose, 0.45);

      for (let i = 0; i < this.sculptedHearts.length; i++) {
        const h = this.sculptedHearts[i];
        const ud = h.userData;
        // Soft double-peak organic heartbeat over a calm ~3.8s cycle
        const beatPhase = (t * 0.26 + ud.phase * 0.15) % 1.0;
        const beat1 = Math.exp(-Math.pow((beatPhase - 0.14) * 14.0, 2));
        const beat2 = Math.exp(-Math.pow((beatPhase - 0.28) * 16.0, 2)) * 0.65;
        const pulseScale = ud.baseScale * (1.0 + (beat1 + beat2) * 0.085);

        const weightX = i === 0 ? 0.85 : 0.45;
        const weightY = i === 0 ? 0.75 : 0.42;
        h.position.set(
          ud.basePos.x + (anch.x + 1.5) * weightX + Math.sin(t * 0.11 + ud.phase) * 0.75,
          ud.basePos.y + anch.y * weightY + Math.cos(t * 0.14 + ud.phase) * 0.55,
          ud.basePos.z + Math.sin(t * 0.055 + ud.phase) * 2.8
        );
        h.scale.setScalar(pulseScale);
        h.rotation.y = Math.sin(t * ud.rotSpeed + ud.phase) * 0.55;
        h.rotation.z = Math.cos(t * 0.09 + ud.phase) * 0.14;
        ud.innerMesh.rotation.y = 0.28 + Math.sin(t * 0.22 + ud.phase) * 0.24;
      }
    }

    // World 12: Solar Eclipse & Diamond Corona (serene right-to-left celestial glide, separated from constellations)
    const wConst = this.worldWeights[11];
    const wEclipse = this.worldWeights[12];
    this.eclipseGroup.visible = wEclipse > 0.008;
    if (this.eclipseGroup.visible) {
      const anch = this._getWorldAnchor(12);
      const depthSweep = Math.sin(t * 0.045) * 2.1;
      // Steady slow right-to-left celestial transit so the moon passes opposite to left-to-right constellations
      const transitSpan = 10.5 * stageScaleX;
      const eclipseFrac = ((t * 0.0075 + 0.18) % 1.0 + 1.0) % 1.0;
      const eclipseX = THREE.MathUtils.lerp(transitSpan * 0.85, -transitSpan * 1.05, eclipseFrac);
      // When overlapping in transition with constellations, glide calmly in the upper sky lane
      const eclipseY = THREE.MathUtils.lerp(anch.y + Math.cos(t * 0.042) * 0.50, 2.55, wConst * 0.85);
      this.eclipseGroup.position.set(eclipseX, eclipseY, -9.6 + depthSweep);

      this.eclipseCoronaMat.uniforms.uTime.value = t;
      this.eclipseCoronaMat.uniforms.uOpacity.value = wEclipse * 0.86;
      this.eclipseCoronaMat.uniforms.uColorCore.value.copy(this._eclipseGold).lerp(this._curKey, 0.38);
      this.eclipseCoronaMat.uniforms.uColorHalo.value.copy(this._warmEmberA).lerp(this._curAccent, 0.52);

      this.eclipseMoonMat.opacity = wEclipse * 0.94;
      this.eclipseRimMat.opacity = wEclipse * 0.48;
      this.eclipseRimMat.color.copy(this._eclipseGold).lerp(this._curKey, 0.35);
      this.eclipseRim.scale.setScalar(1.0 + Math.sin(t * 0.5) * 0.008);
    }

    // World 11: Real-Sky Circumpolar Star-Map Constellations (loose organic celestial wheel turning naturally
    // counter-clockwise around Polaris / North Star; unbroken circular paths & gossamer translucency)
    this.constellationGroup.visible = wConst > 0.008;
    if (this.constellationGroup.visible) {
      const curShader = this.canvasClock.current.shader;
      const nextShader = this.canvasClock.next.shader;
      const hasBackdropMoon = (
        curShader === 13 || curShader === 16 || curShader === 17 || curShader === 21 ||
        (smoothCanvas > 0.02 && (nextShader === 13 || nextShader === 16 || nextShader === 17 || nextShader === 21))
      );

      // World-space coordinates of any visible moon purely for soft shimmer blending (never breaks circular orbits!)
      const bgMoonX = (this._backdropMoonNdcX || 0) * 11.2 * stageScaleX - 0.8;
      const bgMoonY = (this._backdropMoonNdcY || 0.45) * 6.2;

      // Place Polaris hub calmly left-of-center so the right-side clock/weather HUD stays wide open
      const poleX = -2.2 * stageScaleX;
      const poleY = 0.45;
      const poleZ = -10.8;
      const wheelAngle = t * 0.026; // Serene counter-clockwise Northern Hemisphere circumpolar rotation
      const cosW = Math.cos(wheelAngle);
      const sinW = Math.sin(wheelAngle);
      const dprNow = this.renderer ? this.renderer.getPixelRatio() : 1.0;

      this.constellationWheel.position.set(poleX, poleY, poleZ);
      this.constellationWheel.rotation.set(0, 0, wheelAngle);

      for (let i = 0; i < this.constellationItems.length; i++) {
        const item = this.constellationItems[i];
        // Subtle organic depth breathing only (circular x/y path stays 100% pure and unbroken)
        item.group.position.z = item.zOffset + Math.sin(t * 0.024 + item.phase) * 0.45;

        // World-space center of this constellation along its true circular path
        const wx = poleX + item.localX * cosW - item.localY * sinW;
        const wy = poleY + item.localX * sinW + item.localY * cosW;

        // Gentle celestial horizon fade as outer-arc constellations rise & dip near screen margins
        const horizonY = THREE.MathUtils.smoothstep(12.2 - Math.abs(wy), 0.0, 3.6);
        const horizonX = THREE.MathUtils.smoothstep(18.5 * stageScaleX - Math.abs(wx), 0.0, 4.2);
        const hudSoften = wx > 6.2 * stageScaleX ? 0.80 : 1.0;

        // Soft translucent shimmer when a moon glides directly across a constellation (orbit stays completely unbroken)
        let targetMoonDim = 1.0;
        const applyMoonShimmer = (mx, my, radSq, weight) => {
          if (weight <= 0.01) return;
          const dx = wx - mx;
          const dy = wy - my;
          const prox = Math.exp(-(dx * dx + dy * dy) / radSq) * weight;
          targetMoonDim = Math.min(targetMoonDim, 1.0 - prox * 0.58);
        };
        if (hasBackdropMoon) {
          applyMoonShimmer(bgMoonX, bgMoonY, 20.0, 1.0);
        }
        if (wEclipse > 0.02) {
          applyMoonShimmer(this.eclipseGroup.position.x, this.eclipseGroup.position.y, 24.0, Math.min(1.0, wEclipse * 1.4));
        }
        if (wPlanet > 0.02) {
          applyMoonShimmer(this.planetGroup.position.x, this.planetGroup.position.y, 20.0, Math.min(1.0, wPlanet * 1.4));
        }
        item.curMoonDim = THREE.MathUtils.damp(item.curMoonDim, targetMoonDim, 2.2, safeDt);

        // Gossamer translucent presence so Layer 1 & Layer 2 shimmer softly right through the star map
        const vis = wConst * horizonY * horizonX * hudSoften * item.curMoonDim;
        item.lineMat.uniforms.uTime.value = t;
        item.lineMat.uniforms.uOpacity.value = vis * 0.40;
        item.lineMat.uniforms.uColorA.value.copy(this._eclipseGold).lerp(this._curKey, 0.35);
        item.lineMat.uniforms.uColorB.value.copy(this._curRim).lerp(this._whiteColor, 0.35);
        item.starMat.uniforms.uTime.value = t;
        item.starMat.uniforms.uPixelRatio.value = dprNow;
        item.starMat.uniforms.uOpacity.value = vis * 0.76;
      }

      this.constellationGroup.position.set(0, 0, 0);
      this.astrolabeRingA.position.set(poleX, poleY, -13.5);
      this.astrolabeRingB.position.set(poleX, poleY, -13.5);
      this.astrolabeMat.opacity = wConst * 0.075;
      this.astrolabeMat.color.copy(this._curRim);
      this.astrolabeRingA.rotation.z = t * 0.020;
      this.astrolabeRingB.rotation.x = 0.58 + t * 0.017;
      this.astrolabeRingB.rotation.y = 0.42 - t * 0.014;
    }

    // World 13: Gliding Bioluminescent Manta Ray (wide off-center pelagic sweep)
    const wManta = this.worldWeights[13];
    this.mantaGroup.visible = wManta > 0.008;
    if (this.mantaGroup.visible) {
      const anch = this._getWorldAnchor(13);
      for (let i = 0; i < this.mantas.length; i++) {
        const m = this.mantas[i];
        const { cfg, mat, spineMat } = m.userData;
        const a = t * cfg.speed + cfg.phase;
        // Wide graceful figure-eight underwater/astral gliding arc spanning opposite quadrants
        const scaledRadX = cfg.radiusX * stageScaleX;
        const px = cfg.offset.x * stageScaleX + anch.x * (i === 0 ? 0.42 : -0.26) + Math.sin(a) * scaledRadX;
        const py = cfg.offset.y + anch.y * (i === 0 ? 0.48 : -0.28) + Math.sin(a * 1.5) * cfg.radiusY;
        const pz = cfg.offset.z + Math.cos(a * 0.85) * cfg.radiusZ;

        // Tangent heading along glide path so the manta always banks naturally into turns
        const dx = Math.cos(a) * scaledRadX * cfg.speed;
        const dy = Math.cos(a * 1.5) * cfg.radiusY * cfg.speed * 1.5;
        const dz = -Math.sin(a * 0.85) * cfg.radiusZ * cfg.speed * 0.85;

        m.position.set(px, py, pz);
        m.rotation.y = Math.atan2(dx, dz);
        m.rotation.x = -Math.atan2(dy, Math.hypot(dx, dz) + 0.001) * 0.65;
        m.rotation.z = -dx * 0.42;

        mat.uniforms.uTime.value = t;
        mat.uniforms.uOpacity.value = wManta * (i === 0 ? 0.78 : 0.46);
        mat.uniforms.uColorBody.value.copy(this._curAccent).lerp(this._mantaGlow, 0.38);
        mat.uniforms.uColorGlow.value.copy(this._mantaGlow).lerp(this._curRim, 0.45);
        spineMat.opacity = wManta * (i === 0 ? 0.34 : 0.18);
        spineMat.color.copy(this._curRim).lerp(this._mantaGlow, 0.45);
      }
    }

    // World 14: Floating Champagne-Gold Musical Notes (aimless drift -> loose breathing heart -> gentle release)
    const wMelody = this.worldWeights[14];
    this.melodyGroup.visible = wMelody > 0.008;
    if (!this.melodyGroup.visible) {
      this.melodyLocalTime = 0;
    } else {
      this.melodyLocalTime += safeDt;
      const anch = this._getWorldAnchor(14);
      // Burnished champagne gold with gentle ~15% translucency so layers underneath shimmer softly through
      this.noteGoldMat.opacity = wMelody * 0.79;
      this.noteGoldMat.depthWrite = false;
      this.noteGoldMat.color.setHex(0xfbe9c7).lerp(this._whiteColor, 0.12);
      this.noteGoldMat.emissive.setHex(0xd9a857).lerp(this._curKey, 0.22).multiplyScalar(0.55);

      this.noteGlowMat.uniforms.uTime.value = t;
      this.noteGlowMat.uniforms.uOpacity.value = wMelody * 0.44;
      this.noteGlowMat.uniforms.uColorA.value.setHex(0xfff4d6).lerp(this._curKey, 0.20);
      this.noteGlowMat.uniforms.uColorB.value.setHex(0xe8be72).lerp(this._curRim, 0.24);

      // Slow 54-second breathing cycle:
      //   0.00..0.30: Aimless floating across the entire art space (~16s)
      //   0.30..0.56: Organic staggered gathering into a loose heart (~14s)
      //   0.56..0.76: Loose heart breathes & lingers gracefully (~11s)
      //   0.76..0.96: Soft release back into aimless floating (~11s)
      const cyclePos = (this.melodyLocalTime / 54.0) % 1.0;

      // Heart center stays gracefully off the HUD column and clear of any upper sky moon
      const heartCenterX = anch.x * 0.34 - 0.85 * stageScaleX + Math.sin(t * 0.055) * 0.65;
      const moonDropY = hasBgMoon ? -0.95 : 0.0;
      const heartCenterY = THREE.MathUtils.clamp(anch.y * 0.30 + moonDropY + Math.cos(t * 0.048) * 0.32, -1.65, 0.65);
      const heartBreath = 1.0 + Math.sin(t * 0.38) * 0.038;

      for (let i = 0; i < this.melodyNotes.length; i++) {
        const n = this.melodyNotes[i];

        // Staggered per-note gathering envelope so notes drift in/out organically instead of snapping together
        const cp = ((cyclePos + n.gatherDelay) % 1.0 + 1.0) % 1.0;
        const gatherIn = THREE.MathUtils.smootherstep(cp, 0.28, 0.56);
        const scatterOut = 1.0 - THREE.MathUtils.smootherstep(cp, 0.76, 0.96);
        const form = gatherIn * scatterOut;

        // 1. Aimless free-float coordinates spanning the full canvas
        const wx = n.wanderX * stageScaleX + Math.sin(t * n.driftFreqX + n.phase) * 1.45;
        const wy = n.wanderY + Math.cos(t * n.driftFreqY + n.phase * 1.3) * 1.05;
        const wz = n.wanderZ + Math.sin(t * n.driftFreqZ + n.phase) * 1.35;

        // 2. Loose heart coordinates (notes keep soft individual bobbing & airy separation even when gathered)
        const hx = heartCenterX + n.heartX * heartBreath * stageScaleX + Math.sin(t * 0.24 + n.phase) * 0.26;
        const hy = heartCenterY + n.heartY * heartBreath + Math.cos(t * 0.22 + n.phase * 1.1) * 0.22;
        const hz = n.heartZ + Math.sin(t * 0.16 + n.phase) * 0.45;

        const px = THREE.MathUtils.lerp(wx, hx, form);
        const py = THREE.MathUtils.lerp(wy, hy, form);
        const pz = THREE.MathUtils.lerp(wz, hz, form);
        n.mesh.position.set(px, py, pz);

        // Aimless gentle 3D tumble -> softly faces the viewer with a playful tilted lilt inside the loose heart
        const wanderRx = Math.sin(t * n.wanderSpinX + n.phase) * 0.34;
        const wanderRy = Math.sin(t * n.wanderSpinY + n.phase * 0.8) * 0.62;
        const wanderRz = Math.sin(t * 0.18 + n.phase) * 0.32 + n.wanderTiltZ;

        const heartRx = Math.sin(t * 0.20 + n.phase) * 0.12;
        const heartRy = Math.sin(t * 0.22 + n.phase) * 0.26;
        const heartRz = n.wanderTiltZ * 0.55 + Math.sin(t * 0.16 + n.phase) * 0.10;

        n.mesh.rotation.set(
          THREE.MathUtils.lerp(wanderRx, heartRx, form),
          THREE.MathUtils.lerp(wanderRy, heartRy, form),
          THREE.MathUtils.lerp(wanderRz, heartRz, form)
        );
        n.mesh.scale.setScalar(n.baseScale * (1.0 + form * 0.08));
      }
    }

    // World 15: Schools of Glass Fish (wide airy pelagic spread across the full canvas, never bunched)
    const wFish = this.worldWeights[15];
    this.fishGroup.visible = wFish > 0.008;
    if (this.fishGroup.visible) {
      const anch = this._getWorldAnchor(15);
      this.fishMat.uniforms.uTime.value = t;
      this.fishMat.uniforms.uOpacity.value = wFish * 0.80;
      this.fishMat.uniforms.uColorA.value.copy(this._mantaGlow).lerp(this._curAccent, 0.38);
      this.fishMat.uniforms.uColorB.value.copy(this._iceTint).lerp(this._curKey, 0.35);

      const sweepX = 3.2 * stageScaleX;
      for (let i = 0; i < this.fishData.length; i++) {
        const f = this.fishData[i];
        const a = t * 0.15 * f.speedScale + f.phaseOffset;
        const px = anch.x * 0.26 + Math.sin(a) * sweepX + f.laneX * stageScaleX;
        const py = anch.y * 0.22 + Math.sin(a * 1.4) * 0.85 + f.laneY;
        const pz = -9.4 + Math.cos(a * 0.82) * 3.8 + f.laneZ;

        const dx = Math.cos(a) * sweepX * 0.15 * f.speedScale;
        const dy = Math.cos(a * 1.4) * 0.85 * 0.21 * f.speedScale;
        const dz = -Math.sin(a * 0.82) * 3.8 * 0.123 * f.speedScale;

        this._dummy.position.set(px, py, pz);
        this._dummy.rotation.set(
          -Math.atan2(dy, Math.hypot(dx, dz) + 0.001) * 0.72,
          Math.atan2(dx, dz),
          -dx * 0.20
        );
        this._dummy.scale.setScalar(f.scale);
        this._dummy.updateMatrix();
        this.fishMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.fishMesh.instanceMatrix.needsUpdate = true;
    }

    // World 16: Fluffy Dandelion Seed Stage Clock (off-center gliding puffball shedding luminous parachute seeds)
    const wDandelion = this.worldWeights[16];
    this.dandelionGroup.visible = wDandelion > 0.008;
    if (this.dandelionGroup.visible) {
      const anch = this._getWorldAnchor(16);

      this.dandCoreMat.uniforms.uTime.value = t;
      this.dandCoreMat.uniforms.uOpacity.value = wDandelion * 0.58;
      this.dandCoreMat.uniforms.uColorA.value.copy(this._eclipseGold).lerp(this._curKey, 0.38);
      this.dandCoreMat.uniforms.uColorB.value.copy(this._whiteColor).lerp(this._curRim, 0.32);

      this.dandAuraMat.uniforms.uTime.value = t;
      this.dandAuraMat.uniforms.uOpacity.value = wDandelion * 0.20;
      this.dandAuraMat.uniforms.uColorA.value.copy(this._whiteColor).lerp(this._eclipseGold, 0.30);
      this.dandAuraMat.uniforms.uColorB.value.copy(this._iceTint).lerp(this._curRim, 0.35);

      this.dandStalkMat.opacity = wDandelion * 0.38;
      this.dandStalkMat.color.copy(this._whiteColor).lerp(this._eclipseGold, 0.28);
      this.dandAcheneMat.opacity = wDandelion * 0.72;
      this.dandAcheneMat.color.copy(this._eclipseGold).lerp(this._curKey, 0.35);
      this.dandFluffMat.opacity = wDandelion * 0.54;
      this.dandFluffMat.color.copy(this._whiteColor).lerp(this._curKey, 0.16);
      this.dandDriftProfileMat.opacity = wDandelion * 0.82;
      this.dandDriftProfileMat.color.copy(this._whiteColor).lerp(this._curKey, 0.18);
      this.dandDriftCapMat.opacity = wDandelion * 0.62;
      this.dandDriftCapMat.color.copy(this._whiteColor).lerp(this._eclipseGold, 0.22);

      const heroX = anch.x + Math.sin(t * 0.085) * 0.65;
      const heroY = anch.y - 0.15 + Math.cos(t * 0.095) * 0.45;
      const heroZ = -7.8 + Math.sin(t * 0.045) * 2.0;
      this.dandelionHero.position.set(heroX, heroY, heroZ);
      this.dandelionHero.rotation.set(
        0.10 + Math.sin(t * 0.12) * 0.08,
        t * 0.045,
        -0.14 + Math.cos(t * 0.16) * 0.07
      );

      // Distant counter-balancing companion puffball
      this.dandelionEcho.position.set(
        (-anch.x * 0.48 - 2.2) * stageScaleX + Math.cos(t * 0.07) * 0.55,
        -anch.y * 0.42 - 0.35 + Math.sin(t * 0.10) * 0.40,
        -13.4 + Math.cos(t * 0.04) * 1.8
      );
      this.dandelionEcho.rotation.set(
        0.16 + Math.cos(t * 0.09) * 0.06,
        -t * 0.035 + 1.4,
        0.18 + Math.sin(t * 0.14) * 0.08
      );

      // Animate 28 free-floating feathery parachute seeds peeling off the hero puffball on a gentle breeze
      for (let i = 0; i < this.dandSeeds.length; i++) {
        const s = this.dandSeeds[i];
        s.age = (s.age + safeDt * s.speed) % 1.0;
        const pAge = s.age;
        const easeOut = 1.0 - Math.pow(1.0 - pAge, 1.55);
        // Smooth emerge at rim & soft dissolve far downwind
        const lifeScale = THREE.MathUtils.smoothstep(pAge, 0.0, 0.12)
          * (1.0 - THREE.MathUtils.smoothstep(pAge, 0.80, 1.0));

        const launchX = heroX + Math.cos(s.launchAngle) * 1.45;
        const launchY = heroY + Math.sin(s.launchAngle) * 1.45;
        const launchZ = heroZ + s.launchZ;

        const breezeSwirlX = Math.sin(t * s.swayFreq + s.phase) * s.swayAmp * pAge;
        const breezeSwirlY = Math.cos(t * s.swayFreq * 0.85 + s.phase) * s.swayAmp * 0.85 * pAge
          + Math.sin(pAge * Math.PI) * 1.15;
        const breezeSwirlZ = Math.sin(t * s.swayFreq * 0.6 + s.phase) * 0.65 * pAge;

        this._dummy.position.set(
          launchX + s.driftX * easeOut + breezeSwirlX,
          launchY + s.driftY * easeOut + breezeSwirlY,
          launchZ + s.driftZ * easeOut + breezeSwirlZ
        );
        this._dummy.rotation.set(
          Math.sin(t * 0.65 + s.phase) * 0.24,
          t * s.spinSpeed + s.phase,
          -0.22 + Math.cos(t * 0.55 + s.phase) * 0.28
        );
        this._dummy.scale.setScalar(Math.max(0.0001, s.scale * lifeScale));
        this._dummy.updateMatrix();
        this.dandDriftProfileMesh.setMatrixAt(i, this._dummy.matrix);
        this.dandDriftCapMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.dandDriftProfileMesh.instanceMatrix.needsUpdate = true;
      this.dandDriftCapMesh.instanceMatrix.needsUpdate = true;
    }

    // World 17: Drifting Ribbed Seashells (5 sculpted coastal shell species orbiting counterclockwise while spinning on their own)
    const wShells = this.worldWeights[17];
    this.seashellGroup.visible = wShells > 0.008;
    if (this.seashellGroup.visible) {
      const anch = this._getWorldAnchor(17);
      const solidDepth = wShells > 0.48;

      // Preserve each shell's natural coastal coloration (coral, tawny-sienna, mahogany-rose, tiger nautilus, oceanic abalone & sea-jade murex)
      for (let m = 0; m < this.shellVariantMats.length; m++) {
        const v = this.shellVariantMats[m];
        v.mat.opacity = wShells * 0.92;
        v.mat.depthWrite = solidDepth;
        v.mat.color.copy(v.baseColor).lerp(this._curRim, 0.12);
        if (m >= 4) {
          // Give both blue-green oceanic shells (Abalone & Crowned Murex) a subtle sea-teal luminous glow
          v.mat.emissive.setHex(0x14b8a6).lerp(this._curKey, 0.22).multiplyScalar(0.24);
        } else {
          v.mat.emissive.copy(this._curKey).multiplyScalar(0.14);
        }
      }

      this.shellInnerMat.opacity = wShells * 0.94;
      this.shellInnerMat.depthWrite = solidDepth;
      this.shellInnerMat.color.copy(this._whiteColor).lerp(this._curRim, 0.24);
      this.shellInnerMat.emissive.copy(this._curAccent).lerp(this._eclipseGold, 0.45).multiplyScalar(0.28);

      if (this.abaloneInnerMat) {
        this.abaloneInnerMat.opacity = wShells * 0.96;
        this.abaloneInnerMat.depthWrite = solidDepth;
        this.abaloneInnerMat.color.setHex(0xd8fbff).lerp(this._curRim, 0.18);
        this.abaloneInnerMat.emissive.setHex(0x2dd4bf).lerp(this._curAccent, 0.35).multiplyScalar(0.36);
      }

      this.shellPearlMat.opacity = wShells * 0.96;
      this.shellPearlMat.depthWrite = solidDepth;
      this.shellPearlMat.emissive.copy(this._eclipseGold).lerp(this._whiteColor, 0.45);

      const baseX = anch.x * 0.24;
      const baseY = anch.y * 0.22;
      const baseZ = -7.4 + Math.sin(t * 0.040) * 0.95;

      // 6 Sculpted Coastal Shells gliding smoothly counterclockwise in a wide, zero-overlap widescreen ellipse
      // while each shell spins freely on its own 3D axes
      const orbitRx = 6.55 * stageScaleX;
      const orbitRy = 3.65;
      const orbitSpeed = 0.085; // positive angle in XY (+X right, +Y up) = true counterclockwise rotation
      for (let i = 0; i < this.seashellHeroes.length; i++) {
        const h = this.seashellHeroes[i];
        const ang = h.orbitAngle + t * orbitSpeed;
        const rBreath = 1.0 + Math.sin(t * 0.11 + h.phase) * 0.055;
        h.root.position.set(
          baseX + Math.cos(ang) * orbitRx * rBreath + Math.sin(t * 0.085 + h.phase) * 0.24,
          baseY + Math.sin(ang) * orbitRy * rBreath + Math.cos(t * 0.095 + h.phase) * 0.20,
          baseZ + h.oz * 0.55 + Math.sin(ang + h.phase * 0.5) * 1.15
        );
        h.root.rotation.set(
          t * h.spinX + h.phase,
          t * h.spinY + h.phase * 0.7,
          Math.sin(t * 0.14 + h.phase) * 0.36 + t * h.spinZ * 0.45
        );
        if (h.topHinge && h.botHinge) {
          const openAng = 0.12 + (0.5 + 0.5 * Math.sin(t * h.breatheFreq + h.phase)) * h.maxOpen;
          h.topHinge.rotation.x = openAng * 0.5;
          h.botHinge.rotation.x = -openAng * 0.5;
        }
      }
    }

    // World 18: Woodland Autumn (maple leaves, oak/birch leaves & capped acorns freely wandering with zero overlap)
    const wWoodland = this.worldWeights[18];
    this.woodlandGroup.visible = wWoodland > 0.008;
    if (this.woodlandGroup.visible) {
      // Natural autumn hues softly tinted (~16%) by the active palette, translucent so layers underneath shimmer through
      for (let m = 0; m < this.woodlandLeafMats.length; m++) {
        const entry = this.woodlandLeafMats[m];
        entry.mat.opacity = wWoodland * 0.69;
        entry.mat.color.copy(entry.baseHex).lerp(this._curKey, 0.15).lerp(this._curRim, 0.06);
        entry.mat.emissive.copy(entry.emissiveHex).lerp(this._curKey, 0.22);
      }

      this.woodlandStemMat.opacity = wWoodland * 0.71;
      this.acornNutMat.opacity = wWoodland * 0.75;
      this.acornNutMat.depthWrite = false;
      this.acornNutMat.emissive.copy(this._curKey).multiplyScalar(0.16);

      this.acornCapMat.opacity = wWoodland * 0.77;
      this.acornCapMat.depthWrite = false;
      this.acornCapMat.emissive.copy(this._curRim).multiplyScalar(0.10);

      const wanderHalfW = 7.4 * stageScaleX;
      const wanderHalfH = 3.8;
      this._stepFreeWandering(
        this.woodlandItems,
        safeDt,
        t,
        wanderHalfW,
        wanderHalfH,
        0.55,
        hasBgMoon,
        bgMoonWorldX,
        bgMoonWorldY
      );

      const baseZ = -6.8;
      for (let i = 0; i < this.woodlandItems.length; i++) {
        const item = this.woodlandItems[i];
        item.root.position.set(
          item.x,
          item.y,
          baseZ + item.z + Math.sin(t * 0.11 + item.phase) * 0.35
        );
        // Smooth gentle scale ease at viewport edges so leaves & acorns enter and exit organically
        item.root.scale.setScalar(Math.max(0.001, item.baseScale * (0.25 + 0.75 * item.edgeFade)));

        if (item.isAcorn) {
          item.root.rotation.set(
            Math.sin(t * 0.22 + item.phase) * 0.55 + t * item.spinX * 0.45,
            t * item.spinY + item.phase,
            item.baseAngleZ + Math.cos(t * 0.18 + item.phase) * 0.38
          );
        } else {
          item.root.rotation.set(
            Math.sin(t * 0.32 + item.phase) * 0.58 + t * item.spinX * 0.28,
            t * item.spinY + Math.cos(t * 0.24 + item.phase) * 0.40,
            item.baseAngleZ + Math.sin(t * 0.26 + item.phase * 0.8) * 0.52 + t * item.spinZ * 0.20
          );
        }
      }
    }

    // World 19: Paper-Thin Translucent Playing Cards + 2 Pairs of Frosted Crystal Dice
    // (freely wandering together with zero overlap, flat card flips & moderate 3D dice spin/twirl)
    const wArcana = this.worldWeights[19];
    this.arcanaGroup.visible = wArcana > 0.008;
    if (this.arcanaGroup.visible) {
      const wanderHalfW = 7.2 * stageScaleX;
      const wanderHalfH = 3.6;
      this._stepFreeWandering(
        this.arcanaWanderers,
        safeDt,
        t,
        wanderHalfW,
        wanderHalfH,
        0.60,
        hasBgMoon,
        bgMoonWorldX,
        bgMoonWorldY
      );

      const baseZ = -6.8;
      this._tmpColor.copy(this._eclipseGold).lerp(this._curRim, 0.28);

      for (let i = 0; i < this.arcanaCards.length; i++) {
        const card = this.arcanaCards[i];
        card.root.position.set(
          card.x,
          card.y,
          baseZ + card.z + Math.sin(t * 0.09 + card.phase) * 0.25
        );

        // Per-card translucent opacity + smooth edge fade-in/out when wrapping around the canvas
        const vis = wArcana * card.edgeFade;
        card.faceMat.opacity = vis * 0.80;
        card.rimMat.opacity = vis * 0.52;
        card.rimMat.color.copy(this._tmpColor);

        // Mostly flat-facing at varied tilted 2D angles, with an occasional crisp weightless paper-thin flip
        const cyclePos = (t + card.flipOffset) % card.flipPeriod;
        const flipIdx = Math.floor((t + card.flipOffset) / card.flipPeriod);
        const flipDur = 2.6;
        let flipAngle = (flipIdx % 2) * Math.PI;
        if (cyclePos < flipDur) {
          const pFlip = THREE.MathUtils.smootherstep(cyclePos / flipDur, 0.0, 1.0);
          flipAngle += pFlip * Math.PI;
        }
        flipAngle *= card.flipDir;

        const tiltZ = card.baseAngleZ + Math.sin(t * card.tiltFreq + card.phase) * card.tiltAmp;
        // Zero pitch (rotation.x = 0) keeps every card razor-flat with zero 3D perspective skew
        card.root.rotation.set(0.0, flipAngle, tiltZ);
      }

      // 4 Independently Wandering Frosted Crystal Dice (moderate continuous 3-axis spin + gentle periodic twirl)
      for (let i = 0; i < this.arcanaDice.length; i++) {
        const die = this.arcanaDice[i];
        die.root.position.set(
          die.x,
          die.y,
          baseZ + die.z + Math.cos(t * 0.11 + die.phase) * 0.28
        );

        const vis = wArcana * die.edgeFade;
        for (let f = 0; f < die.faceMats.length; f++) {
          die.faceMats[f].opacity = vis * 0.82;
        }
        die.edgeMat.opacity = vis * 0.56;
        die.edgeMat.color.copy(this._tmpColor);

        // Smooth occasional zero-G twirl flourish layered gently onto moderate continuous tumbling
        const twirlPos = (t + die.twirlOffset) % die.twirlPeriod;
        const twirlIdx = Math.floor((t + die.twirlOffset) / die.twirlPeriod);
        const twirlDur = 3.0;
        let twirlExtra = twirlIdx * Math.PI;
        if (twirlPos < twirlDur) {
          twirlExtra += THREE.MathUtils.smootherstep(twirlPos / twirlDur, 0.0, 1.0) * Math.PI;
        }
        twirlExtra *= die.twirlDir;

        die.root.rotation.set(
          die.baseRotX + t * die.spinX + twirlExtra * 0.45,
          die.baseRotY + t * die.spinY + twirlExtra * 0.85,
          die.baseRotZ + t * die.spinZ + Math.sin(t * 0.16 + die.phase) * 0.22
        );
      }
    }

    // World 20: Horizon-Gliding 3D Raptors & Nocturnal Owls (Golden Eagle, Barn Owl, Great Horned Owl,
    // Red-Tailed Hawk, Snowy Owl & Peregrine Falcon in true 3D tilted canyon thermal orbits)
    const wRaptors = this.worldWeights[20];
    this.raptorGroup.visible = wRaptors > 0.008;
    if (this.raptorGroup.visible) {
      const anch = this._getWorldAnchor(20);
      for (let i = 0; i < this.raptors.length; i++) {
        const r = this.raptors[i];
        const sp = r.spec;
        const a = t * sp.speed * sp.dir + sp.phase;
        const rx = sp.radiusX * stageScaleX;
        const ry = sp.radiusY;
        const rz = sp.radiusZ;
        const cx = sp.centerX * stageScaleX + anch.x * (i % 2 === 0 ? 0.24 : -0.16);
        const cy = sp.centerY + anch.y * (i % 2 === 0 ? 0.18 : -0.12);

        // True 3D horizontal thermal orbit viewed from a natural horizon camera (~25° gentle altitude tilt)
        let px, py, pz, vx, vy, vz, ax, az;
        const wRate = sp.speed * sp.dir;
        if (sp.figureEight) {
          px = cx + Math.sin(a) * rx;
          pz = sp.baseZ + Math.sin(a * 2.0) * rz * 0.80;
          py = cy + Math.cos(a) * ry * 0.85 + Math.sin(a * 2.0) * 0.45;
          vx = Math.cos(a) * rx * wRate;
          vz = Math.cos(a * 2.0) * 2.0 * rz * 0.80 * wRate;
          vy = (-Math.sin(a) * ry * 0.85 + Math.cos(a * 2.0) * 2.0 * 0.45) * wRate;
          ax = -Math.sin(a) * rx * wRate * wRate;
          az = -Math.sin(a * 2.0) * 4.0 * rz * 0.80 * wRate * wRate;
        } else {
          px = cx + Math.cos(a) * rx + Math.sin(a * 0.37) * 0.65 * stageScaleX;
          pz = sp.baseZ + Math.sin(a) * rz + Math.cos(a * 0.41) * 0.45;
          // Gentle scenic altitude wave (slightly higher on far pass, swooping gracefully nearer on front pass)
          py = cy + Math.sin(a * 0.92 + 0.4) * ry - Math.sin(a) * 0.42;
          vx = (-Math.sin(a) * rx + Math.cos(a * 0.37) * 0.65 * 0.37 * stageScaleX) * wRate;
          vz = (Math.cos(a) * rz - Math.sin(a * 0.41) * 0.45 * 0.41) * wRate;
          vy = (Math.cos(a * 0.92 + 0.4) * 0.92 * ry - Math.cos(a) * 0.42) * wRate;
          ax = (-Math.cos(a) * rx - Math.sin(a * 0.37) * 0.65 * 0.137 * stageScaleX) * wRate * wRate;
          az = (-Math.sin(a) * rz - Math.cos(a * 0.41) * 0.45 * 0.168) * wRate * wRate;
        }

        // Graceful intermittent wingbeats (raptors soar ~10-12s between deep strokes; owls beat more softly & steadily)
        const beatCycle = (t + sp.beatOffset) % sp.beatPeriod;
        let beatVal = 0.0;
        let beatVel = 0.0;
        if (beatCycle < sp.beatDur) {
          const p = beatCycle / sp.beatDur;
          const env = Math.sin(p * Math.PI);
          const stroke = Math.sin(p * Math.PI * 2.0);
          beatVal = env * stroke * (sp.isOwl ? 0.88 : 1.0);
          beatVel = env * Math.cos(p * Math.PI * 2.0) * (sp.isOwl ? 0.88 : 1.0);
        }

        // Subtle buoyant vertical lift during each downstroke
        const liftY = -beatVal * 0.14;
        r.holder.position.set(px, py + liftY, pz);

        // True 3D horizon orientation (+X beak along velocity, +Y dorsal up, natural inward banking in turns!)
        const horizSpd = Math.hypot(vx, vz) + 0.0001;
        const targetYaw = Math.atan2(-vz, vx);
        let yd = targetYaw - r.curYaw;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        r.curYaw += yd * (1.0 - Math.exp(-4.5 * safeDt));

        const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, horizSpd) * 0.85, -0.34, 0.34);
        r.curPitch = THREE.MathUtils.damp(r.curPitch, targetPitch, 4.0, safeDt);

        // Compute horizontal curvature to bank wings smoothly inward into every thermal turn
        // plus a gentle scenic tilt toward the viewer so wingspans read dramatically from the horizon!
        const crossXZ = (vx * az - vz * ax) / (horizSpd * horizSpd + 0.12);
        const scenicTilt = (vx >= 0 ? -0.26 : 0.26) + Math.sin(a) * 0.18;
        const targetBank = THREE.MathUtils.clamp(crossXZ * 1.15 + scenicTilt, -0.78, 0.78);
        r.curBank = THREE.MathUtils.damp(r.curBank, targetBank, 2.6, safeDt);

        r.holder.rotation.set(r.curBank, r.curYaw, r.curPitch);

        // Soft edge fade + subtle atmospheric distance softening on far canyon passes
        const edgeFadeX = THREE.MathUtils.smoothstep(14.5 * stageScaleX - Math.abs(px), 0.0, 2.8);
        const edgeFadeY = THREE.MathUtils.smoothstep(7.2 - Math.abs(py), 0.0, 1.8);
        const depthFade = THREE.MathUtils.clamp(THREE.MathUtils.mapLinear(pz, -18.5, -5.0, 0.56, 1.0), 0.56, 1.0);
        const hudSoften = px > 4.6 * stageScaleX ? 0.76 : 1.0;
        const vis = wRaptors * sp.baseOpacity * edgeFadeX * edgeFadeY * depthFade * hudSoften;

        const u = r.mat.uniforms;
        u.uTime.value = t;
        u.uBeat.value = beatVal;
        u.uBeatVel.value = beatVel;
        u.uBank.value = r.curBank;
        u.uOpacity.value = vis;
        // Harmonize plumage gently with the active scene palette while keeping Snowy/Barn Owls luminous
        const tintAmt = sp.isOwl ? 0.10 : 0.18;
        u.uColorCore.value.copy(r.baseCore).lerp(this._curAccent, tintAmt * 0.8);
        u.uColorMid.value.copy(r.baseMid).lerp(this._curKey, tintAmt);
        u.uColorRim.value.copy(r.baseRim).lerp(this._curRim, sp.isOwl ? 0.22 : 0.40);

        for (let m = 0; m < r.bodyMats.length; m++) {
          const bm = r.bodyMats[m];
          bm.mat.opacity = vis * bm.maxOp;
          bm.mat.depthWrite = vis > 0.35;
        }
      }
    }

    // World 21: Rising Yi Peng / Kongming Paper Sky Lanterns (buoyant serene ascent, gentle sway & flickering candle cores)
    const wSkyLanterns = this.worldWeights[21];
    this.skyLanternGroup.visible = wSkyLanterns > 0.008;
    if (this.skyLanternGroup.visible) {
      this.skyLanternBambooMat.opacity = wSkyLanterns * 0.84;
      this.skyLanternWireMat.opacity = wSkyLanterns * 0.72;

      for (let i = 0; i < this.skyLanterns.length; i++) {
        const ln = this.skyLanterns[i];
        // Continuous serene buoyant ascent with seamless wrap below bottom horizon
        ln.y += safeDt * ln.speed;
        const wrapLimit = 8.4 + Math.abs(ln.baseZ) * 0.16;
        if (ln.y > wrapLimit) {
          ln.y = -wrapLimit - (i % 3) * 0.65;
        }

        const swayX = Math.sin(t * ln.swayFreq + ln.phase) * ln.swayAmp
                    + Math.cos(t * ln.swayFreq * 0.53 + ln.phase * 1.7) * ln.swayAmp * 0.35;
        const swayZ = Math.cos(t * ln.swayFreq * 0.78 + ln.phase) * ln.swayAmp * 0.42;
        const px = ln.baseX * stageScaleX + swayX;
        const pz = ln.baseZ + swayZ;
        ln.root.position.set(px, ln.y, pz);

        // Gentle buoyant pendulum lean following horizontal breeze + slow lazy vertical rotation showing bamboo ribs
        const swayVelX = Math.cos(t * ln.swayFreq + ln.phase) * ln.swayAmp * ln.swayFreq;
        ln.root.rotation.set(
          Math.sin(t * 0.32 + ln.phase) * 0.065,
          t * ln.spin + ln.phase,
          THREE.MathUtils.clamp(-swayVelX * 0.55 + Math.cos(t * 0.28 + ln.phase) * 0.04, -0.18, 0.18)
        );

        // Smooth fade-in from below & fade-out high in the twilight sky + subtle HUD column courtesy
        const edgeFadeY = THREE.MathUtils.smoothstep(wrapLimit - Math.abs(ln.y), 0.0, 2.6);
        const hudSoften = px > 4.4 * stageScaleX ? 0.68 : 1.0;
        const vis = wSkyLanterns * ln.baseAlpha * edgeFadeY * hudSoften;

        // Live inner candle flame dance & synced halo pulse
        const flicker = 0.88 + 0.08 * Math.sin(t * 3.1 + ln.phase * 7.3)
                      + 0.05 * Math.cos(t * 5.7 + ln.phase * 11.4);
        ln.flameMesh.scale.set(
          0.92 + 0.10 * Math.sin(t * 4.4 + ln.phase),
          0.86 + 0.22 * flicker,
          0.92 + 0.10 * Math.cos(t * 4.1 + ln.phase)
        );
        ln.flameMat.opacity = vis * 0.94 * flicker;
        ln.haloMat.opacity = vis * 0.30 * flicker;

        const u = ln.shellMat.uniforms;
        u.uTime.value = t;
        u.uOpacity.value = vis;
        // Keep iconic warm candlelight heart while softly harmonizing upper dome tint with the active palette
        u.uColorHot.value.copy(ln.baseHot);
        u.uColorMid.value.copy(ln.baseMid).lerp(this._curKey, 0.14);
        u.uColorTop.value.copy(ln.baseTop).lerp(this._curAccent, 0.20);
      }
    }

    // World 22: Spinning Translucent Wireframe Earth ("Terra" — orbital approach journey:
    // enters small & distant, steadily grows closer across its timed stay until reaching heroic peak size at handoff)
    const wWireEarth = this.worldWeights[22];
    this.wireEarthGroup.visible = wWireEarth > 0.008;
    if (this.wireEarthGroup.visible) {
      const anch = this._getWorldAnchor(22);

      // Continuous 0..1 lifecycle across dip-to-clear fade-in -> full timed stay -> peak-size fade-out
      let earthLife = 1.0;
      if (this.subjectClock.current.world3d === 22) {
        const activeSpan = Math.max(this.subjectClock.duration - this.subjectClock.fadeSec * 0.54, 1.0);
        const activeFrac = THREE.MathUtils.clamp(this.subjectClock.elapsed / activeSpan, 0, 1);
        earthLife = 0.14 + 0.86 * activeFrac;
      } else if (this.subjectClock.next.world3d === 22) {
        earthLife = subjIn * 0.14;
      }
      const growEase = THREE.MathUtils.lerp(earthLife, THREE.MathUtils.smootherstep(earthLife, 0.0, 1.0), 0.35);
      const earthScale = THREE.MathUtils.lerp(0.34, 1.38, growEase);

      // Calm gallery presence left-of-center while approaching smoothly from deep space into low orbit
      const gx = (-2.35 + anch.x * 0.28) * stageScaleX + Math.sin(t * 0.042) * 0.38;
      const gy = THREE.MathUtils.lerp(-0.25, 0.28, growEase) + anch.y * 0.28 + Math.cos(t * 0.036) * 0.28;
      const gz = THREE.MathUtils.lerp(-12.6, -6.8, growEase) + Math.sin(t * 0.028) * 0.30;
      this.wireEarthGroup.position.set(gx, gy, gz);
      this.wireEarthGroup.scale.setScalar(earthScale);

      // Authentic unhurried West-to-East Earth rotation + slow axial hemisphere sweep as we approach
      this.wireEarthSpin.rotation.y = t * 0.066;
      this.wireEarthTilt.rotation.x = THREE.MathUtils.lerp(-0.14, 0.28, growEase) + Math.sin(t * 0.045) * 0.04;
      this.wireEarthOrbitRing.rotation.z = t * 0.055;
      this.wireEarthOrbitRing.scale.setScalar(THREE.MathUtils.lerp(1.16, 0.98, growEase));

      const u = this.wireEarthMat.uniforms;
      u.uTime.value = t;
      u.uOpacity.value = wWireEarth * THREE.MathUtils.lerp(0.74, 0.88, growEase);
      u.uColorLine.value.copy(this._curRim).lerp(this._whiteColor, 0.36);
      u.uColorFill.value.copy(this._curAccent).lerp(this._curKey, 0.25);
      u.uColorRim.value.copy(this._curKey).lerp(this._whiteColor, 0.28);

      this.wireEarthCageMat.opacity = wWireEarth * THREE.MathUtils.lerp(0.16, 0.25, growEase);
      this.wireEarthCageMat.color.copy(this._curRim).lerp(this._whiteColor, 0.20);
      this.wireEarthEqMat.opacity = wWireEarth * THREE.MathUtils.lerp(0.28, 0.44, growEase);
      this.wireEarthEqMat.color.copy(this._eclipseGold).lerp(this._curKey, 0.40);
      this.wireEarthOrbitMat.opacity = wWireEarth * THREE.MathUtils.lerp(0.18, 0.32, growEase);
      this.wireEarthOrbitMat.color.copy(this._curRim);

      // World city lights brighten naturally as you descend closer into orbit
      const cityBloom = THREE.MathUtils.lerp(0.55, 1.0, growEase);
      this.wireEarthCityMat.uniforms.uTime.value = t;
      this.wireEarthCityMat.uniforms.uPixelRatio.value = this.renderer ? this.renderer.getPixelRatio() : 1.0;
      this.wireEarthCityMat.uniforms.uOpacity.value = wWireEarth * 0.92 * cityBloom;
    }

    // World 23: Translucent Vintage Parlor & Tabletop Heirlooms ("Parlor" — 8-slot uncrowded fade-in/fade-out
    // rotating ensemble drawing from 17 procedural miniatures: jacks, non-royal chess, checkers, D12 dice & pewter tokens)
    const wParlor = this.worldWeights[23];
    this.parlorGroup.visible = wParlor > 0.008;
    if (this.parlorGroup.visible) {
      const activeParlor = [];
      for (let i = 0; i < this.parlorPieces.length; i++) {
        const pc = this.parlorPieces[i];
        if (pc.state !== 'active') {
          pc.root.visible = false;
          continue;
        }
        pc.age += safeDt;
        const totalLife = pc.fadeInDur + pc.holdDur + pc.fadeOutDur;
        if (pc.age >= totalLife) {
          pc.state = 'dormant';
          pc.presence = 0.0;
          pc.root.visible = false;
          this._parlorSpawnSeq += 1;
          pc.lastHiddenSeq = this._parlorSpawnSeq;
          continue;
        }
        if (pc.age < pc.fadeInDur) {
          pc.presence = THREE.MathUtils.smootherstep(pc.age / pc.fadeInDur, 0.0, 1.0);
        } else if (pc.age > pc.fadeInDur + pc.holdDur) {
          const outFrac = (pc.age - (pc.fadeInDur + pc.holdDur)) / pc.fadeOutDur;
          pc.presence = 1.0 - THREE.MathUtils.smootherstep(outFrac, 0.0, 1.0);
        } else {
          pc.presence = 1.0;
        }
        activeParlor.push(pc);
      }

      // Refill any vacated slots so 8 well-balanced pieces always float cleanly without crowding
      while (activeParlor.length < this.parlorTargetActive) {
        const beforeLen = activeParlor.length;
        this._spawnNextParlorPiece(false, 0);
        const refreshed = this.parlorPieces.filter((p) => p.state === 'active');
        if (refreshed.length <= beforeLen) break;
        activeParlor.length = 0;
        for (let r = 0; r < refreshed.length; r++) activeParlor.push(refreshed[r]);
      }

      const wanderHalfW = 7.2 * stageScaleX;
      const wanderHalfH = 3.6;
      this._stepFreeWandering(
        activeParlor,
        safeDt,
        t,
        wanderHalfW,
        wanderHalfH,
        0.72,
        hasBgMoon,
        bgMoonWorldX,
        bgMoonWorldY
      );

      const baseZ = -6.8;
      for (let i = 0; i < activeParlor.length; i++) {
        const pc = activeParlor[i];
        const vis = wParlor * pc.presence * pc.edgeFade;
        pc.root.visible = vis > 0.004;
        if (!pc.root.visible) continue;

        pc.root.position.set(
          pc.x,
          pc.y,
          baseZ + pc.z + Math.sin(t * 0.10 + pc.phase) * 0.28
        );

        pc.bodyMat.opacity = vis * pc.bodyOpacity;
        pc.edgeMat.opacity = vis * pc.edgeOpacity;
        pc.edgeMat.color.copy(pc.baseEdgeColor).lerp(this._curRim, 0.24);
        for (let d = 0; d < pc.decalMats.length; d++) {
          pc.decalMats[d].opacity = vis * 0.88;
        }

        // Smooth continuous 3-axis tumbling + gentle periodic zero-G twirl flourish
        const twirlPos = (t + pc.twirlOffset) % pc.twirlPeriod;
        const twirlIdx = Math.floor((t + pc.twirlOffset) / pc.twirlPeriod);
        const twirlDur = 3.2;
        let twirlExtra = twirlIdx * Math.PI;
        if (twirlPos < twirlDur) {
          twirlExtra += THREE.MathUtils.smootherstep(twirlPos / twirlDur, 0.0, 1.0) * Math.PI;
        }
        twirlExtra *= pc.twirlDir;

        pc.root.rotation.set(
          pc.baseRotX + t * pc.spinX + twirlExtra * 0.42,
          pc.baseRotY + t * pc.spinY + twirlExtra * 0.82,
          pc.baseRotZ + t * pc.spinZ + Math.sin(t * 0.15 + pc.phase) * 0.20
        );
      }
    }

    // World 24: "Loose Change" — 14 Rare, Bi-Metallic, Center-Holed, Scalloped & Imperfect Ancient Coins
    const wLoose = this.worldWeights[24];
    this.looseChangeGroup.visible = wLoose > 0.008;
    if (this.looseChangeGroup.visible) {
      const activeCoins = [];
      for (let i = 0; i < this.looseCoins.length; i++) {
        const cn = this.looseCoins[i];
        if (cn.state !== 'active') {
          cn.root.visible = false;
          continue;
        }
        cn.age += safeDt;
        const totalLife = cn.fadeInDur + cn.holdDur + cn.fadeOutDur;
        if (cn.age >= totalLife) {
          cn.state = 'dormant';
          cn.presence = 0.0;
          cn.root.visible = false;
          this._looseSpawnSeq += 1;
          cn.lastHiddenSeq = this._looseSpawnSeq;
          continue;
        }
        if (cn.age < cn.fadeInDur) {
          cn.presence = THREE.MathUtils.smootherstep(cn.age / cn.fadeInDur, 0.0, 1.0);
        } else if (cn.age > cn.fadeInDur + cn.holdDur) {
          const outFrac = (cn.age - (cn.fadeInDur + cn.holdDur)) / cn.fadeOutDur;
          cn.presence = 1.0 - THREE.MathUtils.smootherstep(outFrac, 0.0, 1.0);
        } else {
          cn.presence = 1.0;
        }
        activeCoins.push(cn);
      }

      while (activeCoins.length < this.looseTargetActive) {
        const beforeLen = activeCoins.length;
        this._spawnNextLooseCoin(false, 0);
        const refreshed = this.looseCoins.filter((c) => c.state === 'active');
        if (refreshed.length <= beforeLen) break;
        activeCoins.length = 0;
        for (let r = 0; r < refreshed.length; r++) activeCoins.push(refreshed[r]);
      }

      const wanderHalfW = 7.2 * stageScaleX;
      const wanderHalfH = 3.6;
      this._stepFreeWandering(
        activeCoins,
        safeDt,
        t,
        wanderHalfW,
        wanderHalfH,
        0.78,
        hasBgMoon,
        bgMoonWorldX,
        bgMoonWorldY
      );

      const baseZ = -6.7;
      for (let i = 0; i < activeCoins.length; i++) {
        const cn = activeCoins[i];
        const vis = wLoose * cn.presence * cn.edgeFade;
        cn.root.visible = vis > 0.004;
        if (!cn.root.visible) continue;

        cn.root.position.set(
          cn.x,
          cn.y,
          baseZ + cn.z + Math.sin(t * 0.11 + cn.phase) * 0.28
        );

        for (let m = 0; m < cn.bodyMats.length; m++) {
          cn.bodyMats[m].mat.opacity = vis * cn.bodyMats[m].maxOp;
        }
        for (let e = 0; e < cn.edgeMats.length; e++) {
          cn.edgeMats[e].mat.opacity = vis * cn.edgeMats[e].maxOp;
          cn.edgeMats[e].mat.color.copy(cn.edgeMats[e].baseColor).lerp(this._curRim, 0.22);
        }
        for (let f = 0; f < cn.faceMats.length; f++) {
          cn.faceMats[f].opacity = vis * 0.86;
        }

        // Weightless 3D tumbling + periodic slow coin-flip showing both obverse & reverse faces
        const flipPos = (t + cn.flipOffset) % cn.flipPeriod;
        const flipIdx = Math.floor((t + cn.flipOffset) / cn.flipPeriod);
        const flipDur = 3.0;
        let flipExtra = flipIdx * Math.PI;
        if (flipPos < flipDur) {
          flipExtra += THREE.MathUtils.smootherstep(flipPos / flipDur, 0.0, 1.0) * Math.PI;
        }
        flipExtra *= cn.flipDir;

        cn.root.rotation.set(
          cn.baseRotX + Math.sin(t * cn.spinX + cn.phase) * 0.58 + flipExtra * 0.32,
          cn.baseRotY + t * cn.spinY + flipExtra * 0.92,
          cn.baseRotZ + Math.sin(t * cn.spinZ + cn.phase * 1.4) * 0.35
        );
      }
    }

    // World 25: "Starfish" — 8 Sculpted 3D Sea Stars drifting buoyantly with gentle oceanic flex
    const wStarfish = this.worldWeights[25];
    this.starfishGroup.visible = wStarfish > 0.008;
    if (this.starfishGroup.visible) {
      const activeStars = [];
      for (let i = 0; i < this.starfishItems.length; i++) {
        const st = this.starfishItems[i];
        if (st.state !== 'active') {
          st.root.visible = false;
          continue;
        }
        st.age += safeDt;
        const totalLife = st.fadeInDur + st.holdDur + st.fadeOutDur;
        if (st.age >= totalLife) {
          st.state = 'dormant';
          st.presence = 0.0;
          st.root.visible = false;
          this._starfishSpawnSeq += 1;
          st.lastHiddenSeq = this._starfishSpawnSeq;
          continue;
        }
        if (st.age < st.fadeInDur) {
          st.presence = THREE.MathUtils.smootherstep(st.age / st.fadeInDur, 0.0, 1.0);
        } else if (st.age > st.fadeInDur + st.holdDur) {
          const outFrac = (st.age - (st.fadeInDur + st.holdDur)) / st.fadeOutDur;
          st.presence = 1.0 - THREE.MathUtils.smootherstep(outFrac, 0.0, 1.0);
        } else {
          st.presence = 1.0;
        }
        activeStars.push(st);
      }

      while (activeStars.length < this.starfishTargetActive) {
        const beforeLen = activeStars.length;
        this._spawnNextStarfish(false, 0);
        const refreshed = this.starfishItems.filter((s) => s.state === 'active');
        if (refreshed.length <= beforeLen) break;
        activeStars.length = 0;
        for (let r = 0; r < refreshed.length; r++) activeStars.push(refreshed[r]);
      }

      const wanderHalfW = 7.1 * stageScaleX;
      const wanderHalfH = 3.5;
      this._stepFreeWandering(
        activeStars,
        safeDt,
        t,
        wanderHalfW,
        wanderHalfH,
        0.92,
        hasBgMoon,
        bgMoonWorldX,
        bgMoonWorldY
      );

      const baseZ = -6.9;
      for (let i = 0; i < activeStars.length; i++) {
        const st = activeStars[i];
        const vis = wStarfish * st.presence * st.edgeFade;
        st.root.visible = vis > 0.004;
        if (!st.root.visible) continue;

        st.root.position.set(
          st.x,
          st.y,
          baseZ + st.z + Math.sin(t * 0.14 + st.phase) * 0.34
        );

        st.bodyMat.opacity = vis * 0.88;
        st.bodyMat.emissive.copy(st.baseEmissive).lerp(this._curAccent, 0.22);
        st.beadMat.opacity = vis * 0.92;

        // Subtle organic buoyant breathing flex + serene 3D sea-current tumble
        const flex = Math.sin(t * 0.42 + st.phase) * 0.032;
        st.root.scale.set(
          st.baseScale * (1.0 + flex),
          st.baseScale * (1.0 - flex * 0.6),
          st.baseScale * (1.0 + flex * 1.4)
        );
        st.root.rotation.set(
          st.baseRotX + Math.sin(t * st.spinX + st.phase) * 0.58,
          st.baseRotY + Math.cos(t * st.spinY + st.phase * 1.2) * 0.65,
          st.baseRotZ + t * st.spinZ
        );
      }
    }

    // World 26: "Meadow Wings" — Articulated 3D Butterflies & Hover-Gliding Iridescent Dragonflies
    const wMeadow = this.worldWeights[26];
    this.meadowWingsGroup.visible = wMeadow > 0.008;
    if (this.meadowWingsGroup.visible) {
      const activeWings = [];
      for (let i = 0; i < this.meadowWingItems.length; i++) {
        const mw = this.meadowWingItems[i];
        if (mw.state !== 'active') {
          mw.root.visible = false;
          continue;
        }
        mw.age += safeDt;
        const totalLife = mw.fadeInDur + mw.holdDur + mw.fadeOutDur;
        if (mw.age >= totalLife) {
          mw.state = 'dormant';
          mw.presence = 0.0;
          mw.root.visible = false;
          this._meadowSpawnSeq += 1;
          mw.lastHiddenSeq = this._meadowSpawnSeq;
          continue;
        }
        if (mw.age < mw.fadeInDur) {
          mw.presence = THREE.MathUtils.smootherstep(mw.age / mw.fadeInDur, 0.0, 1.0);
        } else if (mw.age > mw.fadeInDur + mw.holdDur) {
          const outFrac = (mw.age - (mw.fadeInDur + mw.holdDur)) / mw.fadeOutDur;
          mw.presence = 1.0 - THREE.MathUtils.smootherstep(outFrac, 0.0, 1.0);
        } else {
          mw.presence = 1.0;
        }
        activeWings.push(mw);
      }

      while (activeWings.length < this.meadowTargetActive) {
        const beforeLen = activeWings.length;
        this._spawnNextMeadowWing(false, 0);
        const refreshed = this.meadowWingItems.filter((w) => w.state === 'active');
        if (refreshed.length <= beforeLen) break;
        activeWings.length = 0;
        for (let r = 0; r < refreshed.length; r++) activeWings.push(refreshed[r]);
      }

      // Dragonfly poise-hover modulation: briefly slows to a serene mid-air hover then glides smoothly onward
      for (let i = 0; i < activeWings.length; i++) {
        const mw = activeWings[i];
        if (mw.kind === 'dragonfly') {
          const cycle = ((t + mw.phase * 2.0) % mw.glidePeriod) / mw.glidePeriod;
          const hoverWindow = cycle > 0.62 && cycle < 0.86
            ? Math.sin(((cycle - 0.62) / 0.24) * Math.PI)
            : 0.0;
          mw._hoverFactor = hoverWindow;
          mw.speed = THREE.MathUtils.lerp(0.60, 0.09, hoverWindow);
        } else {
          mw._hoverFactor = 0.0;
        }
      }

      const wanderHalfW = 7.4 * stageScaleX;
      const wanderHalfH = 3.7;
      this._stepFreeWandering(
        activeWings,
        safeDt,
        t,
        wanderHalfW,
        wanderHalfH,
        0.95,
        hasBgMoon,
        bgMoonWorldX,
        bgMoonWorldY
      );

      const baseZ = -6.6;
      for (let i = 0; i < activeWings.length; i++) {
        const mw = activeWings[i];
        const vis = wMeadow * mw.presence * mw.edgeFade;
        mw.root.visible = vis > 0.004;
        if (!mw.root.visible) continue;

        let bobY = 0.0;
        if (mw.kind === 'butterfly') {
          // Graceful unhurried wingbeats with serene open-wing gliding pauses
          const gCycle = ((t + mw.phase * 1.7) % mw.glidePeriod) / mw.glidePeriod;
          const glideMask = gCycle > 0.68
            ? Math.sin(((gCycle - 0.68) / 0.32) * Math.PI)
            : 0.0;
          const beatPhase = t * mw.flapRate * Math.PI * 2 + mw.phase;
          const rawFlap = Math.sin(beatPhase);
          // Wings sweep from +0.92 rad (high V) to -0.48 rad (downstroke), resting in a graceful +0.26 rad glide V
          const flapAngle = THREE.MathUtils.lerp(0.22 + rawFlap * 0.72, 0.28 + Math.sin(t * 0.9) * 0.06, glideMask);
          mw.wingPivots.rightFore.rotation.x = -flapAngle;
          mw.wingPivots.leftFore.rotation.x = flapAngle;
          // Subtle buoyant lift synced to downstroke
          bobY = -rawFlap * 0.095 * (1.0 - glideMask * 0.7);
        } else {
          // Dragonfly: brisk shimmering gossamer hum in counter-phase (fore vs hind wings), extra crisp during hovers
          const hf = mw._hoverFactor || 0.0;
          const amp = THREE.MathUtils.lerp(0.26, 0.42, hf);
          const fAng = 0.08 + Math.sin(t * mw.flapRate * Math.PI * 2 + mw.phase) * amp;
          const hAng = 0.04 + Math.sin(t * mw.flapRate * Math.PI * 2 + mw.phase + Math.PI * 0.65) * amp * 0.92;
          mw.wingPivots.rightFore.rotation.x = -fAng;
          mw.wingPivots.leftFore.rotation.x = fAng;
          mw.wingPivots.rightHind.rotation.x = -hAng;
          mw.wingPivots.leftHind.rotation.x = hAng;
          bobY = Math.sin(t * 2.2 + mw.phase) * (0.04 + hf * 0.05);
        }

        const vz = Math.cos(t * 0.35 + mw.phase) * 0.24;
        mw.root.position.set(
          mw.x,
          mw.y + bobY,
          baseZ + mw.z + Math.sin(t * 0.35 + mw.phase) * 0.55
        );

        // Smooth 3D heading orientation (nose = +X, dorsal = +Y) — turns gracefully in 3D without ever flipping upside down
        const targetYaw = Math.atan2(-vz, mw.vx);
        // Shortest-angle wrap for silky yaw damping
        let yawDiff = targetYaw - mw.curYaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        mw.curYaw += yawDiff * (1.0 - Math.exp(-3.2 * safeDt));

        const horizSpeed = Math.max(Math.hypot(mw.vx, vz), 0.12);
        const targetPitch = THREE.MathUtils.clamp(Math.atan2(mw.vy, horizSpeed) * 0.55, -0.45, 0.45)
          + (mw.kind === 'dragonfly' ? (mw._hoverFactor || 0) * 0.18 : 0.0);
        mw.curPitch = THREE.MathUtils.damp(mw.curPitch, targetPitch, 3.6, safeDt);

        mw.root.rotation.set(0, mw.curYaw, mw.curPitch);
        // Gently tilt dorsal patterned wings toward the viewer regardless of left/right flight direction
        const targetTiltX = Math.cos(mw.curYaw) * (mw.kind === 'butterfly' ? 0.54 : 0.42);
        mw.curBank = THREE.MathUtils.damp(mw.curBank, targetTiltX, 2.8, safeDt);
        mw.bodyTilt.rotation.x = mw.curBank;

        for (let m = 0; m < mw.mats.length; m++) {
          mw.mats[m].mat.opacity = vis * mw.mats[m].maxOp;
        }
      }
    }

    // World 27: "Sunflowers" — Classic Golden Sunflowers + Visiting Jewel Hummingbirds
    const wSunflowers = this.worldWeights[27];
    this.sunflowersGroup.visible = wSunflowers > 0.008;
    if (this.sunflowersGroup.visible) {
      for (let m = 0; m < this.sfMaterials.length; m++) {
        this.sfMaterials[m].mat.opacity = wSunflowers * this.sfMaterials[m].maxOp;
      }

      // 1. Update grounded sunflowers swaying gently in asynchronous summer breezes + nectar visit nods
      for (let i = 0; i < this.sunflowerPlants.length; i++) {
        const pl = this.sunflowerPlants[i];
        const sp = pl.spec;
        const swayZ = Math.sin(t * sp.swayFreq + sp.phase) * sp.swayAmp
          + Math.sin(t * sp.swayFreq * 1.7 + sp.phase * 0.6) * sp.swayAmp * 0.35;
        const swayX = Math.cos(t * sp.swayFreq * 0.82 + sp.phase) * sp.swayAmp * 0.45;

        pl.swayPivot.position.set(sp.baseX * stageScaleX, sp.baseY, sp.baseZ);
        pl.swayPivot.rotation.set(swayX, 0, swayZ);

        // Smooth damped nectar-visit nod on the bloom head
        pl.nodCurrent = THREE.MathUtils.damp(pl.nodCurrent, pl.nodTarget, 3.2, safeDt);
        pl.nodTarget = THREE.MathUtils.damp(pl.nodTarget, 0.0, 2.2, safeDt);
        pl.nodPivot.rotation.set(
          sp.pitch + pl.nodCurrent + Math.sin(t * 0.35 + sp.phase) * 0.035,
          sp.yaw + Math.cos(t * 0.24 + sp.phase) * 0.045,
          Math.sin(t * 0.28 + sp.phase) * 0.03
        );

        // Compute live world position of bloom head cleanly without allocations
        const sinZ = Math.sin(swayZ);
        const cosZ = Math.cos(swayZ);
        const lx = pl.headLocal.x;
        const ly = pl.headLocal.y;
        const lz = pl.headLocal.z;
        pl.worldHead.set(
          sp.baseX * stageScaleX + (lx * cosZ - ly * sinZ),
          sp.baseY + (lx * sinZ + ly * cosZ),
          sp.baseZ + lz + ly * Math.sin(swayX)
        );
      }

      // 2. Living Hummingbird Nectar-Visit Choreography (hoverSip -> cruise -> transit -> hoverSip)
      const pickNextFlower = (hb) => {
        const free = [];
        for (let f = 0; f < this.sunflowerPlants.length; f++) {
          if (f !== hb.targetFlowerIdx && this.sunflowerPlants[f].visitorId === -1) {
            free.push(f);
          }
        }
        if (free.length === 0) {
          for (let f = 0; f < this.sunflowerPlants.length; f++) {
            if (this.sunflowerPlants[f].visitorId === -1) free.push(f);
          }
        }
        const chosenIdx = free.length > 0
          ? free[Math.floor(Math.random() * free.length)]
          : (hb.targetFlowerIdx + 1) % this.sunflowerPlants.length;
        if (hb.targetFlowerIdx >= 0 && this.sunflowerPlants[hb.targetFlowerIdx].visitorId === hb.id) {
          this.sunflowerPlants[hb.targetFlowerIdx].visitorId = -1;
        }
        hb.targetFlowerIdx = chosenIdx;
        this.sunflowerPlants[chosenIdx].visitorId = hb.id;
        return chosenIdx;
      };

      for (let h = 0; h < this.hummingbirds.length; h++) {
        const hb = this.hummingbirds[h];
        hb.modeTime += safeDt;
        const fl = this.sunflowerPlants[hb.targetFlowerIdx];
        // Hover point positioned cleanly in front & slightly to the side of the Fibonacci seed head
        const sideSign = hb.id % 2 === 0 ? 1 : -1;
        const hoverX = fl.worldHead.x + sideSign * (fl.spec.headR * 0.58 + 0.36);
        const hoverY = fl.worldHead.y + fl.spec.headR * 0.12;
        const hoverZ = fl.worldHead.z + fl.spec.headR * 0.72 + 0.62;

        if (hb.mode === 'hoverSip') {
          const frac = THREE.MathUtils.clamp(hb.modeTime / hb.modeDur, 0.0, 1.0);
          // 2 delicate sipping dips forward toward the golden pollen ring, gently nodding the flower!
          const sipWave = Math.sin(frac * Math.PI * 4.0);
          const sipDip = Math.max(0.0, sipWave) * Math.sin(frac * Math.PI);
          const tx = THREE.MathUtils.lerp(hoverX, fl.worldHead.x + sideSign * 0.52, sipDip * 0.42);
          const ty = hoverY + Math.sin(t * 3.1 + hb.phase) * 0.07 - sipDip * 0.08;
          const tz = THREE.MathUtils.lerp(hoverZ, fl.worldHead.z + 0.82, sipDip * 0.36);

          hb.pos.x = THREE.MathUtils.damp(hb.pos.x, tx, 4.2, safeDt);
          hb.pos.y = THREE.MathUtils.damp(hb.pos.y, ty, 4.2, safeDt);
          hb.pos.z = THREE.MathUtils.damp(hb.pos.z, tz, 4.2, safeDt);

          if (sipDip > 0.25) {
            fl.nodTarget = Math.max(fl.nodTarget, sipDip * 0.13);
          }

          // Face the bloom head directly while hovering upright
          const dx = fl.worldHead.x - hb.pos.x;
          const dz = fl.worldHead.z - hb.pos.z;
          const targetYaw = Math.atan2(-dz, dx);
          let yd = targetYaw - hb.curYaw;
          while (yd > Math.PI) yd -= Math.PI * 2;
          while (yd < -Math.PI) yd += Math.PI * 2;
          hb.curYaw += yd * (1.0 - Math.exp(-5.0 * safeDt));
          hb.curPitch = THREE.MathUtils.damp(hb.curPitch, 0.38 - sipDip * 0.22, 4.5, safeDt);
          hb.curRoll = THREE.MathUtils.damp(hb.curRoll, Math.sin(t * 2.4 + hb.phase) * 0.08, 4.0, safeDt);

          if (hb.modeTime >= hb.modeDur) {
            // Pull back cleanly into a graceful sunlit aerial cruise arc
            hb.mode = 'cruise';
            hb.modeTime = 0;
            hb.modeDur = 4.6 + Math.random() * 2.8;
            hb.startPos.copy(hb.pos);
            const destX = (-10.2 + Math.random() * 16.5) * stageScaleX;
            const destY = 1.6 + Math.random() * 2.5;
            const destZ = -5.4 - Math.random() * 2.6;
            hb.targetPos.set(destX, destY, destZ);
            hb.ctrlPos.set(
              (hb.startPos.x + destX) * 0.5 + (Math.random() - 0.5) * 2.8,
              Math.max(hb.startPos.y, destY) + 1.4,
              (hb.startPos.z + destZ) * 0.5 + 0.9
            );
            if (fl.visitorId === hb.id) fl.visitorId = -1;
          }
        } else if (hb.mode === 'cruise' || hb.mode === 'transit') {
          const frac = THREE.MathUtils.clamp(hb.modeTime / hb.modeDur, 0.0, 1.0);
          const u = THREE.MathUtils.smootherstep(frac, 0.0, 1.0);
          if (hb.mode === 'transit') {
            hb.targetPos.set(hoverX, hoverY, hoverZ);
          }
          // Quadratic Bézier flight arc (smooth, graceful acceleration & deceleration)
          const inv = 1.0 - u;
          const nx = inv * inv * hb.startPos.x + 2 * inv * u * hb.ctrlPos.x + u * u * hb.targetPos.x;
          const ny = inv * inv * hb.startPos.y + 2 * inv * u * hb.ctrlPos.y + u * u * hb.targetPos.y;
          const nz = inv * inv * hb.startPos.z + 2 * inv * u * hb.ctrlPos.z + u * u * hb.targetPos.z;

          const vx = (nx - hb.pos.x) / Math.max(safeDt, 0.008);
          const vy = (ny - hb.pos.y) / Math.max(safeDt, 0.008);
          const vz = (nz - hb.pos.z) / Math.max(safeDt, 0.008);
          hb.pos.set(nx, ny, nz);

          const horizSpd = Math.hypot(vx, vz);
          if (horizSpd > 0.12) {
            const targetYaw = Math.atan2(-vz, vx);
            let yd = targetYaw - hb.curYaw;
            while (yd > Math.PI) yd -= Math.PI * 2;
            while (yd < -Math.PI) yd += Math.PI * 2;
            hb.curYaw += yd * (1.0 - Math.exp(-5.5 * safeDt));
            const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, horizSpd) * 0.55, -0.45, 0.52);
            hb.curPitch = THREE.MathUtils.damp(hb.curPitch, targetPitch, 4.8, safeDt);
            hb.curRoll = THREE.MathUtils.damp(hb.curRoll, THREE.MathUtils.clamp(yd * 0.45, -0.35, 0.35), 4.0, safeDt);
          }

          if (hb.modeTime >= hb.modeDur) {
            if (hb.mode === 'cruise') {
              const nextIdx = pickNextFlower(hb);
              const nFl = this.sunflowerPlants[nextIdx];
              const ns = hb.id % 2 === 0 ? 1 : -1;
              hb.mode = 'transit';
              hb.modeTime = 0;
              hb.modeDur = 3.2 + Math.random() * 1.8;
              hb.startPos.copy(hb.pos);
              hb.targetPos.set(
                nFl.worldHead.x + ns * (nFl.spec.headR * 0.58 + 0.36),
                nFl.worldHead.y + nFl.spec.headR * 0.12,
                nFl.worldHead.z + nFl.spec.headR * 0.72 + 0.62
              );
              hb.ctrlPos.set(
                (hb.startPos.x + hb.targetPos.x) * 0.5,
                Math.max(hb.startPos.y, hb.targetPos.y) + 1.15,
                Math.max(hb.startPos.z, hb.targetPos.z) + 0.75
              );
            } else {
              hb.mode = 'hoverSip';
              hb.modeTime = 0;
              hb.modeDur = 4.8 + Math.random() * 2.8;
            }
          }
        }

        hb.root.position.copy(hb.pos);
        hb.root.rotation.set(0, hb.curYaw, hb.curPitch);
        hb.bodyGroup.rotation.x = hb.curRoll + Math.cos(hb.curYaw) * 0.16;

        // Silky high-frequency figure-eight hummingbird wing shimmer & delicate tail balance fan
        const wPhase = t * hb.wingRate * Math.PI * 2 + hb.phase;
        const wingSweep = Math.sin(wPhase) * 0.68;
        const wingTwist = Math.cos(wPhase) * 0.24;
        hb.rightWingPivot.rotation.set(-wingSweep, wingTwist, 0.12);
        hb.leftWingPivot.rotation.set(wingSweep, -wingTwist, 0.12);
        hb.tailPivot.rotation.z = -0.22 + Math.sin(t * 4.5 + hb.phase) * 0.12;
      }

      // 3. Living Honey Bee Pollen-Foraging Choreography (forage -> bobDrift -> transit -> forage)
      const pickNextBeeFlower = (bee) => {
        const completelyFree = [];
        const beeFree = [];
        for (let f = 0; f < this.sunflowerPlants.length; f++) {
          const fl = this.sunflowerPlants[f];
          if (f !== bee.targetFlowerIdx && fl.beeVisitorId === -1) {
            beeFree.push(f);
            if (fl.visitorId === -1) completelyFree.push(f);
          }
        }
        const pool = completelyFree.length > 0 ? completelyFree : beeFree;
        const chosenIdx = pool.length > 0
          ? pool[Math.floor(Math.random() * pool.length)]
          : (bee.targetFlowerIdx + 1) % this.sunflowerPlants.length;
        if (bee.targetFlowerIdx >= 0 && this.sunflowerPlants[bee.targetFlowerIdx].beeVisitorId === bee.id) {
          this.sunflowerPlants[bee.targetFlowerIdx].beeVisitorId = -1;
        }
        bee.targetFlowerIdx = chosenIdx;
        this.sunflowerPlants[chosenIdx].beeVisitorId = bee.id;
        return chosenIdx;
      };

      for (let b = 0; b < this.honeyBees.length; b++) {
        const bee = this.honeyBees[b];
        bee.modeTime += safeDt;
        const fl = this.sunflowerPlants[bee.targetFlowerIdx];
        const discRingR = fl.spec.headR * 0.44;
        const forageX = fl.worldHead.x + Math.cos(bee.forageAngle) * discRingR;
        const forageY = fl.worldHead.y + Math.sin(bee.forageAngle) * discRingR;
        const forageZ = fl.worldHead.z + fl.spec.headR * 0.34 + 0.28;

        if (bee.mode === 'forage') {
          const frac = THREE.MathUtils.clamp(bee.modeTime / bee.modeDur, 0.0, 1.0);
          // Busy stop-and-go pollen gathering circling around the golden Fibonacci floret ring
          const pausePulse = 0.5 + 0.5 * Math.sin(t * 2.4 + bee.phase);
          bee.forageAngle += bee.forageDir * (0.28 + 0.65 * pausePulse) * safeDt;
          const dipIn = Math.max(0.0, Math.sin(t * 3.2 + bee.phase)) * Math.sin(frac * Math.PI);
          const tx = fl.worldHead.x + Math.cos(bee.forageAngle) * discRingR;
          const ty = fl.worldHead.y + Math.sin(bee.forageAngle) * discRingR + Math.sin(t * 5.2 + bee.phase) * 0.04;
          const tz = forageZ - dipIn * 0.14;

          bee.pos.x = THREE.MathUtils.damp(bee.pos.x, tx, 4.6, safeDt);
          bee.pos.y = THREE.MathUtils.damp(bee.pos.y, ty, 4.6, safeDt);
          bee.pos.z = THREE.MathUtils.damp(bee.pos.z, tz, 4.6, safeDt);

          if (dipIn > 0.45) {
            fl.nodTarget = Math.max(fl.nodTarget, dipIn * 0.055);
          }

          // Aim gently inward/tangent across the pollen ring as the bee gathers nectar
          const dx = fl.worldHead.x - bee.pos.x + Math.cos(bee.forageAngle + bee.forageDir * 1.1) * 0.35;
          const dz = (fl.worldHead.z - 0.15) - bee.pos.z;
          const targetYaw = Math.atan2(-dz, dx);
          let yd = targetYaw - bee.curYaw;
          while (yd > Math.PI) yd -= Math.PI * 2;
          while (yd < -Math.PI) yd += Math.PI * 2;
          bee.curYaw += yd * (1.0 - Math.exp(-5.2 * safeDt));
          bee.curPitch = THREE.MathUtils.damp(bee.curPitch, 0.14 - dipIn * 0.24, 4.5, safeDt);
          bee.curRoll = THREE.MathUtils.damp(bee.curRoll, Math.sin(t * 3.8 + bee.phase) * 0.12, 4.2, safeDt);

          if (bee.modeTime >= bee.modeDur) {
            // Drift off on a meandering, lazy bee-line arc to another bloom
            bee.mode = 'bobDrift';
            bee.modeTime = 0;
            bee.modeDur = 4.2 + Math.random() * 2.4;
            bee.startPos.copy(bee.pos);
            const destX = (-9.6 + Math.random() * 15.8) * stageScaleX;
            const destY = -0.8 + Math.random() * 3.4;
            const destZ = -5.2 - Math.random() * 2.4;
            bee.targetPos.set(destX, destY, destZ);
            bee.ctrlPos.set(
              (bee.startPos.x + destX) * 0.5 + (Math.random() - 0.5) * 2.4,
              (bee.startPos.y + destY) * 0.5 + 0.85 + Math.random() * 0.6,
              (bee.startPos.z + destZ) * 0.5 + 0.9
            );
            if (fl.beeVisitorId === bee.id) fl.beeVisitorId = -1;
          }
        } else if (bee.mode === 'bobDrift' || bee.mode === 'transit') {
          const frac = THREE.MathUtils.clamp(bee.modeTime / bee.modeDur, 0.0, 1.0);
          const u = THREE.MathUtils.smootherstep(frac, 0.0, 1.0);
          if (bee.mode === 'transit') {
            bee.targetPos.set(forageX, forageY, forageZ);
          }
          const inv = 1.0 - u;
          // Playful weaving buzz-wobble layered over the smooth quadratic Bézier flight path
          const weaveEnv = Math.sin(frac * Math.PI);
          const weaveX = Math.sin(t * 2.6 + bee.phase) * 0.22 * weaveEnv;
          const weaveY = Math.cos(t * 3.4 + bee.phase * 1.3) * 0.18 * weaveEnv;
          const nx = inv * inv * bee.startPos.x + 2 * inv * u * bee.ctrlPos.x + u * u * bee.targetPos.x + weaveX;
          const ny = inv * inv * bee.startPos.y + 2 * inv * u * bee.ctrlPos.y + u * u * bee.targetPos.y + weaveY;
          const nz = inv * inv * bee.startPos.z + 2 * inv * u * bee.ctrlPos.z + u * u * bee.targetPos.z;

          const vx = (nx - bee.pos.x) / Math.max(safeDt, 0.008);
          const vy = (ny - bee.pos.y) / Math.max(safeDt, 0.008);
          const vz = (nz - bee.pos.z) / Math.max(safeDt, 0.008);
          bee.pos.set(nx, ny, nz);

          const horizSpd = Math.hypot(vx, vz);
          if (horizSpd > 0.08) {
            const targetYaw = Math.atan2(-vz, vx);
            let yd = targetYaw - bee.curYaw;
            while (yd > Math.PI) yd -= Math.PI * 2;
            while (yd < -Math.PI) yd += Math.PI * 2;
            bee.curYaw += yd * (1.0 - Math.exp(-5.0 * safeDt));
            const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, horizSpd) * 0.45, -0.35, 0.42);
            bee.curPitch = THREE.MathUtils.damp(bee.curPitch, targetPitch, 4.4, safeDt);
            bee.curRoll = THREE.MathUtils.damp(bee.curRoll, THREE.MathUtils.clamp(yd * 0.42, -0.32, 0.32), 4.0, safeDt);
          }

          if (bee.modeTime >= bee.modeDur) {
            if (bee.mode === 'bobDrift') {
              const nextIdx = pickNextBeeFlower(bee);
              const nFl = this.sunflowerPlants[nextIdx];
              bee.forageAngle = Math.random() * Math.PI * 2;
              bee.forageDir = Math.random() < 0.5 ? 1 : -1;
              const nRingR = nFl.spec.headR * 0.44;
              bee.mode = 'transit';
              bee.modeTime = 0;
              bee.modeDur = 3.4 + Math.random() * 1.8;
              bee.startPos.copy(bee.pos);
              bee.targetPos.set(
                nFl.worldHead.x + Math.cos(bee.forageAngle) * nRingR,
                nFl.worldHead.y + Math.sin(bee.forageAngle) * nRingR,
                nFl.worldHead.z + nFl.spec.headR * 0.34 + 0.28
              );
              bee.ctrlPos.set(
                (bee.startPos.x + bee.targetPos.x) * 0.5 + (Math.random() - 0.5) * 1.4,
                Math.max(bee.startPos.y, bee.targetPos.y) + 0.85,
                Math.max(bee.startPos.z, bee.targetPos.z) + 0.72
              );
            } else {
              bee.mode = 'forage';
              bee.modeTime = 0;
              bee.modeDur = 5.2 + Math.random() * 3.0;
            }
          }
        }

        bee.root.position.copy(bee.pos);
        bee.root.rotation.set(0, bee.curYaw, bee.curPitch);
        bee.bodyGroup.rotation.x = bee.curRoll;

        // High-frequency buzzing translucent bee wing blur
        const bPhase = t * bee.wingRate * Math.PI * 2 + bee.phase;
        const bSweep = Math.sin(bPhase) * 0.78;
        const bTwist = Math.cos(bPhase) * 0.22;
        bee.rightWingPivot.rotation.set(-bSweep, bTwist, 0.16);
        bee.leftWingPivot.rotation.set(bSweep, -bTwist, 0.16);
      }
    }

    // World 28: "Whales" — 6 Sculpted Cetacean Giants (3 active across staggered pelagic lanes)
    const wWhales = this.worldWeights[28];
    this.whalesGroup.visible = wWhales > 0.008;
    if (this.whalesGroup.visible) {
      const exitX = (9.6 * stageScaleX) + 3.2;
      const laneYs = [-2.0, 0.05, 1.95];
      const laneZs = [-4.8, -6.6, -8.3];

      let activeCount = 0;
      for (let i = 0; i < this.whaleItems.length; i++) {
        const it = this.whaleItems[i];
        if (it.state !== 'active') continue;

        it.swimPhase += safeDt * it.swimFreq * Math.PI * 1.15;
        it.uniforms.uSwimPhase.value = it.swimPhase;

        const prevX = it.x;
        const prevY = it.y;
        const prevZ = it.z;

        it.x += it.dir * it.speed * safeDt;
        const nextY = it.baseY + Math.sin(t * it.bobFreq + it.phase) * it.bobAmp;
        const nextZ = it.z + Math.cos(t * (it.bobFreq * 0.72) + it.phase) * 0.14 * safeDt;
        it.y = nextY;
        it.z = THREE.MathUtils.clamp(nextZ, -9.0, -4.2);

        const vx = (it.x - prevX) / Math.max(safeDt, 0.008);
        const vy = (it.y - prevY) / Math.max(safeDt, 0.008);
        const vz = (it.z - prevZ) / Math.max(safeDt, 0.008);

        // Gentle 3/4 scenic yaw bias so sculpted flanks, flippers & flukes read richly in 3D
        const scenicVz = vz + (it.dir > 0 ? 0.14 : -0.14) * Math.sin(t * 0.22 + it.phase);
        const targetYaw = Math.atan2(-scenicVz, vx);
        let yd = targetYaw - it.curYaw;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        it.curYaw += yd * (1.0 - Math.exp(-2.8 * safeDt));

        const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, Math.hypot(vx, scenicVz) + 0.001) * 0.75, -0.35, 0.35);
        it.curPitch = THREE.MathUtils.damp(it.curPitch, targetPitch, 3.0, safeDt);
        const targetRoll = Math.sin(t * 0.28 + it.phase) * 0.14 + (it.dir > 0 ? -0.06 : 0.06);
        it.curRoll = THREE.MathUtils.damp(it.curRoll, targetRoll, 2.5, safeDt);

        it.root.position.set(it.x, it.y, it.z);
        it.root.rotation.set(it.curRoll, it.curYaw, it.curPitch);

        // Soft edge fade near entry/exit boundaries
        const edgeDist = exitX - Math.abs(it.x);
        it.fadeAlpha = THREE.MathUtils.clamp(edgeDist / 2.2, 0.0, 1.0);

        if ((it.dir > 0 && it.x > exitX) || (it.dir < 0 && it.x < -exitX)) {
          it.state = 'dormant';
          it.root.visible = false;
          this._whaleSpawnSeq += 1;
          it.lastHiddenSeq = this._whaleSpawnSeq;
        } else {
          activeCount += 1;
          const vis = wWhales * it.fadeAlpha;
          for (let m = 0; m < it.mats.length; m++) {
            const mt = it.mats[m];
            mt.opacity = vis * (mt.userData.maxOp || 0.92);
            mt.depthWrite = vis > 0.35;
          }
        }
      }

      // Rotate in the longest-rested whale variety on an open, well-separated depth lane
      while (activeCount < this.whaleTargetActive) {
        let pick = null;
        for (let i = 0; i < this.whaleItems.length; i++) {
          const cand = this.whaleItems[i];
          if (cand.state === 'dormant' && (!pick || cand.lastHiddenSeq < pick.lastHiddenSeq)) {
            pick = cand;
          }
        }
        if (!pick) break;

        // Pick the lane farthest vertically from currently active whales
        let bestLane = 0;
        let bestScore = -1;
        for (let l = 0; l < laneYs.length; l++) {
          let minSep = 99;
          for (let i = 0; i < this.whaleItems.length; i++) {
            const act = this.whaleItems[i];
            if (act.state === 'active') {
              minSep = Math.min(minSep, Math.abs(act.baseY - laneYs[l]));
            }
          }
          if (minSep > bestScore) {
            bestScore = minSep;
            bestLane = l;
          }
        }

        pick.state = 'active';
        pick.dir = Math.random() < 0.5 ? 1 : -1;
        pick.x = pick.dir > 0 ? -exitX + 0.35 : exitX - 0.35;
        pick.baseY = laneYs[bestLane] + (Math.random() - 0.5) * 0.45;
        pick.y = pick.baseY;
        pick.z = laneZs[bestLane] + (Math.random() - 0.5) * 0.35;
        pick.curYaw = pick.dir > 0 ? 0 : Math.PI;
        pick.curPitch = 0;
        pick.curRoll = 0;
        pick.fadeAlpha = 0.02;
        pick.root.position.set(pick.x, pick.y, pick.z);
        pick.root.visible = true;
        activeCount += 1;
      }
    }

    // World 29: "Dolphins" — 6 Playful Oceanic & River Varieties in Curving Swell Arcs
    const wDolphins = this.worldWeights[29];
    this.dolphinsGroup.visible = wDolphins > 0.008;
    if (this.dolphinsGroup.visible) {
      const boundX = (9.2 * stageScaleX) + 2.4;

      for (let i = 0; i < this.dolphinItems.length; i++) {
        const dl = this.dolphinItems[i];
        dl.swimPhase += safeDt * dl.swimFreq * Math.PI * 1.1;
        dl.uniforms.uSwimPhase.value = dl.swimPhase;

        const arcPhase = t * dl.arcFreq + dl.phase;
        const prevY = dl.baseY + Math.sin(arcPhase - safeDt * dl.arcFreq) * dl.arcAmp;
        const prevZ = dl.z + Math.cos((t - safeDt) * 0.32 + dl.phase) * 0.65;

        dl.x += dl.dir * dl.speed * safeDt;
        if (dl.dir > 0 && dl.x > boundX) {
          dl.x = -boundX;
        } else if (dl.dir < 0 && dl.x < -boundX) {
          dl.x = boundX;
        }

        const curY = dl.baseY + Math.sin(arcPhase) * dl.arcAmp;
        const curZ = dl.z + Math.cos(t * 0.32 + dl.phase) * 0.65;

        const vx = dl.dir * dl.speed;
        const vy = (curY - prevY) / Math.max(safeDt, 0.008);
        const vz = (curZ - prevZ) / Math.max(safeDt, 0.008);

        const targetYaw = Math.atan2(-vz, vx);
        let yd = targetYaw - dl.curYaw;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        dl.curYaw += yd * (1.0 - Math.exp(-5.0 * safeDt));

        const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, Math.hypot(vx, vz) + 0.001) * 0.85, -0.58, 0.58);
        dl.curPitch = THREE.MathUtils.damp(dl.curPitch, targetPitch, 5.2, safeDt);

        // Signature graceful 360-degree axial barrel roll on Spinner Dolphin at arc crests!
        if (dl.isSpinner) {
          const crestWave = Math.sin(arcPhase);
          if (crestWave > 0.25) {
            dl.spinRoll += safeDt * 3.15;
          } else {
            const nearestTurn = Math.round(dl.spinRoll / (Math.PI * 2)) * Math.PI * 2;
            dl.spinRoll = THREE.MathUtils.damp(dl.spinRoll, nearestTurn, 3.8, safeDt);
          }
          dl.curRoll = dl.spinRoll;
        } else {
          const bankTarget = Math.cos(arcPhase) * 0.22 * dl.dir + Math.sin(t * 0.7 + dl.phase) * 0.08;
          dl.curRoll = THREE.MathUtils.damp(dl.curRoll, bankTarget, 4.0, safeDt);
        }

        dl.root.position.set(dl.x, curY, curZ);
        dl.root.rotation.set(dl.curRoll, dl.curYaw, dl.curPitch);

        const edgeFade = THREE.MathUtils.clamp((boundX - Math.abs(dl.x)) / 1.8, 0.0, 1.0);
        const vis = wDolphins * edgeFade;
        for (let m = 0; m < dl.mats.length; m++) {
          const mt = dl.mats[m];
          mt.opacity = vis * (mt.userData.maxOp || 0.93);
          mt.depthWrite = vis > 0.35;
        }
      }
    }

    // World 30: "Sharks" — 6 Sculpted Apex & Gentle Pelagic Varieties (4 active patrols)
    const wSharks = this.worldWeights[30];
    this.sharksGroup.visible = wSharks > 0.008;
    if (this.sharksGroup.visible) {
      const exitX = (9.5 * stageScaleX) + 3.0;
      const laneYs = [-2.05, -0.65, 0.75, 2.05];
      const laneZs = [-4.6, -6.1, -7.5, -8.7];

      let activeCount = 0;
      for (let i = 0; i < this.sharkItems.length; i++) {
        const sk = this.sharkItems[i];
        if (sk.state !== 'active') continue;

        sk.swimPhase += safeDt * sk.swimFreq * Math.PI * 1.15;
        sk.uniforms.uSwimPhase.value = sk.swimPhase;

        const prevX = sk.x;
        const prevY = sk.y;
        const prevZ = sk.z;

        sk.x += sk.dir * sk.speed * safeDt;
        sk.y = sk.baseY + Math.sin(t * sk.bobFreq + sk.phase) * sk.bobAmp;
        sk.z = THREE.MathUtils.clamp(sk.z + Math.sin(t * 0.25 + sk.phase) * 0.18 * safeDt, -9.1, -4.2);

        const vx = (sk.x - prevX) / Math.max(safeDt, 0.008);
        const vy = (sk.y - prevY) / Math.max(safeDt, 0.008);
        const vz = (sk.z - prevZ) / Math.max(safeDt, 0.008);

        // Subtle deliberate predator heading sweep so Hammerhead T-head & Thresher tail read crisply
        const patrolVz = vz + (sk.dir > 0 ? 0.16 : -0.16) * Math.cos(t * 0.26 + sk.phase);
        const targetYaw = Math.atan2(-patrolVz, vx);
        let yd = targetYaw - sk.curYaw;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        sk.curYaw += yd * (1.0 - Math.exp(-3.4 * safeDt));

        const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, Math.hypot(vx, patrolVz) + 0.001) * 0.65, -0.32, 0.32);
        sk.curPitch = THREE.MathUtils.damp(sk.curPitch, targetPitch, 3.6, safeDt);
        const targetRoll = Math.sin(t * 0.35 + sk.phase) * 0.12 - yd * 0.25;
        sk.curRoll = THREE.MathUtils.damp(sk.curRoll, targetRoll, 3.2, safeDt);

        sk.root.position.set(sk.x, sk.y, sk.z);
        sk.root.rotation.set(sk.curRoll, sk.curYaw, sk.curPitch);

        const edgeDist = exitX - Math.abs(sk.x);
        sk.fadeAlpha = THREE.MathUtils.clamp(edgeDist / 2.0, 0.0, 1.0);

        if ((sk.dir > 0 && sk.x > exitX) || (sk.dir < 0 && sk.x < -exitX)) {
          sk.state = 'dormant';
          sk.root.visible = false;
          this._sharkSpawnSeq += 1;
          sk.lastHiddenSeq = this._sharkSpawnSeq;
        } else {
          activeCount += 1;
          const vis = wSharks * sk.fadeAlpha;
          for (let m = 0; m < sk.mats.length; m++) {
            const mt = sk.mats[m];
            mt.opacity = vis * (mt.userData.maxOp || 0.92);
            mt.depthWrite = vis > 0.35;
          }
        }
      }

      // Rotate in the longest-rested shark variety onto an open non-overlapping patrol lane
      while (activeCount < this.sharkTargetActive) {
        let pick = null;
        for (let i = 0; i < this.sharkItems.length; i++) {
          const cand = this.sharkItems[i];
          if (cand.state === 'dormant' && (!pick || cand.lastHiddenSeq < pick.lastHiddenSeq)) {
            pick = cand;
          }
        }
        if (!pick) break;

        let bestLane = 0;
        let bestScore = -1;
        for (let l = 0; l < laneYs.length; l++) {
          let minSep = 99;
          for (let i = 0; i < this.sharkItems.length; i++) {
            const act = this.sharkItems[i];
            if (act.state === 'active') {
              minSep = Math.min(minSep, Math.abs(act.baseY - laneYs[l]));
            }
          }
          if (minSep > bestScore) {
            bestScore = minSep;
            bestLane = l;
          }
        }

        pick.state = 'active';
        pick.dir = Math.random() < 0.5 ? 1 : -1;
        pick.x = pick.dir > 0 ? -exitX + 0.35 : exitX - 0.35;
        pick.baseY = laneYs[bestLane] + (Math.random() - 0.5) * 0.35;
        pick.y = pick.baseY;
        pick.z = laneZs[bestLane] + (Math.random() - 0.5) * 0.30;
        pick.curYaw = pick.dir > 0 ? 0 : Math.PI;
        pick.curPitch = 0;
        pick.curRoll = 0;
        pick.fadeAlpha = 0.02;
        pick.root.position.set(pick.x, pick.y, pick.z);
        pick.root.visible = true;
        activeCount += 1;
      }
    }

    // World 31: "Deep Drift" — Natural Reef Octopuses & Reef Squids (crystal-clear swimming + shimmering chromatophore skin)
    const wCeph = this.worldWeights[31];
    this.cephGroup.visible = wCeph > 0.008;
    if (this.cephGroup.visible) {
      const exitX = (9.6 * stageScaleX) + 3.4;
      const laneYs = [-2.25, -1.15, 0.05, 1.25, 2.25];
      const laneZs = [-4.6, -5.6, -6.5, -7.5, -8.5];

      let activeCount = 0;
      for (let i = 0; i < this.cephItems.length; i++) {
        const cp = this.cephItems[i];
        if (cp.state !== 'active') continue;

        cp.swimPhase += safeDt * cp.swimFreq * Math.PI * 1.1;
        cp.chromaPhase += safeDt * cp.chromaSpeed;
        cp.uniforms.uSwimPhase.value = cp.swimPhase;
        cp.uniforms.uChromaPhase.value = cp.chromaPhase;
        // Gently harmonize living chromatophore shimmer with active palette (~18%) while keeping rich natural reef colors
        cp.uniforms.uChromaColor.value.copy(cp.baseChromaColor).lerp(this._curAccent, 0.18);

        const prevX = cp.x;
        const prevY = cp.y;
        const prevZ = cp.z;

        // Organic jet-and-glide propulsion: gentle forward surge as the mantle contracts, serene glide as arms billow open
        const pulseSurge = 1.0 + Math.pow(Math.max(0.0, -Math.sin(cp.swimPhase)), 1.6) * (cp.isSquid ? 0.56 : 0.44);
        cp.x += cp.dir * cp.speed * pulseSurge * safeDt;
        cp.y = cp.baseY + Math.sin(t * cp.bobFreq + cp.phase) * cp.bobAmp;
        cp.z = THREE.MathUtils.clamp(cp.z + Math.sin(t * 0.22 + cp.phase) * 0.16 * safeDt, -9.0, -4.3);

        const vx = (cp.x - prevX) / Math.max(safeDt, 0.008);
        const vy = (cp.y - prevY) / Math.max(safeDt, 0.008);
        const vz = (cp.z - prevZ) / Math.max(safeDt, 0.008);

        // Smooth straight-ahead 3D underwater swimming heading with subtle graceful curve
        const driftVz = vz + (cp.dir > 0 ? 0.14 : -0.14) * Math.cos(t * 0.24 + cp.phase);
        const targetYaw = Math.atan2(-driftVz, vx);
        let yd = targetYaw - cp.curYaw;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        cp.curYaw += yd * (1.0 - Math.exp(-3.2 * safeDt));

        const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, Math.hypot(vx, driftVz) + 0.001) * 0.72, -0.34, 0.34);
        cp.curPitch = THREE.MathUtils.damp(cp.curPitch, targetPitch, 3.4, safeDt);
        // Gentle slow roll so octopuses subtly show both mottled reef tops and sculpted pale sucker undersides
        const targetRoll = Math.sin(t * (cp.isSquid ? 0.36 : 0.26) + cp.phase) * (cp.isSquid ? 0.16 : 0.24) - yd * 0.22;
        cp.curRoll = THREE.MathUtils.damp(cp.curRoll, targetRoll, 3.0, safeDt);

        cp.root.position.set(cp.x, cp.y, cp.z);
        cp.root.rotation.set(cp.curRoll, cp.curYaw, cp.curPitch);

        const edgeDist = exitX - Math.abs(cp.x);
        cp.fadeAlpha = THREE.MathUtils.clamp(edgeDist / 2.2, 0.0, 1.0);

        if ((cp.dir > 0 && cp.x > exitX) || (cp.dir < 0 && cp.x < -exitX)) {
          cp.state = 'dormant';
          cp.root.visible = false;
          this._cephSpawnSeq += 1;
          cp.lastHiddenSeq = this._cephSpawnSeq;
        } else {
          activeCount += 1;
          const vis = wCeph * cp.fadeAlpha;
          for (let m = 0; m < cp.mats.length; m++) {
            const mt = cp.mats[m];
            mt.opacity = vis * (mt.userData.maxOp || 0.92);
            mt.depthWrite = vis > 0.36;
          }
        }
      }

      // Rotate in the longest-rested octopus or squid onto an open non-overlapping underwater lane
      while (activeCount < this.cephTargetActive) {
        let pick = null;
        for (let i = 0; i < this.cephItems.length; i++) {
          const cand = this.cephItems[i];
          if (cand.state === 'dormant' && (!pick || cand.lastHiddenSeq < pick.lastHiddenSeq)) {
            pick = cand;
          }
        }
        if (!pick) break;

        let bestLane = 0;
        let bestScore = -1;
        for (let l = 0; l < laneYs.length; l++) {
          let minSep = 99;
          for (let i = 0; i < this.cephItems.length; i++) {
            const act = this.cephItems[i];
            if (act.state === 'active') {
              minSep = Math.min(minSep, Math.abs(act.baseY - laneYs[l]));
            }
          }
          if (minSep > bestScore) {
            bestScore = minSep;
            bestLane = l;
          }
        }

        pick.state = 'active';
        pick.dir = Math.random() < 0.5 ? 1 : -1;
        pick.x = pick.dir > 0 ? -exitX + 0.40 : exitX - 0.40;
        pick.baseY = laneYs[bestLane] + (Math.random() - 0.5) * 0.28;
        pick.y = pick.baseY;
        pick.z = laneZs[bestLane] + (Math.random() - 0.5) * 0.26;
        pick.curYaw = pick.dir > 0 ? 0 : Math.PI;
        pick.curPitch = 0;
        pick.curRoll = 0;
        pick.fadeAlpha = 0.02;
        pick.root.position.set(pick.x, pick.y, pick.z);
        pick.root.visible = true;
        activeCount += 1;
      }
    }
  }

  _tick = () => {
    if (!this.isRunning || this.isDisposed) return;
    if (document.hidden) {
      // Yield cleanly while tab is hidden so Chrome never accumulates stale GPU work
      this.frameId = requestAnimationFrame(this._tick);
      return;
    }
    const nowMs = performance.now();
    const dt = this._lastFrameMs > 0 ? Math.max(0, (nowMs - this._lastFrameMs) * 0.001) : 0.016;
    this._lastFrameMs = nowMs;
    try {
      this._update(dt);
      this.renderer.render(this.scene, this.camera);
    } catch (err) {
      if (!this._loggedTickErr) {
        this._loggedTickErr = true;
        console.error('[Dreamscape] Render frame error:', err);
      }
    }

    if (this.isSoftwareGl) {
      this._afterDraw(this._tick);
    } else {
      this.frameId = requestAnimationFrame(this._tick);
    }
  };

  dispose() {
    this.pause();
    this.isDisposed = true;
    window.removeEventListener('resize', this._onResize);
    if (this.renderer && this.renderer.domElement) {
      if (this._onContextLost) {
        this.renderer.domElement.removeEventListener('webglcontextlost', this._onContextLost, false);
      }
      if (this._onContextRestored) {
        this.renderer.domElement.removeEventListener('webglcontextrestored', this._onContextRestored, false);
      }
    }

    this.scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });

    if (Array.isArray(this.tunnelArchetypes)) {
      for (let i = 0; i < this.tunnelArchetypes.length; i++) {
        const arch = this.tunnelArchetypes[i];
        if (arch.outer) arch.outer.dispose();
        if (arch.inner) arch.inner.dispose();
        if (arch.filigree) arch.filigree.dispose();
      }
      this.tunnelArchetypes.length = 0;
    }

    if (this.glowTex) this.glowTex.dispose();
    if (this.glyphAtlasTex) this.glyphAtlasTex.dispose();
    if (Array.isArray(this._ownedTextures)) {
      for (let i = 0; i < this._ownedTextures.length; i++) {
        this._ownedTextures[i].dispose();
      }
      this._ownedTextures.length = 0;
    }
    if (this.envRT) this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement && this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
