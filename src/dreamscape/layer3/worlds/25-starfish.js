import * as THREE from 'three';

class WorldHelpers {
  _spawnNextStarfish(isInitial = false, initialSlot = 0) {
    const active = this.starfishItems.filter((it) => it.state === 'active');
    const dormant = this.starfishItems.filter((it) => it.state === 'dormant');
    if (dormant.length === 0) return;

    dormant.sort((a, b) => a.lastHiddenSeq - b.lastHiddenSeq);
    const pickSpan = Math.min(3, dormant.length);
    const chosen = dormant[Math.floor(Math.random() * pickSpan)];

    let sx = (Math.random() - 0.5) * 12.4;
    let sy = (Math.random() - 0.5) * 5.8;
    for (let attempt = 0; attempt < 28; attempt++) {
      let ok = true;
      for (let j = 0; j < active.length; j++) {
        if (Math.hypot(sx - active[j].x, sy - active[j].y) < 3.4) {
          ok = false;
          break;
        }
      }
      if (ok) break;
      sx = (Math.random() - 0.5) * 12.8;
      sy = (Math.random() - 0.5) * 6.0;
    }

    const dirAng = Math.random() * Math.PI * 2;
    const speed = 0.14 + Math.random() * 0.11;
    chosen.x = sx;
    chosen.y = sy;
    chosen.z = (Math.random() - 0.5) * 1.8;
    chosen.vx = Math.cos(dirAng) * speed;
    chosen.vy = Math.sin(dirAng) * speed;
    chosen.speed = speed;
    chosen.state = 'active';
    chosen.holdDur = 22.0 + Math.random() * 12.0;
    chosen.age = isInitial ? (initialSlot * 4.2 + Math.random() * 2.2) : 0.0;
    chosen.presence = isInitial ? THREE.MathUtils.smoothstep(chosen.age, 0.0, chosen.fadeInDur) : 0.0;
    chosen.edgeFade = 1.0;
  }
}
const HELPER_NAMES = Object.getOwnPropertyNames(WorldHelpers.prototype).filter((n) => n !== 'constructor');

export default {
  id: 25,
  rootProp: "starfishGroup",

  init() {
    for (let hi = 0; hi < HELPER_NAMES.length; hi++) {
      const hn = HELPER_NAMES[hi];
      this[hn] = WorldHelpers.prototype[hn];
    }
    this.starfishGroup = new THREE.Group();

    // Procedural 256x256 radial calcareous sea-star skin + bump texture
    const createStarfishSkinTexture = (spec) => {
      const size = 256;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      const cx = size * 0.5;
      const cy = size * 0.5;

      // Soft organic radial color gradient from central disc out to arm tips
      const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.52);
      grad.addColorStop(0.0, spec.centerHex);
      grad.addColorStop(0.45, spec.midHex);
      grad.addColorStop(0.82, spec.tipHex);
      grad.addColorStop(1.0, spec.edgeHex);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      // Subtle mottled calcareous pores & organic speckles
      let s = Math.floor(spec.seed * 9973) + 17;
      const rand = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
      for (let i = 0; i < 420; i++) {
        const ang = rand() * Math.PI * 2;
        const dist = Math.sqrt(rand()) * (size * 0.48);
        const px = cx + Math.cos(ang) * dist;
        const py = cy + Math.sin(ang) * dist;
        const r = 1.1 + rand() * 3.2;
        ctx.fillStyle = rand() > 0.48
          ? `rgba(255, 252, 245, ${(0.08 + rand() * 0.16).toFixed(3)})`
          : `rgba(18, 12, 24, ${(0.07 + rand() * 0.14).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Delicate radial ridge markings & beaded rows radiating along each arm
      for (let a = 0; a < spec.arms; a++) {
        const baseAng = (a / spec.arms) * Math.PI * 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(baseAng);

        // Luminous dorsal carinal stripe
        ctx.strokeStyle = spec.stripeRgba;
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(size * 0.45, 0);
        ctx.stroke();

        // Fine chevron cross-bands & pearl dots along flanks
        for (let step = 1; step <= 8; step++) {
          const rx = 18 + step * 12.2;
          const spread = Math.max(3.5, 16.0 - step * 1.45);
          ctx.fillStyle = spec.spotRgba;
          ctx.beginPath();
          ctx.arc(rx, 0, Math.max(1.8, 3.6 - step * 0.2), 0, Math.PI * 2);
          ctx.arc(rx - 3, spread, 1.8, 0, Math.PI * 2);
          ctx.arc(rx - 3, -spread, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Central pentaradial rosette ring + off-center madreporite button
      ctx.strokeStyle = spec.spotRgba;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 248, 232, 0.55)';
      ctx.beginPath();
      ctx.arc(cx + 8, cy - 6, 4.5, 0, Math.PI * 2);
      ctx.fill();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Sculpted closed 3D starfish BufferGeometry (dorsal dome + arm carinal ridges + grooved underside + organic arm curl)
    const buildStarfishGeometry = (spec) => {
      const arms = spec.arms;
      const radialRings = 16;
      const segsPerArm = 16;
      const thetaSteps = arms * segsPerArm;
      const ringVerts = thetaSteps + 1;
      const surfaceVerts = (radialRings + 1) * ringVerts;
      const totalVerts = surfaceVerts * 2; // dorsal + ventral

      const positions = new Float32Array(totalVerts * 3);
      const uvs = new Float32Array(totalVerts * 2);
      const indices = [];

      // Subtle per-arm organic variation so no starfish looks mechanically stamped
      const armLenJitter = [];
      const armCurlPhase = [];
      for (let k = 0; k < arms; k++) {
        armLenJitter.push(1.0 + Math.sin(spec.seed * 7.3 + k * 2.41) * 0.055);
        armCurlPhase.push(Math.cos(spec.seed * 5.1 + k * 1.93));
      }

      const sectorAngle = (Math.PI * 2) / arms;
      const evalStarPoint = (s, theta) => {
        const normTheta = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const armIdx = Math.floor(normTheta / sectorAngle) % arms;
        const localFrac = (normTheta - armIdx * sectorAngle) / sectorAngle; // 0..1
        // Center of arm at localFrac = 0 (arm axis along angle 0, 2pi/arms, ...)
        const distFromAxis = Math.min(localFrac, 1.0 - localFrac) * 2.0; // 0 on arm spine, 1 in valley

        const lobeCos = Math.max(0, Math.cos(distFromAxis * Math.PI * 0.5));
        const lobe = Math.pow(lobeCos, spec.armSharpness);
        const jitter = armLenJitter[armIdx];
        const edgeR = (spec.coreR + (spec.armLen - spec.coreR) * lobe) * jitter;
        const r = s * edgeR;

        // Subtle sinuous lateral tip curve on longer arms
        const bendAngle = spec.armSway * s * s * armCurlPhase[armIdx];
        const finalTheta = theta + bendAngle;
        const x = Math.cos(finalTheta) * r;
        const y = Math.sin(finalTheta) * r;

        // Gentle organic 3D curling of arm tips in Z
        const curlZ = Math.sin(s * Math.PI * 0.9) * spec.armCurl * (0.65 + 0.35 * armCurlPhase[armIdx])
          + s * s * spec.tipLift * armCurlPhase[armIdx];

        // Dorsal thickness: smooth central dome + rounded spinal ridge along each arm
        const radialTaper = Math.sqrt(Math.max(0.0, 1.0 - s * s));
        const ridgeProfile = Math.pow(Math.max(0.0, 1.0 - distFromAxis), 1.35);
        const dorsalH = spec.thick * radialTaper * (0.48 + 0.52 * ridgeProfile + 0.28 * (1.0 - s));
        // Subtle nodular ripple along arm spine
        const ripple = Math.sin(s * Math.PI * 7.0) * 0.014 * ridgeProfile * radialTaper;

        // Ventral underside: flatter with subtle ambulacral feeding groove along each arm centerline
        const groove = Math.pow(Math.max(0.0, 1.0 - distFromAxis * 2.6), 2.0) * s * (1.0 - s) * 0.06;
        const ventralH = Math.max(0.0, spec.thick * 0.36 * radialTaper - groove);

        return {
          x,
          y,
          zTop: curlZ + dorsalH + ripple,
          zBot: curlZ - ventralH,
          u: THREE.MathUtils.clamp(0.5 + x / (spec.armLen * 2.08), 0.01, 0.99),
          v: THREE.MathUtils.clamp(0.5 + y / (spec.armLen * 2.08), 0.01, 0.99),
        };
      };

      for (let ri = 0; ri <= radialRings; ri++) {
        const s = ri / radialRings;
        for (let ti = 0; ti <= thetaSteps; ti++) {
          const theta = (ti / thetaSteps) * Math.PI * 2;
          const pt = evalStarPoint(s, theta);
          const idxTop = ri * ringVerts + ti;
          const idxBot = surfaceVerts + idxTop;

          positions[idxTop * 3] = pt.x;
          positions[idxTop * 3 + 1] = pt.y;
          positions[idxTop * 3 + 2] = pt.zTop;
          uvs[idxTop * 2] = pt.u;
          uvs[idxTop * 2 + 1] = pt.v;

          positions[idxBot * 3] = pt.x;
          positions[idxBot * 3 + 1] = pt.y;
          positions[idxBot * 3 + 2] = pt.zBot;
          uvs[idxBot * 2] = pt.u;
          uvs[idxBot * 2 + 1] = pt.v;
        }
      }

      for (let ri = 0; ri < radialRings; ri++) {
        for (let ti = 0; ti < thetaSteps; ti++) {
          const t00 = ri * ringVerts + ti;
          const t10 = (ri + 1) * ringVerts + ti;
          const t01 = t00 + 1;
          const t11 = t10 + 1;
          // Dorsal outward (+Z)
          indices.push(t00, t10, t11, t00, t11, t01);

          // Ventral outward (-Z)
          const b00 = surfaceVerts + t00;
          const b10 = surfaceVerts + t10;
          const b01 = surfaceVerts + t01;
          const b11 = surfaceVerts + t11;
          indices.push(b00, b11, b10, b00, b01, b11);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      return { geo, evalStarPoint };
    };

    // 8 Real-World Inspired Sea Star Species
    const starCatalog = [
      {
        key: 'crimsonOchre', arms: 5, coreR: 0.34, armLen: 1.04, armSharpness: 1.65, thick: 0.24,
        armCurl: 0.08, tipLift: 0.05, armSway: 0.08, scale: 1.06, knobby: false, seed: 1.3,
        centerHex: '#d9534f', midHex: '#e66b4c', tipHex: '#f08c5b', edgeHex: '#b83d38',
        stripeRgba: 'rgba(255, 224, 194, 0.42)', spotRgba: 'rgba(255, 245, 230, 0.72)',
        beadColor: '#fff1e0', emissive: '#6e1d18', rimColor: '#fda4af',
      },
      {
        key: 'blueLinckia', arms: 5, coreR: 0.26, armLen: 1.12, armSharpness: 2.15, thick: 0.21,
        armCurl: 0.10, tipLift: 0.07, armSway: 0.14, scale: 1.04, knobby: false, seed: 2.7,
        centerHex: '#1d6fa8', midHex: '#2589c7', tipHex: '#52b2e8', edgeHex: '#144d78',
        stripeRgba: 'rgba(186, 230, 253, 0.36)', spotRgba: 'rgba(224, 242, 254, 0.65)',
        beadColor: '#bae6fd', emissive: '#0c3b66', rimColor: '#7dd3fc',
      },
      {
        key: 'chocolateChip', arms: 5, coreR: 0.38, armLen: 0.98, armSharpness: 1.55, thick: 0.27,
        armCurl: 0.06, tipLift: 0.04, armSway: 0.05, scale: 1.08, knobby: true, seed: 3.9,
        centerHex: '#e6cfa8', midHex: '#d9bc8c', tipHex: '#c9a675', edgeHex: '#9c7849',
        stripeRgba: 'rgba(92, 54, 28, 0.30)', spotRgba: 'rgba(74, 41, 18, 0.68)',
        beadColor: '#4a2812', emissive: '#4a351c', rimColor: '#fde68a',
      },
      {
        key: 'sunburst', arms: 9, coreR: 0.38, armLen: 1.14, armSharpness: 2.35, thick: 0.19,
        armCurl: 0.11, tipLift: 0.06, armSway: 0.11, scale: 1.02, knobby: false, seed: 4.5,
        centerHex: '#f59e0b', midHex: '#fb923c', tipHex: '#fde047', edgeHex: '#c2410c',
        stripeRgba: 'rgba(255, 249, 196, 0.48)', spotRgba: 'rgba(254, 243, 199, 0.78)',
        beadColor: '#fef3c7', emissive: '#6e3408', rimColor: '#fcd34d',
      },
      {
        key: 'lavenderBat', arms: 5, coreR: 0.46, armLen: 0.96, armSharpness: 1.18, thick: 0.23,
        armCurl: 0.07, tipLift: 0.05, armSway: 0.06, scale: 1.05, knobby: false, seed: 5.8,
        centerHex: '#9364b8', midHex: '#b27ad6', tipHex: '#e2a3d9', edgeHex: '#6b3f8f',
        stripeRgba: 'rgba(245, 208, 254, 0.38)', spotRgba: 'rgba(250, 232, 255, 0.68)',
        beadColor: '#f5d0fe', emissive: '#3e1a5c', rimColor: '#e879f9',
      },
      {
        key: 'emeraldCushion', arms: 5, coreR: 0.36, armLen: 1.02, armSharpness: 1.60, thick: 0.24,
        armCurl: 0.08, tipLift: 0.05, armSway: 0.09, scale: 1.02, knobby: false, seed: 6.4,
        centerHex: '#158f80', midHex: '#2ab39d', tipHex: '#6ee7b7', edgeHex: '#0f5e57',
        stripeRgba: 'rgba(209, 250, 229, 0.40)', spotRgba: 'rgba(236, 253, 245, 0.72)',
        beadColor: '#d1fae5', emissive: '#0c4a42', rimColor: '#5eead4',
      },
      {
        key: 'roseBrittle', arms: 6, coreR: 0.24, armLen: 1.18, armSharpness: 2.85, thick: 0.16,
        armCurl: 0.14, tipLift: 0.09, armSway: 0.22, scale: 1.00, knobby: false, seed: 7.2,
        centerHex: '#d4748a', midHex: '#e894a6', tipHex: '#fbd0c5', edgeHex: '#9d435a',
        stripeRgba: 'rgba(255, 241, 242, 0.45)', spotRgba: 'rgba(255, 228, 230, 0.78)',
        beadColor: '#ffe4e6', emissive: '#5e1d30', rimColor: '#fbcfe8',
      },
      {
        key: 'arcticIvory', arms: 7, coreR: 0.32, armLen: 1.08, armSharpness: 2.05, thick: 0.20,
        armCurl: 0.09, tipLift: 0.06, armSway: 0.10, scale: 1.02, knobby: false, seed: 8.6,
        centerHex: '#dbeafe', midHex: '#e2e8f0', tipHex: '#bae6fd', edgeHex: '#94a3b8',
        stripeRgba: 'rgba(255, 255, 255, 0.56)', spotRgba: 'rgba(240, 249, 255, 0.85)',
        beadColor: '#f8fafc', emissive: '#1e3a5f', rimColor: '#e0f2fe',
      },
    ];

    const pearlBeadGeo = new THREE.SphereGeometry(0.036, 8, 6);
    const hornKnobGeo = new THREE.ConeGeometry(0.048, 0.105, 8);
    hornKnobGeo.rotateX(Math.PI * 0.5); // point along +Z dorsal normal

    this.starfishItems = [];
    this.starfishTargetActive = 5;
    this._starfishSpawnSeq = 0;

    for (let i = 0; i < starCatalog.length; i++) {
      const spec = starCatalog[i];
      const skinTex = createStarfishSkinTexture(spec);
      const { geo, evalStarPoint } = buildStarfishGeometry(spec);

      const bodyMat = new THREE.MeshPhysicalMaterial({
        map: skinTex,
        color: 0xffffff,
        emissive: new THREE.Color(spec.emissive),
        emissiveIntensity: 0.38,
        roughness: 0.52,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.34,
        sheen: 0.35,
        sheenColor: new THREE.Color(spec.rimColor),
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });

      const beadMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(spec.beadColor),
        emissive: new THREE.Color(spec.knobby ? '#241208' : spec.emissive),
        emissiveIntensity: spec.knobby ? 0.18 : 0.45,
        roughness: spec.knobby ? 0.38 : 0.24,
        metalness: 0.12,
        clearcoat: 0.65,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });

      const g = new THREE.Group();
      const bodyMesh = new THREE.Mesh(geo, bodyMat);
      g.add(bodyMesh);

      // Sculpted dorsal ossicle beads / chocolate-chip horns positioned cleanly along every arm spine
      const beadPositions = [];
      const beadScales = [];
      // Central disc crown ring
      for (let c = 0; c < spec.arms; c++) {
        const ang = ((c + 0.5) / spec.arms) * Math.PI * 2;
        const pt = evalStarPoint(0.20, ang);
        beadPositions.push(pt);
        beadScales.push(spec.knobby ? 1.15 : 1.0);
      }
      // Radial spine rows down each arm
      const spineSteps = spec.knobby ? 5 : 7;
      for (let a = 0; a < spec.arms; a++) {
        const ang = (a / spec.arms) * Math.PI * 2;
        for (let st = 1; st <= spineSteps; st++) {
          const sFrac = 0.16 + (st / (spineSteps + 1)) * 0.72;
          const pt = evalStarPoint(sFrac, ang);
          beadPositions.push(pt);
          const taper = 1.18 - sFrac * 0.62;
          beadScales.push(taper);
        }
      }

      const beadInst = new THREE.InstancedMesh(
        spec.knobby ? hornKnobGeo : pearlBeadGeo,
        beadMat,
        beadPositions.length
      );
      beadInst.frustumCulled = false;
      const bDummy = new THREE.Object3D();
      for (let b = 0; b < beadPositions.length; b++) {
        const pt = beadPositions[b];
        const sc = beadScales[b];
        bDummy.position.set(pt.x, pt.y, pt.zTop + (spec.knobby ? 0.025 : 0.008));
        bDummy.rotation.set(0, 0, 0);
        bDummy.scale.set(sc, sc, sc * (spec.knobby ? 1.05 : 0.75));
        bDummy.updateMatrix();
        beadInst.setMatrixAt(b, bDummy.matrix);
      }
      beadInst.instanceMatrix.needsUpdate = true;
      g.add(beadInst);

      const root = new THREE.Group();
      root.rotation.order = 'YXZ';
      root.add(g);
      root.scale.setScalar(spec.scale);
      root.visible = false;
      this.starfishGroup.add(root);

      this.starfishItems.push({
        id: i,
        key: spec.key,
        root,
        meshGroup: g,
        bodyMat,
        beadMat,
        baseEmissive: new THREE.Color(spec.emissive),
        rimColor: new THREE.Color(spec.rimColor),
        baseScale: spec.scale,
        x: 0,
        y: 0,
        z: (Math.random() - 0.5) * 1.8,
        vx: 0.16,
        vy: 0.08,
        speed: 0.15 + Math.random() * 0.11,
        radius: (spec.armLen + 0.30) * spec.scale,
        wanderFreq: 0.09 + Math.random() * 0.08,
        phase: Math.random() * Math.PI * 2,
        edgeFade: 1.0,
        baseRotX: (Math.random() - 0.5) * 0.55,
        baseRotY: (Math.random() - 0.5) * 0.75,
        baseRotZ: Math.random() * Math.PI * 2,
        spinX: (i % 2 === 0 ? 1 : -1) * (0.11 + Math.random() * 0.09),
        spinY: (i % 3 === 0 ? -1 : 1) * (0.16 + Math.random() * 0.12),
        spinZ: (i % 2 === 0 ? 1 : -1) * (0.08 + Math.random() * 0.09),
        state: 'dormant',
        age: 0,
        fadeInDur: 4.4,
        holdDur: 23.0 + Math.random() * 11.0,
        fadeOutDur: 4.8,
        presence: 0.0,
        lastHiddenSeq: -100 + i,
      });
    }

    for (let s = 0; s < this.starfishTargetActive; s++) {
      this._spawnNextStarfish(true, s);
    }

    this.starfishGroup.visible = false;
    this.scene.add(this.starfishGroup);
    return this.starfishGroup;
  },

  update({ dt: safeDt, t, weight: wStarfish, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const activeStars = [];
    for (let i = 0; i < this.starfishItems.length; i++) {
      const st = this.starfishItems[i];
      if (st.state !== 'active') {
        st.root.visible = false;
        continue;
      }
      st.age += safeDt;
      const totalLife = st.fadeInDur + st.holdDur + st.fadeOutDur;
      if (st.age >= totalLife) {
        st.state = 'dormant';
        st.presence = 0.0;
        st.root.visible = false;
        this._starfishSpawnSeq += 1;
        st.lastHiddenSeq = this._starfishSpawnSeq;
        continue;
      }
      if (st.age < st.fadeInDur) {
        st.presence = THREE.MathUtils.smootherstep(st.age / st.fadeInDur, 0.0, 1.0);
      } else if (st.age > st.fadeInDur + st.holdDur) {
        const outFrac = (st.age - (st.fadeInDur + st.holdDur)) / st.fadeOutDur;
        st.presence = 1.0 - THREE.MathUtils.smootherstep(outFrac, 0.0, 1.0);
      } else {
        st.presence = 1.0;
      }
      activeStars.push(st);
    }

    while (activeStars.length < this.starfishTargetActive) {
      const beforeLen = activeStars.length;
      this._spawnNextStarfish(false, 0);
      const refreshed = this.starfishItems.filter((s) => s.state === 'active');
      if (refreshed.length <= beforeLen) break;
      activeStars.length = 0;
      for (let r = 0; r < refreshed.length; r++) activeStars.push(refreshed[r]);
    }

    const wanderHalfW = 7.1 * stageScaleX;
    const wanderHalfH = 3.5;
    this._stepFreeWandering(
      activeStars,
      safeDt,
      t,
      wanderHalfW,
      wanderHalfH,
      0.92,
      hasBgMoon,
      bgMoonWorldX,
      bgMoonWorldY
    );

    const baseZ = -6.9;
    for (let i = 0; i < activeStars.length; i++) {
      const st = activeStars[i];
      const vis = wStarfish * st.presence * st.edgeFade;
      st.root.visible = vis > 0.004;
      if (!st.root.visible) continue;

      st.root.position.set(
        st.x,
        st.y,
        baseZ + st.z + Math.sin(t * 0.14 + st.phase) * 0.34
      );

      st.bodyMat.opacity = vis * 0.88;
      st.bodyMat.emissive.copy(st.baseEmissive).lerp(this._curAccent, 0.22);
      st.beadMat.opacity = vis * 0.92;

      // Subtle organic buoyant breathing flex + serene 3D sea-current tumble
      const flex = Math.sin(t * 0.42 + st.phase) * 0.032;
      st.root.scale.set(
        st.baseScale * (1.0 + flex),
        st.baseScale * (1.0 - flex * 0.6),
        st.baseScale * (1.0 + flex * 1.4)
      );
      st.root.rotation.set(
        st.baseRotX + Math.sin(t * st.spinX + st.phase) * 0.58,
        st.baseRotY + Math.cos(t * st.spinY + st.phase * 1.2) * 0.65,
        st.baseRotZ + t * st.spinZ
      );
    }
  },
};
