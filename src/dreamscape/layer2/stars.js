import * as THREE from 'three';

export default {
  key: "stars",
  threshold: 0.015,
  rootProp: "starGroup",

  init() {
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
    return this.starGroup;
  },

  update({ dt: safeDt, t, weight: wStars, stageScaleX, smoothAtmos }) {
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
  },
};
