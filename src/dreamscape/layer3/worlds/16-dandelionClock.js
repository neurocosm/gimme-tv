import * as THREE from 'three';
import {
  FRESNEL_VERTEX_SHADER,
  FRESNEL_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 16,
  rootProp: "dandelionGroup",

  init() {
    this.dandelionGroup = new THREE.Group();
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // 1. Procedural Radial Feathery Pappus Crown CanvasTexture (gossamer star filaments + delicate halo)
    const pappusCanvas = document.createElement('canvas');
    pappusCanvas.width = 256;
    pappusCanvas.height = 256;
    const pCtx = pappusCanvas.getContext('2d');
    pCtx.clearRect(0, 0, 256, 256);

    const coreGlow = pCtx.createRadialGradient(128, 128, 2, 128, 128, 118);
    coreGlow.addColorStop(0.0, 'rgba(255, 252, 238, 0.92)');
    coreGlow.addColorStop(0.18, 'rgba(255, 250, 230, 0.45)');
    coreGlow.addColorStop(0.55, 'rgba(235, 246, 255, 0.14)');
    coreGlow.addColorStop(0.84, 'rgba(255, 252, 240, 0.18)');
    coreGlow.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    pCtx.fillStyle = coreGlow;
    pCtx.fillRect(0, 0, 256, 256);

    const rayCount = 34;
    for (let i = 0; i < rayCount; i++) {
      const a = (i / rayCount) * Math.PI * 2 + (i % 2) * 0.04;
      const len = 84 + (i % 3) * 14 + Math.sin(i * 2.7) * 8;
      const ex = 128 + Math.cos(a) * len;
      const ey = 128 + Math.sin(a) * len;
      const rayGrad = pCtx.createLinearGradient(128, 128, ex, ey);
      rayGrad.addColorStop(0.0, 'rgba(255, 253, 240, 0.92)');
      rayGrad.addColorStop(0.65, 'rgba(248, 252, 255, 0.55)');
      rayGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      pCtx.strokeStyle = rayGrad;
      pCtx.lineWidth = i % 2 === 0 ? 1.8 : 1.1;
      pCtx.beginPath();
      pCtx.moveTo(128, 128);
      pCtx.lineTo(ex, ey);
      pCtx.stroke();

      // Tiny feathery barbule wisps near filament outer third
      const bx = 128 + Math.cos(a) * (len * 0.66);
      const by = 128 + Math.sin(a) * (len * 0.66);
      pCtx.strokeStyle = 'rgba(255, 253, 244, 0.34)';
      pCtx.lineWidth = 0.9;
      pCtx.beginPath();
      pCtx.moveTo(bx, by);
      pCtx.lineTo(bx + Math.cos(a + 0.55) * 16, by + Math.sin(a + 0.55) * 16);
      pCtx.moveTo(bx, by);
      pCtx.lineTo(bx + Math.cos(a - 0.55) * 16, by + Math.sin(a - 0.55) * 16);
      pCtx.stroke();
    }
    const pappusTex = new THREE.CanvasTexture(pappusCanvas);
    pappusTex.colorSpace = THREE.SRGBColorSpace;
    pappusTex.anisotropy = maxAniso;
    pappusTex.needsUpdate = true;
    this._ownedTextures.push(pappusTex);

    // 2. Procedural Side-Profile Drifting Parachute Seed CanvasTexture (fluffy V-fan plume + slender stem + teardrop achene)
    const seedCanvas = document.createElement('canvas');
    seedCanvas.width = 256;
    seedCanvas.height = 384;
    const sCtx = seedCanvas.getContext('2d');
    sCtx.clearRect(0, 0, 256, 384);

    // Soft glowing mist around upper feathery parachute fan
    const fanGlow = sCtx.createRadialGradient(128, 108, 8, 128, 108, 118);
    fanGlow.addColorStop(0.0, 'rgba(255, 252, 236, 0.55)');
    fanGlow.addColorStop(0.55, 'rgba(236, 248, 255, 0.16)');
    fanGlow.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    sCtx.fillStyle = fanGlow;
    sCtx.fillRect(0, 0, 256, 240);

    // Slender translucent beak/stalk rising from teardrop seed to pappus crown
    const stemGrad = sCtx.createLinearGradient(128, 326, 128, 134);
    stemGrad.addColorStop(0.0, 'rgba(253, 230, 138, 0.95)');
    stemGrad.addColorStop(0.5, 'rgba(255, 251, 235, 0.72)');
    stemGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.95)');
    sCtx.strokeStyle = stemGrad;
    sCtx.lineWidth = 3.2;
    sCtx.beginPath();
    sCtx.moveTo(128, 324);
    sCtx.lineTo(128, 136);
    sCtx.stroke();

    // Warm golden teardrop achene (seed kernel) at bottom
    sCtx.fillStyle = 'rgba(254, 240, 138, 0.95)';
    sCtx.shadowColor = 'rgba(253, 224, 71, 0.85)';
    sCtx.shadowBlur = 10;
    sCtx.beginPath();
    sCtx.moveTo(128, 314);
    sCtx.quadraticCurveTo(141, 336, 128, 360);
    sCtx.quadraticCurveTo(115, 336, 128, 314);
    sCtx.fill();
    sCtx.shadowBlur = 0;

    // 22 delicate upward-flared feathery parachute filaments radiating from (128, 138)
    for (let i = 0; i < 22; i++) {
      const f = (i / 21) * 2.0 - 1.0; // -1..1 fan sweep
      const ang = -Math.PI * 0.5 + f * 1.18;
      const len = 96 + (1.0 - Math.abs(f) * 0.32) * 26;
      const cx = 128 + Math.cos(ang) * (len * 0.55);
      const cy = 138 + Math.sin(ang) * (len * 0.55) - 10;
      const ex = 128 + Math.cos(ang) * len;
      const ey = 138 + Math.sin(ang) * len;

      const fGrad = sCtx.createLinearGradient(128, 138, ex, ey);
      fGrad.addColorStop(0.0, 'rgba(255, 253, 242, 0.92)');
      fGrad.addColorStop(0.68, 'rgba(244, 250, 255, 0.58)');
      fGrad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
      sCtx.strokeStyle = fGrad;
      sCtx.lineWidth = i % 2 === 0 ? 2.0 : 1.25;
      sCtx.beginPath();
      sCtx.moveTo(128, 138);
      sCtx.quadraticCurveTo(cx, cy, ex, ey);
      sCtx.stroke();
    }
    const seedProfileTex = new THREE.CanvasTexture(seedCanvas);
    seedProfileTex.colorSpace = THREE.SRGBColorSpace;
    seedProfileTex.anisotropy = maxAniso;
    seedProfileTex.needsUpdate = true;
    this._ownedTextures.push(seedProfileTex);

    // 3. Shared Dandelion Materials
    this.dandCoreMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0.35 },
        uColorA: { value: new THREE.Color('#fef3c7') },
        uColorB: { value: new THREE.Color('#e0f2fe') },
        uOpacity: { value: 0.0 },
        uPower: { value: 1.85 },
      },
    });
    this.dandAuraMat = new THREE.ShaderMaterial({
      vertexShader: FRESNEL_VERTEX_SHADER,
      fragmentShader: FRESNEL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uPulse: { value: 0.2 },
        uColorA: { value: new THREE.Color('#fffbeb') },
        uColorB: { value: new THREE.Color('#bae6fd') },
        uOpacity: { value: 0.0 },
        uPower: { value: 2.6 },
      },
    });
    this.dandStalkMat = new THREE.LineBasicMaterial({
      color: 0xfef9e7,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dandAcheneMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dandFluffMat = new THREE.MeshBasicMaterial({
      map: pappusTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.dandDriftProfileMat = new THREE.MeshBasicMaterial({
      map: seedProfileTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.dandDriftCapMat = new THREE.MeshBasicMaterial({
      map: pappusTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // Helper to build a composite sculptural Dandelion Clock puffball (stem + reflexed calyx + core + Fibonacci radial stalks + achenes + feathery fluff crowns)
    const buildPuffball = (seedCount, orbRadius, includeStem) => {
      const grp = new THREE.Group();

      // Domed luminous receptacle core
      const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.30, 2), this.dandCoreMat);
      grp.add(coreMesh);

      // Soft translucent outer fluff halo shell
      const auraMesh = new THREE.Mesh(new THREE.SphereGeometry(orbRadius * 1.12, 24, 18), this.dandAuraMat);
      grp.add(auraMesh);

      if (includeStem) {
        // Graceful curving hollow botanical stem descending from receptacle
        const stemCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.0, -0.22, 0.0),
          new THREE.Vector3(-0.18, -1.65, 0.08),
          new THREE.Vector3(-0.55, -3.55, -0.10),
          new THREE.Vector3(-1.10, -5.60, -0.25),
        ]);
        const stemMesh = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 28, 0.055, 8, false), this.dandCoreMat);
        grp.add(stemMesh);

        // Reflexed downward sepal calyx ring tucked beneath seedhead
        const calyxPts = [
          new THREE.Vector2(0.08, -0.20),
          new THREE.Vector2(0.28, -0.26),
          new THREE.Vector2(0.42, -0.44),
          new THREE.Vector2(0.32, -0.68),
          new THREE.Vector2(0.14, -0.56),
        ];
        const calyxMesh = new THREE.Mesh(new THREE.LatheGeometry(calyxPts, 14), this.dandCoreMat);
        grp.add(calyxMesh);
      }

      // Golden-angle Fibonacci sphere distribution (skip tiny bottom stem socket cone)
      const goldenAngle = Math.PI * (3.0 - Math.sqrt(5.0));
      const lineVerts = [];
      const acheneGeo = new THREE.ConeGeometry(0.032, 0.14, 5);
      const fluffGeo = new THREE.PlaneGeometry(0.68, 0.68);
      const acheneInst = new THREE.InstancedMesh(acheneGeo, this.dandAcheneMat, seedCount);
      const fluffInst = new THREE.InstancedMesh(fluffGeo, this.dandFluffMat, seedCount);

      const dir = new THREE.Vector3();
      const upVec = new THREE.Vector3(0, 1, 0);
      const zVec = new THREE.Vector3(0, 0, 1);
      const q = new THREE.Quaternion();
      const m = new THREE.Matrix4();
      const sVec = new THREE.Vector3();
      const pVec = new THREE.Vector3();

      let placed = 0;
      for (let i = 0; i < seedCount; i++) {
        const y = 1.0 - ((i + 0.5) / seedCount) * 1.84; // leaves delicate socket open at bottom
        const rSlice = Math.sqrt(Math.max(0, 1.0 - y * y));
        const theta = goldenAngle * i;
        dir.set(Math.cos(theta) * rSlice, y, Math.sin(theta) * rSlice).normalize();

        // Leave 2–3 airy natural "already blown away" gaps on the windward upper-right cheek
        const windGap = dir.x > 0.55 && dir.y > 0.25 && (i % 3 === 0);
        if (windGap) {
          sVec.set(0.0001, 0.0001, 0.0001);
          m.compose(pVec.set(0, 0, 0), q.identity(), sVec);
          acheneInst.setMatrixAt(placed, m);
          fluffInst.setMatrixAt(placed, m);
          placed += 1;
          continue;
        }

        const rInner = 0.26;
        const rOuter = orbRadius * (0.94 + (i % 5) * 0.025);
        lineVerts.push(
          dir.x * rInner, dir.y * rInner, dir.z * rInner,
          dir.x * rOuter, dir.y * rOuter, dir.z * rOuter
        );

        // Achene seed kernel nestled near receptacle
        pVec.copy(dir).multiplyScalar(0.36);
        q.setFromUnitVectors(upVec, dir);
        sVec.set(1, 1, 1);
        m.compose(pVec, q, sVec);
        acheneInst.setMatrixAt(placed, m);

        // Tangential feathery pappus crown disc perched at outer tip of stalk
        pVec.copy(dir).multiplyScalar(rOuter);
        q.setFromUnitVectors(zVec, dir);
        const fScale = 0.85 + (i % 4) * 0.11;
        sVec.set(fScale, fScale, fScale);
        m.compose(pVec, q, sVec);
        fluffInst.setMatrixAt(placed, m);

        placed += 1;
      }

      acheneInst.instanceMatrix.needsUpdate = true;
      fluffInst.instanceMatrix.needsUpdate = true;

      const stalkGeo = new THREE.BufferGeometry();
      stalkGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
      const stalks = new THREE.LineSegments(stalkGeo, this.dandStalkMat);

      grp.add(stalks, acheneInst, fluffInst);
      return grp;
    };

    this.dandelionHero = buildPuffball(108, 1.52, true);
    this.dandelionHero.scale.setScalar(1.12);

    this.dandelionEcho = buildPuffball(64, 1.32, true);
    this.dandelionEcho.scale.setScalar(0.54);

    // 4. 28 Free-Floating 3D Dandelion Parachute Seeds peeling off into the breeze
    // Build a 2-plane crossed vertical profile geometry (for true 3D silhouette from every angle)
    const buildCrossedProfileGeo = (w, h) => {
      const hw = w * 0.5;
      const hh = h * 0.5;
      const positions = new Float32Array([
        // Plane 1 (XY)
        -hw, -hh, 0,   hw, -hh, 0,   hw, hh, 0,
        -hw, -hh, 0,   hw,  hh, 0,  -hw, hh, 0,
        // Plane 2 (ZY, rotated 90 deg around Y)
        0, -hh, -hw,   0, -hh,  hw,  0, hh,  hw,
        0, -hh, -hw,   0,  hh,  hw,  0, hh, -hw,
      ]);
      const uvs = new Float32Array([
        0, 0,  1, 0,  1, 1,   0, 0,  1, 1,  0, 1,
        0, 0,  1, 0,  1, 1,   0, 0,  1, 1,  0, 1,
      ]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      return g;
    };

    const driftCount = 28;
    const driftProfileGeo = buildCrossedProfileGeo(0.74, 1.12);
    const driftCapGeo = new THREE.PlaneGeometry(0.68, 0.68);
    driftCapGeo.rotateX(-Math.PI / 2);
    driftCapGeo.translate(0, 0.28, 0);

    this.dandDriftProfileMesh = new THREE.InstancedMesh(driftProfileGeo, this.dandDriftProfileMat, driftCount);
    this.dandDriftProfileMesh.frustumCulled = false;
    this.dandDriftCapMesh = new THREE.InstancedMesh(driftCapGeo, this.dandDriftCapMat, driftCount);
    this.dandDriftCapMesh.frustumCulled = false;

    this.dandSeeds = [];
    for (let i = 0; i < driftCount; i++) {
      this.dandSeeds.push({
        age: (i / driftCount), // staggered 0..1 lifecycle across the breeze stream
        speed: 0.036 + Math.random() * 0.028,
        driftX: 5.5 + Math.random() * 7.5,
        driftY: -1.4 + Math.random() * 4.8,
        driftZ: -2.2 + Math.random() * 5.2,
        launchAngle: -0.35 + Math.random() * 1.5,
        launchZ: (Math.random() - 0.5) * 1.2,
        swayFreq: 0.45 + Math.random() * 0.55,
        swayAmp: 0.35 + Math.random() * 0.55,
        spinSpeed: (Math.random() < 0.5 ? 1 : -1) * (0.18 + Math.random() * 0.25),
        scale: 0.52 + Math.random() * 0.64,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.dandelionGroup.add(
      this.dandelionHero,
      this.dandelionEcho,
      this.dandDriftProfileMesh,
      this.dandDriftCapMesh
    );
    this.dandelionGroup.visible = false;
    this.scene.add(this.dandelionGroup);
    return this.dandelionGroup;
  },

  update({ dt: safeDt, t, weight: wDandelion, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(16);

    this.dandCoreMat.uniforms.uTime.value = t;
    this.dandCoreMat.uniforms.uOpacity.value = wDandelion * 0.58;
    this.dandCoreMat.uniforms.uColorA.value.copy(this._eclipseGold).lerp(this._curKey, 0.38);
    this.dandCoreMat.uniforms.uColorB.value.copy(this._whiteColor).lerp(this._curRim, 0.32);

    this.dandAuraMat.uniforms.uTime.value = t;
    this.dandAuraMat.uniforms.uOpacity.value = wDandelion * 0.20;
    this.dandAuraMat.uniforms.uColorA.value.copy(this._whiteColor).lerp(this._eclipseGold, 0.30);
    this.dandAuraMat.uniforms.uColorB.value.copy(this._iceTint).lerp(this._curRim, 0.35);

    this.dandStalkMat.opacity = wDandelion * 0.38;
    this.dandStalkMat.color.copy(this._whiteColor).lerp(this._eclipseGold, 0.28);
    this.dandAcheneMat.opacity = wDandelion * 0.72;
    this.dandAcheneMat.color.copy(this._eclipseGold).lerp(this._curKey, 0.35);
    this.dandFluffMat.opacity = wDandelion * 0.54;
    this.dandFluffMat.color.copy(this._whiteColor).lerp(this._curKey, 0.16);
    this.dandDriftProfileMat.opacity = wDandelion * 0.82;
    this.dandDriftProfileMat.color.copy(this._whiteColor).lerp(this._curKey, 0.18);
    this.dandDriftCapMat.opacity = wDandelion * 0.62;
    this.dandDriftCapMat.color.copy(this._whiteColor).lerp(this._eclipseGold, 0.22);

    const heroX = anch.x + Math.sin(t * 0.085) * 0.65;
    const heroY = anch.y - 0.15 + Math.cos(t * 0.095) * 0.45;
    const heroZ = -7.8 + Math.sin(t * 0.045) * 2.0;
    this.dandelionHero.position.set(heroX, heroY, heroZ);
    this.dandelionHero.rotation.set(
      0.10 + Math.sin(t * 0.12) * 0.08,
      t * 0.045,
      -0.14 + Math.cos(t * 0.16) * 0.07
    );

    // Distant counter-balancing companion puffball
    this.dandelionEcho.position.set(
      (-anch.x * 0.48 - 2.2) * stageScaleX + Math.cos(t * 0.07) * 0.55,
      -anch.y * 0.42 - 0.35 + Math.sin(t * 0.10) * 0.40,
      -13.4 + Math.cos(t * 0.04) * 1.8
    );
    this.dandelionEcho.rotation.set(
      0.16 + Math.cos(t * 0.09) * 0.06,
      -t * 0.035 + 1.4,
      0.18 + Math.sin(t * 0.14) * 0.08
    );

    // Animate 28 free-floating feathery parachute seeds peeling off the hero puffball on a gentle breeze
    for (let i = 0; i < this.dandSeeds.length; i++) {
      const s = this.dandSeeds[i];
      s.age = (s.age + safeDt * s.speed) % 1.0;
      const pAge = s.age;
      const easeOut = 1.0 - Math.pow(1.0 - pAge, 1.55);
      // Smooth emerge at rim & soft dissolve far downwind
      const lifeScale = THREE.MathUtils.smoothstep(pAge, 0.0, 0.12)
        * (1.0 - THREE.MathUtils.smoothstep(pAge, 0.80, 1.0));

      const launchX = heroX + Math.cos(s.launchAngle) * 1.45;
      const launchY = heroY + Math.sin(s.launchAngle) * 1.45;
      const launchZ = heroZ + s.launchZ;

      const breezeSwirlX = Math.sin(t * s.swayFreq + s.phase) * s.swayAmp * pAge;
      const breezeSwirlY = Math.cos(t * s.swayFreq * 0.85 + s.phase) * s.swayAmp * 0.85 * pAge
        + Math.sin(pAge * Math.PI) * 1.15;
      const breezeSwirlZ = Math.sin(t * s.swayFreq * 0.6 + s.phase) * 0.65 * pAge;

      this._dummy.position.set(
        launchX + s.driftX * easeOut + breezeSwirlX,
        launchY + s.driftY * easeOut + breezeSwirlY,
        launchZ + s.driftZ * easeOut + breezeSwirlZ
      );
      this._dummy.rotation.set(
        Math.sin(t * 0.65 + s.phase) * 0.24,
        t * s.spinSpeed + s.phase,
        -0.22 + Math.cos(t * 0.55 + s.phase) * 0.28
      );
      this._dummy.scale.setScalar(Math.max(0.0001, s.scale * lifeScale));
      this._dummy.updateMatrix();
      this.dandDriftProfileMesh.setMatrixAt(i, this._dummy.matrix);
      this.dandDriftCapMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.dandDriftProfileMesh.instanceMatrix.needsUpdate = true;
    this.dandDriftCapMesh.instanceMatrix.needsUpdate = true;
  },
};
