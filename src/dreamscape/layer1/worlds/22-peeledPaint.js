import { buildLayer1FragmentShader } from '../common.js';

export const fragmentShader = buildLayer1FragmentShader({
  entryCall: "renderPeeledPaint(wpHorizon, uBgTime) * horizonBreath",
  body: `
  // World 22: Aged / Peeled Layered Paint Patina (weathered multi-coat overpainted strata with meditative
  // time-lapse peeling fronts, gentle wall pan, living craquelure, sweeping raking-light shadows & rust blooms)
  float peeledElevation(vec2 wp, float rt, float crackEdge) {
    vec2 evo = vec2(rt * 0.024, -rt * 0.018);
    vec2 warp = vec2(
      fbm2(wp * 1.15 + evo + vec2(3.1, 7.4)),
      fbm2(wp * 1.15 - evo * 0.82 + vec2(11.3, 2.6))
    ) - 0.45;
    float broadPeel = fbm3(wp * 1.32 + warp * 0.66 + vec2(0.0, rt * 0.015));
    float fineFlake = fbm2(wp * 4.3 + warp * 0.88 - evo * 1.15);
    // Vertical weathered wood/metal grain pull so peels tear naturally along weathered streaks
    float verticalGrain = fbm2(vec2(wp.x * 5.4 + warp.x * 0.42, wp.y * 1.05 + rt * 0.012));
    // Fractures pull the elevation sharply downward along Voronoi craquelure fissures
    float fissureCut = smoothstep(0.0, 0.13, crackEdge);
    return broadPeel * 0.62 + fineFlake * 0.23 + verticalGrain * 0.15 - (1.0 - fissureCut) * 0.17;
  }

  vec3 renderPeeledPaint(vec2 p, float t) {
    // Use real seconds (uTime) so meditative weathering rhythms (~25-40s) stay clearly alive within a ~2m scene stay
    float rt = uTime;

    // Gentle meditative gallery-wall pan + organic micro-sway so endless weathered strata glide slowly past
    vec2 wallPan = vec2(
      rt * 0.018 + sin(rt * 0.048) * 0.055,
      -rt * 0.011 + cos(rt * 0.040) * 0.045
    );
    vec2 wp = p + wallPan;

    float grain = paperGrain(wp * 1.35);
    float colShift = rt * 0.022;

    // Living craquelure / alligatoring paint-flake fracture web (~34s meditative flex cycle)
    vec2 crackWarp = vec2(
      fbm2(wp * 1.55 + vec2(rt * 0.022, 4.2)),
      fbm2(wp * 1.55 + vec2(-rt * 0.018, 9.5))
    ) - 0.45;
    vec3 vCrack = voronoiFast(wp * 3.05 + crackWarp * 0.58, rt * 2.8);
    float crackEdge = vCrack.x;
    float flakeId = vCrack.z;

    // Slowly sweeping oblique raking sunlight (~34s arc) so cast shadows & lifted edges breathe in 3D relief
    float lightAng = 2.35 + sin(rt * 0.185) * 0.64;
    float shadowReach = 0.029 + 0.011 * cos(rt * 0.145);
    vec2 lightOffset = vec2(cos(lightAng), sin(lightAng)) * shadowReach;

    // Sample peel height at wp AND along the sweeping raking-light vector
    float h = peeledElevation(wp, rt, crackEdge);
    float hShadow = peeledElevation(wp + lightOffset, rt, crackEdge);
    float facingLight = clamp(0.55 + (h - hShadow) * 4.2, 0.28, 1.35);

    // Evolving rust & moisture discoloration fields (~24-35s blooming crawl)
    float rustStain = fbm2(vec2(wp.x * 3.6 + crackWarp.x * 0.55, wp.y * 1.25 - rt * 0.028));
    float waterMottle = fbm2(wp * 2.35 - vec2(rt * 0.024, -rt * 0.020));

    // Organic time-lapse weathering fronts sweeping across the wall (~28-38s meditative peel-and-reveal waves)
    float peelWave = sin(wp.x * 1.08 - wp.y * 0.68 + rt * 0.21) * 0.115
                   + cos(wp.x * 0.64 + wp.y * 1.15 - rt * 0.165 + 1.4) * 0.088;
    float localErode = peelWave * (0.68 + 0.52 * waterMottle);

    float thCoat1 = 0.34 + localErode * 0.85;
    float thCoat2 = 0.50 + localErode * 0.92 + cos(rt * 0.175 + 1.1) * 0.048;
    float thCoat3 = 0.63 - localErode * 0.78 + sin(rt * 0.155 + 2.3) * 0.052;

    // 4 Weather-worn geological paint strata blending authentic patina tones with the active palette
    // Layer 0 (deepest exposed substrate): oxidized iron-oxide rust, aged timber & dark scorched mineral base
    vec3 rustBase = mix(vec3(0.17, 0.075, 0.052), vec3(0.45, 0.165, 0.075), smoothstep(0.26, 0.76, rustStain));
    vec3 substrateCol = mix(rustBase, palette(0.76 + colShift) * 0.34, 0.30);

    // Layer 1 (aged undercoat): weathered verdigris / oxidized slate-teal / mineral plaster stain
    vec3 underNatural = mix(vec3(0.19, 0.38, 0.36), vec3(0.45, 0.36, 0.24), smoothstep(0.30, 0.72, waterMottle));
    vec3 coat1Col = mix(underNatural, palette(0.56 + colShift + flakeId * 0.09) * 0.60, 0.44);

    // Layer 2 (bold weathered mid pigment coat): sun-baked vermilion / aged cobalt-ochre enamel (~33s hue wave)
    float midShift = 0.5 + 0.5 * sin(rt * 0.19 + wp.x * 0.55 - wp.y * 0.30);
    vec3 midNatural = mix(vec3(0.64, 0.20, 0.12), vec3(0.22, 0.45, 0.54), midShift);
    vec3 coat2Col = mix(midNatural, palette(0.26 + colShift + flakeId * 0.10) * 0.68, 0.46);
    // Sun-faded discoloration bloom drifting across mid coat
    coat2Col = mix(coat2Col, coat2Col * vec3(0.84, 0.78, 0.68), smoothstep(0.40, 0.78, waterMottle) * 0.48);

    // Layer 3 (flaking outer cream / parchment / pale enamel crust)
    vec3 topNatural = mix(vec3(0.75, 0.69, 0.57), vec3(0.57, 0.64, 0.62), smoothstep(0.34, 0.74, rustStain));
    vec3 coat3Col = mix(topNatural, palette(0.10 + colShift + flakeId * 0.06) * 0.78, 0.34);

    // Gently breathing fine internal alligatoring crack lines inside dried enamel coats
    float crackTight = 24.0 + 7.5 * sin(rt * 0.22 + wp.y * 0.85);
    float fineCrackle = exp(-crackEdge * crackTight);
    coat3Col = mix(coat3Col, substrateCol * 0.52, fineCrackle * 0.64);
    coat2Col = mix(coat2Col, substrateCol * 0.60, fineCrackle * 0.36);

    // Crisp peel step masks (tight anti-aliased edge for authentic torn paint flakes)
    float m1 = smoothstep(thCoat1 - 0.014, thCoat1 + 0.014, h);
    float m2 = smoothstep(thCoat2 - 0.014, thCoat2 + 0.014, h);
    float m3 = smoothstep(thCoat3 - 0.014, thCoat3 + 0.014, h);

    // Sweeping oblique cast drop-shadows from overhanging lifted paint coats onto the lower exposed layer
    float s1 = smoothstep(thCoat1 - 0.012, thCoat1 + 0.022, hShadow) * (1.0 - m1);
    float s2 = smoothstep(thCoat2 - 0.012, thCoat2 + 0.022, hShadow) * (1.0 - m2);
    float s3 = smoothstep(thCoat3 - 0.012, thCoat3 + 0.022, hShadow) * (1.0 - m3);

    // Breathing burned / scorched dark patina hugging each receding peel border
    float scorchPulse = 0.78 + 0.28 * sin(rt * 0.24 + wp.x * 0.9);
    float scorch1 = exp(-abs(h - thCoat1) * 32.0) * (0.45 + 0.55 * waterMottle) * scorchPulse;
    float scorch2 = exp(-abs(h - thCoat2) * 32.0) * (0.45 + 0.55 * rustStain) * scorchPulse;
    float scorch3 = exp(-abs(h - thCoat3) * 36.0) * (0.45 + 0.55 * waterMottle) * scorchPulse;

    // Bright chipped-paint curl highlight catching the sweeping raking sunlight along each lifted lip
    float lip1 = smoothstep(0.019, 0.0, abs(h - (thCoat1 + 0.012))) * m1 * facingLight;
    float lip2 = smoothstep(0.019, 0.0, abs(h - (thCoat2 + 0.012))) * m2 * facingLight;
    float lip3 = smoothstep(0.021, 0.0, abs(h - (thCoat3 + 0.013))) * m3 * facingLight;

    // Composite strata bottom-to-top with sweeping cast shadows, scorched rims & chipped highlights
    vec3 col = substrateCol;
    col *= (1.0 - s1 * 0.60);
    col = mix(col, coat1Col, m1);
    col = mix(col, vec3(0.05, 0.035, 0.03), clamp(scorch1 * 0.54, 0.0, 0.82));
    col += vec3(0.15, 0.13, 0.10) * lip1 * 0.58;

    col *= (1.0 - s2 * 0.64);
    col = mix(col, coat2Col, m2);
    col = mix(col, vec3(0.06, 0.035, 0.025), clamp(scorch2 * 0.58, 0.0, 0.85));
    col += vec3(0.19, 0.16, 0.12) * lip2 * 0.62;

    col *= (1.0 - s3 * 0.68);
    col = mix(col, coat3Col, m3);
    col = mix(col, vec3(0.07, 0.04, 0.03), clamp(scorch3 * 0.60, 0.0, 0.86));
    col += vec3(0.25, 0.22, 0.18) * lip3 * 0.74;

    // Slowly blooming iron-oxide rust bleed stains & aged mineral chalkiness across exposed strata
    float rustBreath = 0.72 + 0.34 * sin(rt * 0.20 + wp.y * 0.8);
    float rustBleed = smoothstep(0.58, 0.86, rustStain) * (1.0 - m3 * 0.52) * rustBreath;
    col = mix(col, vec3(0.48, 0.17, 0.06), clamp(rustBleed * 0.32, 0.0, 0.55));

    // Tactile plaster / flaky mineral tooth anchored to the gliding wall
    col *= (1.0 + grain * 0.16);
    return col * 0.86;
  }
`,
});
