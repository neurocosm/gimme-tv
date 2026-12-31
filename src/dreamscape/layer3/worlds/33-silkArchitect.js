import * as THREE from 'three';

export default {
  id: 33,
  rootProp: "silkGroup",

  init() {
    this.silkGroup = new THREE.Group();
    this.silkWebGroup = new THREE.Group();
    this.silkActorsGroup = new THREE.Group(); // Uniform 1:1 camera-space group for zero-shear spiders & round dewdrops
    this.silkGroup.add(this.silkWebGroup, this.silkActorsGroup);
    this._silkAge = 0;

    // Reusable scratch objects (zero GC in render loop)
    this._silkDewMat = new THREE.Matrix4();
    this._silkDewPos = new THREE.Vector3();
    this._silkDewQuat = new THREE.Quaternion();
    this._silkDewScale = new THREE.Vector3();

    // Canonical viewport-exact theater box (mapped 1:1 to exact screen edges every frame!)
    // Top-left pixel corner = (LEFT_X, TOP_Y); Hub (0, 0) tucked super tight into the top-left corner (~5.5% in, ~7.5% down)
    const SCREEN_W = 21.0;
    const SCREEN_H = 13.0;
    const LEFT_X = -1.15;
    const TOP_Y = 0.98;
    // Top-right anchor sits cleanly ON-SCREEN at 78% width (neatly left of the top-right HUD widget, never clipped!)
    const T_ANCH_X = LEFT_X + SCREEN_W * 0.78;  // +15.23
    const T_ANCH_Y = TOP_Y;                     // +0.98
    // Bottom-left anchor stretches all the way down the left edge to 98.5% of full theater height!
    const B_ANCH_X = LEFT_X;                    // -1.15
    const B_ANCH_Y = TOP_Y - SCREEN_H * 0.985;  // -11.825
    // Grand Diagonal Lower-Right Corner Anchor: stretches ALL THE WAY across the theater to (99.5%, 99.5%)!
    const LR_X = LEFT_X + SCREEN_W * 0.995;     // +19.745
    const LR_Y = TOP_Y - SCREEN_H * 0.995;      // -11.955
    // Two organic catenary arcs meeting cleanly at the Lower-Right Corner Anchor:
    //   Arc 1 (Top-Right -> Lower-Right): glides neatly past the HUD and sweeps into the bottom-right corner
    //   Arc 2 (Lower-Right -> Bottom-Left): bows softly along the bottom edge all the way to the left corner
    const UR_CTRL_X = LEFT_X + SCREEN_W * 0.80; // +15.65 (hugs cleanly left/below top-right HUD)
    const UR_CTRL_Y = TOP_Y - SCREEN_H * 0.56;  // -6.30
    const BT_CTRL_X = LEFT_X + SCREEN_W * 0.50; // +9.35  (gentle silk bow along full bottom edge)
    const BT_CTRL_Y = TOP_Y - SCREEN_H * 0.945; // -11.305
    this._silkBounds = { leftX: LEFT_X, topY: TOP_Y, lrX: LR_X, lrY: LR_Y, screenW: SCREEN_W, screenH: SCREEN_H };

    const evalBridge = (s) => {
      if (s <= 0.5) {
        const u = s * 2.0;
        const inv = 1.0 - u;
        return {
          x: inv * inv * T_ANCH_X + 2 * inv * u * UR_CTRL_X + u * u * LR_X,
          y: inv * inv * T_ANCH_Y + 2 * inv * u * UR_CTRL_Y + u * u * LR_Y,
        };
      }
      const u = (s - 0.5) * 2.0;
      const inv = 1.0 - u;
      return {
        x: inv * inv * LR_X + 2 * inv * u * BT_CTRL_X + u * u * B_ANCH_X,
        y: inv * inv * LR_Y + 2 * inv * u * BT_CTRL_Y + u * u * B_ANCH_Y,
      };
    };

    // Split outer bridge into 3 sweeping segments so all 3 spiders build & join the corner-to-corner frame together!
    const bridgeSamples = [];
    const bridgeSteps = 54;
    for (let i = 0; i <= bridgeSteps; i++) {
      bridgeSamples.push(evalBridge(i / bridgeSteps));
    }
    const seg1End = 18; // s = 0.333 (upper-right HUD sweep)
    const seg2End = 36; // s = 0.667 (sweeps right through the Lower-Right Corner anchor at s = 0.5!)
    const bridgeSegTop = bridgeSamples.slice(0, seg1End + 1);
    const bridgeSegMid = bridgeSamples.slice(seg1End, seg2End + 1);
    const bridgeSegBot = bridgeSamples.slice(seg2End).reverse();

    const intersectRayFrame = (dx, dy) => {
      let bestT = 1e9;
      if (dy > 1e-4) {
        const t = TOP_Y / dy;
        const ix = dx * t;
        if (t > 0 && ix >= LEFT_X - 0.08 && ix <= T_ANCH_X + 0.08 && t < bestT) {
          bestT = t;
        }
      }
      if (dx < -1e-4) {
        const t = LEFT_X / dx;
        const iy = dy * t;
        if (t > 0 && iy >= B_ANCH_Y - 0.08 && iy <= TOP_Y + 0.08 && t < bestT) {
          bestT = t;
        }
      }
      for (let i = 0; i < bridgeSamples.length - 1; i++) {
        const ax = bridgeSamples[i].x;
        const ay = bridgeSamples[i].y;
        const sx = bridgeSamples[i + 1].x - ax;
        const sy = bridgeSamples[i + 1].y - ay;
        const denom = dx * sy - dy * sx;
        if (Math.abs(denom) < 1e-6) continue;
        const t = (ax * sy - ay * sx) / denom;
        const u = (ax * dy - ay * dx) / denom;
        if (t > 0 && u >= -0.01 && u <= 1.01 && t < bestT) {
          bestT = t;
        }
      }
      return bestT < 1e8 ? bestT : 12.0;
    };

    // 23 organic radial spokes: 15 long sweeping diagonal theater spokes (including the grand -31°
    // upper-left to lower-right corner spine!) + 8 tight corner anchor spokes locking the hub cleanly
    const rawAnglesDeg = [
      // Grand corner-to-corner full-theater fan (bottom-left -> bottom -> LOWER-RIGHT CORNER -> right -> top-right)
      -95, -87, -79, -71, -63, -55, -47, -39, -31.2, -24, -17, -10, -4, 1, 4.5,
      // Tight top-left corner anchor spokes (complete 360-deg corner orb hub!)
      26, 58, 90, 120, 141, 168, 200, 234,
    ];
    const spokes = rawAnglesDeg.map((deg, idx) => {
      const jitter = Math.sin(idx * 3.91 + 0.7) * 0.012;
      let ang = THREE.MathUtils.degToRad(deg) + jitter;
      while (ang < 0) ang += Math.PI * 2;
      while (ang >= Math.PI * 2) ang -= Math.PI * 2;
      return { ang };
    });
    spokes.sort((a, b) => a.ang - b.ang);
    for (let i = 0; i < spokes.length; i++) {
      const sp = spokes[i];
      sp.idx = i;
      sp.dx = Math.cos(sp.ang);
      sp.dy = Math.sin(sp.ang);
      sp.rMax = intersectRayFrame(sp.dx, sp.dy);
    }
    const numSpokes = spokes.length;

    const makeLinePts = (x0, y0, x1, y1, subs) => {
      const out = [];
      for (let k = 0; k <= subs; k++) {
        const f = k / subs;
        out.push({ x: x0 + (x1 - x0) * f, y: y0 + (y1 - y0) * f });
      }
      return out;
    };

    const makeCatenaryPts = (x0, y0, x1, y1, sagFrac, subs) => {
      const out = [];
      const mx = (x0 + x1) * 0.5;
      const my = (y0 + y1) * 0.5;
      const mLen = Math.hypot(mx, my) || 1.0;
      const chord = Math.hypot(x1 - x0, y1 - y0);
      const cx = mx - (mx / mLen) * chord * sagFrac;
      const cy = my - (my / mLen) * chord * sagFrac - chord * sagFrac * 0.24;
      for (let k = 0; k <= subs; k++) {
        const f = k / subs;
        const inv = 1.0 - f;
        out.push({
          x: inv * inv * x0 + 2 * inv * f * cx + f * f * x1,
          y: inv * inv * y0 + 2 * inv * f * cy + f * f * y1,
        });
      }
      return out;
    };

    const createBuilder = (initDir) => {
      const b = {
        walkPoints: [],
        strokes: [],
        curTimeDist: 0,
        curWalkDist: 0,
        phase1EndDist: 0,
        curSpokeIdx: 0,
        curRadius: 0,
        pendulumDir: initDir,
        pushPt(x, y, speedMult = 1.0) {
          if (b.walkPoints.length === 0) {
            b.walkPoints.push({ x, y, dist: 0, walkDist: 0, tNorm: 0 });
            return 0;
          }
          const prev = b.walkPoints[b.walkPoints.length - 1];
          const seg = Math.hypot(x - prev.x, y - prev.y);
          if (seg < 1e-4) return b.curTimeDist;
          b.curWalkDist += seg;
          b.curTimeDist += seg / speedMult;
          b.walkPoints.push({ x, y, dist: b.curTimeDist, walkDist: b.curWalkDist, tNorm: 0 });
          return b.curTimeDist;
        },
        walk(pts, drawSilk, halfWidth, speedMult = 1.0, isSpiral = false, ringIdx = 0) {
          const strokePts = [];
          for (let i = 0; i < pts.length; i++) {
            const p = pts[i];
            const d = b.pushPt(p.x, p.y, speedMult);
            strokePts.push({ x: p.x, y: p.y, dist: d });
          }
          if (drawSilk && strokePts.length >= 2) {
            b.strokes.push({ pts: strokePts, halfWidth, isSpiral, ringIdx });
          }
        },
        lastPt() {
          return b.walkPoints[b.walkPoints.length - 1];
        },
      };
      return b;
    };

    // Trio of synchronized Velvet Midnight Weaver architects!
    const builders = [
      createBuilder(1),  // Spider 1: Crimson Sovereign (top frame + upper bridge + rings 0,3,6...)
      createBuilder(-1), // Spider 2: Amber Weaver (left frame + bottom bridge + rings 1,4,7...)
      createBuilder(1),  // Spider 3: Garnet Artisan (center belly bridge + rings 2,5,8...)
    ];

    // ---- PHASE 1: Synchronized 3-Way Foundation Frame & 21 Radial Spokes (tNorm 0.00 -> 0.25) ----
    // Spider 1: top border -> upper third of outer bridge -> return to hub
    builders[0].walk(makeLinePts(LEFT_X, TOP_Y, T_ANCH_X, T_ANCH_Y, 12), true, 0.025, 2.3);
    builders[0].walk(bridgeSegTop, true, 0.027, 2.1);
    builders[0].walk(makeLinePts(builders[0].lastPt().x, builders[0].lastPt().y, 0, 0, 6), false, 0, 3.2);

    // Spider 2: left border -> bottom third of outer bridge -> return to hub
    builders[1].walk(makeLinePts(LEFT_X, TOP_Y, B_ANCH_X, B_ANCH_Y, 12), true, 0.025, 2.1);
    builders[1].walk(bridgeSegBot, true, 0.027, 2.1);
    builders[1].walk(makeLinePts(builders[1].lastPt().x, builders[1].lastPt().y, 0, 0, 6), false, 0, 3.2);

    // Spider 3: emerges from corner -> hub -> races out to bridgeSegMid start -> spins sweeping center belly -> hub
    builders[2].walk(makeLinePts(LEFT_X, TOP_Y, 0, 0, 3), true, 0.022, 1.8);
    builders[2].walk(makeLinePts(0, 0, bridgeSegMid[0].x, bridgeSegMid[0].y, 6), true, 0.022, 2.5);
    builders[2].walk(bridgeSegMid, true, 0.027, 2.0);
    builders[2].walk(makeLinePts(builders[2].lastPt().x, builders[2].lastPt().y, 0, 0, 6), false, 0, 3.2);

    // Divide all 21 radial spokes evenly across the 3 friends (7 spokes each, interleaved!)
    const spokeOrder = [];
    for (let k = 0; k < numSpokes; k++) {
      spokeOrder.push((k * 8) % numSpokes);
    }
    for (let k = 0; k < spokeOrder.length; k++) {
      const sp = spokes[spokeOrder[k]];
      const ex = sp.dx * sp.rMax;
      const ey = sp.dy * sp.rMax;
      const worker = builders[k % 3];
      worker.walk(makeLinePts(0, 0, ex, ey, Math.max(4, Math.ceil(sp.rMax / 2.4))), true, 0.022, 2.35);
      worker.walk(makeLinePts(ex, ey, 0, 0, 3), false, 0, 3.6);
    }

    for (let b = 0; b < builders.length; b++) {
      builders[b].phase1EndDist = Math.max(builders[b].curTimeDist, 1e-4);
    }

    // ---- PHASE 2: Tight Corner Hub Rings + 20 Monumental Corner-to-Corner Capture Spirals (0.25 -> 1.00) ----
    const spiralRadii = [
      0.20, 0.40, 0.64, 0.88, // crisp 360-deg corner hub tucked tight into the top-left!
      1.26, 1.78, 2.40, 3.12, 3.94, 4.86, 5.88, 7.00, 8.20, 9.48, 10.82, 12.20, 13.62, 15.08, 16.56, 18.06, 19.58, 21.10, 22.52,
    ];

    let prevRingR = 0.12;
    for (let rIdx = 0; rIdx < spiralRadii.length; rIdx++) {
      const rTarget = spiralRadii[rIdx];
      const margin = rIdx < 4 ? 0.08 : 0.26;
      const valid = spokes.map((sp) => sp.rMax >= rTarget + margin);
      const allValid = valid.every(Boolean);
      const isCapture = rIdx >= 4;
      const halfW = isCapture ? 0.0185 : 0.0135;
      const sag = isCapture ? 0.068 : 0.038;
      const speed = isCapture ? 1.60 : 1.15;

      // Round-robin rings across all 3 spiders so all three weave sweeping parallel theater arcs simultaneously!
      const worker = builders[rIdx % 3];

      if (allValid) {
        const startS = worker.curSpokeIdx;
        const sp0 = spokes[startS];
        const rStart = Math.max(worker.curRadius, prevRingR);
        worker.walk(
          makeLinePts(worker.lastPt().x, worker.lastPt().y, sp0.dx * rStart, sp0.dy * rStart, 2),
          false,
          0,
          2.4
        );
        for (let step = 0; step < numSpokes; step++) {
          const sA = (startS + step) % numSpokes;
          const sB = (startS + step + 1) % numSpokes;
          const rA = THREE.MathUtils.lerp(rStart, rTarget, step / numSpokes);
          const rB = THREE.MathUtils.lerp(rStart, rTarget, (step + 1) / numSpokes);
          worker.walk(
            makeCatenaryPts(spokes[sA].dx * rA, spokes[sA].dy * rA, spokes[sB].dx * rB, spokes[sB].dy * rB, sag, 4),
            true,
            halfW,
            speed,
            isCapture,
            rIdx
          );
        }
        worker.curSpokeIdx = startS;
        worker.curRadius = rTarget;
      } else {
        const arcs = [];
        const visited = new Array(numSpokes).fill(false);
        for (let i = 0; i < numSpokes; i++) {
          if (!valid[i] || visited[i]) continue;
          let s = i;
          while (valid[(s - 1 + numSpokes) % numSpokes] && !visited[(s - 1 + numSpokes) % numSpokes]) {
            s = (s - 1 + numSpokes) % numSpokes;
            if (s === i) break;
          }
          const run = [];
          let cur = s;
          while (valid[cur] && !visited[cur]) {
            visited[cur] = true;
            run.push(cur);
            cur = (cur + 1) % numSpokes;
          }
          if (run.length >= 2) arcs.push(run);
        }
        if (arcs.length === 0) break;

        arcs.sort((a, b) => b.length - a.length);
        const primaryArc = arcs[0].slice();
        if (worker.pendulumDir < 0) primaryArc.reverse();
        worker.pendulumDir *= -1;

        const firstS = primaryArc[0];
        const spFirst = spokes[firstS];
        const targetStartX = spFirst.dx * rTarget;
        const targetStartY = spFirst.dy * rTarget;

        if (firstS === worker.curSpokeIdx) {
          worker.walk(
            makeLinePts(worker.lastPt().x, worker.lastPt().y, targetStartX, targetStartY, 2),
            false,
            0,
            2.8
          );
        } else {
          const angDiff = Math.min(
            (firstS - worker.curSpokeIdx + numSpokes) % numSpokes,
            (worker.curSpokeIdx - firstS + numSpokes) % numSpokes
          );
          if (angDiff <= 2) {
            const bridgeR = Math.min(worker.curRadius, spFirst.rMax - 0.22);
            worker.walk(
              makeLinePts(worker.lastPt().x, worker.lastPt().y, spFirst.dx * bridgeR, spFirst.dy * bridgeR, 2),
              false,
              0,
              2.8
            );
            worker.walk(
              makeLinePts(spFirst.dx * bridgeR, spFirst.dy * bridgeR, targetStartX, targetStartY, 2),
              false,
              0,
              2.8
            );
          } else {
            worker.walk(makeLinePts(worker.lastPt().x, worker.lastPt().y, 0, 0, 4), false, 0, 3.4);
            worker.walk(makeLinePts(0, 0, targetStartX, targetStartY, 5), false, 0, 3.2);
          }
        }

        for (let a = 0; a < primaryArc.length - 1; a++) {
          const sA = primaryArc[a];
          const sB = primaryArc[a + 1];
          const pA = { x: spokes[sA].dx * rTarget, y: spokes[sA].dy * rTarget };
          const pB = { x: spokes[sB].dx * rTarget, y: spokes[sB].dy * rTarget };
          worker.walk(makeCatenaryPts(pA.x, pA.y, pB.x, pB.y, sag * 1.06, 5), true, halfW, speed * 1.18, true, rIdx);
        }

        worker.curSpokeIdx = primaryArc[primaryArc.length - 1];
        worker.curRadius = rTarget;
      }
      prevRingR = rTarget;
    }

    // ---- PHASE 3: Graceful 3-Way Return to Corner Perches ----
    const restPerches = [
      { x: 0.0, y: 0.0 },     // Spider 1: centered right at the tight top-left Hub
      { x: 2.85, y: -1.15 },  // Spider 2: poised along an upper-right theater spoke
      { x: 1.35, y: -2.85 },  // Spider 3: poised along a lower-center theater spoke
    ];
    for (let b = 0; b < builders.length; b++) {
      const rp = restPerches[b];
      builders[b].walk(
        makeLinePts(builders[b].lastPt().x, builders[b].lastPt().y, rp.x, rp.y, 6),
        false,
        0,
        2.6
      );
    }

    // Normalize all 3 builders onto the exact same synchronized [0..1] timeline (Phase 1 = 0..0.25, Phase 2+3 = 0.25..1.00)
    const phase1Split = 0.25;
    for (let bIdx = 0; bIdx < builders.length; bIdx++) {
      const b = builders[bIdx];
      const p1End = b.phase1EndDist;
      const p2Span = Math.max(b.curTimeDist - p1End, 1e-4);
      const mapDist = (d) =>
        d <= p1End
          ? (d / p1End) * phase1Split
          : phase1Split + ((d - p1End) / p2Span) * (1.0 - phase1Split);
      for (let i = 0; i < b.walkPoints.length; i++) {
        b.walkPoints[i].tNorm = mapDist(b.walkPoints[i].dist);
      }
      for (let s = 0; s < b.strokes.length; s++) {
        const pts = b.strokes[s].pts;
        for (let k = 0; k < pts.length; k++) {
          pts[k].tNorm = mapDist(pts[k].dist);
        }
      }
    }

    const allStrokes = builders[0].strokes.concat(builders[1].strokes, builders[2].strokes);

    // ---- PASS 2: Single-Draw-Call GPU-Revealed Gossamer Silk Ribbon Mesh ----
    let totalQuads = 0;
    for (let s = 0; s < allStrokes.length; s++) {
      totalQuads += allStrokes[s].pts.length - 1;
    }

    const positions = new Float32Array(totalQuads * 4 * 3);
    const uvs = new Float32Array(totalQuads * 4 * 2);
    const reveals = new Float32Array(totalQuads * 4);
    const indices = new Uint32Array(totalQuads * 6);

    const dewdrops = [];
    let qIdx = 0;
    let seed = 23.7;
    const nextRand = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    for (let s = 0; s < allStrokes.length; s++) {
      const st = allStrokes[s];
      const pts = st.pts;
      const hw = st.halfWidth;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const dx = p1.x - p0.x;
        const dy = p1.y - p0.y;
        const len = Math.hypot(dx, dy) || 1e-4;
        const nx = (-dy / len) * hw;
        const ny = (dx / len) * hw;

        const r0 = p0.tNorm;
        const r1 = p1.tNorm;
        const vBase = qIdx * 4;

        positions[(vBase + 0) * 3 + 0] = p0.x - nx;
        positions[(vBase + 0) * 3 + 1] = p0.y - ny;
        positions[(vBase + 0) * 3 + 2] = 0;

        positions[(vBase + 1) * 3 + 0] = p0.x + nx;
        positions[(vBase + 1) * 3 + 1] = p0.y + ny;
        positions[(vBase + 1) * 3 + 2] = 0;

        positions[(vBase + 2) * 3 + 0] = p1.x - nx;
        positions[(vBase + 2) * 3 + 1] = p1.y - ny;
        positions[(vBase + 2) * 3 + 2] = 0;

        positions[(vBase + 3) * 3 + 0] = p1.x + nx;
        positions[(vBase + 3) * 3 + 1] = p1.y + ny;
        positions[(vBase + 3) * 3 + 2] = 0;

        uvs[(vBase + 0) * 2 + 0] = 0;
        uvs[(vBase + 0) * 2 + 1] = 0;
        uvs[(vBase + 1) * 2 + 0] = 0;
        uvs[(vBase + 1) * 2 + 1] = 1;
        uvs[(vBase + 2) * 2 + 0] = 1;
        uvs[(vBase + 2) * 2 + 1] = 0;
        uvs[(vBase + 3) * 2 + 0] = 1;
        uvs[(vBase + 3) * 2 + 1] = 1;

        reveals[vBase + 0] = r0;
        reveals[vBase + 1] = r0;
        reveals[vBase + 2] = r1;
        reveals[vBase + 3] = r1;

        const iBase = qIdx * 6;
        indices[iBase + 0] = vBase + 0;
        indices[iBase + 1] = vBase + 1;
        indices[iBase + 2] = vBase + 2;
        indices[iBase + 3] = vBase + 2;
        indices[iBase + 4] = vBase + 1;
        indices[iBase + 5] = vBase + 3;
        qIdx++;
      }

      if (st.isSpiral && pts.length >= 4 && nextRand() < 0.78) {
        const dropCount = st.ringIdx >= 9 && nextRand() < 0.52 ? 2 : 1;
        for (let d = 0; d < dropCount; d++) {
          const idx = dropCount === 1
            ? Math.floor(pts.length * (0.40 + nextRand() * 0.24))
            : Math.floor(pts.length * (d === 0 ? 0.28 : 0.72));
          const dp = pts[THREE.MathUtils.clamp(idx, 1, pts.length - 2)];
          dewdrops.push({
            x: dp.x,
            y: dp.y,
            revealT: dp.tNorm + 0.014 + nextRand() * 0.026,
            radius: 0.032 + nextRand() * 0.028 + (st.ringIdx > 10 ? 0.012 : 0),
            phase: nextRand() * Math.PI * 2,
          });
        }
      }
    }

    const silkGeo = new THREE.BufferGeometry();
    silkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    silkGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    silkGeo.setAttribute('aReveal', new THREE.BufferAttribute(reveals, 1));
    silkGeo.setIndex(new THREE.BufferAttribute(indices, 1));

    this.silkWebMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBuild: { value: 0 },
        uOpacity: { value: 0 },
        uLeftX: { value: LEFT_X },
        uTopY: { value: TOP_Y },
        uLowerRight: { value: new THREE.Vector2(LR_X, LR_Y) },
      },
      vertexShader: /* glsl */ `
        attribute float aReveal;
        uniform float uTime;
        uniform float uLeftX;
        uniform float uTopY;
        uniform vec2 uLowerRight;
        varying vec2 vUv;
        varying float vReveal;
        varying vec2 vWorldXY;

        void main() {
          vUv = uv;
          vReveal = aReveal;
          vec3 p = position;
          float wallDist = min(min(abs(p.x - uLeftX), abs(p.y - uTopY)), length(p.xy - uLowerRight));
          float flex = smoothstep(0.0, 4.2, wallDist);
          p.x += sin(uTime * 0.54 + p.y * 0.16) * 0.10 * flex;
          p.y += cos(uTime * 0.42 + p.x * 0.14) * 0.075 * flex;
          p.z += sin(uTime * 0.64 + p.x * 0.18 - p.y * 0.16) * 0.24 * flex;
          vWorldXY = p.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uBuild;
        uniform float uOpacity;
        varying vec2 vUv;
        varying float vReveal;
        varying vec2 vWorldXY;

        void main() {
          float spun = smoothstep(vReveal - 0.0005, vReveal + 0.0009, uBuild);
          if (spun < 0.01) discard;

          float profile = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
          float strand = pow(profile, 1.12);
          float core = pow(profile, 3.4);

          float shimmer = 0.78 + 0.22 * sin(vWorldXY.x * 0.72 - vWorldXY.y * 0.65 - uTime * 1.15);
          float freshGlow = exp(-max(0.0, uBuild - vReveal) * 145.0) * 0.68;

          vec3 pearlCol = mix(vec3(0.76, 0.85, 0.96), vec3(0.98, 0.99, 1.0), core);
          pearlCol += vec3(0.20, 0.28, 0.36) * freshGlow;

          float alpha = (strand * 0.64 + core * 0.36) * shimmer * spun * uOpacity;
          gl_FragColor = vec4(pearlCol, clamp(alpha, 0.0, 0.95));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    this.silkWebMesh = new THREE.Mesh(silkGeo, this.silkWebMat);
    this.silkWebMesh.frustumCulled = false;
    this.silkWebGroup.add(this.silkWebMesh);

    // ---- MORNING DEWDROPS (Zero-Shear Uniform Spheres in silkActorsGroup + Specular Glints in silkWebGroup) ----
    this._silkDewdrops = dewdrops;
    const dewCount = Math.max(dewdrops.length, 1);
    const dewSphereGeo = new THREE.SphereGeometry(1.0, 10, 8);
    this.silkDewMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#e0f2fe'),
      emissive: new THREE.Color('#bae6fd'),
      emissiveIntensity: 0.74,
      roughness: 0.04,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.silkDewMesh = new THREE.InstancedMesh(dewSphereGeo, this.silkDewMat, dewCount);
    this.silkDewMesh.frustumCulled = false;
    this._silkDewScale.set(0, 0, 0);
    this._silkDewMat.compose(this._silkDewPos, this._silkDewQuat, this._silkDewScale);
    for (let i = 0; i < dewCount; i++) {
      this.silkDewMesh.setMatrixAt(i, this._silkDewMat);
    }
    this.silkDewMesh.instanceMatrix.needsUpdate = true;
    this.silkActorsGroup.add(this.silkDewMesh);

    const glintPos = new Float32Array(dewCount * 3);
    const glintReveal = new Float32Array(dewCount);
    const glintPhase = new Float32Array(dewCount);
    const glintSize = new Float32Array(dewCount);
    for (let i = 0; i < dewdrops.length; i++) {
      const dd = dewdrops[i];
      glintPos[i * 3 + 0] = dd.x;
      glintPos[i * 3 + 1] = dd.y;
      glintPos[i * 3 + 2] = 0.04;
      glintReveal[i] = dd.revealT;
      glintPhase[i] = dd.phase;
      glintSize[i] = dd.radius * 320.0;
    }
    const glintGeo = new THREE.BufferGeometry();
    glintGeo.setAttribute('position', new THREE.BufferAttribute(glintPos, 3));
    glintGeo.setAttribute('aReveal', new THREE.BufferAttribute(glintReveal, 1));
    glintGeo.setAttribute('aPhase', new THREE.BufferAttribute(glintPhase, 1));
    glintGeo.setAttribute('aSize', new THREE.BufferAttribute(glintSize, 1));

    this.silkGlintMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBuild: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uLeftX: { value: LEFT_X },
        uTopY: { value: TOP_Y },
        uLowerRight: { value: new THREE.Vector2(LR_X, LR_Y) },
      },
      vertexShader: /* glsl */ `
        attribute float aReveal;
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform float uBuild;
        uniform float uPixelRatio;
        uniform float uLeftX;
        uniform float uTopY;
        uniform vec2 uLowerRight;
        varying float vAlpha;
        varying float vHue;

        void main() {
          float bead = smoothstep(aReveal, aReveal + 0.045, uBuild);
          vec3 p = position;
          float wallDist = min(min(abs(p.x - uLeftX), abs(p.y - uTopY)), length(p.xy - uLowerRight));
          float flex = smoothstep(0.0, 4.2, wallDist);
          p.x += sin(uTime * 0.54 + p.y * 0.16) * 0.10 * flex;
          p.y += cos(uTime * 0.42 + p.x * 0.14) * 0.075 * flex;
          p.z += sin(uTime * 0.64 + p.x * 0.18 - p.y * 0.16) * 0.24 * flex;

          float twinkle = 0.42 + 0.58 * pow(0.5 + 0.5 * sin(uTime * 2.1 + aPhase * 3.1), 2.4);
          vAlpha = bead * twinkle;
          vHue = 0.5 + 0.5 * sin(aPhase + uTime * 0.6);

          vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = max(0.0, aSize * bead * (0.78 + 0.35 * twinkle) * uPixelRatio / max(1.0, -mvPos.z));
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying float vAlpha;
        varying float vHue;

        void main() {
          if (vAlpha < 0.01) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float r = length(uv);
          if (r > 0.5) discard;
          float halo = exp(-r * 6.2);
          float crossStar = exp(-abs(uv.x) * 24.0) * exp(-abs(uv.y) * 5.2)
                          + exp(-abs(uv.y) * 24.0) * exp(-abs(uv.x) * 5.2);
          float glow = clamp(halo * 0.85 + crossStar * 0.72, 0.0, 1.0);
          vec3 col = mix(vec3(0.86, 0.96, 1.0), vec3(1.0, 0.95, 0.88), vHue * 0.45);
          gl_FragColor = vec4(col, glow * vAlpha * uOpacity * 0.92);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.silkGlintPoints = new THREE.Points(glintGeo, this.silkGlintMat);
    this.silkGlintPoints.frustumCulled = false;
    this.silkWebGroup.add(this.silkGlintPoints);

    // ---- SHARED VELVET MIDNIGHT WEAVER GEOMETRIES & FACTORY (3 Co-Weaving Friends!) ----
    const createSpiderAbdomenTextures = (primaryHex, primarySoftHex, secondaryHex, secondarySoftHex, primaryEm, secondaryEm) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');

      const ec = document.createElement('canvas');
      ec.width = 512;
      ec.height = 512;
      const ectx = ec.getContext('2d');

      const baseGrad = ctx.createLinearGradient(0, 0, 0, 512);
      baseGrad.addColorStop(0.0, '#090b14');
      baseGrad.addColorStop(0.45, '#121526');
      baseGrad.addColorStop(0.75, '#0e101c');
      baseGrad.addColorStop(1.0, '#07080f');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, 512, 512);

      ectx.fillStyle = '#09070e';
      ectx.fillRect(0, 0, 512, 512);

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.lineWidth = 1.5;
      for (let y = 20; y < 492; y += 14) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }

      const drawMarkings = (targetCtx, isEmissive) => {
        const colA = isEmissive ? primaryEm : primaryHex;
        const colASoft = isEmissive ? primaryEm : primarySoftHex;
        const colB = isEmissive ? secondaryEm : secondaryHex;
        const colBSoft = isEmissive ? secondaryEm : secondarySoftHex;

        targetCtx.fillStyle = colA;
        targetCtx.beginPath();
        targetCtx.moveTo(256, 118);
        targetCtx.quadraticCurveTo(294, 178, 256, 246);
        targetCtx.quadraticCurveTo(218, 178, 256, 118);
        targetCtx.fill();

        for (let row = 0; row < 4; row++) {
          const cy = 258 + row * 46;
          const span = 52 - row * 9;
          targetCtx.strokeStyle = row % 2 === 0 ? colASoft : colBSoft;
          targetCtx.lineWidth = 7 - row * 1.1;
          targetCtx.lineCap = 'round';
          targetCtx.beginPath();
          targetCtx.moveTo(256 - span, cy + 14);
          targetCtx.quadraticCurveTo(256, cy - 12, 256 + span, cy + 14);
          targetCtx.stroke();
        }

        const flecks = [
          [206, 152, 8, 16, -0.35],
          [306, 152, 8, 16,  0.35],
          [194, 214, 7, 13, -0.25],
          [318, 214, 7, 13,  0.25],
          [214, 276, 5.5, 10, -0.18],
          [298, 276, 5.5, 10,  0.18],
        ];
        targetCtx.fillStyle = colB;
        for (const [fx, fy, rx, ry, rot] of flecks) {
          targetCtx.save();
          targetCtx.translate(fx, fy);
          targetCtx.rotate(rot);
          targetCtx.beginPath();
          targetCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          targetCtx.fill();
          targetCtx.restore();
        }

        targetCtx.fillStyle = colB;
        targetCtx.beginPath();
        targetCtx.ellipse(256, 178, 5.5, 22, 0, 0, Math.PI * 2);
        targetCtx.fill();
      };

      drawMarkings(ctx, false);
      drawMarkings(ectx, true);

      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      const emissiveMap = new THREE.CanvasTexture(ec);
      emissiveMap.colorSpace = THREE.SRGBColorSpace;
      return { map, emissiveMap };
    };

    const abdPts = [
      new THREE.Vector2(0.004, -0.34),
      new THREE.Vector2(0.065, -0.31),
      new THREE.Vector2(0.145, -0.22),
      new THREE.Vector2(0.205, -0.10),
      new THREE.Vector2(0.220,  0.02),
      new THREE.Vector2(0.175,  0.12),
      new THREE.Vector2(0.075,  0.17),
      new THREE.Vector2(0.004,  0.18),
    ];
    const abdGeo = new THREE.LatheGeometry(abdPts, 28);
    const spinTipGeo = new THREE.ConeGeometry(0.022, 0.065, 8);
    spinTipGeo.rotateX(Math.PI);
    const cephaloGeo = new THREE.SphereGeometry(0.132, 20, 14);
    const collarGeo = new THREE.SphereGeometry(0.042, 12, 8);
    const eyeGeo = new THREE.SphereGeometry(0.015, 8, 6);
    const palpGeo = new THREE.CylinderGeometry(0.011, 0.018, 0.14, 8);
    palpGeo.translate(0, 0.07, 0);
    const kneeBandGeo = new THREE.SphereGeometry(0.024, 8, 6);

    const makeLimbGeo = (rTop, rBot, len) => {
      const g = new THREE.CylinderGeometry(rBot, rTop, len, 8);
      g.rotateZ(-Math.PI * 0.5);
      g.translate(len * 0.5, 0, 0);
      return g;
    };
    const legSpecs = [
      { yOff: 0.20, baseYaw:  0.86, femur: 0.33, tibia: 0.32, tarsus: 0.22, liftBase: 0.42 },
      { yOff: 0.16, baseYaw:  0.34, femur: 0.30, tibia: 0.29, tarsus: 0.20, liftBase: 0.38 },
      { yOff: 0.11, baseYaw: -0.26, femur: 0.23, tibia: 0.22, tarsus: 0.16, liftBase: 0.34 },
      { yOff: 0.06, baseYaw: -0.94, femur: 0.32, tibia: 0.31, tarsus: 0.22, liftBase: 0.40 },
    ].map((sp) => ({
      ...sp,
      femurGeo: makeLimbGeo(0.022, 0.017, sp.femur),
      tibiaGeo: makeLimbGeo(0.016, 0.011, sp.tibia),
      tarsusGeo: makeLimbGeo(0.010, 0.004, sp.tarsus),
    }));

    const eyeOffsets = [
      [-0.026, 0.268, 0.115, 1.15],
      [ 0.026, 0.268, 0.115, 1.15],
      [-0.056, 0.254, 0.105, 0.80],
      [ 0.056, 0.254, 0.105, 0.80],
      [-0.022, 0.246, 0.132, 0.88],
      [ 0.022, 0.246, 0.132, 0.88],
      [-0.070, 0.236, 0.098, 0.68],
      [ 0.070, 0.236, 0.098, 0.68],
    ];

    const buildVelvetSpider = (cfg) => {
      const mats = [];
      const trackM = (mat, maxOp = 0.98) => {
        mat.transparent = true;
        mat.opacity = 0.0;
        mat.depthWrite = false;
        mat.userData.maxOp = maxOp;
        mats.push(mat);
        return mat;
      };

      const abdTex = createSpiderAbdomenTextures(
        cfg.primary, cfg.primarySoft, cfg.secondary, cfg.secondarySoft, cfg.primaryEm, cfg.secondaryEm
      );
      const abdMat = trackM(new THREE.MeshPhysicalMaterial({
        map: abdTex.map,
        emissiveMap: abdTex.emissiveMap,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: 0.66,
        roughness: 0.25,
        metalness: 0.16,
        clearcoat: 0.90,
        clearcoatRoughness: 0.15,
      }), 0.99);

      const obsidianMat = trackM(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#141726'),
        emissive: new THREE.Color('#1f1a2e'),
        emissiveIntensity: 0.44,
        roughness: 0.16,
        metalness: 0.34,
        clearcoat: 0.96,
        clearcoatRoughness: 0.08,
      }), 0.99);

      const jointAccentMat = trackM(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(cfg.jointColor),
        emissive: new THREE.Color(cfg.jointEmissive),
        emissiveIntensity: 0.52,
        roughness: 0.22,
        metalness: 0.38,
        clearcoat: 0.85,
      }), 0.99);

      const eyeMat = trackM(new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#fef3c7'),
        emissive: new THREE.Color(cfg.eyeEmissive),
        emissiveIntensity: 0.95,
        roughness: 0.04,
        metalness: 0.12,
        clearcoat: 1.0,
      }), 0.99);

      const haloMat = trackM(new THREE.SpriteMaterial({
        map: this.glowTex,
        color: new THREE.Color('#94a3b8'),
        blending: THREE.AdditiveBlending,
      }), 0.20);

      const root = new THREE.Group();
      const body = new THREE.Group();
      root.add(body);

      const halo = new THREE.Sprite(haloMat);
      halo.position.set(0, 0.02, -0.08);
      halo.scale.set(1.45, 1.45, 1);
      body.add(halo);

      const abdomen = new THREE.Mesh(abdGeo, abdMat);
      abdomen.rotation.y = Math.PI * 0.5;
      abdomen.scale.set(0.86, 1.04, 1.04);
      abdomen.position.set(0, -0.16, 0.09);
      body.add(abdomen);

      for (const side of [-1, 1]) {
        const tip = new THREE.Mesh(spinTipGeo, obsidianMat);
        tip.position.set(side * 0.026, -0.49, 0.06);
        tip.rotation.z = side * 0.22;
        body.add(tip);
      }

      const cephalo = new THREE.Mesh(cephaloGeo, obsidianMat);
      cephalo.scale.set(0.92, 1.15, 0.76);
      cephalo.position.set(0, 0.14, 0.075);
      body.add(cephalo);

      const collar = new THREE.Mesh(collarGeo, jointAccentMat);
      collar.scale.set(1.1, 1.4, 0.45);
      collar.position.set(0, 0.11, 0.155);
      body.add(collar);

      for (const [ex, ey, ez, sc] of eyeOffsets) {
        const eye = new THREE.Mesh(eyeGeo, eyeMat);
        eye.position.set(ex, ey, ez);
        eye.scale.setScalar(sc);
        body.add(eye);
      }

      const pedipalps = [];
      for (const side of [-1, 1]) {
        const palp = new THREE.Mesh(palpGeo, obsidianMat);
        palp.position.set(side * 0.055, 0.23, 0.065);
        palp.rotation.set(-0.25, 0, -side * 0.34);
        body.add(palp);
        pedipalps.push({ mesh: palp, side });
      }

      const legs = [];
      for (let pair = 0; pair < legSpecs.length; pair++) {
        const sp = legSpecs[pair];
        for (const side of [-1, 1]) {
          const hipMount = new THREE.Group();
          hipMount.position.set(side * 0.095, sp.yOff, 0.065);
          if (side < 0) hipMount.rotation.z = Math.PI;
          body.add(hipMount);

          const swingPivot = new THREE.Group();
          hipMount.add(swingPivot);
          swingPivot.add(new THREE.Mesh(sp.femurGeo, obsidianMat));

          const kneeJoint = new THREE.Group();
          kneeJoint.position.set(sp.femur, 0, 0);
          swingPivot.add(kneeJoint);
          kneeJoint.add(new THREE.Mesh(kneeBandGeo, jointAccentMat));
          kneeJoint.add(new THREE.Mesh(sp.tibiaGeo, obsidianMat));

          const ankleJoint = new THREE.Group();
          ankleJoint.position.set(sp.tibia, 0, 0);
          kneeJoint.add(ankleJoint);
          const ankleBead = new THREE.Mesh(kneeBandGeo, jointAccentMat);
          ankleBead.scale.setScalar(0.68);
          ankleJoint.add(ankleBead);
          ankleJoint.add(new THREE.Mesh(sp.tarsusGeo, obsidianMat));

          const gaitGroup = (pair + (side > 0 ? 0 : 1)) % 2;
          legs.push({
            swingPivot,
            kneeJoint,
            ankleJoint,
            side,
            pair,
            gaitGroup,
            baseYaw: side > 0 ? sp.baseYaw : -sp.baseYaw,
            liftBase: sp.liftBase,
          });
        }
      }

      body.position.set(0, 0.38, 0.03);
      this.silkActorsGroup.add(root);

      return {
        root,
        body,
        legs,
        pedipalps,
        mats,
        abdomen,
        baseScale: cfg.scale,
        walkPoints: cfg.walkPoints,
        angle: cfg.initAngle,
        restAngle: cfg.restAngle,
        phaseOffset: cfg.phaseOffset,
      };
    };

    // Trio of Velvet Midnight Weavers: Crimson Sovereign, Amber Weaver & Garnet Artisan
    this.silkSpiders = [
      buildVelvetSpider({
        primary: '#b91c1c',
        primarySoft: '#991b1b',
        secondary: '#f59e0b',
        secondarySoft: '#d97706',
        primaryEm: 'rgba(220, 38, 38, 0.65)',
        secondaryEm: 'rgba(245, 158, 11, 0.72)',
        jointColor: '#b45309',
        jointEmissive: '#dc2626',
        eyeEmissive: '#dc2626',
        scale: 0.90,
        walkPoints: builders[0].walkPoints,
        initAngle: -Math.PI * 0.5,
        restAngle: -Math.PI * 0.72,
        phaseOffset: 0.0,
      }),
      buildVelvetSpider({
        primary: '#d97706',
        primarySoft: '#b45309',
        secondary: '#ef4444',
        secondarySoft: '#b91c1c',
        primaryEm: 'rgba(245, 158, 11, 0.70)',
        secondaryEm: 'rgba(220, 38, 38, 0.62)',
        jointColor: '#dc2626',
        jointEmissive: '#f59e0b',
        eyeEmissive: '#f59e0b',
        scale: 0.80,
        walkPoints: builders[1].walkPoints,
        initAngle: Math.PI,
        restAngle: -Math.PI * 0.62,
        phaseOffset: 1.9,
      }),
      buildVelvetSpider({
        primary: '#9f1239',
        primarySoft: '#881337',
        secondary: '#fb923c',
        secondarySoft: '#ea580c',
        primaryEm: 'rgba(225, 29, 72, 0.68)',
        secondaryEm: 'rgba(251, 146, 60, 0.72)',
        jointColor: '#ea580c',
        jointEmissive: '#e11d48',
        eyeEmissive: '#fb923c',
        scale: 0.72,
        walkPoints: builders[2].walkPoints,
        initAngle: -Math.PI * 0.75,
        restAngle: -Math.PI * 0.80,
        phaseOffset: 3.7,
      }),
    ];

    this.silkGroup.visible = false;
    this.scene.add(this.silkGroup);
    return this.silkGroup;
  },

  update({ dt: safeDt, t, weight: wSilk, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    this._silkAge += safeDt;

    // Lock silkGroup strictly to live camera frame so top & left cables hug the exact 0px screen edges
    // despite smooth camera drift/lookAt across every aspect ratio!
    this.camera.updateMatrixWorld();
    this.silkGroup.position.copy(this.camera.position);
    this.silkGroup.quaternion.copy(this.camera.quaternion);

    const webDist = 14.0;
    const visHalfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * webDist;
    const visHalfW = visHalfH * this.camera.aspect;
    const { leftX: leftWall, topY: topWall, lrX, lrY, screenW, screenH } = this._silkBounds;
    const scaleX = (visHalfW * 2.0) / screenW;
    const scaleY = (visHalfH * 2.0) / screenH;
    const uniS = Math.min(scaleX, scaleY);
    const webOriginX = -visHalfW - leftWall * scaleX;
    const webOriginY = visHalfH - topWall * scaleY;

    this.silkWebGroup.scale.set(scaleX, scaleY, 1.0);
    this.silkWebGroup.position.set(webOriginX, webOriginY, -webDist);
    this.silkActorsGroup.scale.set(1, 1, 1);
    this.silkActorsGroup.position.set(0, 0, 0);

    // 96s synchronized 3-spider full-theater build + 22s serene perch rest & dewdrop shimmer
    const buildDur = 96.0;
    const restDur = 22.0;
    const cycleDur = buildDur + restDur;
    const cycleT = this._silkAge % cycleDur;
    const buildProg = THREE.MathUtils.clamp(cycleT / buildDur, 0, 1);
    const cycleFade =
      THREE.MathUtils.smoothstep(cycleT, 0.0, 2.2) *
      (cycleT > cycleDur - 3.6 ? THREE.MathUtils.smoothstep(cycleDur - cycleT, 0.0, 3.6) : 1.0);
    const visSilk = wSilk * cycleFade;

    const wu = this.silkWebMat.uniforms;
    wu.uTime.value = t;
    wu.uBuild.value = buildProg;
    wu.uOpacity.value = visSilk;

    const gu = this.silkGlintMat.uniforms;
    gu.uTime.value = t;
    gu.uBuild.value = buildProg;
    gu.uOpacity.value = visSilk;

    const breezeX = (px, py, flex) => Math.sin(t * 0.54 + py * 0.16) * 0.10 * flex;
    const breezeY = (px, py, flex) => Math.cos(t * 0.42 + px * 0.14) * 0.075 * flex;
    const breezeZ = (px, py, flex) => Math.sin(t * 0.64 + px * 0.18 - py * 0.16) * 0.24 * flex;

    // Update instanced crystalline morning dewdrops in uniform camera space (zero aspect distortion!)
    const dews = this._silkDewdrops;
    this.silkDewMat.opacity = visSilk * 0.86;
    for (let i = 0; i < dews.length; i++) {
      const dd = dews[i];
      const bead = THREE.MathUtils.smoothstep(buildProg, dd.revealT, dd.revealT + 0.045);
      if (bead <= 0.002) {
        this._silkDewScale.set(0, 0, 0);
      } else {
        const wallDist = Math.min(
          Math.min(Math.abs(dd.x - leftWall), Math.abs(dd.y - topWall)),
          Math.hypot(dd.x - lrX, dd.y - lrY)
        );
        const flex = THREE.MathUtils.smoothstep(wallDist, 0.0, 4.2);
        const pulse = 1.0 + Math.sin(t * 1.6 + dd.phase) * 0.06;
        const rad = dd.radius * bead * pulse * uniS;
        const lx = dd.x + breezeX(dd.x, dd.y, flex);
        const ly = dd.y + breezeY(dd.x, dd.y, flex);
        const lz = breezeZ(dd.x, dd.y, flex);
        this._silkDewPos.set(
          webOriginX + lx * scaleX,
          webOriginY + ly * scaleY,
          -webDist + lz + 0.018
        );
        this._silkDewScale.set(rad, rad * 1.12, rad);
      }
      this._silkDewMat.compose(this._silkDewPos, this._silkDewQuat, this._silkDewScale);
      this.silkDewMesh.setMatrixAt(i, this._silkDewMat);
    }
    this.silkDewMesh.instanceMatrix.needsUpdate = true;

    // Animate all 3 co-weaving Velvet Midnight Weaver spiders in uniform camera space (zero shear!)
    const isResting = buildProg >= 0.999;
    for (let sIdx = 0; sIdx < this.silkSpiders.length; sIdx++) {
      const sr = this.silkSpiders[sIdx];
      const pts = sr.walkPoints;
      let lo = 0;
      let hi = pts.length - 1;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (pts[mid].tNorm <= buildProg) lo = mid;
        else hi = mid;
      }
      const pA = pts[lo];
      const pB = pts[hi];
      const spanT = Math.max(pB.tNorm - pA.tNorm, 1e-6);
      const frac = THREE.MathUtils.clamp((buildProg - pA.tNorm) / spanT, 0, 1);
      const sx = THREE.MathUtils.lerp(pA.x, pB.x, frac);
      const sy = THREE.MathUtils.lerp(pA.y, pB.y, frac);
      const walkDist = THREE.MathUtils.lerp(pA.walkDist, pB.walkDist, frac);

      const sWallDist = Math.min(
        Math.min(Math.abs(sx - leftWall), Math.abs(sy - topWall)),
        Math.hypot(sx - lrX, sy - lrY)
      );
      const sFlex = THREE.MathUtils.smoothstep(sWallDist, 0.0, 4.2);
      const lx = sx + breezeX(sx, sy, sFlex);
      const ly = sy + breezeY(sx, sy, sFlex);
      const lz = breezeZ(sx, sy, sFlex);
      sr.root.position.set(
        webOriginX + lx * scaleX,
        webOriginY + ly * scaleY,
        -webDist + lz + 0.035 + sIdx * 0.015
      );
      sr.root.scale.setScalar(sr.baseScale * uniS);

      const dx = (pB.x - pA.x) * scaleX;
      const dy = (pB.y - pA.y) * scaleY;
      const targetAngle = !isResting && (dx * dx + dy * dy) > 1e-7
        ? Math.atan2(dy, dx) - Math.PI * 0.5
        : sr.restAngle;
      let diff = targetAngle - sr.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      sr.angle += diff * Math.min(1, safeDt * 8.0);
      sr.root.rotation.set(0, 0, sr.angle);

      const breath = Math.sin(t * 1.9 + sr.phaseOffset);
      sr.abdomen.scale.set(0.86 + breath * 0.018, 1.04 - breath * 0.012, 1.04 + breath * 0.022);
      sr.body.position.z = 0.03 + Math.sin(walkDist * 7.2 + sr.phaseOffset) * (isResting ? 0.004 : 0.014);

      const strideAmp = isResting ? 0.0 : 1.0;
      const gaitPhase = walkDist * 6.8 + sr.phaseOffset;
      for (let i = 0; i < sr.legs.length; i++) {
        const lg = sr.legs[i];
        const ph = gaitPhase + lg.gaitGroup * Math.PI + lg.pair * 0.35;
        const swing = Math.sin(ph) * 0.24 * strideAmp;
        const lift = Math.max(0, Math.cos(ph)) * 0.34 * strideAmp;
        const idleBreath = Math.sin(t * 1.4 + sr.phaseOffset + lg.pair * 0.9 + lg.side) * 0.028;

        lg.swingPivot.rotation.z = lg.baseYaw + swing * lg.side + idleBreath * lg.side;
        lg.swingPivot.rotation.y = -(lg.liftBase + lift);
        lg.kneeJoint.rotation.y = 0.78 + lift * 0.32;
        lg.ankleJoint.rotation.y = 0.48 - lift * 0.16;
      }

      for (let i = 0; i < sr.pedipalps.length; i++) {
        const pp = sr.pedipalps[i];
        pp.mesh.rotation.z = -pp.side * (0.32 + Math.sin(t * 5.2 + sr.phaseOffset + pp.side) * (isResting ? 0.04 : 0.14));
      }

      for (let m = 0; m < sr.mats.length; m++) {
        const mt = sr.mats[m];
        mt.opacity = visSilk * (mt.userData.maxOp || 0.98);
        if (!mt.isSpriteMaterial && mt.blending !== THREE.AdditiveBlending) {
          mt.depthWrite = visSilk > 0.42;
        }
      }
    }
  },
  onHide() {
    this._silkAge = 0;
  },

};
