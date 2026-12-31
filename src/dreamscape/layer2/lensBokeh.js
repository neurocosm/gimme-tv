import * as THREE from 'three';

export default {
  key: "lensBokeh",
  threshold: 0.012,
  rootProp: "lensBokehGroup",

  init() {
    this.lensBokehGroup = new THREE.Group();
    const count = 54;

    const quadGeo = new THREE.PlaneGeometry(1.0, 1.0);
    const aSeed = new Float32Array(count);
    const aShapeMix = new Float32Array(count);
    const aColorRole = new Float32Array(count);
    this.lensBokehData = [];

    for (let i = 0; i < count; i++) {
      const seed = Math.random();
      aSeed[i] = seed;
      aShapeMix[i] = Math.random() < 0.45 ? (0.45 + Math.random() * 0.55) : 0.0; // Mix of pure circular & soft 6-blade aperture
      aColorRole[i] = Math.random();

      // Depth-stratified cinema bokeh: far huge creamy orbs + mid glowing orbs
      const z = -17.0 + Math.random() * 11.2;
      const depthNorm = (z + 17.0) / 11.2; // 0 = far, 1 = nearer
      const size = THREE.MathUtils.lerp(4.4, 1.55, depthNorm) * (0.72 + Math.random() * 0.58);

      this.lensBokehData.push({
        x: (Math.random() - 0.5) * 38.0,
        y: (Math.random() - 0.5) * 22.0,
        z,
        size,
        vx: (Math.random() - 0.5) * 0.28 + 0.08,
        vy: 0.08 + Math.random() * 0.22,
        phase: seed * Math.PI * 2,
        swayFreq: 0.14 + Math.random() * 0.22,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.08,
      });
    }
    quadGeo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(aSeed, 1));
    quadGeo.setAttribute('aShapeMix', new THREE.InstancedBufferAttribute(aShapeMix, 1));
    quadGeo.setAttribute('aColorRole', new THREE.InstancedBufferAttribute(aColorRole, 1));

    this.lensBokehMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColorKey: { value: new THREE.Color('#fde68a') },
        uColorRim: { value: new THREE.Color('#7dd3fc') },
        uColorAccent: { value: new THREE.Color('#f472b6') },
      },
      vertexShader: `
        attribute float aSeed;
        attribute float aShapeMix;
        attribute float aColorRole;
        varying vec2 vUv;
        varying float vSeed;
        varying float vShapeMix;
        varying float vColorRole;

        void main() {
          vUv = uv;
          vSeed = aSeed;
          vShapeMix = aShapeMix;
          vColorRole = aColorRole;
          #ifdef USE_INSTANCING
            gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          #else
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          #endif
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColorKey;
        uniform vec3 uColorRim;
        uniform vec3 uColorAccent;
        varying vec2 vUv;
        varying float vSeed;
        varying float vShapeMix;
        varying float vColorRole;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float rCirc = length(p);
          vec2 q = abs(p);
          float rHex = max(q.x * 0.8660254 + q.y * 0.5, q.y) * 1.06;
          float r = mix(rCirc, rHex, vShapeMix * 0.62);
          if (r > 1.08) discard;

          // Authentic vintage cinema optical bokeh: creamy soft disc + spherical-aberration bright rim + soft outer veil
          float disc = 1.0 - smoothstep(0.68, 0.96, r);
          float rimRing = exp(-pow((r - 0.78) * 6.8, 2.0)) * 0.44;
          float outerVeil = exp(-r * r * 3.1) * 0.24;
          float breath = 0.62 + 0.38 * sin(uTime * (0.32 + vSeed * 0.34) + vSeed * 6.2831853);

          // Rich palette-harmonized bokeh tint with subtle warm/cool chromatic rim shift
          vec3 colA = mix(uColorKey, uColorRim, smoothstep(0.0, 0.65, vColorRole));
          vec3 baseCol = mix(colA, uColorAccent, smoothstep(0.55, 1.0, vColorRole));
          vec3 pearlCol = mix(baseCol, vec3(1.0, 0.97, 0.93), 0.26);
          vec3 rimCol = mix(uColorRim, uColorKey, fract(vSeed * 3.7));
          vec3 finalCol = mix(pearlCol, rimCol, rimRing * 0.65);

          float intensity = (disc * 0.34 + rimRing + outerVeil) * breath;
          float alpha = intensity * uOpacity * 0.25;
          if (alpha < 0.003) discard;
          gl_FragColor = vec4(finalCol, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.lensBokehMesh = new THREE.InstancedMesh(quadGeo, this.lensBokehMat, count);
    this.lensBokehMesh.frustumCulled = false;
    this.lensBokehGroup.add(this.lensBokehMesh);
    this.lensBokehGroup.visible = false;
    this.scene.add(this.lensBokehGroup);
    return this.lensBokehGroup;
  },

  update({ dt: safeDt, t, weight: wLensBokeh, stageScaleX, smoothAtmos }) {
    const lbU = this.lensBokehMat.uniforms;
    lbU.uTime.value = t;
    lbU.uOpacity.value = wLensBokeh;
    lbU.uColorKey.value.copy(this._curKey);
    lbU.uColorRim.value.copy(this._curRim);
    lbU.uColorAccent.value.copy(this._curAccent);

    const boundX = 20.5 * stageScaleX;
    for (let i = 0; i < this.lensBokehData.length; i++) {
      const bk = this.lensBokehData[i];
      bk.x += bk.vx * safeDt;
      bk.y += bk.vy * safeDt;
      bk.rot += bk.vrot * safeDt;
      if (bk.y > 12.2) {
        bk.y = -12.2;
        bk.x = (Math.random() - 0.5) * boundX * 1.9;
      }
      if (bk.x > boundX) bk.x = -boundX;
      if (bk.x < -boundX) bk.x = boundX;
      const bx = bk.x + Math.sin(t * bk.swayFreq + bk.phase) * 0.75;
      this._dummy.position.set(bx, bk.y, bk.z);
      this._dummy.rotation.set(0, 0, bk.rot);
      this._dummy.scale.setScalar(bk.size);
      this._dummy.updateMatrix();
      this.lensBokehMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.lensBokehMesh.instanceMatrix.needsUpdate = true;
  },
};
