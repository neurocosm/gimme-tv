import * as THREE from 'three';
import { createCurvedLeafGeometry } from '../textures.js';
import {
  LEAF_VERTEX_SHADER,
  LEAF_FRAGMENT_SHADER,
} from '../shaders.js';

export default {
  key: "forest",
  threshold: 0.015,
  rootProp: "forestGroup",

  init() {
    this.forestGroup = new THREE.Group();

    // 1. 120 Spores & Pulsing Fireflies
    const sporeCount = 120;
    const sporeGeo = new THREE.OctahedronGeometry(0.10, 0);
    this.sporeMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sporeMesh = new THREE.InstancedMesh(sporeGeo, this.sporeMat, sporeCount);
    this.sporeMesh.frustumCulled = false;
    this.sporeData = [];

    for (let i = 0; i < sporeCount; i++) {
      const isFirefly = i < 38;
      this.sporeData.push({
        x: (Math.random() - 0.5) * 28 - 1.0,
        y: (Math.random() - 0.5) * 18,
        z: -Math.random() * 19 + 3,
        scale: isFirefly ? (0.85 + Math.random() * 0.85) : (0.32 + Math.random() * 0.45),
        riseSpeed: isFirefly ? (0.06 + Math.random() * 0.14) : (0.14 + Math.random() * 0.28),
        driftX: (Math.random() - 0.5) * 0.25,
        phase: Math.random() * Math.PI * 2,
        blinkRate: isFirefly ? (0.85 + Math.random() * 1.25) : (0.35 + Math.random() * 0.45),
        isFirefly,
      });
      this._tmpColor.setHSL(isFirefly ? (0.12 + Math.random() * 0.08) : (0.38 + Math.random() * 0.22), 0.9, 0.72);
      this.sporeMesh.setColorAt(i, this._tmpColor);
    }
    this.sporeMesh.instanceColor.needsUpdate = true;
    this.forestGroup.add(this.sporeMesh);

    // 2. 48 Floating Translucent Willow Leaves & Blossom Petals tumbling gently in 3D breeze
    const leafCount = 48;
    const leafGeo = createCurvedLeafGeometry();
    this.leafMat = new THREE.ShaderMaterial({
      vertexShader: LEAF_VERTEX_SHADER,
      fragmentShader: LEAF_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color('#86efac') },
        uColorB: { value: new THREE.Color('#fbcfe8') },
        uOpacity: { value: 0.0 },
      },
    });
    this.leafMesh = new THREE.InstancedMesh(leafGeo, this.leafMat, leafCount);
    this.leafMesh.frustumCulled = false;
    this.leafData = [];

    for (let i = 0; i < leafCount; i++) {
      const isPetal = i % 3 === 0;
      this.leafData.push({
        x: (Math.random() - 0.5) * 30,
        y: (Math.random() - 0.5) * 20,
        z: -Math.random() * 16 + 2.5,
        scaleX: isPetal ? (0.85 + Math.random() * 0.55) : (0.55 + Math.random() * 0.4),
        scaleY: isPetal ? (0.65 + Math.random() * 0.4) : (0.95 + Math.random() * 0.65),
        fallSpeed: 0.28 + Math.random() * 0.36,
        glideX: 0.35 + Math.random() * 0.48,
        tumbleSpeedX: (Math.random() - 0.5) * 0.95,
        tumbleSpeedY: (Math.random() - 0.5) * 1.15,
        tumbleSpeedZ: (Math.random() - 0.5) * 0.75,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.forestGroup.add(this.leafMesh);

    this.forestGroup.visible = false;
    this.scene.add(this.forestGroup);
    return this.forestGroup;
  },

  update({ dt: safeDt, t, weight: wForest, stageScaleX, smoothAtmos }) {
    this.sporeMat.opacity = wForest * 0.82;
    this.sporeMat.color.copy(this._curKey).lerp(this._whiteColor, 0.35);

    for (let i = 0; i < this.sporeData.length; i++) {
      const sp = this.sporeData[i];
      sp.y += safeDt * sp.riseSpeed;
      sp.x += safeDt * sp.driftX;
      if (sp.y > 10.5) sp.y = -10.5;
      if (sp.x > 15.0) sp.x = -15.0;
      if (sp.x < -15.0) sp.x = 15.0;

      const curlX = Math.sin(t * 0.42 + sp.phase) * (sp.isFirefly ? 1.15 : 0.65);
      const curlY = Math.cos(t * 0.36 + sp.phase) * (sp.isFirefly ? 0.65 : 0.25);
      // Organic firefly glow-pulse vs gentle spore shimmer
      const blink = sp.isFirefly
        ? Math.pow(0.5 + 0.5 * Math.sin(t * sp.blinkRate + sp.phase), 2.5)
        : (0.65 + 0.35 * Math.sin(t * sp.blinkRate + sp.phase));

      this._dummy.position.set(sp.x + curlX, sp.y + curlY, sp.z);
      this._dummy.rotation.set(t * 0.3 + sp.phase, t * 0.2, 0);
      this._dummy.scale.setScalar(sp.scale * (0.25 + 0.95 * blink));
      this._dummy.updateMatrix();
      this.sporeMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.sporeMesh.instanceMatrix.needsUpdate = true;

    this.leafMat.uniforms.uOpacity.value = wForest * 0.68;
    this.leafMat.uniforms.uColorA.value.copy(this._curAccent);
    this.leafMat.uniforms.uColorB.value.copy(this._curKey);

    for (let i = 0; i < this.leafData.length; i++) {
      const lf = this.leafData[i];
      lf.y -= safeDt * lf.fallSpeed;
      lf.x += safeDt * lf.glideX;
      if (lf.y < -11.5) {
        lf.y = 11.5 + Math.random() * 2.0;
        lf.x = -16 + Math.random() * 26;
      }
      if (lf.x > 16.5) lf.x = -16.5;

      const flutterX = Math.sin(t * 0.85 + lf.phase) * 0.85;
      const flutterZ = Math.cos(t * 0.65 + lf.phase) * 0.65;
      this._dummy.position.set(lf.x + flutterX, lf.y, lf.z + flutterZ);
      this._dummy.rotation.set(
        t * lf.tumbleSpeedX + lf.phase,
        t * lf.tumbleSpeedY + lf.phase * 0.7,
        t * lf.tumbleSpeedZ + Math.sin(t * 0.9 + lf.phase) * 0.6
      );
      this._dummy.scale.set(lf.scaleX, lf.scaleY, 1.0);
      this._dummy.updateMatrix();
      this.leafMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.leafMesh.instanceMatrix.needsUpdate = true;
  },
};
