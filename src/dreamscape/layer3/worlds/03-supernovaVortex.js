import * as THREE from 'three';
import {
  FRESNEL_VERTEX_SHADER,
  FRESNEL_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 3,
  rootProp: "vortexGroup",

  init() {
    this.vortexGroup = new THREE.Group();

    const count = 1900;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cInner = new THREE.Color('#fff5e6');
    const cMid = new THREE.Color('#38bdf8');
    const cOuter = new THREE.Color('#c084fc');

    for (let i = 0; i < count; i++) {
      const arm = i % 4;
      const radius = 0.8 + Math.pow(Math.random(), 1.35) * 9.5;
      const spin = radius * 0.85 + (arm * Math.PI * 2) / 4;
      const spread = (Math.random() - 0.5) * (0.28 + radius * 0.12);
      const ySpread = (Math.random() - 0.5) * (0.45 * Math.exp(-radius * 0.16) + 0.12);

      positions[i * 3] = Math.cos(spin) * radius + spread;
      positions[i * 3 + 1] = ySpread;
      positions[i * 3 + 2] = Math.sin(spin) * radius + spread;

      const t = THREE.MathUtils.clamp((radius - 0.8) / 9.5, 0, 1);
      if (t < 0.4) {
        this._tmpColor.copy(cInner).lerp(cMid, t / 0.4);
      } else {
        this._tmpColor.copy(cMid).lerp(cOuter, (t - 0.4) / 0.6);
      }
      colors[i * 3] = this._tmpColor.r;
      colors[i * 3 + 1] = this._tmpColor.g;
      colors[i * 3 + 2] = this._tmpColor.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.vortexPointsMat = new THREE.PointsMaterial({
      map: this.glowTex,
      size: 0.38,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.vortexPoints = new THREE.Points(pGeo, this.vortexPointsMat);
    this.vortexGroup.add(this.vortexPoints);

    this.vortexCoreMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color('#ffbe76') },
        uColorB: { value: new THREE.Color('#c084fc') },
        uOpacity: { value: 0 },
        uPower: { value: 1.8 },
      },
    });
    this.vortexCore = new THREE.Mesh(new THREE.SphereGeometry(1.15, 28, 22), this.vortexCoreMat);

    this.vortexRingMat = new THREE.MeshStandardMaterial({
      color: 0xffd39e,
      emissive: 0xf472b6,
      emissiveIntensity: 0.9,
      metalness: 0.85,
      roughness: 0.2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.vortexRingA = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.055, 10, 72), this.vortexRingMat);
    this.vortexRingB = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.04, 10, 84), this.vortexRingMat);
    this.vortexRingB.rotation.x = Math.PI * 0.46;

    this.vortexGroup.add(this.vortexCore, this.vortexRingA, this.vortexRingB);
    this.vortexGroup.position.set(-1.6, 0.1, -4.5);
    this.vortexGroup.rotation.x = 0.55;
    this.vortexGroup.visible = false;
    this.scene.add(this.vortexGroup);
    return this.vortexGroup;
  },

  update({ dt: safeDt, t, weight: wVortex, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(3);
    const vortexDepthWave = 0.5 - 0.5 * Math.cos(t * 0.052 + 1.1);
    const vortexZ = THREE.MathUtils.lerp(-15.0, 1.4, vortexDepthWave * wVortex);
    const vortexX = anch.x + Math.sin(t * 0.038 + 0.7) * 1.3;
    const vortexY = anch.y + Math.cos(t * 0.032) * 0.85;

    this.vortexPointsMat.opacity = wVortex * 0.85;
    this.vortexPoints.rotation.y = t * 0.065;

    this.vortexCoreMat.uniforms.uOpacity.value = wVortex * 0.88;
    this.vortexCoreMat.uniforms.uColorA.value.copy(this._curKey);
    this.vortexCoreMat.uniforms.uColorB.value.copy(this._curAccent);

    this.vortexRingMat.opacity = wVortex * 0.65;
    this.vortexRingMat.color.copy(this._curKey);
    this.vortexRingMat.emissive.copy(this._curRim);

    this.vortexRingA.rotation.x = Math.PI * 0.5 + Math.sin(t * 0.14) * 0.32;
    this.vortexRingA.rotation.y = t * 0.11;
    this.vortexRingB.rotation.y = -t * 0.085;
    this.vortexRingB.rotation.z = Math.cos(t * 0.12) * 0.28;
    this.vortexGroup.position.set(vortexX, vortexY, vortexZ);
    this.vortexGroup.rotation.z = Math.sin(t * 0.04) * 0.24;
    this.vortexGroup.scale.setScalar(0.76 + 0.28 * wVortex);
  },
};
