import * as THREE from 'three';

class WorldHelpers {
  _spawnNextLooseCoin(isInitial = false, initialSlot = 0) {
    const activeCoins = this.looseCoins.filter((c) => c.state === 'active');
    const dormant = this.looseCoins.filter((c) => c.state === 'dormant');
    if (dormant.length === 0) return;

    // Keep an eclectic mix on screen: classic US + bi-metallic + holed/scalloped + ancient
    const counts = { classic: 0, bimetallic: 0, shaped: 0, ancient: 0 };
    for (let i = 0; i < activeCoins.length; i++) {
      counts[activeCoins[i].category] = (counts[activeCoins[i].category] || 0) + 1;
    }

    const desiredMin = { classic: 2, bimetallic: 2, shaped: 2, ancient: 1 };
    const maxCap = { classic: 3, bimetallic: 3, shaped: 2, ancient: 2 };

    let candidates = dormant.filter((c) => counts[c.category] < (desiredMin[c.category] || 0));
    if (candidates.length === 0) {
      candidates = dormant.filter((c) => counts[c.category] < (maxCap[c.category] || 3));
    }
    if (candidates.length === 0) candidates = dormant;

    candidates.sort((a, b) => a.lastHiddenSeq - b.lastHiddenSeq);
    const pickSpan = Math.min(3, candidates.length);
    const chosen = candidates[Math.floor(Math.random() * pickSpan)];

    let sx = (Math.random() - 0.5) * 12.6;
    let sy = (Math.random() - 0.5) * 6.0;
    for (let attempt = 0; attempt < 30; attempt++) {
      let ok = true;
      for (let j = 0; j < activeCoins.length; j++) {
        if (Math.hypot(sx - activeCoins[j].x, sy - activeCoins[j].y) < 3.0) {
          ok = false;
          break;
        }
      }
      if (ok) break;
      sx = (Math.random() - 0.5) * 13.0;
      sy = (Math.random() - 0.5) * 6.2;
    }

    const dirAng = Math.random() * Math.PI * 2;
    const speed = 0.20 + Math.random() * 0.15;
    chosen.x = sx;
    chosen.y = sy;
    chosen.z = (Math.random() - 0.5) * 1.5;
    chosen.vx = Math.cos(dirAng) * speed;
    chosen.vy = Math.sin(dirAng) * speed;
    chosen.speed = speed;
    chosen.state = 'active';
    chosen.holdDur = 20.0 + Math.random() * 11.0;
    chosen.age = isInitial ? (initialSlot * 3.4 + Math.random() * 2.0) : 0.0;
    chosen.presence = isInitial ? THREE.MathUtils.smoothstep(chosen.age, 0.0, chosen.fadeInDur) : 0.0;
    chosen.edgeFade = 1.0;
  }
}
const HELPER_NAMES = Object.getOwnPropertyNames(WorldHelpers.prototype).filter((n) => n !== 'constructor');

export default {
  id: 24,
  rootProp: "looseChangeGroup",

  init() {
    for (let hi = 0; hi < HELPER_NAMES.length; hi++) {
      const hn = HELPER_NAMES[hi];
      this[hn] = WorldHelpers.prototype[hn];
    }
    this.looseChangeGroup = new THREE.Group();

    const COIN_METALS = {
      silverNickel: { color: '#cbd5e1', emissive: '#334155', edge: '#e2e8f0', sheen: '#f1f5f9', bodyOp: 0.72, edgeOp: 0.56, rough: 0.28, metal: 0.68 },
      pewter:       { color: '#b6c0cc', emissive: '#283040', edge: '#dce3ec', sheen: '#e2e8f0', bodyOp: 0.74, edgeOp: 0.54, rough: 0.34, metal: 0.62 },
      brass:        { color: '#d8b46a', emissive: '#4d3610', edge: '#f2d99a', sheen: '#fde68a', bodyOp: 0.74, edgeOp: 0.58, rough: 0.27, metal: 0.72 },
      bronzeGold:   { color: '#c89b4b', emissive: '#422c0c', edge: '#e8c47a', sheen: '#fcd34d', bodyOp: 0.75, edgeOp: 0.56, rough: 0.32, metal: 0.66 },
      copper:       { color: '#c47b54', emissive: '#452010', edge: '#e4a782', sheen: '#fdba74', bodyOp: 0.75, edgeOp: 0.54, rough: 0.35, metal: 0.64 },
      verdigris:    { color: '#8f9879', emissive: '#1f352e', edge: '#b8c9a8', sheen: '#99f6e4', bodyOp: 0.76, edgeOp: 0.50, rough: 0.44, metal: 0.52 },
      antiqueGold:  { color: '#d4a644', emissive: '#4f3509', edge: '#f5d47a', sheen: '#fef08a', bodyOp: 0.76, edgeOp: 0.60, rough: 0.30, metal: 0.74 },
    };

    const makeMetalMaterial = (metalKey) => {
      const m = COIN_METALS[metalKey] || COIN_METALS.silverNickel;
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(m.color),
        emissive: new THREE.Color(m.emissive),
        emissiveIntensity: 0.36,
        metalness: m.metal,
        roughness: m.rough,
        clearcoat: 0.68,
        clearcoatRoughness: 0.24,
        sheen: 0.28,
        sheenColor: new THREE.Color(m.sheen),
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const edgeMat = new THREE.LineBasicMaterial({
        color: new THREE.Color(m.edge),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      return {
        bodyMat,
        edgeMat,
        baseEdgeColor: new THREE.Color(m.edge),
        bodyOpacity: m.bodyOp,
        edgeOpacity: m.edgeOp,
      };
    };

    // Procedural 256x256 embossed obverse/reverse coin face texture with authentic patina & subtle wear
    const createCoinFaceTexture = (coinSpec, isReverse) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const cx = size * 0.5;
      const cy = size * 0.5;
      const rOuter = size * 0.46;

      const mOuter = COIN_METALS[coinSpec.outerMetal] || COIN_METALS.silverNickel;
      const mInner = coinSpec.innerMetal ? (COIN_METALS[coinSpec.innerMetal] || mOuter) : mOuter;

      // Clip to coin silhouette so irregular / scalloped / holed faces stay crisp
      ctx.save();
      ctx.beginPath();
      if (coinSpec.shape === 'dodecagon') {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + Math.PI / 12;
          const px = cx + Math.cos(a) * rOuter;
          const py = cy + Math.sin(a) * rOuter;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (coinSpec.shape === 'scallop') {
        const steps = 96;
        for (let k = 0; k <= steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          const rr = rOuter * (0.94 + 0.062 * Math.cos(a * 12));
          const px = cx + Math.cos(a) * rr;
          const py = cy + Math.sin(a) * rr;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (coinSpec.shape === 'handStruck') {
        const steps = 64;
        const seed = coinSpec.seed || 1.7;
        for (let k = 0; k <= steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          const rr = rOuter * (0.90 + 0.068 * Math.sin(2 * a + seed) + 0.048 * Math.cos(3 * a - seed * 1.4) + 0.025 * Math.sin(5 * a + seed * 2.1));
          const px = cx + Math.cos(a) * rr;
          const py = cy + Math.sin(a) * rr;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      }
      ctx.clip();

      // 1. Brushed antique radial metallic sheen + warm off-center patina wear
      const grad = ctx.createRadialGradient(cx - 26, cy - 28, 12, cx, cy, rOuter * 1.15);
      grad.addColorStop(0.0, mOuter.sheen);
      grad.addColorStop(0.45, mOuter.color);
      grad.addColorStop(1.0, mOuter.emissive);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Subtle circulation patina mottling & faint hairlines (imperfect, lived-in pocket change!)
      const seedBase = (coinSpec.seed || 1.3) * 19.7 + (isReverse ? 7.3 : 0.0);
      for (let w = 0; w < 9; w++) {
        const ang = (w * 2.39996 + seedBase) % (Math.PI * 2);
        const dist = ((w * 37.3 + seedBase * 11) % 72) + 12;
        const wx = cx + Math.cos(ang) * dist;
        const wy = cy + Math.sin(ang) * dist;
        const wr = 18 + (w % 4) * 12;
        const pat = ctx.createRadialGradient(wx, wy, 2, wx, wy, wr);
        pat.addColorStop(0, w % 2 === 0 ? 'rgba(18, 16, 14, 0.16)' : 'rgba(255, 248, 226, 0.11)');
        pat.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = pat;
        ctx.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
      }

      // Faint pocket-wear micro-scratches
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
      ctx.lineWidth = 0.8;
      for (let sc = 0; sc < 7; sc++) {
        const a1 = (sc * 1.9 + seedBase) % (Math.PI * 2);
        const r1 = 22 + (sc * 17) % 68;
        const x1 = cx + Math.cos(a1) * r1;
        const y1 = cy + Math.sin(a1) * r1;
        const a2 = a1 + 0.55 + (sc % 3) * 0.3;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + Math.cos(a2) * 26, y1 + Math.sin(a2) * 26);
        ctx.stroke();
      }

      // 2. Bi-metallic contrast inner disc ("coin in the middle"!)
      if (coinSpec.bimetallic) {
        const rCore = rOuter * (coinSpec.coreRatio || 0.64);
        const cGrad = ctx.createRadialGradient(cx - 16, cy - 18, 6, cx, cy, rCore * 1.15);
        cGrad.addColorStop(0.0, mInner.sheen);
        cGrad.addColorStop(0.55, mInner.color);
        cGrad.addColorStop(1.0, mInner.emissive);
        ctx.beginPath();
        ctx.arc(cx, cy, rCore, 0, Math.PI * 2);
        ctx.fillStyle = cGrad;
        ctx.fill();

        // Crisp stamped bi-metallic seam ring (light + shadow bevel)
        ctx.beginPath();
        ctx.arc(cx, cy, rCore, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(12, 14, 22, 0.55)';
        ctx.lineWidth = 3.2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, rCore - 2.0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // 3. Raised outer minted rim & denticles
      if (coinSpec.shape === 'round') {
        ctx.beginPath();
        ctx.arc(cx, cy, rOuter - 5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 3.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, rOuter - 9.5, 0, Math.PI * 2);
        ctx.setLineDash([2.5, 4.5]);
        ctx.strokeStyle = 'rgba(20, 22, 30, 0.36)';
        ctx.lineWidth = 2.0;
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (coinSpec.shape === 'dodecagon') {
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + Math.PI / 12;
          const px = cx + Math.cos(a) * (rOuter - 6);
          const py = cy + Math.sin(a) * (rOuter - 6);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 2.8;
        ctx.stroke();
      } else if (coinSpec.shape === 'handStruck') {
        ctx.beginPath();
        ctx.arc(cx + 4, cy - 3, rOuter * 0.77, 0, Math.PI * 2);
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(255, 248, 220, 0.34)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Helper for embossed highlight + dark relief shadow drawing
      const emboss = (drawFn) => {
        ctx.save();
        ctx.translate(1.5, 1.8);
        ctx.fillStyle = 'rgba(12, 14, 22, 0.48)';
        ctx.strokeStyle = 'rgba(12, 14, 22, 0.48)';
        drawFn();
        ctx.restore();
        ctx.save();
        ctx.translate(-1.0, -1.1);
        ctx.fillStyle = 'rgba(255, 252, 240, 0.76)';
        ctx.strokeStyle = 'rgba(255, 252, 240, 0.76)';
        drawFn();
        ctx.restore();
      };

      const drawCurvedText = (str, radius, startAng, spreadAng, fontPx = 15) => {
        ctx.font = `600 ${fontPx}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const chars = str.split('');
        const step = chars.length > 1 ? spreadAng / (chars.length - 1) : 0;
        for (let i = 0; i < chars.length; i++) {
          const a = startAng + i * step;
          ctx.save();
          ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
          ctx.rotate(a + Math.PI * 0.5);
          ctx.fillText(chars[i], 0, 0);
          ctx.restore();
        }
      };

      const drawStar = (sx, sy, sr) => {
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI) / 5 - Math.PI * 0.5;
          const r = k % 2 === 0 ? sr : sr * 0.44;
          const px = sx + Math.cos(a) * r;
          const py = sy + Math.sin(a) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      };

      // 4. Unique Iconic Relief Art for Each Coin (Obverse & Reverse)
      const id = coinSpec.key;

      if (id === 'buffalo') {
        if (!isReverse) {
          // Obverse: Classic Profile Cameo + Feathers + LIBERTY 1936
          emboss(() => {
            ctx.beginPath();
            ctx.moveTo(cx - 24, cy + 44);
            ctx.quadraticCurveTo(cx - 32, cy + 8, cx - 20, cy - 26);
            ctx.quadraticCurveTo(cx - 4, cy - 52, cx + 22, cy - 40);
            ctx.quadraticCurveTo(cx + 38, cy - 26, cx + 32, cy - 8);
            ctx.lineTo(cx + 40, cy + 2);
            ctx.lineTo(cx + 28, cy + 12);
            ctx.quadraticCurveTo(cx + 26, cy + 32, cx + 10, cy + 46);
            ctx.closePath();
            ctx.fill();
            // Twin sweeping feathers at back of head
            ctx.lineWidth = 4.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx - 18, cy - 24);
            ctx.quadraticCurveTo(cx - 50, cy - 4, cx - 54, cy + 36);
            ctx.moveTo(cx - 22, cy - 10);
            ctx.quadraticCurveTo(cx - 48, cy + 14, cx - 42, cy + 48);
            ctx.stroke();
            drawCurvedText('LIBERTY', rOuter * 0.78, -Math.PI * 0.72, Math.PI * 0.44, 15);
            ctx.font = '600 14px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('1936', cx - 36, cy + 56);
          });
        } else {
          // Reverse: Iconic American Bison standing on mound + FIVE CENTS
          emboss(() => {
            ctx.beginPath();
            ctx.moveTo(cx - 64, cy + 6);
            ctx.quadraticCurveTo(cx - 56, cy - 34, cx - 22, cy - 40); // Massive shoulder hump
            ctx.quadraticCurveTo(cx + 8, cy - 40, cx + 30, cy - 22);  // Back slope
            ctx.quadraticCurveTo(cx + 56, cy - 16, cx + 62, cy + 2);  // Haunch
            ctx.lineTo(cx + 54, cy + 28);
            ctx.lineTo(cx + 42, cy + 28);
            ctx.lineTo(cx + 38, cy + 12);
            ctx.lineTo(cx + 4, cy + 14);
            ctx.lineTo(cx - 10, cy + 30);
            ctx.lineTo(cx - 24, cy + 30);
            ctx.lineTo(cx - 26, cy + 16);
            ctx.lineTo(cx - 48, cy + 22); // Shaggy beard & head
            ctx.quadraticCurveTo(cx - 66, cy + 18, cx - 64, cy + 6);
            ctx.closePath();
            ctx.fill();
            // Prairie mound line
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.moveTo(cx - 72, cy + 34);
            ctx.quadraticCurveTo(cx, cy + 26, cx + 72, cy + 34);
            ctx.stroke();
            drawCurvedText('UNITED STATES', rOuter * 0.79, -Math.PI * 0.84, Math.PI * 0.68, 12);
            ctx.font = '600 13px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('FIVE CENTS', cx, cy + 58);
          });
        }
      } else if (id === 'sba') {
        // Susan B. Anthony Dollar: Unmistakable 11-sided inner hendecagon border on BOTH sides!
        emboss(() => {
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          for (let k = 0; k < 11; k++) {
            const a = (k / 11) * Math.PI * 2 - Math.PI * 0.5;
            const px = cx + Math.cos(a) * (rOuter * 0.85);
            const py = cy + Math.sin(a) * (rOuter * 0.85);
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        });
        if (!isReverse) {
          emboss(() => {
            // Portrait cameo with pulled-back bun
            ctx.beginPath();
            ctx.arc(cx - 4, cy - 10, 26, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(cx - 30, cy - 12, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx - 32, cy + 44);
            ctx.quadraticCurveTo(cx - 26, cy + 16, cx - 2, cy + 14);
            ctx.quadraticCurveTo(cx + 24, cy + 16, cx + 32, cy + 44);
            ctx.closePath();
            ctx.fill();
            for (let s = 0; s < 11; s++) {
              const a = -Math.PI * 0.82 + (s / 10) * Math.PI * 1.64;
              if (Math.abs(a) < 0.45) continue;
              drawStar(cx + Math.cos(a) * (rOuter * 0.72), cy + Math.sin(a) * (rOuter * 0.72), 4.2);
            }
            ctx.font = '600 13px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('LIBERTY', cx, cy - 58);
            ctx.fillText('1979', cx, cy + 62);
          });
        } else {
          // Reverse: Apollo 11 Eagle landing on the Moon
          emboss(() => {
            // Lunar arc
            ctx.beginPath();
            ctx.arc(cx, cy + 78, 56, Math.PI * 1.18, Math.PI * 1.82);
            ctx.lineWidth = 4.0;
            ctx.stroke();
            // Spread eagle wings
            ctx.beginPath();
            ctx.moveTo(cx, cy + 14);
            ctx.quadraticCurveTo(cx - 22, cy - 6, cx - 54, cy - 26);
            ctx.quadraticCurveTo(cx - 30, cy - 36, cx - 8, cy - 12);
            ctx.lineTo(cx, cy - 26);
            ctx.lineTo(cx + 8, cy - 12);
            ctx.quadraticCurveTo(cx + 30, cy - 36, cx + 54, cy - 26);
            ctx.quadraticCurveTo(cx + 22, cy - 6, cx, cy + 14);
            ctx.closePath();
            ctx.fill();
            // Tiny Earth above left wing
            ctx.beginPath();
            ctx.arc(cx - 34, cy - 42, 7.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '600 12px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('ONE DOLLAR', cx, cy + 56);
          });
        }
      } else if (id === 'euro2') {
        emboss(() => {
          // 12 European stars in outer silver ring
          for (let s = 0; s < 12; s++) {
            const a = (s / 12) * Math.PI * 2;
            drawStar(cx + Math.cos(a) * (rOuter * 0.80), cy + Math.sin(a) * (rOuter * 0.80), 5.2);
          }
          if (!isReverse) {
            ctx.font = '700 62px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('2', cx - 18, cy + 2);
            ctx.font = '600 16px Georgia, serif';
            ctx.fillText('EURO', cx + 28, cy + 6);
            // Vertical meridian stripes
            ctx.lineWidth = 1.6;
            for (let l = -1; l <= 1; l++) {
              ctx.beginPath();
              ctx.moveTo(cx + 26 + l * 10, cy - 46);
              ctx.lineTo(cx + 26 + l * 10, cy + 46);
              ctx.stroke();
            }
          } else {
            // Oak branch / stylized tree of life inside center brass core
            ctx.lineWidth = 4.0;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(cx, cy + 42);
            ctx.lineTo(cx, cy - 34);
            ctx.moveTo(cx, cy + 12);
            ctx.lineTo(cx - 26, cy - 12);
            ctx.moveTo(cx, cy + 6);
            ctx.lineTo(cx + 26, cy - 16);
            ctx.moveTo(cx, cy - 14);
            ctx.lineTo(cx - 18, cy - 32);
            ctx.moveTo(cx, cy - 14);
            ctx.lineTo(cx + 18, cy - 32);
            ctx.stroke();
          }
        });
      } else if (id === 'toonie') {
        emboss(() => {
          drawCurvedText('CANADA', rOuter * 0.81, -Math.PI * 0.72, Math.PI * 0.44, 14);
          drawCurvedText('2 DOLLARS', rOuter * 0.81, Math.PI * 0.24, Math.PI * 0.52, 13);
          if (!isReverse) {
            // Polar bear silhouette inside center bronze-gold disc
            ctx.beginPath();
            ctx.moveTo(cx - 42, cy + 12);
            ctx.quadraticCurveTo(cx - 38, cy - 16, cx - 10, cy - 22);
            ctx.quadraticCurveTo(cx + 18, cy - 24, cx + 38, cy - 12);
            ctx.lineTo(cx + 46, cy - 4);
            ctx.lineTo(cx + 38, cy + 6);
            ctx.lineTo(cx + 26, cy + 20);
            ctx.lineTo(cx + 14, cy + 20);
            ctx.lineTo(cx + 10, cy + 8);
            ctx.lineTo(cx - 12, cy + 8);
            ctx.lineTo(cx - 16, cy + 20);
            ctx.lineTo(cx - 30, cy + 20);
            ctx.closePath();
            ctx.fill();
            // Ice floe bar
            ctx.fillRect(cx - 46, cy + 22, 92, 5);
          } else {
            // Maple leaf crest
            ctx.beginPath();
            ctx.moveTo(cx, cy - 38);
            ctx.lineTo(cx + 12, cy - 14);
            ctx.lineTo(cx + 34, cy - 18);
            ctx.lineTo(cx + 22, cy + 4);
            ctx.lineTo(cx + 32, cy + 14);
            ctx.lineTo(cx + 6, cy + 14);
            ctx.lineTo(cx + 4, cy + 36);
            ctx.lineTo(cx - 4, cy + 36);
            ctx.lineTo(cx - 6, cy + 14);
            ctx.lineTo(cx - 32, cy + 14);
            ctx.lineTo(cx - 22, cy + 4);
            ctx.lineTo(cx - 34, cy - 18);
            ctx.lineTo(cx - 12, cy - 14);
            ctx.closePath();
            ctx.fill();
          }
        });
      } else if (id === 'peso10') {
        emboss(() => {
          // Concentric Aztec Sun Stone calendar rays across both silver core & bronze outer ring
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter * 0.42, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter * 0.22, 0, Math.PI * 2);
          ctx.fill();
          for (let ray = 0; ray < 16; ray++) {
            const a = (ray / 16) * Math.PI * 2;
            const r1 = rOuter * 0.44;
            const r2 = ray % 2 === 0 ? rOuter * 0.78 : rOuter * 0.62;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
            ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
            ctx.stroke();
          }
          if (!isReverse) {
            ctx.font = '700 18px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('$10', cx, cy - rOuter * 0.72);
            drawCurvedText('DIEZ PESOS', rOuter * 0.80, Math.PI * 0.22, Math.PI * 0.56, 12);
          } else {
            drawCurvedText('ESTADOS UNIDOS', rOuter * 0.80, -Math.PI * 0.84, Math.PI * 0.68, 11);
          }
        });
      } else if (id === 'pound12') {
        emboss(() => {
          if (!isReverse) {
            // Royal crown + four-quadrant botanical emblem inside silver center
            ctx.beginPath();
            ctx.moveTo(cx - 28, cy + 16);
            ctx.lineTo(cx - 34, cy - 16);
            ctx.lineTo(cx - 14, cy - 4);
            ctx.lineTo(cx, cy - 28);
            ctx.lineTo(cx + 14, cy - 4);
            ctx.lineTo(cx + 34, cy - 16);
            ctx.lineTo(cx + 28, cy + 16);
            ctx.closePath();
            ctx.fill();
            ctx.fillRect(cx - 28, cy + 20, 56, 7);
            drawCurvedText('ONE POUND', rOuter * 0.80, Math.PI * 0.22, Math.PI * 0.56, 13);
          } else {
            ctx.font = '700 44px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('£1', cx, cy + 2);
            drawCurvedText('2017', rOuter * 0.80, -Math.PI * 0.62, Math.PI * 0.24, 14);
          }
        });
      } else if (id === 'yen5') {
        // Japanese 5-Yen Brass Coin (circular center hole punched out at end!)
        emboss(() => {
          // Gear-tooth ring encircling the center hole
          ctx.lineWidth = 3.0;
          for (let g = 0; g < 18; g++) {
            const a = (g / 18) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(a) * (rOuter * 0.34), cy + Math.sin(a) * (rOuter * 0.34));
            ctx.lineTo(cx + Math.cos(a) * (rOuter * 0.44), cy + Math.sin(a) * (rOuter * 0.44));
            ctx.stroke();
          }
          // Curved rice stalk sweeping along right arc
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter * 0.68, -Math.PI * 0.65, Math.PI * 0.55);
          ctx.stroke();
          for (let k = 0; k < 8; k++) {
            const a = -Math.PI * 0.55 + (k / 7) * Math.PI * 0.95;
            const gx = cx + Math.cos(a) * (rOuter * 0.68);
            const gy = cy + Math.sin(a) * (rOuter * 0.68);
            ctx.beginPath();
            ctx.ellipse(gx + Math.cos(a + 0.5) * 9, gy + Math.sin(a + 0.5) * 9, 7, 3.2, a + 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.font = '700 26px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isReverse ? '5' : '五', cx - rOuter * 0.64, cy - 12);
          ctx.fillText(isReverse ? 'YEN' : '円', cx - rOuter * 0.64, cy + 18);
        });
      } else if (id === 'cash') {
        // Ancient Square-Hole Bronze Cash Coin (square center hole punched out at end!)
        emboss(() => {
          const hs = rOuter * 0.33;
          ctx.lineWidth = 4.2;
          ctx.strokeRect(cx - hs, cy - hs, hs * 2, hs * 2);
          ctx.beginPath();
          ctx.arc(cx, cy, rOuter * 0.84, 0, Math.PI * 2);
          ctx.stroke();
          // Four stylized calligraphic seal marks in the cardinal quadrants
          const marks = isReverse ? ['寶', '通', '元', '開'] : ['開', '元', '通', '寶'];
          ctx.font = '700 26px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(marks[0], cx, cy - rOuter * 0.60);
          ctx.fillText(marks[1], cx, cy + rOuter * 0.60);
          ctx.fillText(marks[2], cx - rOuter * 0.60, cy);
          ctx.fillText(marks[3], cx + rOuter * 0.60, cy);
        });
      } else if (id === 'wheat') {
        emboss(() => {
          if (!isReverse) {
            ctx.beginPath();
            ctx.arc(cx, cy - 12, 24, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(cx - 28, cy + 44);
            ctx.quadraticCurveTo(cx - 22, cy + 14, cx, cy + 12);
            ctx.quadraticCurveTo(cx + 22, cy + 14, cx + 28, cy + 44);
            ctx.closePath();
            ctx.fill();
            ctx.font = '600 13px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('1909', cx + 44, cy + 18);
            drawCurvedText('IN GOD WE TRUST', rOuter * 0.78, -Math.PI * 0.85, Math.PI * 0.70, 11);
          } else {
            // Iconic twin curved Wheat Ears framing ONE CENT
            ctx.lineWidth = 3.6;
            for (const side of [-1, 1]) {
              ctx.beginPath();
              ctx.arc(cx, cy, rOuter * 0.68, side < 0 ? Math.PI * 0.68 : -Math.PI * 0.36, side < 0 ? Math.PI * 1.36 : Math.PI * 0.32);
              ctx.stroke();
              for (let g = 0; g < 7; g++) {
                const a = side < 0 ? Math.PI * 0.75 + g * 0.095 : -Math.PI * 0.25 + g * 0.095;
                const gx = cx + Math.cos(a) * (rOuter * 0.68);
                const gy = cy + Math.sin(a) * (rOuter * 0.68);
                ctx.beginPath();
                ctx.ellipse(gx, gy, 7.5, 3.2, a + Math.PI * 0.35 * side, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.font = '700 22px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('ONE', cx, cy - 10);
            ctx.fillText('CENT', cx, cy + 16);
          }
        });
      } else if (id === 'mercury') {
        emboss(() => {
          if (!isReverse) {
            // Winged-Cap Liberty Dime ("Mercury Dime")
            ctx.beginPath();
            ctx.arc(cx - 4, cy - 6, 26, 0, Math.PI * 2);
            ctx.fill();
            // Sweeping temple wing on cap
            ctx.beginPath();
            ctx.moveTo(cx + 8, cy - 12);
            ctx.quadraticCurveTo(cx + 42, cy - 36, cx + 56, cy - 12);
            ctx.quadraticCurveTo(cx + 34, cy - 2, cx + 10, cy + 4);
            ctx.closePath();
            ctx.fill();
            ctx.font = '600 14px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('1942', cx, cy + 56);
            drawCurvedText('LIBERTY', rOuter * 0.78, -Math.PI * 0.78, Math.PI * 0.56, 14);
          } else {
            // Vertical bundle + olive branch
            ctx.fillRect(cx - 8, cy - 46, 16, 92);
            ctx.lineWidth = 3.0;
            ctx.beginPath();
            ctx.moveTo(cx - 28, cy + 28);
            ctx.quadraticCurveTo(cx + 6, cy, cx + 28, cy - 30);
            ctx.stroke();
            drawCurvedText('ONE DIME', rOuter * 0.78, Math.PI * 0.25, Math.PI * 0.50, 14);
          }
        });
      } else if (id === 'morgan') {
        emboss(() => {
          if (!isReverse) {
            // Radiant Crowned Liberty & Sunbeams
            for (let b = 0; b < 9; b++) {
              const a = -Math.PI * 0.88 + (b / 8) * Math.PI * 0.76;
              ctx.lineWidth = 2.6;
              ctx.beginPath();
              ctx.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
              ctx.lineTo(cx + Math.cos(a) * 76, cy + Math.sin(a) * 76);
              ctx.stroke();
            }
            ctx.beginPath();
            ctx.arc(cx, cy + 4, 28, 0, Math.PI * 2);
            ctx.fill();
            ctx.font = '600 15px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('1921', cx, cy + 62);
            for (let s = 0; s < 7; s++) {
              const a = Math.PI * 0.12 + (s / 6) * Math.PI * 0.76;
              drawStar(cx + Math.cos(a) * (rOuter * 0.79), cy + Math.sin(a) * (rOuter * 0.79), 4.6);
            }
          } else {
            // Heraldic Eagle + Wreath
            ctx.beginPath();
            ctx.moveTo(cx, cy + 24);
            ctx.quadraticCurveTo(cx - 32, cy - 4, cx - 64, cy - 34);
            ctx.quadraticCurveTo(cx - 24, cy - 34, cx, cy - 12);
            ctx.quadraticCurveTo(cx + 24, cy - 34, cx + 64, cy - 34);
            ctx.quadraticCurveTo(cx + 32, cy - 4, cx, cy + 24);
            ctx.closePath();
            ctx.fill();
            drawCurvedText('ONE DOLLAR', rOuter * 0.79, Math.PI * 0.20, Math.PI * 0.60, 14);
          }
        });
      } else if (id === 'scallop') {
        emboss(() => {
          // 12-petal scalloped foreign coin floral rosette + numeral
          ctx.lineWidth = 2.4;
          for (let p = 0; p < 12; p++) {
            const a = (p / 12) * Math.PI * 2;
            ctx.beginPath();
            ctx.ellipse(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44, 14, 6, a, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.font = '700 44px Georgia, serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isReverse ? '❀' : '10', cx, cy + 2);
        });
      } else if (id === 'owl') {
        // Ancient Athenian Silver Owl Tetradrachm (hand-struck imperfect!)
        emboss(() => {
          if (!isReverse) {
            // Iconic Wide-Eyed Owl + Olive Sprig + ΑΘΕ
            ctx.beginPath();
            ctx.ellipse(cx - 4, cy + 8, 24, 34, -0.14, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(cx - 10, cy - 28, 22, 0, Math.PI * 2);
            ctx.fill();
            // Owl eyes (cut-in circles)
            ctx.fillStyle = 'rgba(15, 18, 28, 0.58)';
            ctx.beginPath();
            ctx.arc(cx - 18, cy - 30, 5.5, 0, Math.PI * 2);
            ctx.arc(cx - 2, cy - 29, 5.5, 0, Math.PI * 2);
            ctx.fill();
            // Greek letters Α Θ Ε
            ctx.fillStyle = 'rgba(255, 252, 240, 0.78)';
            ctx.font = '700 18px Georgia, serif';
            ctx.textAlign = 'center';
            ctx.fillText('Α', cx + 44, cy - 26);
            ctx.fillText('Θ', cx + 46, cy + 2);
            ctx.fillText('Ε', cx + 42, cy + 30);
            // Tiny crescent moon top-left
            ctx.beginPath();
            ctx.arc(cx - 48, cy - 32, 11, 0.6, Math.PI * 1.5);
            ctx.lineWidth = 3.5;
            ctx.stroke();
          } else {
            // Crested Helmet Profile
            ctx.beginPath();
            ctx.arc(cx, cy - 6, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 6.0;
            ctx.beginPath();
            ctx.arc(cx - 6, cy - 12, 42, Math.PI * 0.82, Math.PI * 1.88);
            ctx.stroke();
          }
        });
      } else if (id === 'doubloon') {
        // Hammered Spanish Gold Doubloon / Piece of Eight (cob coin!)
        emboss(() => {
          // Bold Jerusalem Maritime Cross with crossbars + quadrant pellets
          ctx.lineWidth = 9.0;
          ctx.lineCap = 'square';
          ctx.beginPath();
          ctx.moveTo(cx, cy - 58);
          ctx.lineTo(cx, cy + 58);
          ctx.moveTo(cx - 58, cy);
          ctx.lineTo(cx + 58, cy);
          ctx.stroke();
          ctx.lineWidth = 4.5;
          for (const [tx, ty, horiz] of [[0, -56, true], [0, 56, true], [-56, 0, false], [56, 0, false]]) {
            ctx.beginPath();
            if (horiz) {
              ctx.moveTo(cx + tx - 14, cy + ty);
              ctx.lineTo(cx + tx + 14, cy + ty);
            } else {
              ctx.moveTo(cx + tx, cy + ty - 14);
              ctx.lineTo(cx + tx, cy + ty + 14);
            }
            ctx.stroke();
          }
          // Quadrant heraldic emblems (castles/dots)
          for (const [qx, qy] of [[-26, -26], [26, -26], [-26, 26], [26, 26]]) {
            ctx.beginPath();
            ctx.arc(cx + qx, cy + qy, 8, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      ctx.restore();

      // 5. Punch REAL transparent center holes for center-hole coins (Japanese 5-Yen & Ancient Cash Coin!)
      if (coinSpec.hole === 'circle') {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(cx, cy, rOuter * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (coinSpec.hole === 'square') {
        const hs = rOuter * 0.24;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillRect(cx - hs, cy - hs, hs * 2, hs * 2);
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Build custom 2D perimeter Shape for round, 12-sided, scalloped, or imperfect hand-struck coins
    const makeCoinPerimeterShape = (coinSpec, radius) => {
      const shape = new THREE.Shape();
      if (coinSpec.shape === 'dodecagon') {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + Math.PI / 12;
          const px = Math.cos(a) * radius;
          const py = Math.sin(a) * radius;
          if (k === 0) shape.moveTo(px, py);
          else shape.lineTo(px, py);
        }
        shape.closePath();
      } else if (coinSpec.shape === 'scallop') {
        const steps = 72;
        for (let k = 0; k <= steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          const rr = radius * (0.94 + 0.062 * Math.cos(a * 12));
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (k === 0) shape.moveTo(px, py);
          else shape.lineTo(px, py);
        }
        shape.closePath();
      } else if (coinSpec.shape === 'handStruck') {
        const steps = 48;
        const seed = coinSpec.seed || 1.7;
        for (let k = 0; k <= steps; k++) {
          const a = (k / steps) * Math.PI * 2;
          const rr = radius * (0.90 + 0.068 * Math.sin(2 * a + seed) + 0.048 * Math.cos(3 * a - seed * 1.4) + 0.025 * Math.sin(5 * a + seed * 2.1));
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (k === 0) shape.moveTo(px, py);
          else shape.lineTo(px, py);
        }
        shape.closePath();
      } else {
        shape.absarc(0, 0, radius, 0, Math.PI * 2, false);
      }

      if (coinSpec.hole === 'circle') {
        const hole = new THREE.Path();
        hole.absarc(0, 0, radius * 0.25, 0, Math.PI * 2, true);
        shape.holes.push(hole);
      } else if (coinSpec.hole === 'square') {
        const hs = radius * 0.24;
        const hole = new THREE.Path();
        hole.moveTo(-hs, -hs);
        hole.lineTo(hs, -hs);
        hole.lineTo(hs, hs);
        hole.lineTo(-hs, hs);
        hole.closePath();
        shape.holes.push(hole);
      } else if (coinSpec.bimetallic) {
        const hole = new THREE.Path();
        hole.absarc(0, 0, radius * (coinSpec.coreRatio || 0.64), 0, Math.PI * 2, true);
        shape.holes.push(hole);
      }
      return shape;
    };

    const buildCoinMesh = (coinSpec) => {
      const g = new THREE.Group();
      const R = coinSpec.radius;
      const thick = coinSpec.thickness;
      const outerPack = makeMetalMaterial(coinSpec.outerMetal);
      const bodyMats = [{ mat: outerPack.bodyMat, maxOp: outerPack.bodyOpacity }];
      const edgeMats = [{ mat: outerPack.edgeMat, baseColor: outerPack.baseEdgeColor, maxOp: outerPack.edgeOpacity }];

      // 1. Main outer 3D coin body (extruded along Z with soft beveled rim)
      const outerShape = makeCoinPerimeterShape(coinSpec, R);
      const outerGeo = new THREE.ExtrudeGeometry(outerShape, {
        depth: thick,
        bevelEnabled: true,
        bevelThickness: thick * 0.24,
        bevelSize: R * 0.032,
        bevelSegments: 2,
        curveSegments: 32,
      });
      outerGeo.translate(0, 0, -thick * 0.5);
      const outerMesh = new THREE.Mesh(outerGeo, outerPack.bodyMat);
      g.add(outerMesh);

      // Subtle milled rim wireframe accent along silhouette edge
      const rimLines = new THREE.LineSegments(new THREE.EdgesGeometry(outerGeo, 32), outerPack.edgeMat);
      g.add(rimLines);

      // 2. Bi-Metallic Inner Coin Core ("coin in the middle"!)
      if (coinSpec.bimetallic) {
        const innerPack = makeMetalMaterial(coinSpec.innerMetal);
        bodyMats.push({ mat: innerPack.bodyMat, maxOp: innerPack.bodyOpacity });
        edgeMats.push({ mat: innerPack.edgeMat, baseColor: innerPack.baseEdgeColor, maxOp: innerPack.edgeOpacity });

        const coreR = R * (coinSpec.coreRatio || 0.64);
        const coreGeo = new THREE.CylinderGeometry(coreR, coreR, thick * 1.18, 32);
        coreGeo.rotateX(Math.PI * 0.5);
        const coreMesh = new THREE.Mesh(coreGeo, innerPack.bodyMat);
        g.add(coreMesh);

        // Delicate seam highlight ring where inner coin meets outer ring
        const seamGeo = new THREE.TorusGeometry(coreR, 0.011, 6, 36);
        const seamFront = new THREE.Mesh(seamGeo, innerPack.bodyMat);
        seamFront.position.z = thick * 0.62;
        const seamBack = new THREE.Mesh(seamGeo, innerPack.bodyMat);
        seamBack.position.z = -thick * 0.62;
        g.add(seamFront, seamBack);
      }

      // 3. Embossed Obverse & Reverse Face Planes (offset cleanly outside bevel for zero Z-fighting)
      const faceSpan = R * 2.16;
      const faceGeo = new THREE.PlaneGeometry(faceSpan, faceSpan);
      const obvTex = createCoinFaceTexture(coinSpec, false);
      const revTex = createCoinFaceTexture(coinSpec, true);

      const obvMat = new THREE.MeshStandardMaterial({
        map: obvTex,
        metalness: 0.52,
        roughness: 0.34,
        transparent: true,
        opacity: 0.0,
        alphaTest: 0.03,
        depthWrite: false,
      });
      const revMat = new THREE.MeshStandardMaterial({
        map: revTex,
        metalness: 0.52,
        roughness: 0.34,
        transparent: true,
        opacity: 0.0,
        alphaTest: 0.03,
        depthWrite: false,
      });

      const zFace = thick * 0.74 + 0.008;
      const obvMesh = new THREE.Mesh(faceGeo, obvMat);
      obvMesh.position.z = zFace;
      const revMesh = new THREE.Mesh(faceGeo, revMat);
      revMesh.position.z = -zFace;
      revMesh.rotation.y = Math.PI;
      g.add(obvMesh, revMesh);

      return {
        group: g,
        bodyMats,
        edgeMats,
        faceMats: [obvMat, revMat],
      };
    };

    // 14 Curated Rare & World Coins (NO paper bills!)
    const coinCatalog = [
      // Classic Rare US Coins
      { key: 'buffalo',  category: 'classic',   shape: 'round',      outerMetal: 'silverNickel', bimetallic: false, radius: 0.72, thickness: 0.075, scale: 1.00, seed: 1.1 },
      { key: 'sba',      category: 'classic',   shape: 'round',      outerMetal: 'pewter',       bimetallic: false, radius: 0.78, thickness: 0.080, scale: 1.04, seed: 2.3 },
      { key: 'wheat',    category: 'classic',   shape: 'round',      outerMetal: 'copper',       bimetallic: false, radius: 0.64, thickness: 0.068, scale: 0.94, seed: 3.4 },
      { key: 'mercury',  category: 'classic',   shape: 'round',      outerMetal: 'silverNickel', bimetallic: false, radius: 0.60, thickness: 0.062, scale: 0.90, seed: 4.5 },
      { key: 'morgan',   category: 'classic',   shape: 'round',      outerMetal: 'pewter',       bimetallic: false, radius: 0.88, thickness: 0.092, scale: 1.10, seed: 5.6 },
      // Bi-Metallic "Coin in the Middle" World Coins
      { key: 'euro2',    category: 'bimetallic', shape: 'round',     outerMetal: 'silverNickel', innerMetal: 'brass',        bimetallic: true, coreRatio: 0.64, radius: 0.78, thickness: 0.082, scale: 1.04, seed: 6.7 },
      { key: 'toonie',   category: 'bimetallic', shape: 'round',     outerMetal: 'pewter',       innerMetal: 'bronzeGold',   bimetallic: true, coreRatio: 0.62, radius: 0.82, thickness: 0.084, scale: 1.06, seed: 7.8 },
      { key: 'peso10',   category: 'bimetallic', shape: 'round',     outerMetal: 'bronzeGold',   innerMetal: 'silverNickel', bimetallic: true, coreRatio: 0.65, radius: 0.84, thickness: 0.086, scale: 1.08, seed: 8.9 },
      { key: 'pound12',  category: 'bimetallic', shape: 'dodecagon', outerMetal: 'brass',        innerMetal: 'silverNickel', bimetallic: true, coreRatio: 0.60, radius: 0.76, thickness: 0.086, scale: 1.02, seed: 9.2 },
      // Center-Holed & Scalloped Foreign Coins
      { key: 'yen5',     category: 'shaped',    shape: 'round',      hole: 'circle', outerMetal: 'brass',     bimetallic: false, radius: 0.74, thickness: 0.072, scale: 1.02, seed: 10.4 },
      { key: 'cash',     category: 'shaped',    shape: 'round',      hole: 'square', outerMetal: 'verdigris', bimetallic: false, radius: 0.80, thickness: 0.078, scale: 1.05, seed: 11.5 },
      { key: 'scallop',  category: 'shaped',    shape: 'scallop',    outerMetal: 'brass',        bimetallic: false, radius: 0.76, thickness: 0.074, scale: 1.02, seed: 12.6 },
      // Imperfect Hand-Struck Ancient Coins
      { key: 'owl',      category: 'ancient',   shape: 'handStruck', outerMetal: 'pewter',       bimetallic: false, radius: 0.80, thickness: 0.105, scale: 1.05, seed: 13.7 },
      { key: 'doubloon', category: 'ancient',   shape: 'handStruck', outerMetal: 'antiqueGold',  bimetallic: false, radius: 0.84, thickness: 0.098, scale: 1.08, seed: 14.8 },
    ];

    this.looseCoins = [];
    this.looseTargetActive = 7;
    this._looseSpawnSeq = 0;

    for (let i = 0; i < coinCatalog.length; i++) {
      const spec = coinCatalog[i];
      const built = buildCoinMesh(spec);

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      root.add(built.group);
      root.scale.setScalar(spec.scale);
      root.visible = false;
      this.looseChangeGroup.add(root);

      const sSignX = i % 2 === 0 ? 1 : -1;
      const sSignY = i % 3 === 0 ? -1 : 1;
      const sSignZ = i % 4 < 2 ? 1 : -1;

      this.looseCoins.push({
        id: i,
        key: spec.key,
        category: spec.category,
        root,
        bodyMats: built.bodyMats,
        edgeMats: built.edgeMats,
        faceMats: built.faceMats,
        x: 0,
        y: 0,
        z: (Math.random() - 0.5) * 1.6,
        vx: 0.2,
        vy: 0.1,
        speed: 0.20 + Math.random() * 0.15,
        radius: (spec.radius + 0.24) * spec.scale,
        wanderFreq: 0.11 + Math.random() * 0.10,
        phase: Math.random() * Math.PI * 2,
        edgeFade: 1.0,
        baseRotX: (Math.random() - 0.5) * 0.7,
        baseRotY: Math.random() * Math.PI * 2,
        baseRotZ: (Math.random() - 0.5) * 0.6,
        spinX: sSignX * (0.14 + Math.random() * 0.14),
        spinY: sSignY * (0.28 + Math.random() * 0.22),
        spinZ: sSignZ * (0.09 + Math.random() * 0.10),
        flipPeriod: 14.0 + (i % 5) * 2.6 + Math.random() * 4.5,
        flipOffset: i * 2.9 + Math.random() * 4.0,
        flipDir: i % 2 === 0 ? 1 : -1,
        state: 'dormant',
        age: 0,
        fadeInDur: 4.0,
        holdDur: 21.0 + Math.random() * 10.0,
        fadeOutDur: 4.4,
        presence: 0.0,
        lastHiddenSeq: -100 + i,
      });
    }

    for (let s = 0; s < this.looseTargetActive; s++) {
      this._spawnNextLooseCoin(true, s);
    }

    this.looseChangeGroup.visible = false;
    this.scene.add(this.looseChangeGroup);
    return this.looseChangeGroup;
  },

  update({ dt: safeDt, t, weight: wLoose, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const activeCoins = [];
    for (let i = 0; i < this.looseCoins.length; i++) {
      const cn = this.looseCoins[i];
      if (cn.state !== 'active') {
        cn.root.visible = false;
        continue;
      }
      cn.age += safeDt;
      const totalLife = cn.fadeInDur + cn.holdDur + cn.fadeOutDur;
      if (cn.age >= totalLife) {
        cn.state = 'dormant';
        cn.presence = 0.0;
        cn.root.visible = false;
        this._looseSpawnSeq += 1;
        cn.lastHiddenSeq = this._looseSpawnSeq;
        continue;
      }
      if (cn.age < cn.fadeInDur) {
        cn.presence = THREE.MathUtils.smootherstep(cn.age / cn.fadeInDur, 0.0, 1.0);
      } else if (cn.age > cn.fadeInDur + cn.holdDur) {
        const outFrac = (cn.age - (cn.fadeInDur + cn.holdDur)) / cn.fadeOutDur;
        cn.presence = 1.0 - THREE.MathUtils.smootherstep(outFrac, 0.0, 1.0);
      } else {
        cn.presence = 1.0;
      }
      activeCoins.push(cn);
    }

    while (activeCoins.length < this.looseTargetActive) {
      const beforeLen = activeCoins.length;
      this._spawnNextLooseCoin(false, 0);
      const refreshed = this.looseCoins.filter((c) => c.state === 'active');
      if (refreshed.length <= beforeLen) break;
      activeCoins.length = 0;
      for (let r = 0; r < refreshed.length; r++) activeCoins.push(refreshed[r]);
    }

    const wanderHalfW = 7.2 * stageScaleX;
    const wanderHalfH = 3.6;
    this._stepFreeWandering(
      activeCoins,
      safeDt,
      t,
      wanderHalfW,
      wanderHalfH,
      0.78,
      hasBgMoon,
      bgMoonWorldX,
      bgMoonWorldY
    );

    const baseZ = -6.7;
    for (let i = 0; i < activeCoins.length; i++) {
      const cn = activeCoins[i];
      const vis = wLoose * cn.presence * cn.edgeFade;
      cn.root.visible = vis > 0.004;
      if (!cn.root.visible) continue;

      cn.root.position.set(
        cn.x,
        cn.y,
        baseZ + cn.z + Math.sin(t * 0.11 + cn.phase) * 0.28
      );

      for (let m = 0; m < cn.bodyMats.length; m++) {
        cn.bodyMats[m].mat.opacity = vis * cn.bodyMats[m].maxOp;
      }
      for (let e = 0; e < cn.edgeMats.length; e++) {
        cn.edgeMats[e].mat.opacity = vis * cn.edgeMats[e].maxOp;
        cn.edgeMats[e].mat.color.copy(cn.edgeMats[e].baseColor).lerp(this._curRim, 0.22);
      }
      for (let f = 0; f < cn.faceMats.length; f++) {
        cn.faceMats[f].opacity = vis * 0.86;
      }

      // Weightless 3D tumbling + periodic slow coin-flip showing both obverse & reverse faces
      const flipPos = (t + cn.flipOffset) % cn.flipPeriod;
      const flipIdx = Math.floor((t + cn.flipOffset) / cn.flipPeriod);
      const flipDur = 3.0;
      let flipExtra = flipIdx * Math.PI;
      if (flipPos < flipDur) {
        flipExtra += THREE.MathUtils.smootherstep(flipPos / flipDur, 0.0, 1.0) * Math.PI;
      }
      flipExtra *= cn.flipDir;

      cn.root.rotation.set(
        cn.baseRotX + Math.sin(t * cn.spinX + cn.phase) * 0.58 + flipExtra * 0.32,
        cn.baseRotY + t * cn.spinY + flipExtra * 0.92,
        cn.baseRotZ + Math.sin(t * cn.spinZ + cn.phase * 1.4) * 0.35
      );
    }
  },
};
