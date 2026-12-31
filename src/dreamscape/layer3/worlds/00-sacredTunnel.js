import * as THREE from 'three';
import {
  ETHEREAL_POLY_VERTEX_SHADER,
  ETHEREAL_POLY_FRAGMENT_SHADER,
  ETHEREAL_LINE_VERTEX_SHADER,
  ETHEREAL_LINE_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 0,
  rootProp: "tunnelGroup",

  init() {
    this.tunnelGroup = new THREE.Group();
    this.tunnelPortals = [];
    this.tunnelArchetypes = [];

    const tetraEdges = new THREE.EdgesGeometry(new THREE.TetrahedronGeometry(3.25, 0));
    const octaEdges = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(3.35, 0));
    const dodecaEdges = new THREE.EdgesGeometry(new THREE.DodecahedronGeometry(3.4, 0));
    const icosaEdges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(3.45, 0));

    const portalDefs = [
      {
        id: 'monolith',
        ringCount: 8,
        span: 66,
        scaleMult: 1.14,
        baseSpeed: 1.05,
        velocityMode: 'steady',
        spinBase: 0.024,
        spinVar: 0.008,
        eccentricScale: 0.85,
        tiltScale: 0.72,
        canonRate: 0.068,
        canonPhase: 0.0,
        orbitPhase: 0.0,
        orbitRx: 3.1,
        orbitRy: 1.85,
        crossFarX: -1.6,
        crossFarY: 0.8,
        crossNearX: -0.4,
        crossNearY: -0.2,
        colorVoice: 'keyRim',
        archetypes: [
          { outer: new THREE.TorusGeometry(4.15, 0.028, 6, 3), inner: new THREE.TorusGeometry(3.35, 0.019, 6, 3), innerRot: Math.PI, filigree: tetraEdges },
          { outer: new THREE.TorusGeometry(4.25, 0.028, 6, 4), inner: new THREE.TorusGeometry(2.95, 0.019, 6, 4), innerRot: Math.PI / 4, filigree: octaEdges },
          { outer: new THREE.TorusGeometry(4.30, 0.026, 6, 3), inner: new THREE.TorusGeometry(2.85, 0.018, 6, 4), innerRot: Math.PI / 4, filigree: octaEdges },
        ],
      },
      {
        id: 'harmonic',
        ringCount: 8,
        span: 62,
        scaleMult: 0.84,
        baseSpeed: 1.62,
        velocityMode: 'accel',
        spinBase: 0.042,
        spinVar: 0.012,
        eccentricScale: 1.05,
        tiltScale: 1.0,
        canonRate: 0.093,
        canonPhase: (Math.PI * 2) / 3,
        orbitPhase: (Math.PI * 2) / 3,
        orbitRx: 4.1,
        orbitRy: 2.35,
        crossFarX: 3.4,
        crossFarY: -2.1,
        crossNearX: -1.8,
        crossNearY: 1.25,
        colorVoice: 'accentKey',
        archetypes: [
          { outer: new THREE.TorusGeometry(4.2, 0.026, 6, 5), inner: new THREE.TorusGeometry(2.85, 0.018, 6, 5), innerRot: Math.PI / 5, filigree: dodecaEdges },
          { outer: new THREE.TorusGeometry(4.25, 0.026, 6, 6), inner: new THREE.TorusGeometry(2.8, 0.018, 6, 6), innerRot: Math.PI / 6, filigree: icosaEdges },
          { outer: new THREE.TorusGeometry(4.2, 0.025, 6, 7), inner: new THREE.TorusGeometry(2.85, 0.017, 6, 7), innerRot: Math.PI / 7, filigree: dodecaEdges },
          { outer: new THREE.TorusGeometry(4.3, 0.025, 6, 8), inner: new THREE.TorusGeometry(2.95, 0.017, 6, 8), innerRot: Math.PI / 8, filigree: octaEdges },
        ],
      },
      {
        id: 'filigree',
        ringCount: 8,
        span: 58,
        scaleMult: 0.56,
        baseSpeed: 2.35,
        velocityMode: 'pulse',
        spinBase: 0.078,
        spinVar: 0.018,
        eccentricScale: 1.28,
        tiltScale: 1.35,
        canonRate: 0.123,
        canonPhase: (Math.PI * 4) / 3,
        orbitPhase: (Math.PI * 4) / 3,
        orbitRx: 4.5,
        orbitRy: 2.6,
        crossFarX: -3.6,
        crossFarY: -1.9,
        crossNearX: 2.35,
        crossNearY: 1.5,
        colorVoice: 'rimAccent',
        archetypes: [
          { outer: new THREE.TorusGeometry(4.3, 0.022, 6, 10), inner: new THREE.TorusKnotGeometry(2.55, 0.017, 64, 5, 2, 3), innerRot: 0, filigree: icosaEdges },
          { outer: new THREE.TorusGeometry(4.35, 0.021, 6, 12), inner: new THREE.TorusKnotGeometry(2.45, 0.015, 72, 5, 3, 5), innerRot: 0, filigree: dodecaEdges },
          { outer: new THREE.TorusGeometry(4.35, 0.019, 6, 20), inner: new THREE.TorusKnotGeometry(2.5, 0.015, 72, 5, 2, 5), innerRot: 0, filigree: icosaEdges },
        ],
      },
    ];

    for (let pIdx = 0; pIdx < portalDefs.length; pIdx++) {
      const def = portalDefs[pIdx];
      this.tunnelArchetypes.push(...def.archetypes);

      const outerMat = new THREE.ShaderMaterial({
        vertexShader: ETHEREAL_POLY_VERTEX_SHADER,
        fragmentShader: ETHEREAL_POLY_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColorA: { value: new THREE.Color('#93c5fd') },
          uColorB: { value: new THREE.Color('#38bdf8') },
          uOpacity: { value: 0.0 },
        },
      });

      const innerMat = new THREE.ShaderMaterial({
        vertexShader: ETHEREAL_POLY_VERTEX_SHADER,
        fragmentShader: ETHEREAL_POLY_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColorA: { value: new THREE.Color('#f0abfc') },
          uColorB: { value: new THREE.Color('#ffd39e') },
          uOpacity: { value: 0.0 },
        },
      });

      const lineMat = new THREE.ShaderMaterial({
        vertexShader: ETHEREAL_LINE_VERTEX_SHADER,
        fragmentShader: ETHEREAL_LINE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color('#e0f2fe') },
          uOpacity: { value: 0.0 },
        },
      });

      const rings = [];
      const initialFamily = Math.floor(Math.random() * def.archetypes.length);

      for (let i = 0; i < def.ringCount; i++) {
        const archIdx = (initialFamily + i) % def.archetypes.length;
        const arch = def.archetypes[archIdx];

        const ringGroup = new THREE.Group();
        const outer = new THREE.Mesh(arch.outer, outerMat);
        const inner = new THREE.Mesh(arch.inner, innerMat);
        inner.rotation.z = arch.innerRot;
        const lattice = new THREE.LineSegments(arch.filigree, lineMat);
        lattice.scale.set(0.95, 0.95, 0.14);

        ringGroup.add(outer, inner, lattice);
        const zPos = -i * (def.span / def.ringCount) + 6 - pIdx * 2.4;
        ringGroup.position.set(0, 0, zPos);
        ringGroup.rotation.z = i * 0.42 + pIdx * 1.1;
        ringGroup.userData = {
          index: i,
          outerMesh: outer,
          innerMesh: inner,
          latticeMesh: lattice,
          baseRot: i * 0.42 + pIdx * 1.1,
          spinDir: (i + pIdx) % 2 === 0 ? 1 : -1,
          spinSpeed: def.spinBase + (i % 4) * def.spinVar,
          eccentricRadius: (0.42 + (i % 3) * 0.34) * def.eccentricScale,
          eccentricPhase: i * 1.29 + pIdx * 2.1,
          tiltAmp: (0.07 + (i % 3) * 0.055) * def.tiltScale,
        };
        this.tunnelGroup.add(ringGroup);
        rings.push(ringGroup);
      }

      this.tunnelPortals.push({
        ...def,
        outerMat,
        innerMat,
        lineMat,
        rings,
      });
    }

    this.tunnelGroup.visible = false;
    this.scene.add(this.tunnelGroup);
    return this.tunnelGroup;
  },

  update({ dt: safeDt, t, weight: wTunnel, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(0);
    // Respect right-side TV HUD when visible, open full-frame symmetrically when HUD is hidden
    const hudBiasX = -0.85 * this.hudMaskFactor;
    const constellationAngle = t * 0.026;

    for (let pIdx = 0; pIdx < this.tunnelPortals.length; pIdx++) {
      const portal = this.tunnelPortals[pIdx];

      // 3-Voice Musical Canon: gentle out-of-phase brightness swells so one portal leads while two echo
      const canonWave = 0.5 + 0.5 * Math.sin(t * portal.canonRate + portal.canonPhase);
      const canonVoice = 0.38 + 0.62 * canonWave;

      // Distinct color harmony voice per portal drawn from active palette
      if (portal.colorVoice === 'keyRim') {
        portal.outerMat.uniforms.uColorA.value.copy(this._curKey);
        portal.outerMat.uniforms.uColorB.value.copy(this._curRim);
        portal.innerMat.uniforms.uColorA.value.copy(this._curRim);
        portal.innerMat.uniforms.uColorB.value.copy(this._curKey);
        portal.lineMat.uniforms.uColor.value.copy(this._curKey);
      } else if (portal.colorVoice === 'accentKey') {
        portal.outerMat.uniforms.uColorA.value.copy(this._curAccent);
        portal.outerMat.uniforms.uColorB.value.copy(this._curKey);
        portal.innerMat.uniforms.uColorA.value.copy(this._curKey);
        portal.innerMat.uniforms.uColorB.value.copy(this._curAccent);
        portal.lineMat.uniforms.uColor.value.copy(this._curAccent);
      } else {
        portal.outerMat.uniforms.uColorA.value.copy(this._curRim);
        portal.outerMat.uniforms.uColorB.value.copy(this._curAccent);
        portal.innerMat.uniforms.uColorA.value.copy(this._curAccent);
        portal.innerMat.uniforms.uColorB.value.copy(this._curRim);
        portal.lineMat.uniforms.uColor.value.copy(this._curRim);
      }

      portal.outerMat.uniforms.uOpacity.value = wTunnel * 0.25 * canonVoice;
      portal.innerMat.uniforms.uOpacity.value = wTunnel * 0.19 * canonVoice;
      portal.lineMat.uniforms.uOpacity.value = wTunnel * 0.12 * canonVoice;

      // Slowly revolving triangular constellation + crossed-angle depth streams
      const orbAng = constellationAngle + portal.orbitPhase;
      const orbOffX = Math.cos(orbAng) * portal.orbitRx;
      const orbOffY = Math.sin(orbAng) * portal.orbitRy;

      const farCenterX = anch.x * 0.65 + hudBiasX + orbOffX + portal.crossFarX + Math.sin(t * 0.031 + pIdx * 1.7) * 1.1;
      const farCenterY = anch.y * 0.60 + orbOffY + portal.crossFarY + Math.cos(t * 0.027 + pIdx * 2.1) * 0.85;
      const nearCenterX = anch.x * 0.45 + hudBiasX + orbOffX * 0.52 + portal.crossNearX + Math.sin(t * 0.024 + pIdx * 2.4) * 0.9;
      const nearCenterY = anch.y * 0.45 + orbOffY * 0.52 + portal.crossNearY + Math.cos(t * 0.021 + pIdx * 1.5) * 0.7;

      const archCount = portal.archetypes.length;
      const rollingFamily = Math.floor(t * (0.028 + pIdx * 0.011)) % archCount;
      const pulseMult = portal.velocityMode === 'pulse'
        ? 0.72 + 0.56 * (0.5 + 0.5 * Math.sin(t * 0.48 + pIdx * 1.9))
        : 1.0;

      for (let i = 0; i < portal.rings.length; i++) {
        const ring = portal.rings[i];
        const ud = ring.userData;

        const zFactorPre = THREE.MathUtils.clamp((ring.position.z + (portal.span - 10.5)) / portal.span, 0, 1);
        const accelMult = portal.velocityMode === 'accel'
          ? 0.74 + 0.68 * zFactorPre * zFactorPre
          : 1.0;

        ring.position.z += safeDt * portal.baseSpeed * accelMult * pulseMult;

        if (ring.position.z > 10.5) {
          ring.position.z -= portal.span;
          const nextArchIdx = (rollingFamily + (i % archCount)) % archCount;
          const arch = portal.archetypes[nextArchIdx];
          ud.outerMesh.geometry = arch.outer;
          ud.innerMesh.geometry = arch.inner;
          ud.innerMesh.rotation.z = arch.innerRot;
          ud.latticeMesh.geometry = arch.filigree;
          ud.eccentricPhase += 0.79;
        }

        const zFactor = THREE.MathUtils.clamp((ring.position.z + (portal.span - 10.5)) / portal.span, 0, 1);
        const curveT = THREE.MathUtils.smoothstep(zFactor, 0.0, 1.0);

        const spineX = THREE.MathUtils.lerp(farCenterX, nearCenterX, curveT) +
          Math.sin(ring.position.z * (0.055 + pIdx * 0.016) + t * (0.085 + pIdx * 0.022) + pIdx * 2.0) * (1.15 - pIdx * 0.14);
        const spineY = THREE.MathUtils.lerp(farCenterY, nearCenterY, curveT) +
          Math.cos(ring.position.z * (0.050 + pIdx * 0.014) + t * (0.075 + pIdx * 0.020) + pIdx * 1.4) * (0.90 - pIdx * 0.10);

        const orbX = Math.cos(t * (0.048 + pIdx * 0.015) + ud.eccentricPhase) * ud.eccentricRadius;
        const orbY = Math.sin(t * (0.042 + pIdx * 0.014) + ud.eccentricPhase) * ud.eccentricRadius * 0.75;

        ring.position.x = spineX + orbX;
        ring.position.y = spineY + orbY;

        ring.rotation.z = ud.baseRot + t * ud.spinSpeed * ud.spinDir;
        ring.rotation.x = Math.sin(t * (0.065 + pIdx * 0.022) + ud.eccentricPhase) * ud.tiltAmp;
        ring.rotation.y = Math.cos(t * (0.058 + pIdx * 0.020) + ud.eccentricPhase) * ud.tiltAmp;

        // Smooth bloom in from deep space & dissolve gently near camera
        const spawnEnv = THREE.MathUtils.smoothstep(zFactor, 0.0, 0.14);
        const exitEnv = 1.0 - THREE.MathUtils.smoothstep(zFactor, 0.90, 1.0);
        const breathScale = (0.72 + 0.44 * Math.sin(zFactor * Math.PI)) * portal.scaleMult * (0.28 + 0.72 * spawnEnv * exitEnv);
        ring.scale.setScalar(breathScale);
      }
    }
  },
};
