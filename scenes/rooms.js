import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';
import {
  createWoodPlanks, createStucco, createFabric, createSubwayTiles,
  createBraidedRug, createQuiltTexture, createSignTexture, createStickyNoteTexture,
  createClockDialTexture, createChalkboardTexture, createPaintingTexture,
  build3DRose, build3DDaisy, createHeartGeometry, loadFramePhotoTexture,
  createContactShadow, createMonitorScreenTexture
} from '../textures.js?v=4';

function tagSpot(obj, spotId, label, allowHoverPop = true) {
  obj.traverse(c => {
    c.userData.spotId = spotId;
    c.userData.label = label;
    if (allowHoverPop) c.userData.hoverRoot = obj;
  });
}
function tagNav(obj, goTo, label) {
  obj.traverse(c => { c.userData.goTo = goTo; c.userData.label = label; c.userData.hoverRoot = obj; });
}

/* ===========================================================
   SHARED 3D CUTAWAY ROOM SHELL (Real window cutout + auto-hide!)
   =========================================================== */
function createRoomShell(palette, opts = {}) {
  const root = new THREE.Group();
  const W = 8.4, H = 4.6, T = 0.28;
  const half = W / 2;

  const floorTex = createWoodPlanks(palette.floor, palette.floorLine, [2.2, 2.2]);
  const wallTex = createStucco(palette.wall, [2, 1.5]);

  const matFloor = new THREE.MeshStandardMaterial({ map: floorTex.map, bumpMap: floorTex.bumpMap, bumpScale: 0.045, roughness: 0.68 });
  const matFloorSide = new THREE.MeshStandardMaterial({ color: palette.slab, roughness: 0.85 });
  const matWall = new THREE.MeshStandardMaterial({ map: wallTex.map, bumpMap: wallTex.bumpMap, bumpScale: 0.03, roughness: 0.88 });
  const matWallOut = new THREE.MeshStandardMaterial({ color: palette.wallOut, roughness: 0.92 });
  const matTrim = new THREE.MeshStandardMaterial({ color: 0xFFFBF5, roughness: 0.6 });

  // Thick beveled wood floor slab
  const slab = new THREE.Mesh(
    new RoundedBoxGeometry(W + T * 2, 0.48, W + T * 2, 3, 0.06),
    [matFloorSide, matFloorSide, matFloor, matFloorSide, matFloorSide, matFloorSide]
  );
  slab.position.y = -0.24;
  slab.receiveShadow = true;
  root.add(slab);

  // Back wall group (z = -half) — auto-hides cleanly when camera orbits behind z < -half
  const backWall = new THREE.Group();
  const bwMesh = new THREE.Mesh(
    new RoundedBoxGeometry(W + T * 2, H, T, 2, 0.03),
    [matWallOut, matWallOut, matTrim, matWallOut, matWall, matWallOut]
  );
  bwMesh.position.set(0, H / 2, -half - T / 2);
  bwMesh.receiveShadow = true; bwMesh.castShadow = true;
  backWall.add(bwMesh);
  const bwBase = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, 0.34, 0.07), matTrim);
  bwBase.position.set(0, 0.17, -half + 0.03);
  bwBase.receiveShadow = true;
  backWall.add(bwBase);
  const bwCrown = new THREE.Mesh(new THREE.BoxGeometry(W + 0.05, 0.14, 0.08), matTrim);
  bwCrown.position.set(0, H - 0.08, -half + 0.03);
  backWall.add(bwCrown);
  root.add(backWall);

  // Left wall group (x = -half) — supports a REAL architectural 3D window cutout!
  const leftWall = new THREE.Group();
  const lwMats = [matWall, matWallOut, matTrim, matWallOut, matWallOut, matWallOut];
  if (opts.leftWindow) {
    const { z: wz, y: wy, w: ww, h: wh } = opts.leftWindow;
    const zMin = -half - T, zMax = half + T;
    const hz0 = wz - ww / 2, hz1 = wz + ww / 2;
    const hy0 = wy - wh / 2, hy1 = wy + wh / 2;
    const addSeg = (segH, segL, cy, cz) => {
      if (segH <= 0.01 || segL <= 0.01) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(T, segH, segL), lwMats);
      m.position.set(-half - T / 2, cy, cz);
      m.receiveShadow = true; m.castShadow = true;
      leftWall.add(m);
    };
    addSeg(H, hz0 - zMin, H / 2, (zMin + hz0) / 2);          // left of opening
    addSeg(H, zMax - hz1, H / 2, (hz1 + zMax) / 2);          // right of opening
    addSeg(hy0, ww, hy0 / 2, wz);                            // below window
    addSeg(H - hy1, ww, (hy1 + H) / 2, wz);                  // above window
  } else {
    const lwMesh = new THREE.Mesh(new RoundedBoxGeometry(T, H, W + T * 2, 2, 0.03), lwMats);
    lwMesh.position.set(-half - T / 2, H / 2, 0);
    lwMesh.receiveShadow = true; lwMesh.castShadow = true;
    leftWall.add(lwMesh);
  }
  const lwBase = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, W + 0.05), matTrim);
  lwBase.position.set(-half + 0.03, 0.17, 0);
  lwBase.receiveShadow = true;
  leftWall.add(lwBase);
  const lwCrown = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, W + 0.05), matTrim);
  lwCrown.position.set(-half + 0.03, H - 0.08, 0);
  leftWall.add(lwCrown);
  root.add(leftWall);

  function updateWallCutaway(camera) {
    if (!camera) return;
    backWall.visible = camera.position.z > -half - 0.25;
    leftWall.visible = camera.position.x > -half - 0.25;
  }

  return { root, backWall, leftWall, half, H, updateWallCutaway };
}

/* ===========================================================
   LIVING 3D PARALLAX WINDOW + INTERACTABLE CLOSABLE CURTAINS
   =========================================================== */
function createInteriorWindow(w, h, curtainColor, animations, opts = {}) {
  const g = new THREE.Group();
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xFFFBF4, roughness: 0.55 });
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x8F6044, roughness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xE5BC64, metalness: 0.78, roughness: 0.25 });
  const curtMat = new THREE.MeshStandardMaterial({ color: curtainColor, roughness: 0.86, side: THREE.DoubleSide });
  const wallOutMat = new THREE.MeshStandardMaterial({ color: opts.wallOutHex || 0xD8C9BC, roughness: 0.92 });
  const wallDepth = 0.28;
  const boxDepth = 1.05;

  // ---- 1. Deep Architectural Window Reveal & Exterior 3D Shadow-Box ----
  const glassGroup = new THREE.Group();
  g.add(glassGroup);

  // Interior trim molding + deep sill + inner jambs lining the real wall cutout
  const fTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.12, 0.1), trimMat);
  fTop.position.set(0, h / 2 + 0.05, 0.04); fTop.castShadow = true; glassGroup.add(fTop);
  const fBot = new THREE.Mesh(new RoundedBoxGeometry(w + 0.42, 0.13, 0.44, 2, 0.03), trimMat);
  fBot.position.set(0, -h / 2 - 0.05, -0.02); fBot.castShadow = true; fBot.receiveShadow = true; glassGroup.add(fBot);
  [-1, 1].forEach(s => {
    const fSide = new THREE.Mesh(new THREE.BoxGeometry(0.12, h + 0.12, 0.1), trimMat);
    fSide.position.set(s * (w / 2 + 0.05), 0, 0.04); fSide.castShadow = true; glassGroup.add(fSide);
    const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, wallDepth + 0.04), trimMat);
    jamb.position.set(s * (w / 2 - 0.01), 0, -wallDepth / 2); glassGroup.add(jamb);
  });
  const topJamb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, wallDepth + 0.04), trimMat);
  topJamb.position.set(0, h / 2 - 0.01, -wallDepth / 2); glassGroup.add(topJamb);

  // Exterior 3D Parallax Alcove Box (sits behind the real wall cutout: z = -0.28 to -1.33)
  const skyMat = new THREE.MeshBasicMaterial({ color: 0xB8DFEE });
  const skySideMat = new THREE.MeshBasicMaterial({ color: 0xCBE8F4 });
  const meadowMat = new THREE.MeshStandardMaterial({ color: 0x89BC7C, roughness: 0.92 });

  const boxBack = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.55, h + 0.55), skyMat);
  boxBack.position.set(0, 0.06, -wallDepth - boxDepth);
  glassGroup.add(boxBack);
  const boxTop = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.55, boxDepth + 0.1), skySideMat);
  boxTop.rotation.x = Math.PI / 2; boxTop.position.set(0, h / 2 + 0.28, -wallDepth - boxDepth / 2);
  glassGroup.add(boxTop);
  const boxBot = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.55, boxDepth + 0.1), meadowMat);
  boxBot.rotation.x = -Math.PI / 2; boxBot.position.set(0, -h / 2 - 0.06, -wallDepth - boxDepth / 2);
  glassGroup.add(boxBot);
  [-1, 1].forEach(s => {
    const sideP = new THREE.Mesh(new THREE.PlaneGeometry(boxDepth + 0.1, h + 0.55), skySideMat);
    sideP.rotation.y = -s * Math.PI / 2;
    sideP.position.set(s * (w / 2 + 0.24), 0.06, -wallDepth - boxDepth / 2);
    glassGroup.add(sideP);
  });

  // Tidy exterior stucco housing behind the window box (clean back exterior look!)
  const extBack = new THREE.Mesh(new THREE.BoxGeometry(w + 0.62, h + 0.64, 0.06), wallOutMat);
  extBack.position.set(0, 0.06, -wallDepth - boxDepth - 0.04); glassGroup.add(extBack);
  const extTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.64, 0.06, boxDepth + 0.14), wallOutMat);
  extTop.position.set(0, h / 2 + 0.34, -wallDepth - boxDepth / 2 - 0.02); glassGroup.add(extTop);
  const extBot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.64, 0.06, boxDepth + 0.14), wallOutMat);
  extBot.position.set(0, -h / 2 - 0.11, -wallDepth - boxDepth / 2 - 0.02); glassGroup.add(extBot);
  [-1, 1].forEach(s => {
    const extSide = new THREE.Mesh(new THREE.BoxGeometry(0.06, h + 0.64, boxDepth + 0.14), wallOutMat);
    extSide.position.set(s * (w / 2 + 0.29), 0.06, -wallDepth - boxDepth / 2 - 0.02); glassGroup.add(extSide);
  });

  // ---- Real 3D Exterior Props Inside the Parallax Box ----
  // Foreground outside windowsill flower box with 3D roses & daisies!
  const planterMat = new THREE.MeshStandardMaterial({ color: 0xB87E56, roughness: 0.78 });
  const planter = new THREE.Mesh(new RoundedBoxGeometry(w * 0.88, 0.22, 0.22, 2, 0.02), planterMat);
  planter.position.set(0, -h / 2 + 0.02, -wallDepth - 0.16);
  glassGroup.add(planter);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x5D8E58, roughness: 0.85 });
  for (let i = -2; i <= 2; i++) {
    const bx = i * (w * 0.17);
    const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), bushMat);
    lf.scale.set(1.2, 0.8, 0.9);
    lf.position.set(bx, -h / 2 + 0.16, -wallDepth - 0.16 + (i % 2) * 0.03);
    glassGroup.add(lf);
    const fl = i % 2 === 0 ? build3DRose(i === 0 ? 0xE88296 : 0xD2526B, 0.58) : build3DDaisy(0xFFFDF6, 0xF2C45A, 0.65);
    fl.position.set(bx + (i % 2 ? 0.02 : -0.02), -h / 2 + 0.25, -wallDepth - 0.15);
    glassGroup.add(fl);
  }

  // Mid-ground 3D rolling hill, garden fence & two swaying miniature trees!
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x7EB486, roughness: 0.92 });
  const hill = new THREE.Mesh(new THREE.SphereGeometry(w * 0.62, 18, 12), hillMat);
  hill.scale.set(1.15, 0.36, 0.45);
  hill.position.set(0.12, -h / 2 - 0.12, -wallDepth - 0.72);
  glassGroup.add(hill);

  // Cute white picket fence posts in mid-ground
  const picketMat = new THREE.MeshStandardMaterial({ color: 0xF7EFE6, roughness: 0.75 });
  const fRail = new THREE.Mesh(new THREE.BoxGeometry(w * 1.05, 0.04, 0.02), picketMat);
  fRail.position.set(0, -h / 2 + 0.26, -wallDepth - 0.56);
  glassGroup.add(fRail);
  for (let i = -4; i <= 4; i++) {
    const pk = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.025), picketMat);
    pk.position.set(i * (w * 0.12), -h / 2 + 0.16, -wallDepth - 0.56);
    glassGroup.add(pk);
  }

  // Swaying 3D miniature outdoor garden trees at different depths for strong parallax!
  const swayingTrees = [];
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7A543E, roughness: 0.88 });
  const crownMatA = new THREE.MeshStandardMaterial({ color: 0x679A62, roughness: 0.85 });
  const crownMatB = new THREE.MeshStandardMaterial({ color: 0x82B276, roughness: 0.84 });
  [[-w * 0.34, -wallDepth - 0.62, 0.92], [w * 0.36, -wallDepth - 0.82, 1.08]].forEach(([tx, tz, sc], idx) => {
    const tr = new THREE.Group();
    tr.position.set(tx, -h / 2, tz);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * sc, 0.065 * sc, 0.62 * sc, 8), trunkMat);
    trunk.position.y = 0.31 * sc; tr.add(trunk);
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 * sc, 1), idx ? crownMatB : crownMatA);
    c1.position.set(0, 0.68 * sc, 0); tr.add(c1);
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 * sc, 1), idx ? crownMatA : crownMatB);
    c2.position.set((idx ? -0.14 : 0.14) * sc, 0.84 * sc, 0.06); tr.add(c2);
    glassGroup.add(tr);
    swayingTrees.push({ group: tr, phase: idx * 2.1 });
  });

  // 3D Glowing Sun / Moon orb deep in the skybox
  const orbMat = new THREE.MeshBasicMaterial({ color: 0xFFE58A });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, h) * 0.13, 16, 14), orbMat);
  orb.position.set(w * 0.24, h * 0.24, -wallDepth - 0.94);
  glassGroup.add(orb);

  // Drifting 3D fluffy cloud clusters!
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xFFFDF9, transparent: true, opacity: 0.92 });
  const clouds = [];
  [[-0.35, 0.26, -wallDepth - 0.72, 0.18], [0.22, 0.12, -wallDepth - 0.84, 0.22]].forEach(([cx, cy, cz, spd], idx) => {
    const cl = new THREE.Group();
    cl.position.set(cx * w, cy * h, cz);
    [[-0.14, 0, 0, 0.11], [0, 0.04, 0.02, 0.14], [0.15, -0.01, -0.01, 0.1]].forEach(([px, py, pz, pr]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), cloudMat);
      puff.scale.set(1.25, 0.78, 0.72); puff.position.set(px, py, pz); cl.add(puff);
    });
    glassGroup.add(cl);
    clouds.push({ group: cl, spd, baseX: cx * w, idx });
  });

  // Twinkling 3D Night Stars + Glowing Night Fireflies outside the glass!
  const stars = new THREE.Group();
  [[-0.34, 0.3, -0.96], [0.06, 0.34, -0.98], [-0.12, 0.14, -0.94], [0.34, 0.04, -0.96], [-0.26, -0.02, -0.95], [0.18, 0.28, -0.97]].forEach(([sx, sy, sz]) => {
    const st = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), new THREE.MeshBasicMaterial({ color: 0xFFF9E6 }));
    st.position.set(sx * w, sy * h, -wallDepth + sz);
    stars.add(st);
  });
  const fireflies = [];
  const ffMat = new THREE.MeshBasicMaterial({ color: 0xFFE888 });
  for (let i = 0; i < 5; i++) {
    const ff = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), ffMat);
    const ox = (i - 2) * (w * 0.18), oy = -h * 0.22 + (i % 2) * 0.2, oz = -wallDepth - 0.35 - (i % 3) * 0.16;
    ff.position.set(ox, oy, oz);
    stars.add(ff);
    fireflies.push({ mesh: ff, ox, oy, oz, ph: i * 1.3 });
  }
  stars.visible = false;
  glassGroup.add(stars);

  // Multi-depth 3D rain streaks & falling snow dots inside the outdoor box!
  const wRainCount = 36;
  const wRainPos = new Float32Array(wRainCount * 6);
  const wRainDat = [];
  for (let i = 0; i < wRainCount; i++) {
    const rx = (Math.random() - 0.5) * (w - 0.1);
    const ry = (Math.random() - 0.5) * (h - 0.15);
    const rz = -wallDepth - 0.08 - Math.random() * 0.72;
    wRainDat.push({ x: rx, y: ry, z: rz, spd: 2.3 + Math.random() * 1.4 });
    const o = i * 6;
    wRainPos[o] = rx; wRainPos[o + 1] = ry; wRainPos[o + 2] = rz;
    wRainPos[o + 3] = rx - 0.04; wRainPos[o + 4] = ry - 0.2; wRainPos[o + 5] = rz;
  }
  const wRainGeo = new THREE.BufferGeometry();
  wRainGeo.setAttribute('position', new THREE.BufferAttribute(wRainPos, 3));
  const wRain = new THREE.LineSegments(wRainGeo, new THREE.LineBasicMaterial({ color: 0xD6ECFF, transparent: true, opacity: 0.75 }));
  wRain.visible = false;
  glassGroup.add(wRain);

  const wSnowCount = 38;
  const wSnowPos = new Float32Array(wSnowCount * 3);
  const wSnowDat = [];
  for (let i = 0; i < wSnowCount; i++) {
    const sx = (Math.random() - 0.5) * (w - 0.1);
    const sy = (Math.random() - 0.5) * (h - 0.1);
    const sz = -wallDepth - 0.08 - Math.random() * 0.72;
    wSnowDat.push({ x: sx, y: sy, z: sz, spd: 0.36 + Math.random() * 0.28, ph: Math.random() * 6 });
    wSnowPos[i * 3] = sx; wSnowPos[i * 3 + 1] = sy; wSnowPos[i * 3 + 2] = sz;
  }
  const wSnowGeo = new THREE.BufferGeometry();
  wSnowGeo.setAttribute('position', new THREE.BufferAttribute(wSnowPos, 3));
  const wSnow = new THREE.Points(wSnowGeo, new THREE.PointsMaterial({ color: 0xFFFFFF, size: 0.065, transparent: true, opacity: 0.9 }));
  wSnow.visible = false;
  glassGroup.add(wSnow);

  // Subtle glossy glass pane + 3D mullions at the front of the opening
  const glassPane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshPhysicalMaterial({ color: 0xEAF6FF, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.14, depthWrite: false })
  );
  glassPane.position.z = -0.05;
  glassGroup.add(glassPane);

  const mV = new THREE.Mesh(new THREE.BoxGeometry(0.065, h, 0.06), trimMat);
  mV.position.z = -0.02; mV.castShadow = true; glassGroup.add(mV);
  const mH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.065, 0.06), trimMat);
  mH.position.z = -0.02; mH.castShadow = true; glassGroup.add(mH);

  // ---- 2. Interactable Closable 3D Pleated Curtains ----
  const curtainGroup = new THREE.Group();
  g.add(curtainGroup);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, w + 1.0, 10), rodMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, h / 2 + 0.24, 0.2);
  rod.castShadow = true;
  curtainGroup.add(rod);
  [-1, 1].forEach(s => {
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), brassMat);
    fin.position.set(s * (w / 2 + 0.52), h / 2 + 0.24, 0.2);
    curtainGroup.add(fin);
  });

  const baseCurtW = 0.44;
  const openOffset = w / 2 + 0.14;
  const closedScaleX = (w / 2 + 0.34) / baseCurtW;
  const closedOffset = w / 4 + 0.13;
  const hitMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });

  const panels = [-1, 1].map(side => {
    const pGroup = new THREE.Group();
    pGroup.position.set(side * openOffset, 0.06, 0.2);
    // 3 sculpted vertical fabric pleats so curtains feel soft and tactile!
    [-0.13, 0, 0.13].forEach((px, pIdx) => {
      const pleat = new THREE.Mesh(new RoundedBoxGeometry(0.16, h + 0.32, 0.095, 2, 0.035), curtMat);
      pleat.position.set(px, 0, pIdx === 1 ? 0.022 : -0.008);
      pleat.castShadow = true;
      pleat.receiveShadow = true;
      pGroup.add(pleat);
    });
    // Tiny brass curtain rings at top edge
    [-0.14, 0, 0.14].forEach(rx => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.01, 6, 12), brassMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(rx, h / 2 + 0.18, 0);
      pGroup.add(ring);
    });
    // Generous front hitbox so both left & right curtain panels click cleanly at any angle
    const pHit = new THREE.Mesh(new THREE.BoxGeometry(0.52, h + 0.42, 0.18), hitMat);
    pHit.position.z = 0.04;
    pGroup.add(pHit);
    curtainGroup.add(pGroup);
    return { group: pGroup, side };
  });

  let curtainsClosed = false;
  let closeAmount = 0; // 0 = open, 1 = closed
  function setCurtainsClosed(closed, immediate = false) {
    curtainsClosed = !!closed;
    if (immediate) {
      closeAmount = curtainsClosed ? 1 : 0;
      panels.forEach(({ group, side }) => {
        group.position.x = side * (openOffset + (closedOffset - openOffset) * closeAmount);
        group.scale.x = 1 + (closedScaleX - 1) * closeAmount;
      });
    }
  }

  if (opts.windowSpotId) tagSpot(glassGroup, opts.windowSpotId, opts.windowLabel || 'Look outside', false);
  if (opts.curtainSpotId) tagSpot(curtainGroup, opts.curtainSpotId, 'Pull curtains', false);

  if (animations) {
    animations.push((t, dt) => {
      // Smooth curtain slide + gentle breeze sway when open
      const targetClose = curtainsClosed ? 1 : 0;
      if (Math.abs(closeAmount - targetClose) > 0.001) {
        closeAmount += (targetClose - closeAmount) * Math.min(1, dt * 7.5);
        if (Math.abs(closeAmount - targetClose) < 0.002) closeAmount = targetClose;
      }
      panels.forEach(({ group, side }) => {
        group.position.x = side * (openOffset + (closedOffset - openOffset) * closeAmount);
        group.scale.x = 1 + (closedScaleX - 1) * closeAmount;
        group.rotation.z = (1 - closeAmount) * Math.sin(t * 1.45 + side) * 0.025;
      });

      // Gently sway outdoor trees & drift clouds for living 3D parallax!
      swayingTrees.forEach(tr => { tr.group.rotation.z = Math.sin(t * 1.2 + tr.phase) * 0.05; });
      if (clouds[0].group.visible) {
        clouds.forEach(cl => {
          cl.group.position.x += cl.spd * dt * 0.35;
          if (cl.group.position.x > w * 0.65) cl.group.position.x = -w * 0.65;
        });
      }
      if (stars.visible) {
        fireflies.forEach(ff => {
          ff.mesh.position.x = ff.ox + Math.sin(t * 1.1 + ff.ph) * 0.14;
          ff.mesh.position.y = ff.oy + Math.cos(t * 1.5 + ff.ph) * 0.12;
        });
      }
      if (wRain.visible) {
        const arr = wRainGeo.attributes.position.array;
        for (let i = 0; i < wRainCount; i++) {
          const d = wRainDat[i];
          d.y -= d.spd * dt;
          if (d.y < -h / 2 + 0.1) { d.y = h / 2 + 0.1; d.x = (Math.random() - 0.5) * (w - 0.1); }
          const o = i * 6;
          arr[o] = d.x; arr[o + 1] = d.y;
          arr[o + 3] = d.x - 0.04; arr[o + 4] = d.y - 0.2;
        }
        wRainGeo.attributes.position.needsUpdate = true;
      }
      if (wSnow.visible) {
        const arr = wSnowGeo.attributes.position.array;
        for (let i = 0; i < wSnowCount; i++) {
          const d = wSnowDat[i];
          d.y -= d.spd * dt;
          if (d.y < -h / 2 + 0.04) { d.y = h / 2 + 0.08; d.x = (Math.random() - 0.5) * (w - 0.1); }
          arr[i * 3] = d.x + Math.sin(t * 1.4 + d.ph) * 0.055;
          arr[i * 3 + 1] = d.y;
        }
        wSnowGeo.attributes.position.needsUpdate = true;
      }
    });
  }

  let curTod = 'day', curWeather = 'clear';
  function syncWindow() {
    const night = curTod === 'night', sunset = curTod === 'sunset';
    const rainy = curWeather === 'rain';
    const skyCol = night ? 0x1E1D42 : rainy ? 0x8BA3B5 : sunset ? 0xF3AE86 : 0xB8DFEE;
    const sideCol = night ? 0x262552 : rainy ? 0x99B0C0 : sunset ? 0xF8BE98 : 0xCDEAF5;
    skyMat.color.setHex(skyCol);
    skySideMat.color.setHex(sideCol);
    orbMat.color.setHex(night ? 0xFFF7D6 : sunset ? 0xF07962 : 0xFFE58A);
    orb.visible = !rainy;
    clouds.forEach(cl => { cl.group.visible = !night; });
    cloudMat.color.setHex(rainy ? 0xBAC8D4 : sunset ? 0xFFE0C8 : 0xFFFDF9);
    hillMat.color.setHex(night ? 0x2E4745 : curWeather === 'snow' ? 0xDCE8EE : sunset ? 0x69886E : 0x7EB486);
    meadowMat.color.setHex(night ? 0x273D3C : curWeather === 'snow' ? 0xE6F0F5 : 0x89BC7C);
    stars.visible = night && !rainy;
    wRain.visible = rainy;
    wSnow.visible = curWeather === 'snow';
  }
  function setTimeOfDay(tod) { curTod = tod; syncWindow(); }
  function setWeather(mode) { curWeather = mode; syncWindow(); }

  return { group: g, setTimeOfDay, setWeather, setCurtainsClosed, isClosed: () => curtainsClosed };
}

/* ===========================================================
   REAL-LIFE 3D WALL LIGHT SWITCH (Physical flipping rocker!)
   =========================================================== */
function createWallLightSwitch(roomKey, label = 'Room light switch') {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x8F6347, roughness: 0.55 });
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xFFF8EE, roughness: 0.42 });
  const recessMat = new THREE.MeshStandardMaterial({ color: 0xD2C1B0, roughness: 0.65 });
  const rockerMat = new THREE.MeshStandardMaterial({ color: 0xFFFDF8, roughness: 0.3 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xDFB75E, metalness: 0.8, roughness: 0.25 });

  // Warm walnut outer trim so the switch stands out clearly on pastel walls
  const trim = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.48, 0.036, 2, 0.015), frameMat);
  trim.castShadow = true; g.add(trim);
  // Porcelain inner plate
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.4, 0.042, 2, 0.01), plateMat);
  plate.position.z = 0.008; plate.castShadow = true; g.add(plate);
  // Recessed center frame
  const recess = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.19, 0.025), recessMat);
  recess.position.z = 0.022; g.add(recess);
  // Tiny brass screws
  [-0.15, 0.15].forEach(sy => {
    const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8), brassMat);
    scr.rotation.x = Math.PI / 2; scr.position.set(0, sy, 0.03); g.add(scr);
  });
  // Physical 3D rocker toggle that visibly tilts UP (ON) and DOWN (OFF)
  const rockerPivot = new THREE.Group();
  rockerPivot.position.set(0, 0, 0.036);
  const rocker = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.16, 0.044, 2, 0.01), rockerMat);
  rocker.castShadow = true;
  rockerPivot.add(rocker);
  g.add(rockerPivot);

  // Subtle glowing indicator LED so she can always spot the switch even with lights OFF!
  const ledMat = new THREE.MeshStandardMaterial({ color: 0x9BE0A2, emissive: 0x66C774, emissiveIntensity: 0.6, roughness: 0.25 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), ledMat);
  led.position.set(0, 0.12, 0.034);
  g.add(led);

  // Generous invisible tap hitbox so clicking/tapping the wall switch is effortless on desktop & mobile!
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.88, 0.26),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitBox.position.z = 0.08;
  g.add(hitBox);

  function setOn(isOn) {
    rockerPivot.rotation.x = isOn ? -0.36 : 0.36;
    ledMat.emissiveIntensity = isOn ? 0.5 : 1.75;
    ledMat.color.setHex(isOn ? 0x9BE0A2 : 0xFFD98A);
    ledMat.emissive.setHex(isOn ? 0x66C774 : 0xFFB84C);
  }
  setOn(true);

  tagSpot(g, 'switch_' + roomKey, label, false);
  return { group: g, setOn };
}

function createArchedDoorway(label, interiorHex = 0x8F6D7A) {
  const g = new THREE.Group();
  const dw = 1.28, dh = 2.15, dr = dw / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-dr, 0);
  shape.lineTo(-dr, dh);
  shape.absarc(0, dh, dr, Math.PI, 0, true);
  shape.lineTo(dr, 0);
  shape.closePath();

  const inner = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshStandardMaterial({ color: interiorHex, roughness: 0.9 })
  );
  inner.position.z = 0.025;
  g.add(inner);

  // Thick cream archway frame
  const outer = new THREE.Shape();
  const or = dr + 0.12;
  outer.moveTo(-or, 0);
  outer.lineTo(-or, dh);
  outer.absarc(0, dh, or, Math.PI, 0, true);
  outer.lineTo(or, 0);
  outer.closePath();
  outer.holes.push(shape);
  const frame = new THREE.Mesh(
    new THREE.ExtrudeGeometry(outer, { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }),
    new THREE.MeshStandardMaterial({ color: 0xFFFBF5, roughness: 0.6 })
  );
  frame.castShadow = true;
  g.add(frame);

  // Cute room plaque above doorway
  const signTex = createSignTexture(label);
  const sign = new THREE.Mesh(
    new RoundedBoxGeometry(1.18, 0.36, 0.06, 2, 0.015),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })
  );
  sign.position.set(0, dh + dr + 0.36, 0.08);
  g.add(sign);

  return g;
}

function createSteamPuffs(parent, origin, animations) {
  const puffs = [];
  const mat = new THREE.MeshStandardMaterial({ color: 0xFFFDF8, roughness: 1, transparent: true, opacity: 0.5 });
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.06, 1), mat.clone());
    parent.add(m);
    puffs.push({ mesh: m, phase: i / 3 });
  }
  animations.push((t) => {
    puffs.forEach(p => {
      const k = (t * 0.38 + p.phase) % 1;
      p.mesh.position.set(origin.x + Math.sin(k * 6) * 0.05, origin.y + k * 0.55, origin.z + Math.cos(k * 5) * 0.04);
      p.mesh.scale.setScalar(0.5 + k * 1.2);
      p.mesh.material.opacity = Math.sin(k * Math.PI) * 0.45;
    });
  });
}

/* ===========================================================
   ROOM 1: LIVING ROOM (360° rotatable diorama!)
   =========================================================== */
export function buildLivingRoom(CONFIG) {
  const shell = createRoomShell({
    floor: '#D4A57B', floorLine: '#B58258', slab: '#A37451',
    wall: '#F6E8DC', wallOut: '#DFCFC0'
  }, { leftWindow: { z: -0.35, y: 2.75, w: 2.2, h: 1.85 } });
  const { root, backWall, leftWall, half } = shell;
  const animations = [];
  const hotspots = [];

  const woodTex = createWoodPlanks('#CE9A70', '#8F5E3B', [1, 1]);
  const darkWoodTex = createWoodPlanks('#8F6044', '#5A3825', [1, 1]);
  const sofaTex = createFabric('#CE6E7E', '#E397A4', [3, 3]);
  const matWood = new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.03, roughness: 0.65 });
  const matDarkWood = new THREE.MeshStandardMaterial({ map: darkWoodTex.map, roughness: 0.72 });
  const matSofa = new THREE.MeshStandardMaterial({ map: sofaTex.map, bumpMap: sofaTex.bumpMap, bumpScale: 0.04, roughness: 0.85 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xE5BC64, metalness: 0.75, roughness: 0.25 });

  // ---- Left Wall: Sticky Note, 3D Living Window + Curtains, Kitchen Doorway ----
  const noteGroup = new THREE.Group();
  noteGroup.position.set(-half + 0.04, 2.85, -2.55);
  noteGroup.rotation.y = Math.PI / 2;
  const noteMesh = new THREE.Mesh(
    new RoundedBoxGeometry(0.75, 0.72, 0.025, 1, 0.008),
    new THREE.MeshStandardMaterial({ map: createStickyNoteTexture(), roughness: 0.85 })
  );
  noteMesh.rotation.z = 0.07;
  noteMesh.castShadow = true;
  noteGroup.add(noteMesh);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), new THREE.MeshStandardMaterial({ color: 0xC84D62, roughness: 0.35 }));
  pin.position.set(0, 0.26, 0.04);
  noteGroup.add(pin);
  leftWall.add(noteGroup);
  tagSpot(noteGroup, 'note', 'Today’s sticky note');
  hotspots.push({ id: 'note', label: 'Today’s note', worldPos: new THREE.Vector3(-half + 0.3, 3.4, -2.55), anchor: leftWall });

  const win = createInteriorWindow(2.2, 1.85, 0xC96A7C, animations, {
    windowSpotId: 'window', windowLabel: 'Living room window',
    curtainSpotId: 'curtain_living', wallOutHex: 0xDFCFC0
  });
  win.group.position.set(-half, 2.75, -0.35);
  win.group.rotation.y = Math.PI / 2;
  leftWall.add(win.group);
  hotspots.push({ id: 'window', label: 'Look outside', worldPos: new THREE.Vector3(-half + 0.4, 3.65, -0.35), anchor: leftWall });

  const kitchenDoor = createArchedDoorway('kitchen', 0x7E987A);
  kitchenDoor.position.set(-half + 0.02, 0, 2.85);
  kitchenDoor.rotation.y = Math.PI / 2;
  leftWall.add(kitchenDoor);
  tagNav(kitchenDoor, 'kitchen', 'Go to the kitchen');

  // Real-life wall light switch next to the bedroom doorway on backWall
  const wallSwitch = createWallLightSwitch('living', 'Living room light switch');
  wallSwitch.group.position.set(0.32, 1.65, -half + 0.04);
  backWall.add(wallSwitch.group);

  // ---- Back Wall: Working Analog Clock, Bedroom Doorway, Framed Photos ----
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-2.3, 3.25, -half + 0.05);
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.65, 0.14, 28), matDarkWood);
  bezel.rotation.x = Math.PI / 2; bezel.castShadow = true; clockGroup.add(bezel);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.54, 28), new THREE.MeshStandardMaterial({ map: createClockDialTexture(), roughness: 0.45 }));
  dial.position.z = 0.075; clockGroup.add(dial);
  const handMat = new THREE.MeshStandardMaterial({ color: 0x4A2B26, roughness: 0.5 });
  const secMat = new THREE.MeshStandardMaterial({ color: 0xC85B6E, roughness: 0.4 });
  const hPivot = new THREE.Group(); hPivot.position.z = 0.09;
  const hMesh = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.02), handMat); hMesh.position.y = 0.11; hPivot.add(hMesh);
  const mPivot = new THREE.Group(); mPivot.position.z = 0.1;
  const mMesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.39, 0.02), handMat); mMesh.position.y = 0.16; mPivot.add(mMesh);
  const sPivot = new THREE.Group(); sPivot.position.z = 0.11;
  const sMesh = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.43, 0.015), secMat); sMesh.position.y = 0.17; sPivot.add(sMesh);
  clockGroup.add(hPivot, mPivot, sPivot);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), matBrass);
  cap.position.z = 0.12; clockGroup.add(cap);
  backWall.add(clockGroup);
  tagSpot(clockGroup, 'clock', 'Our time together');
  hotspots.push({ id: 'clock', label: 'Wall clock', worldPos: new THREE.Vector3(-2.3, 3.45, -half + 0.32), anchor: backWall });

  animations.push(() => {
    const now = new Date();
    const s = now.getSeconds(), m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60;
    hPivot.rotation.z = -(h * Math.PI) / 6;
    mPivot.rotation.z = -(m * Math.PI) / 30;
    sPivot.rotation.z = -(s * Math.PI) / 30;
  });

  const bedroomDoor = createArchedDoorway('bedroom', 0x987895);
  bedroomDoor.position.set(-0.65, 0, -half + 0.02);
  backWall.add(bedroomDoor);
  tagNav(bedroomDoor, 'bedroom', 'Go to the bedroom');

  // Gallery wall of 3 beveled portrait photo frames (renders actual CONFIG.photos!)
  const photosGroup = new THREE.Group();
  const frameDefs = [
    [1.12, 3.15, 0.72, 1.16, 0],
    [2.24, 3.24, 0.86, 1.36, 1],
    [3.36, 3.15, 0.72, 1.16, 2]
  ];
  frameDefs.forEach(([fx, fy, fw, fh, idx]) => {
    const fg = new THREE.Group();
    fg.position.set(fx, fy, -half + 0.06);
    const fr = new THREE.Mesh(new RoundedBoxGeometry(fw + 0.14, fh + 0.14, 0.09, 2, 0.02), matDarkWood);
    fr.castShadow = true; fg.add(fr);
    const matBg = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshStandardMaterial({ color: 0xFFFDF8, roughness: 0.8 }));
    matBg.position.z = 0.048; fg.add(matBg);
    const artW = fw - 0.12, artH = fh - 0.12;
    const artMat = new THREE.MeshStandardMaterial({ map: createPaintingTexture(idx), roughness: 0.42 });
    const art = new THREE.Mesh(new THREE.PlaneGeometry(artW, artH), artMat);
    art.position.z = 0.053; fg.add(art);
    if (CONFIG.photos && CONFIG.photos[idx] && CONFIG.photos[idx].src) {
      loadFramePhotoTexture(CONFIG.photos[idx].src, artW / artH, tex => {
        artMat.map = tex;
        artMat.needsUpdate = true;
      });
    }
    tagSpot(fg, 'photos', 'Our photo wall');
    fg.traverse(c => { c.userData.photoIndex = idx; });
    photosGroup.add(fg);
  });
  backWall.add(photosGroup);
  hotspots.push({ id: 'photos', label: 'Photo frames', worldPos: new THREE.Vector3(2.24, 3.98, -half + 0.32), anchor: backWall });

  // ---- Braided Circular Rug ----
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.35, 2.38, 0.04, 40),
    new THREE.MeshStandardMaterial({ map: createBraidedRug('#F7EDE3', '#D99AA5', '#E5D1C1'), roughness: 0.95 })
  );
  rug.position.set(0.5, 0.02, 0.75);
  rug.receiveShadow = true;
  root.add(rug);

  // ---- Corner Potted Plant ----
  const cornerPlant = new THREE.Group();
  cornerPlant.position.set(-3.3, 0, -3.3);
  const cPot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.72, 14), new THREE.MeshStandardMaterial({ color: 0xC97D63, roughness: 0.78 }));
  cPot.position.y = 0.36; cPot.castShadow = true; cPot.receiveShadow = true; cornerPlant.add(cPot);
  const leafMats = [new THREE.MeshStandardMaterial({ color: 0x4E7A55, roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: 0x6C9D6D, roughness: 0.76 })];
  const leavesG = new THREE.Group(); leavesG.position.y = 0.72;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), leafMats[i % 2]);
    lf.scale.set(0.65, 1.85, 0.28);
    lf.position.set(Math.cos(a) * 0.25, 0.38 + (i % 2) * 0.18, Math.sin(a) * 0.25);
    lf.rotation.set(Math.sin(a) * 0.45, -a, -Math.cos(a) * 0.45);
    lf.castShadow = true;
    leavesG.add(lf);
  }
  cornerPlant.add(leavesG);
  root.add(cornerPlant);
  animations.push(t => { leavesG.rotation.y = Math.sin(t * 0.8) * 0.04; });

  // ---- Cozy Tufted 3D Sofa ----
  const sofa = new THREE.Group();
  sofa.position.set(-2.9, 0, -0.3);
  const sBase = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.45, 3.0, 3, 0.08), matSofa);
  sBase.position.y = 0.34; sBase.castShadow = true; sBase.receiveShadow = true; sofa.add(sBase);
  const sBack = new THREE.Mesh(new RoundedBoxGeometry(0.45, 1.38, 3.05, 3, 0.12), matSofa);
  sBack.position.set(-0.56, 0.85, 0); sBack.castShadow = true; sBack.receiveShadow = true; sofa.add(sBack);
  [-1.38, 1.38].forEach(az => {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.92, 0.38, 3, 0.1), matSofa);
    arm.position.set(0, 0.58, az); arm.castShadow = true; arm.receiveShadow = true; sofa.add(arm);
  });
  // Two plush rounded seat cushions
  [-0.6, 0.6].forEach(cz => {
    const cush = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.28, 1.16, 4, 0.1), new THREE.MeshStandardMaterial({ color: 0xDC8796, roughness: 0.88 }));
    cush.position.set(0.12, 0.64, cz); cush.castShadow = true; cush.receiveShadow = true; sofa.add(cush);
  });
  // Throw pillows (cream & sage)
  const pilA = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.56, 0.58, 4, 0.1), new THREE.MeshStandardMaterial({ color: 0xF5E1CB, roughness: 0.9 }));
  pilA.position.set(-0.22, 1.02, -0.78); pilA.rotation.set(0.08, 0.15, -0.18); pilA.castShadow = true; sofa.add(pilA);
  const pilB = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.54, 0.56, 4, 0.1), new THREE.MeshStandardMaterial({ color: 0xAEC4AA, roughness: 0.9 }));
  pilB.position.set(-0.22, 1.0, 0.72); pilB.rotation.set(-0.1, -0.12, -0.18); pilB.castShadow = true; sofa.add(pilB);
  // 4 tapered wooden sofa feet
  [[-0.55, -1.3], [0.55, -1.3], [-0.55, 1.3], [0.55, 1.3]].forEach(([fx, fz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.18, 8), matDarkWood);
    leg.position.set(fx, 0.09, fz); sofa.add(leg);
  });
  root.add(sofa);

  // ---- Oak Credenza Cabinet, Glass Jar of Hearts & Vintage Radio ----
  const cab = new THREE.Group();
  cab.position.set(2.15, 0, -3.4);
  const cabBody = new THREE.Mesh(new RoundedBoxGeometry(3.0, 1.38, 1.12, 3, 0.05), matWood);
  cabBody.position.y = 0.82; cabBody.castShadow = true; cabBody.receiveShadow = true; cab.add(cabBody);
  const cabTop = new THREE.Mesh(new RoundedBoxGeometry(3.12, 0.1, 1.22, 2, 0.03), matDarkWood);
  cabTop.position.y = 1.54; cabTop.castShadow = true; cabTop.receiveShadow = true; cab.add(cabTop);
  [-1.28, 1.28].forEach(lx => [-0.42, 0.42].forEach(lz => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.2, 8), matDarkWood);
    leg.position.set(lx, 0.1, lz); cab.add(leg);
  }));
  [-0.72, 0.72].forEach(dx => {
    const door = new THREE.Mesh(new RoundedBoxGeometry(1.28, 1.06, 0.06, 2, 0.02), matWood);
    door.position.set(dx, 0.82, 0.56); cab.add(door);
    const pull = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), matBrass);
    pull.position.set(dx > 0 ? 0.18 : -0.18, 0.85, 0.62); cab.add(pull);
  });
  root.add(cab);

  // Glass Jar of Hearts (with real translucent physical glass & sculpted 3D hearts inside!)
  const jarGroup = new THREE.Group();
  jarGroup.position.set(1.45, 1.59, -3.4);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xFFFFFF, transparent: true, opacity: 0.34, roughness: 0.06, metalness: 0.05, clearcoat: 1, side: THREE.DoubleSide
  });
  const jarCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.66, 20), glassMat);
  jarCyl.position.y = 0.33; jarCyl.castShadow = true; jarGroup.add(jarCyl);
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 16), new THREE.MeshStandardMaterial({ color: 0xB8875E, roughness: 0.9 }));
  cork.position.y = 0.7; jarGroup.add(cork);
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.032, 8, 20), new THREE.MeshStandardMaterial({ color: 0xC85B6E, roughness: 0.6 }));
  ribbon.rotation.x = Math.PI / 2; ribbon.position.y = 0.63; jarGroup.add(ribbon);

  const heartGeo = createHeartGeometry(0.1);
  const hCols = [0xC85B6E, 0xE88DA0, 0xA83E52, 0xF2B199, 0xD96E82];
  [[-0.08, 0.14, 0.06], [0.1, 0.16, -0.05], [0.02, 0.28, 0.04], [-0.1, 0.34, -0.06], [0.09, 0.42, 0.05], [-0.02, 0.48, -0.02]].forEach(([hx, hy, hz], i) => {
    const hm = new THREE.Mesh(heartGeo, new THREE.MeshStandardMaterial({ color: hCols[i % hCols.length], roughness: 0.45 }));
    hm.position.set(hx, hy, hz);
    hm.rotation.set(i * 0.4, i * 1.1, (i - 2) * 0.25);
    jarGroup.add(hm);
  });
  root.add(jarGroup);
  tagSpot(jarGroup, 'jar', 'Jar of hearts');
  hotspots.push({ id: 'jar', label: 'Jar of hearts', worldPos: new THREE.Vector3(1.45, 2.55, -3.4) });

  // Vintage 3D Radio
  const radioGroup = new THREE.Group();
  radioGroup.position.set(2.9, 1.59, -3.35);
  radioGroup.rotation.y = -0.18;
  const rBody = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.56, 0.48, 4, 0.08), new THREE.MeshStandardMaterial({ color: 0x7EB0A0, roughness: 0.45 }));
  rBody.position.y = 0.28; rBody.castShadow = true; radioGroup.add(rBody);
  const rDial = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.14, 0.04, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0xFFF3C6, emissive: 0xFFD980, emissiveIntensity: 0.35 }));
  rDial.position.set(0.16, 0.34, 0.24); radioGroup.add(rDial);
  const rSpk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.03, 18), new THREE.MeshStandardMaterial({ color: 0x567E72, roughness: 0.85 }));
  rSpk.rotation.x = Math.PI / 2; rSpk.position.set(-0.24, 0.28, 0.24); radioGroup.add(rSpk);
  [0.06, 0.26].forEach(kx => {
    const kn = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 12), matBrass);
    kn.rotation.x = Math.PI / 2; kn.position.set(kx, 0.16, 0.25); radioGroup.add(kn);
  });
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.72, 6), new THREE.MeshStandardMaterial({ color: 0x5A423C, metalness: 0.6 }));
  ant.position.set(0.32, 0.85, -0.05); ant.rotation.z = -0.25; radioGroup.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), new THREE.MeshStandardMaterial({ color: 0xC85B6E }));
  antTip.position.set(0.41, 1.2, -0.05); radioGroup.add(antTip);
  root.add(radioGroup);
  tagSpot(radioGroup, 'radio', 'Our little radio');
  hotspots.push({ id: 'radio', label: 'Little radio', worldPos: new THREE.Vector3(2.9, 2.75, -3.35) });

  // ---- Oak Coffee Table with Wax-Sealed Letters, Steaming Mug & Rose Bud Vase ----
  const tableGroup = new THREE.Group();
  tableGroup.position.set(0.1, 0, 0.3);
  const tTop = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.14, 1.55, 3, 0.04), matWood);
  tTop.position.y = 0.76; tTop.castShadow = true; tTop.receiveShadow = true; tableGroup.add(tTop);
  [[-0.86, -0.58], [0.86, -0.58], [-0.86, 0.58], [0.86, 0.58]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.72, 10), matDarkWood);
    leg.position.set(lx, 0.36, lz); leg.castShadow = true; tableGroup.add(leg);
  });
  // 3 stacked envelopes + glossy wax seal
  [[0, 0.84, 0.05, 0.06, 0xFFFBF4], [0.06, 0.88, 0.1, -0.08, 0xFBF0DC], [-0.04, 0.92, 0.14, 0.12, 0xFFFBF4]].forEach(([ex, ey, ez, rot, col]) => {
    const env = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.032, 0.55, 1, 0.008), new THREE.MeshStandardMaterial({ color: col, roughness: 0.78 }));
    env.position.set(ex, ey, ez); env.rotation.y = rot; env.castShadow = true; tableGroup.add(env);
  });
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.09, 0.025, 14), new THREE.MeshStandardMaterial({ color: 0xC44960, roughness: 0.35 }));
  seal.position.set(-0.04, 0.945, 0.16); tableGroup.add(seal);

  // Bud vase with a sculpted 3D rose
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.28, 14), new THREE.MeshPhysicalMaterial({ color: 0xD8EAE4, roughness: 0.15, clearcoat: 0.9 }));
  vase.position.set(-0.68, 0.97, -0.35); vase.castShadow = true; tableGroup.add(vase);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0x568255 }));
  stem.position.set(-0.68, 1.18, -0.35); tableGroup.add(stem);
  const tableRose = build3DRose(0xC94760, 0.95);
  tableRose.position.set(-0.68, 1.34, -0.35); tableGroup.add(tableRose);

  // Ceramic steaming mug
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.24, 16), new THREE.MeshStandardMaterial({ color: 0xFFFBF4, roughness: 0.25 }));
  mug.position.set(0.68, 0.95, -0.32); mug.castShadow = true; tableGroup.add(mug);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.115, 14), new THREE.MeshStandardMaterial({ color: 0x7A4733, roughness: 0.15 }));
  coffee.rotation.x = -Math.PI / 2; coffee.position.set(0.68, 1.072, -0.32); tableGroup.add(coffee);
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 14), new THREE.MeshStandardMaterial({ color: 0xFFFBF4, roughness: 0.25 }));
  mugHandle.position.set(0.81, 0.95, -0.32); tableGroup.add(mugHandle);
  createSteamPuffs(tableGroup, new THREE.Vector3(0.68, 1.14, -0.32), animations);

  root.add(tableGroup);
  tagSpot(tableGroup, 'letters', 'Letters on the table');
  hotspots.push({ id: 'letters', label: 'Letters for you', worldPos: new THREE.Vector3(0.1, 1.62, 0.3) });

  // ---- Sleeping 3D Cat Mochi (curled up, breathing + perks up & wags tail when petted!) ----
  const catGroup = new THREE.Group();
  catGroup.position.set(2.15, 0.04, 2.05);
  catGroup.rotation.y = -0.55;
  const catMat = new THREE.MeshStandardMaterial({ color: 0x8F8491, roughness: 0.85 });
  const catBelly = new THREE.MeshStandardMaterial({ color: 0xDED6DF, roughness: 0.88 });
  const catPink = new THREE.MeshStandardMaterial({ color: 0xE6A1AE, roughness: 0.75 });

  const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 16), catMat);
  catBody.scale.set(1.25, 0.65, 0.92);
  catBody.position.y = 0.26; catBody.castShadow = true; catBody.receiveShadow = true;
  catGroup.add(catBody);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), catBelly);
  belly.scale.set(1.15, 0.55, 0.85);
  belly.position.set(0.05, 0.18, 0.14); catGroup.add(belly);

  // Head pivot (tilts up happily when petted!)
  const headPivot = new THREE.Group();
  headPivot.position.set(-0.48, 0.29, 0.18);
  const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), catMat);
  catHead.castShadow = true; headPivot.add(catHead);
  [-0.14, 0.14].forEach((ez, idx) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 4), catMat);
    ear.position.set(-0.04, 0.26, ez);
    ear.rotation.set(idx ? 0.2 : -0.2, 0.3, 0.18);
    headPivot.add(ear);
    const inEar = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.13, 4), catPink);
    inEar.position.set(-0.02, 0.24, ez);
    inEar.rotation.copy(ear.rotation);
    headPivot.add(inEar);
  });
  catGroup.add(headPivot);

  // Curled tail pivot (wags happily when petted!)
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0.45, 0.14, 0.0);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.23, -0.02, 0.36),
    new THREE.Vector3(-0.2, -0.03, 0.55),
    new THREE.Vector3(-0.67, -0.03, 0.48)
  ]);
  const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 20, 0.085, 8, false), catMat);
  tail.castShadow = true; tailPivot.add(tail);
  catGroup.add(tailPivot);

  // Tiny 3D floating hearts rising from Mochi when petted!
  const mochiHearts = [];
  const mhGeo = createHeartGeometry(0.085);
  const mhMat = new THREE.MeshStandardMaterial({ color: 0xE67E96, emissive: 0xC85B6E, emissiveIntensity: 0.3, roughness: 0.4 });
  for (let i = 0; i < 3; i++) {
    const h = new THREE.Mesh(mhGeo, mhMat);
    h.visible = false;
    catGroup.add(h);
    mochiHearts.push({ mesh: h, age: 10, phase: i * 0.22 });
  }

  let mochiPetTimer = 0;
  function triggerMochiPet() {
    mochiPetTimer = 3.2;
    mochiHearts.forEach((h, i) => { h.age = -i * 0.22; });
  }

  animations.push((t, dt) => {
    if (mochiPetTimer > 0) {
      mochiPetTimer = Math.max(0, mochiPetTimer - dt);
      const env = Math.sin(Math.min(1, mochiPetTimer / 3.2) * Math.PI);
      catBody.scale.y = 0.65 + env * 0.11 + Math.sin(t * 7) * 0.02;
      headPivot.position.y = 0.29 + env * 0.12;
      headPivot.rotation.z = -env * 0.28 + Math.sin(t * 6) * 0.06;
      tailPivot.rotation.y = Math.sin(t * 14) * 0.22 * env;
      tailPivot.rotation.z = env * 0.18;
    } else {
      catBody.scale.y = 0.65 + Math.sin(t * 1.8) * 0.045;
      headPivot.position.y += (0.29 - headPivot.position.y) * Math.min(1, dt * 5);
      headPivot.rotation.z *= Math.max(0, 1 - dt * 5);
      tailPivot.rotation.y *= Math.max(0, 1 - dt * 5);
      tailPivot.rotation.z *= Math.max(0, 1 - dt * 5);
    }
    mochiHearts.forEach((h, i) => {
      if (h.age < 1.35) {
        h.age += dt;
        if (h.age >= 0 && h.age < 1.35) {
          const p = h.age / 1.35;
          h.mesh.visible = true;
          h.mesh.position.set(-0.35 + (i - 1) * 0.22 + Math.sin(p * 6) * 0.06, 0.72 + p * 0.85, 0.18);
          h.mesh.rotation.y = t * 2.5 + i;
          h.mesh.scale.setScalar(Math.sin(p * Math.PI) * 1.15);
        } else {
          h.mesh.visible = false;
        }
      } else {
        h.mesh.visible = false;
      }
    });
  });

  root.add(catGroup);
  tagSpot(catGroup, 'cat', `Pet ${CONFIG.catName}`);
  hotspots.push({ id: 'cat', label: `Pet ${CONFIG.catName}`, worldPos: new THREE.Vector3(2.15, 0.92, 2.05) });

  // Lived-in Mochi corner: pastel ceramic cat bowl & pink yarn ball!
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(3.25, 0, 1.35);
  const bowlOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 18), new THREE.MeshStandardMaterial({ color: 0x9BC7E3, roughness: 0.25 }));
  bowlOuter.position.y = 0.07; bowlOuter.castShadow = true; bowlGroup.add(bowlOuter);
  const kibble = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 14), new THREE.MeshStandardMaterial({ color: 0x8A5D42, roughness: 0.9 }));
  kibble.position.y = 0.125; bowlGroup.add(kibble);
  root.add(bowlGroup);

  const yarnBall = new THREE.Group();
  yarnBall.position.set(1.25, 0.16, 2.75);
  const yarnMat = new THREE.MeshStandardMaterial({ color: 0xF2A6B8, roughness: 0.92 });
  const ySphere = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), yarnMat);
  ySphere.castShadow = true; yarnBall.add(ySphere);
  [0, 0.9, 1.8].forEach(r => {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.02, 6, 18), yarnMat);
    wrap.rotation.set(r, r * 0.7, 0); yarnBall.add(wrap);
  });
  root.add(yarnBall);

  // Soft warm contact shadows grounding Living Room furniture
  const shSofa = createContactShadow(2.15, 0.95, 0.36); shSofa.position.set(1.65, 0.014, -2.55); root.add(shSofa);
  const shTable = createContactShadow(1.3, 0.85, 0.32); shTable.position.set(0.75, 0.016, 0.35); root.add(shTable);
  const shCat = createContactShadow(0.78, 0.72, 0.28); shCat.position.set(2.15, 0.016, 2.05); root.add(shCat);

  // ---- Hanging Linen Pendant Lamp (Controlled by Living Room Light Switch!) ----
  const lampGroup = new THREE.Group();
  lampGroup.position.set(0.35, 3.85, 0.15);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), matDarkWood);
  cord.position.y = 0.45; lampGroup.add(cord);
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0xF4DFC6, emissive: 0xFFC878, emissiveIntensity: 0.18, roughness: 0.85, side: THREE.DoubleSide });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.44, 0.34, 20, 1, true), shadeMat);
  lampGroup.add(shade);
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xFFFDF4, emissive: 0xFFD480, emissiveIntensity: 0.25 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), bulbMat);
  bulb.position.y = -0.08; lampGroup.add(bulb);
  const roomLight = new THREE.PointLight(0xFFC975, 0, 15, 1.4);
  roomLight.position.y = -0.22;
  roomLight.castShadow = true;
  roomLight.shadow.mapSize.set(512, 512);
  roomLight.shadow.bias = -0.002;
  roomLight.shadow.radius = 3;
  lampGroup.add(roomLight);
  root.add(lampGroup);

  let lightOn = true, lastTod = 'day';
  function syncRoomLight() {
    const night = lastTod === 'night', sunset = lastTod === 'sunset';
    wallSwitch.setOn(lightOn);
    roomLight.intensity = lightOn ? (night ? 4.8 : sunset ? 2.5 : 1.15) : 0;
    bulbMat.emissiveIntensity = lightOn ? (night ? 1.9 : sunset ? 1.2 : 0.7) : 0.02;
    shadeMat.emissiveIntensity = lightOn ? (night ? 0.42 : sunset ? 0.25 : 0.12) : 0;
  }
  function setTimeOfDay(tod) {
    lastTod = tod;
    win.setTimeOfDay(tod);
    syncRoomLight();
  }
  function setRoomLight(on) { lightOn = !!on; syncRoomLight(); }

  return {
    root,
    hotspots,
    fixtures: [
      { id: 'switch_living', icon: '💡', label: 'Living room light switch', worldPos: new THREE.Vector3(0.32, 1.98, -half + 0.14), anchor: backWall },
      { id: 'curtain_living', icon: '🪟', label: 'Pull curtains', worldPos: new THREE.Vector3(-half + 0.24, 3.92, 0.72), anchor: leftWall }
    ],
    cameraPreset: { pos: new THREE.Vector3(8.6, 6.8, 8.8), target: new THREE.Vector3(0, 1.5, 0) },
    update(t, dt, cam) { shell.updateWallCutaway(cam); animations.forEach(fn => fn(t, dt)); },
    setTimeOfDay,
    setWeather(mode) { win.setWeather(mode); },
    setCurtainsClosed(c, imm) { win.setCurtainsClosed(c, imm); },
    setRoomLight,
    triggerMochiPet
  };
}

/* ===========================================================
   ROOM 2: BEDROOM (360° rotatable diorama!)
   =========================================================== */
export function buildBedroom(CONFIG) {
  const shell = createRoomShell({
    floor: '#CBA080', floorLine: '#AA7D5E', slab: '#9B7054',
    wall: '#EDE0E8', wallOut: '#D5C6CF'
  }, { leftWindow: { z: -1.75, y: 2.8, w: 2.05, h: 1.8 } });
  const { root, backWall, leftWall, half } = shell;
  const animations = [];
  const hotspots = [];

  const woodTex = createWoodPlanks('#C99770', '#8D5E3E', [1, 1]);
  const darkWoodTex = createWoodPlanks('#94664B', '#5E3D2B', [1, 1]);
  const quiltTex = createQuiltTexture('#D68295', '#FBE0E6');
  const matWood = new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.03, roughness: 0.68 });
  const matDarkWood = new THREE.MeshStandardMaterial({ map: darkWoodTex.map, roughness: 0.72 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xDFB75E, metalness: 0.78, roughness: 0.22 });

  // ---- Left Wall: 3D Living Window + Curtains, Oval Brass Mirror, Switch, Doorway ----
  const win = createInteriorWindow(2.05, 1.8, 0x9C7CB2, animations, {
    windowSpotId: 'bedwindow', windowLabel: 'Bedroom window',
    curtainSpotId: 'curtain_bedroom', wallOutHex: 0xD5C6CF
  });
  win.group.position.set(-half, 2.8, -1.75);
  win.group.rotation.y = Math.PI / 2;
  leftWall.add(win.group);
  hotspots.push({ id: 'bedwindow', label: 'Bedroom window', worldPos: new THREE.Vector3(-half + 0.35, 3.65, -1.75), anchor: leftWall });

  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(-half + 0.06, 2.25, 0.75);
  mirrorGroup.rotation.y = Math.PI / 2;
  const mFrame = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 12, 32), matBrass);
  mFrame.scale.set(0.68, 1.45, 1); mFrame.castShadow = true; mirrorGroup.add(mFrame);
  const mGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.66, 28),
    new THREE.MeshPhysicalMaterial({ color: 0xE8F3FA, metalness: 0.85, roughness: 0.08, clearcoat: 1 })
  );
  mGlass.scale.set(0.68, 1.45, 1); mGlass.position.z = -0.01; mirrorGroup.add(mGlass);
  leftWall.add(mirrorGroup);
  tagSpot(mirrorGroup, 'mirror', 'Mirror, mirror');
  hotspots.push({ id: 'mirror', label: 'Mirror', worldPos: new THREE.Vector3(-half + 0.35, 3.3, 0.75), anchor: leftWall });

  // Real-life Bedroom Wall Light Switch next to the doorway!
  const wallSwitch = createWallLightSwitch('bedroom', 'Bedroom ceiling light switch');
  wallSwitch.group.position.set(-half + 0.04, 1.65, 1.72);
  wallSwitch.group.rotation.y = Math.PI / 2;
  leftWall.add(wallSwitch.group);

  const livingDoor = createArchedDoorway('living room', 0xB4877B);
  livingDoor.position.set(-half + 0.02, 0, 2.85);
  livingDoor.rotation.y = Math.PI / 2;
  leftWall.add(livingDoor);
  tagNav(livingDoor, 'living', 'Back to living room');

  // ---- Back Wall: Draped 3D Twinkling Fairy Lights ----
  const fairyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.65, 3.85, -half + 0.08),
    new THREE.Vector3(-1.45, 3.45, -half + 0.1),
    new THREE.Vector3(-0.35, 3.72, -half + 0.08),
    new THREE.Vector3(0.75, 3.42, -half + 0.1),
    new THREE.Vector3(1.85, 3.85, -half + 0.08)
  ]);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(fairyCurve, 32, 0.014, 6, false), new THREE.MeshStandardMaterial({ color: 0x6A5058 }));
  backWall.add(wire);
  const fairyBulbs = [];
  for (let i = 1; i <= 11; i++) {
    const pt = fairyCurve.getPoint(i / 12);
    const col = i % 2 ? 0xFFE296 : 0xF7B0C4;
    const bm = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.35, roughness: 0.2 });
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), bm);
    b.position.copy(pt).add(new THREE.Vector3(0, -0.06, 0.02));
    backWall.add(b);
    fairyBulbs.push({ mat: bm, phase: i * 0.7 });
  }
  animations.push((t) => {
    fairyBulbs.forEach(fb => { fb.mat.emissiveIntensity = 0.75 + 0.9 * (0.5 + 0.5 * Math.sin(t * 2.4 + fb.phase)); });
  });

  // ---- Lilac Braided Rug & Cozy Pink Slippers ----
  const rug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.0, 2.04, 0.04, 36),
    new THREE.MeshStandardMaterial({ map: createBraidedRug('#FAF2F7', '#C8A0C9', '#E6D4E5'), roughness: 0.95 })
  );
  rug.position.set(0.35, 0.02, 1.55); rug.receiveShadow = true; root.add(rug);

  const slipMat = new THREE.MeshStandardMaterial({ color: 0xE79BB0, roughness: 0.9 });
  [[1.45, 1.85, 0.15], [1.65, 2.22, -0.08]].forEach(([sx, sz, rot]) => {
    const sl = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.24, 6, 10), slipMat);
    sl.rotation.set(Math.PI / 2, rot, Math.PI / 2);
    sl.scale.set(1, 1, 0.55);
    sl.position.set(sx, 0.08, sz); sl.castShadow = true; root.add(sl);
  });

  // ---- Cozy 3D Quilted Bed ----
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-0.65, 0, -1.75);
  const headB = new THREE.Mesh(new RoundedBoxGeometry(3.15, 2.1, 0.22, 3, 0.06), matDarkWood);
  headB.position.set(0, 1.05, -2.05); headB.castShadow = true; headB.receiveShadow = true; bedGroup.add(headB);
  const bedFrame = new THREE.Mesh(new RoundedBoxGeometry(3.1, 0.55, 4.05, 3, 0.05), matDarkWood);
  bedFrame.position.set(0, 0.36, 0); bedFrame.castShadow = true; bedFrame.receiveShadow = true; bedGroup.add(bedFrame);
  const mattress = new THREE.Mesh(new RoundedBoxGeometry(2.92, 0.42, 3.85, 4, 0.12), new THREE.MeshStandardMaterial({ color: 0xFFFBF6, roughness: 0.85 }));
  mattress.position.set(0, 0.78, 0.02); mattress.castShadow = true; mattress.receiveShadow = true; bedGroup.add(mattress);
  const duvet = new THREE.Mesh(
    new RoundedBoxGeometry(3.04, 0.34, 2.68, 4, 0.13),
    new THREE.MeshStandardMaterial({ map: quiltTex.map, bumpMap: quiltTex.bumpMap, bumpScale: 0.035, roughness: 0.86 })
  );
  duvet.position.set(0, 0.88, 0.65); duvet.castShadow = true; duvet.receiveShadow = true; bedGroup.add(duvet);
  const foldThrow = new THREE.Mesh(new RoundedBoxGeometry(3.08, 0.14, 0.52, 3, 0.06), new THREE.MeshStandardMaterial({ color: 0xF5E5D6, roughness: 0.9 }));
  foldThrow.position.set(0, 1.03, -0.45); foldThrow.castShadow = true; bedGroup.add(foldThrow);
  // Two plump rounded pillows
  [-0.68, 0.68].forEach(px => {
    const pil = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.3, 0.72, 4, 0.12), new THREE.MeshStandardMaterial({ color: 0xFFFBF6, roughness: 0.88 }));
    pil.position.set(px, 1.12, -1.35); pil.rotation.x = 0.18; pil.castShadow = true; bedGroup.add(pil);
  });
  root.add(bedGroup);
  tagSpot(bedGroup, 'bed', 'Sweet dreams');
  hotspots.push({ id: 'bed', label: 'Cozy bed', worldPos: new THREE.Vector3(-1.35, 1.48, -0.4) });

  // ---- Sculpted 3D Plush Cinnamoroll (sitting on right pillow, separate clickable object!) ----
  const cinna = new THREE.Group();
  cinna.position.set(0.05, 1.24, -2.75);
  cinna.rotation.y = 0.22;

  const whiteFur = new THREE.MeshStandardMaterial({ color: 0xFFFDFB, roughness: 0.86 });
  const blueEyeMat = new THREE.MeshStandardMaterial({ color: 0x459EE0, roughness: 0.18 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xFFFFFF });
  const blushMat = new THREE.MeshStandardMaterial({ color: 0xF7A0B5, roughness: 0.8 });
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x7A4B56, roughness: 0.6 });
  const bowMat = new THREE.MeshStandardMaterial({ color: 0x8AC9F4, roughness: 0.5 });

  // Chubby plush body
  const cTorso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), whiteFur);
  cTorso.scale.set(1.0, 0.96, 0.88);
  cTorso.position.y = 0.22;
  cTorso.castShadow = true;
  cinna.add(cTorso);

  // Iconic wide, chubby oval Cinnamoroll head
  const cHead = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), whiteFur);
  cHead.scale.set(1.26, 0.9, 0.95);
  cHead.position.y = 0.61;
  cHead.castShadow = true;
  cinna.add(cHead);

  // Signature LONG floppy drooping ears (gentle bobbing animation!)
  const earPivots = [];
  [-1, 1].forEach(side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.27, 0.66, -0.02);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.18, -0.06, 0.03),
      new THREE.Vector3(side * 0.34, -0.22, 0.06),
      new THREE.Vector3(side * 0.46, -0.18, 0.07)
    ]);
    const earTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.092, 10, false), whiteFur);
    earTube.scale.set(1, 0.82, 0.56);
    earTube.castShadow = true;
    pivot.add(earTube);
    // Soft rounded plush ear tip
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), whiteFur);
    tip.scale.set(1.22, 0.82, 0.56);
    tip.position.set(side * 0.47, -0.18 * 0.82, 0.07 * 0.56);
    tip.castShadow = true;
    pivot.add(tip);
    cinna.add(pivot);
    earPivots.push({ pivot, side });
  });

  // Cute baby-blue ribbon bow perched at the base of the left ear
  const bow = new THREE.Group();
  bow.position.set(-0.24, 0.78, 0.08);
  bow.rotation.set(0.1, 0.25, 0.38);
  [-1, 1].forEach(s => {
    const loop = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), bowMat);
    loop.scale.set(1.25, 0.8, 0.5);
    loop.position.x = s * 0.065;
    loop.rotation.z = s * 0.22;
    bow.add(loop);
  });
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), bowMat);
  bow.add(knot);
  cinna.add(bow);

  // Signature sky-blue oval eyes with white sparkle catchlights & rosy blush cheeks
  [-1, 1].forEach(side => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), blueEyeMat);
    eye.scale.set(0.82, 1.15, 0.42);
    eye.position.set(side * 0.12, 0.625, 0.25);
    cinna.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), shineMat);
    shine.position.set(side * 0.12 - 0.012, 0.646, 0.268);
    cinna.add(shine);

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), blushMat);
    blush.scale.set(1.35, 0.68, 0.3);
    blush.position.set(side * 0.205, 0.565, 0.232);
    cinna.add(blush);

    // Cute smiling 'w' mouth halves
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.0085, 6, 12, Math.PI), mouthMat);
    smile.rotation.z = Math.PI;
    smile.position.set(side * 0.024, 0.578, 0.262);
    cinna.add(smile);
  });

  // Stubby white arms & feet
  [-0.21, 0.21].forEach((ax, i) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.13, 6, 10), whiteFur);
    arm.position.set(ax, 0.3, 0.13);
    arm.rotation.set(0.85, 0, i ? 0.5 : -0.5);
    arm.castShadow = true;
    cinna.add(arm);

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.12, 6, 10), whiteFur);
    foot.position.set(ax * 0.68, 0.09, 0.18);
    foot.rotation.x = Math.PI / 2;
    foot.castShadow = true;
    cinna.add(foot);
  });

  // Signature curled cinnamon-roll tail on his back (visible when rotating 360°!)
  const tailPts = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18) * Math.PI * 2.6;
    const r = 0.02 + (i / 18) * 0.095;
    tailPts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, -0.015 * (i / 18)));
  }
  const cinnaTail = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 24, 0.036, 8, false),
    whiteFur
  );
  cinnaTail.position.set(0, 0.2, -0.23);
  cinnaTail.castShadow = true;
  cinna.add(cinnaTail);

  // Hugging a rosy heart
  const cinnaHeart = new THREE.Mesh(createHeartGeometry(0.13), new THREE.MeshStandardMaterial({ color: 0xE67E96, roughness: 0.42 }));
  cinnaHeart.position.set(0, 0.27, 0.26);
  cinna.add(cinnaHeart);

  let cinnaHugTimer = 0;
  function triggerCinnaHug() { cinnaHugTimer = 2.4; }

  animations.push((t, dt) => {
    if (cinnaHugTimer > 0) {
      cinnaHugTimer = Math.max(0, cinnaHugTimer - dt);
      const env = Math.sin(Math.min(1, cinnaHugTimer / 2.4) * Math.PI);
      cinna.position.y = 1.24 + Math.abs(Math.sin(t * 10)) * 0.14 * env;
      cTorso.scale.y = 0.96 + env * 0.08;
      earPivots.forEach(({ pivot, side }) => {
        pivot.rotation.z = (0.28 * env + Math.sin(t * 14) * 0.24 * env) * side;
      });
    } else {
      cinna.position.y += (1.24 - cinna.position.y) * Math.min(1, dt * 6);
      cTorso.scale.y = 0.96 + Math.sin(t * 2.1) * 0.03;
      earPivots.forEach(({ pivot, side }) => {
        pivot.rotation.z = Math.sin(t * 2.1) * 0.055 * side;
      });
    }
  });

  root.add(cinna);
  tagSpot(cinna, 'teddy', 'Hug Cinnamoroll');
  hotspots.push({ id: 'teddy', label: 'Cinnamoroll', worldPos: new THREE.Vector3(0.05, 2.25, -2.75) });

  // ---- Nightstand & Ceramic Bedside Lamp (Toggleable 3D light!) ----
  const nsGroup = new THREE.Group();
  nsGroup.position.set(1.65, 0, -3.4);
  const nsBody = new THREE.Mesh(new RoundedBoxGeometry(1.05, 1.05, 0.95, 3, 0.05), matWood);
  nsBody.position.y = 0.6; nsBody.castShadow = true; nsBody.receiveShadow = true; nsGroup.add(nsBody);
  const nsDrawer = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.36, 0.05, 2, 0.02), matWood);
  nsDrawer.position.set(0, 0.82, 0.48); nsGroup.add(nsDrawer);
  const nsKnob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), matBrass);
  nsKnob.position.set(0, 0.82, 0.53); nsGroup.add(nsKnob);
  root.add(nsGroup);

  const lampGroup = new THREE.Group();
  lampGroup.position.set(1.65, 1.12, -3.4);
  const lBase = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), new THREE.MeshStandardMaterial({ color: 0xE5D4C6, roughness: 0.35 }));
  lBase.scale.set(1, 1.25, 1); lBase.position.y = 0.24; lBase.castShadow = true; lampGroup.add(lBase);
  const lShadeMat = new THREE.MeshStandardMaterial({ color: 0xFFE6A8, emissive: 0xFFC566, emissiveIntensity: 0.8, roughness: 0.75, side: THREE.DoubleSide });
  const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 0.42, 20, 1, true), lShadeMat);
  lShade.position.y = 0.68; lShade.castShadow = true; lampGroup.add(lShade);
  const bedLampLight = new THREE.PointLight(0xFFC872, 2.8, 12, 1.5);
  bedLampLight.position.y = 0.72; bedLampLight.castShadow = true;
  lampGroup.add(bedLampLight);
  root.add(lampGroup);
  tagSpot(lampGroup, 'lamp', 'Toggle bedside lamp');
  hotspots.push({ id: 'lamp', label: 'Bedside lamp', worldPos: new THREE.Vector3(1.65, 2.25, -3.4) });

  // ---- Tall Wooden Bookshelf & Protruding Rose Diary ----
  const shelfGroup = new THREE.Group();
  shelfGroup.position.set(3.25, 0, -3.55);
  const shBack = new THREE.Mesh(new RoundedBoxGeometry(1.42, 3.65, 0.1, 2, 0.02), matDarkWood);
  shBack.position.set(0, 1.825, -0.38); shBack.castShadow = true; shelfGroup.add(shBack);
  [-0.68, 0.68].forEach(sx => {
    const side = new THREE.Mesh(new RoundedBoxGeometry(0.1, 3.65, 0.86, 2, 0.02), matWood);
    side.position.set(sx, 1.825, 0); side.castShadow = true; shelfGroup.add(side);
  });
  const bookCols = [0x7FB2CC, 0xECC472, 0xA989BD, 0x82B6A3, 0xDF8E9F, 0xD9A984];
  [0.12, 1.0, 1.88, 2.76, 3.6].forEach((sy, rIdx) => {
    const plank = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.1, 0.82, 2, 0.02), matWood);
    plank.position.set(0, sy, 0); plank.receiveShadow = true; shelfGroup.add(plank);
    if (rIdx < 4) {
      let bx = -0.54;
      for (let i = 0; i < 6; i++) {
        const bw = 0.12 + ((i + rIdx) % 3) * 0.03;
        const bh = 0.48 + ((i * 2 + rIdx) % 3) * 0.11;
        const bk = new THREE.Mesh(new RoundedBoxGeometry(bw, bh, 0.52, 1, 0.015), new THREE.MeshStandardMaterial({ color: bookCols[(i + rIdx) % 6], roughness: 0.72 }));
        bk.position.set(bx + bw / 2, sy + 0.05 + bh / 2, -0.05);
        bk.castShadow = true;
        shelfGroup.add(bk);
        bx += bw + 0.025;
      }
    }
  });
  // Protruding rose-leather Diary on top shelf with sculpted white heart
  const diaryMesh = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.14, 0.56, 2, 0.025), new THREE.MeshStandardMaterial({ color: 0xC85B6E, roughness: 0.52 }));
  diaryMesh.position.set(-0.08, 2.9, 0.22); diaryMesh.rotation.y = 0.16; diaryMesh.castShadow = true; shelfGroup.add(diaryMesh);
  const dHeart = new THREE.Mesh(createHeartGeometry(0.08), new THREE.MeshStandardMaterial({ color: 0xFFFBF5 }));
  dHeart.rotation.x = -Math.PI / 2; dHeart.position.set(-0.08, 2.98, 0.22); shelfGroup.add(dHeart);

  root.add(shelfGroup);
  tagSpot(shelfGroup, 'diary', 'Our diary on the bookshelf');
  hotspots.push({ id: 'diary', label: 'Our diary', worldPos: new THREE.Vector3(3.18, 3.15, -3.25) });

  // Soft warm contact shadows grounding Bedroom furniture
  const shBed = createContactShadow(2.15, 2.55, 0.36); shBed.position.set(-0.65, 0.014, -1.75); root.add(shBed);
  const shNs = createContactShadow(0.76, 0.72, 0.32); shNs.position.set(1.65, 0.014, -3.4); root.add(shNs);
  const shShelf = createContactShadow(0.98, 0.65, 0.32); shShelf.position.set(3.25, 0.014, -3.55); root.add(shShelf);

  // ---- Overhead Warm Frosted-Glass Bedroom Ceiling Globe (Controlled by Bedroom Wall Switch!) ----
  const ceilGroup = new THREE.Group();
  ceilGroup.position.set(0.15, 3.95, 0.25);
  const cCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.75, 6), matBrass);
  cCord.position.y = 0.38; ceilGroup.add(cCord);
  const cCap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 12), matBrass);
  cCap.position.y = 0.06; ceilGroup.add(cCap);
  const cGlobeMat = new THREE.MeshStandardMaterial({ color: 0xFFF8EE, emissive: 0xFFD995, emissiveIntensity: 0.55, roughness: 0.35 });
  const cGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), cGlobeMat);
  cGlobe.position.y = -0.14; ceilGroup.add(cGlobe);
  const ceilLight = new THREE.PointLight(0xFFD69A, 0, 15, 1.45);
  ceilLight.position.y = -0.35; ceilLight.castShadow = true;
  ceilLight.shadow.mapSize.set(512, 512); ceilLight.shadow.bias = -0.002; ceilLight.shadow.radius = 3;
  ceilGroup.add(ceilLight);
  root.add(ceilGroup);

  bedLampLight.shadow.mapSize.set(512, 512);
  bedLampLight.shadow.bias = -0.002;
  bedLampLight.shadow.radius = 3;

  let lampOn = true;
  let roomLightOn = true;
  let lastTod = 'day';
  function syncLamp() {
    const night = lastTod === 'night', sunset = lastTod === 'sunset';
    wallSwitch.setOn(roomLightOn);
    bedLampLight.intensity = lampOn ? (night ? 3.8 : sunset ? 2.4 : 0.9) : 0;
    lShadeMat.emissiveIntensity = lampOn ? (night ? 1.5 : 0.75) : 0.05;
    lShadeMat.color.setHex(lampOn ? 0xFFE6A8 : 0xC9B9C4);
    ceilLight.intensity = roomLightOn ? (night ? 3.4 : sunset ? 1.85 : 0.9) : 0;
    cGlobeMat.emissiveIntensity = roomLightOn ? (night ? 1.65 : sunset ? 1.1 : 0.65) : 0.03;
  }
  function setTimeOfDay(tod) {
    lastTod = tod;
    win.setTimeOfDay(tod);
    syncLamp();
  }
  function setLampOn(on) { lampOn = on; syncLamp(); }
  function setRoomLight(on) { roomLightOn = !!on; syncLamp(); }

  return {
    root,
    hotspots,
    fixtures: [
      { id: 'switch_bedroom', icon: '💡', label: 'Bedroom ceiling light switch', worldPos: new THREE.Vector3(-half + 0.16, 1.98, 1.72), anchor: leftWall },
      { id: 'curtain_bedroom', icon: '🪟', label: 'Pull curtains', worldPos: new THREE.Vector3(-half + 0.24, 3.92, -0.72), anchor: leftWall }
    ],
    cameraPreset: { pos: new THREE.Vector3(8.6, 6.8, 8.8), target: new THREE.Vector3(0, 1.5, 0) },
    update(t, dt, cam) { shell.updateWallCutaway(cam); animations.forEach(fn => fn(t, dt)); },
    setTimeOfDay,
    setWeather(mode) { win.setWeather(mode); },
    setCurtainsClosed(c, imm) { win.setCurtainsClosed(c, imm); },
    setRoomLight,
    setLampOn,
    triggerCinnaHug
  };
}

/* ===========================================================
   ROOM 3: COZY KITCHEN (360° rotatable diorama!)
   =========================================================== */
export function buildKitchen(CONFIG) {
  const shell = createRoomShell({
    floor: '#D5B28C', floorLine: '#B6906A', slab: '#A27F5E',
    wall: '#E2E9DC', wallOut: '#CBD4C4'
  }, { leftWindow: { z: -1.25, y: 2.85, w: 2.3, h: 1.8 } });
  const { root, backWall, leftWall, half } = shell;
  const animations = [];
  const hotspots = [];

  const woodTex = createWoodPlanks('#D3A47A', '#966845', [1, 1]);
  const darkWoodTex = createWoodPlanks('#8F6144', '#5C3C28', [1, 1]);
  const tileTex = createSubwayTiles([3.4, 1.2]);
  const matWood = new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.03, roughness: 0.65 });
  const matDarkWood = new THREE.MeshStandardMaterial({ map: darkWoodTex.map, roughness: 0.72 });
  const matSage = new THREE.MeshStandardMaterial({ color: 0x8CA788, roughness: 0.72 });
  const matMarble = new THREE.MeshStandardMaterial({ color: 0xFAF4EC, roughness: 0.28, metalness: 0.05 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xE5BC64, metalness: 0.75, roughness: 0.25 });

  // ---- Left Wall: 3D Living Window + Curtains, Growing 3D Rose Plant, Light Switch & Doorway ----
  const win = createInteriorWindow(2.3, 1.8, 0xD48768, animations, {
    windowSpotId: 'kitchenwindow', windowLabel: 'Kitchen window',
    curtainSpotId: 'curtain_kitchen', wallOutHex: 0xCBD4C4
  });
  win.group.position.set(-half, 2.85, -1.25);
  win.group.rotation.y = Math.PI / 2;
  leftWall.add(win.group);

  // Real-life Kitchen Wall Light Switch next to the doorway!
  const wallSwitch = createWallLightSwitch('kitchen', 'Kitchen light switch');
  wallSwitch.group.position.set(-half + 0.04, 1.65, 1.72);
  wallSwitch.group.rotation.y = Math.PI / 2;
  leftWall.add(wallSwitch.group);

  // Oak windowsill shelf holding our Growing 3D Rose Plant (grows with days together!)
  const plantShelf = new THREE.Mesh(new RoundedBoxGeometry(0.65, 0.12, 1.35, 2, 0.03), matWood);
  plantShelf.position.set(-half + 0.34, 1.62, -1.25);
  plantShelf.castShadow = true; plantShelf.receiveShadow = true;
  leftWall.add(plantShelf);

  const plantGroup = new THREE.Group();
  plantGroup.position.set(-half + 0.38, 1.68, -1.25);
  const start = new Date(CONFIG.startYear, CONFIG.startMonth - 1, CONFIG.startDay);
  const days = Math.max(0, Math.floor((Date.now() - start.getTime()) / 86400000));
  const stage = days >= 180 ? 3 : days >= 60 ? 2 : days >= 14 ? 1 : 0;

  const pPot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 14), new THREE.MeshStandardMaterial({ color: 0xC87A5E, roughness: 0.78 }));
  pPot.position.y = 0.17; pPot.castShadow = true; plantGroup.add(pPot);
  const pRim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), new THREE.MeshStandardMaterial({ color: 0xC87A5E, roughness: 0.78 }));
  pRim.rotation.x = Math.PI / 2; pRim.position.y = 0.34; plantGroup.add(pRim);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), new THREE.MeshStandardMaterial({ color: 0x5A3F32, roughness: 0.95 }));
  soil.rotation.x = -Math.PI / 2; soil.position.y = 0.33; plantGroup.add(soil);

  const foliage = new THREE.Group();
  foliage.position.y = 0.34;
  const leafA = new THREE.MeshStandardMaterial({ color: 0x528055, roughness: 0.8 });
  const leafB = new THREE.MeshStandardMaterial({ color: 0x77A870, roughness: 0.78 });
  if (stage === 0) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 6), leafA);
    stem.position.y = 0.11; foliage.add(stem);
    [-1, 1].forEach(s => {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), leafB);
      l.scale.set(1.4, 0.45, 0.7); l.position.set(s * 0.08, 0.22, 0); l.rotation.z = s * 0.35; foliage.add(l);
    });
  } else {
    const leafCount = stage === 1 ? 5 : 8;
    for (let i = 0; i < leafCount; i++) {
      const a = (i / leafCount) * Math.PI * 2;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), i % 2 ? leafB : leafA);
      lf.scale.set(0.65, 1.5, 0.35);
      lf.position.set(Math.cos(a) * 0.14, 0.18 + (i % 2) * 0.1, Math.sin(a) * 0.14);
      lf.rotation.set(Math.sin(a) * 0.4, -a, -Math.cos(a) * 0.4);
      foliage.add(lf);
    }
    if (stage >= 2) {
      const r1 = build3DRose(0xE88296, 0.95); r1.position.set(0, 0.46, 0); foliage.add(r1);
    }
    if (stage >= 3) {
      const r2 = build3DRose(0xC94760, 0.85); r2.position.set(-0.16, 0.35, 0.12); foliage.add(r2);
      const r3 = build3DRose(0xF4B09C, 0.82); r3.position.set(0.15, 0.34, -0.1); foliage.add(r3);
    }
  }
  plantGroup.add(foliage);

  // Sparkling 3D watering droplets for live Water the Rose Plant reaction!
  const dropGeo = new THREE.SphereGeometry(0.024, 8, 6);
  const dropMat = new THREE.MeshStandardMaterial({
    color: 0x9AD8F8, emissive: 0x62B8EE, emissiveIntensity: 0.45, roughness: 0.15, transparent: true, opacity: 0.9
  });
  const waterDrops = [];
  for (let i = 0; i < 14; i++) {
    const dm = new THREE.Mesh(dropGeo, dropMat);
    dm.scale.set(0.85, 1.45, 0.85);
    dm.visible = false;
    plantGroup.add(dm);
    const angle = (i / 14) * Math.PI * 2 + (i % 3) * 0.35;
    const rad = 0.04 + (i % 4) * 0.045;
    waterDrops.push({
      mesh: dm,
      ox: Math.cos(angle) * rad,
      oz: Math.sin(angle) * rad,
      startY: 0.85 + (i % 5) * 0.09,
      speed: 0.95 + (i % 3) * 0.25
    });
  }
  let waterTimer = 0;
  function triggerWaterPlant() {
    waterTimer = 2.4;
    waterDrops.forEach(d => {
      d.mesh.visible = true;
      d.mesh.position.set(d.ox, d.startY, d.oz);
    });
  }
  animations.push((t, dt) => {
    foliage.rotation.y = Math.sin(t * 1.1) * 0.06;
    if (waterTimer > 0) {
      waterTimer = Math.max(0, waterTimer - dt);
      const bounce = 1 + Math.sin(waterTimer * 13) * 0.11 * Math.min(1, waterTimer);
      foliage.scale.setScalar(bounce);
      waterDrops.forEach(d => {
        d.mesh.position.y -= dt * d.speed;
        if (d.mesh.position.y < 0.34) {
          if (waterTimer > 0.45) d.mesh.position.y = d.startY;
          else d.mesh.visible = false;
        }
      });
      if (waterTimer <= 0) {
        foliage.scale.setScalar(1);
        waterDrops.forEach(d => { d.mesh.visible = false; });
      }
    }
  });
  leftWall.add(plantGroup);
  tagSpot(plantGroup, 'plant', 'Our growing rose plant');
  hotspots.push({ id: 'plant', label: 'Growing rose plant', worldPos: new THREE.Vector3(-half + 0.45, 2.48, -1.25), anchor: leftWall });

  const livingDoor = createArchedDoorway('living room', 0xB4877B);
  livingDoor.position.set(-half + 0.02, 0, 2.85);
  livingDoor.rotation.y = Math.PI / 2;
  leftWall.add(livingDoor);
  tagNav(livingDoor, 'living', 'Back to living room');

  // ---- Back Wall: Subway Tile Backsplash, Spice Shelf, Hanging Copper Pans & Chalkboard Menu ----
  const splash = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 1.18),
    new THREE.MeshStandardMaterial({ map: tileTex.map, bumpMap: tileTex.bumpMap, bumpScale: 0.025, roughness: 0.35 })
  );
  splash.position.set(-1.05, 2.02, -half + 0.025);
  backWall.add(splash);

  // Floating oak spice shelf + pastel canisters
  const spiceShelf = new THREE.Mesh(new RoundedBoxGeometry(2.05, 0.1, 0.42, 2, 0.02), matWood);
  spiceShelf.position.set(-2.05, 2.95, -half + 0.22); spiceShelf.castShadow = true; backWall.add(spiceShelf);
  [[-2.6, 0xF2C4CE, 0.34], [-2.05, 0xBCD4BE, 0.3], [-1.5, 0xF4DEB0, 0.38]].forEach(([cx, col, ch]) => {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, ch, 14), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35 }));
    jar.position.set(cx, 3.0 + ch / 2, -half + 0.24); jar.castShadow = true; backWall.add(jar);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.05, 14), matDarkWood);
    lid.position.set(cx, 3.0 + ch + 0.025, -half + 0.24); backWall.add(lid);
  });

  // Lived-in micro-detail: Hanging copper pan rack below the spice shelf!
  const matIron = new THREE.MeshStandardMaterial({ color: 0x3D3534, metalness: 0.7, roughness: 0.4 });
  const matCopper = new THREE.MeshStandardMaterial({ color: 0xD47B52, metalness: 0.82, roughness: 0.24 });
  const matSteel = new THREE.MeshStandardMaterial({ color: 0xDCE1E5, metalness: 0.78, roughness: 0.26 });
  const panRack = new THREE.Group();
  panRack.position.set(-2.05, 2.66, -half + 0.1);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.65, 8), matIron);
  rail.rotation.z = Math.PI / 2; panRack.add(rail);
  [-0.78, 0.78].forEach(bx => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 8), matIron);
    br.rotation.x = Math.PI / 2; br.position.set(bx, 0, -0.045); panRack.add(br);
  });
  [[-0.5, 0.21, 0.26], [0, 0.17, 0.22], [0.46, 0.135, 0.18]].forEach(([px, pr, hLen]) => {
    const pGroup = new THREE.Group();
    pGroup.position.set(px, -0.02, 0.01);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 12, Math.PI * 1.4), matIron);
    pGroup.add(hook);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, hLen, 8), matBrass);
    handle.position.set(0, -hLen / 2 - 0.02, 0); pGroup.add(handle);
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(pr, pr * 0.88, 0.065, 18), matCopper);
    pan.rotation.x = Math.PI / 2;
    pan.position.set(0, -hLen - pr - 0.01, 0.015); pan.castShadow = true; pGroup.add(pan);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(pr * 0.84, 16), matSteel);
    inner.position.set(0, -hLen - pr - 0.01, 0.05); pGroup.add(inner);
    panRack.add(pGroup);
  });
  backWall.add(panRack);

  // 3D Chalkboard Menu ("What should we eat?")
  const menuGroup = new THREE.Group();
  menuGroup.position.set(0.35, 3.35, -half + 0.06);
  const mFrame = new THREE.Mesh(new RoundedBoxGeometry(1.56, 1.18, 0.09, 2, 0.02), matDarkWood);
  mFrame.castShadow = true; menuGroup.add(mFrame);
  const mBoard = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.0), new THREE.MeshStandardMaterial({ map: createChalkboardTexture(), roughness: 0.9 }));
  mBoard.position.z = 0.05; menuGroup.add(mBoard);
  backWall.add(menuGroup);
  tagSpot(menuGroup, 'menu', 'What should we eat?');
  hotspots.push({ id: 'menu', label: 'Menu spinner', worldPos: new THREE.Vector3(0.35, 3.85, -half + 0.32), anchor: backWall });

  // ---- Sage Cottage Cabinetry, Stovetop & Steaming Pastel Kettle ----
  const counter = new THREE.Group();
  counter.position.set(-1.05, 0, -3.45);
  const cBase = new THREE.Mesh(new RoundedBoxGeometry(4.4, 1.38, 1.38, 2, 0.04), matSage);
  cBase.position.y = 0.69; cBase.castShadow = true; cBase.receiveShadow = true; counter.add(cBase);
  const cTop = new THREE.Mesh(new RoundedBoxGeometry(4.52, 0.12, 1.48, 2, 0.03), matMarble);
  cTop.position.y = 1.44; cTop.castShadow = true; cTop.receiveShadow = true; counter.add(cTop);
  [-1.4, 0, 1.4].forEach(dx => {
    const dr = new THREE.Mesh(new RoundedBoxGeometry(1.22, 1.06, 0.05, 2, 0.02), matSage);
    dr.position.set(dx, 0.68, 0.7); counter.add(dr);
    const pull = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), matBrass);
    pull.position.set(dx, 0.96, 0.75); counter.add(pull);
  });
  root.add(counter);

  // Lived-in micro-detail: Wooden fruit bowl with apples & oranges on the marble counter!
  const fruitBowl = new THREE.Group();
  fruitBowl.position.set(-2.52, 1.5, -3.35);
  const bowlShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 18, 12, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
    new THREE.MeshStandardMaterial({ color: 0x9C6B49, roughness: 0.58, side: THREE.DoubleSide })
  );
  bowlShell.scale.set(1, 0.68, 1); bowlShell.position.y = 0.22; bowlShell.castShadow = true; fruitBowl.add(bowlShell);
  const fGeo = new THREE.SphereGeometry(0.095, 12, 10);
  const appleRed = new THREE.MeshStandardMaterial({ color: 0xD24A4E, roughness: 0.28 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xF08C34, roughness: 0.48 });
  const pearGreen = new THREE.MeshStandardMaterial({ color: 0xA4BE62, roughness: 0.42 });
  [
    [-0.12, 0.17, 0.06, appleRed], [0.11, 0.17, 0.08, orangeMat],
    [0.01, 0.17, -0.11, pearGreen], [-0.04, 0.25, 0.02, appleRed], [0.12, 0.23, -0.04, orangeMat]
  ].forEach(([fx, fy, fz, mat]) => {
    const fr = new THREE.Mesh(fGeo, mat);
    fr.position.set(fx, fy, fz); fr.castShadow = true; fruitBowl.add(fr);
  });
  root.add(fruitBowl);

  // Stovetop + Sculpted Enamel Kettle (Interactive!)
  const kettleGroup = new THREE.Group();
  kettleGroup.position.set(-0.95, 1.5, -3.45);
  const stove = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.05, 1.05, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x3D3A3E, roughness: 0.4 }));
  stove.position.y = 0.025; kettleGroup.add(stove);
  [-0.35, 0.35].forEach(bx => {
    const burn = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 8, 18), new THREE.MeshStandardMaterial({ color: 0x242124, metalness: 0.5 }));
    burn.rotation.x = Math.PI / 2; burn.position.set(bx, 0.055, 0); kettleGroup.add(burn);
  });
  const kMat = new THREE.MeshStandardMaterial({ color: 0xD9747F, roughness: 0.2, metalness: 0.12 });
  const kBody = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 16), kMat);
  kBody.scale.set(1, 0.82, 1); kBody.position.set(-0.32, 0.28, 0); kBody.castShadow = true; kettleGroup.add(kBody);
  const kLid = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), new THREE.MeshStandardMaterial({ color: 0xFFF8EE, roughness: 0.3 }));
  kLid.position.set(-0.32, 0.56, 0); kettleGroup.add(kLid);
  const kHandle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 18, Math.PI), new THREE.MeshStandardMaterial({ color: 0x4A3832, roughness: 0.6 }));
  kHandle.position.set(-0.32, 0.42, 0); kettleGroup.add(kHandle);
  const kSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.28, 10), kMat);
  kSpout.position.set(0.0, 0.38, 0); kSpout.rotation.z = -0.68; kettleGroup.add(kSpout);
  createSteamPuffs(kettleGroup, new THREE.Vector3(0.11, 0.52, 0), animations);
  root.add(kettleGroup);
  tagSpot(kettleGroup, 'tea', 'Brew a warm drink');
  hotspots.push({ id: 'tea', label: 'Kettle & tea', worldPos: new THREE.Vector3(-0.95, 2.45, -3.45) });

  // ---- Retro Rounded Pastel Fridge with Magnets & Bucket List ----
  const fridgeGroup = new THREE.Group();
  fridgeGroup.position.set(2.55, 0, -3.35);
  const fMat = new THREE.MeshStandardMaterial({ color: 0xDAE7DF, roughness: 0.22, metalness: 0.1 });
  const fChrome = new THREE.MeshStandardMaterial({ color: 0xCFD8DC, metalness: 0.85, roughness: 0.18 });
  const fBody = new THREE.Mesh(new RoundedBoxGeometry(1.75, 3.35, 1.45, 5, 0.18), fMat);
  fBody.position.y = 1.68; fBody.castShadow = true; fBody.receiveShadow = true; fridgeGroup.add(fBody);
  const fSeam = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.03, 0.04), new THREE.MeshStandardMaterial({ color: 0x9FB1A6 }));
  fSeam.position.set(0, 2.25, 0.72); fridgeGroup.add(fSeam);
  [2.72, 1.65].forEach((hy, idx) => {
    const h = new THREE.Mesh(new RoundedBoxGeometry(0.08, idx ? 0.68 : 0.46, 0.1, 2, 0.03), fChrome);
    h.position.set(-0.62, hy, 0.75); h.castShadow = true; fridgeGroup.add(h);
  });
  // Pinned bucket list paper + 3D heart magnets on fridge door
  const listPaper = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.58, 0.02, 1, 0.008), new THREE.MeshStandardMaterial({ color: 0xFFF9EE, roughness: 0.85 }));
  listPaper.position.set(0.18, 2.75, 0.735); fridgeGroup.add(listPaper);
  const mHeartGeo = createHeartGeometry(0.085);
  [[0.18, 3.0, 0xC85B6E], [0.05, 1.85, 0xE695A4], [0.42, 1.55, 0xF2C45A]].forEach(([mx, my, col]) => {
    const mh = new THREE.Mesh(mHeartGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.4 }));
    mh.position.set(mx, my, 0.75); fridgeGroup.add(mh);
  });
  root.add(fridgeGroup);
  tagSpot(fridgeGroup, 'fridge', 'Our bucket list');
  hotspots.push({ id: 'fridge', label: 'Bucket list fridge', worldPos: new THREE.Vector3(2.55, 3.72, -3.35) });

  // ---- Round Oak Breakfast Bistro Table on Woven Rug ----
  const kRug = new THREE.Mesh(
    new THREE.CylinderGeometry(1.95, 1.98, 0.04, 36),
    new THREE.MeshStandardMaterial({ map: createBraidedRug('#F8EFE4', '#9EB698', '#E2D6C7'), roughness: 0.95 })
  );
  kRug.position.set(0.45, 0.02, 1.1); kRug.receiveShadow = true; root.add(kRug);

  const bistro = new THREE.Group();
  bistro.position.set(0.45, 0, 1.1);
  const bPed = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.18, 14), matDarkWood);
  bPed.position.y = 0.59; bPed.castShadow = true; bistro.add(bPed);
  const bFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.58, 0.1, 18), matDarkWood);
  bFoot.position.y = 0.05; bFoot.receiveShadow = true; bistro.add(bFoot);
  const bTop = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.1, 0.11, 28), matWood);
  bTop.position.y = 1.22; bTop.castShadow = true; bTop.receiveShadow = true; bistro.add(bTop);
  // Two plates + central vase with roses & daisies!
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xFFFDF8, roughness: 0.25 });
  [-0.55, 0.55].forEach(px => {
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.04, 20), plateMat);
    pl.position.set(px, 1.29, 0.12); bistro.add(pl);
  });
  const bVase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.28, 14), new THREE.MeshStandardMaterial({ color: 0xF3DFC8, roughness: 0.35 }));
  bVase.position.set(0, 1.42, -0.05); bistro.add(bVase);
  const vr = build3DRose(0xE88296, 0.85); vr.position.set(-0.06, 1.62, -0.05); bistro.add(vr);
  const vd = build3DDaisy(0xFFFDF6, 0xF2C45A, 0.9); vd.position.set(0.08, 1.6, -0.02); bistro.add(vd);

  // Cute Cinnamoroll cloud mug easter egg on the breakfast table!
  const cMug = new THREE.Group();
  cMug.position.set(0.24, 1.275, 0.52);
  cMug.rotation.y = 0.35;
  const mugBlue = new THREE.MeshStandardMaterial({ color: 0xB9E0F8, roughness: 0.22 });
  const mugWhite = new THREE.MeshStandardMaterial({ color: 0xFFFDFA, roughness: 0.25 });
  const mugCup = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.1, 0.18, 18), mugBlue);
  mugCup.position.y = 0.09; mugCup.castShadow = true; cMug.add(mugCup);
  const mugCocoa = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), new THREE.MeshStandardMaterial({ color: 0x7A4E3A, roughness: 0.25 }));
  mugCocoa.rotation.x = -Math.PI / 2; mugCocoa.position.y = 0.172; cMug.add(mugCocoa);
  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.016, 8, 14, Math.PI), mugBlue);
  mugHandle.rotation.z = -Math.PI / 2; mugHandle.position.set(0.11, 0.095, 0); cMug.add(mugHandle);
  // Sculpted white Cinnamoroll face & floppy ears wrapping the front of the mug
  const mFace = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), mugWhite);
  mFace.scale.set(1.15, 0.82, 0.45); mFace.position.set(0, 0.095, 0.095); cMug.add(mFace);
  [-1, 1].forEach(s => {
    const mEar = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mugWhite);
    mEar.scale.set(1.45, 0.52, 0.36); mEar.position.set(s * 0.115, 0.088, 0.075); mEar.rotation.z = -s * 0.32; mEar.rotation.y = -s * 0.35;
    cMug.add(mEar);
    const mEye = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), new THREE.MeshStandardMaterial({ color: 0x5CA9E6, roughness: 0.15 }));
    mEye.position.set(s * 0.032, 0.102, 0.125); cMug.add(mEye);
    const mBlush = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), new THREE.MeshStandardMaterial({ color: 0xF8A6B8, roughness: 0.6 }));
    mBlush.scale.set(1.3, 0.75, 0.5); mBlush.position.set(s * 0.048, 0.082, 0.122); cMug.add(mBlush);
  });
  bistro.add(cMug);
  root.add(bistro);

  // Soft warm contact shadows grounding Kitchen furniture
  const shCounter = createContactShadow(2.5, 0.92, 0.34); shCounter.position.set(-1.05, 0.014, -3.45); root.add(shCounter);
  const shFridge = createContactShadow(1.12, 0.92, 0.34); shFridge.position.set(2.55, 0.014, -3.35); root.add(shFridge);
  const shBistro = createContactShadow(1.05, 1.05, 0.32); shBistro.position.set(0.45, 0.016, 1.1); root.add(shBistro);

  // ---- Terracotta Kitchen Pendant Lamp (Controlled by Kitchen Wall Switch!) ----
  const kLamp = new THREE.Group();
  kLamp.position.set(0.45, 3.85, 0.55);
  const kCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 6), matDarkWood);
  kCord.position.y = 0.45; kLamp.add(kCord);
  const kShadeMat = new THREE.MeshStandardMaterial({ color: 0xD48768, emissive: 0xFFAE68, emissiveIntensity: 0.12, roughness: 0.72, side: THREE.DoubleSide });
  const kShade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.45, 0.34, 20, 1, true), kShadeMat);
  kLamp.add(kShade);
  const kBulbMat = new THREE.MeshStandardMaterial({ color: 0xFFFDF4, emissive: 0xFFD480, emissiveIntensity: 0.25 });
  const kBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), kBulbMat);
  kBulb.position.y = -0.08; kLamp.add(kBulb);
  const kLight = new THREE.PointLight(0xFFCA75, 0, 15, 1.4);
  kLight.position.y = -0.22; kLight.castShadow = true;
  kLight.shadow.mapSize.set(512, 512); kLight.shadow.bias = -0.002; kLight.shadow.radius = 3;
  kLamp.add(kLight);
  root.add(kLamp);

  let lightOn = true, lastTod = 'day';
  function syncRoomLight() {
    const night = lastTod === 'night', sunset = lastTod === 'sunset';
    wallSwitch.setOn(lightOn);
    kLight.intensity = lightOn ? (night ? 4.8 : sunset ? 2.5 : 1.1) : 0;
    kBulbMat.emissiveIntensity = lightOn ? (night ? 1.9 : sunset ? 1.2 : 0.7) : 0.02;
    kShadeMat.emissiveIntensity = lightOn ? (night ? 0.35 : sunset ? 0.2 : 0.08) : 0;
  }
  function setTimeOfDay(tod) {
    lastTod = tod;
    win.setTimeOfDay(tod);
    syncRoomLight();
  }
  function setRoomLight(on) { lightOn = !!on; syncRoomLight(); }

  return {
    root,
    hotspots,
    fixtures: [
      { id: 'switch_kitchen', icon: '💡', label: 'Kitchen light switch', worldPos: new THREE.Vector3(-half + 0.16, 1.98, 1.72), anchor: leftWall },
      { id: 'curtain_kitchen', icon: '🪟', label: 'Pull curtains', worldPos: new THREE.Vector3(-half + 0.24, 3.95, -0.1), anchor: leftWall }
    ],
    cameraPreset: { pos: new THREE.Vector3(8.6, 6.8, 8.8), target: new THREE.Vector3(0, 1.5, 0) },
    update(t, dt, cam) { shell.updateWallCutaway(cam); animations.forEach(fn => fn(t, dt)); },
    setTimeOfDay,
    setWeather(mode) { win.setWeather(mode); },
    setCurtainsClosed(c, imm) { win.setCurtainsClosed(c, imm); },
    setRoomLight,
    triggerWaterPlant
  };
}

/* ===========================================================
   ROOM 4: COZY GAMING & HOBBY ROOM (Dual PC + Book Rack + Bean Bags!)
   =========================================================== */
export function buildGamingRoom(CONFIG) {
  const shell = createRoomShell({
    floor: '#C99D74', floorLine: '#A87D56', slab: '#8F6A49',
    wall: '#EAE3D8', wallOut: '#D2C9BC'
  }, { leftWindow: { z: -1.35, y: 2.85, w: 2.2, h: 1.8 } });
  const { root, backWall, leftWall, half } = shell;
  const animations = [];
  const hotspots = [];

  const oakTex = createWoodPlanks('#CFA075', '#966844', [1.4, 1]);
  const walnutTex = createWoodPlanks('#7A523B', '#4F3424', [1, 1]);
  const matOak = new THREE.MeshStandardMaterial({ map: oakTex.map, bumpMap: oakTex.bumpMap, bumpScale: 0.03, roughness: 0.6 });
  const matWalnut = new THREE.MeshStandardMaterial({ map: walnutTex.map, roughness: 0.68 });
  const matCream = new THREE.MeshStandardMaterial({ color: 0xFFF9F1, roughness: 0.65 });
  const matDark = new THREE.MeshStandardMaterial({ color: 0x35323A, roughness: 0.45, metalness: 0.2 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xE5BC64, metalness: 0.78, roughness: 0.24 });

  // ---- Left Wall: 3D Living Window + Dusty-Sage Curtains, Light Switch & Doorway ----
  const win = createInteriorWindow(2.2, 1.8, 0x7FA08A, animations, {
    windowSpotId: 'gamingwindow', windowLabel: 'Hobby room window',
    curtainSpotId: 'curtain_gaming', wallOutHex: 0xD2C9BC
  });
  win.group.position.set(-half, 2.85, -1.35);
  win.group.rotation.y = Math.PI / 2;
  leftWall.add(win.group);

  const wallSwitch = createWallLightSwitch('gaming', 'Hobby room light switch');
  wallSwitch.group.position.set(-half + 0.04, 1.65, 1.72);
  wallSwitch.group.rotation.y = Math.PI / 2;
  leftWall.add(wallSwitch.group);

  const livingDoor = createArchedDoorway('living room', 0xB4877B);
  livingDoor.position.set(-half + 0.02, 0, 2.85);
  livingDoor.rotation.y = Math.PI / 2;
  leftWall.add(livingDoor);
  tagNav(livingDoor, 'living', 'Back to living room');

  // ---- Back Wall: Dual-Person Co-op Gaming PC Setup ("Player 1 & Player 2") ----
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-0.65, 0, -3.35);

  // Extra-wide solid oak butcher-block desk + walnut Alex-style side drawer cabinets
  const deskTop = new THREE.Mesh(new RoundedBoxGeometry(4.85, 0.12, 1.32, 3, 0.03), matOak);
  deskTop.position.set(0, 1.24, 0); deskTop.castShadow = true; deskTop.receiveShadow = true; deskGroup.add(deskTop);
  [-2.02, 2.02].forEach(dx => {
    const cab = new THREE.Mesh(new RoundedBoxGeometry(0.66, 1.18, 1.18, 2, 0.03), matWalnut);
    cab.position.set(dx, 0.59, 0); cab.castShadow = true; cab.receiveShadow = true; deskGroup.add(cab);
    [0.28, 0.62, 0.94].forEach(dy => {
      const pull = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.035, 0.04, 1, 0.01), matBrass);
      pull.position.set(dx, dy, 0.6); deskGroup.add(pull);
    });
  });
  // Center support leg so the wide 2-person desk feels grounded
  const midLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.18, 10), matDark);
  midLeg.position.set(0, 0.59, -0.42); midLeg.castShadow = true; deskGroup.add(midLeg);

  // Live RGB LED Strip running along the back edge of the desk + real RGB wall glow!
  const rgbMat = new THREE.MeshStandardMaterial({ color: 0xFFB89E, emissive: 0xFF9E80, emissiveIntensity: 2.2, roughness: 0.2 });
  const rgbStrip = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.045, 0.04), rgbMat);
  rgbStrip.position.set(0, 1.28, -0.64); deskGroup.add(rgbStrip);
  const rgbLight = new THREE.PointLight(0xFF9E80, 1.4, 7.5, 1.6);
  rgbLight.position.set(0, 1.85, -0.35);
  deskGroup.add(rgbLight);

  // Helper to build each matching PC station (left = Her Pink/Cream, right = His Sage/Sky)
  const fanMats = [];
  function addPCStation(sx, theme) {
    const isPink = theme === 'pink';
    const accentHex = isPink ? 0xF29BB0 : 0x89C4B4;
    const matHex = isPink ? 0xF7D7DF : 0xD3E6DD;
    const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.45 });
    const matPad = new THREE.MeshStandardMaterial({ color: matHex, roughness: 0.9 });

    // Oversized desk mat
    const pad = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.018, 0.64, 1, 0.006), matPad);
    pad.position.set(sx, 1.31, 0.16); pad.receiveShadow = true; deskGroup.add(pad);

    // Monitor stand + slim bezel + glowing custom game screen!
    const mStandBase = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.03, 0.26, 2, 0.01), matCream);
    mStandBase.position.set(sx, 1.315, -0.32); deskGroup.add(mStandBase);
    const mNeck = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.06), matCream);
    mNeck.position.set(sx, 1.48, -0.36); deskGroup.add(mNeck);
    const mFrame = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.78, 0.065, 2, 0.02), matCream);
    mFrame.position.set(sx, 1.84, -0.32); mFrame.castShadow = true; deskGroup.add(mFrame);

    const scrTex = createMonitorScreenTexture(theme);
    const scrMat = new THREE.MeshStandardMaterial({
      map: scrTex, emissiveMap: scrTex, emissive: 0xFFFFFF, emissiveIntensity: 0.85, roughness: 0.2
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 0.69), scrMat);
    screen.position.set(sx, 1.84, -0.285); deskGroup.add(screen);

    // Mechanical RGB keyboard + wireless mouse
    const kb = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.045, 0.24, 2, 0.012), matCream);
    kb.position.set(sx - 0.14, 1.34, 0.2); kb.castShadow = true; deskGroup.add(kb);
    const kbGlow = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.018, 0.18), new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.9 }));
    kbGlow.position.set(sx - 0.14, 1.365, 0.2); deskGroup.add(kbGlow);
    fanMats.push(kbGlow.material);

    const mouse = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), accentMat);
    mouse.scale.set(0.75, 0.55, 1.15); mouse.position.set(sx + 0.34, 1.34, 0.22); mouse.castShadow = true; deskGroup.add(mouse);

    // Cute headset stand + pastel headphones
    const hsX = sx + (isPink ? -0.68 : 0.68);
    const hsStand = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.34, 8), matOak);
    hsStand.position.set(hsX, 1.47, -0.05); deskGroup.add(hsStand);
    const hsBand = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.022, 8, 16, Math.PI), accentMat);
    hsBand.position.set(hsX, 1.54, -0.05); deskGroup.add(hsBand);
    [-0.1, 0.1].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.045, 12), matCream);
      ear.rotation.z = Math.PI / 2; ear.position.set(hsX + ex, 1.49, -0.05); deskGroup.add(ear);
    });
    if (isPink) {
      // Cute cat ears on Player 1's headphones!
      [-0.065, 0.065].forEach(cx => {
        const ce = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.055, 4), accentMat);
        ce.position.set(hsX + cx, 1.66, -0.05); deskGroup.add(ce);
      });
    }

    // Glass-panel RGB PC Tower on outer side of desk!
    const pcX = isPink ? -2.06 : 2.06;
    const pcBody = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.72, 0.72, 2, 0.03), matCream);
    pcBody.position.set(pcX, 1.66, -0.14); pcBody.castShadow = true; deskGroup.add(pcBody);
    const pcGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.56),
      new THREE.MeshStandardMaterial({ color: 0x262432, roughness: 0.15, metalness: 0.45 })
    );
    pcGlass.rotation.y = isPink ? Math.PI / 2 : -Math.PI / 2;
    pcGlass.position.set(pcX + (isPink ? 0.214 : -0.214), 1.66, -0.14);
    deskGroup.add(pcGlass);
    const fanMat = new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 1.8 });
    fanMats.push(fanMat);
    [1.48, 1.72].forEach(fy => {
      const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.018, 8, 16), fanMat);
      fanRing.rotation.y = Math.PI / 2;
      fanRing.position.set(pcX + (isPink ? 0.22 : -0.22), fy, -0.14);
      deskGroup.add(fanRing);
    });
  }
  addPCStation(-0.92, 'pink');
  addPCStation(0.92, 'blue');

  // Tiny glowing desk figurine & succulent between the two monitors!
  const midPot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.14, 12), new THREE.MeshStandardMaterial({ color: 0xD68A6E, roughness: 0.75 }));
  midPot.position.set(0, 1.37, -0.18); deskGroup.add(midPot);
  const midSucc = new THREE.Mesh(new THREE.DodecahedronGeometry(0.095, 0), new THREE.MeshStandardMaterial({ color: 0x74A876, roughness: 0.8 }));
  midSucc.scale.set(1, 0.75, 1); midSucc.position.set(0, 1.48, -0.18); deskGroup.add(midSucc);

  // Two Plush Cozy Gaming Chairs tucked neatly at the dual desk!
  function addGamingChair(cx, rotY, seatCol) {
    const ch = new THREE.Group();
    ch.position.set(cx, 0, 1.02);
    ch.rotation.y = rotY;
    const cFabric = new THREE.MeshStandardMaterial({ color: seatCol, roughness: 0.84 });
    // Star base + caster wheels + stem
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.56, 10), matDark);
    stem.position.y = 0.34; stem.castShadow = true; ch.add(stem);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.42), matDark);
      leg.position.set(Math.sin(a) * 0.2, 0.08, Math.cos(a) * 0.2);
      leg.rotation.y = a; ch.add(leg);
    }
    // Plush seat cushion + tall contoured cozy backrest + neck pillow
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.16, 0.78, 3, 0.06), cFabric);
    seat.position.set(0, 0.66, 0); seat.castShadow = true; seat.receiveShadow = true; ch.add(seat);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.76, 1.08, 0.16, 3, 0.06), cFabric);
    back.position.set(0, 1.24, 0.34); back.rotation.x = 0.12; back.castShadow = true; ch.add(back);
    const neckP = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.2, 0.12, 3, 0.05), matCream);
    neckP.position.set(0, 1.56, 0.24); ch.add(neckP);
    [-0.44, 0.44].forEach(ax => {
      const arm = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.06, 0.44, 2, 0.02), matCream);
      arm.position.set(ax, 0.92, 0.04); arm.castShadow = true; ch.add(arm);
    });
    deskGroup.add(ch);
  }
  addGamingChair(-0.92, 0.22, 0xE79EB0);
  addGamingChair(0.92, -0.26, 0xA8BEAF);

  root.add(deskGroup);
  tagSpot(deskGroup, 'pcsetup', 'Dual co-op PC setup');
  hotspots.push({ id: 'pcsetup', label: 'Co-op PC setup', worldPos: new THREE.Vector3(-0.65, 2.55, -3.35) });

  // Floating Display Shelf & Glowing 3D Neon Heart Sign on Back Wall above Desk!
  const wallShelf = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.1, 0.36, 2, 0.02), matOak);
  wallShelf.position.set(-0.65, 3.05, -half + 0.2); wallShelf.castShadow = true; backWall.add(wallShelf);
  // Shelf decor: mini retro console, figurines, books & trailing plant
  const miniCons = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.18, 0.16, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x8FC7EA, roughness: 0.4 }));
  miniCons.position.set(-1.65, 3.19, -half + 0.22); backWall.add(miniCons);
  const sPlantPot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0xF2DFCA, roughness: 0.6 }));
  sPlantPot.position.set(0.45, 3.19, -half + 0.22); backWall.add(sPlantPot);
  const sLeaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), new THREE.MeshStandardMaterial({ color: 0x6DA06B, roughness: 0.85 }));
  sLeaf.position.set(0.45, 3.34, -half + 0.22); backWall.add(sLeaf);

  const neonMat = new THREE.MeshStandardMaterial({ color: 0xFF9EB5, emissive: 0xFF7B9E, emissiveIntensity: 2.0, roughness: 0.2 });
  const neonHeart = new THREE.Mesh(createHeartGeometry(0.24), neonMat);
  neonHeart.position.set(-0.65, 3.68, -half + 0.09);
  backWall.add(neonHeart);
  fanMats.push(neonMat);

  // ---- Back-Right Corner: Tall Wooden Book & Hobby Rack ----
  const rackGroup = new THREE.Group();
  rackGroup.position.set(3.15, 0, -3.55);
  const rBack = new THREE.Mesh(new RoundedBoxGeometry(1.52, 3.65, 0.09, 2, 0.02), matWalnut);
  rBack.position.set(0, 1.825, -0.38); rBack.castShadow = true; rackGroup.add(rBack);
  [-0.72, 0.72].forEach(sx => {
    const side = new THREE.Mesh(new RoundedBoxGeometry(0.1, 3.65, 0.86, 2, 0.02), matOak);
    side.position.set(sx, 1.825, 0); side.castShadow = true; side.receiveShadow = true; rackGroup.add(side);
  });
  const hobbyBookCols = [0xDF8E9F, 0x7FB2CC, 0xECC472, 0x82B6A3, 0xA989BD, 0xE6A17E, 0xF4DFCE];
  [0.14, 1.0, 1.86, 2.72, 3.58].forEach((sy, rIdx) => {
    const plank = new THREE.Mesh(new RoundedBoxGeometry(1.44, 0.09, 0.82, 2, 0.02), matOak);
    plank.position.set(0, sy, 0); plank.receiveShadow = true; rackGroup.add(plank);
    if (rIdx < 3) {
      let bx = -0.58;
      for (let i = 0; i < 7; i++) {
        const bw = 0.11 + ((i + rIdx) % 3) * 0.025;
        const bh = 0.46 + ((i * 2 + rIdx) % 3) * 0.11;
        const bk = new THREE.Mesh(
          new RoundedBoxGeometry(bw, bh, 0.5, 1, 0.014),
          new THREE.MeshStandardMaterial({ color: hobbyBookCols[(i + rIdx * 2) % hobbyBookCols.length], roughness: 0.72 })
        );
        bk.position.set(bx + bw / 2, sy + 0.045 + bh / 2, -0.04);
        if (i === 6 && rIdx === 1) { bk.rotation.z = -0.18; bk.position.x += 0.04; }
        bk.castShadow = true;
        rackGroup.add(bk);
        bx += bw + 0.022;
      }
    } else if (rIdx === 3) {
      // Top-shelf board game boxes & mini plushie!
      const bgBox1 = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.16, 0.56, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0x7FA898, roughness: 0.65 }));
      bgBox1.position.set(-0.28, sy + 0.13, 0.02); bgBox1.castShadow = true; rackGroup.add(bgBox1);
      const bgBox2 = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.14, 0.5, 2, 0.02), new THREE.MeshStandardMaterial({ color: 0xE6A4B4, roughness: 0.65 }));
      bgBox2.position.set(-0.26, sy + 0.28, 0.02); bgBox2.rotation.y = 0.12; bgBox2.castShadow = true; rackGroup.add(bgBox2);
      const miniPlush = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), matCream);
      miniPlush.position.set(0.36, sy + 0.22, 0.04); miniPlush.castShadow = true; rackGroup.add(miniPlush);
    }
  });
  root.add(rackGroup);
  tagSpot(rackGroup, 'bookrack', 'Our book & hobby rack');
  hotspots.push({ id: 'bookrack', label: 'Book & hobby rack', worldPos: new THREE.Vector3(3.15, 3.2, -3.2) });

  // ---- Front-Right Reading Corner: Woven Rug + Two Plump 3D Bean Bag Sofas + Arc Reading Lamp ----
  const hobbyRug = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.18, 0.04, 40),
    new THREE.MeshStandardMaterial({ map: createBraidedRug('#F8EFE5', '#9AB49E', '#E8C5CC'), roughness: 0.95 })
  );
  hobbyRug.position.set(1.15, 0.02, 1.55); hobbyRug.receiveShadow = true; root.add(hobbyRug);

  const beanGroup = new THREE.Group();
  beanGroup.position.set(1.15, 0, 1.55);

  const roseBeanTex = createFabric('#D98798', '#E9A8B5', [3, 3]);
  const creamBeanTex = createFabric('#EFE4D4', '#FAF3EA', [3, 3]);
  const beanBags = [];
  function createBeanBag(bx, bz, rotY, tex) {
    const bb = new THREE.Group();
    bb.position.set(bx, 0, bz);
    bb.rotation.y = rotY;
    const mat = new THREE.MeshStandardMaterial({ map: tex.map, bumpMap: tex.bumpMap, bumpScale: 0.045, roughness: 0.9 });
    // Sculpted organic teardrop lounge bean bag sofa!
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.84, 22, 16), mat);
    base.scale.set(1.06, 0.52, 1.12); base.position.set(0, 0.36, 0.06);
    base.castShadow = true; base.receiveShadow = true; bb.add(base);
    const backSlump = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 14), mat);
    backSlump.scale.set(1.02, 1.05, 0.72); backSlump.position.set(0, 0.72, -0.34);
    backSlump.rotation.x = -0.22; backSlump.castShadow = true; backSlump.receiveShadow = true; bb.add(backSlump);
    const topPoof = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), mat);
    topPoof.scale.set(1.1, 0.75, 0.85); topPoof.position.set(0, 1.18, -0.44);
    topPoof.castShadow = true; bb.add(topPoof);
    beanGroup.add(bb);
    beanBags.push(bb);
    return bb;
  }
  createBeanBag(-0.88, 0.05, 0.55, roseBeanTex);
  createBeanBag(0.92, -0.25, -0.62, creamBeanTex);

  // Low wooden snack & manga side table between the two bean bags
  const sTableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.07, 22), matOak);
  sTableTop.position.set(0.05, 0.54, 0.86); sTableTop.castShadow = true; sTableTop.receiveShadow = true; beanGroup.add(sTableTop);
  [[-0.19, 0.69], [0.23, 0.69], [0.02, 1.04]].forEach(([lx, lz]) => {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.52, 8), matWalnut);
    lg.position.set(0.05 + lx, 0.26, lz); lg.castShadow = true; beanGroup.add(lg);
  });
  // Open manga book + iced boba cup on side table
  const manga = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.045, 0.24, 1, 0.008), matCream);
  manga.position.set(-0.07, 0.6, 0.83); manga.rotation.y = 0.3; beanGroup.add(manga);
  const bobaCup = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0xE6C29F, roughness: 0.25 }));
  bobaCup.position.set(0.19, 0.665, 0.87); bobaCup.castShadow = true; beanGroup.add(bobaCup);
  const bobaStraw = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 8), new THREE.MeshStandardMaterial({ color: 0xE88296 }));
  bobaStraw.position.set(0.2, 0.78, 0.87); bobaStraw.rotation.z = -0.15; beanGroup.add(bobaStraw);

  let beanBounceTimer = 0;
  function triggerBeanBagBounce() { beanBounceTimer = 1.6; }
  animations.push((t, dt) => {
    if (beanBounceTimer > 0) {
      beanBounceTimer = Math.max(0, beanBounceTimer - dt);
      const env = Math.sin(Math.min(1, beanBounceTimer / 1.6) * Math.PI);
      const sq = Math.sin(t * 14) * 0.11 * env;
      beanBags.forEach((bb, idx) => {
        const s = idx ? -sq : sq;
        bb.scale.set(1 + s, 1 - s * 1.1, 1 + s);
      });
      if (beanBounceTimer <= 0) beanBags.forEach(bb => bb.scale.set(1, 1, 1));
    }
  });

  root.add(beanGroup);
  tagSpot(beanGroup, 'beanbag', 'Cozy bean bag sofa corner');
  hotspots.push({ id: 'beanbag', label: 'Bean bag corner', worldPos: new THREE.Vector3(1.15, 1.45, 1.55) });

  // Warm Brass Arc Reading Lamp curving gently over the bean bags
  const arcLamp = new THREE.Group();
  arcLamp.position.set(2.95, 0, 1.95);
  const arcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 18), matDark);
  arcBase.position.y = 0.04; arcBase.castShadow = true; arcLamp.add(arcBase);
  const arcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.08, 0),
    new THREE.Vector3(0, 1.95, 0),
    new THREE.Vector3(-0.35, 2.58, -0.15),
    new THREE.Vector3(-0.85, 2.38, -0.3)
  ]);
  const arcPole = new THREE.Mesh(new THREE.TubeGeometry(arcCurve, 22, 0.025, 8, false), matBrass);
  arcPole.castShadow = true; arcLamp.add(arcPole);
  const arcShadeMat = new THREE.MeshStandardMaterial({ color: 0xFBF0DC, emissive: 0xFFD084, emissiveIntensity: 0.75, roughness: 0.7, side: THREE.DoubleSide });
  const arcShade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.26, 16, 1, true), arcShadeMat);
  arcShade.position.set(-0.85, 2.26, -0.3); arcLamp.add(arcShade);
  const readingLight = new THREE.PointLight(0xFFD28A, 1.4, 8, 1.6);
  readingLight.position.set(-0.85, 2.1, -0.3);
  arcLamp.add(readingLight);
  root.add(arcLamp);

  // Soft warm contact shadows grounding Gaming & Hobby Room furniture!
  const shDesk = createContactShadow(2.75, 0.9, 0.36); shDesk.position.set(-0.65, 0.014, -3.35); root.add(shDesk);
  const shCh1 = createContactShadow(0.65, 0.65, 0.3); shCh1.position.set(-1.57, 0.014, -2.33); root.add(shCh1);
  const shCh2 = createContactShadow(0.65, 0.65, 0.3); shCh2.position.set(0.27, 0.014, -2.33); root.add(shCh2);
  const shRack = createContactShadow(0.98, 0.65, 0.34); shRack.position.set(3.15, 0.014, -3.55); root.add(shRack);
  const shBb1 = createContactShadow(1.02, 1.02, 0.34); shBb1.position.set(0.27, 0.016, 1.6); root.add(shBb1);
  const shBb2 = createContactShadow(1.02, 1.02, 0.34); shBb2.position.set(2.07, 0.016, 1.3); root.add(shBb2);

  // ---- Overhead Oak & Linen Drum Ceiling Light (Controlled by Gaming Room Wall Switch!) ----
  const ceilLamp = new THREE.Group();
  ceilLamp.position.set(0.65, 4.18, 0.55);
  const gCord = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.8, 6), matWalnut);
  gCord.position.y = 0.4; ceilLamp.add(gCord);
  const gShadeMat = new THREE.MeshStandardMaterial({ color: 0xF7ECDC, emissive: 0xFFD898, emissiveIntensity: 0.25, roughness: 0.85, side: THREE.DoubleSide });
  const gShade = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.24, 24, 1, true), gShadeMat);
  ceilLamp.add(gShade);
  const gBulbMat = new THREE.MeshStandardMaterial({ color: 0xFFFDF5, emissive: 0xFFDC96, emissiveIntensity: 0.6 });
  const gBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), gBulbMat);
  gBulb.position.y = -0.05; ceilLamp.add(gBulb);
  const gLight = new THREE.PointLight(0xFFD695, 0, 15, 1.4);
  gLight.position.y = -0.22; gLight.castShadow = true;
  gLight.shadow.mapSize.set(512, 512); gLight.shadow.bias = -0.002; gLight.shadow.radius = 3;
  ceilLamp.add(gLight);
  root.add(ceilLamp);

  const RGB_MODES = {
    peach:  { strip: 0xFF9E80, neon: 0xFF7B9E, fan: 0xFFAE90 },
    pink:   { strip: 0xFF8FB8, neon: 0xFF6B9E, fan: 0xFFA2C4 },
    mint:   { strip: 0x7CE0C4, neon: 0x8CE8D2, fan: 0x7CE0C4 },
    violet: { strip: 0xB894FF, neon: 0xCE9BFF, fan: 0xB894FF }
  };
  function setRgbMode(mode) {
    const p = RGB_MODES[mode] || RGB_MODES.peach;
    rgbMat.color.setHex(p.strip); rgbMat.emissive.setHex(p.strip);
    rgbLight.color.setHex(p.strip);
    neonMat.color.setHex(p.neon); neonMat.emissive.setHex(p.neon);
    fanMats.forEach(m => { if (m !== neonMat) { m.color.setHex(p.fan); m.emissive.setHex(p.fan); } });
  }

  let lightOn = true, lastTod = 'day';
  function syncRoomLight() {
    const night = lastTod === 'night', sunset = lastTod === 'sunset';
    wallSwitch.setOn(lightOn);
    gLight.intensity = lightOn ? (night ? 4.4 : sunset ? 2.3 : 1.05) : 0;
    gBulbMat.emissiveIntensity = lightOn ? (night ? 1.85 : sunset ? 1.15 : 0.7) : 0.02;
    gShadeMat.emissiveIntensity = lightOn ? (night ? 0.42 : sunset ? 0.25 : 0.12) : 0;
    // Let the RGB desk glow & reading lamp pop extra cozily when main room lights are OFF!
    rgbLight.intensity = !lightOn ? 2.8 : night ? 2.0 : 1.15;
    readingLight.intensity = !lightOn ? 2.4 : night ? 2.0 : sunset ? 1.2 : 0.4;
    arcShadeMat.emissiveIntensity = !lightOn || night ? 1.25 : 0.55;
  }
  function setTimeOfDay(tod) {
    lastTod = tod;
    win.setTimeOfDay(tod);
    syncRoomLight();
  }
  function setRoomLight(on) { lightOn = !!on; syncRoomLight(); }

  return {
    root,
    hotspots,
    fixtures: [
      { id: 'switch_gaming', icon: '💡', label: 'Hobby room light switch', worldPos: new THREE.Vector3(-half + 0.16, 1.98, 1.72), anchor: leftWall },
      { id: 'curtain_gaming', icon: '🪟', label: 'Pull curtains', worldPos: new THREE.Vector3(-half + 0.24, 3.95, -0.22), anchor: leftWall }
    ],
    cameraPreset: { pos: new THREE.Vector3(8.6, 6.8, 8.8), target: new THREE.Vector3(0, 1.5, 0) },
    update(t, dt, cam) { shell.updateWallCutaway(cam); animations.forEach(fn => fn(t, dt)); },
    setTimeOfDay,
    setWeather(mode) { win.setWeather(mode); },
    setCurtainsClosed(c, imm) { win.setCurtainsClosed(c, imm); },
    setRoomLight,
    setRgbMode,
    triggerBeanBagBounce
  };
}
