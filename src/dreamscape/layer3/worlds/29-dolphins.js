import * as THREE from 'three';
import { ensureMarineHelpers } from '../marineHelpers.js';

export default {
  id: 29,
  rootProp: "dolphinsGroup",

  init() {
    ensureMarineHelpers(this);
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
    return this.dolphinsGroup;
  },

  update({ dt: safeDt, t, weight: wDolphins, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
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
  },
};
