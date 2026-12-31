import * as THREE from 'three';

export default {
  key: "fireflies",
  threshold: 0.012,
  rootProp: "firefliesGroup",

  init() {
    this.firefliesGroup = new THREE.Group();
    const fireflyCount = 88;
    const trailNodes = 5; // 1 core + 4 softly fading lagging afterglow motes
    const totalPts = fireflyCount * trailNodes;

    const positions = new Float32Array(totalPts * 3);
    const aAnchor = new Float32Array(totalPts * 3);
    const aOrbit = new Float32Array(totalPts * 3);
    const aFreq = new Float32Array(totalPts * 4);
    const aMeta = new Float32Array(totalPts * 3);

    for (let i = 0; i < fireflyCount; i++) {
      // Richer density in lower & mid meadow, with gentle strays drifting upward
      const biasY = Math.pow(Math.random(), 1.35);
      const ax = (Math.random() - 0.5) * 32.0;
      const ay = THREE.MathUtils.lerp(-8.2, 6.8, biasY);
      const az = -15.2 + Math.random() * 11.2;

      const ox = 0.85 + Math.random() * 2.15;
      const oy = 0.55 + Math.random() * 1.55;
      const oz = 0.45 + Math.random() * 1.20;

      const fx = 0.14 + Math.random() * 0.24;
      const fy = 0.18 + Math.random() * 0.30;
      const pulseFreq = 0.11 + Math.random() * 0.15; // Slow organic 4.5–9s breath cycle
      const pulsePhase = Math.random();
      const baseSize = 0.62 + Math.random() * 0.72;
      const colorMix = Math.random();

      for (let tIdx = 0; tIdx < trailNodes; tIdx++) {
        const idx = i * trailNodes + tIdx;
        positions[idx * 3] = ax;
        positions[idx * 3 + 1] = ay;
        positions[idx * 3 + 2] = az;

        aAnchor[idx * 3] = ax;
        aAnchor[idx * 3 + 1] = ay;
        aAnchor[idx * 3 + 2] = az;

        aOrbit[idx * 3] = ox;
        aOrbit[idx * 3 + 1] = oy;
        aOrbit[idx * 3 + 2] = oz;

        aFreq[idx * 4] = fx;
        aFreq[idx * 4 + 1] = fy;
        aFreq[idx * 4 + 2] = pulseFreq;
        aFreq[idx * 4 + 3] = pulsePhase;

        aMeta[idx * 3] = baseSize;
        aMeta[idx * 3 + 1] = tIdx;
        aMeta[idx * 3 + 2] = colorMix;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aAnchor', new THREE.BufferAttribute(aAnchor, 3));
    geo.setAttribute('aOrbit', new THREE.BufferAttribute(aOrbit, 3));
    geo.setAttribute('aFreq', new THREE.BufferAttribute(aFreq, 4));
    geo.setAttribute('aMeta', new THREE.BufferAttribute(aMeta, 3));

    this.firefliesMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uStageScaleX: { value: 1.0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uColorKey: { value: new THREE.Color('#fde047') },
        uColorAccent: { value: new THREE.Color('#a3e635') },
      },
      vertexShader: `
        attribute vec3 aAnchor;
        attribute vec3 aOrbit;
        attribute vec4 aFreq;
        attribute vec3 aMeta;
        uniform float uTime;
        uniform float uStageScaleX;
        uniform float uPixelRatio;
        varying float vGlow;
        varying float vTrail;
        varying float vColorMix;

        void main() {
          float trailIdx = aMeta.y;
          float tLag = uTime - trailIdx * 0.088;
          float p0 = aFreq.w * 6.2831853;

          vec3 p = aAnchor;
          p.x += sin(tLag * aFreq.x + p0) * aOrbit.x + cos(tLag * aFreq.x * 0.53 + p0 * 1.4) * (aOrbit.x * 0.45);
          p.y += sin(tLag * aFreq.y * 1.45 + p0 * 1.2) * aOrbit.y + cos(tLag * aFreq.y * 0.62 + p0) * (aOrbit.y * 0.42);
          p.z += cos(tLag * (aFreq.x * 0.82) + p0 * 0.7) * aOrbit.z;
          p.x *= uStageScaleX;

          // Organic asymmetric firefly flash: quick warm swell, soft lingering glow, restful dark glide
          float cyc = fract(tLag * aFreq.z + aFreq.w);
          float flash = smoothstep(0.0, 0.11, cyc) * (1.0 - smoothstep(0.18, 0.58, cyc));
          float heartbeat = 0.055 + 0.945 * pow(flash, 1.35);

          float trailFrac = trailIdx / 4.0;
          float trailFade = trailIdx < 0.5 ? 1.0 : (0.40 * pow(1.0 - trailFrac, 1.75));
          vGlow = heartbeat * trailFade;
          vTrail = trailFrac;
          vColorMix = aMeta.z;

          vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
          float dist = max(2.5, -mvPosition.z);
          float sizeScale = mix(0.68, 1.22, heartbeat) * mix(1.0, 0.42, trailFrac);
          gl_PointSize = clamp(aMeta.x * sizeScale * (265.0 / dist) * uPixelRatio, 2.0, 86.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform vec3 uColorKey;
        uniform vec3 uColorAccent;
        varying float vGlow;
        varying float vTrail;
        varying float vColorMix;

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float r2 = dot(uv, uv);
          if (r2 > 0.25) discard;

          float core = exp(-r2 * 44.0);
          float aura = exp(-r2 * 10.5);
          // Warm firefly chartreuse-gold & amber harmonized gently with active palette
          vec3 fireflyGold = vec3(1.0, 0.90, 0.36);
          vec3 fireflyLime = vec3(0.76, 1.0, 0.38);
          vec3 baseTone = mix(fireflyGold, fireflyLime, vColorMix);
          vec3 col = mix(baseTone, mix(uColorKey, uColorAccent, vColorMix), 0.28);
          vec3 finalCol = mix(col, vec3(1.0, 0.99, 0.92), core * (1.0 - vTrail * 0.7));

          float alpha = (core * 0.95 + aura * 0.62) * vGlow * uOpacity;
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(finalCol, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.firefliesPoints = new THREE.Points(geo, this.firefliesMat);
    this.firefliesPoints.frustumCulled = false;
    this.firefliesGroup.add(this.firefliesPoints);
    this.firefliesGroup.visible = false;
    this.scene.add(this.firefliesGroup);
    return this.firefliesGroup;
  },

  update({ dt: safeDt, t, weight: wFireflies, stageScaleX, smoothAtmos }) {
    const ffU = this.firefliesMat.uniforms;
    ffU.uTime.value = t;
    ffU.uOpacity.value = wFireflies * 0.94;
    ffU.uStageScaleX.value = stageScaleX;
    ffU.uPixelRatio.value = this.renderer.getPixelRatio();
    ffU.uColorKey.value.copy(this._curKey);
    ffU.uColorAccent.value.copy(this._curAccent);
  },
};
