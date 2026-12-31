import * as THREE from 'three';

export default {
  key: "soapBubbles",
  threshold: 0.012,
  rootProp: "soapBubblesGroup",

  init() {
    this.soapBubblesGroup = new THREE.Group();
    const count = 44;

    const sphereGeo = new THREE.SphereGeometry(1.0, 28, 22);
    const aPhase = new Float32Array(count);
    const aTint = new Float32Array(count);
    this.soapBubblesData = [];

    for (let i = 0; i < count; i++) {
      aPhase[i] = Math.random() * Math.PI * 2;
      aTint[i] = Math.random();
      this.soapBubblesData.push({
        x: (Math.random() - 0.5) * 32.0,
        y: (Math.random() - 0.5) * 20.0,
        z: -15.0 + Math.random() * 11.5,
        radius: 0.30 + Math.random() * 0.78,
        vy: 0.42 + Math.random() * 0.62,
        driftFreq: 0.32 + Math.random() * 0.48,
        driftAmp: 0.55 + Math.random() * 1.15,
        phase: aPhase[i],
        popY: 3.5 + Math.random() * 7.2, // Natural upper-sky pop height
        canPop: Math.random() < 0.48,
        respawnWait: 0,
      });
    }
    sphereGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(aPhase, 1));
    sphereGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(aTint, 1));

    this.soapBubblesMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColorKey: { value: new THREE.Color('#7dd3fc') },
        uColorRim: { value: new THREE.Color('#f472b6') },
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aTint;
        uniform float uTime;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        varying float vPhase;
        varying float vTint;

        void main() {
          vec3 pos = position;
          // Gentle volume-preserving liquid soap film wobble
          float w1 = sin(uTime * 2.15 + aPhase + pos.y * 2.6) * 0.046;
          float w2 = cos(uTime * 1.65 + aPhase * 1.7 + pos.x * 2.4) * 0.038;
          pos.x *= 1.0 + w1;
          pos.y *= 1.0 - w1 * 0.62 + w2;
          pos.z *= 1.0 - w2 * 0.58;

          vec3 nrm = normalize(normal);
          #ifdef USE_INSTANCING
            vec4 worldPos = modelMatrix * instanceMatrix * vec4(pos, 1.0);
            vec4 mvPos = viewMatrix * worldPos;
            vNormalView = normalize(mat3(viewMatrix) * mat3(modelMatrix) * mat3(instanceMatrix) * nrm);
          #else
            vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
            vNormalView = normalize(normalMatrix * nrm);
          #endif

          vViewPos = mvPos.xyz;
          vLocalPos = pos;
          vPhase = aPhase;
          vTint = aTint;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColorKey;
        uniform vec3 uColorRim;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;
        varying float vPhase;
        varying float vTint;

        void main() {
          vec3 N = normalize(vNormalView);
          vec3 V = normalize(-vViewPos);
          float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
          float fresnel = pow(1.0 - ndv, 2.25);

          // Swirling thin-film rainbow interference
          float film = ndv * 5.8
            + sin(vLocalPos.y * 3.8 + uTime * 0.72 + vPhase) * 1.15
            + cos(vLocalPos.x * 3.2 - uTime * 0.56 + vPhase * 1.3) * 0.78
            + vTint * 6.2831853;
          vec3 rainbow = 0.54 + 0.46 * cos(film + vec3(0.0, 2.094, 4.188));
          vec3 paletteWash = mix(uColorRim, uColorKey, 0.5 + 0.5 * sin(vLocalPos.y * 2.0 + vPhase));
          vec3 soapCol = mix(rainbow, paletteWash, 0.24);

          // Twin curved glossy sky-window specular highlights
          vec3 L1 = normalize(vec3(-0.52, 0.72, 0.65));
          vec3 H1 = normalize(L1 + V);
          float spec1 = pow(max(dot(N, H1), 0.0), 54.0);
          float softGlint = pow(max(dot(N, H1), 0.0), 10.0) * 0.22;

          vec3 L2 = normalize(vec3(0.56, -0.46, 0.58));
          vec3 H2 = normalize(L2 + V);
          float spec2 = pow(max(dot(N, H2), 0.0), 32.0) * 0.55;

          vec3 col = soapCol * (0.35 + fresnel * 1.05) + vec3(1.0, 0.99, 1.0) * (spec1 * 1.25 + softGlint + spec2);
          float alpha = uOpacity * clamp(0.032 + fresnel * 0.62 + spec1 * 0.78 + spec2 * 0.36 + softGlint * 0.22, 0.0, 0.88);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    this.soapBubblesMesh = new THREE.InstancedMesh(sphereGeo, this.soapBubblesMat, count);
    this.soapBubblesMesh.frustumCulled = false;
    this.soapBubblesGroup.add(this.soapBubblesMesh);

    // Lightweight pop sparkle-mist ring pool (8 concurrent bursts x 14 mist droplets)
    const burstSlots = 8;
    const dropletsPerBurst = 14;
    const popPts = burstSlots * dropletsPerBurst;
    const popPos = new Float32Array(popPts * 3);
    const popAlpha = new Float32Array(popPts);
    const popGeo = new THREE.BufferGeometry();
    popGeo.setAttribute('position', new THREE.BufferAttribute(popPos, 3));
    popGeo.setAttribute('aAlpha', new THREE.BufferAttribute(popAlpha, 1));

    this.soapPopMat = new THREE.ShaderMaterial({
      uniforms: {
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uColor: { value: new THREE.Color('#e0f2fe') },
      },
      vertexShader: `
        attribute float aAlpha;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          vAlpha = aAlpha;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          float dist = max(2.5, -mvPos.z);
          gl_PointSize = clamp((105.0 / dist) * uPixelRatio * (0.45 + 0.75 * aAlpha), 1.5, 22.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float r2 = dot(uv, uv);
          if (r2 > 0.25) discard;
          float g = exp(-r2 * 24.0);
          gl_FragColor = vec4(mix(uColor, vec3(1.0), g * 0.65), g * vAlpha * uOpacity * 0.85);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.soapPopPoints = new THREE.Points(popGeo, this.soapPopMat);
    this.soapPopPoints.frustumCulled = false;
    this.soapBubblesGroup.add(this.soapPopPoints);

    this.soapPopState = {
      slots: Array.from({ length: burstSlots }, () => ({
        active: false, age: 0, dur: 0.65, x: 0, y: 0, z: -8, radius: 0.5, rot: 0,
      })),
      dropletsPerBurst,
      geo: popGeo,
      pos: popPos,
      alpha: popAlpha,
      nextSlot: 0,
    };

    this.soapBubblesGroup.visible = false;
    this.scene.add(this.soapBubblesGroup);
    return this.soapBubblesGroup;
  },

  update({ dt: safeDt, t, weight: wSoapBubbles, stageScaleX, smoothAtmos }) {
    const sbU = this.soapBubblesMat.uniforms;
    sbU.uTime.value = t;
    sbU.uOpacity.value = wSoapBubbles * 0.92;
    sbU.uColorKey.value.copy(this._curKey);
    sbU.uColorRim.value.copy(this._curRim);

    const sp = this.soapPopState;
    this.soapPopMat.uniforms.uOpacity.value = wSoapBubbles;
    this.soapPopMat.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();
    this.soapPopMat.uniforms.uColor.value.copy(this._curRim).lerp(this._whiteColor, 0.45);

    const boundX = 16.5 * stageScaleX;
    for (let i = 0; i < this.soapBubblesData.length; i++) {
      const b = this.soapBubblesData[i];
      if (b.respawnWait > 0) {
        b.respawnWait -= safeDt;
        this._dummy.position.set(0, -99, -99);
        this._dummy.scale.setScalar(0.0001);
        this._dummy.updateMatrix();
        this.soapBubblesMesh.setMatrixAt(i, this._dummy.matrix);
        if (b.respawnWait <= 0) {
          b.y = -11.2 - Math.random() * 2.0;
          b.x = (Math.random() - 0.5) * boundX * 1.9;
          b.popY = 3.2 + Math.random() * 7.0;
          b.canPop = Math.random() < 0.52;
        }
        continue;
      }
      b.y += b.vy * safeDt;
      const wx = b.x + Math.sin(t * b.driftFreq + b.phase) * b.driftAmp;
      if (b.canPop && b.y >= b.popY) {
        // Trigger delicate sparkling pop mist ring!
        const slot = sp.slots[sp.nextSlot];
        sp.nextSlot = (sp.nextSlot + 1) % sp.slots.length;
        slot.active = true;
        slot.age = 0;
        slot.x = wx;
        slot.y = b.y;
        slot.z = b.z;
        slot.radius = b.radius;
        slot.rot = Math.random() * Math.PI * 2;
        b.respawnWait = 0.9 + Math.random() * 1.4;
        this._dummy.position.set(0, -99, -99);
        this._dummy.scale.setScalar(0.0001);
        this._dummy.updateMatrix();
        this.soapBubblesMesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      if (b.y > 11.4) {
        b.y = -11.4;
        b.x = (Math.random() - 0.5) * boundX * 1.9;
        b.canPop = Math.random() < 0.52;
      }
      this._dummy.position.set(wx, b.y, b.z);
      this._dummy.rotation.set(0, t * 0.14 + b.phase, 0);
      this._dummy.scale.setScalar(b.radius);
      this._dummy.updateMatrix();
      this.soapBubblesMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.soapBubblesMesh.instanceMatrix.needsUpdate = true;

    // Advance pop mist rings
    for (let s = 0; s < sp.slots.length; s++) {
      const slot = sp.slots[s];
      const base = s * sp.dropletsPerBurst;
      if (!slot.active) {
        for (let d = 0; d < sp.dropletsPerBurst; d++) sp.alpha[base + d] = 0;
        continue;
      }
      slot.age += safeDt;
      const pNorm = slot.age / slot.dur;
      if (pNorm >= 1.0) {
        slot.active = false;
        for (let d = 0; d < sp.dropletsPerBurst; d++) sp.alpha[base + d] = 0;
        continue;
      }
      const ringR = slot.radius * (0.95 + Math.pow(pNorm, 0.55) * 1.15);
      const fade = Math.pow(1.0 - pNorm, 1.4);
      for (let d = 0; d < sp.dropletsPerBurst; d++) {
        const ang = slot.rot + (d / sp.dropletsPerBurst) * Math.PI * 2;
        const idx = base + d;
        sp.pos[idx * 3] = slot.x + Math.cos(ang) * ringR;
        sp.pos[idx * 3 + 1] = slot.y + Math.sin(ang) * ringR - pNorm * pNorm * 0.25;
        sp.pos[idx * 3 + 2] = slot.z;
        sp.alpha[idx] = fade * (0.65 + 0.35 * Math.sin(d * 2.1));
      }
    }
    sp.geo.attributes.position.needsUpdate = true;
    sp.geo.attributes.aAlpha.needsUpdate = true;
  },
};
