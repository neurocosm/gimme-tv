import * as THREE from 'three';
import { ensureMarineHelpers } from '../marineHelpers.js';
import {
  RAPTOR_VERTEX_SHADER,
  RAPTOR_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 20,
  rootProp: "raptorGroup",

  init() {
    ensureMarineHelpers(this);
    this.raptorGroup = new THREE.Group();
    this.raptors = [];

    // Helper: Paint crisp 1024x512 procedural feather atlas encoding:
    //   R = ink-wash plumage density (high in torso/coverts, soft at outer wingtips/tail)
    //   G = feather barb/shaft striations & natural underwing barring
    //   B = sunlit translucent backlight mask (strong along primary tips, trailing edge & fanned tail)
    //   A = razor-sharp feathered wing & tail silhouette alpha mask
    const createRaptorFeatherTex = (variant) => {
      const W = 1024;
      const H = 512;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, W, H);

      const cx = W * 0.5;
      const isFalcon = variant === 'falcon';
      const isOwl = variant === 'owl';

      // Helper to paint one tapered individual feather (quill + translucent sunlit edges)
      const drawFeather = (x0, y0, angle, len, halfW, inkR, grainG, rimB, alpha = 1.0) => {
        ctx.save();
        ctx.translate(x0, y0);
        ctx.rotate(angle);
        const grad = ctx.createLinearGradient(0, 0, len, 0);
        const r0 = Math.round(inkR * 255);
        const r1 = Math.round(Math.max(22, inkR * 0.42 * 255));
        const g0 = Math.round(grainG * 255);
        const b0 = Math.round(Math.min(255, rimB * 0.55 * 255));
        const b1 = Math.round(Math.min(255, Math.max(150, rimB * 255)));
        grad.addColorStop(0.0, `rgba(${r0}, ${g0}, ${b0}, ${alpha})`);
        grad.addColorStop(0.62, `rgba(${Math.round((r0 + r1) * 0.5)}, ${Math.min(255, g0 + 24)}, ${Math.round((b0 + b1) * 0.6)}, ${alpha})`);
        grad.addColorStop(1.0, `rgba(${r1}, ${Math.min(255, g0 + 38)}, ${b1}, ${alpha * 0.92})`);
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.moveTo(0, -halfW * 0.72);
        ctx.bezierCurveTo(len * 0.35, -halfW * 1.06, len * 0.78, -halfW * 0.85, len, 0);
        ctx.bezierCurveTo(len * 0.78, halfW * 0.85, len * 0.35, halfW * 1.06, 0, halfW * 0.72);
        ctx.closePath();
        ctx.fill();

        // Delicate sunlit feather rachis (central quill shaft)
        ctx.strokeStyle = `rgba(${Math.max(15, r1 - 15)}, 228, ${Math.min(255, b1 + 20)}, ${alpha * 0.34})`;
        ctx.lineWidth = Math.max(1.2, halfW * 0.14);
        ctx.beginPath();
        ctx.moveTo(len * 0.08, 0);
        ctx.lineTo(len * 0.92, 0);
        ctx.stroke();
        ctx.restore();
      };

      // 1. Fanned Tail (broad fanned eagle/hawk, sleek wedge falcon, soft rounded compact owl tail)
      const tailRootY = isFalcon ? 318 : (isOwl ? 314 : 326);
      const tailCount = isFalcon ? 7 : (isOwl ? 9 : 9);
      const tailSpread = isFalcon ? 0.34 : (isOwl ? 0.54 : 0.78);
      const tailLenBase = isFalcon ? 168 : (isOwl ? 124 : 158);
      for (let i = 0; i < tailCount; i++) {
        const u = tailCount > 1 ? (i / (tailCount - 1)) * 2 - 1 : 0;
        const ang = Math.PI * 0.5 + u * tailSpread;
        const fLen = tailLenBase * (1.0 - Math.abs(u) * (isFalcon ? 0.10 : (isOwl ? 0.18 : 0.13)));
        const fW = isFalcon ? 13.5 : (isOwl ? 22.0 : 19.5);
        const rimGlow = 0.74 + Math.abs(u) * 0.22;
        drawFeather(cx + u * (isFalcon ? 8 : 14), tailRootY, ang, fLen, fW, 0.56, 0.58 + (i % 2) * 0.14, rimGlow, 0.96);
      }

      // 2. Sculpted Wings (symmetric left & right)
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(cx, 0);
        ctx.scale(side, 1);

        if (isOwl) {
          // --- Broad, Rounded Moth-Silent Owl Wings ---
          const oGrad = ctx.createLinearGradient(0, 120, 0, 305);
          oGrad.addColorStop(0.0, 'rgba(224, 150, 74, 0.98)');   // Soft plush leading edge
          oGrad.addColorStop(0.55, 'rgba(154, 185, 145, 0.96)'); // Broad silent flight feathers
          oGrad.addColorStop(0.85, 'rgba(105, 210, 212, 0.94)'); // Luminous soft-fringed trailing edge
          oGrad.addColorStop(1.0, 'rgba(72, 232, 248, 0.92)');
          ctx.fillStyle = oGrad;

          ctx.beginPath();
          ctx.moveTo(14, 142);
          ctx.bezierCurveTo(112, 114, 248, 108, 368, 134);
          ctx.bezierCurveTo(432, 148, 464, 184, 456, 224);
          ctx.bezierCurveTo(444, 266, 376, 294, 276, 298);
          ctx.bezierCurveTo(168, 302, 74, 294, 14, 268);
          ctx.closePath();
          ctx.fill();

          // Soft rounded scalloped secondary & outer owl feathers
          for (let s = 0; s < 12; s++) {
            const st = s / 11;
            const sx = 42 + st * 340;
            const sy = 268 - Math.pow(st, 1.7) * 44 + Math.sin(st * Math.PI) * 14;
            const sLen = 40 + Math.sin(st * Math.PI) * 16;
            const sAng = Math.PI * 0.5 + 0.10 - st * 0.36;
            drawFeather(sx, sy, sAng, sLen, 19.0, 0.46, 0.68 + (s % 2) * 0.14, 0.90, 0.95);
          }

          // Broad rounded owl wingtip primaries (softly notched, not razor-pointed)
          const owlTips = [
            { x: 412, y: 152, ang: -0.10, len: 74, w: 15.5 },
            { x: 422, y: 174, ang:  0.04, len: 80, w: 16.5 },
            { x: 418, y: 198, ang:  0.18, len: 78, w: 16.5 },
            { x: 404, y: 222, ang:  0.34, len: 72, w: 16.0 },
            { x: 382, y: 244, ang:  0.50, len: 64, w: 15.5 },
          ];
          for (let p = 0; p < owlTips.length; p++) {
            const pr = owlTips[p];
            drawFeather(pr.x, pr.y, pr.ang, pr.len, pr.w, 0.42, 0.72, 0.98, 0.96);
          }

          // Iconic concentric owl underwing barring bands
          ctx.strokeStyle = 'rgba(230, 88, 36, 0.28)';
          ctx.lineWidth = 7.0;
          for (let band = 0; band < 4; band++) {
            const by = 166 + band * 30;
            ctx.beginPath();
            ctx.moveTo(42, by);
            ctx.quadraticCurveTo(230, by - 14, 412 - band * 16, by + 18);
            ctx.stroke();
          }
        } else if (!isFalcon) {
          // --- Broad Thermal Soarer (Golden Eagle / Red-Tailed Hawk) ---
          const wGrad = ctx.createLinearGradient(0, 125, 0, 295);
          wGrad.addColorStop(0.0, 'rgba(235, 130, 55, 0.98)');
          wGrad.addColorStop(0.54, 'rgba(162, 165, 125, 0.96)');
          wGrad.addColorStop(0.84, 'rgba(110, 195, 198, 0.94)');
          wGrad.addColorStop(1.0, 'rgba(72, 220, 248, 0.92)');
          ctx.fillStyle = wGrad;

          ctx.beginPath();
          ctx.moveTo(14, 146);
          ctx.bezierCurveTo(108, 128, 224, 108, 326, 120);
          ctx.bezierCurveTo(366, 125, 396, 138, 412, 154);
          ctx.bezierCurveTo(404, 196, 386, 232, 356, 256);
          ctx.bezierCurveTo(286, 282, 178, 292, 86, 286);
          ctx.bezierCurveTo(48, 282, 24, 272, 12, 258);
          ctx.closePath();
          ctx.fill();

          const secCount = 11;
          for (let s = 0; s < secCount; s++) {
            const st = s / (secCount - 1);
            const sx = 46 + st * 298;
            const sy = 258 - Math.pow(st, 1.45) * 28 + Math.sin(st * Math.PI) * 10;
            const sLen = 42 + Math.sin(st * Math.PI) * 14;
            const sAng = Math.PI * 0.5 + 0.14 - st * 0.24;
            drawFeather(sx, sy, sAng, sLen, 16.5, 0.48, 0.62 + (s % 2) * 0.10, 0.88, 0.95);
          }

          const primaries = [
            { x: 374, y: 134, ang: -0.22, len: 108, w: 11.0 },
            { x: 386, y: 150, ang: -0.09, len: 120, w: 11.8 },
            { x: 386, y: 170, ang:  0.04, len: 122, w: 12.0 },
            { x: 378, y: 192, ang:  0.17, len: 116, w: 11.8 },
            { x: 365, y: 214, ang:  0.31, len: 104, w: 11.5 },
            { x: 348, y: 234, ang:  0.46, len:  90, w: 11.2 },
          ];
          for (let p = 0; p < primaries.length; p++) {
            const pr = primaries[p];
            drawFeather(pr.x, pr.y, pr.ang, pr.len, pr.w, 0.44, 0.66, 0.98, 0.97);
          }

          const covGrad = ctx.createLinearGradient(0, 118, 0, 218);
          covGrad.addColorStop(0.0, 'rgba(245, 115, 36, 0.65)');
          covGrad.addColorStop(1.0, 'rgba(180, 140, 80, 0.0)');
          ctx.fillStyle = covGrad;
          ctx.beginPath();
          ctx.moveTo(16, 146);
          ctx.bezierCurveTo(118, 128, 232, 110, 344, 126);
          ctx.bezierCurveTo(306, 184, 182, 208, 18, 210);
          ctx.closePath();
          ctx.fill();
        } else {
          // --- Sleek Swept Scythe Wings (Peregrine Falcon) ---
          const fGrad = ctx.createLinearGradient(0, 118, 460, 255);
          fGrad.addColorStop(0.0, 'rgba(232, 132, 58, 0.98)');
          fGrad.addColorStop(0.55, 'rgba(148, 178, 142, 0.95)');
          fGrad.addColorStop(1.0, 'rgba(72, 224, 246, 0.93)');
          ctx.fillStyle = fGrad;

          ctx.beginPath();
          ctx.moveTo(12, 148);
          ctx.bezierCurveTo(92, 124, 168, 108, 224, 122);
          ctx.bezierCurveTo(316, 146, 412, 184, 492, 236);
          ctx.bezierCurveTo(398, 232, 304, 224, 216, 242);
          ctx.bezierCurveTo(136, 258, 62, 266, 12, 250);
          ctx.closePath();
          ctx.fill();

          for (let p = 0; p < 5; p++) {
            const pt = p / 4;
            const px = 278 + pt * 124;
            const py = 186 + pt * 32;
            drawFeather(px, py, 0.34 + pt * 0.05, 86 - pt * 10, 9.5, 0.48, 0.72, 0.95, 0.84);
          }
        }

        // Delicate underwing feather-barb striations
        ctx.strokeStyle = 'rgba(42, 215, 195, 0.22)';
        ctx.lineWidth = 2.0;
        for (let b = 0; b < 14; b++) {
          const bt = b / 13;
          const bx = 42 + bt * (isFalcon ? 320 : 310);
          ctx.beginPath();
          ctx.moveTo(bx, 144 + bt * (isFalcon ? 45 : 8));
          ctx.lineTo(bx + (isFalcon ? 36 : 10), 270 - bt * (isFalcon ? 32 : 24));
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Wing-Root Torso Bridge (blends seamlessly with the sculpted 3D avian torso!)
      const bodyGrad = ctx.createLinearGradient(0, 82, 0, 350);
      bodyGrad.addColorStop(0.0, 'rgba(235, 138, 92, 0.99)');
      bodyGrad.addColorStop(0.32, 'rgba(248, 124, 46, 1.0)');
      bodyGrad.addColorStop(0.76, 'rgba(222, 140, 68, 0.98)');
      bodyGrad.addColorStop(1.0, 'rgba(165, 165, 122, 0.95)');
      ctx.fillStyle = bodyGrad;

      const bodyHalfW = isFalcon ? 24 : (isOwl ? 38 : 32);
      ctx.beginPath();
      if (isOwl) {
        ctx.ellipse(cx, 206, bodyHalfW, 126, 0, 0, Math.PI * 2);
      } else {
        ctx.moveTo(cx + 3, 62);
        ctx.bezierCurveTo(cx + 12, 72, cx + 16, 92, cx + 15, 112);
        ctx.bezierCurveTo(cx + bodyHalfW * 0.95, 138, cx + bodyHalfW, 200, cx + bodyHalfW * 0.72, 276);
        ctx.bezierCurveTo(cx + 18, 316, cx + 14, 338, cx, 348);
        ctx.bezierCurveTo(cx - 14, 338, cx - 18, 316, cx - bodyHalfW * 0.72, 276);
        ctx.bezierCurveTo(cx - bodyHalfW, 200, cx - bodyHalfW * 0.95, 138, cx - 15, 112);
        ctx.bezierCurveTo(cx - 16, 88, cx - 10, 72, cx - 3, 66);
        ctx.closePath();
      }
      ctx.fill();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    const broadTex = createRaptorFeatherTex('broad');
    const falconTex = createRaptorFeatherTex('falcon');
    const owlTex = createRaptorFeatherTex('owl');

    // Sculpted 3D aerodynamic wing-and-tail mesh (+Y = forward, +-X = wingspan, -Z = dorsal UP, +Z = ventral)
    const buildRaptorGeo = (dihedralCurl, camberDepth) => {
      const geo = new THREE.PlaneGeometry(5.2, 2.6, 44, 24);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const ax = Math.abs(x) / 2.6;
        const ny = y / 1.3;
        const breast = Math.exp(-ax * ax * 9.0) * Math.exp(-Math.pow((ny - 0.10) * 2.1, 2)) * camberDepth;
        const wingCamber = Math.exp(-Math.pow((ny - 0.16) * 2.4, 2)) * (1.0 - ax * 0.65) * 0.10;
        const wingDihedral = -Math.pow(ax, 1.85) * dihedralCurl;
        const tipUpcurl = -Math.pow(Math.max(0, ax - 0.68) / 0.32, 2.0) * 0.18;
        pos.setZ(i, breast + wingCamber + wingDihedral + tipUpcurl);
      }
      geo.computeVertexNormals();
      return geo;
    };

    const broadGeo = buildRaptorGeo(0.26, 0.18);
    const falconGeo = buildRaptorGeo(0.16, 0.14);
    const owlGeo = buildRaptorGeo(0.20, 0.20);

    // Helper: Build sculpted 3D avian torso + head + beak + owl facial disc/ear tufts/eyes
    // Built in holder space (+X = forward, +Y = dorsal UP, +-Z = width) so horizon silhouettes have real 3D volume!
    const buildSculptedBirdBody = (spec) => {
      const bodyGrp = new THREE.Group();
      const bodyMats = [];
      const bodyMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.bodyHex),
        roughness: 0.68,
        metalness: 0.06,
        emissive: new THREE.Color(spec.midHex),
        emissiveIntensity: 0.26,
        transparent: true,
        opacity: 0.0,
        depthWrite: true,
      });
      bodyMats.push({ mat: bodyMat, maxOp: 0.94 });

      // Aerodynamic 3D torso fuselage along +X
      const torsoLen = spec.isOwl ? 1.18 : 1.34;
      const torsoGeo = this._buildLoftedMarineBody(torsoLen, 22, 16, (u) => {
        const hull = Math.sin(Math.pow(u, 0.78) * Math.PI);
        const chest = Math.exp(-Math.pow((u - 0.62) / 0.24, 2)) * (spec.isOwl ? 0.075 : 0.055);
        const r = Math.max(0.018, hull * (spec.isOwl ? 0.22 : 0.17) + chest);
        return {
          rz: r * (spec.isOwl ? 0.95 : 0.84),
          ryTop: r * 0.82,
          ryBot: r * (spec.isOwl ? 1.05 : 0.95),
          yCenter: -0.02,
        };
      });
      torsoGeo.translate(0.06, -0.02, 0);
      bodyGrp.add(new THREE.Mesh(torsoGeo, bodyMat));

      // Sculpted Head
      const headMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.headHex || spec.bodyHex),
        roughness: 0.62,
        metalness: 0.06,
        emissive: new THREE.Color(spec.rimHex),
        emissiveIntensity: spec.isOwl ? 0.22 : 0.14,
        transparent: true,
        opacity: 0.0,
        depthWrite: true,
      });
      bodyMats.push({ mat: headMat, maxOp: 0.96 });

      const headR = spec.isOwl ? 0.205 : 0.135;
      const headGeo = new THREE.SphereGeometry(headR, 14, 12);
      headGeo.scale(spec.isOwl ? 0.88 : 1.18, spec.isOwl ? 0.96 : 0.88, spec.isOwl ? 1.12 : 0.86);
      const headX = spec.isOwl ? 0.68 : 0.78;
      const headY = spec.isOwl ? 0.04 : 0.06;
      headGeo.translate(headX, headY, 0);
      bodyGrp.add(new THREE.Mesh(headGeo, headMat));

      // Hooked Raptor Beak or Tucked Owl Beak
      const beakMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(spec.beakHex || '#e5b84b'),
        roughness: 0.34,
        metalness: 0.18,
        emissive: new THREE.Color('#6b4d14'),
        emissiveIntensity: 0.20,
        transparent: true,
        opacity: 0.0,
      });
      bodyMats.push({ mat: beakMat, maxOp: 0.96 });

      const beakCurve = new THREE.CatmullRomCurve3(
        spec.isOwl
          ? [
              new THREE.Vector3(headX + 0.15, headY - 0.01, 0),
              new THREE.Vector3(headX + 0.22, headY - 0.04, 0),
              new THREE.Vector3(headX + 0.21, headY - 0.09, 0),
            ]
          : [
              new THREE.Vector3(headX + 0.12, headY + 0.02, 0),
              new THREE.Vector3(headX + 0.25, headY + 0.01, 0),
              new THREE.Vector3(headX + 0.31, headY - 0.07, 0),
            ]
      );
      const beakGeo = new THREE.TubeGeometry(beakCurve, 8, spec.isOwl ? 0.030 : 0.036, 7, false);
      const bPos = beakGeo.attributes.position;
      for (let k = 0; k < bPos.count; k++) {
        const bx = bPos.getX(k);
        const bt = THREE.MathUtils.clamp((bx - (headX + 0.12)) / 0.20, 0, 1);
        const shrink = 1.0 - bt * 0.72;
        bPos.setZ(k, bPos.getZ(k) * shrink);
      }
      beakGeo.computeVertexNormals();
      bodyGrp.add(new THREE.Mesh(beakGeo, beakMat));

      // Owl-Specific Signature Anatomy: Luminous Facial Disc, Twin Ear Tufts & Glowing Amber Eyes!
      if (spec.isOwl) {
        if (spec.faceDiscHex) {
          const discMat = new THREE.MeshStandardMaterial({
            color: new THREE.Color(spec.faceDiscHex),
            roughness: 0.55,
            metalness: 0.04,
            emissive: new THREE.Color(spec.faceDiscHex),
            emissiveIntensity: 0.26,
            transparent: true,
            opacity: 0.0,
          });
          bodyMats.push({ mat: discMat, maxOp: 0.95 });
          const discGeo = new THREE.SphereGeometry(0.175, 12, 10);
          discGeo.scale(0.35, 0.92, 1.06);
          discGeo.translate(headX + 0.13, headY, 0);
          bodyGrp.add(new THREE.Mesh(discGeo, discMat));
        }

        if (spec.hasEarTufts) {
          for (const side of [-1, 1]) {
            const tuftGeo = new THREE.ConeGeometry(0.046, 0.19, 7);
            tuftGeo.rotateZ(0.32);
            tuftGeo.rotateX(side * 0.42);
            tuftGeo.translate(headX - 0.02, headY + 0.19, side * 0.14);
            bodyGrp.add(new THREE.Mesh(tuftGeo, headMat));
          }
        }

        const eyeMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(spec.eyeHex || '#fbbf24'),
          roughness: 0.12,
          metalness: 0.15,
          emissive: new THREE.Color(spec.eyeHex || '#f59e0b'),
          emissiveIntensity: 0.65,
          transparent: true,
          opacity: 0.0,
        });
        bodyMats.push({ mat: eyeMat, maxOp: 0.98 });
        for (const side of [-1, 1]) {
          const eyeGeo = new THREE.SphereGeometry(0.042, 8, 8);
          eyeGeo.translate(headX + 0.14, headY + 0.03, side * 0.095);
          bodyGrp.add(new THREE.Mesh(eyeGeo, eyeMat));
        }
      } else {
        // Sharp dark golden-rimmed raptor eyes
        const eyeMat = new THREE.MeshStandardMaterial({
          color: 0x111318,
          roughness: 0.10,
          metalness: 0.25,
          emissive: 0x3b2c10,
          emissiveIntensity: 0.30,
          transparent: true,
          opacity: 0.0,
        });
        bodyMats.push({ mat: eyeMat, maxOp: 0.96 });
        for (const side of [-1, 1]) {
          const eyeGeo = new THREE.SphereGeometry(0.026, 8, 8);
          eyeGeo.translate(headX + 0.06, headY + 0.03, side * 0.095);
          bodyGrp.add(new THREE.Mesh(eyeGeo, eyeMat));
        }
      }

      return { bodyGrp, bodyMats };
    };

    // Exact basis rotation mapping feather-plane local (+X wing, +Y beak, -Z dorsal) -> holder (+X beak, +Y dorsal, -Z left wing)
    const wingBasisMat = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(0, 0, -1),
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, -1, 0)
    );
    const wingOrientQuat = new THREE.Quaternion().setFromRotationMatrix(wingBasisMat);

    // 6 Horizon-Gliding Birds of Prey (3 Diurnal Raptors + 3 Nocturnal Owls) across staggered 3D canyon orbits!
    const raptorSpecs = [
      {
        name: 'Golden Eagle',
        isOwl: false,
        geo: broadGeo,
        tex: broadTex,
        scale: 1.06,
        centerX: -1.6,
        centerY: 1.15,
        baseZ: -7.8,
        radiusX: 7.4,
        radiusY: 0.95,
        radiusZ: 3.4,
        speed: 0.155,
        dir: 1,
        phase: 0.35,
        beatPeriod: 13.5,
        beatDur: 3.1,
        beatOffset: 1.8,
        baseOpacity: 0.92,
        bodyHex: '#332318',
        headHex: '#5c3f24', // Golden-naped crown
        beakHex: '#e6b84c',
        coreHex: '#1f1612',
        midHex:  '#463124',
        rimHex:  '#f4be74',
      },
      {
        name: 'Barn Owl',
        isOwl: true,
        geo: owlGeo,
        tex: owlTex,
        scale: 0.88,
        centerX: -0.6,
        centerY: -0.35,
        baseZ: -6.8,
        radiusX: 6.8,
        radiusY: 0.85,
        radiusZ: 2.9,
        speed: 0.145,
        dir: -1,
        phase: 2.15,
        beatPeriod: 8.6,    // Owls glide silently with soft slow buoyant wingbeats
        beatDur: 2.9,
        beatOffset: 3.4,
        baseOpacity: 0.94,
        bodyHex: '#e6d8c3', // Creamy pearl-ivory breast
        headHex: '#c89b66', // Warm golden-ochre cloak
        faceDiscHex: '#faf6ef', // Iconic luminous heart-shaped white Barn Owl face!
        beakHex: '#e2c99e',
        eyeHex: '#1c1410',  // Deep dark liquid Barn Owl eyes
        coreHex: '#b48752',
        midHex:  '#efe4d4',
        rimHex:  '#fff6e6',
      },
      {
        name: 'Great Horned Owl',
        isOwl: true,
        geo: owlGeo,
        tex: owlTex,
        scale: 0.96,
        centerX: -1.8,
        centerY: 0.25,
        baseZ: -9.8,
        radiusX: 8.0,
        radiusY: 1.05,
        radiusZ: 3.6,
        speed: 0.132,
        dir: 1,
        phase: 4.10,
        beatPeriod: 9.8,
        beatDur: 3.2,
        beatOffset: 6.2,
        baseOpacity: 0.90,
        hasEarTufts: true,
        bodyHex: '#4f3d2e',
        headHex: '#5c4635',
        faceDiscHex: '#9c7d5c',
        beakHex: '#2c2622',
        eyeHex: '#fbbf24',  // Glowing golden-amber hunter eyes
        coreHex: '#2e231b',
        midHex:  '#6b533e',
        rimHex:  '#e8c48e',
      },
      {
        name: 'Red-Tailed Hawk',
        isOwl: false,
        geo: broadGeo,
        tex: broadTex,
        scale: 0.86,
        centerX: -0.4,
        centerY: -1.05,
        baseZ: -11.2,
        radiusX: 8.6,
        radiusY: 1.10,
        radiusZ: 3.8,
        speed: 0.142,
        dir: -1,
        phase: 5.35,
        beatPeriod: 15.0,
        beatDur: 3.0,
        beatOffset: 8.0,
        baseOpacity: 0.86,
        bodyHex: '#4a2b20',
        headHex: '#3c241b',
        beakHex: '#d8a642',
        coreHex: '#281815',
        midHex:  '#5c3426',
        rimHex:  '#ec9361',
      },
      {
        name: 'Snowy Owl',
        isOwl: true,
        geo: owlGeo,
        tex: owlTex,
        scale: 0.90,
        centerX: -1.0,
        centerY: 1.75,
        baseZ: -12.6,
        radiusX: 9.0,
        radiusY: 0.90,
        radiusZ: 3.9,
        speed: 0.138,
        dir: 1,
        phase: 1.45,
        beatPeriod: 9.2,
        beatDur: 3.0,
        beatOffset: 0.9,
        baseOpacity: 0.90,
        bodyHex: '#eef4fa', // Gleaming Arctic snowy plumage
        headHex: '#f6faff',
        faceDiscHex: '#ffffff',
        beakHex: '#262a32',
        eyeHex: '#facc15',  // Crisp bright lemon-gold Snowy Owl eyes
        coreHex: '#cbd8e6',
        midHex:  '#e9f1f8',
        rimHex:  '#ffffff',
      },
      {
        name: 'Peregrine Falcon',
        isOwl: false,
        geo: falconGeo,
        tex: falconTex,
        scale: 0.72,
        centerX: -1.2,
        centerY: 0.75,
        baseZ: -14.2,
        radiusX: 9.4,
        radiusY: 1.15,
        radiusZ: 4.2,
        speed: 0.195,
        dir: 1,
        figureEight: true,
        phase: 3.25,
        beatPeriod: 11.2,
        beatDur: 2.3,
        beatOffset: 4.8,
        baseOpacity: 0.82,
        bodyHex: '#2d3748',
        headHex: '#1b2230',
        beakHex: '#d4a848',
        coreHex: '#1a202c',
        midHex:  '#3a485c',
        rimHex:  '#e2d4b8',
      },
    ];

    for (let i = 0; i < raptorSpecs.length; i++) {
      const spec = raptorSpecs[i];
      const mat = new THREE.ShaderMaterial({
        vertexShader: RAPTOR_VERTEX_SHADER,
        fragmentShader: RAPTOR_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uPhase: { value: spec.phase },
          uBeat: { value: 0 },
          uBeatVel: { value: 0 },
          uBank: { value: 0 },
          uTex: { value: spec.tex },
          uColorCore: { value: new THREE.Color(spec.coreHex) },
          uColorMid: { value: new THREE.Color(spec.midHex) },
          uColorRim: { value: new THREE.Color(spec.rimHex) },
          uOpacity: { value: 0.0 },
        },
      });

      const holder = new THREE.Group();
      holder.rotation.order = 'YZX'; // True 3D horizon orientation: Y = compass heading, Z = climb pitch, X = wing bank!

      // Feathered translucent wing & tail airfoil rotated cleanly into +X forward / +Y up horizon space
      const wingPivot = new THREE.Group();
      wingPivot.quaternion.copy(wingOrientQuat);
      const wingMesh = new THREE.Mesh(spec.geo, mat);
      wingPivot.add(wingMesh);
      holder.add(wingPivot);

      // Sculpted 3D torso, head, hooked beak / owl facial disc, ear tufts & eyes
      const { bodyGrp, bodyMats } = buildSculptedBirdBody(spec);
      holder.add(bodyGrp);

      holder.scale.setScalar(spec.scale);
      this.raptorGroup.add(holder);

      this.raptors.push({
        holder,
        mat,
        bodyMats,
        spec,
        baseCore: new THREE.Color(spec.coreHex),
        baseMid: new THREE.Color(spec.midHex),
        baseRim: new THREE.Color(spec.rimHex),
        curYaw: 0,
        curPitch: 0,
        curBank: 0,
      });
    }

    this.raptorGroup.visible = false;
    this.scene.add(this.raptorGroup);
    return this.raptorGroup;
  },

  update({ dt: safeDt, t, weight: wRaptors, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(20);
    for (let i = 0; i < this.raptors.length; i++) {
      const r = this.raptors[i];
      const sp = r.spec;
      const a = t * sp.speed * sp.dir + sp.phase;
      const rx = sp.radiusX * stageScaleX;
      const ry = sp.radiusY;
      const rz = sp.radiusZ;
      const cx = sp.centerX * stageScaleX + anch.x * (i % 2 === 0 ? 0.24 : -0.16);
      const cy = sp.centerY + anch.y * (i % 2 === 0 ? 0.18 : -0.12);

      // True 3D horizontal thermal orbit viewed from a natural horizon camera (~25° gentle altitude tilt)
      let px, py, pz, vx, vy, vz, ax, az;
      const wRate = sp.speed * sp.dir;
      if (sp.figureEight) {
        px = cx + Math.sin(a) * rx;
        pz = sp.baseZ + Math.sin(a * 2.0) * rz * 0.80;
        py = cy + Math.cos(a) * ry * 0.85 + Math.sin(a * 2.0) * 0.45;
        vx = Math.cos(a) * rx * wRate;
        vz = Math.cos(a * 2.0) * 2.0 * rz * 0.80 * wRate;
        vy = (-Math.sin(a) * ry * 0.85 + Math.cos(a * 2.0) * 2.0 * 0.45) * wRate;
        ax = -Math.sin(a) * rx * wRate * wRate;
        az = -Math.sin(a * 2.0) * 4.0 * rz * 0.80 * wRate * wRate;
      } else {
        px = cx + Math.cos(a) * rx + Math.sin(a * 0.37) * 0.65 * stageScaleX;
        pz = sp.baseZ + Math.sin(a) * rz + Math.cos(a * 0.41) * 0.45;
        // Gentle scenic altitude wave (slightly higher on far pass, swooping gracefully nearer on front pass)
        py = cy + Math.sin(a * 0.92 + 0.4) * ry - Math.sin(a) * 0.42;
        vx = (-Math.sin(a) * rx + Math.cos(a * 0.37) * 0.65 * 0.37 * stageScaleX) * wRate;
        vz = (Math.cos(a) * rz - Math.sin(a * 0.41) * 0.45 * 0.41) * wRate;
        vy = (Math.cos(a * 0.92 + 0.4) * 0.92 * ry - Math.cos(a) * 0.42) * wRate;
        ax = (-Math.cos(a) * rx - Math.sin(a * 0.37) * 0.65 * 0.137 * stageScaleX) * wRate * wRate;
        az = (-Math.sin(a) * rz - Math.cos(a * 0.41) * 0.45 * 0.168) * wRate * wRate;
      }

      // Graceful intermittent wingbeats (raptors soar ~10-12s between deep strokes; owls beat more softly & steadily)
      const beatCycle = (t + sp.beatOffset) % sp.beatPeriod;
      let beatVal = 0.0;
      let beatVel = 0.0;
      if (beatCycle < sp.beatDur) {
        const p = beatCycle / sp.beatDur;
        const env = Math.sin(p * Math.PI);
        const stroke = Math.sin(p * Math.PI * 2.0);
        beatVal = env * stroke * (sp.isOwl ? 0.88 : 1.0);
        beatVel = env * Math.cos(p * Math.PI * 2.0) * (sp.isOwl ? 0.88 : 1.0);
      }

      // Subtle buoyant vertical lift during each downstroke
      const liftY = -beatVal * 0.14;
      r.holder.position.set(px, py + liftY, pz);

      // True 3D horizon orientation (+X beak along velocity, +Y dorsal up, natural inward banking in turns!)
      const horizSpd = Math.hypot(vx, vz) + 0.0001;
      const targetYaw = Math.atan2(-vz, vx);
      let yd = targetYaw - r.curYaw;
      while (yd > Math.PI) yd -= Math.PI * 2;
      while (yd < -Math.PI) yd += Math.PI * 2;
      r.curYaw += yd * (1.0 - Math.exp(-4.5 * safeDt));

      const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, horizSpd) * 0.85, -0.34, 0.34);
      r.curPitch = THREE.MathUtils.damp(r.curPitch, targetPitch, 4.0, safeDt);

      // Compute horizontal curvature to bank wings smoothly inward into every thermal turn
      // plus a gentle scenic tilt toward the viewer so wingspans read dramatically from the horizon!
      const crossXZ = (vx * az - vz * ax) / (horizSpd * horizSpd + 0.12);
      const scenicTilt = (vx >= 0 ? -0.26 : 0.26) + Math.sin(a) * 0.18;
      const targetBank = THREE.MathUtils.clamp(crossXZ * 1.15 + scenicTilt, -0.78, 0.78);
      r.curBank = THREE.MathUtils.damp(r.curBank, targetBank, 2.6, safeDt);

      r.holder.rotation.set(r.curBank, r.curYaw, r.curPitch);

      // Soft edge fade + subtle atmospheric distance softening on far canyon passes
      const edgeFadeX = THREE.MathUtils.smoothstep(14.5 * stageScaleX - Math.abs(px), 0.0, 2.8);
      const edgeFadeY = THREE.MathUtils.smoothstep(7.2 - Math.abs(py), 0.0, 1.8);
      const depthFade = THREE.MathUtils.clamp(THREE.MathUtils.mapLinear(pz, -18.5, -5.0, 0.56, 1.0), 0.56, 1.0);
      const hudSoften = px > 4.6 * stageScaleX ? 0.76 : 1.0;
      const vis = wRaptors * sp.baseOpacity * edgeFadeX * edgeFadeY * depthFade * hudSoften;

      const u = r.mat.uniforms;
      u.uTime.value = t;
      u.uBeat.value = beatVal;
      u.uBeatVel.value = beatVel;
      u.uBank.value = r.curBank;
      u.uOpacity.value = vis;
      // Harmonize plumage gently with the active scene palette while keeping Snowy/Barn Owls luminous
      const tintAmt = sp.isOwl ? 0.10 : 0.18;
      u.uColorCore.value.copy(r.baseCore).lerp(this._curAccent, tintAmt * 0.8);
      u.uColorMid.value.copy(r.baseMid).lerp(this._curKey, tintAmt);
      u.uColorRim.value.copy(r.baseRim).lerp(this._curRim, sp.isOwl ? 0.22 : 0.40);

      for (let m = 0; m < r.bodyMats.length; m++) {
        const bm = r.bodyMats[m];
        bm.mat.opacity = vis * bm.maxOp;
        bm.mat.depthWrite = vis > 0.35;
      }
    }
  },
};
