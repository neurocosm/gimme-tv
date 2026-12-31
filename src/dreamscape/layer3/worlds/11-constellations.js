import * as THREE from 'three';
import {
  CONSTELLATION_LINE_VERTEX_SHADER,
  CONSTELLATION_LINE_FRAGMENT_SHADER,
  CONSTELLATION_STAR_VERTEX_SHADER,
  CONSTELLATION_STAR_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 11,
  rootProp: "constellationGroup",

  init() {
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
    return this.constellationGroup;
  },

  update({ dt: safeDt, t, weight: wConst, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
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
      const wEclipse = this.worldWeights[12] || 0;
      const wPlanet = this.worldWeights[1] || 0;
      if (wEclipse > 0.02 && this.eclipseGroup) {
        applyMoonShimmer(this.eclipseGroup.position.x, this.eclipseGroup.position.y, 24.0, Math.min(1.0, wEclipse * 1.4));
      }
      if (wPlanet > 0.02 && this.planetGroup) {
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
  },
};
