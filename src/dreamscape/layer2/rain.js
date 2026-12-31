import * as THREE from 'three';

export default {
  key: "rain",
  threshold: 0.015,
  rootProp: "rainGroup",

  init() {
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
    return this.rainGroup;
  },

  update({ dt: safeDt, t, weight: wRain, stageScaleX, smoothAtmos }) {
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
  },
};
