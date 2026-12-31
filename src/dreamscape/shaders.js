/**
 * Gimme TV Dreamscape — Shared Layer 2 & Layer 3 Custom GLSL Shaders
 */

// CUSTOM 3D SHADERS
// ============================================================
export const PLANET_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewPos;
  void main() {
    vLocalPos = normalize(position);
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const PLANET_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewPos;

  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uKeyColor;
  uniform vec3 uRimColor;
  uniform vec3 uAccentColor;

  float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i), hash31(i + vec3(1,0,0)), f.x),
          mix(hash31(i + vec3(0,1,0)), hash31(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0,0,1)), hash31(i + vec3(1,0,1)), f.x),
          mix(hash31(i + vec3(0,1,1)), hash31(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm3(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise3(p);
      p = p * 2.05 + vec3(0.4, -0.3, 0.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    vec3 lightDir = normalize(vec3(-0.75, 0.45, 0.65));

    float swirl = fbm3(vLocalPos * 3.2 + vec3(uTime * 0.04, 0.0, -uTime * 0.03));
    float bands = sin(vLocalPos.y * 14.0 + swirl * 4.2) * 0.5 + 0.5;
    float fine = fbm3(vLocalPos * 7.0 + vec3(swirl * 2.0, uTime * 0.02, 0.0));

    vec3 colA = mix(uAccentColor * 0.45, uKeyColor, bands);
    vec3 surface = mix(colA, uRimColor * 0.9, fine * 0.48);

    float diff = smoothstep(-0.22, 0.95, dot(n, lightDir));
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.2);

    vec3 lit = surface * (0.12 + 0.95 * diff) + uRimColor * fresnel * (0.45 + 0.85 * diff);
    gl_FragColor = vec4(lit, uOpacity);
  }
`;

export const RING_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const RING_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uKeyColor;
  uniform vec3 uRimColor;

  void main() {
    vec2 centered = vUv - 0.5;
    float r = length(centered) * 2.0;
    if (r < 0.46 || r > 1.0) discard;

    float t = (r - 0.46) / 0.54;
    float fineBands = 0.5 + 0.5 * sin(t * 58.0 + sin(t * 14.0) * 1.5);
    float cassiniGap = smoothstep(0.02, 0.06, abs(t - 0.62));
    float edgeFade = smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.82, t);
    float angle = atan(centered.y, centered.x);
    float shimmer = 0.8 + 0.2 * sin(angle * 3.0 + uTime * 0.15);

    vec3 col = mix(uRimColor, uKeyColor, 0.35 + 0.65 * fineBands);
    float alpha = edgeFade * cassiniGap * (0.28 + 0.55 * fineBands) * shimmer * uOpacity * 0.78;
    gl_FragColor = vec4(col, alpha);
  }
`;

export const FRESNEL_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPulse;
  void main() {
    vUv = uv;
    vec3 pos = position;
    if (uPulse > 0.001) {
      float wave = sin(uTime * 0.95 - pos.y * 2.6) * 0.08 * uPulse;
      pos.x *= (1.0 + wave);
      pos.z *= (1.0 + wave);
    }
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const FRESNEL_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uPower;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), uPower);
    vec3 col = mix(uColorA, uColorB, clamp(fres + vUv.y * 0.35, 0.0, 1.0));
    float alpha = clamp((0.14 + 0.86 * fres) * uOpacity, 0.0, 0.95);
    gl_FragColor = vec4(col * (1.1 + fres * 0.6), alpha);
  }
`;

// Psychedelic Bioluminescent Mushroom Cap Shader (fluted gills + glowing spots + iridescent rim)
export const MUSHROOM_CAP_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;
  uniform float uTime;
  void main() {
    vUv = uv;
    vLocalPos = position;
    vec3 pos = position;
    // Gentle organic breathing pulsation along cap rim
    float rimFactor = smoothstep(0.2, 1.2, length(pos.xz));
    float breath = sin(uTime * 0.75 + atan(pos.z, pos.x) * 3.0) * 0.045 * rimFactor;
    pos.y += breath;
    pos.xz *= (1.0 + breath * 0.45);
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const MUSHROOM_CAP_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.9);

    float angle = atan(vLocalPos.z, vLocalPos.x);
    float radial = length(vLocalPos.xz);
    // Radial fluted gill striations + soft bioluminescent spots
    float gills = 0.5 + 0.5 * sin(angle * 28.0 + radial * 4.0);
    float spots = pow(max(0.0, sin(angle * 7.0 + uTime * 0.15) * sin(radial * 9.5 - uTime * 0.25)), 4.0);
    float pulse = 0.78 + 0.22 * sin(uTime * 0.85 - radial * 2.5);

    vec3 capCol = mix(uColorA, uColorB, clamp(fres * 0.85 + radial * 0.45, 0.0, 1.0));
    capCol += uColorC * (spots * 0.85 + gills * 0.24) * pulse;
    float alpha = clamp((0.20 + 0.72 * fres + gills * 0.14) * uOpacity, 0.0, 0.90);
    gl_FragColor = vec4(capCol * (0.95 + fres * 0.55), alpha);
  }
`;

export const ETHEREAL_POLY_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vViewDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const ETHEREAL_POLY_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.55);
    float farFade = smoothstep(64.0, 24.0, vViewDist);
    float nearFade = smoothstep(2.4, 11.8, vViewDist);
    float depthFade = farFade * nearFade;
    vec3 col = mix(uColorA, uColorB, 0.25 + 0.75 * fres);
    float alpha = (0.32 + 0.68 * fres) * depthFade * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

export const ETHEREAL_LINE_VERTEX_SHADER = `
  varying float vViewDist;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const ETHEREAL_LINE_FRAGMENT_SHADER = `
  precision highp float;
  varying float vViewDist;
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    float farFade = smoothstep(62.0, 22.0, vViewDist);
    float nearFade = smoothstep(3.0, 12.5, vViewDist);
    float alpha = farFade * nearFade * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

// Translucent Glassy Underwater Bubble Shader (InstancedMesh compatible)
export const BUBBLE_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  void main() {
    vec4 localPos = vec4(position, 1.0);
    vec3 localNormal = normal;
    #ifdef USE_INSTANCING
      localPos = instanceMatrix * localPos;
      localNormal = mat3(instanceMatrix) * localNormal;
    #endif
    vNormal = normalize(normalMatrix * localNormal);
    vec4 mvPos = modelViewMatrix * localPos;
    vViewPos = -mvPos.xyz;
    vViewDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const BUBBLE_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float ndv = max(dot(n, v), 0.0);
    float rim = pow(1.0 - ndv, 2.75);
    vec3 lightDir = normalize(vec3(-0.45, 0.78, 0.55));
    vec3 halfVec = normalize(lightDir + v);
    float spec = pow(max(dot(n, halfVec), 0.0), 26.0);
    float depthFade = smoothstep(32.0, 12.0, vViewDist) * smoothstep(1.2, 4.2, vViewDist);

    vec3 col = mix(uColorA, uColorB, rim * 0.75) * (0.85 + 0.65 * rim) + vec3(0.95, 0.99, 1.0) * spec * 1.15;
    float alpha = clamp((rim * 0.72 + spec * 0.85 + 0.04) * depthFade * uOpacity, 0.0, 0.92);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Translucent Veined Leaf / Blossom Petal Shader (InstancedMesh compatible)
export const LEAF_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  void main() {
    vUv = uv;
    vec4 localPos = vec4(position, 1.0);
    vec3 localNormal = normal;
    #ifdef USE_INSTANCING
      localPos = instanceMatrix * localPos;
      localNormal = mat3(instanceMatrix) * localNormal;
    #endif
    vNormal = normalize(normalMatrix * localNormal);
    vec4 mvPos = modelViewMatrix * localPos;
    vViewPos = -mvPos.xyz;
    vViewDist = -mvPos.z;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const LEAF_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying float vViewDist;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.6);
    // Delicate central midrib & feathery side veins
    float midrib = exp(-abs(vUv.x - 0.5) * 28.0);
    float veins = pow(0.5 + 0.5 * sin((vUv.y * 16.0 - abs(vUv.x - 0.5) * 14.0)), 4.0) * 0.4;
    float edgeSoft = sin(vUv.x * 3.14159265) * sin(vUv.y * 3.14159265);
    float depthFade = smoothstep(30.0, 10.0, vViewDist) * smoothstep(1.5, 4.5, vViewDist);

    vec3 col = mix(uColorA, uColorB, vUv.y * 0.7 + fres * 0.3) * (0.85 + midrib * 0.65 + veins);
    float alpha = clamp((0.26 + 0.44 * fres + midrib * 0.35) * smoothstep(0.0, 0.22, edgeSoft) * depthFade * uOpacity, 0.0, 0.85);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Swaying Underwater Light Curtain / Willow Veil / Rising Fire Wisp Ribbon Shader
export const FLOW_RIBBON_VERTEX_SHADER = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uPhase;
  uniform float uSwayAmp;
  uniform float uSpeed;
  uniform float uAnchorTop;
  void main() {
    vUv = uv;
    vec3 pos = position;
    // If anchored at top (willow veil), top stays still while lower tips sway gracefully
    float mobility = uAnchorTop > 0.5 ? (1.0 - uv.y) : (0.3 + uv.y * 0.9);
    float sway = sin(pos.y * 0.45 + uTime * uSpeed + uPhase) * uSwayAmp
      + cos(pos.y * 0.9 - uTime * uSpeed * 0.65 + uPhase * 1.7) * (uSwayAmp * 0.4);
    pos.x += sway * mobility;
    pos.z += cos(pos.y * 0.5 + uTime * uSpeed * 0.8 + uPhase) * (uSwayAmp * 0.55) * mobility;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const FLOW_RIBBON_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uPhase;
  uniform float uVeinsFreq;
  void main() {
    float edgeX = sin(vUv.x * 3.14159265);
    float edgeY = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
    float veins = 0.52 + 0.48 * sin(vUv.x * uVeinsFreq + vUv.y * 9.0 - uTime * 0.16 + uPhase);
    vec3 col = mix(uColorA, uColorB, vUv.y);
    float alpha = pow(edgeX, 1.65) * edgeY * veins * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Faceted Translucent Ice Crystal / Icicle Refraction Shader
export const ICE_CRYSTAL_VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const ICE_CRYSTAL_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 2.2);
    vec3 lightDir = normalize(vec3(sin(uTime * 0.18) * 0.7, 0.65, 0.6));
    float spec = pow(max(dot(n, normalize(lightDir + v)), 0.0), 22.0);
    float shimmer = 0.75 + 0.25 * sin(vUv.y * 14.0 - uTime * 0.45);

    vec3 col = mix(uColorA, uColorB, fres * 0.7 + vUv.y * 0.3) * (0.75 + 0.55 * fres)
      + vec3(0.92, 0.98, 1.0) * spec * 1.1;
    float alpha = clamp((0.18 + 0.65 * fres + spec * 0.6) * shimmer * uOpacity, 0.0, 0.88);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Layer 3 World 21: Handcrafted Translucent Yi Peng / Kongming Paper Sky Lantern Shader
export const SKY_LANTERN_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const SKY_LANTERN_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  uniform sampler2D uPaperTex;
  uniform float uTime;
  uniform float uPhase;
  uniform vec3 uColorHot;
  uniform vec3 uColorMid;
  uniform vec3 uColorTop;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float ndotv = abs(dot(n, v));
    float fres = pow(1.0 - ndotv, 1.75);

    // Sample mulberry rice-paper fiber & bamboo seam texture (R=paper translucency/fibers, G=bamboo ribs/ink motif)
    vec4 paper = texture2D(uPaperTex, vUv);
    float fiberLight = paper.r;
    float seamMask = paper.g; // 1.0 on open rice paper, lower on dark vertical bamboo ribs & faint ink motif

    // Live warm candle-flame breathing inside the bottom opening (vUv.y = 0 bottom mouth -> 1 dome top)
    float flicker = 0.90 + 0.06 * sin(uTime * 3.1 + uPhase * 7.3)
                  + 0.04 * cos(uTime * 5.3 + uPhase * 13.1);

    // Internal upward thermal light falloff from glowing fuel cell to rich warm amber/vermilion upper crown
    float hotCore = pow(smoothstep(0.72, 0.02, vUv.y), 1.55) * flicker;
    float midGlow = smoothstep(0.98, 0.14, vUv.y);
    float innerWall = gl_FrontFacing ? 1.0 : 1.18; // Warm glowing interior visible through the open mouth!

    vec3 shellCol = mix(uColorTop, uColorMid, midGlow);
    shellCol = mix(shellCol, uColorHot, clamp(hotCore * 0.86, 0.0, 1.0));
    // Mulberry paper pulp texture & delicate vertical bamboo ribs
    shellCol *= (0.76 + 0.32 * fiberLight) * mix(0.46, 1.0, seamMask) * innerWall;
    // Soft warm backlit edge halo along curved lantern walls
    shellCol += uColorHot * (hotCore * 0.36 + fres * 0.18 * midGlow);

    // Graceful rice-paper translucency (~0.74-0.84) so stars, clouds & backdrops softly shimmer through
    float paperAlpha = mix(0.68, 0.86, clamp(hotCore * 0.5 + (1.0 - seamMask) * 0.45 + fres * 0.35, 0.0, 1.0));
    float alpha = clamp(paperAlpha * uOpacity, 0.0, 0.90);
    gl_FragColor = vec4(shellCol, alpha);
  }
`;

// Translucent Wireframe Cartographic Earth Shader (shared by Layer 3 Hero Terra & Layer 2 Giant Blueprint Globe)
export const WIREFRAME_EARTH_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const WIREFRAME_EARTH_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  uniform sampler2D uEarthTex;
  uniform float uTime;
  uniform vec3 uColorLine;
  uniform vec3 uColorFill;
  uniform vec3 uColorRim;
  uniform float uBackFade;
  uniform float uOpacity;
  void main() {
    if (uOpacity < 0.004) discard;
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float ndotv = abs(dot(n, v));
    float fres = pow(1.0 - ndotv, 2.2);

    // Channel encoding: R = crisp continent coastlines, G = country borders & lat/lon grid, B = translucent landmass fill
    vec4 m = texture2D(uEarthTex, vUv);
    float coast = m.r;
    float bordersGrid = m.g;
    float landFill = m.b;

    // Front hemisphere glows crisply; back hemisphere shows through as a ghosted holographic wireframe!
    float faceVis = gl_FrontFacing ? 1.0 : uBackFade;
    float scanShimmer = 0.90 + 0.10 * sin(vUv.y * 18.0 - uTime * 0.45 + vUv.x * 6.28318);

    vec3 col = uColorFill * (landFill * 0.48 + fres * 0.24);
    col += uColorLine * (coast * 1.15 + bordersGrid * 0.62) * scanShimmer;
    col += uColorRim * (fres * 0.72 + coast * 0.25);

    float rawAlpha = clamp(
      coast * 0.92 + bordersGrid * 0.46 + landFill * 0.16 + fres * 0.34,
      0.0,
      0.94
    );
    float alpha = rawAlpha * faceVis * uOpacity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Solar Eclipse & Diamond Corona Disc Shader
export const ECLIPSE_CORONA_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const ECLIPSE_CORONA_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec3 uColorCore;
  uniform vec3 uColorHalo;
  uniform float uOpacity;
  void main() {
    vec2 uv = (vUv - 0.5) * 2.0;
    float r = length(uv);
    float ang = atan(uv.y, uv.x);

    // Inner lunar edge radius ~ 0.305
    float limb = 0.305;
    float outside = smoothstep(limb - 0.02, limb + 0.015, r);

    // Sweeping equatorial & polar corona plasma streamers
    float stream1 = 0.55 + 0.45 * sin(ang * 2.0 + uTime * 0.09);
    float stream2 = 0.50 + 0.50 * sin(ang * 5.0 - uTime * 0.14 + r * 3.8);
    float fineRays = 0.65 + 0.35 * sin(ang * 13.0 + uTime * 0.22 - r * 5.2);
    float coronaDecay = exp(-(r - limb) * (3.6 - 1.35 * stream1));
    float innerRing = exp(-abs(r - limb) * 34.0);

    // Slowly orbiting Diamond Ring specular flare right on the lunar limb
    float diamondAngle = uTime * 0.16 + 0.85;
    vec2 diamondPos = vec2(cos(diamondAngle), sin(diamondAngle)) * (limb + 0.008);
    float dDist = length(uv - diamondPos);
    float diamondPulse = 0.75 + 0.25 * sin(uTime * 0.65);
    float diamondCore = exp(-dDist * 22.0) * diamondPulse;
    float diamondStar = exp(-dDist * 7.5) * (0.45 + 0.55 * pow(abs(cos((atan(uv.y - diamondPos.y, uv.x - diamondPos.x) - diamondAngle) * 2.0)), 6.0)) * diamondPulse;

    float edgeFade = smoothstep(1.0, 0.65, r);
    float coronaMask = coronaDecay * (0.42 + 0.58 * stream2 * fineRays) * outside * edgeFade;

    vec3 col = mix(uColorHalo, uColorCore, clamp(innerRing * 0.8 + coronaDecay * 0.55, 0.0, 1.0));
    col = col * (coronaMask * 0.95 + innerRing * 0.95)
      + mix(uColorCore, vec3(1.0, 0.98, 0.92), 0.7) * (diamondCore * 1.4 + diamondStar * 0.55);

    float alpha = clamp((coronaMask * 0.82 + innerRing * 0.85 + diamondCore * 1.1 + diamondStar * 0.4) * edgeFade * uOpacity, 0.0, 0.95);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Undulating Bioluminescent Manta Ray Shader
export const MANTA_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform float uTime;
  uniform float uPhase;
  void main() {
    vUv = uv;
    vec3 pos = position;
    // Traveling undulating wingbeat from nose (+z) to trailing edge (-z) and outward along wingspan (|x|)
    float span = abs(pos.x);
    float wingFactor = smoothstep(0.18, 2.75, span);
    float wavePhase = uTime * 1.35 + uPhase - span * 0.72 + pos.z * 0.45;
    float flap = sin(wavePhase) * 0.52 * wingFactor * wingFactor;
    pos.y += flap;

    // Gentle whip-tail trailing sine wave behind the body (z < -0.75)
    float tailFactor = smoothstep(-0.65, -2.55, pos.z);
    pos.y += sin(uTime * 1.55 + uPhase + pos.z * 1.65) * 0.24 * tailFactor;
    pos.x += cos(uTime * 1.05 + uPhase + pos.z * 1.25) * 0.16 * tailFactor;

    vLocalPos = pos;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const MANTA_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform float uTime;
  uniform vec3 uColorBody;
  uniform vec3 uColorGlow;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.85);

    // Subtle bioluminescent wing markings & spine pulse
    float spine = exp(-abs(vLocalPos.x) * 3.8) * smoothstep(-2.4, 0.85, vLocalPos.z);
    float wingEdge = smoothstep(1.15, 2.55, abs(vLocalPos.x));
    float spotWave = pow(max(0.0, sin(vLocalPos.x * 5.8) * cos(vLocalPos.z * 5.2 + uTime * 0.35)), 4.0)
      * smoothstep(0.25, 1.45, abs(vLocalPos.x)) * smoothstep(-1.1, 0.5, vLocalPos.z);
    float pulse = 0.78 + 0.22 * sin(uTime * 0.85 - abs(vLocalPos.x) * 1.1);

    vec3 col = mix(uColorBody, uColorGlow, clamp(fres * 0.65 + wingEdge * 0.4 + spine * 0.45, 0.0, 1.0));
    col += uColorGlow * (spotWave * 0.85 + spine * 0.38) * pulse;
    float alpha = clamp((0.22 + 0.56 * fres + 0.24 * wingEdge + 0.22 * spine + spotWave * 0.3) * uOpacity, 0.0, 0.84);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Layer 3 World 20: Twilight Ink-Wash Soaring Raptors (sculpted thermal wingbeat, wingtip aero-flex & sunlit translucent rims)
export const RAPTOR_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform float uTime;
  uniform float uPhase;
  uniform float uBeat;
  uniform float uBeatVel;
  uniform float uBank;
  void main() {
    vUv = uv;
    vec3 pos = position;
    float ax = abs(pos.x);
    // Smooth shoulder hinge to flexible outer primary wingtips
    float wingT = smoothstep(0.24, 2.55, ax);
    float outerT = smoothstep(1.35, 2.55, ax);

    // Occasional deep majestic wingbeat with natural outer-feather trailing lag (near-zero during serene thermal glide)
    float innerStroke = uBeat * 0.58 * pow(wingT, 1.35);
    float tipLag = -uBeatVel * 0.24 * pow(outerT, 1.55);
    // Subtle thermal updraft micro-flutter right on the splayed primary wingtip "fingers"
    float tipFlutter = sin(uTime * 2.1 + uPhase + ax * 2.4 + pos.y * 1.8) * 0.036 * outerT;
    // Slight wingtip inward curl during downstroke so silhouette stays organically aerodynamic
    pos.z += innerStroke + tipLag + tipFlutter;
    pos.x -= sign(pos.x) * abs(uBeat) * 0.14 * outerT;

    // Gentle fanned-tail rudder tilt steering subtly into thermal banks
    float tailT = smoothstep(-0.28, -1.25, pos.y);
    pos.z += uBank * pos.x * 0.22 * tailT;
    pos.z += sin(uTime * 0.95 + uPhase) * 0.032 * tailT;

    vLocalPos = pos;
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const RAPTOR_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform sampler2D uTex;
  uniform vec3 uColorCore;
  uniform vec3 uColorMid;
  uniform vec3 uColorRim;
  uniform float uOpacity;
  void main() {
    vec4 tex = texture2D(uTex, vUv);
    if (tex.a < 0.03) discard;

    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.9);

    // R = dense ink-wash plumage core, G = fine feather barb/barring texture, B = sunlit translucent rim & wingtip fingers
    float inkDensity = tex.r;
    float featherGrain = tex.g;
    float sunlitRim = tex.b;

    // Twilight ink-wash shading: deep smoky umber/slate body bleeding into warm sunlit translucent feathers
    vec3 col = mix(uColorMid, uColorCore, smoothstep(0.18, 0.88, inkDensity));
    // Subtle feather shaft & underwing barring detail
    col *= (0.86 + 0.24 * featherGrain);
    // Warm twilight backlight transmitting right through splayed primary tips, trailing edges & fanned tail
    float rimAmt = clamp(sunlitRim * 0.88 + fres * 0.42 * (1.0 - inkDensity * 0.45), 0.0, 1.0);
    col = mix(col, uColorRim, rimAmt * 0.82);
    col += uColorRim * (sunlitRim * sunlitRim * 0.26 + fres * 0.14);

    // Translucent ink-wash density: denser smoky torso (~0.84) thinning softly to glowing translucent tips (~0.56)
    float featherAlpha = mix(0.56, 0.86, inkDensity);
    float alpha = clamp(tex.a * featherAlpha * uOpacity, 0.0, 0.90);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Living Star-Map Constellation Line Shader (continuous shimmering gossamer starlight edges that never blink out)
export const CONSTELLATION_LINE_VERTEX_SHADER = `
  attribute float aProgress;
  attribute float aSeed;
  varying float vProgress;
  varying float vSeed;
  void main() {
    vProgress = aProgress;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const CONSTELLATION_LINE_FRAGMENT_SHADER = `
  precision highp float;
  varying float vProgress;
  varying float vSeed;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    float wave = 0.68 + 0.32 * sin(vProgress * 6.28318 - uTime * 0.52 + vSeed * 19.0);
    float breathe = 0.64 + 0.28 * sin(uTime * 0.24 + vSeed * 11.3);
    vec3 col = mix(uColorA, uColorB, vProgress * 0.55 + 0.22 * wave);
    float alpha = clamp(wave * breathe * uOpacity, 0.0, 0.56);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Real-Sky Constellation Star Shader (per-star apparent magnitude, true spectral tints & crisp 4-point diffraction flares)
export const CONSTELLATION_STAR_VERTEX_SHADER = `
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aPhase;
  attribute float aFlare;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vFlare;
  varying float vTwinkle;
  void main() {
    vColor = aColor;
    vFlare = aFlare;
    float tw = 0.88 + 0.12 * sin(uTime * 1.45 + aPhase) * cos(uTime * 0.72 + aPhase * 1.7);
    vTwinkle = tw;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp(aSize * tw * uPixelRatio * (340.0 / max(-mvPosition.z, 1.0)), 7.0, 96.0);
  }
`;

export const CONSTELLATION_STAR_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vColor;
  varying float vFlare;
  varying float vTwinkle;
  uniform float uOpacity;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    float edgeMask = smoothstep(0.5, 0.32, d);
    if (edgeMask <= 0.001) discard;

    // Luminous pinpoint core + soft atmospheric bloom halo
    float core = exp(-d * d * 155.0);
    float halo = exp(-d * d * 22.0) * 0.78;
    // Delicate 4-point celestial diffraction rays on brighter 1st-magnitude anchor stars
    float spikeH = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 6.4);
    float spikeV = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 6.4);
    float flare = (spikeH + spikeV) * vFlare * 0.62;

    float intensity = (core * 1.15 + halo + flare) * edgeMask;
    vec3 col = mix(vColor, vec3(1.0, 0.99, 0.97), clamp(core * 0.88 + flare * 0.35, 0.0, 1.0));
    float alpha = clamp(intensity * vTwinkle * uOpacity, 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Layer 2 Atmosphere: Soft Drifting Mist & Cloud Wisps Shader
export const MIST_WISP_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const MIST_WISP_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uSeed;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }
  void main() {
    vec2 c = (vUv - 0.5) * 2.0;
    float r = length(c * vec2(0.95, 1.25));
    float radial = smoothstep(1.0, 0.12, r);
    vec2 q = vUv * vec2(3.2, 2.2) + vec2(uTime * 0.045 + uSeed * 7.3, uSeed * 3.1);
    float n1 = vnoise(q);
    float n2 = vnoise(q * 2.1 - vec2(uTime * 0.03, n1 * 0.8));
    float wisp = smoothstep(0.24, 0.86, n1 * 0.62 + n2 * 0.48) * radial * radial;
    vec3 col = mix(uColorA, uColorB, vUv.y * 0.65 + n2 * 0.35);
    float alpha = clamp(wisp * uOpacity, 0.0, 0.52);
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Layer 2 Atmosphere: Instanced Faint Mathematical Glyph Stardust Shader
export const GLYPH_DUST_VERTEX_SHADER = `
  attribute vec2 aCellOffset;
  attribute float aSeed;
  varying vec2 vAtlasUv;
  varying float vSeed;
  void main() {
    vAtlasUv = uv * vec2(0.25, 0.5) + aCellOffset;
    vSeed = aSeed;
    gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  }
`;

export const GLYPH_DUST_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vAtlasUv;
  varying float vSeed;
  uniform sampler2D uAtlas;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec4 tex = texture2D(uAtlas, vAtlasUv);
    float twinkle = 0.52 + 0.48 * sin(uTime * 0.55 + vSeed * 29.0);
    vec3 col = mix(uColorA, uColorB, fract(vSeed * 7.13));
    float alpha = tex.a * twinkle * uOpacity;
    if (alpha < 0.008) discard;
    gl_FragColor = vec4(col * tex.rgb, alpha);
  }
`;

// Layer 2 Atmosphere: Subtle Palette-Harmonic Charcuterie Glyph Cascade Shader
// Fixed-grid vertical luminous rain with Wild Mix + Themed Streams (4 families × 16 symbols = 64 glyphs),
// precision-safe bijective per-wave permutation (zero TV/mobile GPU hash collapse), and Classic Matrix Shimmer.
export const GLYPH_CASCADE_VERTEX_SHADER = `
  attribute vec4 aStreamInfo; // x: baseX, y: baseZ, z: fallSpeed (rows/sec), w: streamPhase (0..1)
  attribute vec4 aSlotInfo;   // x: rowIdx (0..19), y: trailLen, z: localGlyphIdx (0..63 or 0..15), w: depthTier (0=far, 1=mid)
  attribute vec4 aGlyphMeta;  // x: familyBase (0/16/32/48), y: familyRange (64 or 16), z: cellSeed (0..1), w: shimmerRate (0..1)
  attribute vec2 aStyle;      // x: quadSize, y: colorSeed (0..1)

  uniform float uTime;
  uniform float uStageScaleX;

  varying vec2 vAtlasUv;
  varying float vEnergy;
  varying float vHeadGlint;
  varying float vShimmerBoost;
  varying float vColorMix;
  varying float vDepthDim;
  varying float vCenterFade;
  varying float vTwinkle;

  void main() {
    float streamX = aStreamInfo.x;
    float streamZ = aStreamInfo.y;
    float fallSpeed = aStreamInfo.z;
    float streamPhase = aStreamInfo.w;

    float rowIdx = aSlotInfo.x;
    float trailLen = aSlotInfo.y;
    float localGlyphIdx = aSlotInfo.z;
    float depthTier = aSlotInfo.w;

    float familyBase = aGlyphMeta.x;
    float familyRange = aGlyphMeta.y;
    float cellSeed = aGlyphMeta.z;
    float shimmerRate = aGlyphMeta.w;

    // Staggered quiet breathing gaps between cascades (totalCycle 29..41 rows for 20 visible rows)
    float totalCycle = 29.0 + fract(streamPhase * 13.37) * 12.0;
    float waveRaw = uTime * fallSpeed + streamPhase * totalCycle;
    float headPos = mod(waveRaw, totalCycle);
    // Wrap cycle index cleanly so GPU floats never lose precision over 24/7 uptime
    float cycleMod = mod(floor(waveRaw / totalCycle), 64.0);

    float dist = headPos - rowIdx;
    if (dist < 0.0) {
      dist += totalCycle;
    }

    float inTrail = step(0.0, dist) * step(dist, trailLen);
    float leadIn = smoothstep(0.0, 0.38, dist);
    float tailFrac = clamp(1.0 - dist / max(trailLen, 1.0), 0.0, 1.0);
    float tailCurve = pow(tailFrac, 2.15);
    float headGlint = smoothstep(0.0, 0.24, dist) * (1.0 - smoothstep(0.30, 1.45, dist));
    float energy = inTrail * leadIn * (tailCurve * 0.78 + headGlint * 0.60);

    // 1. Precision-safe bijective per-wave symbol scramble (odd multipliers 1,3,5,7 are coprime to 16 & 64,
    //    mathematically guaranteeing every row in a column stays distinct on every single wave!)
    float waveMult = 1.0 + 2.0 * mod(cycleMod, 4.0);
    float waveShift = cycleMod * 11.0;
    float baseWaveGlyph = mod(localGlyphIdx * waveMult + waveShift, familyRange);

    // 2. Classic Matrix Shimmer:
    //    - Active leading drop rapidly flips through 3-5 symbols as it ignites the cell
    //    - ~48% of trailing cells delicately transmute symbols mid-trail with a soft luminous sparkle
    float leadActive = step(0.0, dist) * step(dist, 1.15);
    float leadSpeed = 5.2 + shimmerRate * 3.8;
    float leadStep = floor(mod(uTime * leadSpeed + cellSeed * 19.0, 64.0));
    float leadOffset = leadActive * leadStep * 3.0;

    float canTailMorph = step(0.52, cellSeed);
    float tailRate = 0.42 + shimmerRate * 0.68;
    float tailClock = mod(uTime * tailRate + cellSeed * 37.0, 64.0);
    float tailStep = floor(tailClock);
    float tailFracTick = fract(tailClock);
    // Subtle luminous pulse right as a trailing glyph flips to a new symbol
    float tailFlash = canTailMorph * (1.0 - smoothstep(0.0, 0.26, tailFracTick)) * (1.0 - leadActive);
    float tailOffset = canTailMorph * tailStep * 5.0;

    float localFinal = mod(floor(baseWaveGlyph + leadOffset + tailOffset + 0.5), familyRange);
    float glyphIdx = mod(familyBase + localFinal, 64.0);
    float atlasCol = mod(glyphIdx, 8.0);
    float atlasRow = floor(glyphIdx / 8.0);
    // Slight 4% inset avoids any mip/linear bleed across 8x8 atlas borders
    vec2 cellLocal = mix(vec2(0.04), vec2(0.96), uv);
    vAtlasUv = (cellLocal + vec2(atlasCol, 7.0 - atlasRow)) * 0.125;

    // Gentle vertical grid spacing matched to perspective depth plane (full top-to-bottom 16:9 framing)
    float rowNorm = rowIdx / 19.0; // 0 top .. 1 bottom (20 rows per column)
    float rowSpanY = mix(13.4, 10.5, depthTier);
    float rowY = mix(rowSpanY, -rowSpanY, rowNorm);
    float edgeFade = smoothstep(0.0, 0.12, rowNorm) * smoothstep(1.0, 0.88, rowNorm);

    // Ultra-calm horizontal atmospheric sway (keeps text effortless to watch)
    float swayX = sin(uTime * 0.19 + streamPhase * 6.2831 + rowIdx * 0.22) * (0.09 + 0.05 * depthTier);
    float worldX = streamX * uStageScaleX + swayX;

    // Gentle center-stage courtesy so Layer 3 hero subjects remain crisp and calm
    float distFromCenter = length(vec2((worldX + 0.8) / max(10.5 * uStageScaleX, 4.0), rowY / 8.5));
    vCenterFade = mix(0.56, 1.0, smoothstep(0.18, 0.95, distFromCenter));

    vEnergy = energy * edgeFade;
    vHeadGlint = headGlint;
    vShimmerBoost = clamp(tailFlash * 0.65 + leadActive * 0.35, 0.0, 1.0);
    vColorMix = fract(aStyle.y + rowNorm * 0.22 + sin(uTime * 0.08 + streamPhase * 6.28) * 0.12);
    vDepthDim = mix(0.56, 1.0, depthTier);
    vTwinkle = 0.84 + 0.16 * sin(uTime * (0.9 + cellSeed * 0.8) + cellSeed * 41.0);

    // Collapse fully dark cells to zero area so GPU skips fragment work cleanly
    float quadScale = vEnergy > 0.004 ? aStyle.x * (0.94 + 0.13 * headGlint + 0.04 * tailFlash) : 0.0;
    vec3 worldPos = vec3(worldX + position.x * quadScale, rowY + position.y * quadScale, streamZ);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(worldPos, 1.0);
  }
`;

export const GLYPH_CASCADE_FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D uAtlas;
  uniform vec3 uColorKey;
  uniform vec3 uColorRim;
  uniform vec3 uColorAccent;
  uniform float uOpacity;

  varying vec2 vAtlasUv;
  varying float vEnergy;
  varying float vHeadGlint;
  varying float vShimmerBoost;
  varying float vColorMix;
  varying float vDepthDim;
  varying float vCenterFade;
  varying float vTwinkle;

  void main() {
    if (vEnergy < 0.004) discard;
    vec4 tex = texture2D(uAtlas, vAtlasUv);
    if (tex.a < 0.01) discard;

    // Active-palette harmony: silky rim/accent tail rising to a soft pearlescent key highlight at the lead drop
    vec3 tailCol = mix(uColorRim, uColorAccent, clamp(vColorMix, 0.0, 1.0));
    tailCol = mix(tailCol, uColorKey, 0.18);
    vec3 headCol = mix(uColorKey, vec3(0.96, 0.98, 1.0), 0.48);
    float highlightMix = clamp(vHeadGlint * 0.90 + vShimmerBoost * 0.34, 0.0, 1.0);
    vec3 col = mix(tailCol, headCol, highlightMix);

    float alpha = tex.a * vEnergy * vDepthDim * vCenterFade * vTwinkle * (1.0 + vShimmerBoost * 0.26) * uOpacity;
    if (alpha < 0.005) discard;
    gl_FragColor = vec4(col * (0.92 + 0.30 * vHeadGlint + 0.18 * vShimmerBoost), alpha);
  }
`;

// Layer 3 Subject: Instanced Shimmering Glass Fish Shader (silky sinusoidal swimming undulation)
export const GLASS_FISH_VERTEX_SHADER = `
  attribute float aSeed;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying float vSeed;
  uniform float uTime;
  void main() {
    vSeed = aSeed;
    vec3 pos = position;
    // Nose at +z, tail at -z: amplitude increases cleanly toward tail fin
    float tailFactor = smoothstep(0.35, -0.95, pos.z);
    float swish = sin(uTime * 3.4 + aSeed * 19.0 + pos.z * 3.8) * 0.19 * tailFactor;
    pos.x += swish;
    vLocalPos = pos;

    mat4 mvMat = modelViewMatrix * instanceMatrix;
    vec4 mvPos = mvMat * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormal = normalize(mat3(mvMat) * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

export const GLASS_FISH_FRAGMENT_SHADER = `
  precision highp float;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying float vSeed;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vViewPos);
    float fres = pow(1.0 - abs(dot(n, v)), 1.9);
    float irid = 0.5 + 0.5 * sin(vLocalPos.z * 5.0 + vSeed * 14.0 - uTime * 0.9);
    float dorsalGlow = smoothstep(-0.1, 0.25, vLocalPos.y) * 0.35;
    vec3 col = mix(uColorA, uColorB, fres * 0.65 + irid * 0.35) * (0.72 + 0.65 * fres)
      + vec3(0.88, 0.96, 1.0) * (fres * fres * 0.6 + dorsalGlow);
    float alpha = clamp((0.20 + 0.62 * fres + dorsalGlow * 0.4) * uOpacity, 0.0, 0.84);
    gl_FragColor = vec4(col, alpha);
  }
`;

// Layer 2: Top-Down Pond Water Droplets & Ripples Shader (serene concentric pond rings + glistening drop splashes)
export const POND_RIPPLE_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

export const POND_RIPPLE_FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  void main() {
    if (uOpacity < 0.005) discard;
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 p = (vUv - 0.5) * 2.0 * aspect;

    // Sum wave height, 2D analytical surface slope (for specular pond sheen), and splash sparkles across 6 calm async drops
    float heightSum = 0.0;
    vec2 gradSum = vec2(0.0);
    float ringGlowSum = 0.0;
    float splashSum = 0.0;

    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      // Prime-offset serene pond drop periods (7.6s..11.4s) with a quiet breathing pause after each ripple fades
      float period = 7.6 + mod(fi * 1.53, 3.8);
      float phase = fi * 2.71 + 0.9;
      float cycleTime = uTime + phase;
      float epoch = floor(cycleTime / period);
      float cycleFrac = fract(cycleTime / period);
      if (cycleFrac >= 0.80) continue;
      float age = cycleFrac / 0.80;

      // Stratified non-clumping 3x2 pond zones + fresh per-epoch random offset
      float colIdx = mod(fi, 3.0);
      float rowIdx = floor(fi / 3.0);
      float hX = hash12(vec2(epoch + fi * 13.7, fi * 3.1 + 1.9));
      float hY = hash12(vec2(fi * 7.3 + 4.2, epoch + fi * 19.1));
      float baseX = ((colIdx + 0.18 + hX * 0.64) / 3.0 - 0.5) * 2.0 * aspect.x * 0.88;
      float baseY = ((rowIdx + 0.16 + hY * 0.68) / 2.0 - 0.5) * 2.0 * 0.86;
      vec2 dropPos = vec2(baseX, baseY);

      vec2 dVec = p - dropPos;
      float dist = length(dVec);
      vec2 dir = dist > 0.0005 ? (dVec / dist) : vec2(0.0, 1.0);

      // Smooth expanding concentric pond wave packet (3–4 soft fading rings radiating calmly outward)
      float maxRadius = 0.68 + 0.28 * hash12(vec2(epoch + 9.1, fi * 5.7));
      float waveFront = pow(age, 0.86) * maxRadius;
      float bandWidth = 0.11 + age * 0.14;
      float behindFront = dist - waveFront;
      float packetEnv = exp(-(behindFront * behindFront) / (bandWidth * bandWidth))
                      * smoothstep(0.0, 0.035, age)
                      * pow(1.0 - age, 1.45)
                      * smoothstep(0.004, 0.045, dist);

      float waveFreq = 34.0 - age * 8.0;
      float phaseArg = behindFront * waveFreq;
      float waveVal = cos(phaseArg) * packetEnv;
      float waveSlope = -sin(phaseArg) * packetEnv;

      heightSum += waveVal;
      gradSum += dir * waveSlope;
      ringGlowSum += smoothstep(0.18, 0.95, waveVal) * packetEnv;

      // Mixed variety: half of drops (even indices) also show a delicate glistening top-down splash bead & micro-crown
      if (mod(fi, 2.0) < 0.5) {
        float splashEnv = smoothstep(0.0, 0.025, age) * (1.0 - smoothstep(0.06, 0.24, age));
        if (splashEnv > 0.001) {
          // Central rebounding liquid droplet bead
          float centerBead = exp(-(dist * dist) / (0.00045 + age * 0.0014)) * splashEnv;
          // 6 tiny glistening micro-droplet crown pearls radiating gently from impact point
          float ang = atan(dVec.y, dVec.x) + hX * 6.28318;
          float crownR = 0.020 + age * 0.34;
          float crownRing = exp(-pow((dist - crownR) / 0.011, 2.0));
          float crownBeads = pow(max(0.0, cos(ang * 3.0)), 6.0) * crownRing * splashEnv * 0.85;
          splashSum += centerBead * 1.15 + crownBeads;
        }
      }
    }

    // Subtle oblique skylight reflection off curved pond water ripples (true translucent water-surface feel)
    vec3 normal = normalize(vec3(-gradSum.x * 1.65, -gradSum.y * 1.65, 1.0));
    vec3 lightDirA = normalize(vec3(-0.45, 0.62, 0.72));
    vec3 lightDirB = normalize(vec3(0.55, -0.38, 0.74));

    float specA = pow(max(dot(normal, lightDirA), 0.0), 14.0);
    float specB = pow(max(dot(normal, lightDirB), 0.0), 10.0);
    float slopeMag = clamp(length(gradSum), 0.0, 1.4);

    // Subtle dark trough shadow + shimmering palette-tinted crest highlights + crisp splash pearls
    vec3 waterTint = mix(uColorA, vec3(0.76, 0.92, 1.0), 0.42);
    vec3 highlightTint = mix(vec3(0.95, 0.98, 1.0), uColorB, 0.30);

    float troughShadow = clamp(-heightSum * 0.42, 0.0, 0.24);
    float crestLight = clamp(ringGlowSum * 0.48 + (specA * 0.72 + specB * 0.34) * smoothstep(0.03, 0.42, slopeMag), 0.0, 1.0);

    vec3 col = mix(waterTint * 0.68, highlightTint, clamp(crestLight * 0.85 + splashSum * 0.65, 0.0, 1.0));
    col += vec3(1.0, 0.99, 0.96) * splashSum * 0.55;
    // Slight dark tint in deep troughs for authentic top-down pond refraction depth
    col = mix(col, vec3(0.03, 0.08, 0.14), troughShadow * (1.0 - clamp(crestLight + splashSum, 0.0, 1.0)));

    float alpha = clamp((crestLight * 0.52 + troughShadow * 0.42 + splashSum * 0.72) * uOpacity, 0.0, 0.82);
    gl_FragColor = vec4(col, alpha);
  }
`;
