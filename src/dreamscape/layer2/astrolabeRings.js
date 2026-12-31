import * as THREE from 'three';

export default {
  key: "astrolabeRings",
  threshold: 0.012,
  rootProp: "astrolabeRingsGroup",

  init() {
    this.astrolabeRingsGroup = new THREE.Group();
    this.astrolabeRingsGroup.position.set(0, 0, -15.2);

    const planeGeo = new THREE.PlaneGeometry(48.0, 28.0);
    this.astrolabeRingsMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uPlaneAspect: { value: 48.0 / 28.0 },
        uColorRim: { value: new THREE.Color('#38bdf8') },
        uColorKey: { value: new THREE.Color('#fde68a') },
        uColorAccent: { value: new THREE.Color('#a78bfa') },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform float uPlaneAspect;
        uniform vec3 uColorRim;
        uniform vec3 uColorKey;
        uniform vec3 uColorAccent;
        varying vec2 vUv;

        const float PI = 3.14159265359;
        const float TAU = 6.28318530718;

        float ringLine(float d, float r, float w) {
          return 1.0 - smoothstep(w * 0.45, w, abs(d - r));
        }

        // Graduated radial compass ticks around radius r
        float tickRing(float d, float ang, float r, float count, float len, float w) {
          float cell = fract((ang / TAU) * count + 0.5) - 0.5;
          float arcDist = abs(cell) * (TAU * r / count);
          float inBand = step(r - len * 0.5, d) * step(d, r + len * 0.5);
          float tick = (1.0 - smoothstep(w * 0.45, w, arcDist)) * inBand;
          return tick;
        }

        void main() {
          // Aspect-invariant coordinates: y in [-1, 1], x in [-uPlaneAspect, +uPlaneAspect]
          vec2 p = (vUv - 0.5) * vec2(uPlaneAspect, 1.0) * 2.0;

          // Primary celestial astrolabe framed gently left-of-center away from top-right HUD
          vec2 c1 = vec2(-0.16 * min(uPlaneAspect, 1.75), -0.02);
          vec2 dp = p - c1;
          float r = length(dp);
          float ang = atan(dp.y, dp.x);

          float px = 0.0042;
          float brassInk = 0.0;
          float cyanInk = 0.0;

          // 1. Concentric graduated astrolabe rings
          cyanInk += ringLine(r, 0.19, px * 1.0) * 0.65;
          cyanInk += ringLine(r, 0.42, px * 1.15) * 0.78;
          brassInk += ringLine(r, 0.64, px * 1.25) * 0.86;
          cyanInk += ringLine(r, 0.675, px * 0.85) * 0.48;
          cyanInk += ringLine(r, 0.90, px * 1.15) * 0.72;
          brassInk += ringLine(r, 1.16, px * 1.05) * 0.55;

          // 2. Counter-rotating precision compass & degree tick dials
          float aCCW1 = ang + uTime * 0.032;
          float aCW1  = ang - uTime * 0.022;
          float aCCW2 = ang + uTime * 0.014;

          cyanInk += tickRing(r, aCCW1, 0.42, 36.0, 0.032, px * 0.85) * 0.72;
          brassInk += tickRing(r, aCCW1, 0.42, 12.0, 0.062, px * 1.10) * 0.85;

          // Segmented rotating orbital bracket arcs on Ring 3 (r = 0.658)
          float segMask = smoothstep(0.18, 0.24, sin(aCW1 * 3.0)) * 0.9;
          brassInk += ringLine(r, 0.658, px * 2.2) * segMask * 0.62;
          brassInk += tickRing(r, aCW1, 0.64, 4.0, 0.085, px * 1.45) * 0.92;

          // Fine outer 72-degree ruler + 12 major observatory ticks on Ring 4 (r = 0.90)
          cyanInk += tickRing(r, aCCW2, 0.90, 72.0, 0.026, px * 0.75) * 0.58;
          brassInk += tickRing(r, aCCW2, 0.90, 12.0, 0.068, px * 1.15) * 0.84;

          // Rotating inner crosshair + delicate 45-degree azimuth range lines
          float aCross = ang - uTime * 0.018;
          float spokeDist = abs(sin(aCross * 4.0)) * r;
          float spokeMask = smoothstep(0.12, 0.22, r) * (1.0 - smoothstep(1.05, 1.38, r));
          float dash = 0.5 + 0.5 * sin(r * 58.0);
          cyanInk += (1.0 - smoothstep(px * 0.35, px * 0.95, spokeDist)) * spokeMask * (0.28 + 0.24 * dash);

          // Tiny center vernier reticle dot
          brassInk += (1.0 - smoothstep(0.010, 0.017, r)) * 0.9;

          // 3. Secondary orbiting epicycle sub-dial riding smoothly along Ring 3!
          float epiAng = uTime * 0.045 + 0.85;
          vec2 c2 = c1 + vec2(cos(epiAng), sin(epiAng)) * 0.64;
          vec2 dp2 = p - c2;
          float r2 = length(dp2);
          float ang2 = atan(dp2.y, dp2.x);
          brassInk += ringLine(r2, 0.145, px * 1.05) * 0.82;
          cyanInk += ringLine(r2, 0.095, px * 0.85) * 0.62;
          brassInk += tickRing(r2, ang2 - uTime * 0.09, 0.145, 24.0, 0.024, px * 0.75) * 0.72;
          brassInk += (1.0 - smoothstep(0.008, 0.014, r2)) * 0.85;

          // 4. Sweeping clockwise Sonar Scan Beam (illuminates ticks & rings as it glides past)
          float sweepAng = mod(-uTime * 0.32, TAU);
          float dAng = mod(sweepAng - ang + TAU, TAU);
          float sweepCone = exp(-dAng * 3.4) * smoothstep(0.04, 0.16, r) * (1.0 - smoothstep(1.02, 1.38, r));
          float sweepLead = (1.0 - smoothstep(0.0, 0.016, dAng)) * smoothstep(0.04, 0.12, r) * (1.0 - smoothstep(1.02, 1.36, r));

          // 5. Twin Staggered Expanding Radar-Ping Ripples
          float ping1T = fract(uTime * 0.135);
          float ping2T = fract(uTime * 0.135 + 0.5);
          float ping1R = ping1T * 1.48;
          float ping2R = ping2T * 1.48;
          float ping1Fade = smoothstep(0.0, 0.08, ping1T) * pow(1.0 - ping1T, 1.5);
          float ping2Fade = smoothstep(0.0, 0.08, ping2T) * pow(1.0 - ping2T, 1.5);
          float ping1 = (ringLine(r, ping1R, px * 2.1) + smoothstep(ping1R - 0.12, ping1R, r) * step(r, ping1R) * 0.24) * ping1Fade;
          float ping2 = (ringLine(r, ping2R, px * 2.1) + smoothstep(ping2R - 0.12, ping2R, r) * step(r, ping2R) * 0.24) * ping2Fade;
          float pingVal = ping1 + ping2;

          // Boost astrolabe lines smoothly when swept by the sonar beam or ping wave
          float excite = 1.0 + sweepCone * 1.15 + pingVal * 0.85;
          vec3 colCyan = mix(uColorRim, vec3(0.75, 0.94, 1.0), 0.22);
          vec3 colBrass = mix(uColorKey, vec3(0.98, 0.86, 0.56), 0.35);
          vec3 colPing = mix(uColorAccent, colCyan, 0.55);

          vec3 col = colCyan * (cyanInk * 0.82 * excite)
                   + colBrass * (brassInk * 0.92 * excite)
                   + colPing * (sweepCone * 0.22 + sweepLead * 0.72 + pingVal * 0.78);

          float rawAlpha = clamp(
            cyanInk * 0.44 * excite + brassInk * 0.50 * excite + sweepCone * 0.14 + sweepLead * 0.44 + pingVal * 0.48,
            0.0, 0.95
          );

          // Graceful outer edge vignette + soft attenuation behind top-right Weather/Time HUD
          vec2 edge = abs(vUv - 0.5) * 2.0;
          float vig = (1.0 - smoothstep(0.76, 1.0, edge.x)) * (1.0 - smoothstep(0.78, 1.0, edge.y));
          float hudMask = 1.0 - 0.62 * smoothstep(0.68, 0.92, vUv.x) * smoothstep(0.42, 0.74, vUv.y);

          float finalAlpha = rawAlpha * vig * hudMask * uOpacity * 0.54;
          if (finalAlpha < 0.003) discard;
          gl_FragColor = vec4(col, finalAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.astrolabeRingsMesh = new THREE.Mesh(planeGeo, this.astrolabeRingsMat);
    this.astrolabeRingsMesh.frustumCulled = false;
    this.astrolabeRingsGroup.add(this.astrolabeRingsMesh);
    this.astrolabeRingsGroup.visible = false;
    this.scene.add(this.astrolabeRingsGroup);
    return this.astrolabeRingsGroup;
  },

  update({ dt: safeDt, t, weight: wAstrolabeRings, stageScaleX, smoothAtmos }) {
    this.astrolabeRingsGroup.scale.set(stageScaleX, 1.0, 1.0);
    const arU = this.astrolabeRingsMat.uniforms;
    arU.uTime.value = t;
    arU.uOpacity.value = wAstrolabeRings;
    arU.uPlaneAspect.value = (48.0 * stageScaleX) / 28.0;
    arU.uColorRim.value.copy(this._curRim);
    arU.uColorKey.value.copy(this._curKey);
    arU.uColorAccent.value.copy(this._curAccent);
  },
};
