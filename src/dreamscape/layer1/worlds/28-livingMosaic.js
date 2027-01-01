import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderLivingMosaic(wpRadial, p, breathPool, uBgTime) * radialBreath",
  body: `
  // World 28: Living Mosaic — Translucent Roaming-Warp Artisanal Tilework
  // Flows with the roaming focal warp center (like our radial warp worlds) and breathes
  // through three iconic hand-crafted mosaic traditions in a moody, translucent smoked-glass veil
  // so Layer 2 atmospheres and Layer 3 3D subjects float effortlessly above it:
  //   1) Byzantine / Venetian Gold-Leaf Smalti (adaptive concentric opus vermiculatum)
  //   2) Moroccan Zellige & Andalusian 8-Fold Star-and-Cross Glazed Tilework
  //   3) Gaudi Trencadis & Mediterranean Sea-Glass Voronoi Shard Mosaic

  // Shared physical smoked-glass & glazed-ceramic tile shader:
  // Moody cathedral luminance + subtle roaming gallery glints so overlays stay crystal-clear
  vec3 shadeMosaicTile(
    vec3 baseCol,
    vec3 tileNormal,
    float groutMask,
    float bevelEdge,
    float isGold,
    float gloss,
    float irid,
    vec2 screenP,
    float t,
    float tileId
  ) {
    vec3 N = normalize(tileNormal);

    // Two slow roving gallery lights (soft warm candlelit key + cool twilight skylight fill)
    vec3 L1 = normalize(vec3(sin(t * 0.13) * 1.45 - screenP.x, cos(t * 0.10) * 0.85 - screenP.y, 1.38));
    vec3 L2 = normalize(vec3(cos(t * 0.085 + 2.2) * 1.55 - screenP.x, sin(t * 0.12 + 1.3) * 0.88 - screenP.y, 1.55));
    vec3 V = normalize(vec3(-screenP * 0.24, 1.0));

    float diff1 = max(dot(N, L1), 0.0);
    float diff2 = max(dot(N, L2), 0.0);

    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);

    float specPow = mix(22.0, 68.0, gloss);
    float spec1 = pow(max(dot(N, H1), 0.0), specPow);
    float spec2 = pow(max(dot(N, H2), 0.0), specPow * 0.72);
    float broadSheen = pow(max(dot(N, H1), 0.0), 7.5);

    // Antique smoked 24k Venetian gold-leaf smalti (rich warm amber-gold, never harsh white)
    vec3 palWarm = palette(0.11 + tileId * 0.08 + uColorTime * 0.012);
    vec3 goldAlbedo = mix(vec3(0.56, 0.40, 0.15), palWarm * 0.72, 0.24);
    float foilGrain = 0.86 + 0.26 * vnoise(screenP * 34.0 + vec2(tileId * 17.3, -tileId * 11.7));
    vec3 albedo = mix(baseCol, goldAlbedo * foilGrain, isGold);

    // Translucent opalescent glass Fresnel shimmer
    float fres = pow(1.0 - max(dot(N, V), 0.0), 2.5);
    vec3 iridTint = palette(tileId * 0.65 + fres * 0.90 + uColorTime * 0.018);

    // Restrained twilight museum diffuse lighting (calm ambient transparency feel)
    vec3 lit = albedo * (0.14 + 0.36 * diff1 + 0.15 * diff2);

    // Delicate jewel-like glaze & gold-leaf glints (tamed so Layer 2/3 never wash out)
    vec3 specCol1 = mix(vec3(0.82, 0.84, 0.88), vec3(0.96, 0.76, 0.36), isGold);
    vec3 specCol2 = mix(vec3(0.58, 0.72, 0.88), vec3(0.76, 0.64, 0.34), isGold);
    lit += specCol1 * (spec1 * mix(0.24, 0.56, isGold) * (0.45 + 0.55 * gloss) + broadSheen * isGold * 0.17);
    lit += specCol2 * (spec2 * mix(0.12, 0.28, isGold) * (0.40 + 0.60 * gloss));

    // Soft translucent sea-glass rim sheen
    lit += iridTint * (fres * irid * 0.16);

    // Subtle chamfered ceramic catchlight
    lit += mix(albedo * 0.22 + vec3(0.035), vec3(0.68, 0.54, 0.28), isGold) * bevelEdge * (0.16 + 0.38 * diff1);

    // Deep recessed dark-slate mineral mortar grout (blends smoothly into transparent night void)
    float mortarSand = vnoise(screenP * 48.0) * 0.55 + vnoise(screenP * 18.0 + 4.2) * 0.45;
    vec3 groutCol = mix(vec3(0.022, 0.020, 0.024), palette(0.58 + uColorTime * 0.01) * 0.07, 0.25);
    groutCol *= (0.76 + 0.44 * mortarSand);

    float edgeAO = 0.62 + 0.38 * smoothstep(0.0, 0.45, groutMask);
    return mix(groutCol, lit * edgeAO, groutMask);
  }

  // ---------------------------------------------------------------------------
  // Style A: Byzantine & Venetian Gold-Leaf Smalti (Adaptive Opus Vermiculatum)
  // Centered right on the roaming warp origin so the whole medallion drifts & pulls tiles with it
  // ---------------------------------------------------------------------------
  vec3 evalByzantine(vec2 wp, vec2 screenP, float t) {
    // Subtle secondary harmonic sway layered atop the roaming focal warp center
    vec2 q = wp + vec2(sin(t * 0.065) * 0.14, cos(t * 0.055) * 0.10);

    // Gentle flowing contour undulation (classic Ravenna / Basilica di San Marco andamento)
    float flowWave = 0.068 * sin(q.x * 2.35 - q.y * 1.75 + t * 0.085)
                   + 0.048 * cos(q.x * 1.65 + q.y * 2.45 - t * 0.065);
    float r = max(length(q) + flowWave, 0.0001);
    float ang = atan(q.y, q.x + 1e-6) + 0.065 * sin(r * 3.4 - t * 0.09);

    float ringFreq = 8.0;
    float rScaled = r * ringFreq;
    float ringIdx = floor(rScaled);
    float rFrac = fract(rScaled);

    // Adaptive tessera count per concentric ring so every tile stays uniform size with zero pole pinching
    float nTiles = max(6.0, floor(TAU * (ringIdx + 0.52) * 0.86));
    float stagger = mod(ringIdx, 2.0) * 0.5 + hash21(vec2(ringIdx, 13.7)) * 0.35;
    float aNorm = (ang + PI) / TAU;
    float aScaled = aNorm * nTiles + stagger;
    float tileIdx = mod(floor(aScaled), nTiles);
    float aFrac = fract(aScaled);

    vec2 tileCoord = vec2(ringIdx, tileIdx);
    float h1 = hash21(tileCoord + vec2(1.7, 9.3));
    float h2 = hash21(tileCoord + vec2(27.4, 5.1));
    float h3 = hash21(tileCoord + vec2(53.2, 19.8));

    float edgeD = 0.0;
    vec2 localBev = vec2(0.0);
    if (ringIdx < 0.5) {
      edgeD = clamp(1.0 - rScaled, 0.0, 1.0);
      localBev = q / max(length(q), 1e-4);
      h1 = 0.12;
      h2 = 0.88;
      h3 = 0.96;
    } else {
      float chip = (vnoise(wp * 30.0 + tileCoord * 2.1) - 0.5) * 0.045;
      vec2 d = abs(vec2(aFrac, rFrac) - 0.5);
      vec2 corner = max(d - vec2(0.36), 0.0);
      float boxD = 0.5 - max(d.x, d.y) - length(corner) * 0.32 + chip;
      edgeD = clamp(boxD, 0.0, 0.5);

      vec2 radDir = q / max(length(q), 1e-4);
      vec2 tanDir = vec2(-radDir.y, radDir.x);
      vec2 signedLocal = vec2(aFrac - 0.5, rFrac - 0.5);
      localBev = tanDir * signedLocal.x + radDir * signedLocal.y;
    }

    float groutW = 0.082;
    float groutMask = smoothstep(groutW - 0.022, groutW + 0.028, edgeD);
    float bevelBand = smoothstep(groutW, groutW + 0.075, edgeD) * (1.0 - smoothstep(groutW + 0.075, groutW + 0.16, edgeD));

    vec2 tilt = (vec2(h1, h2) - 0.5) * 0.44;
    vec2 bevelSlope = localBev * bevelBand * 1.15;
    vec3 tileN = normalize(vec3(tilt + bevelSlope, 1.0));

    float band = mod(ringIdx, 5.0);
    float isGold = 0.0;
    float palT = 0.0;
    if (ringIdx < 0.5) {
      isGold = 0.92;
      palT = 0.10;
    } else if (band > 1.5 && band < 2.5) {
      isGold = step(0.26, h3);
      palT = 0.12 + h1 * 0.18;
    } else if (band < 0.5 || (band > 2.5 && band < 3.5)) {
      isGold = step(0.84, h3);
      palT = 0.48 + mod(tileIdx, 3.0) * 0.07 + h1 * 0.16;
    } else {
      isGold = step(0.76, h3);
      palT = 0.24 + mod(tileIdx, 2.0) * 0.22 + h2 * 0.14;
    }

    float glassGrain = 0.84 + 0.26 * vnoise(wp * 24.0 + vec2(h1 * 14.0, h2 * 14.0));
    vec3 baseCol = palette(palT + r * 0.14 + uColorTime * 0.014) * glassGrain;
    baseCol *= mix(0.56, 0.82, h2);

    return shadeMosaicTile(baseCol, tileN, groutMask, bevelBand, isGold, 0.78, 0.24, screenP, t, h1);
  }

  // ---------------------------------------------------------------------------
  // Style B: Moroccan Zellige & Andalusian 8-Fold Geometric Star Tilework
  // Rides on the roaming warp coordinates so the star lattice bends & glides organically
  // ---------------------------------------------------------------------------
  vec3 evalZellige(vec2 wp, vec2 screenP, float t) {
    vec2 zp = wp * rot(0.08 * sin(t * 0.032)) + vec2(t * 0.014, -t * 0.009);
    zp *= 1.95;

    vec2 cell = floor(zp);
    vec2 f = fract(zp) - 0.5;
    vec2 af = abs(f);
    vec2 p45 = vec2(af.x + af.y, abs(af.x - af.y)) * 0.70710678;

    float rOct = 0.128;
    float rStar = 0.238;
    float dOct = max(max(af.x, af.y), max(p45.x, p45.y)) - rOct;
    float dStar = min(max(af.x, af.y), max(p45.x, p45.y)) - rStar;

    vec2 cornerCell = floor(zp + 0.5);
    vec2 fc = fract(zp + 0.5) - 0.5;
    vec2 afc = abs(fc);
    float dCrossCore = (afc.x + afc.y) - 0.172;

    float edgeD = 0.0;
    vec2 tileKey = vec2(0.0);
    float role = 0.0;
    vec2 localCenterDir = vec2(0.0);

    if (dOct < 0.0) {
      role = 0.0;
      edgeD = -dOct;
      tileKey = cell * 1.13 + vec2(0.7, 1.9);
      localCenterDir = f * 4.5;
    } else if (dStar < 0.0) {
      role = 1.0;
      float u = max(af.x, af.y);
      float v = min(af.x, af.y);
      float dValley = abs(dot(vec2(u, v), vec2(-0.382683, 0.923880)));
      edgeD = min(min(-dStar, dOct), dValley);
      float ang8 = floor(mod(atan(f.y, f.x + 1e-6) + PI * 0.125, TAU) / (TAU * 0.125));
      tileKey = cell * 3.17 + vec2(ang8 * 7.3, 11.1);
      localCenterDir = f * 3.2;
    } else if (dCrossCore < 0.0) {
      role = 2.0;
      edgeD = -dCrossCore;
      tileKey = cornerCell * 1.41 + vec2(19.3, 4.7);
      localCenterDir = fc * 4.0;
    } else {
      role = 3.0;
      float dDiag = abs(afc.x - afc.y) * 0.70710678;
      edgeD = min(min(dStar, dCrossCore), dDiag);
      float armId = (afc.x > afc.y) ? (fc.x > 0.0 ? 0.0 : 1.0) : (fc.y > 0.0 ? 2.0 : 3.0);
      tileKey = cornerCell * 2.71 + vec2(armId * 5.9, 23.4);
      localCenterDir = fc * 2.6;
    }

    float h1 = hash21(tileKey + vec2(3.1, 8.7));
    float h2 = hash21(tileKey + vec2(17.9, 2.3));
    float h3 = hash21(tileKey + vec2(41.5, 13.2));

    float chip = (vnoise(zp * 24.0) - 0.5) * 0.0055;
    float e = max(edgeD + chip, 0.0);
    float groutW = 0.0165;
    float groutMask = smoothstep(groutW - 0.0045, groutW + 0.0055, e);
    float bevelBand = smoothstep(groutW, groutW + 0.018, e) * (1.0 - smoothstep(groutW + 0.018, groutW + 0.038, e));

    vec2 glazeRipple = vec2(
      sin(zp.x * 22.0 + h1 * TAU) * cos(zp.y * 17.0 + h2 * TAU),
      cos(zp.x * 16.0 - h2 * TAU) * sin(zp.y * 23.0 + h1 * TAU)
    ) * 0.095;
    vec2 tileTilt = (vec2(h1, h2) - 0.5) * 0.28 + glazeRipple + clamp(localCenterDir, -1.0, 1.0) * bevelBand * 0.55;
    vec3 tileN = normalize(vec3(tileTilt, 1.0));

    float starPulse = 0.5 + 0.5 * sin(t * 0.24 - length(wp) * 1.45 + hash21(cell) * TAU);

    vec3 baseCol = vec3(0.0);
    float isGold = 0.0;
    if (role < 0.5) {
      isGold = mix(0.62, 0.88, step(0.35, h3));
      baseCol = palette(0.10 + h1 * 0.14 + uColorTime * 0.013) * (0.76 + 0.20 * starPulse);
    } else if (role < 1.5) {
      float altPt = mod(floor(tileKey.x * 0.37 + tileKey.y), 2.0);
      vec3 ivoryGlaze = mix(vec3(0.46, 0.44, 0.39), palette(0.18 + uColorTime * 0.012) * 0.82, 0.42);
      vec3 jewelGlaze = palette(0.42 + h1 * 0.16 + uColorTime * 0.013) * 0.82;
      baseCol = mix(jewelGlaze, ivoryGlaze, altPt * 0.54) * (0.74 + 0.16 * starPulse);
      isGold = step(0.88, h3) * 0.62;
    } else if (role < 2.5) {
      baseCol = palette(0.66 + h2 * 0.18 + uColorTime * 0.014) * 0.72;
      isGold = step(0.74, h3) * 0.74;
    } else {
      float kilnVar = 0.78 + 0.26 * vnoise(zp * 6.5 + vec2(h1 * 9.0, h2 * 9.0));
      baseCol = palette(0.28 + h1 * 0.24 + uColorTime * 0.013) * 0.58 * kilnVar;
      isGold = step(0.92, h3) * 0.52;
    }

    return shadeMosaicTile(baseCol, tileN, groutMask, bevelBand, isGold, 0.92, 0.28, screenP, t, h1);
  }

  // ---------------------------------------------------------------------------
  // Style C: Gaudi Trencadis & Mediterranean Sea-Glass Voronoi Shard Mosaic
  // Swirls around the roaming focal center like sunlit tumbled sea-glass currents
  // ---------------------------------------------------------------------------
  vec4 voronoiShard(vec2 x, float t) {
    vec2 n = floor(x);
    vec2 f = fract(x);

    vec2 mg = vec2(0.0);
    vec2 mr = vec2(0.0);
    float md = 8.0;
    vec2 bestCell = vec2(0.0);

    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        o = 0.14 + 0.72 * (0.5 + 0.45 * sin(t * 0.045 + TAU * o));
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < md) {
          md = d;
          mr = r;
          mg = g;
          bestCell = n + g;
        }
      }
    }

    float edgeD = 8.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = mg + vec2(float(i), float(j));
        vec2 o = hash22(n + g);
        o = 0.14 + 0.72 * (0.5 + 0.45 * sin(t * 0.045 + TAU * o));
        vec2 r = g + o - f;
        vec2 diff = r - mr;
        float lenDiff = length(diff);
        if (lenDiff > 0.0001) {
          edgeD = min(edgeD, dot(0.5 * (mr + r), diff / lenDiff));
        }
      }
    }

    return vec4(edgeD, hash21(bestCell), mr.x, mr.y);
  }

  vec3 evalTrencadis(vec2 wp, vec2 screenP, float t) {
    vec2 flow = vec2(
      sin(wp.y * 1.55 + t * 0.065) * 0.24 + 0.12 * cos(wp.x * 1.15 - wp.y * 0.9 + t * 0.04),
      cos(wp.x * 1.35 - t * 0.055) * 0.20 + 0.10 * sin(wp.y * 1.4 + wp.x * 0.8 - t * 0.045)
    );
    vec2 uv = (wp + flow) * 4.25 + vec2(t * 0.022, -t * 0.012);

    vec4 vs = voronoiShard(uv, t);
    float edgeD = vs.x;
    float h1 = vs.y;
    vec2 localVec = vs.zw;

    float h2 = fract(sin(h1 * 127.1 + 31.7) * 43758.5453);
    float h3 = fract(sin(h1 * 269.5 + 18.3) * 43758.5453);

    float snapJit = (vnoise(uv * 7.5) - 0.5) * 0.016;
    float e = max(edgeD + snapJit, 0.0);
    float groutW = 0.062;
    float groutMask = smoothstep(groutW - 0.016, groutW + 0.020, e);
    float bevelBand = smoothstep(groutW, groutW + 0.055, e) * (1.0 - smoothstep(groutW + 0.055, groutW + 0.125, e));

    vec2 tilt = (vec2(h1, h2) - 0.5) * 0.34;
    vec2 domeSlope = -localVec * (0.42 + 0.75 * bevelBand);
    vec3 tileN = normalize(vec3(tilt + domeSlope, 1.0));

    float riverBand = 0.5 + 0.5 * sin(wp.x * 1.35 + wp.y * 1.85 + flow.x * 3.8 - t * 0.075);
    float fountainWave = pow(0.5 + 0.5 * sin(wp.x * 2.1 - wp.y * 1.6 - t * 0.28 + h1 * 2.5), 3.0);

    vec3 shardCol = palette(riverBand * 0.52 + h1 * 0.28 + uColorTime * 0.015);
    vec3 seaGlass = mix(vec3(0.42, 0.60, 0.58), palette(0.24 + h2 * 0.2 + uColorTime * 0.015) * 0.85, 0.55);
    shardCol = mix(shardCol, seaGlass, step(0.68, h2) * 0.48);

    float glazePool = 0.70 + 0.26 * smoothstep(0.04, 0.30, edgeD);
    shardCol *= glazePool * (0.72 + 0.24 * fountainWave);

    float isGold = step(0.87, h3) * 0.84;
    float irid = mix(0.35, 0.78, step(0.45, h2));

    return shadeMosaicTile(shardCol, tileN, groutMask, bevelBand, isGold, 0.88, irid, screenP, t, h1);
  }

  // ---------------------------------------------------------------------------
  // Master Living Mosaic Composer: Roaming Fluid Warp + Translucent Smoked Veil
  // ---------------------------------------------------------------------------
  vec3 renderLivingMosaic(vec2 wpRadialIn, vec2 screenP, float breathPool, float t) {
    // Organic roaming warp center pull: gently drifts, cradles, and swirls surrounding tilework
    // as the focal origin glides across the widescreen canvas
    vec2 wanderOffset = vec2(
      sin(t * 0.052) * 0.42 + cos(t * 0.031 + 1.4) * 0.24,
      cos(t * 0.043 + 0.7) * 0.26 + sin(t * 0.027) * 0.16
    );
    vec2 rel = wpRadialIn - wanderOffset;
    float rPull = length(rel);

    // Liquid lens/vortex warp that carries tiles along smoothly with the moving center
    float pullAmt = exp(-rPull * 0.85);
    float swirlAng = (0.34 * sin(t * 0.075) + 0.18 * cos(rPull * 1.6 - t * 0.11)) * pullAmt;
    float breatheLens = 1.0 - 0.16 * sin(rPull * 1.9 - t * 0.15) * pullAmt;
    vec2 warped = (rel * rot(swirlAng)) * breatheLens;

    // Gentle organic tile-tide cycle across all 3 traditions (~138s full loop)
    float waveField = 0.14 * sin(warped.x * 1.15 - warped.y * 0.85 + t * 0.055)
                    + 0.10 * (fbm2(warped * 1.45 + vec2(t * 0.012, -t * 0.010)) - 0.45);
    float cyc = mod(t * 0.0217 + 0.12 + waveField * 0.26, 3.0);

    float wA = 0.0;
    float wB = 0.0;
    float wC = 0.0;

    if (cyc < 1.0) {
      float m = smoothstep(0.68, 1.0, cyc);
      wA = 1.0 - m;
      wB = m;
    } else if (cyc < 2.0) {
      float m = smoothstep(0.68, 1.0, cyc - 1.0);
      wB = 1.0 - m;
      wC = m;
    } else {
      float m = smoothstep(0.68, 1.0, cyc - 2.0);
      wC = 1.0 - m;
      wA = m;
    }

    vec3 mosaicCol = vec3(0.0);
    if (wA > 0.001) mosaicCol += evalByzantine(warped, screenP, t) * wA;
    if (wB > 0.001) mosaicCol += evalZellige(warped, screenP, t) * wB;
    if (wC > 0.001) mosaicCol += evalTrencadis(warped, screenP, t) * wC;

    // Translucent smoked-glass veil so mosaic recedes gracefully behind Layer 2 & Layer 3:
    // Clearer & more jewel-like near the roaming focal pool, softly dissolving into translucent
    // deep atmospheric shadow across drifting misty pockets and outer margins
    float mistVeil = fbm2(screenP * 1.15 + vec2(t * 0.018, -t * 0.014));
    float centerClarity = exp(-rPull * rPull * 0.34);
    float translucency = clamp(0.30 + 0.36 * centerClarity + 0.20 * breathPool - 0.22 * (1.0 - mistVeil), 0.20, 0.72);

    // Deep velvety ambient under-wash (mimics dark gallery backdrop seen through translucent glass tiles)
    vec3 deepUnderwash = palette(0.56 + mistVeil * 0.24 + uColorTime * 0.010) * 0.065;

    return mix(deepUnderwash, mosaicCol, translucency) * 0.86;
  }
`,
});
