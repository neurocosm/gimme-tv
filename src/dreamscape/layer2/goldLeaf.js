import * as THREE from 'three';

export default {
  key: "goldLeaf",
  threshold: 0.015,
  rootProp: "goldLeafGroup",

  init() {
    this.goldLeafGroup = new THREE.Group();
    const count = 56;

    // Procedural torn-edge hammered gold-leaf foil texture
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 128, 128);

    // Organic irregular torn gold-foil silhouette
    ctx.save();
    ctx.beginPath();
    const pts = 11;
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const r = 34 + Math.sin(i * 2.7 + 0.6) * 14 + Math.cos(i * 4.1) * 8;
      const px = 64 + Math.cos(a) * r;
      const py = 64 + Math.sin(a) * r * 0.84;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const grad = ctx.createLinearGradient(18, 18, 110, 110);
    grad.addColorStop(0.0, '#fff7cc');
    grad.addColorStop(0.32, '#facc15');
    grad.addColorStop(0.68, '#eab308');
    grad.addColorStop(1.0, '#fef08a');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(253, 224, 71, 0.55)';
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.clip();

    // Subtle hammered metallic leaf creases
    ctx.shadowBlur = 0;
    for (let k = 0; k < 28; k++) {
      const rx = 20 + Math.random() * 88;
      const ry = 20 + Math.random() * 88;
      ctx.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.24)' : 'rgba(161,98,7,0.22)';
      ctx.fillRect(rx, ry, 8 + Math.random() * 14, 3 + Math.random() * 5);
    }
    ctx.restore();

    const goldLeafTex = new THREE.CanvasTexture(canvas);
    goldLeafTex.colorSpace = THREE.SRGBColorSpace;
    goldLeafTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    goldLeafTex.needsUpdate = true;
    this._ownedTextures.push(goldLeafTex);

    const geo = new THREE.PlaneGeometry(0.36, 0.36);
    this.goldLeafMat = new THREE.MeshStandardMaterial({
      map: goldLeafTex,
      color: 0xfde047,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.82,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.goldLeafMesh = new THREE.InstancedMesh(geo, this.goldLeafMat, count);
    this.goldLeafMesh.frustumCulled = false;

    this.goldLeafData = [];
    for (let i = 0; i < count; i++) {
      this.goldLeafData.push({
        x: (Math.random() - 0.5) * 28,
        y: (Math.random() - 0.5) * 19,
        z: -3.2 - Math.random() * 14.5,
        fallSpeed: 0.14 + Math.random() * 0.24,
        driftX: (Math.random() < 0.5 ? 1 : -1) * (0.08 + Math.random() * 0.16),
        swayAmp: 0.35 + Math.random() * 0.72,
        swayFreq: 0.24 + Math.random() * 0.34,
        flutterX: (Math.random() < 0.5 ? 1 : -1) * (0.45 + Math.random() * 0.65),
        flutterY: (Math.random() < 0.5 ? 1 : -1) * (0.35 + Math.random() * 0.55),
        flutterZ: (Math.random() < 0.5 ? 1 : -1) * (0.20 + Math.random() * 0.35),
        scale: 0.42 + Math.random() * 0.92,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.goldLeafGroup.add(this.goldLeafMesh);
    this.goldLeafGroup.visible = false;
    this.scene.add(this.goldLeafGroup);
    return this.goldLeafGroup;
  },

  update({ dt: safeDt, t, weight: wGoldLeaf, stageScaleX, smoothAtmos }) {
    this.goldLeafMat.opacity = wGoldLeaf * 0.82;
    this.goldLeafMat.color.copy(this._eclipseGold).lerp(this._curKey, 0.22);
    this.goldLeafMat.emissive.copy(this._pollenGold).lerp(this._curKey, 0.28);

    for (let i = 0; i < this.goldLeafData.length; i++) {
      const gl = this.goldLeafData[i];
      gl.y -= safeDt * gl.fallSpeed;
      gl.x += safeDt * gl.driftX;
      if (gl.y < -10.4) {
        gl.y = 10.4 + Math.random() * 1.5;
        gl.x = (Math.random() - 0.5) * 28;
      }
      if (gl.x > 16.0) gl.x = -16.0;
      else if (gl.x < -16.0) gl.x = 16.0;

      this._dummy.position.set(
        gl.x + Math.sin(t * gl.swayFreq + gl.phase) * gl.swayAmp,
        gl.y + Math.cos(t * gl.swayFreq * 0.8 + gl.phase) * 0.22,
        gl.z + Math.cos(t * gl.swayFreq * 0.65 + gl.phase) * gl.swayAmp * 0.45
      );
      this._dummy.rotation.set(
        t * gl.flutterX + gl.phase,
        t * gl.flutterY + gl.phase * 0.7,
        t * gl.flutterZ
      );
      this._dummy.scale.set(gl.scale, gl.scale * (0.78 + 0.28 * Math.sin(gl.phase)), gl.scale);
      this._dummy.updateMatrix();
      this.goldLeafMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.goldLeafMesh.instanceMatrix.needsUpdate = true;
  },
};
