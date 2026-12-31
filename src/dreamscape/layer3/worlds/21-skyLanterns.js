import * as THREE from 'three';
import {
  SKY_LANTERN_VERTEX_SHADER,
  SKY_LANTERN_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 21,
  rootProp: "skyLanternGroup",

  init() {
    this.skyLanternGroup = new THREE.Group();
    this.skyLanterns = [];

    // 1. Procedural 512x512 Mulberry Washi Rice-Paper Texture (R = organic paper fibers, G = vertical bamboo ribs + optional ink blossom)
    const createRicePaperTex = (withBlossom) => {
      const W = 512;
      const H = 512;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // Base warm translucent mulberry paper (R=208, G=255 open paper)
      ctx.fillStyle = 'rgb(208, 255, 255)';
      ctx.fillRect(0, 0, W, H);

      // Soft organic washi pulp cloud mottling & fine crisscross mulberry fibers
      for (let i = 0; i < 420; i++) {
        const rx = Math.random() * W;
        const ry = Math.random() * H;
        const rad = 10 + Math.random() * 32;
        const bright = Math.random() > 0.48 ? 242 : 162;
        const g = ctx.createRadialGradient(rx, ry, 0, rx, ry, rad);
        g.addColorStop(0.0, `rgba(${bright}, 255, 255, 0.16)`);
        g.addColorStop(1.0, `rgba(${bright}, 255, 255, 0.0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(rx, ry, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(135, 245, 255, 0.16)';
      ctx.lineWidth = 1.0;
      for (let i = 0; i < 240; i++) {
        const fx = Math.random() * W;
        const fy = Math.random() * H;
        const fa = Math.random() * Math.PI * 2;
        const fl = 12 + Math.random() * 34;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + Math.cos(fa) * fl, fy + Math.sin(fa) * fl);
        ctx.stroke();
      }

      // 8 Crisp vertical bamboo-rib seam panels & 2 subtle horizontal reinforcement paper folds
      for (let r = 0; r < 8; r++) {
        const x = (r / 8) * W;
        const ribGrad = ctx.createLinearGradient(x - 7, 0, x + 7, 0);
        ribGrad.addColorStop(0.0, 'rgba(200, 255, 255, 0.0)');
        ribGrad.addColorStop(0.5, 'rgba(130, 72, 255, 0.82)');
        ribGrad.addColorStop(1.0, 'rgba(200, 255, 255, 0.0)');
        ctx.fillStyle = ribGrad;
        ctx.fillRect(x - 7, 0, 14, H);
      }
      // Subtle horizontal paper-ring fold seams + slightly thicker paper collar at bottom mouth (vUv.y = 0 -> canvas bottom)
      for (const yFold of [H * 0.28, H * 0.64]) {
        ctx.fillStyle = 'rgba(165, 165, 255, 0.34)';
        ctx.fillRect(0, yFold - 2, W, 4);
      }
      const collarGrad = ctx.createLinearGradient(0, H - 30, 0, H);
      collarGrad.addColorStop(0.0, 'rgba(180, 255, 255, 0.0)');
      collarGrad.addColorStop(1.0, 'rgba(120, 95, 255, 0.68)');
      ctx.fillStyle = collarGrad;
      ctx.fillRect(0, H - 30, W, 30);

      // Optional whisper-delicate sumi-ink plum blossom branch painted faintly on hero rice paper
      if (withBlossom) {
        ctx.save();
        ctx.strokeStyle = 'rgba(140, 128, 255, 0.46)';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(W * 0.14, H * 0.66);
        ctx.bezierCurveTo(W * 0.26, H * 0.56, W * 0.38, H * 0.44, W * 0.56, H * 0.38);
        ctx.stroke();
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(W * 0.34, H * 0.50);
        ctx.quadraticCurveTo(W * 0.42, H * 0.54, W * 0.48, H * 0.49);
        ctx.stroke();
        // Delicate 5-petal blossom clusters
        const buds = [
          [W * 0.28, H * 0.53, 8],
          [W * 0.42, H * 0.43, 10],
          [W * 0.52, H * 0.40, 7],
          [W * 0.47, H * 0.50, 7],
          [W * 0.78, H * 0.52, 8],
        ];
        ctx.fillStyle = 'rgba(155, 150, 255, 0.42)';
        for (const [bx, by, br] of buds) {
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(bx + Math.cos(pa) * br * 0.72, by + Math.sin(pa) * br * 0.72, br * 0.48, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.colorSpace = THREE.NoColorSpace;
      tex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      this._ownedTextures.push(tex);
      return tex;
    };

    const plainPaperTex = createRicePaperTex(false);
    const blossomPaperTex = createRicePaperTex(true);

    // 2. Sculpted Iconic Yi Peng / Kongming Balloon Envelope (open circular bottom mouth -> full paper belly -> domed crown)
    const profilePts = [
      new THREE.Vector2(0.35, -0.82), // Open bamboo mouth bottom rim
      new THREE.Vector2(0.41, -0.62),
      new THREE.Vector2(0.51, -0.34),
      new THREE.Vector2(0.62, -0.02),
      new THREE.Vector2(0.69,  0.28), // Classic high shoulder swell
      new THREE.Vector2(0.71,  0.52),
      new THREE.Vector2(0.66,  0.71),
      new THREE.Vector2(0.52,  0.84),
      new THREE.Vector2(0.28,  0.91),
      new THREE.Vector2(0.01,  0.93), // Soft domed closed crown
    ];
    const shellGeo = new THREE.LatheGeometry(profilePts, 32);
    // Subtle 8-panel fluted rice-paper pillowing between vertical bamboo ribs
    const sPos = shellGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const x = sPos.getX(i);
      const y = sPos.getY(i);
      const z = sPos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 0.04) {
        const ang = Math.atan2(z, x);
        const hMask = Math.sin(THREE.MathUtils.clamp((y + 0.82) / 1.75, 0, 1) * Math.PI);
        // Gentle outward billow between the 8 bamboo seam ribs
        const pillow = 1.0 + 0.032 * Math.abs(Math.sin(ang * 4.0)) * hMask;
        sPos.setXYZ(i, x * pillow, y, z * pillow);
      }
    }
    shellGeo.computeVertexNormals();

    // 3. Visible Dark Bamboo Rim Hoop + Crossed Wire Fuel Frame + Tiny Wax Fuel Pad
    const rimGeo = new THREE.TorusGeometry(0.355, 0.022, 10, 32);
    rimGeo.rotateX(Math.PI * 0.5);
    const wireGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.70, 6);
    wireGeo.rotateZ(Math.PI * 0.5);
    const fuelPadGeo = new THREE.BoxGeometry(0.11, 0.035, 0.11);

    // 4. Sculpted Teardrop Inner Candle Flame
    const flameGeo = new THREE.SphereGeometry(0.075, 10, 10);
    const fPos = flameGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const x = fPos.getX(i);
      const y = fPos.getY(i);
      const z = fPos.getZ(i);
      const ny = THREE.MathUtils.clamp((y + 0.075) / 0.15, 0, 1); // 0 bottom .. 1 tip
      const taper = 1.0 - Math.pow(ny, 1.4) * 0.72;
      fPos.setXYZ(i, x * taper, y * 1.75, z * taper);
    }
    fPos.needsUpdate = true;
    flameGeo.computeVertexNormals();
    flameGeo.computeBoundingSphere();

    // Shared bamboo & wire materials (opacity animated uniformly with wSkyLanterns)
    this.skyLanternBambooMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3a2214'),
      roughness: 0.78,
      metalness: 0.08,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    this.skyLanternWireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#2a1a10'),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });

    // 10 Spaciously Staggered Rising Lanterns (foreground heroes -> midground -> soft high-sky companions)
    const specs = [
      // 3 Foreground Hero Lanterns (richly readable bamboo hoops, inner flames & faint ink blossoms)
      { x: -5.6, y: -3.2, z: -6.0, scale: 0.98, speed: 0.30, swayAmp: 0.52, swayFreq: 0.17, spin: 0.10, blossom: true,  warmTone: 'gold',    baseAlpha: 0.94 },
      { x: -1.4, y:  2.4, z: -6.8, scale: 0.92, speed: 0.27, swayAmp: 0.48, swayFreq: 0.15, spin: -0.09, blossom: true, warmTone: 'amber',   baseAlpha: 0.92 },
      { x:  2.6, y: -5.8, z: -7.2, scale: 0.86, speed: 0.31, swayAmp: 0.45, swayFreq: 0.18, spin: 0.08, blossom: true,  warmTone: 'peach',   baseAlpha: 0.88 },
      // 4 Mid-Sky Lanterns
      { x: -7.8, y:  3.8, z: -9.4, scale: 0.70, speed: 0.25, swayAmp: 0.58, swayFreq: 0.14, spin: -0.11, blossom: false, warmTone: 'amber',  baseAlpha: 0.82 },
      { x: -3.4, y: -7.4, z: -10.2, scale: 0.68, speed: 0.28, swayAmp: 0.50, swayFreq: 0.16, spin: 0.12, blossom: false, warmTone: 'gold',   baseAlpha: 0.80 },
      { x:  0.8, y:  5.6, z: -9.8, scale: 0.64, speed: 0.24, swayAmp: 0.44, swayFreq: 0.15, spin: -0.08, blossom: false, warmTone: 'saffron', baseAlpha: 0.78 },
      { x:  5.2, y: -0.8, z: -10.8, scale: 0.60, speed: 0.26, swayAmp: 0.42, swayFreq: 0.17, spin: 0.09, blossom: false, warmTone: 'peach',  baseAlpha: 0.70 },
      // 3 Soft Distant Festival Lanterns for deep atmospheric parallax
      { x: -6.2, y: -0.6, z: -13.6, scale: 0.48, speed: 0.21, swayAmp: 0.60, swayFreq: 0.13, spin: 0.07, blossom: false, warmTone: 'gold',   baseAlpha: 0.64 },
      { x: -0.6, y: -4.2, z: -14.4, scale: 0.44, speed: 0.20, swayAmp: 0.54, swayFreq: 0.12, spin: -0.07, blossom: false, warmTone: 'amber', baseAlpha: 0.60 },
      { x:  3.6, y:  4.2, z: -13.8, scale: 0.42, speed: 0.22, swayAmp: 0.48, swayFreq: 0.14, spin: 0.08, blossom: false, warmTone: 'saffron', baseAlpha: 0.56 },
    ];

    const toneMap = {
      gold:    { hot: '#fff6cc', mid: '#ffb84d', top: '#d96f24' },
      amber:   { hot: '#fff3c4', mid: '#ff9d3b', top: '#c4511d' },
      peach:   { hot: '#fff5d6', mid: '#ffad66', top: '#d96b43' },
      saffron: { hot: '#fff8d4', mid: '#ffc44d', top: '#cc7a1f' },
    };

    for (let i = 0; i < specs.length; i++) {
      const sp = specs[i];
      const pal = toneMap[sp.warmTone];
      const phase = i * 1.93 + 0.5;

      const root = new THREE.Group();
      const shellMat = new THREE.ShaderMaterial({
        vertexShader: SKY_LANTERN_VERTEX_SHADER,
        fragmentShader: SKY_LANTERN_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uPaperTex: { value: sp.blossom ? blossomPaperTex : plainPaperTex },
          uTime: { value: 0 },
          uPhase: { value: phase },
          uColorHot: { value: new THREE.Color(pal.hot) },
          uColorMid: { value: new THREE.Color(pal.mid) },
          uColorTop: { value: new THREE.Color(pal.top) },
          uOpacity: { value: 0.0 },
        },
      });
      const shellMesh = new THREE.Mesh(shellGeo, shellMat);

      // Visible dark bamboo hoop & crossed fuel wires at the open bottom mouth
      const rimMesh = new THREE.Mesh(rimGeo, this.skyLanternBambooMat);
      rimMesh.position.y = -0.82;
      const wireA = new THREE.Mesh(wireGeo, this.skyLanternWireMat);
      wireA.position.y = -0.815;
      const wireB = new THREE.Mesh(wireGeo, this.skyLanternWireMat);
      wireB.position.y = -0.815;
      wireB.rotation.y = Math.PI * 0.5;
      const fuelPad = new THREE.Mesh(fuelPadGeo, this.skyLanternWireMat);
      fuelPad.position.y = -0.81;

      // Glowing flickering teardrop flame right inside the bamboo crossbars
      const flameMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color('#fff4c4'),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const flameMesh = new THREE.Mesh(flameGeo, flameMat);
      flameMesh.position.y = -0.68;

      // Soft warm golden-amber lantern glow halo radiating into the night air
      const haloMat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: new THREE.Color(pal.mid),
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const haloSprite = new THREE.Sprite(haloMat);
      haloSprite.position.y = -0.22;
      haloSprite.scale.set(2.55, 2.75, 1.0);

      root.add(haloSprite, shellMesh, rimMesh, wireA, wireB, fuelPad, flameMesh);
      root.scale.setScalar(sp.scale);
      this.skyLanternGroup.add(root);

      this.skyLanterns.push({
        root,
        shellMat,
        flameMesh,
        flameMat,
        haloMat,
        baseX: sp.x,
        y: sp.y,
        baseZ: sp.z,
        speed: sp.speed,
        swayAmp: sp.swayAmp,
        swayFreq: sp.swayFreq,
        spin: sp.spin,
        baseAlpha: sp.baseAlpha,
        phase,
        baseHot: new THREE.Color(pal.hot),
        baseMid: new THREE.Color(pal.mid),
        baseTop: new THREE.Color(pal.top),
      });
    }

    this.skyLanternGroup.visible = false;
    this.scene.add(this.skyLanternGroup);
    return this.skyLanternGroup;
  },

  update({ dt: safeDt, t, weight: wSkyLanterns, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    this.skyLanternBambooMat.opacity = wSkyLanterns * 0.84;
    this.skyLanternWireMat.opacity = wSkyLanterns * 0.72;

    for (let i = 0; i < this.skyLanterns.length; i++) {
      const ln = this.skyLanterns[i];
      // Continuous serene buoyant ascent with seamless wrap below bottom horizon
      ln.y += safeDt * ln.speed;
      const wrapLimit = 8.4 + Math.abs(ln.baseZ) * 0.16;
      if (ln.y > wrapLimit) {
        ln.y = -wrapLimit - (i % 3) * 0.65;
      }

      const swayX = Math.sin(t * ln.swayFreq + ln.phase) * ln.swayAmp
                  + Math.cos(t * ln.swayFreq * 0.53 + ln.phase * 1.7) * ln.swayAmp * 0.35;
      const swayZ = Math.cos(t * ln.swayFreq * 0.78 + ln.phase) * ln.swayAmp * 0.42;
      const px = ln.baseX * stageScaleX + swayX;
      const pz = ln.baseZ + swayZ;
      ln.root.position.set(px, ln.y, pz);

      // Gentle buoyant pendulum lean following horizontal breeze + slow lazy vertical rotation showing bamboo ribs
      const swayVelX = Math.cos(t * ln.swayFreq + ln.phase) * ln.swayAmp * ln.swayFreq;
      ln.root.rotation.set(
        Math.sin(t * 0.32 + ln.phase) * 0.065,
        t * ln.spin + ln.phase,
        THREE.MathUtils.clamp(-swayVelX * 0.55 + Math.cos(t * 0.28 + ln.phase) * 0.04, -0.18, 0.18)
      );

      // Smooth fade-in from below & fade-out high in the twilight sky + subtle HUD column courtesy
      const edgeFadeY = THREE.MathUtils.smoothstep(wrapLimit - Math.abs(ln.y), 0.0, 2.6);
      const hudSoften = px > 4.4 * stageScaleX ? 0.68 : 1.0;
      const vis = wSkyLanterns * ln.baseAlpha * edgeFadeY * hudSoften;

      // Live inner candle flame dance & synced halo pulse
      const flicker = 0.88 + 0.08 * Math.sin(t * 3.1 + ln.phase * 7.3)
                    + 0.05 * Math.cos(t * 5.7 + ln.phase * 11.4);
      ln.flameMesh.scale.set(
        0.92 + 0.10 * Math.sin(t * 4.4 + ln.phase),
        0.86 + 0.22 * flicker,
        0.92 + 0.10 * Math.cos(t * 4.1 + ln.phase)
      );
      ln.flameMat.opacity = vis * 0.94 * flicker;
      ln.haloMat.opacity = vis * 0.30 * flicker;

      const u = ln.shellMat.uniforms;
      u.uTime.value = t;
      u.uOpacity.value = vis;
      // Keep iconic warm candlelight heart while softly harmonizing upper dome tint with the active palette
      u.uColorHot.value.copy(ln.baseHot);
      u.uColorMid.value.copy(ln.baseMid).lerp(this._curKey, 0.14);
      u.uColorTop.value.copy(ln.baseTop).lerp(this._curAccent, 0.20);
    }
  },
};
