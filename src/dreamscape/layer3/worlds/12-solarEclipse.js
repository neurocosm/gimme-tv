import * as THREE from 'three';
import {
  ECLIPSE_CORONA_VERTEX_SHADER,
  ECLIPSE_CORONA_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 12,
  rootProp: "eclipseGroup",

  init() {
    this.eclipseGroup = new THREE.Group();

    // 1. Procedural solar corona streamer & diamond-ring disc
    const coronaGeo = new THREE.PlaneGeometry(11.6, 11.6);
    this.eclipseCoronaMat = new THREE.ShaderMaterial({
      vertexShader: ECLIPSE_CORONA_VERTEX_SHADER,
      fragmentShader: ECLIPSE_CORONA_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorCore: { value: new THREE.Color('#fef3c7') },
        uColorHalo: { value: new THREE.Color('#f59e0b') },
        uOpacity: { value: 0.0 },
      },
    });
    this.eclipseCorona = new THREE.Mesh(coronaGeo, this.eclipseCoronaMat);
    this.eclipseGroup.add(this.eclipseCorona);

    // 2. Dark velvety eclipsing lunar disc (deep twilight matte sphere so silhouette feels tactile)
    const moonGeo = new THREE.SphereGeometry(1.75, 40, 32);
    this.eclipseMoonMat = new THREE.MeshStandardMaterial({
      color: 0x05070e,
      emissive: 0x070a14,
      emissiveIntensity: 0.35,
      roughness: 0.92,
      metalness: 0.08,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.eclipseMoon = new THREE.Mesh(moonGeo, this.eclipseMoonMat);
    this.eclipseMoon.position.z = 0.06;
    this.eclipseGroup.add(this.eclipseMoon);

    // 3. Delicate prominence limb ring
    const rimGeo = new THREE.TorusGeometry(1.77, 0.024, 10, 80);
    this.eclipseRimMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.eclipseRim = new THREE.Mesh(rimGeo, this.eclipseRimMat);
    this.eclipseRim.position.z = 0.08;
    this.eclipseGroup.add(this.eclipseRim);

    this.eclipseGroup.visible = false;
    this.scene.add(this.eclipseGroup);
    return this.eclipseGroup;
  },

  update({ dt: safeDt, t, weight: wEclipse, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const wConst = this.worldWeights[11] || 0;
    const anch = this._getWorldAnchor(12);
    const depthSweep = Math.sin(t * 0.045) * 2.1;
    // Steady slow right-to-left celestial transit so the moon passes opposite to left-to-right constellations
    const transitSpan = 10.5 * stageScaleX;
    const eclipseFrac = ((t * 0.0075 + 0.18) % 1.0 + 1.0) % 1.0;
    const eclipseX = THREE.MathUtils.lerp(transitSpan * 0.85, -transitSpan * 1.05, eclipseFrac);
    // When overlapping in transition with constellations, glide calmly in the upper sky lane
    const eclipseY = THREE.MathUtils.lerp(anch.y + Math.cos(t * 0.042) * 0.50, 2.55, wConst * 0.85);
    this.eclipseGroup.position.set(eclipseX, eclipseY, -9.6 + depthSweep);

    this.eclipseCoronaMat.uniforms.uTime.value = t;
    this.eclipseCoronaMat.uniforms.uOpacity.value = wEclipse * 0.86;
    this.eclipseCoronaMat.uniforms.uColorCore.value.copy(this._eclipseGold).lerp(this._curKey, 0.38);
    this.eclipseCoronaMat.uniforms.uColorHalo.value.copy(this._warmEmberA).lerp(this._curAccent, 0.52);

    this.eclipseMoonMat.opacity = wEclipse * 0.94;
    this.eclipseRimMat.opacity = wEclipse * 0.48;
    this.eclipseRimMat.color.copy(this._eclipseGold).lerp(this._curKey, 0.35);
    this.eclipseRim.scale.setScalar(1.0 + Math.sin(t * 0.5) * 0.008);
  },
};
