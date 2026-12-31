import * as THREE from 'three';

/**
 * Layer 3 World 35 — Living Branch
 * A lush sculpted tree branch growing out of the exact bottom-left viewport corner,
 * inhabited in harmony by glossy spotted ladybugs strolling & fluttering across the twigs
 * and plump segmented caterpillars inching along boughs to chomp real notches out of leaves.
 */

// ── Reusable scratch objects (zero GC in render loop) ──
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _tan = new THREE.Vector3();
const _norm = new THREE.Vector3();
const _binorm = new THREE.Vector3();
const _vProbe = new THREE.Vector3();
const _vDiff = new THREE.Vector3();
const _tProbe = new THREE.Vector3();
const _nProbe = new THREE.Vector3();
const _bProbe = new THREE.Vector3();
const _upAlt = new THREE.Vector3(0, 1, 0);
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _colTmp = new THREE.Color();
const _colKey = new THREE.Color();
const _colRim = new THREE.Color();

// ── Procedural Canvas Texture Generators (100% self-contained, zero external assets) ──

function createBarkTextures(maxAniso) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  // Rich warm oak/cherry bark base gradient
  const baseGrad = ctx.createLinearGradient(0, 0, size, 0);
  baseGrad.addColorStop(0.0, '#4e3322');
  baseGrad.addColorStop(0.28, '#62412c');
  baseGrad.addColorStop(0.55, '#482e1e');
  baseGrad.addColorStop(0.82, '#694630');
  baseGrad.addColorStop(1.0, '#4e3322');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random helper
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Longitudinal organic bark ridges & deep furrows
  for (let i = 0; i < 190; i++) {
    const x = rand() * size;
    const w = 2.0 + rand() * 9.0;
    const isDark = rand() > 0.42;
    const alpha = 0.18 + rand() * 0.34;
    ctx.strokeStyle = isDark
      ? `rgba(28, 16, 9, ${alpha})`
      : `rgba(146, 106, 74, ${alpha * 0.72})`;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';

    bCtx.strokeStyle = isDark
      ? `rgba(24, 24, 24, ${alpha * 1.15})`
      : `rgba(225, 225, 225, ${alpha * 0.85})`;
    bCtx.lineWidth = w;

    const drawPath = (target) => {
      target.beginPath();
      let cx = x;
      target.moveTo(cx, -10);
      for (let y = 0; y <= size + 24; y += 28) {
        cx += (rand() - 0.5) * 9.0;
        target.lineTo(cx, y);
      }
      target.stroke();
    };
    drawPath(ctx);
    drawPath(bCtx);
  }

  // Subtle warm horizontal lenticels (cherry/apple tree bark bands)
  for (let i = 0; i < 70; i++) {
    const lx = rand() * size;
    const ly = rand() * size;
    const lw = 10 + rand() * 24;
    ctx.fillStyle = `rgba(168, 130, 96, ${0.14 + rand() * 0.16})`;
    ctx.fillRect(lx, ly, lw, 1.5 + rand() * 2.0);
  }

  // Soft mossy sage-green lichen patches clinging to sunlit bark
  for (let i = 0; i < 18; i++) {
    const mx = rand() * size;
    const my = rand() * size;
    const mr = 10 + rand() * 22;
    const mGrad = ctx.createRadialGradient(mx, my, 1, mx, my, mr);
    mGrad.addColorStop(0.0, 'rgba(116, 152, 74, 0.34)');
    mGrad.addColorStop(0.6, 'rgba(84, 120, 56, 0.18)');
    mGrad.addColorStop(1.0, 'rgba(72, 102, 48, 0.0)');
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1.5, 4.5);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1.5, 4.5);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/**
 * Draws a crisp botanically veined garden leaf onto a 2D canvas context.
 * UV convention: v = 0 at petiole base (bottom of canvas, y = h), v = 1 at tip (top of canvas, y = 0).
 */
function paintLeafCanvas(ctx, size, paletteVariant = 0, bites = null) {
  ctx.clearRect(0, 0, size, size);
  ctx.save();

  const cx = size * 0.5;
  const baseY = size * 0.94;
  const tipY = size * 0.05;
  const h = baseY - tipY;
  const maxHalfW = size * 0.36;

  // Build organic serrated botanical leaf silhouette
  const buildLeafOutline = () => {
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    const steps = 42;
    // Right edge (base -> tip)
    for (let i = 1; i <= steps; i++) {
      const u = i / steps; // 0 = base, 1 = tip
      const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const serration = u > 0.12 && u < 0.93 ? Math.sin(u * Math.PI * 16.0) * 0.036 * env : 0;
      const hw = maxHalfW * (env + serration);
      const y = baseY - u * h;
      ctx.lineTo(cx + hw, y);
    }
    // Left edge (tip -> base)
    for (let i = steps - 1; i >= 0; i--) {
      const u = i / steps;
      const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
      const serration = u > 0.12 && u < 0.93 ? Math.sin(u * Math.PI * 16.0 + 0.5) * 0.036 * env : 0;
      const hw = maxHalfW * (env + serration);
      const y = baseY - u * h;
      ctx.lineTo(cx - hw, y);
    }
    ctx.closePath();
  };

  buildLeafOutline();
  ctx.clip();

  // Palette variants: 0 = lush sunlit emerald, 1 = vibrant spring lime, 2 = deep forest jade
  const palettes = [
    ['#2a6e29', '#4fa832', '#82d147', '#357e2d'],
    ['#3d8326', '#6ec232', '#a8e352', '#49952a'],
    ['#1e5a2b', '#3a8c38', '#68ba4c', '#286c31'],
  ];
  const pal = palettes[paletteVariant % palettes.length];

  const grad = ctx.createRadialGradient(cx, size * 0.44, size * 0.05, cx, size * 0.50, size * 0.52);
  grad.addColorStop(0.0, pal[2]);
  grad.addColorStop(0.55, pal[1]);
  grad.addColorStop(1.0, pal[0]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle sunlit sheen on one blade half for 3D botanical depth
  const sideGrad = ctx.createLinearGradient(cx - maxHalfW, 0, cx + maxHalfW, 0);
  sideGrad.addColorStop(0.0, 'rgba(10, 36, 12, 0.22)');
  sideGrad.addColorStop(0.49, 'rgba(220, 255, 165, 0.10)');
  sideGrad.addColorStop(0.51, 'rgba(20, 60, 18, 0.14)');
  sideGrad.addColorStop(1.0, 'rgba(190, 245, 130, 0.18)');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 0, size, size);

  // Delicate secondary lateral veins
  const veinCount = 9;
  for (let i = 1; i <= veinCount; i++) {
    const u = i / (veinCount + 1.2);
    const y0 = baseY - u * h;
    const env = Math.sin(Math.pow(u, 0.72) * Math.PI);
    const reach = maxHalfW * env * 0.90;
    const lift = h * 0.11 * (1.0 - u * 0.35);

    for (const side of [-1, 1]) {
      ctx.strokeStyle = 'rgba(206, 246, 148, 0.46)';
      ctx.lineWidth = Math.max(1.2, size * 0.0065 * (1.0 - u * 0.45));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, y0);
      ctx.quadraticCurveTo(
        cx + side * reach * 0.52,
        y0 - lift * 0.35,
        cx + side * reach,
        y0 - lift
      );
      ctx.stroke();

      // Fine veinlet branch
      ctx.strokeStyle = 'rgba(195, 240, 138, 0.26)';
      ctx.lineWidth = Math.max(0.8, size * 0.0035);
      ctx.beginPath();
      ctx.moveTo(cx + side * reach * 0.48, y0 - lift * 0.34);
      ctx.lineTo(cx + side * reach * 0.78, y0 - lift * 0.86);
      ctx.stroke();
    }
  }

  // Prominent tapered central midrib
  const midGrad = ctx.createLinearGradient(0, baseY, 0, tipY);
  midGrad.addColorStop(0.0, '#c8e882');
  midGrad.addColorStop(0.7, '#b5e26e');
  midGrad.addColorStop(1.0, 'rgba(182, 232, 112, 0.4)');
  ctx.strokeStyle = midGrad;
  ctx.lineWidth = size * 0.018;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.lineTo(cx, tipY + size * 0.04);
  ctx.stroke();

  // Crisp botanical rim highlight
  buildLeafOutline();
  ctx.strokeStyle = 'rgba(218, 252, 152, 0.36)';
  ctx.lineWidth = size * 0.010;
  ctx.stroke();

  ctx.restore();

  // Short petiole stem at base
  ctx.strokeStyle = '#5c7f30';
  ctx.lineWidth = size * 0.024;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, size * 0.995);
  ctx.lineTo(cx, baseY - size * 0.02);
  ctx.stroke();

  // Carve real caterpillar bite notches along the leaf margin if provided!
  if (bites && bites.length > 0) {
    // First paint a subtle pale-lime freshly chewed rim just inside each bite
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < bites.length; i++) {
      const b = bites[i];
      if (b.progress <= 0.01) continue;
      const bx = b.u * size;
      const by = (1.0 - b.v) * size;
      const br = b.r * size * b.progress;
      ctx.fillStyle = 'rgba(214, 245, 134, 0.72)';
      ctx.beginPath();
      ctx.arc(bx, by, br + size * 0.014, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Then punch the crisp scalloped notch clean out of the alpha channel
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < bites.length; i++) {
      const b = bites[i];
      if (b.progress <= 0.01) continue;
      const bx = b.u * size;
      const by = (1.0 - b.v) * size;
      const br = b.r * size * b.progress;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
      // Tiny secondary mandible scallop for authentic chomp silhouette
      ctx.beginPath();
      ctx.arc(bx + b.side * br * 0.32, by - br * 0.42, br * 0.62, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function createStaticLeafTexture(paletteVariant, maxAniso) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  paintLeafCanvas(ctx, size, paletteVariant, null);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Creates a glossy spotted ladybug wing-cover (elytron) texture for one wing half.
 */
function createLadybugShellTexture(baseHex, deepHex, spots, maxAniso) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Rich glossy gradient from sunlit top-crown to deeper shell rim
  const grad = ctx.createRadialGradient(size * 0.44, size * 0.36, size * 0.05, size * 0.5, size * 0.5, size * 0.65);
  grad.addColorStop(0.0, baseHex);
  grad.addColorStop(0.75, baseHex);
  grad.addColorStop(1.0, deepHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle dark rim around outer edge & seam line
  ctx.fillStyle = 'rgba(18, 8, 8, 0.45)';
  ctx.fillRect(0, 0, size, 10);

  // Iconic velvet-black ladybug spots
  for (let i = 0; i < spots.length; i++) {
    const [sx, sy, sr] = spots[i];
    const px = sx * size;
    const py = sy * size;
    const pr = sr * size;
    const sGrad = ctx.createRadialGradient(px, py, pr * 0.25, px, py, pr);
    sGrad.addColorStop(0.0, '#0a0a0d');
    sGrad.addColorStop(0.84, '#111116');
    sGrad.addColorStop(1.0, 'rgba(18, 12, 12, 0.0)');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.ellipse(px, py, pr, pr * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/**
 * Procedural striped skin texture for plump caterpillars (Monarch, Emerald Swallowtail, etc.)
 */
function createCaterpillarBandTexture(bands, maxAniso) {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Horizontal rings wrapping cleanly around each rounded segment
  for (let i = 0; i < bands.length; i++) {
    const [y0, y1, color] = bands[i];
    ctx.fillStyle = color;
    ctx.fillRect(0, y0 * h, w, (y1 - y0) * h + 1);
  }

  // Subtle velvety micro-dots & soft shading
  const shade = ctx.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0.0, 'rgba(0,0,0,0.18)');
  shade.addColorStop(0.25, 'rgba(255,255,255,0.14)');
  shade.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  shade.addColorStop(0.78, 'rgba(0,0,0,0.16)');
  shade.addColorStop(1.0, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

// ── Custom Organic Geometry Builders ──

/**
 * Builds a smoothly tapered, organically ribbed bark tube along a 3D CatmullRomCurve3.
 */
function createTaperedBranchGeometry(curve, tubularSegments, radialSegments, rStart, rEnd, seedOffset = 0) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const vertCount = (tubularSegments + 1) * (radialSegments + 1);
  const positions = new Float32Array(vertCount * 3);
  const normals = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices = [];

  const pt = new THREE.Vector3();
  const nVec = new THREE.Vector3();
  const bVec = new THREE.Vector3();
  const vPos = new THREE.Vector3();
  const vNorm = new THREE.Vector3();

  let pIdx = 0;
  let uvIdx = 0;

  for (let i = 0; i <= tubularSegments; i++) {
    const u = i / tubularSegments;
    curve.getPointAt(u, pt);
    nVec.copy(frames.normals[i]);
    bVec.copy(frames.binormals[i]);

    // Natural smooth power taper + subtle gnarled growth nodes
    const baseR = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(u, 0.78));
    const nodeSwell = 1.0 + Math.sin(u * Math.PI * 5.0 + seedOffset) * 0.055 * (1.0 - u * 0.45);

    for (let j = 0; j <= radialSegments; j++) {
      const v = j / radialSegments;
      const theta = v * Math.PI * 2.0;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Gentle bark furrow relief along circumference
      const barkRib = 1.0 + Math.sin(theta * 5.0 + u * 7.0 + seedOffset) * 0.042;
      const r = baseR * nodeSwell * barkRib;

      vNorm.set(
        cosT * nVec.x + sinT * bVec.x,
        cosT * nVec.y + sinT * bVec.y,
        cosT * nVec.z + sinT * bVec.z
      ).normalize();

      vPos.copy(pt).addScaledVector(vNorm, r);

      positions[pIdx] = vPos.x;
      positions[pIdx + 1] = vPos.y;
      positions[pIdx + 2] = vPos.z;

      normals[pIdx] = vNorm.x;
      normals[pIdx + 1] = vNorm.y;
      normals[pIdx + 2] = vNorm.z;
      pIdx += 3;

      uvs[uvIdx] = v;
      uvs[uvIdx + 1] = u * 2.4;
      uvIdx += 2;
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a naturally arched, slightly V-cupped 3D botanical leaf mesh pivoted at its petiole base (0,0,0)
 * extending along +Y (length = L) and symmetric in X (width = W).
 */
function createCurvedLeafGeometry(width = 1.0, length = 1.48, droop = 0.24, cup = 0.11) {
  const segX = 8;
  const segY = 12;
  const geom = new THREE.PlaneGeometry(width, length, segX, segY);
  // Shift so base petiole sits cleanly at y = 0, tip at y = length
  geom.translate(0, length * 0.5, 0);

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const v = THREE.MathUtils.clamp(y / length, 0, 1);
    const nx = Math.abs(x) / (width * 0.5); // 0 at midrib, 1 at outer margin

    // Natural graceful arch forward then gently drooping toward tip + V-trough cup along midrib
    const archZ = Math.sin(v * Math.PI) * 0.12 - Math.pow(v, 2.2) * droop;
    const vCupZ = nx * nx * cup * Math.sin(v * Math.PI);
    const waveZ = Math.sin(v * Math.PI * 3.0) * 0.018 * nx;
    pos.setZ(i, archZ + vCupZ + waveZ);
  }

  geom.computeVertexNormals();
  return geom;
}

// ── Composite 3D Creature Builders ──

/**
 * Builds a multi-part glossy 3D Ladybug (6+ parts: left/right hinged spotted elytra,
 * translucent underwings, black pronotum with ivory cheek spots, head, 2 antennae, 6 articulated legs).
 * Local coordinate convention: +Y = forward walking direction, +Z = up off surface, origin = ventral contact.
 */
function buildLadybug(spec, shellTex, sharedGeos, matList) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.z = 0.045;
  root.add(body);

  // Dark rounded underside abdomen
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0x161418,
    roughness: 0.58,
    metalness: 0.08,
    transparent: true,
    opacity: 1,
  });
  bellyMat.userData.maxOp = 1.0;
  matList.push(bellyMat);

  const belly = new THREE.Mesh(sharedGeos.lbBelly, bellyMat);
  belly.scale.set(0.20, 0.25, 0.075);
  belly.position.set(0, -0.02, 0.02);
  body.add(belly);

  // Glossy clearcoated domed wing covers (left & right hinged elytra!)
  const elytraMat = new THREE.MeshPhysicalMaterial({
    map: shellTex,
    roughness: 0.16,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    emissive: new THREE.Color(spec.emissiveHex),
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 1,
    side: THREE.DoubleSide,
  });
  elytraMat.userData.maxOp = 1.0;
  matList.push(elytraMat);

  // Subtle translucent amber-smoky hindwings tucked beneath the shells
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xf4e8d2,
    emissive: 0x998866,
    emissiveIntensity: 0.18,
    roughness: 0.25,
    metalness: 0.05,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  wingMat.userData.maxOp = 0.55;
  wingMat.userData.isHindWing = true;
  matList.push(wingMat);

  const elytraPivots = [];
  const hindWings = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.008, 0.10, 0.08);
    body.add(pivot);

    const shell = new THREE.Mesh(
      side < 0 ? sharedGeos.lbShellLeft : sharedGeos.lbShellRight,
      elytraMat
    );
    shell.position.set(0, -0.125, -0.04);
    shell.scale.set(0.225, 0.275, 0.185);
    pivot.add(shell);
    elytraPivots.push({ pivot, side });

    const hwPivot = new THREE.Group();
    hwPivot.position.set(side * 0.02, 0.08, 0.06);
    body.add(hwPivot);
    const hwMesh = new THREE.Mesh(sharedGeos.lbWing, wingMat);
    hwMesh.position.set(side * 0.16, -0.10, 0.0);
    hwMesh.scale.set(0.26, 0.14, 1.0);
    hwPivot.add(hwMesh);
    hindWings.push({ pivot: hwPivot, side, mat: wingMat });
  }

  // Glossy black pronotum (thorax collar) with iconic twin cream cheek spots
  const pronotumMat = new THREE.MeshPhysicalMaterial({
    color: 0x15151a,
    roughness: 0.26,
    metalness: 0.08,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    transparent: true,
    opacity: 1,
  });
  pronotumMat.userData.maxOp = 1.0;
  matList.push(pronotumMat);

  const pronotum = new THREE.Mesh(sharedGeos.lbSphere, pronotumMat);
  pronotum.scale.set(0.165, 0.105, 0.115);
  pronotum.position.set(0, 0.165, 0.055);
  body.add(pronotum);

  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d6,
    emissive: 0x6b5c40,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    transparent: true,
    opacity: 1,
  });
  cheekMat.userData.maxOp = 1.0;
  matList.push(cheekMat);

  for (const side of [-1, 1]) {
    const spot = new THREE.Mesh(sharedGeos.lbSphere, cheekMat);
    spot.scale.set(0.042, 0.036, 0.025);
    spot.position.set(side * 0.105, 0.182, 0.105);
    body.add(spot);
  }

  // Sculpted head + tiny gleaming eyes + animated antennae
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.245, 0.045);
  body.add(headGroup);

  const headMesh = new THREE.Mesh(sharedGeos.lbSphere, pronotumMat);
  headMesh.scale.set(0.095, 0.075, 0.075);
  headGroup.add(headMesh);

  const antennae = [];
  for (const side of [-1, 1]) {
    const antPivot = new THREE.Group();
    antPivot.position.set(side * 0.048, 0.045, 0.012);
    headGroup.add(antPivot);

    const ant = new THREE.Mesh(sharedGeos.lbAntenna, pronotumMat);
    ant.position.set(side * 0.03, 0.055, 0.015);
    ant.rotation.set(0.35, 0, -side * 0.42);
    antPivot.add(ant);
    antennae.push({ pivot: antPivot, side });
  }

  // 6 tiny animated scuttling legs (3 pairs)
  const legs = [];
  const legY = [0.11, 0.01, -0.095];
  const legYaw = [0.46, 0.05, -0.45];
  for (let p = 0; p < 3; p++) {
    for (const side of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(side * 0.135, legY[p], 0.015);
      body.add(legPivot);

      const leg = new THREE.Mesh(sharedGeos.lbLeg, pronotumMat);
      leg.position.set(side * 0.068, 0, -0.028);
      leg.rotation.set(0, side * 0.35, side * 1.12);
      legPivot.add(leg);

      legs.push({
        pivot: legPivot,
        side,
        baseYaw: legYaw[p] * side,
        tripodGroup: (p + (side > 0 ? 1 : 0)) % 2,
      });
    }
  }

  return {
    root,
    body,
    headGroup,
    elytraPivots,
    hindWings,
    antennae,
    legs,
    wingMat,
    spec,
  };
}

/**
 * Builds a plump 9-segment 3D Caterpillar with striped/velvety segments, distinct head capsule,
 * tiny moving mandibles, cute eyes, and gripping prolegs.
 */
function buildCaterpillar(spec, skinTex, sharedGeos, matList) {
  const root = new THREE.Group();

  const segMat = new THREE.MeshStandardMaterial({
    map: skinTex,
    roughness: 0.62,
    metalness: 0.02,
    emissive: new THREE.Color(spec.emissiveHex),
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 1,
  });
  segMat.userData.maxOp = 1.0;
  matList.push(segMat);

  const footMat = new THREE.MeshStandardMaterial({
    color: spec.footHex,
    roughness: 0.68,
    metalness: 0.02,
    transparent: true,
    opacity: 1,
  });
  footMat.userData.maxOp = 1.0;
  matList.push(footMat);

  const headMat = new THREE.MeshStandardMaterial({
    color: spec.headHex,
    roughness: 0.34,
    metalness: 0.05,
    emissive: new THREE.Color(spec.emissiveHex),
    emissiveIntensity: 0.20,
    transparent: true,
    opacity: 1,
  });
  headMat.userData.maxOp = 1.0;
  matList.push(headMat);

  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b0b0e,
    roughness: 0.10,
    clearcoat: 1.0,
    transparent: true,
    opacity: 1,
  });
  eyeMat.userData.maxOp = 1.0;
  matList.push(eyeMat);

  const segCount = 9;
  const segments = [];
  const baseRadius = spec.radius;

  for (let i = 0; i < segCount; i++) {
    const u = i / (segCount - 1); // 0 = front (just behind head), 1 = tail
    // Natural plump caterpillar taper (slightly fuller mid-body, softly tapered ends)
    const girth = 0.78 + Math.sin(u * Math.PI) * 0.28 + (i === 0 ? -0.06 : 0);
    const r = baseRadius * girth;

    const segGroup = new THREE.Group();
    root.add(segGroup);

    const mesh = new THREE.Mesh(sharedGeos.catSeg, segMat);
    mesh.scale.set(r * 1.02, r * 1.18, r * 1.05);
    // Slight rotation so horizontal canvas bands wrap cleanly as transverse stripes around body!
    mesh.rotation.x = Math.PI * 0.5;
    segGroup.add(mesh);

    // Pair of cute tiny gripping prolegs tucked beneath each body segment
    for (const side of [-1, 1]) {
      const proleg = new THREE.Mesh(sharedGeos.catFoot, footMat);
      proleg.position.set(side * r * 0.58, 0, -r * 0.78);
      proleg.scale.set(r * 0.30, r * 0.30, r * 0.45);
      segGroup.add(proleg);
    }

    // Monarch-style cute flexible black tail filaments on tail segment
    if (spec.hasTentacles && i === segCount - 1) {
      for (const side of [-1, 1]) {
        const tent = new THREE.Mesh(sharedGeos.catTentacle, eyeMat);
        tent.position.set(side * r * 0.38, -r * 0.62, r * 0.72);
        tent.rotation.set(-0.55, 0, -side * 0.32);
        segGroup.add(tent);
      }
    }

    segments.push({ group: segGroup, radius: r });
  }

  // Distinct sculpted head group (sits ahead of segment 0)
  const headGroup = new THREE.Group();
  root.add(headGroup);

  const hr = baseRadius * 0.88;
  const headSphere = new THREE.Mesh(sharedGeos.catSeg, headMat);
  headSphere.scale.set(hr * 0.96, hr * 0.92, hr * 0.94);
  headGroup.add(headSphere);

  // Cute shiny ocelli eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(sharedGeos.catSeg, eyeMat);
    eye.scale.setScalar(hr * 0.24);
    eye.position.set(side * hr * 0.56, hr * 0.60, hr * 0.22);
    headGroup.add(eye);
  }

  // Tiny moving mandibles (animate open/close when chomping!)
  const mandibles = [];
  for (const side of [-1, 1]) {
    const mPivot = new THREE.Group();
    mPivot.position.set(side * hr * 0.28, hr * 0.68, -hr * 0.32);
    headGroup.add(mPivot);

    const mand = new THREE.Mesh(sharedGeos.catFoot, eyeMat);
    mand.scale.set(hr * 0.22, hr * 0.34, hr * 0.18);
    mand.position.set(-side * hr * 0.10, hr * 0.18, 0);
    mPivot.add(mand);
    mandibles.push({ pivot: mPivot, side });
  }

  // Front sensory tentacles / antennae
  const frontTentacles = [];
  for (const side of [-1, 1]) {
    const tPivot = new THREE.Group();
    tPivot.position.set(side * hr * 0.42, hr * 0.32, hr * 0.58);
    headGroup.add(tPivot);

    const tent = new THREE.Mesh(
      spec.hasTentacles ? sharedGeos.catTentacle : sharedGeos.lbAntenna,
      eyeMat
    );
    tent.position.set(side * 0.02, 0.06, 0.06);
    tent.rotation.set(0.45, 0, -side * 0.38);
    tPivot.add(tent);
    frontTentacles.push({ pivot: tPivot, side });
  }

  return {
    root,
    segments,
    headGroup,
    mandibles,
    frontTentacles,
    baseRadius,
    spec,
  };
}

// ── Helper: Evaluate Branch Radius & Oriented Surface Frame ──
function branchRadiusAt(bough, u) {
  return THREE.MathUtils.lerp(bough.rStart, bough.rEnd, Math.pow(THREE.MathUtils.clamp(u, 0, 1), 0.78));
}

function orientOnCurve(curve, u, dirSign, outPos, outTan, outNorm, outBinorm, rollAngle = 0) {
  const clampedU = THREE.MathUtils.clamp(u, 0.002, 0.998);
  curve.getPointAt(clampedU, outPos);
  curve.getTangentAt(clampedU, outTan).normalize();
  if (dirSign < 0) outTan.negate();

  // Prefer facing slightly toward the viewer (+Z) and upward (+Y) so creatures walk visibly on top/front of bark!
  _vC.set(0, 0.42, 0.91).normalize();
  if (Math.abs(outTan.dot(_vC)) > 0.94) _vC.copy(_upAlt);
  outBinorm.crossVectors(outTan, _vC).normalize();
  outNorm.crossVectors(outBinorm, outTan).normalize();

  // Optional gentle roll offset around the branch circumference so bugs don't feel locked to one razor rail
  if (rollAngle !== 0) {
    const cr = Math.cos(rollAngle);
    const sr = Math.sin(rollAngle);
    const nx = outNorm.x * cr + outBinorm.x * sr;
    const ny = outNorm.y * cr + outBinorm.y * sr;
    const nz = outNorm.z * cr + outBinorm.z * sr;
    const bx = outBinorm.x * cr - outNorm.x * sr;
    const by = outBinorm.y * cr - outNorm.y * sr;
    const bz = outBinorm.z * cr - outNorm.z * sr;
    outNorm.set(nx, ny, nz).normalize();
    outBinorm.set(bx, by, bz).normalize();
  }
}

/**
 * Checks whether a candidate 3D spot on a bough is comfortably clear of all other ladybugs
 * (including their active hop destinations) and all caterpillars on the branch.
 */
function evaluateSpotClearance(engine, candBoughIdx, candU, excludeBugIdx, outPos) {
  const bough = engine._lbBoughs[candBoughIdx];
  orientOnCurve(bough.curve, candU, 1, _vProbe, _tProbe, _nProbe, _bProbe, 0);
  const rad = branchRadiusAt(bough, candU);
  outPos.copy(_vProbe).addScaledVector(_nProbe, rad * 0.98);

  let minBugDist = 999;
  let bugsOnBough = 0;
  const bugs = engine._lbLadybugs;
  for (let j = 0; j < bugs.length; j++) {
    if (j === excludeBugIdx) continue;
    const ob = bugs[j];
    if (ob.boughIdx === candBoughIdx || (ob.state === 'hop' && ob.hopTargetBough === candBoughIdx)) {
      bugsOnBough++;
    }
    const dCur = outPos.distanceTo(ob.root.position);
    if (dCur < minBugDist) minBugDist = dCur;
    if (ob.state === 'hop') {
      const dDest = outPos.distanceTo(ob.hopTo);
      if (dDest < minBugDist) minBugDist = dDest;
    }
  }
  if (minBugDist < 1.85) return -1; // Too close to another ladybug or its landing zone

  let minCatDist = 999;
  let catCrawlingOnBough = false;
  const cats = engine._lbCaterpillars;
  for (let c = 0; c < cats.length; c++) {
    const cat = cats[c];
    if (cat.boughIdx === candBoughIdx && cat.mode !== 'chomp') {
      catCrawlingOnBough = true;
    }
    const dHead = outPos.distanceTo(cat.headGroup.position);
    if (dHead < minCatDist) minCatDist = dHead;
    // Check mid-body & tail too so bugs never land on a caterpillar's back!
    const midSeg = cat.segments[Math.floor(cat.segments.length * 0.5)];
    const tailSeg = cat.segments[cat.segments.length - 1];
    if (midSeg) minCatDist = Math.min(minCatDist, outPos.distanceTo(midSeg.group.position));
    if (tailSeg) minCatDist = Math.min(minCatDist, outPos.distanceTo(tailSeg.group.position));
  }
  if (minCatDist < 2.15) return -1; // Respect caterpillar personal space

  // Prefer uncrowded boughs (0 ladybugs > 1 ladybug), open distance, and non-crawling twigs
  return (
    Math.min(minBugDist, 5.0) * 1.4 +
    Math.min(minCatDist, 5.0) * 1.1 -
    bugsOnBough * 2.4 -
    (catCrawlingOnBough ? 0.9 : 0.0)
  );
}

/**
 * Picks a unique, uncrowded landing spot on another bough (or far clear section) for a ladybug hop.
 * Enforces a global max-1-in-flight rule so two ladybugs never fly simultaneously or mirror each other.
 */
function pickClearHopTarget(engine, lb, lbIdx) {
  // Never allow two ladybugs in flight at once, or back-to-back hops without breathing room
  if (engine._lbFlightCooldown > 0) return null;
  for (let j = 0; j < engine._lbLadybugs.length; j++) {
    if (j !== lbIdx && engine._lbLadybugs[j].state === 'hop') return null;
  }

  let bestScore = -1;
  let bestBough = -1;
  let bestU = 0.5;
  const bestPos = new THREE.Vector3();
  const candPos = new THREE.Vector3();
  const boughCount = engine._lbBoughs.length;

  for (let attempt = 0; attempt < 22; attempt++) {
    // Strongly prefer hopping to a DIFFERENT bough than the one we're currently on
    let candBough = Math.floor(Math.random() * boughCount);
    if (attempt < 16 && candBough === lb.boughIdx) {
      candBough = (candBough + 1 + Math.floor(Math.random() * (boughCount - 1))) % boughCount;
    }
    const candU = 0.16 + Math.random() * 0.72;
    const score = evaluateSpotClearance(engine, candBough, candU, lbIdx, candPos);
    if (score < 0) continue;

    // Require meaningful flight distance (avoid awkward tiny micro-hops)
    const hopDist = lb.root.position.distanceTo(candPos);
    if (hopDist < 1.55) continue;

    const totalScore = score + (candBough !== lb.boughIdx ? 1.5 : 0.0) + Math.random() * 0.65;
    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestBough = candBough;
      bestU = candU;
      bestPos.copy(candPos);
    }
  }

  if (bestBough < 0) return null;
  return { boughIdx: bestBough, u: bestU, pos: bestPos };
}

/**
 * Checks if another ladybug or caterpillar is directly ahead of walking ladybug `lb`.
 * Returns { type: 'bug' | 'cat', other, dist } or null if the path ahead is clear.
 */
function findAheadObstacleForLadybug(engine, lb, lbIdx, forwardTan) {
  const myPos = lb.root.position;
  let closest = null;
  let closestDist = 999;

  // 1. Check all other ladybugs (both walking/paused and landing targets)
  const bugs = engine._lbLadybugs;
  for (let j = 0; j < bugs.length; j++) {
    if (j === lbIdx) continue;
    const ob = bugs[j];
    const checkPos = ob.state === 'hop' ? ob.hopTo : ob.root.position;
    _vDiff.subVectors(checkPos, myPos);
    const dist = _vDiff.length();
    if (dist < 1.05) {
      const ahead = _vDiff.dot(forwardTan);
      if (ahead > -0.10 && dist < closestDist) {
        closestDist = dist;
        closest = { type: 'bug', other: ob, dist };
      }
    }
  }

  // 2. Check all 4 caterpillars (head + mid-segments + tail so a ladybug NEVER walks over a caterpillar!)
  const cats = engine._lbCaterpillars;
  for (let c = 0; c < cats.length; c++) {
    const cat = cats[c];
    const checkPts = [
      cat.headGroup.position,
      cat.segments[2].group.position,
      cat.segments[5].group.position,
      cat.segments[cat.segments.length - 1].group.position,
    ];
    for (let k = 0; k < checkPts.length; k++) {
      _vDiff.subVectors(checkPts[k], myPos);
      const dist = _vDiff.length();
      if (dist < 1.28) {
        const ahead = _vDiff.dot(forwardTan);
        if (ahead > -0.18 && dist < closestDist) {
          closestDist = dist;
          closest = { type: 'cat', other: cat, dist };
        }
      }
    }
  }

  return closest;
}

/**
 * Checks if any ladybug is directly in front of an inching caterpillar's head so it can yield politely.
 */
function hasLadybugAheadOfCaterpillar(engine, cat, forwardTan) {
  const headPos = cat.headGroup.position;
  const bugs = engine._lbLadybugs;
  for (let j = 0; j < bugs.length; j++) {
    const lb = bugs[j];
    if (lb.state === 'hop' && lb.hopProgress < 0.72) continue; // Airborne well above the bough
    const bPos = lb.state === 'hop' ? lb.hopTo : lb.root.position;
    _vDiff.subVectors(bPos, headPos);
    const dist = _vDiff.length();
    if (dist < 1.15 && _vDiff.dot(forwardTan) > -0.10) {
      return true;
    }
  }
  return false;
}

function spawnLeafCrumbs(engine, localPos, count = 2) {
  const crumbs = engine._lbCrumbs;
  if (!crumbs || crumbs.length === 0) return;
  for (let k = 0; k < count; k++) {
    const c = crumbs[engine._lbCrumbCursor];
    engine._lbCrumbCursor = (engine._lbCrumbCursor + 1) % crumbs.length;
    c.active = true;
    c.life = 0;
    c.maxLife = 1.8 + Math.random() * 1.4;
    c.pos.copy(localPos);
    c.pos.x += (Math.random() - 0.5) * 0.08;
    c.pos.y += (Math.random() - 0.5) * 0.06;
    c.pos.z += 0.06;
    c.vel.set((Math.random() - 0.5) * 0.32, -0.18 - Math.random() * 0.25, (Math.random() - 0.5) * 0.18);
    c.rot.set(Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28);
    c.rotVel.set((Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 4.5, (Math.random() - 0.5) * 4.5);
    c.size = 0.75 + Math.random() * 0.65;
  }
}

export default {
  id: 35,
  rootProp: 'livingBranchGroup',

  init() {
    this.livingBranchGroup = new THREE.Group();
    this._lbBranchPivot = new THREE.Group(); // Pinned to bottom-left viewport corner, gently sways in breeze
    this.livingBranchGroup.add(this._lbBranchPivot);

    this._lbAge = 0;
    this._lbAllMats = [];
    this._lbPollenMats = [];

    const maxAniso = this.renderer && this.renderer.capabilities
      ? Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
      : 4;

    // ── 1. Procedural Textures (owned for automatic disposal on DreamscapeEngine.dispose) ──
    const barkTex = createBarkTextures(maxAniso);
    const leafTextures = [
      createStaticLeafTexture(0, maxAniso),
      createStaticLeafTexture(1, maxAniso),
      createStaticLeafTexture(2, maxAniso),
    ];
    const ladybugTextures = [
      createLadybugShellTexture('#e62222', '#8f0b0b', [[0.46, 0.34, 0.13], [0.68, 0.56, 0.14], [0.36, 0.72, 0.12], [0.76, 0.28, 0.10]], maxAniso),
      createLadybugShellTexture('#f56a14', '#a83406', [[0.52, 0.36, 0.13], [0.70, 0.62, 0.13], [0.38, 0.68, 0.11]], maxAniso),
      createLadybugShellTexture('#d41634', '#7a071a', [[0.44, 0.30, 0.12], [0.66, 0.50, 0.14], [0.42, 0.72, 0.12], [0.76, 0.74, 0.10]], maxAniso),
    ];
    const catTextures = [
      // Monarch yellow-black-white bold bands
      createCaterpillarBandTexture([
        [0.0, 0.22, '#f8d624'],
        [0.22, 0.42, '#141418'],
        [0.42, 0.60, '#f7f7ef'],
        [0.60, 0.80, '#141418'],
        [0.80, 1.0, '#f8d624'],
      ], maxAniso),
      // Lush emerald-lime swallowtail with soft golden dorsal highlight
      createCaterpillarBandTexture([
        [0.0, 0.24, '#54b838'],
        [0.24, 0.46, '#8ee04c'],
        [0.46, 0.62, '#c8f56a'],
        [0.62, 0.82, '#73cc3f'],
        [0.82, 1.0, '#46a330'],
      ], maxAniso),
      // Warm velvety cinnamon-amber & dark chocolate caterpillar
      createCaterpillarBandTexture([
        [0.0, 0.28, '#281814'],
        [0.28, 0.72, '#dc6f24'],
        [0.72, 1.0, '#281814'],
      ], maxAniso),
      // Translucent spring-chartreuse inchworm with lemon racing stripe
      createCaterpillarBandTexture([
        [0.0, 0.35, '#72c936'],
        [0.35, 0.58, '#dff572'],
        [0.58, 1.0, '#5fb52c'],
      ], maxAniso),
    ];

    if (Array.isArray(this._ownedTextures)) {
      this._ownedTextures.push(
        barkTex.map,
        barkTex.bumpMap,
        ...leafTextures,
        ...ladybugTextures,
        ...catTextures
      );
    }

    // ── 2. Sculpted Multi-Bough Tree Branch Growing From Bottom-Left Corner (0, 0, 0) ──
    const barkMat = new THREE.MeshStandardMaterial({
      map: barkTex.map,
      bumpMap: barkTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.86,
      metalness: 0.02,
      emissive: new THREE.Color(0x2d1b0e),
      emissiveIntensity: 0.30,
      transparent: true,
      opacity: 1,
    });
    barkMat.userData.maxOp = 1.0;
    this._lbAllMats.push(barkMat);
    this._lbBarkMat = barkMat;

    // Canonical coordinate system rooted at bottom-left corner (0, 0, 0):
    // +X sweeps rightward across theater (0 .. ~11.6), +Y rises upward (0 .. ~8.2), leaving top-right HUD completely clear!
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.35, -0.30, -0.15),
      new THREE.Vector3(1.15, 1.10, 0.10),
      new THREE.Vector3(2.95, 2.38, 0.28),
      new THREE.Vector3(5.25, 3.62, 0.16),
      new THREE.Vector3(7.65, 4.55, -0.05),
      new THREE.Vector3(9.85, 5.25, -0.18),
      new THREE.Vector3(11.35, 5.75, -0.24),
    ]);

    const jUpper = mainCurve.getPointAt(0.32);
    const upperCurve = new THREE.CatmullRomCurve3([
      jUpper.clone(),
      new THREE.Vector3(jUpper.x + 0.55, jUpper.y + 1.55, jUpper.z + 0.08),
      new THREE.Vector3(jUpper.x + 1.65, jUpper.y + 3.25, jUpper.z - 0.04),
      new THREE.Vector3(jUpper.x + 3.25, jUpper.y + 4.45, jUpper.z - 0.18),
      new THREE.Vector3(jUpper.x + 4.85, jUpper.y + 5.15, jUpper.z - 0.28),
    ]);

    const jLower = mainCurve.getPointAt(0.41);
    const lowerCurve = new THREE.CatmullRomCurve3([
      jLower.clone(),
      new THREE.Vector3(jLower.x + 1.65, jLower.y - 0.55, jLower.z + 0.18),
      new THREE.Vector3(jLower.x + 3.75, jLower.y - 0.92, jLower.z + 0.20),
      new THREE.Vector3(jLower.x + 5.95, jLower.y - 0.65, jLower.z + 0.08),
      new THREE.Vector3(jLower.x + 7.55, jLower.y - 0.12, jLower.z - 0.06),
    ]);

    const jMidTwig = mainCurve.getPointAt(0.65);
    const midTwigCurve = new THREE.CatmullRomCurve3([
      jMidTwig.clone(),
      new THREE.Vector3(jMidTwig.x + 0.85, jMidTwig.y + 1.15, jMidTwig.z + 0.14),
      new THREE.Vector3(jMidTwig.x + 2.05, jMidTwig.y + 2.15, jMidTwig.z + 0.04),
      new THREE.Vector3(jMidTwig.x + 3.15, jMidTwig.y + 2.68, jMidTwig.z - 0.12),
    ]);

    const jLeftShoot = mainCurve.getPointAt(0.19);
    const leftShootCurve = new THREE.CatmullRomCurve3([
      jLeftShoot.clone(),
      new THREE.Vector3(jLeftShoot.x - 0.18, jLeftShoot.y + 1.45, jLeftShoot.z + 0.22),
      new THREE.Vector3(jLeftShoot.x - 0.35, jLeftShoot.y + 2.95, jLeftShoot.z + 0.12),
      new THREE.Vector3(jLeftShoot.x + 0.15, jLeftShoot.y + 4.35, jLeftShoot.z - 0.06),
    ]);

    this._lbBoughs = [
      { id: 0, curve: mainCurve, rStart: 0.44, rEnd: 0.042, segs: 52, radSegs: 12, seed: 0.4 },
      { id: 1, curve: upperCurve, rStart: 0.22, rEnd: 0.036, segs: 36, radSegs: 10, seed: 1.9 },
      { id: 2, curve: lowerCurve, rStart: 0.21, rEnd: 0.038, segs: 36, radSegs: 10, seed: 3.1 },
      { id: 3, curve: midTwigCurve, rStart: 0.13, rEnd: 0.032, segs: 26, radSegs: 9, seed: 4.5 },
      { id: 4, curve: leftShootCurve, rStart: 0.15, rEnd: 0.034, segs: 28, radSegs: 9, seed: 5.8 },
    ];

    for (let i = 0; i < this._lbBoughs.length; i++) {
      const b = this._lbBoughs[i];
      const geom = createTaperedBranchGeometry(b.curve, b.segs, b.radSegs, b.rStart, b.rEnd, b.seed);
      const mesh = new THREE.Mesh(geom, barkMat);
      this._lbBranchPivot.add(mesh);
    }

    // ── 3. Lush Sculpted Leaves (22 Ambient Leaves + 4 Dynamic Chomp Leaves!) ──
    const leafGeoStandard = createCurvedLeafGeometry(1.12, 1.62, 0.26, 0.12);
    const leafGeoHero = createCurvedLeafGeometry(1.42, 2.02, 0.20, 0.10);

    const staticLeafMats = leafTextures.map((tex, idx) => {
      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.46,
        metalness: 0.02,
        emissive: new THREE.Color(idx === 1 ? 0x1e380d : 0x132b0e),
        emissiveIntensity: 0.32,
        transparent: true,
        alphaTest: 0.14,
        opacity: 1,
        side: THREE.DoubleSide,
      });
      mat.userData.maxOp = 1.0;
      this._lbAllMats.push(mat);
      return mat;
    });
    this._lbLeafMats = staticLeafMats;

    this._lbLeaves = [];

    // Helper to attach a leaf nicely off a bough curve
    const addStaticLeaf = (boughIdx, u, side, scale, pitch, yawOffset, variant) => {
      const bough = this._lbBoughs[boughIdx];
      const pos = bough.curve.getPointAt(u);
      const tan = bough.curve.getTangentAt(u).normalize();
      const rad = branchRadiusAt(bough, u);

      const pivot = new THREE.Group();
      pivot.position.copy(pos);
      // Offset slightly outward from bark surface
      const bAng = Math.atan2(tan.y, tan.x);
      pivot.position.x += Math.cos(bAng + side * Math.PI * 0.5) * rad * 0.65;
      pivot.position.y += Math.sin(bAng + side * Math.PI * 0.5) * rad * 0.65;
      pivot.position.z += (side > 0 ? 0.06 : -0.04);

      const baseRotZ = bAng - Math.PI * 0.5 + side * (0.62 + yawOffset);
      const baseRotX = pitch;
      const baseRotY = side * 0.26;
      pivot.rotation.set(baseRotX, baseRotY, baseRotZ);
      pivot.scale.setScalar(scale);

      const mesh = new THREE.Mesh(leafGeoStandard, staticLeafMats[variant % staticLeafMats.length]);
      pivot.add(mesh);
      this._lbBranchPivot.add(pivot);

      this._lbLeaves.push({
        pivot,
        baseRotX,
        baseRotY,
        baseRotZ,
        phase: boughIdx * 1.7 + u * 9.3 + side,
        flex: 0.4 + u * 0.65,
      });
      return pivot;
    };

    // Rich botanical canopy clusters across all 5 boughs
    const staticLeafSpecs = [
      // Main bough
      [0, 0.24,  1, 0.92,  0.22,  0.14, 0],
      [0, 0.36, -1, 1.05, -0.15,  0.08, 2],
      [0, 0.48,  1, 0.96,  0.28, -0.05, 1],
      [0, 0.58, -1, 1.12,  0.12,  0.16, 0],
      [0, 0.72, -1, 0.94,  0.24, -0.10, 2],
      [0, 0.84,  1, 0.88, -0.12,  0.18, 1],
      [0, 0.95, -1, 0.80,  0.15, -0.22, 1],
      [0, 0.99,  1, 0.74,  0.08, -0.35, 1],
      // Upper ascending fork
      [1, 0.25, -1, 0.95,  0.22,  0.10, 0],
      [1, 0.42,  1, 1.04, -0.14,  0.04, 2],
      [1, 0.60, -1, 0.98,  0.20,  0.14, 1],
      [1, 0.82,  1, 0.86,  0.16, -0.12, 0],
      [1, 0.96, -1, 0.76,  0.10, -0.28, 1],
      // Lower sweeping bough
      [2, 0.24,  1, 1.02,  0.18,  0.12, 2],
      [2, 0.46, -1, 0.94, -0.16,  0.06, 0],
      [2, 0.72,  1, 0.96,  0.24, -0.08, 1],
      [2, 0.92, -1, 0.82,  0.14, -0.22, 1],
      // Mid-upper twig
      [3, 0.34, -1, 0.86,  0.18,  0.08, 1],
      [3, 0.62,  1, 0.82, -0.12,  0.14, 0],
      [3, 0.94, -1, 0.72,  0.12, -0.24, 1],
      // Young left shoot
      [4, 0.38,  1, 0.90,  0.24,  0.12, 1],
      [4, 0.66, -1, 0.84, -0.14,  0.06, 0],
      [4, 0.94,  1, 0.76,  0.16, -0.26, 1],
    ];
    for (let i = 0; i < staticLeafSpecs.length; i++) {
      const s = staticLeafSpecs[i];
      addStaticLeaf(s[0], s[1], s[2], s[3], s[4], s[5], s[6]);
    }

    // ── 4. Delicate Spring Wildflower Blossoms & Morning Dewdrops ──
    const petalGeo = new THREE.SphereGeometry(0.16, 10, 8);
    petalGeo.scale(0.68, 1.25, 0.22);
    petalGeo.translate(0, 0.16, 0);

    const petalMat = new THREE.MeshStandardMaterial({
      color: 0xfff5f0,
      emissive: 0x5c3a44,
      emissiveIntensity: 0.26,
      roughness: 0.38,
      transparent: true,
      opacity: 1,
    });
    petalMat.userData.maxOp = 0.98;
    this._lbAllMats.push(petalMat);

    const stamenMat = new THREE.MeshStandardMaterial({
      color: 0xffcf40,
      emissive: 0x8a5808,
      emissiveIntensity: 0.36,
      roughness: 0.42,
      transparent: true,
      opacity: 1,
    });
    stamenMat.userData.maxOp = 1.0;
    this._lbAllMats.push(stamenMat);
    const stamenGeo = new THREE.SphereGeometry(0.085, 10, 8);

    const blossomSpecs = [
      { bough: 0, u: 0.31, off: [0.06, 0.26, 0.22], scale: 1.05 },
      { bough: 1, u: 0.54, off: [-0.14, 0.16, 0.18], scale: 0.92 },
      { bough: 2, u: 0.58, off: [0.10, -0.18, 0.20], scale: 0.96 },
      { bough: 3, u: 0.78, off: [-0.08, 0.14, 0.16], scale: 0.84 },
      { bough: 4, u: 0.52, off: [0.14, 0.08, 0.18], scale: 0.88 },
    ];
    for (let i = 0; i < blossomSpecs.length; i++) {
      const bs = blossomSpecs[i];
      const pt = this._lbBoughs[bs.bough].curve.getPointAt(bs.u);
      const flw = new THREE.Group();
      flw.position.set(pt.x + bs.off[0], pt.y + bs.off[1], pt.z + bs.off[2]);
      flw.rotation.set(0.18, (i - 2) * 0.15, i * 0.5);
      flw.scale.setScalar(bs.scale);
      for (let p = 0; p < 5; p++) {
        const pm = new THREE.Mesh(petalGeo, petalMat);
        pm.rotation.z = (p / 5) * Math.PI * 2;
        pm.rotation.x = 0.28;
        flw.add(pm);
      }
      const center = new THREE.Mesh(stamenGeo, stamenMat);
      center.position.z = 0.05;
      flw.add(center);
      this._lbBranchPivot.add(flw);
    }

    // Glistening crystal morning dew beads resting on select leaves
    const dewMat = new THREE.MeshPhysicalMaterial({
      color: 0xe8fbff,
      emissive: 0x3b7285,
      emissiveIntensity: 0.28,
      roughness: 0.05,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.86,
    });
    dewMat.userData.maxOp = 0.86;
    this._lbAllMats.push(dewMat);
    const dewGeo = new THREE.SphereGeometry(0.052, 10, 8);
    for (let i = 0; i < this._lbLeaves.length; i += 3) {
      const lf = this._lbLeaves[i];
      const dew = new THREE.Mesh(dewGeo, dewMat);
      dew.position.set((i % 2 === 0 ? 0.16 : -0.14), 0.72 + (i % 3) * 0.18, 0.14);
      dew.scale.set(1.0, 1.18, 0.72);
      lf.pivot.add(dew);
    }

    // ── 5. Four Interactive "Chomp Leaves" + Dedicated Canvas Textures for Real Bite Notches ──
    const heroLeafSpecs = [
      { boughIdx: 0, u: 0.68, side:  1, scale: 1.12, variant: 1, rotZOff:  0.54, rotX: 0.16 }, // Monarch hero leaf (center-main)
      { boughIdx: 1, u: 0.70, side: -1, scale: 1.04, variant: 0, rotZOff: -0.56, rotX: 0.18 }, // Emerald hero leaf (upper fork)
      { boughIdx: 2, u: 0.60, side:  1, scale: 1.08, variant: 1, rotZOff:  0.50, rotX: 0.14 }, // Cinnamon hero leaf (lower bough)
      { boughIdx: 4, u: 0.76, side:  1, scale: 0.96, variant: 0, rotZOff:  0.48, rotX: 0.15 }, // Spring looper hero leaf (left shoot)
    ];

    this._lbChompLeaves = heroLeafSpecs.map((hs, idx) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      // 4 crisp scalloped bite sites along the outer margin of this leaf
      const biteSide = hs.side > 0 ? 1 : -1;
      const bites = [
        { u: 0.5 + biteSide * 0.34, v: 0.34, r: 0.082, side: biteSide, progress: 0 },
        { u: 0.5 + biteSide * 0.36, v: 0.49, r: 0.092, side: biteSide, progress: 0 },
        { u: 0.5 + biteSide * 0.33, v: 0.64, r: 0.088, side: biteSide, progress: 0 },
        { u: 0.5 + biteSide * 0.25, v: 0.77, r: 0.078, side: biteSide, progress: 0 },
      ];
      paintLeafCanvas(ctx, size, hs.variant, null);

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      if (Array.isArray(this._ownedTextures)) this._ownedTextures.push(tex);

      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.44,
        metalness: 0.02,
        emissive: new THREE.Color(0x1b360e),
        emissiveIntensity: 0.34,
        transparent: true,
        alphaTest: 0.14,
        opacity: 1,
        side: THREE.DoubleSide,
      });
      mat.userData.maxOp = 1.0;
      this._lbAllMats.push(mat);

      const bough = this._lbBoughs[hs.boughIdx];
      const pos = bough.curve.getPointAt(hs.u);
      const tan = bough.curve.getTangentAt(hs.u).normalize();
      const bAng = Math.atan2(tan.y, tan.x);

      const pivot = new THREE.Group();
      pivot.position.copy(pos);
      pivot.position.z += 0.12;
      const baseRotZ = bAng - Math.PI * 0.5 + hs.rotZOff;
      pivot.rotation.set(hs.rotX, hs.side * 0.16, baseRotZ);
      pivot.scale.setScalar(hs.scale);

      const mesh = new THREE.Mesh(leafGeoHero, mat);
      pivot.add(mesh);
      this._lbBranchPivot.add(pivot);

      this._lbLeaves.push({
        pivot,
        baseRotX: hs.rotX,
        baseRotY: hs.side * 0.16,
        baseRotZ,
        phase: 2.3 + idx * 1.9,
        flex: 0.55,
      });

      return {
        boughIdx: hs.boughIdx,
        boughU: hs.u,
        side: biteSide,
        pivot,
        canvas,
        ctx,
        tex,
        variant: hs.variant,
        bites,
        dirty: false,
        lastBiteCount: 0,
      };
    });

    // ── 6. Shared Creature Geometries ──
    const sharedGeos = {
      lbBelly: new THREE.SphereGeometry(1, 12, 10),
      lbSphere: new THREE.SphereGeometry(1, 12, 10),
      // Left & right half-domes for independently hinged ladybug wing covers
      lbShellLeft: new THREE.SphereGeometry(1, 16, 12, Math.PI * 0.5, Math.PI, 0, Math.PI * 0.54),
      lbShellRight: new THREE.SphereGeometry(1, 16, 12, -Math.PI * 0.5, Math.PI, 0, Math.PI * 0.54),
      lbWing: new THREE.CircleGeometry(1, 12),
      lbAntenna: new THREE.CylinderGeometry(0.006, 0.010, 0.11, 5),
      lbLeg: new THREE.CylinderGeometry(0.007, 0.011, 0.13, 5),
      catSeg: new THREE.SphereGeometry(1, 14, 12),
      catFoot: new THREE.SphereGeometry(1, 8, 6),
      catTentacle: new THREE.CylinderGeometry(0.007, 0.015, 0.16, 6),
    };

    // ── 7. Six Glossy Spotted Ladybugs Living Harmoniously & Spatially Aware on the Branch ──
    // Carefully spaced at boot so every ladybug starts cleanly separated from neighbors & caterpillars
    const ladybugConfigs = [
      { bough: 0, u: 0.22, dir:  1, speed: 0.041, scale: 1.04, texIdx: 0, emissiveHex: 0x610b0b, phase: 0.4, roll: -0.16 },
      { bough: 0, u: 0.88, dir: -1, speed: 0.037, scale: 0.95, texIdx: 1, emissiveHex: 0x6b2806, phase: 2.1, roll:  0.18 },
      { bough: 1, u: 0.22, dir:  1, speed: 0.045, scale: 0.98, texIdx: 0, emissiveHex: 0x610b0b, phase: 3.6, roll: -0.12 },
      { bough: 2, u: 0.24, dir:  1, speed: 0.040, scale: 1.01, texIdx: 2, emissiveHex: 0x5c0818, phase: 4.9, roll:  0.15 },
      { bough: 3, u: 0.56, dir: -1, speed: 0.049, scale: 0.88, texIdx: 1, emissiveHex: 0x6b2806, phase: 1.3, roll: -0.18 },
      { bough: 4, u: 0.22, dir:  1, speed: 0.043, scale: 0.92, texIdx: 0, emissiveHex: 0x610b0b, phase: 5.5, roll:  0.14 },
    ];

    this._lbFlightCooldown = 3.2; // Staggered global cooldown so only 1 ladybug ever hops at a time

    this._lbLadybugs = ladybugConfigs.map((cfg, idx) => {
      const bug = buildLadybug(cfg, ladybugTextures[cfg.texIdx], sharedGeos, this._lbAllMats);
      bug.root.scale.setScalar(cfg.scale);
      // Place immediately on its starting bough so frame-0 proximity checks have exact 3D coordinates
      const startBough = this._lbBoughs[cfg.bough];
      orientOnCurve(startBough.curve, cfg.u, cfg.dir, _vA, _tan, _norm, _binorm, cfg.roll);
      bug.root.position.copy(_vA).addScaledVector(_norm, branchRadiusAt(startBough, cfg.u) * 0.98);
      this._lbBranchPivot.add(bug.root);
      return {
        ...bug,
        boughIdx: cfg.bough,
        u: cfg.u,
        dir: cfg.dir,
        speed: cfg.speed,
        phase: cfg.phase,
        rollOffset: cfg.roll,
        targetRoll: cfg.roll,
        walkDist: 0,
        state: idx % 3 === 1 ? 'pause' : 'walk', // 'walk' | 'pause' | 'greet' | 'hop'
        stateTimer: 2.2 + idx * 1.15 + Math.random() * 2.0,
        encounterCooldown: 0,
        afterGreetAction: 'turn',
        hopFrom: new THREE.Vector3(),
        hopTo: new THREE.Vector3(),
        hopProgress: 0,
        hopDuration: 1.65,
        hopArcHeight: 1.0,
        hopSideBow: 0.25,
        hopTargetBough: cfg.bough,
        hopTargetU: cfg.u,
        wingOpen: 0,
      };
    });

    // ── 8. Four Plump Segmented Caterpillars Inching & Chomping Leaves! ──
    const catConfigs = [
      {
        chompLeafIdx: 0,
        texIdx: 0,
        radius: 0.128,
        headHex: 0x16161b,
        footHex: 0x1b1a1f,
        emissiveHex: 0x423608,
        hasTentacles: true,
        speed: 0.042,
        phase: 0.2,
      },
      {
        chompLeafIdx: 1,
        texIdx: 1,
        radius: 0.116,
        headHex: 0x9ce856,
        footHex: 0x4b992e,
        emissiveHex: 0x1d420c,
        hasTentacles: false,
        speed: 0.038,
        phase: 2.8,
      },
      {
        chompLeafIdx: 2,
        texIdx: 2,
        radius: 0.122,
        headHex: 0x241510,
        footHex: 0x3b2114,
        emissiveHex: 0x4a2208,
        hasTentacles: false,
        speed: 0.040,
        phase: 5.1,
      },
      {
        chompLeafIdx: 3,
        texIdx: 3,
        radius: 0.104,
        headHex: 0x8be044,
        footHex: 0x529c26,
        emissiveHex: 0x26420a,
        hasTentacles: false,
        speed: 0.045,
        phase: 7.4,
      },
    ];

    this._lbCaterpillars = catConfigs.map((cfg) => {
      const cat = buildCaterpillar(cfg, catTextures[cfg.texIdx], sharedGeos, this._lbAllMats);
      this._lbBranchPivot.add(cat.root);

      const leafInfo = this._lbChompLeaves[cfg.chompLeafIdx];
      return {
        ...cat,
        leafInfo,
        boughIdx: leafInfo.boughIdx,
        // Start near the leaf on the bough, alternating between inching along bough -> climbing leaf margin -> chomping!
        mode: cfg.chompLeafIdx % 2 === 0 ? 'chomp' : 'inchToLeaf',
        u: Math.max(0.42, leafInfo.boughU - 0.14),
        dir: 1,
        inchPhase: cfg.phase,
        chompTimer: cfg.chompLeafIdx * 1.4,
        chompBiteIdx: 0,
        chompSubPhase: 0,
        roamTargetU: Math.max(0.32, leafInfo.boughU - 0.24),
        yieldTimer: 0,
        lastCrumbCycle: -1,
      };
    });

    // ── 9. Falling Chewed Leaf Crumb Particle Pool (InstancedMesh) ──
    const crumbCount = 32;
    const crumbGeo = new THREE.PlaneGeometry(0.068, 0.054);
    const crumbMat = new THREE.MeshStandardMaterial({
      color: 0x7cd644,
      emissive: 0x2d5e14,
      emissiveIntensity: 0.32,
      roughness: 0.55,
      transparent: true,
      opacity: 1,
      side: THREE.DoubleSide,
    });
    crumbMat.userData.maxOp = 0.95;
    this._lbAllMats.push(crumbMat);
    this._lbCrumbMesh = new THREE.InstancedMesh(crumbGeo, crumbMat, crumbCount);
    this._lbCrumbMesh.frustumCulled = false;
    this._lbBranchPivot.add(this._lbCrumbMesh);

    this._lbCrumbs = [];
    for (let i = 0; i < crumbCount; i++) {
      this._lbCrumbs.push({
        active: false,
        life: 0,
        maxLife: 1,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        rot: new THREE.Euler(),
        rotVel: new THREE.Vector3(),
        size: 1,
      });
      _scale.set(0, 0, 0);
      _mat4.compose(_vA.set(0, -50, 0), _quat.identity(), _scale);
      this._lbCrumbMesh.setMatrixAt(i, _mat4);
    }
    this._lbCrumbMesh.instanceMatrix.needsUpdate = true;
    this._lbCrumbCursor = 0;

    // ── 10. Floating Sunlit Pollen Motes (Harmonic Life-Force Sparkle) ──
    const pollenCount = 34;
    const pollenGeo = new THREE.SphereGeometry(0.036, 8, 6);
    const pollenMat = new THREE.MeshBasicMaterial({
      color: 0xfff1a8,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    pollenMat.userData.maxOp = 0.65;
    this._lbPollenMats.push(pollenMat);
    this._lbPollenMesh = new THREE.InstancedMesh(pollenGeo, pollenMat, pollenCount);
    this._lbPollenMesh.frustumCulled = false;
    this._lbBranchPivot.add(this._lbPollenMesh);

    this._lbPollen = [];
    for (let i = 0; i < pollenCount; i++) {
      this._lbPollen.push({
        bx: 0.4 + ((i * 1.73) % 10.8),
        by: 0.6 + ((i * 2.41) % 7.2),
        bz: -0.6 + ((i * 0.67) % 1.8),
        phase: i * 1.31,
        speed: 0.35 + (i % 5) * 0.11,
        radius: 0.45 + (i % 4) * 0.25,
      });
    }

    this.livingBranchGroup.visible = false;
    this.scene.add(this.livingBranchGroup);
    return this.livingBranchGroup;
  },

  update({ dt: safeDt, t, weight }) {
    this._lbAge += safeDt;

    // ── 1. Pin Living Branch Root Strictly to Exact Bottom-Left Viewport Corner (Zero Aspect Shear!) ──
    this.camera.updateMatrixWorld();
    this.livingBranchGroup.position.copy(this.camera.position);
    this.livingBranchGroup.quaternion.copy(this.camera.quaternion);

    const branchDist = 13.8;
    const visHalfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * branchDist;
    const visHalfW = visHalfH * this.camera.aspect;
    const uniS = visHalfH / 5.4;

    // Grow seamlessly from the exact bottom-left corner edge with gentle organic breeze sway
    this._lbBranchPivot.position.set(
      -visHalfW * 1.02,
      -visHalfH * 1.03,
      -branchDist
    );
    this._lbBranchPivot.scale.setScalar(uniS);
    this._lbBranchPivot.rotation.set(
      Math.sin(t * 0.41) * 0.012,
      Math.cos(t * 0.33) * 0.016,
      Math.sin(t * 0.52) * 0.018 + Math.sin(t * 0.23) * 0.010
    );

    // ── 2. Subtle Palette Harmony & Smooth Crossfade Opacity ──
    if (this._curKey) _colKey.copy(this._curKey);
    else _colKey.set(0xffe7a8);
    if (this._curRim) _colRim.copy(this._curRim);
    else _colRim.set(0x88e0b0);

    // Gentle sunlight kiss on bark & leaves while keeping natural botanical hues crisp
    _colTmp.set(0x2d1b0e).lerp(_colKey, 0.14);
    this._lbBarkMat.emissive.copy(_colTmp);

    for (let i = 0; i < this._lbAllMats.length; i++) {
      const m = this._lbAllMats[i];
      if (m.userData.isHindWing) continue; // hindwing opacity managed per ladybug flutter
      m.opacity = weight * (m.userData.maxOp ?? 1.0);
      m.depthWrite = weight > 0.42;
    }
    for (let i = 0; i < this._lbPollenMats.length; i++) {
      const pm = this._lbPollenMats[i];
      pm.opacity = weight * (pm.userData.maxOp ?? 0.65);
      pm.color.set(0xfff1a8).lerp(_colKey, 0.30);
    }

    // ── 3. Gentle Organic Leaf Flutter in Warm Breeze ──
    for (let i = 0; i < this._lbLeaves.length; i++) {
      const lf = this._lbLeaves[i];
      const sway = Math.sin(t * 1.15 + lf.phase) * 0.045 * lf.flex;
      const flutter = Math.sin(t * 2.35 + lf.phase * 1.7) * 0.022 * lf.flex;
      lf.pivot.rotation.z = lf.baseRotZ + sway;
      lf.pivot.rotation.x = lf.baseRotX + flutter;
      lf.pivot.rotation.y = lf.baseRotY + sway * 0.55;
    }

    // ── 4. Animate 6 Glossy Spotted Ladybugs (Spatially Aware Stroll, Polite Greetings & Unique Uncrowded Hops!) ──
    if (this._lbFlightCooldown > 0) {
      this._lbFlightCooldown = Math.max(0, this._lbFlightCooldown - safeDt);
    }

    for (let i = 0; i < this._lbLadybugs.length; i++) {
      const lb = this._lbLadybugs[i];
      const bough = this._lbBoughs[lb.boughIdx];

      lb.stateTimer -= safeDt;
      if (lb.encounterCooldown > 0) lb.encounterCooldown = Math.max(0, lb.encounterCooldown - safeDt);
      lb.rollOffset += (lb.targetRoll - lb.rollOffset) * Math.min(1, safeDt * 3.5);

      let isWalking = false;
      let targetWingOpen = 0;

      if (lb.state === 'walk') {
        // Compute current forward tangent to check for any ladybug or caterpillar right ahead
        orientOnCurve(bough.curve, lb.u, lb.dir, _vA, _tan, _norm, _binorm, lb.rollOffset);
        const obstacle = lb.encounterCooldown <= 0
          ? findAheadObstacleForLadybug(this, lb, i, _tan)
          : null;

        if (obstacle) {
          // Politely stop, tilt head & wiggle antennae at neighbor — NEVER walk over another creature!
          lb.state = 'greet';
          lb.stateTimer = 0.72 + Math.random() * 0.55;
          lb.encounterCooldown = 2.0;
          // Decide whether to gracefully flutter-hop to an open twig or politely turn around
          const wantHop = (obstacle.type === 'cat' ? Math.random() < 0.55 : Math.random() < 0.35);
          lb.afterGreetAction = wantHop ? 'hopOrTurn' : 'turn';
          lb.targetRoll = (Math.random() - 0.5) * 0.42;

          // If meeting another walking ladybug head-on, let them greet each other too!
          if (obstacle.type === 'bug' && obstacle.other.state === 'walk' && obstacle.other.encounterCooldown <= 0) {
            obstacle.other.state = 'greet';
            obstacle.other.stateTimer = 0.78 + Math.random() * 0.45;
            obstacle.other.encounterCooldown = 2.2;
            obstacle.other.afterGreetAction = 'turn';
          }
        } else {
          isWalking = true;
          lb.u += lb.dir * lb.speed * safeDt;
          lb.walkDist += lb.speed * safeDt * 18.0;

          // Gracefully turn around near twig tips or trunk base
          if (lb.u >= 0.93) {
            lb.u = 0.93;
            lb.dir = -1;
            lb.state = 'pause';
            lb.stateTimer = 1.6 + Math.random() * 2.2;
            lb.targetRoll = (Math.random() - 0.5) * 0.36;
          } else if (lb.u <= 0.12) {
            lb.u = 0.12;
            lb.dir = 1;
            lb.state = 'pause';
            lb.stateTimer = 1.5 + Math.random() * 2.0;
            lb.targetRoll = (Math.random() - 0.5) * 0.36;
          } else if (lb.stateTimer <= 0) {
            // Occasionally take a solo flutter-hop to a genuinely open twig, or pause to explore
            const hopTarget = Math.random() < 0.42 ? pickClearHopTarget(this, lb, i) : null;
            if (hopTarget) {
              lb.state = 'hop';
              lb.hopProgress = 0;
              lb.hopDuration = 1.40 + Math.random() * 0.65;
              lb.hopArcHeight = 0.80 + Math.random() * 0.62;
              lb.hopSideBow = (Math.random() - 0.5) * 0.95;
              lb.hopFrom.copy(lb.root.position);
              lb.hopTo.copy(hopTarget.pos);
              lb.hopTargetBough = hopTarget.boughIdx;
              lb.hopTargetU = hopTarget.u;
              this._lbFlightCooldown = 3.2 + Math.random() * 3.0;
            } else {
              lb.state = 'pause';
              lb.stateTimer = 1.6 + Math.random() * 2.6;
              lb.targetRoll = (Math.random() - 0.5) * 0.36;
            }
          }
        }
      } else if (lb.state === 'greet') {
        // Curious antenna-wiggling pause when noticing a neighbor caterpillar or ladybug
        targetWingOpen = lb.afterGreetAction === 'hopOrTurn' && lb.stateTimer < 0.32 ? 0.28 : 0.0;
        if (lb.stateTimer <= 0) {
          const hopTarget = lb.afterGreetAction === 'hopOrTurn' ? pickClearHopTarget(this, lb, i) : null;
          if (hopTarget) {
            lb.state = 'hop';
            lb.hopProgress = 0;
            lb.hopDuration = 1.45 + Math.random() * 0.55;
            lb.hopArcHeight = 0.88 + Math.random() * 0.58;
            lb.hopSideBow = (Math.random() - 0.5) * 0.90;
            lb.hopFrom.copy(lb.root.position);
            lb.hopTo.copy(hopTarget.pos);
            lb.hopTargetBough = hopTarget.boughIdx;
            lb.hopTargetU = hopTarget.u;
            this._lbFlightCooldown = 3.4 + Math.random() * 2.8;
          } else {
            // Politely turn around and stroll the opposite way
            lb.dir = -lb.dir;
            lb.state = 'walk';
            lb.stateTimer = 3.8 + Math.random() * 4.2;
          }
        }
      } else if (lb.state === 'pause') {
        // Content little rest: tiny wing flex before resuming
        targetWingOpen = lb.stateTimer < 0.45 ? 0.12 : 0.0;
        if (lb.stateTimer <= 0) {
          lb.state = 'walk';
          lb.stateTimer = 4.2 + Math.random() * 4.8;
        }
      } else if (lb.state === 'hop') {
        // Unique curved 3D parabolic flutter-hop to an uncrowded destination
        lb.hopProgress += safeDt / lb.hopDuration;
        targetWingOpen = Math.sin(THREE.MathUtils.clamp(lb.hopProgress, 0, 1) * Math.PI) * 0.94;

        if (lb.hopProgress >= 1.0) {
          lb.boughIdx = lb.hopTargetBough;
          lb.u = lb.hopTargetU;
          lb.dir = Math.random() < 0.5 ? 1 : -1;
          lb.targetRoll = (Math.random() - 0.5) * 0.34;
          lb.rollOffset = lb.targetRoll;
          lb.state = 'pause';
          lb.stateTimer = 1.1 + Math.random() * 1.4;
          lb.encounterCooldown = 0.8;
        } else {
          const p = lb.hopProgress;
          const arcSin = Math.sin(p * Math.PI);
          // Smooth curved 3D path with unique lift + gentle lateral curve so every flight feels natural
          lb.root.position.lerpVectors(lb.hopFrom, lb.hopTo, p);
          lb.root.position.y += arcSin * lb.hopArcHeight;
          lb.root.position.x += arcSin * lb.hopSideBow * 0.55;
          lb.root.position.z += arcSin * (0.36 + Math.abs(lb.hopSideBow) * 0.35);

          // Aim forward along instantaneous curved velocity tangent
          const pNext = Math.min(1.0, p + 0.03);
          const arcNext = Math.sin(pNext * Math.PI);
          _vB.lerpVectors(lb.hopFrom, lb.hopTo, pNext);
          _vB.y += arcNext * lb.hopArcHeight;
          _vB.x += arcNext * lb.hopSideBow * 0.55;
          _vB.z += arcNext * (0.36 + Math.abs(lb.hopSideBow) * 0.35);
          _tan.subVectors(_vB, lb.root.position).normalize();
          _norm.set(0, 0, 1);
          if (Math.abs(_tan.dot(_norm)) > 0.94) _norm.set(0, 1, 0);
          _binorm.crossVectors(_tan, _norm).normalize();
          _norm.crossVectors(_binorm, _tan).normalize();
          _mat4.makeBasis(_binorm, _tan, _norm);
          lb.root.quaternion.setFromRotationMatrix(_mat4);
        }
      }

      if (lb.state !== 'hop') {
        const curBough = this._lbBoughs[lb.boughIdx];
        orientOnCurve(curBough.curve, lb.u, lb.dir, _vA, _tan, _norm, _binorm, lb.rollOffset);
        const rad = branchRadiusAt(curBough, lb.u);
        lb.root.position.copy(_vA).addScaledVector(_norm, rad * 0.98);
        // Basis: X = right (binorm), Y = forward (tan), Z = surface normal (up off bark)
        _mat4.makeBasis(_binorm, _tan, _norm);
        lb.root.quaternion.setFromRotationMatrix(_mat4);
      }

      // Smoothly animate hinged glossy wing covers & fluttering hindwings
      lb.wingOpen += (targetWingOpen - lb.wingOpen) * Math.min(1, safeDt * 11.0);
      for (let w = 0; w < lb.elytraPivots.length; w++) {
        const ep = lb.elytraPivots[w];
        ep.pivot.rotation.z = -ep.side * lb.wingOpen * 0.62;
        ep.pivot.rotation.x = lb.wingOpen * 0.48;
      }
      const buzz = lb.state === 'hop' ? Math.sin(t * 58.0 + lb.phase) * 0.46 : 0;
      for (let h = 0; h < lb.hindWings.length; h++) {
        const hw = lb.hindWings[h];
        hw.pivot.rotation.z = -hw.side * (0.15 + lb.wingOpen * 0.72);
        hw.pivot.rotation.x = 0.20 + buzz;
        hw.mat.opacity = weight * THREE.MathUtils.clamp((lb.wingOpen - 0.15) * 0.72, 0, 0.55);
      }

      // Animated tripod scuttling legs + expressive curious head & antennae during greetings
      const strideAmp = isWalking ? 1.0 : 0.0;
      for (let l = 0; l < lb.legs.length; l++) {
        const lg = lb.legs[l];
        const ph = lb.walkDist * 4.2 + lg.tripodGroup * Math.PI;
        lg.pivot.rotation.z = lg.baseYaw + Math.sin(ph) * 0.34 * strideAmp;
        lg.pivot.rotation.y = Math.max(0, Math.cos(ph)) * 0.22 * strideAmp;
      }
      const headSwing = lb.state === 'greet' ? 0.34 : (isWalking ? 0.06 : 0.16);
      const antSpeed = lb.state === 'greet' ? 9.5 : 5.2;
      lb.headGroup.rotation.z = Math.sin(t * (lb.state === 'greet' ? 4.8 : 2.4) + lb.phase) * headSwing;
      for (let a = 0; a < lb.antennae.length; a++) {
        const ant = lb.antennae[a];
        ant.pivot.rotation.z = Math.sin(t * antSpeed + lb.phase + ant.side * 0.9) * (lb.state === 'greet' ? 0.38 : 0.24);
      }
    }

    // ── 5. Animate 4 Plump Caterpillars (Authentic Wave-Arc Inching, Polite Yielding & Real Leaf Chomping!) ──
    for (let i = 0; i < this._lbCaterpillars.length; i++) {
      const cat = this._lbCaterpillars[i];
      const bough = this._lbBoughs[cat.boughIdx];
      const leafInfo = cat.leafInfo;
      const segs = cat.segments;
      const segCount = segs.length;

      let isChomping = false;
      let isYielding = false;
      let nibbleBob = 0;

      if (cat.mode === 'inchToLeaf' || cat.mode === 'roam') {
        const targetU = cat.mode === 'inchToLeaf' ? leafInfo.boughU : cat.roamTargetU;
        const deltaU = targetU - cat.u;
        cat.dir = deltaU >= 0 ? 1 : -1;

        // Check if a ladybug is right in front of the caterpillar's head on the bough!
        orientOnCurve(bough.curve, cat.u, cat.dir, _vA, _tan, _norm, _binorm, 0);
        if (hasLadybugAheadOfCaterpillar(this, cat, _tan)) {
          cat.yieldTimer = Math.max(cat.yieldTimer, 0.55);
        }
        if (cat.yieldTimer > 0) {
          cat.yieldTimer = Math.max(0, cat.yieldTimer - safeDt);
          isYielding = true;
        }
      }

      if (cat.mode === 'inchToLeaf') {
        if (!isYielding) {
          // Authentic inchworm cycle: bunch rear -> arch middle -> stretch head forward
          cat.inchPhase += safeDt * 2.65;
          const cycleFrac = (cat.inchPhase % (Math.PI * 2)) / (Math.PI * 2); // 0..1
          const moveRate = cycleFrac > 0.45 ? Math.sin(((cycleFrac - 0.45) / 0.55) * Math.PI) : 0.0;
          const deltaU = leafInfo.boughU - cat.u;
          const stepDir = deltaU >= 0 ? 1 : -1;
          cat.dir = stepDir;
          cat.u += stepDir * cat.spec.speed * safeDt * (0.35 + moveRate * 1.45);

          if (Math.abs(leafInfo.boughU - cat.u) < 0.032) {
            cat.u = leafInfo.boughU;
            cat.mode = 'chomp';
            cat.chompTimer = 0;
            cat.chompBiteIdx = 0;
            cat.lastCrumbCycle = -1;
            if (leafInfo.bites.every((b) => b.progress >= 0.95)) {
              for (let b = 0; b < leafInfo.bites.length; b++) leafInfo.bites[b].progress = 0;
              leafInfo.dirty = true;
            }
          }
        }
      } else if (cat.mode === 'chomp') {
        isChomping = true;
        cat.chompTimer += safeDt;
        const biteDur = 3.2; // 3.2 seconds per juicy crescent bite
        const activeBiteIdx = Math.min(leafInfo.bites.length - 1, Math.floor(cat.chompTimer / biteDur));
        const biteLocalT = (cat.chompTimer - activeBiteIdx * biteDur) / biteDur;
        cat.chompBiteIdx = activeBiteIdx;

        // Rhythmic head-bobbing munching motion!
        const munchCycles = cat.chompTimer * 3.1;
        nibbleBob = Math.sin(munchCycles * Math.PI * 2.0);
        const curCycleInt = Math.floor(munchCycles);

        // Progressively carve real scalloped bite notch into the Hero Leaf canvas!
        const targetBite = leafInfo.bites[activeBiteIdx];
        if (targetBite) {
          const nextProg = THREE.MathUtils.clamp(biteLocalT * 1.15, 0, 1);
          if (nextProg - targetBite.progress > 0.22 || (nextProg >= 0.99 && targetBite.progress < 0.99)) {
            targetBite.progress = nextProg;
            leafInfo.dirty = true;
          }
        }

        // Spawn tiny falling green leaf crumbs on every 2nd chomp bob!
        if (curCycleInt !== cat.lastCrumbCycle && curCycleInt % 2 === 0) {
          cat.lastCrumbCycle = curCycleInt;
          spawnLeafCrumbs(this, cat.headGroup.position, 2);
        }

        if (cat.chompTimer >= leafInfo.bites.length * biteDur + 1.2) {
          // Satisfied after meal -> inch back along the bough to explore!
          cat.mode = 'roam';
          cat.roamTargetU = leafInfo.boughU > 0.5
            ? Math.max(0.26, leafInfo.boughU - (0.24 + Math.random() * 0.10))
            : Math.min(0.84, leafInfo.boughU + (0.22 + Math.random() * 0.08));
        }
      } else if (cat.mode === 'roam') {
        if (!isYielding) {
          cat.inchPhase += safeDt * 2.4;
          const cycleFrac = (cat.inchPhase % (Math.PI * 2)) / (Math.PI * 2);
          const moveRate = cycleFrac > 0.45 ? Math.sin(((cycleFrac - 0.45) / 0.55) * Math.PI) : 0.0;
          const deltaU = cat.roamTargetU - cat.u;
          cat.dir = deltaU >= 0 ? 1 : -1;
          cat.u += cat.dir * cat.spec.speed * safeDt * (0.35 + moveRate * 1.40);

          // Gradually let the chomped leaf regrow fresh while caterpillar explores elsewhere!
          if (Math.abs(deltaU) < 0.03) {
            for (let b = 0; b < leafInfo.bites.length; b++) leafInfo.bites[b].progress = 0;
            leafInfo.dirty = true;
            cat.mode = 'inchToLeaf';
          }
        }
      }

      // Position caterpillar's 9 segments + head either along the Hero Leaf margin (chomp) or arching along the bough!
      if (isChomping) {
        // Compute world-local position along the Hero Leaf's bitten edge!
        const activeBite = leafInfo.bites[cat.chompBiteIdx] || leafInfo.bites[0];
        const biteV = activeBite.v; // 0.34 .. 0.77 along leaf length
        const leafLen = 2.02;
        const leafW = 1.42;

        leafInfo.pivot.updateMatrix();
        const leafMat = leafInfo.pivot.matrix;

        for (let s = 0; s < segCount; s++) {
          const frac = s / (segCount - 1); // 0 = front behind head, 1 = tail toward petiole
          const lv = THREE.MathUtils.clamp(biteV - 0.04 - frac * 0.44, 0.04, 0.92);
          const env = Math.sin(Math.pow(lv, 0.72) * Math.PI);
          const lx = leafInfo.side * (leafW * 0.46 * env - 0.04);
          const ly = lv * leafLen;
          const lz = 0.08 + Math.sin(frac * Math.PI) * 0.06 + Math.sin(t * 2.2 + frac * 4.0) * 0.014;

          _vA.set(lx, ly, lz).applyMatrix4(leafMat);
          segs[s].group.position.copy(_vA);

          // Orient segment gently forward along leaf margin
          const lvNext = THREE.MathUtils.clamp(lv + 0.05, 0.05, 0.96);
          const envNext = Math.sin(Math.pow(lvNext, 0.72) * Math.PI);
          _vB.set(leafInfo.side * (leafW * 0.46 * envNext - 0.04), lvNext * leafLen, lz).applyMatrix4(leafMat);
          _tan.subVectors(_vB, _vA).normalize();
          _norm.set(0, 0, 1);
          _binorm.crossVectors(_tan, _norm).normalize();
          _norm.crossVectors(_binorm, _tan).normalize();
          _mat4.makeBasis(_binorm, _tan, _norm);
          segs[s].group.quaternion.setFromRotationMatrix(_mat4);
        }

        // Head nestled right at the active bite notch, bobbing rhythmically as it munches!
        const hEnv = Math.sin(Math.pow(biteV, 0.72) * Math.PI);
        const hx = leafInfo.side * (leafW * 0.47 * hEnv - 0.02 - Math.max(0, nibbleBob) * 0.05);
        const hy = biteV * leafLen + nibbleBob * 0.045;
        const hz = 0.07 + nibbleBob * 0.045;
        _vA.set(hx, hy, hz).applyMatrix4(leafMat);
        cat.headGroup.position.copy(_vA);
        cat.headGroup.quaternion.copy(segs[0].group.quaternion);
        cat.headGroup.rotateX(-0.35 + nibbleBob * 0.28);
      } else {
        // Authentic inchworm wave-arch along the 3D bough curve!
        const cycle = (cat.inchPhase % (Math.PI * 2)) / (Math.PI * 2); // 0..1
        // Arch hump peaks cleanly in middle of cycle (0.45) when rear pulls forward!
        const archAmp = Math.sin(cycle * Math.PI) * 0.24;
        const contract = Math.sin(cycle * Math.PI) * 0.34;
        const segStepU = (0.0155 * (1.0 - contract)) * (cat.boughIdx === 0 ? 0.65 : 1.0);

        for (let s = 0; s < segCount; s++) {
          const frac = s / (segCount - 1); // 0 = front, 1 = tail
          const su = THREE.MathUtils.clamp(cat.u - cat.dir * (s * segStepU), 0.02, 0.98);
          orientOnCurve(bough.curve, su, cat.dir, _vA, _tan, _norm, _binorm);
          const rad = branchRadiusAt(bough, su) + segs[s].radius * 0.85;
          const humpLift = Math.sin(frac * Math.PI) * archAmp;

          segs[s].group.position.copy(_vA).addScaledVector(_norm, rad + humpLift);
          _mat4.makeBasis(_binorm, _tan, _norm);
          segs[s].group.quaternion.setFromRotationMatrix(_mat4);
        }

        // Head leads segment 0 along the bough (lifts slightly & looks curiously if yielding to a passing ladybug!)
        const headU = THREE.MathUtils.clamp(cat.u + cat.dir * segStepU * 0.95, 0.02, 0.98);
        orientOnCurve(bough.curve, headU, cat.dir, _vA, _tan, _norm, _binorm);
        const hRad = branchRadiusAt(bough, headU) + cat.baseRadius * 0.85;
        const curiousLift = isYielding ? 0.14 : 0.0;
        cat.headGroup.position.copy(_vA).addScaledVector(_norm, hRad + archAmp * 0.14 + curiousLift);
        _mat4.makeBasis(_binorm, _tan, _norm);
        cat.headGroup.quaternion.setFromRotationMatrix(_mat4);
        cat.headGroup.rotateZ(Math.sin(t * (isYielding ? 4.4 : 2.2) + cat.spec.phase) * (isYielding ? 0.28 : 0.12));
        if (isYielding) cat.headGroup.rotateX(0.24);
      }

      // Animate chewing mandibles & wiggly sensory tentacles
      const chewAmt = isChomping ? 0.45 + nibbleBob * 0.45 : 0.08;
      for (let m = 0; m < cat.mandibles.length; m++) {
        const md = cat.mandibles[m];
        md.pivot.rotation.z = md.side * chewAmt;
      }
      for (let ft = 0; ft < cat.frontTentacles.length; ft++) {
        const tent = cat.frontTentacles[ft];
        tent.pivot.rotation.z = Math.sin(t * 4.0 + cat.spec.phase + tent.side) * 0.22;
      }
    }

    // ── 6. Repaint Any Hero Chomp Leaf Whose Bite Notches Changed ──
    for (let i = 0; i < this._lbChompLeaves.length; i++) {
      const cl = this._lbChompLeaves[i];
      if (cl.dirty) {
        paintLeafCanvas(cl.ctx, cl.canvas.width, cl.variant, cl.bites);
        cl.tex.needsUpdate = true;
        cl.dirty = false;
      }
    }

    // ── 7. Update Falling Chewed Leaf Crumbs ──
    let crumbsNeedUpdate = false;
    for (let i = 0; i < this._lbCrumbs.length; i++) {
      const c = this._lbCrumbs[i];
      if (!c.active) continue;
      crumbsNeedUpdate = true;
      c.life += safeDt;
      if (c.life >= c.maxLife) {
        c.active = false;
        _scale.set(0, 0, 0);
        _mat4.compose(_vA.set(0, -50, 0), _quat.identity(), _scale);
        this._lbCrumbMesh.setMatrixAt(i, _mat4);
        continue;
      }
      // Gentle tumbling air-drag flutter downward
      c.vel.y = Math.max(-1.15, c.vel.y - 0.52 * safeDt);
      c.pos.x += (c.vel.x + Math.sin(t * 3.8 + i) * 0.14) * safeDt;
      c.pos.y += c.vel.y * safeDt;
      c.pos.z += c.vel.z * safeDt;
      c.rot.x += c.rotVel.x * safeDt;
      c.rot.y += c.rotVel.y * safeDt;
      c.rot.z += c.rotVel.z * safeDt;

      const fade = 1.0 - THREE.MathUtils.smoothstep(c.life / c.maxLife, 0.55, 1.0);
      _quat.setFromEuler(c.rot);
      _scale.setScalar(c.size * fade);
      _mat4.compose(c.pos, _quat, _scale);
      this._lbCrumbMesh.setMatrixAt(i, _mat4);
    }
    if (crumbsNeedUpdate) {
      this._lbCrumbMesh.instanceMatrix.needsUpdate = true;
    }

    // ── 8. Update Floating Golden Sunlit Pollen Motes ──
    for (let i = 0; i < this._lbPollen.length; i++) {
      const p = this._lbPollen[i];
      const ang = t * p.speed + p.phase;
      _vA.set(
        p.bx + Math.sin(ang) * p.radius,
        p.by + Math.cos(ang * 0.82) * p.radius * 0.72,
        p.bz + Math.sin(ang * 0.64) * 0.35
      );
      const pulse = 0.68 + Math.sin(t * 1.9 + p.phase) * 0.32;
      _scale.setScalar(pulse);
      _mat4.compose(_vA, _quat.identity(), _scale);
      this._lbPollenMesh.setMatrixAt(i, _mat4);
    }
    this._lbPollenMesh.instanceMatrix.needsUpdate = true;
  },

  onHide() {
    this._lbAge = 0;
    // Regrow all chomped hero leaves fresh for the next serene visit!
    if (this._lbChompLeaves) {
      for (let i = 0; i < this._lbChompLeaves.length; i++) {
        const cl = this._lbChompLeaves[i];
        for (let b = 0; b < cl.bites.length; b++) cl.bites[b].progress = 0;
        paintLeafCanvas(cl.ctx, cl.canvas.width, cl.variant, null);
        cl.tex.needsUpdate = true;
        cl.dirty = false;
      }
    }
  },
};
