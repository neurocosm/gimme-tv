/**
 * Shared Organic Marine Sculpting & Swim-Shader Helpers
 * Loaded on demand ONLY by marine Layer 3 worlds (Whales, Dolphins, Sharks, Cephalopods).
 */
import * as THREE from 'three';

class MarineHelpers {

  _createMarineSwimMaterial({
    map = null,
    color = 0xffffff,
    roughness = 0.42,
    metalness = 0.08,
    emissive = 0x0b1624,
    emissiveIntensity = 0.24,
    maxOp = 0.92,
    bodyLen = 2.6,
    swimAmp = 0.26,
    swimAxis = 0.0, // 0.0 = vertical fluke beat (whales/dolphins), 1.0 = lateral S-curve (sharks)
    waveFreq = 4.6,
    sharedUniforms = null,
    side = THREE.FrontSide,
  }) {
    const uniforms = sharedUniforms || {
      uSwimPhase: { value: 0.0 },
      uSwimAmp: { value: swimAmp },
      uBodyLen: { value: bodyLen },
      uSwimAxis: { value: swimAxis },
      uWaveFreq: { value: waveFreq },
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

    mat.customProgramCacheKey = () => 'marine-swim-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSwimPhase = uniforms.uSwimPhase;
      shader.uniforms.uSwimAmp = uniforms.uSwimAmp;
      shader.uniforms.uBodyLen = uniforms.uBodyLen;
      shader.uniforms.uSwimAxis = uniforms.uSwimAxis;
      shader.uniforms.uWaveFreq = uniforms.uWaveFreq;

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uSwimPhase;
          uniform float uSwimAmp;
          uniform float uBodyLen;
          uniform float uSwimAxis;
          uniform float uWaveFreq;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float mNormX = transformed.x / max(uBodyLen, 0.1);
          float mTailT = clamp((0.32 - mNormX) / 0.86, 0.0, 1.48);
          float mTailPow = mTailT * mTailT;
          float mWave = sin(uSwimPhase - mTailT * uWaveFreq) * mTailPow * uSwimAmp;
          float mHeadRecoil = sin(uSwimPhase + 1.35) * max(0.0, mNormX) * uSwimAmp * 0.11;
          float mDisp = mWave - mHeadRecoil;
          transformed.y += mDisp * (1.0 - uSwimAxis);
          transformed.z += mDisp * uSwimAxis;`
        );
    };

    mat.userData.swimUniforms = uniforms;
    mat.userData.maxOp = maxOp;
    return mat;
  }

  _buildLoftedMarineBody(length, segX, segTheta, profileFn) {
    const positions = [];
    const uvs = [];
    const indices = [];
    const ringStride = segTheta + 1;

    for (let i = 0; i <= segX; i++) {
      const u = i / segX; // 0 = tail peduncle tip (-L/2), 1 = nose tip (+L/2)
      const x = (u - 0.5) * length;
      const p = profileFn(u);
      const rz = Math.max(0.0035, p.rz);
      const ryTop = Math.max(0.0035, p.ryTop);
      const ryBot = Math.max(0.0035, p.ryBot);
      const yCenter = p.yCenter || 0;
      const keelBias = p.keelBias || 0;

      for (let j = 0; j <= segTheta; j++) {
        const v = j / segTheta;
        const theta = v * Math.PI * 2;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);

        let y = yCenter + (sinT >= 0 ? ryTop * sinT : ryBot * sinT);
        let z = rz * cosT;

        // Optional slight dorsal crest or belly flattening
        if (keelBias !== 0 && sinT < 0) {
          y += Math.abs(sinT) * keelBias * ryBot * 0.25;
        }
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }

    for (let i = 0; i < segX; i++) {
      for (let j = 0; j < segTheta; j++) {
        const a = i * ringStride + j;
        const b = a + 1;
        const c = (i + 1) * ringStride + j;
        const d = c + 1;
        indices.push(a, c, b);
        indices.push(c, d, b);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  _buildMarineFinGeo(points2D, thickness, bevelSize, rotX = 0, rotY = 0, rotZ = 0, tx = 0, ty = 0, tz = 0) {
    const shape = new THREE.Shape();
    shape.moveTo(points2D[0][0], points2D[0][1]);
    for (let i = 1; i < points2D.length; i++) {
      shape.lineTo(points2D[i][0], points2D[i][1]);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevelSize,
      bevelSize: bevelSize,
      bevelSegments: 2,
      curveSegments: 8,
    });
    geo.translate(0, 0, -thickness * 0.5);
    if (rotX) geo.rotateX(rotX);
    if (rotY) geo.rotateY(rotY);
    if (rotZ) geo.rotateZ(rotZ);
    if (tx || ty || tz) geo.translate(tx, ty, tz);
    geo.computeVertexNormals();
    return geo;
  }

  _buildMarineSkinTexture(drawFn) {
    const w = 512;
    const h = 256;
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d');
    drawFn(ctx, w, h);

    // Subtle organic underwater caustic micro-shimmer across every species
    ctx.save();
    ctx.globalAlpha = 0.055;
    for (let i = 0; i < 48; i++) {
      const rx = ((i * 73) % w);
      const ry = ((i * 41) % h);
      const r = 10 + (i % 5) * 7;
      const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, r);
      g.addColorStop(0, '#e0f7ff');
      g.addColorStop(1, 'rgba(224,247,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    const maxAniso = this.renderer && this.renderer.capabilities ? this.renderer.capabilities.getMaxAnisotropy() : 1;
    tex.anisotropy = Math.min(4, maxAniso);
    tex.needsUpdate = true;
    return tex;
  }

  _paintMarineCountershade(ctx, w, h, dorsalCol, flankCol, bellyCol) {
    // v = 0.25 is dorsal spine, v = 0.75 is belly, v = 0 / 0.5 / 1.0 are lateral flanks
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0.0, flankCol);
    grad.addColorStop(0.25, dorsalCol);
    grad.addColorStop(0.50, flankCol);
    grad.addColorStop(0.75, bellyCol);
    grad.addColorStop(1.0, flankCol);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  _addMarineEyePair(root, eyeX, eyeY, eyeZ, eyeR, uniforms, matsArray, tintHex = 0x0b1018) {
    const eyeMat = this._createMarineSwimMaterial({
      color: tintHex,
      roughness: 0.08,
      metalness: 0.22,
      emissive: 0x0a1320,
      emissiveIntensity: 0.18,
      maxOp: 0.96,
      sharedUniforms: uniforms,
    });
    matsArray.push(eyeMat);

    const gR = new THREE.SphereGeometry(eyeR, 10, 8);
    gR.translate(eyeX, eyeY, eyeZ);
    const gL = new THREE.SphereGeometry(eyeR, 10, 8);
    gL.translate(eyeX, eyeY, -eyeZ);
    root.add(new THREE.Mesh(gR, eyeMat));
    root.add(new THREE.Mesh(gL, eyeMat));
  }

}

const MARINE_HELPER_NAMES = Object.getOwnPropertyNames(MarineHelpers.prototype).filter((n) => n !== 'constructor');

export function ensureMarineHelpers(engine) {
  if (!engine || engine._marineHelpersInstalled) return;
  for (let i = 0; i < MARINE_HELPER_NAMES.length; i++) {
    const name = MARINE_HELPER_NAMES[i];
    engine[name] = MarineHelpers.prototype[name];
  }
  engine._marineHelpersInstalled = true;
}
