import * as THREE from 'three';

export default {
  key: "sakura",
  threshold: 0.012,
  rootProp: "sakuraGroup",

  init() {
    this.sakuraGroup = new THREE.Group();
    const count = 115;

    // Sculpt a realistic curved, V-notched 3D cherry-blossom petal
    const geo = new THREE.PlaneGeometry(0.42, 0.52, 8, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const u = x / 0.42 + 0.5; // 0..1 across width
      const v = y / 0.52 + 0.5; // 0 = base, 1 = notched tip
      const widthEnv = Math.pow(Math.sin(Math.pow(THREE.MathUtils.clamp(v, 0, 1), 0.72) * Math.PI), 0.85);
      const sx = x * (0.14 + 0.92 * widthEnv);
      // Iconic sakura V-notch at tip center
      const centerDist = Math.abs(u - 0.5) * 2.0;
      const notch = Math.exp(-centerDist * centerDist * 14.0) * THREE.MathUtils.smoothstep(v, 0.70, 1.0) * 0.105;
      const sy = y - notch;
      // Gentle 3D spoon-cup curvature so tumbling petals catch directional highlights
      const cupZ = Math.sin(v * Math.PI) * 0.052 - centerDist * centerDist * 0.042 + (u - 0.5) * (v - 0.5) * 0.045;
      pos.setXYZ(i, sx, sy, cupZ);
    }
    geo.computeVertexNormals();

    // Delicate painted cherry-blossom petal texture (blush rose base -> snow-ivory rim + soft veins)
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(64, 128, 64, 0);
    grad.addColorStop(0.0, '#f472b6');
    grad.addColorStop(0.28, '#fbcfe8');
    grad.addColorStop(0.72, '#ffeaf3');
    grad.addColorStop(1.0, '#fff7fb');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    ctx.strokeStyle = 'rgba(244, 114, 182, 0.24)';
    ctx.lineWidth = 1.6;
    for (let v = -3; v <= 3; v++) {
      ctx.beginPath();
      ctx.moveTo(64, 128);
      ctx.quadraticCurveTo(64 + v * 10, 68, 64 + v * 19, 8);
      ctx.stroke();
    }

    const sakuraTex = new THREE.CanvasTexture(canvas);
    sakuraTex.colorSpace = THREE.SRGBColorSpace;
    sakuraTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    sakuraTex.needsUpdate = true;
    this._ownedTextures.push(sakuraTex);

    this.sakuraMat = new THREE.MeshStandardMaterial({
      map: sakuraTex,
      color: new THREE.Color('#fff1f5'),
      emissive: new THREE.Color('#f9a8d4'),
      emissiveIntensity: 0.32,
      roughness: 0.48,
      metalness: 0.04,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    this.sakuraMesh = new THREE.InstancedMesh(geo, this.sakuraMat, count);
    this.sakuraMesh.frustumCulled = false;

    const paletteSwatches = [
      new THREE.Color('#ffe4ef'),
      new THREE.Color('#fff5f8'),
      new THREE.Color('#fbcfe8'),
      new THREE.Color('#fce7f3'),
      new THREE.Color('#f9a8d4'),
    ];
    this.sakuraData = [];
    for (let i = 0; i < count; i++) {
      this.sakuraMesh.setColorAt(i, paletteSwatches[i % paletteSwatches.length]);
      this.sakuraData.push({
        x: (Math.random() - 0.5) * 36.0,
        y: (Math.random() - 0.5) * 21.0,
        z: -15.5 + Math.random() * 13.0,
        vx: 0.72 + Math.random() * 0.95,
        vy: -(0.52 + Math.random() * 0.68),
        scale: 0.48 + Math.random() * 0.82,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() - 0.5) * 1.45,
        vry: (Math.random() - 0.5) * 1.75,
        vrz: (Math.random() - 0.5) * 1.15,
        phase: Math.random() * Math.PI * 2,
        swayFreq: 0.48 + Math.random() * 0.75,
        swayAmp: 0.65 + Math.random() * 1.15,
      });
    }
    this.sakuraMesh.instanceColor.needsUpdate = true;
    this.sakuraBaseColor = new THREE.Color('#fff1f5');
    this.sakuraEmissiveBase = new THREE.Color('#f9a8d4');

    this.sakuraGroup.add(this.sakuraMesh);
    this.sakuraGroup.visible = false;
    this.scene.add(this.sakuraGroup);
    return this.sakuraGroup;
  },

  update({ dt: safeDt, t, weight: wSakura, stageScaleX, smoothAtmos }) {
    this.sakuraMat.opacity = wSakura * 0.88;
    this.sakuraMat.color.copy(this.sakuraBaseColor).lerp(this._curKey, 0.16);
    this.sakuraMat.emissive.copy(this.sakuraEmissiveBase).lerp(this._curAccent, 0.24);
    const windGust = 1.0 + Math.sin(t * 0.28) * 0.42 + Math.cos(t * 0.13) * 0.22;
    const boundX = 18.5 * stageScaleX;
    for (let i = 0; i < this.sakuraData.length; i++) {
      const sk = this.sakuraData[i];
      sk.x += (sk.vx * windGust + Math.sin(t * sk.swayFreq + sk.phase) * sk.swayAmp * 0.35) * safeDt;
      sk.y += (sk.vy + Math.cos(t * sk.swayFreq * 1.15 + sk.phase) * 0.22) * safeDt;
      sk.rx += sk.vrx * safeDt;
      sk.ry += sk.vry * safeDt;
      sk.rz += (sk.vrz + Math.sin(t * sk.swayFreq + sk.phase) * 0.65) * safeDt;
      if (sk.y < -10.8) {
        sk.y = 10.8;
        sk.x = (Math.random() - 0.5) * boundX * 2.0;
      }
      if (sk.x > boundX) sk.x = -boundX;
      if (sk.x < -boundX) sk.x = boundX;
      this._dummy.position.set(sk.x, sk.y, sk.z);
      this._dummy.rotation.set(sk.rx, sk.ry, sk.rz);
      this._dummy.scale.setScalar(sk.scale);
      this._dummy.updateMatrix();
      this.sakuraMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.sakuraMesh.instanceMatrix.needsUpdate = true;
  },
};
