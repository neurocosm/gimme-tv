import * as THREE from 'three';
import {
  FRESNEL_VERTEX_SHADER,
  FRESNEL_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 14,
  rootProp: "melodyGroup",

  init() {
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
    return this.melodyGroup;
  },

  update({ dt: safeDt, t, weight: wMelody, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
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
  },
  onHide() {
    this.melodyLocalTime = 0;
  },

};
