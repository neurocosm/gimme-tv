import * as THREE from 'three';

export default {
  id: 27,
  rootProp: "sunflowersGroup",

  init() {
    this.sunflowersGroup = new THREE.Group();

    const normalizeShapeUVs = (geo) => {
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      const spanX = Math.max(bb.max.x - bb.min.x, 0.001);
      const spanY = Math.max(bb.max.y - bb.min.y, 0.001);
      const pos = geo.attributes.position;
      const uv = geo.attributes.uv;
      for (let i = 0; i < pos.count; i++) {
        uv.setXY(
          i,
          THREE.MathUtils.clamp((pos.getX(i) - bb.min.x) / spanX, 0.0, 1.0),
          THREE.MathUtils.clamp((pos.getY(i) - bb.min.y) / spanY, 0.0, 1.0)
        );
      }
      uv.needsUpdate = true;
      return geo;
    };

    // 1. Procedural 256x256 Classic Sunlit-Gold Translucent Sunflower Petal CanvasTexture
    const createPetalTexture = (warmShift = 0) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);

      // Base (bottom of canvas, v=0) rich saffron-amber -> mid luminous sunflower gold -> tip sunlit lemon-cream
      const grad = ctx.createLinearGradient(0, size, 0, 0);
      grad.addColorStop(0.0, warmShift > 0 ? '#c2410c' : '#d97706');
      grad.addColorStop(0.22, warmShift > 0 ? '#ea580c' : '#f59e0b');
      grad.addColorStop(0.58, '#facc15');
      grad.addColorStop(0.88, '#fde047');
      grad.addColorStop(1.0, '#fef9c3');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Fine longitudinal silk-petal botanical striations
      ctx.strokeStyle = 'rgba(180, 83, 9, 0.20)';
      ctx.lineWidth = 2.0;
      for (let k = 1; k < 10; k++) {
        const bx = (k / 10) * size;
        ctx.beginPath();
        ctx.moveTo(size * 0.5 + (bx - size * 0.5) * 0.35, size);
        ctx.quadraticCurveTo(bx, size * 0.5, size * 0.5 + (bx - size * 0.5) * 0.25, 0);
        ctx.stroke();
      }
      // Sunlit center highlight rib
      ctx.strokeStyle = 'rgba(255, 251, 235, 0.36)';
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size * 0.96);
      ctx.lineTo(size * 0.5, size * 0.08);
      ctx.stroke();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // 2. Procedural 256x256 Fibonacci Golden-Angle (137.508°) Seed Disc CanvasTexture
    const createSeedDiscTexture = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const cx = size * 0.5;
      const cy = size * 0.5;

      // Deep velvety espresso center -> roasted sienna -> golden-ochre pollen rim
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.5);
      grad.addColorStop(0.0, '#1c1008');
      grad.addColorStop(0.42, '#3b1e0e');
      grad.addColorStop(0.74, '#5c2e12');
      grad.addColorStop(0.90, '#b45309');
      grad.addColorStop(1.0, '#f59e0b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Authentic Fibonacci phyllotaxis spirals (260 seeds at 137.508° golden angle)
      const goldenAngle = Math.PI * (3.0 - Math.sqrt(5.0));
      const count = 260;
      for (let i = 0; i < count; i++) {
        const f = i / count;
        const r = Math.sqrt(f) * (size * 0.45);
        const ang = i * goldenAngle;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        const seedR = 1.6 + Math.sqrt(f) * 3.1;

        if (f > 0.72) {
          // Outer golden-pollen open floret ring
          ctx.fillStyle = f > 0.86 ? 'rgba(254, 240, 138, 0.85)' : 'rgba(245, 158, 11, 0.78)';
        } else {
          // Deep espresso & amber-highlighted seed achenes
          ctx.fillStyle = i % 3 === 0 ? 'rgba(120, 62, 24, 0.82)' : 'rgba(24, 13, 6, 0.90)';
        }
        ctx.beginPath();
        ctx.arc(px, py, seedR, 0, Math.PI * 2);
        ctx.fill();

        if (f > 0.25 && f <= 0.76) {
          ctx.fillStyle = 'rgba(217, 119, 6, 0.34)';
          ctx.beginPath();
          ctx.arc(px - seedR * 0.25, py - seedR * 0.25, seedR * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // 3. Procedural 256x256 Heart-Shaped Sunflower Leaf CanvasTexture
    const createLeafTexture = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      const grad = ctx.createLinearGradient(0, size, 0, 0);
      grad.addColorStop(0.0, '#1e4620');
      grad.addColorStop(0.55, '#2f6b2f');
      grad.addColorStop(1.0, '#4d8b3b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Luminous central midrib & branching lateral veins
      ctx.strokeStyle = 'rgba(187, 247, 208, 0.34)';
      ctx.lineCap = 'round';
      ctx.lineWidth = 5.0;
      ctx.beginPath();
      ctx.moveTo(size * 0.5, size);
      ctx.lineTo(size * 0.5, size * 0.08);
      ctx.stroke();

      ctx.lineWidth = 2.4;
      for (let v = 1; v <= 6; v++) {
        const y0 = size * (0.90 - v * 0.12);
        const span = size * (0.42 - v * 0.045);
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(size * 0.5, y0);
          ctx.quadraticCurveTo(size * 0.5 + side * span * 0.55, y0 - 14, size * 0.5 + side * span, y0 - 34);
          ctx.stroke();
        }
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // 4. Procedural 256x256 Hummingbird Motion-Blur Gossamer Wing CanvasTexture
    const createHummingbirdWingTexture = () => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);

      // Soft backlit feathered blur gradient (stronger along leading edge, gossamer-sheer at trailing edge)
      const grad = ctx.createLinearGradient(size * 0.9, size * 0.5, size * 0.05, size * 0.5);
      grad.addColorStop(0.0, 'rgba(226, 232, 240, 0.78)');
      grad.addColorStop(0.35, 'rgba(203, 213, 225, 0.54)');
      grad.addColorStop(0.75, 'rgba(224, 242, 254, 0.28)');
      grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.08)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Swept translucent primary feather streaks
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 2.4;
      for (let f = 0; f < 11; f++) {
        const u = f / 10;
        ctx.beginPath();
        ctx.moveTo(size * (0.46 + u * 0.16), size);
        ctx.quadraticCurveTo(size * (0.14 + u * 0.76), size * 0.45, size * (0.18 + u * 0.74), 8);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Sculpted cupped lanceolate Sunflower Petal geometry (base at y=0, tip at y=1.0)
    const buildPetalGeo = () => {
      const sh = new THREE.Shape();
      sh.moveTo(0.0, 0.0);
      sh.bezierCurveTo(0.16, 0.18, 0.21, 0.62, 0.0, 1.02);
      sh.bezierCurveTo(-0.21, 0.62, -0.16, 0.18, 0.0, 0.0);
      sh.closePath();

      const geo = new THREE.ShapeGeometry(sh, 10);
      normalizeShapeUVs(geo);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const ny = THREE.MathUtils.clamp(y / 1.02, 0.0, 1.0);
        // Gentle botanical forward-then-reflex curve + subtle lengthwise V-cup
        const archZ = Math.sin(ny * Math.PI) * 0.11 - ny * ny * 0.08 + Math.abs(x) * 0.14;
        pos.setZ(i, archZ);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    };

    // Sculpted broad heart-shaped Sunflower Leaf geometry (petiole base at y=0, tip at y=1.25)
    const buildLeafGeo = () => {
      const sh = new THREE.Shape();
      sh.moveTo(0.0, 0.0);
      sh.bezierCurveTo(0.46, -0.06, 0.68, 0.42, 0.42, 0.88);
      sh.quadraticCurveTo(0.22, 1.12, 0.0, 1.32);
      sh.quadraticCurveTo(-0.22, 1.12, -0.42, 0.88);
      sh.bezierCurveTo(-0.68, 0.42, -0.46, -0.06, 0.0, 0.0);
      sh.closePath();

      const geo = new THREE.ShapeGeometry(sh, 14);
      normalizeShapeUVs(geo);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const ny = THREE.MathUtils.clamp(y / 1.32, 0.0, 1.0);
        // Graceful botanical droop & midrib trough
        const droopZ = -ny * ny * 0.28 + Math.abs(x) * 0.16;
        pos.setZ(i, droopZ);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    };

    // Scythe-shaped Hummingbird Wing geometry in XZ plane (extends along +Z via +PI/2 rotation!)
    const buildHumWingGeo = () => {
      const sh = new THREE.Shape();
      sh.moveTo(0.04, 0.0);
      sh.bezierCurveTo(0.14, 0.16, 0.12, 0.54, -0.08, 0.72);
      sh.bezierCurveTo(-0.20, 0.56, -0.18, 0.22, -0.06, 0.0);
      sh.closePath();
      const geo = new THREE.ShapeGeometry(sh, 12);
      normalizeShapeUVs(geo);
      geo.rotateX(Math.PI * 0.5);
      geo.computeVertexNormals();
      return geo;
    };

    const petalTexGold = createPetalTexture(0);
    const petalTexWarm = createPetalTexture(1);
    const seedDiscTex = createSeedDiscTexture();
    const leafTex = createLeafTexture();
    const humWingTex = createHummingbirdWingTexture();

    const petalGeo = buildPetalGeo();
    const leafGeo = buildLeafGeo();
    const humWingGeo = buildHumWingGeo();
    const sepalGeo = new THREE.ConeGeometry(0.11, 0.40, 5);
    sepalGeo.translate(0, 0.20, 0);
    const pollenBeadGeo = new THREE.SphereGeometry(0.022, 6, 5);

    // Shared Classic Botanical Materials (warm classic colors with backlit translucent elegance)
    this.sfMaterials = [];
    const registerSfMat = (mat, maxOp) => {
      this.sfMaterials.push({ mat, maxOp });
      return mat;
    };

    const petalMatOuter = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: petalTexGold,
      color: 0xffffff,
      emissive: new THREE.Color('#b45309'),
      emissiveIntensity: 0.42,
      roughness: 0.36,
      metalness: 0.04,
      clearcoat: 0.28,
      sheen: 0.45,
      sheenColor: new THREE.Color('#fef08a'),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.90);

    const petalMatInner = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: petalTexWarm,
      color: 0xffffff,
      emissive: new THREE.Color('#c2410c'),
      emissiveIntensity: 0.38,
      roughness: 0.38,
      metalness: 0.04,
      clearcoat: 0.25,
      sheen: 0.42,
      sheenColor: new THREE.Color('#fde047'),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.92);

    const discMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: seedDiscTex,
      color: 0xffffff,
      emissive: new THREE.Color('#451a03'),
      emissiveIntensity: 0.32,
      roughness: 0.78,
      metalness: 0.06,
      sheen: 0.22,
      sheenColor: new THREE.Color('#d97706'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.96);

    const pollenMat = registerSfMat(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#fde047'),
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.72,
      roughness: 0.32,
      metalness: 0.08,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.90);

    const stalkMat = registerSfMat(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3a7338'),
      emissive: new THREE.Color('#143518'),
      emissiveIntensity: 0.30,
      roughness: 0.65,
      metalness: 0.04,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.92);

    const leafMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: leafTex,
      color: 0xffffff,
      emissive: new THREE.Color('#163f1e'),
      emissiveIntensity: 0.34,
      roughness: 0.52,
      metalness: 0.04,
      sheen: 0.32,
      sheenColor: new THREE.Color('#86efac'),
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.86);

    // 5 Grounded Classic Sunflowers (widely spaced across the full meadow with zero overlap, clear of top-right HUD)
    const flowerSpecs = [
      { baseX: -10.4, baseY: -6.9, baseZ: -7.2, height: 7.6, leanX: -0.35, leanZ: 0.35, headR: 0.88, yaw:  0.32, pitch: -0.10, petalCup: 0.06, swayAmp: 0.050, swayFreq: 0.22, phase: 3.1 },
      { baseX:  -6.2, baseY: -6.9, baseZ: -6.0, height: 9.4, leanX:  0.28, leanZ: 0.48, headR: 1.06, yaw:  0.18, pitch: -0.09, petalCup: 0.0,  swayAmp: 0.046, swayFreq: 0.24, phase: 0.0 },
      { baseX:  -2.0, baseY: -7.2, baseZ: -7.6, height: 6.5, leanX: -0.18, leanZ: 0.38, headR: 0.72, yaw:  0.08, pitch: -0.14, petalCup: 0.28, swayAmp: 0.038, swayFreq: 0.33, phase: 2.3 }, // Young opening bud in its own clear pocket!
      { baseX:   2.3, baseY: -7.0, baseZ: -5.8, height: 8.4, leanX:  0.22, leanZ: 0.52, headR: 0.98, yaw: -0.16, pitch: -0.07, petalCup: 0.0,  swayAmp: 0.042, swayFreq: 0.28, phase: 1.6 },
      { baseX:   6.5, baseY: -7.2, baseZ: -7.0, height: 6.9, leanX: -0.25, leanZ: 0.42, headR: 0.85, yaw: -0.28, pitch: -0.09, petalCup: 0.04, swayAmp: 0.044, swayFreq: 0.26, phase: 4.5 },
    ];

    this.sunflowerPlants = [];
    const goldenAngle = Math.PI * (3.0 - Math.sqrt(5.0));

    for (let i = 0; i < flowerSpecs.length; i++) {
      const sp = flowerSpecs[i];
      const swayPivot = new THREE.Group();
      swayPivot.position.set(sp.baseX, sp.baseY, sp.baseZ);

      // Curved botanical stalk from (0,0,0) up to bloom attachment point
      const stalkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(sp.leanX * 0.28, sp.height * 0.36, sp.leanZ * 0.25),
        new THREE.Vector3(sp.leanX * 0.72, sp.height * 0.74, sp.leanZ * 0.62),
        new THREE.Vector3(sp.leanX, sp.height, sp.leanZ),
      ]);
      const stalkMesh = new THREE.Mesh(
        new THREE.TubeGeometry(stalkCurve, 22, 0.095 * sp.headR, 8, false),
        stalkMat
      );
      swayPivot.add(stalkMesh);

      // 3 Broad heart-shaped veined sunflower leaves stepping alternately up the stalk
      const leafSteps = [0.28, 0.50, 0.72];
      for (let lf = 0; lf < leafSteps.length; lf++) {
        const u = leafSteps[lf];
        const pt = stalkCurve.getPoint(u);
        const side = (lf + i) % 2 === 0 ? 1 : -1;
        const leafHolder = new THREE.Group();
        leafHolder.position.copy(pt);
        const leafMesh = new THREE.Mesh(leafGeo, leafMat);
        const lfScale = (1.15 - u * 0.36) * sp.headR;
        leafMesh.scale.setScalar(lfScale);
        leafHolder.rotation.set(0.32 + lf * 0.08, side * 0.45, -side * (1.02 - lf * 0.12));
        leafHolder.add(leafMesh);
        swayPivot.add(leafHolder);
      }

      // Bloom Head Assembly (mounted on a gentle nodPivot so visiting hummingbirds make the flower nod!)
      const nodPivot = new THREE.Group();
      const topPt = stalkCurve.getPoint(1.0);
      nodPivot.position.copy(topPt);
      nodPivot.rotation.set(sp.pitch, sp.yaw, 0);

      // Back green sepal calyx crown
      const sepalCount = 12;
      for (let s = 0; s < sepalCount; s++) {
        const ang = (s / sepalCount) * Math.PI * 2;
        const sep = new THREE.Mesh(sepalGeo, stalkMat);
        sep.position.set(Math.cos(ang) * sp.headR * 0.42, Math.sin(ang) * sp.headR * 0.42, -0.09);
        sep.rotation.z = ang - Math.PI * 0.5;
        sep.rotation.x = 0.25;
        sep.scale.setScalar(sp.headR * 0.85);
        nodPivot.add(sep);
      }

      // Receptacle cushion dome with Fibonacci seed-spiral texture
      const discR = sp.headR * 0.54;
      const discGeo = new THREE.SphereGeometry(discR, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56);
      discGeo.rotateX(Math.PI * 0.5);
      discGeo.scale(1.0, 1.0, 0.34);
      // Planar radial UVs on front face so Fibonacci spiral maps cleanly center-out
      const dPos = discGeo.attributes.position;
      const dUv = discGeo.attributes.uv;
      for (let v = 0; v < dPos.count; v++) {
        dUv.setXY(
          v,
          THREE.MathUtils.clamp(0.5 + dPos.getX(v) / (discR * 2.02), 0.01, 0.99),
          THREE.MathUtils.clamp(0.5 + dPos.getY(v) / (discR * 2.02), 0.01, 0.99)
        );
      }
      dUv.needsUpdate = true;
      const discMesh = new THREE.Mesh(discGeo, discMat);
      discMesh.position.z = 0.02;
      nodPivot.add(discMesh);

      // 3D Fibonacci golden-angle pollen floret beads ringing the outer perimeter of the seed disc
      const beadCount = 42;
      const pollenInst = new THREE.InstancedMesh(pollenBeadGeo, pollenMat, beadCount);
      pollenInst.frustumCulled = false;
      const pDummy = new THREE.Object3D();
      for (let b = 0; b < beadCount; b++) {
        const frac = 0.56 + (b / beadCount) * 0.42;
        const rad = Math.sqrt(frac) * discR * 0.96;
        const ang = b * goldenAngle;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        const zDome = Math.sqrt(Math.max(0.0, 1.0 - Math.min(0.98, (rad / discR) * (rad / discR)))) * discR * 0.34;
        pDummy.position.set(px, py, 0.035 + zDome);
        pDummy.scale.setScalar((0.78 + 0.45 * (b % 3) * 0.5) * sp.headR);
        pDummy.updateMatrix();
        pollenInst.setMatrixAt(b, pDummy.matrix);
      }
      pollenInst.instanceMatrix.needsUpdate = true;
      nodPivot.add(pollenInst);

      // Double staggered crown of translucent sunlit golden petals (outer 18 + inner 16 = 34 petals)
      const outerCount = 18;
      const innerCount = 16;
      const outerPetalInst = new THREE.InstancedMesh(petalGeo, petalMatOuter, outerCount);
      const innerPetalInst = new THREE.InstancedMesh(petalGeo, petalMatInner, innerCount);
      outerPetalInst.frustumCulled = false;
      innerPetalInst.frustumCulled = false;

      for (let p = 0; p < outerCount; p++) {
        const ang = (p / outerCount) * Math.PI * 2 + Math.sin(p * 3.1 + i) * 0.04;
        pDummy.position.set(Math.cos(ang) * discR * 0.86, Math.sin(ang) * discR * 0.86, -0.02);
        pDummy.rotation.set(0, 0, ang - Math.PI * 0.5);
        pDummy.rotateX(sp.petalCup * 0.65 - 0.14 + Math.sin(p * 2.3 + i) * 0.07);
        const pLen = sp.headR * (0.76 + Math.sin(p * 4.7 + i) * 0.06);
        const pWid = sp.headR * 0.78;
        pDummy.scale.set(pWid, pLen, sp.headR * 0.75);
        pDummy.updateMatrix();
        outerPetalInst.setMatrixAt(p, pDummy.matrix);
      }
      outerPetalInst.instanceMatrix.needsUpdate = true;

      for (let p = 0; p < innerCount; p++) {
        const ang = ((p + 0.5) / innerCount) * Math.PI * 2 + Math.cos(p * 2.7 + i) * 0.05;
        pDummy.position.set(Math.cos(ang) * discR * 0.82, Math.sin(ang) * discR * 0.82, 0.03);
        pDummy.rotation.set(0, 0, ang - Math.PI * 0.5);
        pDummy.rotateX(sp.petalCup * 0.95 + 0.14 + Math.cos(p * 3.1 + i) * 0.08);
        const pLen = sp.headR * (0.64 + Math.cos(p * 5.3 + i) * 0.05);
        const pWid = sp.headR * 0.70;
        pDummy.scale.set(pWid, pLen, sp.headR * 0.70);
        pDummy.updateMatrix();
        innerPetalInst.setMatrixAt(p, pDummy.matrix);
      }
      innerPetalInst.instanceMatrix.needsUpdate = true;

      nodPivot.add(outerPetalInst, innerPetalInst);
      swayPivot.add(nodPivot);
      this.sunflowersGroup.add(swayPivot);

      this.sunflowerPlants.push({
        id: i,
        spec: sp,
        swayPivot,
        nodPivot,
        headLocal: topPt.clone(),
        worldHead: new THREE.Vector3(sp.baseX + topPt.x, sp.baseY + topPt.y, sp.baseZ + topPt.z),
        nodCurrent: 0.0,
        nodTarget: 0.0,
        visitorId: -1,
        beeVisitorId: -1,
      });
    }

    // ---- 3 JEWEL-THROATED 3D HUMMINGBIRDS LIVING IN THE SUNFLOWER GROVE ----
    const humBodyGeo = new THREE.CapsuleGeometry(0.11, 0.28, 8, 12);
    humBodyGeo.rotateZ(Math.PI * 0.5);
    const humHeadGeo = new THREE.SphereGeometry(0.095, 12, 10);
    const humGorgetGeo = new THREE.SphereGeometry(0.086, 10, 8);
    humGorgetGeo.scale(1.05, 0.95, 0.92);
    const humEyeGeo = new THREE.SphereGeometry(0.020, 6, 6);
    const beakCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.28, 0.06, 0),
      new THREE.Vector3(0.46, 0.055, 0),
      new THREE.Vector3(0.64, 0.032, 0),
    ]);
    const humBeakGeo = new THREE.TubeGeometry(beakCurve, 10, 0.013, 6, false);
    const tailBladeGeo = new THREE.ConeGeometry(0.052, 0.34, 5);
    tailBladeGeo.rotateZ(Math.PI * 0.5);
    tailBladeGeo.scale(1.0, 0.25, 1.0);

    const humWingMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: humWingTex,
      color: new THREE.Color('#f1f5f9'),
      emissive: new THREE.Color('#94a3b8'),
      emissiveIntensity: 0.32,
      roughness: 0.22,
      metalness: 0.16,
      iridescence: 0.85,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.64);

    const beakMat = registerSfMat(new THREE.MeshStandardMaterial({
      color: new THREE.Color('#18181b'),
      roughness: 0.30,
      metalness: 0.45,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.94);

    const humSpecies = [
      { key: 'rubyThroat',    backHex: '#10b981', gorgetHex: '#e11d48', gorgetEm: '#9f1239', bellyHex: '#ecfdf5', tailHex: '#065f46', scale: 0.96, startFlower: 1 },
      { key: 'sapphireJewel', backHex: '#0d9488', gorgetHex: '#2563eb', gorgetEm: '#1d4ed8', bellyHex: '#e0f2fe', tailHex: '#1e3a8a', scale: 0.92, startFlower: 3 },
      { key: 'annasRose',     backHex: '#65a30d', gorgetHex: '#db2777', gorgetEm: '#9d174d', bellyHex: '#fef3c7', tailHex: '#3f6212', scale: 0.90, startFlower: 0 },
    ];

    this.hummingbirds = [];
    for (let h = 0; h < humSpecies.length; h++) {
      const hs = humSpecies[h];
      const backMat = registerSfMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(hs.backHex),
        emissive: new THREE.Color(hs.tailHex),
        emissiveIntensity: 0.42,
        roughness: 0.24,
        metalness: 0.72,
        clearcoat: 0.85,
        iridescence: 0.95,
        iridescenceIOR: 1.45,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }), 0.95);

      const gorgetMat = registerSfMat(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(hs.gorgetHex),
        emissive: new THREE.Color(hs.gorgetEm),
        emissiveIntensity: 0.76,
        roughness: 0.16,
        metalness: 0.86,
        clearcoat: 1.0,
        iridescence: 1.0,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }), 0.96);

      const bellyMat = registerSfMat(new THREE.MeshStandardMaterial({
        color: new THREE.Color(hs.bellyHex),
        emissive: new THREE.Color(hs.backHex),
        emissiveIntensity: 0.18,
        roughness: 0.55,
        metalness: 0.15,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }), 0.90);

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      const bodyGroup = new THREE.Group();
      root.add(bodyGroup);

      const torso = new THREE.Mesh(humBodyGeo, backMat);
      torso.scale.set(1.0, 0.92, 0.88);
      const belly = new THREE.Mesh(humBodyGeo, bellyMat);
      belly.position.set(0.01, -0.042, 0);
      belly.scale.set(0.84, 0.68, 0.76);
      const head = new THREE.Mesh(humHeadGeo, backMat);
      head.position.set(0.22, 0.065, 0);
      const gorget = new THREE.Mesh(humGorgetGeo, gorgetMat);
      gorget.position.set(0.22, 0.012, 0);
      const eyeR = new THREE.Mesh(humEyeGeo, beakMat);
      eyeR.position.set(0.27, 0.095, 0.068);
      const eyeL = new THREE.Mesh(humEyeGeo, beakMat);
      eyeL.position.set(0.27, 0.095, -0.068);
      const beak = new THREE.Mesh(humBeakGeo, beakMat);

      // Fanned 3-blade swallowtail on a tailPivot for gentle hovering balance bobs
      const tailPivot = new THREE.Group();
      tailPivot.position.set(-0.20, -0.03, 0);
      for (const [tz, ry] of [[0, 0], [0.04, 0.24], [-0.04, -0.24]]) {
        const blade = new THREE.Mesh(tailBladeGeo, backMat);
        blade.position.set(-0.15, 0, tz);
        blade.rotation.y = ry;
        tailPivot.add(blade);
      }

      // Articulated gossamer wings
      const rightWingPivot = new THREE.Group();
      rightWingPivot.position.set(0.05, 0.055, 0.075);
      rightWingPivot.add(new THREE.Mesh(humWingGeo, humWingMat));

      const leftWingPivot = new THREE.Group();
      leftWingPivot.position.set(0.05, 0.055, -0.075);
      const lwMesh = new THREE.Mesh(humWingGeo, humWingMat);
      lwMesh.scale.z = -1;
      leftWingPivot.add(lwMesh);

      bodyGroup.add(torso, belly, head, gorget, eyeR, eyeL, beak, tailPivot, rightWingPivot, leftWingPivot);
      root.scale.setScalar(hs.scale);
      this.sunflowersGroup.add(root);

      const startFl = this.sunflowerPlants[hs.startFlower];
      startFl.visitorId = h;
      const initPos = new THREE.Vector3(
        startFl.worldHead.x + (h % 2 === 0 ? 1.15 : -1.15),
        startFl.worldHead.y + 0.55,
        startFl.worldHead.z + 1.05
      );

      const initCtrl = initPos.clone().add(new THREE.Vector3(h === 2 ? -2.2 : 0.8, 1.3, 0.7));
      const initTarget = h === 2
        ? new THREE.Vector3(-4.2, 2.8, -5.8)
        : initPos.clone();

      this.hummingbirds.push({
        id: h,
        root,
        bodyGroup,
        tailPivot,
        rightWingPivot,
        leftWingPivot,
        pos: initPos.clone(),
        vel: new THREE.Vector3(0, 0, 0),
        startPos: initPos.clone(),
        ctrlPos: initCtrl,
        targetPos: initTarget,
        mode: h === 0 ? 'hoverSip' : (h === 1 ? 'transit' : 'cruise'),
        modeTime: h * 1.1,
        modeDur: h === 0 ? 5.8 : (h === 1 ? 3.8 : 5.2),
        targetFlowerIdx: hs.startFlower,
        curYaw: h % 2 === 0 ? Math.PI : 0,
        curPitch: 0.35,
        curRoll: 0,
        wingRate: 19.5 + h * 2.2,
        phase: h * 2.1,
      });
    }

    // ---- 3 SCULPTED 3D HONEY BEES FORAGING ALONGSIDE THE HUMMINGBIRDS ----
    const createBeeAbdomenTexture = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');
      // Rich sunlit honey-gold base
      const baseGrad = ctx.createLinearGradient(0, 0, 0, 128);
      baseGrad.addColorStop(0.0, '#f59e0b');
      baseGrad.addColorStop(0.35, '#fbbf24');
      baseGrad.addColorStop(0.75, '#d97706');
      baseGrad.addColorStop(1.0, '#1c1208');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, 256, 128);

      // Authentic velvety dark espresso-black honeybee abdominal bands + dark tapered tail tip
      const bands = [
        { y: 14, h: 15 },
        { y: 42, h: 17 },
        { y: 72, h: 18 },
        { y: 100, h: 28 },
      ];
      for (const b of bands) {
        const bg = ctx.createLinearGradient(0, b.y - 3, 0, b.y + b.h + 3);
        bg.addColorStop(0.0, 'rgba(32, 20, 10, 0.0)');
        bg.addColorStop(0.18, 'rgba(24, 15, 7, 0.94)');
        bg.addColorStop(0.82, 'rgba(18, 11, 5, 0.96)');
        bg.addColorStop(1.0, 'rgba(32, 20, 10, 0.0)');
        ctx.fillStyle = bg;
        ctx.fillRect(0, b.y - 3, 256, b.h + 6);
      }

      // Delicate golden fuzz striations across segments so the abdomen feels plush
      for (let i = 0; i < 220; i++) {
        const fx = (i * 53) % 256;
        const fy = (i * 29) % 102;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(254, 240, 138, 0.34)' : 'rgba(245, 158, 11, 0.22)';
        ctx.fillRect(fx, fy, 2.2, 4.5);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    const createBeeWingTexture = () => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 128, 128);

      // Translucent pearlescent amber-tinted membrane
      const mg = ctx.createRadialGradient(54, 112, 8, 64, 58, 72);
      mg.addColorStop(0.0, 'rgba(255, 250, 232, 0.78)');
      mg.addColorStop(0.55, 'rgba(235, 246, 255, 0.44)');
      mg.addColorStop(0.85, 'rgba(254, 243, 199, 0.36)');
      mg.addColorStop(1.0, 'rgba(255, 255, 255, 0.08)');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, 128, 128);

      // Delicate amber-brown insect venation
      ctx.strokeStyle = 'rgba(180, 120, 48, 0.52)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(56, 122);
      ctx.quadraticCurveTo(82, 74, 72, 16);
      ctx.stroke();

      ctx.lineWidth = 1.25;
      ctx.strokeStyle = 'rgba(160, 110, 52, 0.40)';
      for (const [cx, cy, ex, ey] of [
        [68, 88, 36, 56],
        [72, 66, 38, 34],
        [74, 48, 52, 18],
        [66, 92, 92, 62],
        [72, 62, 94, 34],
      ]) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const buildBeeWingGeo = () => {
      const sh = new THREE.Shape();
      sh.moveTo(0.02, 0.0);
      sh.bezierCurveTo(0.11, 0.08, 0.12, 0.27, 0.02, 0.38);
      sh.bezierCurveTo(-0.08, 0.35, -0.12, 0.16, -0.03, 0.0);
      sh.closePath();
      const geo = new THREE.ShapeGeometry(sh, 10);
      normalizeShapeUVs(geo);
      geo.rotateX(Math.PI * 0.5);
      geo.computeVertexNormals();
      return geo;
    };

    // Tapered honeybee abdomen (Lathe along Y rotated so +X = waist, -X = pointed stinger tip)
    const beeAbdPts = [
      new THREE.Vector2(0.004, -0.165),
      new THREE.Vector2(0.038, -0.135),
      new THREE.Vector2(0.074, -0.075),
      new THREE.Vector2(0.092, -0.005),
      new THREE.Vector2(0.084,  0.068),
      new THREE.Vector2(0.048,  0.118),
      new THREE.Vector2(0.014,  0.132),
    ];
    const beeAbdomenGeo = new THREE.LatheGeometry(beeAbdPts, 18);
    beeAbdomenGeo.rotateZ(-Math.PI * 0.5);

    const beeThoraxGeo = new THREE.SphereGeometry(0.084, 12, 10);
    beeThoraxGeo.scale(1.12, 0.98, 0.94);
    const beeHeadGeo = new THREE.SphereGeometry(0.062, 12, 10);
    beeHeadGeo.scale(0.84, 0.96, 1.04);
    const beeEyeGeo = new THREE.SphereGeometry(0.026, 8, 6);
    beeEyeGeo.scale(0.68, 1.35, 0.65);
    const beeWingGeo = buildBeeWingGeo();
    const beeLegGeo = new THREE.CylinderGeometry(0.007, 0.005, 0.10, 5);
    const beePollenSacGeo = new THREE.SphereGeometry(0.025, 8, 6);
    const beeAntCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.045, 0.028, 0.024),
      new THREE.Vector3(0.085, 0.012, 0.048),
    ]);
    const beeAntGeoR = new THREE.TubeGeometry(beeAntCurveR, 7, 0.0055, 5, false);
    const beeAntCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.0, 0.0),
      new THREE.Vector3(0.045, 0.028, -0.024),
      new THREE.Vector3(0.085, 0.012, -0.048),
    ]);
    const beeAntGeoL = new THREE.TubeGeometry(beeAntCurveL, 7, 0.0055, 5, false);

    const beeAbdomenTex = createBeeAbdomenTexture();
    const beeWingTex = createBeeWingTexture();

    const beeAbdomenMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: beeAbdomenTex,
      color: 0xffffff,
      emissive: new THREE.Color('#92400e'),
      emissiveIntensity: 0.34,
      roughness: 0.62,
      metalness: 0.05,
      sheen: 0.68,
      sheenColor: new THREE.Color('#fef08a'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.96);

    const beeThoraxMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e29a1e'),
      emissive: new THREE.Color('#92400e'),
      emissiveIntensity: 0.36,
      roughness: 0.72,
      metalness: 0.04,
      sheen: 0.85,
      sheenColor: new THREE.Color('#fde68a'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.96);

    const beeChitinMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#1c140e'),
      emissive: new THREE.Color('#271a0c'),
      emissiveIntensity: 0.20,
      roughness: 0.24,
      metalness: 0.22,
      clearcoat: 0.75,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.96);

    const beeWingMat = registerSfMat(new THREE.MeshPhysicalMaterial({
      map: beeWingTex,
      color: new THREE.Color('#fffbeb'),
      emissive: new THREE.Color('#fef3c7'),
      emissiveIntensity: 0.38,
      roughness: 0.18,
      metalness: 0.12,
      iridescence: 0.90,
      iridescenceIOR: 1.38,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }), 0.66);

    const beeSpecs = [
      { scale: 0.96, startFlower: 2, startMode: 'forage',   wingRate: 30.0, phase: 0.5 },
      { scale: 0.88, startFlower: 4, startMode: 'forage',   wingRate: 33.5, phase: 2.6 },
      { scale: 0.92, startFlower: 0, startMode: 'bobDrift', wingRate: 31.8, phase: 4.7 },
    ];

    this.honeyBees = [];
    for (let b = 0; b < beeSpecs.length; b++) {
      const bs = beeSpecs[b];
      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      const bodyGroup = new THREE.Group();
      root.add(bodyGroup);

      // Composite honey bee: striped abdomen + fuzzy amber thorax + dark head + eyes + antennae + pollen legs + coupled wings
      const abdomen = new THREE.Mesh(beeAbdomenGeo, beeAbdomenMat);
      abdomen.position.set(-0.145, -0.012, 0);
      abdomen.rotation.z = 0.12; // Classic gently tucked honeybee posture

      const thorax = new THREE.Mesh(beeThoraxGeo, beeThoraxMat);
      thorax.position.set(0.035, 0.010, 0);

      const head = new THREE.Mesh(beeHeadGeo, beeChitinMat);
      head.position.set(0.145, 0.002, 0);

      const eyeR = new THREE.Mesh(beeEyeGeo, beeChitinMat);
      eyeR.position.set(0.155, 0.012, 0.052);
      const eyeL = new THREE.Mesh(beeEyeGeo, beeChitinMat);
      eyeL.position.set(0.155, 0.012, -0.052);

      const antR = new THREE.Mesh(beeAntGeoR, beeChitinMat);
      antR.position.set(0.182, 0.025, 0.018);
      const antL = new THREE.Mesh(beeAntGeoL, beeChitinMat);
      antL.position.set(0.182, 0.025, -0.018);

      // Dangling hind legs with golden pollen baskets (corbiculae)
      const legR = new THREE.Mesh(beeLegGeo, beeChitinMat);
      legR.position.set(-0.025, -0.082, 0.042);
      legR.rotation.set(0.28, 0, -0.42);
      const legL = new THREE.Mesh(beeLegGeo, beeChitinMat);
      legL.position.set(-0.025, -0.082, -0.042);
      legL.rotation.set(-0.28, 0, -0.42);
      const pollenR = new THREE.Mesh(beePollenSacGeo, pollenMat);
      pollenR.position.set(-0.045, -0.105, 0.050);
      const pollenL = new THREE.Mesh(beePollenSacGeo, pollenMat);
      pollenL.position.set(-0.045, -0.105, -0.050);

      // Articulated coupled forewing + hindwing pivots
      const rightWingPivot = new THREE.Group();
      rightWingPivot.position.set(0.030, 0.075, 0.042);
      const rFore = new THREE.Mesh(beeWingGeo, beeWingMat);
      rFore.rotation.y = -0.22;
      const rHind = new THREE.Mesh(beeWingGeo, beeWingMat);
      rHind.position.set(-0.045, -0.004, 0.0);
      rHind.scale.setScalar(0.68);
      rHind.rotation.y = -0.45;
      rightWingPivot.add(rFore, rHind);

      const leftWingPivot = new THREE.Group();
      leftWingPivot.position.set(0.030, 0.075, -0.042);
      const lFore = new THREE.Mesh(beeWingGeo, beeWingMat);
      lFore.scale.z = -1;
      lFore.rotation.y = 0.22;
      const lHind = new THREE.Mesh(beeWingGeo, beeWingMat);
      lHind.position.set(-0.045, -0.004, 0.0);
      lHind.scale.set(0.68, 0.68, -0.68);
      lHind.rotation.y = 0.45;
      leftWingPivot.add(lFore, lHind);

      bodyGroup.add(
        abdomen, thorax, head, eyeR, eyeL, antR, antL,
        legR, legL, pollenR, pollenL, rightWingPivot, leftWingPivot
      );
      root.scale.setScalar(bs.scale);
      this.sunflowersGroup.add(root);

      const startFl = this.sunflowerPlants[bs.startFlower];
      if (bs.startMode === 'forage') {
        startFl.beeVisitorId = b;
      }
      const initPos = new THREE.Vector3(
        startFl.worldHead.x + (b % 2 === 0 ? -0.35 : 0.35),
        startFl.worldHead.y + (bs.startMode === 'bobDrift' ? 1.35 : 0.15),
        startFl.worldHead.z + 0.55
      );
      const initTarget = bs.startMode === 'bobDrift'
        ? new THREE.Vector3(-4.0 + b * 2.5, 0.85, -5.8)
        : initPos.clone();
      const initCtrl = initPos.clone().lerp(initTarget, 0.5).add(new THREE.Vector3(0, 0.95, 0.85));

      this.honeyBees.push({
        id: b,
        root,
        bodyGroup,
        rightWingPivot,
        leftWingPivot,
        pos: initPos.clone(),
        startPos: initPos.clone(),
        ctrlPos: initCtrl,
        targetPos: initTarget,
        mode: bs.startMode,
        modeTime: b * 1.4,
        modeDur: bs.startMode === 'forage' ? (5.4 + b * 1.1) : 4.6,
        targetFlowerIdx: bs.startFlower,
        forageAngle: b * 2.1,
        forageDir: b % 2 === 0 ? 1 : -1,
        curYaw: b % 2 === 0 ? 0.4 : -2.6,
        curPitch: 0.08,
        curRoll: 0.0,
        wingRate: bs.wingRate,
        phase: bs.phase,
      });
    }

    this.sunflowersGroup.visible = false;
    this.scene.add(this.sunflowersGroup);
    return this.sunflowersGroup;
  },

  update({ dt: safeDt, t, weight: wSunflowers, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    for (let m = 0; m < this.sfMaterials.length; m++) {
      this.sfMaterials[m].mat.opacity = wSunflowers * this.sfMaterials[m].maxOp;
    }

    // 1. Update grounded sunflowers swaying gently in asynchronous summer breezes + nectar visit nods
    for (let i = 0; i < this.sunflowerPlants.length; i++) {
      const pl = this.sunflowerPlants[i];
      const sp = pl.spec;
      const swayZ = Math.sin(t * sp.swayFreq + sp.phase) * sp.swayAmp
        + Math.sin(t * sp.swayFreq * 1.7 + sp.phase * 0.6) * sp.swayAmp * 0.35;
      const swayX = Math.cos(t * sp.swayFreq * 0.82 + sp.phase) * sp.swayAmp * 0.45;

      pl.swayPivot.position.set(sp.baseX * stageScaleX, sp.baseY, sp.baseZ);
      pl.swayPivot.rotation.set(swayX, 0, swayZ);

      // Smooth damped nectar-visit nod on the bloom head
      pl.nodCurrent = THREE.MathUtils.damp(pl.nodCurrent, pl.nodTarget, 3.2, safeDt);
      pl.nodTarget = THREE.MathUtils.damp(pl.nodTarget, 0.0, 2.2, safeDt);
      pl.nodPivot.rotation.set(
        sp.pitch + pl.nodCurrent + Math.sin(t * 0.35 + sp.phase) * 0.035,
        sp.yaw + Math.cos(t * 0.24 + sp.phase) * 0.045,
        Math.sin(t * 0.28 + sp.phase) * 0.03
      );

      // Compute live world position of bloom head cleanly without allocations
      const sinZ = Math.sin(swayZ);
      const cosZ = Math.cos(swayZ);
      const lx = pl.headLocal.x;
      const ly = pl.headLocal.y;
      const lz = pl.headLocal.z;
      pl.worldHead.set(
        sp.baseX * stageScaleX + (lx * cosZ - ly * sinZ),
        sp.baseY + (lx * sinZ + ly * cosZ),
        sp.baseZ + lz + ly * Math.sin(swayX)
      );
    }

    // 2. Living Hummingbird Nectar-Visit Choreography (hoverSip -> cruise -> transit -> hoverSip)
    const pickNextFlower = (hb) => {
      const free = [];
      for (let f = 0; f < this.sunflowerPlants.length; f++) {
        if (f !== hb.targetFlowerIdx && this.sunflowerPlants[f].visitorId === -1) {
          free.push(f);
        }
      }
      if (free.length === 0) {
        for (let f = 0; f < this.sunflowerPlants.length; f++) {
          if (this.sunflowerPlants[f].visitorId === -1) free.push(f);
        }
      }
      const chosenIdx = free.length > 0
        ? free[Math.floor(Math.random() * free.length)]
        : (hb.targetFlowerIdx + 1) % this.sunflowerPlants.length;
      if (hb.targetFlowerIdx >= 0 && this.sunflowerPlants[hb.targetFlowerIdx].visitorId === hb.id) {
        this.sunflowerPlants[hb.targetFlowerIdx].visitorId = -1;
      }
      hb.targetFlowerIdx = chosenIdx;
      this.sunflowerPlants[chosenIdx].visitorId = hb.id;
      return chosenIdx;
    };

    for (let h = 0; h < this.hummingbirds.length; h++) {
      const hb = this.hummingbirds[h];
      hb.modeTime += safeDt;
      const fl = this.sunflowerPlants[hb.targetFlowerIdx];
      // Hover point positioned cleanly in front & slightly to the side of the Fibonacci seed head
      const sideSign = hb.id % 2 === 0 ? 1 : -1;
      const hoverX = fl.worldHead.x + sideSign * (fl.spec.headR * 0.58 + 0.36);
      const hoverY = fl.worldHead.y + fl.spec.headR * 0.12;
      const hoverZ = fl.worldHead.z + fl.spec.headR * 0.72 + 0.62;

      if (hb.mode === 'hoverSip') {
        const frac = THREE.MathUtils.clamp(hb.modeTime / hb.modeDur, 0.0, 1.0);
        // 2 delicate sipping dips forward toward the golden pollen ring, gently nodding the flower!
        const sipWave = Math.sin(frac * Math.PI * 4.0);
        const sipDip = Math.max(0.0, sipWave) * Math.sin(frac * Math.PI);
        const tx = THREE.MathUtils.lerp(hoverX, fl.worldHead.x + sideSign * 0.52, sipDip * 0.42);
        const ty = hoverY + Math.sin(t * 3.1 + hb.phase) * 0.07 - sipDip * 0.08;
        const tz = THREE.MathUtils.lerp(hoverZ, fl.worldHead.z + 0.82, sipDip * 0.36);

        hb.pos.x = THREE.MathUtils.damp(hb.pos.x, tx, 4.2, safeDt);
        hb.pos.y = THREE.MathUtils.damp(hb.pos.y, ty, 4.2, safeDt);
        hb.pos.z = THREE.MathUtils.damp(hb.pos.z, tz, 4.2, safeDt);

        if (sipDip > 0.25) {
          fl.nodTarget = Math.max(fl.nodTarget, sipDip * 0.13);
        }

        // Face the bloom head directly while hovering upright
        const dx = fl.worldHead.x - hb.pos.x;
        const dz = fl.worldHead.z - hb.pos.z;
        const targetYaw = Math.atan2(-dz, dx);
        let yd = targetYaw - hb.curYaw;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        hb.curYaw += yd * (1.0 - Math.exp(-5.0 * safeDt));
        hb.curPitch = THREE.MathUtils.damp(hb.curPitch, 0.38 - sipDip * 0.22, 4.5, safeDt);
        hb.curRoll = THREE.MathUtils.damp(hb.curRoll, Math.sin(t * 2.4 + hb.phase) * 0.08, 4.0, safeDt);

        if (hb.modeTime >= hb.modeDur) {
          // Pull back cleanly into a graceful sunlit aerial cruise arc
          hb.mode = 'cruise';
          hb.modeTime = 0;
          hb.modeDur = 4.6 + Math.random() * 2.8;
          hb.startPos.copy(hb.pos);
          const destX = (-10.2 + Math.random() * 16.5) * stageScaleX;
          const destY = 1.6 + Math.random() * 2.5;
          const destZ = -5.4 - Math.random() * 2.6;
          hb.targetPos.set(destX, destY, destZ);
          hb.ctrlPos.set(
            (hb.startPos.x + destX) * 0.5 + (Math.random() - 0.5) * 2.8,
            Math.max(hb.startPos.y, destY) + 1.4,
            (hb.startPos.z + destZ) * 0.5 + 0.9
          );
          if (fl.visitorId === hb.id) fl.visitorId = -1;
        }
      } else if (hb.mode === 'cruise' || hb.mode === 'transit') {
        const frac = THREE.MathUtils.clamp(hb.modeTime / hb.modeDur, 0.0, 1.0);
        const u = THREE.MathUtils.smootherstep(frac, 0.0, 1.0);
        if (hb.mode === 'transit') {
          hb.targetPos.set(hoverX, hoverY, hoverZ);
        }
        // Quadratic Bézier flight arc (smooth, graceful acceleration & deceleration)
        const inv = 1.0 - u;
        const nx = inv * inv * hb.startPos.x + 2 * inv * u * hb.ctrlPos.x + u * u * hb.targetPos.x;
        const ny = inv * inv * hb.startPos.y + 2 * inv * u * hb.ctrlPos.y + u * u * hb.targetPos.y;
        const nz = inv * inv * hb.startPos.z + 2 * inv * u * hb.ctrlPos.z + u * u * hb.targetPos.z;

        const vx = (nx - hb.pos.x) / Math.max(safeDt, 0.008);
        const vy = (ny - hb.pos.y) / Math.max(safeDt, 0.008);
        const vz = (nz - hb.pos.z) / Math.max(safeDt, 0.008);
        hb.pos.set(nx, ny, nz);

        const horizSpd = Math.hypot(vx, vz);
        if (horizSpd > 0.12) {
          const targetYaw = Math.atan2(-vz, vx);
          let yd = targetYaw - hb.curYaw;
          while (yd > Math.PI) yd -= Math.PI * 2;
          while (yd < -Math.PI) yd += Math.PI * 2;
          hb.curYaw += yd * (1.0 - Math.exp(-5.5 * safeDt));
          const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, horizSpd) * 0.55, -0.45, 0.52);
          hb.curPitch = THREE.MathUtils.damp(hb.curPitch, targetPitch, 4.8, safeDt);
          hb.curRoll = THREE.MathUtils.damp(hb.curRoll, THREE.MathUtils.clamp(yd * 0.45, -0.35, 0.35), 4.0, safeDt);
        }

        if (hb.modeTime >= hb.modeDur) {
          if (hb.mode === 'cruise') {
            const nextIdx = pickNextFlower(hb);
            const nFl = this.sunflowerPlants[nextIdx];
            const ns = hb.id % 2 === 0 ? 1 : -1;
            hb.mode = 'transit';
            hb.modeTime = 0;
            hb.modeDur = 3.2 + Math.random() * 1.8;
            hb.startPos.copy(hb.pos);
            hb.targetPos.set(
              nFl.worldHead.x + ns * (nFl.spec.headR * 0.58 + 0.36),
              nFl.worldHead.y + nFl.spec.headR * 0.12,
              nFl.worldHead.z + nFl.spec.headR * 0.72 + 0.62
            );
            hb.ctrlPos.set(
              (hb.startPos.x + hb.targetPos.x) * 0.5,
              Math.max(hb.startPos.y, hb.targetPos.y) + 1.15,
              Math.max(hb.startPos.z, hb.targetPos.z) + 0.75
            );
          } else {
            hb.mode = 'hoverSip';
            hb.modeTime = 0;
            hb.modeDur = 4.8 + Math.random() * 2.8;
          }
        }
      }

      hb.root.position.copy(hb.pos);
      hb.root.rotation.set(0, hb.curYaw, hb.curPitch);
      hb.bodyGroup.rotation.x = hb.curRoll + Math.cos(hb.curYaw) * 0.16;

      // Silky high-frequency figure-eight hummingbird wing shimmer & delicate tail balance fan
      const wPhase = t * hb.wingRate * Math.PI * 2 + hb.phase;
      const wingSweep = Math.sin(wPhase) * 0.68;
      const wingTwist = Math.cos(wPhase) * 0.24;
      hb.rightWingPivot.rotation.set(-wingSweep, wingTwist, 0.12);
      hb.leftWingPivot.rotation.set(wingSweep, -wingTwist, 0.12);
      hb.tailPivot.rotation.z = -0.22 + Math.sin(t * 4.5 + hb.phase) * 0.12;
    }

    // 3. Living Honey Bee Pollen-Foraging Choreography (forage -> bobDrift -> transit -> forage)
    const pickNextBeeFlower = (bee) => {
      const completelyFree = [];
      const beeFree = [];
      for (let f = 0; f < this.sunflowerPlants.length; f++) {
        const fl = this.sunflowerPlants[f];
        if (f !== bee.targetFlowerIdx && fl.beeVisitorId === -1) {
          beeFree.push(f);
          if (fl.visitorId === -1) completelyFree.push(f);
        }
      }
      const pool = completelyFree.length > 0 ? completelyFree : beeFree;
      const chosenIdx = pool.length > 0
        ? pool[Math.floor(Math.random() * pool.length)]
        : (bee.targetFlowerIdx + 1) % this.sunflowerPlants.length;
      if (bee.targetFlowerIdx >= 0 && this.sunflowerPlants[bee.targetFlowerIdx].beeVisitorId === bee.id) {
        this.sunflowerPlants[bee.targetFlowerIdx].beeVisitorId = -1;
      }
      bee.targetFlowerIdx = chosenIdx;
      this.sunflowerPlants[chosenIdx].beeVisitorId = bee.id;
      return chosenIdx;
    };

    for (let b = 0; b < this.honeyBees.length; b++) {
      const bee = this.honeyBees[b];
      bee.modeTime += safeDt;
      const fl = this.sunflowerPlants[bee.targetFlowerIdx];
      const discRingR = fl.spec.headR * 0.44;
      const forageX = fl.worldHead.x + Math.cos(bee.forageAngle) * discRingR;
      const forageY = fl.worldHead.y + Math.sin(bee.forageAngle) * discRingR;
      const forageZ = fl.worldHead.z + fl.spec.headR * 0.34 + 0.28;

      if (bee.mode === 'forage') {
        const frac = THREE.MathUtils.clamp(bee.modeTime / bee.modeDur, 0.0, 1.0);
        // Busy stop-and-go pollen gathering circling around the golden Fibonacci floret ring
        const pausePulse = 0.5 + 0.5 * Math.sin(t * 2.4 + bee.phase);
        bee.forageAngle += bee.forageDir * (0.28 + 0.65 * pausePulse) * safeDt;
        const dipIn = Math.max(0.0, Math.sin(t * 3.2 + bee.phase)) * Math.sin(frac * Math.PI);
        const tx = fl.worldHead.x + Math.cos(bee.forageAngle) * discRingR;
        const ty = fl.worldHead.y + Math.sin(bee.forageAngle) * discRingR + Math.sin(t * 5.2 + bee.phase) * 0.04;
        const tz = forageZ - dipIn * 0.14;

        bee.pos.x = THREE.MathUtils.damp(bee.pos.x, tx, 4.6, safeDt);
        bee.pos.y = THREE.MathUtils.damp(bee.pos.y, ty, 4.6, safeDt);
        bee.pos.z = THREE.MathUtils.damp(bee.pos.z, tz, 4.6, safeDt);

        if (dipIn > 0.45) {
          fl.nodTarget = Math.max(fl.nodTarget, dipIn * 0.055);
        }

        // Aim gently inward/tangent across the pollen ring as the bee gathers nectar
        const dx = fl.worldHead.x - bee.pos.x + Math.cos(bee.forageAngle + bee.forageDir * 1.1) * 0.35;
        const dz = (fl.worldHead.z - 0.15) - bee.pos.z;
        const targetYaw = Math.atan2(-dz, dx);
        let yd = targetYaw - bee.curYaw;
        while (yd > Math.PI) yd -= Math.PI * 2;
        while (yd < -Math.PI) yd += Math.PI * 2;
        bee.curYaw += yd * (1.0 - Math.exp(-5.2 * safeDt));
        bee.curPitch = THREE.MathUtils.damp(bee.curPitch, 0.14 - dipIn * 0.24, 4.5, safeDt);
        bee.curRoll = THREE.MathUtils.damp(bee.curRoll, Math.sin(t * 3.8 + bee.phase) * 0.12, 4.2, safeDt);

        if (bee.modeTime >= bee.modeDur) {
          // Drift off on a meandering, lazy bee-line arc to another bloom
          bee.mode = 'bobDrift';
          bee.modeTime = 0;
          bee.modeDur = 4.2 + Math.random() * 2.4;
          bee.startPos.copy(bee.pos);
          const destX = (-9.6 + Math.random() * 15.8) * stageScaleX;
          const destY = -0.8 + Math.random() * 3.4;
          const destZ = -5.2 - Math.random() * 2.4;
          bee.targetPos.set(destX, destY, destZ);
          bee.ctrlPos.set(
            (bee.startPos.x + destX) * 0.5 + (Math.random() - 0.5) * 2.4,
            (bee.startPos.y + destY) * 0.5 + 0.85 + Math.random() * 0.6,
            (bee.startPos.z + destZ) * 0.5 + 0.9
          );
          if (fl.beeVisitorId === bee.id) fl.beeVisitorId = -1;
        }
      } else if (bee.mode === 'bobDrift' || bee.mode === 'transit') {
        const frac = THREE.MathUtils.clamp(bee.modeTime / bee.modeDur, 0.0, 1.0);
        const u = THREE.MathUtils.smootherstep(frac, 0.0, 1.0);
        if (bee.mode === 'transit') {
          bee.targetPos.set(forageX, forageY, forageZ);
        }
        const inv = 1.0 - u;
        // Playful weaving buzz-wobble layered over the smooth quadratic Bézier flight path
        const weaveEnv = Math.sin(frac * Math.PI);
        const weaveX = Math.sin(t * 2.6 + bee.phase) * 0.22 * weaveEnv;
        const weaveY = Math.cos(t * 3.4 + bee.phase * 1.3) * 0.18 * weaveEnv;
        const nx = inv * inv * bee.startPos.x + 2 * inv * u * bee.ctrlPos.x + u * u * bee.targetPos.x + weaveX;
        const ny = inv * inv * bee.startPos.y + 2 * inv * u * bee.ctrlPos.y + u * u * bee.targetPos.y + weaveY;
        const nz = inv * inv * bee.startPos.z + 2 * inv * u * bee.ctrlPos.z + u * u * bee.targetPos.z;

        const vx = (nx - bee.pos.x) / Math.max(safeDt, 0.008);
        const vy = (ny - bee.pos.y) / Math.max(safeDt, 0.008);
        const vz = (nz - bee.pos.z) / Math.max(safeDt, 0.008);
        bee.pos.set(nx, ny, nz);

        const horizSpd = Math.hypot(vx, vz);
        if (horizSpd > 0.08) {
          const targetYaw = Math.atan2(-vz, vx);
          let yd = targetYaw - bee.curYaw;
          while (yd > Math.PI) yd -= Math.PI * 2;
          while (yd < -Math.PI) yd += Math.PI * 2;
          bee.curYaw += yd * (1.0 - Math.exp(-5.0 * safeDt));
          const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, horizSpd) * 0.45, -0.35, 0.42);
          bee.curPitch = THREE.MathUtils.damp(bee.curPitch, targetPitch, 4.4, safeDt);
          bee.curRoll = THREE.MathUtils.damp(bee.curRoll, THREE.MathUtils.clamp(yd * 0.42, -0.32, 0.32), 4.0, safeDt);
        }

        if (bee.modeTime >= bee.modeDur) {
          if (bee.mode === 'bobDrift') {
            const nextIdx = pickNextBeeFlower(bee);
            const nFl = this.sunflowerPlants[nextIdx];
            bee.forageAngle = Math.random() * Math.PI * 2;
            bee.forageDir = Math.random() < 0.5 ? 1 : -1;
            const nRingR = nFl.spec.headR * 0.44;
            bee.mode = 'transit';
            bee.modeTime = 0;
            bee.modeDur = 3.4 + Math.random() * 1.8;
            bee.startPos.copy(bee.pos);
            bee.targetPos.set(
              nFl.worldHead.x + Math.cos(bee.forageAngle) * nRingR,
              nFl.worldHead.y + Math.sin(bee.forageAngle) * nRingR,
              nFl.worldHead.z + nFl.spec.headR * 0.34 + 0.28
            );
            bee.ctrlPos.set(
              (bee.startPos.x + bee.targetPos.x) * 0.5 + (Math.random() - 0.5) * 1.4,
              Math.max(bee.startPos.y, bee.targetPos.y) + 0.85,
              Math.max(bee.startPos.z, bee.targetPos.z) + 0.72
            );
          } else {
            bee.mode = 'forage';
            bee.modeTime = 0;
            bee.modeDur = 5.2 + Math.random() * 3.0;
          }
        }
      }

      bee.root.position.copy(bee.pos);
      bee.root.rotation.set(0, bee.curYaw, bee.curPitch);
      bee.bodyGroup.rotation.x = bee.curRoll;

      // High-frequency buzzing translucent bee wing blur
      const bPhase = t * bee.wingRate * Math.PI * 2 + bee.phase;
      const bSweep = Math.sin(bPhase) * 0.78;
      const bTwist = Math.cos(bPhase) * 0.22;
      bee.rightWingPivot.rotation.set(-bSweep, bTwist, 0.16);
      bee.leftWingPivot.rotation.set(bSweep, -bTwist, 0.16);
    }
  },
};
