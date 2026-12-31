import * as THREE from 'three';
import {
  POND_RIPPLE_VERTEX_SHADER,
  POND_RIPPLE_FRAGMENT_SHADER,
} from '../shaders.js';

export default {
  key: "pondRipples",
  threshold: 0.01,
  rootProp: "pondRippleMesh",

  init() {
    const geo = new THREE.PlaneGeometry(2, 2);
    this.pondRippleMat = new THREE.ShaderMaterial({
      vertexShader: POND_RIPPLE_VERTEX_SHADER,
      fragmentShader: POND_RIPPLE_FRAGMENT_SHADER,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(window.innerWidth, Math.max(window.innerHeight, 1)) },
        uColorA: { value: new THREE.Color(0x93c5fd) },
        uColorB: { value: new THREE.Color(0xfef9c3) },
        uOpacity: { value: 0.0 },
      },
    });
    this.pondRippleMesh = new THREE.Mesh(geo, this.pondRippleMat);
    this.pondRippleMesh.frustumCulled = false;
    this.pondRippleMesh.renderOrder = -40;
    this.pondRippleMesh.visible = false;
    this.scene.add(this.pondRippleMesh);
    return this.pondRippleMesh;
  },

  update({ dt: safeDt, t, weight: wPondRipples, stageScaleX, smoothAtmos }) {
    this.pondRippleMat.uniforms.uTime.value = t;
    this.pondRippleMat.uniforms.uOpacity.value = wPondRipples * 0.92;
    this.pondRippleMat.uniforms.uColorA.value.copy(this._curRim);
    this.pondRippleMat.uniforms.uColorB.value.copy(this._curKey);
  },
};
