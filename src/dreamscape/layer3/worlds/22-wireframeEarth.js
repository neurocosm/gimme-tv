import * as THREE from 'three';
import {
  WIREFRAME_EARTH_VERTEX_SHADER,
  WIREFRAME_EARTH_FRAGMENT_SHADER,
  CONSTELLATION_STAR_VERTEX_SHADER,
  CONSTELLATION_STAR_FRAGMENT_SHADER,
} from '../../shaders.js';

export default {
  id: 22,
  rootProp: "wireEarthGroup",

  init() {
    this.wireEarthGroup = new THREE.Group();
    this.wireEarthTilt = new THREE.Group();
    this.wireEarthTilt.rotation.z = -23.5 * (Math.PI / 180); // Authentic 23.5° axial tilt
    this.wireEarthTilt.rotation.x = 0.18;                    // Gentle northern-view oblique angle
    this.wireEarthGroup.add(this.wireEarthTilt);

    this.wireEarthSpin = new THREE.Group();
    this.wireEarthTilt.add(this.wireEarthSpin);

    const earthTex = this._getEarthCartographyTexture();
    const R = 3.05;

    // 1. Holographic translucent continent & country-border sphere (front crisp, back ghosted see-through!)
    this.wireEarthMat = new THREE.ShaderMaterial({
      vertexShader: WIREFRAME_EARTH_VERTEX_SHADER,
      fragmentShader: WIREFRAME_EARTH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uEarthTex: { value: earthTex },
        uTime: { value: 0 },
        uColorLine: { value: new THREE.Color('#7dd3fc') },
        uColorFill: { value: new THREE.Color('#0ea5e9') },
        uColorRim: { value: new THREE.Color('#fef08a') },
        uBackFade: { value: 0.24 },
        uOpacity: { value: 0.0 },
      },
    });
    const sphereMesh = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48), this.wireEarthMat);
    this.wireEarthSpin.add(sphereMesh);

    // 2. Crisp 3D vector wireframe meridian & parallel cage around the globe
    this.wireEarthCageMat = new THREE.LineBasicMaterial({
      color: new THREE.Color('#bae6fd'),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const cageGeo = this._buildGlobeWireframeCage(R * 1.005, 30, 30, 72);
    const cageMesh = new THREE.LineSegments(cageGeo, this.wireEarthCageMat);
    this.wireEarthSpin.add(cageMesh);

    // 3. Delicate glowing Equator ring + tilted orbital telemetry arc
    this.wireEarthEqMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fef08a'),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const eqRing = new THREE.Mesh(new THREE.TorusGeometry(R * 1.012, 0.014, 8, 96), this.wireEarthEqMat);
    eqRing.rotation.x = Math.PI * 0.5;
    this.wireEarthSpin.add(eqRing);

    this.wireEarthOrbitMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#7dd3fc'),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.wireEarthOrbitRing = new THREE.Mesh(new THREE.TorusGeometry(R * 1.24, 0.011, 8, 112), this.wireEarthOrbitMat);
    this.wireEarthOrbitRing.rotation.set(Math.PI * 0.42, 0.35, 0.0);
    this.wireEarthTilt.add(this.wireEarthOrbitRing);

    // 4. Twinkling Major World Cities placed at true astronomical (lat, lon) coordinates!
    const cities = [
      [40.7, -74.0],   // New York
      [34.0, -118.2],  // Los Angeles
      [41.9, -87.6],   // Chicago
      [43.7, -79.4],   // Toronto
      [37.8, -122.4],  // San Francisco
      [19.4, -99.1],   // Mexico City
      [-22.9, -43.2],  // Rio de Janeiro
      [-34.6, -58.4],  // Buenos Aires
      [-12.0, -77.0],  // Lima
      [4.7, -74.1],    // Bogota
      [51.5, -0.1],    // London
      [48.9, 2.3],     // Paris
      [40.4, -3.7],    // Madrid
      [41.9, 12.5],    // Rome
      [52.5, 13.4],    // Berlin
      [59.3, 18.1],    // Stockholm
      [64.1, -21.9],   // Reykjavik
      [55.8, 37.6],    // Moscow
      [41.0, 29.0],    // Istanbul
      [30.0, 31.2],    // Cairo
      [6.5, 3.4],      // Lagos
      [-1.3, 36.8],    // Nairobi
      [-33.9, 18.4],   // Cape Town
      [25.2, 55.3],    // Dubai
      [19.1, 72.9],    // Mumbai
      [28.6, 77.2],    // New Delhi
      [13.8, 100.5],   // Bangkok
      [1.3, 103.8],    // Singapore
      [39.9, 116.4],   // Beijing
      [31.2, 121.5],   // Shanghai
      [37.6, 127.0],   // Seoul
      [35.7, 139.7],   // Tokyo
      [-33.9, 151.2],  // Sydney
      [-36.8, 174.8],  // Auckland
    ];
    const DEG = Math.PI / 180;
    const cityPos = [];
    const citySizes = [];
    const cityColors = [];
    const cityPhases = [];
    const cityFlares = [];
    const cWarm = new THREE.Color('#fff1b8');
    const cCool = new THREE.Color('#bae6fd');
    const cTmp = new THREE.Color();

    for (let i = 0; i < cities.length; i++) {
      const [lat, lon] = cities[i];
      const phi = (lon + 180) * DEG;
      const theta = (90 - lat) * DEG;
      const rc = R * 1.015;
      cityPos.push(
        -rc * Math.cos(phi) * Math.sin(theta),
        rc * Math.cos(theta),
        rc * Math.sin(phi) * Math.sin(theta)
      );
      citySizes.push(0.46 + (i % 3) * 0.14);
      cTmp.copy(i % 4 === 0 ? cCool : cWarm);
      cityColors.push(cTmp.r, cTmp.g, cTmp.b);
      cityPhases.push(i * 1.73 + 0.4);
      cityFlares.push(i % 5 === 0 ? 0.55 : 0.18);
    }

    const cityGeo = new THREE.BufferGeometry();
    cityGeo.setAttribute('position', new THREE.Float32BufferAttribute(cityPos, 3));
    cityGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(citySizes, 1));
    cityGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(cityColors, 3));
    cityGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(cityPhases, 1));
    cityGeo.setAttribute('aFlare', new THREE.Float32BufferAttribute(cityFlares, 1));

    this.wireEarthCityMat = new THREE.ShaderMaterial({
      vertexShader: CONSTELLATION_STAR_VERTEX_SHADER,
      fragmentShader: CONSTELLATION_STAR_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: this.renderer ? this.renderer.getPixelRatio() : 1.0 },
        uOpacity: { value: 0.0 },
      },
    });
    const cityPts = new THREE.Points(cityGeo, this.wireEarthCityMat);
    this.wireEarthSpin.add(cityPts);

    this.wireEarthGroup.visible = false;
    this.scene.add(this.wireEarthGroup);
    return this.wireEarthGroup;
  },

  update({ dt: safeDt, t, weight: wWireEarth, subjIn = 0, stageScaleX, smoothCanvas, hasBgMoon, bgMoonWorldX, bgMoonWorldY }) {
    const anch = this._getWorldAnchor(22);

    // Continuous 0..1 lifecycle across dip-to-clear fade-in -> full timed stay -> peak-size fade-out
    let earthLife = 1.0;
    if (this.subjectClock.current.world3d === 22) {
      const activeSpan = Math.max(this.subjectClock.duration - this.subjectClock.fadeSec * 0.54, 1.0);
      const activeFrac = THREE.MathUtils.clamp(this.subjectClock.elapsed / activeSpan, 0, 1);
      earthLife = 0.14 + 0.86 * activeFrac;
    } else if (this.subjectClock.next.world3d === 22) {
      earthLife = subjIn * 0.14;
    }
    const growEase = THREE.MathUtils.lerp(earthLife, THREE.MathUtils.smootherstep(earthLife, 0.0, 1.0), 0.35);
    const earthScale = THREE.MathUtils.lerp(0.34, 1.38, growEase);

    // Calm gallery presence left-of-center while approaching smoothly from deep space into low orbit
    const gx = (-2.35 + anch.x * 0.28) * stageScaleX + Math.sin(t * 0.042) * 0.38;
    const gy = THREE.MathUtils.lerp(-0.25, 0.28, growEase) + anch.y * 0.28 + Math.cos(t * 0.036) * 0.28;
    const gz = THREE.MathUtils.lerp(-12.6, -6.8, growEase) + Math.sin(t * 0.028) * 0.30;
    this.wireEarthGroup.position.set(gx, gy, gz);
    this.wireEarthGroup.scale.setScalar(earthScale);

    // Authentic unhurried West-to-East Earth rotation + slow axial hemisphere sweep as we approach
    this.wireEarthSpin.rotation.y = t * 0.066;
    this.wireEarthTilt.rotation.x = THREE.MathUtils.lerp(-0.14, 0.28, growEase) + Math.sin(t * 0.045) * 0.04;
    this.wireEarthOrbitRing.rotation.z = t * 0.055;
    this.wireEarthOrbitRing.scale.setScalar(THREE.MathUtils.lerp(1.16, 0.98, growEase));

    const u = this.wireEarthMat.uniforms;
    u.uTime.value = t;
    u.uOpacity.value = wWireEarth * THREE.MathUtils.lerp(0.74, 0.88, growEase);
    u.uColorLine.value.copy(this._curRim).lerp(this._whiteColor, 0.36);
    u.uColorFill.value.copy(this._curAccent).lerp(this._curKey, 0.25);
    u.uColorRim.value.copy(this._curKey).lerp(this._whiteColor, 0.28);

    this.wireEarthCageMat.opacity = wWireEarth * THREE.MathUtils.lerp(0.16, 0.25, growEase);
    this.wireEarthCageMat.color.copy(this._curRim).lerp(this._whiteColor, 0.20);
    this.wireEarthEqMat.opacity = wWireEarth * THREE.MathUtils.lerp(0.28, 0.44, growEase);
    this.wireEarthEqMat.color.copy(this._eclipseGold).lerp(this._curKey, 0.40);
    this.wireEarthOrbitMat.opacity = wWireEarth * THREE.MathUtils.lerp(0.18, 0.32, growEase);
    this.wireEarthOrbitMat.color.copy(this._curRim);

    // World city lights brighten naturally as you descend closer into orbit
    const cityBloom = THREE.MathUtils.lerp(0.55, 1.0, growEase);
    this.wireEarthCityMat.uniforms.uTime.value = t;
    this.wireEarthCityMat.uniforms.uPixelRatio.value = this.renderer ? this.renderer.getPixelRatio() : 1.0;
    this.wireEarthCityMat.uniforms.uOpacity.value = wWireEarth * 0.92 * cityBloom;
  },
};
