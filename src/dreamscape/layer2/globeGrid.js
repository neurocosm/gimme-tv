import * as THREE from 'three';
import {
  WIREFRAME_EARTH_VERTEX_SHADER,
  WIREFRAME_EARTH_FRAGMENT_SHADER,
} from '../shaders.js';

export default {
  key: "globeGrid",
  threshold: 0.01,
  rootProp: "globeGridGroup",

  init() {
    this.globeGridGroup = new THREE.Group();
    this.globeGridTilt = new THREE.Group();
    this.globeGridTilt.rotation.z = -23.5 * (Math.PI / 180); // Earth's authentic 23.5° axial tilt
    this.globeGridGroup.add(this.globeGridTilt);

    const earthTex = this._getEarthCartographyTexture();
    const R = 12.6;

    this.globeGridMat = new THREE.ShaderMaterial({
      vertexShader: WIREFRAME_EARTH_VERTEX_SHADER,
      fragmentShader: WIREFRAME_EARTH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uEarthTex: { value: earthTex },
        uTime: { value: 0 },
        uColorLine: { value: new THREE.Color('#7dd3fc') },
        uColorFill: { value: new THREE.Color('#1e3a5f') },
        uColorRim: { value: new THREE.Color('#bae6fd') },
        uBackFade: { value: 0.28 },
        uOpacity: { value: 0.0 },
      },
    });
    this.globeGridSphere = new THREE.Mesh(new THREE.SphereGeometry(R, 56, 40), this.globeGridMat);
    this.globeGridTilt.add(this.globeGridSphere);

    this.globeGridCageMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#7dd3fc'),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cageGeo = this._buildGlobeWireframeCage(R * 1.003, 30, 30, 64);
    this.globeGridCage = new THREE.LineSegments(cageGeo, this.globeGridCageMat);
    this.globeGridTilt.add(this.globeGridCage);

    // Subtle inclined ecliptic/armillary halo ring
    this.globeGridRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#e0f2fe'),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.globeGridRing = new THREE.Mesh(new THREE.TorusGeometry(R * 1.12, 0.022, 8, 128), this.globeGridRingMat);
    this.globeGridRing.rotation.x = Math.PI * 0.5;
    this.globeGridTilt.add(this.globeGridRing);

    this.globeGridGroup.position.set(-1.6, 0.25, -20.5);
    this.globeGridGroup.visible = false;
    this.scene.add(this.globeGridGroup);
    return this.globeGridGroup;
  },

  update({ dt: safeDt, t, weight: wGlobeGrid, stageScaleX, smoothAtmos }) {
    let globeLife = 1.0;
    if (this.atmosClock.current === 'globeGrid') {
      const frac = THREE.MathUtils.clamp(this.atmosClock.elapsed / Math.max(this.atmosClock.duration, 1.0), 0, 1);
      globeLife = 0.14 + 0.86 * frac;
    } else if (this.atmosClock.next === 'globeGrid') {
      globeLife = smoothAtmos * 0.14;
    }
    const growEase = THREE.MathUtils.lerp(globeLife, THREE.MathUtils.smootherstep(globeLife, 0.0, 1.0), 0.35);
    const globeScale = THREE.MathUtils.lerp(0.24, 1.22, growEase);
    const globeZ = THREE.MathUtils.lerp(-28.0, -19.2, growEase);

    const sphericalConflict = Math.max(
      this.worldWeights[1] || 0,  // Exoplanet
      this.worldWeights[4] || 0,  // Orrery
      this.worldWeights[12] || 0, // Eclipse
      this.worldWeights[22] || 0  // Wireframe Earth (Terra)
    );
    const courtesy = 1.0 - sphericalConflict * 0.72;
    const presenceSwell = 0.78 + 0.28 * THREE.MathUtils.smoothstep(growEase, 0.05, 0.85);
    const vis = wGlobeGrid * courtesy * presenceSwell;

    this.globeGridGroup.position.set(
      THREE.MathUtils.lerp(-0.9, -1.75, growEase) * stageScaleX,
      THREE.MathUtils.lerp(-0.25, 0.30, growEase) + Math.sin(t * 0.022) * 0.30,
      globeZ
    );
    this.globeGridGroup.scale.setScalar(globeScale);
    this.globeGridTilt.rotation.x = THREE.MathUtils.lerp(-0.10, 0.16, growEase);
    this.globeGridSphere.rotation.y = t * 0.024;
    this.globeGridCage.rotation.y = t * 0.024;
    this.globeGridRing.rotation.x = Math.PI * (0.42 + growEase * 0.14);
    this.globeGridRing.rotation.z = t * 0.014;

    this.globeGridMat.uniforms.uTime.value = t;
    this.globeGridMat.uniforms.uOpacity.value = vis * 0.17;
    this.globeGridMat.uniforms.uColorLine.value.copy(this._curRim).lerp(this._whiteColor, 0.28);
    this.globeGridMat.uniforms.uColorFill.value.copy(this._curAccent);
    this.globeGridMat.uniforms.uColorRim.value.copy(this._curKey);
    this.globeGridCageMat.opacity = vis * 0.08;
    this.globeGridCageMat.color.copy(this._curRim);
    this.globeGridRingMat.opacity = vis * 0.10;
    this.globeGridRingMat.color.copy(this._curKey);
  },
};
