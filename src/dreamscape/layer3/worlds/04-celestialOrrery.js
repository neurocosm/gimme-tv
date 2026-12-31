import * as THREE from 'three';
import {
  FRESNEL_VERTEX_SHADER,
  FRESNEL_FRAGMENT_SHADER,
  ETHEREAL_POLY_VERTEX_SHADER,
  ETHEREAL_POLY_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 4,
  rootProp: "orreryGroup",

  init() {
    this.orreryGroup = new THREE.Group();

    this.orreryRingMat = new THREE.ShaderMaterial({
      vertexShader: ETHEREAL_POLY_VERTEX_SHADER,
      fragmentShader: ETHEREAL_POLY_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color('#fde68a') },
        uColorB: { value: new THREE.Color('#38bdf8') },
        uOpacity: { value: 0.0 },
      },
    });

    this.orreryRings = [];
    const ringRadii = [2.2, 3.35, 4.55, 5.75];
    for (let i = 0; i < ringRadii.length; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(ringRadii[i], 0.026 - i * 0.002, 8, 96),
        this.orreryRingMat
      );
      ring.rotation.x = i * 0.72;
      ring.rotation.y = i * 0.55;
      this.orreryGroup.add(ring);
      this.orreryRings.push(ring);
    }

    this.orreryStarMatA = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color('#fff5e6') },
        uColorB: { value: new THREE.Color('#ffd39e') },
        uOpacity: { value: 0.0 },
        uPower: { value: 1.6 },
      },
    });
    this.orreryStarMatB = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color('#67e8f9') },
        uColorB: { value: new THREE.Color('#a78bfa') },
        uOpacity: { value: 0.0 },
        uPower: { value: 1.8 },
      },
    });
    this.orreryStarA = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 18), this.orreryStarMatA);
    this.orreryStarB = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), this.orreryStarMatB);
    this.orreryGroup.add(this.orreryStarA, this.orreryStarB);

    this.orreryShardMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0 },
        uColorA: { value: new THREE.Color('#f5d0fe') },
        uColorB: { value: new THREE.Color('#7dd3fc') },
        uOpacity: { value: 0.0 },
        uPower: { value: 2.0 },
      },
    });
    const shardGeo = new THREE.OctahedronGeometry(0.32, 0);
    this.orreryShards = [];
    for (let i = 0; i < 18; i++) {
      const shard = new THREE.Mesh(shardGeo, this.orreryShardMat);
      shard.scale.set(0.65, 1.75 + (i % 3) * 0.45, 0.65);
      shard.userData = {
        orbitRadius: 2.3 + (i % 5) * 0.92,
        orbitSpeed: (0.07 + (i % 4) * 0.03) * (i % 2 === 0 ? 1 : -1),
        inclination: (Math.random() - 0.5) * 1.15,
        phase: (i / 18) * Math.PI * 2,
      };
      this.orreryGroup.add(shard);
      this.orreryShards.push(shard);
    }

    this.orreryGroup.position.set(-1.8, 0.2, -5.0);
    this.orreryGroup.visible = false;
    this.scene.add(this.orreryGroup);
    return this.orreryGroup;
  },

  update({ dt: safeDt, t, weight: wOrrery, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(4);
    const orreryDepthWave = 0.5 - 0.5 * Math.cos(t * 0.055 + 2.3);
    const orreryZ = THREE.MathUtils.lerp(-16.0, 2.0, orreryDepthWave * wOrrery);
    const orreryX = anch.x + Math.cos(t * 0.039) * 1.4;
    const orreryY = anch.y + Math.sin(t * 0.034) * 0.85;

    this.orreryRingMat.uniforms.uOpacity.value = wOrrery * 0.42;
    this.orreryRingMat.uniforms.uColorA.value.copy(this._curKey);
    this.orreryRingMat.uniforms.uColorB.value.copy(this._curRim);

    this.orreryStarMatA.uniforms.uOpacity.value = wOrrery * 0.88;
    this.orreryStarMatA.uniforms.uColorA.value.copy(this._curKey);
    this.orreryStarMatA.uniforms.uColorB.value.copy(this._curAccent);

    this.orreryStarMatB.uniforms.uOpacity.value = wOrrery * 0.84;
    this.orreryStarMatB.uniforms.uColorA.value.copy(this._curRim);
    this.orreryStarMatB.uniforms.uColorB.value.copy(this._curKey);

    this.orreryShardMat.uniforms.uOpacity.value = wOrrery * 0.58;
    this.orreryShardMat.uniforms.uColorA.value.copy(this._curRim);
    this.orreryShardMat.uniforms.uColorB.value.copy(this._curAccent);

    for (let i = 0; i < this.orreryRings.length; i++) {
      const ring = this.orreryRings[i];
      const dir = i % 2 === 0 ? 1 : -1;
      ring.rotation.x += safeDt * (0.04 + i * 0.014) * dir;
      ring.rotation.y += safeDt * (0.055 - i * 0.008) * -dir;
    }

    this.orreryStarA.position.set(Math.cos(t * 0.28) * 0.85, Math.sin(t * 0.22) * 0.35, Math.sin(t * 0.28) * 0.85);
    this.orreryStarB.position.set(-Math.cos(t * 0.28) * 1.15, -Math.sin(t * 0.22) * 0.45, -Math.sin(t * 0.28) * 1.15);

    for (let i = 0; i < this.orreryShards.length; i++) {
      const sh = this.orreryShards[i];
      const ud = sh.userData;
      const ang = t * ud.orbitSpeed + ud.phase;
      const r = ud.orbitRadius;
      sh.position.set(
        Math.cos(ang) * r,
        Math.sin(ang) * r * Math.sin(ud.inclination),
        Math.sin(ang) * r * Math.cos(ud.inclination)
      );
      sh.rotation.y = -ang;
      sh.rotation.z = Math.sin(t * 0.3 + ud.phase) * 0.45;
    }

    this.orreryGroup.position.set(orreryX, orreryY, orreryZ);
    this.orreryGroup.scale.setScalar(0.75 + 0.28 * wOrrery);
  },
};
