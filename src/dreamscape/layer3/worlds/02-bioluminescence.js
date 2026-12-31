import * as THREE from 'three';
import {
  FRESNEL_VERTEX_SHADER,
  FRESNEL_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 2,
  rootProp: "biolumGroup",

  init() {
    this.biolumGroup = new THREE.Group();
    this.jellies = [];

    const bellPts = [
      new THREE.Vector2(0.01, 1.05),
      new THREE.Vector2(0.42, 0.96),
      new THREE.Vector2(0.84, 0.68),
      new THREE.Vector2(1.06, 0.22),
      new THREE.Vector2(1.02, -0.18),
      new THREE.Vector2(0.82, -0.12),
    ];
    const bellGeo = new THREE.LatheGeometry(bellPts, 24);
    const coreGeo = new THREE.SphereGeometry(0.42, 18, 14);

    this.jellyBellMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 1.0 },
        uColorA: { value: new THREE.Color('#2dd4bf') },
        uColorB: { value: new THREE.Color('#a78bfa') },
        uOpacity: { value: 0 },
        uPower: { value: 2.1 },
      },
    });

    this.jellyCoreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.1,
      roughness: 0.25,
      metalness: 0.1,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });

    this.tentacleMat = new THREE.MeshBasicMaterial({
      color: 0x5eead4,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const jellyConfigs = [
      { pos: [-6.8,  2.1, -4.2], scale: 1.24, phase: 0.0, speed: 0.16 },
      { pos: [ 2.8,  2.4, -7.0], scale: 0.98, phase: 2.1, speed: 0.14 },
      { pos: [-4.6, -2.5, -8.6], scale: 0.88, phase: 4.3, speed: 0.13 },
      { pos: [ 1.6, -2.3, -10.8], scale: 0.80, phase: 5.4, speed: 0.15 },
    ];

    jellyConfigs.forEach((cfg) => {
      const jelly = new THREE.Group();
      const bell = new THREE.Mesh(bellGeo, this.jellyBellMat);
      const core = new THREE.Mesh(coreGeo, this.jellyCoreMat);
      core.position.y = 0.25;
      core.scale.set(0.85, 1.15, 0.85);
      jelly.add(bell, core);

      for (let t = 0; t < 6; t++) {
        const ang = (t / 6) * Math.PI * 2;
        const rad = 0.35 + (t % 2) * 0.24;
        const curvePts = [];
        for (let k = 0; k <= 7; k++) {
          const frac = k / 7;
          curvePts.push(
            new THREE.Vector3(
              Math.cos(ang) * rad + Math.sin(frac * 4.5 + t) * 0.22 * frac,
              -0.1 - frac * 3.1,
              Math.sin(ang) * rad + Math.cos(frac * 4.0 + t) * 0.22 * frac
            )
          );
        }
        const curve = new THREE.CatmullRomCurve3(curvePts);
        const tubeGeo = new THREE.TubeGeometry(curve, 16, 0.022, 5, false);
        jelly.add(new THREE.Mesh(tubeGeo, this.tentacleMat));
      }

      jelly.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      jelly.scale.setScalar(cfg.scale);
      jelly.userData = { ...cfg, basePos: new THREE.Vector3(...cfg.pos) };
      this.biolumGroup.add(jelly);
      this.jellies.push(jelly);
    });

    const planktonCount = 220;
    const moteGeo = new THREE.OctahedronGeometry(0.085, 1);
    this.planktonMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x2dd4bf,
      emissiveIntensity: 1.25,
      roughness: 0.3,
      metalness: 0.1,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.planktonMesh = new THREE.InstancedMesh(moteGeo, this.planktonMat, planktonCount);
    this.planktonMesh.frustumCulled = false;

    this.planktonData = [];
    for (let i = 0; i < planktonCount; i++) {
      this.planktonData.push({
        x: (Math.random() - 0.5) * 24 - 1.0,
        y: (Math.random() - 0.5) * 16,
        z: -Math.random() * 18 + 2,
        scale: 0.55 + Math.random() * 0.95,
        speed: 0.18 + Math.random() * 0.32,
        phase: Math.random() * Math.PI * 2,
      });
      this._tmpColor.setHSL(0.46 + Math.random() * 0.22, 0.85, 0.65);
      this.planktonMesh.setColorAt(i, this._tmpColor);
    }
    this.planktonMesh.instanceColor.needsUpdate = true;
    this.biolumGroup.add(this.planktonMesh);

    this.biolumGroup.visible = false;
    this.scene.add(this.biolumGroup);
    return this.biolumGroup;
  },

  update({ dt: safeDt, t, weight: wBio, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(2);
    this.biolumGroup.position.set(anch.x * 0.24, anch.y * 0.20, 0);

    this.jellyBellMat.uniforms.uTime.value = t;
    this.jellyBellMat.uniforms.uOpacity.value = wBio * 0.85;
    this.jellyBellMat.uniforms.uColorA.value.copy(this._curRim);
    this.jellyBellMat.uniforms.uColorB.value.copy(this._curKey);

    this.jellyCoreMat.opacity = wBio * 0.72;
    this.jellyCoreMat.emissive.copy(this._curKey);
    this.tentacleMat.opacity = wBio * 0.42;
    this.tentacleMat.color.copy(this._curRim).lerp(this._curKey, 0.35);

    for (let i = 0; i < this.jellies.length; i++) {
      const j = this.jellies[i];
      const ud = j.userData;
      const driftY = Math.sin(t * ud.speed + ud.phase) * 0.95;
      const driftX = Math.cos(t * ud.speed * 0.7 + ud.phase) * 0.90;
      const driftZ = Math.sin(t * 0.055 + ud.phase) * 2.8;
      j.position.set(ud.basePos.x * stageScaleX + driftX, ud.basePos.y + driftY, ud.basePos.z + driftZ);
      j.rotation.z = Math.sin(t * 0.22 + ud.phase) * 0.18;
      j.rotation.y = t * 0.07 + ud.phase;
    }

    this.planktonMat.opacity = wBio * 0.78;
    this.planktonMat.emissive.copy(this._curRim).lerp(this._curKey, 0.4);
    for (let i = 0; i < this.planktonData.length; i++) {
      const p = this.planktonData[i];
      p.y += safeDt * p.speed;
      if (p.y > 8.5) p.y = -8.5;
      const swayX = Math.sin(t * 0.35 + p.phase) * 0.45;
      const swayZ = Math.cos(t * 0.28 + p.phase) * 0.35;
      const pulseScale = p.scale * (0.75 + 0.35 * Math.sin(t * 1.1 + p.phase));
      this._dummy.position.set(p.x + swayX, p.y, p.z + swayZ);
      this._dummy.rotation.set(t * 0.2 + p.phase, t * 0.15, 0);
      this._dummy.scale.setScalar(pulseScale);
      this._dummy.updateMatrix();
      this.planktonMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.planktonMesh.instanceMatrix.needsUpdate = true;
  },
};
