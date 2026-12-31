import * as THREE from 'three';

export default {
  key: "constellationThreads",
  threshold: 0.012,
  rootProp: "constellationThreadsGroup",

  init() {
    this.constellationThreadsGroup = new THREE.Group();
    const nodeCount = 58;
    const maxLinks = 260;

    const nodes = [];
    const nodePos = new Float32Array(nodeCount * 3);
    const nodeDeg = new Float32Array(nodeCount);
    const nodePhase = new Float32Array(nodeCount);

    for (let i = 0; i < nodeCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.24 + Math.random() * 0.38;
      const x = (Math.random() - 0.5) * 34.0;
      const y = (Math.random() - 0.5) * 19.5;
      const z = -14.2 + Math.random() * 4.2;
      nodes.push({
        x, y, z,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        phase: Math.random() * Math.PI * 2,
      });
      nodePos[i * 3] = x;
      nodePos[i * 3 + 1] = y;
      nodePos[i * 3 + 2] = z;
      nodeDeg[i] = 0;
      nodePhase[i] = nodes[i].phase;
    }

    // Dynamic gossamer thread line segments (zero-GC pre-allocated buffers)
    const linePos = new Float32Array(maxLinks * 2 * 3);
    const lineCol = new Float32Array(maxLinks * 2 * 3);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
    lineGeo.setAttribute('color', new THREE.BufferAttribute(lineCol, 3));
    lineGeo.setDrawRange(0, 0);

    this.ctLineMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.ctLines = new THREE.LineSegments(lineGeo, this.ctLineMat);
    this.ctLines.frustumCulled = false;
    this.constellationThreadsGroup.add(this.ctLines);

    // Pinpoint 4-ray diffraction star nodes
    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePos, 3));
    nodeGeo.setAttribute('aDegree', new THREE.BufferAttribute(nodeDeg, 1));
    nodeGeo.setAttribute('aPhase', new THREE.BufferAttribute(nodePhase, 1));

    this.ctNodeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uColorKey: { value: new THREE.Color('#fde68a') },
        uColorRim: { value: new THREE.Color('#7dd3fc') },
      },
      vertexShader: `
        attribute float aDegree;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vBright;
        varying float vPhase;

        void main() {
          float twk = 0.78 + 0.22 * sin(uTime * 1.45 + aPhase);
          float degBoost = clamp(aDegree * 0.22, 0.0, 0.85);
          vBright = (0.68 + degBoost) * twk;
          vPhase = aPhase;

          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          float dist = max(3.0, -mvPos.z);
          gl_PointSize = clamp((190.0 / dist) * uPixelRatio * (0.72 + degBoost * 0.55), 3.0, 36.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        uniform vec3 uColorKey;
        uniform vec3 uColorRim;
        varying float vBright;
        varying float vPhase;

        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float r2 = dot(uv, uv);
          if (r2 > 0.25) discard;

          float core = exp(-r2 * 64.0);
          float halo = exp(-r2 * 14.0) * 0.42;
          // Crisp delicate 4-point celestial star cross-glint
          float rayH = exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 8.0) * 0.52;
          float rayV = exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 8.0) * 0.52;
          float lum = core + halo + rayH + rayV;

          vec3 starTint = mix(uColorKey, uColorRim, 0.5 + 0.5 * sin(vPhase));
          vec3 col = mix(starTint, vec3(1.0, 0.99, 0.97), clamp(core * 1.25 + (rayH + rayV) * 0.6, 0.0, 1.0));
          float alpha = clamp(lum * vBright * uOpacity * 0.85, 0.0, 1.0);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.ctNodes = new THREE.Points(nodeGeo, this.ctNodeMat);
    this.ctNodes.frustumCulled = false;
    this.constellationThreadsGroup.add(this.ctNodes);

    this.ctState = {
      nodes,
      nodeGeo,
      nodePos,
      nodeDeg,
      lineGeo,
      linePos,
      lineCol,
      maxLinks,
      tmpColA: new THREE.Color(),
      tmpColB: new THREE.Color(),
    };

    this.constellationThreadsGroup.visible = false;
    this.scene.add(this.constellationThreadsGroup);
    return this.constellationThreadsGroup;
  },

  update({ dt: safeDt, t, weight: wConstellationThreads, stageScaleX, smoothAtmos }) {
    if (!this.ctState) return;
    const ct = this.ctState;
    const nodes = ct.nodes;
    const nCount = nodes.length;
    const boundX = 18.2 * stageScaleX;
    const boundY = 10.6;

    for (let i = 0; i < nCount; i++) {
      const nd = nodes[i];
      nd.x += nd.vx * safeDt;
      nd.y += nd.vy * safeDt;
      if (nd.x > boundX) nd.x = -boundX;
      if (nd.x < -boundX) nd.x = boundX;
      if (nd.y > boundY) nd.y = -boundY;
      if (nd.y < -boundY) nd.y = boundY;
      ct.nodePos[i * 3] = nd.x;
      ct.nodePos[i * 3 + 1] = nd.y;
      ct.nodePos[i * 3 + 2] = nd.z;
      ct.nodeDeg[i] = 0;
    }

    const maxDist = 5.45 * Math.max(0.78, Math.min(1.12, stageScaleX));
    const maxDistSq = maxDist * maxDist;
    ct.tmpColA.copy(this._curRim).lerp(this._whiteColor, 0.25);
    ct.tmpColB.copy(this._curKey).lerp(this._curAccent, 0.45);
    const rA = ct.tmpColA.r, gA = ct.tmpColA.g, bA = ct.tmpColA.b;
    const rB = ct.tmpColB.r, gB = ct.tmpColB.g, bB = ct.tmpColB.b;

    let linkCount = 0;
    const lPos = ct.linePos;
    const lCol = ct.lineCol;
    for (let i = 0; i < nCount && linkCount < ct.maxLinks; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nCount && linkCount < ct.maxLinks; j++) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = (a.z - b.z) * 0.55;
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq < maxDistSq) {
          const dist = Math.sqrt(dSq);
          const prox = 1.0 - dist / maxDist;
          const strength = prox * prox * (0.72 + 0.28 * Math.sin(t * 1.15 + a.phase + b.phase));
          const mixT = 0.5 + 0.5 * Math.sin(a.phase - b.phase);
          const cr = (rA + (rB - rA) * mixT) * strength;
          const cg = (gA + (gB - gA) * mixT) * strength;
          const cb = (bA + (bB - bA) * mixT) * strength;

          const vOff = linkCount * 6;
          lPos[vOff] = a.x; lPos[vOff + 1] = a.y; lPos[vOff + 2] = a.z;
          lPos[vOff + 3] = b.x; lPos[vOff + 4] = b.y; lPos[vOff + 5] = b.z;
          lCol[vOff] = cr; lCol[vOff + 1] = cg; lCol[vOff + 2] = cb;
          lCol[vOff + 3] = cr; lCol[vOff + 4] = cg; lCol[vOff + 5] = cb;

          ct.nodeDeg[i] += prox;
          ct.nodeDeg[j] += prox;
          linkCount++;
        }
      }
    }

    ct.lineGeo.setDrawRange(0, linkCount * 2);
    ct.lineGeo.attributes.position.needsUpdate = true;
    ct.lineGeo.attributes.color.needsUpdate = true;
    ct.nodeGeo.attributes.position.needsUpdate = true;
    ct.nodeGeo.attributes.aDegree.needsUpdate = true;

    this.ctLineMat.opacity = wConstellationThreads * 0.52;
    const cnU = this.ctNodeMat.uniforms;
    cnU.uTime.value = t;
    cnU.uOpacity.value = wConstellationThreads;
    cnU.uPixelRatio.value = this.renderer.getPixelRatio();
    cnU.uColorKey.value.copy(this._curKey);
    cnU.uColorRim.value.copy(this._curRim);
  },
};
