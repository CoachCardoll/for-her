import * as THREE from 'three';

/* ===========================================================
   HIGH-DEFINITION PROCEDURAL PBR TEXTURE LIBRARY
   Generates tactile diffuse + bump textures on HTML5 canvases
   so every 3D surface (wood planks, stucco, shingles, grass,
   stone, tiles, woven rugs, fabrics, signs) feels warm and real.
   =========================================================== */

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(canvas, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Deterministic pseudo-random for crisp repeatable procedural textures
function rng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

export function createWoodPlanks(baseHex = '#D2A176', seamHex = '#9E6E47', repeat = [2, 2]) {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const rand = rng(42);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 512, 512);

  const planks = 8;
  const pw = 512 / planks;
  for (let i = 0; i < planks; i++) {
    const x = i * pw;
    // Slight natural hue variation per plank
    const shadeDelta = (rand() - 0.5) * 18;
    ctx.fillStyle = shadeDelta > 0
      ? `rgba(255, 240, 215, ${(shadeDelta / 160).toFixed(3)})`
      : `rgba(75, 42, 22, ${(-shadeDelta / 150).toFixed(3)})`;
    ctx.fillRect(x, 0, pw, 512);

    // Fine woodgrain streaks
    for (let g = 0; g < 26; g++) {
      const gx = x + rand() * pw;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(110, 68, 38, 0.12)' : 'rgba(255, 242, 220, 0.1)';
      ctx.lineWidth = 0.8 + rand() * 1.8;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + (rand() - 0.5) * 8, 170, gx + (rand() - 0.5) * 8, 340, gx, 512);
      ctx.stroke();

      bctx.strokeStyle = 'rgba(110,110,110,0.22)';
      bctx.lineWidth = 1;
      bctx.beginPath();
      bctx.moveTo(gx, 0);
      bctx.lineTo(gx, 512);
      bctx.stroke();
    }

    // Plank seam
    ctx.fillStyle = seamHex;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(x, 0, 2.2, 512);
    ctx.globalAlpha = 1;
    bctx.fillStyle = '#252525';
    bctx.fillRect(x, 0, 3, 512);

    // Cross-board staggered joints
    const j1 = Math.floor(rand() * 220) + 40;
    const j2 = j1 + 210 + Math.floor(rand() * 40);
    [j1, j2].forEach(jy => {
      if (jy < 500) {
        ctx.fillStyle = seamHex;
        ctx.globalAlpha = 0.45;
        ctx.fillRect(x, jy, pw, 2);
        ctx.globalAlpha = 1;
        bctx.fillStyle = '#303030';
        bctx.fillRect(x, jy, pw, 2.5);
      }
    });
  }

  return {
    map: toTexture(c, repeat[0], repeat[1], true),
    bumpMap: toTexture(b, repeat[0], repeat[1], false)
  };
}

export function createStucco(baseHex = '#F6ECE0', repeat = [2, 2]) {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const rand = rng(101);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Soft painterly plaster mottling
  for (let i = 0; i < 480; i++) {
    const x = rand() * 512, y = rand() * 512, r = 10 + rand() * 34;
    const warm = rand() > 0.5;
    ctx.fillStyle = warm ? 'rgba(255, 250, 240, 0.06)' : 'rgba(130, 96, 78, 0.045)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    bctx.fillStyle = warm ? 'rgba(175,175,175,0.12)' : 'rgba(95,95,95,0.12)';
    bctx.beginPath(); bctx.arc(x, y, r * 0.7, 0, Math.PI * 2); bctx.fill();
  }
  // Subtle micro grain
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 512, y = rand() * 512;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(90,60,48,0.05)';
    ctx.fillRect(x, y, 2, 2);
  }

  return {
    map: toTexture(c, repeat[0], repeat[1], true),
    bumpMap: toTexture(b, repeat[0], repeat[1], false)
  };
}

export function createShingles(baseHex = '#C66D6B', repeat = [3, 3]) {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const rand = rng(77);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 512, 512);

  const rows = 8, cols = 8;
  const rh = 512 / rows, cw = 512 / cols;

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw / 2);
    for (let col = -1; col <= cols; col++) {
      const x = col * cw + offset;
      const y = r * rh;
      const v = (rand() - 0.5) * 24;
      ctx.fillStyle = v > 0
        ? `rgba(255, 228, 210, ${(v / 140).toFixed(3)})`
        : `rgba(70, 24, 26, ${(-v / 120).toFixed(3)})`;
      ctx.beginPath();
      ctx.roundRect(x + 2, y + 2, cw - 4, rh - 2, [0, 0, 14, 14]);
      ctx.fill();

      // Highlight top & shadow bottom edge of each rounded cottage shingle
      ctx.strokeStyle = 'rgba(65, 24, 28, 0.35)';
      ctx.lineWidth = 3;
      ctx.stroke();

      const grad = bctx.createLinearGradient(0, y, 0, y + rh);
      grad.addColorStop(0, '#606060');
      grad.addColorStop(0.82, '#c8c8c8');
      grad.addColorStop(1, '#222222');
      bctx.fillStyle = grad;
      bctx.beginPath();
      bctx.roundRect(x + 2, y + 2, cw - 4, rh - 2, [0, 0, 14, 14]);
      bctx.fill();
    }
  }

  return {
    map: toTexture(c, repeat[0], repeat[1], true),
    bumpMap: toTexture(b, repeat[0], repeat[1], false)
  };
}

export function createGrass(repeat = [4, 4]) {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  const rand = rng(303);

  ctx.fillStyle = '#87B272';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);

  // Soft mossy/sunlit patches
  for (let i = 0; i < 160; i++) {
    const x = rand() * 512, y = rand() * 512, r = 18 + rand() * 54;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(176, 212, 134, 0.16)' : 'rgba(72, 114, 68, 0.14)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Fine blades
  for (let i = 0; i < 3200; i++) {
    const x = rand() * 512, y = rand() * 512;
    const h = 4 + rand() * 8;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(196, 228, 152, 0.25)' : 'rgba(62, 102, 58, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rand() - 0.5) * 4, y - h); ctx.stroke();

    bctx.fillStyle = rand() > 0.5 ? '#a8a8a8' : '#5c5c5c';
    bctx.fillRect(x, y, 2, 4);
  }

  return {
    map: toTexture(c, repeat[0], repeat[1], true),
    bumpMap: toTexture(b, repeat[0], repeat[1], false)
  };
}

export function createStone(baseHex = '#B5A89C', repeat = [2, 1]) {
  const [c, ctx] = makeCanvas(512, 256);
  const [b, bctx] = makeCanvas(512, 256);
  const rand = rng(55);

  ctx.fillStyle = '#7E7268';
  ctx.fillRect(0, 0, 512, 256);
  bctx.fillStyle = '#252525';
  bctx.fillRect(0, 0, 512, 256);

  const rows = 4;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = -(rand() * 35);
    while (x < 512) {
      const w = 52 + rand() * 58;
      const tone = 165 + Math.floor((rand() - 0.5) * 34);
      ctx.fillStyle = `rgb(${tone}, ${tone - 9}, ${tone - 18})`;
      ctx.beginPath();
      ctx.roundRect(x + 3, r * rh + 3, w - 6, rh - 6, 8);
      ctx.fill();

      bctx.fillStyle = '#c0c0c0';
      bctx.beginPath();
      bctx.roundRect(x + 3, r * rh + 3, w - 6, rh - 6, 8);
      bctx.fill();
      x += w;
    }
  }
  return {
    map: toTexture(c, repeat[0], repeat[1], true),
    bumpMap: toTexture(b, repeat[0], repeat[1], false)
  };
}

export function createFabric(baseHex = '#D27A8B', accentHex = '#E5A2AE', repeat = [4, 4]) {
  const [c, ctx] = makeCanvas(256, 256);
  const [b, bctx] = makeCanvas(256, 256);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, 256, 256);

  // Subtle linen weave crosshatch
  for (let i = 0; i < 256; i += 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(i, 0, 1.5, 256);
    ctx.fillStyle = 'rgba(60,25,30,0.05)';
    ctx.fillRect(0, i, 256, 1.5);

    bctx.fillStyle = i % 8 === 0 ? '#a8a8a8' : '#646464';
    bctx.fillRect(i, 0, 2, 256);
    bctx.fillRect(0, i, 256, 2);
  }
  return {
    map: toTexture(c, repeat[0], repeat[1], true),
    bumpMap: toTexture(b, repeat[0], repeat[1], false)
  };
}

export function createSubwayTiles(repeat = [3, 1.5]) {
  const [c, ctx] = makeCanvas(512, 256);
  const [b, bctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#D5CBC0';
  ctx.fillRect(0, 0, 512, 256);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, 512, 256);

  const rows = 4, cols = 4;
  const rh = 256 / rows, cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw / 2);
    for (let col = -1; col <= cols; col++) {
      ctx.fillStyle = '#FBF7F0';
      ctx.fillRect(col * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
      bctx.fillStyle = '#d4d4d4';
      bctx.fillRect(col * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
    }
  }
  return {
    map: toTexture(c, repeat[0], repeat[1], true),
    bumpMap: toTexture(b, repeat[0], repeat[1], false)
  };
}

export function createBraidedRug(outer = '#F6ECE2', stripe = '#D795A1', inner = '#E6D3C3') {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, 512, 512);
  const rings = [
    [244, outer], [228, stripe], [214, outer], [190, inner], [174, outer], [140, stripe], [126, outer]
  ];
  rings.forEach(([r, col]) => {
    ctx.beginPath(); ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = 'rgba(90, 58, 48, 0.14)'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]); ctx.stroke();
  });
  ctx.setLineDash([]);
  return toTexture(c, 1, 1, true);
}

export function createQuiltTexture(base = '#D98697', heartCol = '#F9DCE2') {
  const [c, ctx] = makeCanvas(512, 512);
  const [b, bctx] = makeCanvas(512, 512);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#b0b0b0';
  bctx.fillRect(0, 0, 512, 512);

  // Quilted diamond stitching
  ctx.strokeStyle = 'rgba(255, 245, 240, 0.25)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#404040';
  bctx.lineWidth = 4;
  for (let i = -512; i < 1024; i += 64) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 512, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i + 512, 0); ctx.lineTo(i, 512); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(i, 0); bctx.lineTo(i + 512, 512); bctx.stroke();
    bctx.beginPath(); bctx.moveTo(i + 512, 0); bctx.lineTo(i, 512); bctx.stroke();
  }
  // Embroidered center heart
  ctx.fillStyle = heartCol;
  ctx.save();
  ctx.translate(256, 275);
  ctx.scale(52, 52);
  ctx.beginPath();
  ctx.moveTo(0, 0.9);
  ctx.bezierCurveTo(-1.3, 0, -0.6, -1.1, 0, -0.35);
  ctx.bezierCurveTo(0.6, -1.1, 1.3, 0, 0, 0.9);
  ctx.fill();
  ctx.restore();

  return {
    map: toTexture(c, 1, 1, true),
    bumpMap: toTexture(b, 1, 1, false)
  };
}

export function createNameplateTexture(name) {
  const [c, ctx] = makeCanvas(512, 160);
  // Warm cream carved wood plaque
  ctx.fillStyle = '#FFF8EE';
  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 140, 32);
  ctx.fill();
  ctx.strokeStyle = '#9E6E4D';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = '#DFC3AE';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(24, 24, 464, 112, 22);
  ctx.stroke();

  ctx.fillStyle = '#9A3E50';
  ctx.font = '700 72px "Caveat", Georgia, cursive';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name, 256, 84);
  return toTexture(c, 1, 1, true);
}

export function createSignTexture(label, bg = '#FFF9F2', fg = '#A64659') {
  const [c, ctx] = makeCanvas(384, 128);
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(8, 8, 368, 112, 24);
  ctx.fill();
  ctx.strokeStyle = '#C9A894';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = '700 58px "Caveat", Georgia, cursive';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 192, 68);
  return toTexture(c, 1, 1, true);
}

export function createStickyNoteTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#FCE191';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle paper fold shading at bottom
  const g = ctx.createLinearGradient(0, 180, 0, 256);
  g.addColorStop(0, 'rgba(180, 120, 40, 0)');
  g.addColorStop(1, 'rgba(180, 120, 40, 0.16)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 180, 256, 76);

  ctx.fillStyle = '#6A382A';
  ctx.font = '700 60px "Caveat", cursive';
  ctx.textAlign = 'center';
  ctx.fillText('for you ♥', 128, 122);
  ctx.strokeStyle = '#B87C56';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(54, 165); ctx.quadraticCurveTo(128, 152, 202, 165);
  ctx.moveTo(74, 195); ctx.quadraticCurveTo(128, 188, 182, 195);
  ctx.stroke();
  return toTexture(c, 1, 1, true);
}

export function createClockDialTexture() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#FFFBF4';
  ctx.beginPath(); ctx.arc(128, 128, 124, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#DFC5B4';
  ctx.lineWidth = 6;
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const major = i % 3 === 0;
    ctx.strokeStyle = major ? '#8C4E3D' : '#B88F7A';
    ctx.lineWidth = major ? 6 : 3.5;
    ctx.beginPath();
    ctx.moveTo(128 + Math.sin(a) * (major ? 88 : 96), 128 - Math.cos(a) * (major ? 88 : 96));
    ctx.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112);
    ctx.stroke();
  }
  return toTexture(c, 1, 1, true);
}

export function createChalkboardTexture() {
  const [c, ctx] = makeCanvas(384, 288);
  ctx.fillStyle = '#333E38';
  ctx.fillRect(0, 0, 384, 288);
  // Subtle chalk dust
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 40; i++) {
    ctx.beginPath();
    ctx.arc((i * 53) % 384, (i * 97) % 288, 28, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#FFF8E8';
  ctx.font = '700 62px "Caveat", cursive';
  ctx.textAlign = 'center';
  ctx.fillText('What to eat?', 192, 102);
  ctx.strokeStyle = '#E8B88C';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.beginPath(); ctx.moveTo(64, 144); ctx.lineTo(320, 144); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#F2B8C6';
  ctx.font = '700 48px "Caveat", cursive';
  ctx.fillText('tap to spin ♥', 192, 210);
  return toTexture(c, 1, 1, true);
}

export function createPaintingTexture(variant = 0) {
  const [c, ctx] = makeCanvas(256, 320);
  if (variant === 0) {
    // Cozy rose heart sketch
    ctx.fillStyle = '#F9E4E8';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#C85B6E';
    ctx.save(); ctx.translate(128, 175); ctx.scale(58, 58);
    ctx.beginPath();
    ctx.moveTo(0, 0.9);
    ctx.bezierCurveTo(-1.3, 0, -0.6, -1.1, 0, -0.35);
    ctx.bezierCurveTo(0.6, -1.1, 1.3, 0, 0, 0.9);
    ctx.fill(); ctx.restore();
  } else if (variant === 1) {
    // Sunlit pastoral hill landscape
    const g = ctx.createLinearGradient(0, 0, 0, 220);
    g.addColorStop(0, '#B8DFEE'); g.addColorStop(1, '#F7DFC4');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#FFE48C';
    ctx.beginPath(); ctx.arc(185, 85, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#7FB082';
    ctx.beginPath(); ctx.moveTo(0, 220); ctx.quadraticCurveTo(85, 140, 175, 200);
    ctx.quadraticCurveTo(220, 170, 256, 195); ctx.lineTo(256, 320); ctx.lineTo(0, 320); ctx.fill();
    ctx.fillStyle = '#5E8D66';
    ctx.beginPath(); ctx.moveTo(0, 260); ctx.quadraticCurveTo(130, 195, 256, 255);
    ctx.lineTo(256, 320); ctx.lineTo(0, 320); ctx.fill();
  } else {
    // Twin hearts on warm cream
    ctx.fillStyle = '#FBF0D9';
    ctx.fillRect(0, 0, 256, 320);
    [[-34, 0, '#C85B6E'], [34, 8, '#E695A4']].forEach(([dx, dy, col]) => {
      ctx.fillStyle = col;
      ctx.save(); ctx.translate(128 + dx, 170 + dy); ctx.scale(34, 34);
      ctx.beginPath();
      ctx.moveTo(0, 0.9);
      ctx.bezierCurveTo(-1.3, 0, -0.6, -1.1, 0, -0.35);
      ctx.bezierCurveTo(0.6, -1.1, 1.3, 0, 0, 0.9);
      ctx.fill(); ctx.restore();
    });
  }
  return toTexture(c, 1, 1, true);
}

export function createWaterBump() {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    const x = ((i * 67) % 256), y = ((i * 113) % 256);
    const g = ctx.createRadialGradient(x, y, 2, x, y, 24);
    g.addColorStop(0, 'rgba(220,220,220,0.45)');
    g.addColorStop(0.5, 'rgba(60,60,60,0.35)');
    g.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 24, 0, Math.PI * 2); ctx.fill();
  }
  return toTexture(c, 2, 2, false);
}

// Warm studio lighting environment for subtle realistic sheen on glass, brass, water & ceramics
export function createWarmEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0xfff3e2, side: THREE.BackSide })
  );
  envScene.add(dome);
  const warmPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe4b8, side: THREE.DoubleSide })
  );
  warmPanel.position.set(10, 12, 10);
  warmPanel.lookAt(0, 0, 0);
  envScene.add(warmPanel);
  const coolPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    new THREE.MeshBasicMaterial({ color: 0xd5e4f5, side: THREE.DoubleSide })
  );
  coolPanel.position.set(-12, 8, -10);
  coolPanel.lookAt(0, 0, 0);
  envScene.add(coolPanel);
  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return rt.texture;
}

// Shared geometry & material caches for ultra-smooth 60fps 3D botanicals
const _matCache = new Map();
function getBotanicalMat(hex, roughness = 0.55) {
  const key = `${hex}_${roughness}`;
  let m = _matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: hex, roughness });
    _matCache.set(key, m);
  }
  return m;
}
const _rosePetalGeo = (() => {
  const g = new THREE.SphereGeometry(0.095, 7, 5);
  g.scale(1, 0.85, 0.45);
  return g;
})();
const _roseBudGeo = new THREE.SphereGeometry(0.048, 6, 5);
const _daisyPetalGeo = (() => {
  const g = new THREE.SphereGeometry(0.055, 6, 4);
  g.scale(0.55, 0.25, 1.35);
  return g;
})();
const _daisyCenterGeo = (() => {
  const g = new THREE.SphereGeometry(0.044, 6, 5);
  g.scale(1, 0.55, 1);
  return g;
})();
const _lavStemGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.48, 5);
const _lavBudGeo = new THREE.SphereGeometry(0.034, 5, 4);

// Shared sculpted 3D botanical builders (used in both garden and interior vases/plants!)
export function build3DRose(color = 0xC94760, scale = 1) {
  const g = new THREE.Group();
  const c = new THREE.Color(color);
  const darkHex = c.clone().multiplyScalar(0.76).getHex();
  const midHex = c.getHex();
  const lightHex = c.clone().lerp(new THREE.Color(0xfff4ea), 0.35).getHex();
  const darkMat = getBotanicalMat(darkHex, 0.58);
  const midMat = getBotanicalMat(midHex, 0.52);
  const lightMat = getBotanicalMat(lightHex, 0.48);

  // Outer cupped petals (5)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const p = new THREE.Mesh(_rosePetalGeo, i % 2 ? midMat : darkMat);
    p.position.set(Math.cos(a) * 0.066, 0.02, Math.sin(a) * 0.066);
    p.rotation.y = -a + Math.PI / 2;
    p.rotation.x = 0.35;
    g.add(p);
  }
  // Inner spiral highlight + tight rose bud center
  const inner = new THREE.Mesh(_roseBudGeo, lightMat);
  inner.scale.set(1.3, 1.0, 1.3);
  inner.position.y = 0.042;
  g.add(inner);
  const bud = new THREE.Mesh(_roseBudGeo, darkMat);
  bud.scale.setScalar(0.75);
  bud.position.y = 0.062;
  g.add(bud);

  g.scale.setScalar(scale);
  return g;
}

export function build3DDaisy(petalHex = 0xFFFDF6, centerHex = 0xF2C45A, scale = 1) {
  const g = new THREE.Group();
  const pMat = getBotanicalMat(petalHex, 0.55);
  const cMat = getBotanicalMat(centerHex, 0.65);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(_daisyPetalGeo, pMat);
    p.position.set(Math.cos(a) * 0.066, 0, Math.sin(a) * 0.066);
    p.rotation.y = -a + Math.PI / 2;
    g.add(p);
  }
  const ctr = new THREE.Mesh(_daisyCenterGeo, cMat);
  ctr.position.y = 0.012;
  g.add(ctr);
  g.scale.setScalar(scale);
  return g;
}

export function build3DLavender(scale = 1) {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(_lavStemGeo, getBotanicalMat(0x5A7E56, 0.8));
  stem.position.y = 0.24;
  g.add(stem);
  const matA = getBotanicalMat(0x9B80C9, 0.6);
  const matB = getBotanicalMat(0xB89EE2, 0.6);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.1;
    const b = new THREE.Mesh(_lavBudGeo, i % 2 ? matA : matB);
    b.position.set(Math.cos(a) * 0.022, 0.3 + i * 0.045, Math.sin(a) * 0.022);
    b.scale.set(0.9, 1.2, 0.9);
    g.add(b);
  }
  g.scale.setScalar(scale);
  return g;
}

// Sculpted 3D Heart (extruded & beveled)
export function createHeartGeometry(scale = 0.12) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.8);
  s.bezierCurveTo(-1.15, 0.05, -0.7, 1.05, 0, 0.35);
  s.bezierCurveTo(0.7, 1.05, 1.15, 0.05, 0, -0.8);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.32,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.1,
    bevelThickness: 0.1
  });
  geo.center();
  geo.scale(scale, scale, scale);
  return geo;
}

// Loads a real photo onto a crisp cover-cropped canvas texture for 3D wall frames
export function loadFramePhotoTexture(src, frameAspect, onReady) {
  const img = new Image();
  if (/^https?:\/\//i.test(src)) img.crossOrigin = 'anonymous';
  img.onload = () => {
    const outW = 512;
    const outH = Math.max(128, Math.round(outW / frameAspect));
    const [c, ctx] = makeCanvas(outW, outH);
    const imgAspect = img.naturalWidth / img.naturalHeight;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (imgAspect > frameAspect) {
      sw = img.naturalHeight * frameAspect;
      sx = (img.naturalWidth - sw) / 2;
    } else {
      sh = img.naturalWidth / frameAspect;
      sy = (img.naturalHeight - sh) * 0.35; // slight top bias keeps faces framed cleanly
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    onReady(tex);
  };
  img.src = src;
}

// Soft warm radial contact shadow / AO disc to ground furniture & garden pieces
let _contactShadowTex = null;
const _contactShadowGeo = new THREE.PlaneGeometry(1, 1);
export function createContactShadow(rx = 1, rz = 1, opacity = 0.34) {
  if (!_contactShadowTex) {
    const [c, ctx] = makeCanvas(128, 128);
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    g.addColorStop(0, 'rgba(42, 24, 18, 0.72)');
    g.addColorStop(0.55, 'rgba(42, 24, 18, 0.34)');
    g.addColorStop(1, 'rgba(42, 24, 18, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    _contactShadowTex = new THREE.CanvasTexture(c);
    _contactShadowTex.colorSpace = THREE.SRGBColorSpace;
  }
  const mesh = new THREE.Mesh(
    _contactShadowGeo,
    new THREE.MeshBasicMaterial({ map: _contactShadowTex, transparent: true, opacity, depthWrite: false })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(rx * 2, rz * 2, 1);
  mesh.position.y = 0.014;
  return mesh;
}

// Cozy glowing monitor screen textures for the dual-person Gaming / Hobby room PCs!
export function createMonitorScreenTexture(theme = 'pink') {
  const [c, ctx] = makeCanvas(512, 288);
  const isPink = theme === 'pink';

  // Cozy twilight gradient sky backdrop inside the monitor
  const sky = ctx.createLinearGradient(0, 0, 0, 288);
  if (isPink) {
    sky.addColorStop(0, '#3D2754');
    sky.addColorStop(0.52, '#9A567C');
    sky.addColorStop(1, '#F6B8A8');
  } else {
    sky.addColorStop(0, '#1F2F4C');
    sky.addColorStop(0.55, '#4A7992');
    sky.addColorStop(1, '#B9DFCA');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 288);

  // Twinkling pixel stars
  ctx.fillStyle = 'rgba(255, 250, 232, 0.85)';
  [[52, 34, 4], [118, 52, 3], [198, 28, 5], [312, 46, 3], [408, 32, 4], [458, 66, 3], [260, 62, 3]].forEach(([x, y, s]) => {
    ctx.fillRect(x, y, s, s);
  });

  // Glowing pixel moon/sun
  ctx.fillStyle = isPink ? '#FFE6A8' : '#EBF9FF';
  ctx.beginPath(); ctx.arc(isPink ? 380 : 128, 78, 28, 0, Math.PI * 2); ctx.fill();

  // Rolling cozy pixel mountains & meadow
  ctx.fillStyle = isPink ? '#5A3A68' : '#2E4C64';
  ctx.beginPath(); ctx.moveTo(0, 210); ctx.lineTo(130, 138); ctx.lineTo(270, 195); ctx.lineTo(400, 132); ctx.lineTo(512, 185); ctx.lineTo(512, 288); ctx.lineTo(0, 288); ctx.fill();
  ctx.fillStyle = isPink ? '#432C52' : '#26444B';
  ctx.fillRect(0, 214, 512, 74);

  // Floating cozy co-op UI HUD overlay inside game screen
  ctx.fillStyle = 'rgba(24, 18, 34, 0.56)';
  ctx.beginPath(); ctx.roundRect(18, 16, 178, 44, 12); ctx.fill();
  ctx.fillStyle = isPink ? '#FF9EB5' : '#96E2C4';
  ctx.font = '700 20px "Nunito", sans-serif';
  ctx.fillText(isPink ? '♥ PLAYER 1' : '★ PLAYER 2', 32, 44);

  // Cozy pixel chat / lobby card at bottom
  ctx.fillStyle = 'rgba(255, 248, 242, 0.9)';
  ctx.beginPath(); ctx.roundRect(110, 224, 292, 42, 14); ctx.fill();
  ctx.fillStyle = '#4B2E36';
  ctx.font = '700 20px "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isPink ? 'Co-op ready! Press ♥' : 'Joined party! Let’s play', 256, 252);

  return toTexture(c, 1, 1, true);
}

