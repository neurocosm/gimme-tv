import * as THREE from 'three';

class WorldHelpers {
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
}
const HELPER_NAMES = Object.getOwnPropertyNames(WorldHelpers.prototype).filter((n) => n !== 'constructor');

export default {
  id: 34,
  rootProp: "fireworksGroup",

  init() {
    for (let hi = 0; hi < HELPER_NAMES.length; hi++) {
      const hn = HELPER_NAMES[hi];
      this[hn] = WorldHelpers.prototype[hn];
    }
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
    return this.fireworksGroup;
  },

  update({ dt: safeDt, t, weight: wFireworks, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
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
  },
  onHide() {
    if (this.fireworksGroup && this._fwAge > 0.01) {
      this._resetFireworksState();
    }
  },

};
