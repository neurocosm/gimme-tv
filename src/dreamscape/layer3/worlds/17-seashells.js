import * as THREE from 'three';

export default {
  id: 17,
  rootProp: "seashellGroup",

  init() {
    this.seashellGroup = new THREE.Group();
    this.seashellHeroes = [];
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // 1. Shared linear bump map for crisp sculpted radial ribs & concentric growth ridges
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 512;
    bCanvas.height = 512;
    const bCtx = bCanvas.getContext('2d');
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);

    const ribCount = 15;
    for (let x = 0; x < 512; x += 2) {
      const u = x / 512;
      const rib = Math.cos(u * ribCount * Math.PI * 2);
      const fineStriation = Math.sin(u * ribCount * 6 * Math.PI * 2) * 0.25;
      const h = rib * 0.72 + fineStriation * 0.28;
      const bv = Math.max(0, Math.min(255, Math.floor(128 + h * 76)));
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x, 0, 2, 512);
    }
    for (let y = 0; y < 512; y += 2) {
      const v = y / 512;
      const band = Math.sin(v * 34 * Math.PI) * 0.55 + Math.sin(v * 92 * Math.PI) * 0.30 + Math.sin(v * 11 * Math.PI) * 0.35;
      const majorRing = Math.pow(Math.max(0, Math.sin(v * 14 * Math.PI + 0.4)), 6.0);
      const ringBump = Math.max(0, Math.min(255, Math.floor(128 + band * 44 - majorRing * 54)));
      bCtx.fillStyle = `rgba(${ringBump},${ringBump},${ringBump}, 0.55)`;
      bCtx.fillRect(0, y, 512, 2);
    }
    const shellBumpTex = new THREE.CanvasTexture(bCanvas);
    shellBumpTex.wrapS = THREE.RepeatWrapping;
    shellBumpTex.wrapT = THREE.ClampToEdgeWrapping;
    shellBumpTex.needsUpdate = true;
    this._ownedTextures.push(shellBumpTex);

    // Helper: create rich, high-contrast natural coastal shell albedo texture (coral, tawny-sienna, mahogany-rose, abalone)
    const createShellAlbedoTex = (stops, grooveRgba, ringRgba, crestRgba, chevronTint = null) => {
      const sCanvas = document.createElement('canvas');
      sCanvas.width = 512;
      sCanvas.height = 512;
      const sCtx = sCanvas.getContext('2d');

      const baseGrad = sCtx.createLinearGradient(0, 0, 0, 512);
      baseGrad.addColorStop(0.0, stops[0]);
      baseGrad.addColorStop(0.35, stops[1]);
      baseGrad.addColorStop(0.72, stops[2]);
      baseGrad.addColorStop(1.0, stops[3]);
      sCtx.fillStyle = baseGrad;
      sCtx.fillRect(0, 0, 512, 512);

      // Rich radial flute shading (darker grooves & sunlit rib crests so intricate flutes stand out sharply)
      for (let x = 0; x < 512; x += 2) {
        const u = x / 512;
        const rib = Math.cos(u * ribCount * Math.PI * 2);
        const fine = Math.sin(u * ribCount * 6 * Math.PI * 2) * 0.24;
        const h = rib * 0.76 + fine * 0.24;
        if (h > 0) {
          sCtx.fillStyle = crestRgba(h * 0.30);
        } else {
          sCtx.fillStyle = grooveRgba(-h * 0.42);
        }
        sCtx.fillRect(x, 0, 2, 512);
      }

      // Organic concentric growth-ring color bands & natural shell mottling
      for (let y = 0; y < 512; y += 2) {
        const v = y / 512;
        const band = Math.sin(v * 32 * Math.PI) * 0.55 + Math.sin(v * 86 * Math.PI) * 0.28 + Math.sin(v * 11 * Math.PI) * 0.38;
        const majorRing = Math.pow(Math.max(0, Math.sin(v * 14 * Math.PI + 0.4)), 5.0);
        if (majorRing > 0.28) {
          sCtx.fillStyle = ringRgba(majorRing * 0.54);
          sCtx.fillRect(0, y, 512, 4);
        } else if (band > 0.12) {
          sCtx.fillStyle = crestRgba(band * 0.20);
          sCtx.fillRect(0, y, 512, 2);
        } else {
          sCtx.fillStyle = grooveRgba(-band * 0.24);
          sCtx.fillRect(0, y, 512, 2);
        }
      }

      // Optional natural tiger/chevron speckle bands (authentic coastal cockle & conch markings)
      if (chevronTint) {
        sCtx.strokeStyle = chevronTint;
        sCtx.lineWidth = 4.5;
        for (let row = 0; row < 9; row++) {
          const yBase = 48 + row * 50;
          sCtx.beginPath();
          for (let x = 0; x <= 512; x += 16) {
            const zig = ((x / 16) % 2 === 0 ? -10 : 10) + Math.sin(row * 1.9 + x * 0.04) * 5;
            if (x === 0) sCtx.moveTo(x, yBase + zig);
            else sCtx.lineTo(x, yBase + zig);
          }
          sCtx.stroke();
        }
      }

      const tex = new THREE.CanvasTexture(sCanvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // 4 Authentic Natural Coastal Shell Finishes (Sunset Coral, Tawny Sienna, Mahogany Rose Conch, Abalone Sea-Lavender)
    const coralScallopTex = createShellAlbedoTex(
      ['#f7e2d0', '#e89b78', '#c96248', '#8f3828'],
      (a) => `rgba(92, 32, 22, ${a})`,
      (a) => `rgba(116, 40, 26, ${a})`,
      (a) => `rgba(255, 240, 224, ${a})`
    );
    const tawnyClamTex = createShellAlbedoTex(
      ['#f2dec2', '#d49d6a', '#a86234', '#6b381a'],
      (a) => `rgba(74, 38, 16, ${a})`,
      (a) => `rgba(88, 44, 18, ${a})`,
      (a) => `rgba(252, 236, 206, ${a})`,
      'rgba(96, 42, 16, 0.34)'
    );
    const roseConchTex = createShellAlbedoTex(
      ['#eed4c8', '#d08b7a', '#9e4c42', '#5c2424'],
      (a) => `rgba(68, 22, 24, ${a})`,
      (a) => `rgba(84, 30, 28, ${a})`,
      (a) => `rgba(252, 232, 222, ${a})`,
      'rgba(108, 44, 34, 0.28)'
    );

    // Authentic Tiger-Striped Chambered Nautilus Texture (warm ivory cream with burnt-sienna flame stripes along the spiral)
    const createNautilusTex = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 512, 0);
      g.addColorStop(0.0, '#d8b496');
      g.addColorStop(0.45, '#f2e0ca');
      g.addColorStop(0.85, '#f8efe2');
      g.addColorStop(1.0, '#fbf6ee');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 512);

      // Flame-shaped burnt-sienna & mahogany tiger stripes sweeping across the outer spiral (u = x along spiral)
      for (let i = 0; i < 34; i++) {
        const x0 = (i / 34) * 512;
        const stripeW = 5 + (i % 3) * 2.5;
        ctx.beginPath();
        ctx.moveTo(x0, 0);
        for (let y = 0; y <= 512; y += 32) {
          const wave = Math.sin(y * 0.024 + i * 0.7) * 9.0;
          ctx.lineTo(x0 + wave + stripeW, y);
        }
        for (let y = 512; y >= 0; y -= 32) {
          const wave = Math.sin(y * 0.024 + i * 0.7) * 9.0;
          ctx.lineTo(x0 + wave - stripeW * 0.55, y);
        }
        ctx.closePath();
        const sg = ctx.createLinearGradient(0, 0, 0, 512);
        sg.addColorStop(0.0, 'rgba(138, 52, 24, 0.86)');
        sg.addColorStop(0.32, 'rgba(168, 72, 34, 0.78)');
        sg.addColorStop(0.62, 'rgba(182, 92, 48, 0.42)');
        sg.addColorStop(0.84, 'rgba(182, 92, 48, 0.08)');
        sg.addColorStop(1.0, 'rgba(248, 238, 224, 0.0)');
        ctx.fillStyle = sg;
        ctx.fill();
      }

      // Fine coastal growth lines along spiral length
      for (let x = 0; x < 512; x += 4) {
        ctx.fillStyle = x % 8 === 0 ? 'rgba(110, 58, 32, 0.14)' : 'rgba(255, 252, 246, 0.14)';
        ctx.fillRect(x, 0, 2, 512);
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };
    const nautilusTigerTex = createNautilusTex();

    // Authentic Weathered Oceanic Abalone Exterior Texture (coastal sea-teal, slate-bronze, pearl growth bands)
    const abaloneOuterTex = createShellAlbedoTex(
      ['#ccf0ea', '#449e9c', '#22747c', '#164c58'],
      (a) => `rgba(14, 58, 68, ${a})`,
      (a) => `rgba(38, 86, 82, ${a * 0.85})`,
      (a) => `rgba(204, 250, 244, ${a})`,
      'rgba(32, 118, 118, 0.28)'
    );

    // Authentic Oceanic Sea-Jade & Turquoise Crowned Murex Texture (luminous blue-green aqua, deep teal bands & seafoam spine crests)
    const murexTealTex = createShellAlbedoTex(
      ['#d2f7f2', '#38b2ac', '#147b86', '#0d4e5c'],
      (a) => `rgba(10, 52, 64, ${a})`,
      (a) => `rgba(18, 92, 96, ${a * 0.90})`,
      (a) => `rgba(214, 254, 248, ${a})`,
      'rgba(20, 124, 126, 0.34)'
    );

    // Iridescent Paua / Abalone Mother-of-Pearl Interior Texture (swirling peacock turquoise, sapphire, amethyst & seafoam)
    const createAbaloneNacreTex = () => {
      const aCanvas = document.createElement('canvas');
      aCanvas.width = 256;
      aCanvas.height = 256;
      const aCtx = aCanvas.getContext('2d');
      const aGrad = aCtx.createLinearGradient(0, 0, 256, 256);
      aGrad.addColorStop(0.0, '#14b8a6');
      aGrad.addColorStop(0.24, '#38bdf8');
      aGrad.addColorStop(0.48, '#818cf8');
      aGrad.addColorStop(0.72, '#c084fc');
      aGrad.addColorStop(0.88, '#2dd4bf');
      aGrad.addColorStop(1.0, '#67e8f9');
      aCtx.fillStyle = aGrad;
      aCtx.fillRect(0, 0, 256, 256);

      // Silky flowing iridescent nacre bands across the abalone bowl
      for (let i = 0; i < 18; i++) {
        aCtx.beginPath();
        const y0 = (i / 18) * 256;
        aCtx.moveTo(0, y0);
        for (let x = 0; x <= 256; x += 16) {
          const wave = Math.sin(x * 0.045 + i * 0.9) * 14 + Math.cos(x * 0.022 - i * 0.5) * 8;
          aCtx.lineTo(x, y0 + wave);
        }
        aCtx.strokeStyle = i % 3 === 0
          ? 'rgba(103, 232, 249, 0.26)'
          : i % 3 === 1
            ? 'rgba(192, 132, 252, 0.24)'
            : 'rgba(110, 231, 183, 0.25)';
        aCtx.lineWidth = 6;
        aCtx.stroke();
      }
      const tex = new THREE.CanvasTexture(aCanvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };
    const abaloneNacreTex = createAbaloneNacreTex();

    // 2. Procedural silky iridescent mother-of-pearl nacre interior texture
    const nCanvas = document.createElement('canvas');
    nCanvas.width = 256;
    nCanvas.height = 256;
    const nCtx = nCanvas.getContext('2d');
    const nGrad = nCtx.createLinearGradient(0, 0, 256, 256);
    nGrad.addColorStop(0.0, '#ffedd5');
    nGrad.addColorStop(0.28, '#fbcfe8');
    nGrad.addColorStop(0.56, '#bae6fd');
    nGrad.addColorStop(0.82, '#fde68a');
    nGrad.addColorStop(1.0, '#e9d5ff');
    nCtx.fillStyle = nGrad;
    nCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 3) {
      const shimmer = 0.08 + 0.08 * Math.sin(y * 0.16);
      nCtx.fillStyle = `rgba(255,255,255,${shimmer})`;
      nCtx.fillRect(0, y, 256, 2);
    }
    const shellNacreTex = new THREE.CanvasTexture(nCanvas);
    shellNacreTex.colorSpace = THREE.SRGBColorSpace;
    shellNacreTex.anisotropy = maxAniso;
    shellNacreTex.needsUpdate = true;
    this._ownedTextures.push(shellNacreTex);

    const makeOuterShellMat = (albedoTex, baseHex, doubleSided = false) => ({
      baseColor: new THREE.Color(baseHex),
      mat: new THREE.MeshStandardMaterial({
        map: albedoTex,
        bumpMap: shellBumpTex,
        bumpScale: 0.085,
        color: baseHex,
        emissive: 0x2c1e24,
        emissiveIntensity: 0.22,
        roughness: 0.42,
        metalness: 0.10,
        side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }),
    });

    this.shellVariantMats = [
      makeOuterShellMat(coralScallopTex, '#f4d2c4', false),
      makeOuterShellMat(tawnyClamTex, '#ecd2b4', false),
      makeOuterShellMat(roseConchTex, '#e8c4b8', true),
      makeOuterShellMat(nautilusTigerTex, '#f4e4d2', false),
      makeOuterShellMat(abaloneOuterTex, '#a6ece4', false),
      makeOuterShellMat(murexTealTex, '#9beee6', false),
    ];

    this.abaloneInnerMat = new THREE.MeshStandardMaterial({
      map: abaloneNacreTex,
      color: 0xd8fbff,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.36,
      roughness: 0.14,
      metalness: 0.44,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.shellInnerMat = new THREE.MeshStandardMaterial({
      map: shellNacreTex,
      color: 0xffeef4,
      emissive: 0xf9a8d4,
      emissiveIntensity: 0.30,
      roughness: 0.16,
      metalness: 0.36,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    this.shellPearlMat = new THREE.MeshStandardMaterial({
      color: 0xfff7e6,
      emissive: 0xfde68a,
      emissiveIntensity: 0.62,
      roughness: 0.08,
      metalness: 0.28,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    // Species A: Sculpted Fluted Scallop Valve (hinge at origin, fan along +Y, convex outside at +Z)
    const buildScallopValveGeo = () => {
      const uSegs = 40;
      const vSegs = 22;
      const verts = [];
      const uvs = [];
      const indices = [];
      const maxAng = 1.24; // ~71 deg each side = 142 deg fan

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs; // 0 = umbo hinge, 1 = scalloped outer margin
        for (let i = 0; i <= uSegs; i++) {
          const u = i / uSegs;
          const ang = (u - 0.5) * 2.0 * maxAng;

          // Classic scallop profile with delicate hinge ears (auricles) near v < 0.22
          const fanOutline = 0.94 + 0.10 * Math.cos(ang * 1.15);
          const scallopWave = 0.042 * Math.cos(u * 15.0 * Math.PI * 2.0) * Math.pow(v, 1.4);
          let r = (0.04 + v * 1.18) * (fanOutline + scallopWave);

          // Small wing-like auricles right beside the hinge
          const earMask = Math.exp(-Math.pow((v - 0.12) / 0.10, 2.0)) * Math.pow(Math.abs(u - 0.5) * 2.0, 2.4);
          const x = Math.sin(ang) * r + Math.sign(ang || 1) * earMask * 0.24;
          const y = Math.cos(ang) * r;

          // Domed convex cup + 15 real 3D radial flutes + subtle concentric growth steps
          const dome = Math.sin(v * Math.PI * 0.92) * (0.28 + 0.08 * Math.cos(ang * 1.2)) * (1.0 - 0.35 * Math.pow(Math.abs(u - 0.5) * 2.0, 2.0));
          const flutes = Math.cos(u * 15.0 * Math.PI * 2.0) * 0.046 * Math.pow(v, 0.9) * (1.0 - earMask * 0.7);
          const growthRings = Math.sin(v * 24.0 * Math.PI) * 0.009 * v;
          const z = Math.max(0.0, dome + flutes + growthRings);

          verts.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const row = uSegs + 1;
      for (let j = 0; j < vSegs; j++) {
        for (let i = 0; i < uSegs; i++) {
          const a = j * row + i;
          const b = j * row + (i + 1);
          const c = (j + 1) * row + (i + 1);
          const d = (j + 1) * row + i;
          // CCW winding: (+u = +X) x (+v = +Y) = +Z outward normal
          indices.push(a, b, d, b, c, d);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Species B: Deeper-Cupped Ribbed Cockle / Heart Clam Valve (hinge at origin, convex outside at +Z)
    const buildClamValveGeo = () => {
      const uSegs = 36;
      const vSegs = 22;
      const verts = [];
      const uvs = [];
      const indices = [];
      const maxAng = 1.38;

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        for (let i = 0; i <= uSegs; i++) {
          const u = i / uSegs;
          const ang = (u - 0.5) * 2.0 * maxAng;
          const edgeShape = 0.88 + 0.16 * Math.cos(ang * 0.95);
          const r = (0.04 + Math.pow(v, 0.92) * 1.06) * edgeShape;
          const x = Math.sin(ang) * r * 1.08;
          const y = Math.cos(ang) * r * 0.96;

          // Plumper, heart-like dome with 18 softer radial ribs & pronounced concentric growth bands
          const dome = Math.sin(Math.pow(v, 0.78) * Math.PI * 0.96) * 0.42 * (0.68 + 0.32 * Math.cos(ang * 1.1));
          const ribs = Math.cos(u * 18.0 * Math.PI * 2.0) * 0.024 * Math.pow(v, 0.85);
          const bands = Math.sin(v * 18.0 * Math.PI) * 0.015 * v;
          const z = Math.max(0.0, dome + ribs + bands);

          verts.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const row = uSegs + 1;
      for (let j = 0; j < vSegs; j++) {
        for (let i = 0; i < uSegs; i++) {
          const a = j * row + i;
          const b = j * row + (i + 1);
          const c = (j + 1) * row + (i + 1);
          const d = (j + 1) * row + i;
          indices.push(a, b, d, b, c, d);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Species C: Sculpted Spiral Ribbed Auger / Whelk Conch Shell (4.4 whorls tapering to spire point)
    const buildSpiralConchGeo = () => {
      const uSegs = 92; // along spiral length
      const vSegs = 16; // around whorl tube
      const maxTurns = 4.35;
      const verts = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= uSegs; i++) {
        const u = i / uSegs; // 0 = sharp spire apex, 1 = wide aperture lip
        const theta = u * maxTurns * Math.PI * 2.0;
        const axisY = -1.05 + u * 2.05;
        const coilR = 0.02 + Math.pow(u, 1.45) * 0.44;
        const tubeR = 0.018 + Math.pow(u, 1.50) * 0.40;
        // Slight flared aperture lip at very end
        const flare = u > 0.88 ? 1.0 + Math.pow((u - 0.88) / 0.12, 2.0) * 0.28 : 1.0;

        const cx = Math.cos(theta) * coilR;
        const cz = Math.sin(theta) * coilR;
        const rx = Math.cos(theta);
        const rz = Math.sin(theta);

        // Sculpted axial growth ribs around each whorl
        const axialRib = 1.0 + 0.095 * Math.sin(theta * 8.0) * Math.pow(u, 0.5);

        for (let j = 0; j <= vSegs; j++) {
          const v = j / vSegs;
          const phi = v * Math.PI * 2.0;
          const spiralCord = 1.0 + 0.055 * Math.sin(phi * 5.0);
          const rr = tubeR * flare * axialRib * spiralCord;

          const px = cx + rx * Math.cos(phi) * rr;
          const py = axisY + Math.sin(phi) * rr * 0.88;
          const pz = cz + rz * Math.cos(phi) * rr;

          verts.push(px, py, pz);
          uvs.push(v, u);
        }
      }

      const row = vSegs + 1;
      for (let i = 0; i < uSegs; i++) {
        for (let j = 0; j < vSegs; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          // Outward CCW winding around the spiral tube
          indices.push(a, d, b, b, d, c);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Species D: Sculpted Chambered Nautilus Shell (smooth logarithmic spiral matching our coastal shell aesthetic)
    const buildNautilusShellGeo = () => {
      const a = 0.036;
      const b = 0.195;
      const uSegs = 88;
      const vSegs = 24;
      const maxTheta = Math.PI * 5.65;
      const verts = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= uSegs; i++) {
        const u = i / uSegs;
        const theta = u * maxTheta;
        const rCenter = a * Math.exp(b * theta);
        const tubeR = rCenter * 0.58;
        const cx = Math.cos(theta) * rCenter;
        const cy = Math.sin(theta) * rCenter;
        const rx = Math.cos(theta);
        const ry = Math.sin(theta);

        for (let j = 0; j <= vSegs; j++) {
          const v = j / vSegs;
          const phi = v * Math.PI * 2.0;
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);
          const px = cx + rx * (cosP * tubeR);
          const py = cy + ry * (cosP * tubeR);
          const pz = sinP * tubeR * 0.72;
          verts.push(px, py, pz);
          uvs.push(u, v);
        }
      }

      const row = vSegs + 1;
      for (let i = 0; i < uSegs; i++) {
        for (let j = 0; j < vSegs; j++) {
          const aIdx = i * row + j;
          const bIdx = (i + 1) * row + j;
          const cIdx = (i + 1) * row + (j + 1);
          const dIdx = i * row + (j + 1);
          // Outward CCW winding around the logarithmic spiral whorl
          indices.push(aIdx, bIdx, dIdx, bIdx, cIdx, dIdx);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Species E: Sculpted Iridescent Abalone / Paua Ear Shell (asymmetrical coastal bowl with spiral beak & rim pores)
    const buildAbaloneShellGeo = () => {
      const uSegs = 48; // around rim
      const vSegs = 22; // apex to outer margin
      const verts = [];
      const uvs = [];
      const indices = [];

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs; // 0 = offset spiral beak/apex, 1 = outer undulating ear rim
        for (let i = 0; i <= uSegs; i++) {
          const u = i / uSegs;
          const theta = u * Math.PI * 2.0;

          // Asymmetric ear-shell silhouette (offset apex flaring into a wide gently scalloped coastal bowl)
          const rimWave = 1.0 + 0.048 * Math.sin(theta * 5.0 - 0.6) * v + 0.024 * Math.cos(theta * 11.0) * v;
          const rimX = Math.cos(theta) * 1.18 * rimWave;
          const rimY = Math.sin(theta) * 0.84 * rimWave * (1.0 + 0.12 * Math.cos(theta - 0.4));
          const apexX = -0.44;
          const apexY = -0.18;

          const radialEase = Math.pow(v, 0.90);
          const x = apexX + (rimX - apexX) * radialEase;
          const y = apexY + (rimY - apexY) * radialEase;

          // Arched dorsal shell back + sweeping spiral ribs + concentric growth steps + 6 signature respiratory pores
          const dome = Math.cos(v * Math.PI * 0.5) * 0.38 * (1.0 + 0.14 * Math.cos(theta - 0.55));
          const spiralRibs = Math.sin(theta * 9.0 - v * 6.5) * 0.022 * Math.sin(v * Math.PI);
          const growthSteps = Math.sin(v * 20.0 * Math.PI) * 0.011 * v;

          // Row of 6 sculpted raised respiratory pore rims arcing along the upper-front ridge
          let poreBump = 0.0;
          if (v > 0.52 && v < 0.88 && theta > 0.10 && theta < 1.65) {
            for (let pIdx = 0; pIdx < 6; pIdx++) {
              const pTheta = 0.24 + pIdx * 0.24;
              const pV = 0.72 - pIdx * 0.015;
              const dT = (theta - pTheta) / 0.068;
              const dV = (v - pV) / 0.068;
              const dist2 = dT * dT + dV * dV;
              if (dist2 < 4.0) {
                poreBump += (Math.exp(-dist2 * 0.85) * 0.055 - Math.exp(-dist2 * 3.8) * 0.042);
              }
            }
          }

          const lipCurl = Math.pow(v, 3.0) * 0.045 * Math.sin(theta * 2.0 + 0.5);
          const z = Math.max(-0.04, dome + spiralRibs + growthSteps + poreBump + lipCurl);

          verts.push(x, y, z);
          uvs.push(u, v);
        }
      }

      const row = uSegs + 1;
      for (let j = 0; j < vSegs; j++) {
        for (let i = 0; i < uSegs; i++) {
          const a = j * row + i;
          const b = j * row + (i + 1);
          const c = (j + 1) * row + (i + 1);
          const d = (j + 1) * row + i;
          // Outward CCW winding: (+v radial) x (+u CCW tangent) = +Z convex dorsal normal
          indices.push(a, d, b, b, d, c);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Species F: Sculpted Sea-Jade Crowned Murex / Spiny Turban Shell (plump stepped whorls with 3 sculpted frilled spine varices)
    const buildCrownedMurexGeo = () => {
      const uSegs = 96; // along 3.25 whorls
      const vSegs = 26; // around whorl cross-section
      const maxTurns = 3.25;
      const verts = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= uSegs; i++) {
        const u = i / uSegs; // 0 = crowned spire tip, 1 = wide plump body whorl & flared lip
        const theta = u * maxTurns * Math.PI * 2.0;
        const axisY = -0.82 + Math.pow(u, 1.28) * 1.48;
        const coilR = 0.03 + Math.pow(u, 1.45) * 0.46;
        const tubeR = 0.025 + Math.pow(u, 1.38) * 0.50;
        const flare = u > 0.86 ? 1.0 + Math.pow((u - 0.86) / 0.14, 2.0) * 0.34 : 1.0;

        const cx = Math.cos(theta) * coilR;
        const cz = Math.sin(theta) * coilR;
        const rx = Math.cos(theta);
        const rz = Math.sin(theta);

        // Iconic 3-column murex frilled varices (sculpted winged ribs spaced 120 deg apart along the spiral)
        const varix = Math.pow(Math.max(0.0, Math.cos(theta * 3.0)), 6.0) * Math.pow(u, 0.55);

        for (let j = 0; j <= vSegs; j++) {
          const v = j / vSegs;
          const phi = v * Math.PI * 2.0;
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);

          // Spiral cords + graceful outward-flaring coastal crown spines along each varix shoulder
          const spiralCord = 1.0 + 0.046 * Math.sin(phi * 9.0);
          const outerHalf = Math.max(0.0, cosP * 0.82 + 0.25);
          const spineLobes = Math.pow(Math.max(0.0, Math.sin(phi * 3.0 + 0.75)), 3.0);
          const crownSpine = 1.0 + varix * outerHalf * (0.28 + 0.62 * spineLobes);

          const rr = tubeR * flare * spiralCord * crownSpine;
          const px = cx + rx * cosP * rr;
          const py = axisY + sinP * rr * 0.92 + varix * spineLobes * 0.06 * u;
          const pz = cz + rz * cosP * rr;

          verts.push(px, py, pz);
          uvs.push(v, u);
        }
      }

      const row = vSegs + 1;
      for (let i = 0; i < uSegs; i++) {
        for (let j = 0; j < vSegs; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          // Outward CCW winding around the spiral whorl tube
          indices.push(a, d, b, b, d, c);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    const scallopGeo = buildScallopValveGeo();
    const clamGeo = buildClamValveGeo();
    const conchGeo = buildSpiralConchGeo();
    const nautilusGeo = buildNautilusShellGeo();
    const abaloneGeo = buildAbaloneShellGeo();
    const murexGeo = buildCrownedMurexGeo();
    const pearlGeo = new THREE.SphereGeometry(0.115, 14, 12);

    // Helper: Assemble a hinged bivalve (upper + lower valve pivoting cleanly around hinge X-axis + inner pearl)
    const createBivalve = (valveGeo, outerMat, hasPearl) => {
      const root = new THREE.Group();

      const topHinge = new THREE.Group();
      const topOuter = new THREE.Mesh(valveGeo, outerMat);
      const topInner = new THREE.Mesh(valveGeo, this.shellInnerMat);
      topHinge.add(topOuter, topInner);

      const botHinge = new THREE.Group();
      const botWrap = new THREE.Group();
      botWrap.rotation.y = Math.PI; // Flips convex outside to -Z and concave nacre inside to +Z while preserving +Y fan
      const botOuter = new THREE.Mesh(valveGeo, outerMat);
      const botInner = new THREE.Mesh(valveGeo, this.shellInnerMat);
      botWrap.add(botOuter, botInner);
      botHinge.add(botWrap);

      // Center visual pivot slightly forward along the fan so spin/flip looks balanced around the shell's center of mass
      topHinge.position.y = -0.52;
      botHinge.position.y = -0.52;
      root.add(topHinge, botHinge);

      if (hasPearl) {
        const pearl = new THREE.Mesh(pearlGeo, this.shellPearlMat);
        pearl.position.set(0, -0.10, 0);
        root.add(pearl);
      }

      return { root, topHinge, botHinge };
    };

    const createConch = (outerMat) => {
      const root = new THREE.Group();
      const mesh = new THREE.Mesh(conchGeo, outerMat);
      root.add(mesh);
      return { root, topHinge: null, botHinge: null };
    };

    const createNautilus = (outerMat) => {
      const root = new THREE.Group();
      const outerMesh = new THREE.Mesh(nautilusGeo, outerMat);
      const innerMesh = new THREE.Mesh(nautilusGeo, this.shellInnerMat);
      root.add(outerMesh, innerMesh);
      return { root, topHinge: null, botHinge: null };
    };

    const createAbalone = (outerMat) => {
      const root = new THREE.Group();
      const outerMesh = new THREE.Mesh(abaloneGeo, outerMat);
      const innerMesh = new THREE.Mesh(abaloneGeo, this.abaloneInnerMat);
      root.add(outerMesh, innerMesh);
      return { root, topHinge: null, botHinge: null };
    };

    const createMurex = (outerMat) => {
      const root = new THREE.Group();
      const outerMesh = new THREE.Mesh(murexGeo, outerMat);
      const innerMesh = new THREE.Mesh(murexGeo, this.abaloneInnerMat);
      root.add(outerMesh, innerMesh);
      return { root, topHinge: null, botHinge: null };
    };

    // 6 Evenly Spaced Sculpted Coastal Seashell Species orbiting counterclockwise in a balanced 6-point ring
    // (2 distinct oceanic blue-green shapes — Abalone & Crowned Murex — placed opposite each other across the ring)
    const heroSpecs = [
      { kind: 'scallop',  matIdx: 0, scale: 1.66, orbitAngle: (0 / 6) * Math.PI * 2 + 0.25, oz:  0.65, phase: 0.0, spinX:  0.07, spinY:  0.16, spinZ:  0.05, breatheFreq: 0.30, maxOpen: 0.68 },
      { kind: 'abalone',  matIdx: 4, scale: 1.56, orbitAngle: (1 / 6) * Math.PI * 2 + 0.25, oz:  0.35, phase: 1.1, spinX:  0.08, spinY:  0.14, spinZ: -0.06, breatheFreq: 0.0,  maxOpen: 0.0  },
      { kind: 'conch',    matIdx: 2, scale: 1.68, orbitAngle: (2 / 6) * Math.PI * 2 + 0.25, oz: -1.10, phase: 2.2, spinX:  0.06, spinY:  0.18, spinZ: -0.07, breatheFreq: 0.0,  maxOpen: 0.0  },
      { kind: 'clam',     matIdx: 1, scale: 1.58, orbitAngle: (3 / 6) * Math.PI * 2 + 0.25, oz: -0.60, phase: 3.3, spinX:  0.08, spinY: -0.14, spinZ:  0.05, breatheFreq: 0.26, maxOpen: 0.62 },
      { kind: 'murex',    matIdx: 5, scale: 1.56, orbitAngle: (4 / 6) * Math.PI * 2 + 0.25, oz:  0.45, phase: 4.4, spinX: -0.07, spinY:  0.17, spinZ:  0.06, breatheFreq: 0.0,  maxOpen: 0.0  },
      { kind: 'nautilus', matIdx: 3, scale: 1.44, orbitAngle: (5 / 6) * Math.PI * 2 + 0.25, oz: -0.55, phase: 5.5, spinX: -0.06, spinY: -0.15, spinZ:  0.06, breatheFreq: 0.0,  maxOpen: 0.0  },
    ];
    for (let i = 0; i < heroSpecs.length; i++) {
      const sp = heroSpecs[i];
      const outerMat = this.shellVariantMats[sp.matIdx].mat;
      const built = sp.kind === 'scallop'
        ? createBivalve(scallopGeo, outerMat, true)
        : sp.kind === 'clam'
          ? createBivalve(clamGeo, outerMat, true)
          : sp.kind === 'conch'
            ? createConch(outerMat)
            : sp.kind === 'nautilus'
              ? createNautilus(outerMat)
              : sp.kind === 'abalone'
                ? createAbalone(outerMat)
                : createMurex(outerMat);
      built.root.scale.setScalar(sp.scale);
      this.seashellGroup.add(built.root);
      this.seashellHeroes.push({ ...built, ...sp });
    }

    this.seashellGroup.visible = false;
    this.scene.add(this.seashellGroup);
    return this.seashellGroup;
  },

  update({ dt: safeDt, t, weight: wShells, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(17);
    const solidDepth = wShells > 0.48;

    // Preserve each shell's natural coastal coloration (coral, tawny-sienna, mahogany-rose, tiger nautilus, oceanic abalone & sea-jade murex)
    for (let m = 0; m < this.shellVariantMats.length; m++) {
      const v = this.shellVariantMats[m];
      v.mat.opacity = wShells * 0.92;
      v.mat.depthWrite = solidDepth;
      v.mat.color.copy(v.baseColor).lerp(this._curRim, 0.12);
      if (m >= 4) {
        // Give both blue-green oceanic shells (Abalone & Crowned Murex) a subtle sea-teal luminous glow
        v.mat.emissive.setHex(0x14b8a6).lerp(this._curKey, 0.22).multiplyScalar(0.24);
      } else {
        v.mat.emissive.copy(this._curKey).multiplyScalar(0.14);
      }
    }

    this.shellInnerMat.opacity = wShells * 0.94;
    this.shellInnerMat.depthWrite = solidDepth;
    this.shellInnerMat.color.copy(this._whiteColor).lerp(this._curRim, 0.24);
    this.shellInnerMat.emissive.copy(this._curAccent).lerp(this._eclipseGold, 0.45).multiplyScalar(0.28);

    if (this.abaloneInnerMat) {
      this.abaloneInnerMat.opacity = wShells * 0.96;
      this.abaloneInnerMat.depthWrite = solidDepth;
      this.abaloneInnerMat.color.setHex(0xd8fbff).lerp(this._curRim, 0.18);
      this.abaloneInnerMat.emissive.setHex(0x2dd4bf).lerp(this._curAccent, 0.35).multiplyScalar(0.36);
    }

    this.shellPearlMat.opacity = wShells * 0.96;
    this.shellPearlMat.depthWrite = solidDepth;
    this.shellPearlMat.emissive.copy(this._eclipseGold).lerp(this._whiteColor, 0.45);

    const baseX = anch.x * 0.24;
    const baseY = anch.y * 0.22;
    const baseZ = -7.4 + Math.sin(t * 0.040) * 0.95;

    // 6 Sculpted Coastal Shells gliding smoothly counterclockwise in a wide, zero-overlap widescreen ellipse
    // while each shell spins freely on its own 3D axes
    const orbitRx = 6.55 * stageScaleX;
    const orbitRy = 3.65;
    const orbitSpeed = 0.085; // positive angle in XY (+X right, +Y up) = true counterclockwise rotation
    for (let i = 0; i < this.seashellHeroes.length; i++) {
      const h = this.seashellHeroes[i];
      const ang = h.orbitAngle + t * orbitSpeed;
      const rBreath = 1.0 + Math.sin(t * 0.11 + h.phase) * 0.055;
      h.root.position.set(
        baseX + Math.cos(ang) * orbitRx * rBreath + Math.sin(t * 0.085 + h.phase) * 0.24,
        baseY + Math.sin(ang) * orbitRy * rBreath + Math.cos(t * 0.095 + h.phase) * 0.20,
        baseZ + h.oz * 0.55 + Math.sin(ang + h.phase * 0.5) * 1.15
      );
      h.root.rotation.set(
        t * h.spinX + h.phase,
        t * h.spinY + h.phase * 0.7,
        Math.sin(t * 0.14 + h.phase) * 0.36 + t * h.spinZ * 0.45
      );
      if (h.topHinge && h.botHinge) {
        const openAng = 0.12 + (0.5 + 0.5 * Math.sin(t * h.breatheFreq + h.phase)) * h.maxOpen;
        h.topHinge.rotation.x = openAng * 0.5;
        h.botHinge.rotation.x = -openAng * 0.5;
      }
    }
  },
};
