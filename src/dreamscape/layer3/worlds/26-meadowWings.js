import * as THREE from 'three';

class WorldHelpers {
  _spawnNextMeadowWing(isInitial = false, initialSlot = 0) {
    const active = this.meadowWingItems.filter((it) => it.state === 'active');
    const dormant = this.meadowWingItems.filter((it) => it.state === 'dormant');
    if (dormant.length === 0) return;

    // Maintain balanced aerial mix: 4 Butterflies + 3 Dragonflies on screen
    const bfActive = active.filter((it) => it.kind === 'butterfly').length;
    const dfActive = active.filter((it) => it.kind === 'dragonfly').length;
    let candidates = dormant;
    if (bfActive < 4 && dfActive >= 3) {
      candidates = dormant.filter((it) => it.kind === 'butterfly');
    } else if (dfActive < 3 && bfActive >= 4) {
      candidates = dormant.filter((it) => it.kind === 'dragonfly');
    }
    if (candidates.length === 0) candidates = dormant;

    candidates.sort((a, b) => a.lastHiddenSeq - b.lastHiddenSeq);
    const pickSpan = Math.min(3, candidates.length);
    const chosen = candidates[Math.floor(Math.random() * pickSpan)];

    let sx = (Math.random() - 0.5) * 13.0;
    let sy = (Math.random() - 0.5) * 6.0;
    for (let attempt = 0; attempt < 28; attempt++) {
      let ok = true;
      for (let j = 0; j < active.length; j++) {
        if (Math.hypot(sx - active[j].x, sy - active[j].y) < 3.0) {
          ok = false;
          break;
        }
      }
      if (ok) break;
      sx = (Math.random() - 0.5) * 13.4;
      sy = (Math.random() - 0.5) * 6.2;
    }

    const dirAng = Math.random() * Math.PI * 2;
    const isBf = chosen.kind === 'butterfly';
    const speed = isBf ? (0.34 + Math.random() * 0.16) : (0.50 + Math.random() * 0.24);
    chosen.x = sx;
    chosen.y = sy;
    chosen.z = (Math.random() - 0.5) * 2.2;
    chosen.vx = Math.cos(dirAng) * speed;
    chosen.vy = Math.sin(dirAng) * speed;
    chosen.curYaw = chosen.vx >= 0 ? 0.0 : Math.PI;
    chosen.curPitch = 0.0;
    chosen.curBank = 0.0;
    chosen.speed = speed;
    chosen.state = 'active';
    chosen.holdDur = 19.0 + Math.random() * 12.0;
    chosen.age = isInitial ? (initialSlot * 3.1 + Math.random() * 1.8) : 0.0;
    chosen.presence = isInitial ? THREE.MathUtils.smoothstep(chosen.age, 0.0, chosen.fadeInDur) : 0.0;
    chosen.edgeFade = 1.0;
  }
}
const HELPER_NAMES = Object.getOwnPropertyNames(WorldHelpers.prototype).filter((n) => n !== 'constructor');

export default {
  id: 26,
  rootProp: "meadowWingsGroup",

  init() {
    for (let hi = 0; hi < HELPER_NAMES.length; hi++) {
      const hn = HELPER_NAMES[hi];
      this[hn] = WorldHelpers.prototype[hn];
    }
    this.meadowWingsGroup = new THREE.Group();

    // Normalize ShapeGeometry UVs cleanly to [0..1] along local wing bounding box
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

    // Build curved 3D butterfly wing silhouette in local XY (hinge at y=0, tip extending along +y; later rotated to +Z)
    const buildButterflyWingGeo = (isSwallowtail) => {
      // Forewing + Hindwing unified graceful silhouette extending from hinge (y=0) outward to y~1.05
      // x > 0 = nose/leading edge, x < 0 = tail/trailing edge
      const sh = new THREE.Shape();
      sh.moveTo(0.06, 0.0);
      // Sweeping forewing leading edge
      sh.bezierCurveTo(0.42, 0.16, 0.68, 0.62, 0.44, 0.98);
      // Forewing outer scalloped margin
      sh.bezierCurveTo(0.24, 1.12, -0.02, 0.92, -0.10, 0.62);
      // Cleft between forewing and hindwing
      sh.quadraticCurveTo(-0.14, 0.50, -0.22, 0.56);
      if (isSwallowtail) {
        // Trailing swallowtail hindwing with delicate streamer
        sh.bezierCurveTo(-0.46, 0.68, -0.66, 0.52, -0.62, 0.28);
        sh.quadraticCurveTo(-0.88, 0.22, -0.84, 0.14);
        sh.quadraticCurveTo(-0.62, 0.14, -0.50, 0.05);
      } else {
        // Lush rounded hindwing
        sh.bezierCurveTo(-0.48, 0.66, -0.68, 0.44, -0.56, 0.16);
      }
      sh.quadraticCurveTo(-0.34, 0.02, -0.14, 0.0);
      sh.closePath();

      const geo = new THREE.ShapeGeometry(sh, 18);
      normalizeShapeUVs(geo);
      // Rotate from XY plane into XZ plane (+PI/2 maps +Y to +Z so wing extends outward from hinge z=0)
      geo.rotateX(Math.PI * 0.5);
      // Add subtle natural wing camber (gentle upward dome along span)
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i);
        const camber = Math.sin(THREE.MathUtils.clamp(z / 1.1, 0, 1) * Math.PI) * 0.045;
        pos.setY(i, camber);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
      return geo;
    };

    // Procedural stained-glass butterfly wing CanvasTexture (veins, border spots, eyespots, gradient sheen)
    const createButterflyWingTexture = (spec) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);

      // Rich radial wing field gradient (hinge bottom-center -> wingtips top/outer)
      const grad = ctx.createRadialGradient(size * 0.56, size * 0.94, 14, size * 0.48, size * 0.45, size * 0.88);
      grad.addColorStop(0.0, spec.innerHex);
      grad.addColorStop(0.55, spec.midHex);
      grad.addColorStop(0.84, spec.outerHex);
      grad.addColorStop(1.0, spec.borderHex);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Velvety dark margin frame along outer edge
      ctx.strokeStyle = spec.borderHex;
      ctx.lineWidth = 24;
      ctx.strokeRect(4, 4, size - 8, size - 8);

      // Crisp radiating stained-glass venation ribs
      ctx.strokeStyle = spec.veinRgba;
      ctx.lineWidth = 3.0;
      ctx.lineCap = 'round';
      const hingeX = size * 0.56;
      const hingeY = size * 0.94;
      const veinTargets = [
        [0.95, 0.25], [0.88, 0.08], [0.70, 0.05], [0.52, 0.14],
        [0.36, 0.28], [0.22, 0.42], [0.10, 0.58], [0.06, 0.78],
      ];
      for (let v = 0; v < veinTargets.length; v++) {
        const [tx, ty] = veinTargets[v];
        ctx.beginPath();
        ctx.moveTo(hingeX, hingeY);
        ctx.quadraticCurveTo(
          (hingeX + tx * size) * 0.5 + (v < 4 ? 14 : -12),
          (hingeY + ty * size) * 0.5 - 10,
          tx * size,
          ty * size
        );
        ctx.stroke();
      }

      // Luminous pearl border dots (Monarch / Morpho elegance)
      ctx.fillStyle = spec.dotRgba;
      for (let d = 0; d < 11; d++) {
        const f = d / 10;
        const dx = THREE.MathUtils.lerp(size * 0.10, size * 0.90, f);
        const dy = size * (0.12 + Math.sin(f * Math.PI) * 0.04);
        ctx.beginPath();
        ctx.arc(dx, dy, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Signature wing eyespots (for Peacock, Luna, Swallowtail)
      if (spec.eyespots) {
        for (const [ex, ey, er] of [[0.72, 0.30, 19], [0.30, 0.58, 15]]) {
          const cx = ex * size;
          const cy = ey * size;
          ctx.fillStyle = spec.eyeOuter;
          ctx.beginPath();
          ctx.arc(cx, cy, er, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = spec.eyeInner;
          ctx.beginPath();
          ctx.arc(cx, cy, er * 0.58, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(cx + er * 0.18, cy - er * 0.18, er * 0.18, 0, Math.PI * 2);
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

    // Build elongated crystalline dragonfly wing ShapeGeometry in XZ plane (extends along +Z)
    const buildDragonflyWingGeo = (length, width, sweepX) => {
      const sh = new THREE.Shape();
      sh.moveTo(0.0, 0.0);
      sh.bezierCurveTo(width * 0.52, length * 0.22, width * 0.56 + sweepX, length * 0.72, sweepX * 0.85, length);
      sh.bezierCurveTo(-width * 0.42 + sweepX, length * 0.96, -width * 0.58, length * 0.48, -width * 0.20, length * 0.12);
      sh.quadraticCurveTo(-width * 0.08, length * 0.04, 0.0, 0.0);
      sh.closePath();

      const geo = new THREE.ShapeGeometry(sh, 16);
      normalizeShapeUVs(geo);
      geo.rotateX(Math.PI * 0.5);
      geo.computeVertexNormals();
      return geo;
    };

    // Procedural translucent dragonfly gossamer lace venation CanvasTexture
    const createDragonflyWingTexture = (spec) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, size, size);

      // Iridescent translucent membrane sheen
      const grad = ctx.createLinearGradient(0, size, 0, 0);
      grad.addColorStop(0.0, spec.wingBaseRgba);
      grad.addColorStop(0.55, spec.wingMidRgba);
      grad.addColorStop(1.0, spec.wingTipRgba);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Fine longitudinal veins
      ctx.strokeStyle = spec.laceRgba;
      ctx.lineWidth = 2.0;
      for (const fx of [0.18, 0.36, 0.54, 0.72, 0.86]) {
        ctx.beginPath();
        ctx.moveTo(size * 0.50, size);
        ctx.quadraticCurveTo(size * fx, size * 0.52, size * (0.28 + fx * 0.52), 8);
        ctx.stroke();
      }
      // Delicate geometric cross-vein ladder (iconic dragonfly lace!)
      ctx.lineWidth = 1.25;
      for (let row = 1; row <= 13; row++) {
        const y = (row / 14) * size;
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(size - 16, y + (row % 2 === 0 ? 4 : -4));
        ctx.stroke();
      }
      // Leading-edge dark pterostigma patch near wingtip
      ctx.fillStyle = spec.stigmaRgba;
      ctx.fillRect(size * 0.62, size * 0.14, size * 0.24, size * 0.08);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    const stdWingGeo = buildButterflyWingGeo(false);
    const swallowWingGeo = buildButterflyWingGeo(true);
    const dfForeGeo = buildDragonflyWingGeo(1.02, 0.27, 0.10);
    const dfHindGeo = buildDragonflyWingGeo(0.94, 0.32, -0.14);

    // Shared slender body primitives
    const bfThoraxGeo = new THREE.CapsuleGeometry(0.048, 0.24, 6, 10);
    bfThoraxGeo.rotateZ(Math.PI * 0.5);
    const bfAbdomenGeo = new THREE.CapsuleGeometry(0.036, 0.32, 6, 10);
    bfAbdomenGeo.rotateZ(Math.PI * 0.5);
    const headSphereGeo = new THREE.SphereGeometry(0.055, 10, 8);
    const dfThoraxGeo = new THREE.CapsuleGeometry(0.068, 0.18, 6, 10);
    dfThoraxGeo.rotateZ(Math.PI * 0.5);
    const dfEyeGeo = new THREE.SphereGeometry(0.058, 10, 8);
    const dfTailSegGeo = new THREE.CapsuleGeometry(0.026, 0.14, 4, 8);
    dfTailSegGeo.rotateZ(Math.PI * 0.5);

    const antennaCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.20, 0.01, 0.02),
      new THREE.Vector3(0.34, 0.08, 0.09),
      new THREE.Vector3(0.46, 0.11, 0.16),
    ]);
    const antennaCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.20, 0.01, -0.02),
      new THREE.Vector3(0.34, 0.08, -0.09),
      new THREE.Vector3(0.46, 0.11, -0.16),
    ]);
    const antennaGeoR = new THREE.TubeGeometry(antennaCurveR, 10, 0.007, 5, false);
    const antennaGeoL = new THREE.TubeGeometry(antennaCurveL, 10, 0.007, 5, false);

    // 6 Sculpted Butterfly Species
    const butterflySpecs = [
      {
        key: 'monarch', kind: 'butterfly', swallowtail: false, scale: 0.92,
        innerHex: '#f97316', midHex: '#fb923c', outerHex: '#f59e0b', borderHex: '#18181b',
        veinRgba: 'rgba(20, 18, 22, 0.84)', dotRgba: 'rgba(255, 252, 245, 0.90)',
        eyespots: false, bodyHex: '#272226', emissiveHex: '#9a3412', maxOp: 0.86,
      },
      {
        key: 'morpho', kind: 'butterfly', swallowtail: false, scale: 0.96,
        innerHex: '#0284c7', midHex: '#38bdf8', outerHex: '#67e8f9', borderHex: '#0f172a',
        veinRgba: 'rgba(12, 34, 68, 0.62)', dotRgba: 'rgba(224, 242, 254, 0.88)',
        eyespots: false, bodyHex: '#1e293b', emissiveHex: '#0369a1', maxOp: 0.88,
      },
      {
        key: 'luna', kind: 'butterfly', swallowtail: true, scale: 1.00,
        innerHex: '#bbf7d0', midHex: '#86efac', outerHex: '#6ee7b7', borderHex: '#a7f3d0',
        veinRgba: 'rgba(220, 252, 231, 0.62)', dotRgba: 'rgba(254, 249, 195, 0.85)',
        eyespots: true, eyeOuter: '#fde047', eyeInner: '#7c2d12',
        bodyHex: '#ecfdf5', emissiveHex: '#15803d', maxOp: 0.84,
      },
      {
        key: 'roseGlasswing', kind: 'butterfly', swallowtail: false, scale: 0.86,
        innerHex: '#fda4af', midHex: '#fbcfe8', outerHex: '#fde68a', borderHex: '#9f1239',
        veinRgba: 'rgba(255, 241, 242, 0.74)', dotRgba: 'rgba(255, 251, 235, 0.85)',
        eyespots: false, bodyHex: '#4c1d3d', emissiveHex: '#9d174d', maxOp: 0.72,
      },
      {
        key: 'gildedSwallowtail', kind: 'butterfly', swallowtail: true, scale: 0.96,
        innerHex: '#fef08a', midHex: '#facc15', outerHex: '#fde047', borderHex: '#1c1917',
        veinRgba: 'rgba(28, 25, 23, 0.80)', dotRgba: 'rgba(254, 240, 138, 0.92)',
        eyespots: true, eyeOuter: '#38bdf8', eyeInner: '#e11d48',
        bodyHex: '#292524', emissiveHex: '#854d0e', maxOp: 0.86,
      },
      {
        key: 'twilightPeacock', kind: 'butterfly', swallowtail: false, scale: 0.94,
        innerHex: '#7e22ce', midHex: '#a855f7', outerHex: '#c084fc', borderHex: '#1e1b4b',
        veinRgba: 'rgba(30, 27, 75, 0.72)', dotRgba: 'rgba(243, 232, 255, 0.84)',
        eyespots: true, eyeOuter: '#22d3ee', eyeInner: '#fef08a',
        bodyHex: '#1e1b4b', emissiveHex: '#581c87', maxOp: 0.86,
      },
    ];

    // 4 Sculpted Iridescent Jewel Dragonfly Species
    const dragonflySpecs = [
      {
        key: 'sapphireDarner', kind: 'dragonfly', scale: 0.96,
        bodyHex: '#0284c7', tailAccentHex: '#38bdf8', emissiveHex: '#0369a1',
        wingBaseRgba: 'rgba(186, 230, 253, 0.44)', wingMidRgba: 'rgba(224, 242, 254, 0.34)',
        wingTipRgba: 'rgba(125, 211, 252, 0.46)', laceRgba: 'rgba(240, 249, 255, 0.72)',
        stigmaRgba: 'rgba(12, 74, 110, 0.78)', maxOp: 0.82,
      },
      {
        key: 'emeraldHawker', kind: 'dragonfly', scale: 0.94,
        bodyHex: '#059669', tailAccentHex: '#34d399', emissiveHex: '#047857',
        wingBaseRgba: 'rgba(209, 250, 229, 0.42)', wingMidRgba: 'rgba(254, 249, 195, 0.32)',
        wingTipRgba: 'rgba(110, 231, 183, 0.44)', laceRgba: 'rgba(254, 243, 199, 0.74)',
        stigmaRgba: 'rgba(6, 78, 59, 0.78)', maxOp: 0.80,
      },
      {
        key: 'rubySkimmer', kind: 'dragonfly', scale: 0.90,
        bodyHex: '#e11d48', tailAccentHex: '#fb7185', emissiveHex: '#9f1239',
        wingBaseRgba: 'rgba(254, 205, 211, 0.42)', wingMidRgba: 'rgba(254, 243, 199, 0.32)',
        wingTipRgba: 'rgba(253, 164, 175, 0.44)', laceRgba: 'rgba(255, 241, 242, 0.72)',
        stigmaRgba: 'rgba(136, 19, 55, 0.78)', maxOp: 0.80,
      },
      {
        key: 'amethystGlider', kind: 'dragonfly', scale: 0.95,
        bodyHex: '#9333ea', tailAccentHex: '#d8b4fe', emissiveHex: '#6b21a8',
        wingBaseRgba: 'rgba(243, 232, 255, 0.44)', wingMidRgba: 'rgba(224, 231, 255, 0.34)',
        wingTipRgba: 'rgba(216, 180, 254, 0.48)', laceRgba: 'rgba(250, 245, 255, 0.75)',
        stigmaRgba: 'rgba(76, 29, 149, 0.78)', maxOp: 0.82,
      },
    ];

    const allSpecs = [...butterflySpecs, ...dragonflySpecs];
    this.meadowWingItems = [];
    this.meadowTargetActive = 7; // 4 butterflies + 3 dragonflies gliding together
    this._meadowSpawnSeq = 0;

    for (let i = 0; i < allSpecs.length; i++) {
      const spec = allSpecs[i];
      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      const bodyTilt = new THREE.Group();
      root.add(bodyTilt);

      const mats = [];
      let wingPivots = null;

      if (spec.kind === 'butterfly') {
        const wingTex = createButterflyWingTexture(spec);
        const wingMat = new THREE.MeshPhysicalMaterial({
          map: wingTex,
          color: 0xffffff,
          emissive: new THREE.Color(spec.emissiveHex),
          emissiveIntensity: 0.42,
          roughness: 0.34,
          metalness: 0.14,
          clearcoat: 0.55,
          iridescence: 0.65,
          iridescenceIOR: 1.35,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        const bodyMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(spec.bodyHex),
          emissive: new THREE.Color(spec.emissiveHex),
          emissiveIntensity: 0.25,
          roughness: 0.55,
          metalness: 0.18,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        mats.push({ mat: wingMat, maxOp: spec.maxOp });
        mats.push({ mat: bodyMat, maxOp: 0.92 });

        const thorax = new THREE.Mesh(bfThoraxGeo, bodyMat);
        thorax.position.set(0.04, 0, 0);
        const abdomen = new THREE.Mesh(bfAbdomenGeo, bodyMat);
        abdomen.position.set(-0.24, -0.02, 0);
        abdomen.rotation.z = -0.10;
        const head = new THREE.Mesh(headSphereGeo, bodyMat);
        head.position.set(0.21, 0.01, 0);
        const antR = new THREE.Mesh(antennaGeoR, bodyMat);
        const antL = new THREE.Mesh(antennaGeoL, bodyMat);
        bodyTilt.add(thorax, abdomen, head, antR, antL);

        const wGeo = spec.swallowtail ? swallowWingGeo : stdWingGeo;
        const rightPivot = new THREE.Group();
        rightPivot.position.set(0.02, 0.01, 0.03);
        rightPivot.add(new THREE.Mesh(wGeo, wingMat));

        const leftPivot = new THREE.Group();
        leftPivot.position.set(0.02, 0.01, -0.03);
        const leftMesh = new THREE.Mesh(wGeo, wingMat);
        leftMesh.scale.z = -1; // mirror cleanly across Z axis
        leftPivot.add(leftMesh);

        bodyTilt.add(rightPivot, leftPivot);
        wingPivots = { rightFore: rightPivot, leftFore: leftPivot };
      } else {
        // Iridescent Jewel Dragonfly: metallic thorax, compound eyes, 7-segment slender needle tail, 4 gossamer wings
        const wingTex = createDragonflyWingTexture(spec);
        const wingMat = new THREE.MeshPhysicalMaterial({
          map: wingTex,
          color: 0xffffff,
          emissive: new THREE.Color(spec.tailAccentHex),
          emissiveIntensity: 0.36,
          roughness: 0.16,
          metalness: 0.22,
          clearcoat: 0.90,
          iridescence: 0.95,
          iridescenceIOR: 1.42,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        const bodyMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(spec.bodyHex),
          emissive: new THREE.Color(spec.emissiveHex),
          emissiveIntensity: 0.44,
          roughness: 0.22,
          metalness: 0.78,
          clearcoat: 0.85,
          iridescence: 0.75,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        const accentMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(spec.tailAccentHex),
          emissive: new THREE.Color(spec.emissiveHex),
          emissiveIntensity: 0.52,
          roughness: 0.24,
          metalness: 0.68,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
        });
        mats.push({ mat: wingMat, maxOp: spec.maxOp });
        mats.push({ mat: bodyMat, maxOp: 0.94 });
        mats.push({ mat: accentMat, maxOp: 0.92 });

        const thorax = new THREE.Mesh(dfThoraxGeo, bodyMat);
        thorax.position.set(0.08, 0.01, 0);
        const eyeR = new THREE.Mesh(dfEyeGeo, accentMat);
        eyeR.position.set(0.24, 0.02, 0.045);
        const eyeL = new THREE.Mesh(dfEyeGeo, accentMat);
        eyeL.position.set(0.24, 0.02, -0.045);
        bodyTilt.add(thorax, eyeR, eyeL);

        // 7-segment slender metallic needle-tail with delicate downward curve
        for (let seg = 0; seg < 7; seg++) {
          const segMesh = new THREE.Mesh(dfTailSegGeo, seg % 2 === 0 ? bodyMat : accentMat);
          const taper = 1.0 - seg * 0.07;
          segMesh.scale.set(1.0, taper, taper);
          segMesh.position.set(-0.08 - seg * 0.145, -seg * seg * 0.004, 0);
          segMesh.rotation.z = -seg * 0.022;
          bodyTilt.add(segMesh);
        }

        const rightFore = new THREE.Group();
        rightFore.position.set(0.11, 0.04, 0.04);
        rightFore.add(new THREE.Mesh(dfForeGeo, wingMat));

        const leftFore = new THREE.Group();
        leftFore.position.set(0.11, 0.04, -0.04);
        const lfMesh = new THREE.Mesh(dfForeGeo, wingMat);
        lfMesh.scale.z = -1;
        leftFore.add(lfMesh);

        const rightHind = new THREE.Group();
        rightHind.position.set(0.01, 0.03, 0.04);
        rightHind.add(new THREE.Mesh(dfHindGeo, wingMat));

        const leftHind = new THREE.Group();
        leftHind.position.set(0.01, 0.03, -0.04);
        const lhMesh = new THREE.Mesh(dfHindGeo, wingMat);
        lhMesh.scale.z = -1;
        leftHind.add(lhMesh);

        bodyTilt.add(rightFore, leftFore, rightHind, leftHind);
        wingPivots = { rightFore, leftFore, rightHind, leftHind };
      }

      root.scale.setScalar(spec.scale);
      root.visible = false;
      this.meadowWingsGroup.add(root);

      const isBf = spec.kind === 'butterfly';
      this.meadowWingItems.push({
        id: i,
        key: spec.key,
        kind: spec.kind,
        root,
        bodyTilt,
        wingPivots,
        mats,
        baseEmissive: new THREE.Color(spec.emissiveHex),
        x: 0,
        y: 0,
        z: (Math.random() - 0.5) * 2.2,
        vx: 0.35,
        vy: 0.12,
        curYaw: 0,
        curPitch: 0,
        curBank: 0,
        speed: isBf ? (0.34 + Math.random() * 0.16) : (0.50 + Math.random() * 0.24),
        radius: isBf ? 1.15 : 1.25,
        wanderFreq: isBf ? (0.24 + Math.random() * 0.14) : (0.18 + Math.random() * 0.12),
        flapRate: isBf ? (1.45 + Math.random() * 0.55) : (7.5 + Math.random() * 2.5),
        glidePeriod: isBf ? (6.5 + Math.random() * 4.0) : (5.5 + Math.random() * 3.5),
        phase: Math.random() * Math.PI * 2,
        edgeFade: 1.0,
        state: 'dormant',
        age: 0,
        fadeInDur: 3.4,
        holdDur: 20.0 + Math.random() * 11.0,
        fadeOutDur: 3.8,
        presence: 0.0,
        lastHiddenSeq: -100 + i,
      });
    }

    for (let s = 0; s < this.meadowTargetActive; s++) {
      this._spawnNextMeadowWing(true, s);
    }

    this.meadowWingsGroup.visible = false;
    this.scene.add(this.meadowWingsGroup);
    return this.meadowWingsGroup;
  },

  update({ dt: safeDt, t, weight: wMeadow, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const activeWings = [];
    for (let i = 0; i < this.meadowWingItems.length; i++) {
      const mw = this.meadowWingItems[i];
      if (mw.state !== 'active') {
        mw.root.visible = false;
        continue;
      }
      mw.age += safeDt;
      const totalLife = mw.fadeInDur + mw.holdDur + mw.fadeOutDur;
      if (mw.age >= totalLife) {
        mw.state = 'dormant';
        mw.presence = 0.0;
        mw.root.visible = false;
        this._meadowSpawnSeq += 1;
        mw.lastHiddenSeq = this._meadowSpawnSeq;
        continue;
      }
      if (mw.age < mw.fadeInDur) {
        mw.presence = THREE.MathUtils.smootherstep(mw.age / mw.fadeInDur, 0.0, 1.0);
      } else if (mw.age > mw.fadeInDur + mw.holdDur) {
        const outFrac = (mw.age - (mw.fadeInDur + mw.holdDur)) / mw.fadeOutDur;
        mw.presence = 1.0 - THREE.MathUtils.smootherstep(outFrac, 0.0, 1.0);
      } else {
        mw.presence = 1.0;
      }
      activeWings.push(mw);
    }

    while (activeWings.length < this.meadowTargetActive) {
      const beforeLen = activeWings.length;
      this._spawnNextMeadowWing(false, 0);
      const refreshed = this.meadowWingItems.filter((w) => w.state === 'active');
      if (refreshed.length <= beforeLen) break;
      activeWings.length = 0;
      for (let r = 0; r < refreshed.length; r++) activeWings.push(refreshed[r]);
    }

    // Dragonfly poise-hover modulation: briefly slows to a serene mid-air hover then glides smoothly onward
    for (let i = 0; i < activeWings.length; i++) {
      const mw = activeWings[i];
      if (mw.kind === 'dragonfly') {
        const cycle = ((t + mw.phase * 2.0) % mw.glidePeriod) / mw.glidePeriod;
        const hoverWindow = cycle > 0.62 && cycle < 0.86
          ? Math.sin(((cycle - 0.62) / 0.24) * Math.PI)
          : 0.0;
        mw._hoverFactor = hoverWindow;
        mw.speed = THREE.MathUtils.lerp(0.60, 0.09, hoverWindow);
      } else {
        mw._hoverFactor = 0.0;
      }
    }

    const wanderHalfW = 7.4 * stageScaleX;
    const wanderHalfH = 3.7;
    this._stepFreeWandering(
      activeWings,
      safeDt,
      t,
      wanderHalfW,
      wanderHalfH,
      0.95,
      hasBgMoon,
      bgMoonWorldX,
      bgMoonWorldY
    );

    const baseZ = -6.6;
    for (let i = 0; i < activeWings.length; i++) {
      const mw = activeWings[i];
      const vis = wMeadow * mw.presence * mw.edgeFade;
      mw.root.visible = vis > 0.004;
      if (!mw.root.visible) continue;

      let bobY = 0.0;
      if (mw.kind === 'butterfly') {
        // Graceful unhurried wingbeats with serene open-wing gliding pauses
        const gCycle = ((t + mw.phase * 1.7) % mw.glidePeriod) / mw.glidePeriod;
        const glideMask = gCycle > 0.68
          ? Math.sin(((gCycle - 0.68) / 0.32) * Math.PI)
          : 0.0;
        const beatPhase = t * mw.flapRate * Math.PI * 2 + mw.phase;
        const rawFlap = Math.sin(beatPhase);
        // Wings sweep from +0.92 rad (high V) to -0.48 rad (downstroke), resting in a graceful +0.26 rad glide V
        const flapAngle = THREE.MathUtils.lerp(0.22 + rawFlap * 0.72, 0.28 + Math.sin(t * 0.9) * 0.06, glideMask);
        mw.wingPivots.rightFore.rotation.x = -flapAngle;
        mw.wingPivots.leftFore.rotation.x = flapAngle;
        // Subtle buoyant lift synced to downstroke
        bobY = -rawFlap * 0.095 * (1.0 - glideMask * 0.7);
      } else {
        // Dragonfly: brisk shimmering gossamer hum in counter-phase (fore vs hind wings), extra crisp during hovers
        const hf = mw._hoverFactor || 0.0;
        const amp = THREE.MathUtils.lerp(0.26, 0.42, hf);
        const fAng = 0.08 + Math.sin(t * mw.flapRate * Math.PI * 2 + mw.phase) * amp;
        const hAng = 0.04 + Math.sin(t * mw.flapRate * Math.PI * 2 + mw.phase + Math.PI * 0.65) * amp * 0.92;
        mw.wingPivots.rightFore.rotation.x = -fAng;
        mw.wingPivots.leftFore.rotation.x = fAng;
        mw.wingPivots.rightHind.rotation.x = -hAng;
        mw.wingPivots.leftHind.rotation.x = hAng;
        bobY = Math.sin(t * 2.2 + mw.phase) * (0.04 + hf * 0.05);
      }

      const vz = Math.cos(t * 0.35 + mw.phase) * 0.24;
      mw.root.position.set(
        mw.x,
        mw.y + bobY,
        baseZ + mw.z + Math.sin(t * 0.35 + mw.phase) * 0.55
      );

      // Smooth 3D heading orientation (nose = +X, dorsal = +Y) — turns gracefully in 3D without ever flipping upside down
      const targetYaw = Math.atan2(-vz, mw.vx);
      // Shortest-angle wrap for silky yaw damping
      let yawDiff = targetYaw - mw.curYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      mw.curYaw += yawDiff * (1.0 - Math.exp(-3.2 * safeDt));

      const horizSpeed = Math.max(Math.hypot(mw.vx, vz), 0.12);
      const targetPitch = THREE.MathUtils.clamp(Math.atan2(mw.vy, horizSpeed) * 0.55, -0.45, 0.45)
        + (mw.kind === 'dragonfly' ? (mw._hoverFactor || 0) * 0.18 : 0.0);
      mw.curPitch = THREE.MathUtils.damp(mw.curPitch, targetPitch, 3.6, safeDt);

      mw.root.rotation.set(0, mw.curYaw, mw.curPitch);
      // Gently tilt dorsal patterned wings toward the viewer regardless of left/right flight direction
      const targetTiltX = Math.cos(mw.curYaw) * (mw.kind === 'butterfly' ? 0.54 : 0.42);
      mw.curBank = THREE.MathUtils.damp(mw.curBank, targetTiltX, 2.8, safeDt);
      mw.bodyTilt.rotation.x = mw.curBank;

      for (let m = 0; m < mw.mats.length; m++) {
        mw.mats[m].mat.opacity = vis * mw.mats[m].maxOp;
      }
    }
  },
};
