import * as THREE from 'three';
import {
  PLANET_VERTEX_SHADER,
  PLANET_FRAGMENT_SHADER,
  RING_VERTEX_SHADER,
  RING_FRAGMENT_SHADER,
  FRESNEL_VERTEX_SHADER,
  FRESNEL_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 1,
  rootProp: "planetGroup",

  init() {
    this.planetGroup = new THREE.Group();

    const planetGeo = new THREE.SphereGeometry(2.45, 44, 32);
    this.planetCoreMat = new THREE.ShaderMaterial({
      vertexShader: PLANET_VERTEX_SHADER,
      fragmentShader: PLANET_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uKeyColor: { value: new THREE.Color('#ffd39e') },
        uRimColor: { value: new THREE.Color('#63b3ff') },
        uAccentColor: { value: new THREE.Color('#e27d60') },
      },
    });
    this.planetSphere = new THREE.Mesh(planetGeo, this.planetCoreMat);
    this.planetGroup.add(this.planetSphere);

    const atmoGeo = new THREE.SphereGeometry(2.76, 36, 28);
    this.planetAtmoMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color('#38bdf8') },
        uColorB: { value: new THREE.Color('#f0abfc') },
        uOpacity: { value: 0 },
        uPower: { value: 3.1 },
      },
    });
    this.planetAtmo = new THREE.Mesh(atmoGeo, this.planetAtmoMat);
    this.planetAtmo.renderOrder = 4;
    this.planetGroup.add(this.planetAtmo);

    const ringGeo = new THREE.PlaneGeometry(11.4, 11.4, 1, 1);
    this.planetRingMat = new THREE.ShaderMaterial({
      vertexShader: RING_VERTEX_SHADER,
      fragmentShader: RING_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uKeyColor: { value: new THREE.Color('#ffd39e') },
        uRimColor: { value: new THREE.Color('#63b3ff') },
      },
    });
    this.planetRing = new THREE.Mesh(ringGeo, this.planetRingMat);
    this.planetRing.rotation.x = Math.PI * 0.42;
    this.planetRing.rotation.y = 0.24;
    this.planetRing.renderOrder = 3;
    this.planetGroup.add(this.planetRing);

    this.moonMatA = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.25,
      roughness: 0.72,
      metalness: 0.15,
      transparent: true,
      opacity: 0,
    });
    this.moonMatB = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.65,
      transparent: true,
      opacity: 0,
    });

    this.moonA = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 3), this.moonMatA);
    this.moonB = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 2), this.moonMatB);
    this.planetGroup.add(this.moonA, this.moonB);

    this.planetGroup.position.set(-2.2, 0.2, -5.0);
    this.planetGroup.visible = false;
    this.scene.add(this.planetGroup);
    return this.planetGroup;
  },

  update({ dt: safeDt, t, weight: wPlanet, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(1);
    const flyWave = 0.5 - 0.5 * Math.cos(t * 0.058);
    const planetZ = THREE.MathUtils.lerp(-16.5, 2.0, flyWave * wPlanet);
    const planetX = anch.x + Math.sin(t * 0.041) * 1.35 - flyWave * 0.45;
    const planetY = anch.y + Math.cos(t * 0.036) * 0.85;

    this.planetCoreMat.uniforms.uTime.value = t;
    this.planetCoreMat.uniforms.uOpacity.value = wPlanet * 0.92;
    this.planetCoreMat.uniforms.uKeyColor.value.copy(this._curKey);
    this.planetCoreMat.uniforms.uRimColor.value.copy(this._curRim);
    this.planetCoreMat.uniforms.uAccentColor.value.copy(this._curAccent);

    this.planetAtmoMat.uniforms.uOpacity.value = wPlanet * 0.72;
    this.planetAtmoMat.uniforms.uColorA.value.copy(this._curRim);
    this.planetAtmoMat.uniforms.uColorB.value.copy(this._curKey);

    this.planetRingMat.uniforms.uTime.value = t;
    this.planetRingMat.uniforms.uOpacity.value = wPlanet * 0.9;
    this.planetRingMat.uniforms.uKeyColor.value.copy(this._curKey);
    this.planetRingMat.uniforms.uRimColor.value.copy(this._curRim);

    this.moonMatA.opacity = wPlanet * 0.9;
    this.moonMatA.emissive.copy(this._curRim);
    this.moonMatB.opacity = wPlanet * 0.9;
    this.moonMatB.emissive.copy(this._curKey);

    this.planetSphere.rotation.y = t * 0.055;
    this.planetRing.rotation.z = t * 0.03;
    this.planetGroup.position.set(planetX, planetY, planetZ);
    this.planetGroup.scale.setScalar(0.68 + 0.34 * wPlanet);

    this.moonA.position.set(Math.cos(t * 0.16) * 4.9, Math.sin(t * 0.16) * 1.25, Math.sin(t * 0.16) * 3.8);
    this.moonB.position.set(Math.cos(-t * 0.24 + 2.0) * 3.8, Math.sin(-t * 0.24 + 2.0) * 1.6, Math.sin(-t * 0.24 + 2.0) * 3.1);
  },
};
