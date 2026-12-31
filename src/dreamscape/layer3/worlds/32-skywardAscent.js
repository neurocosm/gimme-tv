import * as THREE from 'three';

export default {
  id: 32,
  rootProp: "skywardGroup",

  init() {
    this.skywardGroup = new THREE.Group();
    this._skywardAge = 0;

    // Reusable scratch math objects (zero GC in render loop)
    this._skyPos = new THREE.Vector3();
    this._skyNextPos = new THREE.Vector3();
    this._skyVel = new THREE.Vector3();
    this._skyMoonTarget = new THREE.Vector3();
    this._skyUp = new THREE.Vector3(0, 1, 0);
    this._skyLookMat = new THREE.Matrix4();
    this._skyQuat = new THREE.Quaternion();
    this._skyRollQuat = new THREE.Quaternion();
    this._skyFwdAxis = new THREE.Vector3(0, 0, 1);

    // Stage groups (0..5) + per-craft material registries for silky stage & edge fades
    this.skywardStages = [];
    for (let s = 0; s < 6; s++) {
      const g = new THREE.Group();
      g.visible = false;
      this.skywardGroup.add(g);
      this.skywardStages.push(g);
    }

    const trackMat = (list, mat, maxOp = 0.96) => {
      mat.transparent = true;
      mat.opacity = 0.0;
      mat.depthWrite = false;
      mat.userData.maxOp = maxOp;
      list.push(mat);
      return mat;
    };

    // ------------------------------------------------------------
    // STAGE 1: BREEZE LEVEL — 3 Paper Airplanes, 1 Frisbee, 1 Boomerang
    // ------------------------------------------------------------
    const createPaperTex = (baseHex, ruled, accentHex) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, 256, 256);

      // Subtle paper fiber grain
      for (let i = 0; i < 650; i++) {
        const px = (i * 73) % 256;
        const py = (i * 41) % 256;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.18)';
        ctx.fillRect(px, py, 3, 1.5);
      }
      if (ruled) {
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.34)';
        ctx.lineWidth = 1.4;
        for (let y = 20; y < 256; y += 18) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(256, y);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.40)';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(38, 0);
        ctx.lineTo(38, 256);
        ctx.stroke();
      } else if (accentHex) {
        ctx.fillStyle = accentHex;
        ctx.fillRect(0, 206, 256, 16);
      }
      // Crisp center origami crease shadow
      const crease = ctx.createLinearGradient(118, 0, 138, 0);
      crease.addColorStop(0.0, 'rgba(0,0,0,0)');
      crease.addColorStop(0.5, 'rgba(30,41,59,0.16)');
      crease.addColorStop(1.0, 'rgba(0,0,0,0)');
      ctx.fillStyle = crease;
      ctx.fillRect(118, 0, 20, 256);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // Sculpted 3D Origami Dart Paper Airplane (+Z nose forward, +Y up, ±X wings)
    const buildPaperPlaneGeo = () => {
      // Crisp multi-panel origami dart: nose=(0,0,0.95), tail=-0.75, swept wings + folded central ventral keel + upturned tips
      const pos = new Float32Array([
        // Left upper wing panel
         0.00,  0.02,  0.95,  -0.06,  0.03, -0.70,  -0.78,  0.10, -0.68,
        // Left wingtip fold
         0.00,  0.02,  0.95,  -0.78,  0.10, -0.68,  -0.86,  0.22, -0.74,
        // Right upper wing panel
         0.00,  0.02,  0.95,   0.78,  0.10, -0.68,   0.06,  0.03, -0.70,
        // Right wingtip fold
         0.00,  0.02,  0.95,   0.86,  0.22, -0.74,   0.78,  0.10, -0.68,
        // Left ventral fuselage fold (keel side)
         0.00,  0.02,  0.95,   0.00, -0.24, -0.66,  -0.06,  0.03, -0.70,
        // Right ventral fuselage fold (keel side)
         0.00,  0.02,  0.95,   0.06,  0.03, -0.70,   0.00, -0.24, -0.66,
      ]);
      const uvs = new Float32Array([
        0.5, 0.98,  0.46, 0.08,  0.08, 0.08,
        0.5, 0.98,  0.08, 0.08,  0.02, 0.02,
        0.5, 0.98,  0.92, 0.08,  0.54, 0.08,
        0.5, 0.98,  0.98, 0.02,  0.92, 0.08,
        0.5, 0.98,  0.50, 0.06,  0.46, 0.08,
        0.5, 0.98,  0.54, 0.08,  0.50, 0.06,
      ]);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return geo;
    };

    const paperPlaneGeo = buildPaperPlaneGeo();
    const planePalette = [
      { base: '#f8fafc', ruled: true,  accent: null,      emissive: '#475569', scale: 1.05, rx: 7.4, ry: 2.9, z: -4.4, freq: 0.24, phase: 0.2 },
      { base: '#fef9c3', ruled: false, accent: '#f59e0b', emissive: '#78350f', scale: 0.92, rx: 6.8, ry: 2.6, z: -5.8, freq: 0.21, phase: 2.4 },
      { base: '#e0f2fe', ruled: false, accent: '#0284c7', emissive: '#0c4a6e', scale: 0.86, rx: 7.8, ry: 2.4, z: -6.9, freq: 0.27, phase: 4.5 },
    ];

    this.skyPaperPlanes = [];
    for (let i = 0; i < planePalette.length; i++) {
      const pp = planePalette[i];
      const mats = [];
      const tex = createPaperTex(pp.base, pp.ruled, pp.accent);
      const mat = trackMat(mats, new THREE.MeshStandardMaterial({
        map: tex,
        color: 0xffffff,
        emissive: new THREE.Color(pp.emissive),
        emissiveIntensity: 0.22,
        roughness: 0.68,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }), 0.96);

      const root = new THREE.Group();
      const body = new THREE.Mesh(paperPlaneGeo, mat);
      root.add(body);
      root.scale.setScalar(pp.scale);
      this.skywardStages[0].add(root);
      this.skyPaperPlanes.push({ root, mats, ...pp });
    }

    // Classic Molded Flying Frisbee (Cobalt Blue & Sunset Coral radial racing stripes + Headrick grip rings)
    const createFrisbeeTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 0, 256, 256);

      // Bold radial sunburst wedges so the spin is unmistakable and joyful
      ctx.save();
      ctx.translate(128, 128);
      for (let w = 0; w < 6; w++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, 126, (w * Math.PI) / 3, (w * Math.PI) / 3 + 0.36);
        ctx.closePath();
        ctx.fillStyle = w % 2 === 0 ? '#f97316' : '#fef08a';
        ctx.fill();
      }
      // Crisp white flight rings & center emblem
      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 102, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = 'rgba(255,255,255,0.52)';
      ctx.beginPath();
      ctx.arc(0, 0, 88, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();
      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const frisbeePts = [
      new THREE.Vector2(0.002,  0.115),
      new THREE.Vector2(0.32,   0.110),
      new THREE.Vector2(0.62,   0.092),
      new THREE.Vector2(0.76,   0.048),
      new THREE.Vector2(0.80,  -0.025),
      new THREE.Vector2(0.76,  -0.095),
      new THREE.Vector2(0.69,  -0.092),
      new THREE.Vector2(0.68,   0.020),
      new THREE.Vector2(0.42,   0.068),
      new THREE.Vector2(0.002,  0.075),
    ];
    const frisbeeGeo = new THREE.LatheGeometry(frisbeePts, 36);
    // Planar top-down UVs so concentric rings & radial stripes map cleanly across the disc face
    const fPos = frisbeeGeo.attributes.position;
    const fUv = frisbeeGeo.attributes.uv;
    for (let i = 0; i < fPos.count; i++) {
      fUv.setXY(
        i,
        THREE.MathUtils.clamp(0.5 + fPos.getX(i) / 1.65, 0.01, 0.99),
        THREE.MathUtils.clamp(0.5 + fPos.getZ(i) / 1.65, 0.01, 0.99)
      );
    }
    fUv.needsUpdate = true;

    const frisbeeMats = [];
    const frisbeeMat = trackMat(frisbeeMats, new THREE.MeshPhysicalMaterial({
      map: createFrisbeeTex(),
      color: 0xffffff,
      emissive: new THREE.Color('#1e3a8a'),
      emissiveIntensity: 0.24,
      roughness: 0.22,
      metalness: 0.06,
      clearcoat: 0.90,
      clearcoatRoughness: 0.14,
      side: THREE.DoubleSide,
    }), 0.97);
    const frisbeeRoot = new THREE.Group();
    const frisbeeSpin = new THREE.Mesh(frisbeeGeo, frisbeeMat);
    frisbeeRoot.add(frisbeeSpin);
    frisbeeRoot.scale.setScalar(0.95);
    this.skywardStages[0].add(frisbeeRoot);
    this.skyFrisbee = { root: frisbeeRoot, spinMesh: frisbeeSpin, mats: frisbeeMats };

    // Traditional Carved Eucalyptus Wood Boomerang with Classic Ochre/Cream/Terracotta Bands
    const createBoomerangTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 256, 128);
      g.addColorStop(0.0, '#7c2d12');
      g.addColorStop(0.45, '#b45309');
      g.addColorStop(0.85, '#9a3412');
      g.addColorStop(1.0, '#6c2710');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);

      // Rich wood-grain streaks
      ctx.strokeStyle = 'rgba(45, 18, 6, 0.30)';
      ctx.lineWidth = 1.6;
      for (let y = 4; y < 128; y += 7) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(80, y + Math.sin(y) * 5, 170, y - Math.cos(y) * 5, 256, y);
        ctx.stroke();
      }
      // Classic painted tip & elbow bands
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(28, 0, 12, 128);
      ctx.fillRect(214, 0, 12, 128);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(46, 0, 14, 128);
      ctx.fillRect(194, 0, 14, 128);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(118, 0, 20, 128);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const boomShape = new THREE.Shape();
    boomShape.moveTo(-0.78, -0.34);
    boomShape.quadraticCurveTo(-0.22,  0.34,  0.00,  0.36);
    boomShape.quadraticCurveTo( 0.22,  0.34,  0.78, -0.34);
    boomShape.quadraticCurveTo( 0.86, -0.44,  0.74, -0.50);
    boomShape.quadraticCurveTo( 0.64, -0.53,  0.54, -0.44);
    boomShape.quadraticCurveTo( 0.14,  0.06,  0.00,  0.08);
    boomShape.quadraticCurveTo(-0.14,  0.06, -0.54, -0.44);
    boomShape.quadraticCurveTo(-0.64, -0.53, -0.74, -0.50);
    boomShape.quadraticCurveTo(-0.86, -0.44, -0.78, -0.34);
    boomShape.closePath();

    const boomGeo = new THREE.ExtrudeGeometry(boomShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 3,
      curveSegments: 16,
    });
    boomGeo.center();
    const bPos = boomGeo.attributes.position;
    const bUv = boomGeo.attributes.uv;
    for (let i = 0; i < bPos.count; i++) {
      bUv.setXY(
        i,
        THREE.MathUtils.clamp((bPos.getX(i) + 0.86) / 1.72, 0.01, 0.99),
        THREE.MathUtils.clamp((bPos.getY(i) + 0.52) / 1.04, 0.01, 0.99)
      );
    }
    bUv.needsUpdate = true;

    const boomMats = [];
    const boomMat = trackMat(boomMats, new THREE.MeshPhysicalMaterial({
      map: createBoomerangTex(),
      color: 0xffffff,
      emissive: new THREE.Color('#7c2d12'),
      emissiveIntensity: 0.26,
      roughness: 0.36,
      metalness: 0.05,
      clearcoat: 0.65,
      clearcoatRoughness: 0.24,
    }), 0.97);
    const boomRoot = new THREE.Group();
    const boomSpin = new THREE.Mesh(boomGeo, boomMat);
    boomRoot.add(boomSpin);
    boomRoot.scale.setScalar(0.95);
    this.skywardStages[0].add(boomRoot);
    this.skyBoomerang = { root: boomRoot, spinMesh: boomSpin, mats: boomMats };

    // ------------------------------------------------------------
    // STAGE 2: THERMAL AIR — 3 Steered Delta-Wing Hang Gliders
    // ------------------------------------------------------------
    const createSailTex = (colA, colB, colC) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = colA;
      ctx.fillRect(0, 0, 256, 256);

      // Classic vivid chevron ripstop-nylon panels
      ctx.fillStyle = colB;
      ctx.beginPath();
      ctx.moveTo(128, 22);
      ctx.lineTo(256, 150);
      ctx.lineTo(256, 206);
      ctx.lineTo(128, 78);
      ctx.lineTo(0, 206);
      ctx.lineTo(0, 150);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = colC;
      ctx.beginPath();
      ctx.moveTo(128, 86);
      ctx.lineTo(256, 214);
      ctx.lineTo(256, 256);
      ctx.lineTo(128, 134);
      ctx.lineTo(0, 256);
      ctx.lineTo(0, 214);
      ctx.closePath();
      ctx.fill();

      // Subtle aerodynamic batten ribs
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.lineWidth = 2;
      for (const bx of [48, 82, 114, 142, 174, 208]) {
        ctx.beginPath();
        ctx.moveTo(bx, 10);
        ctx.lineTo(bx, 256);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    // Sculpted Cambered Rogallo Delta Wing (+Z nose forward, ±X wingspan = 3.2, trailing edge scalloped)
    const buildDeltaSailGeo = () => {
      const segU = 18;
      const segV = 10;
      const verts = [];
      const uvs = [];
      const indices = [];
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV; // 0 = nose, 1 = trailing edge
        for (let iu = 0; iu <= segU; iu++) {
          const u = iu / segU; // 0 = left tip, 0.5 = center keel, 1 = right tip
          const s = (u - 0.5) * 2.0; // -1..+1
          const absS = Math.abs(s);
          const halfSpan = 1.68;
          const x = s * halfSpan * (0.04 + 0.96 * v);
          // Swept leading edge + gentle curved swallow-tail trailing edge
          const zLead = 0.88 - absS * 1.48;
          const zTrail = -0.32 - absS * 0.62 + Math.sin(absS * Math.PI) * 0.20;
          const z = THREE.MathUtils.lerp(zLead, zTrail, v);
          // Natural Rogallo twin-lobe billow camber & slight anhedral wingtip droop
          const billow = Math.sin(absS * Math.PI) * Math.sin(v * Math.PI) * 0.20;
          const anhedral = -absS * absS * 0.14;
          const y = billow + anhedral;
          verts.push(x, y, z);
          uvs.push(u, 1.0 - v);
        }
      }
      const row = segU + 1;
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = iv * row + iu;
          const b = a + 1;
          const c = a + row;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    };

    const deltaSailGeo = buildDeltaSailGeo();
    const frameTubeGeo = (p1, p2, r = 0.018) => {
      const curve = new THREE.LineCurve3(p1, p2);
      return new THREE.TubeGeometry(curve, 2, r, 6, false);
    };
    const hgKeelGeo = frameTubeGeo(new THREE.Vector3(0, 0.02, 0.86), new THREE.Vector3(0, -0.02, -0.35), 0.020);
    const hgLeadLGeo = frameTubeGeo(new THREE.Vector3(0, 0.02, 0.86), new THREE.Vector3(-1.66, -0.14, -0.82), 0.020);
    const hgLeadRGeo = frameTubeGeo(new THREE.Vector3(0, 0.02, 0.86), new THREE.Vector3( 1.66, -0.14, -0.82), 0.020);
    const hgKingpostGeo = frameTubeGeo(new THREE.Vector3(0, 0.04, 0.18), new THREE.Vector3(0, 0.52, 0.12), 0.015);
    const hgDownLGeo = frameTubeGeo(new THREE.Vector3(0, 0.02, 0.22), new THREE.Vector3(-0.34, -0.56, 0.28), 0.014);
    const hgDownRGeo = frameTubeGeo(new THREE.Vector3(0, 0.02, 0.22), new THREE.Vector3( 0.34, -0.56, 0.28), 0.014);
    const hgBaseBarGeo = frameTubeGeo(new THREE.Vector3(-0.35, -0.56, 0.28), new THREE.Vector3(0.35, -0.56, 0.28), 0.015);
    const hgHarnessGeo = new THREE.CapsuleGeometry(0.082, 0.56, 6, 10);
    hgHarnessGeo.rotateX(Math.PI * 0.5);
    const hgHelmetGeo = new THREE.SphereGeometry(0.072, 10, 8);
    const hgVisorGeo = new THREE.SphereGeometry(0.062, 8, 6, 0, Math.PI, 0, Math.PI * 0.55);
    const hgArmGeo = new THREE.CylinderGeometry(0.018, 0.016, 0.34, 6);

    const gliderConfigs = [
      { colA: '#dc2626', colB: '#facc15', colC: '#f8fafc', suit: '#1e293b', helmet: '#f8fafc', dir:  1, baseY:  1.45, z: -4.8, speed: 1.55, scale: 1.04, phase: 0.0 },
      { colA: '#1d4ed8', colB: '#38bdf8', colC: '#fbbf24', suit: '#0f172a', helmet: '#f97316', dir: -1, baseY: -0.75, z: -6.2, speed: 1.38, scale: 0.94, phase: 2.2 },
      { colA: '#059669', colB: '#f97316', colC: '#fef3c7', suit: '#1e1b4b', helmet: '#fde047', dir:  1, baseY:  2.75, z: -7.6, speed: 1.25, scale: 0.86, phase: 4.1 },
    ];

    this.skyHangGliders = [];
    for (let i = 0; i < gliderConfigs.length; i++) {
      const gc = gliderConfigs[i];
      const mats = [];
      const sailMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        map: createSailTex(gc.colA, gc.colB, gc.colC),
        color: 0xffffff,
        emissive: new THREE.Color(gc.colA),
        emissiveIntensity: 0.24,
        roughness: 0.42,
        metalness: 0.05,
        sheen: 0.45,
        sheenColor: new THREE.Color('#ffffff'),
        side: THREE.DoubleSide,
      }), 0.94);

      const aluMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#cbd5e1'),
        emissive: new THREE.Color('#334155'),
        emissiveIntensity: 0.22,
        roughness: 0.28,
        metalness: 0.84,
      }), 0.96);

      const suitMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color(gc.suit),
        emissive: new THREE.Color('#0f172a'),
        emissiveIntensity: 0.18,
        roughness: 0.65,
        metalness: 0.12,
      }), 0.96);

      const helmetMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(gc.helmet),
        emissive: new THREE.Color(gc.helmet),
        emissiveIntensity: 0.20,
        roughness: 0.18,
        metalness: 0.12,
        clearcoat: 0.95,
      }), 0.97);

      const visorMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#0f172a'),
        roughness: 0.08,
        metalness: 0.85,
        clearcoat: 1.0,
      }), 0.97);

      const root = new THREE.Group();
      const wingGroup = new THREE.Group();
      wingGroup.add(
        new THREE.Mesh(deltaSailGeo, sailMat),
        new THREE.Mesh(hgKeelGeo, aluMat),
        new THREE.Mesh(hgLeadLGeo, aluMat),
        new THREE.Mesh(hgLeadRGeo, aluMat),
        new THREE.Mesh(hgKingpostGeo, aluMat),
        new THREE.Mesh(hgDownLGeo, aluMat),
        new THREE.Mesh(hgDownRGeo, aluMat),
        new THREE.Mesh(hgBaseBarGeo, aluMat)
      );

      // Steered prone pilot suspended in cocoon harness gripping the triangular control bar
      const pilotGroup = new THREE.Group();
      pilotGroup.position.set(0, -0.54, -0.02);
      const harness = new THREE.Mesh(hgHarnessGeo, suitMat);
      harness.position.set(0, -0.02, -0.14);
      harness.rotation.x = 0.08;
      const helmet = new THREE.Mesh(hgHelmetGeo, helmetMat);
      helmet.position.set(0, 0.02, 0.23);
      const visor = new THREE.Mesh(hgVisorGeo, visorMat);
      visor.position.set(0, 0.02, 0.25);
      visor.rotation.y = Math.PI * 0.5;
      const armL = new THREE.Mesh(hgArmGeo, suitMat);
      armL.position.set(-0.14, -0.02, 0.20);
      armL.rotation.set(Math.PI * 0.48, 0, -0.45);
      const armR = new THREE.Mesh(hgArmGeo, suitMat);
      armR.position.set(0.14, -0.02, 0.20);
      armR.rotation.set(Math.PI * 0.48, 0, 0.45);
      const hangStrap = new THREE.Mesh(
        frameTubeGeo(new THREE.Vector3(0, 0.54, 0.14), new THREE.Vector3(0, 0.06, 0.02), 0.010),
        suitMat
      );
      pilotGroup.add(harness, helmet, visor, armL, armR, hangStrap);

      root.add(wingGroup, pilotGroup);
      root.scale.setScalar(gc.scale);
      this.skywardStages[1].add(root);
      this.skyHangGliders.push({ root, pilotGroup, mats, ...gc });
    }

    // ------------------------------------------------------------
    // STAGE 3: HIGH SKY — 5 Historical Floating Airships / Blimps
    //   1. Victorian Spindle Dirigible (1850s-1900s, Giffard / Santos-Dumont)
    //   2. Classic Rigid Zeppelin (1910s-1930s, Graf Zeppelin)
    //   3. WWI "Caquot" Sausage Observation Blimp (tri-lobe inflated tail)
    //   4. 1920s Semi-Rigid Arctic Airship (Norge — pointed nosecone & full keel)
    //   5. 1930s-40s Vintage Naval Patrol Blimp (K-Class outrigger nacelles)
    // ------------------------------------------------------------
    const createAirshipTex = (style, hullHex, stripeA, stripeB) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      if (style === 'victorian') {
        g.addColorStop(0.0, '#fbf3dc');
        g.addColorStop(0.48, hullHex);
        g.addColorStop(1.0, '#9c783c');
      } else if (style === 'caquot') {
        g.addColorStop(0.0, '#efe6ce');
        g.addColorStop(0.5, hullHex);
        g.addColorStop(1.0, '#8d7b56');
      } else {
        g.addColorStop(0.0, '#f8fafc');
        g.addColorStop(0.46, hullHex);
        g.addColorStop(1.0, '#8b9cb2');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);

      if (style === 'victorian') {
        // Fine Belle Epoque diamond suspension netting + vertical silk gores
        ctx.strokeStyle = 'rgba(92, 60, 24, 0.22)';
        ctx.lineWidth = 1.4;
        for (let x = -256; x < 768; x += 28) {
          ctx.beginPath();
          ctx.moveTo(x, 18);
          ctx.lineTo(x + 220, 238);
          ctx.moveTo(x + 220, 18);
          ctx.lineTo(x, 238);
          ctx.stroke();
        }
        // Ornamental crimson & gold equator sash
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 114, 512, 24);
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, 108, 512, 5);
        ctx.fillRect(0, 139, 512, 5);
      } else if (style === 'zeppelin') {
        // Classic rigid aluminum-dope longitudinal girder ribs + transverse frame rings
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
        ctx.lineWidth = 2.0;
        for (let x = 0; x < 512; x += 512 / 18) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 256);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.14)';
        ctx.lineWidth = 1.5;
        for (let y = 24; y < 240; y += 22) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(512, y);
          ctx.stroke();
        }
        // Classic Graf Zeppelin crimson & gold bow/mid cheatlines + metallic nose cap
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 116, 512, 18);
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, 110, 512, 5);
        ctx.fillRect(0, 135, 512, 5);
        ctx.fillStyle = '#475569';
        ctx.fillRect(0, 0, 512, 14);
      } else if (style === 'caquot') {
        // Sewn WWI canvas fabric panels + vintage observation stripe & roundel accents
        ctx.strokeStyle = 'rgba(66, 52, 30, 0.18)';
        ctx.lineWidth = 1.6;
        for (let x = 0; x < 512; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 256);
          ctx.stroke();
        }
        for (let y = 32; y < 256; y += 36) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(512, y);
          ctx.stroke();
        }
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 88, 512, 16);
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, 106, 512, 8);
      } else if (style === 'semirigid') {
        // Sleek Arctic expedition linen gores + bold expedition stripe
        ctx.strokeStyle = 'rgba(30, 58, 138, 0.14)';
        ctx.lineWidth = 1.4;
        for (let x = 0; x < 512; x += 28) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 256);
          ctx.stroke();
        }
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 92, 512, 22);
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, 116, 512, 10);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(0, 0, 512, 20);
      } else {
        // Naval K-Class metallic silver-dope fabric + bold racing cheatlines & nose cap
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.15)';
        ctx.lineWidth = 1.5;
        for (let x = 0; x < 512; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, 256);
          ctx.stroke();
        }
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 102, 512, 26);
        ctx.fillStyle = stripeB;
        ctx.fillRect(0, 94, 512, 7);
        ctx.fillRect(0, 129, 512, 7);
        ctx.fillStyle = stripeA;
        ctx.fillRect(0, 0, 512, 24);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    // Helper: build lathe hull oriented with +Z = nose (u=1) and -Z = tail (u=0)
    const buildHullLathe = (zTail, zNose, radiusFn, radialSegs = 32, steps = 28) => {
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const y = THREE.MathUtils.lerp(zTail, zNose, u);
        const r = Math.max(0.004, radiusFn(u));
        pts.push(new THREE.Vector2(r, y));
      }
      const geo = new THREE.LatheGeometry(pts, radialSegs);
      geo.rotateX(Math.PI * 0.5);
      return geo;
    };

    // Shared 5 distinct historical envelope geometries (all +Z = nose, -Z = tail)
    const victorianHullGeo = buildHullLathe(
      -2.05, 2.05,
      (u) => Math.pow(Math.sin(u * Math.PI), 0.88) * 0.62,
      28, 28
    );
    const zeppelinHullGeo = buildHullLathe(
      -2.85, 2.85,
      (u) => {
        const s = Math.abs(u * 2.0 - 1.0); // 0 at mid, 1 at tips
        return Math.pow(Math.max(0, 1.0 - Math.pow(s, 3.15)), 0.48) * 0.60;
      },
      18, 32 // 18-sided rigid girder facet look
    );
    const caquotHullGeo = buildHullLathe(
      -1.62, 1.52,
      (u) => {
        // Plump blunt-nosed sausage envelope
        const base = Math.sin(Math.pow(1.0 - u, 0.66) * Math.PI);
        return Math.pow(Math.max(0, base), 0.72) * 0.66;
      },
      28, 26
    );
    const semirigidHullGeo = buildHullLathe(
      -2.20, 2.02,
      (u) => Math.sin(Math.pow(1.0 - u, 0.76) * Math.PI) * 0.64,
      30, 28
    );
    const navalHullGeo = buildHullLathe(
      -2.05, 1.75,
      (u) => Math.sin(Math.pow(1.0 - u, 0.72) * Math.PI) * 0.76,
      32, 26
    );

    // Swept Airship Tail Fin (Naval K-Class & Semi-Rigid — swept aft along -Z)
    const finShape = new THREE.Shape();
    finShape.moveTo(0.0, 0.0);
    finShape.lineTo(-0.78, 0.12);
    finShape.lineTo(-0.88, 0.64);
    finShape.lineTo(-0.22, 0.58);
    finShape.lineTo(0.18, 0.08);
    finShape.closePath();
    const blimpFinGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    blimpFinGeo.translate(0, 0, -0.016);
    blimpFinGeo.rotateY(-Math.PI * 0.5); // Align fin length & sweep aft along -Z

    // Classic Rigid Zeppelin Tail Fin (long crisp squared-off cruciform stabilizer)
    const zepFinShape = new THREE.Shape();
    zepFinShape.moveTo(0.18, 0.0);
    zepFinShape.lineTo(-0.88, 0.0);
    zepFinShape.lineTo(-0.92, 0.56);
    zepFinShape.lineTo(-0.18, 0.52);
    zepFinShape.lineTo(0.32, 0.06);
    zepFinShape.closePath();
    const zepFinGeo = new THREE.ExtrudeGeometry(zepFinShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    zepFinGeo.translate(0, 0, -0.014);
    zepFinGeo.rotateY(-Math.PI * 0.5);

    // Victorian Triangular Canvas Sail Rudder (swept aft along -Z)
    const sailRudderShape = new THREE.Shape();
    sailRudderShape.moveTo(0.0, 0.24);
    sailRudderShape.lineTo(-0.74, 0.44);
    sailRudderShape.lineTo(-0.62, -0.34);
    sailRudderShape.lineTo(0.0, -0.14);
    sailRudderShape.closePath();
    const sailRudderGeo = new THREE.ExtrudeGeometry(sailRudderShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    sailRudderGeo.translate(0, 0, -0.011);
    sailRudderGeo.rotateY(-Math.PI * 0.5);

    // WWI Caquot Inflated Pillowy Stabilizer Lobe (narrow leading root at +Z, plump inflated pillow aft at -Z!)
    const caquotLobeGeo = buildHullLathe(
      -0.70, 0.56,
      (u) => Math.sin(Math.pow(u, 0.74) * Math.PI) * 0.26,
      16, 16
    );
    caquotLobeGeo.scale(0.84, 1.08, 1.0);

    // 1920s Semi-Rigid Full-Length Underside Structural Keel Spine (along Z)
    const keelShape = new THREE.Shape();
    keelShape.moveTo(1.70, 0.0);
    keelShape.lineTo(1.38, -0.24);
    keelShape.lineTo(-1.25, -0.24);
    keelShape.lineTo(-1.68, -0.02);
    keelShape.lineTo(0.0, 0.04);
    keelShape.closePath();
    const semirigidKeelGeo = new THREE.ExtrudeGeometry(keelShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    semirigidKeelGeo.translate(0, 0, -0.07);
    semirigidKeelGeo.rotateY(-Math.PI * 0.5); // +X -> +Z, -X -> -Z

    // Shared gondola, boat, basket, nacelle & propeller geometries
    const gondolaGeo = new THREE.CapsuleGeometry(0.145, 0.62, 6, 12);
    gondolaGeo.rotateX(Math.PI * 0.5);
    gondolaGeo.scale(0.85, 0.92, 1.0);
    const windowStripGeo = new THREE.BoxGeometry(0.26, 0.075, 0.50);
    const nacelleGeo = new THREE.CylinderGeometry(0.042, 0.052, 0.22, 8);
    nacelleGeo.rotateX(Math.PI * 0.5);
    const propBladeGeo = new THREE.BoxGeometry(0.22, 0.024, 0.008);
    const bigPropBladeGeo = new THREE.BoxGeometry(0.36, 0.034, 0.010);
    const riggingCableGeo = new THREE.CylinderGeometry(0.009, 0.009, 1.0, 5);
    const vicBoatGeo = buildHullLathe(
      -0.66, 0.68,
      (u) => Math.sin(u * Math.PI) * 0.16,
      12, 12
    );
    vicBoatGeo.scale(1.0, 0.72, 1.0);
    const basketGeo = new THREE.CylinderGeometry(0.15, 0.11, 0.22, 10);
    const noseConeGeo = new THREE.ConeGeometry(0.23, 0.44, 18);
    noseConeGeo.rotateX(Math.PI * 0.5); // Point tip along +Z
    const outriggerGeo = new THREE.BoxGeometry(0.76, 0.035, 0.11);

    const blimpConfigs = [
      {
        kind: 'victorian',
        hullHex: '#e6ca8e', stripeA: '#991b1b', stripeB: '#f59e0b', finHex: '#f5e6c4',
        dir: 1, baseY: 2.05, z: -5.6, scale: 0.98, speed: 0.64, phase: 0.08,
      },
      {
        kind: 'zeppelin',
        hullHex: '#dce3ec', stripeA: '#b91c1c', stripeB: '#facc15', finHex: '#cbd5e1',
        dir: -1, baseY: 0.65, z: -6.8, scale: 1.08, speed: 0.58, phase: 0.28,
      },
      {
        kind: 'caquot',
        hullHex: '#d8c8a2', stripeA: '#9f1239', stripeB: '#1e3a8a', finHex: '#cbb88d',
        dir: 1, baseY: -1.75, z: -5.2, scale: 0.92, speed: 0.70, phase: 0.48,
      },
      {
        kind: 'semirigid',
        hullHex: '#e2ecf7', stripeA: '#1d4ed8', stripeB: '#dc2626', finHex: '#1e3a8a',
        dir: -1, baseY: 2.60, z: -7.8, scale: 0.98, speed: 0.62, phase: 0.68,
      },
      {
        kind: 'naval',
        hullHex: '#e2e8f0', stripeA: '#1d4ed8', stripeB: '#facc15', finHex: '#1e40af',
        dir: 1, baseY: -0.58, z: -4.8, scale: 1.04, speed: 0.74, phase: 0.86,
      },
    ];

    this.skyBlimps = [];
    for (let i = 0; i < blimpConfigs.length; i++) {
      const bc = blimpConfigs[i];
      const mats = [];
      const isFabricMatte = bc.kind === 'victorian' || bc.kind === 'caquot';
      const hullMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        map: createAirshipTex(bc.kind, bc.hullHex, bc.stripeA, bc.stripeB),
        color: 0xffffff,
        emissive: new THREE.Color(isFabricMatte ? '#42331f' : '#334155'),
        emissiveIntensity: 0.22,
        roughness: isFabricMatte ? 0.62 : 0.30,
        metalness: isFabricMatte ? 0.08 : 0.36,
        clearcoat: isFabricMatte ? 0.14 : 0.58,
        clearcoatRoughness: 0.28,
      }), 0.96);

      const finMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color(bc.finHex),
        emissive: new THREE.Color(bc.finHex),
        emissiveIntensity: 0.22,
        roughness: isFabricMatte ? 0.66 : 0.40,
        metalness: isFabricMatte ? 0.06 : 0.28,
      }), 0.96);

      const darkTrimMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color(bc.kind === 'victorian' ? '#78350f' : (bc.kind === 'caquot' ? '#92400e' : '#334155')),
        emissive: new THREE.Color(bc.kind === 'victorian' ? '#451a03' : '#1e293b'),
        emissiveIntensity: 0.24,
        roughness: bc.kind === 'victorian' ? 0.52 : 0.34,
        metalness: bc.kind === 'victorian' ? 0.24 : 0.56,
      }), 0.96);

      const brassMetalMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color(bc.kind === 'victorian' || bc.kind === 'caquot' ? '#d97706' : '#cbd5e1'),
        emissive: new THREE.Color(bc.kind === 'victorian' ? '#92400e' : '#475569'),
        emissiveIntensity: 0.24,
        roughness: 0.26,
        metalness: 0.82,
      }), 0.96);

      const cabinGlowMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#fef08a'),
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 1.4,
        roughness: 0.15,
        metalness: 0.10,
      }), 0.96);

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      const props = [];
      let rudderPivot = null;

      if (bc.kind === 'victorian') {
        // 1. VICTORIAN SPINDLE DIRIGIBLE (double-pointed hull, boat gondola, rigging, sail rudder, big stern prop)
        root.add(new THREE.Mesh(victorianHullGeo, hullMat));

        // Wooden keel beam + boat-hull gondola suspended underneath
        const keelBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 2.25), darkTrimMat);
        keelBar.position.set(0, -0.78, -0.04);
        const boat = new THREE.Mesh(vicBoatGeo, darkTrimMat);
        boat.position.set(0, -0.94, 0.06);
        const brassRail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.82), brassMetalMat);
        brassRail.position.set(0, -0.84, 0.06);
        // Warm brass steam-boiler lantern glow amidships
        const boilerGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.18, 10), cabinGlowMat);
        boilerGlow.position.set(0, -0.80, 0.12);
        const smokestack = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 0.26, 8), brassMetalMat);
        smokestack.position.set(0, -0.66, 0.06);
        root.add(keelBar, boat, brassRail, boilerGlow, smokestack);

        // Angled rigging lines linking envelope net to wooden keel
        const rigOffsets = [
          [-0.95, 0.18], [-0.45, 0.24], [0.05, 0.26], [0.55, 0.24], [1.00, 0.16]
        ];
        for (let rIdx = 0; rIdx < rigOffsets.length; rIdx++) {
          const [rz, rx] = rigOffsets[rIdx];
          for (const side of [-1, 1]) {
            const cable = new THREE.Mesh(riggingCableGeo, brassMetalMat);
            cable.scale.set(1, 0.56, 1);
            cable.position.set(side * rx * 0.55, -0.54, rz);
            cable.rotation.z = side * 0.28;
            root.add(cable);
          }
        }

        // Classic triangular stretched-canvas rudder at stern
        rudderPivot = new THREE.Group();
        rudderPivot.position.set(0, -0.52, -1.26);
        const sailRudder = new THREE.Mesh(sailRudderGeo, finMat);
        rudderPivot.add(sailRudder);
        root.add(rudderPivot);

        // Big 2-blade varnished wood stern propeller behind the boat keel
        const propPivot = new THREE.Group();
        propPivot.position.set(0, -0.86, -1.20);
        const b1 = new THREE.Mesh(bigPropBladeGeo, darkTrimMat);
        const b2 = new THREE.Mesh(bigPropBladeGeo, darkTrimMat);
        b2.rotation.z = Math.PI * 0.5;
        propPivot.add(b1, b2);
        root.add(propPivot);
        props.push(propPivot);

      } else if (bc.kind === 'zeppelin') {
        // 2. CLASSIC RIGID ZEPPELIN (long ribbed cigar, forward control car, 4 side engine pods, crisp cruciform fins)
        root.add(new THREE.Mesh(zeppelinHullGeo, hullMat));

        // 4 Crisp Rigid Cruciform Tail Fins
        for (let f = 0; f < 4; f++) {
          const finHolder = new THREE.Group();
          finHolder.position.set(0, 0, -1.86);
          finHolder.rotation.z = (f * Math.PI) / 2;
          const fin = new THREE.Mesh(zepFinGeo, finMat);
          fin.position.set(0, 0.16, 0);
          finHolder.add(fin);
          root.add(finHolder);
        }

        // Forward control car tucked under nose with glowing panoramic bridge
        const ctrlCar = new THREE.Mesh(gondolaGeo, darkTrimMat);
        ctrlCar.scale.set(0.88, 0.80, 1.05);
        ctrlCar.position.set(0, -0.64, 1.32);
        const bridgeWin = new THREE.Mesh(windowStripGeo, cabinGlowMat);
        bridgeWin.scale.set(0.92, 0.86, 0.92);
        bridgeWin.position.set(0, -0.62, 1.38);
        root.add(ctrlCar, bridgeWin);

        // 2 pairs of streamlined side engine gondolas + spinning pusher props
        for (const ez of [0.18, -0.96]) {
          for (const sx of [-0.52, 0.52]) {
            const pod = new THREE.Mesh(nacelleGeo, brassMetalMat);
            pod.scale.set(1.25, 1.25, 1.35);
            pod.position.set(sx, -0.44, ez);
            const strut = new THREE.Mesh(riggingCableGeo, darkTrimMat);
            strut.scale.set(1.4, 0.34, 1.4);
            strut.position.set(sx * 0.72, -0.34, ez);
            strut.rotation.z = sx > 0 ? 0.62 : -0.62;
            const propPivot = new THREE.Group();
            propPivot.position.set(sx, -0.44, ez - 0.18);
            const b1 = new THREE.Mesh(propBladeGeo, brassMetalMat);
            const b2 = new THREE.Mesh(propBladeGeo, brassMetalMat);
            b2.rotation.z = Math.PI * 0.5;
            propPivot.add(b1, b2);
            root.add(pod, strut, propPivot);
            props.push(propPivot);
          }
        }

      } else if (bc.kind === 'caquot') {
        // 3. WWI "CAQUOT" SAUSAGE OBSERVATION BLIMP (blunt sausage + 3 big inflated tail lobes + wicker basket)
        root.add(new THREE.Mesh(caquotHullGeo, hullMat));

        // 3 Huge Inflated Pillowy Stabilizer Lobes in authentic inverted-Y (bottom + upper-left + upper-right)
        const lobeAngles = [Math.PI, Math.PI / 3, -Math.PI / 3];
        for (let l = 0; l < lobeAngles.length; l++) {
          const lobeHolder = new THREE.Group();
          lobeHolder.position.set(0, 0, -1.16);
          lobeHolder.rotation.z = lobeAngles[l];
          const lobe = new THREE.Mesh(caquotLobeGeo, finMat);
          lobe.position.set(0, 0.50, -0.10);
          lobe.rotation.x = 0.16; // Gently flares outward toward aft tail
          lobeHolder.add(lobe);
          root.add(lobeHolder);
        }

        // Hanging Wicker Observation Basket + warm observer lantern + 4 suspension ropes
        const basket = new THREE.Mesh(basketGeo, darkTrimMat);
        basket.position.set(0, -1.12, 0.24);
        const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.02, 6, 12), brassMetalMat);
        basketRim.rotation.x = Math.PI * 0.5;
        basketRim.position.set(0, -1.01, 0.24);
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cabinGlowMat);
        lantern.position.set(0, -0.96, 0.24);
        root.add(basket, basketRim, lantern);

        for (const [cx, cz] of [[-0.12, 0.12], [0.12, 0.12], [-0.12, 0.36], [0.12, 0.36]]) {
          const rope = new THREE.Mesh(riggingCableGeo, brassMetalMat);
          rope.scale.set(0.95, 0.56, 0.95);
          rope.position.set(cx * 1.45, -0.78, cz);
          rope.rotation.z = cx > 0 ? -0.22 : 0.22;
          root.add(rope);
        }

        // Compact rear engine nacelle + pusher prop below aft belly
        const rearNac = new THREE.Mesh(nacelleGeo, darkTrimMat);
        rearNac.position.set(0, -0.68, -0.32);
        const propPivot = new THREE.Group();
        propPivot.position.set(0, -0.68, -0.45);
        const b1 = new THREE.Mesh(propBladeGeo, brassMetalMat);
        const b2 = new THREE.Mesh(propBladeGeo, brassMetalMat);
        b2.rotation.z = Math.PI * 0.5;
        propPivot.add(b1, b2);
        root.add(rearNac, propPivot);
        props.push(propPivot);

      } else if (bc.kind === 'semirigid') {
        // 4. 1920s SEMI-RIGID ARCTIC AIRSHIP (Norge — pointed metal nose cone + full-length keel spine)
        root.add(new THREE.Mesh(semirigidHullGeo, hullMat));

        // Signature Pointed Metallic Nose Cone seated seamlessly at +Z
        const noseCone = new THREE.Mesh(noseConeGeo, brassMetalMat);
        noseCone.position.set(0, 0, 1.98);
        root.add(noseCone);

        // Full-Length Underside Structural Keel Ridge + integrated forward command cabin
        const keel = new THREE.Mesh(semirigidKeelGeo, brassMetalMat);
        keel.position.set(0, -0.56, 0.0);
        const cabin = new THREE.Mesh(gondolaGeo, darkTrimMat);
        cabin.scale.set(0.84, 0.78, 0.92);
        cabin.position.set(0, -0.78, 0.52);
        const win = new THREE.Mesh(windowStripGeo, cabinGlowMat);
        win.scale.set(0.86, 0.80, 0.86);
        win.position.set(0, -0.76, 0.56);
        root.add(keel, cabin, win);

        // 4 Slept Cruciform Tail Fins
        for (let f = 0; f < 4; f++) {
          const finHolder = new THREE.Group();
          finHolder.position.set(0, 0, -1.28);
          finHolder.rotation.z = (f * Math.PI) / 2;
          const fin = new THREE.Mesh(blimpFinGeo, finMat);
          fin.scale.set(0.92, 0.88, 0.94);
          fin.position.set(0, 0.14, 0);
          finHolder.add(fin);
          root.add(finHolder);
        }

        // Twin mid-aft outboard engine pods along the keel
        for (const sx of [-0.30, 0.30]) {
          const nac = new THREE.Mesh(nacelleGeo, darkTrimMat);
          nac.position.set(sx, -0.76, -0.42);
          const propPivot = new THREE.Group();
          propPivot.position.set(sx, -0.76, -0.55);
          const b1 = new THREE.Mesh(propBladeGeo, brassMetalMat);
          const b2 = new THREE.Mesh(propBladeGeo, brassMetalMat);
          b2.rotation.z = Math.PI * 0.5;
          propPivot.add(b1, b2);
          root.add(nac, propPivot);
          props.push(propPivot);
        }

      } else {
        // 5. 1930s-40s VINTAGE NAVAL PATROL BLIMP (K-Class — plump teardrop, outrigger engine wing stubs & retro fins)
        root.add(new THREE.Mesh(navalHullGeo, hullMat));

        // 4 Cruciform tail stabilizer fins (swept cleanly aft along -Z)
        for (let f = 0; f < 4; f++) {
          const finHolder = new THREE.Group();
          finHolder.position.set(0, 0, -1.16);
          finHolder.rotation.z = (f * Math.PI) / 2;
          const fin = new THREE.Mesh(blimpFinGeo, finMat);
          fin.position.set(0, 0.18, 0);
          finHolder.add(fin);
          root.add(finHolder);
        }

        // Under-slung enclosed patrol control car + warm panoramic windows + twin K-Class outrigger wing stubs
        const gondola = new THREE.Mesh(gondolaGeo, darkTrimMat);
        gondola.position.set(0, -0.78, 0.18);
        const winStrip = new THREE.Mesh(windowStripGeo, cabinGlowMat);
        winStrip.position.set(0, -0.75, 0.22);
        const outriggerWing = new THREE.Mesh(outriggerGeo, brassMetalMat);
        outriggerWing.position.set(0, -0.76, 0.04);
        root.add(gondola, winStrip, outriggerWing);

        for (const sx of [-0.36, 0.36]) {
          const nac = new THREE.Mesh(nacelleGeo, darkTrimMat);
          nac.scale.set(1.15, 1.15, 1.18);
          nac.position.set(sx, -0.76, 0.04);
          const propPivot = new THREE.Group();
          propPivot.position.set(sx, -0.76, 0.18); // Classic K-Class forward tractor props!
          const b1 = new THREE.Mesh(propBladeGeo, brassMetalMat);
          const b2 = new THREE.Mesh(propBladeGeo, brassMetalMat);
          b2.rotation.z = Math.PI * 0.5;
          propPivot.add(b1, b2);
          root.add(nac, propPivot);
          props.push(propPivot);
        }
      }

      root.scale.setScalar(bc.scale);
      this.skywardStages[2].add(root);
      this.skyBlimps.push({ root, props, rudderPivot, mats, ...bc });
    }

    // ------------------------------------------------------------
    // STAGE 4: LOW ORBIT — 3 Satellites (Revolving, Floating, Falling)
    // ------------------------------------------------------------
    const createKaptonFoilTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, 0, 256, 256);
      // Crinkled metallic gold-foil facets
      for (let i = 0; i < 320; i++) {
        const x = (i * 67) % 256;
        const y = (i * 43) % 256;
        const s = 12 + (i % 18);
        ctx.fillStyle = i % 3 === 0
          ? 'rgba(254, 240, 138, 0.48)'
          : (i % 3 === 1 ? 'rgba(180, 83, 9, 0.42)' : 'rgba(245, 158, 11, 0.45)');
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + s, y + (i % 9) - 4);
        ctx.lineTo(x + s * 0.4, y + s);
        ctx.closePath();
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const createSolarArrayTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 256, 128);
      g.addColorStop(0.0, '#0f172a');
      g.addColorStop(0.35, '#1d4ed8');
      g.addColorStop(0.7, '#1e3a8a');
      g.addColorStop(1.0, '#2563eb');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 128);

      // Photovoltaic silicon cell grid + bright silver busbars
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.62)';
      ctx.lineWidth = 2.0;
      for (let x = 0; x <= 256; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 128);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1.6;
      for (let y = 0; y <= 128; y += 21.3) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const kaptonTex = createKaptonFoilTex();
    const solarTex = createSolarArrayTex();

    // Shared satellite geometries
    const satDishPts = [
      new THREE.Vector2(0.005, 0.0),
      new THREE.Vector2(0.14,  0.025),
      new THREE.Vector2(0.28,  0.095),
      new THREE.Vector2(0.38,  0.195),
    ];
    const satDishGeo = new THREE.LatheGeometry(satDishPts, 20);
    const satFeedGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.24, 6);
    const satPanelGeo = new THREE.BoxGeometry(1.18, 0.026, 0.44);
    const satBoomGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.52, 6);
    satBoomGeo.rotateZ(Math.PI * 0.5);
    const satBusOctGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.52, 8);
    const satTubeGeo = new THREE.CylinderGeometry(0.24, 0.27, 0.96, 18);
    satTubeGeo.rotateZ(Math.PI * 0.5);
    const satCubeGeo = new THREE.BoxGeometry(0.38, 0.38, 0.38);

    const satConfigs = [
      { kind: 'revolving', scale: 1.06, baseZ: -5.2, phase: 0.0 },
      { kind: 'floating',  scale: 1.00, baseZ: -6.4, phase: 2.1 },
      { kind: 'falling',   scale: 0.88, baseZ: -4.8, phase: 4.0 },
    ];

    this.skySatellites = [];
    for (let i = 0; i < satConfigs.length; i++) {
      const sc = satConfigs[i];
      const mats = [];

      const goldFoilMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        map: kaptonTex,
        color: 0xffffff,
        emissive: new THREE.Color('#92400e'),
        emissiveIntensity: 0.30,
        roughness: 0.28,
        metalness: 0.86,
        clearcoat: 0.45,
      }), 0.97);

      const solarMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        map: solarTex,
        color: 0xffffff,
        emissive: new THREE.Color('#1e40af'),
        emissiveIntensity: 0.34,
        roughness: 0.16,
        metalness: 0.55,
        clearcoat: 0.92,
      }), 0.96);

      const silverMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#e2e8f0'),
        emissive: new THREE.Color('#334155'),
        emissiveIntensity: 0.22,
        roughness: 0.26,
        metalness: 0.84,
      }), 0.97);

      const dishMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#f8fafc'),
        emissive: new THREE.Color('#475569'),
        emissiveIntensity: 0.24,
        roughness: 0.34,
        metalness: 0.18,
        side: THREE.DoubleSide,
      }), 0.96);

      const lensGlowMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#38bdf8'),
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 1.25,
        roughness: 0.12,
        metalness: 0.40,
      }), 0.96);

      const root = new THREE.Group();
      const spinGroup = new THREE.Group();
      root.add(spinGroup);

      if (sc.kind === 'revolving') {
        // Communications Satellite: gold octagonal bus + twin long blue solar arrays + white parabolic dish
        const bus = new THREE.Mesh(satBusOctGeo, goldFoilMat);
        const boomL = new THREE.Mesh(satBoomGeo, silverMat);
        boomL.position.set(-0.52, 0, 0);
        const boomR = new THREE.Mesh(satBoomGeo, silverMat);
        boomR.position.set( 0.52, 0, 0);
        const panelL = new THREE.Mesh(satPanelGeo, solarMat);
        panelL.position.set(-1.12, 0, 0);
        const panelR = new THREE.Mesh(satPanelGeo, solarMat);
        panelR.position.set( 1.12, 0, 0);
        const dish = new THREE.Mesh(satDishGeo, dishMat);
        dish.position.set(0, 0.26, 0);
        const feed = new THREE.Mesh(satFeedGeo, silverMat);
        feed.position.set(0, 0.39, 0);
        const sensor = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), lensGlowMat);
        sensor.position.set(0, -0.28, 0.16);
        spinGroup.add(bus, boomL, boomR, panelL, panelR, dish, feed, sensor);
      } else if (sc.kind === 'floating') {
        // Orbital Space Telescope (Hubble-inspired silver & gold cylinder + open aperture + twin solar wings)
        const barrel = new THREE.Mesh(satTubeGeo, silverMat);
        const goldCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.36, 16), goldFoilMat);
        goldCollar.rotation.z = Math.PI * 0.5;
        goldCollar.position.set(-0.22, 0, 0);
        const apertureDoor = new THREE.Mesh(new THREE.CircleGeometry(0.23, 18), silverMat);
        apertureDoor.position.set(0.54, 0.22, 0);
        apertureDoor.rotation.set(0, Math.PI * 0.5, 0.55);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.19, 16), lensGlowMat);
        lens.position.set(0.49, 0, 0);
        lens.rotation.y = Math.PI * 0.5;
        const p1 = new THREE.Mesh(satPanelGeo, solarMat);
        p1.position.set(0.04, 0, 0.78);
        p1.rotation.y = Math.PI * 0.5;
        p1.scale.set(0.88, 1, 0.72);
        const p2 = new THREE.Mesh(satPanelGeo, solarMat);
        p2.position.set(0.04, 0, -0.78);
        p2.rotation.y = Math.PI * 0.5;
        p2.scale.set(0.88, 1, 0.72);
        spinGroup.add(barrel, goldCollar, apertureDoor, lens, p1, p2);
      } else {
        // Gently Tumbling / Falling Reentry CubeSat with angled solar paddles & warm atmospheric glow
        const core = new THREE.Mesh(satCubeGeo, goldFoilMat);
        const pL = new THREE.Mesh(satPanelGeo, solarMat);
        pL.position.set(-0.74, 0.04, 0);
        pL.scale.set(0.68, 1, 0.72);
        pL.rotation.x = 0.35;
        const pR = new THREE.Mesh(satPanelGeo, solarMat);
        pR.position.set( 0.74, -0.04, 0);
        pR.scale.set(0.68, 1, 0.72);
        pR.rotation.x = -0.35;
        const dish = new THREE.Mesh(satDishGeo, dishMat);
        dish.position.set(0, 0.19, 0);
        dish.scale.setScalar(0.62);
        const glowMat = trackMat(mats, new THREE.SpriteMaterial({
          map: this.glowTex,
          color: new THREE.Color('#fb923c'),
          blending: THREE.AdditiveBlending,
        }), 0.45);
        const reentryHalo = new THREE.Sprite(glowMat);
        reentryHalo.scale.set(1.6, 1.6, 1);
        spinGroup.add(core, pL, pR, dish);
        root.add(reentryHalo);
        sc.reentryHalo = reentryHalo;
        sc.reentryMat = glowMat;
      }

      root.scale.setScalar(sc.scale);
      this.skywardStages[3].add(root);
      this.skySatellites.push({ root, spinGroup, mats, ...sc });
    }

    // ------------------------------------------------------------
    // STAGE 5: LUNAR ASCENT — Glowing 3D Moon + 3 Classic Rocket Ships
    // ------------------------------------------------------------
    const createLunarTex = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');
      // Soft silver-ivory lunar regolith base
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0.0, '#e5e7eb');
      bg.addColorStop(0.5, '#f3f4f6');
      bg.addColorStop(1.0, '#d1d5db');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      // Authentic dark basaltic lunar maria (Sea of Tranquility, Imbrium, Serenitatis, Procellarum)
      const maria = [
        [170, 96, 54, 42], [238, 112, 46, 36], [282, 134, 40, 32],
        [124, 132, 48, 52], [216, 76, 34, 24], [335, 116, 26, 22],
      ];
      for (const [mx, my, rx, ry] of maria) {
        const mg = ctx.createRadialGradient(mx, my, 4, mx, my, Math.max(rx, ry));
        mg.addColorStop(0.0, 'rgba(100, 116, 139, 0.56)');
        mg.addColorStop(0.65, 'rgba(107, 114, 128, 0.36)');
        mg.addColorStop(1.0, 'rgba(148, 163, 184, 0.0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.ellipse(mx, my, rx, ry, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      // Sculpted lunar craters with sunlit rims & shadowed bowls
      for (let i = 0; i < 95; i++) {
        const cx = (i * 97 + 23) % 512;
        const cy = 20 + ((i * 59) % 216);
        const r = 2.5 + (i % 7) * 2.2;
        ctx.fillStyle = 'rgba(71, 85, 105, 0.24)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(cx - r * 0.14, cy - r * 0.14, r * 0.92, -0.8, 2.2);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const moonMats = [];
    const moonMat = trackMat(moonMats, new THREE.MeshStandardMaterial({
      map: createLunarTex(),
      color: new THREE.Color('#fffbeb'),
      emissive: new THREE.Color('#fef3c7'),
      emissiveIntensity: 0.44,
      roughness: 0.86,
      metalness: 0.02,
    }), 0.96);
    const moonHaloMat = trackMat(moonMats, new THREE.SpriteMaterial({
      map: this.glowTex,
      color: new THREE.Color('#fef3c7'),
      blending: THREE.AdditiveBlending,
    }), 0.52);

    this.skywardMoonGroup = new THREE.Group();
    const moonSphere = new THREE.Mesh(new THREE.SphereGeometry(1.58, 32, 24), moonMat);
    const moonHalo = new THREE.Sprite(moonHaloMat);
    moonHalo.scale.set(6.4, 6.4, 1);
    moonHalo.position.z = -0.4;
    this.skywardMoonGroup.add(moonHalo, moonSphere);
    this.skywardMoonGroup.visible = false;
    this.skywardGroup.add(this.skywardMoonGroup);
    this.skyMoon = { group: this.skywardMoonGroup, sphere: moonSphere, mats: moonMats };

    // Classic-Modern Gleaming Ivory & Crimson Rocket Ships (+Z nose forward for clean tangent alignment!)
    const createRocketHullTex = (accentHex, stripeHex) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, 256, 256);

      // Glossy crimson nosecone cap (top of canvas = v=1 = nose tip)
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 0, 256, 56);
      // Classic Saturn/Apollo interstage racing stripe + black/white roll-check band
      ctx.fillStyle = stripeHex;
      ctx.fillRect(0, 142, 256, 18);
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = (x / 32) % 2 === 0 ? '#0f172a' : '#f8fafc';
        ctx.fillRect(x, 160, 32, 16);
      }
      // Aft skirt trim band
      ctx.fillStyle = accentHex;
      ctx.fillRect(0, 224, 256, 32);

      // Subtle vertical fuselage panel lines
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.lineWidth = 1.2;
      for (let x = 0; x < 256; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 56);
        ctx.lineTo(x, 224);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    // Sculpted Ogive Rocket Body (Lathe along Y rotated +PI/2 around X so +Z = pointed nose!)
    const rocketPts = [
      new THREE.Vector2(0.14,  -0.82), // aft engine skirt
      new THREE.Vector2(0.22,  -0.68),
      new THREE.Vector2(0.26,  -0.25),
      new THREE.Vector2(0.25,   0.28),
      new THREE.Vector2(0.20,   0.64),
      new THREE.Vector2(0.11,   0.92),
      new THREE.Vector2(0.004,  1.12), // pointed nosecone
    ];
    const rocketBodyGeo = new THREE.LatheGeometry(rocketPts, 24);
    rocketBodyGeo.rotateX(Math.PI * 0.5);

    const rocketNozzleGeo = new THREE.CylinderGeometry(0.10, 0.17, 0.22, 14, 1, true);
    rocketNozzleGeo.rotateX(Math.PI * 0.5);

    const rFinShape = new THREE.Shape();
    rFinShape.moveTo(0.0,  0.18);
    rFinShape.lineTo(0.32, -0.26);
    rFinShape.lineTo(0.28, -0.44);
    rFinShape.lineTo(0.0,  -0.26);
    rFinShape.closePath();
    const rocketFinGeo = new THREE.ExtrudeGeometry(rFinShape, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    rocketFinGeo.translate(0, 0, -0.012);
    rocketFinGeo.rotateX(Math.PI * 0.5); // Align fin sweep backward along -Z, extending outward along +X

    const portholeRimGeo = new THREE.TorusGeometry(0.082, 0.018, 8, 18);
    const portholeGlassGeo = new THREE.SphereGeometry(0.078, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const plumeOuterGeo = new THREE.ConeGeometry(0.22, 1.35, 14, 1, true);
    plumeOuterGeo.rotateX(-Math.PI * 0.5);
    plumeOuterGeo.translate(0, 0, -0.68);
    const plumeCoreGeo = new THREE.ConeGeometry(0.11, 0.85, 12, 1, true);
    plumeCoreGeo.rotateX(-Math.PI * 0.5);
    plumeCoreGeo.translate(0, 0, -0.44);

    const rocketConfigs = [
      { accent: '#dc2626', stripe: '#f59e0b', startX:  5.8, startY: -5.4, ctrlX:  1.4, ctrlY: -0.6, startZ: -3.6, scale: 1.04, offset: 0.00 },
      { accent: '#2563eb', stripe: '#facc15', startX:  1.8, startY: -5.8, ctrlX: -1.8, ctrlY: -1.4, startZ: -4.8, scale: 0.92, offset: 0.34 },
      { accent: '#ea580c', stripe: '#38bdf8', startX: -3.4, startY: -5.6, ctrlX: -6.8, ctrlY: -0.8, startZ: -5.6, scale: 0.88, offset: 0.67 },
    ];

    this.skyRockets = [];
    for (let i = 0; i < rocketConfigs.length; i++) {
      const rc = rocketConfigs[i];
      const mats = [];

      const hullMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        map: createRocketHullTex(rc.accent, rc.stripe),
        color: 0xffffff,
        emissive: new THREE.Color('#334155'),
        emissiveIntensity: 0.24,
        roughness: 0.24,
        metalness: 0.18,
        clearcoat: 0.90,
        clearcoatRoughness: 0.14,
      }), 0.98);

      const finMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(rc.accent),
        emissive: new THREE.Color(rc.accent),
        emissiveIntensity: 0.28,
        roughness: 0.28,
        metalness: 0.22,
        clearcoat: 0.82,
      }), 0.98);

      const nozzleMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#334155'),
        emissive: new THREE.Color('#7c2d12'),
        emissiveIntensity: 0.35,
        roughness: 0.34,
        metalness: 0.85,
        side: THREE.DoubleSide,
      }), 0.98);

      const brassMat = trackMat(mats, new THREE.MeshStandardMaterial({
        color: new THREE.Color('#fbbf24'),
        roughness: 0.24,
        metalness: 0.90,
      }), 0.98);

      const glassMat = trackMat(mats, new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#7dd3fc'),
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 0.85,
        roughness: 0.08,
        metalness: 0.15,
        clearcoat: 1.0,
      }), 0.96);

      const plumeOuterMat = trackMat(mats, new THREE.MeshBasicMaterial({
        color: new THREE.Color('#f97316'),
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }), 0.72);

      const plumeCoreMat = trackMat(mats, new THREE.MeshBasicMaterial({
        color: new THREE.Color('#fef9c3'),
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }), 0.92);

      const plumeSpriteMat = trackMat(mats, new THREE.SpriteMaterial({
        map: this.glowTex,
        color: new THREE.Color('#fb923c'),
        blending: THREE.AdditiveBlending,
      }), 0.78);

      const root = new THREE.Group();
      const spinGroup = new THREE.Group();
      root.add(spinGroup);

      const body = new THREE.Mesh(rocketBodyGeo, hullMat);
      const nozzle = new THREE.Mesh(rocketNozzleGeo, nozzleMat);
      nozzle.position.set(0, 0, -0.91);

      // 3 Swept aerodynamic tail fins spaced 120° around the aft hull
      for (let f = 0; f < 3; f++) {
        const finHolder = new THREE.Group();
        finHolder.position.set(0, 0, -0.52);
        finHolder.rotation.z = (f * Math.PI * 2) / 3;
        const fin = new THREE.Mesh(rocketFinGeo, finMat);
        fin.position.set(0.20, 0, 0);
        finHolder.add(fin);
        spinGroup.add(finHolder);
      }

      // Recessed brass-rimmed crew cabin porthole
      const rim = new THREE.Mesh(portholeRimGeo, brassMat);
      rim.position.set(0, 0.245, 0.24);
      rim.rotation.x = Math.PI * 0.5;
      const glass = new THREE.Mesh(portholeGlassGeo, glassMat);
      glass.position.set(0, 0.235, 0.24);

      // Flickering layered exhaust thruster plume
      const plumeGroup = new THREE.Group();
      plumeGroup.position.set(0, 0, -0.96);
      const plumeOuter = new THREE.Mesh(plumeOuterGeo, plumeOuterMat);
      const plumeCore = new THREE.Mesh(plumeCoreGeo, plumeCoreMat);
      const plumeGlow = new THREE.Sprite(plumeSpriteMat);
      plumeGlow.position.set(0, 0, -0.45);
      plumeGlow.scale.set(1.35, 1.35, 1);
      plumeGroup.add(plumeOuter, plumeCore, plumeGlow);

      spinGroup.add(body, nozzle, rim, glass, plumeGroup);
      root.scale.setScalar(rc.scale);
      this.skywardStages[4].add(root);
      this.skyRockets.push({ root, spinGroup, plumeGroup, mats, ...rc });
    }

    // ------------------------------------------------------------
    // STAGE 6 (GRAND FADE-OUT): Iconic Classic Chrome Flying Saucer
    // Sailing Past the Moon Toward Deep-Space Sapphire Neptune
    // ------------------------------------------------------------
    const createNeptuneTex = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');

      // Deep sapphire & royal-cobalt atmospheric base gradient
      const bg = ctx.createLinearGradient(0, 0, 0, 256);
      bg.addColorStop(0.00, '#0f172a');
      bg.addColorStop(0.14, '#172554');
      bg.addColorStop(0.32, '#1d4ed8');
      bg.addColorStop(0.50, '#2563eb');
      bg.addColorStop(0.68, '#1e40af');
      bg.addColorStop(0.84, '#172554');
      bg.addColorStop(1.00, '#0f172a');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 256);

      // Zonal cobalt & cerulean jetstream bands
      const bands = [
        [24, 18, 'rgba(56, 189, 248, 0.22)'],
        [52, 22, 'rgba(30, 58, 138, 0.34)'],
        [82, 26, 'rgba(96, 165, 250, 0.24)'],
        [114, 16, 'rgba(14, 165, 233, 0.26)'],
        [138, 28, 'rgba(23, 37, 84, 0.32)'],
        [174, 20, 'rgba(59, 130, 246, 0.28)'],
        [204, 18, 'rgba(125, 211, 252, 0.20)'],
      ];
      for (const [by, bh, col] of bands) {
        const g = ctx.createLinearGradient(0, by, 0, by + bh);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.5, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, by, 512, bh);
      }

      // Southern-hemisphere Great Dark Spot storm vortex + bright white companion cirrus
      ctx.save();
      ctx.translate(218, 152);
      ctx.scale(1.65, 1.0);
      const spotGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
      spotGrad.addColorStop(0.0, 'rgba(11, 21, 56, 0.88)');
      spotGrad.addColorStop(0.62, 'rgba(23, 37, 84, 0.68)');
      spotGrad.addColorStop(1.0, 'rgba(30, 64, 175, 0.0)');
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Wispy high-altitude white & pale-cyan methane cirrus streaks ("Scooter" & jet bands)
      const wisps = [
        [218, 174, 52, 5, 'rgba(240, 249, 255, 0.78)'],
        [115, 96, 94, 4, 'rgba(224, 242, 254, 0.56)'],
        [340, 118, 110, 4, 'rgba(186, 230, 253, 0.50)'],
        [72, 166, 82, 3.5, 'rgba(224, 242, 254, 0.45)'],
        [390, 162, 74, 3.5, 'rgba(240, 249, 255, 0.52)'],
        [265, 68, 88, 3, 'rgba(186, 230, 253, 0.42)'],
        [152, 202, 76, 3, 'rgba(125, 211, 252, 0.38)'],
      ];
      for (const [wx, wy, ww, wh, col] of wisps) {
        const wg = ctx.createLinearGradient(wx - ww * 0.5, wy, wx + ww * 0.5, wy);
        wg.addColorStop(0, 'rgba(255,255,255,0)');
        wg.addColorStop(0.35, col);
        wg.addColorStop(0.65, col);
        wg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(wx, wy, ww * 0.5, wh, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    const createNeptuneRingTex = () => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 16;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 256, 16);
      // Faint delicate Neptune Adams & Le Verrier dusty ice rings
      const g = ctx.createLinearGradient(0, 0, 256, 0);
      g.addColorStop(0.00, 'rgba(147, 197, 253, 0.00)');
      g.addColorStop(0.14, 'rgba(147, 197, 253, 0.22)');
      g.addColorStop(0.24, 'rgba(186, 230, 253, 0.08)');
      g.addColorStop(0.48, 'rgba(125, 211, 252, 0.34)');
      g.addColorStop(0.56, 'rgba(224, 242, 254, 0.14)');
      g.addColorStop(0.76, 'rgba(186, 230, 253, 0.46)');
      g.addColorStop(0.84, 'rgba(224, 242, 254, 0.56)');
      g.addColorStop(0.92, 'rgba(147, 197, 253, 0.20)');
      g.addColorStop(1.00, 'rgba(147, 197, 253, 0.00)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 16);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    const neptuneMats = [];
    const neptuneMat = trackMat(neptuneMats, new THREE.MeshStandardMaterial({
      map: createNeptuneTex(),
      color: new THREE.Color('#ffffff'),
      emissive: new THREE.Color('#1d4ed8'),
      emissiveIntensity: 0.38,
      roughness: 0.62,
      metalness: 0.06,
    }), 0.98);

    const neptuneRingGeo = new THREE.RingGeometry(2.22, 3.12, 72, 1);
    // Remap planar ring UVs to radial (u = inner..outer, v = 0.5) for crisp concentric bands
    const nrPos = neptuneRingGeo.attributes.position;
    const nrUv = neptuneRingGeo.attributes.uv;
    for (let k = 0; k < nrPos.count; k++) {
      const rx = nrPos.getX(k);
      const ry = nrPos.getY(k);
      const rad = Math.hypot(rx, ry);
      nrUv.setXY(k, THREE.MathUtils.clamp((rad - 2.22) / (3.12 - 2.22), 0, 1), 0.5);
    }
    nrUv.needsUpdate = true;

    const neptuneRingMat = trackMat(neptuneMats, new THREE.MeshBasicMaterial({
      map: createNeptuneRingTex(),
      color: new THREE.Color('#bae6fd'),
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }), 0.48);

    const neptuneHaloMat = trackMat(neptuneMats, new THREE.SpriteMaterial({
      map: this.glowTex,
      color: new THREE.Color('#38bdf8'),
      blending: THREE.AdditiveBlending,
    }), 0.56);

    const neptuneGroup = new THREE.Group();
    const neptuneSphere = new THREE.Mesh(new THREE.SphereGeometry(1.78, 36, 24), neptuneMat);
    const neptuneRings = new THREE.Mesh(neptuneRingGeo, neptuneRingMat);
    neptuneRings.rotation.set(Math.PI * 0.42, -0.22, 0.14);
    const neptuneHalo = new THREE.Sprite(neptuneHaloMat);
    neptuneHalo.scale.set(7.4, 7.4, 1);
    neptuneHalo.position.z = -0.5;
    neptuneGroup.add(neptuneHalo, neptuneSphere, neptuneRings);
    this.skywardStages[5].add(neptuneGroup);
    this.skyNeptune = { group: neptuneGroup, sphere: neptuneSphere, mats: neptuneMats };

    // Iconic Classic Chrome Disk Alien Spacecraft (Hero Flying Saucer)
    const createSaucerHullTex = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0.00, '#cbd5e1');
      g.addColorStop(0.28, '#f8fafc');
      g.addColorStop(0.48, '#e2e8f0');
      g.addColorStop(0.55, '#94a3b8');
      g.addColorStop(0.76, '#cbd5e1');
      g.addColorStop(1.00, '#64748b');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);

      // Radial machined-metal hull panel seams & fine circumferential rings
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.24)';
      ctx.lineWidth = 1.4;
      for (let x = 0; x < 512; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 256);
        ctx.stroke();
      }
      for (const y of [56, 118, 146, 198]) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      // Subtle cyan-tinted recessed equatorial trim band
      ctx.fillStyle = 'rgba(34, 211, 238, 0.20)';
      ctx.fillRect(0, 122, 512, 16);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };

    const saucerMats = [];
    const saucerHullMat = trackMat(saucerMats, new THREE.MeshPhysicalMaterial({
      map: createSaucerHullTex(),
      color: new THREE.Color('#f1f5f9'),
      emissive: new THREE.Color('#334155'),
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.88,
      clearcoat: 0.98,
      clearcoatRoughness: 0.08,
    }), 0.98);

    const saucerTrimMat = trackMat(saucerMats, new THREE.MeshStandardMaterial({
      color: new THREE.Color('#94a3b8'),
      emissive: new THREE.Color('#1e293b'),
      emissiveIntensity: 0.35,
      roughness: 0.22,
      metalness: 0.92,
    }), 0.98);

    const saucerDomeMat = trackMat(saucerMats, new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#a5f3fc'),
      emissive: new THREE.Color('#0891b2'),
      emissiveIntensity: 0.48,
      roughness: 0.06,
      metalness: 0.10,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }), 0.68);

    const saucerCoreMat = trackMat(saucerMats, new THREE.MeshStandardMaterial({
      color: new THREE.Color('#67e8f9'),
      emissive: new THREE.Color('#10b981'),
      emissiveIntensity: 1.45,
      roughness: 0.20,
      metalness: 0.15,
    }), 0.92);

    const saucerDriveMat = trackMat(saucerMats, new THREE.MeshBasicMaterial({
      color: new THREE.Color('#22d3ee'),
      blending: THREE.AdditiveBlending,
    }), 0.88);

    const saucerGlowMat = trackMat(saucerMats, new THREE.SpriteMaterial({
      map: this.glowTex,
      color: new THREE.Color('#2dd4bf'),
      blending: THREE.AdditiveBlending,
    }), 0.54);

    // Classic lenticular double-beveled saucer profile
    const saucerPts = [
      new THREE.Vector2(0.005, -0.24),
      new THREE.Vector2(0.46,  -0.23),
      new THREE.Vector2(0.84,  -0.14),
      new THREE.Vector2(1.16,  -0.05),
      new THREE.Vector2(1.28,   0.00),
      new THREE.Vector2(1.24,   0.055),
      new THREE.Vector2(0.92,   0.14),
      new THREE.Vector2(0.56,   0.23),
      new THREE.Vector2(0.44,   0.26),
      new THREE.Vector2(0.005,  0.26),
    ];
    const saucerHullGeo = new THREE.LatheGeometry(saucerPts, 40);
    const saucerCollarGeo = new THREE.TorusGeometry(0.47, 0.032, 10, 32);
    saucerCollarGeo.rotateX(Math.PI * 0.5);
    const saucerDomeGeo = new THREE.SphereGeometry(0.46, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const saucerCoreGeo = new THREE.SphereGeometry(0.20, 16, 12);
    const saucerPodGeo = new THREE.SphereGeometry(0.145, 14, 10);
    const saucerDriveGeo = new THREE.TorusGeometry(0.42, 0.048, 10, 32);
    saucerDriveGeo.rotateX(Math.PI * 0.5);
    const saucerLightGeo = new THREE.SphereGeometry(0.064, 10, 8);

    const saucerRoot = new THREE.Group();
    const saucerSpinGroup = new THREE.Group();
    saucerRoot.add(saucerSpinGroup);

    const saucerHull = new THREE.Mesh(saucerHullGeo, saucerHullMat);
    const saucerCollar = new THREE.Mesh(saucerCollarGeo, saucerTrimMat);
    saucerCollar.position.y = 0.245;
    const saucerDome = new THREE.Mesh(saucerDomeGeo, saucerDomeMat);
    saucerDome.position.y = 0.21;
    const saucerCore = new THREE.Mesh(saucerCoreGeo, saucerCoreMat);
    saucerCore.position.y = 0.30;
    const saucerDrive = new THREE.Mesh(saucerDriveGeo, saucerDriveMat);
    saucerDrive.position.y = -0.22;

    const saucerUnderGlow = new THREE.Sprite(saucerGlowMat);
    saucerUnderGlow.position.set(0, -0.32, 0);
    saucerUnderGlow.scale.set(3.2, 1.75, 1);

    saucerSpinGroup.add(saucerHull, saucerCollar, saucerDome, saucerCore, saucerDrive, saucerUnderGlow);

    // 3 classic chrome landing-pod hemispheres spaced 120° beneath the hull
    for (let p = 0; p < 3; p++) {
      const ang = (p * Math.PI * 2) / 3 + Math.PI / 6;
      const pod = new THREE.Mesh(saucerPodGeo, saucerTrimMat);
      pod.position.set(Math.cos(ang) * 0.62, -0.175, Math.sin(ang) * 0.62);
      pod.scale.set(1.0, 0.72, 1.0);
      saucerSpinGroup.add(pod);
    }

    // 12 classic sci-fi glowing cyan & emerald rim lights with individual chasing halos
    const saucerRimLights = [];
    const rimCount = 12;
    for (let l = 0; l < rimCount; l++) {
      const ang = (l / rimCount) * Math.PI * 2;
      const isCyan = l % 2 === 0;
      const hex = isCyan ? '#22d3ee' : '#34d399';
      const bulbMat = trackMat(saucerMats, new THREE.MeshStandardMaterial({
        color: new THREE.Color(isCyan ? '#ecfeff' : '#ecfdf5'),
        emissive: new THREE.Color(hex),
        emissiveIntensity: 1.85,
        roughness: 0.14,
        metalness: 0.08,
      }), 0.98);
      const bulb = new THREE.Mesh(saucerLightGeo, bulbMat);
      const lx = Math.cos(ang) * 1.185;
      const lz = Math.sin(ang) * 1.185;
      bulb.position.set(lx, 0.025, lz);

      const glowMat = trackMat(saucerMats, new THREE.SpriteMaterial({
        map: this.glowTex,
        color: new THREE.Color(hex),
        blending: THREE.AdditiveBlending,
      }), 0.62);
      const glow = new THREE.Sprite(glowMat);
      glow.position.set(lx * 1.04, 0.028, lz * 1.04);
      glow.scale.set(0.42, 0.42, 1);

      saucerSpinGroup.add(bulb, glow);
      saucerRimLights.push({ bulbMat, glowMat, glow, idx: l });
    }

    this.skywardStages[5].add(saucerRoot);
    this.skySaucer = {
      root: saucerRoot,
      spinGroup: saucerSpinGroup,
      mats: saucerMats,
      rimLights: saucerRimLights,
      glowMat: saucerGlowMat,
      coreMat: saucerCoreMat,
    };

    this.skywardGroup.visible = false;
    this.scene.add(this.skywardGroup);
    return this.skywardGroup;
  },

  update({ dt: safeDt, t, weight: wSkyward, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    this._skywardAge += safeDt;
    const stageDur = 18.5;
    const cycleDur = stageDur * 6.0; // 111s full 6-stage ascent ending in the Saucer-to-Neptune fade-out
    const cycleT = this._skywardAge % cycleDur;

    // Smooth overlapping handoffs for Stages 1..5 (no wrap bleed from Stage 6's grand fade-out!)
    const stageWeight = (sIdx) => {
      const center = sIdx * stageDur + stageDur * 0.5;
      const d = Math.abs(cycleT - center);
      let w = 1.0 - THREE.MathUtils.smoothstep(d, 6.4, 11.8);
      if (sIdx === 0) {
        w *= THREE.MathUtils.smoothstep(cycleT, 0.0, 2.8);
      }
      return w;
    };

    const applyMats = (mats, alpha) => {
      const clamped = THREE.MathUtils.clamp(alpha, 0, 1);
      for (let m = 0; m < mats.length; m++) {
        const mt = mats[m];
        mt.opacity = clamped * (mt.userData.maxOp || 0.96);
        if (!mt.isSpriteMaterial && mt.blending !== THREE.AdditiveBlending) {
          mt.depthWrite = clamped > 0.42;
        }
      }
    };

    const orientAlongVel = (obj, vel, bankAngle) => {
      if (vel.lengthSq() < 1e-6) return;
      this._skyNextPos.copy(obj.position).add(vel);
      this._skyLookMat.lookAt(this._skyNextPos, obj.position, this._skyUp);
      this._skyQuat.setFromRotationMatrix(this._skyLookMat);
      if (bankAngle) {
        this._skyRollQuat.setFromAxisAngle(this._skyFwdAxis, bankAngle);
        this._skyQuat.multiply(this._skyRollQuat);
      }
      obj.quaternion.copy(this._skyQuat);
    };

    // ---- STAGE 1: Paper Airplanes, Spinning Frisbee & Returning Boomerang ----
    const vis0 = wSkyward * stageWeight(0);
    this.skywardStages[0].visible = vis0 > 0.005;
    if (this.skywardStages[0].visible) {
      const eps = 0.06;
      // 1A. 3 Paper Airplanes wisping playfully along looping figure-8 thermal paths
      for (let i = 0; i < this.skyPaperPlanes.length; i++) {
        const pp = this.skyPaperPlanes[i];
        const evalPlane = (tt, out) => {
          const a = tt * pp.freq + pp.phase;
          const px = (-0.7 + Math.sin(a) * pp.rx + Math.cos(a * 0.52) * 1.45) * stageScaleX;
          const py = 0.3 + Math.sin(a * 2.0 + pp.phase * 0.7) * pp.ry * 0.68 + Math.cos(a * 0.65) * 0.85;
          const pz = pp.z + Math.cos(a * 1.15) * 1.45;
          out.set(px, py, pz);
        };
        evalPlane(t, this._skyPos);
        evalPlane(t + eps, this._skyNextPos);
        this._skyVel.subVectors(this._skyNextPos, this._skyPos).divideScalar(eps);
        pp.root.position.copy(this._skyPos);
        const bank = THREE.MathUtils.clamp(-Math.cos(t * pp.freq + pp.phase) * 0.58, -0.68, 0.68);
        orientAlongVel(pp.root, this._skyVel, bank);
        applyMats(pp.mats, vis0);
      }

      // 1B. Spinning Classic Frisbee sailing across a wide sweeping glide arc
      const frA = t * 0.28 + 1.1;
      const frX = (-0.6 + Math.sin(frA) * 8.4) * stageScaleX;
      const frY = -1.65 + Math.cos(frA * 2.0) * 1.15 + Math.sin(frA * 0.7) * 0.55;
      const frZ = -4.2 + Math.cos(frA) * 2.1;
      this.skyFrisbee.root.position.set(frX, frY, frZ);
      this.skyFrisbee.root.rotation.set(
        0.34 + Math.sin(frA) * 0.18,
        0,
        -Math.cos(frA) * 0.36
      );
      this.skyFrisbee.spinMesh.rotation.y = t * 12.5;
      applyMats(this.skyFrisbee.mats, vis0);

      // 1C. Carved Wood Boomerang sweeping a classic banked returning ellipse
      const bmA = t * 0.38 + 2.8;
      const bmX = (-1.1 + Math.cos(bmA) * 7.6) * stageScaleX;
      const bmY = 1.65 + Math.sin(bmA) * 2.35;
      const bmZ = -5.4 + Math.sin(bmA * 1.0 - 0.6) * 2.4;
      this.skyBoomerang.root.position.set(bmX, bmY, bmZ);
      this.skyBoomerang.root.rotation.set(
        0.52 + Math.sin(bmA) * 0.25,
        Math.cos(bmA) * 0.45,
        -Math.cos(bmA) * 0.42
      );
      this.skyBoomerang.spinMesh.rotation.z = -t * 14.5;
      applyMats(this.skyBoomerang.mats, vis0);
    }

    // ---- STAGE 2: Steered Delta-Wing Hang Gliders Banking on Thermals ----
    const vis1 = wSkyward * stageWeight(1);
    this.skywardStages[1].visible = vis1 > 0.005;
    if (this.skywardStages[1].visible) {
      const spanX = 11.4 * stageScaleX;
      const eps = 0.08;
      for (let i = 0; i < this.skyHangGliders.length; i++) {
        const hg = this.skyHangGliders[i];
        const evalGlider = (tt, out) => {
          const p = ((tt * hg.speed * 0.072 + hg.phase * 0.16) % 1.0 + 1.0) % 1.0;
          const x = THREE.MathUtils.lerp(-spanX, spanX, hg.dir > 0 ? p : 1.0 - p);
          const thermalS = Math.sin(p * Math.PI * 2.0 + hg.phase) * 1.15;
          const climb = (p - 0.5) * 1.25;
          const y = hg.baseY + thermalS + climb;
          const z = hg.z + Math.cos(p * Math.PI * 2.0 + hg.phase) * 1.35;
          out.set(x, y, z);
        };
        evalGlider(t, this._skyPos);
        evalGlider(t + eps, this._skyNextPos);
        this._skyVel.subVectors(this._skyNextPos, this._skyPos).divideScalar(eps);
        hg.root.position.copy(this._skyPos);

        const pNow = ((t * hg.speed * 0.072 + hg.phase * 0.16) % 1.0 + 1.0) % 1.0;
        const bank = Math.sin(pNow * Math.PI * 2.0 + hg.phase) * 0.44 * hg.dir;
        orientAlongVel(hg.root, this._skyVel, bank);
        // Subtle human pilot weight-shift into each banked thermal turn!
        hg.pilotGroup.position.x = THREE.MathUtils.clamp(-bank * 0.24, -0.14, 0.14);
        hg.pilotGroup.rotation.z = bank * 0.32;

        const edgeFade = THREE.MathUtils.smoothstep(pNow, 0.0, 0.12) * THREE.MathUtils.smoothstep(1.0 - pNow, 0.0, 0.12);
        applyMats(hg.mats, vis1 * edgeFade);
      }
    }

    // ---- STAGE 3: 5-Ship Historical Airship Fleet Drifting Across High Sky ----
    const vis2 = wSkyward * stageWeight(2);
    this.skywardStages[2].visible = vis2 > 0.005;
    if (this.skywardStages[2].visible) {
      const spanX = 13.4 * stageScaleX;
      for (let i = 0; i < this.skyBlimps.length; i++) {
        const bl = this.skyBlimps[i];
        const p = ((t * bl.speed * 0.044 + bl.phase) % 1.0 + 1.0) % 1.0;
        const bx = THREE.MathUtils.lerp(-spanX, spanX, bl.dir > 0 ? p : 1.0 - p);
        const bobPhase = t * 0.24 + bl.phase * 6.283;
        const by = bl.baseY + Math.sin(bobPhase) * 0.42;
        const bz = bl.z + Math.cos(t * 0.16 + bl.phase * 6.283) * 0.62;
        bl.root.position.set(bx, by, bz);
        bl.root.rotation.set(
          -Math.cos(bobPhase) * 0.042,
          bl.dir > 0 ? Math.PI * 0.5 - 0.14 : -Math.PI * 0.5 + 0.14,
          Math.sin(t * 0.19 + bl.phase * 6.283) * 0.032
        );
        for (let pr = 0; pr < bl.props.length; pr++) {
          bl.props[pr].rotation.z = t * 18.0 + pr * 1.4;
        }
        if (bl.rudderPivot) {
          bl.rudderPivot.rotation.y = Math.sin(t * 0.55 + bl.phase * 6.283) * 0.16;
        }
        const edgeFade = THREE.MathUtils.smoothstep(p, 0.0, 0.13) * THREE.MathUtils.smoothstep(1.0 - p, 0.0, 0.13);
        applyMats(bl.mats, vis2 * edgeFade);
      }
    }

    // ---- STAGE 4: Revolving, Floating & Gently Falling Satellites ----
    const vis3 = wSkyward * stageWeight(3);
    this.skywardStages[3].visible = vis3 > 0.005;
    if (this.skywardStages[3].visible) {
      const spanX = 11.0 * stageScaleX;
      for (let i = 0; i < this.skySatellites.length; i++) {
        const sat = this.skySatellites[i];
        let fade = 1.0;
        if (sat.kind === 'revolving') {
          // Sweeping upper orbital arc while steadily revolving around its main axis
          const p = ((t * 0.046 + 0.12) % 1.0 + 1.0) % 1.0;
          const sx = THREE.MathUtils.lerp(-spanX, spanX, p);
          const sy = 2.05 + Math.sin(p * Math.PI) * 1.45;
          sat.root.position.set(sx, sy, sat.baseZ);
          sat.root.rotation.set(0.32, -0.25, -0.18);
          sat.spinGroup.rotation.set(t * 0.55, t * 0.42, 0.22);
          fade = THREE.MathUtils.smoothstep(p, 0.0, 0.13) * THREE.MathUtils.smoothstep(1.0 - p, 0.0, 0.13);
        } else if (sat.kind === 'floating') {
          // Serene floating orbital telescope gliding right-to-left across mid-sky
          const p = ((t * 0.038 + 0.58) % 1.0 + 1.0) % 1.0;
          const sx = THREE.MathUtils.lerp(spanX, -spanX, p);
          const sy = -0.35 + Math.sin(t * 0.26 + sat.phase) * 0.72;
          sat.root.position.set(sx, sy, sat.baseZ);
          sat.root.rotation.set(0.26 + Math.sin(t * 0.20) * 0.12, 0.18, 0.14 + Math.cos(t * 0.18) * 0.10);
          sat.spinGroup.rotation.set(t * 0.22, Math.sin(t * 0.19) * 0.28, 0);
          fade = THREE.MathUtils.smoothstep(p, 0.0, 0.14) * THREE.MathUtils.smoothstep(1.0 - p, 0.0, 0.14);
        } else {
          // Slowly tumbling, gently falling decaying-orbit CubeSat with soft reentry warmth
          const p = ((t * 0.052 + 0.30) % 1.0 + 1.0) % 1.0;
          const sx = THREE.MathUtils.lerp(-6.8, 6.2, p) * stageScaleX;
          const sy = THREE.MathUtils.lerp(4.4, -4.6, p * p * 0.55 + p * 0.45);
          sat.root.position.set(sx, sy, sat.baseZ + p * 0.8);
          sat.spinGroup.rotation.set(t * 0.82, t * 0.64, t * 0.52);
          fade = THREE.MathUtils.smoothstep(p, 0.0, 0.14) * THREE.MathUtils.smoothstep(1.0 - p, 0.0, 0.16);
          if (sat.reentryMat) {
            sat.reentryMat.userData.maxOp = 0.12 + THREE.MathUtils.smoothstep(p, 0.35, 0.85) * 0.52;
          }
        }
        applyMats(sat.mats, vis3 * fade);
      }
    }

    // ---- SHARED MOON ANCHOR (Bridges Stage 5 Rockets -> Stage 6 Saucer Flyby) ----
    const vis4Raw = stageWeight(4);
    const vis4 = wSkyward * vis4Raw;
    const s6Start = stageDur * 5.0 - 2.8;
    const s6Span = cycleDur - s6Start;
    const s6Active = cycleT >= s6Start;
    const s6u = s6Active ? THREE.MathUtils.clamp((cycleT - s6Start) / s6Span, 0, 1) : 0;

    const ownMoonX = -5.4 * stageScaleX;
    const ownMoonY = 3.55;
    const ownMoonZ = -10.8;

    if (hasBgMoon) {
      this._skyMoonTarget.set(bgMoonWorldX, bgMoonWorldY, -10.5);
      this.skyMoon.group.visible = false;
    } else {
      this._skyMoonTarget.set(ownMoonX, ownMoonY, ownMoonZ);
      const moonBridge = s6Active ? (1.0 - THREE.MathUtils.smoothstep(s6u, 0.36, 0.78)) : 0;
      const moonVis = wSkyward * Math.max(vis4Raw, moonBridge);
      this.skyMoon.group.visible = moonVis > 0.005;
      if (this.skyMoon.group.visible) {
        this.skyMoon.group.position.set(ownMoonX, ownMoonY + Math.sin(t * 0.16) * 0.14, ownMoonZ);
        this.skyMoon.sphere.rotation.y = -0.35 + t * 0.035;
        applyMats(this.skyMoon.mats, moonVis);
      }
    }

    // ---- STAGE 5: Rocket Ships Ascending Along Curved Arcs Toward the Moon ----
    this.skywardStages[4].visible = vis4 > 0.005;
    if (this.skywardStages[4].visible) {
      const eps = 0.015;
      for (let i = 0; i < this.skyRockets.length; i++) {
        const rc = this.skyRockets[i];
        const u = ((t * 0.088 + rc.offset) % 1.0 + 1.0) % 1.0;

        const evalRocket = (uu, out) => {
          const ease = THREE.MathUtils.smoothstep(uu, 0.0, 1.0) * 0.25 + uu * 0.75;
          const inv = 1.0 - ease;
          const sx = rc.startX * stageScaleX;
          const cx = rc.ctrlX * stageScaleX;
          const tx = this._skyMoonTarget.x;
          const ty = this._skyMoonTarget.y;
          const tz = this._skyMoonTarget.z + 1.25;
          out.set(
            inv * inv * sx + 2 * inv * ease * cx + ease * ease * tx,
            inv * inv * rc.startY + 2 * inv * ease * rc.ctrlY + ease * ease * ty,
            inv * inv * rc.startZ + 2 * inv * ease * (rc.startZ - 1.6) + ease * ease * tz
          );
        };

        evalRocket(u, this._skyPos);
        evalRocket(Math.min(0.998, u + eps), this._skyNextPos);
        this._skyVel.subVectors(this._skyNextPos, this._skyPos);
        rc.root.position.copy(this._skyPos);
        orientAlongVel(rc.root, this._skyVel, 0);

        // Gentle axial roll + perspective shrinking as the rocket climbs deeper toward the Moon
        rc.spinGroup.rotation.z = t * 0.65 + i * 2.1;
        const distScale = rc.scale * THREE.MathUtils.lerp(1.06, 0.42, u);
        rc.root.scale.setScalar(distScale);

        // Lively translucent engine plume thrust flicker
        const flicker = 0.86 + Math.sin(t * 28.0 + i * 3.7) * 0.14 + Math.cos(t * 43.0 + i) * 0.08;
        rc.plumeGroup.scale.set(1.0, 1.0, flicker * THREE.MathUtils.lerp(1.18, 0.68, u));

        const launchFade = THREE.MathUtils.smoothstep(u, 0.0, 0.10) * THREE.MathUtils.smoothstep(1.0 - u, 0.0, 0.16);
        applyMats(rc.mats, vis4 * launchFade);
      }
    }

    // ---- STAGE 6 (GRAND FADE-OUT): Iconic Hero Flying Saucer Sailing Past the Moon Toward Neptune ----
    this.skywardStages[5].visible = s6Active && wSkyward > 0.005;
    if (this.skywardStages[5].visible) {
      // Distant sapphire Neptune (safely left of top-right TV clock/weather HUD)
      const nepX = 3.9 * stageScaleX;
      const nepY = 2.35;
      const nepZ = -12.4;
      this.skyNeptune.group.position.set(nepX, nepY + Math.sin(t * 0.14 + 0.8) * 0.12, nepZ);
      this.skyNeptune.sphere.rotation.y = 0.45 + t * 0.042;
      const neptuneFade =
        THREE.MathUtils.smoothstep(s6u, 0.08, 0.30) *
        THREE.MathUtils.smoothstep(1.0 - s6u, 0.0, 0.24);
      applyMats(this.skyNeptune.mats, wSkyward * neptuneFade);

      // Hero Flying Saucer sweeping smoothly past the Moon -> foreground showcase -> deep space toward Neptune
      const u = THREE.MathUtils.smoothstep(s6u, 0.0, 1.0) * 0.20 + s6u * 0.80;
      const p0x = this._skyMoonTarget.x - 0.95;
      const p0y = this._skyMoonTarget.y - 0.55;
      const p0z = -10.2;
      const p1x = -1.75 * stageScaleX;
      const p1y = 0.05;
      const p1z = -3.35;
      const p2x = 1.60 * stageScaleX;
      const p2y = 1.38;
      const p2z = -7.2;
      const p3x = nepX - 0.22;
      const p3y = nepY + 0.14;
      const p3z = nepZ + 1.45;

      const evalSaucer = (uu, out) => {
        const inv = 1.0 - uu;
        const b0 = inv * inv * inv;
        const b1 = 3 * inv * inv * uu;
        const b2 = 3 * inv * uu * uu;
        const b3 = uu * uu * uu;
        out.set(
          b0 * p0x + b1 * p1x + b2 * p2x + b3 * p3x,
          b0 * p0y + b1 * p1y + b2 * p2y + b3 * p3y + Math.sin(uu * Math.PI * 3.0) * 0.18,
          b0 * p0z + b1 * p1z + b2 * p2z + b3 * p3z
        );
      };

      const eps = 0.012;
      evalSaucer(u, this._skyPos);
      evalSaucer(Math.min(0.998, u + eps), this._skyNextPos);
      this._skyVel.subVectors(this._skyNextPos, this._skyPos).divideScalar(eps);

      const sr = this.skySaucer;
      sr.root.position.copy(this._skyPos);

      // Classic saucer hover tilt: slightly pitched toward viewer so cupola + rim lights gleam, banking into the turn
      const bankZ = THREE.MathUtils.clamp(-this._skyVel.y * 0.032, -0.26, 0.26) + Math.sin(t * 1.1) * 0.04;
      const pitchX = 0.28 + THREE.MathUtils.clamp(this._skyVel.z * 0.012, -0.14, 0.16) + Math.cos(t * 0.9) * 0.03;
      sr.root.rotation.set(pitchX, 0, bankZ);

      // Continuous majestic disc rotation
      sr.spinGroup.rotation.y = t * 1.25;

      // Perspective hero swell across mid-screen before gliding off toward Neptune
      const midSwell = Math.sin(THREE.MathUtils.clamp(u, 0, 1) * Math.PI);
      const saucerScale = THREE.MathUtils.lerp(0.76, 0.25, u) + midSwell * 0.56;
      sr.root.scale.setScalar(saucerScale);

      const saucerFade =
        THREE.MathUtils.smoothstep(s6u, 0.0, 0.11) *
        THREE.MathUtils.smoothstep(1.0 - s6u, 0.0, 0.22);
      const finalSaucerAlpha = wSkyward * saucerFade;
      applyMats(sr.mats, finalSaucerAlpha);

      // Chasing classic sci-fi cyan & emerald rim-light pulse + underside hover shimmer
      for (let l = 0; l < sr.rimLights.length; l++) {
        const rl = sr.rimLights[l];
        const wave = 0.5 + 0.5 * Math.sin(t * 5.6 - rl.idx * 0.5236);
        rl.bulbMat.emissiveIntensity = 0.85 + wave * 1.65;
        rl.glowMat.opacity = finalSaucerAlpha * (0.28 + wave * 0.46);
        const gs = 0.34 + wave * 0.22;
        rl.glow.scale.set(gs, gs, 1);
      }
      sr.glowMat.opacity = finalSaucerAlpha * (0.42 + Math.sin(t * 4.2) * 0.12);
      sr.coreMat.emissiveIntensity = 1.15 + Math.sin(t * 3.1) * 0.35;
    }
  },
  onHide() {
    // Reset sequence age when off-screen so every visit starts cleanly at Stage 1 (Paper Planes!)
    this._skywardAge = 0;
    if (this.skyMoon) this.skyMoon.group.visible = false;
  },

};
