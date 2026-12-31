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
import {
  BACKDROP_VERTEX_SHADER,
  FALLBACK_LAYER1_FRAGMENT_SHADER,
} from './dreamscape/layer1/common.js';
import { LAYER1_WORLD_LOADERS } from './dreamscape/layer1/index.js';
import { LAYER2_ATMOS_LOADERS } from './dreamscape/layer2/index.js';
import {
  MODE_NAMES,
  PALETTES,
  SHADER_WORLDS,
  ATMOS_TYPES,
  ATMOS_LABELS,
  THREE_WORLDS,
  LAYER_CLOCK_SPEC,
  DEFAULT_LAYER_TIMINGS,
  makeClockSpecFromBase,
  SUBJECT_GALLERY_ZONES,
  SUBJECT_GALLERY_ZONES_CENTERED,
  BG_FOCAL_ZONES,
  ShuffleDeck,
  rollClockDuration,
  RENDER_TIERS,
} from './dreamscape/catalog.js';
import {
  detectSoftwareWebGL,
  createSoftGlowTexture,
  createEarthCartographyTexture,
  buildGlobeWireframeCage,
} from './dreamscape/textures.js';
import {
  PLANET_VERTEX_SHADER,
  PLANET_FRAGMENT_SHADER,
  RING_VERTEX_SHADER,
  RING_FRAGMENT_SHADER,
  FRESNEL_VERTEX_SHADER,
  FRESNEL_FRAGMENT_SHADER,
  MUSHROOM_CAP_VERTEX_SHADER,
  MUSHROOM_CAP_FRAGMENT_SHADER,
  ETHEREAL_POLY_VERTEX_SHADER,
  ETHEREAL_POLY_FRAGMENT_SHADER,
  ETHEREAL_LINE_VERTEX_SHADER,
  ETHEREAL_LINE_FRAGMENT_SHADER,
  FLOW_RIBBON_VERTEX_SHADER,
  FLOW_RIBBON_FRAGMENT_SHADER,
  ICE_CRYSTAL_VERTEX_SHADER,
  ICE_CRYSTAL_FRAGMENT_SHADER,
  SKY_LANTERN_VERTEX_SHADER,
  SKY_LANTERN_FRAGMENT_SHADER,
  WIREFRAME_EARTH_VERTEX_SHADER,
  WIREFRAME_EARTH_FRAGMENT_SHADER,
  ECLIPSE_CORONA_VERTEX_SHADER,
  ECLIPSE_CORONA_FRAGMENT_SHADER,
  MANTA_VERTEX_SHADER,
  MANTA_FRAGMENT_SHADER,
  RAPTOR_VERTEX_SHADER,
  RAPTOR_FRAGMENT_SHADER,
  CONSTELLATION_LINE_VERTEX_SHADER,
  CONSTELLATION_LINE_FRAGMENT_SHADER,
  CONSTELLATION_STAR_VERTEX_SHADER,
  CONSTELLATION_STAR_FRAGMENT_SHADER,
  GLASS_FISH_VERTEX_SHADER,
  GLASS_FISH_FRAGMENT_SHADER,
} from './dreamscape/shaders.js';

export { DEFAULT_LAYER_TIMINGS };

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
      sakura: 0,
      fireflies: 0,
      soapBubbles: 0,
      lensBokeh: 0,
      constellationThreads: 0,
      astrolabeRings: 0,
    };
    this.atmosWeights[this.atmosClock.current] = 1.0;
    this.warpClock = Math.random() * 110;

    this._initRenderer();
    this._initScene();
    this._initBackdrop();

    // Lazy On-Demand Registries (build ONLY the 1 active Layer 2 Atmosphere & 1 active Layer 3 World at boot;
    // upcoming scenes pre-warm quietly in the background before their crossfade so startup is near-instant!)
    this._atmosReady = Object.create(null);
    this._atmosPlugins = new Map();
    this._atmosLoading = new Set();
    this._worldReady = new Array(THREE_WORLDS.length).fill(false);
    this._worldReady[5] = true; // World 5 = Open Vista (no 3D meshes)
    this._prewarmHandle = 0;
    this._prewarmIsIdle = false;

    this._ensureAtmos(this.atmosClock.current, false);
    this._ensureWorld(this.subjectClock.current.world3d, false);
    if (this.canvasClock.current.shader === 26) {
      this._ensurePaintSplatterCanvas();
    } else if (this.canvasClock.current.shader === 27) {
      this._ensureCropCirclesCanvas();
    }

    this._onResize = this._handleResize.bind(this);
    window.addEventListener('resize', this._onResize);

    // Compiles ONLY the active backdrop + 1 active atmosphere + 1 active 3D subject (instead of all 55 scenes!)
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this._emitTitle(true);
  }

  _compileLazyObject(obj) {
    if (!obj || this.isSoftwareGl || this.isDisposed || !this.renderer) return;
    try {
      if (typeof this.renderer.compileAsync === 'function') {
        this.renderer.compileAsync(obj, this.camera, this.scene).catch(() => {});
      } else {
        this.renderer.compile(obj, this.camera, this.scene);
      }
    } catch (_err) {
      // Safe fallback: WebGL will compile on first visible frame
    }
  }

  _ensureAtmos(key, asyncCompile = false) {
    if (!key || this._atmosReady[key] || (this._atmosLoading && this._atmosLoading.has(key))) return;
    const loader = LAYER2_ATMOS_LOADERS[key];
    if (!loader) return;
    this._atmosLoading.add(key);
    loader()
      .then((mod) => {
        if (this.isDisposed) return;
        const plugin = mod && mod.default;
        if (!plugin || typeof plugin.init !== 'function') return;
        const root = plugin.init.call(this);
        if (key === 'pondRipples' && this.pondRippleMat) {
          this.pondRippleMat.uniforms.uResolution.value.set(window.innerWidth, Math.max(window.innerHeight, 1));
        }
        if (root) {
          root.visible = false;
          if (asyncCompile) this._compileLazyObject(root);
        }
        this._atmosReady[key] = true;
        this._atmosPlugins.set(key, {
          key: plugin.key || key,
          threshold: typeof plugin.threshold === 'number' ? plugin.threshold : 0.015,
          root: root || (plugin.rootProp ? this[plugin.rootProp] : null),
          update: plugin.update,
        });
      })
      .catch((err) => {
        console.error(`[Dreamscape] Failed loading Layer 2 atmosphere "${key}":`, err);
      })
      .finally(() => {
        if (this._atmosLoading) this._atmosLoading.delete(key);
      });
  }

  _ensureWorld(id, asyncCompile = false) {
    if (id === 5 || id < 0 || id >= THREE_WORLDS.length || this._worldReady[id]) return;
    this._worldReady[id] = true;
    let root = null;
    switch (id) {
      case 0: this._initSacredTunnel(); root = this.tunnelGroup; break;
      case 1: this._initExoplanet(); root = this.planetGroup; break;
      case 2: this._initBioluminescence(); root = this.biolumGroup; break;
      case 3: this._initSupernovaVortex(); root = this.vortexGroup; break;
      case 4: this._initCelestialOrrery(); root = this.orreryGroup; break;
      case 6: this._initMushroomGrove(); root = this.mushroomGroup; break;
      case 7: this._initWillowVeil(); root = this.willowGroup; break;
      case 8: this._initIcicleSanctuary(); root = this.icicleGroup; break;
      case 9: this._initSpiralGalaxy(); root = this.galaxyGroup; break;
      case 10: this._initLuminousHearts(); root = this.heartsGroup; break;
      case 11: this._initConstellations(); root = this.constellationGroup; break;
      case 12: this._initSolarEclipse(); root = this.eclipseGroup; break;
      case 13: this._initMantaRay(); root = this.mantaGroup; break;
      case 14: this._initMusicalNotes(); root = this.melodyGroup; break;
      case 15: this._initGlassFish(); root = this.fishGroup; break;
      case 16: this._initDandelionClock(); root = this.dandelionGroup; break;
      case 17: this._initSeashells(); root = this.seashellGroup; break;
      case 18: this._initWoodlandAutumn(); root = this.woodlandGroup; break;
      case 19: this._initPlayingCards(); root = this.arcanaGroup; break;
      case 20: this._initSoaringRaptors(); root = this.raptorGroup; break;
      case 21: this._initSkyLanterns(); root = this.skyLanternGroup; break;
      case 22: this._initWireframeEarth(); root = this.wireEarthGroup; break;
      case 23: this._initParlorGames(); root = this.parlorGroup; break;
      case 24: this._initLooseChange(); root = this.looseChangeGroup; break;
      case 25: this._initStarfish(); root = this.starfishGroup; break;
      case 26: this._initMeadowWings(); root = this.meadowWingsGroup; break;
      case 27: this._initSunflowers(); root = this.sunflowersGroup; break;
      case 28: this._initWhales(); root = this.whalesGroup; break;
      case 29: this._initDolphins(); root = this.dolphinsGroup; break;
      case 30: this._initSharks(); root = this.sharksGroup; break;
      case 31: this._initCephalopods(); root = this.cephGroup; break;
      case 32: this._initSkywardAscent(); root = this.skywardGroup; break;
      case 33: this._initSilkArchitect(); root = this.silkGroup; break;
      case 34: this._initFireworks(); root = this.fireworksGroup; break;
      default: return;
    }
    if (root) {
      root.visible = false;
      if (asyncCompile) this._compileLazyObject(root);
    }
  }

  _ensurePaintSplatterCanvas() {
    if (this.splatterState) return;
    this._initPaintSplatterCanvas();
    if (this.backdropUniforms && this.splatterTex) {
      this.backdropUniforms.uSplatterMap.value = this.splatterTex;
    }
  }

  _ensureCropCirclesCanvas() {
    if (this.cropState) return;
    this._initCropCirclesCanvas();
    if (this.backdropUniforms && this.cropTex) {
      this.backdropUniforms.uCropMap.value = this.cropTex;
    }
  }

  _cancelPrewarm() {
    if (!this._prewarmHandle) return;
    if (this._prewarmIsIdle && typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(this._prewarmHandle);
    } else {
      clearTimeout(this._prewarmHandle);
    }
    this._prewarmHandle = 0;
    this._prewarmIsIdle = false;
  }

  _schedulePrewarm(delayMs = 2600) {
    if (this.isDisposed || !this.isRunning || this._prewarmHandle) return;
    const nextLayer1Id = this.canvasClock && this.canvasClock.next ? this.canvasClock.next.shader : -1;
    const needsNextLayer1 = (
      nextLayer1Id >= 0 &&
      this._layer1Materials &&
      !this._layer1Materials.has(nextLayer1Id) &&
      !this._layer1Loading.has(nextLayer1Id)
    );
    const needsNextAtmos = this.atmosClock && this.atmosClock.next && !this._atmosReady[this.atmosClock.next] && !(this._atmosLoading && this._atmosLoading.has(this.atmosClock.next));
    const nextWorldId = this.subjectClock && this.subjectClock.next ? this.subjectClock.next.world3d : 5;
    const needsNextWorld = nextWorldId !== 5 && !this._worldReady[nextWorldId];
    const needsSplatter = nextLayer1Id === 26 && !this.splatterState;
    const needsCrop = nextLayer1Id === 27 && !this.cropState;
    if (!needsNextLayer1 && !needsNextAtmos && !needsNextWorld && !needsSplatter && !needsCrop) return;

    const runStep = () => {
      this._prewarmHandle = 0;
      this._prewarmIsIdle = false;
      if (this.isDisposed || !this.isRunning || document.hidden) return;
      // Warm at most ONE queued scene per idle window so frame pacing stays silky smooth
      const nL1 = this.canvasClock && this.canvasClock.next ? this.canvasClock.next.shader : -1;
      if (nL1 >= 0 && this._layer1Materials && !this._layer1Materials.has(nL1) && !this._layer1Loading.has(nL1)) {
        this._ensureLayer1World(nL1, true);
      } else if (this.atmosClock && this.atmosClock.next && !this._atmosReady[this.atmosClock.next] && !(this._atmosLoading && this._atmosLoading.has(this.atmosClock.next))) {
        this._ensureAtmos(this.atmosClock.next, true);
      } else if (this.subjectClock && this.subjectClock.next && this.subjectClock.next.world3d !== 5 && !this._worldReady[this.subjectClock.next.world3d]) {
        this._ensureWorld(this.subjectClock.next.world3d, true);
      } else if (nL1 === 26 && !this.splatterState) {
        this._ensurePaintSplatterCanvas();
      } else if (nL1 === 27 && !this.cropState) {
        this._ensureCropCirclesCanvas();
      }
      // If another upcoming scene still needs warming, gently schedule the next idle slice
      this._schedulePrewarm(1800);
    };

    // Wait briefly after boot/transition so initial rendering settles at full 60fps before pre-warming next scene
    this._prewarmIsIdle = false;
    this._prewarmHandle = window.setTimeout(() => {
      this._prewarmHandle = 0;
      if (this.isDisposed || !this.isRunning) return;
      if (typeof window.requestIdleCallback === 'function') {
        this._prewarmIsIdle = true;
        this._prewarmHandle = window.requestIdleCallback(runStep, { timeout: 3000 });
      } else {
        runStep();
      }
    }, delayMs);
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
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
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

  _createLayer1Material(fragmentShader) {
    // transparent: false keeps both planes in opaqueObjects (renderOrder -100 & -99) BEFORE all Layer 2/3 3D meshes,
    // while CustomBlending enables hardware SrcAlpha / OneMinusSrcAlpha blending for smooth Slot B organic dissolves!
    return new THREE.ShaderMaterial({
      vertexShader: BACKDROP_VERTEX_SHADER,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      transparent: false,
      blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation,
      blendSrc: THREE.SrcAlphaFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendEquationAlpha: THREE.AddEquation,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.ZeroFactor,
      uniforms: {
        ...this.backdropUniforms,
        uSlotMorph: { value: 0.0 },
      },
    });
  }

  _verifyLayer1FragmentShader(fragmentShader, worldId) {
    try {
      const gl = this.renderer && typeof this.renderer.getContext === 'function'
        ? this.renderer.getContext()
        : null;
      if (!gl || typeof gl.createShader !== 'function') return true;
      const sh = gl.createShader(gl.FRAGMENT_SHADER);
      if (!sh) return true;
      gl.shaderSource(sh, fragmentShader);
      gl.compileShader(sh);
      const ok = Boolean(gl.getShaderParameter(sh, gl.COMPILE_STATUS));
      if (!ok) {
        const log = gl.getShaderInfoLog(sh) || 'unknown compile error';
        console.error(`[Dreamscape] Layer 1 shader #${worldId} failed compile (isolated to fallback):`, log);
      }
      gl.deleteShader(sh);
      return ok;
    } catch (_err) {
      return true;
    }
  }

  _ensureLayer1World(worldId, asyncCompile = false) {
    if (this._layer1Materials && this._layer1Materials.has(worldId)) {
      return this._layer1Materials.get(worldId);
    }
    if (!this._layer1Loading || this._layer1Loading.has(worldId)) {
      return null;
    }
    const loader = LAYER1_WORLD_LOADERS[worldId];
    if (!loader) {
      return this._layer1FallbackMat;
    }
    this._layer1Loading.add(worldId);
    loader()
      .then((mod) => {
        if (this.isDisposed) return;
        const frag = mod && mod.fragmentShader;
        if (frag && this._verifyLayer1FragmentShader(frag, worldId)) {
          const mat = this._createLayer1Material(frag);
          this._layer1Materials.set(worldId, mat);
          if (asyncCompile && this.backdropMesh && !this.isSoftwareGl) {
            // Quietly compile this tiny single-world shader off the critical render path
            const probe = new THREE.Mesh(this.backdropMesh.geometry, mat);
            probe.frustumCulled = false;
            this._compileLazyObject(probe);
          }
        } else {
          this._layer1Materials.set(worldId, this._layer1FallbackMat);
        }
      })
      .catch((err) => {
        console.error(`[Dreamscape] Failed loading Layer 1 world #${worldId}:`, err);
        if (!this.isDisposed && this._layer1Materials) {
          this._layer1Materials.set(worldId, this._layer1FallbackMat);
        }
      })
      .finally(() => {
        if (this._layer1Loading) this._layer1Loading.delete(worldId);
      });
    return null;
  }

  _initBackdrop() {
    // Lightweight 2x2 transparent placeholder until Paint Splatter (26) or Crop Circles (27) is active/pre-warmed
    const placeholderData = new Uint8Array(2 * 2 * 4);
    const placeholderTex = new THREE.DataTexture(placeholderData, 2, 2, THREE.RGBAFormat);
    placeholderTex.needsUpdate = true;
    this._ownedTextures.push(placeholderTex);
    this.splatterTex = placeholderTex;
    this.cropTex = placeholderTex;

    // Shared uniform objects referenced by every modular per-world Layer 1 ShaderMaterial
    this.backdropUniforms = {
      uTime: { value: 0 },
      uBgTime: { value: 0 },
      uColorTime: { value: 0 },
      uMoonPos: { value: new THREE.Vector2(0.45, 0.44) },
      uResolution: { value: new THREE.Vector2(window.innerWidth, Math.max(window.innerHeight, 1)) },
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
      uSplatterMap: { value: this.splatterTex },
      uSplatterWallDark: { value: 0.0 },
      uSplatterAct: { value: 0.0 },
      uCropMap: { value: this.cropTex },
      uCropMood: { value: 0.32 },
      uCropFieldFade: { value: 1.0 },
      uCropOrb0: { value: new THREE.Vector3(0.5, 0.5, 0.0) },
      uCropOrb1: { value: new THREE.Vector3(0.5, 0.5, 0.0) },
      uCropOrb2: { value: new THREE.Vector3(0.5, 0.5, 0.0) },
    };

    this._layer1Materials = new Map();
    this._layer1Loading = new Set();
    this._layer1FallbackMat = this._createLayer1Material(FALLBACK_LAYER1_FRAGMENT_SHADER);

    // Two-plane Layer 1 backdrop: Slot A renders the active world (opaque),
    // Slot B activates ONLY during crossfades to dissolve the incoming world smoothly over Slot A!
    const geo = new THREE.PlaneGeometry(2, 2);
    this.backdropMesh = new THREE.Mesh(geo, this._layer1FallbackMat);
    this.backdropMesh.frustumCulled = false;
    this.backdropMesh.renderOrder = -100;
    this.scene.add(this.backdropMesh);

    this.backdropMeshB = new THREE.Mesh(geo, this._layer1FallbackMat);
    this.backdropMeshB.frustumCulled = false;
    this.backdropMeshB.renderOrder = -99;
    this.backdropMeshB.visible = false;
    this.scene.add(this.backdropMeshB);

    // Immediately kick off dynamic load for the initial active Layer 1 world
    this._ensureLayer1World(this.canvasClock.current.shader, false);
  }

  // ------------------------------------------------------------
  // Layer 1 World 26: Live 3-Act Paint Splatter & Slow-Drip Studio Canvas
  // ------------------------------------------------------------
  _initPaintSplatterCanvas() {
    const W = 1024;
    const H = 576;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const tex = new THREE.CanvasTexture(canvas);
    tex.premultiplyAlpha = true;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    this._ownedTextures.push(tex);
    this.splatterTex = tex;

    const maxDrips = 80;
    const drips = Array.from({ length: maxDrips }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: 24,
      width: 6,
      maxLen: 220,
      traveled: 0,
      wobbleFreq: 0.03,
      wobblePhase: 0,
      color: '#ff3b7a',
      highlight: '#ff9ec0',
      splitDone: false,
    }));

    // Curated museum oil & jewel pigment harmonies (rich & painterly, never blinding neon)
    const galleryHarmonies = [
      ['#1e6f7c', '#c48a3a', '#a84a3b', '#3a5d8c', '#b4ac9c'], // Aegean Teal, Ochre & Terracotta
      ['#9e3d5b', '#c49142', '#5b437a', '#2d7a74', '#bfb5a8'], // Bordeaux Rose, Antique Gold & Verdigris
      ['#2f5b8e', '#b8623d', '#2b7d6b', '#8d4c72', '#b89a56'], // Ultramarine, Burnt Sienna & Deep Sage
      ['#6b3f7d', '#21788a', '#b8475a', '#c48236', '#456a99'], // Nocturne Plum, Teal & Amber Jewel
    ];
    const jewelPalette = [
      '#1e7588', // Deep Aegean Teal
      '#a83c5c', // Gallery Crimson Rose
      '#c48a36', // Antique Studio Ochre
      '#b05736', // Burnt Terracotta
      '#355c96', // Muted Ultramarine
      '#2d806e', // Verdigris Emerald
      '#73468a', // Royal Nocturne Plum
      '#be6a3a', // Warm Amber Copper
      '#4f709c', // Slate Cerulean
      '#b8a88e', // Soft Linen Stone
    ];

    this.splatterState = {
      W,
      H,
      canvas,
      ctx,
      drips,
      nextDrip: 0,
      galleryHarmonies,
      harmonyIdx: Math.floor(Math.random() * galleryHarmonies.length),
      jewelPalette,
      wasActive: false,
      actClock: 0,
      spawnTimer: 0,
      fadeAccum: 0,
      uploadAccum: 0,
      dirty: false,
      tmpCol: new THREE.Color(),
      tmpHi: new THREE.Color(),
      tmpHsl: { h: 0, s: 0, l: 0 },
    };

    // Keep canvas clean on boot; opening throws prime on first active frame once Clock 4 palette is loaded
    this._resetPaintSplatterWall(false);
  }

  _pickSplatterColor(actNorm) {
    const st = this.splatterState;
    const col = st.tmpCol;
    const hi = st.tmpHi;
    const r = Math.random();
    const harmony = st.galleryHarmonies[st.harmonyIdx % st.galleryHarmonies.length];

    if (actNorm < 0.36) {
      // Act 1: Calm, harmonious Clock 4 tones + subtle antique gold & warm stone
      if (r < 0.34) {
        col.copy(this._curKey);
      } else if (r < 0.64) {
        col.copy(this._curRim);
      } else if (r < 0.86) {
        col.copy(this._curAccent);
      } else if (r < 0.94) {
        col.set('#c49446');
      } else {
        col.set('#b8afa0');
      }
      col.offsetHSL((Math.random() - 0.5) * 0.035, -0.06, -0.06 + (Math.random() - 0.5) * 0.05);
    } else if (actNorm < 0.70) {
      // Act 2: Curated gallery oil harmony gently tied to Clock 4
      if (r < 0.45) {
        col.copy(r < 0.16 ? this._curKey : (r < 0.31 ? this._curRim : this._curAccent));
        col.offsetHSL((Math.random() - 0.5) * 0.05, 0.02, -0.04);
      } else {
        const hex = harmony[Math.floor(Math.random() * harmony.length)];
        col.set(hex);
      }
    } else {
      // Act 3: Deep velvety jewel-tone studio wall on midnight charcoal
      if (r < 0.24) {
        col.copy(r < 0.12 ? this._curAccent : this._curRim);
        col.offsetHSL((Math.random() - 0.5) * 0.04, 0.04, -0.03);
      } else if (r < 0.68) {
        const hex = harmony[Math.floor(Math.random() * harmony.length)];
        col.set(hex);
      } else {
        const hex = st.jewelPalette[Math.floor(Math.random() * st.jewelPalette.length)];
        col.set(hex);
      }
    }

    // Clamp lightness & saturation into soothing fine-art gallery range (no glaring white or highlighter neon)
    col.getHSL(st.tmpHsl);
    col.setHSL(
      st.tmpHsl.h,
      THREE.MathUtils.clamp(st.tmpHsl.s, 0.20, 0.68),
      THREE.MathUtils.clamp(st.tmpHsl.l, 0.24, 0.56)
    );

    hi.copy(col).lerp(this._whiteColor, 0.24);
    return {
      fill: `#${col.getHexString()}`,
      hi: `#${hi.getHexString()}`,
    };
  }

  _pickSplatterSpot(preferOuter = true) {
    const { W, H } = this.splatterState;
    const avoidHud = !this.fullFrameMode;
    let cx = W * 0.25;
    let cy = H * 0.30;

    for (let attempt = 0; attempt < 6; attempt++) {
      cx = W * (0.06 + Math.random() * 0.88);
      cy = H * (0.07 + Math.random() * 0.62); // Upper & mid wall so slow drips have room to travel
      const nx = cx / W;
      const ny = cy / H;

      // Avoid slamming heavy splashes right behind the right-side HUD card
      if (avoidHud && nx > 0.74 && ny < 0.58) continue;

      // Gently frame the center 3D Layer 3 subject (~65% outer studio framing, ~35% anywhere)
      if (preferOuter) {
        const stageX = avoidHud ? 0.44 : 0.50;
        const dCenter = Math.hypot((nx - stageX) * 1.25, ny - 0.48);
        if (dCenter < 0.24 && Math.random() < 0.72) continue;
      }
      break;
    }
    return { cx, cy };
  }

  _spawnPaintDrip(x, y, width, maxLen, speed, fill, hi) {
    const st = this.splatterState;
    const d = st.drips[st.nextDrip];
    st.nextDrip = (st.nextDrip + 1) % st.drips.length;
    d.active = true;
    d.x = x;
    d.y = y;
    d.vy = speed;
    d.width = width;
    d.maxLen = maxLen;
    d.traveled = 0;
    d.wobbleFreq = 0.016 + Math.random() * 0.022;
    d.wobblePhase = Math.random() * Math.PI * 2;
    d.color = fill;
    d.highlight = hi;
    d.splitDone = false;
  }

  _drawBigPaintSplat(actNorm) {
    const st = this.splatterState;
    const { ctx, H } = st;
    const { fill, hi } = this._pickSplatterColor(actNorm);
    const { cx, cy } = this._pickSplatterSpot(true);
    const baseR = (14 + Math.random() * 22) * (actNorm > 0.68 ? 1.06 : 1.0);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = fill;

    // 1. Smooth, organic liquid paint pool (rounded fluid lobes rather than jagged spikes)
    const steps = 48;
    const p1 = Math.random() * Math.PI * 2;
    const p2 = Math.random() * Math.PI * 2;
    const p3 = Math.random() * Math.PI * 2;
    const squash = 0.86 + Math.random() * 0.28;
    const rot = Math.random() * Math.PI;
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);

    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const rad = baseR * (
        0.88
        + 0.16 * Math.sin(a * 2.0 + p1)
        + 0.11 * Math.cos(a * 3.0 + p2)
        + 0.06 * Math.sin(a * 5.0 + p3)
      );
      const lx = Math.cos(a) * rad;
      const ly = Math.sin(a) * rad * squash;
      const px = cx + lx * cosR - ly * sinR;
      const py = cy + lx * sinR + ly * cosR;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // 2. A few short, asymmetrical organic splash tongues (angled liquid impact, never spiky starbursts)
    const impactAngle = Math.random() * Math.PI * 2;
    const fingerCount = 3 + Math.floor(Math.random() * 3);
    for (let f = 0; f < fingerCount; f++) {
      const spread = (f / fingerCount - 0.5) * Math.PI * 1.45 + (Math.random() - 0.5) * 0.45;
      const ang = impactAngle + spread;
      const len = baseR * (0.24 + Math.random() * 0.54);
      const startW = baseR * (0.16 + Math.random() * 0.10);
      const tipR = 2.2 + Math.random() * 4.2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const perpX = -sinA;
      const perpY = cosA;
      const tipX = cx + cosA * (baseR * 0.68 + len);
      const tipY = cy + sinA * (baseR * 0.68 + len);
      const midX = cx + cosA * (baseR * 0.65 + len * 0.52) + perpX * (Math.random() - 0.5) * 5;
      const midY = cy + sinA * (baseR * 0.65 + len * 0.52) + perpY * (Math.random() - 0.5) * 5;

      ctx.beginPath();
      ctx.moveTo(cx + cosA * baseR * 0.45 + perpX * startW, cy + sinA * baseR * 0.45 + perpY * startW);
      ctx.quadraticCurveTo(midX + perpX * tipR * 0.72, midY + perpY * tipR * 0.72, tipX, tipY);
      ctx.quadraticCurveTo(midX - perpX * tipR * 0.72, midY - perpY * tipR * 0.72, cx + cosA * baseR * 0.45 - perpX * startW, cy + sinA * baseR * 0.45 - perpY * startW);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.arc(tipX, tipY, tipR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Delicate flung satellite micro-droplets tapering gracefully into surrounding space
    const dropCount = 10 + Math.floor(Math.random() * 8);
    for (let d = 0; d < dropCount; d++) {
      const ang = impactAngle + (Math.random() - 0.5) * Math.PI * 2.0;
      const dist = baseR * (1.08 + Math.pow(Math.random(), 0.72) * 2.15);
      const dx = cx + Math.cos(ang) * dist;
      const dy = cy + Math.sin(ang) * dist;
      const dr = 0.9 + Math.random() * 2.6;
      ctx.beginPath();
      ctx.ellipse(dx, dy, dr * (1.1 + Math.random() * 0.45), dr * 0.84, ang, 0, Math.PI * 2);
      ctx.fill();
    }

    // Very soft organic tone variation inside the fresh pool
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.ellipse(cx - baseR * 0.14, cy - baseR * 0.14, baseR * 0.36, baseR * 0.24, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 4. Spawn 1–3 sleek, sparse syrupy gravity drips creeping gently downward!
    const dripCount = 1 + Math.floor(Math.random() * 3);
    for (let k = 0; k < dripCount; k++) {
      const spread = dripCount === 1
        ? (Math.random() - 0.5) * 0.55
        : (k / (dripCount - 1) - 0.5) * 1.05 + (Math.random() - 0.5) * 0.22;
      const dx = cx + spread * baseR * 0.76;
      const dy = cy + baseR * (0.48 + Math.random() * 0.26);
      const dWidth = 1.8 + Math.random() * 2.2;
      const maxAvail = Math.max(70, H - dy - 24);
      const dMaxLen = Math.min(maxAvail, 68 + Math.random() * 175);
      const dSpeed = 8 + Math.random() * 10; // Calm, hypnotic syrupy creep
      this._spawnPaintDrip(dx, dy, dWidth, dMaxLen, dSpeed, fill, hi);
    }
    st.dirty = true;
  }

  _drawPollockWhip(actNorm) {
    const st = this.splatterState;
    const { ctx, W, H } = st;
    const { fill, hi } = this._pickSplatterColor(actNorm);
    const { cx: x0, cy: y0 } = this._pickSplatterSpot(true);

    // Graceful, slender gestural Jackson Pollock brush-whip arc
    const angle = (Math.random() - 0.5) * Math.PI * 1.25;
    const span = 140 + Math.random() * 240;
    const x3 = THREE.MathUtils.clamp(x0 + Math.cos(angle) * span, 28, W - 28);
    const y3 = THREE.MathUtils.clamp(y0 + Math.sin(angle) * span * 0.65, 28, H - 56);
    const x1 = THREE.MathUtils.lerp(x0, x3, 0.33) + (Math.random() - 0.5) * 120;
    const y1 = THREE.MathUtils.lerp(y0, y3, 0.33) + (Math.random() - 0.5) * 100;
    const x2 = THREE.MathUtils.lerp(x0, x3, 0.66) + (Math.random() - 0.5) * 120;
    const y2 = THREE.MathUtils.lerp(y0, y3, 0.66) + (Math.random() - 0.5) * 100;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = fill;
    ctx.strokeStyle = fill;
    ctx.lineCap = 'round';

    const steps = 38;
    let prevX = x0;
    let prevY = y0;
    const baseThick = 1.6 + Math.random() * 2.2;
    let dripsAdded = 0;

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const omt = 1.0 - t;
      const px = omt * omt * omt * x0 + 3 * omt * omt * t * x1 + 3 * omt * t * t * x2 + t * t * t * x3;
      const py = omt * omt * omt * y0 + 3 * omt * omt * t * y1 + 3 * omt * t * t * y2 + t * t * t * y3;

      // Delicate taut calligraphic whip ribbon
      const env = Math.sin(t * Math.PI);
      const pulse = 0.50 + 0.50 * Math.abs(Math.sin(t * 8.0 + angle));
      const w = Math.max(0.9, baseThick * (0.28 + 0.85 * env) * pulse);

      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(px, py);
      ctx.stroke();

      // Occasional tiny pooled bead + at most 1–2 fine trailing drips
      if (Math.random() < 0.09 && t > 0.14 && t < 0.86) {
        const globR = w * (0.72 + Math.random() * 0.55);
        ctx.beginPath();
        ctx.arc(px, py, globR, 0, Math.PI * 2);
        ctx.fill();
        if (dripsAdded < 2 && Math.random() < 0.42) {
          dripsAdded++;
          this._spawnPaintDrip(px, py + globR * 0.35, Math.max(1.4, globR * 0.62), 55 + Math.random() * 125, 7 + Math.random() * 9, fill, hi);
        }
      }
      if (Math.random() < 0.22) {
        const fx = px + (Math.random() - 0.5) * 32;
        const fy = py + (Math.random() - 0.5) * 32;
        ctx.beginPath();
        ctx.arc(fx, fy, 0.7 + Math.random() * 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      prevX = px;
      prevY = py;
    }
    ctx.restore();
    st.dirty = true;
  }

  _drawAerosolMist(actNorm) {
    const st = this.splatterState;
    const { ctx } = st;
    const { fill } = this._pickSplatterColor(actNorm);
    const { cx, cy } = this._pickSplatterSpot(false);
    const spreadX = 42 + Math.random() * 78;
    const spreadY = 34 + Math.random() * 62;
    const flecks = 28 + Math.floor(Math.random() * 20);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = fill;
    for (let i = 0; i < flecks; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = Math.pow(Math.random(), 0.65);
      const px = cx + Math.cos(ang) * spreadX * dist;
      const py = cy + Math.sin(ang) * spreadY * dist;
      const r = 0.65 + Math.random() * 1.65 * (1.0 - dist * 0.45);
      ctx.globalAlpha = 0.32 + Math.random() * 0.38;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    st.dirty = true;
  }

  _resetPaintSplatterWall(primeOpening = true) {
    const st = this.splatterState;
    st.ctx.clearRect(0, 0, st.W, st.H);
    for (let i = 0; i < st.drips.length; i++) {
      st.drips[i].active = false;
    }
    st.harmonyIdx = (st.harmonyIdx + 1) % st.galleryHarmonies.length;
    st.actClock = 0;
    st.spawnTimer = 1.8;
    st.fadeAccum = 0;
    st.uploadAccum = 0;
    if (primeOpening) {
      // Seed just 2 calm, tasteful opening splashes + light mist so negative space breathes immediately
      this._drawBigPaintSplat(0.08);
      this._drawBigPaintSplat(0.12);
      this._drawAerosolMist(0.10);
    }
    st.dirty = true;
    this.splatterTex.needsUpdate = true;
  }

  _updatePaintSplatter(safeDt) {
    const st = this.splatterState;
    if (!st) return;

    // Track 3-Act studio progression over the Layer 1 cycle duration (loops gracefully on long holds)
    const cycleDur = Math.max(45.0, this.canvasClock.duration || 137.0);
    st.actClock += safeDt;
    const actNorm = (st.actClock % cycleDur) / cycleDur;

    // Smooth wall transformation:
    // Act 1 (0.00..0.34): Moody Venetian Gallery Plaster (0.0)
    // Act 2 (0.34..0.68): Twilight Concrete (0.22 -> 0.66)
    // Act 3 (0.68..0.94): Midnight Obsidian Slate (0.66 -> 1.0)
    // Wrap tail (0.94..1.00): Gently softens back toward plaster if looping
    let wallDark = 0.0;
    if (actNorm < 0.34) {
      wallDark = THREE.MathUtils.smoothstep(actNorm, 0.20, 0.34) * 0.22;
    } else if (actNorm < 0.68) {
      wallDark = 0.22 + THREE.MathUtils.smoothstep(actNorm, 0.34, 0.68) * 0.44;
    } else if (actNorm < 0.94) {
      wallDark = 0.66 + THREE.MathUtils.smoothstep(actNorm, 0.68, 0.84) * 0.34;
    } else {
      wallDark = 1.0 - THREE.MathUtils.smoothstep(actNorm, 0.94, 1.0);
    }

    const u = this.backdropUniforms;
    u.uSplatterWallDark.value = wallDark;
    u.uSplatterAct.value = actNorm;

    // 1. Calm, deliberate studio cadence so the wall keeps 45–55% open breathing room
    st.spawnTimer -= safeDt;
    if (st.spawnTimer <= 0) {
      const r = Math.random();
      if (actNorm < 0.36) {
        // Act 1: Meditative, calm throws + occasional soft gallery mist
        if (r < 0.72) this._drawBigPaintSplat(actNorm);
        else this._drawAerosolMist(actNorm);
        st.spawnTimer = 3.6 + Math.random() * 1.6;
      } else if (actNorm < 0.70) {
        // Act 2: Graceful organic throws, slender Pollock whip-arcs & fine mist
        if (r < 0.44) this._drawBigPaintSplat(actNorm);
        else if (r < 0.78) this._drawPollockWhip(actNorm);
        else this._drawAerosolMist(actNorm);
        st.spawnTimer = 2.6 + Math.random() * 1.3;
      } else {
        // Act 3: Deep velvety jewel-tone finale on obsidian slate
        if (r < 0.46) this._drawBigPaintSplat(actNorm);
        else if (r < 0.78) this._drawPollockWhip(actNorm);
        else this._drawAerosolMist(actNorm);
        st.spawnTimer = 2.4 + Math.random() * 1.2;
      }
    }

    // 2. Advance all active sleek, continuous syrupy gravity drips (smooth GPU-lit liquid runs!)
    const { ctx, H, drips } = st;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < drips.length; i++) {
      const d = drips[i];
      if (!d.active) continue;
      const frac = d.traveled / Math.max(1, d.maxLen);
      if (frac >= 1.0 || d.y > H + 12) {
        // Settle a single smooth, subtle resting teardrop bead right at the tip when the drip finishes
        const endR = Math.max(1.2, d.width * 0.48);
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.ellipse(d.x, d.y + endR * 0.25, endR * 0.92, endR * 1.22, 0, 0, Math.PI * 2);
        ctx.fill();
        d.active = false;
        st.dirty = true;
        continue;
      }

      // Viscous syrupy deceleration as the drip runs out of paint
      const speedNow = d.vy * (0.24 + 0.76 * Math.pow(1.0 - frac, 0.80));
      const dy = speedNow * safeDt;
      const dx = Math.sin(d.y * d.wobbleFreq + d.wobblePhase) * 0.15 * dy;
      const nx = d.x + dx;
      const ny = d.y + dy;

      // Sleek, smooth continuous tapered stroke (no bumpy repeated beads along the trail!)
      const trailW = Math.max(1.0, d.width * (1.0 - frac * 0.42));
      ctx.strokeStyle = d.color;
      ctx.lineWidth = trailW;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      d.x = nx;
      d.y = ny;
      d.traveled += dy;
      st.dirty = true;
    }
    ctx.restore();

    // 3. Steady gallery patina drying: older paint dries matte & recedes softly into the wall
    st.fadeAccum += safeDt;
    if (st.fadeAccum >= 0.55) {
      st.fadeAccum = 0;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.028)';
      ctx.fillRect(0, 0, st.W, st.H);
      ctx.restore();
      st.dirty = true;
    }

    // 4. Throttle GPU texture upload cleanly to 30Hz (zero wasted bandwidth on Smart TVs!)
    st.uploadAccum += safeDt;
    if (st.dirty && st.uploadAccum >= 1.0 / 30.0) {
      st.uploadAccum = 0;
      st.dirty = false;
      this.splatterTex.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------
  // Layer 1 World 27: Live Self-Forming Wiltshire Crop Circles Engine
  // (4 Iconic Sacred Geometry Formations etched live by floating plasma orbs)
  // ------------------------------------------------------------
  _initCropCirclesCanvas() {
    const W = 1024;
    const H = 576;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);

    const tex = new THREE.CanvasTexture(canvas);
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    this._ownedTextures.push(tex);
    this.cropTex = tex;

    this.cropState = {
      W,
      H,
      canvas,
      ctx,
      wasActive: false,
      formationIdx: Math.floor(Math.random() * 4),
      steps: [],
      age: 0,
      buildDur: 38.0,
      holdDur: 20.0,
      fadeDur: 4.5,
      moodClock: 0,
      uploadAccum: 0,
      dirty: false,
      orbs: [
        { x: 0.5, y: 0.5, glow: 0 },
        { x: 0.5, y: 0.5, glow: 0 },
        { x: 0.5, y: 0.5, glow: 0 },
      ],
    };
  }

  _buildCropFormation(idx) {
    const { W, H } = this.cropState;
    // Frame gracefully left of right-side HUD card when HUD is visible, centered in full-frame mode
    const cx = this.fullFrameMode ? W * 0.50 : W * 0.43;
    const cy = H * 0.50;
    const S = Math.min(W, H) * 0.41; // Master formation radius (~236px)
    const rot = (Math.random() - 0.5) * 0.55;
    const steps = [];

    const add = (spec) => steps.push({ ...spec, prevP: 0 });

    if (idx === 0) {
      // Formation 0: Milk Hill Sacred 6-Fold Flower of Life Rosette
      add({ type: 'disc', x: cx, y: cy, r: S * 0.21, t0: 0.00, t1: 0.14, cw: 1, orb: 0 });
      add({ type: 'ring', x: cx, y: cy, r: S * 0.29, w: 7, a0: rot, a1: rot + Math.PI * 2, t0: 0.10, t1: 0.24, orb: 1 });
      for (let i = 0; i < 6; i++) {
        const ang = rot + (i / 6) * Math.PI * 2;
        const px = cx + Math.cos(ang) * S * 0.42;
        const py = cy + Math.sin(ang) * S * 0.42;
        const st0 = 0.20 + (i % 3) * 0.06;
        add({ type: 'ring', x: px, y: py, r: S * 0.26, w: 8, a0: ang + Math.PI, a1: ang + Math.PI * 3, t0: st0, t1: st0 + 0.22, orb: i % 3 });
        add({ type: 'disc', x: cx + Math.cos(ang) * S * 0.68, y: cy + Math.sin(ang) * S * 0.68, r: S * 0.095, t0: 0.44 + i * 0.025, t1: 0.56 + i * 0.025, cw: i % 2 === 0 ? 1 : -1, orb: i % 3 });
        add({ type: 'line', x0: cx + Math.cos(ang) * S * 0.29, y0: cy + Math.sin(ang) * S * 0.29, x1: cx + Math.cos(ang) * S * 0.88, y1: cy + Math.sin(ang) * S * 0.88, w: 4.5, t0: 0.54 + i * 0.015, t1: 0.68 + i * 0.015, orb: i % 3 });
      }
      add({ type: 'ring', x: cx, y: cy, r: S * 0.88, w: 9, a0: rot, a1: rot + Math.PI * 2, t0: 0.68, t1: 0.88, orb: 0 });
      add({ type: 'ring', x: cx, y: cy, r: S * 0.96, w: 4.5, a0: rot + Math.PI, a1: rot - Math.PI, t0: 0.74, t1: 0.94, orb: 1 });
      add({ type: 'dots', x: cx, y: cy, r: S * 0.88, count: 12, dotR: 9.5, a0: rot + Math.PI / 12, t0: 0.84, t1: 1.00, orb: 2 });
    } else if (idx === 1) {
      // Formation 1: Barbury Castle 3-Fold Tetrahedral Mandala
      add({ type: 'disc', x: cx, y: cy, r: S * 0.19, t0: 0.00, t1: 0.15, cw: 1, orb: 0 });
      add({ type: 'ring', x: cx, y: cy, r: S * 0.30, w: 8, a0: rot, a1: rot + Math.PI * 2, t0: 0.11, t1: 0.26, orb: 1 });
      add({ type: 'ring', x: cx, y: cy, r: S * 0.42, w: 5.5, a0: rot + Math.PI, a1: rot - Math.PI, t0: 0.18, t1: 0.34, orb: 2 });

      const verts = [];
      for (let i = 0; i < 3; i++) {
        const a = rot - Math.PI * 0.5 + (i / 3) * Math.PI * 2;
        verts.push({ x: cx + Math.cos(a) * S * 0.72, y: cy + Math.sin(a) * S * 0.72, a });
      }
      for (let i = 0; i < 3; i++) {
        const vA = verts[i];
        const vB = verts[(i + 1) % 3];
        add({ type: 'line', x0: vA.x, y0: vA.y, x1: vB.x, y1: vB.y, w: 8.5, t0: 0.30 + i * 0.04, t1: 0.50 + i * 0.04, orb: i });
        add({ type: 'disc', x: vA.x, y: vA.y, r: S * 0.185, t0: 0.46 + i * 0.05, t1: 0.64 + i * 0.05, cw: i % 2 === 0 ? -1 : 1, orb: i });
        add({ type: 'ring', x: vA.x, y: vA.y, r: S * 0.255, w: 5.5, a0: vA.a - 1.35, a1: vA.a + 1.35, t0: 0.62 + i * 0.04, t1: 0.78 + i * 0.04, orb: i });
        // Outer radial ley antenna beyond each triangle vertex
        add({ type: 'line', x0: vA.x, y0: vA.y, x1: cx + Math.cos(vA.a) * S * 1.04, y1: cy + Math.sin(vA.a) * S * 1.04, w: 5, t0: 0.74 + i * 0.03, t1: 0.88 + i * 0.03, orb: i });
      }
      add({ type: 'ring', x: cx, y: cy, r: S * 0.72, w: 5, a0: rot, a1: rot + Math.PI * 2, t0: 0.76, t1: 0.96, orb: 0 });
      add({ type: 'dots', x: cx, y: cy, r: S * 0.96, count: 9, dotR: 7.5, a0: rot, t0: 0.86, t1: 1.00, orb: 2 });
    } else if (idx === 2) {
      // Formation 2: Stonehenge Planetary Orbital Alignment (Sweeping Diagonal Ley Chain)
      const tilt = -0.34 + (Math.random() - 0.5) * 0.18;
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const span = S * 1.36;
      add({
        type: 'line',
        x0: cx - cosT * span, y0: cy - sinT * span,
        x1: cx + cosT * span, y1: cy + sinT * span,
        w: 6.5, t0: 0.00, t1: 0.22, orb: 0,
      });

      const planets = [
        { pos: 0.00, r: S * 0.25, ring: S * 0.35, t0: 0.14 },
        { pos: -0.48, r: S * 0.135, ring: S * 0.195, t0: 0.28 },
        { pos: 0.48, r: S * 0.155, ring: S * 0.225, t0: 0.32 },
        { pos: -0.84, r: S * 0.095, ring: 0, t0: 0.46 },
        { pos: 0.86, r: S * 0.105, ring: S * 0.155, t0: 0.50 },
        { pos: -1.16, r: S * 0.062, ring: 0, t0: 0.62 },
        { pos: 1.18, r: S * 0.068, ring: 0, t0: 0.65 },
      ];
      for (let i = 0; i < planets.length; i++) {
        const pl = planets[i];
        const px = cx + cosT * (S * pl.pos);
        const py = cy + sinT * (S * pl.pos);
        add({ type: 'disc', x: px, y: py, r: pl.r, t0: pl.t0, t1: pl.t0 + 0.16, cw: i % 2 === 0 ? 1 : -1, orb: i % 3 });
        if (pl.ring > 0) {
          add({ type: 'ring', x: px, y: py, r: pl.ring, w: 6, a0: tilt, a1: tilt + Math.PI * 2, t0: pl.t0 + 0.08, t1: pl.t0 + 0.26, orb: (i + 1) % 3 });
        }
      }
      // Sweeping orbital crescent arcs framing the planetary chain
      add({ type: 'ring', x: cx, y: cy, r: S * 0.64, w: 6.5, a0: tilt + 0.38, a1: tilt + Math.PI - 0.38, t0: 0.62, t1: 0.84, orb: 1 });
      add({ type: 'ring', x: cx, y: cy, r: S * 0.64, w: 6.5, a0: tilt + Math.PI + 0.38, a1: tilt + Math.PI * 2 - 0.38, t0: 0.66, t1: 0.88, orb: 2 });
      add({ type: 'ring', x: cx, y: cy, r: S * 0.94, w: 4.5, a0: tilt - 0.55, a1: tilt + 0.55, t0: 0.78, t1: 0.95, orb: 0 });
      add({ type: 'ring', x: cx, y: cy, r: S * 0.94, w: 4.5, a0: tilt + Math.PI - 0.55, a1: tilt + Math.PI + 0.55, t0: 0.80, t1: 0.97, orb: 1 });
      add({ type: 'dots', x: cx, y: cy, r: S * 0.46, count: 10, dotR: 7.5, a0: tilt + 0.3, t0: 0.84, t1: 1.00, orb: 2 });
    } else {
      // Formation 3: Wiltshire Fibonacci Logarithmic Spiral & Wave Interference Rings
      add({ type: 'disc', x: cx, y: cy, r: S * 0.16, t0: 0.00, t1: 0.12, cw: 1, orb: 0 });
      add({ type: 'ring', x: cx, y: cy, r: S * 0.24, w: 6.5, a0: rot, a1: rot + Math.PI * 2, t0: 0.08, t1: 0.22, orb: 1 });

      // Two sweeping counter-balanced Fibonacci spiral arms of graduated combed discs!
      const perArm = 9;
      for (let arm = 0; arm < 2; arm++) {
        const armBase = rot + arm * Math.PI;
        for (let k = 0; k < perArm; k++) {
          const frac = k / (perArm - 1);
          const ang = armBase + frac * Math.PI * 2.15;
          const dist = S * (0.28 + Math.pow(frac, 1.08) * 0.72);
          const dr = S * (0.042 + Math.pow(frac, 0.95) * 0.115);
          const px = cx + Math.cos(ang) * dist;
          const py = cy + Math.sin(ang) * dist;
          const st0 = 0.18 + frac * 0.54;
          add({ type: 'disc', x: px, y: py, r: dr, t0: st0, t1: st0 + 0.10, cw: arm === 0 ? 1 : -1, orb: arm });
        }
      }
      // Grand framing interference rings + delicate geometric crosshairs
      add({ type: 'ring', x: cx, y: cy, r: S * 0.58, w: 5.5, a0: rot, a1: rot + Math.PI * 2, t0: 0.60, t1: 0.80, orb: 2 });
      add({ type: 'ring', x: cx, y: cy, r: S * 0.92, w: 7, a0: rot + Math.PI, a1: rot - Math.PI, t0: 0.70, t1: 0.92, orb: 0 });
      add({ type: 'line', x0: cx - Math.cos(rot) * S * 1.08, y0: cy - Math.sin(rot) * S * 1.08, x1: cx + Math.cos(rot) * S * 1.08, y1: cy + Math.sin(rot) * S * 1.08, w: 4.5, t0: 0.78, t1: 0.96, orb: 1 });
      add({ type: 'dots', x: cx, y: cy, r: S * 1.04, count: 8, dotR: 8.0, a0: rot + Math.PI / 8, t0: 0.86, t1: 1.00, orb: 2 });
    }

    return steps;
  }

  _resetCropField(advanceFormation = true) {
    const st = this.cropState;
    if (!st) return;
    if (advanceFormation) {
      st.formationIdx = (st.formationIdx + 1) % 4;
    }
    st.ctx.fillStyle = '#000000';
    st.ctx.fillRect(0, 0, st.W, st.H);
    st.steps = this._buildCropFormation(st.formationIdx);
    st.age = 0;
    st.uploadAccum = 0;
    st.dirty = true;
    this.cropTex.needsUpdate = true;
    for (let i = 0; i < 3; i++) {
      st.orbs[i].glow = 0;
    }
  }

  _drawCropStepProgress(step, p0, p1) {
    const { ctx } = this.cropState;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    let tipX = null;
    let tipY = null;

    if (step.type === 'disc') {
      const rPrev = step.r * p0;
      const rNow = step.r * p1;
      if (rNow > 0.5) {
        // Fill expanding pressed disc (R=255 flattened, G=118 base combed sheen)
        ctx.fillStyle = 'rgb(255, 118, 0)';
        ctx.beginPath();
        ctx.arc(step.x, step.y, rNow, 0, Math.PI * 2);
        ctx.fill();

        // Combed spiral wheat sheen arcs inside the newly flattened ring band
        const dir = step.cw || 1;
        const spirals = 5;
        ctx.lineWidth = Math.max(2.2, step.r * 0.085);
        for (let s = 0; s < spirals; s++) {
          const baseA = (s / spirals) * Math.PI * 2;
          const a0 = baseA + dir * p0 * 2.4;
          const a1 = baseA + dir * p1 * 2.4;
          ctx.strokeStyle = s % 2 === 0 ? 'rgb(255, 226, 0)' : 'rgb(255, 44, 0)';
          ctx.beginPath();
          ctx.arc(step.x, step.y, Math.max(1.5, (rPrev + rNow) * 0.5), Math.min(a0, a1), Math.max(a0, a1));
          ctx.stroke();
        }
        const orbAng = dir * p1 * Math.PI * 4.5;
        tipX = step.x + Math.cos(orbAng) * rNow;
        tipY = step.y + Math.sin(orbAng) * rNow;
      }
    } else if (step.type === 'ring') {
      const aStart = THREE.MathUtils.lerp(step.a0, step.a1, p0);
      const aEnd = THREE.MathUtils.lerp(step.a0, step.a1, p1);
      const ccw = step.a1 < step.a0;
      // Outer flattened track + inner combed sheen highlight stripe
      ctx.strokeStyle = 'rgb(255, 128, 0)';
      ctx.lineWidth = step.w;
      ctx.beginPath();
      ctx.arc(step.x, step.y, step.r, aStart, aEnd, ccw);
      ctx.stroke();

      ctx.strokeStyle = 'rgb(255, 212, 0)';
      ctx.lineWidth = Math.max(1.5, step.w * 0.36);
      ctx.beginPath();
      ctx.arc(step.x, step.y, step.r + step.w * 0.12, aStart, aEnd, ccw);
      ctx.stroke();

      tipX = step.x + Math.cos(aEnd) * step.r;
      tipY = step.y + Math.sin(aEnd) * step.r;
    } else if (step.type === 'line') {
      const xA = THREE.MathUtils.lerp(step.x0, step.x1, p0);
      const yA = THREE.MathUtils.lerp(step.y0, step.y1, p0);
      const xB = THREE.MathUtils.lerp(step.x0, step.x1, p1);
      const yB = THREE.MathUtils.lerp(step.y0, step.y1, p1);
      ctx.strokeStyle = 'rgb(255, 152, 0)';
      ctx.lineWidth = step.w;
      ctx.beginPath();
      ctx.moveTo(xA, yA);
      ctx.lineTo(xB, yB);
      ctx.stroke();

      tipX = xB;
      tipY = yB;
    } else if (step.type === 'dots') {
      const prevIdx = Math.floor(p0 * step.count);
      const nowIdx = Math.min(step.count, Math.ceil(p1 * step.count));
      for (let d = prevIdx; d < nowIdx; d++) {
        const ang = step.a0 + (d / step.count) * Math.PI * 2;
        const dx = step.x + Math.cos(ang) * step.r;
        const dy = step.y + Math.sin(ang) * step.r;
        ctx.fillStyle = d % 2 === 0 ? 'rgb(255, 198, 0)' : 'rgb(255, 96, 0)';
        ctx.beginPath();
        ctx.arc(dx, dy, step.dotR, 0, Math.PI * 2);
        ctx.fill();
        tipX = dx;
        tipY = dy;
      }
    }

    ctx.restore();
    return tipX !== null ? { x: tipX, y: tipY } : null;
  }

  _updateCropCircles(safeDt) {
    const st = this.cropState;
    if (!st) return;

    st.age += safeDt;
    st.moodClock += safeDt;
    const totalCycle = st.buildDur + st.holdDur + st.fadeDur;

    // Smooth twilight -> silver moonlight -> harvest dawn mood drift across the 2+ minute Layer 1 stay
    const layerDur = Math.max(60.0, this.canvasClock.duration || 137.0);
    const moodWave = 0.5 - 0.5 * Math.cos((st.moodClock / layerDur) * Math.PI * 2 + 0.55);

    let fieldFade = 1.0;
    if (st.age >= totalCycle) {
      this._resetCropField(true);
    } else if (st.age > st.buildDur + st.holdDur) {
      const f = (st.age - (st.buildDur + st.holdDur)) / st.fadeDur;
      fieldFade = 1.0 - THREE.MathUtils.smootherstep(THREE.MathUtils.clamp(f, 0, 1), 0, 1);
    }

    // Smooth orb decay so plasma balls softly vanish once their geometry stroke completes
    for (let i = 0; i < 3; i++) {
      st.orbs[i].glow = Math.max(0.0, st.orbs[i].glow - safeDt * 1.85);
    }

    const norm = THREE.MathUtils.clamp(st.age / st.buildDur, 0, 1);
    for (let i = 0; i < st.steps.length; i++) {
      const step = st.steps[i];
      if (norm <= step.t0 || step.prevP >= 1.0) continue;
      const rawP = THREE.MathUtils.clamp((norm - step.t0) / Math.max(0.001, step.t1 - step.t0), 0, 1);
      const easedP = THREE.MathUtils.smootherstep(rawP, 0, 1);
      if (easedP > step.prevP + 0.001) {
        const tip = this._drawCropStepProgress(step, step.prevP, easedP);
        step.prevP = easedP;
        st.dirty = true;
        if (tip) {
          const orb = st.orbs[step.orb % 3];
          orb.x = tip.x / st.W;
          orb.y = 1.0 - tip.y / st.H; // Flip Y to match WebGL CanvasTexture UV coordinates
          orb.glow = Math.min(1.0, Math.sin(rawP * Math.PI) * 0.65 + 0.45) * fieldFade;
        }
      }
    }

    const u = this.backdropUniforms;
    u.uCropMood.value = moodWave;
    u.uCropFieldFade.value = fieldFade;
    u.uCropOrb0.value.set(st.orbs[0].x, st.orbs[0].y, st.orbs[0].glow);
    u.uCropOrb1.value.set(st.orbs[1].x, st.orbs[1].y, st.orbs[1].glow);
    u.uCropOrb2.value.set(st.orbs[2].x, st.orbs[2].y, st.orbs[2].glow);

    // Throttle GPU upload cleanly to 30Hz (zero wasted bandwidth on Smart TVs!)
    st.uploadAccum += safeDt;
    if (st.dirty && st.uploadAccum >= 1.0 / 30.0) {
      st.uploadAccum = 0;
      st.dirty = false;
      this.cropTex.needsUpdate = true;
    }
  }

  // ============================================================
  // LAYER 2: MODULAR ATMOSPHERE PLUGINS (src/dreamscape/layer2/)
  // ============================================================

  // Shared Procedural 2048x1024 Equirectangular Real-World Cartography Texture (cached via textures.js)
  _getEarthCartographyTexture() {
    if (this._earthMapTex) return this._earthMapTex;
    const maxAniso = this.renderer && this.renderer.capabilities
      ? this.renderer.capabilities.getMaxAnisotropy()
      : 1;
    const tex = createEarthCartographyTexture(maxAniso);
    this._ownedTextures.push(tex);
    this._earthMapTex = tex;
    return tex;
  }

  // Helper: Build crisp 3D vector wireframe meridian/parallel sphere cage
  _buildGlobeWireframeCage(radius, lonStepDeg, latStepDeg, segs = 72) {
    return buildGlobeWireframeCage(radius, lonStepDeg, latStepDeg, segs);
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

  // ============================================================
  // 3D WORLD 32: "Skyward Ascent" — 6-Stage Rising Sequence
  // Stage 1: Paper Airplanes, Frisbee & Boomerang
  // Stage 2: Steered Delta-Wing Hang Gliders
  // Stage 3: Serene Floating Airships / Blimps
  // Stage 4: Revolving, Floating & Falling Satellites
  // Stage 5: Classic Rocket Ships Ascending Toward the Moon
  // Stage 6: Classic Chrome Flying Saucer Sailing Past the Moon Toward Neptune (Grand Fade-Out)
  // ============================================================
  _initSkywardAscent() {
    this.skywardGroup = new THREE.Group();
    this._skywardAge = 0;

    // Reusable scratch math objects (zero GC in render loop)
    this._skyPos = new THREE.Vector3();
    this._skyNextPos = new THREE.Vector3();
    this._skyVel = new THREE.Vector3();
    this._skyMoonTarget = new THREE.Vector3();
    this._skyUp = new THREE.Vector3(0, 1, 0);
    this._skyLookMat = new THREE.Matrix4();
    this._skyQuat = new THREE.Quaternion();
    this._skyRollQuat = new THREE.Quaternion();
    this._skyFwdAxis = new THREE.Vector3(0, 0, 1);

    // Stage groups (0..5) + per-craft material registries for silky stage & edge fades
    this.skywardStages = [];
    for (let s = 0; s < 6; s++) {
      const g = new THREE.Group();
      g.visible = false;
      this.skywardGroup.add(g);
      this.skywardStages.push(g);
    }

    const trackMat = (list, mat, maxOp = 0.96) => {
      mat.transparent = true;
      mat.opacity = 0.0;
      mat.depthWrite = false;
      mat.userData.maxOp = maxOp;
      list.push(mat);
      return mat;
    };

    // ------------------------------------------------------------
    // STAGE 1: BREEZE LEVEL — 3 Paper Airplanes, 1 Frisbee, 1 Boomerang
    // ------------------------------------------------------------
    const createPaperTex = (baseHex, ruled, accentHex) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);

      // Subtle paper fiber grain
      for (let i = 0; i < 650; i++) {
        const px = (i * 73) % 256;
        const py = (i * 41) % 256;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.18)';
        ctx.fillRect(px, py, 3, 1.5);
      }
      if (ruled) {
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.34)';
        ctx.lineWidth = 1.4;
        for (let y = 20; y < 256; y += 18) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(256, y);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.40)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(38, 0);
        ctx.lineTo(38, 256);
        ctx.stroke();
      } else if (accentHex) {
        ctx.fillStyle = accentHex;
        ctx.fillRect(0, 206, 256, 16);
      }
      // Crisp center origami crease shadow
      const crease = ctx.createLinearGradient(118, 0, 138, 0);
      crease.addColorStop(0.0, 'rgba(0,0,0,0)');
      crease.addColorStop(0.5, 'rgba(30,41,59,0.16)');
      crease.addColorStop(1.0, 'rgba(0,0,0,0)');
      ctx.fillStyle = crease;
      ctx.fillRect(118, 0, 20, 256);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // Sculpted 3D Origami Dart Paper Airplane (+Z nose forward, +Y up, ±X wings)
    const buildPaperPlaneGeo = () => {
      // Crisp multi-panel origami dart: nose=(0,0,0.95), tail=-0.75, swept wings + folded central ventral keel + upturned tips
      const pos = new Float32Array([
        // Left upper wing panel
         0.00,  0.02,  0.95,  -0.06,  0.03, -0.70,  -0.78,  0.10, -0.68,
        // Left wingtip fold
         0.00,  0.02,  0.95,  -0.78,  0.10, -0.68,  -0.86,  0.22, -0.74,
        // Right upper wing panel
         0.00,  0.02,  0.95,   0.78,  0.10, -0.68,   0.06,  0.03, -0.70,
        // Right wingtip fold
         0.00,  0.02,  0.95,   0.86,  0.22, -0.74,   0.78,  0.10, -0.68,
        // Left ventral fuselage fold (keel side)
         0.00,  0.02,  0.95,   0.00, -0.24, -0.66,  -0.06,  0.03, -0.70,
        // Right ventral fuselage fold (keel side)
         0.00,  0.02,  0.95,   0.06,  0.03, -0.70,   0.00, -0.24, -0.66,
      ]);
      const uvs = new Float32Array([
        0.5, 0.98,  0.46, 0.08,  0.08, 0.08,
        0.5, 0.98,  0.08, 0.08,  0.02, 0.02,
        0.5, 0.98,  0.92, 0.08,  0.54, 0.08,
        0.5, 0.98,  0.98, 0.02,  0.92, 0.08,
        0.5, 0.98,  0.50, 0.06,  0.46, 0.08,
        0.5, 0.98,  0.54, 0.08,  0.50, 0.06,
      ]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return geo;
    };

    const paperPlaneGeo = buildPaperPlaneGeo();
    const planePalette = [
      { base: '#f8fafc', ruled: true,  accent: null,      emissive: '#475569', scale: 1.05, rx: 7.4, ry: 2.9, z: -4.4, freq: 0.24, phase: 0.2 },
      { base: '#fef9c3', ruled: false, accent: '#f59e0b', emissive: '#78350f', scale: 0.92, rx: 6.8, ry: 2.6, z: -5.8, freq: 0.21, phase: 2.4 },
      { base: '#e0f2fe', ruled: false, accent: '#0284c7', emissive: '#0c4a6e', scale: 0.86, rx: 7.8, ry: 2.4, z: -6.9, freq: 0.27, phase: 4.5 },
    ];

    this.skyPaperPlanes = [];
    for (let i = 0; i < planePalette.length; i++) {
      const pp = planePalette[i];
      const mats = [];
      const tex = createPaperTex(pp.base, pp.ruled, pp.accent);
      const mat = trackMat(mats, new THREE.MeshStandardMaterial({
        map: tex,
        color: 0xffffff,
        emissive: new THREE.Color(pp.emissive),
        emissiveIntensity: 0.22,
        roughness: 0.68,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }), 0.96);

      const root = new THREE.Group();
      const body = new THREE.Mesh(paperPlaneGeo, mat);
      root.add(body);
      root.scale.setScalar(pp.scale);
      this.skywardStages[0].add(root);
      this.skyPaperPlanes.push({ root, mats, ...pp });
    }

    // Classic Molded Flying Frisbee (Cobalt Blue & Sunset Coral radial racing stripes + Headrick grip rings)
    const createFrisbeeTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 0, 256, 256);

      // Bold radial sunburst wedges so the spin is unmistakable and joyful
      ctx.save();
      ctx.translate(128, 128);
      for (let w = 0; w < 6; w++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 126, (w * Math.PI) / 3, (w * Math.PI) / 3 + 0.36);
        ctx.closePath();
        ctx.fillStyle = w % 2 === 0 ? '#f97316' : '#fef08a';
        ctx.fill();
      }
      // Crisp white flight rings & center emblem
      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 102, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = 'rgba(255,255,255,0.52)';
      ctx.beginPath();
      ctx.arc(0, 0, 88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const frisbeePts = [
      new THREE.Vector2(0.002,  0.115),
      new THREE.Vector2(0.32,   0.110),
      new THREE.Vector2(0.62,   0.092),
      new THREE.Vector2(0.76,   0.048),
      new THREE.Vector2(0.80,  -0.025),
      new THREE.Vector2(0.76,  -0.095),
      new THREE.Vector2(0.69,  -0.092),
      new THREE.Vector2(0.68,   0.020),
      new THREE.Vector2(0.42,   0.068),
      new THREE.Vector2(0.002,  0.075),
    ];
    const frisbeeGeo = new THREE.LatheGeometry(frisbeePts, 36);
    // Planar top-down UVs so concentric rings & radial stripes map cleanly across the disc face
    const fPos = frisbeeGeo.attributes.position;
    const fUv = frisbeeGeo.attributes.uv;
    for (let i = 0; i < fPos.count; i++) {
      fUv.setXY(
        i,
        THREE.MathUtils.clamp(0.5 + fPos.getX(i) / 1.65, 0.01, 0.99),
        THREE.MathUtils.clamp(0.5 + fPos.getZ(i) / 1.65, 0.01, 0.99)
      );
    }
    fUv.needsUpdate = true;

    const frisbeeMats = [];
    const frisbeeMat = trackMat(frisbeeMats, new THREE.MeshPhysicalMaterial({
      map: createFrisbeeTex(),
      color: 0xffffff,
      emissive: new THREE.Color('#1e3a8a'),
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.06,
      clearcoat: 0.90,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
    }), 0.97);
    const frisbeeRoot = new THREE.Group();
    const frisbeeSpin = new THREE.Mesh(frisbeeGeo, frisbeeMat);
    frisbeeRoot.add(frisbeeSpin);
    frisbeeRoot.scale.setScalar(0.95);
    this.skywardStages[0].add(frisbeeRoot);
    this.skyFrisbee = { root: frisbeeRoot, spinMesh: frisbeeSpin, mats: frisbeeMats };

    // Traditional Carved Eucalyptus Wood Boomerang with Classic Ochre/Cream/Terracotta Bands
    const createBoomerangTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 256, 128);
      g.addColorStop(0.0, '#7c2d12');
      g.addColorStop(0.45, '#b45309');
      g.addColorStop(0.85, '#9a3412');
      g.addColorStop(1.0, '#6c2710');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);

      // Rich wood-grain streaks
      ctx.strokeStyle = 'rgba(45, 18, 6, 0.30)';
      ctx.lineWidth = 1.6;
      for (let y = 4; y < 128; y += 7) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(80, y + Math.sin(y) * 5, 170, y - Math.cos(y) * 5, 256, y);
        ctx.stroke();
      }
      // Classic painted tip & elbow bands
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(28, 0, 12, 128);
      ctx.fillRect(214, 0, 12, 128);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(46, 0, 14, 128);
      ctx.fillRect(194, 0, 14, 128);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(118, 0, 20, 128);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const boomShape = new THREE.Shape();
    boomShape.moveTo(-0.78, -0.34);
    boomShape.quadraticCurveTo(-0.22,  0.34,  0.00,  0.36);
    boomShape.quadraticCurveTo( 0.22,  0.34,  0.78, -0.34);
    boomShape.quadraticCurveTo( 0.86, -0.44,  0.74, -0.50);
    boomShape.quadraticCurveTo( 0.64, -0.53,  0.54, -0.44);
    boomShape.quadraticCurveTo( 0.14,  0.06,  0.00,  0.08);
    boomShape.quadraticCurveTo(-0.14,  0.06, -0.54, -0.44);
    boomShape.quadraticCurveTo(-0.64, -0.53, -0.74, -0.50);
    boomShape.quadraticCurveTo(-0.86, -0.44, -0.78, -0.34);
    boomShape.closePath();

    const boomGeo = new THREE.ExtrudeGeometry(boomShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 3,
      curveSegments: 16,
    });
    boomGeo.center();
    const bPos = boomGeo.attributes.position;
    const bUv = boomGeo.attributes.uv;
    for (let i = 0; i < bPos.count; i++) {
      bUv.setXY(
        i,
        THREE.MathUtils.clamp((bPos.getX(i) + 0.86) / 1.72, 0.01, 0.99),
        THREE.MathUtils.clamp((bPos.getY(i) + 0.52) / 1.04, 0.01, 0.99)
      );
    }
    bUv.needsUpdate = true;

    const boomMats = [];
    const boomMat = trackMat(boomMats, new THREE.MeshPhysicalMaterial({
      map: createBoomerangTex(),
      color: 0xffffff,
      emissive: new THREE.Color('#7c2d12'),
      emissiveIntensity: 0.26,
      roughness: 0.36,
      metalness: 0.05,
      clearcoat: 0.65,
      clearcoatRoughness: 0.24,
    }), 0.97);
    const boomRoot = new THREE.Group();
    const boomSpin = new THREE.Mesh(boomGeo, boomMat);
    boomRoot.add(boomSpin);
    boomRoot.scale.setScalar(0.95);
    this.skywardStages[0].add(boomRoot);
    this.skyBoomerang = { root: boomRoot, spinMesh: boomSpin, mats: boomMats };

    // ------------------------------------------------------------
    // STAGE 2: THERMAL AIR — 3 Steered Delta-Wing Hang Gliders
    // ------------------------------------------------------------
    const createSailTex = (colA, colB, colC) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = colA;
      ctx.fillRect(0, 0, 256, 256);

      // Classic vivid chevron ripstop-nylon panels
      ctx.fillStyle = colB;
      ctx.beginPath();
      ctx.moveTo(128, 22);
      ctx.lineTo(256, 150);
      ctx.lineTo(256, 206);
      ctx.lineTo(128, 78);
      ctx.lineTo(0, 206);
      ctx.lineTo(0, 150);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = colC;
      ctx.beginPath();
      ctx.moveTo(128, 86);
      ctx.lineTo(256, 214);
      ctx.lineTo(256, 256);
      ctx.lineTo(128, 134);
      ctx.lineTo(0, 256);
      ctx.lineTo(0, 214);
      ctx.closePath();
      ctx.fill();

      // Subtle aerodynamic batten ribs
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.lineWidth = 2;
      for (const bx of [48, 82, 114, 142, 174, 208]) {
        ctx.beginPath();
        ctx.moveTo(bx, 10);
        ctx.lineTo(bx, 256);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // Sculpted Cambered Rogallo Delta Wing (+Z nose forward, ±X wingspan = 3.2, trailing edge scalloped)
    const buildDeltaSailGeo = () => {
      const segU = 18;
      const segV = 10;
      const verts = [];
      const uvs = [];
      const indices = [];
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV; // 0 = nose, 1 = trailing edge
        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU; // 0 = left tip, 0.5 = center keel, 1 = right tip
          const s = (u - 0.5) * 2.0; // -1..+1
          const absS = Math.abs(s);
          const halfSpan = 1.68;
          const x = s * halfSpan * (0.04 + 0.96 * v);
          // Swept leading edge + gentle curved swallow-tail trailing edge
          const zLead = 0.88 - absS * 1.48;
          const zTrail = -0.32 - absS * 0.62 + Math.sin(absS * Math.PI) * 0.20;
          const z = THREE.MathUtils.lerp(zLead, zTrail, v);
          // Natural Rogallo twin-lobe billow camber & slight anhedral wingtip droop
          const billow = Math.sin(absS * Math.PI) * Math.sin(v * Math.PI) * 0.20;
          const anhedral = -absS * absS * 0.14;
          const y = billow + anhedral;
          verts.push(x, y, z);
          uvs.push(u, 1.0 - v);
        }
      }
      const row = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = iv * row + iu;
          const b = a + 1;
          const c = a + row;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    const deltaSailGeo = buildDeltaSailGeo();
    const frameTubeGeo = (p1, p2, r = 0.018) => {
      const curve = new THREE.LineCurve3(p1, p2);
      return new THREE.TubeGeometry(curve, 2, r, 6, false);
    };
    const hgKeelGeo = frameTubeGeo(new THREE.Vector3(0, 0.02, 0.86), new THREE.Vector3(0, -0.02, -0.35), 0.020);
    const hgLeadLGeo = frameTubeGeo(new THREE.Vector3(0, 0.02, 0.86), new THREE.Vector3(-1.66, -0.14, -0.82), 0.020);
    const hgLeadRGeo = frameTubeGeo(new THREE.Vector3(0, 0.02, 0.86), new THREE.Vector3( 1.66, -0.14, -0.82), 0.020);
    const hgKingpostGeo = frameTubeGeo(new THREE.Vector3(0, 0.04, 0.18), new THREE.Vector3(0, 0.52, 0.12), 0.015);
    const hgDownLGeo = frameTubeGeo(new THREE.Vector3(0, 0.02, 0.22), new THREE.Vector3(-0.34, -0.56, 0.28), 0.014);
    const hgDownRGeo = frameTubeGeo(new THREE.Vector3(0, 0.02, 0.22), new THREE.Vector3( 0.34, -0.56, 0.28), 0.014);
    const hgBaseBarGeo = frameTubeGeo(new THREE.Vector3(-0.35, -0.56, 0.28), new THREE.Vector3(0.35, -0.56, 0.28), 0.015);
    const hgHarnessGeo = new THREE.CapsuleGeometry(0.082, 0.56, 6, 10);
    hgHarnessGeo.rotateX(Math.PI * 0.5);
    const hgHelmetGeo = new THREE.SphereGeometry(0.072, 10, 8);
    const hgVisorGeo = new THREE.SphereGeometry(0.062, 8, 6, 0, Math.PI, 0, Math.PI * 0.55);
    const hgArmGeo = new THREE.CylinderGeometry(0.018, 0.016, 0.34, 6);

    const gliderConfigs = [
      { colA: '#dc2626', colB: '#facc15', colC: '#f8fafc', suit: '#1e293b', helmet: '#f8fafc', dir:  1, baseY:  1.45, z: -4.8, speed: 1.55, scale: 1.04, phase: 0.0 },
      { colA: '#1d4ed8', colB: '#38bdf8', colC: '#fbbf24', suit: '#0f172a', helmet: '#f97316', dir: -1, baseY: -0.75, z: -6.2, speed: 1.38, scale: 0.94, phase: 2.2 },
      { colA: '#059669', colB: '#f97316', colC: '#fef3c7', suit: '#1e1b4b', helmet: '#fde047', dir:  1, baseY:  2.75, z: -7.6, speed: 1.25, scale: 0.86, phase: 4.1 },
    ];

    this.skyHangGliders = [];
    for (let i = 0; i < gliderConfigs.length; i++) {
      const gc = gliderConfigs[i];
      const mats = [];
      const sailMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        map: createSailTex(gc.colA, gc.colB, gc.colC),
        color: 0xffffff,
        emissive: new THREE.Color(gc.colA),
        emissiveIntensity: 0.24,
        roughness: 0.42,
        metalness: 0.05,
        sheen: 0.45,
        sheenColor: new THREE.Color('#ffffff'),
        side: THREE.DoubleSide,
      }), 0.94);

      const aluMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#cbd5e1'),
        emissive: new THREE.Color('#334155'),
        emissiveIntensity: 0.22,
        roughness: 0.28,
        metalness: 0.84,
      }), 0.96);

      const suitMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color(gc.suit),
        emissive: new THREE.Color('#0f172a'),
        emissiveIntensity: 0.18,
        roughness: 0.65,
        metalness: 0.12,
      }), 0.96);

      const helmetMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(gc.helmet),
        emissive: new THREE.Color(gc.helmet),
        emissiveIntensity: 0.20,
        roughness: 0.18,
        metalness: 0.12,
        clearcoat: 0.95,
      }), 0.97);

      const visorMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0f172a'),
        roughness: 0.08,
        metalness: 0.85,
        clearcoat: 1.0,
      }), 0.97);

      const root = new THREE.Group();
      const wingGroup = new THREE.Group();
      wingGroup.add(
        new THREE.Mesh(deltaSailGeo, sailMat),
        new THREE.Mesh(hgKeelGeo, aluMat),
        new THREE.Mesh(hgLeadLGeo, aluMat),
        new THREE.Mesh(hgLeadRGeo, aluMat),
        new THREE.Mesh(hgKingpostGeo, aluMat),
        new THREE.Mesh(hgDownLGeo, aluMat),
        new THREE.Mesh(hgDownRGeo, aluMat),
        new THREE.Mesh(hgBaseBarGeo, aluMat)
      );

      // Steered prone pilot suspended in cocoon harness gripping the triangular control bar
      const pilotGroup = new THREE.Group();
      pilotGroup.position.set(0, -0.54, -0.02);
      const harness = new THREE.Mesh(hgHarnessGeo, suitMat);
      harness.position.set(0, -0.02, -0.14);
      harness.rotation.x = 0.08;
      const helmet = new THREE.Mesh(hgHelmetGeo, helmetMat);
      helmet.position.set(0, 0.02, 0.23);
      const visor = new THREE.Mesh(hgVisorGeo, visorMat);
      visor.position.set(0, 0.02, 0.25);
      visor.rotation.y = Math.PI * 0.5;
      const armL = new THREE.Mesh(hgArmGeo, suitMat);
      armL.position.set(-0.14, -0.02, 0.20);
      armL.rotation.set(Math.PI * 0.48, 0, -0.45);
      const armR = new THREE.Mesh(hgArmGeo, suitMat);
      armR.position.set(0.14, -0.02, 0.20);
      armR.rotation.set(Math.PI * 0.48, 0, 0.45);
      const hangStrap = new THREE.Mesh(
        frameTubeGeo(new THREE.Vector3(0, 0.54, 0.14), new THREE.Vector3(0, 0.06, 0.02), 0.010),
        suitMat
      );
      pilotGroup.add(harness, helmet, visor, armL, armR, hangStrap);

      root.add(wingGroup, pilotGroup);
      root.scale.setScalar(gc.scale);
      this.skywardStages[1].add(root);
      this.skyHangGliders.push({ root, pilotGroup, mats, ...gc });
    }

    // ------------------------------------------------------------
    // STAGE 3: HIGH SKY — 5 Historical Floating Airships / Blimps
    //   1. Victorian Spindle Dirigible (1850s-1900s, Giffard / Santos-Dumont)
    //   2. Classic Rigid Zeppelin (1910s-1930s, Graf Zeppelin)
    //   3. WWI "Caquot" Sausage Observation Blimp (tri-lobe inflated tail)
    //   4. 1920s Semi-Rigid Arctic Airship (Norge — pointed nosecone & full keel)
    //   5. 1930s-40s Vintage Naval Patrol Blimp (K-Class outrigger nacelles)
    // ------------------------------------------------------------
    const createAirshipTex = (style, hullHex, stripeA, stripeB) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      if (style === 'victorian') {
        g.addColorStop(0.0, '#fbf3dc');
        g.addColorStop(0.48, hullHex);
        g.addColorStop(1.0, '#9c783c');
      } else if (style === 'caquot') {
        g.addColorStop(0.0, '#efe6ce');
        g.addColorStop(0.5, hullHex);
        g.addColorStop(1.0, '#8d7b56');
      } else {
        g.addColorStop(0.0, '#f8fafc');
        g.addColorStop(0.46, hullHex);
        g.addColorStop(1.0, '#8b9cb2');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);

      if (style === 'victorian') {
        // Fine Belle Epoque diamond suspension netting + vertical silk gores
        ctx.strokeStyle = 'rgba(92, 60, 24, 0.22)';
        ctx.lineWidth = 1.4;
        for (let x = -256; x < 768; x += 28) {
          ctx.beginPath();
          ctx.moveTo(x, 18);
          ctx.lineTo(x + 220, 238);
          ctx.moveTo(x + 220, 18);
          ctx.lineTo(x, 238);
          ctx.stroke();
        }
        // Ornamental crimson & gold equator sash
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 114, 512, 24);
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, 108, 512, 5);
        ctx.fillRect(0, 139, 512, 5);
      } else if (style === 'zeppelin') {
        // Classic rigid aluminum-dope longitudinal girder ribs + transverse frame rings
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.lineWidth = 2.0;
        for (let x = 0; x < 512; x += 512 / 18) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 256);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.14)';
        ctx.lineWidth = 1.5;
        for (let y = 24; y < 240; y += 22) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(512, y);
          ctx.stroke();
        }
        // Classic Graf Zeppelin crimson & gold bow/mid cheatlines + metallic nose cap
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 116, 512, 18);
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, 110, 512, 5);
        ctx.fillRect(0, 135, 512, 5);
        ctx.fillStyle = '#475569';
        ctx.fillRect(0, 0, 512, 14);
      } else if (style === 'caquot') {
        // Sewn WWI canvas fabric panels + vintage observation stripe & roundel accents
        ctx.strokeStyle = 'rgba(66, 52, 30, 0.18)';
        ctx.lineWidth = 1.6;
        for (let x = 0; x < 512; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 256);
          ctx.stroke();
        }
        for (let y = 32; y < 256; y += 36) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(512, y);
          ctx.stroke();
        }
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 88, 512, 16);
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, 106, 512, 8);
      } else if (style === 'semirigid') {
        // Sleek Arctic expedition linen gores + bold expedition stripe
        ctx.strokeStyle = 'rgba(30, 58, 138, 0.14)';
        ctx.lineWidth = 1.4;
        for (let x = 0; x < 512; x += 28) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 256);
          ctx.stroke();
        }
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 92, 512, 22);
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, 116, 512, 10);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(0, 0, 512, 20);
      } else {
        // Naval K-Class metallic silver-dope fabric + bold racing cheatlines & nose cap
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.15)';
        ctx.lineWidth = 1.5;
        for (let x = 0; x < 512; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 256);
          ctx.stroke();
        }
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 102, 512, 26);
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, 94, 512, 7);
        ctx.fillRect(0, 129, 512, 7);
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 0, 512, 24);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    // Helper: build lathe hull oriented with +Z = nose (u=1) and -Z = tail (u=0)
    const buildHullLathe = (zTail, zNose, radiusFn, radialSegs = 32, steps = 28) => {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const y = THREE.MathUtils.lerp(zTail, zNose, u);
        const r = Math.max(0.004, radiusFn(u));
        pts.push(new THREE.Vector2(r, y));
      }
      const geo = new THREE.LatheGeometry(pts, radialSegs);
      geo.rotateX(Math.PI * 0.5);
      return geo;
    };

    // Shared 5 distinct historical envelope geometries (all +Z = nose, -Z = tail)
    const victorianHullGeo = buildHullLathe(
      -2.05, 2.05,
      (u) => Math.pow(Math.sin(u * Math.PI), 0.88) * 0.62,
      28, 28
    );
    const zeppelinHullGeo = buildHullLathe(
      -2.85, 2.85,
      (u) => {
        const s = Math.abs(u * 2.0 - 1.0); // 0 at mid, 1 at tips
        return Math.pow(Math.max(0, 1.0 - Math.pow(s, 3.15)), 0.48) * 0.60;
      },
      18, 32 // 18-sided rigid girder facet look
    );
    const caquotHullGeo = buildHullLathe(
      -1.62, 1.52,
      (u) => {
        // Plump blunt-nosed sausage envelope
        const base = Math.sin(Math.pow(1.0 - u, 0.66) * Math.PI);
        return Math.pow(Math.max(0, base), 0.72) * 0.66;
      },
      28, 26
    );
    const semirigidHullGeo = buildHullLathe(
      -2.20, 2.02,
      (u) => Math.sin(Math.pow(1.0 - u, 0.76) * Math.PI) * 0.64,
      30, 28
    );
    const navalHullGeo = buildHullLathe(
      -2.05, 1.75,
      (u) => Math.sin(Math.pow(1.0 - u, 0.72) * Math.PI) * 0.76,
      32, 26
    );

    // Swept Airship Tail Fin (Naval K-Class & Semi-Rigid — swept aft along -Z)
    const finShape = new THREE.Shape();
    finShape.moveTo(0.0, 0.0);
    finShape.lineTo(-0.78, 0.12);
    finShape.lineTo(-0.88, 0.64);
    finShape.lineTo(-0.22, 0.58);
    finShape.lineTo(0.18, 0.08);
    finShape.closePath();
    const blimpFinGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    blimpFinGeo.translate(0, 0, -0.016);
    blimpFinGeo.rotateY(-Math.PI * 0.5); // Align fin length & sweep aft along -Z

    // Classic Rigid Zeppelin Tail Fin (long crisp squared-off cruciform stabilizer)
    const zepFinShape = new THREE.Shape();
    zepFinShape.moveTo(0.18, 0.0);
    zepFinShape.lineTo(-0.88, 0.0);
    zepFinShape.lineTo(-0.92, 0.56);
    zepFinShape.lineTo(-0.18, 0.52);
    zepFinShape.lineTo(0.32, 0.06);
    zepFinShape.closePath();
    const zepFinGeo = new THREE.ExtrudeGeometry(zepFinShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    zepFinGeo.translate(0, 0, -0.014);
    zepFinGeo.rotateY(-Math.PI * 0.5);

    // Victorian Triangular Canvas Sail Rudder (swept aft along -Z)
    const sailRudderShape = new THREE.Shape();
    sailRudderShape.moveTo(0.0, 0.24);
    sailRudderShape.lineTo(-0.74, 0.44);
    sailRudderShape.lineTo(-0.62, -0.34);
    sailRudderShape.lineTo(0.0, -0.14);
    sailRudderShape.closePath();
    const sailRudderGeo = new THREE.ExtrudeGeometry(sailRudderShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    sailRudderGeo.translate(0, 0, -0.011);
    sailRudderGeo.rotateY(-Math.PI * 0.5);

    // WWI Caquot Inflated Pillowy Stabilizer Lobe (narrow leading root at +Z, plump inflated pillow aft at -Z!)
    const caquotLobeGeo = buildHullLathe(
      -0.70, 0.56,
      (u) => Math.sin(Math.pow(u, 0.74) * Math.PI) * 0.26,
      16, 16
    );
    caquotLobeGeo.scale(0.84, 1.08, 1.0);

    // 1920s Semi-Rigid Full-Length Underside Structural Keel Spine (along Z)
    const keelShape = new THREE.Shape();
    keelShape.moveTo(1.70, 0.0);
    keelShape.lineTo(1.38, -0.24);
    keelShape.lineTo(-1.25, -0.24);
    keelShape.lineTo(-1.68, -0.02);
    keelShape.lineTo(0.0, 0.04);
    keelShape.closePath();
    const semirigidKeelGeo = new THREE.ExtrudeGeometry(keelShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    semirigidKeelGeo.translate(0, 0, -0.07);
    semirigidKeelGeo.rotateY(-Math.PI * 0.5); // +X -> +Z, -X -> -Z

    // Shared gondola, boat, basket, nacelle & propeller geometries
    const gondolaGeo = new THREE.CapsuleGeometry(0.145, 0.62, 6, 12);
    gondolaGeo.rotateX(Math.PI * 0.5);
    gondolaGeo.scale(0.85, 0.92, 1.0);
    const windowStripGeo = new THREE.BoxGeometry(0.26, 0.075, 0.50);
    const nacelleGeo = new THREE.CylinderGeometry(0.042, 0.052, 0.22, 8);
    nacelleGeo.rotateX(Math.PI * 0.5);
    const propBladeGeo = new THREE.BoxGeometry(0.22, 0.024, 0.008);
    const bigPropBladeGeo = new THREE.BoxGeometry(0.36, 0.034, 0.010);
    const riggingCableGeo = new THREE.CylinderGeometry(0.009, 0.009, 1.0, 5);
    const vicBoatGeo = buildHullLathe(
      -0.66, 0.68,
      (u) => Math.sin(u * Math.PI) * 0.16,
      12, 12
    );
    vicBoatGeo.scale(1.0, 0.72, 1.0);
    const basketGeo = new THREE.CylinderGeometry(0.15, 0.11, 0.22, 10);
    const noseConeGeo = new THREE.ConeGeometry(0.23, 0.44, 18);
    noseConeGeo.rotateX(Math.PI * 0.5); // Point tip along +Z
    const outriggerGeo = new THREE.BoxGeometry(0.76, 0.035, 0.11);

    const blimpConfigs = [
      {
        kind: 'victorian',
        hullHex: '#e6ca8e', stripeA: '#991b1b', stripeB: '#f59e0b', finHex: '#f5e6c4',
        dir: 1, baseY: 2.05, z: -5.6, scale: 0.98, speed: 0.64, phase: 0.08,
      },
      {
        kind: 'zeppelin',
        hullHex: '#dce3ec', stripeA: '#b91c1c', stripeB: '#facc15', finHex: '#cbd5e1',
        dir: -1, baseY: 0.65, z: -6.8, scale: 1.08, speed: 0.58, phase: 0.28,
      },
      {
        kind: 'caquot',
        hullHex: '#d8c8a2', stripeA: '#9f1239', stripeB: '#1e3a8a', finHex: '#cbb88d',
        dir: 1, baseY: -1.75, z: -5.2, scale: 0.92, speed: 0.70, phase: 0.48,
      },
      {
        kind: 'semirigid',
        hullHex: '#e2ecf7', stripeA: '#1d4ed8', stripeB: '#dc2626', finHex: '#1e3a8a',
        dir: -1, baseY: 2.60, z: -7.8, scale: 0.98, speed: 0.62, phase: 0.68,
      },
      {
        kind: 'naval',
        hullHex: '#e2e8f0', stripeA: '#1d4ed8', stripeB: '#facc15', finHex: '#1e40af',
        dir: 1, baseY: -0.58, z: -4.8, scale: 1.04, speed: 0.74, phase: 0.86,
      },
    ];

    this.skyBlimps = [];
    for (let i = 0; i < blimpConfigs.length; i++) {
      const bc = blimpConfigs[i];
      const mats = [];
      const isFabricMatte = bc.kind === 'victorian' || bc.kind === 'caquot';
      const hullMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        map: createAirshipTex(bc.kind, bc.hullHex, bc.stripeA, bc.stripeB),
        color: 0xffffff,
        emissive: new THREE.Color(isFabricMatte ? '#42331f' : '#334155'),
        emissiveIntensity: 0.22,
        roughness: isFabricMatte ? 0.62 : 0.30,
        metalness: isFabricMatte ? 0.08 : 0.36,
        clearcoat: isFabricMatte ? 0.14 : 0.58,
        clearcoatRoughness: 0.28,
      }), 0.96);

      const finMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color(bc.finHex),
        emissive: new THREE.Color(bc.finHex),
        emissiveIntensity: 0.22,
        roughness: isFabricMatte ? 0.66 : 0.40,
        metalness: isFabricMatte ? 0.06 : 0.28,
      }), 0.96);

      const darkTrimMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color(bc.kind === 'victorian' ? '#78350f' : (bc.kind === 'caquot' ? '#92400e' : '#334155')),
        emissive: new THREE.Color(bc.kind === 'victorian' ? '#451a03' : '#1e293b'),
        emissiveIntensity: 0.24,
        roughness: bc.kind === 'victorian' ? 0.52 : 0.34,
        metalness: bc.kind === 'victorian' ? 0.24 : 0.56,
      }), 0.96);

      const brassMetalMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color(bc.kind === 'victorian' || bc.kind === 'caquot' ? '#d97706' : '#cbd5e1'),
        emissive: new THREE.Color(bc.kind === 'victorian' ? '#92400e' : '#475569'),
        emissiveIntensity: 0.24,
        roughness: 0.26,
        metalness: 0.82,
      }), 0.96);

      const cabinGlowMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#fef08a'),
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 1.4,
        roughness: 0.15,
        metalness: 0.10,
      }), 0.96);

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      const props = [];
      let rudderPivot = null;

      if (bc.kind === 'victorian') {
        // 1. VICTORIAN SPINDLE DIRIGIBLE (double-pointed hull, boat gondola, rigging, sail rudder, big stern prop)
        root.add(new THREE.Mesh(victorianHullGeo, hullMat));

        // Wooden keel beam + boat-hull gondola suspended underneath
        const keelBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 2.25), darkTrimMat);
        keelBar.position.set(0, -0.78, -0.04);
        const boat = new THREE.Mesh(vicBoatGeo, darkTrimMat);
        boat.position.set(0, -0.94, 0.06);
        const brassRail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.82), brassMetalMat);
        brassRail.position.set(0, -0.84, 0.06);
        // Warm brass steam-boiler lantern glow amidships
        const boilerGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.18, 10), cabinGlowMat);
        boilerGlow.position.set(0, -0.80, 0.12);
        const smokestack = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 0.26, 8), brassMetalMat);
        smokestack.position.set(0, -0.66, 0.06);
        root.add(keelBar, boat, brassRail, boilerGlow, smokestack);

        // Angled rigging lines linking envelope net to wooden keel
        const rigOffsets = [
          [-0.95, 0.18], [-0.45, 0.24], [0.05, 0.26], [0.55, 0.24], [1.00, 0.16]
        ];
        for (let rIdx = 0; rIdx < rigOffsets.length; rIdx++) {
          const [rz, rx] = rigOffsets[rIdx];
          for (const side of [-1, 1]) {
            const cable = new THREE.Mesh(riggingCableGeo, brassMetalMat);
            cable.scale.set(1, 0.56, 1);
            cable.position.set(side * rx * 0.55, -0.54, rz);
            cable.rotation.z = side * 0.28;
            root.add(cable);
          }
        }

        // Classic triangular stretched-canvas rudder at stern
        rudderPivot = new THREE.Group();
        rudderPivot.position.set(0, -0.52, -1.26);
        const sailRudder = new THREE.Mesh(sailRudderGeo, finMat);
        rudderPivot.add(sailRudder);
        root.add(rudderPivot);

        // Big 2-blade varnished wood stern propeller behind the boat keel
        const propPivot = new THREE.Group();
        propPivot.position.set(0, -0.86, -1.20);
        const b1 = new THREE.Mesh(bigPropBladeGeo, darkTrimMat);
        const b2 = new THREE.Mesh(bigPropBladeGeo, darkTrimMat);
        b2.rotation.z = Math.PI * 0.5;
        propPivot.add(b1, b2);
        root.add(propPivot);
        props.push(propPivot);

      } else if (bc.kind === 'zeppelin') {
        // 2. CLASSIC RIGID ZEPPELIN (long ribbed cigar, forward control car, 4 side engine pods, crisp cruciform fins)
        root.add(new THREE.Mesh(zeppelinHullGeo, hullMat));

        // 4 Crisp Rigid Cruciform Tail Fins
        for (let f = 0; f < 4; f++) {
          const finHolder = new THREE.Group();
          finHolder.position.set(0, 0, -1.86);
          finHolder.rotation.z = (f * Math.PI) / 2;
          const fin = new THREE.Mesh(zepFinGeo, finMat);
          fin.position.set(0, 0.16, 0);
          finHolder.add(fin);
          root.add(finHolder);
        }

        // Forward control car tucked under nose with glowing panoramic bridge
        const ctrlCar = new THREE.Mesh(gondolaGeo, darkTrimMat);
        ctrlCar.scale.set(0.88, 0.80, 1.05);
        ctrlCar.position.set(0, -0.64, 1.32);
        const bridgeWin = new THREE.Mesh(windowStripGeo, cabinGlowMat);
        bridgeWin.scale.set(0.92, 0.86, 0.92);
        bridgeWin.position.set(0, -0.62, 1.38);
        root.add(ctrlCar, bridgeWin);

        // 2 pairs of streamlined side engine gondolas + spinning pusher props
        for (const ez of [0.18, -0.96]) {
          for (const sx of [-0.52, 0.52]) {
            const pod = new THREE.Mesh(nacelleGeo, brassMetalMat);
            pod.scale.set(1.25, 1.25, 1.35);
            pod.position.set(sx, -0.44, ez);
            const strut = new THREE.Mesh(riggingCableGeo, darkTrimMat);
            strut.scale.set(1.4, 0.34, 1.4);
            strut.position.set(sx * 0.72, -0.34, ez);
            strut.rotation.z = sx > 0 ? 0.62 : -0.62;
            const propPivot = new THREE.Group();
            propPivot.position.set(sx, -0.44, ez - 0.18);
            const b1 = new THREE.Mesh(propBladeGeo, brassMetalMat);
            const b2 = new THREE.Mesh(propBladeGeo, brassMetalMat);
            b2.rotation.z = Math.PI * 0.5;
            propPivot.add(b1, b2);
            root.add(pod, strut, propPivot);
            props.push(propPivot);
          }
        }

      } else if (bc.kind === 'caquot') {
        // 3. WWI "CAQUOT" SAUSAGE OBSERVATION BLIMP (blunt sausage + 3 big inflated tail lobes + wicker basket)
        root.add(new THREE.Mesh(caquotHullGeo, hullMat));

        // 3 Huge Inflated Pillowy Stabilizer Lobes in authentic inverted-Y (bottom + upper-left + upper-right)
        const lobeAngles = [Math.PI, Math.PI / 3, -Math.PI / 3];
        for (let l = 0; l < lobeAngles.length; l++) {
          const lobeHolder = new THREE.Group();
          lobeHolder.position.set(0, 0, -1.16);
          lobeHolder.rotation.z = lobeAngles[l];
          const lobe = new THREE.Mesh(caquotLobeGeo, finMat);
          lobe.position.set(0, 0.50, -0.10);
          lobe.rotation.x = 0.16; // Gently flares outward toward aft tail
          lobeHolder.add(lobe);
          root.add(lobeHolder);
        }

        // Hanging Wicker Observation Basket + warm observer lantern + 4 suspension ropes
        const basket = new THREE.Mesh(basketGeo, darkTrimMat);
        basket.position.set(0, -1.12, 0.24);
        const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 6, 12), brassMetalMat);
        basketRim.rotation.x = Math.PI * 0.5;
        basketRim.position.set(0, -1.01, 0.24);
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cabinGlowMat);
        lantern.position.set(0, -0.96, 0.24);
        root.add(basket, basketRim, lantern);

        for (const [cx, cz] of [[-0.12, 0.12], [0.12, 0.12], [-0.12, 0.36], [0.12, 0.36]]) {
          const rope = new THREE.Mesh(riggingCableGeo, brassMetalMat);
          rope.scale.set(0.95, 0.56, 0.95);
          rope.position.set(cx * 1.45, -0.78, cz);
          rope.rotation.z = cx > 0 ? -0.22 : 0.22;
          root.add(rope);
        }

        // Compact rear engine nacelle + pusher prop below aft belly
        const rearNac = new THREE.Mesh(nacelleGeo, darkTrimMat);
        rearNac.position.set(0, -0.68, -0.32);
        const propPivot = new THREE.Group();
        propPivot.position.set(0, -0.68, -0.45);
        const b1 = new THREE.Mesh(propBladeGeo, brassMetalMat);
        const b2 = new THREE.Mesh(propBladeGeo, brassMetalMat);
        b2.rotation.z = Math.PI * 0.5;
        propPivot.add(b1, b2);
        root.add(rearNac, propPivot);
        props.push(propPivot);

      } else if (bc.kind === 'semirigid') {
        // 4. 1920s SEMI-RIGID ARCTIC AIRSHIP (Norge — pointed metal nose cone + full-length keel spine)
        root.add(new THREE.Mesh(semirigidHullGeo, hullMat));

        // Signature Pointed Metallic Nose Cone seated seamlessly at +Z
        const noseCone = new THREE.Mesh(noseConeGeo, brassMetalMat);
        noseCone.position.set(0, 0, 1.98);
        root.add(noseCone);

        // Full-Length Underside Structural Keel Ridge + integrated forward command cabin
        const keel = new THREE.Mesh(semirigidKeelGeo, brassMetalMat);
        keel.position.set(0, -0.56, 0.0);
        const cabin = new THREE.Mesh(gondolaGeo, darkTrimMat);
        cabin.scale.set(0.84, 0.78, 0.92);
        cabin.position.set(0, -0.78, 0.52);
        const win = new THREE.Mesh(windowStripGeo, cabinGlowMat);
        win.scale.set(0.86, 0.80, 0.86);
        win.position.set(0, -0.76, 0.56);
        root.add(keel, cabin, win);

        // 4 Slept Cruciform Tail Fins
        for (let f = 0; f < 4; f++) {
          const finHolder = new THREE.Group();
          finHolder.position.set(0, 0, -1.28);
          finHolder.rotation.z = (f * Math.PI) / 2;
          const fin = new THREE.Mesh(blimpFinGeo, finMat);
          fin.scale.set(0.92, 0.88, 0.94);
          fin.position.set(0, 0.14, 0);
          finHolder.add(fin);
          root.add(finHolder);
        }

        // Twin mid-aft outboard engine pods along the keel
        for (const sx of [-0.30, 0.30]) {
          const nac = new THREE.Mesh(nacelleGeo, darkTrimMat);
          nac.position.set(sx, -0.76, -0.42);
          const propPivot = new THREE.Group();
          propPivot.position.set(sx, -0.76, -0.55);
          const b1 = new THREE.Mesh(propBladeGeo, brassMetalMat);
          const b2 = new THREE.Mesh(propBladeGeo, brassMetalMat);
          b2.rotation.z = Math.PI * 0.5;
          propPivot.add(b1, b2);
          root.add(nac, propPivot);
          props.push(propPivot);
        }

      } else {
        // 5. 1930s-40s VINTAGE NAVAL PATROL BLIMP (K-Class — plump teardrop, outrigger engine wing stubs & retro fins)
        root.add(new THREE.Mesh(navalHullGeo, hullMat));

        // 4 Cruciform tail stabilizer fins (swept cleanly aft along -Z)
        for (let f = 0; f < 4; f++) {
          const finHolder = new THREE.Group();
          finHolder.position.set(0, 0, -1.16);
          finHolder.rotation.z = (f * Math.PI) / 2;
          const fin = new THREE.Mesh(blimpFinGeo, finMat);
          fin.position.set(0, 0.18, 0);
          finHolder.add(fin);
          root.add(finHolder);
        }

        // Under-slung enclosed patrol control car + warm panoramic windows + twin K-Class outrigger wing stubs
        const gondola = new THREE.Mesh(gondolaGeo, darkTrimMat);
        gondola.position.set(0, -0.78, 0.18);
        const winStrip = new THREE.Mesh(windowStripGeo, cabinGlowMat);
        winStrip.position.set(0, -0.75, 0.22);
        const outriggerWing = new THREE.Mesh(outriggerGeo, brassMetalMat);
        outriggerWing.position.set(0, -0.76, 0.04);
        root.add(gondola, winStrip, outriggerWing);

        for (const sx of [-0.36, 0.36]) {
          const nac = new THREE.Mesh(nacelleGeo, darkTrimMat);
          nac.scale.set(1.15, 1.15, 1.18);
          nac.position.set(sx, -0.76, 0.04);
          const propPivot = new THREE.Group();
          propPivot.position.set(sx, -0.76, 0.18); // Classic K-Class forward tractor props!
          const b1 = new THREE.Mesh(propBladeGeo, brassMetalMat);
          const b2 = new THREE.Mesh(propBladeGeo, brassMetalMat);
          b2.rotation.z = Math.PI * 0.5;
          propPivot.add(b1, b2);
          root.add(nac, propPivot);
          props.push(propPivot);
        }
      }

      root.scale.setScalar(bc.scale);
      this.skywardStages[2].add(root);
      this.skyBlimps.push({ root, props, rudderPivot, mats, ...bc });
    }

    // ------------------------------------------------------------
    // STAGE 4: LOW ORBIT — 3 Satellites (Revolving, Floating, Falling)
    // ------------------------------------------------------------
    const createKaptonFoilTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, 0, 256, 256);
      // Crinkled metallic gold-foil facets
      for (let i = 0; i < 320; i++) {
        const x = (i * 67) % 256;
        const y = (i * 43) % 256;
        const s = 12 + (i % 18);
        ctx.fillStyle = i % 3 === 0
          ? 'rgba(254, 240, 138, 0.48)'
          : (i % 3 === 1 ? 'rgba(180, 83, 9, 0.42)' : 'rgba(245, 158, 11, 0.45)');
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + s, y + (i % 9) - 4);
        ctx.lineTo(x + s * 0.4, y + s);
        ctx.closePath();
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const createSolarArrayTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 256, 128);
      g.addColorStop(0.0, '#0f172a');
      g.addColorStop(0.35, '#1d4ed8');
      g.addColorStop(0.7, '#1e3a8a');
      g.addColorStop(1.0, '#2563eb');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);

      // Photovoltaic silicon cell grid + bright silver busbars
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.62)';
      ctx.lineWidth = 2.0;
      for (let x = 0; x <= 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 128);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1.6;
      for (let y = 0; y <= 128; y += 21.3) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const kaptonTex = createKaptonFoilTex();
    const solarTex = createSolarArrayTex();

    // Shared satellite geometries
    const satDishPts = [
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.14,  0.025),
      new THREE.Vector2(0.28,  0.095),
      new THREE.Vector2(0.38,  0.195),
    ];
    const satDishGeo = new THREE.LatheGeometry(satDishPts, 20);
    const satFeedGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.24, 6);
    const satPanelGeo = new THREE.BoxGeometry(1.18, 0.026, 0.44);
    const satBoomGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.52, 6);
    satBoomGeo.rotateZ(Math.PI * 0.5);
    const satBusOctGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.52, 8);
    const satTubeGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.96, 18);
    satTubeGeo.rotateZ(Math.PI * 0.5);
    const satCubeGeo = new THREE.BoxGeometry(0.38, 0.38, 0.38);

    const satConfigs = [
      { kind: 'revolving', scale: 1.06, baseZ: -5.2, phase: 0.0 },
      { kind: 'floating',  scale: 1.00, baseZ: -6.4, phase: 2.1 },
      { kind: 'falling',   scale: 0.88, baseZ: -4.8, phase: 4.0 },
    ];

    this.skySatellites = [];
    for (let i = 0; i < satConfigs.length; i++) {
      const sc = satConfigs[i];
      const mats = [];

      const goldFoilMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        map: kaptonTex,
        color: 0xffffff,
        emissive: new THREE.Color('#92400e'),
        emissiveIntensity: 0.30,
        roughness: 0.28,
        metalness: 0.86,
        clearcoat: 0.45,
      }), 0.97);

      const solarMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        map: solarTex,
        color: 0xffffff,
        emissive: new THREE.Color('#1e40af'),
        emissiveIntensity: 0.34,
        roughness: 0.16,
        metalness: 0.55,
        clearcoat: 0.92,
      }), 0.96);

      const silverMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#e2e8f0'),
        emissive: new THREE.Color('#334155'),
        emissiveIntensity: 0.22,
        roughness: 0.26,
        metalness: 0.84,
      }), 0.97);

      const dishMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#f8fafc'),
        emissive: new THREE.Color('#475569'),
        emissiveIntensity: 0.24,
        roughness: 0.34,
        metalness: 0.18,
        side: THREE.DoubleSide,
      }), 0.96);

      const lensGlowMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#38bdf8'),
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 1.25,
        roughness: 0.12,
        metalness: 0.40,
      }), 0.96);

      const root = new THREE.Group();
      const spinGroup = new THREE.Group();
      root.add(spinGroup);

      if (sc.kind === 'revolving') {
        // Communications Satellite: gold octagonal bus + twin long blue solar arrays + white parabolic dish
        const bus = new THREE.Mesh(satBusOctGeo, goldFoilMat);
        const boomL = new THREE.Mesh(satBoomGeo, silverMat);
        boomL.position.set(-0.52, 0, 0);
        const boomR = new THREE.Mesh(satBoomGeo, silverMat);
        boomR.position.set( 0.52, 0, 0);
        const panelL = new THREE.Mesh(satPanelGeo, solarMat);
        panelL.position.set(-1.12, 0, 0);
        const panelR = new THREE.Mesh(satPanelGeo, solarMat);
        panelR.position.set( 1.12, 0, 0);
        const dish = new THREE.Mesh(satDishGeo, dishMat);
        dish.position.set(0, 0.26, 0);
        const feed = new THREE.Mesh(satFeedGeo, silverMat);
        feed.position.set(0, 0.39, 0);
        const sensor = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), lensGlowMat);
        sensor.position.set(0, -0.28, 0.16);
        spinGroup.add(bus, boomL, boomR, panelL, panelR, dish, feed, sensor);
      } else if (sc.kind === 'floating') {
        // Orbital Space Telescope (Hubble-inspired silver & gold cylinder + open aperture + twin solar wings)
        const barrel = new THREE.Mesh(satTubeGeo, silverMat);
        const goldCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 16), goldFoilMat);
        goldCollar.rotation.z = Math.PI * 0.5;
        goldCollar.position.set(-0.22, 0, 0);
        const apertureDoor = new THREE.Mesh(new THREE.CircleGeometry(0.23, 18), silverMat);
        apertureDoor.position.set(0.54, 0.22, 0);
        apertureDoor.rotation.set(0, Math.PI * 0.5, 0.55);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.19, 16), lensGlowMat);
        lens.position.set(0.49, 0, 0);
        lens.rotation.y = Math.PI * 0.5;
        const p1 = new THREE.Mesh(satPanelGeo, solarMat);
        p1.position.set(0.04, 0, 0.78);
        p1.rotation.y = Math.PI * 0.5;
        p1.scale.set(0.88, 1, 0.72);
        const p2 = new THREE.Mesh(satPanelGeo, solarMat);
        p2.position.set(0.04, 0, -0.78);
        p2.rotation.y = Math.PI * 0.5;
        p2.scale.set(0.88, 1, 0.72);
        spinGroup.add(barrel, goldCollar, apertureDoor, lens, p1, p2);
      } else {
        // Gently Tumbling / Falling Reentry CubeSat with angled solar paddles & warm atmospheric glow
        const core = new THREE.Mesh(satCubeGeo, goldFoilMat);
        const pL = new THREE.Mesh(satPanelGeo, solarMat);
        pL.position.set(-0.74, 0.04, 0);
        pL.scale.set(0.68, 1, 0.72);
        pL.rotation.x = 0.35;
        const pR = new THREE.Mesh(satPanelGeo, solarMat);
        pR.position.set( 0.74, -0.04, 0);
        pR.scale.set(0.68, 1, 0.72);
        pR.rotation.x = -0.35;
        const dish = new THREE.Mesh(satDishGeo, dishMat);
        dish.position.set(0, 0.19, 0);
        dish.scale.setScalar(0.62);
        const glowMat = trackMat(mats, new THREE.SpriteMaterial({
          map: this.glowTex,
          color: new THREE.Color('#fb923c'),
          blending: THREE.AdditiveBlending,
        }), 0.45);
        const reentryHalo = new THREE.Sprite(glowMat);
        reentryHalo.scale.set(1.6, 1.6, 1);
        spinGroup.add(core, pL, pR, dish);
        root.add(reentryHalo);
        sc.reentryHalo = reentryHalo;
        sc.reentryMat = glowMat;
      }

      root.scale.setScalar(sc.scale);
      this.skywardStages[3].add(root);
      this.skySatellites.push({ root, spinGroup, mats, ...sc });
    }

    // ------------------------------------------------------------
    // STAGE 5: LUNAR ASCENT — Glowing 3D Moon + 3 Classic Rocket Ships
    // ------------------------------------------------------------
    const createLunarTex = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');
      // Soft silver-ivory lunar regolith base
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0.0, '#e5e7eb');
      bg.addColorStop(0.5, '#f3f4f6');
      bg.addColorStop(1.0, '#d1d5db');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      // Authentic dark basaltic lunar maria (Sea of Tranquility, Imbrium, Serenitatis, Procellarum)
      const maria = [
        [170, 96, 54, 42], [238, 112, 46, 36], [282, 134, 40, 32],
        [124, 132, 48, 52], [216, 76, 34, 24], [335, 116, 26, 22],
      ];
      for (const [mx, my, rx, ry] of maria) {
        const mg = ctx.createRadialGradient(mx, my, 4, mx, my, Math.max(rx, ry));
        mg.addColorStop(0.0, 'rgba(100, 116, 139, 0.56)');
        mg.addColorStop(0.65, 'rgba(107, 114, 128, 0.36)');
        mg.addColorStop(1.0, 'rgba(148, 163, 184, 0.0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(mx, my, rx, ry, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      // Sculpted lunar craters with sunlit rims & shadowed bowls
      for (let i = 0; i < 95; i++) {
        const cx = (i * 97 + 23) % 512;
        const cy = 20 + ((i * 59) % 216);
        const r = 2.5 + (i % 7) * 2.2;
        ctx.fillStyle = 'rgba(71, 85, 105, 0.24)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(cx - r * 0.14, cy - r * 0.14, r * 0.92, -0.8, 2.2);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const moonMats = [];
    const moonMat = trackMat(moonMats, new THREE.MeshStandardMaterial({
      map: createLunarTex(),
      color: new THREE.Color('#fffbeb'),
      emissive: new THREE.Color('#fef3c7'),
      emissiveIntensity: 0.44,
      roughness: 0.86,
      metalness: 0.02,
    }), 0.96);
    const moonHaloMat = trackMat(moonMats, new THREE.SpriteMaterial({
      map: this.glowTex,
      color: new THREE.Color('#fef3c7'),
      blending: THREE.AdditiveBlending,
    }), 0.52);

    this.skywardMoonGroup = new THREE.Group();
    const moonSphere = new THREE.Mesh(new THREE.SphereGeometry(1.58, 32, 24), moonMat);
    const moonHalo = new THREE.Sprite(moonHaloMat);
    moonHalo.scale.set(6.4, 6.4, 1);
    moonHalo.position.z = -0.4;
    this.skywardMoonGroup.add(moonHalo, moonSphere);
    this.skywardMoonGroup.visible = false;
    this.skywardGroup.add(this.skywardMoonGroup);
    this.skyMoon = { group: this.skywardMoonGroup, sphere: moonSphere, mats: moonMats };

    // Classic-Modern Gleaming Ivory & Crimson Rocket Ships (+Z nose forward for clean tangent alignment!)
    const createRocketHullTex = (accentHex, stripeHex) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 256, 256);

      // Glossy crimson nosecone cap (top of canvas = v=1 = nose tip)
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 256, 56);
      // Classic Saturn/Apollo interstage racing stripe + black/white roll-check band
      ctx.fillStyle = stripeHex;
      ctx.fillRect(0, 142, 256, 18);
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = (x / 32) % 2 === 0 ? '#0f172a' : '#f8fafc';
        ctx.fillRect(x, 160, 32, 16);
      }
      // Aft skirt trim band
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 224, 256, 32);

      // Subtle vertical fuselage panel lines
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.lineWidth = 1.2;
      for (let x = 0; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 56);
        ctx.lineTo(x, 224);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    // Sculpted Ogive Rocket Body (Lathe along Y rotated +PI/2 around X so +Z = pointed nose!)
    const rocketPts = [
      new THREE.Vector2(0.14,  -0.82), // aft engine skirt
      new THREE.Vector2(0.22,  -0.68),
      new THREE.Vector2(0.26,  -0.25),
      new THREE.Vector2(0.25,   0.28),
      new THREE.Vector2(0.20,   0.64),
      new THREE.Vector2(0.11,   0.92),
      new THREE.Vector2(0.004,  1.12), // pointed nosecone
    ];
    const rocketBodyGeo = new THREE.LatheGeometry(rocketPts, 24);
    rocketBodyGeo.rotateX(Math.PI * 0.5);

    const rocketNozzleGeo = new THREE.CylinderGeometry(0.10, 0.17, 0.22, 14, 1, true);
    rocketNozzleGeo.rotateX(Math.PI * 0.5);

    const rFinShape = new THREE.Shape();
    rFinShape.moveTo(0.0,  0.18);
    rFinShape.lineTo(0.32, -0.26);
    rFinShape.lineTo(0.28, -0.44);
    rFinShape.lineTo(0.0,  -0.26);
    rFinShape.closePath();
    const rocketFinGeo = new THREE.ExtrudeGeometry(rFinShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    rocketFinGeo.translate(0, 0, -0.012);
    rocketFinGeo.rotateX(Math.PI * 0.5); // Align fin sweep backward along -Z, extending outward along +X

    const portholeRimGeo = new THREE.TorusGeometry(0.082, 0.018, 8, 18);
    const portholeGlassGeo = new THREE.SphereGeometry(0.078, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const plumeOuterGeo = new THREE.ConeGeometry(0.22, 1.35, 14, 1, true);
    plumeOuterGeo.rotateX(-Math.PI * 0.5);
    plumeOuterGeo.translate(0, 0, -0.68);
    const plumeCoreGeo = new THREE.ConeGeometry(0.11, 0.85, 12, 1, true);
    plumeCoreGeo.rotateX(-Math.PI * 0.5);
    plumeCoreGeo.translate(0, 0, -0.44);

    const rocketConfigs = [
      { accent: '#dc2626', stripe: '#f59e0b', startX:  5.8, startY: -5.4, ctrlX:  1.4, ctrlY: -0.6, startZ: -3.6, scale: 1.04, offset: 0.00 },
      { accent: '#2563eb', stripe: '#facc15', startX:  1.8, startY: -5.8, ctrlX: -1.8, ctrlY: -1.4, startZ: -4.8, scale: 0.92, offset: 0.34 },
      { accent: '#ea580c', stripe: '#38bdf8', startX: -3.4, startY: -5.6, ctrlX: -6.8, ctrlY: -0.8, startZ: -5.6, scale: 0.88, offset: 0.67 },
    ];

    this.skyRockets = [];
    for (let i = 0; i < rocketConfigs.length; i++) {
      const rc = rocketConfigs[i];
      const mats = [];

      const hullMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        map: createRocketHullTex(rc.accent, rc.stripe),
        color: 0xffffff,
        emissive: new THREE.Color('#334155'),
        emissiveIntensity: 0.24,
        roughness: 0.24,
        metalness: 0.18,
        clearcoat: 0.90,
        clearcoatRoughness: 0.14,
      }), 0.98);

      const finMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(rc.accent),
        emissive: new THREE.Color(rc.accent),
        emissiveIntensity: 0.28,
        roughness: 0.28,
        metalness: 0.22,
        clearcoat: 0.82,
      }), 0.98);

      const nozzleMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#334155'),
        emissive: new THREE.Color('#7c2d12'),
        emissiveIntensity: 0.35,
        roughness: 0.34,
        metalness: 0.85,
        side: THREE.DoubleSide,
      }), 0.98);

      const brassMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#fbbf24'),
        roughness: 0.24,
        metalness: 0.90,
      }), 0.98);

      const glassMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#7dd3fc'),
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 0.85,
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 1.0,
      }), 0.96);

      const plumeOuterMat = trackMat(mats, new THREE.MeshBasicMaterial({
        color: new THREE.Color('#f97316'),
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }), 0.72);

      const plumeCoreMat = trackMat(mats, new THREE.MeshBasicMaterial({
        color: new THREE.Color('#fef9c3'),
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }), 0.92);

      const plumeSpriteMat = trackMat(mats, new THREE.SpriteMaterial({
        map: this.glowTex,
        color: new THREE.Color('#fb923c'),
        blending: THREE.AdditiveBlending,
      }), 0.78);

      const root = new THREE.Group();
      const spinGroup = new THREE.Group();
      root.add(spinGroup);

      const body = new THREE.Mesh(rocketBodyGeo, hullMat);
      const nozzle = new THREE.Mesh(rocketNozzleGeo, nozzleMat);
      nozzle.position.set(0, 0, -0.91);

      // 3 Swept aerodynamic tail fins spaced 120° around the aft hull
      for (let f = 0; f < 3; f++) {
        const finHolder = new THREE.Group();
        finHolder.position.set(0, 0, -0.52);
        finHolder.rotation.z = (f * Math.PI * 2) / 3;
        const fin = new THREE.Mesh(rocketFinGeo, finMat);
        fin.position.set(0.20, 0, 0);
        finHolder.add(fin);
        spinGroup.add(finHolder);
      }

      // Recessed brass-rimmed crew cabin porthole
      const rim = new THREE.Mesh(portholeRimGeo, brassMat);
      rim.position.set(0, 0.245, 0.24);
      rim.rotation.x = Math.PI * 0.5;
      const glass = new THREE.Mesh(portholeGlassGeo, glassMat);
      glass.position.set(0, 0.235, 0.24);

      // Flickering layered exhaust thruster plume
      const plumeGroup = new THREE.Group();
      plumeGroup.position.set(0, 0, -0.96);
      const plumeOuter = new THREE.Mesh(plumeOuterGeo, plumeOuterMat);
      const plumeCore = new THREE.Mesh(plumeCoreGeo, plumeCoreMat);
      const plumeGlow = new THREE.Sprite(plumeSpriteMat);
      plumeGlow.position.set(0, 0, -0.45);
      plumeGlow.scale.set(1.35, 1.35, 1);
      plumeGroup.add(plumeOuter, plumeCore, plumeGlow);

      spinGroup.add(body, nozzle, rim, glass, plumeGroup);
      root.scale.setScalar(rc.scale);
      this.skywardStages[4].add(root);
      this.skyRockets.push({ root, spinGroup, plumeGroup, mats, ...rc });
    }

    // ------------------------------------------------------------
    // STAGE 6 (GRAND FADE-OUT): Iconic Classic Chrome Flying Saucer
    // Sailing Past the Moon Toward Deep-Space Sapphire Neptune
    // ------------------------------------------------------------
    const createNeptuneTex = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');

      // Deep sapphire & royal-cobalt atmospheric base gradient
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0.00, '#0f172a');
      bg.addColorStop(0.14, '#172554');
      bg.addColorStop(0.32, '#1d4ed8');
      bg.addColorStop(0.50, '#2563eb');
      bg.addColorStop(0.68, '#1e40af');
      bg.addColorStop(0.84, '#172554');
      bg.addColorStop(1.00, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      // Zonal cobalt & cerulean jetstream bands
      const bands = [
        [24, 18, 'rgba(56, 189, 248, 0.22)'],
        [52, 22, 'rgba(30, 58, 138, 0.34)'],
        [82, 26, 'rgba(96, 165, 250, 0.24)'],
        [114, 16, 'rgba(14, 165, 233, 0.26)'],
        [138, 28, 'rgba(23, 37, 84, 0.32)'],
        [174, 20, 'rgba(59, 130, 246, 0.28)'],
        [204, 18, 'rgba(125, 211, 252, 0.20)'],
      ];
      for (const [by, bh, col] of bands) {
        const g = ctx.createLinearGradient(0, by, 0, by + bh);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.5, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, by, 512, bh);
      }

      // Southern-hemisphere Great Dark Spot storm vortex + bright white companion cirrus
      ctx.save();
      ctx.translate(218, 152);
      ctx.scale(1.65, 1.0);
      const spotGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
      spotGrad.addColorStop(0.0, 'rgba(11, 21, 56, 0.88)');
      spotGrad.addColorStop(0.62, 'rgba(23, 37, 84, 0.68)');
      spotGrad.addColorStop(1.0, 'rgba(30, 64, 175, 0.0)');
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Wispy high-altitude white & pale-cyan methane cirrus streaks ("Scooter" & jet bands)
      const wisps = [
        [218, 174, 52, 5, 'rgba(240, 249, 255, 0.78)'],
        [115, 96, 94, 4, 'rgba(224, 242, 254, 0.56)'],
        [340, 118, 110, 4, 'rgba(186, 230, 253, 0.50)'],
        [72, 166, 82, 3.5, 'rgba(224, 242, 254, 0.45)'],
        [390, 162, 74, 3.5, 'rgba(240, 249, 255, 0.52)'],
        [265, 68, 88, 3, 'rgba(186, 230, 253, 0.42)'],
        [152, 202, 76, 3, 'rgba(125, 211, 252, 0.38)'],
      ];
      for (const [wx, wy, ww, wh, col] of wisps) {
        const wg = ctx.createLinearGradient(wx - ww * 0.5, wy, wx + ww * 0.5, wy);
        wg.addColorStop(0, 'rgba(255,255,255,0)');
        wg.addColorStop(0.35, col);
        wg.addColorStop(0.65, col);
        wg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, ww * 0.5, wh, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    const createNeptuneRingTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 16;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 16);
      // Faint delicate Neptune Adams & Le Verrier dusty ice rings
      const g = ctx.createLinearGradient(0, 0, 256, 0);
      g.addColorStop(0.00, 'rgba(147, 197, 253, 0.00)');
      g.addColorStop(0.14, 'rgba(147, 197, 253, 0.22)');
      g.addColorStop(0.24, 'rgba(186, 230, 253, 0.08)');
      g.addColorStop(0.48, 'rgba(125, 211, 252, 0.34)');
      g.addColorStop(0.56, 'rgba(224, 242, 254, 0.14)');
      g.addColorStop(0.76, 'rgba(186, 230, 253, 0.46)');
      g.addColorStop(0.84, 'rgba(224, 242, 254, 0.56)');
      g.addColorStop(0.92, 'rgba(147, 197, 253, 0.20)');
      g.addColorStop(1.00, 'rgba(147, 197, 253, 0.00)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 16);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const neptuneMats = [];
    const neptuneMat = trackMat(neptuneMats, new THREE.MeshStandardMaterial({
      map: createNeptuneTex(),
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#1d4ed8'),
      emissiveIntensity: 0.38,
      roughness: 0.62,
      metalness: 0.06,
    }), 0.98);

    const neptuneRingGeo = new THREE.RingGeometry(2.22, 3.12, 72, 1);
    // Remap planar ring UVs to radial (u = inner..outer, v = 0.5) for crisp concentric bands
    const nrPos = neptuneRingGeo.attributes.position;
    const nrUv = neptuneRingGeo.attributes.uv;
    for (let k = 0; k < nrPos.count; k++) {
      const rx = nrPos.getX(k);
      const ry = nrPos.getY(k);
      const rad = Math.hypot(rx, ry);
      nrUv.setXY(k, THREE.MathUtils.clamp((rad - 2.22) / (3.12 - 2.22), 0, 1), 0.5);
    }
    nrUv.needsUpdate = true;

    const neptuneRingMat = trackMat(neptuneMats, new THREE.MeshBasicMaterial({
      map: createNeptuneRingTex(),
      color: new THREE.Color('#bae6fd'),
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }), 0.48);

    const neptuneHaloMat = trackMat(neptuneMats, new THREE.SpriteMaterial({
      map: this.glowTex,
      color: new THREE.Color('#38bdf8'),
      blending: THREE.AdditiveBlending,
    }), 0.56);

    const neptuneGroup = new THREE.Group();
    const neptuneSphere = new THREE.Mesh(new THREE.SphereGeometry(1.78, 36, 24), neptuneMat);
    const neptuneRings = new THREE.Mesh(neptuneRingGeo, neptuneRingMat);
    neptuneRings.rotation.set(Math.PI * 0.42, -0.22, 0.14);
    const neptuneHalo = new THREE.Sprite(neptuneHaloMat);
    neptuneHalo.scale.set(7.4, 7.4, 1);
    neptuneHalo.position.z = -0.5;
    neptuneGroup.add(neptuneHalo, neptuneSphere, neptuneRings);
    this.skywardStages[5].add(neptuneGroup);
    this.skyNeptune = { group: neptuneGroup, sphere: neptuneSphere, mats: neptuneMats };

    // Iconic Classic Chrome Disk Alien Spacecraft (Hero Flying Saucer)
    const createSaucerHullTex = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0.00, '#cbd5e1');
      g.addColorStop(0.28, '#f8fafc');
      g.addColorStop(0.48, '#e2e8f0');
      g.addColorStop(0.55, '#94a3b8');
      g.addColorStop(0.76, '#cbd5e1');
      g.addColorStop(1.00, '#64748b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);

      // Radial machined-metal hull panel seams & fine circumferential rings
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.24)';
      ctx.lineWidth = 1.4;
      for (let x = 0; x < 512; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      for (const y of [56, 118, 146, 198]) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      // Subtle cyan-tinted recessed equatorial trim band
      ctx.fillStyle = 'rgba(34, 211, 238, 0.20)';
      ctx.fillRect(0, 122, 512, 16);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    const saucerMats = [];
    const saucerHullMat = trackMat(saucerMats, new THREE.MeshPhysicalMaterial({
      map: createSaucerHullTex(),
      color: new THREE.Color('#f1f5f9'),
      emissive: new THREE.Color('#334155'),
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.88,
      clearcoat: 0.98,
      clearcoatRoughness: 0.08,
    }), 0.98);

    const saucerTrimMat = trackMat(saucerMats, new THREE.MeshStandardMaterial({
      color: new THREE.Color('#94a3b8'),
      emissive: new THREE.Color('#1e293b'),
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.92,
    }), 0.98);

    const saucerDomeMat = trackMat(saucerMats, new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#a5f3fc'),
      emissive: new THREE.Color('#0891b2'),
      emissiveIntensity: 0.48,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }), 0.68);

    const saucerCoreMat = trackMat(saucerMats, new THREE.MeshStandardMaterial({
      color: new THREE.Color('#67e8f9'),
      emissive: new THREE.Color('#10b981'),
      emissiveIntensity: 1.45,
      roughness: 0.20,
      metalness: 0.15,
    }), 0.92);

    const saucerDriveMat = trackMat(saucerMats, new THREE.MeshBasicMaterial({
      color: new THREE.Color('#22d3ee'),
      blending: THREE.AdditiveBlending,
    }), 0.88);

    const saucerGlowMat = trackMat(saucerMats, new THREE.SpriteMaterial({
      map: this.glowTex,
      color: new THREE.Color('#2dd4bf'),
      blending: THREE.AdditiveBlending,
    }), 0.54);

    // Classic lenticular double-beveled saucer profile
    const saucerPts = [
      new THREE.Vector2(0.005, -0.24),
      new THREE.Vector2(0.46,  -0.23),
      new THREE.Vector2(0.84,  -0.14),
      new THREE.Vector2(1.16,  -0.05),
      new THREE.Vector2(1.28,   0.00),
      new THREE.Vector2(1.24,   0.055),
      new THREE.Vector2(0.92,   0.14),
      new THREE.Vector2(0.56,   0.23),
      new THREE.Vector2(0.44,   0.26),
      new THREE.Vector2(0.005,  0.26),
    ];
    const saucerHullGeo = new THREE.LatheGeometry(saucerPts, 40);
    const saucerCollarGeo = new THREE.TorusGeometry(0.47, 0.032, 10, 32);
    saucerCollarGeo.rotateX(Math.PI * 0.5);
    const saucerDomeGeo = new THREE.SphereGeometry(0.46, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const saucerCoreGeo = new THREE.SphereGeometry(0.20, 16, 12);
    const saucerPodGeo = new THREE.SphereGeometry(0.145, 14, 10);
    const saucerDriveGeo = new THREE.TorusGeometry(0.42, 0.048, 10, 32);
    saucerDriveGeo.rotateX(Math.PI * 0.5);
    const saucerLightGeo = new THREE.SphereGeometry(0.064, 10, 8);

    const saucerRoot = new THREE.Group();
    const saucerSpinGroup = new THREE.Group();
    saucerRoot.add(saucerSpinGroup);

    const saucerHull = new THREE.Mesh(saucerHullGeo, saucerHullMat);
    const saucerCollar = new THREE.Mesh(saucerCollarGeo, saucerTrimMat);
    saucerCollar.position.y = 0.245;
    const saucerDome = new THREE.Mesh(saucerDomeGeo, saucerDomeMat);
    saucerDome.position.y = 0.21;
    const saucerCore = new THREE.Mesh(saucerCoreGeo, saucerCoreMat);
    saucerCore.position.y = 0.30;
    const saucerDrive = new THREE.Mesh(saucerDriveGeo, saucerDriveMat);
    saucerDrive.position.y = -0.22;

    const saucerUnderGlow = new THREE.Sprite(saucerGlowMat);
    saucerUnderGlow.position.set(0, -0.32, 0);
    saucerUnderGlow.scale.set(3.2, 1.75, 1);

    saucerSpinGroup.add(saucerHull, saucerCollar, saucerDome, saucerCore, saucerDrive, saucerUnderGlow);

    // 3 classic chrome landing-pod hemispheres spaced 120° beneath the hull
    for (let p = 0; p < 3; p++) {
      const ang = (p * Math.PI * 2) / 3 + Math.PI / 6;
      const pod = new THREE.Mesh(saucerPodGeo, saucerTrimMat);
      pod.position.set(Math.cos(ang) * 0.62, -0.175, Math.sin(ang) * 0.62);
      pod.scale.set(1.0, 0.72, 1.0);
      saucerSpinGroup.add(pod);
    }

    // 12 classic sci-fi glowing cyan & emerald rim lights with individual chasing halos
    const saucerRimLights = [];
    const rimCount = 12;
    for (let l = 0; l < rimCount; l++) {
      const ang = (l / rimCount) * Math.PI * 2;
      const isCyan = l % 2 === 0;
      const hex = isCyan ? '#22d3ee' : '#34d399';
      const bulbMat = trackMat(saucerMats, new THREE.MeshStandardMaterial({
        color: new THREE.Color(isCyan ? '#ecfeff' : '#ecfdf5'),
        emissive: new THREE.Color(hex),
        emissiveIntensity: 1.85,
        roughness: 0.14,
        metalness: 0.08,
      }), 0.98);
      const bulb = new THREE.Mesh(saucerLightGeo, bulbMat);
      const lx = Math.cos(ang) * 1.185;
      const lz = Math.sin(ang) * 1.185;
      bulb.position.set(lx, 0.025, lz);

      const glowMat = trackMat(saucerMats, new THREE.SpriteMaterial({
        map: this.glowTex,
        color: new THREE.Color(hex),
        blending: THREE.AdditiveBlending,
      }), 0.62);
      const glow = new THREE.Sprite(glowMat);
      glow.position.set(lx * 1.04, 0.028, lz * 1.04);
      glow.scale.set(0.42, 0.42, 1);

      saucerSpinGroup.add(bulb, glow);
      saucerRimLights.push({ bulbMat, glowMat, glow, idx: l });
    }

    this.skywardStages[5].add(saucerRoot);
    this.skySaucer = {
      root: saucerRoot,
      spinGroup: saucerSpinGroup,
      mats: saucerMats,
      rimLights: saucerRimLights,
      glowMat: saucerGlowMat,
      coreMat: saucerCoreMat,
    };

    this.skywardGroup.visible = false;
    this.scene.add(this.skywardGroup);
  }

  // ============================================================
  // 3D WORLD 33: "Silk Architect" — Trio of Co-Weaving Velvet Midnight Weavers
  // Pinned tightly to the exact top-left viewport corner and stretching cleanly
  // across the full body of the theater with condensing morning dewdrops
  // ============================================================
  _initSilkArchitect() {
    this.silkGroup = new THREE.Group();
    this.silkWebGroup = new THREE.Group();
    this.silkActorsGroup = new THREE.Group(); // Uniform 1:1 camera-space group for zero-shear spiders & round dewdrops
    this.silkGroup.add(this.silkWebGroup, this.silkActorsGroup);
    this._silkAge = 0;

    // Reusable scratch objects (zero GC in render loop)
    this._silkDewMat = new THREE.Matrix4();
    this._silkDewPos = new THREE.Vector3();
    this._silkDewQuat = new THREE.Quaternion();
    this._silkDewScale = new THREE.Vector3();

    // Canonical viewport-exact theater box (mapped 1:1 to exact screen edges every frame!)
    // Top-left pixel corner = (LEFT_X, TOP_Y); Hub (0, 0) tucked super tight into the top-left corner (~5.5% in, ~7.5% down)
    const SCREEN_W = 21.0;
    const SCREEN_H = 13.0;
    const LEFT_X = -1.15;
    const TOP_Y = 0.98;
    // Top-right anchor sits cleanly ON-SCREEN at 78% width (neatly left of the top-right HUD widget, never clipped!)
    const T_ANCH_X = LEFT_X + SCREEN_W * 0.78;  // +15.23
    const T_ANCH_Y = TOP_Y;                     // +0.98
    // Bottom-left anchor stretches all the way down the left edge to 98.5% of full theater height!
    const B_ANCH_X = LEFT_X;                    // -1.15
    const B_ANCH_Y = TOP_Y - SCREEN_H * 0.985;  // -11.825
    // Grand Diagonal Lower-Right Corner Anchor: stretches ALL THE WAY across the theater to (99.5%, 99.5%)!
    const LR_X = LEFT_X + SCREEN_W * 0.995;     // +19.745
    const LR_Y = TOP_Y - SCREEN_H * 0.995;      // -11.955
    // Two organic catenary arcs meeting cleanly at the Lower-Right Corner Anchor:
    //   Arc 1 (Top-Right -> Lower-Right): glides neatly past the HUD and sweeps into the bottom-right corner
    //   Arc 2 (Lower-Right -> Bottom-Left): bows softly along the bottom edge all the way to the left corner
    const UR_CTRL_X = LEFT_X + SCREEN_W * 0.80; // +15.65 (hugs cleanly left/below top-right HUD)
    const UR_CTRL_Y = TOP_Y - SCREEN_H * 0.56;  // -6.30
    const BT_CTRL_X = LEFT_X + SCREEN_W * 0.50; // +9.35  (gentle silk bow along full bottom edge)
    const BT_CTRL_Y = TOP_Y - SCREEN_H * 0.945; // -11.305
    this._silkBounds = { leftX: LEFT_X, topY: TOP_Y, lrX: LR_X, lrY: LR_Y, screenW: SCREEN_W, screenH: SCREEN_H };

    const evalBridge = (s) => {
      if (s <= 0.5) {
        const u = s * 2.0;
        const inv = 1.0 - u;
        return {
          x: inv * inv * T_ANCH_X + 2 * inv * u * UR_CTRL_X + u * u * LR_X,
          y: inv * inv * T_ANCH_Y + 2 * inv * u * UR_CTRL_Y + u * u * LR_Y,
        };
      }
      const u = (s - 0.5) * 2.0;
      const inv = 1.0 - u;
      return {
        x: inv * inv * LR_X + 2 * inv * u * BT_CTRL_X + u * u * B_ANCH_X,
        y: inv * inv * LR_Y + 2 * inv * u * BT_CTRL_Y + u * u * B_ANCH_Y,
      };
    };

    // Split outer bridge into 3 sweeping segments so all 3 spiders build & join the corner-to-corner frame together!
    const bridgeSamples = [];
    const bridgeSteps = 54;
    for (let i = 0; i <= bridgeSteps; i++) {
      bridgeSamples.push(evalBridge(i / bridgeSteps));
    }
    const seg1End = 18; // s = 0.333 (upper-right HUD sweep)
    const seg2End = 36; // s = 0.667 (sweeps right through the Lower-Right Corner anchor at s = 0.5!)
    const bridgeSegTop = bridgeSamples.slice(0, seg1End + 1);
    const bridgeSegMid = bridgeSamples.slice(seg1End, seg2End + 1);
    const bridgeSegBot = bridgeSamples.slice(seg2End).reverse();

    const intersectRayFrame = (dx, dy) => {
      let bestT = 1e9;
      if (dy > 1e-4) {
        const t = TOP_Y / dy;
        const ix = dx * t;
        if (t > 0 && ix >= LEFT_X - 0.08 && ix <= T_ANCH_X + 0.08 && t < bestT) {
          bestT = t;
        }
      }
      if (dx < -1e-4) {
        const t = LEFT_X / dx;
        const iy = dy * t;
        if (t > 0 && iy >= B_ANCH_Y - 0.08 && iy <= TOP_Y + 0.08 && t < bestT) {
          bestT = t;
        }
      }
      for (let i = 0; i < bridgeSamples.length - 1; i++) {
        const ax = bridgeSamples[i].x;
        const ay = bridgeSamples[i].y;
        const sx = bridgeSamples[i + 1].x - ax;
        const sy = bridgeSamples[i + 1].y - ay;
        const denom = dx * sy - dy * sx;
        if (Math.abs(denom) < 1e-6) continue;
        const t = (ax * sy - ay * sx) / denom;
        const u = (ax * dy - ay * dx) / denom;
        if (t > 0 && u >= -0.01 && u <= 1.01 && t < bestT) {
          bestT = t;
        }
      }
      return bestT < 1e8 ? bestT : 12.0;
    };

    // 23 organic radial spokes: 15 long sweeping diagonal theater spokes (including the grand -31°
    // upper-left to lower-right corner spine!) + 8 tight corner anchor spokes locking the hub cleanly
    const rawAnglesDeg = [
      // Grand corner-to-corner full-theater fan (bottom-left -> bottom -> LOWER-RIGHT CORNER -> right -> top-right)
      -95, -87, -79, -71, -63, -55, -47, -39, -31.2, -24, -17, -10, -4, 1, 4.5,
      // Tight top-left corner anchor spokes (complete 360-deg corner orb hub!)
      26, 58, 90, 120, 141, 168, 200, 234,
    ];
    const spokes = rawAnglesDeg.map((deg, idx) => {
      const jitter = Math.sin(idx * 3.91 + 0.7) * 0.012;
      let ang = THREE.MathUtils.degToRad(deg) + jitter;
      while (ang < 0) ang += Math.PI * 2;
      while (ang >= Math.PI * 2) ang -= Math.PI * 2;
      return { ang };
    });
    spokes.sort((a, b) => a.ang - b.ang);
    for (let i = 0; i < spokes.length; i++) {
      const sp = spokes[i];
      sp.idx = i;
      sp.dx = Math.cos(sp.ang);
      sp.dy = Math.sin(sp.ang);
      sp.rMax = intersectRayFrame(sp.dx, sp.dy);
    }
    const numSpokes = spokes.length;

    const makeLinePts = (x0, y0, x1, y1, subs) => {
      const out = [];
      for (let k = 0; k <= subs; k++) {
        const f = k / subs;
        out.push({ x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f });
      }
      return out;
    };

    const makeCatenaryPts = (x0, y0, x1, y1, sagFrac, subs) => {
      const out = [];
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      const mLen = Math.hypot(mx, my) || 1.0;
      const chord = Math.hypot(x1 - x0, y1 - y0);
      const cx = mx - (mx / mLen) * chord * sagFrac;
      const cy = my - (my / mLen) * chord * sagFrac - chord * sagFrac * 0.24;
      for (let k = 0; k <= subs; k++) {
        const f = k / subs;
        const inv = 1.0 - f;
        out.push({
          x: inv * inv * x0 + 2 * inv * f * cx + f * f * x1,
          y: inv * inv * y0 + 2 * inv * f * cy + f * f * y1,
        });
      }
      return out;
    };

    const createBuilder = (initDir) => {
      const b = {
        walkPoints: [],
        strokes: [],
        curTimeDist: 0,
        curWalkDist: 0,
        phase1EndDist: 0,
        curSpokeIdx: 0,
        curRadius: 0,
        pendulumDir: initDir,
        pushPt(x, y, speedMult = 1.0) {
          if (b.walkPoints.length === 0) {
            b.walkPoints.push({ x, y, dist: 0, walkDist: 0, tNorm: 0 });
            return 0;
          }
          const prev = b.walkPoints[b.walkPoints.length - 1];
          const seg = Math.hypot(x - prev.x, y - prev.y);
          if (seg < 1e-4) return b.curTimeDist;
          b.curWalkDist += seg;
          b.curTimeDist += seg / speedMult;
          b.walkPoints.push({ x, y, dist: b.curTimeDist, walkDist: b.curWalkDist, tNorm: 0 });
          return b.curTimeDist;
        },
        walk(pts, drawSilk, halfWidth, speedMult = 1.0, isSpiral = false, ringIdx = 0) {
          const strokePts = [];
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            const d = b.pushPt(p.x, p.y, speedMult);
            strokePts.push({ x: p.x, y: p.y, dist: d });
          }
          if (drawSilk && strokePts.length >= 2) {
            b.strokes.push({ pts: strokePts, halfWidth, isSpiral, ringIdx });
          }
        },
        lastPt() {
          return b.walkPoints[b.walkPoints.length - 1];
        },
      };
      return b;
    };

    // Trio of synchronized Velvet Midnight Weaver architects!
    const builders = [
      createBuilder(1),  // Spider 1: Crimson Sovereign (top frame + upper bridge + rings 0,3,6...)
      createBuilder(-1), // Spider 2: Amber Weaver (left frame + bottom bridge + rings 1,4,7...)
      createBuilder(1),  // Spider 3: Garnet Artisan (center belly bridge + rings 2,5,8...)
    ];

    // ---- PHASE 1: Synchronized 3-Way Foundation Frame & 21 Radial Spokes (tNorm 0.00 -> 0.25) ----
    // Spider 1: top border -> upper third of outer bridge -> return to hub
    builders[0].walk(makeLinePts(LEFT_X, TOP_Y, T_ANCH_X, T_ANCH_Y, 12), true, 0.025, 2.3);
    builders[0].walk(bridgeSegTop, true, 0.027, 2.1);
    builders[0].walk(makeLinePts(builders[0].lastPt().x, builders[0].lastPt().y, 0, 0, 6), false, 0, 3.2);

    // Spider 2: left border -> bottom third of outer bridge -> return to hub
    builders[1].walk(makeLinePts(LEFT_X, TOP_Y, B_ANCH_X, B_ANCH_Y, 12), true, 0.025, 2.1);
    builders[1].walk(bridgeSegBot, true, 0.027, 2.1);
    builders[1].walk(makeLinePts(builders[1].lastPt().x, builders[1].lastPt().y, 0, 0, 6), false, 0, 3.2);

    // Spider 3: emerges from corner -> hub -> races out to bridgeSegMid start -> spins sweeping center belly -> hub
    builders[2].walk(makeLinePts(LEFT_X, TOP_Y, 0, 0, 3), true, 0.022, 1.8);
    builders[2].walk(makeLinePts(0, 0, bridgeSegMid[0].x, bridgeSegMid[0].y, 6), true, 0.022, 2.5);
    builders[2].walk(bridgeSegMid, true, 0.027, 2.0);
    builders[2].walk(makeLinePts(builders[2].lastPt().x, builders[2].lastPt().y, 0, 0, 6), false, 0, 3.2);

    // Divide all 21 radial spokes evenly across the 3 friends (7 spokes each, interleaved!)
    const spokeOrder = [];
    for (let k = 0; k < numSpokes; k++) {
      spokeOrder.push((k * 8) % numSpokes);
    }
    for (let k = 0; k < spokeOrder.length; k++) {
      const sp = spokes[spokeOrder[k]];
      const ex = sp.dx * sp.rMax;
      const ey = sp.dy * sp.rMax;
      const worker = builders[k % 3];
      worker.walk(makeLinePts(0, 0, ex, ey, Math.max(4, Math.ceil(sp.rMax / 2.4))), true, 0.022, 2.35);
      worker.walk(makeLinePts(ex, ey, 0, 0, 3), false, 0, 3.6);
    }

    for (let b = 0; b < builders.length; b++) {
      builders[b].phase1EndDist = Math.max(builders[b].curTimeDist, 1e-4);
    }

    // ---- PHASE 2: Tight Corner Hub Rings + 20 Monumental Corner-to-Corner Capture Spirals (0.25 -> 1.00) ----
    const spiralRadii = [
      0.20, 0.40, 0.64, 0.88, // crisp 360-deg corner hub tucked tight into the top-left!
      1.26, 1.78, 2.40, 3.12, 3.94, 4.86, 5.88, 7.00, 8.20, 9.48, 10.82, 12.20, 13.62, 15.08, 16.56, 18.06, 19.58, 21.10, 22.52,
    ];

    let prevRingR = 0.12;
    for (let rIdx = 0; rIdx < spiralRadii.length; rIdx++) {
      const rTarget = spiralRadii[rIdx];
      const margin = rIdx < 4 ? 0.08 : 0.26;
      const valid = spokes.map((sp) => sp.rMax >= rTarget + margin);
      const allValid = valid.every(Boolean);
      const isCapture = rIdx >= 4;
      const halfW = isCapture ? 0.0185 : 0.0135;
      const sag = isCapture ? 0.068 : 0.038;
      const speed = isCapture ? 1.60 : 1.15;

      // Round-robin rings across all 3 spiders so all three weave sweeping parallel theater arcs simultaneously!
      const worker = builders[rIdx % 3];

      if (allValid) {
        const startS = worker.curSpokeIdx;
        const sp0 = spokes[startS];
        const rStart = Math.max(worker.curRadius, prevRingR);
        worker.walk(
          makeLinePts(worker.lastPt().x, worker.lastPt().y, sp0.dx * rStart, sp0.dy * rStart, 2),
          false,
          0,
          2.4
        );
        for (let step = 0; step < numSpokes; step++) {
          const sA = (startS + step) % numSpokes;
          const sB = (startS + step + 1) % numSpokes;
          const rA = THREE.MathUtils.lerp(rStart, rTarget, step / numSpokes);
          const rB = THREE.MathUtils.lerp(rStart, rTarget, (step + 1) / numSpokes);
          worker.walk(
            makeCatenaryPts(spokes[sA].dx * rA, spokes[sA].dy * rA, spokes[sB].dx * rB, spokes[sB].dy * rB, sag, 4),
            true,
            halfW,
            speed,
            isCapture,
            rIdx
          );
        }
        worker.curSpokeIdx = startS;
        worker.curRadius = rTarget;
      } else {
        const arcs = [];
        const visited = new Array(numSpokes).fill(false);
        for (let i = 0; i < numSpokes; i++) {
          if (!valid[i] || visited[i]) continue;
          let s = i;
          while (valid[(s - 1 + numSpokes) % numSpokes] && !visited[(s - 1 + numSpokes) % numSpokes]) {
            s = (s - 1 + numSpokes) % numSpokes;
            if (s === i) break;
          }
          const run = [];
          let cur = s;
          while (valid[cur] && !visited[cur]) {
            visited[cur] = true;
            run.push(cur);
            cur = (cur + 1) % numSpokes;
          }
          if (run.length >= 2) arcs.push(run);
        }
        if (arcs.length === 0) break;

        arcs.sort((a, b) => b.length - a.length);
        const primaryArc = arcs[0].slice();
        if (worker.pendulumDir < 0) primaryArc.reverse();
        worker.pendulumDir *= -1;

        const firstS = primaryArc[0];
        const spFirst = spokes[firstS];
        const targetStartX = spFirst.dx * rTarget;
        const targetStartY = spFirst.dy * rTarget;

        if (firstS === worker.curSpokeIdx) {
          worker.walk(
            makeLinePts(worker.lastPt().x, worker.lastPt().y, targetStartX, targetStartY, 2),
            false,
            0,
            2.8
          );
        } else {
          const angDiff = Math.min(
            (firstS - worker.curSpokeIdx + numSpokes) % numSpokes,
            (worker.curSpokeIdx - firstS + numSpokes) % numSpokes
          );
          if (angDiff <= 2) {
            const bridgeR = Math.min(worker.curRadius, spFirst.rMax - 0.22);
            worker.walk(
              makeLinePts(worker.lastPt().x, worker.lastPt().y, spFirst.dx * bridgeR, spFirst.dy * bridgeR, 2),
              false,
              0,
              2.8
            );
            worker.walk(
              makeLinePts(spFirst.dx * bridgeR, spFirst.dy * bridgeR, targetStartX, targetStartY, 2),
              false,
              0,
              2.8
            );
          } else {
            worker.walk(makeLinePts(worker.lastPt().x, worker.lastPt().y, 0, 0, 4), false, 0, 3.4);
            worker.walk(makeLinePts(0, 0, targetStartX, targetStartY, 5), false, 0, 3.2);
          }
        }

        for (let a = 0; a < primaryArc.length - 1; a++) {
          const sA = primaryArc[a];
          const sB = primaryArc[a + 1];
          const pA = { x: spokes[sA].dx * rTarget, y: spokes[sA].dy * rTarget };
          const pB = { x: spokes[sB].dx * rTarget, y: spokes[sB].dy * rTarget };
          worker.walk(makeCatenaryPts(pA.x, pA.y, pB.x, pB.y, sag * 1.06, 5), true, halfW, speed * 1.18, true, rIdx);
        }

        worker.curSpokeIdx = primaryArc[primaryArc.length - 1];
        worker.curRadius = rTarget;
      }
      prevRingR = rTarget;
    }

    // ---- PHASE 3: Graceful 3-Way Return to Corner Perches ----
    const restPerches = [
      { x: 0.0, y: 0.0 },     // Spider 1: centered right at the tight top-left Hub
      { x: 2.85, y: -1.15 },  // Spider 2: poised along an upper-right theater spoke
      { x: 1.35, y: -2.85 },  // Spider 3: poised along a lower-center theater spoke
    ];
    for (let b = 0; b < builders.length; b++) {
      const rp = restPerches[b];
      builders[b].walk(
        makeLinePts(builders[b].lastPt().x, builders[b].lastPt().y, rp.x, rp.y, 6),
        false,
        0,
        2.6
      );
    }

    // Normalize all 3 builders onto the exact same synchronized [0..1] timeline (Phase 1 = 0..0.25, Phase 2+3 = 0.25..1.00)
    const phase1Split = 0.25;
    for (let bIdx = 0; bIdx < builders.length; bIdx++) {
      const b = builders[bIdx];
      const p1End = b.phase1EndDist;
      const p2Span = Math.max(b.curTimeDist - p1End, 1e-4);
      const mapDist = (d) =>
        d <= p1End
          ? (d / p1End) * phase1Split
          : phase1Split + ((d - p1End) / p2Span) * (1.0 - phase1Split);
      for (let i = 0; i < b.walkPoints.length; i++) {
        b.walkPoints[i].tNorm = mapDist(b.walkPoints[i].dist);
      }
      for (let s = 0; s < b.strokes.length; s++) {
        const pts = b.strokes[s].pts;
        for (let k = 0; k < pts.length; k++) {
          pts[k].tNorm = mapDist(pts[k].dist);
        }
      }
    }

    const allStrokes = builders[0].strokes.concat(builders[1].strokes, builders[2].strokes);

    // ---- PASS 2: Single-Draw-Call GPU-Revealed Gossamer Silk Ribbon Mesh ----
    let totalQuads = 0;
    for (let s = 0; s < allStrokes.length; s++) {
      totalQuads += allStrokes[s].pts.length - 1;
    }

    const positions = new Float32Array(totalQuads * 4 * 3);
    const uvs = new Float32Array(totalQuads * 4 * 2);
    const reveals = new Float32Array(totalQuads * 4);
    const indices = new Uint32Array(totalQuads * 6);

    const dewdrops = [];
    let qIdx = 0;
    let seed = 23.7;
    const nextRand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    for (let s = 0; s < allStrokes.length; s++) {
      const st = allStrokes[s];
      const pts = st.pts;
      const hw = st.halfWidth;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1e-4;
        const nx = (-dy / len) * hw;
        const ny = (dx / len) * hw;

        const r0 = p0.tNorm;
        const r1 = p1.tNorm;
        const vBase = qIdx * 4;

        positions[(vBase + 0) * 3 + 0] = p0.x - nx;
        positions[(vBase + 0) * 3 + 1] = p0.y - ny;
        positions[(vBase + 0) * 3 + 2] = 0;

        positions[(vBase + 1) * 3 + 0] = p0.x + nx;
        positions[(vBase + 1) * 3 + 1] = p0.y + ny;
        positions[(vBase + 1) * 3 + 2] = 0;

        positions[(vBase + 2) * 3 + 0] = p1.x - nx;
        positions[(vBase + 2) * 3 + 1] = p1.y - ny;
        positions[(vBase + 2) * 3 + 2] = 0;

        positions[(vBase + 3) * 3 + 0] = p1.x + nx;
        positions[(vBase + 3) * 3 + 1] = p1.y + ny;
        positions[(vBase + 3) * 3 + 2] = 0;

        uvs[(vBase + 0) * 2 + 0] = 0;
        uvs[(vBase + 0) * 2 + 1] = 0;
        uvs[(vBase + 1) * 2 + 0] = 0;
        uvs[(vBase + 1) * 2 + 1] = 1;
        uvs[(vBase + 2) * 2 + 0] = 1;
        uvs[(vBase + 2) * 2 + 1] = 0;
        uvs[(vBase + 3) * 2 + 0] = 1;
        uvs[(vBase + 3) * 2 + 1] = 1;

        reveals[vBase + 0] = r0;
        reveals[vBase + 1] = r0;
        reveals[vBase + 2] = r1;
        reveals[vBase + 3] = r1;

        const iBase = qIdx * 6;
        indices[iBase + 0] = vBase + 0;
        indices[iBase + 1] = vBase + 1;
        indices[iBase + 2] = vBase + 2;
        indices[iBase + 3] = vBase + 2;
        indices[iBase + 4] = vBase + 1;
        indices[iBase + 5] = vBase + 3;
        qIdx++;
      }

      if (st.isSpiral && pts.length >= 4 && nextRand() < 0.78) {
        const dropCount = st.ringIdx >= 9 && nextRand() < 0.52 ? 2 : 1;
        for (let d = 0; d < dropCount; d++) {
          const idx = dropCount === 1
            ? Math.floor(pts.length * (0.40 + nextRand() * 0.24))
            : Math.floor(pts.length * (d === 0 ? 0.28 : 0.72));
          const dp = pts[THREE.MathUtils.clamp(idx, 1, pts.length - 2)];
          dewdrops.push({
            x: dp.x,
            y: dp.y,
            revealT: dp.tNorm + 0.014 + nextRand() * 0.026,
            radius: 0.032 + nextRand() * 0.028 + (st.ringIdx > 10 ? 0.012 : 0),
            phase: nextRand() * Math.PI * 2,
          });
        }
      }
    }

    const silkGeo = new THREE.BufferGeometry();
    silkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    silkGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    silkGeo.setAttribute('aReveal', new THREE.BufferAttribute(reveals, 1));
    silkGeo.setIndex(new THREE.BufferAttribute(indices, 1));

    this.silkWebMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBuild: { value: 0 },
        uOpacity: { value: 0 },
        uLeftX: { value: LEFT_X },
        uTopY: { value: TOP_Y },
        uLowerRight: { value: new THREE.Vector2(LR_X, LR_Y) },
      },
      vertexShader: /* glsl */ `
        attribute float aReveal;
        uniform float uTime;
        uniform float uLeftX;
        uniform float uTopY;
        uniform vec2 uLowerRight;
        varying vec2 vUv;
        varying float vReveal;
        varying vec2 vWorldXY;

        void main() {
          vUv = uv;
          vReveal = aReveal;
          vec3 p = position;
          float wallDist = min(min(abs(p.x - uLeftX), abs(p.y - uTopY)), length(p.xy - uLowerRight));
          float flex = smoothstep(0.0, 4.2, wallDist);
          p.x += sin(uTime * 0.54 + p.y * 0.16) * 0.10 * flex;
          p.y += cos(uTime * 0.42 + p.x * 0.14) * 0.075 * flex;
          p.z += sin(uTime * 0.64 + p.x * 0.18 - p.y * 0.16) * 0.24 * flex;
          vWorldXY = p.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uBuild;
        uniform float uOpacity;
        varying vec2 vUv;
        varying float vReveal;
        varying vec2 vWorldXY;

        void main() {
          float spun = smoothstep(vReveal - 0.0005, vReveal + 0.0009, uBuild);
          if (spun < 0.01) discard;

          float profile = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
          float strand = pow(profile, 1.12);
          float core = pow(profile, 3.4);

          float shimmer = 0.78 + 0.22 * sin(vWorldXY.x * 0.72 - vWorldXY.y * 0.65 - uTime * 1.15);
          float freshGlow = exp(-max(0.0, uBuild - vReveal) * 145.0) * 0.68;

          vec3 pearlCol = mix(vec3(0.76, 0.85, 0.96), vec3(0.98, 0.99, 1.0), core);
          pearlCol += vec3(0.20, 0.28, 0.36) * freshGlow;

          float alpha = (strand * 0.64 + core * 0.36) * shimmer * spun * uOpacity;
          gl_FragColor = vec4(pearlCol, clamp(alpha, 0.0, 0.95));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.silkWebMesh = new THREE.Mesh(silkGeo, this.silkWebMat);
    this.silkWebMesh.frustumCulled = false;
    this.silkWebGroup.add(this.silkWebMesh);

    // ---- MORNING DEWDROPS (Zero-Shear Uniform Spheres in silkActorsGroup + Specular Glints in silkWebGroup) ----
    this._silkDewdrops = dewdrops;
    const dewCount = Math.max(dewdrops.length, 1);
    const dewSphereGeo = new THREE.SphereGeometry(1.0, 10, 8);
    this.silkDewMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e0f2fe'),
      emissive: new THREE.Color('#bae6fd'),
      emissiveIntensity: 0.74,
      roughness: 0.04,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.silkDewMesh = new THREE.InstancedMesh(dewSphereGeo, this.silkDewMat, dewCount);
    this.silkDewMesh.frustumCulled = false;
    this._silkDewScale.set(0, 0, 0);
    this._silkDewMat.compose(this._silkDewPos, this._silkDewQuat, this._silkDewScale);
    for (let i = 0; i < dewCount; i++) {
      this.silkDewMesh.setMatrixAt(i, this._silkDewMat);
    }
    this.silkDewMesh.instanceMatrix.needsUpdate = true;
    this.silkActorsGroup.add(this.silkDewMesh);

    const glintPos = new Float32Array(dewCount * 3);
    const glintReveal = new Float32Array(dewCount);
    const glintPhase = new Float32Array(dewCount);
    const glintSize = new Float32Array(dewCount);
    for (let i = 0; i < dewdrops.length; i++) {
      const dd = dewdrops[i];
      glintPos[i * 3 + 0] = dd.x;
      glintPos[i * 3 + 1] = dd.y;
      glintPos[i * 3 + 2] = 0.04;
      glintReveal[i] = dd.revealT;
      glintPhase[i] = dd.phase;
      glintSize[i] = dd.radius * 320.0;
    }
    const glintGeo = new THREE.BufferGeometry();
    glintGeo.setAttribute('position', new THREE.BufferAttribute(glintPos, 3));
    glintGeo.setAttribute('aReveal', new THREE.BufferAttribute(glintReveal, 1));
    glintGeo.setAttribute('aPhase', new THREE.BufferAttribute(glintPhase, 1));
    glintGeo.setAttribute('aSize', new THREE.BufferAttribute(glintSize, 1));

    this.silkGlintMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBuild: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uLeftX: { value: LEFT_X },
        uTopY: { value: TOP_Y },
        uLowerRight: { value: new THREE.Vector2(LR_X, LR_Y) },
      },
      vertexShader: /* glsl */ `
        attribute float aReveal;
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform float uBuild;
        uniform float uPixelRatio;
        uniform float uLeftX;
        uniform float uTopY;
        uniform vec2 uLowerRight;
        varying float vAlpha;
        varying float vHue;

        void main() {
          float bead = smoothstep(aReveal, aReveal + 0.045, uBuild);
          vec3 p = position;
          float wallDist = min(min(abs(p.x - uLeftX), abs(p.y - uTopY)), length(p.xy - uLowerRight));
          float flex = smoothstep(0.0, 4.2, wallDist);
          p.x += sin(uTime * 0.54 + p.y * 0.16) * 0.10 * flex;
          p.y += cos(uTime * 0.42 + p.x * 0.14) * 0.075 * flex;
          p.z += sin(uTime * 0.64 + p.x * 0.18 - p.y * 0.16) * 0.24 * flex;

          float twinkle = 0.42 + 0.58 * pow(0.5 + 0.5 * sin(uTime * 2.1 + aPhase * 3.1), 2.4);
          vAlpha = bead * twinkle;
          vHue = 0.5 + 0.5 * sin(aPhase + uTime * 0.6);

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = max(0.0, aSize * bead * (0.78 + 0.35 * twinkle) * uPixelRatio / max(1.0, -mvPos.z));
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vAlpha;
        varying float vHue;

        void main() {
          if (vAlpha < 0.01) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float r = length(uv);
          if (r > 0.5) discard;
          float halo = exp(-r * 6.2);
          float crossStar = exp(-abs(uv.x) * 24.0) * exp(-abs(uv.y) * 5.2)
                          + exp(-abs(uv.y) * 24.0) * exp(-abs(uv.x) * 5.2);
          float glow = clamp(halo * 0.85 + crossStar * 0.72, 0.0, 1.0);
          vec3 col = mix(vec3(0.86, 0.96, 1.0), vec3(1.0, 0.95, 0.88), vHue * 0.45);
          gl_FragColor = vec4(col, glow * vAlpha * uOpacity * 0.92);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.silkGlintPoints = new THREE.Points(glintGeo, this.silkGlintMat);
    this.silkGlintPoints.frustumCulled = false;
    this.silkWebGroup.add(this.silkGlintPoints);

    // ---- SHARED VELVET MIDNIGHT WEAVER GEOMETRIES & FACTORY (3 Co-Weaving Friends!) ----
    const createSpiderAbdomenTextures = (primaryHex, primarySoftHex, secondaryHex, secondarySoftHex, primaryEm, secondaryEm) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');

      const ec = document.createElement('canvas');
      ec.width = 512;
      ec.height = 512;
      const ectx = ec.getContext('2d');

      const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
      baseGrad.addColorStop(0.0, '#090b14');
      baseGrad.addColorStop(0.45, '#121526');
      baseGrad.addColorStop(0.75, '#0e101c');
      baseGrad.addColorStop(1.0, '#07080f');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, 512, 512);

      ectx.fillStyle = '#09070e';
      ectx.fillRect(0, 0, 512, 512);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.lineWidth = 1.5;
      for (let y = 20; y < 492; y += 14) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }

      const drawMarkings = (targetCtx, isEmissive) => {
        const colA = isEmissive ? primaryEm : primaryHex;
        const colASoft = isEmissive ? primaryEm : primarySoftHex;
        const colB = isEmissive ? secondaryEm : secondaryHex;
        const colBSoft = isEmissive ? secondaryEm : secondarySoftHex;

        targetCtx.fillStyle = colA;
        targetCtx.beginPath();
        targetCtx.moveTo(256, 118);
        targetCtx.quadraticCurveTo(294, 178, 256, 246);
        targetCtx.quadraticCurveTo(218, 178, 256, 118);
        targetCtx.fill();

        for (let row = 0; row < 4; row++) {
          const cy = 258 + row * 46;
          const span = 52 - row * 9;
          targetCtx.strokeStyle = row % 2 === 0 ? colASoft : colBSoft;
          targetCtx.lineWidth = 7 - row * 1.1;
          targetCtx.lineCap = 'round';
          targetCtx.beginPath();
          targetCtx.moveTo(256 - span, cy + 14);
          targetCtx.quadraticCurveTo(256, cy - 12, 256 + span, cy + 14);
          targetCtx.stroke();
        }

        const flecks = [
          [206, 152, 8, 16, -0.35],
          [306, 152, 8, 16,  0.35],
          [194, 214, 7, 13, -0.25],
          [318, 214, 7, 13,  0.25],
          [214, 276, 5.5, 10, -0.18],
          [298, 276, 5.5, 10,  0.18],
        ];
        targetCtx.fillStyle = colB;
        for (const [fx, fy, rx, ry, rot] of flecks) {
          targetCtx.save();
          targetCtx.translate(fx, fy);
          targetCtx.rotate(rot);
          targetCtx.beginPath();
          targetCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          targetCtx.fill();
          targetCtx.restore();
        }

        targetCtx.fillStyle = colB;
        targetCtx.beginPath();
        targetCtx.ellipse(256, 178, 5.5, 22, 0, 0, Math.PI * 2);
        targetCtx.fill();
      };

      drawMarkings(ctx, false);
      drawMarkings(ectx, true);

      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      const emissiveMap = new THREE.CanvasTexture(ec);
      emissiveMap.colorSpace = THREE.SRGBColorSpace;
      return { map, emissiveMap };
    };

    const abdPts = [
      new THREE.Vector2(0.004, -0.34),
      new THREE.Vector2(0.065, -0.31),
      new THREE.Vector2(0.145, -0.22),
      new THREE.Vector2(0.205, -0.10),
      new THREE.Vector2(0.220,  0.02),
      new THREE.Vector2(0.175,  0.12),
      new THREE.Vector2(0.075,  0.17),
      new THREE.Vector2(0.004,  0.18),
    ];
    const abdGeo = new THREE.LatheGeometry(abdPts, 28);
    const spinTipGeo = new THREE.ConeGeometry(0.022, 0.065, 8);
    spinTipGeo.rotateX(Math.PI);
    const cephaloGeo = new THREE.SphereGeometry(0.132, 20, 14);
    const collarGeo = new THREE.SphereGeometry(0.042, 12, 8);
    const eyeGeo = new THREE.SphereGeometry(0.015, 8, 6);
    const palpGeo = new THREE.CylinderGeometry(0.011, 0.018, 0.14, 8);
    palpGeo.translate(0, 0.07, 0);
    const kneeBandGeo = new THREE.SphereGeometry(0.024, 8, 6);

    const makeLimbGeo = (rTop, rBot, len) => {
      const g = new THREE.CylinderGeometry(rBot, rTop, len, 8);
      g.rotateZ(-Math.PI * 0.5);
      g.translate(len * 0.5, 0, 0);
      return g;
    };
    const legSpecs = [
      { yOff: 0.20, baseYaw:  0.86, femur: 0.33, tibia: 0.32, tarsus: 0.22, liftBase: 0.42 },
      { yOff: 0.16, baseYaw:  0.34, femur: 0.30, tibia: 0.29, tarsus: 0.20, liftBase: 0.38 },
      { yOff: 0.11, baseYaw: -0.26, femur: 0.23, tibia: 0.22, tarsus: 0.16, liftBase: 0.34 },
      { yOff: 0.06, baseYaw: -0.94, femur: 0.32, tibia: 0.31, tarsus: 0.22, liftBase: 0.40 },
    ].map((sp) => ({
      ...sp,
      femurGeo: makeLimbGeo(0.022, 0.017, sp.femur),
      tibiaGeo: makeLimbGeo(0.016, 0.011, sp.tibia),
      tarsusGeo: makeLimbGeo(0.010, 0.004, sp.tarsus),
    }));

    const eyeOffsets = [
      [-0.026, 0.268, 0.115, 1.15],
      [ 0.026, 0.268, 0.115, 1.15],
      [-0.056, 0.254, 0.105, 0.80],
      [ 0.056, 0.254, 0.105, 0.80],
      [-0.022, 0.246, 0.132, 0.88],
      [ 0.022, 0.246, 0.132, 0.88],
      [-0.070, 0.236, 0.098, 0.68],
      [ 0.070, 0.236, 0.098, 0.68],
    ];

    const buildVelvetSpider = (cfg) => {
      const mats = [];
      const trackM = (mat, maxOp = 0.98) => {
        mat.transparent = true;
        mat.opacity = 0.0;
        mat.depthWrite = false;
        mat.userData.maxOp = maxOp;
        mats.push(mat);
        return mat;
      };

      const abdTex = createSpiderAbdomenTextures(
        cfg.primary, cfg.primarySoft, cfg.secondary, cfg.secondarySoft, cfg.primaryEm, cfg.secondaryEm
      );
      const abdMat = trackM(new THREE.MeshPhysicalMaterial({
        map: abdTex.map,
        emissiveMap: abdTex.emissiveMap,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.66,
        roughness: 0.25,
        metalness: 0.16,
        clearcoat: 0.90,
        clearcoatRoughness: 0.15,
      }), 0.99);

      const obsidianMat = trackM(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#141726'),
        emissive: new THREE.Color('#1f1a2e'),
        emissiveIntensity: 0.44,
        roughness: 0.16,
        metalness: 0.34,
        clearcoat: 0.96,
        clearcoatRoughness: 0.08,
      }), 0.99);

      const jointAccentMat = trackM(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(cfg.jointColor),
        emissive: new THREE.Color(cfg.jointEmissive),
        emissiveIntensity: 0.52,
        roughness: 0.22,
        metalness: 0.38,
        clearcoat: 0.85,
      }), 0.99);

      const eyeMat = trackM(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#fef3c7'),
        emissive: new THREE.Color(cfg.eyeEmissive),
        emissiveIntensity: 0.95,
        roughness: 0.04,
        metalness: 0.12,
        clearcoat: 1.0,
      }), 0.99);

      const haloMat = trackM(new THREE.SpriteMaterial({
        map: this.glowTex,
        color: new THREE.Color('#94a3b8'),
        blending: THREE.AdditiveBlending,
      }), 0.20);

      const root = new THREE.Group();
      const body = new THREE.Group();
      root.add(body);

      const halo = new THREE.Sprite(haloMat);
      halo.position.set(0, 0.02, -0.08);
      halo.scale.set(1.45, 1.45, 1);
      body.add(halo);

      const abdomen = new THREE.Mesh(abdGeo, abdMat);
      abdomen.rotation.y = Math.PI * 0.5;
      abdomen.scale.set(0.86, 1.04, 1.04);
      abdomen.position.set(0, -0.16, 0.09);
      body.add(abdomen);

      for (const side of [-1, 1]) {
        const tip = new THREE.Mesh(spinTipGeo, obsidianMat);
        tip.position.set(side * 0.026, -0.49, 0.06);
        tip.rotation.z = side * 0.22;
        body.add(tip);
      }

      const cephalo = new THREE.Mesh(cephaloGeo, obsidianMat);
      cephalo.scale.set(0.92, 1.15, 0.76);
      cephalo.position.set(0, 0.14, 0.075);
      body.add(cephalo);

      const collar = new THREE.Mesh(collarGeo, jointAccentMat);
      collar.scale.set(1.1, 1.4, 0.45);
      collar.position.set(0, 0.11, 0.155);
      body.add(collar);

      for (const [ex, ey, ez, sc] of eyeOffsets) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(ex, ey, ez);
        eye.scale.setScalar(sc);
        body.add(eye);
      }

      const pedipalps = [];
      for (const side of [-1, 1]) {
        const palp = new THREE.Mesh(palpGeo, obsidianMat);
        palp.position.set(side * 0.055, 0.23, 0.065);
        palp.rotation.set(-0.25, 0, -side * 0.34);
        body.add(palp);
        pedipalps.push({ mesh: palp, side });
      }

      const legs = [];
      for (let pair = 0; pair < legSpecs.length; pair++) {
        const sp = legSpecs[pair];
        for (const side of [-1, 1]) {
          const hipMount = new THREE.Group();
          hipMount.position.set(side * 0.095, sp.yOff, 0.065);
          if (side < 0) hipMount.rotation.z = Math.PI;
          body.add(hipMount);

          const swingPivot = new THREE.Group();
          hipMount.add(swingPivot);
          swingPivot.add(new THREE.Mesh(sp.femurGeo, obsidianMat));

          const kneeJoint = new THREE.Group();
          kneeJoint.position.set(sp.femur, 0, 0);
          swingPivot.add(kneeJoint);
          kneeJoint.add(new THREE.Mesh(kneeBandGeo, jointAccentMat));
          kneeJoint.add(new THREE.Mesh(sp.tibiaGeo, obsidianMat));

          const ankleJoint = new THREE.Group();
          ankleJoint.position.set(sp.tibia, 0, 0);
          kneeJoint.add(ankleJoint);
          const ankleBead = new THREE.Mesh(kneeBandGeo, jointAccentMat);
          ankleBead.scale.setScalar(0.68);
          ankleJoint.add(ankleBead);
          ankleJoint.add(new THREE.Mesh(sp.tarsusGeo, obsidianMat));

          const gaitGroup = (pair + (side > 0 ? 0 : 1)) % 2;
          legs.push({
            swingPivot,
            kneeJoint,
            ankleJoint,
            side,
            pair,
            gaitGroup,
            baseYaw: side > 0 ? sp.baseYaw : -sp.baseYaw,
            liftBase: sp.liftBase,
          });
        }
      }

      body.position.set(0, 0.38, 0.03);
      this.silkActorsGroup.add(root);

      return {
        root,
        body,
        legs,
        pedipalps,
        mats,
        abdomen,
        baseScale: cfg.scale,
        walkPoints: cfg.walkPoints,
        angle: cfg.initAngle,
        restAngle: cfg.restAngle,
        phaseOffset: cfg.phaseOffset,
      };
    };

    // Trio of Velvet Midnight Weavers: Crimson Sovereign, Amber Weaver & Garnet Artisan
    this.silkSpiders = [
      buildVelvetSpider({
        primary: '#b91c1c',
        primarySoft: '#991b1b',
        secondary: '#f59e0b',
        secondarySoft: '#d97706',
        primaryEm: 'rgba(220, 38, 38, 0.65)',
        secondaryEm: 'rgba(245, 158, 11, 0.72)',
        jointColor: '#b45309',
        jointEmissive: '#dc2626',
        eyeEmissive: '#dc2626',
        scale: 0.90,
        walkPoints: builders[0].walkPoints,
        initAngle: -Math.PI * 0.5,
        restAngle: -Math.PI * 0.72,
        phaseOffset: 0.0,
      }),
      buildVelvetSpider({
        primary: '#d97706',
        primarySoft: '#b45309',
        secondary: '#ef4444',
        secondarySoft: '#b91c1c',
        primaryEm: 'rgba(245, 158, 11, 0.70)',
        secondaryEm: 'rgba(220, 38, 38, 0.62)',
        jointColor: '#dc2626',
        jointEmissive: '#f59e0b',
        eyeEmissive: '#f59e0b',
        scale: 0.80,
        walkPoints: builders[1].walkPoints,
        initAngle: Math.PI,
        restAngle: -Math.PI * 0.62,
        phaseOffset: 1.9,
      }),
      buildVelvetSpider({
        primary: '#9f1239',
        primarySoft: '#881337',
        secondary: '#fb923c',
        secondarySoft: '#ea580c',
        primaryEm: 'rgba(225, 29, 72, 0.68)',
        secondaryEm: 'rgba(251, 146, 60, 0.72)',
        jointColor: '#ea580c',
        jointEmissive: '#e11d48',
        eyeEmissive: '#fb923c',
        scale: 0.72,
        walkPoints: builders[2].walkPoints,
        initAngle: -Math.PI * 0.75,
        restAngle: -Math.PI * 0.80,
        phaseOffset: 3.7,
      }),
    ];

    this.silkGroup.visible = false;
    this.scene.add(this.silkGroup);
  }

  // 3D WORLD 34: "Fireworks" — Classic Pyrotechnic Show
  // Bottle Rockets (zipping wobbly volleys + crackle pop), Buzz-Bombs (spinning winged corkscrew
  // helicopters + tilted pinwheel burst), Classic Sky Rockets (Peony, Chrysanthemum, Weeping Willow,
  // Saturn Ring & Golden Palm), and Blockbusters (giant Brocade Crowns + Secondary Crackle Clusters).
  _initFireworks() {
    this.fireworksGroup = new THREE.Group();
    this._fwAge = 0;
    this._fwShowTimer = 0.12;
    this._fwCueIndex = 0;
    this._fwSkyPatternIdx = 0;
    this._fwBlockPatternIdx = 0;
    this._fwNextParticleSlot = 0;
    this._fwNextFlashSlot = 0;
    this._fwPendingQueue = [];

    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // Classic vibrant pyrotechnic chemical color library (Strontium red, Barium green, Copper blue,
    // Sodium gold, Magnesium white, Potassium violet, Neon coral, Electric aqua, Hot magenta, Lime)
    this._fwColors = [
      { r: 1.00, g: 0.18, b: 0.28 }, // 0: Strontium Crimson
      { r: 1.00, g: 0.82, b: 0.28 }, // 1: Sodium Gold
      { r: 0.18, g: 0.68, b: 1.00 }, // 2: Copper Cobalt
      { r: 0.22, g: 0.96, b: 0.48 }, // 3: Barium Emerald
      { r: 0.82, g: 0.36, b: 1.00 }, // 4: Potassium Violet
      { r: 1.00, g: 0.46, b: 0.16 }, // 5: Tangerine Flame
      { r: 0.20, g: 0.98, b: 0.92 }, // 6: Electric Aqua
      { r: 1.00, g: 0.96, b: 0.86 }, // 7: Magnesium Silver-White
      { r: 1.00, g: 0.24, b: 0.72 }, // 8: Hot Magenta
      { r: 0.68, g: 1.00, b: 0.22 }, // 9: Buzz-Bomb Lime
    ];

    // Procedural vintage firework tube stripe textures (SRGBColorSpace)
    const makeStripeTex = (bgHex, stripeHex, accentHex, stars = false) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 256, 256);

      // Diagonal barber-pole stripes
      ctx.save();
      ctx.fillStyle = stripeHex;
      for (let i = -256; i < 512; i += 44) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 18, 0);
        ctx.lineTo(i + 18 + 256, 256);
        ctx.lineTo(i + 256, 256);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Gold collar bands
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 18, 256, 16);
      ctx.fillRect(0, 220, 256, 14);

      if (stars) {
        ctx.fillStyle = '#fff5cf';
        for (let s = 0; s < 6; s++) {
          const sx = 22 + s * 42;
          const sy = 128;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const rad = k % 2 === 0 ? 11 : 4.6;
            const ang = (k / 10) * Math.PI * 2 - Math.PI * 0.5;
            const px = sx + Math.cos(ang) * rad;
            const py = sy + Math.sin(ang) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = maxAniso;
      this._ownedTextures.push(tex);
      return tex;
    };

    const bottleTex = makeStripeTex('#c91d2e', '#f8ebd2', '#f0b840', false);
    const buzzTex = makeStripeTex('#182442', '#39ff88', '#ff3b9a', false);
    const skyRedTex = makeStripeTex('#b8182b', '#f9f1de', '#eab848', true);
    const skyBlueTex = makeStripeTex('#183a88', '#f5eedc', '#f0bf4c', true);
    const skyGreenTex = makeStripeTex('#126a46', '#f7f0dc', '#f0bf4c', true);

    // Soft radial flash sprite texture
    const flashCanvas = document.createElement('canvas');
    flashCanvas.width = 256;
    flashCanvas.height = 256;
    const fctx = flashCanvas.getContext('2d');
    const fGrad = fctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    fGrad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    fGrad.addColorStop(0.16, 'rgba(255,248,224,0.88)');
    fGrad.addColorStop(0.42, 'rgba(255,220,165,0.32)');
    fGrad.addColorStop(0.75, 'rgba(255,190,120,0.06)');
    fGrad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
    fctx.fillStyle = fGrad;
    fctx.fillRect(0, 0, 256, 256);
    const flashTex = new THREE.CanvasTexture(flashCanvas);
    flashTex.colorSpace = THREE.SRGBColorSpace;
    this._ownedTextures.push(flashTex);

    // ---------------------------------------------------------
    // 1. GPU PARTICLE CLOUD (3,200 fiery stars, crackle strobes & embers)
    // ---------------------------------------------------------
    const MAX_P = 3200;
    this._fwMaxP = MAX_P;
    this._fwPPos = new Float32Array(MAX_P * 3);
    this._fwPPrev = new Float32Array(MAX_P * 3);
    this._fwPVel = new Float32Array(MAX_P * 3);
    this._fwPCol = new Float32Array(MAX_P * 3);
    this._fwPCol1 = new Float32Array(MAX_P * 3);
    this._fwPCol2 = new Float32Array(MAX_P * 3);
    this._fwPSize = new Float32Array(MAX_P);
    this._fwPAlpha = new Float32Array(MAX_P);
    this._fwPKind = new Float32Array(MAX_P);
    this._fwPAge = new Float32Array(MAX_P);
    this._fwPMaxAge = new Float32Array(MAX_P);
    this._fwPDrag = new Float32Array(MAX_P);
    this._fwPGrav = new Float32Array(MAX_P);
    this._fwPTrail = new Float32Array(MAX_P);
    this._fwPPhase = new Float32Array(MAX_P);
    this._fwPBaseSize = new Float32Array(MAX_P);
    this._fwPActive = new Uint8Array(MAX_P);

    const pGeo = new THREE.BufferGeometry();
    this._fwPPosAttr = new THREE.BufferAttribute(this._fwPPos, 3);
    this._fwPColAttr = new THREE.BufferAttribute(this._fwPCol, 3);
    this._fwPSizeAttr = new THREE.BufferAttribute(this._fwPSize, 1);
    this._fwPAlphaAttr = new THREE.BufferAttribute(this._fwPAlpha, 1);
    this._fwPKindAttr = new THREE.BufferAttribute(this._fwPKind, 1);
    this._fwPPosAttr.setUsage(THREE.DynamicDrawUsage);
    this._fwPColAttr.setUsage(THREE.DynamicDrawUsage);
    this._fwPSizeAttr.setUsage(THREE.DynamicDrawUsage);
    this._fwPAlphaAttr.setUsage(THREE.DynamicDrawUsage);
    this._fwPKindAttr.setUsage(THREE.DynamicDrawUsage);
    pGeo.setAttribute('position', this._fwPPosAttr);
    pGeo.setAttribute('aColor', this._fwPColAttr);
    pGeo.setAttribute('aSize', this._fwPSizeAttr);
    pGeo.setAttribute('aAlpha', this._fwPAlphaAttr);
    pGeo.setAttribute('aKind', this._fwPKindAttr);

    this._fwPointsMat = new THREE.ShaderMaterial({
      uniforms: {
        uOpacity: { value: 0.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        attribute float aKind;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vKind;
        void main() {
          vColor = aColor;
          vAlpha = aAlpha;
          vKind = aKind;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mvPos.z);
          gl_PointSize = clamp(aSize * uPixelRatio * (275.0 / dist), 0.0, 68.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec3 vColor;
        varying float vAlpha;
        varying float vKind;
        void main() {
          if (vAlpha <= 0.004 || uOpacity <= 0.004) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float d = length(uv) * 2.0;
          if (d > 1.0) discard;

          // Hot incandescent core + smooth glowing halo
          float core = exp(-d * d * 9.5);
          float halo = pow(max(0.0, 1.0 - d), 2.35);

          // Crackle strobe stars get crisp 4-point sparkle diffraction rays
          float crossRay = 0.0;
          if (vKind > 0.5 && vKind < 1.5) {
            float ax = exp(-abs(uv.x) * 22.0) * max(0.0, 1.0 - abs(uv.y) * 2.1);
            float ay = exp(-abs(uv.y) * 22.0) * max(0.0, 1.0 - abs(uv.x) * 2.1);
            crossRay = (ax + ay) * 0.72;
          }

          float intensity = core * 1.15 + halo * 0.62 + crossRay;
          vec3 col = mix(vColor, vec3(1.0, 0.99, 0.94), clamp(core * 0.85 + crossRay * 0.55, 0.0, 1.0));
          float alpha = clamp(intensity * vAlpha * uOpacity, 0.0, 1.0);
          gl_FragColor = vec4(col * intensity, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._fwPoints = new THREE.Points(pGeo, this._fwPointsMat);
    this._fwPoints.frustumCulled = false;
    this._fwPoints.renderOrder = 22;
    this.fireworksGroup.add(this._fwPoints);

    // ---------------------------------------------------------
    // 2. LUMINOUS STREAK TAILS (3,200 paired velocity-stretched trails)
    // ---------------------------------------------------------
    this._fwLinePos = new Float32Array(MAX_P * 2 * 3);
    this._fwLineCol = new Float32Array(MAX_P * 2 * 3);
    const lGeo = new THREE.BufferGeometry();
    this._fwLinePosAttr = new THREE.BufferAttribute(this._fwLinePos, 3);
    this._fwLineColAttr = new THREE.BufferAttribute(this._fwLineCol, 3);
    this._fwLinePosAttr.setUsage(THREE.DynamicDrawUsage);
    this._fwLineColAttr.setUsage(THREE.DynamicDrawUsage);
    lGeo.setAttribute('position', this._fwLinePosAttr);
    lGeo.setAttribute('color', this._fwLineColAttr);
    this._fwLineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this._fwLines = new THREE.LineSegments(lGeo, this._fwLineMat);
    this._fwLines.frustumCulled = false;
    this._fwLines.renderOrder = 21;
    this.fireworksGroup.add(this._fwLines);

    // ---------------------------------------------------------
    // 3. DETONATION FLASHES & BLOCKBUSTER SHOCKWAVE RINGS (16 pooled)
    // ---------------------------------------------------------
    this._fwFlashes = [];
    const ringGeo = new THREE.RingGeometry(0.88, 1.0, 48);
    for (let i = 0; i < 16; i++) {
      const sMat = new THREE.SpriteMaterial({
        map: flashTex,
        color: 0xffffff,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const sp = new THREE.Sprite(sMat);
      sp.visible = false;
      sp.renderOrder = 20;
      this.fireworksGroup.add(sp);

      const rMat = new THREE.MeshBasicMaterial({
        color: 0xfff0c8,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const ring = new THREE.Mesh(ringGeo, rMat);
      ring.visible = false;
      ring.renderOrder = 19;
      this.fireworksGroup.add(ring);

      this._fwFlashes.push({
        active: false,
        age: 0,
        maxAge: 0.35,
        maxScale: 4.0,
        hasRing: false,
        ringMaxScale: 3.5,
        sprite: sp,
        sMat,
        ring,
        rMat,
      });
    }

    // ---------------------------------------------------------
    // 4. COMPOSITE 3D ASCENDING PYROTECHNIC MODELS (14 reusable actors)
    // ---------------------------------------------------------
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0xd9b37c,
      roughness: 0.82,
      metalness: 0.04,
      transparent: true,
      opacity: 0.0,
    });
    const goldBandMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      roughness: 0.24,
      metalness: 0.84,
      transparent: true,
      opacity: 0.0,
    });
    const noseRedMat = new THREE.MeshStandardMaterial({
      color: 0xe32436,
      roughness: 0.36,
      metalness: 0.16,
      transparent: true,
      opacity: 0.0,
    });
    const noseGoldMat = new THREE.MeshStandardMaterial({
      color: 0xf7b938,
      roughness: 0.26,
      metalness: 0.72,
      transparent: true,
      opacity: 0.0,
    });
    const finDarkMat = new THREE.MeshStandardMaterial({
      color: 0x222c44,
      roughness: 0.52,
      metalness: 0.28,
      transparent: true,
      opacity: 0.0,
    });
    const rotorMat = new THREE.MeshStandardMaterial({
      color: 0x2df598,
      emissive: 0x105535,
      emissiveIntensity: 0.45,
      roughness: 0.38,
      metalness: 0.25,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
    });
    const flameMatBase = new THREE.MeshBasicMaterial({
      color: 0xfff1b8,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mortarMat = new THREE.MeshStandardMaterial({
      color: 0x3b3530,
      emissive: 0xff9b28,
      emissiveIntensity: 0.65,
      roughness: 0.65,
      metalness: 0.22,
      transparent: true,
      opacity: 0.0,
    });

    const bottleBodyMat = new THREE.MeshStandardMaterial({
      map: bottleTex,
      roughness: 0.48,
      metalness: 0.12,
      transparent: true,
      opacity: 0.0,
    });
    const buzzBodyMat = new THREE.MeshStandardMaterial({
      map: buzzTex,
      roughness: 0.32,
      metalness: 0.45,
      transparent: true,
      opacity: 0.0,
    });
    const skyBodyMats = [skyRedTex, skyBlueTex, skyGreenTex].map((tex) =>
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.42,
        metalness: 0.18,
        transparent: true,
        opacity: 0.0,
      })
    );

    this._fwActorMats = [
      woodMat,
      goldBandMat,
      noseRedMat,
      noseGoldMat,
      finDarkMat,
      rotorMat,
      mortarMat,
      bottleBodyMat,
      buzzBodyMat,
      ...skyBodyMats,
    ];

    const bottleTubeGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.30, 12);
    const bottleConeGeo = new THREE.ConeGeometry(0.044, 0.12, 12);
    const bottleStickGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.62, 6);
    const flameConeGeo = new THREE.ConeGeometry(0.045, 0.28, 10);

    const buzzTubeGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.32, 14);
    const buzzCapGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.035, 14);
    const buzzWingGeo = new THREE.BoxGeometry(0.30, 0.012, 0.095);
    const buzzNozzleGeo = new THREE.ConeGeometry(0.032, 0.18, 8);

    const skyTubeGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.48, 16);
    const skyConeGeo = new THREE.ConeGeometry(0.088, 0.24, 16);
    const skyCollarGeo = new THREE.CylinderGeometry(0.074, 0.074, 0.055, 16);
    const skyStickGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.92, 6);
    const skyFinShape = new THREE.Shape();
    skyFinShape.moveTo(0, 0);
    skyFinShape.lineTo(0.11, -0.06);
    skyFinShape.lineTo(0.10, -0.18);
    skyFinShape.lineTo(0, -0.14);
    skyFinShape.closePath();
    const skyFinGeo = new THREE.ExtrudeGeometry(skyFinShape, { depth: 0.012, bevelEnabled: false });

    const mortarSphereGeo = new THREE.SphereGeometry(0.11, 14, 12);
    const mortarBandGeo = new THREE.TorusGeometry(0.112, 0.014, 8, 20);

    const buildBottleMesh = () => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(bottleTubeGeo, bottleBodyMat);
      const cone = new THREE.Mesh(bottleConeGeo, noseRedMat);
      cone.position.y = 0.21;
      const stick = new THREE.Mesh(bottleStickGeo, woodMat);
      stick.position.set(0.042, -0.26, 0);
      const flame = new THREE.Mesh(flameConeGeo, flameMatBase.clone());
      flame.rotation.x = Math.PI;
      flame.position.y = -0.27;
      g.add(body, cone, stick, flame);
      return { root: g, flame, spinGroup: null };
    };

    const buildBuzzMesh = () => {
      const g = new THREE.Group();
      const spinG = new THREE.Group();
      const body = new THREE.Mesh(buzzTubeGeo, buzzBodyMat);
      const capTop = new THREE.Mesh(buzzCapGeo, goldBandMat);
      capTop.position.y = 0.16;
      const capBot = new THREE.Mesh(buzzCapGeo, goldBandMat);
      capBot.position.y = -0.16;
      const wingL = new THREE.Mesh(buzzWingGeo, rotorMat);
      wingL.position.set(-0.17, 0.02, 0);
      wingL.rotation.x = 0.36;
      const wingR = new THREE.Mesh(buzzWingGeo, rotorMat);
      wingR.position.set(0.17, 0.02, 0);
      wingR.rotation.x = -0.36;
      const flame1 = new THREE.Mesh(buzzNozzleGeo, flameMatBase.clone());
      flame1.position.set(0.08, -0.05, 0.06);
      flame1.rotation.z = -Math.PI * 0.45;
      const flame2 = new THREE.Mesh(buzzNozzleGeo, flameMatBase.clone());
      flame2.position.set(-0.08, -0.05, -0.06);
      flame2.rotation.z = Math.PI * 0.45;
      spinG.add(body, capTop, capBot, wingL, wingR, flame1, flame2);
      g.add(spinG);
      return { root: g, flame: flame1, flame2, spinGroup: spinG };
    };

    const buildSkyMesh = (idx) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(skyTubeGeo, skyBodyMats[idx % skyBodyMats.length]);
      const collar = new THREE.Mesh(skyCollarGeo, goldBandMat);
      collar.position.y = 0.22;
      const cone = new THREE.Mesh(skyConeGeo, idx % 2 === 0 ? noseRedMat : noseGoldMat);
      cone.position.y = 0.36;
      const stick = new THREE.Mesh(skyStickGeo, woodMat);
      stick.position.set(0.075, -0.36, 0);
      for (let f = 0; f < 3; f++) {
        const fin = new THREE.Mesh(skyFinGeo, finDarkMat);
        const ang = (f / 3) * Math.PI * 2;
        fin.position.set(Math.cos(ang) * 0.058, -0.12, Math.sin(ang) * 0.058);
        fin.rotation.y = -ang;
        g.add(fin);
      }
      const flame = new THREE.Mesh(flameConeGeo, flameMatBase.clone());
      flame.scale.set(1.45, 1.75, 1.45);
      flame.rotation.x = Math.PI;
      flame.position.y = -0.44;
      g.add(body, collar, cone, stick, flame);
      return { root: g, flame, spinGroup: null };
    };

    const buildMortarMesh = () => {
      const g = new THREE.Group();
      const orb = new THREE.Mesh(mortarSphereGeo, mortarMat);
      const band = new THREE.Mesh(mortarBandGeo, goldBandMat);
      band.rotation.x = Math.PI * 0.5;
      const flame = new THREE.Mesh(flameConeGeo, flameMatBase.clone());
      flame.scale.set(1.9, 2.2, 1.9);
      flame.rotation.x = Math.PI;
      flame.position.y = -0.32;
      g.add(orb, band, flame);
      return { root: g, flame, spinGroup: null };
    };

    // Pool of 16 active firework projectiles (also handles secondary blockbuster bomblets)
    this._fwProjectiles = [];
    const poolTypes = [
      'bottle', 'bottle', 'bottle', 'bottle', 'bottle',
      'buzz', 'buzz', 'buzz', 'buzz',
      'sky', 'sky', 'sky', 'sky',
      'blockbuster', 'blockbuster', 'blockbuster',
    ];
    for (let i = 0; i < poolTypes.length; i++) {
      const t = poolTypes[i];
      let actor = null;
      if (t === 'bottle') {
        actor = buildBottleMesh();
        actor.root.scale.setScalar(1.75);
      } else if (t === 'buzz') {
        actor = buildBuzzMesh();
        actor.root.scale.setScalar(1.90);
      } else if (t === 'sky') {
        actor = buildSkyMesh(i);
        actor.root.scale.setScalar(1.68);
      } else {
        actor = buildMortarMesh();
        actor.root.scale.setScalar(1.65);
      }
      actor.root.visible = false;
      this.fireworksGroup.add(actor.root);
      this._fwProjectiles.push({
        poolType: t,
        active: false,
        kind: t,
        pattern: 'peony',
        x: 0, y: 0, z: -6,
        vx: 0, vy: 0, vz: 0,
        prevX: 0, prevY: 0, prevZ: -6,
        age: 0,
        fuse: 1.0,
        wobblePhase: 0,
        wobbleFreq: 14,
        wobbleAmp: 0.4,
        helixRadius: 0.35,
        helixSpeed: 16,
        baseX: 0, baseY: 0, baseZ: -6,
        c1: 0, c2: 1,
        sparkTimer: 0,
        actor,
      });
    }

    // Secondary sub-shells spawned by Blockbusters (up to 24 simultaneous)
    this._fwBomblets = [];
    for (let i = 0; i < 24; i++) {
      this._fwBomblets.push({
        active: false,
        x: 0, y: 0, z: -6,
        vx: 0, vy: 0, vz: 0,
        age: 0,
        fuse: 0.5,
        c1: 7, c2: 1,
        sparkTimer: 0,
      });
    }

    // Reusable scratch vectors for zero-GC projectile orientation
    this._fwUpVec = new THREE.Vector3(0, 1, 0);
    this._fwDirVec = new THREE.Vector3();
    this._fwQuat = new THREE.Quaternion();

    this.fireworksGroup.visible = false;
    this.scene.add(this.fireworksGroup);
  }

  _resetFireworksState() {
    this._fwAge = 0;
    this._fwShowTimer = 0.14;
    this._fwCueIndex = 0;
    this._fwPendingQueue.length = 0;
    this._fwPActive.fill(0);
    this._fwPAlpha.fill(0);
    this._fwLineCol.fill(0);
    this._fwPAlphaAttr.needsUpdate = true;
    this._fwLineColAttr.needsUpdate = true;
    for (let i = 0; i < this._fwProjectiles.length; i++) {
      this._fwProjectiles[i].active = false;
      this._fwProjectiles[i].actor.root.visible = false;
    }
    for (let i = 0; i < this._fwBomblets.length; i++) {
      this._fwBomblets[i].active = false;
    }
    for (let i = 0; i < this._fwFlashes.length; i++) {
      this._fwFlashes[i].active = false;
      this._fwFlashes[i].sprite.visible = false;
      this._fwFlashes[i].ring.visible = false;
    }
  }

  _spawnFwParticle(x, y, z, vx, vy, vz, maxAge, size, drag, grav, trailLen, kind, c1, c2) {
    const idx = this._fwNextParticleSlot;
    this._fwNextParticleSlot = (idx + 1) % this._fwMaxP;
    const i3 = idx * 3;
    this._fwPActive[idx] = 1;
    this._fwPPos[i3] = x;
    this._fwPPos[i3 + 1] = y;
    this._fwPPos[i3 + 2] = z;
    this._fwPPrev[i3] = x;
    this._fwPPrev[i3 + 1] = y;
    this._fwPPrev[i3 + 2] = z;
    this._fwPVel[i3] = vx;
    this._fwPVel[i3 + 1] = vy;
    this._fwPVel[i3 + 2] = vz;
    this._fwPAge[idx] = 0;
    this._fwPMaxAge[idx] = maxAge;
    this._fwPBaseSize[idx] = size;
    this._fwPSize[idx] = size;
    this._fwPDrag[idx] = drag;
    this._fwPGrav[idx] = grav;
    this._fwPTrail[idx] = trailLen;
    this._fwPKind[idx] = kind;
    this._fwPPhase[idx] = Math.random() * Math.PI * 2;
    this._fwPAlpha[idx] = 1.0;

    const colA = this._fwColors[c1 % this._fwColors.length];
    const colB = this._fwColors[c2 % this._fwColors.length];
    this._fwPCol1[i3] = colA.r;
    this._fwPCol1[i3 + 1] = colA.g;
    this._fwPCol1[i3 + 2] = colA.b;
    this._fwPCol2[i3] = colB.r;
    this._fwPCol2[i3 + 1] = colB.g;
    this._fwPCol2[i3 + 2] = colB.b;
    this._fwPCol[i3] = colA.r;
    this._fwPCol[i3 + 1] = colA.g;
    this._fwPCol[i3 + 2] = colA.b;
  }

  _triggerFwFlash(x, y, z, colIdx, maxScale, maxAge, hasRing = false, ringMaxScale = 3.2) {
    const slot = this._fwFlashes[this._fwNextFlashSlot];
    this._fwNextFlashSlot = (this._fwNextFlashSlot + 1) % this._fwFlashes.length;
    const col = this._fwColors[colIdx % this._fwColors.length];
    slot.active = true;
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.maxScale = maxScale;
    slot.hasRing = hasRing;
    slot.ringMaxScale = ringMaxScale;
    slot.sprite.position.set(x, y, z);
    slot.sMat.color.setRGB(
      Math.min(1, col.r * 0.55 + 0.55),
      Math.min(1, col.g * 0.55 + 0.55),
      Math.min(1, col.b * 0.55 + 0.55)
    );
    slot.sprite.visible = true;
    if (hasRing) {
      slot.ring.position.set(x, y, z);
      slot.ring.rotation.set((Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.45, 0);
      slot.rMat.color.setRGB(
        Math.min(1, col.r * 0.65 + 0.42),
        Math.min(1, col.g * 0.65 + 0.42),
        Math.min(1, col.b * 0.65 + 0.42)
      );
      slot.ring.visible = true;
    } else {
      slot.ring.visible = false;
    }
  }

  _launchFwProjectile(kind, halfW, halfH, xHintNorm = null) {
    // Pick an inactive slot matching poolType
    let slot = null;
    for (let i = 0; i < this._fwProjectiles.length; i++) {
      const p = this._fwProjectiles[i];
      if (p.poolType === kind && !p.active) {
        slot = p;
        break;
      }
    }
    if (!slot) return;

    const xMin = -halfW * 0.76;
    const xMax = this.fullFrameMode ? halfW * 0.76 : halfW * 0.42;
    const spanX = xMax - xMin;
    const normX = xHintNorm !== null ? THREE.MathUtils.clamp(xHintNorm, 0.06, 0.94) : (0.10 + Math.random() * 0.80);
    const targetX = xMin + normX * spanX;
    const launchX = THREE.MathUtils.clamp(targetX + (Math.random() - 0.5) * halfW * 0.42, xMin - 0.8, xMax + 0.8);
    const launchY = -halfH * 1.04;
    const zDepth = -5.2 - Math.random() * 2.4;

    slot.active = true;
    slot.kind = kind;
    slot.age = 0;
    slot.sparkTimer = 0;
    slot.baseX = launchX;
    slot.baseY = launchY;
    slot.baseZ = zDepth;
    slot.x = launchX;
    slot.y = launchY;
    slot.z = zDepth;
    slot.prevX = launchX;
    slot.prevY = launchY;
    slot.prevZ = zDepth;
    slot.wobblePhase = Math.random() * Math.PI * 2;

    if (kind === 'bottle') {
      const targetY = halfH * (0.04 + Math.random() * 0.54);
      slot.fuse = 0.62 + Math.random() * 0.30;
      const grav = 3.2;
      slot.vx = (targetX - launchX) / slot.fuse;
      slot.vy = (targetY - launchY + 0.5 * grav * slot.fuse * slot.fuse) / slot.fuse;
      slot.vz = (Math.random() - 0.5) * 0.8;
      slot.wobbleFreq = 19.0 + Math.random() * 7.0;
      slot.wobbleAmp = 0.32 + Math.random() * 0.22;
      const bottlePairs = [[0, 1], [7, 1], [6, 7], [5, 1], [8, 7]];
      const pair = bottlePairs[Math.floor(Math.random() * bottlePairs.length)];
      slot.c1 = pair[0];
      slot.c2 = pair[1];
    } else if (kind === 'buzz') {
      const targetY = halfH * (0.14 + Math.random() * 0.44);
      slot.fuse = 1.05 + Math.random() * 0.34;
      const grav = 1.4;
      slot.vx = (targetX - launchX) / slot.fuse;
      slot.vy = (targetY - launchY + 0.5 * grav * slot.fuse * slot.fuse) / slot.fuse;
      slot.vz = 0;
      slot.helixRadius = 0.26 + Math.random() * 0.16;
      slot.helixSpeed = (16.5 + Math.random() * 5.0) * (Math.random() < 0.5 ? 1 : -1);
      const buzzPairs = [[9, 6], [8, 1], [6, 4], [9, 7], [5, 8]];
      const pair = buzzPairs[Math.floor(Math.random() * buzzPairs.length)];
      slot.c1 = pair[0];
      slot.c2 = pair[1];
    } else if (kind === 'sky') {
      const targetY = halfH * (0.22 + Math.random() * 0.38);
      slot.fuse = 1.05 + Math.random() * 0.32;
      const grav = 3.4;
      slot.vx = (targetX - launchX) / slot.fuse;
      slot.vy = (targetY - launchY + 0.5 * grav * slot.fuse * slot.fuse) / slot.fuse;
      slot.vz = (Math.random() - 0.5) * 0.5;
      const patterns = ['chrysanthemum', 'willow', 'peony', 'saturn', 'palm'];
      slot.pattern = patterns[this._fwSkyPatternIdx % patterns.length];
      this._fwSkyPatternIdx++;
      const skyPairs = [
        [0, 1], // Crimson + Gold
        [1, 5], // Gold + Amber Willow
        [2, 6], // Cobalt + Aqua
        [3, 1], // Emerald + Gold
        [4, 8], // Violet + Magenta
        [0, 2], // Crimson + Cobalt
      ];
      const pair = slot.pattern === 'willow'
        ? [1, 5]
        : (slot.pattern === 'palm' ? [1, 7] : skyPairs[Math.floor(Math.random() * skyPairs.length)]);
      slot.c1 = pair[0];
      slot.c2 = pair[1];
    } else {
      // Blockbuster heavyweight grand aerial shell
      const targetY = halfH * (0.28 + Math.random() * 0.26);
      slot.fuse = 1.24 + Math.random() * 0.28;
      const grav = 3.2;
      slot.vx = (targetX - launchX) / slot.fuse;
      slot.vy = (targetY - launchY + 0.5 * grav * slot.fuse * slot.fuse) / slot.fuse;
      slot.vz = 0;
      const bPatterns = ['brocadeCluster', 'doubleCrown', 'brocadeCluster'];
      slot.pattern = bPatterns[this._fwBlockPatternIdx % bPatterns.length];
      this._fwBlockPatternIdx++;
      const blockPairs = [[1, 0], [1, 2], [7, 4], [1, 3], [5, 6]];
      const pair = blockPairs[Math.floor(Math.random() * blockPairs.length)];
      slot.c1 = pair[0];
      slot.c2 = pair[1];
    }

    slot.actor.root.position.set(launchX, launchY, zDepth);
    slot.actor.root.visible = true;
  }

  _detonateFwProjectile(p) {
    const x = p.x;
    const y = p.y;
    const z = p.z;

    if (p.kind === 'bottle') {
      // Snappy bright whistle-pop mini-burst with crackling strobe sparks
      this._triggerFwFlash(x, y, z, 7, 2.3, 0.20, false, 0);
      const count = 34;
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 2.4 + Math.random() * 2.5;
        const vx = Math.sin(phi) * Math.cos(theta) * spd;
        const vy = Math.cos(phi) * spd;
        const vz = Math.sin(phi) * Math.sin(theta) * spd * 0.65;
        this._spawnFwParticle(
          x, y, z, vx, vy, vz,
          0.62 + Math.random() * 0.42,
          0.95 + Math.random() * 0.45,
          2.6, 2.2, 0.09,
          1, // Strobe crackle!
          i % 3 === 0 ? 7 : p.c1, p.c2
        );
      }
      return;
    }

    if (p.kind === 'buzz') {
      // Spinning tilted double-ring pinwheel burst + hot core pop
      this._triggerFwFlash(x, y, z, p.c1, 3.1, 0.28, true, 2.2);
      const tiltX = (Math.random() - 0.5) * 1.1;
      const tiltY = (Math.random() - 0.5) * 1.1;
      const cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);
      const cosY = Math.cos(tiltY), sinY = Math.sin(tiltY);

      const ringCount = 46;
      for (let i = 0; i < ringCount; i++) {
        const ang = (i / ringCount) * Math.PI * 2;
        const spd = 3.2 + (i % 2) * 1.1 + Math.random() * 0.4;
        const rx = Math.cos(ang) * spd;
        const ry = Math.sin(ang) * spd * 0.26;
        const rz = Math.sin(ang) * spd;
        // Tilt ring in 3D
        const y1 = ry * cosX - rz * sinX;
        const z1 = ry * sinX + rz * cosX;
        const x2 = rx * cosY + z1 * sinY;
        const z2 = -rx * sinY + z1 * cosY;
        this._spawnFwParticle(
          x, y, z, x2, y1, z2,
          1.15 + Math.random() * 0.55,
          1.15 + Math.random() * 0.45,
          1.9, 1.85, 0.14,
          i % 2 === 0 ? 0 : 1,
          i % 2 === 0 ? p.c1 : p.c2, 7
        );
      }
      // Hot center burst
      for (let i = 0; i < 20; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = 1.1 + Math.random() * 1.4;
        this._spawnFwParticle(
          x, y, z,
          Math.sin(phi) * Math.cos(theta) * spd,
          Math.cos(phi) * spd,
          Math.sin(phi) * Math.sin(theta) * spd,
          0.75 + Math.random() * 0.35,
          1.0, 2.2, 1.9, 0.08, 1, 7, p.c2
        );
      }
      return;
    }

    if (p.kind === 'sky') {
      const pat = p.pattern;
      this._triggerFwFlash(x, y, z, p.c1, 4.4, 0.36, pat === 'saturn', 3.4);

      if (pat === 'willow') {
        // Huge romantic drooping golden weeping willow waterfall
        const count = 116;
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < count; i++) {
          const yy = 1 - (i / (count - 1)) * 2;
          const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
          const theta = goldenAngle * i + Math.random() * 0.18;
          const spd = 4.0 + Math.random() * 1.3;
          this._spawnFwParticle(
            x, y, z,
            Math.cos(theta) * rad * spd,
            yy * spd * 0.92 + 0.55,
            Math.sin(theta) * rad * spd * 0.72,
            2.45 + Math.random() * 0.95,
            1.15 + Math.random() * 0.45,
            1.55, 2.35, 0.28,
            i % 5 === 0 ? 1 : 0,
            1, 5
          );
        }
      } else if (pat === 'saturn') {
        // Sharp glowing tilted Saturn equatorial ring + contrasting inner sphere
        const tiltX = 0.55 + (Math.random() - 0.5) * 0.45;
        const tiltZ = (Math.random() - 0.5) * 0.65;
        const cosX = Math.cos(tiltX), sinX = Math.sin(tiltX);
        const cosZ = Math.cos(tiltZ), sinZ = Math.sin(tiltZ);
        const ringN = 64;
        for (let i = 0; i < ringN; i++) {
          const a = (i / ringN) * Math.PI * 2;
          const spd = 4.8 + (Math.random() - 0.5) * 0.35;
          const rx = Math.cos(a) * spd;
          const ry = 0;
          const rz = Math.sin(a) * spd;
          const y1 = ry * cosX - rz * sinX;
          const z1 = ry * sinX + rz * cosX;
          const x2 = rx * cosZ - y1 * sinZ;
          const y2 = rx * sinZ + y1 * cosZ;
          this._spawnFwParticle(
            x, y, z, x2, y2, z1 * 0.75,
            1.65 + Math.random() * 0.45,
            1.28, 1.75, 1.55, 0.15,
            i % 4 === 0 ? 1 : 0,
            p.c2, 7
          );
        }
        const coreN = 48;
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < coreN; i++) {
          const yy = 1 - (i / (coreN - 1)) * 2;
          const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
          const th = goldenAngle * i;
          const spd = 2.35 + Math.random() * 0.45;
          this._spawnFwParticle(
            x, y, z,
            Math.cos(th) * rad * spd,
            yy * spd,
            Math.sin(th) * rad * spd * 0.7,
            1.45 + Math.random() * 0.4,
            1.2, 1.85, 1.65, 0.11,
            0, p.c1, p.c1
          );
        }
      } else if (pat === 'palm') {
        // Bold sweeping golden palm fronds radiating outward with sparkling silver tips
        const frondCount = 14;
        for (let f = 0; f < frondCount; f++) {
          const a = (f / frondCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
          const elev = -0.35 + (f % 3) * 0.48 + (Math.random() - 0.5) * 0.15;
          const dx = Math.cos(a) * Math.cos(elev);
          const dy = Math.sin(elev) + 0.22;
          const dz = Math.sin(a) * Math.cos(elev) * 0.65;
          for (let k = 0; k < 7; k++) {
            const frac = (k + 1) / 7;
            const spd = 1.6 + frac * 4.2;
            const jitter = (1 - frac) * 0.25;
            this._spawnFwParticle(
              x, y, z,
              dx * spd + (Math.random() - 0.5) * jitter,
              dy * spd + (Math.random() - 0.5) * jitter,
              dz * spd + (Math.random() - 0.5) * jitter,
              1.6 + frac * 0.85,
              1.05 + frac * 0.55,
              1.55, 2.35, 0.24,
              k === 6 ? 1 : 0,
              k === 6 ? 7 : 1, 5
            );
          }
        }
      } else if (pat === 'peony') {
        // Crisp vivid dual-tone Peony bloom (saturated outer dome + bright contrasting heart)
        const outerN = 88;
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < outerN; i++) {
          const yy = 1 - (i / (outerN - 1)) * 2;
          const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
          const th = goldenAngle * i + Math.random() * 0.16;
          const spd = 4.4 + Math.random() * 0.8;
          this._spawnFwParticle(
            x, y, z,
            Math.cos(th) * rad * spd,
            yy * spd,
            Math.sin(th) * rad * spd * 0.72,
            1.65 + Math.random() * 0.55,
            1.35 + Math.random() * 0.35,
            1.8, 1.75, 0.12,
            0, p.c1, p.c1
          );
        }
        for (let i = 0; i < 36; i++) {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const spd = 1.8 + Math.random() * 0.9;
          this._spawnFwParticle(
            x, y, z,
            Math.sin(phi) * Math.cos(theta) * spd,
            Math.cos(phi) * spd,
            Math.sin(phi) * Math.sin(theta) * spd * 0.7,
            1.25 + Math.random() * 0.4,
            1.15, 1.9, 1.7, 0.09,
            1, p.c2, 7
          );
        }
      } else {
        // Classic Chrysanthemum: spherical starburst with long streaking luminous tails
        const count = 108;
        const goldenAngle = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < count; i++) {
          const yy = 1 - (i / (count - 1)) * 2;
          const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
          const th = goldenAngle * i + Math.random() * 0.15;
          const spd = 4.3 + Math.random() * 1.1;
          this._spawnFwParticle(
            x, y, z,
            Math.cos(th) * rad * spd,
            yy * spd,
            Math.sin(th) * rad * spd * 0.72,
            1.95 + Math.random() * 0.65,
            1.28 + Math.random() * 0.38,
            1.65, 1.95, 0.22,
            i % 4 === 0 ? 1 : 0,
            p.c1, p.c2
          );
        }
      }
      return;
    }

    // BLOCKBUSTER: Enormous multi-stage Grand Aerial Shell!
    this._triggerFwFlash(x, y, z, p.c1, 6.8, 0.52, true, 5.4);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));

    // 1. Giant Brocade Crown outer dome (165 shimmering long-tail stars)
    const crownN = 165;
    for (let i = 0; i < crownN; i++) {
      const yy = 1 - (i / (crownN - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
      const th = goldenAngle * i + Math.random() * 0.14;
      const spd = 5.4 + Math.random() * 1.65;
      this._spawnFwParticle(
        x, y, z,
        Math.cos(th) * rad * spd,
        yy * spd + 0.35,
        Math.sin(th) * rad * spd * 0.68,
        2.45 + Math.random() * 0.95,
        1.42 + Math.random() * 0.45,
        1.48, 2.05, 0.26,
        i % 3 === 0 ? 1 : 0,
        p.c1, 7
      );
    }

    // 2. Contrasting jewel-toned inner pistil (56 vivid stars)
    const pistilN = 56;
    for (let i = 0; i < pistilN; i++) {
      const yy = 1 - (i / (pistilN - 1)) * 2;
      const rad = Math.sqrt(Math.max(0, 1 - yy * yy));
      const th = goldenAngle * i;
      const spd = 2.65 + Math.random() * 0.75;
      this._spawnFwParticle(
        x, y, z,
        Math.cos(th) * rad * spd,
        yy * spd,
        Math.sin(th) * rad * spd * 0.68,
        1.75 + Math.random() * 0.5,
        1.32, 1.75, 1.85, 0.14,
        0, p.c2, p.c2
      );
    }

    // 3. Secondary Double-Break Crackle Bomblets (8 sub-shells that fly out and pop!)
    if (p.pattern === 'brocadeCluster') {
      let spawned = 0;
      const targetBomblets = 8;
      for (let b = 0; b < this._fwBomblets.length && spawned < targetBomblets; b++) {
        const bm = this._fwBomblets[b];
        if (bm.active) continue;
        const ang = (spawned / targetBomblets) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const elev = (Math.random() - 0.5) * 0.9;
        const spd = 4.6 + Math.random() * 1.4;
        bm.active = true;
        bm.x = x;
        bm.y = y;
        bm.z = z;
        bm.vx = Math.cos(ang) * Math.cos(elev) * spd;
        bm.vy = Math.sin(elev) * spd + 0.6;
        bm.vz = Math.sin(ang) * Math.cos(elev) * spd * 0.5;
        bm.age = 0;
        bm.fuse = 0.44 + Math.random() * 0.24;
        bm.c1 = 7;
        bm.c2 = p.c2;
        bm.sparkTimer = 0;
        spawned++;
      }
    }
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
      this._ensureLayer1World(this.canvasClock.current.shader, false);
      this._emitTitle(false);
    } else if (layerKey === 'atmos') {
      this._pushClockHistory(this.atmosClock);
      this.atmosClock.current = this.atmosClock.next;
      this.atmosClock.next = this.atmosDeck.next((a) => a === this.atmosClock.current);
      this.atmosClock.duration = rollClockDuration(this.clockSpecs.atmos);
      this.atmosClock.fadeSec = this.clockSpecs.atmos.fadeSec;
      this.atmosClock.elapsed = 0;
      this.atmosClock.blend = 0;
      this._ensureAtmos(this.atmosClock.current, false);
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
      this._ensureLayer1World(this.canvasClock.current.shader, false);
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
      this._ensureAtmos(this.atmosClock.current, false);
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
    this._schedulePrewarm(2600);
  }

  pause() {
    this.isRunning = false;
    this._lastFrameMs = 0;
    this._cancelPrewarm();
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
    this.backdropUniforms.uResolution.value.set(w, h);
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

    const wUnderwater = this.atmosWeights.underwater;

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

    const u = this.backdropUniforms;
    u.uTime.value = this.elapsed;
    u.uBgTime.value = this.elapsed * 0.21;    // Ultra-calm ~2.4x slower surface ripples & aurora/oil waves (15-30s+ breathing tempo)
    u.uColorTime.value = this.elapsed * 0.26; // Meditative color-wave sweeps (3+ min per hue cycle)
    u.uMoonPos.value.set(moonX, moonY);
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

    // Modular two-plane Layer 1 backdrop: Slot A renders active world (opaque),
    // Slot B activates ONLY during crossfade to dissolve the incoming world cleanly over Slot A
    const idA = smoothCanvas > 0.996 ? this.canvasClock.next.shader : this.canvasClock.current.shader;
    const isCrossfading = (
      smoothCanvas > 0.004 &&
      smoothCanvas < 0.996 &&
      this.canvasClock.next.shader !== idA
    );
    const matA = this._ensureLayer1World(idA, false);
    if (matA) {
      this.backdropMesh.material = matA;
      matA.uniforms.uSlotMorph.value = 0.0;
    }
    if (isCrossfading) {
      const matB = this._ensureLayer1World(this.canvasClock.next.shader, false);
      if (matB && matB !== this.backdropMesh.material) {
        this.backdropMeshB.material = matB;
        matB.uniforms.uSlotMorph.value = smoothCanvas;
        this.backdropMeshB.visible = true;
      } else {
        this.backdropMeshB.visible = false;
      }
    } else {
      this.backdropMeshB.visible = false;
    }

    // Tick live Layer 1 World 26 (Paint Splatter) canvas ONLY when active or crossfading in/out
    const splatterActive = (
      this.canvasClock.current.shader === 26 ||
      (smoothCanvas > 0.004 && this.canvasClock.next.shader === 26)
    );
    if (splatterActive) {
      this._ensurePaintSplatterCanvas();
      if (this.splatterState && !this.splatterState.wasActive) {
        this._resetPaintSplatterWall(true);
        this.splatterState.wasActive = true;
      }
      this._updatePaintSplatter(safeDt);
    } else if (this.splatterState && this.splatterState.wasActive) {
      this.splatterState.wasActive = false;
    }

    // Tick live Layer 1 World 27 (Crop Circles) canvas ONLY when active or crossfading in/out
    const cropActive = (
      this.canvasClock.current.shader === 27 ||
      (smoothCanvas > 0.004 && this.canvasClock.next.shader === 27)
    );
    if (cropActive) {
      this._ensureCropCirclesCanvas();
      if (this.cropState && !this.cropState.wasActive) {
        this._resetCropField(true);
        this.cropState.wasActive = true;
      }
      this._updateCropCircles(safeDt);
    } else if (this.cropState && this.cropState.wasActive) {
      this.cropState.wasActive = false;
    }

    // Quietly keep the next queued Layer 1 / Layer 2 / Layer 3 scene pre-warmed whenever clocks advance
    if (!this._prewarmHandle) {
      const nextL1 = this.canvasClock.next ? this.canvasClock.next.shader : -1;
      const nextW = this.subjectClock.next ? this.subjectClock.next.world3d : 5;
      if (
        (nextL1 >= 0 && this._layer1Materials && !this._layer1Materials.has(nextL1) && !this._layer1Loading.has(nextL1)) ||
        (this.atmosClock.next && !this._atmosReady[this.atmosClock.next] && !(this._atmosLoading && this._atmosLoading.has(this.atmosClock.next))) ||
        (nextW !== 5 && !this._worldReady[nextW]) ||
        (nextL1 === 26 && !this.splatterState) ||
        (nextL1 === 27 && !this.cropState)
      ) {
        this._schedulePrewarm(1500);
      }
    }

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

    // 4. Compute strict zero-overlap Layer 3 Subject weights before Layer 2 (globeGrid reads spherical conflict weights)
    const subjOut = smoothSubject <= 0.001 ? 1.0 : 1.0 - THREE.MathUtils.smootherstep(smoothSubject, 0.0, 0.46);
    const subjIn = smoothSubject <= 0.001 ? 0.0 : THREE.MathUtils.smootherstep(smoothSubject, 0.54, 1.0);
    for (let i = 0; i < THREE_WORLDS.length; i++) {
      let target = 0;
      if (this.subjectClock.current.world3d === i) target += subjOut;
      if (this.subjectClock.next.world3d === i) target += subjIn;
      this.worldWeights[i] = THREE.MathUtils.clamp(target, 0, 1);
    }

    // 4B. Modular Layer 2 Atmospheres (21 on-demand plugins in src/dreamscape/layer2/)
    const atmosCtx = { dt: safeDt, t, weight: 0, stageScaleX, smoothAtmos };
    for (let ai = 0; ai < ATMOS_TYPES.length; ai++) {
      const aKey = ATMOS_TYPES[ai];
      const aWeight = this.atmosWeights[aKey] || 0;
      const aPlugin = this._atmosPlugins.get(aKey);
      const aThresh = aPlugin ? aPlugin.threshold : 0.015;
      if (aWeight > aThresh) {
        if (!aPlugin) {
          this._ensureAtmos(aKey, false);
        } else {
          if (aPlugin.root) aPlugin.root.visible = true;
          atmosCtx.weight = aWeight;
          aPlugin.update.call(this, atmosCtx);
        }
      } else if (aPlugin && aPlugin.root && aPlugin.root.visible) {
        aPlugin.root.visible = false;
      }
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
    if (wTunnel > 0.008) this._ensureWorld(0);
    if (this.tunnelGroup) this.tunnelGroup.visible = wTunnel > 0.008;
    if (this.tunnelGroup && this.tunnelGroup.visible) {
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
    if (wPlanet > 0.008) this._ensureWorld(1);
    if (this.planetGroup) this.planetGroup.visible = wPlanet > 0.008;
    if (this.planetGroup && this.planetGroup.visible) {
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
    if (wBio > 0.008) this._ensureWorld(2);
    if (this.biolumGroup) this.biolumGroup.visible = wBio > 0.008;
    if (this.biolumGroup && this.biolumGroup.visible) {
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
    if (wVortex > 0.008) this._ensureWorld(3);
    if (this.vortexGroup) this.vortexGroup.visible = wVortex > 0.008;
    if (this.vortexGroup && this.vortexGroup.visible) {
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
    if (wOrrery > 0.008) this._ensureWorld(4);
    if (this.orreryGroup) this.orreryGroup.visible = wOrrery > 0.008;
    if (this.orreryGroup && this.orreryGroup.visible) {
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
    if (wMush > 0.008) this._ensureWorld(6);
    if (this.mushroomGroup) this.mushroomGroup.visible = wMush > 0.008;
    if (this.mushroomGroup && this.mushroomGroup.visible) {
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
    if (wWillow > 0.008) this._ensureWorld(7);
    if (this.willowGroup) this.willowGroup.visible = wWillow > 0.008;
    if (this.willowGroup && this.willowGroup.visible) {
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
    if (wIce > 0.008) this._ensureWorld(8);
    if (this.icicleGroup) this.icicleGroup.visible = wIce > 0.008;
    if (this.icicleGroup && this.icicleGroup.visible) {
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
    if (wGalaxy > 0.008) this._ensureWorld(9);
    if (this.galaxyGroup) this.galaxyGroup.visible = wGalaxy > 0.008;
    if (this.galaxyGroup && this.galaxyGroup.visible) {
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
    if (wHearts > 0.008) this._ensureWorld(10);
    if (this.heartsGroup) this.heartsGroup.visible = wHearts > 0.008;
    if (this.heartsGroup && this.heartsGroup.visible) {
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
    if (wEclipse > 0.008) this._ensureWorld(12);
    if (this.eclipseGroup) this.eclipseGroup.visible = wEclipse > 0.008;
    if (this.eclipseGroup && this.eclipseGroup.visible) {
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
    if (wConst > 0.008) this._ensureWorld(11);
    if (this.constellationGroup) this.constellationGroup.visible = wConst > 0.008;
    if (this.constellationGroup && this.constellationGroup.visible) {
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
    if (wManta > 0.008) this._ensureWorld(13);
    if (this.mantaGroup) this.mantaGroup.visible = wManta > 0.008;
    if (this.mantaGroup && this.mantaGroup.visible) {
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
    const showMelody = wMelody > 0.008;
    if (showMelody) this._ensureWorld(14);
    if (this.melodyGroup) this.melodyGroup.visible = showMelody;
    if (!showMelody) {
      this.melodyLocalTime = 0;
    } else if (this.melodyGroup) {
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
    if (wFish > 0.008) this._ensureWorld(15);
    if (this.fishGroup) this.fishGroup.visible = wFish > 0.008;
    if (this.fishGroup && this.fishGroup.visible) {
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
    if (wDandelion > 0.008) this._ensureWorld(16);
    if (this.dandelionGroup) this.dandelionGroup.visible = wDandelion > 0.008;
    if (this.dandelionGroup && this.dandelionGroup.visible) {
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
    if (wShells > 0.008) this._ensureWorld(17);
    if (this.seashellGroup) this.seashellGroup.visible = wShells > 0.008;
    if (this.seashellGroup && this.seashellGroup.visible) {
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
    if (wWoodland > 0.008) this._ensureWorld(18);
    if (this.woodlandGroup) this.woodlandGroup.visible = wWoodland > 0.008;
    if (this.woodlandGroup && this.woodlandGroup.visible) {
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
    if (wArcana > 0.008) this._ensureWorld(19);
    if (this.arcanaGroup) this.arcanaGroup.visible = wArcana > 0.008;
    if (this.arcanaGroup && this.arcanaGroup.visible) {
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
    if (wRaptors > 0.008) this._ensureWorld(20);
    if (this.raptorGroup) this.raptorGroup.visible = wRaptors > 0.008;
    if (this.raptorGroup && this.raptorGroup.visible) {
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
    if (wSkyLanterns > 0.008) this._ensureWorld(21);
    if (this.skyLanternGroup) this.skyLanternGroup.visible = wSkyLanterns > 0.008;
    if (this.skyLanternGroup && this.skyLanternGroup.visible) {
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
    if (wWireEarth > 0.008) this._ensureWorld(22);
    if (this.wireEarthGroup) this.wireEarthGroup.visible = wWireEarth > 0.008;
    if (this.wireEarthGroup && this.wireEarthGroup.visible) {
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
    if (wParlor > 0.008) this._ensureWorld(23);
    if (this.parlorGroup) this.parlorGroup.visible = wParlor > 0.008;
    if (this.parlorGroup && this.parlorGroup.visible) {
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
    if (wLoose > 0.008) this._ensureWorld(24);
    if (this.looseChangeGroup) this.looseChangeGroup.visible = wLoose > 0.008;
    if (this.looseChangeGroup && this.looseChangeGroup.visible) {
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
    if (wStarfish > 0.008) this._ensureWorld(25);
    if (this.starfishGroup) this.starfishGroup.visible = wStarfish > 0.008;
    if (this.starfishGroup && this.starfishGroup.visible) {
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
    if (wMeadow > 0.008) this._ensureWorld(26);
    if (this.meadowWingsGroup) this.meadowWingsGroup.visible = wMeadow > 0.008;
    if (this.meadowWingsGroup && this.meadowWingsGroup.visible) {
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
    if (wSunflowers > 0.008) this._ensureWorld(27);
    if (this.sunflowersGroup) this.sunflowersGroup.visible = wSunflowers > 0.008;
    if (this.sunflowersGroup && this.sunflowersGroup.visible) {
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
    if (wWhales > 0.008) this._ensureWorld(28);
    if (this.whalesGroup) this.whalesGroup.visible = wWhales > 0.008;
    if (this.whalesGroup && this.whalesGroup.visible) {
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
    if (wDolphins > 0.008) this._ensureWorld(29);
    if (this.dolphinsGroup) this.dolphinsGroup.visible = wDolphins > 0.008;
    if (this.dolphinsGroup && this.dolphinsGroup.visible) {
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
    if (wSharks > 0.008) this._ensureWorld(30);
    if (this.sharksGroup) this.sharksGroup.visible = wSharks > 0.008;
    if (this.sharksGroup && this.sharksGroup.visible) {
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
    if (wCeph > 0.008) this._ensureWorld(31);
    if (this.cephGroup) this.cephGroup.visible = wCeph > 0.008;
    if (this.cephGroup && this.cephGroup.visible) {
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

    // World 32: "Skyward Ascent" — 6-Stage Rising Sequence from Breeze Level Past the Moon to Neptune
    const wSkyward = this.worldWeights[32];
    const showSkyward = wSkyward > 0.008;
    if (showSkyward) this._ensureWorld(32);
    if (this.skywardGroup) this.skywardGroup.visible = showSkyward;
    if (!showSkyward) {
      // Reset sequence age when off-screen so every visit starts cleanly at Stage 1 (Paper Planes!)
      this._skywardAge = 0;
      if (this.skyMoon) this.skyMoon.group.visible = false;
    } else if (this.skywardGroup) {
      this._skywardAge += safeDt;
      const stageDur = 18.5;
      const cycleDur = stageDur * 6.0; // 111s full 6-stage ascent ending in the Saucer-to-Neptune fade-out
      const cycleT = this._skywardAge % cycleDur;

      // Smooth overlapping handoffs for Stages 1..5 (no wrap bleed from Stage 6's grand fade-out!)
      const stageWeight = (sIdx) => {
        const center = sIdx * stageDur + stageDur * 0.5;
        const d = Math.abs(cycleT - center);
        let w = 1.0 - THREE.MathUtils.smoothstep(d, 6.4, 11.8);
        if (sIdx === 0) {
          w *= THREE.MathUtils.smoothstep(cycleT, 0.0, 2.8);
        }
        return w;
      };

      const applyMats = (mats, alpha) => {
        const clamped = THREE.MathUtils.clamp(alpha, 0, 1);
        for (let m = 0; m < mats.length; m++) {
          const mt = mats[m];
          mt.opacity = clamped * (mt.userData.maxOp || 0.96);
          if (!mt.isSpriteMaterial && mt.blending !== THREE.AdditiveBlending) {
            mt.depthWrite = clamped > 0.42;
          }
        }
      };

      const orientAlongVel = (obj, vel, bankAngle) => {
        if (vel.lengthSq() < 1e-6) return;
        this._skyNextPos.copy(obj.position).add(vel);
        this._skyLookMat.lookAt(this._skyNextPos, obj.position, this._skyUp);
        this._skyQuat.setFromRotationMatrix(this._skyLookMat);
        if (bankAngle) {
          this._skyRollQuat.setFromAxisAngle(this._skyFwdAxis, bankAngle);
          this._skyQuat.multiply(this._skyRollQuat);
        }
        obj.quaternion.copy(this._skyQuat);
      };

      // ---- STAGE 1: Paper Airplanes, Spinning Frisbee & Returning Boomerang ----
      const vis0 = wSkyward * stageWeight(0);
      this.skywardStages[0].visible = vis0 > 0.005;
      if (this.skywardStages[0].visible) {
        const eps = 0.06;
        // 1A. 3 Paper Airplanes wisping playfully along looping figure-8 thermal paths
        for (let i = 0; i < this.skyPaperPlanes.length; i++) {
          const pp = this.skyPaperPlanes[i];
          const evalPlane = (tt, out) => {
            const a = tt * pp.freq + pp.phase;
            const px = (-0.7 + Math.sin(a) * pp.rx + Math.cos(a * 0.52) * 1.45) * stageScaleX;
            const py = 0.3 + Math.sin(a * 2.0 + pp.phase * 0.7) * pp.ry * 0.68 + Math.cos(a * 0.65) * 0.85;
            const pz = pp.z + Math.cos(a * 1.15) * 1.45;
            out.set(px, py, pz);
          };
          evalPlane(t, this._skyPos);
          evalPlane(t + eps, this._skyNextPos);
          this._skyVel.subVectors(this._skyNextPos, this._skyPos).divideScalar(eps);
          pp.root.position.copy(this._skyPos);
          const bank = THREE.MathUtils.clamp(-Math.cos(t * pp.freq + pp.phase) * 0.58, -0.68, 0.68);
          orientAlongVel(pp.root, this._skyVel, bank);
          applyMats(pp.mats, vis0);
        }

        // 1B. Spinning Classic Frisbee sailing across a wide sweeping glide arc
        const frA = t * 0.28 + 1.1;
        const frX = (-0.6 + Math.sin(frA) * 8.4) * stageScaleX;
        const frY = -1.65 + Math.cos(frA * 2.0) * 1.15 + Math.sin(frA * 0.7) * 0.55;
        const frZ = -4.2 + Math.cos(frA) * 2.1;
        this.skyFrisbee.root.position.set(frX, frY, frZ);
        this.skyFrisbee.root.rotation.set(
          0.34 + Math.sin(frA) * 0.18,
          0,
          -Math.cos(frA) * 0.36
        );
        this.skyFrisbee.spinMesh.rotation.y = t * 12.5;
        applyMats(this.skyFrisbee.mats, vis0);

        // 1C. Carved Wood Boomerang sweeping a classic banked returning ellipse
        const bmA = t * 0.38 + 2.8;
        const bmX = (-1.1 + Math.cos(bmA) * 7.6) * stageScaleX;
        const bmY = 1.65 + Math.sin(bmA) * 2.35;
        const bmZ = -5.4 + Math.sin(bmA * 1.0 - 0.6) * 2.4;
        this.skyBoomerang.root.position.set(bmX, bmY, bmZ);
        this.skyBoomerang.root.rotation.set(
          0.52 + Math.sin(bmA) * 0.25,
          Math.cos(bmA) * 0.45,
          -Math.cos(bmA) * 0.42
        );
        this.skyBoomerang.spinMesh.rotation.z = -t * 14.5;
        applyMats(this.skyBoomerang.mats, vis0);
      }

      // ---- STAGE 2: Steered Delta-Wing Hang Gliders Banking on Thermals ----
      const vis1 = wSkyward * stageWeight(1);
      this.skywardStages[1].visible = vis1 > 0.005;
      if (this.skywardStages[1].visible) {
        const spanX = 11.4 * stageScaleX;
        const eps = 0.08;
        for (let i = 0; i < this.skyHangGliders.length; i++) {
          const hg = this.skyHangGliders[i];
          const evalGlider = (tt, out) => {
            const p = ((tt * hg.speed * 0.072 + hg.phase * 0.16) % 1.0 + 1.0) % 1.0;
            const x = THREE.MathUtils.lerp(-spanX, spanX, hg.dir > 0 ? p : 1.0 - p);
            const thermalS = Math.sin(p * Math.PI * 2.0 + hg.phase) * 1.15;
            const climb = (p - 0.5) * 1.25;
            const y = hg.baseY + thermalS + climb;
            const z = hg.z + Math.cos(p * Math.PI * 2.0 + hg.phase) * 1.35;
            out.set(x, y, z);
          };
          evalGlider(t, this._skyPos);
          evalGlider(t + eps, this._skyNextPos);
          this._skyVel.subVectors(this._skyNextPos, this._skyPos).divideScalar(eps);
          hg.root.position.copy(this._skyPos);

          const pNow = ((t * hg.speed * 0.072 + hg.phase * 0.16) % 1.0 + 1.0) % 1.0;
          const bank = Math.sin(pNow * Math.PI * 2.0 + hg.phase) * 0.44 * hg.dir;
          orientAlongVel(hg.root, this._skyVel, bank);
          // Subtle human pilot weight-shift into each banked thermal turn!
          hg.pilotGroup.position.x = THREE.MathUtils.clamp(-bank * 0.24, -0.14, 0.14);
          hg.pilotGroup.rotation.z = bank * 0.32;

          const edgeFade = THREE.MathUtils.smoothstep(pNow, 0.0, 0.12) * THREE.MathUtils.smoothstep(1.0 - pNow, 0.0, 0.12);
          applyMats(hg.mats, vis1 * edgeFade);
        }
      }

      // ---- STAGE 3: 5-Ship Historical Airship Fleet Drifting Across High Sky ----
      const vis2 = wSkyward * stageWeight(2);
      this.skywardStages[2].visible = vis2 > 0.005;
      if (this.skywardStages[2].visible) {
        const spanX = 13.4 * stageScaleX;
        for (let i = 0; i < this.skyBlimps.length; i++) {
          const bl = this.skyBlimps[i];
          const p = ((t * bl.speed * 0.044 + bl.phase) % 1.0 + 1.0) % 1.0;
          const bx = THREE.MathUtils.lerp(-spanX, spanX, bl.dir > 0 ? p : 1.0 - p);
          const bobPhase = t * 0.24 + bl.phase * 6.283;
          const by = bl.baseY + Math.sin(bobPhase) * 0.42;
          const bz = bl.z + Math.cos(t * 0.16 + bl.phase * 6.283) * 0.62;
          bl.root.position.set(bx, by, bz);
          bl.root.rotation.set(
            -Math.cos(bobPhase) * 0.042,
            bl.dir > 0 ? Math.PI * 0.5 - 0.14 : -Math.PI * 0.5 + 0.14,
            Math.sin(t * 0.19 + bl.phase * 6.283) * 0.032
          );
          for (let pr = 0; pr < bl.props.length; pr++) {
            bl.props[pr].rotation.z = t * 18.0 + pr * 1.4;
          }
          if (bl.rudderPivot) {
            bl.rudderPivot.rotation.y = Math.sin(t * 0.55 + bl.phase * 6.283) * 0.16;
          }
          const edgeFade = THREE.MathUtils.smoothstep(p, 0.0, 0.13) * THREE.MathUtils.smoothstep(1.0 - p, 0.0, 0.13);
          applyMats(bl.mats, vis2 * edgeFade);
        }
      }

      // ---- STAGE 4: Revolving, Floating & Gently Falling Satellites ----
      const vis3 = wSkyward * stageWeight(3);
      this.skywardStages[3].visible = vis3 > 0.005;
      if (this.skywardStages[3].visible) {
        const spanX = 11.0 * stageScaleX;
        for (let i = 0; i < this.skySatellites.length; i++) {
          const sat = this.skySatellites[i];
          let fade = 1.0;
          if (sat.kind === 'revolving') {
            // Sweeping upper orbital arc while steadily revolving around its main axis
            const p = ((t * 0.046 + 0.12) % 1.0 + 1.0) % 1.0;
            const sx = THREE.MathUtils.lerp(-spanX, spanX, p);
            const sy = 2.05 + Math.sin(p * Math.PI) * 1.45;
            sat.root.position.set(sx, sy, sat.baseZ);
            sat.root.rotation.set(0.32, -0.25, -0.18);
            sat.spinGroup.rotation.set(t * 0.55, t * 0.42, 0.22);
            fade = THREE.MathUtils.smoothstep(p, 0.0, 0.13) * THREE.MathUtils.smoothstep(1.0 - p, 0.0, 0.13);
          } else if (sat.kind === 'floating') {
            // Serene floating orbital telescope gliding right-to-left across mid-sky
            const p = ((t * 0.038 + 0.58) % 1.0 + 1.0) % 1.0;
            const sx = THREE.MathUtils.lerp(spanX, -spanX, p);
            const sy = -0.35 + Math.sin(t * 0.26 + sat.phase) * 0.72;
            sat.root.position.set(sx, sy, sat.baseZ);
            sat.root.rotation.set(0.26 + Math.sin(t * 0.20) * 0.12, 0.18, 0.14 + Math.cos(t * 0.18) * 0.10);
            sat.spinGroup.rotation.set(t * 0.22, Math.sin(t * 0.19) * 0.28, 0);
            fade = THREE.MathUtils.smoothstep(p, 0.0, 0.14) * THREE.MathUtils.smoothstep(1.0 - p, 0.0, 0.14);
          } else {
            // Slowly tumbling, gently falling decaying-orbit CubeSat with soft reentry warmth
            const p = ((t * 0.052 + 0.30) % 1.0 + 1.0) % 1.0;
            const sx = THREE.MathUtils.lerp(-6.8, 6.2, p) * stageScaleX;
            const sy = THREE.MathUtils.lerp(4.4, -4.6, p * p * 0.55 + p * 0.45);
            sat.root.position.set(sx, sy, sat.baseZ + p * 0.8);
            sat.spinGroup.rotation.set(t * 0.82, t * 0.64, t * 0.52);
            fade = THREE.MathUtils.smoothstep(p, 0.0, 0.14) * THREE.MathUtils.smoothstep(1.0 - p, 0.0, 0.16);
            if (sat.reentryMat) {
              sat.reentryMat.userData.maxOp = 0.12 + THREE.MathUtils.smoothstep(p, 0.35, 0.85) * 0.52;
            }
          }
          applyMats(sat.mats, vis3 * fade);
        }
      }

      // ---- SHARED MOON ANCHOR (Bridges Stage 5 Rockets -> Stage 6 Saucer Flyby) ----
      const vis4Raw = stageWeight(4);
      const vis4 = wSkyward * vis4Raw;
      const s6Start = stageDur * 5.0 - 2.8;
      const s6Span = cycleDur - s6Start;
      const s6Active = cycleT >= s6Start;
      const s6u = s6Active ? THREE.MathUtils.clamp((cycleT - s6Start) / s6Span, 0, 1) : 0;

      const ownMoonX = -5.4 * stageScaleX;
      const ownMoonY = 3.55;
      const ownMoonZ = -10.8;

      if (hasBgMoon) {
        this._skyMoonTarget.set(bgMoonWorldX, bgMoonWorldY, -10.5);
        this.skyMoon.group.visible = false;
      } else {
        this._skyMoonTarget.set(ownMoonX, ownMoonY, ownMoonZ);
        const moonBridge = s6Active ? (1.0 - THREE.MathUtils.smoothstep(s6u, 0.36, 0.78)) : 0;
        const moonVis = wSkyward * Math.max(vis4Raw, moonBridge);
        this.skyMoon.group.visible = moonVis > 0.005;
        if (this.skyMoon.group.visible) {
          this.skyMoon.group.position.set(ownMoonX, ownMoonY + Math.sin(t * 0.16) * 0.14, ownMoonZ);
          this.skyMoon.sphere.rotation.y = -0.35 + t * 0.035;
          applyMats(this.skyMoon.mats, moonVis);
        }
      }

      // ---- STAGE 5: Rocket Ships Ascending Along Curved Arcs Toward the Moon ----
      this.skywardStages[4].visible = vis4 > 0.005;
      if (this.skywardStages[4].visible) {
        const eps = 0.015;
        for (let i = 0; i < this.skyRockets.length; i++) {
          const rc = this.skyRockets[i];
          const u = ((t * 0.088 + rc.offset) % 1.0 + 1.0) % 1.0;

          const evalRocket = (uu, out) => {
            const ease = THREE.MathUtils.smoothstep(uu, 0.0, 1.0) * 0.25 + uu * 0.75;
            const inv = 1.0 - ease;
            const sx = rc.startX * stageScaleX;
            const cx = rc.ctrlX * stageScaleX;
            const tx = this._skyMoonTarget.x;
            const ty = this._skyMoonTarget.y;
            const tz = this._skyMoonTarget.z + 1.25;
            out.set(
              inv * inv * sx + 2 * inv * ease * cx + ease * ease * tx,
              inv * inv * rc.startY + 2 * inv * ease * rc.ctrlY + ease * ease * ty,
              inv * inv * rc.startZ + 2 * inv * ease * (rc.startZ - 1.6) + ease * ease * tz
            );
          };

          evalRocket(u, this._skyPos);
          evalRocket(Math.min(0.998, u + eps), this._skyNextPos);
          this._skyVel.subVectors(this._skyNextPos, this._skyPos);
          rc.root.position.copy(this._skyPos);
          orientAlongVel(rc.root, this._skyVel, 0);

          // Gentle axial roll + perspective shrinking as the rocket climbs deeper toward the Moon
          rc.spinGroup.rotation.z = t * 0.65 + i * 2.1;
          const distScale = rc.scale * THREE.MathUtils.lerp(1.06, 0.42, u);
          rc.root.scale.setScalar(distScale);

          // Lively translucent engine plume thrust flicker
          const flicker = 0.86 + Math.sin(t * 28.0 + i * 3.7) * 0.14 + Math.cos(t * 43.0 + i) * 0.08;
          rc.plumeGroup.scale.set(1.0, 1.0, flicker * THREE.MathUtils.lerp(1.18, 0.68, u));

          const launchFade = THREE.MathUtils.smoothstep(u, 0.0, 0.10) * THREE.MathUtils.smoothstep(1.0 - u, 0.0, 0.16);
          applyMats(rc.mats, vis4 * launchFade);
        }
      }

      // ---- STAGE 6 (GRAND FADE-OUT): Iconic Hero Flying Saucer Sailing Past the Moon Toward Neptune ----
      this.skywardStages[5].visible = s6Active && wSkyward > 0.005;
      if (this.skywardStages[5].visible) {
        // Distant sapphire Neptune (safely left of top-right TV clock/weather HUD)
        const nepX = 3.9 * stageScaleX;
        const nepY = 2.35;
        const nepZ = -12.4;
        this.skyNeptune.group.position.set(nepX, nepY + Math.sin(t * 0.14 + 0.8) * 0.12, nepZ);
        this.skyNeptune.sphere.rotation.y = 0.45 + t * 0.042;
        const neptuneFade =
          THREE.MathUtils.smoothstep(s6u, 0.08, 0.30) *
          THREE.MathUtils.smoothstep(1.0 - s6u, 0.0, 0.24);
        applyMats(this.skyNeptune.mats, wSkyward * neptuneFade);

        // Hero Flying Saucer sweeping smoothly past the Moon -> foreground showcase -> deep space toward Neptune
        const u = THREE.MathUtils.smoothstep(s6u, 0.0, 1.0) * 0.20 + s6u * 0.80;
        const p0x = this._skyMoonTarget.x - 0.95;
        const p0y = this._skyMoonTarget.y - 0.55;
        const p0z = -10.2;
        const p1x = -1.75 * stageScaleX;
        const p1y = 0.05;
        const p1z = -3.35;
        const p2x = 1.60 * stageScaleX;
        const p2y = 1.38;
        const p2z = -7.2;
        const p3x = nepX - 0.22;
        const p3y = nepY + 0.14;
        const p3z = nepZ + 1.45;

        const evalSaucer = (uu, out) => {
          const inv = 1.0 - uu;
          const b0 = inv * inv * inv;
          const b1 = 3 * inv * inv * uu;
          const b2 = 3 * inv * uu * uu;
          const b3 = uu * uu * uu;
          out.set(
            b0 * p0x + b1 * p1x + b2 * p2x + b3 * p3x,
            b0 * p0y + b1 * p1y + b2 * p2y + b3 * p3y + Math.sin(uu * Math.PI * 3.0) * 0.18,
            b0 * p0z + b1 * p1z + b2 * p2z + b3 * p3z
          );
        };

        const eps = 0.012;
        evalSaucer(u, this._skyPos);
        evalSaucer(Math.min(0.998, u + eps), this._skyNextPos);
        this._skyVel.subVectors(this._skyNextPos, this._skyPos).divideScalar(eps);

        const sr = this.skySaucer;
        sr.root.position.copy(this._skyPos);

        // Classic saucer hover tilt: slightly pitched toward viewer so cupola + rim lights gleam, banking into the turn
        const bankZ = THREE.MathUtils.clamp(-this._skyVel.y * 0.032, -0.26, 0.26) + Math.sin(t * 1.1) * 0.04;
        const pitchX = 0.28 + THREE.MathUtils.clamp(this._skyVel.z * 0.012, -0.14, 0.16) + Math.cos(t * 0.9) * 0.03;
        sr.root.rotation.set(pitchX, 0, bankZ);

        // Continuous majestic disc rotation
        sr.spinGroup.rotation.y = t * 1.25;

        // Perspective hero swell across mid-screen before gliding off toward Neptune
        const midSwell = Math.sin(THREE.MathUtils.clamp(u, 0, 1) * Math.PI);
        const saucerScale = THREE.MathUtils.lerp(0.76, 0.25, u) + midSwell * 0.56;
        sr.root.scale.setScalar(saucerScale);

        const saucerFade =
          THREE.MathUtils.smoothstep(s6u, 0.0, 0.11) *
          THREE.MathUtils.smoothstep(1.0 - s6u, 0.0, 0.22);
        const finalSaucerAlpha = wSkyward * saucerFade;
        applyMats(sr.mats, finalSaucerAlpha);

        // Chasing classic sci-fi cyan & emerald rim-light pulse + underside hover shimmer
        for (let l = 0; l < sr.rimLights.length; l++) {
          const rl = sr.rimLights[l];
          const wave = 0.5 + 0.5 * Math.sin(t * 5.6 - rl.idx * 0.5236);
          rl.bulbMat.emissiveIntensity = 0.85 + wave * 1.65;
          rl.glowMat.opacity = finalSaucerAlpha * (0.28 + wave * 0.46);
          const gs = 0.34 + wave * 0.22;
          rl.glow.scale.set(gs, gs, 1);
        }
        sr.glowMat.opacity = finalSaucerAlpha * (0.42 + Math.sin(t * 4.2) * 0.12);
        sr.coreMat.emissiveIntensity = 1.15 + Math.sin(t * 3.1) * 0.35;
      }
    }

    // World 33: "Silk Architect" — Trio of Co-Weaving Velvet Midnight Weavers pinned tightly
    // to the exact top-left viewport corner and stretching cleanly across the full theater body
    const wSilk = this.worldWeights[33];
    const showSilk = wSilk > 0.008;
    if (showSilk) this._ensureWorld(33);
    if (this.silkGroup) this.silkGroup.visible = showSilk;
    if (!showSilk) {
      this._silkAge = 0;
    } else if (this.silkGroup) {
      this._silkAge += safeDt;

      // Lock silkGroup strictly to live camera frame so top & left cables hug the exact 0px screen edges
      // despite smooth camera drift/lookAt across every aspect ratio!
      this.camera.updateMatrixWorld();
      this.silkGroup.position.copy(this.camera.position);
      this.silkGroup.quaternion.copy(this.camera.quaternion);

      const webDist = 14.0;
      const visHalfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * webDist;
      const visHalfW = visHalfH * this.camera.aspect;
      const { leftX: leftWall, topY: topWall, lrX, lrY, screenW, screenH } = this._silkBounds;
      const scaleX = (visHalfW * 2.0) / screenW;
      const scaleY = (visHalfH * 2.0) / screenH;
      const uniS = Math.min(scaleX, scaleY);
      const webOriginX = -visHalfW - leftWall * scaleX;
      const webOriginY = visHalfH - topWall * scaleY;

      this.silkWebGroup.scale.set(scaleX, scaleY, 1.0);
      this.silkWebGroup.position.set(webOriginX, webOriginY, -webDist);
      this.silkActorsGroup.scale.set(1, 1, 1);
      this.silkActorsGroup.position.set(0, 0, 0);

      // 96s synchronized 3-spider full-theater build + 22s serene perch rest & dewdrop shimmer
      const buildDur = 96.0;
      const restDur = 22.0;
      const cycleDur = buildDur + restDur;
      const cycleT = this._silkAge % cycleDur;
      const buildProg = THREE.MathUtils.clamp(cycleT / buildDur, 0, 1);
      const cycleFade =
        THREE.MathUtils.smoothstep(cycleT, 0.0, 2.2) *
        (cycleT > cycleDur - 3.6 ? THREE.MathUtils.smoothstep(cycleDur - cycleT, 0.0, 3.6) : 1.0);
      const visSilk = wSilk * cycleFade;

      const wu = this.silkWebMat.uniforms;
      wu.uTime.value = t;
      wu.uBuild.value = buildProg;
      wu.uOpacity.value = visSilk;

      const gu = this.silkGlintMat.uniforms;
      gu.uTime.value = t;
      gu.uBuild.value = buildProg;
      gu.uOpacity.value = visSilk;

      const breezeX = (px, py, flex) => Math.sin(t * 0.54 + py * 0.16) * 0.10 * flex;
      const breezeY = (px, py, flex) => Math.cos(t * 0.42 + px * 0.14) * 0.075 * flex;
      const breezeZ = (px, py, flex) => Math.sin(t * 0.64 + px * 0.18 - py * 0.16) * 0.24 * flex;

      // Update instanced crystalline morning dewdrops in uniform camera space (zero aspect distortion!)
      const dews = this._silkDewdrops;
      this.silkDewMat.opacity = visSilk * 0.86;
      for (let i = 0; i < dews.length; i++) {
        const dd = dews[i];
        const bead = THREE.MathUtils.smoothstep(buildProg, dd.revealT, dd.revealT + 0.045);
        if (bead <= 0.002) {
          this._silkDewScale.set(0, 0, 0);
        } else {
          const wallDist = Math.min(
            Math.min(Math.abs(dd.x - leftWall), Math.abs(dd.y - topWall)),
            Math.hypot(dd.x - lrX, dd.y - lrY)
          );
          const flex = THREE.MathUtils.smoothstep(wallDist, 0.0, 4.2);
          const pulse = 1.0 + Math.sin(t * 1.6 + dd.phase) * 0.06;
          const rad = dd.radius * bead * pulse * uniS;
          const lx = dd.x + breezeX(dd.x, dd.y, flex);
          const ly = dd.y + breezeY(dd.x, dd.y, flex);
          const lz = breezeZ(dd.x, dd.y, flex);
          this._silkDewPos.set(
            webOriginX + lx * scaleX,
            webOriginY + ly * scaleY,
            -webDist + lz + 0.018
          );
          this._silkDewScale.set(rad, rad * 1.12, rad);
        }
        this._silkDewMat.compose(this._silkDewPos, this._silkDewQuat, this._silkDewScale);
        this.silkDewMesh.setMatrixAt(i, this._silkDewMat);
      }
      this.silkDewMesh.instanceMatrix.needsUpdate = true;

      // Animate all 3 co-weaving Velvet Midnight Weaver spiders in uniform camera space (zero shear!)
      const isResting = buildProg >= 0.999;
      for (let sIdx = 0; sIdx < this.silkSpiders.length; sIdx++) {
        const sr = this.silkSpiders[sIdx];
        const pts = sr.walkPoints;
        let lo = 0;
        let hi = pts.length - 1;
        while (lo + 1 < hi) {
          const mid = (lo + hi) >> 1;
          if (pts[mid].tNorm <= buildProg) lo = mid;
          else hi = mid;
        }
        const pA = pts[lo];
        const pB = pts[hi];
        const spanT = Math.max(pB.tNorm - pA.tNorm, 1e-6);
        const frac = THREE.MathUtils.clamp((buildProg - pA.tNorm) / spanT, 0, 1);
        const sx = THREE.MathUtils.lerp(pA.x, pB.x, frac);
        const sy = THREE.MathUtils.lerp(pA.y, pB.y, frac);
        const walkDist = THREE.MathUtils.lerp(pA.walkDist, pB.walkDist, frac);

        const sWallDist = Math.min(
          Math.min(Math.abs(sx - leftWall), Math.abs(sy - topWall)),
          Math.hypot(sx - lrX, sy - lrY)
        );
        const sFlex = THREE.MathUtils.smoothstep(sWallDist, 0.0, 4.2);
        const lx = sx + breezeX(sx, sy, sFlex);
        const ly = sy + breezeY(sx, sy, sFlex);
        const lz = breezeZ(sx, sy, sFlex);
        sr.root.position.set(
          webOriginX + lx * scaleX,
          webOriginY + ly * scaleY,
          -webDist + lz + 0.035 + sIdx * 0.015
        );
        sr.root.scale.setScalar(sr.baseScale * uniS);

        const dx = (pB.x - pA.x) * scaleX;
        const dy = (pB.y - pA.y) * scaleY;
        const targetAngle = !isResting && (dx * dx + dy * dy) > 1e-7
          ? Math.atan2(dy, dx) - Math.PI * 0.5
          : sr.restAngle;
        let diff = targetAngle - sr.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        sr.angle += diff * Math.min(1, safeDt * 8.0);
        sr.root.rotation.set(0, 0, sr.angle);

        const breath = Math.sin(t * 1.9 + sr.phaseOffset);
        sr.abdomen.scale.set(0.86 + breath * 0.018, 1.04 - breath * 0.012, 1.04 + breath * 0.022);
        sr.body.position.z = 0.03 + Math.sin(walkDist * 7.2 + sr.phaseOffset) * (isResting ? 0.004 : 0.014);

        const strideAmp = isResting ? 0.0 : 1.0;
        const gaitPhase = walkDist * 6.8 + sr.phaseOffset;
        for (let i = 0; i < sr.legs.length; i++) {
          const lg = sr.legs[i];
          const ph = gaitPhase + lg.gaitGroup * Math.PI + lg.pair * 0.35;
          const swing = Math.sin(ph) * 0.24 * strideAmp;
          const lift = Math.max(0, Math.cos(ph)) * 0.34 * strideAmp;
          const idleBreath = Math.sin(t * 1.4 + sr.phaseOffset + lg.pair * 0.9 + lg.side) * 0.028;

          lg.swingPivot.rotation.z = lg.baseYaw + swing * lg.side + idleBreath * lg.side;
          lg.swingPivot.rotation.y = -(lg.liftBase + lift);
          lg.kneeJoint.rotation.y = 0.78 + lift * 0.32;
          lg.ankleJoint.rotation.y = 0.48 - lift * 0.16;
        }

        for (let i = 0; i < sr.pedipalps.length; i++) {
          const pp = sr.pedipalps[i];
          pp.mesh.rotation.z = -pp.side * (0.32 + Math.sin(t * 5.2 + sr.phaseOffset + pp.side) * (isResting ? 0.04 : 0.14));
        }

        for (let m = 0; m < sr.mats.length; m++) {
          const mt = sr.mats[m];
          mt.opacity = visSilk * (mt.userData.maxOp || 0.98);
          if (!mt.isSpriteMaterial && mt.blending !== THREE.AdditiveBlending) {
            mt.depthWrite = visSilk > 0.42;
          }
        }
      }
    }

    // World 34: "Fireworks" — Classic Bottle Rockets, Buzz-Bombs, Sky Rockets & Blockbusters
    const wFireworks = this.worldWeights[34];
    const showFireworks = wFireworks > 0.008;
    if (showFireworks) this._ensureWorld(34);
    if (this.fireworksGroup) this.fireworksGroup.visible = showFireworks;
    if (!showFireworks) {
      if (this.fireworksGroup && this._fwAge > 0.01) {
        this._resetFireworksState();
      }
    } else if (this.fireworksGroup) {
      this._fwAge += safeDt;

      // Dynamic frustum bounds at mid pyrotechnic plane (z = -6.2) so bursts stay 100% on-screen
      const fwDist = Math.abs(this.camera.position.z - (-6.2));
      const fwHalfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * fwDist;
      const fwHalfW = fwHalfH * this.camera.aspect;

      // Update pixelRatio uniform in case of dynamic resolution scaling
      this._fwPointsMat.uniforms.uOpacity.value = wFireworks;
      this._fwPointsMat.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
      this._fwLineMat.opacity = wFireworks * 0.88;

      for (let i = 0; i < this._fwActorMats.length; i++) {
        const mt = this._fwActorMats[i];
        mt.opacity = wFireworks;
        mt.depthWrite = wFireworks > 0.45;
      }

      // 1. Rhythmic Pyrotechnic Show Director (alternates classic Bottle Rocket volleys,
      //    Buzz-Bomb corkscrews, majestic Sky Rockets, Blockbusters, and Grand Finale salvos)
      if (wFireworks > 0.25) {
        this._fwShowTimer -= safeDt;
        if (this._fwShowTimer <= 0) {
          const cue = this._fwCueIndex % 12;
          this._fwCueIndex++;

          if (cue === 0) {
            // Opening / lively Bottle Rocket triple fan
            this._fwPendingQueue.push({ delay: 0.00, kind: 'bottle', x: 0.20 });
            this._fwPendingQueue.push({ delay: 0.16, kind: 'bottle', x: 0.50 });
            this._fwPendingQueue.push({ delay: 0.32, kind: 'bottle', x: 0.80 });
            this._fwShowTimer = 1.95;
          } else if (cue === 1) {
            // Classic Sky Rocket solo
            this._launchFwProjectile('sky', fwHalfW, fwHalfH, 0.36 + Math.random() * 0.28);
            this._fwShowTimer = 2.25;
          } else if (cue === 2) {
            // Spinning Buzz-Bomb pair corkscrewing up
            this._fwPendingQueue.push({ delay: 0.00, kind: 'buzz', x: 0.24 });
            this._fwPendingQueue.push({ delay: 0.28, kind: 'buzz', x: 0.72 });
            this._fwShowTimer = 2.45;
          } else if (cue === 3) {
            // Majestic Blockbuster shell!
            this._launchFwProjectile('blockbuster', fwHalfW, fwHalfH, 0.48);
            this._fwShowTimer = 3.15;
          } else if (cue === 4) {
            // Dual Sky Rockets (left + right contrast)
            this._fwPendingQueue.push({ delay: 0.00, kind: 'sky', x: 0.22 });
            this._fwPendingQueue.push({ delay: 0.34, kind: 'sky', x: 0.76 });
            this._fwShowTimer = 2.75;
          } else if (cue === 5) {
            // Bottle Rocket quartet + Buzz-Bomb zinger
            this._fwPendingQueue.push({ delay: 0.00, kind: 'bottle', x: 0.15 });
            this._fwPendingQueue.push({ delay: 0.14, kind: 'bottle', x: 0.40 });
            this._fwPendingQueue.push({ delay: 0.28, kind: 'buzz', x: 0.62 });
            this._fwPendingQueue.push({ delay: 0.42, kind: 'bottle', x: 0.84 });
            this._fwShowTimer = 2.40;
          } else if (cue === 6) {
            // Classic Sky Rocket (Willow / Saturn / Palm rotation)
            this._launchFwProjectile('sky', fwHalfW, fwHalfH, 0.55);
            this._fwShowTimer = 2.35;
          } else if (cue === 7) {
            // Buzz-Bomb + Blockbuster combo
            this._fwPendingQueue.push({ delay: 0.00, kind: 'buzz', x: 0.25 });
            this._fwPendingQueue.push({ delay: 0.36, kind: 'blockbuster', x: 0.64 });
            this._fwShowTimer = 3.25;
          } else if (cue === 8) {
            // Playful crisscrossing Bottle Rockets
            this._fwPendingQueue.push({ delay: 0.00, kind: 'bottle', x: 0.78 });
            this._fwPendingQueue.push({ delay: 0.18, kind: 'bottle', x: 0.22 });
            this._fwPendingQueue.push({ delay: 0.36, kind: 'bottle', x: 0.52 });
            this._fwShowTimer = 2.05;
          } else if (cue === 9) {
            // Twin Sky Rockets + Buzz-Bomb centerpiece
            this._fwPendingQueue.push({ delay: 0.00, kind: 'sky', x: 0.20 });
            this._fwPendingQueue.push({ delay: 0.24, kind: 'buzz', x: 0.50 });
            this._fwPendingQueue.push({ delay: 0.48, kind: 'sky', x: 0.80 });
            this._fwShowTimer = 2.95;
          } else if (cue === 10) {
            // Solo Blockbuster showpiece
            this._launchFwProjectile('blockbuster', fwHalfW, fwHalfH, 0.34);
            this._fwShowTimer = 3.20;
          } else {
            // GRAND FINALE SALVO! (Bottle Rockets + Buzz-Bombs + Sky Rockets + Twin Blockbusters)
            this._fwPendingQueue.push({ delay: 0.00, kind: 'bottle', x: 0.16 });
            this._fwPendingQueue.push({ delay: 0.12, kind: 'bottle', x: 0.84 });
            this._fwPendingQueue.push({ delay: 0.26, kind: 'buzz', x: 0.34 });
            this._fwPendingQueue.push({ delay: 0.40, kind: 'buzz', x: 0.66 });
            this._fwPendingQueue.push({ delay: 0.65, kind: 'sky', x: 0.22 });
            this._fwPendingQueue.push({ delay: 0.85, kind: 'sky', x: 0.78 });
            this._fwPendingQueue.push({ delay: 1.15, kind: 'blockbuster', x: 0.36 });
            this._fwPendingQueue.push({ delay: 1.48, kind: 'blockbuster', x: 0.68 });
            this._fwShowTimer = 4.80;
          }
        }
      }

      // Process staggered pending launches
      for (let q = this._fwPendingQueue.length - 1; q >= 0; q--) {
        const item = this._fwPendingQueue[q];
        item.delay -= safeDt;
        if (item.delay <= 0) {
          this._launchFwProjectile(item.kind, fwHalfW, fwHalfH, item.x);
          this._fwPendingQueue.splice(q, 1);
        }
      }

      // 2. Step ascending 3D Firework Projectiles
      for (let i = 0; i < this._fwProjectiles.length; i++) {
        const p = this._fwProjectiles[i];
        if (!p.active) continue;

        p.prevX = p.x;
        p.prevY = p.y;
        p.prevZ = p.z;
        p.age += safeDt;

        const grav = p.kind === 'buzz' ? 1.4 : (p.kind === 'sky' ? 3.4 : 3.2);
        p.vy -= grav * safeDt;
        p.baseX += p.vx * safeDt;
        p.baseY += p.vy * safeDt;
        p.baseZ += p.vz * safeDt;

        if (p.kind === 'bottle') {
          // Lively wobbly bottle-rocket flight path
          const wob = Math.sin(p.age * p.wobbleFreq + p.wobblePhase) * p.wobbleAmp * Math.min(1, p.age * 4.0);
          p.x = p.baseX + wob;
          p.y = p.baseY;
          p.z = p.baseZ + Math.cos(p.age * p.wobbleFreq * 0.8 + p.wobblePhase) * p.wobbleAmp * 0.45;
        } else if (p.kind === 'buzz') {
          // Tight corkscrew helicopter spiral!
          const grow = Math.min(1.0, p.age * 3.2);
          const ang = p.age * p.helixSpeed + p.wobblePhase;
          const rHelix = p.helixRadius * (0.45 + 0.75 * grow);
          p.x = p.baseX + Math.cos(ang) * rHelix;
          p.y = p.baseY;
          p.z = p.baseZ + Math.sin(ang) * rHelix;
        } else {
          p.x = p.baseX;
          p.y = p.baseY;
          p.z = p.baseZ;
        }

        // Orient 3D firework mesh along true instantaneous velocity
        const dx = p.x - p.prevX;
        const dy = p.y - p.prevY;
        const dz = p.z - p.prevZ;
        const dLen = Math.hypot(dx, dy, dz);
        p.actor.root.position.set(p.x, p.y, p.z);
        if (dLen > 1e-5) {
          this._fwDirVec.set(dx / dLen, dy / dLen, dz / dLen);
          this._fwQuat.setFromUnitVectors(this._fwUpVec, this._fwDirVec);
          p.actor.root.quaternion.copy(this._fwQuat);
        }

        // Flickering rocket exhaust flame + buzz-bomb helicopter spin
        const flicker = 0.75 + Math.sin(t * 58.0 + i * 3.7) * 0.25;
        if (p.actor.flame) {
          p.actor.flame.material.opacity = wFireworks * (0.72 + flicker * 0.28);
          p.actor.flame.scale.y = (p.kind === 'blockbuster' ? 2.2 : (p.kind === 'sky' ? 1.75 : 1.0)) * (0.8 + flicker * 0.45);
        }
        if (p.actor.flame2) {
          p.actor.flame2.material.opacity = wFireworks * (0.72 + flicker * 0.28);
        }
        if (p.actor.spinGroup) {
          p.actor.spinGroup.rotation.y += safeDt * 28.0;
        }

        // Emit continuous rising exhaust & corkscrew spark trails
        p.sparkTimer += safeDt;
        const emitInterval = p.kind === 'buzz' ? 0.010 : (p.kind === 'blockbuster' ? 0.011 : 0.015);
        let emitGuard = 0;
        while (p.sparkTimer >= emitInterval && emitGuard < 4) {
          p.sparkTimer -= emitInterval;
          emitGuard++;
          if (p.kind === 'buzz') {
            // Vivid neon corkscrew trail sparks
            this._spawnFwParticle(
              p.x + (Math.random() - 0.5) * 0.08,
              p.y + (Math.random() - 0.5) * 0.08,
              p.z + (Math.random() - 0.5) * 0.08,
              (Math.random() - 0.5) * 1.4,
              -0.8 - Math.random() * 0.9,
              (Math.random() - 0.5) * 1.4,
              0.45 + Math.random() * 0.26,
              0.88 + Math.random() * 0.35,
              2.6, 1.4, 0.14,
              emitGuard % 2 === 0 ? 1 : 0,
              p.c1, p.c2
            );
          } else if (p.kind === 'bottle') {
            // Sizzling champagne-gold bottle rocket sparks
            this._spawnFwParticle(
              p.x, p.y - 0.12, p.z,
              (Math.random() - 0.5) * 1.1,
              -1.4 - Math.random() * 1.2,
              (Math.random() - 0.5) * 0.8,
              0.28 + Math.random() * 0.22,
              0.72 + Math.random() * 0.28,
              3.0, 1.8, 0.09,
              1, 7, 1
            );
          } else if (p.kind === 'sky') {
            // Lush classic golden comet tail
            this._spawnFwParticle(
              p.x + (Math.random() - 0.5) * 0.07,
              p.y - 0.18,
              p.z + (Math.random() - 0.5) * 0.07,
              (Math.random() - 0.5) * 0.85,
              -1.6 - Math.random() * 1.3,
              (Math.random() - 0.5) * 0.85,
              0.42 + Math.random() * 0.28,
              0.92 + Math.random() * 0.32,
              2.4, 1.9, 0.13,
              0, 1, 5
            );
          } else {
            // Thick roaring silver-gold Blockbuster mortar tail
            for (let k = 0; k < 2; k++) {
              this._spawnFwParticle(
                p.x + (Math.random() - 0.5) * 0.14,
                p.y - 0.16,
                p.z + (Math.random() - 0.5) * 0.14,
                (Math.random() - 0.5) * 1.35,
                -1.8 - Math.random() * 1.6,
                (Math.random() - 0.5) * 1.35,
                0.52 + Math.random() * 0.34,
                1.18 + Math.random() * 0.42,
                2.2, 2.0, 0.16,
                k === 0 ? 0 : 1, 7, 1
              );
            }
          }
        }

        // Detonate when fuse completes or projectile starts dropping steeply
        if (p.age >= p.fuse) {
          p.active = false;
          p.actor.root.visible = false;
          this._detonateFwProjectile(p);
        }
      }

      // 3. Step Secondary Blockbuster Crackle Bomblets
      for (let i = 0; i < this._fwBomblets.length; i++) {
        const bm = this._fwBomblets[i];
        if (!bm.active) continue;
        bm.age += safeDt;
        const damp = Math.exp(-1.55 * safeDt);
        bm.vx *= damp;
        bm.vy = bm.vy * damp - 2.1 * safeDt;
        bm.vz *= damp;
        bm.x += bm.vx * safeDt;
        bm.y += bm.vy * safeDt;
        bm.z += bm.vz * safeDt;

        bm.sparkTimer += safeDt;
        if (bm.sparkTimer >= 0.025) {
          bm.sparkTimer = 0;
          this._spawnFwParticle(
            bm.x, bm.y, bm.z,
            (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.5,
            0.26, 0.85, 2.5, 1.5, 0.08, 0, 1, 5
          );
        }

        if (bm.age >= bm.fuse) {
          bm.active = false;
          // Crisp secondary crackle pop cluster!
          this._triggerFwFlash(bm.x, bm.y, bm.z, 7, 1.9, 0.18, false, 0);
          for (let k = 0; k < 20; k++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const spd = 1.6 + Math.random() * 2.1;
            this._spawnFwParticle(
              bm.x, bm.y, bm.z,
              Math.sin(phi) * Math.cos(theta) * spd,
              Math.cos(phi) * spd,
              Math.sin(phi) * Math.sin(theta) * spd * 0.7,
              0.52 + Math.random() * 0.36,
              1.05 + Math.random() * 0.35,
              2.6, 2.1, 0.08,
              1, // Bright magnesium crackle strobe
              k % 3 === 0 ? bm.c2 : 7, 1
            );
          }
        }
      }

      // 4. Step Detonation Flashes & Expanding Shockwave Rings
      for (let i = 0; i < this._fwFlashes.length; i++) {
        const fl = this._fwFlashes[i];
        if (!fl.active) continue;
        fl.age += safeDt;
        const u = fl.age / fl.maxAge;
        if (u >= 1.0) {
          fl.active = false;
          fl.sprite.visible = false;
          fl.ring.visible = false;
          continue;
        }
        const env = Math.pow(1.0 - u, 2.2);
        const sc = fl.maxScale * (0.28 + 0.72 * Math.sqrt(u));
        fl.sprite.scale.set(sc, sc, 1);
        fl.sMat.opacity = env * 0.92 * wFireworks;

        if (fl.hasRing) {
          const rSc = fl.ringMaxScale * (0.15 + 0.85 * Math.pow(u, 0.58));
          fl.ring.scale.set(rSc, rSc, 1);
          fl.rMat.opacity = Math.pow(1.0 - u, 1.8) * 0.42 * wFireworks;
        }
      }

      // 5. Step All 3,200 Pyrotechnic Stars, Sparks & Velocity-Stretched Luminous Streak Trails
      const pPos = this._fwPPos;
      const pPrev = this._fwPPrev;
      const pVel = this._fwPVel;
      const pCol = this._fwPCol;
      const pCol1 = this._fwPCol1;
      const pCol2 = this._fwPCol2;
      const pSize = this._fwPSize;
      const pAlpha = this._fwPAlpha;
      const pKind = this._fwPKind;
      const pAge = this._fwPAge;
      const pMaxAge = this._fwPMaxAge;
      const pDrag = this._fwPDrag;
      const pGrav = this._fwPGrav;
      const pTrail = this._fwPTrail;
      const pPhase = this._fwPPhase;
      const pBaseSize = this._fwPBaseSize;
      const pActive = this._fwPActive;
      const lPos = this._fwLinePos;
      const lCol = this._fwLineCol;

      for (let i = 0; i < this._fwMaxP; i++) {
        const i3 = i * 3;
        const l6 = i * 6;
        if (!pActive[i]) {
          pAlpha[i] = 0;
          lCol[l6] = 0; lCol[l6 + 1] = 0; lCol[l6 + 2] = 0;
          lCol[l6 + 3] = 0; lCol[l6 + 4] = 0; lCol[l6 + 5] = 0;
          continue;
        }

        const age = pAge[i] + safeDt;
        const maxA = pMaxAge[i];
        if (age >= maxA) {
          pActive[i] = 0;
          pAlpha[i] = 0;
          lCol[l6] = 0; lCol[l6 + 1] = 0; lCol[l6 + 2] = 0;
          lCol[l6 + 3] = 0; lCol[l6 + 4] = 0; lCol[l6 + 5] = 0;
          continue;
        }
        pAge[i] = age;
        const u = age / maxA;

        // Air drag + gravity physics
        const damp = Math.exp(-pDrag[i] * safeDt);
        const vx = pVel[i3] * damp;
        const vy = pVel[i3 + 1] * damp - pGrav[i] * safeDt;
        const vz = pVel[i3 + 2] * damp;
        pVel[i3] = vx;
        pVel[i3 + 1] = vy;
        pVel[i3 + 2] = vz;

        const nx = pPos[i3] + vx * safeDt;
        const ny = pPos[i3 + 1] + vy * safeDt;
        const nz = pPos[i3 + 2] + vz * safeDt;

        // Smoothly lag trailing position for photographic luminous streaks
        const tr = pTrail[i];
        const tx = nx - vx * tr;
        const ty = ny - vy * tr;
        const tz = nz - vz * tr;

        pPrev[i3] = tx;
        pPrev[i3 + 1] = ty;
        pPrev[i3 + 2] = tz;
        pPos[i3] = nx;
        pPos[i3 + 1] = ny;
        pPos[i3 + 2] = nz;

        // Color cools from vibrant chemical hue toward warm trailing ember near end of life
        const colMix = Math.min(1.0, u * 1.25);
        const cr = pCol1[i3] + (pCol2[i3] - pCol1[i3]) * colMix;
        const cg = pCol1[i3 + 1] + (pCol2[i3 + 1] - pCol1[i3 + 1]) * colMix;
        const cb = pCol1[i3 + 2] + (pCol2[i3 + 2] - pCol1[i3 + 2]) * colMix;
        pCol[i3] = cr;
        pCol[i3 + 1] = cg;
        pCol[i3 + 2] = cb;

        // Brightness envelope + snappy crackling strobe twinkle for kind=1 sparks
        let fade = Math.pow(1.0 - u, 1.55);
        if (pKind[i] > 0.5) {
          const strobe = Math.sin(age * 36.0 + pPhase[i]);
          fade *= (0.32 + 0.68 * Math.max(0.0, strobe));
        } else if (u > 0.62) {
          // Gentle terminal shimmer as willow/chrysanthemum embers die out
          fade *= (0.72 + 0.28 * Math.sin(age * 18.0 + pPhase[i]));
        }

        pAlpha[i] = fade;
        pSize[i] = pBaseSize[i] * (0.45 + 0.65 * (1.0 - u));

        // Update streak head -> tail vertices & additive fade colors
        lPos[l6] = nx;
        lPos[l6 + 1] = ny;
        lPos[l6 + 2] = nz;
        lPos[l6 + 3] = tx;
        lPos[l6 + 4] = ty;
        lPos[l6 + 5] = tz;

        const headBri = fade * 0.92;
        const tailBri = fade * 0.14;
        lCol[l6] = Math.min(1, cr * 0.8 + 0.22) * headBri;
        lCol[l6 + 1] = Math.min(1, cg * 0.8 + 0.22) * headBri;
        lCol[l6 + 2] = Math.min(1, cb * 0.8 + 0.20) * headBri;
        lCol[l6 + 3] = cr * tailBri;
        lCol[l6 + 4] = cg * tailBri * 0.85;
        lCol[l6 + 5] = cb * tailBri * 0.72;
      }

      this._fwPPosAttr.needsUpdate = true;
      this._fwPColAttr.needsUpdate = true;
      this._fwPSizeAttr.needsUpdate = true;
      this._fwPAlphaAttr.needsUpdate = true;
      this._fwPKindAttr.needsUpdate = true;
      this._fwLinePosAttr.needsUpdate = true;
      this._fwLineColAttr.needsUpdate = true;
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

    if (this._layer1Materials) {
      const seen = new Set();
      this._layer1Materials.forEach((mat) => {
        if (mat && !seen.has(mat)) {
          seen.add(mat);
          mat.dispose();
        }
      });
      this._layer1Materials.clear();
    }
    if (this._layer1FallbackMat) {
      this._layer1FallbackMat.dispose();
      this._layer1FallbackMat = null;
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
