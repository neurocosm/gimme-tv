import * as THREE from 'three';
import {
  MANTA_VERTEX_SHADER,
  MANTA_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 13,
  rootProp: "mantaGroup",

  init() {
    this.mantaGroup = new THREE.Group();
    this.mantas = [];

    // Sculpt a subdivided PlaneGeometry into a graceful diamond-wing manta ray with cephalic fins & whip tail
    const geo = new THREE.PlaneGeometry(5.6, 4.4, 34, 24);
    geo.rotateX(-Math.PI / 2); // Lie flat in XZ plane (+z nose, -z tail, +-x wings)
    const pos = geo.attributes.position;

    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / 2.8; // -1..1 across wingspan
      const v = pos.getZ(i) / 2.2; // -1 (tail tip) .. +1 (cephalic nose)
      const au = Math.abs(u);

      // Compute graceful tapered wingspan silhouette along body length v
      let spanProfile = 0.0;
      if (v > 0.45) {
        // Forward head & twin cephalic horn fins
        const headT = (v - 0.45) / 0.55;
        const horn = Math.exp(-Math.pow((au - 0.24) * 5.2, 2)) * 0.22 * (1.0 - headT * 0.3);
        spanProfile = Math.max(0.06, (1.0 - headT * 0.72) * 0.38 + horn);
      } else if (v > -0.32) {
        // Swept diamond pectoral wings peaking near v = 0.08
        const wingT = THREE.MathUtils.clamp((v + 0.32) / 0.77, 0, 1); // 0..1 back-to-front of wings
        spanProfile = 0.14 + Math.pow(Math.max(0, Math.sin(wingT * Math.PI)), 0.72) * 0.88;
      } else {
        // Slender tapering body transitioning into delicate whip tail
        const tailT = Math.max(0, (v + 1.0) / 0.68); // 0 at tip .. 1 at wing root
        spanProfile = 0.014 + Math.pow(tailT, 2.35) * 0.16;
      }

      const nx = u * 2.85 * spanProfile;
      // Sweep outer wingtips gracefully backward
      const sweepZ = -Math.pow(au, 1.55) * 0.55 * (v > -0.35 ? 1.0 : 0.0);
      const nz = v * 2.45 + sweepZ;
      // Subtle organic dorsal arch across central body spine
      const bodyArch = Math.exp(-au * au * 4.5) * Math.max(0, 1.0 - Math.abs(v - 0.08) * 1.6) * 0.22;
      pos.setXYZ(i, nx, bodyArch, nz);
    }
    geo.computeVertexNormals();

    // Subtle dorsal bioluminescent spine filament curve
    const spinePts = [
      new THREE.Vector3(0, 0.24, 1.15),
      new THREE.Vector3(0, 0.27, 0.25),
      new THREE.Vector3(0, 0.14, -0.85),
      new THREE.Vector3(0, 0.02, -2.35),
    ];
    const spineGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spinePts), 32, 0.026, 6, false);

    const configs = [
      { scale: 1.12, phase: 0.0, offset: new THREE.Vector3(-2.4,  0.9, -7.8), radiusX: 5.2, radiusY: 1.9, radiusZ: 3.6, speed: 0.12 },
      { scale: 0.68, phase: Math.PI, offset: new THREE.Vector3( 2.2, -1.5, -13.2), radiusX: 5.8, radiusY: 1.7, radiusZ: 3.2, speed: 0.095 },
    ];

    for (let i = 0; i < configs.length; i++) {
      const cfg = configs[i];
      const mat = new THREE.ShaderMaterial({
        vertexShader: MANTA_VERTEX_SHADER,
        fragmentShader: MANTA_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: cfg.phase },
          uColorBody: { value: new THREE.Color('#0284c7') },
          uColorGlow: { value: new THREE.Color('#38bdf8') },
          uOpacity: { value: 0.0 },
        },
      });
      const spineMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const holder = new THREE.Group();
      const bodyMesh = new THREE.Mesh(geo, mat);
      const spineMesh = new THREE.Mesh(spineGeo, spineMat);
      holder.add(bodyMesh, spineMesh);
      holder.scale.setScalar(cfg.scale);
      holder.userData = { cfg, mat, spineMat };
      this.mantaGroup.add(holder);
      this.mantas.push(holder);
    }

    this.mantaGroup.visible = false;
    this.scene.add(this.mantaGroup);
    return this.mantaGroup;
  },

  update({ dt: safeDt, t, weight: wManta, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(13);
    for (let i = 0; i < this.mantas.length; i++) {
      const m = this.mantas[i];
      const { cfg, mat, spineMat } = m.userData;
      const a = t * cfg.speed + cfg.phase;
      // Wide graceful figure-eight underwater/astral gliding arc spanning opposite quadrants
      const scaledRadX = cfg.radiusX * stageScaleX;
      const px = cfg.offset.x * stageScaleX + anch.x * (i === 0 ? 0.42 : -0.26) + Math.sin(a) * scaledRadX;
      const py = cfg.offset.y + anch.y * (i === 0 ? 0.48 : -0.28) + Math.sin(a * 1.5) * cfg.radiusY;
      const pz = cfg.offset.z + Math.cos(a * 0.85) * cfg.radiusZ;

      // Tangent heading along glide path so the manta always banks naturally into turns
      const dx = Math.cos(a) * scaledRadX * cfg.speed;
      const dy = Math.cos(a * 1.5) * cfg.radiusY * cfg.speed * 1.5;
      const dz = -Math.sin(a * 0.85) * cfg.radiusZ * cfg.speed * 0.85;

      m.position.set(px, py, pz);
      m.rotation.y = Math.atan2(dx, dz);
      m.rotation.x = -Math.atan2(dy, Math.hypot(dx, dz) + 0.001) * 0.65;
      m.rotation.z = -dx * 0.42;

      mat.uniforms.uTime.value = t;
      mat.uniforms.uOpacity.value = wManta * (i === 0 ? 0.78 : 0.46);
      mat.uniforms.uColorBody.value.copy(this._curAccent).lerp(this._mantaGlow, 0.38);
      mat.uniforms.uColorGlow.value.copy(this._mantaGlow).lerp(this._curRim, 0.45);
      spineMat.opacity = wManta * (i === 0 ? 0.34 : 0.18);
      spineMat.color.copy(this._curRim).lerp(this._mantaGlow, 0.45);
    }
  },
};
