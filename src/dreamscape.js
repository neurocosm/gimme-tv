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
import { LAYER3_WORLD_LOADERS } from './dreamscape/layer3/index.js';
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
    this._worldPlugins = new Map();
    this._worldLoading = new Set();
    this._worldReady[5] = true; // World 5 = Open Vista (no 3D meshes)
    this._loadCooldownUntil = new Map();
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

  _isLoadCoolingDown(cooldownKey) {
    if (!this._loadCooldownUntil) return false;
    const until = this._loadCooldownUntil.get(cooldownKey) || 0;
    return until > performance.now();
  }

  _loadModuleWithRetry(loader, maxAttempts = 3) {
    let attempt = 0;
    const run = () => {
      attempt += 1;
      return Promise.resolve()
        .then(() => loader())
        .catch((err) => {
          const msg = String((err && err.message) || err || '');
          const isTransientFetch = /failed to fetch|dynamically imported module|importing a module|networkerror|load failed/i.test(msg);
          if (!this.isDisposed && isTransientFetch && attempt < maxAttempts) {
            const backoffMs = attempt === 1 ? 650 : 1650;
            return new Promise((resolve, reject) => {
              window.setTimeout(() => {
                if (this.isDisposed) {
                  reject(err);
                  return;
                }
                run().then(resolve, reject);
              }, backoffMs);
            });
          }
          throw err;
        });
    };
    return run();
  }

  _ensureAtmos(key, asyncCompile = false) {
    if (!key || this._atmosReady[key] || (this._atmosLoading && this._atmosLoading.has(key))) return;
    const cooldownKey = `l2:${key}`;
    if (this._isLoadCoolingDown(cooldownKey)) return;
    const loader = LAYER2_ATMOS_LOADERS[key];
    if (!loader) return;
    this._atmosLoading.add(key);
    this._loadModuleWithRetry(loader)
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
        if (this._loadCooldownUntil) this._loadCooldownUntil.delete(cooldownKey);
      })
      .catch((err) => {
        const msg = String((err && err.message) || err || '');
        const isTransientFetch = /failed to fetch|dynamically imported module|importing a module|networkerror|load failed/i.test(msg);
        if (this._loadCooldownUntil) this._loadCooldownUntil.set(cooldownKey, performance.now() + 15000);
        if (isTransientFetch) {
          console.warn(`[Dreamscape] Transient network hiccup loading Layer 2 atmosphere "${key}"; will retry later.`);
        } else {
          console.error(`[Dreamscape] Failed loading Layer 2 atmosphere "${key}":`, err);
        }
      })
      .finally(() => {
        if (this._atmosLoading) this._atmosLoading.delete(key);
      });
  }

  _ensureWorld(id, asyncCompile = false) {
    if (id === 5 || id < 0 || id >= THREE_WORLDS.length || this._worldReady[id] || (this._worldLoading && this._worldLoading.has(id))) return;
    const cooldownKey = `l3:${id}`;
    if (this._isLoadCoolingDown(cooldownKey)) return;
    const loader = LAYER3_WORLD_LOADERS[id];
    if (!loader) return;
    this._worldLoading.add(id);
    this._loadModuleWithRetry(loader)
      .then((mod) => {
        if (this.isDisposed) return;
        const plugin = mod && mod.default;
        if (!plugin || typeof plugin.init !== 'function') return;
        const root = plugin.init.call(this);
        if (root) {
          root.visible = false;
          if (asyncCompile) this._compileLazyObject(root);
        }
        this._worldReady[id] = true;
        this._worldPlugins.set(id, {
          id,
          root: root || (plugin.rootProp ? this[plugin.rootProp] : null),
          update: plugin.update,
          onHide: typeof plugin.onHide === 'function' ? plugin.onHide : null,
        });
        if (this._loadCooldownUntil) this._loadCooldownUntil.delete(cooldownKey);
      })
      .catch((err) => {
        const msg = String((err && err.message) || err || '');
        const isTransientFetch = /failed to fetch|dynamically imported module|importing a module|networkerror|load failed/i.test(msg);
        if (this._loadCooldownUntil) this._loadCooldownUntil.set(cooldownKey, performance.now() + 15000);
        if (isTransientFetch) {
          console.warn(`[Dreamscape] Transient network hiccup loading Layer 3 world #${id}; will retry later.`);
        } else {
          console.error(`[Dreamscape] Failed loading Layer 3 world #${id}:`, err);
        }
      })
      .finally(() => {
        if (this._worldLoading) this._worldLoading.delete(id);
      });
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

  _getPrewarmQueue(depth = 3) {
    const peekCount = Math.max(0, depth - 1);
    const layer1Ids = [];
    if (this.canvasClock && this.canvasClock.next && typeof this.canvasClock.next.shader === 'number') {
      layer1Ids.push(this.canvasClock.next.shader);
    }
    if (this.canvasDeck && peekCount > 0) {
      const upcoming = this.canvasDeck.peek(peekCount);
      for (let i = 0; i < upcoming.length; i++) {
        if (typeof upcoming[i] === 'number' && !layer1Ids.includes(upcoming[i])) {
          layer1Ids.push(upcoming[i]);
        }
      }
    }

    const atmosKeys = [];
    if (this.atmosClock && this.atmosClock.next) {
      atmosKeys.push(this.atmosClock.next);
    }
    if (this.atmosDeck && peekCount > 0) {
      const upcoming = this.atmosDeck.peek(peekCount);
      for (let i = 0; i < upcoming.length; i++) {
        if (upcoming[i] && !atmosKeys.includes(upcoming[i])) {
          atmosKeys.push(upcoming[i]);
        }
      }
    }

    const worldIds = [];
    if (this.subjectClock && this.subjectClock.next && typeof this.subjectClock.next.world3d === 'number') {
      const wid = this.subjectClock.next.world3d;
      if (wid !== 5) worldIds.push(wid);
    }
    if (this.subjectDeck && peekCount > 0) {
      // Peek one extra in case Open Vista (id 5) appears in the upcoming slots
      const upcoming = this.subjectDeck.peek(peekCount + 1);
      for (let i = 0; i < upcoming.length && worldIds.length < depth; i++) {
        const wid = upcoming[i];
        if (typeof wid === 'number' && wid !== 5 && !worldIds.includes(wid)) {
          worldIds.push(wid);
        }
      }
    }

    return { layer1Ids, atmosKeys, worldIds };
  }

  _pickNextPrewarmTask(depth = 3) {
    const { layer1Ids, atmosKeys, worldIds } = this._getPrewarmQueue(depth);
    // Interleave by queue depth (slot 0 = immediate next across all 3 layers, then slot 1, then slot 2)
    // so the very next transitions are always warmed first, followed smoothly by 2nd & 3rd upcoming scenes.
    for (let slot = 0; slot < depth; slot++) {
      const l1 = layer1Ids[slot];
      if (
        typeof l1 === 'number' &&
        l1 >= 0 &&
        this._layer1Materials &&
        !this._layer1Materials.has(l1) &&
        !(this._layer1Loading && this._layer1Loading.has(l1)) &&
        !this._isLoadCoolingDown(`l1:${l1}`)
      ) {
        return { type: 'layer1', id: l1 };
      }
      if (l1 === 26 && !this.splatterState) {
        return { type: 'splatter' };
      }
      if (l1 === 27 && !this.cropState) {
        return { type: 'crop' };
      }

      const ak = atmosKeys[slot];
      if (
        ak &&
        !this._atmosReady[ak] &&
        !(this._atmosLoading && this._atmosLoading.has(ak)) &&
        !this._isLoadCoolingDown(`l2:${ak}`)
      ) {
        return { type: 'atmos', key: ak };
      }

      const wid = worldIds[slot];
      if (
        typeof wid === 'number' &&
        wid !== 5 &&
        !this._worldReady[wid] &&
        !(this._worldLoading && this._worldLoading.has(wid)) &&
        !this._isLoadCoolingDown(`l3:${wid}`)
      ) {
        return { type: 'world', id: wid };
      }
    }
    return null;
  }

  _schedulePrewarm(delayMs = 1400) {
    if (this.isDisposed || !this.isRunning || this._prewarmHandle) return;
    if (!this._pickNextPrewarmTask(3)) return;

    const runStep = () => {
      this._prewarmHandle = 0;
      this._prewarmIsIdle = false;
      if (this.isDisposed || !this.isRunning || document.hidden) return;
      // Warm at most ONE queued scene per idle slice so 60fps frame pacing stays silky smooth
      const task = this._pickNextPrewarmTask(3);
      if (task) {
        if (task.type === 'layer1') {
          this._ensureLayer1World(task.id, true);
        } else if (task.type === 'atmos') {
          this._ensureAtmos(task.key, true);
        } else if (task.type === 'world') {
          this._ensureWorld(task.id, true);
        } else if (task.type === 'splatter') {
          this._ensurePaintSplatterCanvas();
        } else if (task.type === 'crop') {
          this._ensureCropCirclesCanvas();
        }
      }
      // Keep topping up the rolling 3-ahead window gently during idle time until all 3 slots per layer are ready
      if (this._pickNextPrewarmTask(3)) {
        this._schedulePrewarm(950);
      }
    };

    // Wait briefly after boot/transition so rendering settles at full 60fps before pre-warming next slice
    this._prewarmIsIdle = false;
    this._prewarmHandle = window.setTimeout(() => {
      this._prewarmHandle = 0;
      if (this.isDisposed || !this.isRunning) return;
      if (typeof window.requestIdleCallback === 'function') {
        this._prewarmIsIdle = true;
        this._prewarmHandle = window.requestIdleCallback(runStep, { timeout: 2200 });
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
    const cooldownKey = `l1:${worldId}`;
    if (!this._layer1Loading || this._layer1Loading.has(worldId) || this._isLoadCoolingDown(cooldownKey)) {
      return null;
    }
    const loader = LAYER1_WORLD_LOADERS[worldId];
    if (!loader) {
      return this._layer1FallbackMat;
    }
    this._layer1Loading.add(worldId);
    this._loadModuleWithRetry(loader)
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
        if (this._loadCooldownUntil) this._loadCooldownUntil.delete(cooldownKey);
      })
      .catch((err) => {
        const msg = String((err && err.message) || err || '');
        const isTransientFetch = /failed to fetch|dynamically imported module|importing a module|networkerror|load failed/i.test(msg);
        if (isTransientFetch) {
          // Do NOT permanently lock this world to fallback on a brief network/wake blip — retry later!
          if (this._loadCooldownUntil) this._loadCooldownUntil.set(cooldownKey, performance.now() + 15000);
          console.warn(`[Dreamscape] Transient network hiccup loading Layer 1 world #${worldId}; will retry later.`);
        } else {
          console.error(`[Dreamscape] Failed loading Layer 1 world #${worldId}:`, err);
          if (!this.isDisposed && this._layer1Materials) {
            this._layer1Materials.set(worldId, this._layer1FallbackMat);
          }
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
  // LAYER 3: MODULAR 3D SUBJECT PLUGINS (src/dreamscape/layer3/)
  // ============================================================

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
      this._ensureWorld(this.subjectClock.current.world3d, false);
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
    // Immediately queue background top-up for the newly revealed 3rd-ahead slot
    this._schedulePrewarm(450);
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
      this._ensureWorld(this.subjectClock.current.world3d, false);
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
    this._schedulePrewarm(1400);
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

    // Quietly keep the rolling 3-ahead buffer (Layer 1 / Layer 2 / Layer 3) pre-warmed whenever clocks advance
    if (!this._prewarmHandle && this._pickNextPrewarmTask(3)) {
      this._schedulePrewarm(1100);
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

    // 5. Modular Layer 3 3D Subjects (35 on-demand plugins in src/dreamscape/layer3/worlds/; id 5 = Open Vista)
    const worldCtx = {
      dt: safeDt,
      t,
      weight: 0,
      subjIn,
      stageScaleX,
      smoothCanvas,
      hasBgMoon,
      bgMoonWorldX,
      bgMoonWorldY,
    };
    for (let wi = 0; wi < THREE_WORLDS.length; wi++) {
      if (wi === 5) continue;
      const w = this.worldWeights[wi] || 0;
      const wPlugin = this._worldPlugins.get(wi);
      if (w > 0.008) {
        if (!wPlugin) {
          this._ensureWorld(wi, false);
        } else {
          if (wPlugin.root) wPlugin.root.visible = true;
          worldCtx.weight = w;
          wPlugin.update.call(this, worldCtx);
        }
      } else if (wPlugin) {
        if (wPlugin.root && wPlugin.root.visible) {
          wPlugin.root.visible = false;
        }
        if (wPlugin.onHide) {
          wPlugin.onHide.call(this);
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
