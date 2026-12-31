import * as THREE from 'three';
import {
  FRESNEL_VERTEX_SHADER,
  FRESNEL_FRAGMENT_SHADER,
  MUSHROOM_CAP_VERTEX_SHADER,
  MUSHROOM_CAP_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 6,
  rootProp: "mushroomGroup",

  init() {
    this.mushroomGroup = new THREE.Group();
    this.mushrooms = [];

    // Sculpted graceful parasol mushroom cap profile
    const capPts = [
      new THREE.Vector2(0.01, 0.88),
      new THREE.Vector2(0.42, 0.82),
      new THREE.Vector2(0.95, 0.56),
      new THREE.Vector2(1.42, 0.16),
      new THREE.Vector2(1.56, -0.06),
      new THREE.Vector2(1.18, -0.02),
      new THREE.Vector2(0.45, 0.14),
      new THREE.Vector2(0.16, 0.04),
    ];
    const capGeo = new THREE.LatheGeometry(capPts, 32);

    this.mushroomCapMat = new THREE.ShaderMaterial({
      vertexShader: MUSHROOM_CAP_VERTEX_SHADER,
      fragmentShader: MUSHROOM_CAP_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color('#c084fc') },
        uColorB: { value: new THREE.Color('#2dd4bf') },
        uColorC: { value: new THREE.Color('#fde047') },
        uOpacity: { value: 0.0 },
      },
    });

    this.mushroomStemMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0.0 },
        uColorA: { value: new THREE.Color('#86efac') },
        uColorB: { value: new THREE.Color('#f5d0fe') },
        uOpacity: { value: 0.0 },
        uPower: { value: 1.85 },
      },
    });

    // 5 organically scattered bioluminescent mushrooms arranged across varied radii & angles
    // (never a row, never a rigid ring) revolving slowly like a glowing constellation wheel
    const DEG = Math.PI / 180;
    const configs = [
      {
        orbitRx: 2.4, orbitRy: 1.55, orbitAngle: 148 * DEG, zBase: -4.2,
        scale: 1.16, capTilt: 0.10, baseTiltZ: 0.52, baseTiltX: -0.18, baseYaw: 0.24,
        phase: 0.0, bend: 0.54, capScaleXZ: 1.06, capScaleY: 0.98,
      },
      {
        orbitRx: 8.0, orbitRy: 4.40, orbitAngle: 22 * DEG, zBase: -5.6,
        scale: 0.96, capTilt: -0.09, baseTiltZ: -0.52, baseTiltX: 0.18, baseYaw: -0.22,
        phase: 1.35, bend: -0.48, capScaleXZ: 1.04, capScaleY: 0.96,
      },
      {
        orbitRx: 7.2, orbitRy: 4.30, orbitAngle: 216 * DEG, zBase: -3.5,
        scale: 1.05, capTilt: 0.11, baseTiltZ: 0.50, baseTiltX: 0.16, baseYaw: 0.18,
        phase: 2.65, bend: 0.50, capScaleXZ: 0.96, capScaleY: 1.10,
      },
      {
        orbitRx: 6.2, orbitRy: 4.40, orbitAngle: 310 * DEG, zBase: -4.8,
        scale: 0.88, capTilt: -0.10, baseTiltZ: -0.54, baseTiltX: -0.21, baseYaw: -0.28,
        phase: 3.90, bend: -0.44, capScaleXZ: 0.98, capScaleY: 1.06,
      },
      {
        orbitRx: 7.0, orbitRy: 4.50, orbitAngle: 88 * DEG, zBase: -6.2,
        scale: 0.84, capTilt: 0.11, baseTiltZ: 0.53, baseTiltX: -0.16, baseYaw: 0.20,
        phase: 5.15, bend: 0.46, capScaleXZ: 1.02, capScaleY: 1.04,
      },
    ];

    configs.forEach((cfg) => {
      const shroom = new THREE.Group();

      // Organic curving stem pivoted around mid-stem so a ~30° tilt feels weightless and balanced
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, -1.6, 0),
        new THREE.Vector3(cfg.bend * 0.45, -0.4, cfg.bend * 0.2),
        new THREE.Vector3(cfg.bend * 0.25, 0.9, -cfg.bend * 0.15),
        new THREE.Vector3(0, 2.0, 0),
      ]);
      const stemGeo = new THREE.TubeGeometry(stemCurve, 20, 0.14, 10, false);
      const stem = new THREE.Mesh(stemGeo, this.mushroomStemMat);

      const cap = new THREE.Mesh(capGeo, this.mushroomCapMat);
      cap.position.set(0, 1.92, 0);
      cap.rotation.z = cfg.capTilt;
      cap.scale.set(cfg.capScaleXZ, cfg.capScaleY, cfg.capScaleXZ);

      shroom.add(stem, cap);
      const startX = -0.9 + Math.cos(cfg.orbitAngle) * cfg.orbitRx;
      const startY = 0.15 + Math.sin(cfg.orbitAngle) * cfg.orbitRy;
      shroom.position.set(startX, startY, cfg.zBase);
      shroom.rotation.set(cfg.baseTiltX, cfg.baseYaw, cfg.baseTiltZ);
      shroom.scale.setScalar(cfg.scale);
      shroom.userData = { ...cfg };
      this.mushroomGroup.add(shroom);
      this.mushrooms.push(shroom);
    });

    this.mushroomGroup.visible = false;
    this.scene.add(this.mushroomGroup);
    return this.mushroomGroup;
  },

  update({ dt: safeDt, t, weight: wMush, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(6);
    this.mushroomCapMat.uniforms.uTime.value = t;
    this.mushroomCapMat.uniforms.uOpacity.value = wMush * 0.82;
    this.mushroomCapMat.uniforms.uColorA.value.copy(this._curRim);
    this.mushroomCapMat.uniforms.uColorB.value.copy(this._curKey);
    this.mushroomCapMat.uniforms.uColorC.value.copy(this._curAccent);

    this.mushroomStemMat.uniforms.uOpacity.value = wMush * 0.56;
    this.mushroomStemMat.uniforms.uColorA.value.copy(this._curAccent);
    this.mushroomStemMat.uniforms.uColorB.value.copy(this._curRim);

    // Serene counter-clockwise constellation-style wheel hub gently breathing across the frame
    const hubX = -0.9 * stageScaleX + anch.x * 0.18;
    const hubY = 0.15 + anch.y * 0.14;
    const wheelAngle = t * 0.032;
    const groveZ = Math.sin(t * 0.044) * 1.6;

    for (let i = 0; i < this.mushrooms.length; i++) {
      const sh = this.mushrooms[i];
      const ud = sh.userData;
      const ang = ud.orbitAngle + wheelAngle;
      // Subtle organic radial & vertical breathing around each mushroom's wide elliptical sky-wheel path
      const radBreath = 1.0 + Math.sin(t * 0.075 + ud.phase) * 0.07;
      const px = hubX + Math.cos(ang) * ud.orbitRx * radBreath * stageScaleX;
      const py = hubY + Math.sin(ang) * ud.orbitRy * radBreath + Math.sin(t * 0.16 + ud.phase) * 0.32;
      const pz = ud.zBase + groveZ + Math.cos(t * 0.055 + ud.phase * 0.9) * 1.15;

      sh.position.set(px, py, pz);
      // ~30° natural lean with slow dreamy sway and subtle gill-revealing pitch
      sh.rotation.z = ud.baseTiltZ + Math.sin(t * 0.22 + ud.phase) * 0.10;
      sh.rotation.x = ud.baseTiltX + Math.cos(t * 0.17 + ud.phase * 1.1) * 0.09;
      sh.rotation.y = ud.baseYaw + Math.sin(t * 0.13 + ud.phase) * 0.34;
    }
  },
};
