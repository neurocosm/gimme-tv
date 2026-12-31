import * as THREE from 'three';
import { ensureMarineHelpers } from '../marineHelpers.js';

export default {
  id: 30,
  rootProp: "sharksGroup",

  init() {
    ensureMarineHelpers(this);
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
    return this.sharksGroup;
  },

  update({ dt: safeDt, t, weight: wSharks, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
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
  },
};
