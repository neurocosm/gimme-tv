import * as THREE from 'three';

export default {
  key: "pollen",
  threshold: 0.015,
  rootProp: "pollenGroup",

  init() {
    this.pollenGroup = new THREE.Group();
    const count = 120;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    this.pollenData = [];
    const c = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 28 - 1.0;
      const y = (Math.random() - 0.5) * 20;
      const z = -2.5 - Math.random() * 16;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      c.setHSL(0.11 + Math.random() * 0.05, 0.78, 0.72 + Math.random() * 0.22);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      this.pollenData.push({
        x,
        y,
        z,
        fallSpeed: 0.14 + Math.random() * 0.26,
        swayAmp: 0.35 + Math.random() * 0.75,
        swayFreq: 0.22 + Math.random() * 0.32,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.pollenPosAttr = geo.attributes.position;

    this.pollenMat = new THREE.PointsMaterial({
      map: this.glowTex,
      size: 0.24,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.pollenPoints = new THREE.Points(geo, this.pollenMat);
    this.pollenPoints.frustumCulled = false;
    this.pollenGroup.add(this.pollenPoints);

    this.pollenGroup.visible = false;
    this.scene.add(this.pollenGroup);
    return this.pollenGroup;
  },

  update({ dt: safeDt, t, weight: wPollen, stageScaleX, smoothAtmos }) {
    this.pollenMat.opacity = wPollen * 0.68;
    this.pollenMat.color.copy(this._pollenGold).lerp(this._curKey, 0.32);
    const pArr = this.pollenPosAttr.array;

    for (let i = 0; i < this.pollenData.length; i++) {
      const pl = this.pollenData[i];
      pl.y -= safeDt * pl.fallSpeed;
      if (pl.y < -10.5) {
        pl.y = 10.5 + Math.random() * 1.5;
        pl.x = (Math.random() - 0.5) * 28 - 1.0;
      }
      const i3 = i * 3;
      pArr[i3] = pl.x + Math.sin(t * pl.swayFreq + pl.phase) * pl.swayAmp;
      pArr[i3 + 1] = pl.y;
      pArr[i3 + 2] = pl.z + Math.cos(t * pl.swayFreq * 0.7 + pl.phase) * pl.swayAmp * 0.5;
    }
    this.pollenPosAttr.needsUpdate = true;
  },
};
