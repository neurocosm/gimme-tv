import * as THREE from 'three';
import {
  GLASS_FISH_VERTEX_SHADER,
  GLASS_FISH_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 15,
  rootProp: "fishGroup",

  init() {
    this.fishGroup = new THREE.Group();
    const count = 12;

    // Sculpt a graceful fusiform glass fish with flared dorsal & forked caudal tail fin (nose at +z, tail at -z)
    const geo = new THREE.SphereGeometry(0.45, 18, 12);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const zn = z / 0.45; // -1 (tail) .. +1 (nose)
      let nx = x * 0.34;
      let ny = y * 0.78;
      let nz = zn * 0.88;

      if (zn < -0.35) {
        // Taper into narrow caudal peduncle, then flare into forked tail fin
        const tailT = (-zn - 0.35) / 0.65; // 0..1
        const pinch = 1.0 - Math.sin(Math.min(tailT * 1.4, 1.0) * Math.PI) * 0.72;
        const flare = Math.pow(tailT, 2.2) * 1.25;
        nx *= Math.max(0.18, 1.0 - tailT * 0.75);
        ny = ny * (pinch + flare);
        nz -= tailT * 0.28;
      } else if (zn > 0.35) {
        // Smooth tapered snout
        const snoutT = (zn - 0.35) / 0.65;
        ny *= (1.0 - snoutT * 0.42);
      }
      // Subtle dorsal crest ridge
      if (y > 0.16 && zn > -0.3 && zn < 0.35) {
        ny += (1.0 - Math.abs(zn) * 2.5) * 0.16;
      }
      pos.setXYZ(i, nx, ny, nz);
    }
    geo.computeVertexNormals();

    // Stratified wide-canvas lanes so every fish glides in open water instead of bunching in one knot
    const seeds = new Float32Array(count);
    this.fishData = [];
    for (let i = 0; i < count; i++) {
      seeds[i] = Math.random();
      const row = i % 3;
      const col = Math.floor(i / 3);
      const fracX = (col / 3) * 2.0 - 1.0; // -1 .. +1 across 4 wide columns
      const fracY = (row - 1);              // -1, 0, +1 across 3 heights
      this.fishData.push({
        phaseOffset: (i / count) * Math.PI * 2.0,
        laneX: fracX * 5.0 + ((i % 2 === 0 ? 1 : -1) * 0.45),
        laneY: fracY * 2.65 + ((col % 2 === 0 ? 1 : -1) * 0.22),
        laneZ: -3.2 + (i % 4) * 2.2,
        scale: 0.74 + (i % 4) * 0.14,
        speedScale: 0.94 + (i % 3) * 0.04,
      });
    }
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));

    this.fishMat = new THREE.ShaderMaterial({
      vertexShader: GLASS_FISH_VERTEX_SHADER,
      fragmentShader: GLASS_FISH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#38bdf8') },
        uColorB: { value: new THREE.Color('#e0f2fe') },
        uOpacity: { value: 0.0 },
      },
    });

    this.fishMesh = new THREE.InstancedMesh(geo, this.fishMat, count);
    this.fishMesh.frustumCulled = false;
    this.fishGroup.add(this.fishMesh);

    this.fishGroup.visible = false;
    this.scene.add(this.fishGroup);
    return this.fishGroup;
  },

  update({ dt: safeDt, t, weight: wFish, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(15);
    this.fishMat.uniforms.uTime.value = t;
    this.fishMat.uniforms.uOpacity.value = wFish * 0.80;
    this.fishMat.uniforms.uColorA.value.copy(this._mantaGlow).lerp(this._curAccent, 0.38);
    this.fishMat.uniforms.uColorB.value.copy(this._iceTint).lerp(this._curKey, 0.35);

    const sweepX = 3.2 * stageScaleX;
    for (let i = 0; i < this.fishData.length; i++) {
      const f = this.fishData[i];
      const a = t * 0.15 * f.speedScale + f.phaseOffset;
      const px = anch.x * 0.26 + Math.sin(a) * sweepX + f.laneX * stageScaleX;
      const py = anch.y * 0.22 + Math.sin(a * 1.4) * 0.85 + f.laneY;
      const pz = -9.4 + Math.cos(a * 0.82) * 3.8 + f.laneZ;

      const dx = Math.cos(a) * sweepX * 0.15 * f.speedScale;
      const dy = Math.cos(a * 1.4) * 0.85 * 0.21 * f.speedScale;
      const dz = -Math.sin(a * 0.82) * 3.8 * 0.123 * f.speedScale;

      this._dummy.position.set(px, py, pz);
      this._dummy.rotation.set(
        -Math.atan2(dy, Math.hypot(dx, dz) + 0.001) * 0.72,
        Math.atan2(dx, dz),
        -dx * 0.20
      );
      this._dummy.scale.setScalar(f.scale);
      this._dummy.updateMatrix();
      this.fishMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.fishMesh.instanceMatrix.needsUpdate = true;
  },
};
