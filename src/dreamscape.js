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
];

// Layer 2: Atmosphere — Middle Environmental Layer Keys (0..11)
const ATMOS_TYPES = [
  'stars', 'underwater', 'forest', 'snow', 'rain', 'embers',
  'lanterns', 'comets', 'mist', 'pollen', 'glyphDust', 'goldLeaf',
];

// Layer 3: Subjects — Top Interchangeable Translucent 3D Elements (0..17)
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
  { id: 14, key: 'crystals', noun: 'Crystals', realm: 'earth', aquatic: false },
  { id: 15, key: 'glassFish', noun: 'Shoal', realm: 'sea', aquatic: true },
  { id: 16, key: 'nautilus', noun: 'Nautilus', realm: 'sea', aquatic: true },
  { id: 17, key: 'dandelion', noun: 'Wishes', realm: 'earth', aquatic: false },
  { id: 18, key: 'seashells', noun: 'Shells', realm: 'sea', aquatic: true },
];

// 4-Clock Asynchronous Polyrhythmic Timings (prime-offset durations + +/-7..9s jitter per transition)
// Each layer draws from its own shuffled deck and bleeds organically into the next out of phase.
const LAYER_CLOCK_SPEC = {
  canvas:  { baseSec: 137.0, jitterSec: 8.0, fadeSec: 20.0 },
  atmos:   { baseSec: 97.0,  jitterSec: 7.0, fadeSec: 16.0 },
  subject: { baseSec: 113.0, jitterSec: 9.0, fadeSec: 18.0 },
  palette: { baseSec: 157.0, jitterSec: 9.0, fadeSec: 32.0 },
};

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

  // World 0: Silk Julia Fractal
  vec3 renderJulia(vec2 p, float t) {
    vec2 z = p * (1.22 + 0.18 * sin(t * 0.09));
    z *= rot(t * 0.035);
    vec2 c = vec2(-0.745, 0.186) + 0.048 * vec2(cos(t * 0.068), sin(t * 0.059));
    float trapMin = 10.0;
    float trapLine = 10.0;
    float iterSmooth = 0.0;
    int maxIter = uQuality > 0.65 ? 40 : (uQuality > 0.30 ? 30 : 22);

    for (int i = 0; i < 40; i++) {
      if (i >= maxIter) break;
      z = vec2(z.x * z.x - z.y * z.y, 2.0 * z.x * z.y) + c;
      float r2 = dot(z, z);
      trapMin = min(trapMin, r2);
      trapLine = min(trapLine, abs(z.x * z.y));
      if (r2 > 16.0) {
        iterSmooth = float(i) - log2(log2(r2)) + 4.0;
        break;
      }
      iterSmooth = float(i);
    }

    float n = iterSmooth / float(maxIter);
    float glow = exp(-2.8 * sqrt(trapMin));
    float silk = exp(-6.5 * trapLine);
    vec3 col = palette(n * 1.45 + uColorTime * 0.015 + glow * 0.45);
    col *= (0.28 + 0.95 * pow(n, 0.72));
    col += palette(glow + 0.28 + uColorTime * 0.016) * (glow * 0.58 + silk * 0.45);
    return col * 0.85;
  }

  // World 1: Sacred Kaleidoscope Mandala
  vec3 renderKaleidoscope(vec2 p, float t) {
    vec2 q = p * rot(t * 0.028);
    float r = length(q);
    float a = atan(q.y, q.x);
    float petals = 6.0 + 2.0 * floor(0.5 + 0.5 * sin(t * 0.04) * 2.0 + 1.0);
    float seg = TAU / max(petals, 6.0);
    a = mod(a + PI, seg);
    a = abs(a - seg * 0.5);
    vec2 kp = vec2(cos(a), sin(a)) * r;

    vec2 w1 = vec2(fbm(kp * 2.2 + t * 0.04), fbm(kp * 2.2 - t * 0.035 + 4.2));
    float field = fbm(kp * 3.1 + w1 * 1.85 - vec2(t * 0.03, 0.0));
    float rings = 0.5 + 0.5 * sin(r * 11.0 - t * 0.18 + field * 6.0);
    float filigree = pow(1.0 - abs(sin(kp.y * 14.0 + field * 4.0)), 6.0);

    vec3 col = palette(field * 1.3 + r * 0.35 + uColorTime * 0.014);
    col *= (0.42 + 0.65 * rings);
    col += palette(field + 0.42) * filigree * 0.48;
    col *= smoothstep(1.9, 0.15, r * 0.85);
    return col * 0.9;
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

    vec3 facetCol = palette(cellId * 1.4 + dot(facetN, vec2(0.5, 0.8)) * 0.25 + uColorTime * 0.014);
    vec3 prismSpark = palette(cellId + spec * 0.65 + 0.33);
    vec3 col = facetCol * (0.42 + 0.58 * (1.0 - d1 * 0.65))
      + prismSpark * (spec * 0.68 + edgeHighlight * 0.52);

    float depthVignette = smoothstep(2.1, 0.2, length(p));
    return col * (0.62 + 0.45 * depthVignette) * 0.86;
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

  // World 20: Gold-Leaf Kintsugi & Lacquer Wash (deep ceramic pigment shards joined by glowing molten gold veins)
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

    vec3 plateCol = palette(0.54 + cellId * 0.28 + glazeMottle * 0.14 + uColorTime * 0.010) * (0.20 + 0.18 * glazeMottle);
    plateCol *= smoothstep(0.0, 0.10, seamD) * 0.55 + 0.45;

    float goldShimmer = 0.72 + 0.28 * sin(p.x * 4.5 + p.y * 3.2 - t * 0.40 + warp.x * 4.0);
    float mainVein = exp(-seamD * 34.0) * (0.85 + 0.35 * goldShimmer);
    float mainHalo = exp(-seamD * 8.5) * 0.34;
    float hairlineVein = exp(-fineRidge * 62.0) * 0.28 * goldShimmer;

    vec3 goldCore = mix(vec3(1.0, 0.85, 0.44), palette(0.08 + uColorTime * 0.011), 0.20);
    vec3 goldWarm = mix(vec3(0.88, 0.60, 0.22), palette(0.14 + uColorTime * 0.011), 0.25);

    vec3 col = plateCol + goldWarm * mainHalo + goldCore * (mainVein * 0.98 + hairlineVein);
    col *= (1.0 + grain * 0.09);
    return col * 0.94;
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
    return renderUkiyoeWaves(pHorizon, t) * horizonBreath;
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

    // Gentle HUD legibility guardrail under top-right clock/weather column
    float hudMask = smoothstep(0.70, 0.96, vUv.x) * smoothstep(0.22, 0.82, vUv.y);
    color *= mix(1.0, 0.62, hudMask);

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

// Instanced Floating Paper Sky Lantern Shader
const LANTERN_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vSeed;
  void main() {
    vUv = uv;
    vec4 instOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vSeed = fract(sin(dot(instOrigin.xz, vec2(12.9898, 78.233))) * 43758.5453);
    mat4 mvMat = modelViewMatrix * instanceMatrix;
    vec4 mvPos = mvMat * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(mat3(mvMat) * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const LANTERN_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vSeed;
  uniform float uTime;
  uniform vec3 uColorWarm;
  uniform vec3 uColorRim;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.6);
    float candleCore = smoothstep(1.0, 0.02, vUv.y);
    float ribs = 0.88 + 0.12 * cos(vUv.x * 37.699);
    float flicker = 0.88 + 0.12 * sin(uTime * 2.4 + vSeed * 25.0) * cos(uTime * 1.5 + vSeed * 11.0);
    vec3 col = mix(uColorRim, uColorWarm, candleCore * 0.78 + 0.18) * ribs * (0.75 + 0.65 * candleCore) * flicker;
    col += vec3(1.0, 0.92, 0.72) * pow(candleCore, 3.0) * 0.55;
    float alpha = clamp((0.36 + 0.45 * candleCore + 0.25 * fres) * uOpacity, 0.0, 0.88);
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

// Living Star-Map Constellation Line Shader (slowly breathing gossamer starlight edges)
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
    float wave = 0.55 + 0.45 * sin(vProgress * 6.28318 - uTime * 0.65 + vSeed * 19.0);
    float breathe = 0.48 + 0.52 * sin(uTime * 0.28 + vSeed * 11.3);
    vec3 col = mix(uColorA, uColorB, vProgress * 0.6 + 0.2 * wave);
    float alpha = clamp(wave * breathe * uOpacity, 0.0, 0.78);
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

// ============================================================
// DREAMSCAPE ENGINE CLASS
// ============================================================
export class DreamscapeEngine {
  constructor(container, { onTitleChange } = {}) {
    this.container = container;
    this.onTitleChange = typeof onTitleChange === 'function' ? onTitleChange : null;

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
    this.maxNativeDpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
    const canvasDur = rollClockDuration(LAYER_CLOCK_SPEC.canvas);
    this.canvasClock = {
      current: initCanvasA,
      next: initCanvasB,
      elapsed: canvasDur * (0.08 + Math.random() * 0.28),
      duration: canvasDur,
      fadeSec: LAYER_CLOCK_SPEC.canvas.fadeSec,
      blend: 0.0,
    };

    const initAtmosA = this.atmosDeck.next();
    const initAtmosB = this.atmosDeck.next((a) => a === initAtmosA);
    const atmosDur = rollClockDuration(LAYER_CLOCK_SPEC.atmos);
    this.atmosClock = {
      current: initAtmosA,
      next: initAtmosB,
      elapsed: atmosDur * (0.25 + Math.random() * 0.35),
      duration: atmosDur,
      fadeSec: LAYER_CLOCK_SPEC.atmos.fadeSec,
      blend: 0.0,
    };

    const initSubjectA = this._makeSubjectState(this.subjectDeck.next());
    const initSubjectB = this._makeSubjectState(this.subjectDeck.next((id) => id === initSubjectA.world3d), initSubjectA.endZoneIdx);
    const subjectDur = rollClockDuration(LAYER_CLOCK_SPEC.subject);
    this.subjectClock = {
      current: initSubjectA,
      next: initSubjectB,
      elapsed: subjectDur * (0.45 + Math.random() * 0.30),
      duration: subjectDur,
      fadeSec: LAYER_CLOCK_SPEC.subject.fadeSec,
      blend: 0.0,
    };

    const initPalA = this.paletteDeck.next();
    const initPalB = this.paletteDeck.next((idx) => PALETTES[idx].family === PALETTES[initPalA].family);
    const palDur = rollClockDuration(LAYER_CLOCK_SPEC.palette);
    this.paletteClock = {
      current: initPalA,
      next: initPalB,
      elapsed: palDur * (0.12 + Math.random() * 0.40),
      duration: palDur,
      fadeSec: LAYER_CLOCK_SPEC.palette.fadeSec,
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
      lanterns: 0,
      comets: 0,
      mist: 0,
      pollen: 0,
      glyphDust: 0,
      goldLeaf: 0,
    };
    this.atmosWeights[this.atmosClock.current] = 1.0;
    this.warpClock = Math.random() * 110;

    this._initRenderer();
    this._initScene();
    this._initBackdrop();

    // Layer 2: 12 Modular Atmospheric Middle Layers
    this._initWarpStarfield();
    this._initUnderwaterFX();
    this._initForestFX();
    this._initSnowFX();
    this._initRainFX();
    this._initEmberFX();
    this._initLanternFX();
    this._initCometFX();
    this._initMistFX();
    this._initPollenFX();
    this._initGlyphDustFX();
    this._initGoldLeafFX();

    // Layer 3: 18 Active 3D Top Subjects (+ world 5 Open Vista = 19 cards)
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
    this._initCrystalSpires();
    this._initGlassFish();
    this._initNautilusSpiral();
    this._initDandelionClock();
    this._initSeashells();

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
    // Keep architectural/horizon & painterly backdrops poised while letting fractals/fluid worlds gently swirl
    const twist = (shader === 13 || shader === 15 || shader === 16 || shader === 17 || shader === 21)
      ? 0.02 + Math.random() * 0.03
      : (shader === 4 || shader === 5 || shader === 9 || shader === 10 || shader === 11 || shader === 12 || shader === 14 || shader === 18 || shader === 19 || shader === 20)
        ? 0.04 + Math.random() * 0.06
        : 0.12 + Math.random() * 0.22;
    const kaleido = shader === 1
      ? 0.65 + Math.random() * 0.35
      : (shader === 2 || shader === 7 ? Math.random() * 0.30 : (Math.random() < 0.12 ? 0.15 : 0.0));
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
    const candidates = [];
    for (let i = 0; i < SUBJECT_GALLERY_ZONES.length; i++) {
      if (i === avoidZoneIdx) continue;
      const z = SUBJECT_GALLERY_ZONES[i];
      const cx = (z.xMin + z.xMax) * 0.5;
      const cy = (z.yMin + z.yMax) * 0.5;
      const sep = Math.hypot(cx - domWorldX, cy - domWorldY) + Math.random() * 2.4;
      candidates.push({ idx: i, sep });
    }
    candidates.sort((a, b) => b.sep - a.sep);
    // Choose among the top 3 well-separated off-center zones for organic variety
    const startZoneIdx = candidates[Math.floor(Math.random() * Math.min(3, candidates.length))].idx;
    const sz = SUBJECT_GALLERY_ZONES[startZoneIdx];
    const startX = sz.xMin + Math.random() * (sz.xMax - sz.xMin);
    const startY = sz.yMin + Math.random() * (sz.yMax - sz.yMin);

    // Choose a distinct off-center end zone so the subject slowly glides across the wide frame
    let endZoneIdx = (startZoneIdx + 2) % SUBJECT_GALLERY_ZONES.length;
    const endCandidates = [];
    for (let i = 0; i < SUBJECT_GALLERY_ZONES.length; i++) {
      if (i === startZoneIdx) continue;
      const z = SUBJECT_GALLERY_ZONES[i];
      const cx = (z.xMin + z.xMax) * 0.5;
      const cy = (z.yMin + z.yMax) * 0.5;
      if (Math.hypot(cx - startX, cy - startY) >= 3.4) {
        endCandidates.push(i);
      }
    }
    if (endCandidates.length > 0) {
      endZoneIdx = endCandidates[Math.floor(Math.random() * endCandidates.length)];
    }
    const ez = SUBJECT_GALLERY_ZONES[endZoneIdx];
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
      clockObj.current = clockObj.next;
      clockObj.next = drawNextFn(clockObj.current);
      clockObj.duration = rollClockDuration(spec);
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

  // ATMOS G: Floating Paper Sky Lanterns (26 warm translucent lanterns in a single InstancedMesh)
  _initLanternFX() {
    this.lanternGroup = new THREE.Group();
    const count = 26;

    // Tapered softly-bulged paper sky lantern shell
    const geo = new THREE.CylinderGeometry(0.19, 0.125, 0.36, 12, 5, true);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const yn = (y + 0.18) / 0.36; // 0..1 bottom to top
      const bulge = 1.0 + Math.sin(yn * Math.PI) * 0.32;
      pos.setXYZ(i, x * bulge, y, z * bulge);
    }
    geo.computeVertexNormals();

    this.lanternMat = new THREE.ShaderMaterial({
      vertexShader: LANTERN_VERTEX_SHADER,
      fragmentShader: LANTERN_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorWarm: { value: new THREE.Color('#ffbe6b') },
        uColorRim: { value: new THREE.Color('#f97316') },
        uOpacity: { value: 0 },
      },
    });

    this.lanternMesh = new THREE.InstancedMesh(geo, this.lanternMat, count);
    this.lanternMesh.frustumCulled = false;
    this.lanternData = [];

    for (let i = 0; i < count; i++) {
      this.lanternData.push({
        x: (Math.random() - 0.5) * 26 - 1.2,
        y: (Math.random() - 0.5) * 20,
        z: -3.5 - Math.random() * 14.5,
        riseSpeed: 0.24 + Math.random() * 0.34,
        swayAmp: 0.35 + Math.random() * 0.65,
        swayFreq: 0.18 + Math.random() * 0.22,
        scale: 0.62 + Math.random() * 0.72,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.lanternGroup.add(this.lanternMesh);
    this.lanternGroup.visible = false;
    this.scene.add(this.lanternGroup);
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

  // ============================================================
  // LAYER 3: TOP INTERCHANGEABLE 3D SUBJECTS (0..13)
  // ============================================================

  // 3D WORLD 0: Sacred Geometry Tunnel (7 varied gossamer polygon archetypes with shifting centers)
  _initSacredTunnel() {
    this.tunnelGroup = new THREE.Group();
    this.tunnelRings = [];

    const tetraEdges = new THREE.EdgesGeometry(new THREE.TetrahedronGeometry(3.25, 0));
    const octaEdges = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(3.35, 0));
    const dodecaEdges = new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(3.4, 0));
    const icosaEdges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(3.45, 0));

    this.tunnelArchetypes = [
      { outer: new THREE.TorusGeometry(4.1, 0.028, 6, 3), inner: new THREE.TorusGeometry(3.35, 0.019, 6, 3), innerRot: Math.PI, filigree: tetraEdges },
      { outer: new THREE.TorusGeometry(4.2, 0.028, 6, 4), inner: new THREE.TorusGeometry(2.9, 0.019, 6, 4), innerRot: Math.PI / 4, filigree: octaEdges },
      { outer: new THREE.TorusGeometry(4.25, 0.027, 6, 5), inner: new THREE.TorusGeometry(2.8, 0.018, 6, 5), innerRot: Math.PI / 5, filigree: dodecaEdges },
      { outer: new THREE.TorusGeometry(4.3, 0.026, 6, 6), inner: new THREE.TorusGeometry(2.75, 0.018, 6, 6), innerRot: Math.PI / 6, filigree: icosaEdges },
      { outer: new THREE.TorusGeometry(4.25, 0.025, 6, 7), inner: new THREE.TorusGeometry(2.85, 0.017, 6, 7), innerRot: Math.PI / 7, filigree: dodecaEdges },
      { outer: new THREE.TorusGeometry(4.35, 0.025, 6, 8), inner: new THREE.TorusGeometry(2.95, 0.017, 6, 8), innerRot: Math.PI / 8, filigree: octaEdges },
      { outer: new THREE.TorusGeometry(4.4, 0.022, 6, 10), inner: new THREE.TorusKnotGeometry(2.55, 0.016, 64, 5, 2, 3), innerRot: 0, filigree: icosaEdges },
    ];

    this.tunnelOuterMat = new THREE.ShaderMaterial({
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

    this.tunnelInnerMat = new THREE.ShaderMaterial({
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

    this.tunnelLineMat = new THREE.ShaderMaterial({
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

    const ringCount = 22;
    this.tunnelSpan = 66;
    const initialFamily = Math.floor(Math.random() * this.tunnelArchetypes.length);

    for (let i = 0; i < ringCount; i++) {
      const archIdx = (initialFamily + Math.floor(i / 4) + (i % 2)) % this.tunnelArchetypes.length;
      const arch = this.tunnelArchetypes[archIdx];

      const portal = new THREE.Group();
      const outer = new THREE.Mesh(arch.outer, this.tunnelOuterMat);
      const inner = new THREE.Mesh(arch.inner, this.tunnelInnerMat);
      inner.rotation.z = arch.innerRot;
      const lattice = new THREE.LineSegments(arch.filigree, this.tunnelLineMat);
      lattice.scale.set(0.95, 0.95, 0.14);

      portal.add(outer, inner, lattice);
      const zPos = -i * (this.tunnelSpan / ringCount) + 6;
      portal.position.set(0, 0, zPos);
      portal.rotation.z = i * 0.34;
      portal.userData = {
        index: i,
        outerMesh: outer,
        innerMesh: inner,
        latticeMesh: lattice,
        baseRot: i * 0.34,
        spinDir: i % 2 === 0 ? 1 : -1,
        spinSpeed: 0.035 + (i % 5) * 0.011,
        eccentricRadius: 0.55 + (i % 4) * 0.42,
        eccentricPhase: i * 1.17,
        tiltAmp: 0.08 + (i % 3) * 0.06,
      };
      this.tunnelGroup.add(portal);
      this.tunnelRings.push(portal);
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

    const configs = [
      { pos: [-3.4, -3.2, -3.5], scale: 1.35, tilt: 0.14, phase: 0.0, bend: 0.55 },
      { pos: [-0.2, -3.8, -5.8], scale: 1.05, tilt: -0.18, phase: 1.7, bend: -0.45 },
      { pos: [-6.0, -2.9, -6.5], scale: 0.92, tilt: 0.22, phase: 3.1, bend: 0.62 },
      { pos: [2.2, -4.1, -8.2], scale: 0.85, tilt: -0.12, phase: 4.5, bend: -0.38 },
      { pos: [-1.8, -4.4, -1.8], scale: 0.72, tilt: 0.16, phase: 2.4, bend: 0.32 },
    ];

    configs.forEach((cfg) => {
      const shroom = new THREE.Group();

      // Organic curving stem rising from base up into cap underside
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(cfg.bend * 0.45, 1.2, cfg.bend * 0.2),
        new THREE.Vector3(cfg.bend * 0.25, 2.5, -cfg.bend * 0.15),
        new THREE.Vector3(0, 3.6, 0),
      ]);
      const stemGeo = new THREE.TubeGeometry(stemCurve, 20, 0.14, 10, false);
      const stem = new THREE.Mesh(stemGeo, this.mushroomStemMat);

      const cap = new THREE.Mesh(capGeo, this.mushroomCapMat);
      cap.position.set(0, 3.52, 0);
      cap.rotation.z = cfg.tilt;

      shroom.add(stem, cap);
      shroom.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      shroom.scale.setScalar(cfg.scale);
      shroom.userData = { ...cfg, basePos: new THREE.Vector3(...cfg.pos) };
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

  // 3D WORLD 11: Living Star-Map Constellations (5 mythic/geometric star patterns + gossamer astrolabe arcs)
  _initConstellations() {
    this.constellationGroup = new THREE.Group();
    this.constellationItems = [];

    // 5 spacious celestial constellations evenly spaced horizontally with a shared gentle left-to-right speed
    // so they glide smoothly opposite to right-to-left moons and NEVER overtake or overlap one another
    const defs = [
      {
        // Cygnus / Celestial Swan
        offset: [-8.8, -0.7, -8.4],
        driftSpeed: 0.19,
        lanePref: -1,
        stars: [
          [0.0, 2.1, 0.0], [0.0, 0.5, 0.2], [0.0, -1.6, -0.1],
          [-2.1, 0.35, 0.3], [-1.0, 0.5, 0.15], [1.1, 0.6, 0.1], [2.2, 0.2, -0.2],
        ],
        edges: [[0, 1], [1, 2], [3, 4], [4, 1], [1, 5], [5, 6]],
      },
      {
        // Cassiopeia / Crown
        offset: [-4.4, 1.85, -10.8],
        driftSpeed: 0.19,
        lanePref: -1,
        stars: [
          [-2.0, 0.45, 0.0], [-0.95, -0.4, 0.2], [0.1, 0.35, -0.1], [1.05, -0.5, 0.15], [2.1, 0.4, -0.2],
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
      },
      {
        // Lyra / Harp
        offset: [0.0, -2.05, -9.6],
        driftSpeed: 0.19,
        lanePref: -1,
        stars: [
          [0.0, 1.45, 0.1], [-0.8, 0.42, 0.2], [0.72, 0.32, -0.1], [-0.52, -1.05, 0.15], [0.8, -1.15, -0.15],
        ],
        edges: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]],
      },
      {
        // Orion / Celestial Bow
        offset: [4.4, 1.35, -12.0],
        driftSpeed: 0.19,
        lanePref: -1,
        stars: [
          [-1.2, 1.65, 0.0], [1.15, 1.45, -0.2], [-0.52, 0.05, 0.2], [0.0, 0.0, 0.25], [0.52, -0.05, 0.2],
          [-1.05, -1.55, -0.1], [1.2, -1.45, 0.1],
        ],
        edges: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 1], [5, 6]],
      },
      {
        // Draco / Astral Serpent
        offset: [8.8, -1.45, -13.0],
        driftSpeed: 0.19,
        lanePref: -1,
        stars: [
          [-2.1, -0.55, 0.0], [-1.25, 0.32, 0.2], [-0.2, 0.78, -0.1], [0.9, 0.22, 0.2], [1.65, -0.42, 0.0], [2.35, 0.18, -0.2],
        ],
        edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]],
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
      const starColors = [];

      for (let s = 0; s < def.stars.length; s++) {
        const st = def.stars[s];
        starPositions.push(st[0], st[1], st[2]);
        c.setHSL(0.54 + (d % 2) * 0.06 - 0.04 * (s % 2), 0.35, 0.92);
        starColors.push(c.r, c.g, c.b);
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
      starGeo.setAttribute('color', new THREE.Float32BufferAttribute(starColors, 3));

      const starMat = new THREE.PointsMaterial({
        map: this.glowTex,
        size: 0.80,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const stars = new THREE.Points(starGeo, starMat);
      itemGroup.add(stars);

      itemGroup.position.set(def.offset[0], def.offset[1], def.offset[2]);
      this.constellationGroup.add(itemGroup);
      this.constellationItems.push({
        group: itemGroup,
        lineMat,
        starMat,
        baseX: def.offset[0],
        baseY: def.offset[1],
        baseZ: def.offset[2],
        driftSpeed: def.driftSpeed,
        lanePref: def.lanePref,
        phase: d * 1.45 + 0.6,
        curOffsetY: 0,
      });
    }

    // Subtle background celestial astrolabe arcs
    this.astrolabeMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.astrolabeRingA = new THREE.Mesh(new THREE.TorusGeometry(6.8, 0.016, 8, 96), this.astrolabeMat);
    this.astrolabeRingA.position.set(-1.6, 0.2, -13.5);
    this.astrolabeRingB = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.014, 8, 84), this.astrolabeMat);
    this.astrolabeRingB.position.set(-1.6, 0.2, -13.5);
    this.astrolabeRingB.rotation.set(0.62, 0.45, 0.2);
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
        const wingT = (v + 0.32) / 0.77; // 0..1 back-to-front of wings
        spanProfile = 0.14 + Math.pow(Math.sin(wingT * Math.PI), 0.72) * 0.88;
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

  // 3D WORLD 14: Natural Crystal Spires & Basalt Obelisks (raw volcanic columns fused with growing hexagonal mineral crystals)
  _initCrystalSpires() {
    this.crystalGroup = new THREE.Group();
    this.crystalGrowers = [];
    this.crystalSplinters = [];

    // 1. Procedural volcanic basalt texture (vertical columnar grain & subtle mineral flecks)
    const basCanvas = document.createElement('canvas');
    basCanvas.width = 256;
    basCanvas.height = 512;
    const bCtx = basCanvas.getContext('2d');
    bCtx.fillStyle = '#242730';
    bCtx.fillRect(0, 0, 256, 512);
    for (let x = 0; x < 256; x += 3) {
      const v = 30 + Math.floor(Math.sin(x * 0.14) * 7 + Math.random() * 12);
      bCtx.fillStyle = `rgb(${v}, ${v + 2}, ${v + 7})`;
      bCtx.fillRect(x, 0, 3, 512);
    }
    for (let y = 0; y < 512; y += 6) {
      const a = 0.04 + Math.random() * 0.08;
      bCtx.fillStyle = y % 18 === 0 ? `rgba(180,198,220,${a})` : `rgba(12,14,20,${a * 1.4})`;
      bCtx.fillRect(0, y, 256, 2 + Math.floor(Math.random() * 3));
    }
    for (let i = 0; i < 420; i++) {
      const fx = Math.random() * 256;
      const fy = Math.random() * 512;
      const lum = 70 + Math.floor(Math.random() * 90);
      bCtx.fillStyle = `rgba(${lum}, ${lum + 6}, ${lum + 14}, 0.22)`;
      bCtx.fillRect(fx, fy, 1.5, 1.5);
    }
    const basaltTex = new THREE.CanvasTexture(basCanvas);
    basaltTex.colorSpace = THREE.SRGBColorSpace;
    basaltTex.wrapS = THREE.RepeatWrapping;
    basaltTex.wrapT = THREE.RepeatWrapping;
    basaltTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    basaltTex.needsUpdate = true;
    this._ownedTextures.push(basaltTex);

    // 2. Procedural natural quartz striation albedo + linear bump map (milky mineral base -> luminous crystal tip)
    const qCanvas = document.createElement('canvas');
    qCanvas.width = 256;
    qCanvas.height = 512;
    const qCtx = qCanvas.getContext('2d');
    const qGrad = qCtx.createLinearGradient(0, 512, 0, 0);
    qGrad.addColorStop(0.0, '#d9e3f0');
    qGrad.addColorStop(0.24, '#eef5ff');
    qGrad.addColorStop(0.65, '#c4dcff');
    qGrad.addColorStop(1.0, '#f4f9ff');
    qCtx.fillStyle = qGrad;
    qCtx.fillRect(0, 0, 256, 512);

    const qbCanvas = document.createElement('canvas');
    qbCanvas.width = 256;
    qbCanvas.height = 512;
    const qbCtx = qbCanvas.getContext('2d');
    qbCtx.fillStyle = '#808080';
    qbCtx.fillRect(0, 0, 256, 512);

    // Horizontal mineral growth striations characteristic of natural quartz & beryl prisms
    for (let y = 0; y < 512; y += 3) {
      const ridge = Math.sin(y * 0.24) * 0.5 + Math.sin(y * 0.71) * 0.35 + (Math.random() - 0.5) * 0.4;
      const bVal = Math.max(0, Math.min(255, Math.floor(128 + ridge * 58)));
      qbCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      qbCtx.fillRect(0, y, 256, 2);

      const alpha = Math.abs(ridge) * 0.14;
      qCtx.fillStyle = ridge > 0 ? `rgba(255,255,255,${alpha})` : `rgba(80,108,150,${alpha * 0.85})`;
      qCtx.fillRect(0, y, 256, 2);
    }
    // Delicate internal mineral cleavage veils near the lower third
    qCtx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    qCtx.lineWidth = 1.4;
    for (let v = 0; v < 14; v++) {
      const sx = Math.random() * 256;
      const sy = 260 + Math.random() * 240;
      qCtx.beginPath();
      qCtx.moveTo(sx, sy);
      qCtx.lineTo(sx + (Math.random() - 0.5) * 70, sy - 40 - Math.random() * 90);
      qCtx.stroke();
    }

    const quartzTex = new THREE.CanvasTexture(qCanvas);
    quartzTex.colorSpace = THREE.SRGBColorSpace;
    quartzTex.wrapS = THREE.RepeatWrapping;
    quartzTex.wrapT = THREE.ClampToEdgeWrapping;
    quartzTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    quartzTex.needsUpdate = true;
    this._ownedTextures.push(quartzTex);

    const quartzBumpTex = new THREE.CanvasTexture(qbCanvas);
    quartzBumpTex.wrapS = THREE.RepeatWrapping;
    quartzBumpTex.wrapT = THREE.ClampToEdgeWrapping;
    quartzBumpTex.needsUpdate = true;
    this._ownedTextures.push(quartzBumpTex);

    this.crystalBasaltMat = new THREE.MeshStandardMaterial({
      map: basaltTex,
      color: 0x64748b,
      emissive: 0x1e293b,
      emissiveIntensity: 0.35,
      roughness: 0.80,
      metalness: 0.16,
      flatShading: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.crystalQuartzMat = new THREE.MeshStandardMaterial({
      map: quartzTex,
      bumpMap: quartzBumpTex,
      bumpScale: 0.035,
      color: 0xdbeafe,
      emissive: 0x3b82f6,
      emissiveIntensity: 0.38,
      roughness: 0.16,
      metalness: 0.24,
      flatShading: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.crystalPrismGlowMat = new THREE.ShaderMaterial({
      vertexShader: ICE_CRYSTAL_VERTEX_SHADER,
      fragmentShader: ICE_CRYSTAL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#bae6fd') },
        uColorB: { value: new THREE.Color('#c4b5fd') },
        uOpacity: { value: 0.0 },
      },
    });

    this.crystalEdgeMat = new THREE.LineBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Helper: Build a natural asymmetric hexagonal terminated quartz spire (base at y = 0 so scale.y grows from root)
    const buildNaturalCrystalGeo = (baseR, topR, shaftH, tipH, sides, seed) => {
      const radialJit = [];
      const shoulderY = [];
      for (let i = 0; i < sides; i++) {
        const ang = (i / sides) * Math.PI * 2;
        const jit = 0.84 + 0.30 * (0.5 + 0.5 * Math.sin(seed * 7.3 + i * 2.15));
        radialJit.push({ x: Math.cos(ang) * jit, z: Math.sin(ang) * jit });
        // Natural asymmetrical rhombohedral shoulders
        shoulderY.push(shaftH * (0.91 + 0.16 * (0.5 + 0.5 * Math.cos(seed * 4.9 + i * 1.85))));
      }
      const apexX = Math.sin(seed * 11.7) * topR * 0.24;
      const apexZ = Math.cos(seed * 9.3) * topR * 0.24;
      const apexY = shaftH + tipH;

      const positions = [];
      const uvs = [];
      const pushTri = (ax, ay, az, au, av, bx, by, bz, bu, bv, cx, cy, cz, cu, cv) => {
        positions.push(ax, ay, az, bx, by, bz, cx, cy, cz);
        uvs.push(au, av, bu, bv, cu, cv);
      };

      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const u0 = i / sides;
        const u1 = (i + 1) / sides;
        const r0 = radialJit[i];
        const r1 = radialJit[j];
        const sY0 = shoulderY[i];
        const sY1 = shoulderY[j];

        // Prism shaft face (outward CCW)
        const b0x = r0.x * baseR, b0z = r0.z * baseR;
        const b1x = r1.x * baseR, b1z = r1.z * baseR;
        const t0x = r0.x * topR, t0z = r0.z * topR;
        const t1x = r1.x * topR, t1z = r1.z * topR;

        pushTri(b0x, 0, b0z, u0, 0,  t1x, sY1, t1z, u1, 0.78,  b1x, 0, b1z, u1, 0);
        pushTri(b0x, 0, b0z, u0, 0,  t0x, sY0, t0z, u0, 0.78,  t1x, sY1, t1z, u1, 0.78);

        // Pyramidal termination face (outward CCW)
        pushTri(t0x, sY0, t0z, u0, 0.78,  apexX, apexY, apexZ, (u0 + u1) * 0.5, 1.0,  t1x, sY1, t1z, u1, 0.78);

        // Closed base cap (outward -Y)
        pushTri(0, 0, 0, 0.5, 0,  b0x, 0, b0z, u0, 0,  b1x, 0, b1z, u1, 0);
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.computeVertexNormals();
      return g;
    };

    // Helper: Build a stepped natural volcanic basalt obelisk column with fractured angled cleavage top
    const buildBasaltObeliskGeo = (radius, height, tiltX, tiltZ, seed) => {
      const sides = 6;
      const geo = new THREE.CylinderGeometry(radius * 0.88, radius * 1.04, height, sides, 2, false);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i);
        let y = pos.getY(i);
        let z = pos.getZ(i);
        const ang = Math.atan2(z, x);
        const faceJit = 0.90 + 0.18 * Math.sin(ang * 3.0 + seed * 5.2);
        x *= faceJit;
        z *= faceJit;
        if (y > height * 0.25) {
          y += x * tiltX + z * tiltZ;
        }
        pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      return geo;
    };

    // Helper: Assemble a complete natural basalt-obelisk + growing quartz crystal cluster
    const buildCluster = (cfg) => {
      const grp = new THREE.Group();

      // A. Stepped dark volcanic basalt obelisk columns forming the natural geological heart
      for (let b = 0; b < cfg.basaltCols.length; b++) {
        const bc = cfg.basaltCols[b];
        const bGeo = buildBasaltObeliskGeo(bc.r, bc.h, bc.tx, bc.tz, bc.seed);
        const bMesh = new THREE.Mesh(bGeo, this.crystalBasaltMat);
        bMesh.position.set(bc.x, bc.y, bc.z);
        bMesh.rotation.set(bc.rx || 0, bc.ry || 0, bc.rz || 0);
        grp.add(bMesh);
      }

      // B. Translucent terminated hexagonal crystal spires emerging organically out of basalt fissures
      for (let c = 0; c < cfg.spires.length; c++) {
        const sp = cfg.spires[c];
        const spireGeo = buildNaturalCrystalGeo(sp.baseR, sp.topR, sp.shaftH, sp.tipH, sp.sides || 6, sp.seed);
        const holder = new THREE.Group();
        const solidMesh = new THREE.Mesh(spireGeo, this.crystalQuartzMat);
        holder.add(solidMesh);

        // Luminous inner refractive shell on hero/featured spires + fine mineral facet edges
        if (sp.luminous) {
          const glowShell = new THREE.Mesh(spireGeo, this.crystalPrismGlowMat);
          glowShell.scale.set(1.03, 1.015, 1.03);
          holder.add(glowShell);
        }
        if (sp.edges) {
          const edgeLines = new THREE.LineSegments(new THREE.EdgesGeometry(spireGeo, 24), this.crystalEdgeMat);
          holder.add(edgeLines);
        }

        holder.position.set(sp.x, sp.y, sp.z);
        holder.rotation.set(sp.rx, sp.ry, sp.rz);
        grp.add(holder);

        this.crystalGrowers.push({
          mesh: holder,
          growAmp: sp.growAmp || 0.14,
          growFreq: sp.growFreq || 0.22,
          phase: sp.seed * 1.7,
        });
      }

      return grp;
    };

    // Hero Cluster: Tall fractured basalt obelisk heart crowned with 15 natural quartz spires & fine needles
    this.crystalHero = buildCluster({
      basaltCols: [
        { r: 0.62, h: 3.10, x:  0.00, y: -0.65, z:  0.00, tx:  0.22, tz: -0.15, rx:  0.04, rz: -0.05, seed: 1.1 },
        { r: 0.48, h: 2.35, x: -0.68, y: -0.95, z:  0.34, tx: -0.25, tz:  0.18, rx:  0.10, rz:  0.16, seed: 2.4 },
        { r: 0.50, h: 2.15, x:  0.66, y: -1.05, z: -0.28, tx:  0.18, tz:  0.24, rx: -0.08, rz: -0.18, seed: 3.7 },
        { r: 0.36, h: 1.65, x:  0.18, y: -1.18, z:  0.62, tx: -0.14, tz: -0.22, rx:  0.18, rz:  0.06, seed: 4.9 },
        { r: 0.34, h: 1.50, x: -0.24, y: -1.25, z: -0.58, tx:  0.20, tz: -0.18, rx: -0.16, rz:  0.12, seed: 6.2 },
      ],
      spires: [
        // Dominant cathedral obelisk spires
        { baseR: 0.36, topR: 0.27, shaftH: 2.35, tipH: 0.78, x:  0.05, y:  0.32, z:  0.04, rx:  0.06, ry: 0.2, rz: -0.08, luminous: true,  edges: true,  growAmp: 0.08, growFreq: 0.16, seed: 1.3 },
        { baseR: 0.28, topR: 0.20, shaftH: 1.90, tipH: 0.62, x: -0.46, y:  0.05, z:  0.28, rx:  0.18, ry: 1.1, rz:  0.36, luminous: true,  edges: true,  growAmp: 0.13, growFreq: 0.21, seed: 2.6 },
        { baseR: 0.26, topR: 0.19, shaftH: 1.78, tipH: 0.58, x:  0.52, y: -0.05, z: -0.18, rx: -0.14, ry: 2.3, rz: -0.44, luminous: true,  edges: true,  growAmp: 0.14, growFreq: 0.19, seed: 3.9 },
        // Mid-tier angled side prisms emerging from basalt joints
        { baseR: 0.22, topR: 0.15, shaftH: 1.38, tipH: 0.46, x:  0.24, y: -0.22, z:  0.48, rx:  0.56, ry: 0.8, rz: -0.22, luminous: true,  edges: false, growAmp: 0.18, growFreq: 0.24, seed: 5.1 },
        { baseR: 0.20, topR: 0.14, shaftH: 1.32, tipH: 0.42, x: -0.34, y: -0.28, z: -0.46, rx: -0.52, ry: 1.9, rz:  0.28, luminous: false, edges: true,  growAmp: 0.17, growFreq: 0.26, seed: 6.4 },
        { baseR: 0.19, topR: 0.12, shaftH: 1.24, tipH: 0.40, x: -0.78, y: -0.45, z:  0.08, rx:  0.12, ry: 0.4, rz:  0.76, luminous: true,  edges: false, growAmp: 0.20, growFreq: 0.23, seed: 7.7 },
        { baseR: 0.18, topR: 0.12, shaftH: 1.18, tipH: 0.38, x:  0.76, y: -0.42, z:  0.14, rx:  0.16, ry: 2.7, rz: -0.78, luminous: false, edges: true,  growAmp: 0.21, growFreq: 0.25, seed: 8.9 },
        // Slender budding mineral needles & lower counter-spires (organic crystallization feel)
        { baseR: 0.13, topR: 0.08, shaftH: 0.98, tipH: 0.34, x: -0.18, y:  0.12, z:  0.42, rx:  0.42, ry: 1.5, rz:  0.22, luminous: true,  edges: false, growAmp: 0.26, growFreq: 0.29, seed: 10.2 },
        { baseR: 0.12, topR: 0.07, shaftH: 0.92, tipH: 0.30, x:  0.38, y:  0.08, z:  0.32, rx:  0.34, ry: 2.1, rz: -0.52, luminous: true,  edges: false, growAmp: 0.28, growFreq: 0.31, seed: 11.5 },
        { baseR: 0.11, topR: 0.06, shaftH: 0.86, tipH: 0.28, x: -0.58, y: -0.18, z: -0.24, rx: -0.36, ry: 0.9, rz:  0.64, luminous: false, edges: false, growAmp: 0.26, growFreq: 0.27, seed: 12.8 },
        { baseR: 0.10, topR: 0.06, shaftH: 0.82, tipH: 0.26, x:  0.12, y:  0.16, z: -0.44, rx: -0.46, ry: 3.0, rz: -0.14, luminous: true,  edges: false, growAmp: 0.25, growFreq: 0.30, seed: 14.1 },
        { baseR: 0.14, topR: 0.09, shaftH: 0.96, tipH: 0.32, x:  0.62, y: -0.72, z: -0.38, rx: -0.68, ry: 1.4, rz: -0.92, luminous: false, edges: false, growAmp: 0.22, growFreq: 0.22, seed: 15.4 },
        { baseR: 0.13, topR: 0.08, shaftH: 0.90, tipH: 0.30, x: -0.54, y: -0.82, z:  0.42, rx:  0.64, ry: 2.5, rz:  0.96, luminous: true,  edges: false, growAmp: 0.24, growFreq: 0.28, seed: 16.7 },
        // Downward-pointing keel crystals anchoring the floating mineral shard
        { baseR: 0.19, topR: 0.11, shaftH: 1.05, tipH: 0.36, x: -0.12, y: -1.35, z:  0.10, rx:  2.92, ry: 0.6, rz:  0.24, luminous: true,  edges: false, growAmp: 0.16, growFreq: 0.20, seed: 18.0 },
        { baseR: 0.14, topR: 0.08, shaftH: 0.82, tipH: 0.28, x:  0.34, y: -1.42, z: -0.16, rx:  2.78, ry: 1.8, rz: -0.38, luminous: false, edges: false, growAmp: 0.19, growFreq: 0.25, seed: 19.3 },
      ],
    });
    this.crystalHero.scale.setScalar(1.52);

    // Distant Counter-Balancing Companion Crystal-Basalt Cluster (larger presence in opposite quadrant)
    this.crystalEcho = buildCluster({
      basaltCols: [
        { r: 0.52, h: 2.20, x:  0.00, y: -0.55, z:  0.00, tx: -0.20, tz:  0.18, rx: -0.06, rz:  0.08, seed: 21.4 },
        { r: 0.38, h: 1.60, x:  0.54, y: -0.82, z:  0.22, tx:  0.24, tz: -0.16, rx:  0.12, rz: -0.18, seed: 22.8 },
        { r: 0.34, h: 1.45, x: -0.46, y: -0.86, z: -0.24, tx: -0.18, tz: -0.20, rx: -0.14, rz:  0.22, seed: 24.1 },
      ],
      spires: [
        { baseR: 0.28, topR: 0.20, shaftH: 1.80, tipH: 0.58, x:  0.02, y:  0.20, z:  0.04, rx: -0.08, ry: 0.9, rz:  0.12, luminous: true,  edges: true,  growAmp: 0.12, growFreq: 0.18, seed: 25.5 },
        { baseR: 0.20, topR: 0.14, shaftH: 1.32, tipH: 0.44, x:  0.42, y: -0.05, z:  0.22, rx:  0.24, ry: 1.8, rz: -0.48, luminous: true,  edges: false, growAmp: 0.18, growFreq: 0.23, seed: 26.8 },
        { baseR: 0.18, topR: 0.12, shaftH: 1.20, tipH: 0.38, x: -0.40, y: -0.12, z: -0.16, rx: -0.22, ry: 0.4, rz:  0.54, luminous: false, edges: true,  growAmp: 0.20, growFreq: 0.26, seed: 28.1 },
        { baseR: 0.12, topR: 0.07, shaftH: 0.88, tipH: 0.28, x:  0.14, y:  0.02, z: -0.34, rx: -0.48, ry: 2.2, rz: -0.22, luminous: true,  edges: false, growAmp: 0.26, growFreq: 0.29, seed: 29.4 },
        { baseR: 0.15, topR: 0.09, shaftH: 0.86, tipH: 0.30, x: -0.08, y: -1.10, z:  0.08, rx:  2.88, ry: 1.1, rz:  0.28, luminous: true,  edges: false, growAmp: 0.17, growFreq: 0.21, seed: 30.7 },
      ],
    });
    this.crystalEcho.scale.setScalar(1.06);

    // 8 Large Floating Crystal Clusters & Double-Terminated Prisms drifting outward across the whole canvas while spinning in varied directions
    const prismGeo = buildNaturalCrystalGeo(0.24, 0.17, 1.05, 0.48, 6, 33.3);
    const prismEdgesGeo = new THREE.EdgesGeometry(prismGeo, 20);
    const miniSpireGeo = buildNaturalCrystalGeo(0.18, 0.12, 0.88, 0.38, 6, 41.7);
    const miniSpireEdgesGeo = new THREE.EdgesGeometry(miniSpireGeo, 20);

    for (let i = 0; i < 8; i++) {
      const sh = new THREE.Group();
      const isCluster = i % 2 === 0;

      if (isCluster) {
        // Multi-spire star-burst crystal cluster (4 angled luminous hexagonal crystals fused at a central crystal nucleus)
        const clusterSpires = [
          { rx:  0.12, ry: 0.0, rz:  0.18, sc: 1.15 },
          { rx:  0.72, ry: 1.2, rz: -0.58, sc: 0.88 },
          { rx: -0.68, ry: 2.4, rz:  0.64, sc: 0.84 },
          { rx:  2.65, ry: 0.8, rz: -0.35, sc: 0.78 },
        ];
        for (let k = 0; k < clusterSpires.length; k++) {
          const sp = clusterSpires[k];
          const branch = new THREE.Group();
          const mesh = new THREE.Mesh(miniSpireGeo, this.crystalQuartzMat);
          const glow = new THREE.Mesh(miniSpireGeo, this.crystalPrismGlowMat);
          glow.scale.set(1.05, 1.02, 1.05);
          const edges = new THREE.LineSegments(miniSpireEdgesGeo, this.crystalEdgeMat);
          branch.add(mesh, glow, edges);
          branch.position.y = -0.18;
          branch.rotation.set(sp.rx, sp.ry, sp.rz);
          branch.scale.setScalar(sp.sc);
          sh.add(branch);
        }
      } else {
        // Large double-terminated prismatic quartz crystal with crisp glowing facet edges
        const topHalf = new THREE.Mesh(prismGeo, this.crystalQuartzMat);
        const botHalf = new THREE.Mesh(prismGeo, this.crystalQuartzMat);
        botHalf.rotation.x = Math.PI;
        botHalf.scale.set(0.98, 0.68, 0.98);
        const glowTop = new THREE.Mesh(prismGeo, this.crystalPrismGlowMat);
        glowTop.scale.set(1.05, 1.02, 1.05);
        const edgeTop = new THREE.LineSegments(prismEdgesGeo, this.crystalEdgeMat);
        sh.add(topHalf, botHalf, glowTop, edgeTop);
      }

      const dirAng = (i / 8) * Math.PI * 2.0 + 0.32;
      const reachX = (6.8 + (i % 3) * 1.9) * Math.cos(dirAng);
      const reachY = (3.4 + (i % 2) * 1.3) * Math.sin(dirAng);
      const reachZ = -2.8 + (i % 4) * 1.85;
      const baseScale = isCluster ? (1.15 + (i % 3) * 0.22) : (1.25 + (i % 3) * 0.20);
      sh.scale.setScalar(baseScale);

      sh.userData = {
        age: i / 8,
        speed: 0.017 + (i % 3) * 0.0045,
        dirX: reachX,
        dirY: reachY,
        dirZ: reachZ,
        baseScale,
        phase: i * 1.37 + 0.5,
        spinX: (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 3) * 0.055),
        spinY: (i % 3 === 0 ? -1 : 1) * (0.19 + (i % 4) * 0.045),
        spinZ: (i % 2 === 1 ? 1 : -1) * (0.11 + (i % 2) * 0.05),
      };
      this.crystalGroup.add(sh);
      this.crystalSplinters.push(sh);
    }

    this.crystalGroup.add(this.crystalHero, this.crystalEcho);
    this.crystalGroup.visible = false;
    this.scene.add(this.crystalGroup);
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

  // 3D WORLD 20: Nautilus Shell Spiral (translucent chambered logarithmic Fibonacci spiral shell + inner septa & siphon)
  _initNautilusSpiral() {
    this.nautilusGroup = new THREE.Group();

    // True 3D logarithmic spiral shell: r(theta) = a * exp(b * theta)
    const a = 0.065;
    const b = 0.195;
    const uSegs = 88;
    const vSegs = 22;
    const maxTheta = Math.PI * 5.65;

    const vertices = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const theta = u * maxTheta;
      const rCenter = a * Math.exp(b * theta);
      const tubeR = rCenter * 0.56;
      const cx = Math.cos(theta) * rCenter;
      const cy = Math.sin(theta) * rCenter;
      const radialX = Math.cos(theta);
      const radialY = Math.sin(theta);

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        const phi = v * Math.PI * 2;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);
        // Slightly compressed lateral profile like an authentic chambered nautilus
        const px = cx + radialX * (cosP * tubeR);
        const py = cy + radialY * (cosP * tubeR);
        const pz = sinP * tubeR * 0.72;
        vertices.push(px, py, pz);

        const nx = radialX * cosP;
        const ny = radialY * cosP;
        const nz = sinP * 1.15;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        normals.push(nx / nLen, ny / nLen, nz / nLen);
        uvs.push(u, v);
      }
    }

    const rowLen = vSegs + 1;
    for (let i = 0; i < uSegs; i++) {
      for (let j = 0; j < vSegs; j++) {
        const aIdx = i * rowLen + j;
        const bIdx = (i + 1) * rowLen + j;
        const cIdx = (i + 1) * rowLen + (j + 1);
        const dIdx = i * rowLen + (j + 1);
        indices.push(aIdx, bIdx, dIdx, bIdx, cIdx, dIdx);
      }
    }

    const shellGeo = new THREE.BufferGeometry();
    shellGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    shellGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    shellGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    shellGeo.setIndex(indices);

    this.nautilusShellMat = new THREE.ShaderMaterial({
      vertexShader: ICE_CRYSTAL_VERTEX_SHADER,
      fragmentShader: ICE_CRYSTAL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#fde68a') },
        uColorB: { value: new THREE.Color('#7dd3fc') },
        uOpacity: { value: 0.0 },
      },
    });

    this.nautilusSeptaMat = new THREE.LineBasicMaterial({
      color: 0xfef3c7,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Build 18 internal chamber septa rings + glowing central siphuncle spiral filament
    const septaPositions = [];
    const chamberCount = 18;
    for (let c = 2; c <= chamberCount; c++) {
      const theta = (c / chamberCount) * maxTheta * 0.94;
      const rCenter = a * Math.exp(b * theta);
      const tubeR = rCenter * 0.54;
      const cx = Math.cos(theta) * rCenter;
      const cy = Math.sin(theta) * rCenter;
      const rx = Math.cos(theta);
      const ry = Math.sin(theta);
      const ringSegs = 20;
      for (let s = 0; s < ringSegs; s++) {
        const p0 = (s / ringSegs) * Math.PI * 2;
        const p1 = ((s + 1) / ringSegs) * Math.PI * 2;
        septaPositions.push(
          cx + rx * Math.cos(p0) * tubeR, cy + ry * Math.cos(p0) * tubeR, Math.sin(p0) * tubeR * 0.70,
          cx + rx * Math.cos(p1) * tubeR, cy + ry * Math.cos(p1) * tubeR, Math.sin(p1) * tubeR * 0.70
        );
      }
    }
    const septaGeo = new THREE.BufferGeometry();
    septaGeo.setAttribute('position', new THREE.Float32BufferAttribute(septaPositions, 3));

    const siphonPts = [];
    for (let i = 0; i <= 64; i++) {
      const theta = (i / 64) * maxTheta * 0.96;
      const rCenter = a * Math.exp(b * theta);
      siphonPts.push(new THREE.Vector3(Math.cos(theta) * rCenter, Math.sin(theta) * rCenter, 0));
    }
    const siphonGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(siphonPts), 72, 0.022, 6, false);
    this.nautilusSiphonMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.nautilusHero = new THREE.Group();
    const heroShell = new THREE.Mesh(shellGeo, this.nautilusShellMat);
    const heroSepta = new THREE.LineSegments(septaGeo, this.nautilusSeptaMat);
    const heroSiphon = new THREE.Mesh(siphonGeo, this.nautilusSiphonMat);
    this.nautilusHero.add(heroShell, heroSepta, heroSiphon);
    this.nautilusHero.scale.setScalar(1.12);

    // Smaller distant harmonic echo shell
    this.nautilusEcho = new THREE.Group();
    const echoShell = new THREE.Mesh(shellGeo, this.nautilusShellMat);
    const echoSepta = new THREE.LineSegments(septaGeo, this.nautilusSeptaMat);
    this.nautilusEcho.add(echoShell, echoSepta);
    this.nautilusEcho.scale.setScalar(0.52);

    this.nautilusGroup.add(this.nautilusHero, this.nautilusEcho);
    this.nautilusGroup.visible = false;
    this.scene.add(this.nautilusGroup);
  }

  // 3D WORLD 17: Fluffy Dandelion Seed Stage Clock (luminous Fibonacci puffball orb + drifting feathery pappus seeds)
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
    this.seashellDrifters = [];

    // 1. Procedural outer ribbed & concentrically-lined shell albedo + matching linear bump map
    const sCanvas = document.createElement('canvas');
    sCanvas.width = 512;
    sCanvas.height = 512;
    const sCtx = sCanvas.getContext('2d');

    const bCanvas = document.createElement('canvas');
    bCanvas.width = 512;
    bCanvas.height = 512;
    const bCtx = bCanvas.getContext('2d');

    // Warm ivory-to-blush coastal base gradient from hinge (v=0 -> top) to scalloped lip (v=1 -> bottom)
    const baseGrad = sCtx.createLinearGradient(0, 0, 0, 512);
    baseGrad.addColorStop(0.0, '#fbf5eb');
    baseGrad.addColorStop(0.32, '#f2dfcf');
    baseGrad.addColorStop(0.68, '#e3c4b2');
    baseGrad.addColorStop(1.0, '#d8b4a6');
    sCtx.fillStyle = baseGrad;
    sCtx.fillRect(0, 0, 512, 512);

    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    // Pronounced radial flutes / ribs along U (x-axis)
    const ribCount = 15;
    for (let x = 0; x < 512; x += 2) {
      const u = x / 512;
      const rib = Math.cos(u * ribCount * Math.PI * 2);
      const fineStriation = Math.sin(u * ribCount * 6 * Math.PI * 2) * 0.25;
      const h = rib * 0.72 + fineStriation * 0.28;
      if (h > 0) {
        sCtx.fillStyle = `rgba(255, 252, 245, ${h * 0.24})`;
      } else {
        sCtx.fillStyle = `rgba(112, 82, 72, ${-h * 0.28})`;
      }
      sCtx.fillRect(x, 0, 2, 512);

      const bv = Math.max(0, Math.min(255, Math.floor(128 + h * 68)));
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, 0, 2, 512);
    }

    // Fine organic concentric growth-ring bands along V (y-axis) — gives realistic lined shell texture
    for (let y = 0; y < 512; y += 2) {
      const v = y / 512;
      const band = Math.sin(v * 34 * Math.PI) * 0.55 + Math.sin(v * 92 * Math.PI) * 0.30 + Math.sin(v * 11 * Math.PI) * 0.35;
      const majorRing = Math.pow(Math.max(0, Math.sin(v * 14 * Math.PI + 0.4)), 6.0);

      if (majorRing > 0.35) {
        sCtx.fillStyle = `rgba(128, 86, 74, ${majorRing * 0.36})`;
        sCtx.fillRect(0, y, 512, 3);
      } else if (band > 0.15) {
        sCtx.fillStyle = `rgba(255, 250, 242, ${band * 0.18})`;
        sCtx.fillRect(0, y, 512, 2);
      } else {
        sCtx.fillStyle = `rgba(138, 102, 92, ${-band * 0.16})`;
        sCtx.fillRect(0, y, 512, 2);
      }

      const ringBump = Math.max(0, Math.min(255, Math.floor(128 + band * 42 - majorRing * 48)));
      bCtx.fillStyle = `rgba(${ringBump},${ringBump},${ringBump}, 0.52)`;
      bCtx.fillRect(0, y, 512, 2);
    }

    const shellOuterTex = new THREE.CanvasTexture(sCanvas);
    shellOuterTex.colorSpace = THREE.SRGBColorSpace;
    shellOuterTex.wrapS = THREE.RepeatWrapping;
    shellOuterTex.wrapT = THREE.ClampToEdgeWrapping;
    shellOuterTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    shellOuterTex.needsUpdate = true;
    this._ownedTextures.push(shellOuterTex);

    const shellBumpTex = new THREE.CanvasTexture(bCanvas);
    shellBumpTex.wrapS = THREE.RepeatWrapping;
    shellBumpTex.wrapT = THREE.ClampToEdgeWrapping;
    shellBumpTex.needsUpdate = true;
    this._ownedTextures.push(shellBumpTex);

    // 2. Procedural silky iridescent mother-of-pearl nacre interior texture
    const nCanvas = document.createElement('canvas');
    nCanvas.width = 256;
    nCanvas.height = 256;
    const nCtx = nCanvas.getContext('2d');
    const nGrad = nCtx.createLinearGradient(0, 0, 256, 256);
    nGrad.addColorStop(0.0, '#fff7ed');
    nGrad.addColorStop(0.28, '#fce7f3');
    nGrad.addColorStop(0.56, '#e0f2fe');
    nGrad.addColorStop(0.82, '#fef3c7');
    nGrad.addColorStop(1.0, '#f5d0fe');
    nCtx.fillStyle = nGrad;
    nCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      const shimmer = 0.08 + 0.08 * Math.sin(y * 0.16);
      nCtx.fillStyle = `rgba(255,255,255,${shimmer})`;
      nCtx.fillRect(0, y, 256, 2);
    }
    const shellNacreTex = new THREE.CanvasTexture(nCanvas);
    shellNacreTex.colorSpace = THREE.SRGBColorSpace;
    shellNacreTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    shellNacreTex.needsUpdate = true;
    this._ownedTextures.push(shellNacreTex);

    this.shellOuterMat = new THREE.MeshStandardMaterial({
      map: shellOuterTex,
      bumpMap: shellBumpTex,
      bumpScale: 0.065,
      color: 0xf8ece0,
      emissive: 0x3b2f3c,
      emissiveIntensity: 0.24,
      roughness: 0.44,
      metalness: 0.10,
      side: THREE.FrontSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.shellInnerMat = new THREE.MeshStandardMaterial({
      map: shellNacreTex,
      color: 0xfff7f0,
      emissive: 0xfbcfe8,
      emissiveIntensity: 0.34,
      roughness: 0.16,
      metalness: 0.34,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.shellSpiralMat = new THREE.MeshStandardMaterial({
      map: shellOuterTex,
      bumpMap: shellBumpTex,
      bumpScale: 0.075,
      color: 0xf4e4d6,
      emissive: 0x3b3248,
      emissiveIntensity: 0.26,
      roughness: 0.38,
      metalness: 0.14,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.shellPearlMat = new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.65,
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

    const scallopGeo = buildScallopValveGeo();
    const clamGeo = buildClamValveGeo();
    const conchGeo = buildSpiralConchGeo();
    const pearlGeo = new THREE.SphereGeometry(0.115, 14, 12);

    // Helper: Assemble a hinged bivalve (upper + lower valve pivoting cleanly around hinge X-axis + inner pearl)
    const createBivalve = (valveGeo, hasPearl) => {
      const root = new THREE.Group();

      const topHinge = new THREE.Group();
      const topOuter = new THREE.Mesh(valveGeo, this.shellOuterMat);
      const topInner = new THREE.Mesh(valveGeo, this.shellInnerMat);
      topHinge.add(topOuter, topInner);

      const botHinge = new THREE.Group();
      const botWrap = new THREE.Group();
      botWrap.rotation.y = Math.PI; // Flips convex outside to -Z and concave nacre inside to +Z while preserving +Y fan
      const botOuter = new THREE.Mesh(valveGeo, this.shellOuterMat);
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

    const createConch = () => {
      const root = new THREE.Group();
      const mesh = new THREE.Mesh(conchGeo, this.shellSpiralMat);
      root.add(mesh);
      return { root, topHinge: null, botHinge: null };
    };

    // 3 Large Sculpted Hero Seashells (less is more: larger scale & generous spacing to showcase ribs, nacre & inner pearl)
    const heroSpecs = [
      { kind: 'scallop', scale: 1.92, ox: -3.40, oy:  1.25, oz:  0.85, phase: 0.0, spinX: 0.08, spinY:  0.17, spinZ:  0.05, breatheFreq: 0.34, maxOpen: 0.68 },
      { kind: 'clam',    scale: 1.74, ox:  2.35, oy: -1.45, oz: -0.95, phase: 2.2, spinX: 0.10, spinY: -0.14, spinZ:  0.07, breatheFreq: 0.28, maxOpen: 0.62 },
      { kind: 'conch',   scale: 1.84, ox: -0.45, oy: -1.85, oz: -2.10, phase: 4.1, spinX: 0.07, spinY:  0.19, spinZ: -0.09, breatheFreq: 0.0,  maxOpen: 0.0  },
    ];
    for (let i = 0; i < heroSpecs.length; i++) {
      const sp = heroSpecs[i];
      const built = sp.kind === 'scallop'
        ? createBivalve(scallopGeo, true)
        : sp.kind === 'clam'
          ? createBivalve(clamGeo, true)
          : createConch();
      built.root.scale.setScalar(sp.scale);
      this.seashellGroup.add(built.root);
      this.seashellHeroes.push({ ...built, ...sp });
    }

    // 2 Large Companion Shells drifting serenely outward on opposite diagonals (5 shells total for uncrowded, detailed viewing)
    const driftKinds = ['scallop', 'conch'];
    for (let i = 0; i < driftKinds.length; i++) {
      const kind = driftKinds[i];
      const built = kind === 'scallop'
        ? createBivalve(scallopGeo, true)
        : createConch();
      const dirAng = i === 0 ? 0.55 : (Math.PI + 0.55);
      this.seashellGroup.add(built.root);
      this.seashellDrifters.push({
        ...built,
        kind,
        age: i * 0.5,
        speed: 0.016 + i * 0.004,
        dirX: Math.cos(dirAng) * 7.6,
        dirY: Math.sin(dirAng) * 3.5,
        dirZ: i === 0 ? -1.8 : 1.4,
        baseScale: 1.32 + i * 0.12,
        spinX: (i === 0 ? 1 : -1) * 0.12,
        spinY: (i === 0 ? -1 : 1) * 0.18,
        spinZ: (i === 0 ? 1 : -1) * 0.08,
        breatheFreq: 0.30,
        maxOpen: 0.58,
        phase: i * 2.6 + 0.7,
      });
    }

    this.seashellGroup.visible = false;
    this.scene.add(this.seashellGroup);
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

    // Prefer the active Layer 3 Subject noun unless Open Vista is shining solo
    const noun = world3dMeta.id === 5 ? shaderMeta.noun : world3dMeta.noun;
    const subtitle = `${pal.mood} ${noun}`;
    const key = `${modeName}|${subtitle}`;

    if (force || key !== this.lastTitleKey) {
      this.lastTitleKey = key;
      this.onTitleChange({ modeName, subtitle, paletteName: pal.name });
    }
  }

  getCurrentTitle() {
    const pal = PALETTES[this.paletteClock.current];
    const modeName = MODE_NAMES[this.modeNameIdx % MODE_NAMES.length];
    const world3dMeta = THREE_WORLDS[this.subjectClock.current.world3d];
    const shaderMeta = SHADER_WORLDS[this.canvasClock.current.shader];
    const noun = world3dMeta.id === 5 ? shaderMeta.noun : world3dMeta.noun;
    return { modeName, subtitle: `${pal.mood} ${noun}` };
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
      LAYER_CLOCK_SPEC.canvas,
      (cur) => this._makeCanvasState(this.canvasDeck.next((id) => id === cur.shader))
    )) {
      titleDirty = true;
    }

    this._advanceAsyncClock(
      this.atmosClock,
      layerDt,
      LAYER_CLOCK_SPEC.atmos,
      (cur) => this.atmosDeck.next((a) => a === cur)
    );

    if (this._advanceAsyncClock(
      this.subjectClock,
      layerDt,
      LAYER_CLOCK_SPEC.subject,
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
      LAYER_CLOCK_SPEC.palette,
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
    const wLanterns = this.atmosWeights.lanterns;
    const wComets = this.atmosWeights.comets;
    const wMist = this.atmosWeights.mist;
    const wPollen = this.atmosWeights.pollen;
    const wGlyphDust = this.atmosWeights.glyphDust;
    const wGoldLeaf = this.atmosWeights.goldLeaf;

    // 2. Update Layer 1 GLSL Canvas Backdrop Uniforms (Clock 1 + 3 Asynchronous Off-Center Breathing Focals)
    const aspectX = THREE.MathUtils.clamp(
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.65,
      2.2
    );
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

    // 3. Gentle meditative camera float
    const t = this.elapsed;
    this.camera.position.x = Math.sin(t * 0.052) * 0.95;
    this.camera.position.y = Math.cos(t * 0.041) * 0.65;
    this.camera.position.z = 11.8 + Math.sin(t * 0.029) * 0.9;
    this.camera.lookAt(-1.1, 0, -4.0);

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

    // 4G. ATMOS: Floating Paper Sky Lanterns
    this.lanternGroup.visible = wLanterns > 0.015;
    if (this.lanternGroup.visible) {
      this.lanternMat.uniforms.uTime.value = t;
      this.lanternMat.uniforms.uOpacity.value = wLanterns * 0.78;
      this.lanternMat.uniforms.uColorWarm.value.copy(this._lanternWarm).lerp(this._curKey, 0.25);
      this.lanternMat.uniforms.uColorRim.value.copy(this._warmEmberB).lerp(this._curAccent, 0.35);

      for (let i = 0; i < this.lanternData.length; i++) {
        const ln = this.lanternData[i];
        ln.y += safeDt * ln.riseSpeed;
        if (ln.y > 11.2) {
          ln.y = -11.2 - Math.random() * 1.5;
          ln.x = (Math.random() - 0.5) * 26 - 1.2;
        }
        const driftX = Math.sin(t * ln.swayFreq + ln.phase) * ln.swayAmp;
        const driftZ = Math.cos(t * ln.swayFreq * 0.8 + ln.phase) * ln.swayAmp * 0.55;
        this._dummy.position.set(ln.x + driftX, ln.y, ln.z + driftZ);
        this._dummy.rotation.set(
          Math.sin(t * 0.45 + ln.phase) * 0.08,
          t * 0.16 + ln.phase,
          Math.cos(t * 0.4 + ln.phase) * 0.07
        );
        this._dummy.scale.setScalar(ln.scale);
        this._dummy.updateMatrix();
        this.lanternMesh.setMatrixAt(i, this._dummy.matrix);
      }
      this.lanternMesh.instanceMatrix.needsUpdate = true;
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

    // 5. Compute strict zero-overlap Layer 3 Subject weights & off-center slow-glide paths (Clock 3, 0..18; world 5 = Open Vista)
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

    const stageScaleX = THREE.MathUtils.clamp(aspectX / 1.65, 0.38, 1.18);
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
      this.tunnelOuterMat.uniforms.uOpacity.value = wTunnel * 0.26;
      this.tunnelOuterMat.uniforms.uColorA.value.copy(this._curKey);
      this.tunnelOuterMat.uniforms.uColorB.value.copy(this._curRim);

      this.tunnelInnerMat.uniforms.uOpacity.value = wTunnel * 0.20;
      this.tunnelInnerMat.uniforms.uColorA.value.copy(this._curAccent);
      this.tunnelInnerMat.uniforms.uColorB.value.copy(this._curKey);

      this.tunnelLineMat.uniforms.uOpacity.value = wTunnel * 0.13;
      this.tunnelLineMat.uniforms.uColor.value.copy(this._curRim);

      const farCenterX = anch.x * 1.15 + Math.sin(t * 0.037) * 3.2 + Math.cos(t * 0.017) * 1.4;
      const farCenterY = anch.y * 0.95 + Math.cos(t * 0.031) * 2.2 + Math.sin(t * 0.019) * 1.0;
      const nearCenterX = anch.x * 0.78 + Math.sin(t * 0.029 + 1.4) * 1.8;
      const nearCenterY = anch.y * 0.72 + Math.cos(t * 0.023 + 0.9) * 1.3;

      const flowSpeed = 1.45;
      const archCount = this.tunnelArchetypes.length;
      const rollingFamily = Math.floor(t * 0.032) % archCount;

      for (let i = 0; i < this.tunnelRings.length; i++) {
        const ring = this.tunnelRings[i];
        const ud = ring.userData;
        ring.position.z += safeDt * flowSpeed;

        if (ring.position.z > 10.5) {
          ring.position.z -= this.tunnelSpan;
          const nextArchIdx = (rollingFamily + (i % 3)) % archCount;
          const arch = this.tunnelArchetypes[nextArchIdx];
          ud.outerMesh.geometry = arch.outer;
          ud.innerMesh.geometry = arch.inner;
          ud.innerMesh.rotation.z = arch.innerRot;
          ud.latticeMesh.geometry = arch.filigree;
          ud.eccentricPhase += 0.73;
        }

        const zFactor = THREE.MathUtils.clamp((ring.position.z + 55.5) / this.tunnelSpan, 0, 1);
        const curveT = THREE.MathUtils.smoothstep(zFactor, 0.0, 1.0);

        const spineX = THREE.MathUtils.lerp(farCenterX, nearCenterX, curveT) +
          Math.sin(ring.position.z * 0.065 + t * 0.095) * 1.55;
        const spineY = THREE.MathUtils.lerp(farCenterY, nearCenterY, curveT) +
          Math.cos(ring.position.z * 0.058 + t * 0.082) * 1.15;

        const orbX = Math.cos(t * 0.05 + ud.eccentricPhase) * ud.eccentricRadius;
        const orbY = Math.sin(t * 0.044 + ud.eccentricPhase) * ud.eccentricRadius * 0.75;

        ring.position.x = spineX + orbX;
        ring.position.y = spineY + orbY;

        ring.rotation.z = ud.baseRot + t * ud.spinSpeed * ud.spinDir;
        ring.rotation.x = Math.sin(t * 0.07 + ud.eccentricPhase) * ud.tiltAmp;
        ring.rotation.y = Math.cos(t * 0.06 + ud.eccentricPhase) * ud.tiltAmp;

        const breathScale = 0.78 + 0.42 * Math.sin(zFactor * Math.PI);
        ring.scale.setScalar(breathScale);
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

    // World 6: Psychedelic Bioluminescent Mushroom Grove (wide horizontal glide along the lower horizon)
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

      // Gentle forest floor breathing & off-center horizontal glide
      const groveZ = Math.sin(t * 0.048) * 3.8;
      const mushShiftX = (anch.x + 1.8) * 0.65;
      const mushShiftY = anch.y * 0.22;
      for (let i = 0; i < this.mushrooms.length; i++) {
        const sh = this.mushrooms[i];
        const ud = sh.userData;
        sh.position.set(
          ud.basePos.x + mushShiftX + Math.sin(t * 0.09 + ud.phase) * 0.35,
          ud.basePos.y + mushShiftY + Math.sin(t * 0.18 + ud.phase) * 0.25,
          ud.basePos.z + groveZ + Math.cos(t * 0.06 + ud.phase) * 1.4
        );
        sh.rotation.z = Math.sin(t * 0.22 + ud.phase) * 0.07;
        sh.rotation.y = Math.sin(t * 0.12 + ud.phase) * 0.22;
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

    // World 11: Living Star-Map Constellations (slow left-to-right parallax drift opposite to moons, never overlapping)
    this.constellationGroup.visible = wConst > 0.008;
    if (this.constellationGroup.visible) {
      const curShader = this.canvasClock.current.shader;
      const nextShader = this.canvasClock.next.shader;
      const hasBackdropMoon = (
        curShader === 13 || curShader === 16 || curShader === 17 || curShader === 21 ||
        (smoothCanvas > 0.02 && (nextShader === 13 || nextShader === 16 || nextShader === 17 || nextShader === 21))
      );

      // Compute world-space coordinates of any visible right-to-left moon (backdrop moon, 3D eclipse moon, or 3D planet)
      const bgMoonX = (this._backdropMoonNdcX || 0) * 11.2 * stageScaleX - 0.8;
      const bgMoonY = (this._backdropMoonNdcY || 0.45) * 6.2;

      const wrapHalf = 11.4 * stageScaleX;
      const wrapSpan = wrapHalf * 2.0;

      for (let i = 0; i < this.constellationItems.length; i++) {
        const item = this.constellationItems[i];
        // Continuous serene left-to-right drift (opposite direction to right-to-left moon transit)
        const rawX = item.baseX * stageScaleX + t * item.driftSpeed;
        const wrappedX = ((((rawX + wrapHalf) % wrapSpan) + wrapSpan) % wrapSpan) - wrapHalf;

        // Soft fade at far left/right wrap margins so constellations glide smoothly into and out of view
        const edgeDist = wrapHalf - Math.abs(wrappedX);
        const edgeFade = THREE.MathUtils.smoothstep(edgeDist, 0.0, 2.8);

        const baseY = item.baseY + Math.cos(t * 0.032 + item.phase) * 0.35;
        let targetAvoidY = 0;

        // Helper inline avoidance: smoothly part vertically whenever passing a moon's horizontal corridor
        const applyMoonAvoid = (mx, my, minSepY, horizWidth, weight) => {
          if (weight <= 0.01) return;
          const dx = wrappedX - mx;
          const prox = Math.exp(-(dx * dx) / horizWidth) * weight;
          if (prox < 0.01) return;
          const curY = baseY + targetAvoidY;
          const dy = curY - my;
          if (Math.abs(dy) < minSepY) {
            // Prefer passing cleanly beneath an upper-sky moon, or opposite its vertical side
            const dir = my > 0.4 ? -1 : (Math.abs(dy) > 0.35 ? Math.sign(dy) : item.lanePref);
            targetAvoidY += dir * (minSepY - Math.abs(dy)) * prox;
          }
        };

        if (hasBackdropMoon) {
          applyMoonAvoid(bgMoonX, bgMoonY, 5.0, 32.0, 1.0);
        }
        if (wEclipse > 0.02) {
          applyMoonAvoid(this.eclipseGroup.position.x, this.eclipseGroup.position.y, 5.4, 32.0, Math.min(1.0, wEclipse * 1.4));
        }
        if (wPlanet > 0.02) {
          applyMoonAvoid(this.planetGroup.position.x, this.planetGroup.position.y, 5.0, 28.0, Math.min(1.0, wPlanet * 1.4));
        }

        // Smoothly damp vertical parting so constellations glide organically around moons without sudden jumps
        item.curOffsetY = THREE.MathUtils.damp(item.curOffsetY, targetAvoidY, 1.4, safeDt);
        const finalY = THREE.MathUtils.clamp(baseY + item.curOffsetY, -4.4, 4.4);
        const finalZ = item.baseZ + Math.sin(t * 0.028 + item.phase) * 1.1;

        item.group.position.set(wrappedX, finalY, finalZ);
        item.group.rotation.y = Math.sin(t * 0.03 + item.phase) * 0.08;

        const vis = wConst * edgeFade;
        item.lineMat.uniforms.uTime.value = t;
        item.lineMat.uniforms.uOpacity.value = vis * 0.68;
        item.lineMat.uniforms.uColorA.value.copy(this._eclipseGold).lerp(this._curKey, 0.35);
        item.lineMat.uniforms.uColorB.value.copy(this._curRim).lerp(this._whiteColor, 0.35);
        item.starMat.opacity = vis * 0.96;
      }

      this.constellationGroup.position.set(0, 0, 0);
      this.astrolabeMat.opacity = wConst * 0.11;
      this.astrolabeMat.color.copy(this._curRim);
      this.astrolabeRingA.rotation.z = t * 0.022;
      this.astrolabeRingB.rotation.x = 0.62 + t * 0.019;
      this.astrolabeRingB.rotation.y = 0.45 - t * 0.016;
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

    // World 14: Natural Crystal Spires & Basalt Obelisks (larger, luminous clusters floating & spinning outward across the art space)
    const wCrystals = this.worldWeights[14];
    this.crystalGroup.visible = wCrystals > 0.008;
    if (this.crystalGroup.visible) {
      const anch = this._getWorldAnchor(14);
      const solidDepth = wCrystals > 0.48;
      this.crystalBasaltMat.opacity = wCrystals * 0.94;
      this.crystalBasaltMat.depthWrite = solidDepth;
      this.crystalBasaltMat.color.copy(this._stoneGlow).lerp(this._curRim, 0.32);
      this.crystalBasaltMat.emissive.copy(this._curKey).multiplyScalar(0.26);

      this.crystalQuartzMat.opacity = wCrystals * 0.88;
      this.crystalQuartzMat.color.copy(this._iceTint).lerp(this._curRim, 0.38);
      this.crystalQuartzMat.emissive.copy(this._curKey).lerp(this._curAccent, 0.42).multiplyScalar(0.48);

      this.crystalPrismGlowMat.uniforms.uTime.value = t;
      this.crystalPrismGlowMat.uniforms.uOpacity.value = wCrystals * 0.64;
      this.crystalPrismGlowMat.uniforms.uColorA.value.copy(this._iceTint).lerp(this._curRim, 0.42);
      this.crystalPrismGlowMat.uniforms.uColorB.value.copy(this._curAccent).lerp(this._whiteColor, 0.38);

      this.crystalEdgeMat.opacity = wCrystals * 0.48;
      this.crystalEdgeMat.color.copy(this._whiteColor).lerp(this._curRim, 0.35);

      const heroX = anch.x * 0.85 + Math.sin(t * 0.068) * 1.15;
      const heroY = anch.y * 0.78 - 0.05 + Math.cos(t * 0.075) * 0.65;
      const heroZ = -7.4 + Math.sin(t * 0.040) * 1.8;
      this.crystalHero.position.set(heroX, heroY, heroZ);
      this.crystalHero.rotation.set(
        0.16 + Math.sin(t * 0.075) * 0.22,
        t * 0.075,
        -0.08 + Math.cos(t * 0.082) * 0.18
      );

      // Counter-balancing large basalt & crystal echo cluster sweeping opposite quadrant
      this.crystalEcho.position.set(
        (-anch.x * 0.62 - 1.4) * stageScaleX + Math.cos(t * 0.062) * 1.10,
        -anch.y * 0.58 + 0.55 + Math.sin(t * 0.074) * 0.75,
        -11.4 + Math.cos(t * 0.036) * 2.0
      );
      this.crystalEcho.rotation.set(
        -0.18 + Math.cos(t * 0.068) * 0.24,
        -t * 0.065 + 1.8,
        0.16 + Math.sin(t * 0.078) * 0.20
      );

      // Slow organic crystallization breathing: individual mineral spires elongate & settle in staggered waves
      for (let i = 0; i < this.crystalGrowers.length; i++) {
        const g = this.crystalGrowers[i];
        const pulse = 1.0 + Math.sin(t * g.growFreq + g.phase) * g.growAmp;
        g.mesh.scale.set(1.0 + (pulse - 1.0) * 0.25, pulse, 1.0 + (pulse - 1.0) * 0.25);
      }

      // 8 Large floating crystal clusters & double-terminated prisms drifting outward in varied directions while spinning freely
      for (let i = 0; i < this.crystalSplinters.length; i++) {
        const sh = this.crystalSplinters[i];
        const ud = sh.userData;
        ud.age = (ud.age + safeDt * ud.speed) % 1.0;
        const pAge = ud.age;
        const easeOut = 1.0 - Math.pow(1.0 - pAge, 1.38);
        const lifeScale = THREE.MathUtils.smoothstep(pAge, 0.0, 0.14)
          * (1.0 - THREE.MathUtils.smoothstep(pAge, 0.80, 1.0));

        const swirlX = Math.sin(t * 0.18 + ud.phase) * 0.85 * pAge;
        const swirlY = Math.cos(t * 0.16 + ud.phase) * 0.65 * pAge;
        const swirlZ = Math.sin(t * 0.14 + ud.phase) * 0.75 * pAge;

        const radialFrac = 0.28 + 0.72 * easeOut;
        sh.position.set(
          heroX * 0.45 + ud.dirX * radialFrac * stageScaleX + swirlX,
          heroY * 0.45 + ud.dirY * radialFrac + swirlY,
          heroZ - 0.6 + ud.dirZ * radialFrac + swirlZ
        );
        sh.rotation.set(
          t * ud.spinX + ud.phase,
          t * ud.spinY + ud.phase * 0.7,
          t * ud.spinZ + ud.phase * 0.4
        );
        sh.scale.setScalar(Math.max(0.0001, ud.baseScale * lifeScale));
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

    // World 16: Nautilus Shell Spiral (off-center hero glide + counter-balanced distant echo)
    const wNautilus = this.worldWeights[16];
    this.nautilusGroup.visible = wNautilus > 0.008;
    if (this.nautilusGroup.visible) {
      const anch = this._getWorldAnchor(16);
      this.nautilusShellMat.uniforms.uTime.value = t;
      this.nautilusShellMat.uniforms.uOpacity.value = wNautilus * 0.72;
      this.nautilusShellMat.uniforms.uColorA.value.copy(this._eclipseGold).lerp(this._curKey, 0.45);
      this.nautilusShellMat.uniforms.uColorB.value.copy(this._mantaGlow).lerp(this._curRim, 0.45);
      this.nautilusSeptaMat.opacity = wNautilus * 0.46;
      this.nautilusSeptaMat.color.copy(this._eclipseGold).lerp(this._whiteColor, 0.35);
      this.nautilusSiphonMat.opacity = wNautilus * 0.58;
      this.nautilusSiphonMat.color.copy(this._curKey).lerp(this._eclipseGold, 0.5);

      this.nautilusHero.position.set(
        anch.x + Math.sin(t * 0.08) * 0.75,
        anch.y + Math.cos(t * 0.09) * 0.50,
        -8.2 + Math.sin(t * 0.048) * 2.4
      );
      this.nautilusHero.rotation.set(
        Math.sin(t * 0.07) * 0.32,
        Math.cos(t * 0.09) * 0.48,
        t * 0.065
      );

      // Counter-balance distant echo shell in the opposite quadrant
      this.nautilusEcho.position.set(
        (-anch.x * 0.52 - 2.0) * stageScaleX + Math.cos(t * 0.07) * 0.75,
        -anch.y * 0.48 + 0.65 + Math.sin(t * 0.10) * 0.55,
        -13.2 + Math.cos(t * 0.042) * 2.0
      );
      this.nautilusEcho.rotation.set(
        0.35 + Math.cos(t * 0.08) * 0.25,
        -0.45 + Math.sin(t * 0.07) * 0.35,
        -t * 0.055 + 1.1
      );
    }

    // World 17: Fluffy Dandelion Seed Stage Clock (off-center gliding puffball shedding luminous parachute seeds)
    const wDandelion = this.worldWeights[17];
    this.dandelionGroup.visible = wDandelion > 0.008;
    if (this.dandelionGroup.visible) {
      const anch = this._getWorldAnchor(17);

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

    // World 18: Drifting Ribbed Seashells (off-center gliding cluster with outward-floating spinning, flipping & breathing bivalves)
    const wShells = this.worldWeights[18];
    this.seashellGroup.visible = wShells > 0.008;
    if (this.seashellGroup.visible) {
      const anch = this._getWorldAnchor(18);
      const solidDepth = wShells > 0.48;

      this.shellOuterMat.opacity = wShells * 0.90;
      this.shellOuterMat.depthWrite = solidDepth;
      this.shellOuterMat.color.copy(this._whiteColor).lerp(this._eclipseGold, 0.16).lerp(this._curRim, 0.14);
      this.shellOuterMat.emissive.copy(this._curKey).multiplyScalar(0.16);

      this.shellInnerMat.opacity = wShells * 0.92;
      this.shellInnerMat.depthWrite = solidDepth;
      this.shellInnerMat.color.copy(this._whiteColor).lerp(this._curRim, 0.22);
      this.shellInnerMat.emissive.copy(this._curAccent).lerp(this._eclipseGold, 0.45).multiplyScalar(0.28);

      this.shellSpiralMat.opacity = wShells * 0.90;
      this.shellSpiralMat.depthWrite = solidDepth;
      this.shellSpiralMat.color.copy(this._whiteColor).lerp(this._eclipseGold, 0.22).lerp(this._curRim, 0.12);
      this.shellSpiralMat.emissive.copy(this._curKey).multiplyScalar(0.18);

      this.shellPearlMat.opacity = wShells * 0.94;
      this.shellPearlMat.depthWrite = solidDepth;
      this.shellPearlMat.emissive.copy(this._eclipseGold).lerp(this._whiteColor, 0.45);

      const baseX = anch.x * 0.55;
      const baseY = anch.y * 0.50;
      const baseZ = -7.6 + Math.sin(t * 0.040) * 1.4;

      // 3 Large Hero shells spaced wide apart so fluted ribs, iridescent nacre & glowing pearls are clearly visible
      for (let i = 0; i < this.seashellHeroes.length; i++) {
        const h = this.seashellHeroes[i];
        h.root.position.set(
          baseX + h.ox * stageScaleX + Math.sin(t * 0.085 + h.phase) * 0.65,
          baseY + h.oy + Math.cos(t * 0.095 + h.phase) * 0.45,
          baseZ + h.oz + Math.sin(t * 0.065 + h.phase) * 0.70
        );
        h.root.rotation.set(
          t * h.spinX + h.phase,
          t * h.spinY + h.phase * 0.7,
          Math.sin(t * 0.14 + h.phase) * 0.40 + t * h.spinZ * 0.35
        );
        if (h.topHinge && h.botHinge) {
          const openAng = 0.10 + (0.5 + 0.5 * Math.sin(t * h.breatheFreq + h.phase)) * h.maxOpen;
          h.topHinge.rotation.x = openAng * 0.5;
          h.botHinge.rotation.x = -openAng * 0.5;
        }
      }

      // 2 Large Companion shells drifting calmly outward on opposite diagonals
      for (let i = 0; i < this.seashellDrifters.length; i++) {
        const d = this.seashellDrifters[i];
        d.age = (d.age + safeDt * d.speed) % 1.0;
        const pAge = d.age;
        const easeOut = 1.0 - Math.pow(1.0 - pAge, 1.45);
        const lifeScale = THREE.MathUtils.smoothstep(pAge, 0.0, 0.16)
          * (1.0 - THREE.MathUtils.smoothstep(pAge, 0.78, 1.0));

        const swirlX = Math.sin(t * 0.18 + d.phase) * 0.65 * pAge;
        const swirlY = Math.cos(t * 0.16 + d.phase) * 0.50 * pAge;
        const swirlZ = Math.sin(t * 0.14 + d.phase) * 0.55 * pAge;

        const radialFrac = 0.32 + 0.68 * easeOut;
        d.root.position.set(
          baseX + d.dirX * radialFrac * stageScaleX + swirlX,
          baseY + d.dirY * radialFrac + swirlY,
          baseZ - 0.8 + d.dirZ * radialFrac + swirlZ
        );
        d.root.rotation.set(
          t * d.spinX + d.phase,
          t * d.spinY + d.phase * 0.6,
          t * d.spinZ + Math.sin(t * 0.25 + d.phase) * 0.35
        );
        d.root.scale.setScalar(Math.max(0.0001, d.baseScale * lifeScale));

        if (d.topHinge && d.botHinge) {
          // Open gently as they drift outward into open water, breathing smoothly along the way
          const openAng = 0.06 + (0.5 + 0.5 * Math.sin(t * d.breatheFreq + d.phase)) * d.maxOpen * (0.45 + 0.55 * pAge);
          d.topHinge.rotation.x = openAng * 0.5;
          d.botHinge.rotation.x = -openAng * 0.5;
        }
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
    this._update(dt);
    this.renderer.render(this.scene, this.camera);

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
