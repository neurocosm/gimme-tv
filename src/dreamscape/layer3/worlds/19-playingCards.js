import * as THREE from 'three';

export default {
  id: 19,
  rootProp: "arcanaGroup",

  init() {
    this.arcanaGroup = new THREE.Group();
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // Paper-thin flat rounded-rectangle outline & single flat card plane (zero 3D slab thickness)
    const cardW = 1.24;
    const cardH = 1.78;
    const cardR = 0.12;
    const makeRoundedRectShape = (w, h, r) => {
      const hw = w * 0.5;
      const hh = h * 0.5;
      const s = new THREE.Shape();
      s.moveTo(-hw + r, -hh);
      s.lineTo(hw - r, -hh);
      s.quadraticCurveTo(hw, -hh, hw, -hh + r);
      s.lineTo(hw, hh - r);
      s.quadraticCurveTo(hw, hh, hw - r, hh);
      s.lineTo(-hw + r, hh);
      s.quadraticCurveTo(-hw, hh, -hw, hh - r);
      s.lineTo(-hw, -hh + r);
      s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      return s;
    };

    const rimShape = makeRoundedRectShape(cardW, cardH, cardR);
    const rimPts2D = rimShape.getSpacedPoints(56);
    const rimPts3D = rimPts2D.map((pt) => new THREE.Vector3(pt.x, pt.y, 0.0));
    const rimLineGeo = new THREE.BufferGeometry().setFromPoints(rimPts3D);

    const facePlaneGeo = new THREE.PlaneGeometry(cardW, cardH);

    // Crisp vector Bezier suit renderer (Hearts, Diamonds, Spades, Clubs — identical on every OS/browser)
    const drawSuitPath = (ctx, suit, cx, cy, size) => {
      ctx.beginPath();
      if (suit === 'hearts') {
        const topY = cy - size * 0.24;
        ctx.moveTo(cx, cy + size * 0.62);
        ctx.bezierCurveTo(cx - size * 0.12, cy + size * 0.42, cx - size * 0.62, cy + size * 0.12, cx - size * 0.62, topY);
        ctx.bezierCurveTo(cx - size * 0.62, cy - size * 0.66, cx - size * 0.08, cy - size * 0.66, cx, cy - size * 0.28);
        ctx.bezierCurveTo(cx + size * 0.08, cy - size * 0.66, cx + size * 0.62, cy - size * 0.66, cx + size * 0.62, topY);
        ctx.bezierCurveTo(cx + size * 0.62, cy + size * 0.12, cx + size * 0.12, cy + size * 0.42, cx, cy + size * 0.62);
        ctx.closePath();
      } else if (suit === 'diamonds') {
        ctx.moveTo(cx, cy - size * 0.66);
        ctx.quadraticCurveTo(cx + size * 0.24, cy - size * 0.22, cx + size * 0.56, cy);
        ctx.quadraticCurveTo(cx + size * 0.24, cy + size * 0.22, cx, cy + size * 0.66);
        ctx.quadraticCurveTo(cx - size * 0.24, cy + size * 0.22, cx - size * 0.56, cy);
        ctx.quadraticCurveTo(cx - size * 0.24, cy - size * 0.22, cx, cy - size * 0.66);
        ctx.closePath();
      } else if (suit === 'spades') {
        // Inverted heart blade + tapered royal stem base
        ctx.moveTo(cx, cy - size * 0.66);
        ctx.bezierCurveTo(cx + size * 0.14, cy - size * 0.42, cx + size * 0.60, cy - size * 0.10, cx + size * 0.60, cy + size * 0.18);
        ctx.bezierCurveTo(cx + size * 0.60, cy + size * 0.46, cx + size * 0.18, cy + size * 0.48, cx + size * 0.09, cy + size * 0.26);
        ctx.quadraticCurveTo(cx + size * 0.12, cy + size * 0.48, cx + size * 0.26, cy + size * 0.64);
        ctx.lineTo(cx - size * 0.26, cy + size * 0.64);
        ctx.quadraticCurveTo(cx - size * 0.12, cy + size * 0.48, cx - size * 0.09, cy + size * 0.26);
        ctx.bezierCurveTo(cx - size * 0.18, cy + size * 0.48, cx - size * 0.60, cy + size * 0.46, cx - size * 0.60, cy + size * 0.18);
        ctx.bezierCurveTo(cx - size * 0.60, cy - size * 0.10, cx - size * 0.14, cy - size * 0.42, cx, cy - size * 0.66);
        ctx.closePath();
      } else {
        // Clubs: 3 sculpted trefoil lobes + tapered royal base
        const r = size * 0.285;
        ctx.arc(cx, cy - size * 0.28, r, 0, Math.PI * 2);
        ctx.moveTo(cx - size * 0.30 + r, cy + size * 0.10);
        ctx.arc(cx - size * 0.30, cy + size * 0.10, r, 0, Math.PI * 2);
        ctx.moveTo(cx + size * 0.30 + r, cy + size * 0.10);
        ctx.arc(cx + size * 0.30, cy + size * 0.10, r, 0, Math.PI * 2);
        ctx.moveTo(cx, cy + size * 0.06);
        ctx.lineTo(cx + size * 0.24, cy + size * 0.64);
        ctx.lineTo(cx - size * 0.24, cy + size * 0.64);
        ctx.closePath();
      }
    };

    const fillSuitStyled = (ctx, suit, cx, cy, size, isRed, isHero) => {
      ctx.save();
      drawSuitPath(ctx, suit, cx, cy, size);
      const grad = ctx.createLinearGradient(cx - size * 0.5, cy - size * 0.6, cx + size * 0.5, cy + size * 0.6);
      if (isRed) {
        grad.addColorStop(0.0, 'rgba(255, 72, 102, 0.90)');
        grad.addColorStop(0.5, 'rgba(220, 24, 62, 0.86)');
        grad.addColorStop(1.0, 'rgba(154, 14, 42, 0.90)');
      } else {
        grad.addColorStop(0.0, 'rgba(42, 48, 64, 0.90)');
        grad.addColorStop(0.5, 'rgba(14, 17, 26, 0.92)');
        grad.addColorStop(1.0, 'rgba(4, 6, 10, 0.94)');
      }
      ctx.fillStyle = grad;
      ctx.fill();

      // Luminous rim outline so both crimson & obsidian suits stay jewel-crisp over dark or bright backdrops
      ctx.lineWidth = isHero ? 3.2 : 1.6;
      ctx.strokeStyle = isRed
        ? 'rgba(255, 214, 220, 0.72)'
        : 'rgba(248, 230, 188, 0.88)';
      ctx.stroke();

      // Subtle glossy specular crescent glint on the hero emblem
      if (isHero) {
        ctx.save();
        ctx.clip();
        const spec = ctx.createLinearGradient(cx - size * 0.6, cy - size * 0.6, cx + size * 0.2, cy + size * 0.2);
        spec.addColorStop(0.0, 'rgba(255, 255, 255, 0.30)');
        spec.addColorStop(0.55, 'rgba(255, 255, 255, 0.05)');
        spec.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
        ctx.fillStyle = spec;
        ctx.fillRect(cx - size, cy - size, size * 2, size * 2);
        ctx.restore();
      }
      ctx.restore();
    };

    const roundedRectPath2D = (ctx, x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    // High-resolution procedural translucent glass playing card face CanvasTexture
    const createCardFaceTexture = (rank, suit) => {
      const W = 320;
      const H = 448;
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, W, H);

      const isRed = suit === 'hearts' || suit === 'diamonds';

      // Soft translucent frosted-glass card silhouette wash
      ctx.save();
      roundedRectPath2D(ctx, 6, 6, W - 12, H - 12, 28);
      const glassGrad = ctx.createLinearGradient(0, 0, W, H);
      glassGrad.addColorStop(0.0, 'rgba(255, 252, 246, 0.26)');
      glassGrad.addColorStop(0.45, 'rgba(235, 242, 255, 0.11)');
      glassGrad.addColorStop(1.0, 'rgba(248, 232, 200, 0.20)');
      ctx.fillStyle = glassGrad;
      ctx.fill();

      // Subtle diagonal glass reflection sheen streak
      ctx.clip();
      const sheen = ctx.createLinearGradient(0, 40, W, H - 80);
      sheen.addColorStop(0.0, 'rgba(255,255,255,0.0)');
      sheen.addColorStop(0.42, 'rgba(255,255,255,0.14)');
      sheen.addColorStop(0.50, 'rgba(255,255,255,0.03)');
      sheen.addColorStop(1.0, 'rgba(255,255,255,0.0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Outer beveled glass border + delicate inner filigree hairline frame
      roundedRectPath2D(ctx, 8, 8, W - 16, H - 16, 26);
      ctx.strokeStyle = 'rgba(252, 238, 208, 0.72)';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      roundedRectPath2D(ctx, 20, 20, W - 40, H - 40, 18);
      ctx.strokeStyle = isRed
        ? 'rgba(255, 168, 182, 0.42)'
        : 'rgba(240, 224, 184, 0.44)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Subtle translucent ornamental halo ring behind the center suit
      ctx.save();
      ctx.strokeStyle = isRed
        ? 'rgba(255, 180, 194, 0.34)'
        : 'rgba(248, 230, 188, 0.36)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.5, 92, 0, Math.PI * 2);
      ctx.stroke();
      if (rank === 'A') {
        // Ornate rotated diamond halo for Aces
        ctx.beginPath();
        ctx.moveTo(W * 0.5, H * 0.5 - 114);
        ctx.lineTo(W * 0.5 + 88, H * 0.5);
        ctx.lineTo(W * 0.5, H * 0.5 + 114);
        ctx.lineTo(W * 0.5 - 88, H * 0.5);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      // Corner indices helper (top-left upright & bottom-right inverted 180 deg)
      const drawCorner = () => {
        ctx.font = '700 48px Georgia, "Times New Roman", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isRed ? 'rgba(235, 34, 72, 0.94)' : 'rgba(16, 20, 30, 0.95)';
        ctx.strokeStyle = isRed ? 'rgba(255, 218, 224, 0.72)' : 'rgba(248, 232, 194, 0.90)';
        ctx.lineWidth = 2.0;
        ctx.strokeText(rank, 54, 62);
        ctx.fillText(rank, 54, 62);
        fillSuitStyled(ctx, suit, 54, 108, 23, isRed, false);
      };

      drawCorner();
      ctx.save();
      ctx.translate(W, H);
      ctx.rotate(Math.PI);
      drawCorner();
      ctx.restore();

      // Large sculptural center suit emblem
      fillSuitStyled(ctx, suit, W * 0.5, H * 0.5, 88, isRed, true);

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // 8 Paper-thin translucent playing cards (A, K, Q, J x Hearts, Diamonds, Spades, Clubs)
    // Varied natural sizes, varied random angles, free-wandering trajectories & occasional weightless flat flips
    const cardDeckSpec = [
      { rank: 'A', suit: 'spades',   scale: 1.16 },
      { rank: 'K', suit: 'hearts',   scale: 0.86 },
      { rank: 'Q', suit: 'diamonds', scale: 1.04 },
      { rank: 'J', suit: 'clubs',    scale: 0.78 },
      { rank: 'A', suit: 'hearts',   scale: 0.94 },
      { rank: 'K', suit: 'clubs',    scale: 1.12 },
      { rank: 'Q', suit: 'spades',   scale: 0.82 },
      { rank: 'J', suit: 'diamonds', scale: 1.00 },
    ];

    this.arcanaCards = [];
    this.arcanaFaceMats = [];
    this.arcanaRimMats = [];

    for (let i = 0; i < cardDeckSpec.length; i++) {
      const spec = cardDeckSpec[i];
      const tex = createCardFaceTexture(spec.rank, spec.suit);
      // Unlit flat translucent material so cards always read crisp and paper-thin (never shaded like a 3D block)
      const faceMat = new THREE.MeshBasicMaterial({
        map: tex,
        color: 0xffffff,
        side: THREE.FrontSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      this.arcanaFaceMats.push(faceMat);

      const rimMat = new THREE.LineBasicMaterial({
        color: 0xf7e3b5,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      this.arcanaRimMats.push(rimMat);

      const root = new THREE.Group();
      root.rotation.order = 'ZYX';

      // Razor-coplanar front & reverse faces (zero thickness, zero card back, A/K/Q/J readable on both sides when flipped)
      const frontFace = new THREE.Mesh(facePlaneGeo, faceMat);
      frontFace.position.z = 0.0005;
      root.add(frontFace);

      const backFace = new THREE.Mesh(facePlaneGeo, faceMat);
      backFace.position.z = -0.0005;
      backFace.rotation.y = Math.PI;
      root.add(backFace);

      const flatRim = new THREE.LineLoop(rimLineGeo, rimMat);
      root.add(flatRim);

      root.scale.setScalar(spec.scale);
      this.arcanaGroup.add(root);

      // Rejection-spaced organic starting scatter across the canvas (zero grid/rows)
      let sx = (Math.random() - 0.5) * 14.0;
      let sy = (Math.random() - 0.5) * 6.8;
      for (let attempt = 0; attempt < 28; attempt++) {
        let ok = true;
        for (let j = 0; j < this.arcanaCards.length; j++) {
          if (Math.hypot(sx - this.arcanaCards[j].x, sy - this.arcanaCards[j].y) < 3.1) {
            ok = false;
            break;
          }
        }
        if (ok) break;
        sx = (Math.random() - 0.5) * 14.4;
        sy = (Math.random() - 0.5) * 7.0;
      }

      const dirAng = Math.random() * Math.PI * 2;
      const speed = 0.22 + Math.random() * 0.18;
      this.arcanaCards.push({
        root,
        faceMat,
        rimMat,
        x: sx,
        y: sy,
        z: (Math.random() - 0.5) * 1.4,
        vx: Math.cos(dirAng) * speed,
        vy: Math.sin(dirAng) * speed,
        speed,
        baseScale: spec.scale,
        radius: 1.42 * spec.scale,
        baseAngleZ: (Math.random() - 0.5) * 1.15,
        tiltFreq: 0.12 + Math.random() * 0.10,
        tiltAmp: 0.14 + Math.random() * 0.14,
        wanderFreq: 0.13 + Math.random() * 0.12,
        phase: Math.random() * Math.PI * 2,
        // Staggered asynchronous flat flip cadence (~18..30s between flips, smooth ~2.8s flip duration)
        flipPeriod: 18.0 + i * 2.1 + Math.random() * 4.0,
        flipOffset: i * 3.7 + Math.random() * 6.0,
        flipDir: i % 2 === 0 ? 1 : -1,
      });
    }

    // 2 Pairs (4 total) of Proportionally Sized Frosted-Crystal Translucent Dice
    // Matched to the playing cards' frosted-glass aesthetic: 1 pair crimson-pip (Hearts/Diamonds)
    // and 1 pair obsidian-gold-pip (Spades/Clubs), wandering independently with moderate 3D spin & twirl.
    const dieSize = 0.44; // ~35% of cardW (1.24), true-to-scale beside standard playing cards
    const dieGeo = new THREE.BoxGeometry(dieSize, dieSize, dieSize);
    const dieEdgesGeo = new THREE.EdgesGeometry(dieGeo);

    const PIP_LAYOUTS = {
      1: [[0.50, 0.50]],
      2: [[0.285, 0.285], [0.715, 0.715]],
      3: [[0.285, 0.285], [0.50, 0.50], [0.715, 0.715]],
      4: [[0.285, 0.285], [0.715, 0.285], [0.285, 0.715], [0.715, 0.715]],
      5: [[0.285, 0.285], [0.715, 0.285], [0.50, 0.50], [0.285, 0.715], [0.715, 0.715]],
      6: [[0.285, 0.285], [0.715, 0.285], [0.285, 0.50], [0.715, 0.50], [0.285, 0.715], [0.715, 0.715]],
    };

    const createDieFaceTexture = (pips, isRed) => {
      const S = 256;
      const c = document.createElement('canvas');
      c.width = S;
      c.height = S;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, S, S);

      // Soft frosted crystal-glass face wash matching the playing cards
      ctx.save();
      roundedRectPath2D(ctx, 8, 8, S - 16, S - 16, 28);
      const glassGrad = ctx.createLinearGradient(0, 0, S, S);
      glassGrad.addColorStop(0.0, 'rgba(255, 252, 246, 0.29)');
      glassGrad.addColorStop(0.46, 'rgba(235, 242, 255, 0.13)');
      glassGrad.addColorStop(1.0, 'rgba(248, 232, 200, 0.22)');
      ctx.fillStyle = glassGrad;
      ctx.fill();

      // Subtle diagonal crystal glass bevel sheen
      ctx.save();
      ctx.clip();
      const sheen = ctx.createLinearGradient(0, 0, S * 0.78, S * 0.78);
      sheen.addColorStop(0.0, 'rgba(255, 255, 255, 0.18)');
      sheen.addColorStop(0.48, 'rgba(255, 255, 255, 0.02)');
      sheen.addColorStop(1.0, 'rgba(255, 248, 232, 0.08)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, S, S);
      ctx.restore();

      // Delicate inner champagne-gold pinstripe chamfer
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = 'rgba(248, 230, 188, 0.36)';
      ctx.stroke();
      ctx.restore();

      // Jewel-styled pips (crimson w/ rose-pearl rim or obsidian w/ warm gold rim)
      const coords = PIP_LAYOUTS[pips] || PIP_LAYOUTS[1];
      const baseR = pips === 1 ? S * 0.112 : S * 0.086;
      for (let k = 0; k < coords.length; k++) {
        const px = coords[k][0] * S;
        const py = coords[k][1] * S;

        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, baseR, 0, Math.PI * 2);
        const pGrad = ctx.createLinearGradient(px - baseR, py - baseR, px + baseR, py + baseR);
        if (isRed) {
          pGrad.addColorStop(0.0, 'rgba(255, 76, 108, 0.94)');
          pGrad.addColorStop(0.5, 'rgba(220, 24, 62, 0.90)');
          pGrad.addColorStop(1.0, 'rgba(154, 14, 42, 0.94)');
        } else {
          pGrad.addColorStop(0.0, 'rgba(46, 54, 72, 0.92)');
          pGrad.addColorStop(0.5, 'rgba(14, 17, 26, 0.94)');
          pGrad.addColorStop(1.0, 'rgba(4, 6, 10, 0.96)');
        }
        ctx.fillStyle = pGrad;
        ctx.fill();

        ctx.lineWidth = pips === 1 ? 3.2 : 2.4;
        ctx.strokeStyle = isRed
          ? 'rgba(255, 218, 224, 0.80)'
          : 'rgba(248, 230, 188, 0.90)';
        ctx.stroke();

        // Tiny glossy specular crescent on each pip
        ctx.beginPath();
        ctx.arc(px - baseR * 0.28, py - baseR * 0.28, baseR * 0.26, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.fill();
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Authentic die face order for BoxGeometry [+X, -X, +Y, -Y, +Z, -Z]: opposite faces sum to 7
    const DIE_FACE_ORDER = [1, 6, 2, 5, 3, 4];
    const redDieTextures = DIE_FACE_ORDER.map((n) => createDieFaceTexture(n, true));
    const blackDieTextures = DIE_FACE_ORDER.map((n) => createDieFaceTexture(n, false));

    const diceSpec = [
      { isRed: true,  scale: 1.06 },
      { isRed: true,  scale: 0.92 },
      { isRed: false, scale: 1.00 },
      { isRed: false, scale: 0.88 },
    ];

    this.arcanaDice = [];
    const existingPositions = this.arcanaCards.map((c) => ({ x: c.x, y: c.y }));

    for (let i = 0; i < diceSpec.length; i++) {
      const spec = diceSpec[i];
      const texSet = spec.isRed ? redDieTextures : blackDieTextures;

      // Per-die face material array (shares textures, independent edgeFade opacity)
      const faceMats = texSet.map((tex) => new THREE.MeshBasicMaterial({
        map: tex,
        color: 0xffffff,
        side: THREE.FrontSide,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }));

      const edgeMat = new THREE.LineBasicMaterial({
        color: 0xf7e3b5,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';

      const cubeMesh = new THREE.Mesh(dieGeo, faceMats);
      root.add(cubeMesh);

      const cubeEdges = new THREE.LineSegments(dieEdgesGeo, edgeMat);
      root.add(cubeEdges);

      root.scale.setScalar(spec.scale);
      this.arcanaGroup.add(root);

      // Rejection-spaced organic starting scatter avoiding both cards and other dice
      let sx = (Math.random() - 0.5) * 14.0;
      let sy = (Math.random() - 0.5) * 6.8;
      for (let attempt = 0; attempt < 32; attempt++) {
        let ok = true;
        for (let j = 0; j < existingPositions.length; j++) {
          if (Math.hypot(sx - existingPositions[j].x, sy - existingPositions[j].y) < 2.45) {
            ok = false;
            break;
          }
        }
        if (ok) break;
        sx = (Math.random() - 0.5) * 14.4;
        sy = (Math.random() - 0.5) * 7.0;
      }
      existingPositions.push({ x: sx, y: sy });

      const dirAng = Math.random() * Math.PI * 2;
      const speed = 0.24 + Math.random() * 0.18;
      const sSignX = i % 2 === 0 ? 1 : -1;
      const sSignY = i < 2 ? 1 : -1;
      const sSignZ = (i === 1 || i === 2) ? 1 : -1;

      this.arcanaDice.push({
        root,
        faceMats,
        edgeMat,
        x: sx,
        y: sy,
        z: (Math.random() - 0.5) * 1.4,
        vx: Math.cos(dirAng) * speed,
        vy: Math.sin(dirAng) * speed,
        speed,
        baseScale: spec.scale,
        radius: 0.72 * spec.scale,
        wanderFreq: 0.14 + Math.random() * 0.12,
        phase: Math.random() * Math.PI * 2,
        // Moderate continuous 3-axis weightless spin + occasional graceful twirl flourish
        baseRotX: Math.random() * Math.PI * 2,
        baseRotY: Math.random() * Math.PI * 2,
        baseRotZ: Math.random() * Math.PI * 2,
        spinX: sSignX * (0.20 + Math.random() * 0.16),
        spinY: sSignY * (0.24 + Math.random() * 0.18),
        spinZ: sSignZ * (0.14 + Math.random() * 0.14),
        twirlPeriod: 15.0 + i * 2.4 + Math.random() * 4.0,
        twirlOffset: i * 4.1 + Math.random() * 5.0,
        twirlDir: i % 2 === 0 ? 1 : -1,
      });
    }

    // Unified wanderer pool so all 8 playing cards & 4 dice gracefully curve around each other
    this.arcanaWanderers = [...this.arcanaCards, ...this.arcanaDice];

    this.arcanaGroup.visible = false;
    this.scene.add(this.arcanaGroup);
    return this.arcanaGroup;
  },

  update({ dt: safeDt, t, weight: wArcana, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const wanderHalfW = 7.2 * stageScaleX;
    const wanderHalfH = 3.6;
    this._stepFreeWandering(
      this.arcanaWanderers,
      safeDt,
      t,
      wanderHalfW,
      wanderHalfH,
      0.60,
      hasBgMoon,
      bgMoonWorldX,
      bgMoonWorldY
    );

    const baseZ = -6.8;
    this._tmpColor.copy(this._eclipseGold).lerp(this._curRim, 0.28);

    for (let i = 0; i < this.arcanaCards.length; i++) {
      const card = this.arcanaCards[i];
      card.root.position.set(
        card.x,
        card.y,
        baseZ + card.z + Math.sin(t * 0.09 + card.phase) * 0.25
      );

      // Per-card translucent opacity + smooth edge fade-in/out when wrapping around the canvas
      const vis = wArcana * card.edgeFade;
      card.faceMat.opacity = vis * 0.80;
      card.rimMat.opacity = vis * 0.52;
      card.rimMat.color.copy(this._tmpColor);

      // Mostly flat-facing at varied tilted 2D angles, with an occasional crisp weightless paper-thin flip
      const cyclePos = (t + card.flipOffset) % card.flipPeriod;
      const flipIdx = Math.floor((t + card.flipOffset) / card.flipPeriod);
      const flipDur = 2.6;
      let flipAngle = (flipIdx % 2) * Math.PI;
      if (cyclePos < flipDur) {
        const pFlip = THREE.MathUtils.smootherstep(cyclePos / flipDur, 0.0, 1.0);
        flipAngle += pFlip * Math.PI;
      }
      flipAngle *= card.flipDir;

      const tiltZ = card.baseAngleZ + Math.sin(t * card.tiltFreq + card.phase) * card.tiltAmp;
      // Zero pitch (rotation.x = 0) keeps every card razor-flat with zero 3D perspective skew
      card.root.rotation.set(0.0, flipAngle, tiltZ);
    }

    // 4 Independently Wandering Frosted Crystal Dice (moderate continuous 3-axis spin + gentle periodic twirl)
    for (let i = 0; i < this.arcanaDice.length; i++) {
      const die = this.arcanaDice[i];
      die.root.position.set(
        die.x,
        die.y,
        baseZ + die.z + Math.cos(t * 0.11 + die.phase) * 0.28
      );

      const vis = wArcana * die.edgeFade;
      for (let f = 0; f < die.faceMats.length; f++) {
        die.faceMats[f].opacity = vis * 0.82;
      }
      die.edgeMat.opacity = vis * 0.56;
      die.edgeMat.color.copy(this._tmpColor);

      // Smooth occasional zero-G twirl flourish layered gently onto moderate continuous tumbling
      const twirlPos = (t + die.twirlOffset) % die.twirlPeriod;
      const twirlIdx = Math.floor((t + die.twirlOffset) / die.twirlPeriod);
      const twirlDur = 3.0;
      let twirlExtra = twirlIdx * Math.PI;
      if (twirlPos < twirlDur) {
        twirlExtra += THREE.MathUtils.smootherstep(twirlPos / twirlDur, 0.0, 1.0) * Math.PI;
      }
      twirlExtra *= die.twirlDir;

      die.root.rotation.set(
        die.baseRotX + t * die.spinX + twirlExtra * 0.45,
        die.baseRotY + t * die.spinY + twirlExtra * 0.85,
        die.baseRotZ + t * die.spinZ + Math.sin(t * 0.16 + die.phase) * 0.22
      );
    }
  },
};
