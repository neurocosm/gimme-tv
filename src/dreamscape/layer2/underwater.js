import * as THREE from 'three';
import {
  BUBBLE_VERTEX_SHADER,
  BUBBLE_FRAGMENT_SHADER,
  FLOW_RIBBON_VERTEX_SHADER,
  FLOW_RIBBON_FRAGMENT_SHADER,
} from '../shaders.js';

export default {
  key: "underwater",
  threshold: 0.015,
  rootProp: "underwaterGroup",

  init() {
    this.underwaterGroup = new THREE.Group();

    const bubbleCount = 145;
    const bubbleGeo = new THREE.SphereGeometry(0.28, 14, 10);
    this.bubbleMat = new THREE.ShaderMaterial({
      vertexShader: BUBBLE_VERTEX_SHADER,
      fragmentShader: BUBBLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color('#67e8f9') },
        uColorB: { value: new THREE.Color('#c4b5fd') },
        uOpacity: { value: 0.0 },
      },
    });
    this.bubbleMesh = new THREE.InstancedMesh(bubbleGeo, this.bubbleMat, bubbleCount);
    this.bubbleMesh.frustumCulled = false;

    this.bubbleVents = [];
    for (let v = 0; v < 8; v++) {
      this.bubbleVents.push({
        baseX: -12 + v * 3.2 + (Math.random() - 0.5) * 1.4,
        z: -3 - Math.random() * 14,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.bubbleData = [];
    for (let i = 0; i < bubbleCount; i++) {
      const ventIdx = i % this.bubbleVents.length;
      const tier = Math.random();
      const radiusScale = tier < 0.58
        ? 0.18 + Math.random() * 0.24
        : (tier < 0.88 ? 0.45 + Math.random() * 0.42 : 0.95 + Math.random() * 0.72);

      this.bubbleData.push({
        ventIdx,
        offsetX: (Math.random() - 0.5) * 3.4,
        y: -11 + Math.random() * 22,
        offsetZ: (Math.random() - 0.5) * 3.0,
        scale: radiusScale,
        riseSpeed: (0.42 + Math.random() * 0.58) * (0.7 + 0.5 / Math.max(radiusScale, 0.35)),
        wobbleFreq: 0.7 + Math.random() * 1.1,
        wobbleAmp: 0.28 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        isHero: tier >= 0.88,
      });
    }
    this.underwaterGroup.add(this.bubbleMesh);

    this.abyssRibbons = [];
    const ribbonGeo = new THREE.PlaneGeometry(1.4, 15.5, 4, 20);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: FLOW_RIBBON_VERTEX_SHADER,
        fragmentShader: FLOW_RIBBON_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: i * 1.37 },
          uSwayAmp: { value: 0.65 },
          uSpeed: { value: 0.17 },
          uAnchorTop: { value: 0.0 },
          uVeinsFreq: { value: 16.0 },
          uColorA: { value: new THREE.Color('#2dd4bf') },
          uColorB: { value: new THREE.Color('#38bdf8') },
          uOpacity: { value: 0.0 },
        },
      });
      const ribbon = new THREE.Mesh(ribbonGeo, mat);
      ribbon.position.set(
        -10.5 + i * 3.6 + (Math.random() - 0.5) * 1.4,
        -1.5 + (i % 2) * 1.4,
        -11.5 - (i % 3) * 3.5
      );
      ribbon.rotation.y = (Math.random() - 0.5) * 0.7;
      this.underwaterGroup.add(ribbon);
      this.abyssRibbons.push({ mesh: ribbon, mat });
    }

    this.underwaterGroup.visible = false;
    this.scene.add(this.underwaterGroup);
    return this.underwaterGroup;
  },

  update({ dt: safeDt, t, weight: wUnderwater, stageScaleX, smoothAtmos }) {
    this.bubbleMat.uniforms.uOpacity.value = wUnderwater * 0.72;
    this.bubbleMat.uniforms.uColorA.value.copy(this._curRim);
    this.bubbleMat.uniforms.uColorB.value.copy(this._curKey);

    for (let i = 0; i < this.bubbleData.length; i++) {
      const b = this.bubbleData[i];
      const vent = this.bubbleVents[b.ventIdx];
      b.y += safeDt * b.riseSpeed;
      if (b.y > 11.5) {
        b.y = -11.5 - Math.random() * 2.5;
        b.offsetX = (Math.random() - 0.5) * 3.8;
        b.phase = Math.random() * Math.PI * 2;
      }
      const ventDrift = Math.sin(t * 0.08 + vent.phase) * 1.4;
      const swayX = Math.sin(t * b.wobbleFreq + b.phase + b.y * 0.35) * b.wobbleAmp;
      const swayZ = Math.cos(t * b.wobbleFreq * 0.8 + b.phase) * b.wobbleAmp * 0.5;
      const squish = b.isHero ? Math.sin(t * 2.2 + b.phase) * 0.14 : Math.sin(t * 1.5 + b.phase) * 0.05;

      this._dummy.position.set(vent.baseX + ventDrift + b.offsetX + swayX, b.y, vent.z + b.offsetZ + swayZ);
      this._dummy.rotation.set(0, 0, swayX * 0.25);
      this._dummy.scale.set(
        b.scale * (1.0 + squish),
        b.scale * (1.0 - squish * 0.85),
        b.scale * (1.0 + squish * 0.5)
      );
      this._dummy.updateMatrix();
      this.bubbleMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.bubbleMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.abyssRibbons.length; i++) {
      const r = this.abyssRibbons[i];
      r.mat.uniforms.uTime.value = t;
      r.mat.uniforms.uOpacity.value = wUnderwater * 0.16;
      r.mat.uniforms.uColorA.value.copy(this._curAccent);
      r.mat.uniforms.uColorB.value.copy(this._curRim);
    }
  },
};
