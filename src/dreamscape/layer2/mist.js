import * as THREE from 'three';
import {
  MIST_WISP_VERTEX_SHADER,
  MIST_WISP_FRAGMENT_SHADER,
} from '../shaders.js';

export default {
  key: "mist",
  threshold: 0.015,
  rootProp: "mistGroup",

  init() {
    this.mistGroup = new THREE.Group();
    this.mistWisps = [];
    const geo = new THREE.PlaneGeometry(9.2, 4.6);

    for (let i = 0; i < 18; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: MIST_WISP_VERTEX_SHADER,
        fragmentShader: MIST_WISP_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uSeed: { value: i * 1.37 + Math.random() * 2.0 },
          uColorA: { value: new THREE.Color('#94a3b8') },
          uColorB: { value: new THREE.Color('#e2e8f0') },
          uOpacity: { value: 0 },
        },
      });
      const mesh = new THREE.Mesh(geo, mat);
      const scale = 0.72 + Math.random() * 0.95;
      mesh.scale.set(scale * 1.35, scale * 0.75, 1);
      const x = (Math.random() - 0.5) * 32;
      const y = (Math.random() - 0.5) * 12.5;
      const z = -4.5 - Math.random() * 14.5;
      mesh.position.set(x, y, z);
      this.mistGroup.add(mesh);
      this.mistWisps.push({
        mesh,
        mat,
        x,
        baseY: y,
        z,
        speed: (0.16 + Math.random() * 0.28) * (i % 3 === 0 ? -1 : 1),
        bobAmp: 0.25 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.mistGroup.visible = false;
    this.scene.add(this.mistGroup);
    return this.mistGroup;
  },

  update({ dt: safeDt, t, weight: wMist, stageScaleX, smoothAtmos }) {
    for (let i = 0; i < this.mistWisps.length; i++) {
      const mw = this.mistWisps[i];
      mw.x += safeDt * mw.speed;
      if (mw.x > 18) mw.x = -18;
      else if (mw.x < -18) mw.x = 18;
      mw.mesh.position.set(
        mw.x,
        mw.baseY + Math.sin(t * 0.14 + mw.phase) * mw.bobAmp,
        mw.z
      );
      mw.mat.uniforms.uTime.value = t;
      mw.mat.uniforms.uOpacity.value = wMist * 0.24;
      mw.mat.uniforms.uColorA.value.copy(this._curRim).lerp(this._whiteColor, 0.35);
      mw.mat.uniforms.uColorB.value.copy(this._curKey).lerp(this._iceTint, 0.45);
    }
  },
};
