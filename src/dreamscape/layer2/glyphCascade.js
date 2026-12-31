import * as THREE from 'three';
import {
  GLYPH_CASCADE_VERTEX_SHADER,
  GLYPH_CASCADE_FRAGMENT_SHADER,
} from '../shaders.js';

export default {
  key: "glyphCascade",
  threshold: 0.012,
  rootProp: "glyphCascadeGroup",

  init() {
    this.glyphCascadeGroup = new THREE.Group();

    // Build crisp 1024x1024 (8x8 grid, 128px cells) vector CanvasTexture atlas
    // Pure Canvas 2D path drawing guarantees zero tofu boxes or emoji fallbacks on any Smart TV OS
    const atlasSize = 1024;
    const cellPx = 128;
    const canvas = document.createElement('canvas');
    canvas.width = atlasSize;
    canvas.height = atlasSize;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, atlasSize, atlasSize);

    const drawCell = (idx, drawFn) => {
      const col = idx % 8;
      const row = Math.floor(idx / 8);
      const cx = col * cellPx + cellPx * 0.5;
      const cy = row * cellPx + cellPx * 0.5;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.shadowColor = 'rgba(255, 255, 255, 0.72)';
      ctx.shadowBlur = 9;
      drawFn(ctx);
      ctx.restore();
    };

    const dot = (c, x, y, r = 3.2) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    };
    const line = (c, x1, y1, x2, y2) => {
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    };
    const ring = (c, x, y, r) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
    };

    // ---- FAMILY 0 (0..15): CELESTIAL & ALCHEMICAL ----
    // 0: Crescent Moon
    drawCell(0, (c) => {
      c.beginPath();
      c.arc(2, 0, 26, 0.65, Math.PI * 2 - 0.65);
      c.arc(12, 0, 21, Math.PI * 2 - 0.85, 0.85, true);
      c.closePath();
      c.stroke();
    });
    // 1: Solar Disc (☉)
    drawCell(1, (c) => {
      ring(c, 0, 0, 25);
      dot(c, 0, 0, 4.5);
    });
    // 2: Four-Point Star (✦)
    drawCell(2, (c) => {
      c.beginPath();
      c.moveTo(0, -30);
      c.quadraticCurveTo(3, -3, 30, 0);
      c.quadraticCurveTo(3, 3, 0, 30);
      c.quadraticCurveTo(-3, 3, -30, 0);
      c.quadraticCurveTo(-3, -3, 0, -30);
      c.closePath();
      c.stroke();
    });
    // 3: Eight-Ray Compass Star
    drawCell(3, (c) => {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 28 : 16;
        line(c, 0, 0, Math.cos(a) * r, Math.sin(a) * r);
      }
      dot(c, 0, 0, 3.6);
    });
    // 4: Saturn Ringed Planet
    drawCell(4, (c) => {
      ring(c, 0, 0, 15);
      c.beginPath();
      c.ellipse(0, 0, 32, 10, -0.35, 0, Math.PI * 2);
      c.stroke();
    });
    // 5: Mercury Alchemical Sigil
    drawCell(5, (c) => {
      ring(c, 0, -2, 13);
      c.beginPath();
      c.arc(0, -23, 10, 0.2 * Math.PI, 0.8 * Math.PI);
      c.stroke();
      line(c, 0, 11, 0, 30);
      line(c, -10, 21, 10, 21);
    });
    // 6: Venus / Lunar Mirror
    drawCell(6, (c) => {
      ring(c, 0, -10, 15);
      line(c, 0, 5, 0, 29);
      line(c, -11, 18, 11, 18);
    });
    // 7: Ascending Orbital Node (☊)
    drawCell(7, (c) => {
      c.beginPath();
      c.arc(0, 2, 18, Math.PI * 0.85, Math.PI * 2.15);
      c.stroke();
      ring(c, -17, 17, 6);
      ring(c, 17, 17, 6);
    });
    // 8: Alchemical Fire (△)
    drawCell(8, (c) => {
      c.beginPath();
      c.moveTo(0, -26);
      c.lineTo(25, 22);
      c.lineTo(-25, 22);
      c.closePath();
      c.stroke();
    });
    // 9: Alchemical Water (▽)
    drawCell(9, (c) => {
      c.beginPath();
      c.moveTo(0, 26);
      c.lineTo(25, -22);
      c.lineTo(-25, -22);
      c.closePath();
      c.stroke();
    });
    // 10: Alchemical Air (△ + crossbar)
    drawCell(10, (c) => {
      c.beginPath();
      c.moveTo(0, -26);
      c.lineTo(25, 22);
      c.lineTo(-25, 22);
      c.closePath();
      c.stroke();
      line(c, -21, -2, 21, -2);
    });
    // 11: Alchemical Earth (▽ + crossbar)
    drawCell(11, (c) => {
      c.beginPath();
      c.moveTo(0, 26);
      c.lineTo(25, -22);
      c.lineTo(-25, -22);
      c.closePath();
      c.stroke();
      line(c, -21, 3, 21, 3);
    });
    // 12: Solar Eclipse Ring
    drawCell(12, (c) => {
      ring(c, 0, 0, 22);
      c.beginPath();
      c.arc(6, -5, 19, -Math.PI * 0.6, Math.PI * 0.25);
      c.stroke();
      dot(c, 19, -14, 3.8);
    });
    // 13: Comet Arc
    drawCell(13, (c) => {
      dot(c, -14, -14, 5.2);
      c.beginPath();
      c.moveTo(-10, -10);
      c.quadraticCurveTo(8, 2, 26, 24);
      c.moveTo(-14, -6);
      c.quadraticCurveTo(0, 10, 16, 26);
      c.stroke();
    });
    // 14: Armillary Sphere
    drawCell(14, (c) => {
      ring(c, 0, 0, 24);
      c.beginPath();
      c.ellipse(0, 0, 24, 9, 0.35, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, 9, 24, 0.35, 0, Math.PI * 2);
      c.stroke();
    });
    // 15: Galactic Double Spiral
    drawCell(15, (c) => {
      for (let arm = 0; arm < 2; arm++) {
        c.beginPath();
        for (let s = 0; s <= 24; s++) {
          const ang = (s / 24) * Math.PI * 2.1 + arm * Math.PI;
          const rad = 3 + (s / 24) * 23;
          const x = Math.cos(ang) * rad;
          const y = Math.sin(ang) * rad;
          if (s === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();
      }
    });

    // ---- FAMILY 1 (16..31): MUSIC & HARMONICS ----
    // 16: Eighth Note (♪)
    drawCell(16, (c) => {
      c.beginPath();
      c.ellipse(-6, 17, 10, 7, -0.35, 0, Math.PI * 2);
      c.stroke();
      line(c, 3, 15, 3, -24);
      c.beginPath();
      c.moveTo(3, -24);
      c.quadraticCurveTo(22, -16, 17, 1);
      c.stroke();
    });
    // 17: Beamed Double Eighth Notes (♫)
    drawCell(17, (c) => {
      c.beginPath();
      c.ellipse(-16, 18, 8.5, 6, -0.35, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.ellipse(12, 13, 8.5, 6, -0.35, 0, Math.PI * 2);
      c.stroke();
      line(c, -8, 16, -8, -19);
      line(c, 20, 11, 20, -24);
      line(c, -8, -19, 20, -24);
      line(c, -8, -12, 20, -17);
    });
    // 18: Half Note with Grace Halo
    drawCell(18, (c) => {
      c.beginPath();
      c.ellipse(-4, 16, 10, 7, -0.35, 0, Math.PI * 2);
      c.stroke();
      line(c, 5, 14, 5, -24);
      c.beginPath();
      c.arc(5, -24, 7, Math.PI, Math.PI * 2);
      c.stroke();
    });
    // 19: Treble-Inspired Harmonic Clef
    drawCell(19, (c) => {
      c.beginPath();
      c.moveTo(4, -28);
      c.bezierCurveTo(18, -22, 16, -4, 0, 2);
      c.bezierCurveTo(-18, 8, -16, 26, 2, 26);
      c.bezierCurveTo(16, 26, 17, 8, 2, 7);
      c.bezierCurveTo(-7, 7, -7, 16, 0, 18);
      c.stroke();
      line(c, 2, -29, -4, 30);
    });
    // 20: Sharp (♯)
    drawCell(20, (c) => {
      line(c, -8, -26, -8, 26);
      line(c, 8, -26, 8, 26);
      line(c, -20, -7, 20, -13);
      line(c, -20, 13, 20, 7);
    });
    // 21: Flat (♭)
    drawCell(21, (c) => {
      line(c, -8, -28, -8, 24);
      c.beginPath();
      c.moveTo(-8, 2);
      c.bezierCurveTo(16, -8, 18, 14, -8, 24);
      c.stroke();
    });
    // 22: Natural Sign (♮)
    drawCell(22, (c) => {
      line(c, -9, -28, -9, 12);
      line(c, 9, -12, 9, 28);
      line(c, -9, -7, 9, -12);
      line(c, -9, 12, 9, 7);
    });
    // 23: Infinity / Lemniscate (∞)
    drawCell(23, (c) => {
      c.beginPath();
      for (let i = 0; i <= 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        const denom = 1 + Math.sin(a) * Math.sin(a);
        const x = (28 * Math.cos(a)) / denom;
        const y = (24 * Math.sin(a) * Math.cos(a)) / denom;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.closePath();
      c.stroke();
    });
    // 24: Golden Ratio Phi (φ)
    drawCell(24, (c) => {
      c.beginPath();
      c.ellipse(0, 0, 18, 14, 0, 0, Math.PI * 2);
      c.stroke();
      line(c, 0, -28, 0, 28);
    });
    // 25: Pi (π)
    drawCell(25, (c) => {
      c.beginPath();
      c.moveTo(-24, -14);
      c.quadraticCurveTo(0, -20, 24, -15);
      c.stroke();
      c.beginPath();
      c.moveTo(-10, -16);
      c.quadraticCurveTo(-11, 10, -16, 22);
      c.moveTo(10, -16);
      c.quadraticCurveTo(10, 12, 16, 22);
      c.stroke();
    });
    // 26: Sigma (Σ)
    drawCell(26, (c) => {
      c.beginPath();
      c.moveTo(20, -22);
      c.lineTo(-18, -22);
      c.lineTo(4, 0);
      c.lineTo(-18, 22);
      c.lineTo(20, 22);
      c.stroke();
    });
    // 27: Omega (Ω)
    drawCell(27, (c) => {
      c.beginPath();
      c.arc(0, -3, 20, Math.PI * 0.72, Math.PI * 2.28);
      c.stroke();
      line(c, -24, 21, -11, 21);
      line(c, 11, 21, 24, 21);
      line(c, -11, 13, -11, 21);
      line(c, 11, 13, 11, 21);
    });
    // 28: Integral Curve (∫)
    drawCell(28, (c) => {
      c.beginPath();
      c.moveTo(11, -24);
      c.bezierCurveTo(2, -31, -2, -16, 0, 0);
      c.bezierCurveTo(2, 16, -2, 31, -11, 24);
      c.stroke();
    });
    // 29: Harmonic Sine Wave
    drawCell(29, (c) => {
      c.beginPath();
      for (let i = 0; i <= 32; i++) {
        const u = i / 32;
        const x = (u - 0.5) * 56;
        const y = Math.sin(u * Math.PI * 2) * 16;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    });
    // 30: Acoustic Tuning Fork
    drawCell(30, (c) => {
      c.beginPath();
      c.moveTo(-12, -26);
      c.lineTo(-12, -2);
      c.arc(0, -2, 12, Math.PI, 0, true);
      c.lineTo(12, -26);
      c.stroke();
      line(c, 0, 10, 0, 28);
      dot(c, 0, 28, 3.2);
    });
    // 31: Fermata Pause Arc
    drawCell(31, (c) => {
      c.beginPath();
      c.arc(0, 12, 24, Math.PI * 1.08, Math.PI * 1.92);
      c.stroke();
      dot(c, 0, 10, 5.2);
    });

    // ---- FAMILY 2 (32..47): ANCIENT RUNES & SACRED GEOMETRIC SIGILS ----
    // 32: Fehu Rune
    drawCell(32, (c) => {
      line(c, -8, -28, -8, 28);
      line(c, -8, -2, 16, -24);
      line(c, -8, 12, 14, -8);
    });
    // 33: Ansuz Rune
    drawCell(33, (c) => {
      line(c, -8, -28, -8, 28);
      line(c, -8, -24, 16, -8);
      line(c, -8, -6, 16, 10);
    });
    // 34: Raido Rune
    drawCell(34, (c) => {
      line(c, -10, -28, -10, 28);
      c.beginPath();
      c.moveTo(-10, -26);
      c.lineTo(14, -10);
      c.lineTo(-10, 4);
      c.lineTo(16, 26);
      c.stroke();
    });
    // 35: Algiz Rune
    drawCell(35, (c) => {
      line(c, 0, -28, 0, 28);
      line(c, 0, -4, -19, -24);
      line(c, 0, -4, 19, -24);
    });
    // 36: Othala Rune
    drawCell(36, (c) => {
      c.beginPath();
      c.moveTo(-16, 26);
      c.lineTo(18, -8);
      c.lineTo(0, -26);
      c.lineTo(-18, -8);
      c.lineTo(16, 26);
      c.stroke();
    });
    // 37: Sowilo Rune
    drawCell(37, (c) => {
      c.beginPath();
      c.moveTo(14, -26);
      c.lineTo(-14, 0);
      c.lineTo(14, 2);
      c.lineTo(-14, 26);
      c.stroke();
    });
    // 38: Berkano Rune
    drawCell(38, (c) => {
      line(c, -10, -28, -10, 28);
      c.beginPath();
      c.moveTo(-10, -26);
      c.lineTo(14, -13);
      c.lineTo(-10, 0);
      c.lineTo(14, 13);
      c.lineTo(-10, 26);
      c.stroke();
    });
    // 39: Tiwaz Rune
    drawCell(39, (c) => {
      line(c, 0, -26, 0, 28);
      line(c, -18, -8, 0, -26);
      line(c, 18, -8, 0, -26);
    });
    // 40: Dagaz Rune
    drawCell(40, (c) => {
      c.beginPath();
      c.moveTo(-22, -20);
      c.lineTo(-22, 20);
      c.lineTo(22, -20);
      c.lineTo(22, 20);
      c.closePath();
      c.stroke();
    });
    // 41: Gebo Rune
    drawCell(41, (c) => {
      line(c, -19, -24, 19, 24);
      line(c, 19, -24, -19, 24);
    });
    // 42: Inguz Rune
    drawCell(42, (c) => {
      c.beginPath();
      c.moveTo(0, -26);
      c.lineTo(19, 0);
      c.lineTo(0, 26);
      c.lineTo(-19, 0);
      c.closePath();
      c.stroke();
      dot(c, 0, 0, 3.2);
    });
    // 43: Laguz Rune
    drawCell(43, (c) => {
      line(c, -6, -28, -6, 28);
      line(c, -6, -26, 16, -6);
    });
    // 44: Vesica Piscis
    drawCell(44, (c) => {
      ring(c, -10, 0, 18);
      ring(c, 10, 0, 18);
    });
    // 45: Sacred Hexagram
    drawCell(45, (c) => {
      c.beginPath();
      c.moveTo(0, -25);
      c.lineTo(22, 13);
      c.lineTo(-22, 13);
      c.closePath();
      c.stroke();
      c.beginPath();
      c.moveTo(0, 25);
      c.lineTo(22, -13);
      c.lineTo(-22, -13);
      c.closePath();
      c.stroke();
    });
    // 46: Diamond-in-Circle Seal
    drawCell(46, (c) => {
      ring(c, 0, 0, 24);
      c.beginPath();
      c.moveTo(0, -24);
      c.lineTo(24, 0);
      c.lineTo(0, 24);
      c.lineTo(-24, 0);
      c.closePath();
      c.stroke();
    });
    // 47: Triquetra Knot
    drawCell(47, (c) => {
      for (let i = 0; i < 3; i++) {
        c.save();
        c.rotate((i * Math.PI * 2) / 3);
        c.beginPath();
        c.moveTo(0, -26);
        c.quadraticCurveTo(18, -2, 0, 14);
        c.quadraticCurveTo(-18, -2, 0, -26);
        c.stroke();
        c.restore();
      }
    });

    // ---- FAMILY 3 (48..63): MINIMAL CONSTELLATIONS, DOTS, DASHES & GIMME ELEMENTS ----
    // 48: 3-Star Constellation Arc
    drawCell(48, (c) => {
      line(c, -22, 14, -2, -16);
      line(c, -2, -16, 22, 2);
      dot(c, -22, 14, 4.2);
      dot(c, -2, -16, 4.8);
      dot(c, 22, 2, 4.0);
    });
    // 49: 4-Star Kite Constellation
    drawCell(49, (c) => {
      c.beginPath();
      c.moveTo(0, -24);
      c.lineTo(18, -4);
      c.lineTo(0, 24);
      c.lineTo(-16, -2);
      c.closePath();
      c.stroke();
      dot(c, 0, -24, 3.8);
      dot(c, 18, -4, 3.8);
      dot(c, 0, 24, 3.8);
      dot(c, -16, -2, 3.8);
    });
    // 50: Concentric Pond Ripples
    drawCell(50, (c) => {
      ring(c, 0, 0, 25);
      ring(c, 0, 0, 14);
      dot(c, 0, 0, 3.6);
    });
    // 51: Faceted Diamond Lozenge (◈)
    drawCell(51, (c) => {
      c.beginPath();
      c.moveTo(0, -24);
      c.lineTo(20, 0);
      c.lineTo(0, 24);
      c.lineTo(-20, 0);
      c.closePath();
      c.stroke();
      c.beginPath();
      c.moveTo(0, -10);
      c.lineTo(8, 0);
      c.lineTo(0, 10);
      c.lineTo(-8, 0);
      c.closePath();
      c.fill();
    });
    // 52: Hollow Celestial Ring (○)
    drawCell(52, (c) => {
      ring(c, 0, 0, 21);
    });
    // 53: Vertical Triple Dots (⋮)
    drawCell(53, (c) => {
      dot(c, 0, -20, 4.5);
      dot(c, 0, 0, 5.2);
      dot(c, 0, 20, 4.5);
    });
    // 54: Diagonal Stardust Trio (⋱)
    drawCell(54, (c) => {
      dot(c, -18, -18, 4.5);
      dot(c, 0, 0, 5.0);
      dot(c, 18, 18, 4.5);
    });
    // 55: Double Downward Chevron
    drawCell(55, (c) => {
      c.beginPath();
      c.moveTo(-18, -14);
      c.lineTo(0, 2);
      c.lineTo(18, -14);
      c.moveTo(-18, 4);
      c.lineTo(0, 20);
      c.lineTo(18, 4);
      c.stroke();
    });
    // 56: Teardrop Dewdrop
    drawCell(56, (c) => {
      c.beginPath();
      c.moveTo(0, -26);
      c.bezierCurveTo(18, -4, 19, 22, 0, 24);
      c.bezierCurveTo(-19, 22, -18, -4, 0, -26);
      c.stroke();
    });
    // 57: Sky Lantern Silhouette
    drawCell(57, (c) => {
      c.beginPath();
      c.moveTo(-15, -18);
      c.quadraticCurveTo(0, -26, 15, -18);
      c.lineTo(11, 18);
      c.lineTo(-11, 18);
      c.closePath();
      c.stroke();
      dot(c, 0, 12, 3.6);
    });
    // 58: Bi-Metallic Coin Mark (nod to Loose Change!)
    drawCell(58, (c) => {
      ring(c, 0, 0, 25);
      ring(c, 0, 0, 13);
      dot(c, 0, -19, 2.4);
      dot(c, 0, 19, 2.4);
      dot(c, -19, 0, 2.4);
      dot(c, 19, 0, 2.4);
    });
    // 59: Nautilus Shell Spiral
    drawCell(59, (c) => {
      c.beginPath();
      for (let i = 0; i <= 36; i++) {
        const ang = (i / 36) * Math.PI * 3.4;
        const rad = 2.5 + Math.pow(i / 36, 1.35) * 24;
        const x = Math.cos(ang) * rad;
        const y = Math.sin(ang) * rad;
        if (i === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.stroke();
    });
    // 60: Botanical Leaf Vein
    drawCell(60, (c) => {
      c.beginPath();
      c.moveTo(0, -26);
      c.quadraticCurveTo(22, -4, 0, 24);
      c.quadraticCurveTo(-22, -4, 0, -26);
      c.stroke();
      line(c, 0, -22, 0, 28);
    });
    // 61: Six-Point Snowflake Crystal
    drawCell(61, (c) => {
      for (let i = 0; i < 6; i++) {
        c.save();
        c.rotate((i * Math.PI) / 3);
        line(c, 0, 0, 0, -25);
        line(c, 0, -15, -6, -20);
        line(c, 0, -15, 6, -20);
        c.restore();
      }
    });
    // 62: Feather Quill Curve
    drawCell(62, (c) => {
      c.beginPath();
      c.moveTo(-16, 24);
      c.quadraticCurveTo(-2, -6, 20, -24);
      c.stroke();
      c.beginPath();
      c.moveTo(-8, 12);
      c.quadraticCurveTo(-12, -10, 20, -24);
      c.quadraticCurveTo(16, 6, -4, 14);
      c.stroke();
    });
    // 63: Dotted Crosshair Sigil
    drawCell(63, (c) => {
      ring(c, 0, 0, 9);
      dot(c, 0, -22, 3.8);
      dot(c, 0, 22, 3.8);
      dot(c, -22, 0, 3.8);
      dot(c, 22, 0, 3.8);
    });

    const atlasTex = new THREE.CanvasTexture(canvas);
    atlasTex.colorSpace = THREE.SRGBColorSpace;
    atlasTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
    atlasTex.wrapS = THREE.ClampToEdgeWrapping;
    atlasTex.wrapT = THREE.ClampToEdgeWrapping;
    atlasTex.needsUpdate = true;
    this._ownedTextures.push(atlasTex);

    // 28 uncrowded vertical streams across 2 atmospheric depth planes × 20 fixed rows = 560 quads in 1 draw call
    const colCount = 28;
    const rowsPerCol = 20;
    const totalInstances = colCount * rowsPerCol;

    const geo = new THREE.PlaneGeometry(1.0, 1.0);
    const streamInfos = new Float32Array(totalInstances * 4);
    const slotInfos = new Float32Array(totalInstances * 4);
    const glyphMetas = new Float32Array(totalInstances * 4);
    const styles = new Float32Array(totalInstances * 2);

    // Helper: Fisher-Yates shuffle of [0..n-1] so every row in a column gets a distinct pre-shuffled symbol
    const makeShuffledPool = (n) => {
      const arr = [];
      for (let k = 0; k < n; k++) arr.push(k);
      for (let k = n - 1; k > 0; k--) {
        const j = Math.floor(Math.random() * (k + 1));
        const tmp = arr[k];
        arr[k] = arr[j];
        arr[j] = tmp;
      }
      return arr;
    };

    // Wild Mix + Themed Streams:
    // 20 columns (~71%) freely mix all 64 symbols; 8 evenly spaced columns (~29%, 2 per family)
    // showcase a single family (Celestial, Music, Runes, or Constellations) with all 16 distinct glyphs!
    const themedColumnMap = new Map([
      [2, 0],  // Celestial & Alchemical
      [6, 1],  // Music & Harmonics
      [9, 2],  // Ancient Runes & Sacred Sigils
      [13, 3], // Constellations & Gimme Elements
      [16, 0], // Celestial & Alchemical
      [19, 1], // Music & Harmonics
      [23, 2], // Ancient Runes & Sacred Sigils
      [26, 3], // Constellations & Gimme Elements
    ]);

    let inst = 0;
    for (let c = 0; c < colCount; c++) {
      // Interleave far whisper plane (0) and soft mid plane (1) for balanced stereoscopic parallax
      const depthTier = c % 2;
      const frac = (c + 0.5) / colCount;
      // Full edge-to-edge 16:9 spread tailored to each depth plane's frustum width
      const baseX = depthTier === 0
        ? THREE.MathUtils.lerp(-23.0, 21.5, frac) + (Math.random() - 0.5) * 0.85
        : THREE.MathUtils.lerp(-18.4, 16.8, frac) + (Math.random() - 0.5) * 0.65;
      const baseZ = depthTier === 0
        ? -15.0 - Math.random() * 3.8   // Far whisper plane
        : -8.4 - Math.random() * 3.4;   // Mid translucent veil plane
      // Calm meditative cascade pace (~1.1 to 2.4 rows/sec — ~3x gentler than movie Matrix code)
      const fallSpeed = depthTier === 0
        ? 1.05 + Math.random() * 0.65
        : 1.45 + Math.random() * 0.90;
      const streamPhase = Math.random();
      const trailLen = depthTier === 0
        ? 8.0 + Math.random() * 4.5
        : 9.0 + Math.random() * 5.0;
      const quadSize = depthTier === 0
        ? 0.68 + Math.random() * 0.16
        : 0.74 + Math.random() * 0.16;
      const colorSeed = Math.random();

      const isThemed = themedColumnMap.has(c);
      const familyBase = isThemed ? themedColumnMap.get(c) * 16 : 0;
      const familyRange = isThemed ? 16 : 64;
      const colPool = makeShuffledPool(familyRange);
      // For 16-symbol themed columns across 20 rows, append 4 non-adjacent extra picks cleanly
      if (isThemed) {
        const extra = makeShuffledPool(16);
        if (extra[0] === colPool[15]) {
          const tmp = extra[0];
          extra[0] = extra[1];
          extra[1] = tmp;
        }
        for (let k = 0; k < 4; k++) colPool.push(extra[k]);
      }

      for (let r = 0; r < rowsPerCol; r++) {
        const i4 = inst * 4;
        const i2 = inst * 2;
        streamInfos[i4] = baseX;
        streamInfos[i4 + 1] = baseZ;
        streamInfos[i4 + 2] = fallSpeed;
        streamInfos[i4 + 3] = streamPhase;

        slotInfos[i4] = r;
        slotInfos[i4 + 1] = trailLen;
        slotInfos[i4 + 2] = colPool[r];
        slotInfos[i4 + 3] = depthTier;

        glyphMetas[i4] = familyBase;
        glyphMetas[i4 + 1] = familyRange;
        glyphMetas[i4 + 2] = Math.random();
        glyphMetas[i4 + 3] = Math.random();

        styles[i2] = quadSize;
        styles[i2 + 1] = colorSeed;
        inst++;
      }
    }

    geo.setAttribute('aStreamInfo', new THREE.InstancedBufferAttribute(streamInfos, 4));
    geo.setAttribute('aSlotInfo', new THREE.InstancedBufferAttribute(slotInfos, 4));
    geo.setAttribute('aGlyphMeta', new THREE.InstancedBufferAttribute(glyphMetas, 4));
    geo.setAttribute('aStyle', new THREE.InstancedBufferAttribute(styles, 2));

    this.glyphCascadeMat = new THREE.ShaderMaterial({
      vertexShader: GLYPH_CASCADE_VERTEX_SHADER,
      fragmentShader: GLYPH_CASCADE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uAtlas: { value: atlasTex },
        uTime: { value: 0 },
        uStageScaleX: { value: 1.0 },
        uColorKey: { value: new THREE.Color('#fef08a') },
        uColorRim: { value: new THREE.Color('#7dd3fc') },
        uColorAccent: { value: new THREE.Color('#c084fc') },
        uOpacity: { value: 0.0 },
      },
    });

    this.glyphCascadeMesh = new THREE.InstancedMesh(geo, this.glyphCascadeMat, totalInstances);
    this.glyphCascadeMesh.frustumCulled = false;
    // Initialize identity instance matrices (all positioning is computed on GPU in vertex shader)
    const idMat = new THREE.Matrix4();
    for (let i = 0; i < totalInstances; i++) {
      this.glyphCascadeMesh.setMatrixAt(i, idMat);
    }
    this.glyphCascadeMesh.instanceMatrix.needsUpdate = true;

    this.glyphCascadeGroup.add(this.glyphCascadeMesh);
    this.glyphCascadeGroup.visible = false;
    this.scene.add(this.glyphCascadeGroup);
    return this.glyphCascadeGroup;
  },

  update({ dt: safeDt, t, weight: wGlyphCascade, stageScaleX, smoothAtmos }) {
    const gcU = this.glyphCascadeMat.uniforms;
    gcU.uTime.value = t;
    gcU.uStageScaleX.value = stageScaleX;
    gcU.uOpacity.value = wGlyphCascade * 0.44;
    gcU.uColorKey.value.copy(this._curKey).lerp(this._whiteColor, 0.18);
    gcU.uColorRim.value.copy(this._curRim);
    gcU.uColorAccent.value.copy(this._curAccent).lerp(this._curRim, 0.25);
  },
};
