import * as THREE from 'three';

export default {
  id: 18,
  rootProp: "woodlandGroup",

  init() {
    this.woodlandGroup = new THREE.Group();
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // Helper: create procedural veined autumn leaf CanvasTexture (palmate for maple, pinnate for oak/birch)
    const createLeafTexture = (baseHex, edgeHex, veinHex, palmate) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');

      // Rich radial/linear autumn pigment blend with warm mottling
      const bg = ctx.createRadialGradient(128, 178, 14, 128, 120, 155);
      bg.addColorStop(0.0, baseHex);
      bg.addColorStop(0.68, baseHex);
      bg.addColorStop(1.0, edgeHex);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 256);

      // Subtle sun-dappled autumnal color mottling
      for (let i = 0; i < 42; i++) {
        const px = ((i * 73) % 240) + 8;
        const py = ((i * 137) % 240) + 8;
        const r = 14 + (i % 5) * 7;
        const g = ctx.createRadialGradient(px, py, 2, px, py, r);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(255, 226, 140, 0.16)' : 'rgba(92, 24, 8, 0.16)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - r, py - r, r * 2, r * 2);
      }

      // Crisp botanical venation
      ctx.strokeStyle = veinHex;
      ctx.lineCap = 'round';
      if (palmate) {
        const rays = [
          { x: 128, y: 18, w: 3.4 },
          { x: 42, y: 84, w: 2.8 },
          { x: 214, y: 84, w: 2.8 },
          { x: 34, y: 174, w: 2.2 },
          { x: 222, y: 174, w: 2.2 },
        ];
        for (let i = 0; i < rays.length; i++) {
          const ray = rays[i];
          ctx.lineWidth = ray.w;
          ctx.beginPath();
          ctx.moveTo(128, 224);
          ctx.lineTo(ray.x, ray.y);
          ctx.stroke();

          // Fine branching lateral veins off each palmate rib
          ctx.lineWidth = 1.25;
          for (let k = 1; k <= 4; k++) {
            const frac = k * 0.20;
            const bx = 128 + (ray.x - 128) * frac;
            const by = 224 + (ray.y - 224) * frac;
            const dx = (ray.x - 128) * 0.16;
            const dy = (ray.y - 224) * 0.16;
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.lineTo(bx - dy * 0.85 + dx * 0.55, by + dx * 0.85 + dy * 0.55);
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + dy * 0.85 + dx * 0.55, by - dx * 0.85 + dy * 0.55);
            ctx.stroke();
          }
        }
      } else {
        // Central midrib + graceful pinnate branching veins
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(128, 236);
        ctx.lineTo(128, 20);
        ctx.stroke();

        ctx.lineWidth = 1.65;
        for (let k = 0; k < 7; k++) {
          const y0 = 208 - k * 26;
          const span = 78 * Math.sin(((k + 1) / 8) * Math.PI);
          ctx.beginPath();
          ctx.moveTo(128, y0);
          ctx.quadraticCurveTo(128 - span * 0.55, y0 - 10, 128 - span, y0 - 26);
          ctx.moveTo(128, y0);
          ctx.quadraticCurveTo(128 + span * 0.55, y0 - 10, 128 + span, y0 - 26);
          ctx.stroke();
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Helper: create procedural acorn nut-grain & cross-hatched cupule cap CanvasTextures
    const createAcornNutTex = () => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0.0, '#6b2f10');
      g.addColorStop(0.42, '#92400e');
      g.addColorStop(0.85, '#78350f');
      g.addColorStop(1.0, '#451a03');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      // Subtle vertical oak-nut luster striations
      for (let i = 0; i < 36; i++) {
        const x = (i / 36) * 128;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 178, 0.10)' : 'rgba(38, 14, 4, 0.14)';
        ctx.fillRect(x, 0, 2, 128);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    const createAcornCapTex = () => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#4a2511';
      ctx.fillRect(0, 0, 128, 128);
      // Tactile diamond-scale cupule weave
      ctx.strokeStyle = 'rgba(20, 8, 2, 0.65)';
      ctx.lineWidth = 2.0;
      for (let y = -128; y < 256; y += 14) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(128, y + 96);
        ctx.moveTo(128, y);
        ctx.lineTo(0, y + 96);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(180, 118, 68, 0.24)';
      for (let row = 0; row < 12; row++) {
        for (let col = 0; col < 12; col++) {
          const cx = col * 11 + (row % 2) * 5.5;
          const cy = row * 11;
          ctx.beginPath();
          ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Helper: normalize planar ShapeGeometry UVs to [0,1] and add organic 3D leaf camber/wind-cupping
    const sculptCurvedLeafGeo = (shape, cupAmp = 0.095, archAmp = 0.08) => {
      const geo = new THREE.ShapeGeometry(shape, 10);
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      const sx = Math.max(bb.max.x - bb.min.x, 0.001);
      const sy = Math.max(bb.max.y - bb.min.y, 0.001);
      const pos = geo.attributes.position;
      const uvs = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const u = (x - bb.min.x) / sx;
        const v = (y - bb.min.y) / sy;
        uvs[i * 2] = u;
        uvs[i * 2 + 1] = v;
        const nx = (u - 0.5) * 2.0;
        const ny = v;
        const z = Math.sin(ny * Math.PI) * archAmp
          - (nx * nx) * cupAmp
          + Math.sin(nx * 4.2 + ny * 2.4) * 0.025;
        pos.setZ(i, z);
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.computeVertexNormals();
      return geo;
    };

    // Species A: Authentic 5-Lobed Sugar Maple Leaf silhouette
    const buildMapleLeafGeo = () => {
      const s = new THREE.Shape();
      s.moveTo(0.0, 0.0);
      // Right lower lobe
      s.lineTo(0.24, 0.02);
      s.lineTo(0.50, -0.05);
      s.lineTo(0.38, 0.12);
      s.lineTo(0.64, 0.24);
      s.lineTo(0.42, 0.30);
      s.lineTo(0.32, 0.34);
      // Right main lateral lobe
      s.lineTo(0.62, 0.44);
      s.lineTo(0.56, 0.56);
      s.lineTo(0.84, 0.72);
      s.lineTo(0.58, 0.76);
      s.lineTo(0.62, 0.90);
      s.lineTo(0.34, 0.80);
      s.lineTo(0.25, 0.74);
      // Center tall crown lobe
      s.lineTo(0.36, 1.04);
      s.lineTo(0.20, 1.02);
      s.lineTo(0.24, 1.24);
      s.lineTo(0.10, 1.18);
      s.lineTo(0.0, 1.44);
      // Mirror left half symmetrically
      s.lineTo(-0.10, 1.18);
      s.lineTo(-0.24, 1.24);
      s.lineTo(-0.20, 1.02);
      s.lineTo(-0.36, 1.04);
      s.lineTo(-0.25, 0.74);
      s.lineTo(-0.34, 0.80);
      s.lineTo(-0.62, 0.90);
      s.lineTo(-0.58, 0.76);
      s.lineTo(-0.84, 0.72);
      s.lineTo(-0.56, 0.56);
      s.lineTo(-0.62, 0.44);
      s.lineTo(-0.32, 0.34);
      s.lineTo(-0.42, 0.30);
      s.lineTo(-0.64, 0.24);
      s.lineTo(-0.38, 0.12);
      s.lineTo(-0.50, -0.05);
      s.lineTo(-0.24, 0.02);
      s.closePath();
      return sculptCurvedLeafGeo(s, 0.10, 0.09);
    };

    // Species B: Deeply Scalloped Autumn Oak Leaf silhouette
    const buildOakLeafGeo = () => {
      const s = new THREE.Shape();
      s.moveTo(0.0, 0.0);
      s.bezierCurveTo(0.18, 0.06, 0.32, 0.14, 0.28, 0.24);
      s.bezierCurveTo(0.22, 0.30, 0.15, 0.34, 0.20, 0.40);
      s.bezierCurveTo(0.38, 0.44, 0.52, 0.54, 0.44, 0.66);
      s.bezierCurveTo(0.36, 0.72, 0.20, 0.72, 0.24, 0.80);
      s.bezierCurveTo(0.44, 0.86, 0.54, 0.98, 0.42, 1.10);
      s.bezierCurveTo(0.34, 1.16, 0.18, 1.14, 0.20, 1.22);
      s.bezierCurveTo(0.30, 1.32, 0.18, 1.48, 0.0, 1.52);
      // Left mirror
      s.bezierCurveTo(-0.18, 1.48, -0.30, 1.32, -0.20, 1.22);
      s.bezierCurveTo(-0.18, 1.14, -0.34, 1.16, -0.42, 1.10);
      s.bezierCurveTo(-0.54, 0.98, -0.44, 0.86, -0.24, 0.80);
      s.bezierCurveTo(-0.20, 0.72, -0.36, 0.72, -0.44, 0.66);
      s.bezierCurveTo(-0.52, 0.54, -0.38, 0.44, -0.20, 0.40);
      s.bezierCurveTo(-0.15, 0.34, -0.22, 0.30, -0.28, 0.24);
      s.bezierCurveTo(-0.32, 0.14, -0.18, 0.06, 0.0, 0.0);
      return sculptCurvedLeafGeo(s, 0.085, 0.08);
    };

    // Species C: Graceful Tapered Golden Birch Leaf silhouette
    const buildBirchLeafGeo = () => {
      const s = new THREE.Shape();
      s.moveTo(0.0, 0.0);
      s.bezierCurveTo(0.34, 0.08, 0.54, 0.36, 0.44, 0.68);
      s.bezierCurveTo(0.36, 0.96, 0.16, 1.22, 0.0, 1.42);
      s.bezierCurveTo(-0.16, 1.22, -0.36, 0.96, -0.44, 0.68);
      s.bezierCurveTo(-0.54, 0.36, -0.34, 0.08, 0.0, 0.0);
      return sculptCurvedLeafGeo(s, 0.075, 0.07);
    };

    // Curved slender botanical petiole stem for leaves
    const petioleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.05, 0.0),
      new THREE.Vector3(0.03, -0.16, -0.02),
      new THREE.Vector3(0.09, -0.36, -0.05),
    ]);
    const petioleGeo = new THREE.TubeGeometry(petioleCurve, 10, 0.018, 6, false);

    // Sculpted 3D Acorn Lathe Geometries (smooth pointed nut + wider textured cupule cap + curved twig)
    const nutPts = [
      new THREE.Vector2(0.001, -0.50), // sharp bottom nib
      new THREE.Vector2(0.055, -0.44),
      new THREE.Vector2(0.18, -0.32),
      new THREE.Vector2(0.29, -0.10),
      new THREE.Vector2(0.31, 0.12),
      new THREE.Vector2(0.27, 0.28),
      new THREE.Vector2(0.001, 0.30),
    ];
    const acornNutGeo = new THREE.LatheGeometry(nutPts, 24);

    const capPts = [
      new THREE.Vector2(0.325, 0.08),
      new THREE.Vector2(0.355, 0.16),
      new THREE.Vector2(0.345, 0.27),
      new THREE.Vector2(0.285, 0.37),
      new THREE.Vector2(0.16, 0.44),
      new THREE.Vector2(0.045, 0.47),
      new THREE.Vector2(0.001, 0.47),
    ];
    const acornCapGeo = new THREE.LatheGeometry(capPts, 24);

    const acornTwigCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.45, 0.0),
      new THREE.Vector3(0.02, 0.58, 0.01),
      new THREE.Vector3(0.08, 0.72, -0.02),
    ]);
    const acornTwigGeo = new THREE.TubeGeometry(acornTwigCurve, 8, 0.028, 6, false);

    const mapleGeo = buildMapleLeafGeo();
    const oakGeo = buildOakLeafGeo();
    const birchGeo = buildBirchLeafGeo();

    // Rich natural autumn textures & shared materials (burnished amber, crimson, russet, golden ochre, oak brown)
    const mapleCrimsonTex = createLeafTexture('#c8281c', '#7c1212', 'rgba(255, 206, 128, 0.58)', true);
    const mapleAmberTex = createLeafTexture('#e07b16', '#9a2f08', 'rgba(255, 232, 165, 0.62)', true);
    const oakRussetTex = createLeafTexture('#b54714', '#6d2409', 'rgba(248, 198, 130, 0.52)', false);
    const birchGoldTex = createLeafTexture('#d89c14', '#9a5b0c', 'rgba(255, 244, 186, 0.58)', false);
    const acornNutTex = createAcornNutTex();
    const acornCapTex = createAcornCapTex();

    this.woodlandLeafMats = [
      {
        baseHex: new THREE.Color('#dc3826'),
        emissiveHex: new THREE.Color('#991b1b'),
        mat: new THREE.MeshStandardMaterial({
          map: mapleCrimsonTex,
          color: 0xdc3826,
          emissive: 0x991b1b,
          emissiveIntensity: 0.30,
          roughness: 0.44,
          metalness: 0.06,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        }),
      },
      {
        baseHex: new THREE.Color('#ea8c1e'),
        emissiveHex: new THREE.Color('#b45309'),
        mat: new THREE.MeshStandardMaterial({
          map: mapleAmberTex,
          color: 0xea8c1e,
          emissive: 0xb45309,
          emissiveIntensity: 0.32,
          roughness: 0.42,
          metalness: 0.08,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        }),
      },
      {
        baseHex: new THREE.Color('#c25018'),
        emissiveHex: new THREE.Color('#7c2d12'),
        mat: new THREE.MeshStandardMaterial({
          map: oakRussetTex,
          color: 0xc25018,
          emissive: 0x7c2d12,
          emissiveIntensity: 0.28,
          roughness: 0.48,
          metalness: 0.05,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        }),
      },
      {
        baseHex: new THREE.Color('#e0a61c'),
        emissiveHex: new THREE.Color('#a16207'),
        mat: new THREE.MeshStandardMaterial({
          map: birchGoldTex,
          color: 0xe0a61c,
          emissive: 0xa16207,
          emissiveIntensity: 0.30,
          roughness: 0.40,
          metalness: 0.08,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        }),
      },
    ];

    this.woodlandStemMat = new THREE.MeshStandardMaterial({
      color: 0x5c2e14,
      emissive: 0x2b1206,
      emissiveIntensity: 0.20,
      roughness: 0.78,
      metalness: 0.04,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.acornNutMat = new THREE.MeshStandardMaterial({
      map: acornNutTex,
      color: 0xa85520,
      emissive: 0x451a03,
      emissiveIntensity: 0.24,
      roughness: 0.24,
      metalness: 0.10,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.acornCapMat = new THREE.MeshStandardMaterial({
      map: acornCapTex,
      color: 0x6b3a1e,
      emissive: 0x271005,
      emissiveIntensity: 0.20,
      roughness: 0.84,
      metalness: 0.02,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    // 12 Free-wandering woodland elements (5 Maple, 2 Oak, 2 Birch, 3 Capped Acorns) with varied sizes,
    // random initial orientations & organic non-gridded scatter across the full canvas
    const woodlandSpecs = [
      { kind: 'maple', matIdx: 0, scale: 1.18 },
      { kind: 'acorn', matIdx: 0, scale: 0.94 },
      { kind: 'birch', matIdx: 3, scale: 0.84 },
      { kind: 'maple', matIdx: 1, scale: 0.92 },
      { kind: 'oak',   matIdx: 2, scale: 1.14 },
      { kind: 'maple', matIdx: 1, scale: 1.24 },
      { kind: 'acorn', matIdx: 0, scale: 1.10 },
      { kind: 'birch', matIdx: 3, scale: 1.06 },
      { kind: 'acorn', matIdx: 0, scale: 0.82 },
      { kind: 'maple', matIdx: 0, scale: 0.80 },
      { kind: 'oak',   matIdx: 2, scale: 0.96 },
      { kind: 'maple', matIdx: 1, scale: 1.08 },
    ];

    this.woodlandItems = [];
    for (let i = 0; i < woodlandSpecs.length; i++) {
      const cfg = woodlandSpecs[i];
      const root = new THREE.Group();

      if (cfg.kind === 'acorn') {
        const nut = new THREE.Mesh(acornNutGeo, this.acornNutMat);
        const cap = new THREE.Mesh(acornCapGeo, this.acornCapMat);
        const twig = new THREE.Mesh(acornTwigGeo, this.woodlandStemMat);
        root.add(nut, cap, twig);
      } else {
        const leafGeo = cfg.kind === 'maple' ? mapleGeo : (cfg.kind === 'oak' ? oakGeo : birchGeo);
        const blade = new THREE.Mesh(leafGeo, this.woodlandLeafMats[cfg.matIdx].mat);
        blade.position.y = -0.52;
        const stem = new THREE.Mesh(petioleGeo, this.woodlandStemMat);
        stem.position.y = -0.52;
        root.add(blade, stem);
      }

      root.scale.setScalar(cfg.scale);
      this.woodlandGroup.add(root);

      // Organic non-gridded starting scatter (rejection-spaced so nothing starts overlapping)
      let sx = (Math.random() - 0.5) * 14.0;
      let sy = (Math.random() - 0.5) * 7.2;
      for (let attempt = 0; attempt < 24; attempt++) {
        let ok = true;
        for (let j = 0; j < this.woodlandItems.length; j++) {
          if (Math.hypot(sx - this.woodlandItems[j].x, sy - this.woodlandItems[j].y) < 2.35) {
            ok = false;
            break;
          }
        }
        if (ok) break;
        sx = (Math.random() - 0.5) * 14.4;
        sy = (Math.random() - 0.5) * 7.4;
      }

      const isAcorn = cfg.kind === 'acorn';
      const dirAng = Math.random() * Math.PI * 2;
      const speed = isAcorn ? (0.20 + Math.random() * 0.14) : (0.24 + Math.random() * 0.18);
      this.woodlandItems.push({
        root,
        isAcorn,
        x: sx,
        y: sy,
        z: (Math.random() - 0.5) * 2.6,
        vx: Math.cos(dirAng) * speed,
        vy: Math.sin(dirAng) * speed,
        speed,
        baseScale: cfg.scale,
        radius: 1.18 * cfg.scale,
        baseAngleZ: (Math.random() - 0.5) * Math.PI * 1.6,
        phase: Math.random() * Math.PI * 2,
        wanderFreq: 0.14 + Math.random() * 0.14,
        spinX: (Math.random() < 0.5 ? 1 : -1) * (isAcorn ? 0.12 : 0.18),
        spinY: (Math.random() < 0.5 ? 1 : -1) * (isAcorn ? 0.18 : 0.24),
        spinZ: (Math.random() < 0.5 ? 1 : -1) * (isAcorn ? 0.08 : 0.14),
      });
    }

    this.woodlandGroup.visible = false;
    this.scene.add(this.woodlandGroup);
    return this.woodlandGroup;
  },

  update({ dt: safeDt, t, weight: wWoodland, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    // Natural autumn hues softly tinted (~16%) by the active palette, translucent so layers underneath shimmer through
    for (let m = 0; m < this.woodlandLeafMats.length; m++) {
      const entry = this.woodlandLeafMats[m];
      entry.mat.opacity = wWoodland * 0.69;
      entry.mat.color.copy(entry.baseHex).lerp(this._curKey, 0.15).lerp(this._curRim, 0.06);
      entry.mat.emissive.copy(entry.emissiveHex).lerp(this._curKey, 0.22);
    }

    this.woodlandStemMat.opacity = wWoodland * 0.71;
    this.acornNutMat.opacity = wWoodland * 0.75;
    this.acornNutMat.depthWrite = false;
    this.acornNutMat.emissive.copy(this._curKey).multiplyScalar(0.16);

    this.acornCapMat.opacity = wWoodland * 0.77;
    this.acornCapMat.depthWrite = false;
    this.acornCapMat.emissive.copy(this._curRim).multiplyScalar(0.10);

    const wanderHalfW = 7.4 * stageScaleX;
    const wanderHalfH = 3.8;
    this._stepFreeWandering(
      this.woodlandItems,
      safeDt,
      t,
      wanderHalfW,
      wanderHalfH,
      0.55,
      hasBgMoon,
      bgMoonWorldX,
      bgMoonWorldY
    );

    const baseZ = -6.8;
    for (let i = 0; i < this.woodlandItems.length; i++) {
      const item = this.woodlandItems[i];
      item.root.position.set(
        item.x,
        item.y,
        baseZ + item.z + Math.sin(t * 0.11 + item.phase) * 0.35
      );
      // Smooth gentle scale ease at viewport edges so leaves & acorns enter and exit organically
      item.root.scale.setScalar(Math.max(0.001, item.baseScale * (0.25 + 0.75 * item.edgeFade)));

      if (item.isAcorn) {
        item.root.rotation.set(
          Math.sin(t * 0.22 + item.phase) * 0.55 + t * item.spinX * 0.45,
          t * item.spinY + item.phase,
          item.baseAngleZ + Math.cos(t * 0.18 + item.phase) * 0.38
        );
      } else {
        item.root.rotation.set(
          Math.sin(t * 0.32 + item.phase) * 0.58 + t * item.spinX * 0.28,
          t * item.spinY + Math.cos(t * 0.24 + item.phase) * 0.40,
          item.baseAngleZ + Math.sin(t * 0.26 + item.phase * 0.8) * 0.52 + t * item.spinZ * 0.20
        );
      }
    }
  },
};
