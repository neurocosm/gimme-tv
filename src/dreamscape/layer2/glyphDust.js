import * as THREE from 'three';
import {
  GLYPH_DUST_VERTEX_SHADER,
  GLYPH_DUST_FRAGMENT_SHADER,
} from '../shaders.js';

export default {
  key: "glyphDust",
  threshold: 0.015,
  rootProp: "glyphDustGroup",

  init() {
    this.glyphDustGroup = new THREE.Group();
    const count = 42;

    // Procedural 4x2 high-resolution CanvasTexture atlas of classic mathematical & scientific symbols
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 256);
    const glyphs = ['π', 'φ', '∞', 'Σ', 'Δ', 'Ω', '∫', '√'];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '300 84px Georgia, "Times New Roman", serif';
    ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffffff';

    for (let i = 0; i < glyphs.length; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const cx = col * 128 + 64;
      const cy = row * 128 + 64;
      ctx.fillText(glyphs[i], cx, cy);
    }

    this.glyphAtlasTex = new THREE.CanvasTexture(canvas);
    this.glyphAtlasTex.colorSpace = THREE.SRGBColorSpace;
    this.glyphAtlasTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    this.glyphAtlasTex.needsUpdate = true;

    const geo = new THREE.PlaneGeometry(0.54, 0.54);
    const cellOffsets = new Float32Array(count * 2);
    const seeds = new Float32Array(count);
    this.glyphDustData = [];

    for (let i = 0; i < count; i++) {
      const glyphIdx = i % glyphs.length;
      const col = glyphIdx % 4;
      const row = Math.floor(glyphIdx / 4);
      cellOffsets[i * 2] = col * 0.25;
      // Canvas row 0 is top -> flipY=true maps top to v=0.5..1.0
      cellOffsets[i * 2 + 1] = row === 0 ? 0.5 : 0.0;
      seeds[i] = Math.random();

      this.glyphDustData.push({
        x: (Math.random() - 0.5) * 26 - 1.0,
        y: (Math.random() - 0.5) * 18,
        z: -4.0 - Math.random() * 14.5,
        driftSpeed: 0.10 + Math.random() * 0.18,
        swayAmp: 0.35 + Math.random() * 0.55,
        scale: 0.55 + Math.random() * 0.82,
        tiltSpeed: (Math.random() - 0.5) * 0.16,
        phase: Math.random() * Math.PI * 2,
      });
    }

    geo.setAttribute('aCellOffset', new THREE.InstancedBufferAttribute(cellOffsets, 2));
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));

    this.glyphDustMat = new THREE.ShaderMaterial({
      vertexShader: GLYPH_DUST_VERTEX_SHADER,
      fragmentShader: GLYPH_DUST_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uAtlas: { value: this.glyphAtlasTex },
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#fef08a') },
        uColorB: { value: new THREE.Color('#bae6fd') },
        uOpacity: { value: 0 },
      },
    });

    this.glyphDustMesh = new THREE.InstancedMesh(geo, this.glyphDustMat, count);
    this.glyphDustMesh.frustumCulled = false;
    this.glyphDustGroup.add(this.glyphDustMesh);

    this.glyphDustGroup.visible = false;
    this.scene.add(this.glyphDustGroup);
    return this.glyphDustGroup;
  },

  update({ dt: safeDt, t, weight: wGlyphDust, stageScaleX, smoothAtmos }) {
    this.glyphDustMat.uniforms.uTime.value = t;
    this.glyphDustMat.uniforms.uOpacity.value = wGlyphDust * 0.36;
    this.glyphDustMat.uniforms.uColorA.value.copy(this._eclipseGold).lerp(this._curKey, 0.4);
    this.glyphDustMat.uniforms.uColorB.value.copy(this._iceTint).lerp(this._curRim, 0.45);

    for (let i = 0; i < this.glyphDustData.length; i++) {
      const gd = this.glyphDustData[i];
      gd.y += safeDt * gd.driftSpeed;
      if (gd.y > 10.2) {
        gd.y = -10.2 - Math.random() * 1.5;
        gd.x = (Math.random() - 0.5) * 26 - 1.0;
      }
      this._dummy.position.set(
        gd.x + Math.sin(t * 0.18 + gd.phase) * gd.swayAmp,
        gd.y,
        gd.z + Math.cos(t * 0.14 + gd.phase) * gd.swayAmp * 0.45
      );
      this._dummy.rotation.set(0, 0, Math.sin(t * gd.tiltSpeed + gd.phase) * 0.24);
      this._dummy.scale.setScalar(gd.scale);
      this._dummy.updateMatrix();
      this.glyphDustMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.glyphDustMesh.instanceMatrix.needsUpdate = true;
  },
};
