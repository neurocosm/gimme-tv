import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderHeartVortex(wpHorizon, breathPool, uBgTime)",
  body: `
  // Helper: Exact smooth organic heart signed distance field (visual center shifted to origin, lobes at +-0.25, +0.20)
  float sdHeartArt(vec2 hp) {
    vec2 q = hp + vec2(0.0, 0.54);
    q.x = abs(q.x);
    if (q.y + q.x > 1.0) {
      return sqrt(dot(q - vec2(0.25, 0.75), q - vec2(0.25, 0.75))) - 0.35355339;
    }
    vec2 m = q - vec2(0.5 * max(q.x + q.y, 0.0));
    vec2 c = q - vec2(0.0, 1.0);
    return sqrt(min(dot(c, c), dot(m, m))) * sign(q.x - q.y);
  }

  // Helper: 4 Curated Painting-Inspired Palettes for World 25 (Heartflow)
  // 0 = Sunburst Carnival, 1 = Midnight Halo (bold dark navy/charcoal stroke), 2 = Orchid Pulse, 3 = Turquoise & Amber
  void getHeartVortexPalette(
    float idx,
    out vec3 cGround,
    out vec3 cWashWarm,
    out vec3 cWashCool,
    out vec3 cCore,
    out vec3 cAccent,
    out vec3 cStroke,
    out float strokeAmt
  ) {
    if (idx < 0.5) {
      // 0: Sunburst Carnival — warm lemon-peach center, strawberry crimson & magenta wash, cerulean turquoise arcs
      cGround   = vec3(0.16, 0.09, 0.22);
      cWashWarm = vec3(0.84, 0.20, 0.36);
      cWashCool = vec3(0.14, 0.56, 0.68);
      cCore     = vec3(0.95, 0.80, 0.38);
      cAccent   = vec3(0.92, 0.44, 0.22);
      cStroke   = vec3(0.28, 0.08, 0.24);
      strokeAmt = 0.18;
    } else if (idx < 1.5) {
      // 1: Midnight Halo — luminous pale-gold core embraced by bold Prussian-navy/charcoal calligraphic sweep
      cGround   = vec3(0.09, 0.15, 0.22);
      cWashWarm = vec3(0.76, 0.16, 0.24);
      cWashCool = vec3(0.10, 0.38, 0.48);
      cCore     = vec3(0.94, 0.86, 0.54);
      cAccent   = vec3(0.88, 0.46, 0.16);
      cStroke   = vec3(0.03, 0.05, 0.12);
      strokeAmt = 0.92;
    } else if (idx < 2.5) {
      // 2: Orchid Pulse — velvety royal purple & luminous fuchsia spirals with canary-gold & sky-cerulean wash
      cGround   = vec3(0.14, 0.06, 0.24);
      cWashWarm = vec3(0.86, 0.16, 0.56);
      cWashCool = vec3(0.28, 0.52, 0.84);
      cCore     = vec3(0.94, 0.82, 0.34);
      cAccent   = vec3(0.56, 0.18, 0.72);
      cStroke   = vec3(0.14, 0.04, 0.22);
      strokeAmt = 0.26;
    } else {
      // 3: Turquoise & Amber — sunlit golden-ochre, coral-rose & olive-emerald sweeps interlaced with aqua ribbons
      cGround   = vec3(0.10, 0.18, 0.16);
      cWashWarm = vec3(0.80, 0.28, 0.34);
      cWashCool = vec3(0.14, 0.68, 0.68);
      cCore     = vec3(0.92, 0.78, 0.32);
      cAccent   = vec3(0.46, 0.60, 0.24);
      cStroke   = vec3(0.08, 0.22, 0.26);
      strokeAmt = 0.22;
    }
  }

  // Helper: Organic meditative heart-breath / pulse wave (~10.5s tranquil inhale -> soft echo -> serene rest)
  float heartPulseWave(float tSec) {
    float ph = fract(tSec / 10.5);
    float primary = smoothstep(0.0, 0.22, ph) * (1.0 - smoothstep(0.22, 0.56, ph));
    float echoBeat = smoothstep(0.22, 0.35, ph) * (1.0 - smoothstep(0.35, 0.68, ph)) * 0.42;
    return clamp(primary + echoBeat, 0.0, 1.0);
  }

  // Helper: Pick one of 3 well-separated anchor positions inside a quadrant pocket (zero overlap)
  vec2 pickPocketAnchor(float cycleId, vec2 a0, vec2 a1, vec2 a2) {
    float sel = mod(cycleId, 3.0);
    if (sel < 0.5) return a0;
    if (sel < 1.5) return a1;
    return a2;
  }

  // Helper: Soft hand-painted blooming concentric spiral ring with flowing pigment & wispy marbled trails
  vec3 paintSpiralRing(
    vec2 p,
    vec2 center,
    float radius,
    float spinDir,
    float rt,
    float bloom,
    float melt,
    float localEcho,
    vec2 marbleVec,
    vec2 marbleFlow,
    float wispFilament,
    vec3 colOuter,
    vec3 colInner,
    vec3 colEye,
    vec3 colStroke,
    float strokeAmt,
    vec3 baseCol
  ) {
    if (bloom < 0.005) return baseCol;

    // Sympathetic swell from the hero heart's echoing pulse + blossoming scale
    float effRadius = radius * (0.78 + 0.22 * bloom) * (1.0 + localEcho * 0.045);
    vec2 d = p - center;
    float r = length(d);
    if (r > effRadius * 2.15) return baseCol;

    float nr = r / effRadius;
    float ang = atan(d.y, d.x);

    // 1. Wispy wet-on-wet pigment trails teased off the outer edge by the marbled current
    vec2 trailOffset = marbleFlow * (0.58 + melt * 0.95);
    float rTrail = length(d - trailOffset) / effRadius;
    float rTrailFar = length(d - trailOffset * 1.85) / effRadius;
    float wispNear = exp(-max(rTrail - 0.58, 0.0) * 3.1) * smoothstep(0.35, 0.95, nr);
    float wispFar  = exp(-max(rTrailFar - 0.52, 0.0) * 2.3) * smoothstep(0.55, 1.25, nr);
    float ringWisps = (wispNear * 0.58 + wispFar * 0.34) * wispFilament * bloom * (0.85 + 0.55 * melt + 0.25 * localEcho);
    vec3 trailCol = mix(colOuter, colInner, 0.45 + 0.35 * sin(ang + rt * 0.18));
    vec3 outCol = mix(baseCol, trailCol, clamp(ringWisps * 0.55, 0.0, 0.48));

    if (r > effRadius * 1.48) return outCol;

    // 2. Organic hand-painted wobble + flowing marble advection (softens outward as it melts)
    float wobble = (fbm2(vec2(ang * 2.2, nr * 2.4) + marbleVec * (0.9 + melt * 0.6)) - 0.5) * (0.14 + melt * 0.10);
    float rW = max(0.001, nr + wobble);

    // Animated pigment flowing along the swirling spiral path
    float spiralPhase = ang * spinDir + rW * 13.5 - rt * 0.28 * spinDir;
    float rings = 0.5 + 0.5 * sin(spiralPhase + marbleVec.x * 2.2);
    float pigmentFlow = 0.5 + 0.5 * sin(ang * spinDir * 2.0 - rt * 0.52 * spinDir + rW * 5.5 + marbleVec.y * 2.4);
    float bristle = 0.5 + 0.5 * sin(ang * 16.0 * spinDir + rW * 24.0 - rt * 0.36 * spinDir + marbleVec.y * 3.5);
    float mask = smoothstep(1.18, 0.34, rW) * (0.64 + 0.36 * rings) * bloom;

    vec3 ringPigment = mix(colOuter, colInner, clamp(smoothstep(0.95, 0.26, rW) * (0.78 + 0.32 * pigmentFlow), 0.0, 1.0));
    ringPigment = mix(ringPigment, colEye, exp(-rW * rW * 5.0) * (0.74 + 0.22 * localEcho));
    // Animated flowing dry-brush spiral contour
    float arcStroke = smoothstep(0.58 - 0.08 * pigmentFlow, 0.90, rings) * smoothstep(1.08, 0.52, rW) * smoothstep(0.16, 0.44, rW);
    ringPigment = mix(ringPigment, colStroke, arcStroke * (0.15 + 0.38 * strokeAmt) * (0.58 + 0.42 * bristle) * (0.75 + 0.35 * pigmentFlow));

    return mix(outCol, ringPigment, mask * 0.74);
  }

  // Helper: Soft blooming companion mini-heart with flowing contour pigment & wispy marbled bleeding
  vec3 paintMiniHeart(
    vec2 p,
    vec2 center,
    float baseScale,
    float tilt,
    float rt,
    float bloom,
    float melt,
    float localEcho,
    vec2 heartWarp,
    vec2 marbleFlow,
    float marble,
    float wispFilament,
    vec3 cWashWarm,
    vec3 cWashCool,
    vec3 cCore,
    vec3 cAccent,
    vec3 cStroke,
    float strokeAmt,
    vec3 baseCol
  ) {
    if (bloom < 0.005) return baseCol;

    float effScale = baseScale * (0.76 + 0.24 * bloom) * (1.0 + localEcho * 0.05);
    vec2 mp = ((p - center) * rot(tilt)) / effScale;
    if (length(mp) > 2.25) return baseCol;

    float dMini = sdHeartArt(mp + heartWarp * (0.75 + melt * 0.55));
    float mAng = atan(mp.y, mp.x);

    // 1. Wispy wet-on-wet color trails teased off the mini-heart by the marbled canvas currents
    vec2 mFlow = (marbleFlow * rot(tilt)) / effScale;
    float dTrail1 = sdHeartArt(mp - mFlow * (0.85 + melt * 1.15) + heartWarp * 0.65);
    float dTrail2 = sdHeartArt(mp - mFlow * (1.65 + melt * 1.85) + heartWarp * 0.95);
    float mWisp = (exp(-max(dTrail1, 0.0) * 3.0) * 0.55 + exp(-max(dTrail2, 0.0) * 2.1) * 0.32)
                * smoothstep(-0.04, 0.26, dMini) * wispFilament * bloom * (0.82 + 0.55 * melt + 0.25 * localEcho);
    vec3 mWispCol = mix(cAccent, cWashWarm, 0.52 + 0.35 * sin(mAng - rt * 0.24));
    vec3 outCol = mix(baseCol, mWispCol, clamp(mWisp * 0.58, 0.0, 0.50));

    if (length(mp) > 1.42) return outCol;

    // 2. Soft glowing halo & marbled interior with animated flowing pigment
    float miniInside = smoothstep(0.14, -0.10, dMini) * bloom;
    float miniHalo = exp(-max(dMini, 0.0) * 3.3) * (0.40 + 0.22 * localEcho) * bloom;
    float mFlowWave = 0.5 + 0.5 * sin(mAng * 2.0 - rt * 0.44 + marble * 3.8);
    vec3 miniCol = mix(cWashCool, cWashWarm, 0.48 + 0.48 * sin(mp.x * 2.5 + marble * 4.0 - rt * 0.20));
    miniCol = mix(miniCol, cAccent, mFlowWave * 0.26);
    miniCol = mix(miniCol, cCore, exp(-dot(mp, mp) * 4.2) * (0.60 + 0.28 * localEcho));

    outCol = mix(outCol, mix(cAccent, cWashWarm, 0.5), miniHalo * 0.65);
    outCol = mix(outCol, miniCol, miniInside * 0.85);

    // Flowing painterly contour stroke
    float strokeW = 0.052 + 0.018 * mFlowWave;
    float bristle = 0.72 + 0.28 * sin(mAng * 22.0 - rt * 0.48 + dMini * 34.0);
    float miniOutline = exp(-pow(dMini / strokeW, 2.0)) * (0.22 + 0.56 * strokeAmt) * bristle * bloom;
    outCol = mix(outCol, cStroke, miniOutline * 0.82);
    return outCol;
  }

  // World 25: Heartflow — Living Expressionist Spiral-Heart Marbled Pigment Wash
  // Combines silky double-domain-warped fluid marbling, an organic heart-pulse & delayed radial echo ripple,
  // animated pigment flowing along curved brushstrokes, wispy wet-on-wet marbled trails, and asynchronously
  // blooming & dissolving non-overlapping companion mini-hearts & spiral rings across 4 painting palettes.
  vec3 renderHeartVortex(vec2 p, float breathPool, float t) {
    float rt = uTime;

    // 1. Smoothly cycle through all 4 painting-inspired palettes (~32s per theme with silky crossfade)
    float cyc = mod(rt / 32.0, 4.0);
    float idxA = floor(cyc);
    float idxB = mod(idxA + 1.0, 4.0);
    float palMix = smoothstep(0.56, 1.0, fract(cyc));

    vec3 aGnd, aWarm, aCool, aCore, aAcc, aStr;
    vec3 bGnd, bWarm, bCool, bCore, bAcc, bStr;
    float aStrAmt, bStrAmt;
    getHeartVortexPalette(idxA, aGnd, aWarm, aCool, aCore, aAcc, aStr, aStrAmt);
    getHeartVortexPalette(idxB, bGnd, bWarm, bCool, bCore, bAcc, bStr, bStrAmt);

    vec3 cGround   = mix(aGnd,  bGnd,  palMix);
    vec3 cWashWarm = mix(aWarm, bWarm, palMix);
    vec3 cWashCool = mix(aCool, bCool, palMix);
    vec3 cCore     = mix(aCore, bCore, palMix);
    vec3 cAccent   = mix(aAcc,  bAcc,  palMix);
    vec3 cStroke   = mix(aStr,  bStr,  palMix);
    float strokeAmt = mix(aStrAmt, bStrAmt, palMix);

    // 2. Unified Silky "Washy" Fluid-Marble Canvas (calm, subtle flowing oil/watercolor advection)
    vec2 mq = p * 0.92;
    vec2 mw1 = vec2(
      fbm(mq * 1.15 + vec2(rt * 0.017, -rt * 0.013)),
      fbm(mq * 1.15 + vec2(-rt * 0.015, rt * 0.019) + 3.9)
    );
    vec2 mw2 = vec2(
      fbm(mq * 1.55 + mw1 * 2.05 + vec2(rt * 0.011, 5.7)),
      fbm(mq * 1.55 + mw1 * 2.05 + vec2(8.6, -rt * 0.012))
    );
    float marble = fbm(mq * 1.28 + mw2 * 1.85);
    float marbleVein = 0.5 + 0.5 * sin(marble * 9.5 + mw1.x * 3.8 - rt * 0.10);

    // Local liquid current vector & silky wispy filament field for teasing wet pigment off motif edges
    vec2 marbleFlow = (mw2 - 0.5) * 0.30 + (mw1 - 0.5) * 0.16;
    float wispFilament = smoothstep(0.26, 0.84, fbm2(p * 3.0 - marbleFlow * 4.2 + vec2(rt * 0.026, -rt * 0.018)));

    // Base unified marbled wash across the full widescreen canvas
    vec3 col = mix(cGround, cWashCool, smoothstep(0.24, 0.76, marble) * 0.72);
    col = mix(col, cWashWarm, smoothstep(0.42, 0.88, mw2.x) * 0.52);
    col = mix(col, cAccent, smoothstep(0.55, 0.92, marbleVein * mw2.y) * 0.36);

    // Subtle canvas weave & soft translucent wash grain
    float canvasTooth = (hash21(floor(p * 185.0)) - 0.5) * 0.055;
    float softMist = fbm2(p * 2.6 + mw1 * 1.2);

    // 3. HERO SPIRAL-HEART & LIVING HEART-PULSE ECHO WAVE
    vec2 heroCenter = vec2(-0.12 + sin(rt * 0.068) * 0.032, -0.02 + cos(rt * 0.052) * 0.024);
    float corePulse = heartPulseWave(rt);
    float distFromHero = length(p - heroCenter);
    // Delayed luminous heart-pulse wave traveling softly outward across the marbled wash (~0.60 units/sec)
    float ripplePulse = heartPulseWave(rt - distFromHero * 1.65);
    float rippleRing = ripplePulse * exp(-distFromHero * 0.72) * smoothstep(0.18, 0.55, distFromHero);

    // Gentle luminous wash carried outward through the marbled background by the heart's echo wave
    vec3 echoWashCol = mix(cAccent, cCore, 0.55);
    col = mix(col, echoWashCol, rippleRing * (0.14 + 0.12 * wispFilament));

    float heroTilt = 0.14 + sin(rt * 0.058) * 0.035;
    float heroBreath = 1.0 + corePulse * 0.042 + sin(rt * 0.09) * 0.015;
    vec2 hp = ((p - heroCenter) * rot(heroTilt)) / (0.89 * heroBreath);

    // Gently marble-warp the heart field so edges bleed like wet pigment rather than rigid vectors
    vec2 heartWarp = (mw2 - 0.5) * 0.11 + (mw1 - 0.5) * 0.055;
    float dHeart = sdHeartArt(hp + heartWarp);
    float dHeartClean = sdHeartArt(hp + heartWarp * 0.55);

    // 3A. Wispy wet-on-wet pigment trails teased off the hero heart's outer halo along the marbled current
    vec2 hFlow = (marbleFlow * rot(heroTilt)) / (0.89 * heroBreath);
    float dHeroTrail1 = sdHeartArt(hp - hFlow * 0.78 + heartWarp * 0.85);
    float dHeroTrail2 = sdHeartArt(hp - hFlow * 1.55 + heartWarp * 1.15);
    float heroTrailMask = (exp(-max(dHeroTrail1, 0.0) * 3.0) * 0.56 + exp(-max(dHeroTrail2, 0.0) * 2.15) * 0.34)
                        * smoothstep(-0.04, 0.24, dHeart) * wispFilament * (0.80 + 0.36 * ripplePulse);
    vec3 heroWispCol = mix(cWashWarm, cAccent, smoothstep(0.24, 0.80, marbleVein));
    heroWispCol = mix(heroWispCol, cWashCool, smoothstep(0.50, 0.92, mw2.y) * 0.45);
    heroWispCol = mix(heroWispCol, cCore, ripplePulse * 0.28);
    col = mix(col, heroWispCol, clamp(heroTrailMask * 0.62, 0.0, 0.56));

    // 3B. Radiating sweeping concentric bristle halo with animated pigment flowing along the arcs
    float heroAng = atan(hp.y, hp.x);
    float haloBand = exp(-max(dHeart, 0.0) * 2.40) * smoothstep(-0.08, 0.22, dHeart);
    float sweepArc = 0.5 + 0.5 * sin(dHeart * 15.0 - rt * 0.28 + heroAng * 1.0 + mw1.y * 2.6);
    float haloPigmentFlow = 0.5 + 0.5 * sin(heroAng * 2.0 - rt * 0.44 - dHeart * 6.0 + mw2.y * 2.2);
    float bristleComb = 0.5 + 0.5 * sin(heroAng * 22.0 - rt * 0.38 + dHeart * 34.0 + mw2.x * 4.2);
    vec3 haloPigment = mix(cWashWarm, cAccent, smoothstep(0.22, 0.82, sweepArc * 0.65 + haloPigmentFlow * 0.35));
    haloPigment = mix(haloPigment, cWashCool, smoothstep(0.52, 0.94, 0.5 + 0.5 * sin(heroAng * 2.0 - dHeart * 7.0 + rt * 0.16)) * 0.56);
    haloPigment = mix(haloPigment, cCore, clamp(smoothstep(0.66, 0.98, sweepArc * bristleComb) * 0.28 + ripplePulse * 0.24, 0.0, 0.62));
    col = mix(col, haloPigment, haloBand * (0.48 + 0.34 * sweepArc) * (0.82 + 0.18 * bristleComb));

    // 3C. Soft glowing marbled interior of the hero heart + counter-rotating lobe vortices
    float insideMask = smoothstep(0.11, -0.09, dHeart);
    vec2 lobeL = hp - vec2(-0.24, 0.19);
    vec2 lobeR = hp - vec2(0.24, 0.19);
    float rL = length(lobeL);
    float rR = length(lobeR);
    float swirlL = 0.5 + 0.5 * sin(atan(lobeL.y, lobeL.x) * 2.0 + rL * 18.0 - rt * 0.30 + mw1.x * 2.0);
    float swirlR = 0.5 + 0.5 * sin(-atan(lobeR.y, lobeR.x) * 2.0 + rR * 18.0 - rt * 0.28 + mw1.y * 2.0);
    float lobePattern = mix(swirlL, swirlR, smoothstep(-0.12, 0.12, hp.x));
    float lobeGlow = exp(-rL * rL * 7.5) + exp(-rR * rR * 7.5);
    float innerFlow = 0.5 + 0.5 * sin(heroAng * 1.0 - rt * 0.34 + marble * 4.2);

    vec3 innerCol = mix(cWashWarm, cCore, smoothstep(0.0, -0.34, dHeart) * (0.68 + 0.14 * corePulse) + marble * 0.20);
    innerCol = mix(innerCol, cWashCool, smoothstep(0.56, 0.94, lobePattern) * 0.36 * smoothstep(-0.28, -0.02, dHeart));
    innerCol = mix(innerCol, cAccent, smoothstep(0.32, 0.85, marbleVein * 0.65 + innerFlow * 0.35) * 0.30);
    // Warm luminous moonlit core right in the heart's cradling center — blooms gently on each heart-pulse
    float coreCenter = exp(-dot(hp - vec2(0.0, -0.04), hp - vec2(0.0, -0.04)) * (8.2 - 1.4 * corePulse));
    innerCol = mix(innerCol, cCore, clamp(coreCenter * (0.76 + 0.22 * corePulse) + lobeGlow * (0.22 + 0.10 * corePulse), 0.0, 0.94));
    col = mix(col, innerCol, insideMask * 0.90);

    // 3D. Expressive sweeping calligraphic heart brushstroke with animated pigment flowing along the contour
    float cleftAccent = exp(-dot(hp - vec2(0.0, 0.42), hp - vec2(0.0, 0.42)) * 9.5);
    float strokeFlow = 0.5 + 0.5 * sin(heroAng * 2.0 - rt * 0.46 + mw1.x * 2.4);
    float strokeSurge = 0.5 + 0.5 * sin(heroAng - rt * 0.28 + mw2.y * 2.2);
    float strokeWidth = 0.034 + 0.020 * strokeFlow + 0.010 * strokeSurge + cleftAccent * 0.016;
    float bristleSplit = 0.70 + 0.30 * sin(heroAng * 38.0 - rt * 0.42 + dHeartClean * 65.0 + mw1.x * 5.0);
    float mainStroke = exp(-pow(dHeartClean / strokeWidth, 2.0)) * bristleSplit;
    // Feathered secondary sweeping tail with wet pigment gliding downward along the inner cleft curve
    float tailFlow = 0.5 + 0.5 * sin(hp.y * 7.5 + rt * 0.52 + mw1.y * 2.4);
    float innerTail = exp(-pow((dHeartClean + 0.09) / (0.024 + 0.010 * tailFlow), 2.0)) * smoothstep(-0.22, 0.55, hp.y) * (0.48 + 0.28 * tailFlow);
    float totalStroke = clamp((mainStroke + innerTail * (0.5 + 0.5 * softMist)) * strokeAmt * (0.86 + 0.22 * strokeSurge), 0.0, 0.94);
    vec3 liveStrokeCol = mix(cStroke, mix(cStroke, cAccent, 0.28), strokeFlow * (1.0 - strokeAmt * 0.65));
    col = mix(col, liveStrokeCol, totalStroke);

    // 4. ASYNCHRONOUSLY BLOOMING & DISSOLVING NON-OVERLAPPING COMPANION POCKETS (4 Open Quadrants)
    // Each pocket gently blooms out of the marbled wash, swells sympathetically to the hero's echoing pulse,
    // and softly melts back into wispy liquid trails before re-emerging at a fresh non-overlapping spot.

    // Pocket 0 (Lower-Left): Blooming Companion Mini-Heart (~38s lifecycle)
    float p0Raw = rt / 38.0 + 0.22;
    float p0Life = fract(p0Raw);
    float p0Cyc  = floor(p0Raw);
    float p0Bloom = smoothstep(0.0, 0.24, p0Life) * (1.0 - smoothstep(0.74, 1.0, p0Life));
    float p0Melt  = smoothstep(0.68, 0.98, p0Life);
    vec2 p0Base = pickPocketAnchor(p0Cyc, vec2(-1.24, -0.44), vec2(-1.08, -0.54), vec2(-1.34, -0.30));
    vec2 p0Pos  = p0Base + vec2(sin(rt * 0.062 + 1.4) * 0.032, cos(rt * 0.048 + 0.8) * 0.024);
    float p0Echo = heartPulseWave(rt - length(p0Pos - heroCenter) * 1.65);
    col = paintMiniHeart(
      p, p0Pos, 0.34, -0.18 + cos(rt * 0.05) * 0.035, rt, p0Bloom, p0Melt, p0Echo,
      heartWarp, marbleFlow, marble, wispFilament,
      cWashWarm, cWashCool, cCore, cAccent, cStroke, strokeAmt, col
    );

    // Pocket 1 (Upper-Right): Alternates each bloom between a Spiral Ring & a second Mini-Heart (~44s lifecycle)
    float p1Raw = rt / 44.0 + 0.48;
    float p1Life = fract(p1Raw);
    float p1Cyc  = floor(p1Raw);
    float p1Bloom = smoothstep(0.0, 0.24, p1Life) * (1.0 - smoothstep(0.74, 1.0, p1Life));
    float p1Melt  = smoothstep(0.68, 0.98, p1Life);
    vec2 p1Base = pickPocketAnchor(p1Cyc, vec2(1.02, 0.46), vec2(1.22, 0.36), vec2(0.88, 0.54));
    vec2 p1Pos  = p1Base + vec2(cos(rt * 0.058 + 0.5) * 0.034, sin(rt * 0.046) * 0.024);
    float p1Echo = heartPulseWave(rt - length(p1Pos - heroCenter) * 1.65);
    if (mod(p1Cyc, 2.0) < 0.5) {
      col = paintSpiralRing(
        p, p1Pos, 0.29, 1.0, rt, p1Bloom, p1Melt, p1Echo,
        mw2, marbleFlow, wispFilament,
        cWashCool, cWashWarm, cCore, cStroke, strokeAmt, col
      );
    } else {
      col = paintMiniHeart(
        p, p1Pos, 0.31, 0.20 + sin(rt * 0.052 + 1.1) * 0.035, rt, p1Bloom, p1Melt, p1Echo,
        heartWarp, marbleFlow, marble, wispFilament,
        cAccent, cWashCool, cCore, cWashWarm, cStroke, strokeAmt, col
      );
    }

    // Pocket 2 (Lower-Right): Blooming Counter-Clockwise Spiral Ring (~34s lifecycle)
    float p2Raw = rt / 34.0 + 0.72;
    float p2Life = fract(p2Raw);
    float p2Cyc  = floor(p2Raw);
    float p2Bloom = smoothstep(0.0, 0.24, p2Life) * (1.0 - smoothstep(0.74, 1.0, p2Life));
    float p2Melt  = smoothstep(0.68, 0.98, p2Life);
    vec2 p2Base = pickPocketAnchor(p2Cyc, vec2(1.10, -0.44), vec2(0.92, -0.54), vec2(1.26, -0.32));
    vec2 p2Pos  = p2Base + vec2(sin(rt * 0.054 + 2.3) * 0.030, cos(rt * 0.060) * 0.024);
    float p2Echo = heartPulseWave(rt - length(p2Pos - heroCenter) * 1.65);
    col = paintSpiralRing(
      p, p2Pos, 0.26, -1.0, rt, p2Bloom, p2Melt, p2Echo,
      mw1, marbleFlow, wispFilament,
      cWashWarm, cAccent, cCore, cStroke, strokeAmt, col
    );

    // Pocket 3 (Upper-Left): Blooming Clockwise Spiral Ring (~41s lifecycle, gently emerging on entry)
    float p3Raw = rt / 41.0 + 0.08;
    float p3Life = fract(p3Raw);
    float p3Cyc  = floor(p3Raw);
    float p3Bloom = smoothstep(0.0, 0.24, p3Life) * (1.0 - smoothstep(0.74, 1.0, p3Life));
    float p3Melt  = smoothstep(0.68, 0.98, p3Life);
    vec2 p3Base = pickPocketAnchor(p3Cyc, vec2(-1.20, 0.48), vec2(-1.04, 0.56), vec2(-1.34, 0.34));
    vec2 p3Pos  = p3Base + vec2(cos(rt * 0.048 + 4.1) * 0.030, sin(rt * 0.056) * 0.024);
    float p3Echo = heartPulseWave(rt - length(p3Pos - heroCenter) * 1.65);
    col = paintSpiralRing(
      p, p3Pos, 0.23, 1.0, rt, p3Bloom, p3Melt, p3Echo,
      mw2, marbleFlow, wispFilament,
      cAccent, cWashCool, cCore, cStroke, strokeAmt, col
    );

    // 5. Soft painterly breath & gentle TV-safe ceiling so Layer 2/3 shine cleanly above
    col *= (0.86 + 0.16 * breathPool) * (1.0 + canvasTooth);
    // Soft highlight rolloff preserves rich pigment saturation without white glare
    col = col / (1.0 + col * 0.16);
    return col * 0.92;
  }
`,
});
