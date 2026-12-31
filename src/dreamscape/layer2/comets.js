import * as THREE from 'three';

function makeCometSpec(idx, staggerInitial = false) {
  const dirSign = Math.random() > 0.25 ? 1 : -1;
  const startX = dirSign > 0 ? -16 - Math.random() * 8 : 14 + Math.random() * 8;
  const startY = 2.5 + Math.random() * 9.5;
  const startZ = -6.5 - Math.random() * 14;
  const vx = dirSign * (3.2 + Math.random() * 2.4);
  const vy = -(1.1 + Math.random() * 1.4);
  const vz = (Math.random() - 0.5) * 0.6;
  const duration = 3.8 + Math.random() * 2.6;
  const rest = 4.0 + Math.random() * 9.5;
  return {
    startX,
    startY,
    startZ,
    vx,
    vy,
    vz,
    tailLen: 2.2 + Math.random() * 2.4,
    duration,
    rest,
    age: staggerInitial ? -(Math.random() * (duration + rest) + idx * 0.45) : -rest,
  };
}

export default {
  key: "comets",
  threshold: 0.015,
  rootProp: "cometGroup",

  init() {
    this.cometGroup = new THREE.Group();
    const count = 14;

    const tailPositions = new Float32Array(count * 2 * 3);
    const tailColors = new Float32Array(count * 2 * 3);
    const tailGeo = new THREE.BufferGeometry();
    tailGeo.setAttribute('position', new THREE.BufferAttribute(tailPositions, 3));
    tailGeo.setAttribute('color', new THREE.BufferAttribute(tailColors, 3));
    this.cometTailPosAttr = tailGeo.attributes.position;
    this.cometTailColAttr = tailGeo.attributes.color;

    this.cometTailMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cometTails = new THREE.LineSegments(tailGeo, this.cometTailMat);
    this.cometTails.frustumCulled = false;
    this.cometGroup.add(this.cometTails);

    const headPositions = new Float32Array(count * 3);
    const headGeo = new THREE.BufferGeometry();
    headGeo.setAttribute('position', new THREE.BufferAttribute(headPositions, 3));
    this.cometHeadPosAttr = headGeo.attributes.position;

    this.cometHeadMat = new THREE.PointsMaterial({
      map: this.glowTex,
      color: 0xffffff,
      size: 0.62,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.cometHeads = new THREE.Points(headGeo, this.cometHeadMat);
    this.cometHeads.frustumCulled = false;
    this.cometGroup.add(this.cometHeads);

    this.cometData = [];
    for (let i = 0; i < count; i++) {
      this.cometData.push(makeCometSpec.call(this, i, true));
    }

    this.cometGroup.visible = false;
    this.scene.add(this.cometGroup);
    return this.cometGroup;
  },

  update({ dt: safeDt, t, weight: wComets, stageScaleX, smoothAtmos }) {
    this.cometTailMat.opacity = wComets * 0.72;
    this.cometHeadMat.opacity = wComets * 0.88;
    this.cometHeadMat.color.copy(this._whiteColor).lerp(this._curKey, 0.3);

    const tPos = this.cometTailPosAttr.array;
    const tCol = this.cometTailColAttr.array;
    const hPos = this.cometHeadPosAttr.array;
    const cHeadR = 0.92 + 0.08 * this._curKey.r;
    const cHeadG = 0.94 + 0.06 * this._curKey.g;
    const cHeadB = 0.98;
    const cTailR = this._curRim.r * 0.25;
    const cTailG = this._curRim.g * 0.25;
    const cTailB = this._curRim.b * 0.35;

    for (let i = 0; i < this.cometData.length; i++) {
      const cm = this.cometData[i];
      cm.age += safeDt;
      if (cm.age > cm.duration) {
        this.cometData[i] = makeCometSpec.call(this, i, false);
      }
      const active = this.cometData[i];
      const i6 = i * 6;
      const i3 = i * 3;

      if (active.age < 0) {
        // Dormant comet parked off-camera so sky remains peaceful and sparse
        tPos[i6] = tPos[i6 + 3] = 0;
        tPos[i6 + 1] = tPos[i6 + 4] = 9999;
        tPos[i6 + 2] = tPos[i6 + 5] = -50;
        hPos[i3] = 0;
        hPos[i3 + 1] = 9999;
        hPos[i3 + 2] = -50;
      } else {
        const p = active.age / active.duration;
        const fade = Math.sin(p * Math.PI);
        const hx = active.startX + active.vx * active.age;
        const hy = active.startY + active.vy * active.age - 0.16 * active.age * active.age;
        const hz = active.startZ + active.vz * active.age;
        const speedLen = Math.hypot(active.vx, active.vy, active.vz) || 1;
        const tx = hx - (active.vx / speedLen) * active.tailLen * fade;
        const ty = hy - (active.vy / speedLen) * active.tailLen * fade;
        const tz = hz - (active.vz / speedLen) * active.tailLen * fade;

        tPos[i6] = hx;
        tPos[i6 + 1] = hy;
        tPos[i6 + 2] = hz;
        tPos[i6 + 3] = tx;
        tPos[i6 + 4] = ty;
        tPos[i6 + 5] = tz;

        tCol[i6] = cHeadR * fade;
        tCol[i6 + 1] = cHeadG * fade;
        tCol[i6 + 2] = cHeadB * fade;
        tCol[i6 + 3] = cTailR * fade * 0.08;
        tCol[i6 + 4] = cTailG * fade * 0.08;
        tCol[i6 + 5] = cTailB * fade * 0.08;

        hPos[i3] = hx;
        hPos[i3 + 1] = hy;
        hPos[i3 + 2] = hz;
      }
    }
    this.cometTailPosAttr.needsUpdate = true;
    this.cometTailColAttr.needsUpdate = true;
    this.cometHeadPosAttr.needsUpdate = true;
  },
};
