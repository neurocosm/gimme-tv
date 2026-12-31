import * as THREE from 'three';
import {
  FLOW_RIBBON_VERTEX_SHADER,
  FLOW_RIBBON_FRAGMENT_SHADER,
} from '../shaders.js';

export default {
  key: "embers",
  threshold: 0.015,
  rootProp: "emberGroup",

  init() {
    this.emberGroup = new THREE.Group();

    // 1. 110 Swirling glowing embers rising on warm thermal updrafts
    const emberCount = 110;
    const emberGeo = new THREE.OctahedronGeometry(0.095, 0);
    this.emberMat = new THREE.MeshBasicMaterial({
      color: 0xffb347,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.emberMesh = new THREE.InstancedMesh(emberGeo, this.emberMat, emberCount);
    this.emberMesh.frustumCulled = false;
    this.emberData = [];

    for (let i = 0; i < emberCount; i++) {
      this.emberData.push({
        x: (Math.random() - 0.5) * 28 - 1.0,
        y: -11 + Math.random() * 22,
        z: -Math.random() * 18 + 3,
        scale: 0.38 + Math.random() * 0.95,
        riseSpeed: 0.72 + Math.random() * 1.15,
        swirlRadius: 0.45 + Math.random() * 1.15,
        swirlFreq: 0.65 + Math.random() * 0.95,
        phase: Math.random() * Math.PI * 2,
      });
      this._tmpColor.copy(this._warmEmberA).lerp(this._warmEmberB, Math.random());
      this.emberMesh.setColorAt(i, this._tmpColor);
    }
    this.emberMesh.instanceColor.needsUpdate = true;
    this.emberGroup.add(this.emberMesh);

    // 2. 7 Gossamer curling flame/wisp ribbons rising lazily in the mist
    this.fireWisps = [];
    const wispGeo = new THREE.PlaneGeometry(1.15, 11.5, 4, 18);
    for (let i = 0; i < 7; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLOW_RIBBON_VERTEX_SHADER,
        fragmentShader: FLOW_RIBBON_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: i * 1.9 },
          uSwayAmp: { value: 0.95 },
          uSpeed: { value: 0.28 },
          uAnchorTop: { value: 0.0 },
          uVeinsFreq: { value: 12.0 },
          uColorA: { value: new THREE.Color('#ff6b6b') },
          uColorB: { value: new THREE.Color('#fde047') },
          uOpacity: { value: 0.0 },
        },
      });
      const wisp = new THREE.Mesh(wispGeo, mat);
      wisp.position.set(
        -9.5 + i * 2.9 + (Math.random() - 0.5) * 1.2,
        -2.5 + (i % 2) * 1.5,
        -9.0 - (i % 3) * 3.2
      );
      wisp.rotation.y = (Math.random() - 0.5) * 0.8;
      this.emberGroup.add(wisp);
      this.fireWisps.push({ mesh: wisp, mat });
    }

    this.emberGroup.visible = false;
    this.scene.add(this.emberGroup);
    return this.emberGroup;
  },

  update({ dt: safeDt, t, weight: wEmbers, stageScaleX, smoothAtmos }) {
    this.emberMat.opacity = wEmbers * 0.85;
    this.emberMat.color.copy(this._curKey).lerp(this._warmEmberA, 0.45);

    for (let i = 0; i < this.emberData.length; i++) {
      const em = this.emberData[i];
      em.y += safeDt * em.riseSpeed;
      if (em.y > 11.5) {
        em.y = -11.5 - Math.random() * 2.0;
        em.x = (Math.random() - 0.5) * 28 - 1.0;
      }
      const swirlX = Math.sin(t * em.swirlFreq + em.phase + em.y * 0.25) * em.swirlRadius;
      const swirlZ = Math.cos(t * em.swirlFreq * 0.85 + em.phase) * em.swirlRadius * 0.6;
      const flicker = 0.55 + 0.45 * Math.sin(t * 3.2 + em.phase);

      this._dummy.position.set(em.x + swirlX, em.y, em.z + swirlZ);
      this._dummy.rotation.set(t * 0.8 + em.phase, t * 0.6, 0);
      this._dummy.scale.setScalar(em.scale * flicker);
      this._dummy.updateMatrix();
      this.emberMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.emberMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.fireWisps.length; i++) {
      const w = this.fireWisps[i];
      w.mat.uniforms.uTime.value = t;
      w.mat.uniforms.uOpacity.value = wEmbers * 0.15;
      w.mat.uniforms.uColorA.value.copy(this._curAccent).lerp(this._warmEmberB, 0.35);
      w.mat.uniforms.uColorB.value.copy(this._curKey).lerp(this._warmEmberA, 0.35);
    }
  },
};
