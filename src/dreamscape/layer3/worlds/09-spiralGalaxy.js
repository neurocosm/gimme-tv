import * as THREE from 'three';
import {
  ICE_CRYSTAL_VERTEX_SHADER,
} from '../../shaders.js';

export default {
  id: 9,
  rootProp: "galaxyGroup",

  init() {
    this.galaxyGroup = new THREE.Group();
    this.galaxyPivot = new THREE.Group();
    this.galaxyPivot.rotation.set(1.08, 0.16, -0.22);
    this.galaxyGroup.add(this.galaxyPivot);

    // 1. 2,000-star 2-arm logarithmic spiral particle cloud
    const starCount = 2000;
    const positions = new Float32Array(starCount * 3);
    const colors = new Float32Array(starCount * 3);
    const coreCol = new THREE.Color('#fff4d6');
    const armColA = new THREE.Color('#7dd3fc');
    const armColB = new THREE.Color('#c084fc');
    const c = new THREE.Color();

    for (let i = 0; i < starCount; i++) {
      const arm = i % 2;
      const rNorm = Math.pow(Math.random(), 1.35);
      const r = 0.25 + rNorm * 6.4;
      const spiralTwist = r * 0.92;
      const armAngle = arm * Math.PI + spiralTwist;
      const spread = (0.18 + rNorm * 0.92) * (Math.random() - 0.5) * 1.45;
      const angle = armAngle + spread;
      const diskThickness = (1.0 - rNorm * 0.72) * (Math.random() - 0.5) * 0.62;

      positions[i * 3] = Math.cos(angle) * r;
      positions[i * 3 + 1] = diskThickness;
      positions[i * 3 + 2] = Math.sin(angle) * r;

      c.copy(coreCol).lerp(arm === 0 ? armColA : armColB, Math.min(1, rNorm * 1.15));
      const lum = 0.55 + Math.random() * 0.45;
      colors[i * 3] = c.r * lum;
      colors[i * 3 + 1] = c.g * lum;
      colors[i * 3 + 2] = c.b * lum;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    this.galaxyStarsMat = new THREE.PointsMaterial({
      map: this.glowTex,
      size: 0.24,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.galaxyStars = new THREE.Points(starGeo, this.galaxyStarsMat);
    this.galaxyPivot.add(this.galaxyStars);

    // 2. Translucent glowing oblate galactic core bulge
    const coreGeo = new THREE.SphereGeometry(1.15, 28, 22);
    coreGeo.scale(1.35, 0.48, 1.0);
    this.galaxyCoreMat = new THREE.ShaderMaterial({
      vertexShader: ICE_CRYSTAL_VERTEX_SHADER,
      fragmentShader: `
        precision highp float;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uOpacity;
        void main() {
          vec3 n = normalize(vNormal);
          vec3 v = normalize(vViewPos);
          float facing = pow(max(abs(dot(n, v)), 0.0), 1.45);
          vec3 col = mix(uColorB, uColorA, facing) * (0.7 + 0.8 * facing);
          float alpha = clamp(facing * 0.78 * uOpacity, 0.0, 0.85);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color('#fff7d6') },
        uColorB: { value: new THREE.Color('#818cf8') },
        uOpacity: { value: 0.0 },
      },
    });
    this.galaxyCore = new THREE.Mesh(coreGeo, this.galaxyCoreMat);
    this.galaxyPivot.add(this.galaxyCore);

    // 3. Soft outer gossamer halo ring
    const haloGeo = new THREE.TorusGeometry(4.4, 0.04, 10, 84);
    haloGeo.rotateX(Math.PI / 2);
    this.galaxyHaloMat = new THREE.MeshBasicMaterial({
      color: 0xa5b4fc,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.galaxyHalo = new THREE.Mesh(haloGeo, this.galaxyHaloMat);
    this.galaxyPivot.add(this.galaxyHalo);

    this.galaxyGroup.visible = false;
    this.scene.add(this.galaxyGroup);
    return this.galaxyGroup;
  },

  update({ dt: safeDt, t, weight: wGalaxy, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(9);
    const depthSweep = Math.sin(t * 0.048) * 3.4;
    this.galaxyGroup.position.set(
      anch.x + Math.sin(t * 0.065) * 0.95,
      anch.y + Math.cos(t * 0.055) * 0.65,
      -10.2 + depthSweep
    );
    this.galaxyPivot.rotation.x = 1.04 + Math.sin(t * 0.045) * 0.16;
    this.galaxyPivot.rotation.z = -0.22 + Math.cos(t * 0.038) * 0.14;
    this.galaxyStars.rotation.y = t * 0.055;
    this.galaxyHalo.rotation.z = -t * 0.03;

    this.galaxyStarsMat.opacity = wGalaxy * 0.82;
    this.galaxyCoreMat.uniforms.uOpacity.value = wGalaxy * 0.72;
    this.galaxyCoreMat.uniforms.uColorA.value.copy(this._eclipseGold).lerp(this._curKey, 0.4);
    this.galaxyCoreMat.uniforms.uColorB.value.copy(this._curAccent).lerp(this._curRim, 0.4);
    this.galaxyHaloMat.opacity = wGalaxy * 0.14;
    this.galaxyHaloMat.color.copy(this._curRim);
  },
};
