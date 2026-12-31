import * as THREE from 'three';

class WorldHelpers {
  _spawnNextParlorPiece(isInitial = false, initialSlot = 0) {
    const activePieces = this.parlorPieces.filter((p) => p.state === 'active');
    const dormant = this.parlorPieces.filter((p) => p.state === 'dormant');
    if (dormant.length === 0) return;

    // Maintain a balanced tabletop mix on screen: at least 1 D12, 2 jacks, 2 chess/checkers, 2 vintage tokens
    const counts = { d12: 0, jack: 0, board: 0, token: 0 };
    for (let i = 0; i < activePieces.length; i++) {
      counts[activePieces[i].category] = (counts[activePieces[i].category] || 0) + 1;
    }

    const desiredMin = { d12: 1, jack: 2, board: 2, token: 2 };
    const maxCap = { d12: 2, jack: 3, board: 3, token: 3 };

    let candidates = dormant.filter((p) => counts[p.category] < (desiredMin[p.category] || 0));
    if (candidates.length === 0) {
      candidates = dormant.filter((p) => counts[p.category] < (maxCap[p.category] || 3));
    }
    if (candidates.length === 0) candidates = dormant;

    // Prefer pieces that have rested longest so every single one of the 17 pieces gets equal spotlight
    candidates.sort((a, b) => a.lastHiddenSeq - b.lastHiddenSeq);
    const pickSpan = Math.min(3, candidates.length);
    const chosen = candidates[Math.floor(Math.random() * pickSpan)];

    // Find an open, uncrowded spot away from all currently visible pieces
    let sx = (Math.random() - 0.5) * 12.6;
    let sy = (Math.random() - 0.5) * 6.0;
    for (let attempt = 0; attempt < 30; attempt++) {
      let ok = true;
      for (let j = 0; j < activePieces.length; j++) {
        if (Math.hypot(sx - activePieces[j].x, sy - activePieces[j].y) < 2.9) {
          ok = false;
          break;
        }
      }
      if (ok) break;
      sx = (Math.random() - 0.5) * 13.0;
      sy = (Math.random() - 0.5) * 6.2;
    }

    const dirAng = Math.random() * Math.PI * 2;
    const speed = 0.21 + Math.random() * 0.16;
    chosen.x = sx;
    chosen.y = sy;
    chosen.z = (Math.random() - 0.5) * 1.5;
    chosen.vx = Math.cos(dirAng) * speed;
    chosen.vy = Math.sin(dirAng) * speed;
    chosen.speed = speed;
    chosen.state = 'active';
    chosen.holdDur = 19.0 + Math.random() * 11.0;
    chosen.age = isInitial ? (initialSlot * 3.1 + Math.random() * 2.0) : 0.0;
    chosen.presence = isInitial ? THREE.MathUtils.smoothstep(chosen.age, 0.0, chosen.fadeInDur) : 0.0;
    chosen.edgeFade = 1.0;
  }
}
const HELPER_NAMES = Object.getOwnPropertyNames(WorldHelpers.prototype).filter((n) => n !== 'constructor');

export default {
  id: 23,
  rootProp: "parlorGroup",

  init() {
    for (let hi = 0; hi < HELPER_NAMES.length; hi++) {
      const hn = HELPER_NAMES[hi];
      this[hn] = WorldHelpers.prototype[hn];
    }
    this.parlorGroup = new THREE.Group();
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    const FINISH_PRESETS = {
      brass: {
        color: 0xdcb264,
        emissive: 0x5c3e14,
        specular: 0xfff2cc,
        shininess: 94,
        edgeColor: 0xfae3aa,
        bodyOpacity: 0.44,
        edgeOpacity: 0.62,
      },
      pewter: {
        color: 0xbcc2cc,
        emissive: 0x3b404a,
        specular: 0xf7f0e4,
        shininess: 88,
        edgeColor: 0xebe3d5,
        bodyOpacity: 0.46,
        edgeOpacity: 0.64,
      },
      alabaster: {
        color: 0xf0e6d2,
        emissive: 0x5d503c,
        specular: 0xfffbf0,
        shininess: 82,
        edgeColor: 0xf7e3b5,
        bodyOpacity: 0.44,
        edgeOpacity: 0.60,
      },
      obsidian: {
        color: 0x262e3f,
        emissive: 0x181f2e,
        specular: 0xd0d8e6,
        shininess: 108,
        edgeColor: 0xf5dc9e,
        bodyOpacity: 0.56,
        edgeOpacity: 0.72,
      },
      ruby: {
        color: 0xb92642,
        emissive: 0x4e0d1a,
        specular: 0xffd4de,
        shininess: 96,
        edgeColor: 0xffc8d2,
        bodyOpacity: 0.50,
        edgeOpacity: 0.66,
      },
    };

    const makePieceMaterials = (finishKey) => {
      const p = FINISH_PRESETS[finishKey] || FINISH_PRESETS.pewter;
      const bodyMat = new THREE.MeshPhongMaterial({
        color: p.color,
        emissive: p.emissive,
        specular: p.specular,
        shininess: p.shininess,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const edgeMat = new THREE.LineBasicMaterial({
        color: p.edgeColor,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      return {
        bodyMat,
        edgeMat,
        baseEdgeColor: new THREE.Color(p.edgeColor),
        bodyOpacity: p.bodyOpacity,
        edgeOpacity: p.edgeOpacity,
      };
    };

    const addPart = (parent, geo, bodyMat, edgeMat, edgeThreshold = 20) => {
      const mesh = new THREE.Mesh(geo, bodyMat);
      parent.add(mesh);
      if (edgeMat && edgeThreshold >= 0) {
        const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, edgeThreshold), edgeMat);
        mesh.add(edges);
      }
      return mesh;
    };

    // Shared D12 face number CanvasTextures (1..12 with authentic underline under 6 & 9)
    const d12LightTextures = {};
    const d12DarkTextures = {};
    const createD12NumberTexture = (num, isDarkBody) => {
      const S = 128;
      const c = document.createElement('canvas');
      c.width = S;
      c.height = S;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, S, S);

      // Subtle engraved pentagon inner hairline ring
      ctx.save();
      ctx.translate(S * 0.5, S * 0.5);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI * 0.5 + (i / 5) * Math.PI * 2;
        const rx = Math.cos(a) * S * 0.44;
        const ry = Math.sin(a) * S * 0.44;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.lineWidth = 2.0;
      ctx.strokeStyle = isDarkBody ? 'rgba(248, 226, 168, 0.34)' : 'rgba(130, 96, 48, 0.32)';
      ctx.stroke();

      ctx.font = '700 54px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isDarkBody ? 'rgba(255, 240, 202, 0.96)' : 'rgba(42, 30, 18, 0.92)';
      ctx.fillText(String(num), 0, 2);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = isDarkBody ? 'rgba(255, 214, 130, 0.55)' : 'rgba(255, 246, 224, 0.72)';
      ctx.strokeText(String(num), 0, 2);

      // Authentic RPG D12 orientation underline beneath 6 and 9
      if (num === 6 || num === 9) {
        ctx.beginPath();
        ctx.moveTo(-16, 30);
        ctx.lineTo(16, 30);
        ctx.lineWidth = 4.0;
        ctx.lineCap = 'round';
        ctx.strokeStyle = isDarkBody ? 'rgba(255, 232, 178, 0.92)' : 'rgba(56, 38, 20, 0.88)';
        ctx.stroke();
      }
      ctx.restore();

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    for (let n = 1; n <= 12; n++) {
      d12LightTextures[n] = createD12NumberTexture(n, false);
      d12DarkTextures[n] = createD12NumberTexture(n, true);
    }

    // Shared reusable primitives for jacks & D12
    const jackRodGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.86, 10);
    const jackHubGeo = new THREE.SphereGeometry(0.082, 10, 8);
    const jackKnobGeo = new THREE.SphereGeometry(0.094, 10, 8);
    const jackTipGeo = new THREE.ConeGeometry(0.050, 0.14, 10);
    const d12Geo = new THREE.DodecahedronGeometry(0.49, 0);
    const d12EdgesGeo = new THREE.EdgesGeometry(d12Geo, 15);
    const d12LabelGeo = new THREE.PlaneGeometry(0.32, 0.32);

    // Precompute exact 12 pentagonal face centers & outward normals directly from Three.js DodecahedronGeometry
    // and pair opposite faces so opposing numerals sum to 13 (1-12, 2-11, 3-10, 4-9, 5-8, 6-7)
    const d12Faces = [];
    {
      const posAttr = d12Geo.attributes.position;
      const vA = new THREE.Vector3();
      const vB = new THREE.Vector3();
      const vC = new THREE.Vector3();
      const e1 = new THREE.Vector3();
      const e2 = new THREE.Vector3();
      const triN = new THREE.Vector3();
      const triC = new THREE.Vector3();
      for (let i = 0; i < posAttr.count; i += 3) {
        vA.fromBufferAttribute(posAttr, i);
        vB.fromBufferAttribute(posAttr, i + 1);
        vC.fromBufferAttribute(posAttr, i + 2);
        e1.subVectors(vB, vA);
        e2.subVectors(vC, vA);
        triN.crossVectors(e1, e2).normalize();
        triC.copy(vA).add(vB).add(vC).multiplyScalar(1 / 3);
        let group = null;
        for (let g = 0; g < d12Faces.length; g++) {
          if (d12Faces[g].normal.dot(triN) > 0.985) {
            group = d12Faces[g];
            break;
          }
        }
        if (group) {
          group.center.add(triC);
          group.count += 1;
        } else {
          d12Faces.push({ normal: triN.clone(), center: triC.clone(), count: 1, num: 1 });
        }
      }
      for (let g = 0; g < d12Faces.length; g++) {
        d12Faces[g].center.divideScalar(d12Faces[g].count);
        d12Faces[g].normal.normalize();
      }
      const used = new Array(d12Faces.length).fill(false);
      let nextLow = 1;
      for (let g = 0; g < d12Faces.length; g++) {
        if (used[g]) continue;
        used[g] = true;
        d12Faces[g].num = nextLow;
        let oppIdx = -1;
        let minDot = 1.0;
        for (let h = g + 1; h < d12Faces.length; h++) {
          if (used[h]) continue;
          const d = d12Faces[g].normal.dot(d12Faces[h].normal);
          if (d < minDot) {
            minDot = d;
            oppIdx = h;
          }
        }
        if (oppIdx >= 0) {
          used[oppIdx] = true;
          d12Faces[oppIdx].num = 13 - nextLow;
        }
        nextLow += 1;
      }
    }

    // 1. Classic 6-Pronged Metal Jack (3 orthogonal arms, 4 ball-knob tips + 2 tapered finials)
    const buildJack = (mats) => {
      const g = new THREE.Group();
      const rodY = addPart(g, jackRodGeo, mats.bodyMat, mats.edgeMat, 28);
      const rodX = addPart(g, jackRodGeo, mats.bodyMat, mats.edgeMat, 28);
      rodX.rotation.z = Math.PI * 0.5;
      const rodZ = addPart(g, jackRodGeo, mats.bodyMat, mats.edgeMat, 28);
      rodZ.rotation.x = Math.PI * 0.5;
      addPart(g, jackHubGeo, mats.bodyMat, null, -1);

      const knobCoords = [
        [0.44, 0, 0], [-0.44, 0, 0],
        [0, 0, 0.44], [0, 0, -0.44],
      ];
      for (let k = 0; k < knobCoords.length; k++) {
        const knob = addPart(g, jackKnobGeo, mats.bodyMat, mats.edgeMat, 30);
        knob.position.set(knobCoords[k][0], knobCoords[k][1], knobCoords[k][2]);
      }
      const tipTop = addPart(g, jackTipGeo, mats.bodyMat, mats.edgeMat, 28);
      tipTop.position.set(0, 0.48, 0);
      const tipBot = addPart(g, jackTipGeo, mats.bodyMat, mats.edgeMat, 28);
      tipBot.position.set(0, -0.48, 0);
      tipBot.rotation.z = Math.PI;
      return { group: g, decalMats: [] };
    };

    // 2. Classic Chess Pawn (turned lathe silhouette — NO kings or queens!)
    const buildChessPawn = (mats) => {
      const g = new THREE.Group();
      const pts = [
        [0.00, -0.56], [0.35, -0.56], [0.36, -0.50], [0.31, -0.44],
        [0.25, -0.37], [0.16, -0.18], [0.12,  0.08], [0.22,  0.14],
        [0.22,  0.18], [0.11,  0.22], [0.17,  0.30], [0.19,  0.40],
        [0.14,  0.50], [0.06,  0.56], [0.00,  0.58],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const geo = new THREE.LatheGeometry(pts, 20);
      addPart(g, geo, mats.bodyMat, mats.edgeMat, 24);
      return { group: g, decalMats: [] };
    };

    // 3. Classic Chess Rook (turned castle tower + 6 crenellated crown battlements)
    const buildChessRook = (mats) => {
      const g = new THREE.Group();
      const pts = [
        [0.00, -0.58], [0.37, -0.58], [0.38, -0.50], [0.32, -0.44],
        [0.26, -0.36], [0.21, -0.04], [0.19,  0.20], [0.30,  0.28],
        [0.31,  0.38], [0.22,  0.38], [0.22,  0.30], [0.00,  0.30],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const bodyGeo = new THREE.LatheGeometry(pts, 20);
      addPart(g, bodyGeo, mats.bodyMat, mats.edgeMat, 24);

      const merlonGeo = new THREE.BoxGeometry(0.11, 0.16, 0.085);
      for (let m = 0; m < 6; m++) {
        const a = (m / 6) * Math.PI * 2;
        const merlon = addPart(g, merlonGeo, mats.bodyMat, mats.edgeMat, 20);
        merlon.position.set(Math.cos(a) * 0.255, 0.45, Math.sin(a) * 0.255);
        merlon.rotation.y = -a + Math.PI * 0.5;
      }
      return { group: g, decalMats: [] };
    };

    // 4. Classic Chess Bishop (turned slender waist, pointed ovoid miter head + diagonal cleft ring)
    const buildChessBishop = (mats) => {
      const g = new THREE.Group();
      const pts = [
        [0.00, -0.62], [0.35, -0.62], [0.36, -0.55], [0.30, -0.48],
        [0.24, -0.40], [0.14, -0.14], [0.12,  0.04], [0.23,  0.10],
        [0.23,  0.14], [0.12,  0.18], [0.21,  0.30], [0.21,  0.42],
        [0.14,  0.54], [0.05,  0.60], [0.075, 0.64], [0.06,  0.69],
        [0.00,  0.71],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const geo = new THREE.LatheGeometry(pts, 20);
      addPart(g, geo, mats.bodyMat, mats.edgeMat, 24);

      // Iconic diagonal miter cleft highlight band
      const cleftGeo = new THREE.TorusGeometry(0.18, 0.014, 6, 20, Math.PI * 0.85);
      const cleft = addPart(g, cleftGeo, mats.bodyMat, mats.edgeMat, 30);
      cleft.position.set(0.03, 0.40, 0.0);
      cleft.rotation.set(0.35, 0.25, -0.68);
      return { group: g, decalMats: [] };
    };

    // 5. Classic Chess Knight (turned circular pedestal + sculpted beveled horse-head silhouette)
    const buildChessKnight = (mats) => {
      const g = new THREE.Group();
      const basePts = [
        [0.00, -0.60], [0.36, -0.60], [0.37, -0.52], [0.31, -0.44],
        [0.26, -0.34], [0.27, -0.26], [0.20, -0.22], [0.00, -0.22],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      addPart(g, new THREE.LatheGeometry(basePts, 20), mats.bodyMat, mats.edgeMat, 24);

      const s = new THREE.Shape();
      s.moveTo(-0.22, -0.24);
      s.quadraticCurveTo(-0.26, 0.02, -0.22, 0.26);  // arched mane back
      s.quadraticCurveTo(-0.18, 0.48, -0.02, 0.58);  // upper crest
      s.lineTo(0.05, 0.66);                          // alert pointed ear tip
      s.lineTo(0.10, 0.54);                          // forehead
      s.quadraticCurveTo(0.22, 0.44, 0.34, 0.26);    // proud bridge of nose
      s.quadraticCurveTo(0.37, 0.18, 0.28, 0.14);    // rounded muzzle
      s.lineTo(0.14, 0.18);                          // tucked jaw
      s.quadraticCurveTo(0.06, 0.12, 0.14, -0.04);   // arched throat
      s.quadraticCurveTo(0.24, -0.14, 0.22, -0.24);  // chest into pedestal
      s.closePath();

      const headGeo = new THREE.ExtrudeGeometry(s, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.036,
        bevelSize: 0.026,
        bevelSegments: 2,
      });
      headGeo.translate(0, 0, -0.09);
      addPart(g, headGeo, mats.bodyMat, mats.edgeMat, 24);
      return { group: g, decalMats: [] };
    };

    // 6. Fluted Checker Piece (single disc or stacked "kinged" double-disc)
    const buildChecker = (mats, isKinged) => {
      const g = new THREE.Group();
      const discGeo = new THREE.CylinderGeometry(0.45, 0.45, 0.14, 24);
      const outerRingGeo = new THREE.TorusGeometry(0.34, 0.018, 6, 24);
      const innerRingGeo = new THREE.TorusGeometry(0.19, 0.015, 6, 20);

      const makeDisc = (yOff, xOff = 0) => {
        const dg = new THREE.Group();
        dg.position.set(xOff, yOff, 0);
        addPart(dg, discGeo, mats.bodyMat, mats.edgeMat, 22);
        for (const side of [-1, 1]) {
          const r1 = addPart(dg, outerRingGeo, mats.bodyMat, mats.edgeMat, 35);
          r1.rotation.x = Math.PI * 0.5;
          r1.position.y = side * 0.072;
          const r2 = addPart(dg, innerRingGeo, mats.bodyMat, mats.edgeMat, 35);
          r2.rotation.x = Math.PI * 0.5;
          r2.position.y = side * 0.072;
        }
        g.add(dg);
      };

      if (isKinged) {
        makeDisc(-0.075, -0.02);
        makeDisc(0.075, 0.03);
      } else {
        makeDisc(0, 0);
      }
      return { group: g, decalMats: [] };
    };

    // 7. Twelve-Sided D12 Die (true dodecahedron + luminous pentagonal edges + 1..12 face decals summing to 13)
    const buildD12 = (mats, isDarkBody) => {
      const g = new THREE.Group();
      const mesh = new THREE.Mesh(d12Geo, mats.bodyMat);
      g.add(mesh);
      const edges = new THREE.LineSegments(d12EdgesGeo, mats.edgeMat);
      g.add(edges);

      const texLookup = isDarkBody ? d12DarkTextures : d12LightTextures;
      const decalMats = [];
      const lookTarget = new THREE.Vector3();

      for (let f = 0; f < d12Faces.length; f++) {
        const face = d12Faces[f];
        const decalMat = new THREE.MeshBasicMaterial({
          map: texLookup[face.num],
          color: 0xffffff,
          transparent: true,
          opacity: 0.0,
          depthWrite: false,
          side: THREE.FrontSide,
        });
        decalMats.push(decalMat);
        const plane = new THREE.Mesh(d12LabelGeo, decalMat);
        plane.position.copy(face.center).addScaledVector(face.normal, 0.008);
        lookTarget.copy(plane.position).add(face.normal);
        plane.lookAt(lookTarget);
        g.add(plane);
      }
      return { group: g, decalMats };
    };

    // 8. Vintage Monopoly-Style Top Hat (sweeping brim, flared crown & brass ribbon band)
    const buildTopHat = (mats) => {
      const g = new THREE.Group();
      const pts = [
        [0.00, -0.28], [0.28, -0.28], [0.44, -0.27], [0.54, -0.23],
        [0.54, -0.19], [0.43, -0.22], [0.30, -0.22], [0.29, -0.12],
        [0.31,  0.14], [0.36,  0.36], [0.34,  0.39], [0.00,  0.39],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      addPart(g, new THREE.LatheGeometry(pts, 24), mats.bodyMat, mats.edgeMat, 22);

      // Subtle silk hatband contour ring right above the brim
      const bandGeo = new THREE.CylinderGeometry(0.304, 0.296, 0.095, 24, 1, true);
      const band = addPart(g, bandGeo, mats.bodyMat, mats.edgeMat, 20);
      band.position.y = -0.165;
      return { group: g, decalMats: [] };
    };

    // 9. Vintage 1930s Roadster Car Token (curved hood, open cockpit, boat-tail rear + 4 spoked wheels)
    const buildVintageCar = (mats) => {
      const g = new THREE.Group();
      const s = new THREE.Shape();
      s.moveTo(-0.56, -0.12);
      s.lineTo(0.56, -0.12);                         // lower chassis line
      s.lineTo(0.58, 0.04);                          // front radiator grille
      s.quadraticCurveTo(0.56, 0.14, 0.42, 0.15);    // rounded front hood nose
      s.lineTo(0.14, 0.16);                          // long classic engine hood
      s.lineTo(0.07, 0.28);                          // slanted raked windshield
      s.lineTo(0.02, 0.28);
      s.lineTo(0.07, 0.12);                          // open roadster cockpit dip
      s.lineTo(-0.18, 0.10);                         // seat floor
      s.quadraticCurveTo(-0.28, 0.22, -0.36, 0.20);  // leather seatback crest
      s.quadraticCurveTo(-0.52, 0.16, -0.58, 0.02);  // sloping vintage boat-tail rear
      s.closePath();

      const bodyGeo = new THREE.ExtrudeGeometry(s, {
        depth: 0.34,
        bevelEnabled: true,
        bevelThickness: 0.032,
        bevelSize: 0.022,
        bevelSegments: 2,
      });
      bodyGeo.translate(0, 0, -0.17);
      addPart(g, bodyGeo, mats.bodyMat, mats.edgeMat, 22);

      const wheelGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.068, 16);
      wheelGeo.rotateX(Math.PI * 0.5);
      const wheelCoords = [
        [ 0.34, -0.14,  0.20], [ 0.34, -0.14, -0.20],
        [-0.34, -0.14,  0.20], [-0.34, -0.14, -0.20],
      ];
      for (let w = 0; w < wheelCoords.length; w++) {
        const wh = addPart(g, wheelGeo, mats.bodyMat, mats.edgeMat, 24);
        wh.position.set(wheelCoords[w][0], wheelCoords[w][1], wheelCoords[w][2]);
      }
      return { group: g, decalMats: [] };
    };

    // 10. Miniature Vintage Battleship Token (pointed naval hull, tiered bridge, twin funnels & dual gun turrets)
    const buildBattleship = (mats) => {
      const g = new THREE.Group();
      // Pointed top-down naval hull extruded vertically
      const hull = new THREE.Shape();
      hull.moveTo(0.64, 0.0);                         // sharp bow prow
      hull.quadraticCurveTo(0.32, 0.17, -0.12, 0.16);
      hull.quadraticCurveTo(-0.48, 0.14, -0.60, 0.06);
      hull.lineTo(-0.60, -0.06);
      hull.quadraticCurveTo(-0.48, -0.14, -0.12, -0.16);
      hull.quadraticCurveTo(0.32, -0.17, 0.64, 0.0);
      hull.closePath();

      const hullGeo = new THREE.ExtrudeGeometry(hull, {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.024,
        bevelSize: 0.018,
        bevelSegments: 1,
      });
      hullGeo.rotateX(Math.PI * 0.5);
      hullGeo.translate(0, 0.0, 0);
      addPart(g, hullGeo, mats.bodyMat, mats.edgeMat, 22);

      // Stepped midship superstructure & conning tower
      const deck1 = addPart(g, new THREE.BoxGeometry(0.56, 0.11, 0.18), mats.bodyMat, mats.edgeMat, 20);
      deck1.position.set(-0.04, 0.06, 0);
      const bridge = addPart(g, new THREE.BoxGeometry(0.18, 0.16, 0.13), mats.bodyMat, mats.edgeMat, 20);
      bridge.position.set(0.08, 0.18, 0);

      // Twin classic cruiser smokestacks + slender radio mast
      const funnelGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.18, 10);
      const f1 = addPart(g, funnelGeo, mats.bodyMat, mats.edgeMat, 26);
      f1.position.set(-0.06, 0.19, 0);
      f1.rotation.z = 0.12;
      const f2 = addPart(g, funnelGeo, mats.bodyMat, mats.edgeMat, 26);
      f2.position.set(-0.18, 0.18, 0);
      f2.rotation.z = 0.12;
      const mast = addPart(g, new THREE.CylinderGeometry(0.012, 0.018, 0.24, 6), mats.bodyMat, mats.edgeMat, 30);
      mast.position.set(0.08, 0.34, 0);

      // Fore & aft gun turrets with miniature barrels
      const turretGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.06, 10);
      const barrelGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6);
      barrelGeo.rotateZ(Math.PI * 0.5);
      for (const tx of [0.36, -0.40]) {
        const dir = tx > 0 ? 1 : -1;
        const tMesh = addPart(g, turretGeo, mats.bodyMat, mats.edgeMat, 24);
        tMesh.position.set(tx, 0.04, 0);
        for (const bz of [-0.022, 0.022]) {
          const br = addPart(g, barrelGeo, mats.bodyMat, mats.edgeMat, 30);
          br.position.set(tx + dir * 0.10, 0.055, bz);
        }
      }
      return { group: g, decalMats: [] };
    };

    // 11. Vintage High-Button Boot Token (stacked heel, arched sole, rounded toe cap & scalloped ankle cuff)
    const buildBoot = (mats) => {
      const g = new THREE.Group();
      const s = new THREE.Shape();
      s.moveTo(-0.36, -0.44);                        // back of heel
      s.lineTo(-0.14, -0.44);                        // heel bottom
      s.lineTo(-0.12, -0.35);                        // heel breast / arch
      s.quadraticCurveTo(0.04, -0.36, 0.16, -0.42);  // instep arch
      s.lineTo(0.42, -0.42);                         // forefoot sole
      s.quadraticCurveTo(0.50, -0.38, 0.46, -0.26);  // rounded Victorian toe cap
      s.quadraticCurveTo(0.32, -0.18, 0.16, -0.06);  // vamp slope
      s.quadraticCurveTo(0.08, 0.10, 0.12, 0.42);    // front laced ankle shin
      s.quadraticCurveTo(-0.08, 0.48, -0.28, 0.42);  // scalloped top cuff
      s.quadraticCurveTo(-0.24, 0.10, -0.34, -0.16); // ankle back & Achilles curve
      s.quadraticCurveTo(-0.38, -0.30, -0.36, -0.44);// heel counter
      s.closePath();

      const bootGeo = new THREE.ExtrudeGeometry(s, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.036,
        bevelSize: 0.024,
        bevelSegments: 2,
      });
      bootGeo.translate(0, 0, -0.12);
      addPart(g, bootGeo, mats.bodyMat, mats.edgeMat, 22);
      return { group: g, decalMats: [] };
    };

    // Curated 17-piece tabletop pool (8 active at a time with smooth fade-in / fade-out rotation)
    const parlorPoolSpec = [
      // 2 Twelve-Sided D12 Dice
      { category: 'd12',     finish: 'alabaster', scale: 1.02, build: (m) => buildD12(m, false) },
      { category: 'd12',     finish: 'obsidian',  scale: 0.96, build: (m) => buildD12(m, true) },
      // 4 Classic Brushed-Brass Jacks
      { category: 'jack',    finish: 'brass',     scale: 1.04, build: buildJack },
      { category: 'jack',    finish: 'brass',     scale: 0.90, build: buildJack },
      { category: 'jack',    finish: 'brass',     scale: 0.98, build: buildJack },
      { category: 'jack',    finish: 'brass',     scale: 0.84, build: buildJack },
      // 4 Classic Chess Pieces (Pawn, Rook, Bishop, Knight — strictly NO Kings or Queens)
      { category: 'board',   finish: 'alabaster', scale: 1.08, build: buildChessPawn },
      { category: 'board',   finish: 'obsidian',  scale: 1.12, build: buildChessRook },
      { category: 'board',   finish: 'alabaster', scale: 1.10, build: buildChessBishop },
      { category: 'board',   finish: 'obsidian',  scale: 1.12, build: buildChessKnight },
      // 3 Fluted Checkers (ruby single, obsidian single, alabaster kinged double)
      { category: 'board',   finish: 'ruby',      scale: 0.96, build: (m) => buildChecker(m, false) },
      { category: 'board',   finish: 'obsidian',  scale: 0.94, build: (m) => buildChecker(m, false) },
      { category: 'board',   finish: 'alabaster', scale: 0.94, build: (m) => buildChecker(m, true) },
      // 4 Vintage Pewter Monopoly-Style Tokens (Top Hat, Vintage Car, Battleship, Boot)
      { category: 'token',   finish: 'pewter',    scale: 1.06, build: buildTopHat },
      { category: 'token',   finish: 'pewter',    scale: 1.12, build: buildVintageCar },
      { category: 'token',   finish: 'pewter',    scale: 1.14, build: buildBattleship },
      { category: 'token',   finish: 'pewter',    scale: 1.04, build: buildBoot },
    ];

    this.parlorPieces = [];
    this.parlorTargetActive = 8;
    this._parlorSpawnSeq = 0;

    for (let i = 0; i < parlorPoolSpec.length; i++) {
      const spec = parlorPoolSpec[i];
      const mats = makePieceMaterials(spec.finish);
      const built = spec.build(mats);

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      root.add(built.group);
      root.scale.setScalar(spec.scale);
      root.visible = false;
      this.parlorGroup.add(root);

      const sSignX = i % 2 === 0 ? 1 : -1;
      const sSignY = (i % 3 === 0) ? -1 : 1;
      const sSignZ = (i % 4 < 2) ? 1 : -1;

      this.parlorPieces.push({
        id: i,
        category: spec.category,
        root,
        bodyMat: mats.bodyMat,
        edgeMat: mats.edgeMat,
        decalMats: built.decalMats,
        baseEdgeColor: mats.baseEdgeColor,
        bodyOpacity: mats.bodyOpacity,
        edgeOpacity: mats.edgeOpacity,
        x: 0,
        y: 0,
        z: (Math.random() - 0.5) * 1.6,
        vx: 0.2,
        vy: 0.1,
        speed: 0.22 + Math.random() * 0.16,
        radius: (spec.category === 'jack' ? 0.82 : 0.96) * spec.scale,
        wanderFreq: 0.12 + Math.random() * 0.11,
        phase: Math.random() * Math.PI * 2,
        edgeFade: 1.0,
        // Gentle weightless 3-axis spin + occasional moderate twirl
        baseRotX: Math.random() * Math.PI * 2,
        baseRotY: Math.random() * Math.PI * 2,
        baseRotZ: Math.random() * Math.PI * 2,
        spinX: sSignX * (0.16 + Math.random() * 0.16),
        spinY: sSignY * (0.20 + Math.random() * 0.18),
        spinZ: sSignZ * (0.11 + Math.random() * 0.13),
        twirlPeriod: 16.0 + (i % 5) * 2.5 + Math.random() * 4.0,
        twirlOffset: i * 3.1 + Math.random() * 4.0,
        twirlDir: i % 2 === 0 ? 1 : -1,
        // Fade-in / fade-out rotating ensemble lifecycle
        state: 'dormant',
        age: 0,
        fadeInDur: 4.2,
        holdDur: 20.0 + Math.random() * 10.0,
        fadeOutDur: 4.6,
        presence: 0.0,
        lastHiddenSeq: -100 + i,
      });
    }

    // Seed initial 8 well-balanced pieces with staggered ages so new pieces gracefully fade in every few seconds
    for (let s = 0; s < this.parlorTargetActive; s++) {
      this._spawnNextParlorPiece(true, s);
    }

    this.parlorGroup.visible = false;
    this.scene.add(this.parlorGroup);
    return this.parlorGroup;
  },

  update({ dt: safeDt, t, weight: wParlor, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const activeParlor = [];
    for (let i = 0; i < this.parlorPieces.length; i++) {
      const pc = this.parlorPieces[i];
      if (pc.state !== 'active') {
        pc.root.visible = false;
        continue;
      }
      pc.age += safeDt;
      const totalLife = pc.fadeInDur + pc.holdDur + pc.fadeOutDur;
      if (pc.age >= totalLife) {
        pc.state = 'dormant';
        pc.presence = 0.0;
        pc.root.visible = false;
        this._parlorSpawnSeq += 1;
        pc.lastHiddenSeq = this._parlorSpawnSeq;
        continue;
      }
      if (pc.age < pc.fadeInDur) {
        pc.presence = THREE.MathUtils.smootherstep(pc.age / pc.fadeInDur, 0.0, 1.0);
      } else if (pc.age > pc.fadeInDur + pc.holdDur) {
        const outFrac = (pc.age - (pc.fadeInDur + pc.holdDur)) / pc.fadeOutDur;
        pc.presence = 1.0 - THREE.MathUtils.smootherstep(outFrac, 0.0, 1.0);
      } else {
        pc.presence = 1.0;
      }
      activeParlor.push(pc);
    }

    // Refill any vacated slots so 8 well-balanced pieces always float cleanly without crowding
    while (activeParlor.length < this.parlorTargetActive) {
      const beforeLen = activeParlor.length;
      this._spawnNextParlorPiece(false, 0);
      const refreshed = this.parlorPieces.filter((p) => p.state === 'active');
      if (refreshed.length <= beforeLen) break;
      activeParlor.length = 0;
      for (let r = 0; r < refreshed.length; r++) activeParlor.push(refreshed[r]);
    }

    const wanderHalfW = 7.2 * stageScaleX;
    const wanderHalfH = 3.6;
    this._stepFreeWandering(
      activeParlor,
      safeDt,
      t,
      wanderHalfW,
      wanderHalfH,
      0.72,
      hasBgMoon,
      bgMoonWorldX,
      bgMoonWorldY
    );

    const baseZ = -6.8;
    for (let i = 0; i < activeParlor.length; i++) {
      const pc = activeParlor[i];
      const vis = wParlor * pc.presence * pc.edgeFade;
      pc.root.visible = vis > 0.004;
      if (!pc.root.visible) continue;

      pc.root.position.set(
        pc.x,
        pc.y,
        baseZ + pc.z + Math.sin(t * 0.10 + pc.phase) * 0.28
      );

      pc.bodyMat.opacity = vis * pc.bodyOpacity;
      pc.edgeMat.opacity = vis * pc.edgeOpacity;
      pc.edgeMat.color.copy(pc.baseEdgeColor).lerp(this._curRim, 0.24);
      for (let d = 0; d < pc.decalMats.length; d++) {
        pc.decalMats[d].opacity = vis * 0.88;
      }

      // Smooth continuous 3-axis tumbling + gentle periodic zero-G twirl flourish
      const twirlPos = (t + pc.twirlOffset) % pc.twirlPeriod;
      const twirlIdx = Math.floor((t + pc.twirlOffset) / pc.twirlPeriod);
      const twirlDur = 3.2;
      let twirlExtra = twirlIdx * Math.PI;
      if (twirlPos < twirlDur) {
        twirlExtra += THREE.MathUtils.smootherstep(twirlPos / twirlDur, 0.0, 1.0) * Math.PI;
      }
      twirlExtra *= pc.twirlDir;

      pc.root.rotation.set(
        pc.baseRotX + t * pc.spinX + twirlExtra * 0.42,
        pc.baseRotY + t * pc.spinY + twirlExtra * 0.82,
        pc.baseRotZ + t * pc.spinZ + Math.sin(t * 0.15 + pc.phase) * 0.20
      );
    }
  },
};
