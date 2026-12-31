import * as THREE from 'three';

export default {
  key: "snow",
  threshold: 0.015,
  rootProp: "snowGroup",

  init() {
    this.snowGroup = new THREE.Group();
    const count = 170;
    const flakeGeo = new THREE.OctahedronGeometry(0.11, 0);
    this.snowMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowMesh = new THREE.InstancedMesh(flakeGeo, this.snowMat, count);
    this.snowMesh.frustumCulled = false;
    this.snowData = [];

    for (let i = 0; i < count; i++) {
      this.snowData.push({
        x: (Math.random() - 0.5) * 30,
        y: (Math.random() - 0.5) * 22,
        z: -Math.random() * 20 + 3.5,
        scale: 0.35 + Math.random() * 1.05,
        fallSpeed: 0.48 + Math.random() * 0.65,
        swayFreq: 0.4 + Math.random() * 0.65,
        swayAmp: 0.6 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.snowGroup.add(this.snowMesh);
    this.snowGroup.visible = false;
    this.scene.add(this.snowGroup);
    return this.snowGroup;
  },

  update({ dt: safeDt, t, weight: wSnow, stageScaleX, smoothAtmos }) {
    this.snowMat.opacity = wSnow * 0.74;
    this.snowMat.color.copy(this._iceTint).lerp(this._curRim, 0.25);

    const windGust = Math.sin(t * 0.14) * 0.55;
    for (let i = 0; i < this.snowData.length; i++) {
      const fl = this.snowData[i];
      fl.y -= safeDt * fl.fallSpeed;
      fl.x += safeDt * windGust;
      if (fl.y < -11.5) {
        fl.y = 11.5;
        fl.x = (Math.random() - 0.5) * 30;
      }
      if (fl.x > 16.5) fl.x = -16.5;
      if (fl.x < -16.5) fl.x = 16.5;

      const swayX = Math.sin(t * fl.swayFreq + fl.phase) * fl.swayAmp;
      const swayZ = Math.cos(t * fl.swayFreq * 0.75 + fl.phase) * 0.45;
      this._dummy.position.set(fl.x + swayX, fl.y, fl.z + swayZ);
      this._dummy.rotation.set(t * 0.5 + fl.phase, t * 0.35, t * 0.2);
      this._dummy.scale.setScalar(fl.scale * (0.75 + 0.25 * Math.sin(t * 1.4 + fl.phase)));
      this._dummy.updateMatrix();
      this.snowMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.snowMesh.instanceMatrix.needsUpdate = true;
  },
};
