import * as THREE from 'three';
import { ensureMarineHelpers } from '../marineHelpers.js';

class WorldHelpers {
  _createCephalopodMaterial({
    map = null,
    color = 0xffffff,
    roughness = 0.36,
    metalness = 0.08,
    emissive = 0x160c14,
    emissiveIntensity = 0.24,
    maxOp = 0.92,
    sharedUniforms = null,
    side = THREE.FrontSide,
  }) {
    const uniforms = sharedUniforms || {
      uSwimPhase: { value: 0.0 },
      uChromaPhase: { value: 0.0 },
      uChromaColor: { value: new THREE.Color('#f59e0b') },
      uChromaStrength: { value: 0.72 },
      uFlareAmt: { value: 0.24 },
      uWaveAmp: { value: 0.22 },
      uFinAmp: { value: 0.16 },
    };

    const mat = new THREE.MeshStandardMaterial({
      map,
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
      transparent: true,
      opacity: 0.0,
      depthWrite: true,
      side,
    });

    mat.customProgramCacheKey = () => 'cephalopod-drift-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSwimPhase = uniforms.uSwimPhase;
      shader.uniforms.uChromaPhase = uniforms.uChromaPhase;
      shader.uniforms.uChromaColor = uniforms.uChromaColor;
      shader.uniforms.uChromaStrength = uniforms.uChromaStrength;
      shader.uniforms.uFlareAmt = uniforms.uFlareAmt;
      shader.uniforms.uWaveAmp = uniforms.uWaveAmp;
      shader.uniforms.uFinAmp = uniforms.uFinAmp;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute vec4 aCephMeta;
          uniform float uSwimPhase;
          uniform float uFlareAmt;
          uniform float uWaveAmp;
          uniform float uFinAmp;
          varying vec3 vCephLocalPos;
          varying vec4 vCephMeta;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vCephMeta = aCephMeta;
          float cArmT = aCephMeta.x;
          float cPhase = aCephMeta.y;
          float cFinW = aCephMeta.z;
          float cKind = aCephMeta.w;

          if (cKind > 2.5) {
            // Smooth rhythmic jet-propulsion mantle breathing
            float mPulse = sin(uSwimPhase);
            float mBreath = 1.0 + mPulse * 0.072 * cFinW;
            transformed.y *= mBreath;
            transformed.z *= mBreath;
            transformed.x -= mPulse * 0.036 * cFinW;
          } else if (cKind > 1.5) {
            // Silky continuous ribbon wave along squid diamond side fins
            float finWave = sin(uSwimPhase * 2.25 - transformed.x * 5.2 + cPhase) * cFinW * uFinAmp;
            transformed.y += finWave;
          } else if (cKind > 0.5) {
            // Articulated 3D traveling wave + jet-glide billow/tuck + curling distal tips
            float armPow = cArmT * cArmT;
            float armEase = pow(max(cArmT, 0.0001), 1.32);
            vec2 radialYZ = vec2(transformed.y, transformed.z);
            float rLen = length(radialYZ);
            vec2 rDir = rLen > 0.001 ? radialYZ / rLen : vec2(cos(cPhase), sin(cPhase));
            float flarePulse = (0.30 + 0.70 * sin(uSwimPhase - cArmT * 1.45)) * uFlareAmt * armEase;
            transformed.y += rDir.x * flarePulse;
            transformed.z += rDir.y * flarePulse;

            float wY = sin(uSwimPhase * 1.18 - cArmT * 5.2 + cPhase) * uWaveAmp * armPow;
            float wZ = cos(uSwimPhase * 0.94 - cArmT * 4.4 + cPhase * 1.35) * uWaveAmp * 0.85 * armPow;
            transformed.y += wY;
            transformed.z += wZ;

            float tipCurl = smoothstep(0.58, 1.0, cArmT);
            transformed.y += sin(uSwimPhase * 0.82 + cPhase + cArmT * 3.6) * tipCurl * uWaveAmp * 0.34;
            transformed.x += (1.0 - cos(tipCurl * 0.82)) * 0.09;
          }
          vCephLocalPos = transformed;`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uChromaPhase;
          uniform vec3 uChromaColor;
          uniform float uChromaStrength;
          varying vec3 vCephLocalPos;
          varying vec4 vCephMeta;

          vec2 evalCephChroma(vec3 lp, float ph) {
            float w1 = 0.5 + 0.5 * sin(lp.x * 4.3 - ph * 1.65 + sin(lp.y * 5.2 + lp.z * 5.2) * 0.95);
            float w2 = 0.5 + 0.5 * sin(lp.x * 7.6 + lp.z * 6.0 - ph * 2.30);
            float band = smoothstep(0.26, 0.92, w1 * 0.68 + w2 * 0.32);
            float irid = pow(0.5 + 0.5 * sin(lp.x * 16.0 - lp.y * 13.5 + ph * 1.95), 4.0);
            return vec2(band, irid);
          }`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          vec2 cephCh = evalCephChroma(vCephLocalPos, uChromaPhase);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.78 + uChromaColor * 0.42, cephCh.x * uChromaStrength * 0.24);`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          vec2 cephChEm = evalCephChroma(vCephLocalPos, uChromaPhase);
          float cephGlowMask = (0.30 + 0.70 * cephChEm.x) * uChromaStrength;
          totalEmissiveRadiance += uChromaColor * (cephGlowMask * 0.36 + cephChEm.y * uChromaStrength * 0.16);`
        );
    };

    mat.userData.cephUniforms = uniforms;
    mat.userData.maxOp = maxOp;
    return mat;
  }
}
const HELPER_NAMES = Object.getOwnPropertyNames(WorldHelpers.prototype).filter((n) => n !== 'constructor');

export default {
  id: 31,
  rootProp: "cephGroup",

  init() {
    ensureMarineHelpers(this);
    for (let hi = 0; hi < HELPER_NAMES.length; hi++) {
      const hn = HELPER_NAMES[hi];
      this[hn] = WorldHelpers.prototype[hn];
    }
    this.cephGroup = new THREE.Group();
    this.cephItems = [];
    this.cephTargetActive = 5;
    this._cephSpawnSeq = 10;
    const maxAniso = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());

    // Procedural Rich Natural Reef Chromatophore Skin Texture (mottled spots, organic dorsal-to-ventral shading, & sucker rows for arms)
    const createCephSkinTex = ({ dorsalTop, dorsalMid, ventral, spotDark, spotLight, isArm = false, isSquid = false }) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');

      // v (y in canvas) wraps around cross-section theta: top/dorsal around y=128, bottom/ventral around y=384
      const grad = ctx.createLinearGradient(0, 0, 0, 512);
      grad.addColorStop(0.00, dorsalMid);
      grad.addColorStop(0.24, dorsalTop);
      grad.addColorStop(0.48, dorsalMid);
      grad.addColorStop(0.66, ventral);
      grad.addColorStop(0.84, ventral);
      grad.addColorStop(1.00, dorsalMid);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Organic mottled reef chromatophore flecks & soft dermal dappling (deterministic pseudo-random)
      let seed = (dorsalTop.charCodeAt(1) * 73 + ventral.charCodeAt(2) * 31 + (isArm ? 19 : 7)) % 997;
      const rand = () => {
        seed = (seed * 48271) % 2147483647;
        return (seed & 0xffff) / 0xffff;
      };

      const spotCount = isSquid ? 260 : 210;
      for (let i = 0; i < spotCount; i++) {
        const sx = rand() * 512;
        const sy = rand() * 512;
        // Concentrate rich pigment spots dorsally & laterally, keep underside softer
        const ventralMask = Math.exp(-Math.pow((sy - 384) / 84, 2.0));
        if (ventralMask > 0.55 && rand() < 0.72) continue;
        const rx = (isSquid ? 3.5 : 5.0) + rand() * (isSquid ? 9.5 : 15.0);
        const ry = rx * (0.55 + rand() * 0.65);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rand() * Math.PI);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = rand() < 0.58 ? spotDark : spotLight;
        ctx.fill();
        // Subtle organic ocellus ring on occasional octopus dorsal patches
        if (!isSquid && !isArm && rand() > 0.84) {
          ctx.strokeStyle = spotLight;
          ctx.lineWidth = 2.0;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Soft natural dermal ripples / chromatophore bands
      for (let i = 0; i < 24; i++) {
        const x0 = (i / 24) * 512;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,240,224,0.06)' : 'rgba(18,8,14,0.08)';
        ctx.fillRect(x0, 0, 10, 310);
      }

      // Crisp double rows of pale ivory-cream suckers along the ventral underside of octopus arms
      if (isArm && !isSquid) {
        for (let i = 0; i < 22; i++) {
          const t = i / 22;
          const sx = 24 + t * 468;
          const r = Math.max(2.6, (1.0 - t * 0.68) * 10.5);
          for (let side = -1; side <= 1; side += 2) {
            const sy = 384 + side * (r * 1.18 + 3.0);
            ctx.beginPath();
            ctx.arc(sx, sy, r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(252, 238, 222, 0.88)';
            ctx.fill();
            ctx.lineWidth = 1.6;
            ctx.strokeStyle = 'rgba(120, 62, 48, 0.45)';
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(sx, sy, r * 0.44, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(168, 104, 86, 0.52)';
            ctx.fill();
          }
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = maxAniso;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    // Expressive Cephalopod Eye Textures (horizontal-bar pupil for octopus, pearlescent gold-rimmed obsidian for squid)
    const createCephEyeTex = (isSquid) => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d');
      if (isSquid) {
        const g = ctx.createRadialGradient(64, 64, 16, 64, 64, 62);
        g.addColorStop(0.0, '#060812');
        g.addColorStop(0.56, '#0c1628');
        g.addColorStop(0.70, '#7dd3fc');
        g.addColorStop(0.84, '#fcd34d');
        g.addColorStop(1.0, '#1e293b');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
        ctx.beginPath();
        ctx.arc(50, 48, 9, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.fill();
      } else {
        const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 64);
        g.addColorStop(0.0, '#fef08a');
        g.addColorStop(0.45, '#d97706');
        g.addColorStop(0.82, '#7c2d12');
        g.addColorStop(1.0, '#3b150c');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 128, 128);
        // Iconic horizontal octopus slit pupil (cross-browser rounded pill path for Smart TV compatibility)
        ctx.fillStyle = '#09070a';
        ctx.beginPath();
        ctx.arc(32, 64, 10, Math.PI * 0.5, Math.PI * 1.5);
        ctx.lineTo(96, 54);
        ctx.arc(96, 64, 10, -Math.PI * 0.5, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(46, 52, 6, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,252,240,0.68)';
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    const octoEyeTex = createCephEyeTex(false);
    const squidEyeTex = createCephEyeTex(true);

    // Helper: Lofted body mesh with per-vertex aCephMeta attribute (mantle breathing on kindFlag = 3)
    const buildCephBodyGeo = (xStart, xEnd, segX, segTheta, profileFn) => {
      const verts = [];
      const uvs = [];
      const metas = [];
      const indices = [];
      const row = segTheta + 1;

      for (let i = 0; i <= segX; i++) {
        const u = i / segX; // 0 = arm crown end (-X), 1 = leading mantle apex (+X)
        const x = xStart + u * (xEnd - xStart);
        const pr = profileFn(u);
        const rz = Math.max(0.004, pr.rz);
        const ryTop = Math.max(0.004, pr.ryTop);
        const ryBot = Math.max(0.004, pr.ryBot);
        const yCenter = pr.yCenter || 0;
        const breathW = pr.breathW || 0;
        const kindFlag = breathW > 0.001 ? 3.0 : 0.0;

        for (let j = 0; j <= segTheta; j++) {
          const v = j / segTheta;
          const theta = v * Math.PI * 2.0; // 0 = +Z right, PI/2 = +Y dorsal top, PI = -Z left, 3PI/2 = -Y ventral
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);

          // Optional brow ridge bumps over octopus eyes
          const brow = (pr.browAmt || 0) * Math.pow(Math.max(0, Math.sin(theta)), 2.0) * Math.pow(Math.abs(cosT), 1.4);
          const y = yCenter + (sinT >= 0 ? (ryTop + brow) * sinT : ryBot * sinT);
          const z = rz * cosT;

          verts.push(x, y, z);
          uvs.push(u, v);
          metas.push(0.0, 0.0, breathW, kindFlag);
        }
      }

      for (let i = 0; i < segX; i++) {
        for (let j = 0; j < segTheta; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          // Outward CCW winding around +X axis
          indices.push(a, b, d, b, c, d);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aCephMeta', new THREE.Float32BufferAttribute(metas, 4));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Helper: Build a single tapered 3D arm or club-tipped feeding tentacle trailing from base toward -X
    const buildCephArmGeo = ({
      length,
      baseR,
      tipR,
      radialAng,
      rootR,
      spreadOut,
      phase,
      hasSuckers = true,
      hasClub = false,
      segLen = 30,
      segRad = 12,
    }) => {
      const verts = [];
      const uvs = [];
      const metas = [];
      const indices = [];
      const row = segRad + 1;
      const dirY = Math.sin(radialAng);
      const dirZ = Math.cos(radialAng);

      for (let i = 0; i <= segLen; i++) {
        const u = i / segLen; // 0 = head crown attachment, 1 = slender distal tip
        const cx = -0.08 - u * length;
        const arch = rootR + Math.sin(u * Math.PI * 0.78) * spreadOut + u * spreadOut * 0.35;
        const cy = dirY * arch;
        const cz = dirZ * arch;

        let rBase = baseR * Math.pow(1.0 - u, 1.08) + tipR;
        // Squid feeding-tentacle flattened oval paddle club near distal end
        let clubY = 1.0;
        let clubZ = 1.0;
        if (hasClub && u > 0.76) {
          const ct = (u - 0.76) / 0.24;
          const clubBell = Math.sin(ct * Math.PI);
          rBase += clubBell * 0.052;
          clubY = 1.0 + clubBell * 0.65;
          clubZ = 1.0 - clubBell * 0.32;
        }

        for (let j = 0; j <= segRad; j++) {
          const v = j / segRad;
          const phi = v * Math.PI * 2.0;
          // Align phi = 3PI/2 (ventral texture strip at v=0.75) toward the inner center of the crown
          const localAng = phi + radialAng - Math.PI * 0.5;
          let rr = rBase;

          // Subtle sculpted ventral double-row sucker bumps along underside of octopus arms
          if (hasSuckers && u > 0.06 && u < 0.92) {
            const innerAlign = Math.max(0.0, -Math.sin(phi));
            const twinRow = Math.pow(Math.max(0.0, Math.cos((phi - Math.PI * 1.5) * 2.6)), 2.0);
            const suckerWave = Math.pow(Math.max(0.0, Math.sin(u * 22.0 * Math.PI)), 2.0);
            rr += innerAlign * twinRow * suckerWave * rBase * 0.24;
          }

          const py = cy + Math.sin(localAng) * rr * clubY;
          const pz = cz + Math.cos(localAng) * rr * clubZ;
          verts.push(cx, py, pz);
          uvs.push(u, v);
          metas.push(u, phase, 0.0, 1.0);
        }
      }

      for (let i = 0; i < segLen; i++) {
        for (let j = 0; j < segRad; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          // Outward CCW winding along -X arm tube
          indices.push(a, d, b, b, d, c);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aCephMeta', new THREE.Float32BufferAttribute(metas, 4));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Helper: Scalloped webbed skirt connecting the bases of the 8 octopus arms
    const buildOctoSkirtGeo = () => {
      const segU = 10;
      const segV = 40;
      const verts = [];
      const uvs = [];
      const metas = [];
      const indices = [];
      const row = segV + 1;

      for (let i = 0; i <= segU; i++) {
        const u = i / segU; // 0 = crown root, 1 = scalloped outer web margin
        for (let j = 0; j <= segV; j++) {
          const v = j / segV;
          const theta = v * Math.PI * 2.0;
          const scallop = 1.0 - 0.14 * Math.pow(Math.abs(Math.sin(theta * 4.0)), 1.6) * u;
          const x = -0.04 - u * 0.44 * scallop;
          const r = 0.24 + u * 0.24 * scallop;
          const y = Math.sin(theta) * r;
          const z = Math.cos(theta) * r;
          verts.push(x, y, z);
          uvs.push(u * 0.35, v);
          metas.push(u * 0.24, theta, 0.0, 1.0);
        }
      }

      for (let i = 0; i < segU; i++) {
        for (let j = 0; j < segV; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          indices.push(a, d, b, b, d, c);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aCephMeta', new THREE.Float32BufferAttribute(metas, 4));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Helper: Broad sculpted diamond/arrow side fins for reef squids (side = +1 or -1)
    const buildSquidFinGeo = (side) => {
      const segU = 22; // along mantle length
      const segV = 10; // root to outer ribbon edge
      const verts = [];
      const uvs = [];
      const metas = [];
      const indices = [];
      const row = segV + 1;

      for (let i = 0; i <= segU; i++) {
        const u = i / segU; // 0 = rear fin attachment, 1 = leading mantle apex tip
        const x = 0.62 + u * 1.18;
        // Broad diamond/heart-shaped Caribbean/Bigfin reef squid silhouette
        const span = Math.pow(Math.sin(u * Math.PI), 0.78) * (0.64 - 0.14 * u);
        const mantleEdgeZ = Math.max(0.012, 0.26 * Math.sin((0.28 + u * 0.72) * Math.PI));

        for (let j = 0; j <= segV; j++) {
          const v = j / segV; // 0 = mantle root, 1 = outer feathered fin tip
          const z = side * (mantleEdgeZ * 0.78 + v * span);
          const y = 0.02 + Math.sin(v * Math.PI) * 0.04 - v * 0.02;
          verts.push(x, y, z);
          uvs.push(u, v * 0.45);
          metas.push(0.0, side > 0 ? 0.0 : 0.45, Math.pow(v, 1.35), 2.0);
        }
      }

      for (let i = 0; i < segU; i++) {
        for (let j = 0; j < segV; j++) {
          const a = i * row + j;
          const b = (i + 1) * row + j;
          const c = (i + 1) * row + (j + 1);
          const d = i * row + (j + 1);
          if (side > 0) indices.push(a, d, b, b, d, c);
          else indices.push(a, b, d, b, c, d);
        }
      }

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setAttribute('aCephMeta', new THREE.Float32BufferAttribute(metas, 4));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    };

    // Shared Sculpted Geometries for Octopuses & Squids
    const octoBodyGeo = buildCephBodyGeo(-0.12, 1.56, 36, 26, (u) => {
      // u=0 arm crown -> u=0.20 expressive eye head -> u=0.34 neck -> u=0.68 bulbous mantle -> u=1.0 apex
      if (u < 0.34) {
        const k = u / 0.34;
        const headSwell = Math.sin(k * Math.PI);
        return {
          rz: 0.25 + headSwell * 0.11,
          ryTop: 0.25 + headSwell * 0.12,
          ryBot: 0.22 + headSwell * 0.04,
          yCenter: 0.02 * headSwell,
          browAmt: Math.exp(-Math.pow((k - 0.56) / 0.24, 2.0)) * 0.085,
          breathW: 0.0,
        };
      }
      const m = (u - 0.34) / 0.66;
      const sac = Math.pow(Math.sin(m * Math.PI), 0.72);
      const neckBlend = 1.0 - THREE.MathUtils.smoothstep(m, 0.0, 0.24);
      return {
        rz: 0.23 * neckBlend + sac * 0.50,
        ryTop: 0.24 * neckBlend + sac * 0.57,
        ryBot: 0.21 * neckBlend + sac * 0.35,
        yCenter: Math.sin(m * Math.PI) * 0.13,
        browAmt: 0.0,
        breathW: Math.sin(m * Math.PI),
      };
    });
    const octoSkirtGeo = buildOctoSkirtGeo();
    const octoArmGeos = [];
    for (let a = 0; a < 8; a++) {
      const radialAng = ((a + 0.5) / 8) * Math.PI * 2.0;
      const isUpper = Math.sin(radialAng) > 0;
      octoArmGeos.push(
        buildCephArmGeo({
          length: isUpper ? 2.68 : 2.42,
          baseR: 0.138,
          tipR: 0.012,
          radialAng,
          rootR: 0.23,
          spreadOut: isUpper ? 0.42 : 0.34,
          phase: a * 0.92,
          hasSuckers: true,
          hasClub: false,
          segLen: 30,
          segRad: 12,
        })
      );
    }

    const squidBodyGeo = buildCephBodyGeo(-0.22, 1.84, 38, 24, (u) => {
      if (u < 0.24) {
        const k = u / 0.24;
        const headBulb = Math.sin(k * Math.PI);
        return {
          rz: 0.16 + headBulb * 0.095,
          ryTop: 0.15 + headBulb * 0.085,
          ryBot: 0.15 + headBulb * 0.075,
          yCenter: 0.0,
          breathW: 0.0,
        };
      }
      const m = (u - 0.24) / 0.76;
      const collarFlare = Math.exp(-Math.pow((m - 0.05) / 0.08, 2.0)) * 0.045;
      const torpedo = Math.pow(Math.sin(Math.pow(m, 0.76) * Math.PI), 0.68);
      return {
        rz: 0.012 + torpedo * 0.29 + collarFlare,
        ryTop: 0.012 + torpedo * 0.25 + collarFlare * 0.85,
        ryBot: 0.012 + torpedo * 0.24 + collarFlare * 0.85,
        yCenter: 0.0,
        breathW: Math.sin(m * Math.PI),
      };
    });
    const squidFinLGeo = buildSquidFinGeo(1);
    const squidFinRGeo = buildSquidFinGeo(-1);
    const squidArmGeos = [];
    for (let a = 0; a < 8; a++) {
      const radialAng = ((a + 0.5) / 8) * Math.PI * 2.0;
      squidArmGeos.push(
        buildCephArmGeo({
          length: 1.08 + (a % 2) * 0.14,
          baseR: 0.068,
          tipR: 0.009,
          radialAng,
          rootR: 0.125,
          spreadOut: 0.12,
          phase: a * 0.78,
          hasSuckers: false,
          hasClub: false,
          segLen: 20,
          segRad: 10,
        })
      );
    }
    const squidTentacleGeos = [
      buildCephArmGeo({
        length: 1.98,
        baseR: 0.042,
        tipR: 0.010,
        radialAng: -0.45,
        rootR: 0.11,
        spreadOut: 0.20,
        phase: 2.1,
        hasSuckers: false,
        hasClub: true,
        segLen: 26,
        segRad: 10,
      }),
      buildCephArmGeo({
        length: 1.98,
        baseR: 0.042,
        tipR: 0.010,
        radialAng: Math.PI + 0.45,
        rootR: 0.11,
        spreadOut: 0.20,
        phase: 5.2,
        hasSuckers: false,
        hasClub: true,
        segLen: 26,
        segRad: 10,
      }),
    ];

    const octoEyeGeo = new THREE.SphereGeometry(0.115, 16, 12);
    const squidEyeGeo = new THREE.SphereGeometry(0.102, 16, 12);

    // 6 Natural Rich Reef Cephalopod Varieties (3 Octopuses + 3 Reef Squids)
    const cephSpecs = [
      {
        id: 'pacificOctopus',
        isSquid: false,
        scale: 1.18,
        speed: 0.94,
        swimFreq: 0.62,
        chromaSpeed: 0.85,
        chromaColor: '#fb923c',
        chromaStrength: 0.68,
        dorsalTop: '#9a3412',
        dorsalMid: '#c2410c',
        ventral: '#f3cfb4',
        spotDark: 'rgba(84, 24, 12, 0.56)',
        spotLight: 'rgba(251, 191, 136, 0.42)',
        emissive: 0x260d06,
      },
      {
        id: 'caribbeanSquid',
        isSquid: true,
        scale: 1.12,
        speed: 1.24,
        swimFreq: 0.86,
        chromaSpeed: 1.15,
        chromaColor: '#f59e0b',
        chromaStrength: 0.74,
        dorsalTop: '#883430',
        dorsalMid: '#c26d5c',
        ventral: '#efe0d2',
        spotDark: 'rgba(96, 26, 24, 0.52)',
        spotLight: 'rgba(252, 211, 160, 0.45)',
        emissive: 0x1e0e10,
      },
      {
        id: 'indigoOctopus',
        isSquid: false,
        scale: 1.14,
        speed: 0.88,
        swimFreq: 0.58,
        chromaSpeed: 0.92,
        chromaColor: '#a78bfa',
        chromaStrength: 0.72,
        dorsalTop: '#312e81',
        dorsalMid: '#6b2158',
        ventral: '#e5d4e2',
        spotDark: 'rgba(38, 16, 56, 0.60)',
        spotLight: 'rgba(216, 160, 218, 0.42)',
        emissive: 0x140b24,
      },
      {
        id: 'bigfinSquid',
        isSquid: true,
        scale: 1.08,
        speed: 1.30,
        swimFreq: 0.92,
        chromaSpeed: 1.25,
        chromaColor: '#38bdf8',
        chromaStrength: 0.76,
        dorsalTop: '#1e3a6d',
        dorsalMid: '#4c3a7a',
        ventral: '#dbe8f0',
        spotDark: 'rgba(20, 32, 74, 0.55)',
        spotLight: 'rgba(147, 197, 253, 0.46)',
        emissive: 0x0b162a,
      },
      {
        id: 'crimsonSquid',
        isSquid: true,
        scale: 1.16,
        speed: 1.18,
        swimFreq: 0.82,
        chromaSpeed: 1.05,
        chromaColor: '#fb7185',
        chromaStrength: 0.74,
        dorsalTop: '#7f1d2d',
        dorsalMid: '#b4482c',
        ventral: '#f0d8c4',
        spotDark: 'rgba(72, 14, 22, 0.58)',
        spotLight: 'rgba(253, 186, 116, 0.44)',
        emissive: 0x220a10,
      },
      {
        id: 'ochreOctopus',
        isSquid: false,
        scale: 1.12,
        speed: 0.90,
        swimFreq: 0.60,
        chromaSpeed: 0.88,
        chromaColor: '#eab308',
        chromaStrength: 0.70,
        dorsalTop: '#784212',
        dorsalMid: '#b97722',
        ventral: '#f5e2bf',
        spotDark: 'rgba(66, 30, 8, 0.58)',
        spotLight: 'rgba(253, 224, 142, 0.46)',
        emissive: 0x201305,
      },
    ];

    for (let i = 0; i < cephSpecs.length; i++) {
      const sp = cephSpecs[i];
      const root = new THREE.Group();
      const mats = [];

      const uniforms = {
        uSwimPhase: { value: i * 1.4 },
        uChromaPhase: { value: i * 2.1 },
        uChromaColor: { value: new THREE.Color(sp.chromaColor) },
        uChromaStrength: { value: sp.chromaStrength },
        uFlareAmt: { value: sp.isSquid ? 0.085 : 0.25 },
        uWaveAmp: { value: sp.isSquid ? 0.13 : 0.24 },
        uFinAmp: { value: sp.isSquid ? 0.17 : 0.0 },
      };

      const bodyTex = createCephSkinTex({
        dorsalTop: sp.dorsalTop,
        dorsalMid: sp.dorsalMid,
        ventral: sp.ventral,
        spotDark: sp.spotDark,
        spotLight: sp.spotLight,
        isArm: false,
        isSquid: sp.isSquid,
      });

      const bodyMat = this._createCephalopodMaterial({
        map: bodyTex,
        color: 0xffffff,
        roughness: sp.isSquid ? 0.28 : 0.38,
        metalness: sp.isSquid ? 0.12 : 0.06,
        emissive: sp.emissive,
        emissiveIntensity: 0.28,
        maxOp: sp.isSquid ? 0.90 : 0.94,
        sharedUniforms: uniforms,
      });
      mats.push(bodyMat);

      if (sp.isSquid) {
        const bodyMesh = new THREE.Mesh(squidBodyGeo, bodyMat);
        root.add(bodyMesh);

        const finMat = this._createCephalopodMaterial({
          map: bodyTex,
          color: 0xf4f0ec,
          roughness: 0.24,
          metalness: 0.14,
          emissive: sp.emissive,
          emissiveIntensity: 0.34,
          maxOp: 0.80,
          sharedUniforms: uniforms,
          side: THREE.DoubleSide,
        });
        mats.push(finMat);
        root.add(new THREE.Mesh(squidFinLGeo, finMat));
        root.add(new THREE.Mesh(squidFinRGeo, finMat));

        for (let a = 0; a < squidArmGeos.length; a++) {
          root.add(new THREE.Mesh(squidArmGeos[a], bodyMat));
        }
        for (let tIdx = 0; tIdx < squidTentacleGeos.length; tIdx++) {
          root.add(new THREE.Mesh(squidTentacleGeos[tIdx], bodyMat));
        }

        const eyeMat = new THREE.MeshStandardMaterial({
          map: squidEyeTex,
          roughness: 0.10,
          metalness: 0.22,
          emissive: 0x0c1b2a,
          emissiveIntensity: 0.32,
          transparent: true,
          opacity: 0.0,
          depthWrite: true,
        });
        eyeMat.userData.maxOp = 0.96;
        mats.push(eyeMat);
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(squidEyeGeo, eyeMat);
          eye.position.set(0.05, 0.02, side * 0.21);
          eye.rotation.y = side > 0 ? 0 : Math.PI;
          root.add(eye);
        }
      } else {
        const armTex = createCephSkinTex({
          dorsalTop: sp.dorsalTop,
          dorsalMid: sp.dorsalMid,
          ventral: sp.ventral,
          spotDark: sp.spotDark,
          spotLight: sp.spotLight,
          isArm: true,
          isSquid: false,
        });
        const armMat = this._createCephalopodMaterial({
          map: armTex,
          color: 0xffffff,
          roughness: 0.40,
          metalness: 0.05,
          emissive: sp.emissive,
          emissiveIntensity: 0.26,
          maxOp: 0.94,
          sharedUniforms: uniforms,
        });
        const skirtMat = this._createCephalopodMaterial({
          map: bodyTex,
          color: 0xffffff,
          roughness: 0.36,
          metalness: 0.06,
          emissive: sp.emissive,
          emissiveIntensity: 0.26,
          maxOp: 0.86,
          sharedUniforms: uniforms,
          side: THREE.DoubleSide,
        });
        mats.push(armMat, skirtMat);

        root.add(new THREE.Mesh(octoBodyGeo, bodyMat));
        root.add(new THREE.Mesh(octoSkirtGeo, skirtMat));
        for (let a = 0; a < octoArmGeos.length; a++) {
          root.add(new THREE.Mesh(octoArmGeos[a], armMat));
        }

        const eyeMat = new THREE.MeshStandardMaterial({
          map: octoEyeTex,
          roughness: 0.14,
          metalness: 0.14,
          emissive: 0x261408,
          emissiveIntensity: 0.28,
          transparent: true,
          opacity: 0.0,
          depthWrite: true,
        });
        eyeMat.userData.maxOp = 0.96;
        mats.push(eyeMat);
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(octoEyeGeo, eyeMat);
          eye.position.set(0.22, 0.25, side * 0.26);
          eye.rotation.y = side > 0 ? 0 : Math.PI;
          root.add(eye);
        }
      }

      root.scale.setScalar(sp.scale);
      root.visible = false;
      this.cephGroup.add(root);

      this.cephItems.push({
        id: sp.id,
        isSquid: sp.isSquid,
        root,
        mats,
        uniforms,
        baseChromaColor: new THREE.Color(sp.chromaColor),
        swimFreq: sp.swimFreq,
        chromaSpeed: sp.chromaSpeed,
        speed: sp.speed,
        baseScale: sp.scale,
        state: 'dormant',
        dir: i % 2 === 0 ? 1 : -1,
        x: 0,
        y: 0,
        z: -6.0,
        baseY: 0,
        bobAmp: sp.isSquid ? 0.34 : 0.52,
        bobFreq: sp.isSquid ? 0.28 : 0.21,
        phase: i * 1.45,
        swimPhase: i * 1.65,
        chromaPhase: i * 2.2,
        curYaw: 0,
        curPitch: 0,
        curRoll: 0,
        fadeAlpha: 0,
        lastHiddenSeq: i,
      });
    }

    // Activate initial 5 natural reef cephalopods (2 Octopuses + 3 Squids) on well-separated depth & height lanes
    const cephLanes = [
      { x: -3.8, y:  0.65, z: -4.6, dir:  1 }, // Giant Pacific Octopus
      { x:  4.2, y:  2.20, z: -5.5, dir: -1 }, // Caribbean Reef Squid
      { x:  2.8, y: -1.35, z: -6.2, dir: -1 }, // Royal Indigo Octopus
      { x: -5.4, y: -2.25, z: -7.5, dir:  1 }, // Opalescent Bigfin Squid
      { x:  0.6, y:  1.45, z: -8.5, dir:  1 }, // Crimson-Ochre Squid
    ];
    for (let s = 0; s < this.cephTargetActive; s++) {
      const it = this.cephItems[s];
      const lane = cephLanes[s];
      it.state = 'active';
      it.dir = lane.dir;
      it.x = lane.x;
      it.baseY = lane.y;
      it.y = lane.y;
      it.z = lane.z;
      it.curYaw = lane.dir > 0 ? 0 : Math.PI;
      it.fadeAlpha = 1.0;
      it.root.visible = true;
    }

    this.cephGroup.visible = false;
    this.scene.add(this.cephGroup);
    return this.cephGroup;
  },

  update({ dt: safeDt, t, weight: wCeph, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const exitX = (9.6 * stageScaleX) + 3.4;
    const laneYs = [-2.25, -1.15, 0.05, 1.25, 2.25];
    const laneZs = [-4.6, -5.6, -6.5, -7.5, -8.5];

    let activeCount = 0;
    for (let i = 0; i < this.cephItems.length; i++) {
      const cp = this.cephItems[i];
      if (cp.state !== 'active') continue;

      cp.swimPhase += safeDt * cp.swimFreq * Math.PI * 1.1;
      cp.chromaPhase += safeDt * cp.chromaSpeed;
      cp.uniforms.uSwimPhase.value = cp.swimPhase;
      cp.uniforms.uChromaPhase.value = cp.chromaPhase;
      // Gently harmonize living chromatophore shimmer with active palette (~18%) while keeping rich natural reef colors
      cp.uniforms.uChromaColor.value.copy(cp.baseChromaColor).lerp(this._curAccent, 0.18);

      const prevX = cp.x;
      const prevY = cp.y;
      const prevZ = cp.z;

      // Organic jet-and-glide propulsion: gentle forward surge as the mantle contracts, serene glide as arms billow open
      const pulseSurge = 1.0 + Math.pow(Math.max(0.0, -Math.sin(cp.swimPhase)), 1.6) * (cp.isSquid ? 0.56 : 0.44);
      cp.x += cp.dir * cp.speed * pulseSurge * safeDt;
      cp.y = cp.baseY + Math.sin(t * cp.bobFreq + cp.phase) * cp.bobAmp;
      cp.z = THREE.MathUtils.clamp(cp.z + Math.sin(t * 0.22 + cp.phase) * 0.16 * safeDt, -9.0, -4.3);

      const vx = (cp.x - prevX) / Math.max(safeDt, 0.008);
      const vy = (cp.y - prevY) / Math.max(safeDt, 0.008);
      const vz = (cp.z - prevZ) / Math.max(safeDt, 0.008);

      // Smooth straight-ahead 3D underwater swimming heading with subtle graceful curve
      const driftVz = vz + (cp.dir > 0 ? 0.14 : -0.14) * Math.cos(t * 0.24 + cp.phase);
      const targetYaw = Math.atan2(-driftVz, vx);
      let yd = targetYaw - cp.curYaw;
      while (yd > Math.PI) yd -= Math.PI * 2;
      while (yd < -Math.PI) yd += Math.PI * 2;
      cp.curYaw += yd * (1.0 - Math.exp(-3.2 * safeDt));

      const targetPitch = THREE.MathUtils.clamp(Math.atan2(vy, Math.hypot(vx, driftVz) + 0.001) * 0.72, -0.34, 0.34);
      cp.curPitch = THREE.MathUtils.damp(cp.curPitch, targetPitch, 3.4, safeDt);
      // Gentle slow roll so octopuses subtly show both mottled reef tops and sculpted pale sucker undersides
      const targetRoll = Math.sin(t * (cp.isSquid ? 0.36 : 0.26) + cp.phase) * (cp.isSquid ? 0.16 : 0.24) - yd * 0.22;
      cp.curRoll = THREE.MathUtils.damp(cp.curRoll, targetRoll, 3.0, safeDt);

      cp.root.position.set(cp.x, cp.y, cp.z);
      cp.root.rotation.set(cp.curRoll, cp.curYaw, cp.curPitch);

      const edgeDist = exitX - Math.abs(cp.x);
      cp.fadeAlpha = THREE.MathUtils.clamp(edgeDist / 2.2, 0.0, 1.0);

      if ((cp.dir > 0 && cp.x > exitX) || (cp.dir < 0 && cp.x < -exitX)) {
        cp.state = 'dormant';
        cp.root.visible = false;
        this._cephSpawnSeq += 1;
        cp.lastHiddenSeq = this._cephSpawnSeq;
      } else {
        activeCount += 1;
        const vis = wCeph * cp.fadeAlpha;
        for (let m = 0; m < cp.mats.length; m++) {
          const mt = cp.mats[m];
          mt.opacity = vis * (mt.userData.maxOp || 0.92);
          mt.depthWrite = vis > 0.36;
        }
      }
    }

    // Rotate in the longest-rested octopus or squid onto an open non-overlapping underwater lane
    while (activeCount < this.cephTargetActive) {
      let pick = null;
      for (let i = 0; i < this.cephItems.length; i++) {
        const cand = this.cephItems[i];
        if (cand.state === 'dormant' && (!pick || cand.lastHiddenSeq < pick.lastHiddenSeq)) {
          pick = cand;
        }
      }
      if (!pick) break;

      let bestLane = 0;
      let bestScore = -1;
      for (let l = 0; l < laneYs.length; l++) {
        let minSep = 99;
        for (let i = 0; i < this.cephItems.length; i++) {
          const act = this.cephItems[i];
          if (act.state === 'active') {
            minSep = Math.min(minSep, Math.abs(act.baseY - laneYs[l]));
          }
        }
        if (minSep > bestScore) {
          bestScore = minSep;
          bestLane = l;
        }
      }

      pick.state = 'active';
      pick.dir = Math.random() < 0.5 ? 1 : -1;
      pick.x = pick.dir > 0 ? -exitX + 0.40 : exitX - 0.40;
      pick.baseY = laneYs[bestLane] + (Math.random() - 0.5) * 0.28;
      pick.y = pick.baseY;
      pick.z = laneZs[bestLane] + (Math.random() - 0.5) * 0.26;
      pick.curYaw = pick.dir > 0 ? 0 : Math.PI;
      pick.curPitch = 0;
      pick.curRoll = 0;
      pick.fadeAlpha = 0.02;
      pick.root.position.set(pick.x, pick.y, pick.z);
      pick.root.visible = true;
      activeCount += 1;
    }
  },
};
