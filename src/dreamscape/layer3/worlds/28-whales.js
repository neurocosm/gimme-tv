import * as THREE from 'three';
import { ensureMarineHelpers } from '../marineHelpers.js';

export default {
  id: 28,
  rootProp: "whalesGroup",

  init() {
    ensureMarineHelpers(this);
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
    return this.whalesGroup;
  },

  update({ dt: safeDt, t, weight: wWhales, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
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
  },
};
