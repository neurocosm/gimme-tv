/**
 * Gimme TV Dreamscape — Shared Procedural Textures, Geometry & WebGL Detection Helpers
 */
import * as THREE from 'three';

export function detectSoftwareWebGL() {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch (_err) {
    return false;
  }
}

export function createSoftGlowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.24, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.55, 'rgba(255, 255, 255, 0.18)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Sculpted organic curved leaf / blossom petal geometry for drifting Forest FX
export function createCurvedLeafGeometry() {
  const geo = new THREE.PlaneGeometry(0.46, 0.92, 4, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const yn = (y + 0.46) / 0.92; // 0..1 base to tip
    // Taper smoothly into a graceful pointed willow leaf / petal silhouette
    const widthProfile = Math.sin(yn * Math.PI) * (0.4 + 0.65 * Math.sin(yn * Math.PI * 0.85));
    const nx = x * widthProfile;
    // Gentle organic cup & arc curl
    const nz = Math.sin(yn * Math.PI) * 0.11 - Math.abs(nx) * 0.16;
    pos.setXYZ(i, nx, y, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

// Shared Procedural 2048x1024 Equirectangular Real-World Cartography Texture
// Encodes: R = crisp continent coastlines, G = country borders + lat/lon graticules, B = translucent landmass fill
export function createEarthCartographyTexture(maxAnisotropy = 1) {
  const W = 2048;
  const H = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  const toXY = (lon, lat) => [((lon + 180) / 360) * W, ((90 - lat) / 180) * H];

  // 1. Delicate equirectangular latitude/longitude wireframe graticules (G channel)
  ctx.save();
  for (let lon = -180; lon <= 180; lon += 15) {
    const [x] = toXY(lon, 0);
    const isMajor = lon % 45 === 0;
    ctx.strokeStyle = isMajor ? 'rgba(0, 145, 0, 0.65)' : 'rgba(0, 95, 0, 0.36)';
    ctx.lineWidth = isMajor ? 1.4 : 0.9;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const [, y] = toXY(0, lat);
    const isEq = lat === 0;
    ctx.strokeStyle = isEq ? 'rgba(0, 210, 0, 0.85)' : 'rgba(0, 105, 0, 0.42)';
    ctx.lineWidth = isEq ? 2.0 : 1.0;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  // Subtle dashed Tropics of Cancer & Capricorn (±23.5°)
  ctx.setLineDash([8, 10]);
  ctx.strokeStyle = 'rgba(0, 150, 0, 0.45)';
  ctx.lineWidth = 1.1;
  for (const trop of [23.5, -23.5]) {
    const [, ty] = toXY(0, trop);
    ctx.beginPath();
    ctx.moveTo(0, ty);
    ctx.lineTo(W, ty);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();

  // 2. Recognizable Real-World Continents & Major Islands ([lon, lat] polygons)
  const landmasses = [
    // North & Central America
    [
      [-166, 65], [-161, 70], [-141, 70], [-125, 70], [-110, 68], [-94, 69], [-83, 63],
      [-78, 53], [-75, 62], [-64, 60], [-55, 52], [-60, 46], [-67, 45], [-70, 42], [-75, 38],
      [-76, 35], [-81, 31], [-80, 25], [-82, 26], [-84, 30], [-90, 29], [-97, 26], [-96, 19],
      [-90, 21], [-87, 21], [-88, 16], [-83, 15], [-83, 10], [-78, 8], [-82, 8], [-86, 11],
      [-92, 15], [-104, 19], [-109, 25], [-114, 31], [-110, 23], [-112, 24], [-117, 32],
      [-121, 35], [-124, 41], [-124, 48], [-131, 55], [-138, 59], [-148, 60], [-156, 56],
      [-162, 55], [-166, 60],
    ],
    // Greenland
    [
      [-52, 60], [-42, 60], [-36, 66], [-22, 70], [-18, 77], [-25, 82], [-44, 83],
      [-62, 81], [-72, 77], [-58, 72], [-53, 66],
    ],
    // Cuba & Caribbean
    [[-85, 22], [-80, 23], [-74, 20], [-77, 20], [-82, 22]],
    // South America
    [
      [-78, 9], [-72, 12], [-62, 10], [-52, 5], [-49, 0], [-41, -3], [-35, -6], [-35, -10],
      [-39, -15], [-41, -22], [-48, -26], [-53, -34], [-58, -38], [-64, -42], [-66, -48],
      [-68, -54], [-73, -54], [-75, -46], [-72, -36], [-71, -24], [-70, -18], [-77, -12],
      [-81, -5], [-80, 1], [-78, 5],
    ],
    // Europe (Mainland + Iberia + Italy + Greece + Scandinavia)
    [
      [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54], [10, 57], [12, 56], [11, 58],
      [5, 61], [10, 64], [18, 69], [28, 71], [32, 69], [29, 66], [22, 65], [20, 60], [28, 60],
      [24, 57], [19, 54], [14, 54], [24, 59], [30, 60], [42, 66], [60, 68], [60, 50], [48, 46],
      [40, 45], [34, 45], [30, 46], [28, 42], [24, 40], [23, 37], [20, 39], [16, 43], [13, 45],
      [16, 40], [18, 40], [15, 38], [12, 42], [9, 44], [5, 43], [3, 42], [0, 39], [-5, 36],
    ],
    // United Kingdom & Ireland
    [[-5, 50], [1, 51], [1, 53], [-2, 56], [-3, 58], [-6, 58], [-5, 54], [-4, 52]],
    [[-10, 52], [-6, 52], [-6, 55], [-9, 55]],
    // Iceland
    [[-24, 64], [-15, 64], [-14, 66], [-22, 66]],
    // Africa
    [
      [-17, 15], [-16, 21], [-10, 31], [-6, 36], [3, 37], [11, 37], [11, 33], [20, 32],
      [25, 32], [32, 31], [35, 25], [40, 16], [43, 12], [51, 11], [49, 4], [41, -2],
      [40, -11], [35, -20], [32, -26], [28, -33], [20, -35], [18, -34], [15, -26],
      [12, -16], [12, -6], [9, 4], [2, 6], [-8, 5], [-14, 9], [-17, 12],
    ],
    // Madagascar
    [[44, -25], [47, -25], [50, -15], [49, -12], [44, -18]],
    // Asia (Arabia, India, SE Asia, China, Siberia, Kamchatka, Korea)
    [
      [27, 40], [36, 42], [42, 42], [48, 40], [54, 42], [60, 50], [60, 68], [72, 72],
      [88, 74], [105, 77], [128, 72], [148, 71], [168, 69], [178, 66], [170, 60], [162, 55],
      [156, 51], [154, 58], [142, 59], [140, 52], [135, 44], [129, 40], [129, 35], [126, 35],
      [126, 39], [122, 40], [122, 36], [120, 31], [122, 27], [115, 22], [109, 21], [109, 12],
      [104, 10], [100, 13], [103, 2], [100, 5], [98, 16], [92, 22], [88, 22], [80, 14],
      [77, 8], [73, 18], [68, 24], [61, 25], [56, 27], [51, 26], [56, 22], [59, 21],
      [52, 16], [44, 13], [39, 22], [35, 29], [35, 36], [30, 37],
    ],
    // Japan
    [[130, 31], [132, 34], [136, 34], [140, 36], [142, 41], [145, 44], [141, 45], [139, 39], [135, 36], [130, 34]],
    // Indonesia / Maritime SE Asia (Sumatra, Java, Borneo, New Guinea, Philippines)
    [[96, 5], [105, -5], [103, -6], [95, 2]],
    [[106, -6], [115, -8], [114, -9], [106, -7]],
    [[109, 1], [116, 6], [118, 1], [116, -3], [111, -3]],
    [[120, 18], [123, 15], [126, 7], [122, 7], [120, 13]],
    [[132, -1], [141, -3], [150, -10], [144, -9], [136, -5]],
    // Australia & Tasmania
    [
      [114, -22], [122, -18], [130, -12], [136, -12], [137, -15], [142, -11], [146, -18],
      [153, -26], [151, -34], [147, -38], [140, -38], [135, -34], [129, -32], [115, -34],
      [113, -27],
    ],
    [[145, -41], [148, -41], [147, -43], [145, -43]],
    // New Zealand
    [[173, -35], [178, -38], [175, -41], [172, -40]],
    [[167, -46], [171, -43], [174, -41], [171, -46]],
    // Antarctica
    [
      [-180, -72], [-150, -76], [-110, -73], [-75, -70], [-60, -64], [-55, -67], [-30, -72],
      [0, -70], [40, -68], [80, -68], [120, -67], [155, -70], [175, -75], [180, -72],
      [180, -88], [-180, -88],
    ],
  ];

  // Paint subtle translucent landmass interior fill (B channel)
  ctx.save();
  ctx.fillStyle = 'rgb(0, 0, 215)';
  for (let p = 0; p < landmasses.length; p++) {
    const poly = landmasses[p];
    ctx.beginPath();
    for (let k = 0; k < poly.length; k++) {
      const [x, y] = toXY(poly[k][0], poly[k][1]);
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Paint major internal country / regional wireframe borders (G channel, clipped cleanly inside landmasses)
  const countryBorders = [
    // US / Canada & US / Mexico
    [[-124, 49], [-95, 49], [-83, 45], [-74, 45], [-67, 45]],
    [[-117, 32], [-108, 31], [-104, 29], [-97, 26]],
    // Alaska border
    [[-141, 70], [-141, 60]],
    // South America major borders (Brazil, Argentina, Chile, Peru, Colombia)
    [[-70, -18], [-68, -24], [-71, -36], [-72, -52]],
    [[-60, 4], [-70, 2], [-73, -4], [-70, -10], [-60, -16], [-58, -22], [-54, -27], [-53, -34]],
    [[-58, -22], [-66, -22], [-68, -32], [-58, -36]],
    // Europe regional borders (Iberia, France, Germany, Poland, Ukraine, Scandinavia)
    [[-2, 43], [3, 42]],
    [[2, 51], [6, 49], [7, 46], [5, 43]],
    [[8, 54], [14, 54], [15, 49], [10, 47], [7, 48]],
    [[14, 54], [23, 54], [24, 49], [17, 49]],
    [[24, 54], [36, 52], [40, 47], [30, 46]],
    [[11, 59], [14, 64], [20, 68]],
    [[21, 60], [25, 65], [28, 69]],
    // Africa major borders (Sahara, West, East, Central, Southern)
    [[-16, 21], [-6, 25], [10, 24], [25, 22], [35, 22]],
    [[-12, 12], [2, 14], [14, 13], [24, 15], [36, 15], [42, 12]],
    [[10, 2], [20, 3], [30, 2], [40, -1]],
    [[12, -16], [24, -18], [32, -18], [35, -20]],
    [[16, -28], [22, -26], [30, -25]],
    // Asia major borders (Russia/Kazakhstan/Mongolia/China, India, Middle East, SE Asia)
    [[48, 48], [62, 53], [80, 51], [95, 50], [116, 49], [134, 48]],
    [[52, 42], [68, 41], [80, 42], [90, 44], [105, 42], [120, 46]],
    [[70, 35], [78, 34], [88, 28], [97, 28], [100, 22], [108, 22]],
    [[61, 25], [66, 30], [72, 34]],
    [[36, 37], [44, 37], [48, 30], [54, 27]],
    [[38, 32], [45, 29], [52, 23], [56, 22]],
    // Australia state boundaries
    [[129, -15], [129, -32]],
    [[138, -17], [138, -26], [141, -26], [141, -38]],
    [[129, -26], [153, -26]],
    [[141, -34], [150, -37]],
  ];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(0, 175, 0, 0.72)';
  ctx.lineWidth = 1.45;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (let b = 0; b < countryBorders.length; b++) {
    const line = countryBorders[b];
    ctx.beginPath();
    for (let k = 0; k < line.length; k++) {
      const [x, y] = toXY(line[k][0], line[k][1]);
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // 3. Razor-Crisp Glowing Wireframe Coastlines (R channel — soft outer aura + crisp bright core line)
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass === 0 ? 'rgba(180, 0, 0, 0.42)' : 'rgba(255, 0, 0, 0.98)';
    ctx.lineWidth = pass === 0 ? 5.2 : 2.1;
    for (let p = 0; p < landmasses.length; p++) {
      const poly = landmasses[p];
      ctx.beginPath();
      for (let k = 0; k < poly.length; k++) {
        const [x, y] = toXY(poly[k][0], poly[k][1]);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.NoColorSpace;
  tex.anisotropy = Math.min(4, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

// Helper: Build crisp 3D vector wireframe meridian/parallel sphere cage
export function buildGlobeWireframeCage(radius, lonStepDeg, latStepDeg, segs = 72) {
  const pts = [];
  const DEG = Math.PI / 180;
  // Parallels (latitude rings)
  for (let lat = -90 + latStepDeg; lat <= 90 - latStepDeg; lat += latStepDeg) {
    const theta = (90 - lat) * DEG;
    const rLat = radius * Math.sin(theta);
    const y = radius * Math.cos(theta);
    for (let s = 0; s < segs; s++) {
      const a0 = (s / segs) * Math.PI * 2;
      const a1 = ((s + 1) / segs) * Math.PI * 2;
      pts.push(
        -rLat * Math.cos(a0), y, rLat * Math.sin(a0),
        -rLat * Math.cos(a1), y, rLat * Math.sin(a1)
      );
    }
  }
  // Meridians (longitude great-circle arcs)
  for (let lon = 0; lon < 180; lon += lonStepDeg) {
    const phi = lon * DEG;
    const cosP = Math.cos(phi);
    const sinP = Math.sin(phi);
    for (let s = 0; s < segs; s++) {
      const t0 = (s / segs) * Math.PI * 2;
      const t1 = ((s + 1) / segs) * Math.PI * 2;
      pts.push(
        -radius * cosP * Math.sin(t0), radius * Math.cos(t0), radius * sinP * Math.sin(t0),
        -radius * cosP * Math.sin(t1), radius * Math.cos(t1), radius * sinP * Math.sin(t1)
      );
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geo;
}
