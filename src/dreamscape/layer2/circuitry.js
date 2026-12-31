import * as THREE from 'three';

export default {
  key: "circuitry",
  threshold: 0.012,
  rootProp: "circuitryGroup",

  init() {
    this.circuitryGroup = new THREE.Group();
    this.circuitryGroup.position.set(0, 0, -15.6);

    // Soft radial bloom texture shared by reactive component glows, packet heads & micro-spark flashes
    const gCanvas = document.createElement('canvas');
    gCanvas.width = 128;
    gCanvas.height = 128;
    const gCtx = gCanvas.getContext('2d');
    const gGrad = gCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gGrad.addColorStop(0.00, 'rgba(255, 255, 255, 1.0)');
    gGrad.addColorStop(0.16, 'rgba(255, 248, 232, 0.85)');
    gGrad.addColorStop(0.42, 'rgba(255, 232, 192, 0.32)');
    gGrad.addColorStop(0.75, 'rgba(255, 215, 160, 0.08)');
    gGrad.addColorStop(1.00, 'rgba(255, 215, 160, 0.0)');
    gCtx.fillStyle = gGrad;
    gCtx.fillRect(0, 0, 128, 128);
    const circGlowTex = new THREE.CanvasTexture(gCanvas);
    circGlowTex.colorSpace = THREE.SRGBColorSpace;
    circGlowTex.needsUpdate = true;
    this._ownedTextures.push(circGlowTex);

    // Deterministic RNG so the engineered PCB layout stays balanced & architectural every launch
    let seed = 42197;
    const rand = () => {
      seed = (seed * 48271) % 2147483647;
      return (seed & 0xffff) / 0xffff;
    };

    // Soft elliptical board edge fade (fills ~88% of full widescreen theater before softly dissolving into Layer 1)
    const edgeFade = (x, y) => {
      const nx = x / 24.4;
      const ny = y / 13.4;
      const d = Math.hypot(nx, ny);
      return 1.0 - THREE.MathUtils.smoothstep(d, 0.78, 1.12);
    };

    // 1. Full-Screen Motherboard IC Architecture:
    //    Hero Central CPU in the heart of the screen + twin vertical RAM-stick banks + 7 peripheral hubs near all 4 edges!
    const ics = [
      { id: 0, x:   0.0, y:  0.0, w: 4.9, h: 4.9, pinsPerSide: 13, kind: 'cpu', energy: 0.0 }, // Hero Central CPU
      { id: 1, x:   8.4, y:  1.4, w: 1.5, h: 6.4, pinsPerSide: 10, kind: 'ram', energy: 0.0 }, // East RAM Bank A
      { id: 2, x:  11.0, y:  1.4, w: 1.5, h: 6.4, pinsPerSide: 10, kind: 'ram', energy: 0.0 }, // East RAM Bank B
      { id: 3, x: -12.4, y:  7.8, w: 3.1, h: 2.6, pinsPerSide:  7, kind: 'ic',  energy: 0.0 }, // North-West VRM / Power Hub
      { id: 4, x:   0.0, y:  8.9, w: 3.8, h: 1.8, pinsPerSide:  8, kind: 'ic',  energy: 0.0 }, // North Quartz Clock & VRM Bus
      { id: 5, x:  11.6, y:  8.4, w: 2.8, h: 2.4, pinsPerSide:  6, kind: 'ic',  energy: 0.0 }, // North-East PCH / Signal Hub
      { id: 6, x: -12.2, y: -0.4, w: 3.5, h: 3.5, pinsPerSide:  9, kind: 'ic',  energy: 0.0 }, // West Graphics Co-Processor
      { id: 7, x: -11.6, y: -8.4, w: 3.0, h: 2.5, pinsPerSide:  7, kind: 'ic',  energy: 0.0 }, // South-West Audio / Driver IC
      { id: 8, x:   0.0, y: -9.0, w: 5.4, h: 1.8, pinsPerSide: 11, kind: 'slot', energy: 0.0 }, // South PCIe Expansion Bus
      { id: 9, x:  12.2, y: -7.8, w: 3.2, h: 2.6, pinsPerSide:  7, kind: 'ic',  energy: 0.0 }, // South-East Storage / NVMe Hub
    ];

    // Helper: Build authentic 45° chamfered PCB polyline between two points
    const route45 = (x0, y0, x1, y1, firstHoriz = true, doglegFrac = 0.5) => {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);
      const pts = [[x0, y0]];
      if (adx < 0.04 || ady < 0.04) {
        pts.push([x1, y1]);
        return pts;
      }
      const diag = Math.min(adx, ady);
      const sx = Math.sign(dx);
      const sy = Math.sign(dy);
      if (firstHoriz) {
        if (adx >= ady) {
          const lead = (adx - diag) * doglegFrac;
          if (lead > 0.05) pts.push([x0 + sx * lead, y0]);
          pts.push([x0 + sx * (lead + diag), y1]);
          if (Math.abs(x1 - (x0 + sx * (lead + diag))) > 0.05) pts.push([x1, y1]);
        } else {
          const lead = (ady - diag) * doglegFrac;
          if (lead > 0.05) pts.push([x0, y0 + sy * lead]);
          pts.push([x1, y0 + sy * (lead + diag)]);
          if (Math.abs(y1 - (y0 + sy * (lead + diag))) > 0.05) pts.push([x1, y1]);
        }
      } else {
        if (ady >= adx) {
          const lead = (ady - diag) * doglegFrac;
          if (lead > 0.05) pts.push([x0, y0 + sy * lead]);
          pts.push([x1, y0 + sy * (lead + diag)]);
          if (Math.abs(y1 - (y0 + sy * (lead + diag))) > 0.05) pts.push([x1, y1]);
        } else {
          const lead = (adx - diag) * doglegFrac;
          if (lead > 0.05) pts.push([x0 + sx * lead, y0]);
          pts.push([x0 + sx * (lead + diag), y1]);
          if (Math.abs(x1 - (x0 + sx * (lead + diag))) > 0.05) pts.push([x1, y1]);
        }
      }
      return pts;
    };

    const traces = [];
    const underTraces = [];
    const components = []; // Inline resistors, capacitors, diodes & reactive vias seated along traces
    const vias = [];

    const addTrace = (pts, meta = {}) => {
      if (pts.length < 2) return null;
      const cumDist = [0];
      let totalLen = 0;
      for (let i = 1; i < pts.length; i++) {
        totalLen += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        cumDist.push(totalLen);
      }
      if (totalLen < 0.4) return null;
      const tr = {
        idx: traces.length,
        pts,
        cumDist,
        totalLen,
        startIc: meta.startIc ?? -1,
        endIc: meta.endIc ?? -1,
        busLane: meta.busLane ?? 0,
        speedBias: meta.speedBias ?? 1.0,
        compIndices: [],
      };
      traces.push(tr);
      return tr;
    };

    // Helper: Sample exact (x, y, tx, ty) at arc-length distance d along a routed 45° polyline
    const sampleTrace = (tr, d, out) => {
      const clamped = THREE.MathUtils.clamp(d, 0, tr.totalLen);
      const cd = tr.cumDist;
      let seg = 0;
      while (seg < cd.length - 2 && cd[seg + 1] < clamped) seg++;
      const segLen = Math.max(0.0001, cd[seg + 1] - cd[seg]);
      const f = (clamped - cd[seg]) / segLen;
      const p0 = tr.pts[seg];
      const p1 = tr.pts[seg + 1];
      out.x = p0[0] + (p1[0] - p0[0]) * f;
      out.y = p0[1] + (p1[1] - p0[1]) * f;
      out.tx = (p1[0] - p0[0]) / segLen;
      out.ty = (p1[1] - p0[1]) / segLen;
      return out;
    };

    // 2. Route Radial 45° Data Buses Outward From Central CPU + Full-Screen Perimeter Highways!
    const busSpace = 0.36;
    const cpu = ics[0];
    const cpuHalf = cpu.w * 0.5 + 0.30;

    // 2A. 4-lane North Trunk: CPU <-> North Clock / VRM Hub (IC 4)
    for (let l = 0; l < 4; l++) {
      const off = (l - 1.5) * busSpace;
      const tr = addTrace(
        route45(cpu.x + off, cpu.y + cpuHalf, ics[4].x + off * 1.15, ics[4].y - 1.20, false, 0.44 + l * 0.05),
        { startIc: 0, endIc: 4, busLane: l, speedBias: 1.08 + (l % 2) * 0.16 }
      );
      if (tr) {
        vias.push({ x: tr.pts[0][0], y: tr.pts[0][1] });
        vias.push({ x: tr.pts[tr.pts.length - 1][0], y: tr.pts[tr.pts.length - 1][1] });
      }
    }

    // 2B. 4-lane South Trunk: CPU <-> South PCIe Expansion Hub (IC 8)
    for (let l = 0; l < 4; l++) {
      const off = (l - 1.5) * busSpace;
      const tr = addTrace(
        route45(cpu.x + off, cpu.y - cpuHalf, ics[8].x + off * 1.35, ics[8].y + 1.20, false, 0.42 + l * 0.06),
        { startIc: 0, endIc: 8, busLane: l, speedBias: 1.04 + (l % 2) * 0.18 }
      );
      if (tr) {
        vias.push({ x: tr.pts[0][0], y: tr.pts[0][1] });
        vias.push({ x: tr.pts[tr.pts.length - 1][0], y: tr.pts[tr.pts.length - 1][1] });
      }
    }

    // 2C. 5-lane West Graphics Bus: CPU <-> West Co-Processor (IC 6)
    for (let l = 0; l < 5; l++) {
      const off = (l - 2.0) * busSpace;
      const tr = addTrace(
        route45(cpu.x - cpuHalf, cpu.y + off, ics[6].x + 2.05, ics[6].y + off * 0.92, true, 0.38 + l * 0.06),
        { startIc: 0, endIc: 6, busLane: l, speedBias: 1.12 + (l % 2) * 0.14 }
      );
      if (tr) {
        vias.push({ x: tr.pts[0][0], y: tr.pts[0][1] });
        vias.push({ x: tr.pts[tr.pts.length - 1][0], y: tr.pts[tr.pts.length - 1][1] });
      }
    }

    // 2D. 5-lane East Memory Bus: CPU <-> East RAM Bank A (IC 1) <-> RAM Bank B (IC 2)
    for (let l = 0; l < 5; l++) {
      const off = (l - 2.0) * (busSpace * 1.15);
      const trA = addTrace(
        route45(cpu.x + cpuHalf, cpu.y + off * 0.85, ics[1].x - 1.02, ics[1].y + off * 1.15, true, 0.40 + l * 0.06),
        { startIc: 0, endIc: 1, busLane: l, speedBias: 1.16 + (l % 2) * 0.15 }
      );
      if (trA) vias.push({ x: trA.pts[0][0], y: trA.pts[0][1] });
      addTrace(
        route45(ics[1].x + 1.02, ics[1].y + off * 1.18, ics[2].x - 1.02, ics[2].y + off * 1.18, true, 0.5),
        { startIc: 1, endIc: 2, busLane: l, speedBias: 1.24 }
      );
    }

    // 2E. Four 3-lane Diagonal Express Buses radiating from CPU corners to NW, NE, SW, SE satellite hubs!
    for (let l = 0; l < 3; l++) {
      const off = (l - 1.0) * busSpace;
      // CPU -> NW VRM Hub (IC 3)
      addTrace(
        route45(cpu.x - 1.45 + off, cpu.y + cpuHalf, ics[3].x + 1.85, ics[3].y + off, false, 0.38 + l * 0.08),
        { startIc: 0, endIc: 3, busLane: l, speedBias: 1.05 }
      );
      // CPU -> NE PCH Hub (IC 5)
      addTrace(
        route45(cpu.x + 1.45 + off, cpu.y + cpuHalf, ics[5].x - 1.65, ics[5].y + off, false, 0.42 + l * 0.08),
        { startIc: 0, endIc: 5, busLane: l, speedBias: 1.08 }
      );
      // CPU -> SW Audio Hub (IC 7)
      addTrace(
        route45(cpu.x - 1.45 + off, cpu.y - cpuHalf, ics[7].x + 1.75, ics[7].y + off, false, 0.40 + l * 0.08),
        { startIc: 0, endIc: 7, busLane: l, speedBias: 1.02 }
      );
      // CPU -> SE Storage Hub (IC 9)
      addTrace(
        route45(cpu.x + 1.45 + off, cpu.y - cpuHalf, ics[9].x - 1.85, ics[9].y + off, false, 0.44 + l * 0.07),
        { startIc: 0, endIc: 9, busLane: l, speedBias: 1.10 }
      );
    }

    // 2F. Full-Screen Outer Perimeter Ring Highways tying all satellite chips together around the theater!
    for (let l = 0; l < 3; l++) {
      const off = (l - 1.0) * busSpace;
      // Top Highway: NW (3) <-> North (4) <-> NE (5)
      addTrace(route45(ics[3].x + 1.85, ics[3].y + 0.45 + off, ics[4].x - 2.18, ics[4].y + off * 0.85, true, 0.46), { startIc: 3, endIc: 4, busLane: l, speedBias: 0.96 + l * 0.10 });
      addTrace(route45(ics[4].x + 2.18, ics[4].y + off * 0.85, ics[5].x - 1.65, ics[5].y + 0.35 + off, true, 0.48), { startIc: 4, endIc: 5, busLane: l, speedBias: 0.98 + l * 0.10 });
      // Bottom Highway: SW (7) <-> South PCIe (8) <-> SE (9)
      addTrace(route45(ics[7].x + 1.75, ics[7].y - 0.35 + off, ics[8].x - 2.98, ics[8].y + off * 0.85, true, 0.46), { startIc: 7, endIc: 8, busLane: l, speedBias: 0.95 + l * 0.11 });
      addTrace(route45(ics[8].x + 2.98, ics[8].y + off * 0.85, ics[9].x - 1.85, ics[9].y - 0.35 + off, true, 0.48), { startIc: 8, endIc: 9, busLane: l, speedBias: 0.99 + l * 0.11 });
      // West Vertical Spine: NW (3) <-> West GPU (6) <-> SW (7)
      addTrace(route45(ics[3].x + off, ics[3].y - 1.58, ics[6].x + off, ics[6].y + 2.02, false, 0.46), { startIc: 3, endIc: 6, busLane: l, speedBias: 0.94 + l * 0.10 });
      addTrace(route45(ics[6].x + off, ics[6].y - 2.02, ics[7].x + off, ics[7].y + 1.54, false, 0.46), { startIc: 6, endIc: 7, busLane: l, speedBias: 0.94 + l * 0.10 });
      // East Vertical Spine: NE (5) <-> RAM B (2) <-> SE (9)
      addTrace(route45(ics[5].x + off * 0.9, ics[5].y - 1.48, ics[2].x + off * 0.65, ics[2].y + 3.48, false, 0.45), { startIc: 5, endIc: 2, busLane: l, speedBias: 1.00 + l * 0.10 });
      addTrace(route45(ics[2].x + off * 0.65, ics[2].y - 3.48, ics[9].x + off * 0.9, ics[9].y + 1.58, false, 0.45), { startIc: 2, endIc: 9, busLane: l, speedBias: 1.00 + l * 0.10 });
    }

    // 2G. 26 Edge-Bound Peripheral Feeders fanning cleanly toward all 4 widescreen margins (including beneath HUD)
    const feeders = [
      // Far-Left Margin Feeders (from NW, West GPU, SW)
      [ics[3].x - 1.82, ics[3].y + 0.55, -23.0,  9.8, true,  0.44, 3],
      [ics[3].x - 1.82, ics[3].y - 0.10, -23.4,  7.7, true,  0.50, 3],
      [ics[3].x - 1.82, ics[3].y - 0.65, -22.2,  4.8, true,  0.48, 3],
      [ics[6].x - 2.02, ics[6].y + 0.75, -23.2,  2.2, true,  0.46, 6],
      [ics[6].x - 2.02, ics[6].y + 0.00, -23.6, -0.4, true,  0.50, 6],
      [ics[6].x - 2.02, ics[6].y - 0.75, -23.0, -3.2, true,  0.46, 6],
      [ics[7].x - 1.78, ics[7].y + 0.55, -22.4, -6.2, true,  0.48, 7],
      [ics[7].x - 1.78, ics[7].y - 0.05, -23.4, -8.4, true,  0.50, 7],
      [ics[7].x - 1.78, ics[7].y - 0.65, -22.0,-10.8, true,  0.44, 7],
      // Far-Right Margin Feeders (from NE, RAM B, SE — reaching gracefully under HUD too)
      [ics[5].x + 1.68, ics[5].y + 0.55,  22.8, 10.4, true,  0.46, 5],
      [ics[5].x + 1.68, ics[5].y - 0.15,  23.4,  8.2, true,  0.50, 5],
      [ics[2].x + 1.02, ics[2].y + 1.80,  22.8,  5.0, true,  0.44, 2],
      [ics[2].x + 1.02, ics[2].y + 0.55,  23.4,  2.2, true,  0.50, 2],
      [ics[2].x + 1.02, ics[2].y - 0.75,  23.4, -0.8, true,  0.50, 2],
      [ics[2].x + 1.02, ics[2].y - 2.00,  22.6, -3.8, true,  0.44, 2],
      [ics[9].x + 1.88, ics[9].y + 0.55,  23.0, -5.8, true,  0.48, 9],
      [ics[9].x + 1.88, ics[9].y - 0.10,  23.4, -8.0, true,  0.50, 9],
      [ics[9].x + 1.88, ics[9].y - 0.65,  22.2,-10.6, true,  0.44, 9],
      // Top & Bottom Crown Feeders
      [ics[3].x - 0.35, ics[3].y + 1.58, -14.8, 12.6, false, 0.48, 3],
      [ics[4].x - 0.85, ics[4].y + 1.18,  -4.6, 12.8, false, 0.48, 4],
      [ics[4].x + 0.85, ics[4].y + 1.18,   4.6, 12.8, false, 0.48, 4],
      [ics[5].x + 0.35, ics[5].y + 1.48,  14.8, 12.6, false, 0.46, 5],
      [ics[7].x - 0.35, ics[7].y - 1.54, -14.6,-12.6, false, 0.48, 7],
      [ics[8].x - 1.25, ics[8].y - 1.18,  -5.4,-12.8, false, 0.48, 8],
      [ics[8].x + 1.25, ics[8].y - 1.18,   5.4,-12.8, false, 0.48, 8],
      [ics[9].x + 0.35, ics[9].y - 1.58,  15.0,-12.6, false, 0.46, 9],
    ];
    for (let f = 0; f < feeders.length; f++) {
      const fd = feeders[f];
      const tr = addTrace(route45(fd[0], fd[1], fd[2], fd[3], fd[4], fd[5]), {
        startIc: fd[6],
        endIc: -1,
        busLane: f % 3,
        speedBias: 0.90 + (f % 4) * 0.11,
      });
      if (tr) vias.push({ x: tr.pts[0][0], y: tr.pts[0][1] });
    }

    // 3. Recessed Inner-Copper Under-Layer Traces spanning full widescreen board (z = -0.55)
    const underPairs = [
      [-20.5, 10.6,  -3.0, 10.6],
      [  3.0, 10.6,  20.5, 10.6],
      [-20.2,-10.6,  -3.2,-10.6],
      [  3.2,-10.6,  20.2,-10.6],
      [-17.8,  9.2, -17.8, -9.2],
      [ 17.6,  9.2,  17.6, -9.2],
      [ -6.4, 11.0,  -6.4,-11.0],
      [  6.2, 11.0,   6.2,-11.0],
      [-19.2,  4.4,  -4.8,  4.4],
      [  4.8,  4.6,  19.2,  4.6],
      [-19.2, -4.6,  -4.8, -4.6],
      [  4.8, -4.6,  19.2, -4.6],
      [-20.8,  0.2, -15.4, -4.2],
      [ 15.4,  4.2,  20.8, -0.2],
    ];
    for (let u = 0; u < underPairs.length; u++) {
      const up = underPairs[u];
      underTraces.push(route45(up[0], up[1], up[2], up[3], u % 2 === 0, 0.45));
    }

    // 4. Seat Inline Resistors, Capacitors, Diodes & Mid-Route Vias Directly ON Straight Trace Segments!
    // Each component records its exact traceIdx & distAlongTrace so passing electrical packets illuminate it live!
    const tmpS = { x: 0, y: 0, tx: 1, ty: 0 };
    const compKinds = ['resistor', 'capacitor', 'diode', 'resistor', 'via', 'capacitor', 'diode'];
    let kindCursor = 0;
    for (let ti = 0; ti < traces.length; ti++) {
      const tr = traces[ti];
      if (tr.totalLen < 3.6) continue;
      const slots = tr.totalLen > 9.5 ? [0.30, 0.66] : [0.48];
      for (let s = 0; s < slots.length; s++) {
        const d = tr.totalLen * slots[s];
        sampleTrace(tr, d, tmpS);
        // Only place components on clean horizontal or vertical segments (not mid-45° bends) and clear of extreme edge
        const isOrtho = Math.abs(tmpS.tx) > 0.95 || Math.abs(tmpS.ty) > 0.95;
        if (!isOrtho || edgeFade(tmpS.x, tmpS.y) < 0.35) continue;
        // Ensure zero crowding between adjacent parallel-bus components
        let tooClose = false;
        for (let c = 0; c < components.length; c++) {
          if (Math.hypot(components[c].x - tmpS.x, components[c].y - tmpS.y) < 1.35) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        // Also keep clear of IC footprints
        for (let icIdx = 0; icIdx < ics.length; icIdx++) {
          const ic = ics[icIdx];
          if (Math.abs(tmpS.x - ic.x) < ic.w * 0.72 && Math.abs(tmpS.y - ic.y) < ic.h * 0.72) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const kind = compKinds[kindCursor % compKinds.length];
        kindCursor++;
        const compIdx = components.length;
        const comp = {
          kind,
          x: tmpS.x,
          y: tmpS.y,
          angle: Math.atan2(tmpS.ty, tmpS.tx),
          traceIdx: ti,
          dist: d,
          energy: 0.0,
          decayRate: kind === 'capacitor' ? 1.55 : kind === 'diode' ? 3.4 : kind === 'resistor' ? 2.1 : 2.8,
          glowSize: kind === 'capacitor' ? 1.25 : kind === 'diode' ? 0.95 : kind === 'resistor' ? 1.08 : 0.78,
          isSparkSite: kind === 'capacitor' || kind === 'via' || kind === 'diode',
        };
        components.push(comp);
        tr.compIndices.push(compIdx);
      }
    }

    // 5. Build Whispered Etched Copper Trace & Silkscreen Component Line Geometry (2 Lightweight Draw Calls)
    const topPos = [];
    const topCol = [];
    const pushSeg = (arrP, arrC, x0, y0, z0, x1, y1, z1, r, g, b, fadeBoost = 1.0) => {
      const f0 = edgeFade(x0, y0) * fadeBoost;
      const f1 = edgeFade(x1, y1) * fadeBoost;
      if (f0 < 0.01 && f1 < 0.01) return;
      arrP.push(x0, y0, z0, x1, y1, z1);
      arrC.push(r * f0, g * f0, b * f0, r * f1, g * f1, b * f1);
    };

    // Helper: push a small circle/ring of segments (for vias & cylindrical capacitors)
    const pushRing = (arrP, arrC, cx, cy, z, radius, segs, r, g, b, boost = 1.0) => {
      for (let k = 0; k < segs; k++) {
        const a0 = (k / segs) * Math.PI * 2;
        const a1 = ((k + 1) / segs) * Math.PI * 2;
        pushSeg(
          arrP, arrC,
          cx + Math.cos(a0) * radius, cy + Math.sin(a0) * radius, z,
          cx + Math.cos(a1) * radius, cy + Math.sin(a1) * radius, z,
          r, g, b, boost
        );
      }
    };

    // Helper: rotated local segment onto component pose
    const pushCompSeg = (comp, lx0, ly0, lx1, ly1, r, g, b, boost = 1.25) => {
      const ca = Math.cos(comp.angle);
      const sa = Math.sin(comp.angle);
      pushSeg(
        topPos, topCol,
        comp.x + lx0 * ca - ly0 * sa, comp.y + lx0 * sa + ly0 * ca, 0.02,
        comp.x + lx1 * ca - ly1 * sa, comp.y + lx1 * sa + ly1 * ca, 0.02,
        r, g, b, boost
      );
    };

    // 5A. Top-layer etched copper traces (whispered warm copper-gold base)
    for (let ti = 0; ti < traces.length; ti++) {
      const pts = traces[ti].pts;
      for (let k = 1; k < pts.length; k++) {
        pushSeg(topPos, topCol, pts[k - 1][0], pts[k - 1][1], 0, pts[k][0], pts[k][1], 0, 0.86, 0.72, 0.56, 0.92);
      }
      // Subtle elbow corner vias at bend points
      for (let k = 1; k < pts.length - 1; k++) {
        pushRing(topPos, topCol, pts[k][0], pts[k][1], 0.01, 0.095, 10, 0.96, 0.82, 0.58, 1.15);
      }
    }

    // 5B. Gold via pad rings at bus junctions
    for (let v = 0; v < vias.length; v++) {
      pushRing(topPos, topCol, vias[v].x, vias[v].y, 0.01, 0.11, 10, 1.0, 0.84, 0.56, 1.25);
    }

    // 5C. Airy Silkscreen Motherboard Chips (Hero Central CPU, Vertical RAM Banks, PCIe Slot & Satellite ICs)
    for (let i = 0; i < ics.length; i++) {
      const ic = ics[i];
      const hw = ic.w * 0.5;
      const hh = ic.h * 0.5;
      const bevel = ic.kind === 'cpu' ? 0.42 : 0.24;
      // Outer package chamfered frame (pin-1 chamfer on top-left corner)
      const frame = [
        [ic.x - hw + bevel, ic.y + hh], [ic.x + hw, ic.y + hh],
        [ic.x + hw, ic.y - hh], [ic.x - hw, ic.y - hh], [ic.x - hw, ic.y + hh - bevel],
      ];
      const frameBoost = ic.kind === 'cpu' ? 1.58 : 1.35;
      for (let k = 0; k < frame.length; k++) {
        const p0 = frame[k];
        const p1 = frame[(k + 1) % frame.length];
        pushSeg(topPos, topCol, p0[0], p0[1], 0.02, p1[0], p1[1], 0.02, 0.96, 0.87, 0.72, frameBoost);
      }

      if (ic.kind === 'cpu') {
        // Hero Central CPU: inner heat-spreader bezel + 2x2 multi-core silicon die quadrants + corner bond wires
        const hsW = hw * 0.78;
        const hsH = hh * 0.78;
        pushSeg(topPos, topCol, ic.x - hsW, ic.y + hsH, 0.02, ic.x + hsW, ic.y + hsH, 0.02, 0.98, 0.86, 0.62, 1.32);
        pushSeg(topPos, topCol, ic.x + hsW, ic.y + hsH, 0.02, ic.x + hsW, ic.y - hsH, 0.02, 0.98, 0.86, 0.62, 1.32);
        pushSeg(topPos, topCol, ic.x + hsW, ic.y - hsH, 0.02, ic.x - hsW, ic.y - hsH, 0.02, 0.98, 0.86, 0.62, 1.32);
        pushSeg(topPos, topCol, ic.x - hsW, ic.y - hsH, 0.02, ic.x - hsW, ic.y + hsH, 0.02, 0.98, 0.86, 0.62, 1.32);

        // 2x2 Core Silicon Dies inside CPU
        const dieS = hw * 0.25;
        const dieOff = hw * 0.34;
        const coreOffsets = [[-dieOff, dieOff], [dieOff, dieOff], [-dieOff, -dieOff], [dieOff, -dieOff]];
        for (let q = 0; q < coreOffsets.length; q++) {
          const cx = ic.x + coreOffsets[q][0];
          const cy = ic.y + coreOffsets[q][1];
          pushSeg(topPos, topCol, cx - dieS, cy + dieS, 0.02, cx + dieS, cy + dieS, 0.02, 0.76, 0.92, 1.0, 1.28);
          pushSeg(topPos, topCol, cx + dieS, cy + dieS, 0.02, cx + dieS, cy - dieS, 0.02, 0.76, 0.92, 1.0, 1.28);
          pushSeg(topPos, topCol, cx + dieS, cy - dieS, 0.02, cx - dieS, cy - dieS, 0.02, 0.76, 0.92, 1.0, 1.28);
          pushSeg(topPos, topCol, cx - dieS, cy - dieS, 0.02, cx - dieS, cy + dieS, 0.02, 0.76, 0.92, 1.0, 1.28);
        }
        // Central core ring & corner diagonal bond leads
        pushRing(topPos, topCol, ic.x, ic.y, 0.02, 0.34, 16, 1.0, 0.92, 0.68, 1.40);
        pushSeg(topPos, topCol, ic.x - hsW, ic.y + hsH, 0.02, ic.x - hw + bevel, ic.y + hh, 0.02, 1.0, 0.84, 0.56, 1.20);
        pushSeg(topPos, topCol, ic.x + hsW, ic.y + hsH, 0.02, ic.x + hw, ic.y + hh, 0.02, 1.0, 0.84, 0.56, 1.20);
        pushSeg(topPos, topCol, ic.x + hsW, ic.y - hsH, 0.02, ic.x + hw, ic.y - hh, 0.02, 1.0, 0.84, 0.56, 1.20);
        pushSeg(topPos, topCol, ic.x - hsW, ic.y - hsH, 0.02, ic.x - hw, ic.y - hh, 0.02, 1.0, 0.84, 0.56, 1.20);
        // Pin-1 golden index triangle
        pushSeg(topPos, topCol, ic.x - hw + 0.20, ic.y + hh - 0.55, 0.02, ic.x - hw + 0.55, ic.y + hh - 0.20, 0.02, 1.0, 0.88, 0.54, 1.55);
      } else if (ic.kind === 'ram') {
        // Tall Vertical DIMM RAM Bank: 4 stacked DRAM module dies + retention latches top/bottom
        for (let m = 0; m < 4; m++) {
          const my = ic.y + (m - 1.5) * (ic.h * 0.215);
          const mw = hw * 0.64;
          const mh = ic.h * 0.082;
          pushSeg(topPos, topCol, ic.x - mw, my + mh, 0.02, ic.x + mw, my + mh, 0.02, 0.78, 0.90, 1.0, 1.15);
          pushSeg(topPos, topCol, ic.x + mw, my + mh, 0.02, ic.x + mw, my - mh, 0.02, 0.78, 0.90, 1.0, 1.15);
          pushSeg(topPos, topCol, ic.x + mw, my - mh, 0.02, ic.x - mw, my - mh, 0.02, 0.78, 0.90, 1.0, 1.15);
          pushSeg(topPos, topCol, ic.x - mw, my - mh, 0.02, ic.x - mw, my + mh, 0.02, 0.78, 0.90, 1.0, 1.15);
        }
        // Top & bottom DIMM clip notches
        pushSeg(topPos, topCol, ic.x - hw * 0.75, ic.y + hh + 0.24, 0.02, ic.x + hw * 0.75, ic.y + hh + 0.24, 0.02, 1.0, 0.84, 0.56, 1.30);
        pushSeg(topPos, topCol, ic.x - hw * 0.75, ic.y - hh - 0.24, 0.02, ic.x + hw * 0.75, ic.y - hh - 0.24, 0.02, 1.0, 0.84, 0.56, 1.30);
      } else if (ic.kind === 'slot') {
        // Horizontal PCIe Expansion Slot / Bridge with keyed divider & dual gold rails
        const rw = hw * 0.84;
        const rh = hh * 0.36;
        pushSeg(topPos, topCol, ic.x - rw, ic.y + rh, 0.02, ic.x + rw, ic.y + rh, 0.02, 0.78, 0.90, 1.0, 1.18);
        pushSeg(topPos, topCol, ic.x - rw, ic.y - rh, 0.02, ic.x + rw, ic.y - rh, 0.02, 0.78, 0.90, 1.0, 1.18);
        pushSeg(topPos, topCol, ic.x - rw * 0.35, ic.y - rh, 0.02, ic.x - rw * 0.35, ic.y + rh, 0.02, 1.0, 0.84, 0.56, 1.35);
      } else {
        // Standard QFP Satellite IC: Inner silicon die outline + Pin-1 silkscreen index dot
        const iw = hw * 0.54;
        const ih = hh * 0.54;
        pushSeg(topPos, topCol, ic.x - iw, ic.y + ih, 0.02, ic.x + iw, ic.y + ih, 0.02, 0.78, 0.88, 0.98, 1.05);
        pushSeg(topPos, topCol, ic.x + iw, ic.y + ih, 0.02, ic.x + iw, ic.y - ih, 0.02, 0.78, 0.88, 0.98, 1.05);
        pushSeg(topPos, topCol, ic.x + iw, ic.y - ih, 0.02, ic.x - iw, ic.y - ih, 0.02, 0.78, 0.88, 0.98, 1.05);
        pushSeg(topPos, topCol, ic.x - iw, ic.y - ih, 0.02, ic.x - iw, ic.y + ih, 0.02, 0.78, 0.88, 0.98, 1.05);
        pushRing(topPos, topCol, ic.x - hw + 0.34, ic.y + hh - 0.34, 0.02, 0.085, 8, 1.0, 0.86, 0.60, 1.35);
      }

      // Fine metallic gull-wing pins along sides
      const n = ic.pinsPerSide;
      const pinLen = ic.kind === 'cpu' ? 0.32 : 0.28;
      for (let p = 0; p < n; p++) {
        const t = n > 1 ? (p / (n - 1) - 0.5) * 2.0 : 0.0;
        const px = ic.x + t * (hw - 0.34);
        const py = ic.y + t * (hh - 0.34);
        if (ic.kind !== 'ram') {
          pushSeg(topPos, topCol, px, ic.y + hh, 0.02, px, ic.y + hh + pinLen, 0.02, 1.0, 0.84, 0.56, 1.25);
          pushSeg(topPos, topCol, px, ic.y - hh, 0.02, px, ic.y - hh - pinLen, 0.02, 1.0, 0.84, 0.56, 1.25);
        }
        if (ic.kind !== 'slot') {
          pushSeg(topPos, topCol, ic.x + hw, py, 0.02, ic.x + hw + pinLen, py, 0.02, 1.0, 0.84, 0.56, 1.25);
          pushSeg(topPos, topCol, ic.x - hw, py, 0.02, ic.x - hw - pinLen, py, 0.02, 1.0, 0.84, 0.56, 1.25);
        }
      }
    }

    // 5D. Airy Silkscreen Discrete Components (Resistors, Capacitors, Diodes, Vias)
    for (let c = 0; c < components.length; c++) {
      const cp = components[c];
      if (cp.kind === 'resistor') {
        // Axial resistor pill body + 3 color-band ticks + metallic solder end caps
        const rw = 0.42;
        const rh = 0.16;
        pushCompSeg(cp, -rw,  rh,  rw,  rh, 0.96, 0.84, 0.66, 1.35);
        pushCompSeg(cp,  rw,  rh,  rw, -rh, 0.96, 0.84, 0.66, 1.35);
        pushCompSeg(cp,  rw, -rh, -rw, -rh, 0.96, 0.84, 0.66, 1.35);
        pushCompSeg(cp, -rw, -rh, -rw,  rh, 0.96, 0.84, 0.66, 1.35);
        // 3 internal resistor color-code stripes
        pushCompSeg(cp, -0.20, -rh * 0.88, -0.20, rh * 0.88, 1.0, 0.68, 0.44, 1.30);
        pushCompSeg(cp, -0.02, -rh * 0.88, -0.02, rh * 0.88, 0.62, 0.90, 1.0, 1.25);
        pushCompSeg(cp,  0.18, -rh * 0.88,  0.18, rh * 0.88, 1.0, 0.84, 0.46, 1.30);
        // End-cap solder pads
        pushRing(topPos, topCol, cp.x - Math.cos(cp.angle) * (rw + 0.10), cp.y - Math.sin(cp.angle) * (rw + 0.10), 0.02, 0.075, 8, 1.0, 0.84, 0.58, 1.2);
        pushRing(topPos, topCol, cp.x + Math.cos(cp.angle) * (rw + 0.10), cp.y + Math.sin(cp.angle) * (rw + 0.10), 0.02, 0.075, 8, 1.0, 0.84, 0.58, 1.2);
      } else if (cp.kind === 'capacitor') {
        // Cylindrical electrolytic capacitor outline + concentric dielectric ring + polarity '+' mark
        pushRing(topPos, topCol, cp.x, cp.y, 0.02, 0.30, 16, 0.82, 0.94, 1.0, 1.38);
        pushRing(topPos, topCol, cp.x, cp.y, 0.02, 0.17, 12, 0.98, 0.84, 0.60, 1.15);
        // Twin internal parallel-plate symbol
        pushCompSeg(cp, -0.07, -0.14, -0.07, 0.14, 1.0, 0.92, 0.78, 1.30);
        pushCompSeg(cp,  0.07, -0.14,  0.07, 0.14, 1.0, 0.92, 0.78, 1.30);
        // Tiny '+' polarity tick
        pushCompSeg(cp, -0.36, 0.18, -0.24, 0.18, 1.0, 0.86, 0.62, 1.25);
        pushCompSeg(cp, -0.30, 0.12, -0.30, 0.24, 1.0, 0.86, 0.62, 1.25);
      } else if (cp.kind === 'diode') {
        // Directional diode schematic triangle + crisp cathode bar
        pushCompSeg(cp, -0.22, -0.18, -0.22,  0.18, 0.98, 0.86, 0.72, 1.38);
        pushCompSeg(cp, -0.22,  0.18,  0.18,  0.00, 0.98, 0.86, 0.72, 1.38);
        pushCompSeg(cp,  0.18,  0.00, -0.22, -0.18, 0.98, 0.86, 0.72, 1.38);
        pushCompSeg(cp,  0.20, -0.20,  0.20,  0.20, 1.0,  0.80, 0.54, 1.48);
      } else {
        // Double-ringed gold junction via pad
        pushRing(topPos, topCol, cp.x, cp.y, 0.02, 0.17, 12, 1.0, 0.84, 0.56, 1.35);
        pushRing(topPos, topCol, cp.x, cp.y, 0.02, 0.08, 8,  0.86, 0.92, 1.0, 1.15);
      }
    }

    const topGeo = new THREE.BufferGeometry();
    topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
    topGeo.setAttribute('color', new THREE.Float32BufferAttribute(topCol, 3));
    this.circuitryTraceMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.circuitryTopLines = new THREE.LineSegments(topGeo, this.circuitryTraceMat);
    this.circuitryGroup.add(this.circuitryTopLines);

    // Recessed inner-copper layer at z = -0.55 (subtle parallax depth)
    const underPos = [];
    const underCol = [];
    for (let u = 0; u < underTraces.length; u++) {
      const pts = underTraces[u];
      for (let k = 1; k < pts.length; k++) {
        pushSeg(underPos, underCol, pts[k - 1][0], pts[k - 1][1], -0.55, pts[k][0], pts[k][1], -0.55, 0.62, 0.78, 0.88, 0.72);
      }
    }
    const underGeo = new THREE.BufferGeometry();
    underGeo.setAttribute('position', new THREE.Float32BufferAttribute(underPos, 3));
    underGeo.setAttribute('color', new THREE.Float32BufferAttribute(underCol, 3));
    this.circuitryUnderMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.circuitryUnderLines = new THREE.LineSegments(underGeo, this.circuitryUnderMat);
    this.circuitryGroup.add(this.circuitryUnderLines);

    // 6. Dynamic Polyline-Hugging Electrical Traffic Pulses (64 luminous tapered comet streaks across full board)
    // Pre-allocated dynamic quad-strip triangle buffer so every pulse bends cleanly around 45° corners!
    const packetCount = 64;
    const segsPerPacket = 13; // 14 spine samples -> 13 thin tapered ribbon quads -> 78 vertices per packet
    const vertsPerPacket = segsPerPacket * 6;
    const totalPacketVerts = packetCount * vertsPerPacket;
    const pktPos = new Float32Array(totalPacketVerts * 3);
    const pktCol = new Float32Array(totalPacketVerts * 3);
    const pktGeo = new THREE.BufferGeometry();
    pktGeo.setAttribute('position', new THREE.BufferAttribute(pktPos, 3));
    pktGeo.setAttribute('color', new THREE.BufferAttribute(pktCol, 3));
    this.circuitryPacketMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.circuitryPacketMesh = new THREE.Mesh(pktGeo, this.circuitryPacketMat);
    this.circuitryPacketMesh.frustumCulled = false;
    this.circuitryGroup.add(this.circuitryPacketMesh);

    const packets = [];
    for (let i = 0; i < packetCount; i++) {
      const ti = i % traces.length;
      const tr = traces[ti];
      // Opposing traffic directions on alternating multi-lane highways (true night map-traffic feel!)
      const dir = (tr.busLane + i) % 2 === 0 ? 1 : -1;
      packets.push({
        traceIdx: ti,
        dir,
        dist: rand() * tr.totalLen,
        speed: (1.55 + rand() * 2.15) * tr.speedBias,
        tailLen: 1.55 + rand() * 1.95,
        tone: i % 3, // 0 = key-gold, 1 = rim-cyan, 2 = accent-warm
        bright: 0.72 + rand() * 0.28,
      });
    }

    // 7. Instanced Soft Radial Glow Halos for Reactive Components, IC Hubs, Packet Heads & Spark Flashes
    const maxGlows = ics.length + components.length + packetCount + 6;
    const glowQuadGeo = new THREE.PlaneGeometry(1.0, 1.0);
    this.circuitryGlowMat = new THREE.MeshBasicMaterial({
      map: circGlowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.circuitryGlowMesh = new THREE.InstancedMesh(glowQuadGeo, this.circuitryGlowMat, maxGlows);
    this.circuitryGlowMesh.frustumCulled = false;
    const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);
    const whiteCol = new THREE.Color(1, 1, 1);
    for (let i = 0; i < maxGlows; i++) {
      this.circuitryGlowMesh.setMatrixAt(i, zeroMat);
      this.circuitryGlowMesh.setColorAt(i, whiteCol);
    }
    this.circuitryGlowMesh.instanceMatrix.needsUpdate = true;
    this.circuitryGlowMesh.instanceColor.needsUpdate = true;
    this.circuitryGroup.add(this.circuitryGlowMesh);

    // 8. Occasional Subtle Micro-Sparks Pool (6 delicate burst slots, 5 jagged electric filaments each)
    const sparkPoolCount = 6;
    const raysPerSpark = 5;
    const segsPerRay = 3; // 3 jagged micro-segments per ray
    const sparkVertCount = sparkPoolCount * raysPerSpark * segsPerRay * 2;
    const sparkPos = new Float32Array(sparkVertCount * 3);
    const sparkCol = new Float32Array(sparkVertCount * 3);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
    sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
    this.circuitrySparkMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.circuitrySparkLines = new THREE.LineSegments(sparkGeo, this.circuitrySparkMat);
    this.circuitrySparkLines.frustumCulled = false;
    this.circuitryGroup.add(this.circuitrySparkLines);

    const sparks = [];
    for (let s = 0; s < sparkPoolCount; s++) {
      sparks.push({
        active: false,
        x: 0,
        y: 0,
        age: 0,
        life: 0.34,
        rays: [],
      });
    }

    // Map each IC hub to all traces connected to it so packets seamlessly route across the board at hubs
    const icTraces = ics.map(() => []);
    for (let ti = 0; ti < traces.length; ti++) {
      const tr = traces[ti];
      if (tr.startIc >= 0) icTraces[tr.startIc].push({ traceIdx: ti, startAtZero: true });
      if (tr.endIc >= 0) icTraces[tr.endIc].push({ traceIdx: ti, startAtZero: false });
    }

    this.circuitryState = {
      ics,
      traces,
      icTraces,
      components,
      packets,
      sparks,
      segsPerPacket,
      pktPos,
      pktCol,
      pktGeo,
      sparkPos,
      sparkCol,
      sparkGeo,
      raysPerSpark,
      segsPerRay,
      sampleTrace,
      edgeFade,
      sparkCooldown: 1.6,
      dummyObj: new THREE.Object3D(),
      tmpColA: new THREE.Color(),
      tmpColB: new THREE.Color(),
      tmpColC: new THREE.Color(),
      tmpWorkCol: new THREE.Color(),
      tmpCopper: new THREE.Color('#e6b87c'),
      tmpSample: { x: 0, y: 0, tx: 1, ty: 0 },
      spinePts: Array.from({ length: segsPerPacket + 1 }, () => ({ x: 0, y: 0, tx: 1, ty: 0 })),
    };

    this.circuitryGroup.visible = false;
    this.scene.add(this.circuitryGroup);
    return this.circuitryGroup;
  },

  update({ dt: safeDt, t, weight: wCircuitry, stageScaleX, smoothAtmos }) {
    if (!this.circuitryState) return;
    const cs = this.circuitryState;
    const vis = wCircuitry;
    // Scale board gracefully to widescreen aspect so traces stay centered & balanced across phones/tablets/TVs
    this.circuitryGroup.scale.set(stageScaleX, 1.0, 1.0);

    // Palette-harmonic metallic copper-gold trace tint + luminous traffic colors
    const colTrace = cs.tmpColA.copy(this._curRim).lerp(cs.tmpCopper, 0.46);
    const colKey   = cs.tmpColB.copy(this._curKey).lerp(this._whiteColor, 0.24);
    const colAcc   = cs.tmpColC.copy(this._curAccent).lerp(this._curRim, 0.35);

    this.circuitryTraceMat.opacity = vis * 0.19;
    this.circuitryTraceMat.color.copy(colTrace);
    this.circuitryUnderMat.opacity = vis * 0.085;
    this.circuitryUnderMat.color.copy(this._curRim);
    this.circuitryPacketMat.opacity = vis * 0.72;
    this.circuitryGlowMat.opacity = vis * 0.66;
    this.circuitrySparkMat.opacity = vis * 0.85;

    // Decay IC hub & inline component reactive energies smoothly
    for (let i = 0; i < cs.ics.length; i++) {
      cs.ics[i].energy = Math.max(0.0, cs.ics[i].energy - safeDt * 1.35);
    }
    for (let c = 0; c < cs.components.length; c++) {
      const cp = cs.components[c];
      cp.energy = Math.max(0.0, cp.energy - safeDt * cp.decayRate);
    }

    // Advance electrical traffic packets along 45° routed traces & update corner-hugging tapered ribbons
    const segs = cs.segsPerPacket;
    const spine = cs.spinePts;
    const pktPos = cs.pktPos;
    const pktCol = cs.pktCol;
    let vIdx = 0;
    let glowIdx = 0;
    const dummy = cs.dummyObj;

    for (let p = 0; p < cs.packets.length; p++) {
      const pk = cs.packets[p];
      let tr = cs.traces[pk.traceIdx];
      const prevDist = pk.dist;
      pk.dist += pk.dir * pk.speed * safeDt;

      // Trigger reactive component glows the exact moment a charge packet crosses them!
      for (let ci = 0; ci < tr.compIndices.length; ci++) {
        const cp = cs.components[tr.compIndices[ci]];
        const crossed = pk.dir > 0
          ? (prevDist <= cp.dist && pk.dist >= cp.dist)
          : (prevDist >= cp.dist && pk.dist <= cp.dist);
        if (crossed) {
          cp.energy = Math.min(1.0, cp.energy + 0.92);
        }
      }

      // Seamless routing at trace endpoints: excite connected IC hub & dispatch down a connected outgoing bus
      if (pk.dist > tr.totalLen + pk.tailLen || pk.dist < -pk.tailLen) {
        const arrivedIc = pk.dir > 0 ? tr.endIc : tr.startIc;
        if (arrivedIc >= 0) {
          cs.ics[arrivedIc].energy = Math.min(1.0, cs.ics[arrivedIc].energy + 0.78);
          const links = cs.icTraces[arrivedIc];
          if (links && links.length > 0) {
            const pick = links[Math.floor(Math.random() * links.length)];
            pk.traceIdx = pick.traceIdx;
            tr = cs.traces[pk.traceIdx];
            pk.dir = pick.startAtZero ? 1 : -1;
            pk.dist = pick.startAtZero ? 0 : tr.totalLen;
          } else {
            pk.dir = -pk.dir;
            pk.dist = pk.dir > 0 ? 0 : tr.totalLen;
          }
        } else {
          // Re-enter cleanly from board margin or another feeder
          const nextIdx = (pk.traceIdx + 7 + Math.floor(Math.random() * 11)) % cs.traces.length;
          pk.traceIdx = nextIdx;
          tr = cs.traces[nextIdx];
          pk.dir = Math.random() < 0.5 ? 1 : -1;
          pk.dist = pk.dir > 0 ? 0 : tr.totalLen;
        }
      }

      // Pick subtle palette-harmonic packet color
      const pCol = pk.tone === 0 ? colKey : pk.tone === 1 ? colTrace : colAcc;
      const pR = pCol.r * pk.bright;
      const pG = pCol.g * pk.bright;
      const pB = pCol.b * pk.bright;

      // Sample 14 spine points backward along the exact 45° polyline for the comet tail
      for (let s = 0; s <= segs; s++) {
        const frac = s / segs; // 0 = bright head, 1 = faded tail
        const sd = pk.dist - pk.dir * frac * pk.tailLen;
        cs.sampleTrace(tr, sd, spine[s]);
      }

      // Write thin camera-facing quad strip along the corner-hugging spine
      for (let s = 0; s < segs; s++) {
        const f0 = s / segs;
        const f1 = (s + 1) / segs;
        const d0 = pk.dist - pk.dir * f0 * pk.tailLen;
        const d1 = pk.dist - pk.dir * f1 * pk.tailLen;
        const inBounds0 = (d0 >= 0 && d0 <= tr.totalLen) ? 1.0 : 0.0;
        const inBounds1 = (d1 >= 0 && d1 <= tr.totalLen) ? 1.0 : 0.0;

        const p0 = spine[s];
        const p1 = spine[s + 1];
        const ef0 = cs.edgeFade(p0.x, p0.y) * inBounds0;
        const ef1 = cs.edgeFade(p1.x, p1.y) * inBounds1;

        const w0 = (0.068 * (1.0 - f0 * 0.72)) * (ef0 > 0.01 ? 1.0 : 0.0);
        const w1 = (0.068 * (1.0 - f1 * 0.72)) * (ef1 > 0.01 ? 1.0 : 0.0);

        const nx0 = -p0.ty * w0;
        const ny0 =  p0.tx * w0;
        const nx1 = -p1.ty * w1;
        const ny1 =  p1.tx * w1;

        const a0 = Math.pow(1.0 - f0, 1.75) * ef0;
        const a1 = Math.pow(1.0 - f1, 1.75) * ef1;
        // Hot pearlescent highlight right at the leading head tip
        const headBoost0 = s === 0 ? 0.35 : 0.0;
        const r0 = Math.min(1.0, (pR + headBoost0) * a0);
        const g0 = Math.min(1.0, (pG + headBoost0) * a0);
        const b0 = Math.min(1.0, (pB + headBoost0) * a0);
        const r1 = pR * a1;
        const g1 = pG * a1;
        const b1 = pB * a1;

        const z = 0.04;
        const base = vIdx * 3;
        // Tri 1
        pktPos[base]      = p0.x - nx0; pktPos[base + 1]  = p0.y - ny0; pktPos[base + 2]  = z;
        pktPos[base + 3]  = p0.x + nx0; pktPos[base + 4]  = p0.y + ny0; pktPos[base + 5]  = z;
        pktPos[base + 6]  = p1.x + nx1; pktPos[base + 7]  = p1.y + ny1; pktPos[base + 8]  = z;
        // Tri 2
        pktPos[base + 9]  = p0.x - nx0; pktPos[base + 10] = p0.y - ny0; pktPos[base + 11] = z;
        pktPos[base + 12] = p1.x + nx1; pktPos[base + 13] = p1.y + ny1; pktPos[base + 14] = z;
        pktPos[base + 15] = p1.x - nx1; pktPos[base + 16] = p1.y - ny1; pktPos[base + 17] = z;

        pktCol[base]      = r0; pktCol[base + 1]  = g0; pktCol[base + 2]  = b0;
        pktCol[base + 3]  = r0; pktCol[base + 4]  = g0; pktCol[base + 5]  = b0;
        pktCol[base + 6]  = r1; pktCol[base + 7]  = g1; pktCol[base + 8]  = b1;
        pktCol[base + 9]  = r0; pktCol[base + 10] = g0; pktCol[base + 11] = b0;
        pktCol[base + 12] = r1; pktCol[base + 13] = g1; pktCol[base + 14] = b1;
        pktCol[base + 15] = r1; pktCol[base + 16] = g1; pktCol[base + 17] = b1;

        vIdx += 6;
      }

      // Tiny bright pinpoint halo at the packet's leading head
      const headIn = pk.dist >= 0 && pk.dist <= tr.totalLen;
      const headEf = headIn ? cs.edgeFade(spine[0].x, spine[0].y) : 0.0;
      const hSize = headEf > 0.04 ? (0.34 + 0.14 * pk.bright) * headEf : 0.0;
      dummy.position.set(spine[0].x, spine[0].y, 0.05);
      dummy.scale.set(hSize, hSize, 1.0);
      dummy.updateMatrix();
      this.circuitryGlowMesh.setMatrixAt(glowIdx, dummy.matrix);
      this.circuitryGlowMesh.setColorAt(glowIdx, pCol);
      glowIdx++;
    }
    cs.pktGeo.attributes.position.needsUpdate = true;
    cs.pktGeo.attributes.color.needsUpdate = true;

    // Reactive IC Hub Blooms (Hero Central CPU breathes steadily + swells on packet surges!)
    for (let i = 0; i < cs.ics.length; i++) {
      const ic = cs.ics[i];
      const isCpu = ic.kind === 'cpu';
      const breath = isCpu
        ? (0.24 + 0.14 * Math.sin(t * 1.15))
        : (0.08 + 0.06 * Math.sin(t * 0.9 + i * 1.7));
      const pulse = ic.energy * (isCpu ? 0.85 : 0.72) + breath;
      const baseSpan = isCpu ? Math.max(ic.w, ic.h) * 0.94 : Math.max(ic.w, ic.h) * 0.68;
      const sz = baseSpan * Math.min(1.15, pulse + 0.28);
      dummy.position.set(ic.x, ic.y, 0.03);
      dummy.scale.set(
        ic.kind === 'ram' ? sz * 0.42 : sz,
        ic.kind === 'slot' ? sz * 0.46 : sz,
        1.0
      );
      dummy.updateMatrix();
      this.circuitryGlowMesh.setMatrixAt(glowIdx, dummy.matrix);
      cs.tmpWorkCol.copy(cs.tmpCopper).lerp(colKey, isCpu ? 0.72 : 0.55).multiplyScalar(pulse * (isCpu ? 0.96 : 0.84));
      this.circuitryGlowMesh.setColorAt(glowIdx, cs.tmpWorkCol);
      glowIdx++;
    }

    // Reactive Discrete Component Glows (Capacitor charge bloom, Diode blink, Resistor warm shimmer)
    for (let c = 0; c < cs.components.length; c++) {
      const cp = cs.components[c];
      const e = cp.energy;
      const sz = e > 0.02 ? cp.glowSize * (0.45 + 0.65 * e) : 0.0;
      dummy.position.set(cp.x, cp.y, 0.05);
      dummy.scale.set(sz, sz, 1.0);
      dummy.updateMatrix();
      this.circuitryGlowMesh.setMatrixAt(glowIdx, dummy.matrix);
      const baseC = cp.kind === 'capacitor' ? colAcc : cp.kind === 'diode' ? colKey : colTrace;
      cs.tmpWorkCol.copy(baseC).multiplyScalar(e * 0.95);
      this.circuitryGlowMesh.setColorAt(glowIdx, cs.tmpWorkCol);
      glowIdx++;
    }

    // Occasional Delicate Micro-Sparks (fires every ~2.0-4.2s at a recently energized via or capacitor)
    cs.sparkCooldown -= safeDt;
    if (cs.sparkCooldown <= 0) {
      cs.sparkCooldown = 2.0 + Math.random() * 2.2;
      // Prefer an energized spark site, else any sparkable component
      let site = null;
      for (let c = 0; c < cs.components.length; c++) {
        const cand = cs.components[c];
        if (cand.isSparkSite && cand.energy > 0.25 && Math.random() < 0.55) {
          site = cand;
          break;
        }
      }
      if (!site && cs.components.length > 0) {
        site = cs.components[Math.floor(Math.random() * cs.components.length)];
      }
      if (site) {
        for (let s = 0; s < cs.sparks.length; s++) {
          const sp = cs.sparks[s];
          if (!sp.active) {
            sp.active = true;
            sp.x = site.x;
            sp.y = site.y;
            sp.age = 0.0;
            sp.life = 0.28 + Math.random() * 0.16;
            sp.rays = [];
            for (let r = 0; r < cs.raysPerSpark; r++) {
              const ang = (r / cs.raysPerSpark) * Math.PI * 2 + (Math.random() - 0.5) * 0.65;
              const len = 0.30 + Math.random() * 0.34;
              const j1 = (Math.random() - 0.5) * 0.18;
              const j2 = (Math.random() - 0.5) * 0.22;
              sp.rays.push({ ang, len, j1, j2 });
            }
            break;
          }
        }
      }
    }

    // Update Micro-Spark jagged hairline filaments & tiny spark-pad flash
    const spPos = cs.sparkPos;
    const spCol = cs.sparkCol;
    let sv = 0;
    for (let s = 0; s < cs.sparks.length; s++) {
      const sp = cs.sparks[s];
      if (sp.active) {
        sp.age += safeDt;
        if (sp.age >= sp.life) {
          sp.active = false;
        }
      }
      const spFade = sp.active ? Math.pow(1.0 - sp.age / sp.life, 1.55) : 0.0;
      const grow = sp.active ? Math.min(1.0, (sp.age / sp.life) * 3.2) : 0.0;
      const flashSz = spFade > 0.02 ? 0.68 * spFade : 0.0;
      dummy.position.set(sp.x, sp.y, 0.07);
      dummy.scale.set(flashSz, flashSz, 1.0);
      dummy.updateMatrix();
      this.circuitryGlowMesh.setMatrixAt(glowIdx, dummy.matrix);
      cs.tmpWorkCol.copy(this._whiteColor).lerp(colKey, 0.35).multiplyScalar(spFade);
      this.circuitryGlowMesh.setColorAt(glowIdx, cs.tmpWorkCol);
      glowIdx++;

      for (let r = 0; r < cs.raysPerSpark; r++) {
        const ray = sp.rays[r];
        for (let seg = 0; seg < cs.segsPerRay; seg++) {
          const b = sv * 3;
          if (!sp.active || !ray) {
            spPos[b] = spPos[b + 1] = spPos[b + 2] = 0;
            spPos[b + 3] = spPos[b + 4] = spPos[b + 5] = 0;
            spCol[b] = spCol[b + 1] = spCol[b + 2] = 0;
            spCol[b + 3] = spCol[b + 4] = spCol[b + 5] = 0;
          } else {
            const t0 = (seg / cs.segsPerRay) * grow;
            const t1 = ((seg + 1) / cs.segsPerRay) * grow;
            const ca = Math.cos(ray.ang);
            const sa = Math.sin(ray.ang);
            const px = -sa;
            const py = ca;
            const off0 = seg === 0 ? 0 : seg === 1 ? ray.j1 : ray.j2;
            const off1 = seg === 0 ? ray.j1 : seg === 1 ? ray.j2 : ray.j2 * 0.5;
            const x0 = sp.x + ca * ray.len * t0 + px * off0;
            const y0 = sp.y + sa * ray.len * t0 + py * off0;
            const x1 = sp.x + ca * ray.len * t1 + px * off1;
            const y1 = sp.y + sa * ray.len * t1 + py * off1;
            const br0 = spFade * (1.0 - (seg / cs.segsPerRay) * 0.45);
            const br1 = spFade * (1.0 - ((seg + 1) / cs.segsPerRay) * 0.65);

            spPos[b]     = x0; spPos[b + 1] = y0; spPos[b + 2] = 0.08;
            spPos[b + 3] = x1; spPos[b + 4] = y1; spPos[b + 5] = 0.08;
            spCol[b]     = br0; spCol[b + 1] = br0 * 0.96; spCol[b + 2] = br0 * 0.86;
            spCol[b + 3] = br1 * colKey.r; spCol[b + 4] = br1 * colKey.g; spCol[b + 5] = br1 * colKey.b;
          }
          sv += 2;
        }
      }
    }
    cs.sparkGeo.attributes.position.needsUpdate = true;
    cs.sparkGeo.attributes.color.needsUpdate = true;
    this.circuitryGlowMesh.instanceMatrix.needsUpdate = true;
    this.circuitryGlowMesh.instanceColor.needsUpdate = true;
  },
};
