import * as THREE from 'three';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';
import {
  createGrass, createStucco, createShingles, createStone, createWoodPlanks,
  createNameplateTexture, createWaterBump, build3DRose, build3DDaisy, build3DLavender,
  createHeartGeometry, createContactShadow
} from '../textures.js?v=4';

function tagInteractive(obj, spotId, label) {
  obj.traverse(child => {
    child.userData.spotId = spotId;
    child.userData.label = label;
    child.userData.hoverRoot = obj;
  });
}

const _bushGeo = new THREE.DodecahedronGeometry(0.22, 0);
const _leafMatA = new THREE.MeshStandardMaterial({ color: 0x568255, roughness: 0.85 });
const _leafMatB = new THREE.MeshStandardMaterial({ color: 0x6F9E68, roughness: 0.82 });
const _leafMatC = new THREE.MeshStandardMaterial({ color: 0x86B57A, roughness: 0.8 });

function makeFlowerBush(style = 'mixed', seed = 1) {
  const g = new THREE.Group();

  // Soft mounded 3D foliage base
  const positions = [
    [-0.2, 0.14, 0.08, 1.05, _leafMatA],
    [0.19, 0.13, -0.06, 0.98, _leafMatB],
    [0, 0.18, 0.02, 1.1, _leafMatC],
    [-0.08, 0.12, -0.16, 0.92, _leafMatA]
  ];
  positions.forEach(([x, y, z, s, mat]) => {
    const m = new THREE.Mesh(_bushGeo, mat);
    m.position.set(x, y, z);
    m.scale.set(1.15 * s, 0.78 * s, 1.15 * s);
    m.receiveShadow = true;
    g.add(m);
  });

  const roseColors = [0xC94760, 0xE67E94, 0xF0A68F, 0xFBF0E2];
  if (style === 'roses') {
    const spots = [[-0.18, 0.34, 0.12], [0.16, 0.32, 0.08], [0, 0.4, -0.04], [-0.04, 0.28, 0.22], [0.12, 0.3, -0.16]];
    spots.forEach(([x, y, z], i) => {
      const r = build3DRose(roseColors[(i + seed) % roseColors.length], 0.92);
      r.position.set(x, y, z);
      r.rotation.set((i % 2 ? 0.2 : -0.15), i * 1.1, 0);
      g.add(r);
    });
  } else if (style === 'wild') {
    for (let i = 0; i < 3; i++) {
      const lav = build3DLavender(0.95);
      lav.position.set(-0.2 + i * 0.14, 0.08, -0.1 + (i % 2) * 0.15);
      lav.rotation.z = (i - 1) * 0.18;
      g.add(lav);
    }
    const daisies = [
      [0.18, 0.34, 0.12, 0xFFFDF6, 0xF2C45A],
      [0.04, 0.36, 0.18, 0x9BC4EC, 0xFFF3A8],
      [-0.14, 0.32, 0.16, 0xF7D366, 0xD98236],
      [0.22, 0.29, -0.08, 0xFFFDF6, 0xF2C45A]
    ];
    daisies.forEach(([x, y, z, pc, cc]) => {
      const d = build3DDaisy(pc, cc, 1.0);
      d.position.set(x, y, z);
      d.rotation.x = 0.25;
      g.add(d);
    });
  } else {
    // Assortment of roses + wildflowers!
    const r1 = build3DRose(roseColors[seed % roseColors.length], 0.98);
    r1.position.set(-0.1, 0.39, 0.06);
    g.add(r1);
    const r2 = build3DRose(roseColors[(seed + 1) % roseColors.length], 0.85);
    r2.position.set(0.16, 0.33, -0.05);
    g.add(r2);

    const lav1 = build3DLavender(0.9);
    lav1.position.set(-0.22, 0.08, -0.1); lav1.rotation.z = 0.2;
    g.add(lav1);
    const lav2 = build3DLavender(0.85);
    lav2.position.set(-0.12, 0.08, -0.16); lav2.rotation.z = 0.08;
    g.add(lav2);

    const d1 = build3DDaisy(0xFFFDF6, 0xF2C45A, 0.95);
    d1.position.set(0.08, 0.31, 0.18); d1.rotation.x = 0.3;
    g.add(d1);
    const d2 = build3DDaisy(0x9BC4EC, 0xFFF3A8, 0.88);
    d2.position.set(-0.18, 0.28, 0.16); d2.rotation.x = 0.25;
    g.add(d2);
    const d3 = build3DDaisy(0xF7D366, 0xD98236, 0.82);
    d3.position.set(0.24, 0.28, 0.1);
    g.add(d3);
  }
  return g;
}

function makeFloweringTree(scale = 1) {
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x7A543E, roughness: 0.92 });

  // Slightly tapered organic trunk + 2 main limbs
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 2.2, 10), barkMat);
  trunk.position.y = 1.05;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, 1.0, 8), barkMat);
  b1.position.set(-0.32, 1.95, 0.15); b1.rotation.z = 0.55;
  g.add(b1);
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.95, 8), barkMat);
  b2.position.set(0.32, 2.0, -0.12); b2.rotation.z = -0.5;
  g.add(b2);

  // Sculpted multi-toned swaying canopy
  const canopy = new THREE.Group();
  canopy.position.y = 2.4;
  const fMats = [
    new THREE.MeshStandardMaterial({ color: 0x528056, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0x679765, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: 0x80B074, roughness: 0.78 })
  ];
  const puffs = [
    [-0.75, 0.1, 0.2, 0.85, 0], [0.72, 0.15, -0.15, 0.8, 1],
    [0, 0.72, 0, 0.98, 2], [-0.35, 0.5, -0.52, 0.72, 0],
    [0.35, 0.45, 0.52, 0.72, 1], [0.05, 0.22, -0.55, 0.68, 1],
    [-0.18, 0.88, 0.28, 0.58, 2]
  ];
  puffs.forEach(([x, y, z, r, mi]) => {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 2), fMats[mi]);
    p.position.set(x, y, z);
    p.scale.set(1.06, 0.86, 1.06);
    p.castShadow = true;
    p.receiveShadow = true;
    canopy.add(p);
  });

  // Scattered pink tree blossoms
  const bls = [
    [-0.95, 0.35, 0.65], [0.75, 0.55, 0.45], [-0.25, 1.38, 0.55],
    [0.35, 1.15, -0.55], [-0.65, 0.85, -0.6], [0.95, 0.22, -0.4], [0.1, 0.65, 0.92]
  ];
  bls.forEach(([x, y, z], i) => {
    const b = build3DRose(i % 2 ? 0xF5B5C3 : 0xFBF0E4, 0.88);
    b.position.set(x, y, z);
    b.rotation.set(0.4, i, 0.3);
    canopy.add(b);
  });

  g.add(canopy);
  g.scale.setScalar(scale);
  return { group: g, canopy };
}

function makeCottageWindow(w, h, winMat, shutterMat, woodMat, hasFlowerBox = true) {
  const g = new THREE.Group();
  // Outer timber frame
  const frame = new THREE.Mesh(new RoundedBoxGeometry(w + 0.16, h + 0.16, 0.16, 2, 0.03), woodMat);
  frame.castShadow = true;
  g.add(frame);

  // Glowing leaded windowpane
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), winMat);
  glass.position.z = 0.085;
  g.add(glass);

  // White wooden mullions
  const mMat = new THREE.MeshStandardMaterial({ color: 0xFFF9F0, roughness: 0.6 });
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, h, 0.04), mMat);
  vBar.position.z = 0.095; g.add(vBar);
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.055, 0.04), mMat);
  hBar.position.z = 0.095; g.add(hBar);

  // Sage shutters on both sides
  const shGeo = new RoundedBoxGeometry(w * 0.38, h + 0.08, 0.06, 2, 0.015);
  [-1, 1].forEach(side => {
    const sh = new THREE.Mesh(shGeo, shutterMat);
    sh.position.set(side * (w * 0.5 + w * 0.24), 0, 0.06);
    sh.rotation.y = -side * 0.14;
    sh.castShadow = true;
    g.add(sh);
  });

  // Wooden window flowerbox with tiny roses & greenery
  if (hasFlowerBox) {
    const box = new THREE.Mesh(new RoundedBoxGeometry(w + 0.24, 0.24, 0.28, 2, 0.03), woodMat);
    box.position.set(0, -h * 0.5 - 0.13, 0.14);
    box.castShadow = true;
    g.add(box);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x61915E, roughness: 0.85 });
    for (let i = -2; i <= 2; i++) {
      const l = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 1), leafMat);
      l.position.set(i * (w * 0.22), -h * 0.5 + 0.03, 0.17);
      g.add(l);
      if (i !== 0) {
        const fl = i % 2 === 0
          ? build3DRose(i < 0 ? 0xD14E66 : 0xF09CB0, 0.65)
          : build3DDaisy(0xFFFDF6, 0xF2C45A, 0.72);
        fl.position.set(i * (w * 0.21), -h * 0.5 + 0.12, 0.21);
        g.add(fl);
      }
    }
  }
  return g;
}

/* ===========================================================
   BUILD THE FULL 360° ROTATABLE 3D COTTAGE & MINI GARDEN
   =========================================================== */
export function buildGardenScene(CONFIG) {
  const root = new THREE.Group();
  const animations = [];
  const hotspots = []; // { id, label, worldPos, isDoor? }

  // Shared high-res procedural PBR textures & materials
  const grassTex = createGrass([4, 4]);
  const stuccoTex = createStucco('#F8EEE2', [2, 2]);
  const shingleTex = createShingles('#C56D6A', [3.2, 2.2]);
  const gazeboShingleTex = createShingles('#BA7B63', [2.5, 2]);
  const stoneTex = createStone('#B8ABA0', [3, 1]);
  const woodTex = createWoodPlanks('#C8956B', '#8E5E3C', [1.5, 1.5]);
  const darkWoodTex = createWoodPlanks('#8F6044', '#5E3B27', [1.5, 1.5]);
  const waterBump = createWaterBump();

  const matLawn = new THREE.MeshStandardMaterial({ map: grassTex.map, bumpMap: grassTex.bumpMap, bumpScale: 0.06, roughness: 0.92 });
  const matSoil = new THREE.MeshStandardMaterial({ color: 0x8F6B54, roughness: 0.95 });
  const matMossRim = new THREE.MeshStandardMaterial({ color: 0x648C59, roughness: 0.9 });
  const matStucco = new THREE.MeshStandardMaterial({ map: stuccoTex.map, bumpMap: stuccoTex.bumpMap, bumpScale: 0.04, roughness: 0.85 });
  const matShingle = new THREE.MeshStandardMaterial({ map: shingleTex.map, bumpMap: shingleTex.bumpMap, bumpScale: 0.1, roughness: 0.78 });
  const matGazeboRoof = new THREE.MeshStandardMaterial({ map: gazeboShingleTex.map, bumpMap: gazeboShingleTex.bumpMap, bumpScale: 0.08, roughness: 0.78 });
  const matStone = new THREE.MeshStandardMaterial({ map: stoneTex.map, bumpMap: stoneTex.bumpMap, bumpScale: 0.08, roughness: 0.88 });
  const matWood = new THREE.MeshStandardMaterial({ map: woodTex.map, bumpMap: woodTex.bumpMap, bumpScale: 0.04, roughness: 0.72 });
  const matDarkWood = new THREE.MeshStandardMaterial({ map: darkWoodTex.map, bumpMap: darkWoodTex.bumpMap, bumpScale: 0.05, roughness: 0.75 });
  const matShutter = new THREE.MeshStandardMaterial({ color: 0x7A9C7A, roughness: 0.78 });
  const matBrass = new THREE.MeshStandardMaterial({ color: 0xE2BA64, metalness: 0.75, roughness: 0.25 });
  const matIron = new THREE.MeshStandardMaterial({ color: 0x453532, metalness: 0.5, roughness: 0.55 });
  const matPot = new THREE.MeshStandardMaterial({ color: 0xC67B60, roughness: 0.78 });

  // Dynamic glowing window & lantern materials (brighten warmly at sunset/night)
  const matWindowGlow = new THREE.MeshStandardMaterial({
    color: 0xFFE9BA, emissive: new THREE.Color(0xFFC96E), emissiveIntensity: 0.25, roughness: 0.18, metalness: 0.1
  });
  const matLanternGlow = new THREE.MeshStandardMaterial({
    color: 0xFFF2C6, emissive: new THREE.Color(0xFFD075), emissiveIntensity: 0.4, roughness: 0.2
  });

  // ---------------------------------------------------------
  // 1. FLOATING ISOMETRIC GARDEN DIORAMA ISLAND
  // ---------------------------------------------------------
  const islandW = 15.2, islandD = 15.2;
  const soilBase = new THREE.Mesh(new RoundedBoxGeometry(islandW - 0.12, 1.05, islandD - 0.12, 4, 0.25), matSoil);
  soilBase.position.y = -0.68;
  soilBase.receiveShadow = true;
  root.add(soilBase);

  const mossEdge = new THREE.Mesh(new RoundedBoxGeometry(islandW + 0.08, 0.28, islandD + 0.08, 4, 0.12), matMossRim);
  mossEdge.position.y = -0.14;
  mossEdge.receiveShadow = true;
  root.add(mossEdge);

  const lawn = new THREE.Mesh(new RoundedBoxGeometry(islandW, 0.16, islandD, 4, 0.06), matLawn);
  lawn.position.y = -0.04;
  lawn.receiveShadow = true;
  root.add(lawn);

  // Winding 3D beveled flagstone stepping path
  const stoneMatA = new THREE.MeshStandardMaterial({ color: 0xDFD1C0, roughness: 0.88 });
  const stoneMatB = new THREE.MeshStandardMaterial({ color: 0xD2C1AE, roughness: 0.9 });
  const pathStones = [
    [0, 1.65, 0.56, 0.36], [0.08, 2.5, 0.5, 0.34], [0.22, 3.35, 0.55, 0.35],
    [0.12, 4.2, 0.52, 0.36], [-0.08, 5.05, 0.54, 0.35], [-0.25, 5.9, 0.56, 0.38],
    [-0.15, 6.72, 0.6, 0.4],
    // Branch left to gazebo
    [-0.95, 3.15, 0.44, 0.3], [-1.8, 2.95, 0.46, 0.32],
    // Branch right toward pond
    [1.15, 3.2, 0.45, 0.3], [1.95, 2.95, 0.44, 0.3]
  ];
  pathStones.forEach(([x, z, rx, rz], i) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.05, 0.09, 10), i % 2 ? stoneMatA : stoneMatB);
    st.scale.set(rx, 1, rz);
    st.position.set(x, 0.05, z);
    st.rotation.y = (i * 0.7) % Math.PI;
    st.receiveShadow = true;
    st.castShadow = true;
    root.add(st);
  });

  // Rustic wooden split-rail garden fence along back & back-sides
  function addFenceRun(x1, z1, x2, z2, posts) {
    const fg = new THREE.Group();
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const p = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.92, 0.14, 2, 0.02), matWood);
      p.position.set(x1 + (x2 - x1) * t, 0.46, z1 + (z2 - z1) * t);
      p.castShadow = true; p.receiveShadow = true;
      fg.add(p);
    }
    const len = Math.hypot(x2 - x1, z2 - z1);
    const angle = Math.atan2(x2 - x1, z2 - z1);
    [0.32, 0.68].forEach(ry => {
      const rail = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.1, len, 2, 0.02), matWood);
      rail.position.set((x1 + x2) / 2, ry, (z1 + z2) / 2);
      rail.rotation.y = angle;
      rail.castShadow = true;
      fg.add(rail);
    });
    root.add(fg);
  }
  addFenceRun(-6.9, -6.9, 6.9, -6.9, 9);
  addFenceRun(-6.9, -6.9, -6.9, -0.5, 4);
  addFenceRun(6.9, -6.9, 6.9, -0.5, 4);

  // ---------------------------------------------------------
  // 2. THE COZY 3D COTTAGE (All 4 sides detailed for 360° view!)
  // ---------------------------------------------------------
  const cottage = new THREE.Group();
  cottage.position.set(0, 0, -2.35);
  root.add(cottage);

  const cw = 5.6, cd = 4.5, ch = 3.05;
  // Stone masonry plinth
  const foundation = new THREE.Mesh(new RoundedBoxGeometry(cw + 0.22, 0.56, cd + 0.22, 2, 0.05), matStone);
  foundation.position.y = 0.28;
  foundation.castShadow = true; foundation.receiveShadow = true;
  cottage.add(foundation);

  // Main cream stucco body
  const body = new THREE.Mesh(new RoundedBoxGeometry(cw, ch - 0.5, cd, 2, 0.04), matStucco);
  body.position.y = 0.52 + (ch - 0.5) / 2;
  body.castShadow = true; body.receiveShadow = true;
  cottage.add(body);

  // Timber-frame corner posts & eaves beam around all 4 sides
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, ch - 0.45, 0.22), matDarkWood);
    post.position.set(sx * (cw / 2 - 0.06), 0.52 + (ch - 0.45) / 2, sz * (cd / 2 - 0.06));
    post.castShadow = true;
    cottage.add(post);
  });
  const eavesTrim = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.1, 0.16, cd + 0.1), matDarkWood);
  eavesTrim.position.y = ch - 0.02;
  cottage.add(eavesTrim);

  // Sculpted extruded gable walls (East & West triangular peaks so all 360° are solid!)
  const peakH = 2.35;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-cd / 2, 0);
  gableShape.lineTo(cd / 2, 0);
  gableShape.lineTo(0, peakH);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: cw, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-cw / 2, ch, 0);
  const gableMesh = new THREE.Mesh(gableGeo, matStucco);
  gableMesh.castShadow = true; gableMesh.receiveShadow = true;
  cottage.add(gableMesh);

  // Pitched overhanging terracotta-rose shingled roof (front & back slopes)
  const roofOverX = cw + 0.95;
  const slopeRun = cd / 2 + 0.58;
  const slopeRise = peakH + 0.35;
  const slopeLen = Math.hypot(slopeRun, slopeRise);
  const slopeAngle = Math.atan2(slopeRise, slopeRun);

  [-1, 1].forEach(side => {
    const roofPlane = new THREE.Mesh(
      new RoundedBoxGeometry(roofOverX, 0.18, slopeLen, 2, 0.04),
      matShingle
    );
    roofPlane.position.set(0, ch + peakH / 2 + 0.04, side * (slopeRun / 2 - 0.02));
    roofPlane.rotation.x = side * slopeAngle;
    roofPlane.castShadow = true;
    roofPlane.receiveShadow = true;
    cottage.add(roofPlane);
  });
  // Heavy wooden ridge cap beam
  const ridge = new THREE.Mesh(new RoundedBoxGeometry(roofOverX + 0.12, 0.24, 0.26, 2, 0.06), matDarkWood);
  ridge.position.y = ch + peakH + 0.26;
  ridge.castShadow = true;
  cottage.add(ridge);

  // 3D Stone & Brick Chimney with gentle curling 3D smoke puffs!
  const chimney = new THREE.Group();
  chimney.position.set(1.75, ch + 1.15, -0.95);
  const chimShaft = new THREE.Mesh(new RoundedBoxGeometry(0.76, 2.35, 0.76, 2, 0.05), matStone);
  chimShaft.castShadow = true; chimShaft.receiveShadow = true;
  chimney.add(chimShaft);
  const chimCap = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.2, 0.96, 2, 0.04), matDarkWood);
  chimCap.position.y = 1.2;
  chimney.add(chimCap);
  cottage.add(chimney);

  const smokePuffs = [];
  const smokeMat = new THREE.MeshStandardMaterial({ color: 0xFFFDF8, roughness: 1, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 1), smokeMat.clone());
    p.position.set(1.75, ch + 2.55, -0.95);
    cottage.add(p);
    smokePuffs.push({ mesh: p, phase: i * 0.25 });
  }
  animations.push((t) => {
    smokePuffs.forEach(({ mesh, phase }) => {
      const p = (t * 0.16 + phase) % 1;
      mesh.position.set(1.75 + Math.sin(p * 4) * 0.22 + p * 0.55, ch + 2.5 + p * 1.9, -0.95 - p * 0.25);
      const sc = 0.55 + p * 1.65;
      mesh.scale.setScalar(sc);
      mesh.material.opacity = Math.sin(p * Math.PI) * 0.45;
    });
  });

  // Windows on all 4 sides of the cottage!
  const frontWinL = makeCottageWindow(0.95, 1.1, matWindowGlow, matShutter, matDarkWood, true);
  frontWinL.position.set(-1.82, 1.72, cd / 2 + 0.02);
  cottage.add(frontWinL);

  const frontWinR = makeCottageWindow(0.95, 1.1, matWindowGlow, matShutter, matDarkWood, true);
  frontWinR.position.set(1.82, 1.72, cd / 2 + 0.02);
  cottage.add(frontWinR);

  // East & West side windows + round attic gable heart-windows
  [-1, 1].forEach(side => {
    const sideWin = makeCottageWindow(1.3, 1.15, matWindowGlow, matShutter, matDarkWood, true);
    sideWin.position.set(side * (cw / 2 + 0.02), 1.72, 0.1);
    sideWin.rotation.y = side * (Math.PI / 2);
    cottage.add(sideWin);

    // Round gable attic window with cute sculpted heart
    const attic = new THREE.Group();
    attic.position.set(side * (cw / 2 + 0.03), ch + 1.05, 0);
    attic.rotation.y = side * (Math.PI / 2);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.065, 10, 24), matDarkWood);
    attic.add(ring);
    const pane = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), matWindowGlow);
    pane.position.z = -0.01;
    attic.add(pane);
    const hMesh = new THREE.Mesh(createHeartGeometry(0.18), new THREE.MeshStandardMaterial({ color: 0xC85B6E, roughness: 0.5 }));
    hMesh.position.z = 0.03;
    attic.add(hMesh);
    cottage.add(attic);
  });

  // Back wall cozy double window so rotating behind the house is just as charming!
  const backWin = makeCottageWindow(1.6, 1.15, matWindowGlow, matShutter, matDarkWood, true);
  backWin.position.set(0, 1.72, -cd / 2 - 0.02);
  backWin.rotation.y = Math.PI;
  cottage.add(backWin);

  // ---------------------------------------------------------
  // 3. INVITING ROSE-DRAPED FRONT DOOR & PORCH (Interactive!)
  // ---------------------------------------------------------
  const doorArea = new THREE.Group();
  doorArea.position.set(0, 0, cd / 2);
  cottage.add(doorArea);

  // Porch wooden landing, steps & welcome mat
  const porch = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.34, 1.05, 2, 0.04), matWood);
  porch.position.set(0, 0.17, 0.5);
  porch.castShadow = true; porch.receiveShadow = true;
  doorArea.add(porch);

  const step = new THREE.Mesh(new RoundedBoxGeometry(1.75, 0.17, 0.52, 2, 0.03), matWood);
  step.position.set(0, 0.085, 1.15);
  step.castShadow = true; step.receiveShadow = true;
  doorArea.add(step);

  const matWelcome = new THREE.Mesh(
    new RoundedBoxGeometry(1.05, 0.035, 0.55, 2, 0.015),
    new THREE.MeshStandardMaterial({ color: 0xC38862, roughness: 0.95 })
  );
  matWelcome.position.set(0, 0.355, 0.56);
  matWelcome.receiveShadow = true;
  doorArea.add(matWelcome);

  // Warm glowing doorway recess behind the oak door
  const archW = 1.14, archRectH = 1.48, archR = archW / 2;
  const doorShape = new THREE.Shape();
  doorShape.moveTo(-archR, 0);
  doorShape.lineTo(-archR, archRectH);
  doorShape.absarc(0, archRectH, archR, Math.PI, 0, true);
  doorShape.lineTo(archR, 0);
  doorShape.closePath();

  const innerGlow = new THREE.Mesh(
    new THREE.ShapeGeometry(doorShape),
    new THREE.MeshBasicMaterial({ color: 0xFFF1C6 })
  );
  innerGlow.position.set(0, 0.34, 0.02);
  doorArea.add(innerGlow);

  // Carved cream doorframe surround
  const frameOuter = new THREE.Shape();
  const foR = archR + 0.1;
  frameOuter.moveTo(-foR, 0);
  frameOuter.lineTo(-foR, archRectH);
  frameOuter.absarc(0, archRectH, foR, Math.PI, 0, true);
  frameOuter.lineTo(foR, 0);
  frameOuter.closePath();
  frameOuter.holes.push(doorShape);
  const doorSurround = new THREE.Mesh(
    new THREE.ExtrudeGeometry(frameOuter, { depth: 0.14, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }),
    new THREE.MeshStandardMaterial({ color: 0xFFF8EE, roughness: 0.65 })
  );
  doorSurround.position.set(0, 0.34, 0.0);
  doorSurround.castShadow = true;
  doorArea.add(doorSurround);

  // Pivoting 3D Oak Arched Front Door Leaf!
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-archR, 0.34, 0.08);
  doorArea.add(doorPivot);

  const doorLeafGeo = new THREE.ExtrudeGeometry(doorShape, {
    depth: 0.09, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2
  });
  doorLeafGeo.translate(archR, 0, -0.045);
  const doorLeaf = new THREE.Mesh(
    doorLeafGeo,
    new THREE.MeshStandardMaterial({ map: darkWoodTex.map, color: 0xB86A54, roughness: 0.65 })
  );
  doorLeaf.castShadow = true;
  doorPivot.add(doorLeaf);

  // Door details: iron strap hinges, shiny brass doorknob, glowing heart windowpane
  [0.52, 1.38].forEach(hy => {
    const hinge = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.06, 0.03, 1, 0.01), matIron);
    hinge.position.set(0.16, hy, 0.065);
    doorPivot.add(hinge);
  });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), matBrass);
  knob.position.set(archW - 0.17, 0.96, 0.1);
  doorPivot.add(knob);

  const doorWinRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 10, 20), matDarkWood);
  doorWinRing.position.set(archR, 1.48, 0.065);
  doorPivot.add(doorWinRing);
  const doorWinGlass = new THREE.Mesh(new THREE.CircleGeometry(0.22, 18), matWindowGlow);
  doorWinGlass.position.set(archR, 1.48, 0.062);
  doorPivot.add(doorWinGlass);
  const doorHeart = new THREE.Mesh(createHeartGeometry(0.11), new THREE.MeshStandardMaterial({ color: 0xC85B6E, roughness: 0.45 }));
  doorHeart.position.set(archR, 1.48, 0.08);
  doorPivot.add(doorHeart);

  // 3D Wooden Trellis Rose Archway wrapping the porch!
  const archPts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const ang = Math.PI * (1 - t);
    const x = Math.cos(ang) * 0.96;
    const y = 1.68 + Math.sin(ang) * 0.98;
    archPts.push(new THREE.Vector3(x, y, 0.24));
  }
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.96, 0.34, 0.24),
    ...archPts,
    new THREE.Vector3(0.96, 0.34, 0.24)
  ]);
  const trellisArch = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 36, 0.055, 8, false), matDarkWood);
  trellisArch.castShadow = true;
  doorArea.add(trellisArch);

  // Lush climbing vine leaves + abundant sculpted 3D roses & daisies across the archway!
  const archRoseCols = [0xC94760, 0xE88296, 0xFBF0E4, 0xC94760, 0xF2A68E, 0xE88296, 0xC94760, 0xFBF0E4, 0xC94760, 0xE88296, 0xF2A68E];
  const vineLeafA = new THREE.MeshStandardMaterial({ color: 0x4E7C52, roughness: 0.8 });
  const vineLeafB = new THREE.MeshStandardMaterial({ color: 0x6D9C68, roughness: 0.78 });
  for (let i = 1; i <= 15; i++) {
    const pt = archCurve.getPoint(i / 16);
    // Foliage clusters clinging to trellis
    for (let k = 0; k < 2; k++) {
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 1), k ? vineLeafB : vineLeafA);
      leaf.position.set(pt.x + (k ? 0.08 : -0.08), pt.y + (k ? 0.04 : -0.04), pt.z + 0.04);
      leaf.scale.set(1.2, 0.85, 0.9);
      leaf.castShadow = true;
      doorArea.add(leaf);
    }
    const rose = build3DRose(archRoseCols[i % archRoseCols.length], 0.92 + (i % 3) * 0.08);
    rose.position.set(pt.x + ((i % 2) - 0.5) * 0.09, pt.y + 0.03, pt.z + 0.13);
    rose.rotation.set(Math.PI / 2 - 0.25, 0, i * 0.8);
    doorArea.add(rose);

    if (i % 3 === 0) {
      const daisy = build3DDaisy(0xFFFDF6, 0xF2C45A, 0.82);
      daisy.position.set(pt.x + (i < 8 ? -0.14 : 0.14), pt.y - 0.04, pt.z + 0.12);
      daisy.rotation.x = Math.PI / 2;
      doorArea.add(daisy);
    }
  }

  // Crisp carved wooden welcome signpost perched cleanly beside the front porch steps
  const nameTex = createNameplateTexture(CONFIG.herName);
  const signPost = new THREE.Group();
  signPost.position.set(-1.38, 0, 1.62);
  signPost.rotation.y = 0.38;
  const spPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.28, 8), matDarkWood);
  spPole.position.y = 0.64; spPole.castShadow = true; signPost.add(spPole);
  const nameSign = new THREE.Mesh(
    new RoundedBoxGeometry(1.38, 0.44, 0.08, 2, 0.02),
    [
      matDarkWood, matDarkWood, matDarkWood, matDarkWood,
      new THREE.MeshStandardMaterial({ map: nameTex, roughness: 0.55 }),
      new THREE.MeshStandardMaterial({ map: nameTex, roughness: 0.55 })
    ]
  );
  nameSign.position.set(0, 1.18, 0.02);
  nameSign.castShadow = true;
  signPost.add(nameSign);
  doorArea.add(signPost);

  // Hanging brass porch lantern right beside the door
  const porchLantern = new THREE.Group();
  porchLantern.position.set(0.98, 2.1, 0.45);
  const plHook = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.26), matIron);
  plHook.position.set(0, 0.15, -0.12); porchLantern.add(plHook);
  const plCap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.1, 6), matIron);
  plCap.position.y = 0.09; porchLantern.add(plCap);
  const plGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.18, 6), matLanternGlow);
  plGlass.position.y = -0.04; porchLantern.add(plGlass);
  const porchLight = new THREE.PointLight(0xFFCB77, 0, 8.5, 1.6);
  porchLight.position.set(0, -0.08, 0.25);
  porchLantern.add(porchLight);
  doorArea.add(porchLantern);

  // Flanking terracotta flowerpots with roses & daisies on the porch steps
  [-1.12, 1.12].forEach((px, idx) => {
    const potG = new THREE.Group();
    potG.position.set(px, 0, 0.88);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 12), matPot);
    pot.position.y = 0.17; pot.castShadow = true; pot.receiveShadow = true;
    potG.add(pot);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 16), matPot);
    rim.rotation.x = Math.PI / 2; rim.position.y = 0.34;
    potG.add(rim);
    const bush = makeFlowerBush('mixed', idx + 3);
    bush.scale.setScalar(0.68);
    bush.position.y = 0.28;
    potG.add(bush);
    doorArea.add(potG);
  });

  // Invisible generous click collider for the front door
  const doorHit = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 2.55, 0.9),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  doorHit.position.set(0, 1.55, 0.38);
  doorArea.add(doorHit);
  tagInteractive(doorArea, 'frontdoor', 'Open the rose-draped front door');
  hotspots.push({ id: 'frontdoor', label: 'Come inside', worldPos: new THREE.Vector3(0, 1.58, cd / 2 - 2.35 + 0.12), isDoor: true });

  // Door smooth open state (controlled externally on hover & click)
  let doorTargetAngle = 0;
  let doorCurrentAngle = 0;
  animations.push((t, dt) => {
    doorCurrentAngle += (doorTargetAngle - doorCurrentAngle) * Math.min(1, dt * 6.5);
    doorPivot.rotation.y = doorCurrentAngle;
  });

  // ---------------------------------------------------------
  // 4. TRANQUIL 3D KOI POND (right-front garden, Interactive!)
  // ---------------------------------------------------------
  const pondGroup = new THREE.Group();
  pondGroup.position.set(3.85, 0, 2.95);
  root.add(pondGroup);

  // Dark mossy recessed pond floor
  const pondBed = new THREE.Mesh(
    new THREE.CylinderGeometry(2.15, 2.0, 0.06, 32),
    new THREE.MeshStandardMaterial({ color: 0x264D5A, roughness: 0.95 })
  );
  pondBed.scale.set(1.12, 1, 0.92);
  pondBed.position.y = 0.025;
  pondGroup.add(pondBed);

  // Glossy translucent reflective water surface with scrolling bump map (single-pass for smooth 60fps!)
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x5CAEB8,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.84,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    bumpMap: waterBump,
    bumpScale: 0.025
  });
  const waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.12, 2.12, 0.04, 32), waterMat);
  waterMesh.scale.set(1.12, 1, 0.92);
  waterMesh.position.y = 0.065;
  waterMesh.receiveShadow = true;
  pondGroup.add(waterMesh);

  // Sculpted river stones ringing the pond edge
  const rockMats = [
    new THREE.MeshStandardMaterial({ color: 0xABA396, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x958D81, roughness: 0.92 }),
    new THREE.MeshStandardMaterial({ color: 0xBEB6A8, roughness: 0.85 })
  ];
  const rockGeo = new THREE.DodecahedronGeometry(0.28, 1);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const rx = Math.cos(a) * 2.38 * 1.08 + Math.sin(i * 3) * 0.08;
    const rz = Math.sin(a) * 1.98 + Math.cos(i * 2) * 0.08;
    const sc = 0.85 + (i % 3) * 0.25;
    const rock = new THREE.Mesh(rockGeo, rockMats[i % 3]);
    rock.scale.set(1.25 * sc, 0.56 * sc, 1.05 * sc);
    rock.position.set(rx, 0.12, rz);
    rock.rotation.y = i * 1.2;
    rock.receiveShadow = true;
    pondGroup.add(rock);
  }

  // Floating 3D lily pads + blooming pink lotus flowers
  const padMat = new THREE.MeshStandardMaterial({ color: 0x568F5A, roughness: 0.65 });
  const padDefs = [[-0.95, 0.55, 0.36, true], [0.95, -0.58, 0.34, true], [0.25, 0.98, 0.28, false], [-1.2, -0.4, 0.26, false]];
  const lilyPads = [];
  padDefs.forEach(([px, pz, r, hasLotus], idx) => {
    const pShape = new THREE.Shape();
    pShape.moveTo(0, 0);
    pShape.absarc(0, 0, r, 0.28, Math.PI * 2 - 0.28, false);
    pShape.lineTo(0, 0);
    const pad = new THREE.Mesh(new THREE.ExtrudeGeometry(pShape, { depth: 0.02, bevelEnabled: false }), padMat);
    pad.rotation.x = -Math.PI / 2;
    pad.rotation.z = idx * 1.5;
    pad.position.set(px, 0.095, pz);
    pad.receiveShadow = true;
    pondGroup.add(pad);
    lilyPads.push({ mesh: pad, baseY: 0.095, phase: idx * 1.4 });

    if (hasLotus) {
      const lotus = build3DRose(0xF59CB4, 1.05);
      lotus.position.set(px, 0.125, pz);
      pondGroup.add(lotus);
      lilyPads.push({ mesh: lotus, baseY: 0.125, phase: idx * 1.4 });
    }
  });

  // Sculpted 3D Koi Fish swimming gently inside the pond!
  function makeKoi(bodyHex, spotHex) {
    const k = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.25 });
    const sMat = new THREE.MeshStandardMaterial({ color: spotHex, roughness: 0.25 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), bMat);
    body.scale.set(0.65, 0.5, 1.85);
    k.add(body);
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), sMat);
    spot.position.set(0, 0.035, 0.05);
    k.add(spot);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.19, 4), bMat);
    tail.rotation.x = -Math.PI / 2;
    tail.scale.set(0.35, 1, 1);
    tail.position.z = -0.24;
    k.add(tail);
    return { group: k, tail };
  }
  const koiList = [
    { ...makeKoi(0xF07846, 0xFFFDF6), rx: 1.15, rz: 0.78, speed: 0.36, phase: 0 },
    { ...makeKoi(0xFFF6EC, 0xE25B4B), rx: 0.92, rz: 0.85, speed: -0.29, phase: 2.3 },
    { ...makeKoi(0xF4B74E, 0xFFF8E6), rx: 0.65, rz: 0.52, speed: 0.42, phase: 4.1 }
  ];
  koiList.forEach(k => pondGroup.add(k.group));

  // Pond reeds & cattails
  const reedGroup = new THREE.Group();
  reedGroup.position.set(2.05, 0, -1.15);
  for (let i = 0; i < 6; i++) {
    const reed = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.025, 0.85 + (i % 3) * 0.22, 6),
      new THREE.MeshStandardMaterial({ color: i % 2 ? 0x588255 : 0x6E9B67, roughness: 0.85 })
    );
    reed.position.set((i - 2.5) * 0.1, 0.45, (i % 2) * 0.12);
    reed.rotation.z = (i - 2.5) * 0.08;
    reedGroup.add(reed);
    if (i === 1 || i === 4) {
      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.14, 4, 8), new THREE.MeshStandardMaterial({ color: 0x7A543E, roughness: 0.9 }));
      head.position.set(reed.position.x + Math.sin(-reed.rotation.z) * 0.38, 0.85, reed.position.z);
      reedGroup.add(head);
    }
  }
  pondGroup.add(reedGroup);

  // Carved stone pond lantern with warm night glow
  const stoneLantern = new THREE.Group();
  stoneLantern.position.set(-1.95, 0, 1.55);
  const slBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.52, 6), rockMats[0]);
  slBase.position.y = 0.26; slBase.castShadow = true; stoneLantern.add(slBase);
  const slBox = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 6), matLanternGlow);
  slBox.position.y = 0.67; stoneLantern.add(slBox);
  const slRoof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.22, 6), rockMats[1]);
  slRoof.position.y = 0.92; slRoof.castShadow = true; stoneLantern.add(slRoof);
  const pondLight = new THREE.PointLight(0xFFCA75, 0, 6.5, 1.8);
  pondLight.position.set(0, 0.72, 0);
  stoneLantern.add(pondLight);
  pondGroup.add(stoneLantern);

  tagInteractive(pondGroup, 'pond', 'Wishing koi pond');
  hotspots.push({ id: 'pond', label: 'Wishing koi pond', worldPos: new THREE.Vector3(3.85, 0.95, 2.95) });

  // Live 3D Koi Feeding pellets & splash rings!
  const pelletGeo = new THREE.SphereGeometry(0.042, 6, 5);
  const pelletMat = new THREE.MeshStandardMaterial({ color: 0xE6B566, roughness: 0.7 });
  const pellets = [];
  for (let i = 0; i < 6; i++) {
    const pm = new THREE.Mesh(pelletGeo, pelletMat);
    pm.visible = false;
    pondGroup.add(pm);
    pellets.push({ mesh: pm, x: 0, z: 0, life: 0 });
  }
  const rippleRings = [];
  const ringGeo = new THREE.RingGeometry(0.06, 0.095, 20);
  for (let i = 0; i < 4; i++) {
    const rm = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0, side: THREE.DoubleSide }));
    rm.rotation.x = -Math.PI / 2;
    rm.position.y = 0.09;
    pondGroup.add(rm);
    rippleRings.push({ mesh: rm, age: 10, maxAge: 1.4 });
  }

  let feedTimer = 0;
  let feedTarget = new THREE.Vector2(0, 0);
  let weatherMode = 'clear';

  function spawnRipple(x, z) {
    const slot = rippleRings.find(r => r.age >= r.maxAge) || rippleRings[0];
    slot.mesh.position.set(x, 0.092, z);
    slot.age = 0;
  }

  function triggerKoiFeed() {
    feedTimer = 5.6;
    feedTarget.set((Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.65);
    pellets.forEach((p, idx) => {
      const a = (idx / pellets.length) * Math.PI * 2;
      const r = 0.14 + Math.random() * 0.28;
      p.x = feedTarget.x + Math.cos(a) * r;
      p.z = feedTarget.y + Math.sin(a) * r;
      p.life = 2.4 + idx * 0.48;
      p.mesh.position.set(p.x, 0.095, p.z);
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
    });
    spawnRipple(feedTarget.x, feedTarget.y);
  }

  // Initialize koi positions cleanly
  koiList.forEach(k => {
    k.curX = Math.cos(k.phase) * k.rx;
    k.curZ = Math.sin(k.phase * 1.5) * k.rz * 0.82;
    k.group.position.set(k.curX, 0.055, k.curZ);
  });

  // Animate water ripples, lily pads, rain splashes & feeding koi fish!
  let rainRippleAcc = 0;
  animations.push((t, dt) => {
    const rippleSpd = weatherMode === 'rain' ? 2.6 : 1.0;
    waterBump.offset.x += dt * 0.03 * rippleSpd;
    waterBump.offset.y += dt * 0.02 * rippleSpd;
    if (weatherMode === 'rain') {
      rainRippleAcc += dt;
      if (rainRippleAcc > 0.35) {
        rainRippleAcc = 0;
        spawnRipple((Math.random() - 0.5) * 2.8, (Math.random() - 0.5) * 2.2);
      }
    }
    lilyPads.forEach(lp => { lp.mesh.position.y = lp.baseY + Math.sin(t * 1.4 + lp.phase) * 0.008; });

    // Update expanding water rings
    rippleRings.forEach(r => {
      if (r.age < r.maxAge) {
        r.age += dt;
        const p = Math.min(1, r.age / r.maxAge);
        r.mesh.scale.setScalar(0.8 + p * 4.2);
        r.mesh.material.opacity = (1 - p) * 0.52;
      } else {
        r.mesh.material.opacity = 0;
      }
    });

    // Update floating koi food pellets
    if (feedTimer > 0) feedTimer = Math.max(0, feedTimer - dt);
    pellets.forEach(p => {
      if (p.life > 0) {
        p.life -= dt;
        p.mesh.position.y = 0.095 + Math.sin(t * 5 + p.x * 4) * 0.012;
        if (p.life < 0.35) p.mesh.scale.setScalar(Math.max(0.01, p.life / 0.35));
        if (p.life <= 0) { p.mesh.visible = false; spawnRipple(p.x, p.z); }
      }
    });

    koiList.forEach((k, idx) => {
      let goalX, goalZ;
      if (feedTimer > 0) {
        const orbitA = t * (1.8 + idx * 0.35) + idx * 2.1;
        goalX = feedTarget.x + Math.cos(orbitA) * 0.32;
        goalZ = feedTarget.y + Math.sin(orbitA) * 0.28;
      } else {
        const ang = t * k.speed + k.phase;
        goalX = Math.cos(ang) * k.rx;
        goalZ = Math.sin(ang * 1.5) * k.rz * 0.82;
      }
      const lerpAmt = Math.min(1, dt * (feedTimer > 0 ? 3.2 : 2.2));
      const dx = goalX - k.curX, dz = goalZ - k.curZ;
      k.curX += dx * lerpAmt;
      k.curZ += dz * lerpAmt;
      k.group.position.set(k.curX, feedTimer > 0 ? 0.072 : 0.055, k.curZ);
      if (Math.hypot(dx, dz) > 0.002) {
        const targetRot = Math.atan2(dx, dz);
        let diff = targetRot - k.group.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        k.group.rotation.y += diff * Math.min(1, dt * 6);
      }
      k.tail.rotation.y = Math.sin(t * (feedTimer > 0 ? 16 : 7.5) + k.phase) * (feedTimer > 0 ? 0.48 : 0.34);
    });
  });

  // ---------------------------------------------------------
  // 5. COZY 3D WOODEN GARDEN GAZEBO (left-front garden, Interactive!)
  // ---------------------------------------------------------
  const gazebo = new THREE.Group();
  gazebo.position.set(-4.1, 0, 2.65);
  root.add(gazebo);

  const gR = 2.05;
  // Hexagonal raised timber deck + entry step
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(gR, gR + 0.08, 0.34, 6), matWood);
  deck.position.y = 0.17;
  deck.castShadow = true; deck.receiveShadow = true;
  gazebo.add(deck);

  const gStep = new THREE.Mesh(new RoundedBoxGeometry(0.65, 0.16, 1.05, 2, 0.03), matWood);
  gStep.position.set(gR - 0.05, 0.08, 0.25);
  gStep.castShadow = true; gStep.receiveShadow = true;
  gazebo.add(gStep);

  // 6 turned wooden corner posts & decorative railings (leaving front-right open for entry!)
  const postAngles = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    postAngles.push(a);
    const px = Math.cos(a) * (gR - 0.18), pz = Math.sin(a) * (gR - 0.18);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 2.35, 10), matWood);
    post.position.set(px, 0.34 + 1.175, pz);
    post.castShadow = true;
    gazebo.add(post);

    // Climbing rose vines spiraling up two front posts!
    if (i === 0 || i === 1) {
      for (let v = 0; v < 5; v++) {
        const va = v * 1.1;
        const vy = 0.65 + v * 0.38;
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 1), vineLeafB);
        leaf.position.set(px + Math.cos(va) * 0.12, vy, pz + Math.sin(va) * 0.12);
        gazebo.add(leaf);
        const rose = build3DRose(v % 2 ? 0xE88296 : 0xC94760, 0.78);
        rose.position.set(px + Math.cos(va) * 0.16, vy + 0.03, pz + Math.sin(va) * 0.16);
        gazebo.add(rose);
      }
    }
  }
  // Railings on 4 sides (skipping the front-right entrance segment i=5)
  const railMat = new THREE.MeshStandardMaterial({ color: 0xF5E9DA, roughness: 0.72 });
  for (let i = 0; i < 5; i++) {
    const a1 = postAngles[i], a2 = postAngles[(i + 1) % 6];
    const x1 = Math.cos(a1) * (gR - 0.18), z1 = Math.sin(a1) * (gR - 0.18);
    const x2 = Math.cos(a2) * (gR - 0.18), z2 = Math.sin(a2) * (gR - 0.18);
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(x2 - x1, z2 - z1);
    [0.52, 1.05].forEach(ry => {
      const r = new THREE.Mesh(new RoundedBoxGeometry(0.07, 0.08, len, 1, 0.015), railMat);
      r.position.set((x1 + x2) / 2, ry, (z1 + z2) / 2);
      r.rotation.y = ang;
      r.castShadow = true;
      gazebo.add(r);
    });
  }

  // Cozy cushioned wooden garden bench inside the gazebo
  const bench = new THREE.Group();
  bench.position.set(-0.42, 0.34, -0.32);
  bench.rotation.y = 0.65;
  const bSeat = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.12, 0.62, 2, 0.03), matDarkWood);
  bSeat.position.y = 0.42; bSeat.castShadow = true; bench.add(bSeat);
  const bBack = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.56, 0.1, 2, 0.03), matDarkWood);
  bBack.position.set(0, 0.72, -0.26); bBack.castShadow = true; bench.add(bBack);
  [-0.58, 0.58].forEach(lx => {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.1, 0.42, 0.54, 1, 0.02), matDarkWood);
    leg.position.set(lx, 0.21, 0); bench.add(leg);
  });
  const bCush = new THREE.Mesh(
    new RoundedBoxGeometry(1.36, 0.13, 0.52, 3, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xEFAFB9, roughness: 0.85 })
  );
  bCush.position.set(0, 0.53, 0.02); bench.add(bCush);
  const bPillow = new THREE.Mesh(
    new RoundedBoxGeometry(0.36, 0.32, 0.16, 3, 0.06),
    new THREE.MeshStandardMaterial({ color: 0xFFF8EE, roughness: 0.85 })
  );
  bPillow.position.set(-0.42, 0.72, -0.1); bPillow.rotation.z = 0.15;
  bench.add(bPillow);
  gazebo.add(bench);

  // Shingled 6-sided pagoda gazebo roof + brass finial + warm hanging lantern!
  const gzRoof = new THREE.Mesh(new THREE.ConeGeometry(gR + 0.42, 1.48, 6), matGazeboRoof);
  gzRoof.position.y = 3.35;
  gzRoof.castShadow = true; gzRoof.receiveShadow = true;
  gazebo.add(gzRoof);
  const gzRim = new THREE.Mesh(new THREE.CylinderGeometry(gR + 0.38, gR + 0.42, 0.12, 6), matDarkWood);
  gzRim.position.y = 2.64;
  gazebo.add(gzRim);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), matBrass);
  finial.position.y = 4.16;
  gazebo.add(finial);

  const gzCord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 6), matIron);
  gzCord.position.y = 2.55; gazebo.add(gzCord);
  const gzBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), matLanternGlow);
  gzBulb.position.y = 2.24; gazebo.add(gzBulb);
  const gazeboLight = new THREE.PointLight(0xFFCB77, 0, 7.5, 1.8);
  gazeboLight.position.set(0, 2.15, 0);
  gazebo.add(gazeboLight);

  tagInteractive(gazebo, 'gazebo', 'Garden gazebo');
  hotspots.push({ id: 'gazebo', label: 'Garden gazebo', worldPos: new THREE.Vector3(-4.1, 4.45, 2.65) });

  // ---------------------------------------------------------
  // 6. ASSORTED ROSE & WILDFLOWER BEDS + FLOWERING TREES
  // ---------------------------------------------------------
  const flowerBedGroup = new THREE.Group();
  const interactiveClusters = [
    [-2.45, 0.75, 'roses', 1], [-1.75, 1.25, 'mixed', 2],
    [1.85, 1.2, 'roses', 3], [2.55, 0.72, 'mixed', 4]
  ];
  interactiveClusters.forEach(([x, z, style, sd]) => {
    const b = makeFlowerBush(style, sd);
    b.position.set(x, 0, z);
    b.scale.setScalar(1.08);
    flowerBedGroup.add(b);
  });
  root.add(flowerBedGroup);
  tagInteractive(flowerBedGroup, 'flowers', 'Roses & wildflowers');
  hotspots.push({ id: 'flowers', label: 'Roses & wildflowers', worldPos: new THREE.Vector3(-2.15, 0.95, 1.05) });

  // Decorative flowers scattered all around the garden (front, sides, pond, gazebo, back!)
  const extraFlowers = [
    [-5.8, 5.2, 'wild', 1], [-3.2, 5.8, 'roses', 2], [-1.4, 5.8, 'mixed', 3],
    [1.55, 5.6, 'wild', 4], [3.55, 5.7, 'mixed', 5], [5.85, 4.9, 'roses', 6],
    [6.1, 1.1, 'wild', 7], [4.1, -0.5, 'mixed', 8], [-4.3, -0.35, 'roses', 9],
    [-6.1, 0.7, 'wild', 10], [-5.8, -5.8, 'mixed', 11], [0, -5.9, 'roses', 12],
    [5.8, -5.8, 'wild', 13], [3.5, -5.8, 'mixed', 14], [-3.2, -5.8, 'roses', 15]
  ];
  const swayBushes = [];
  extraFlowers.forEach(([x, z, style, sd]) => {
    const b = makeFlowerBush(style, sd);
    b.position.set(x, 0, z);
    b.rotation.y = sd * 0.9;
    b.scale.setScalar(0.85 + (sd % 3) * 0.14);
    root.add(b);
    swayBushes.push({ mesh: b, phase: sd * 0.8 });
  });

  // Two lush flowering cottage trees framing the house & garden!
  const treeL = makeFloweringTree(1.08);
  treeL.group.position.set(-5.25, 0, -2.55);
  root.add(treeL.group);
  const treeR = makeFloweringTree(1.0);
  treeR.group.position.set(5.15, 0, -3.15);
  root.add(treeR.group);

  animations.push((t) => {
    treeL.canopy.rotation.z = Math.sin(t * 0.8) * 0.025;
    treeR.canopy.rotation.z = Math.sin(t * 0.75 + 1.5) * 0.025;
    swayBushes.forEach(b => { b.mesh.rotation.z = Math.sin(t * 1.2 + b.phase) * 0.02; });
  });

  // ---------------------------------------------------------
  // 6B. COZY 3D GARDEN MAILBOX (with animated red flag!)
  // ---------------------------------------------------------
  const mailboxGroup = new THREE.Group();
  mailboxGroup.position.set(1.25, 0, 5.15);
  mailboxGroup.rotation.y = -0.35;
  const mbPost = new THREE.Mesh(new RoundedBoxGeometry(0.14, 1.05, 0.14, 2, 0.02), matDarkWood);
  mbPost.position.y = 0.525; mbPost.castShadow = true; mailboxGroup.add(mbPost);
  const mbArm = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.1, 0.12, 2, 0.02), matDarkWood);
  mbArm.position.set(0, 1.02, 0); mailboxGroup.add(mbArm);

  const mbBodyMat = new THREE.MeshStandardMaterial({ color: 0xF5E7DA, roughness: 0.48, metalness: 0.12 });
  const mbTrimMat = new THREE.MeshStandardMaterial({ color: 0xC85B6E, roughness: 0.45 });
  const mbBase = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.24, 0.68, 2, 0.02), mbBodyMat);
  mbBase.position.set(0, 1.18, 0); mbBase.castShadow = true; mailboxGroup.add(mbBase);
  const mbArch = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.68, 16, 1, false, 0, Math.PI), mbBodyMat);
  mbArch.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  mbArch.position.set(0, 1.3, 0); mbArch.castShadow = true; mailboxGroup.add(mbArch);
  // Front door plate + tiny heart badge
  const mbDoor = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.34, 0.04, 2, 0.02), mbTrimMat);
  mbDoor.position.set(0, 1.24, 0.35); mailboxGroup.add(mbDoor);
  const mbKnob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), matBrass);
  mbKnob.position.set(0, 1.33, 0.38); mailboxGroup.add(mbKnob);
  const mbHeart = new THREE.Mesh(createHeartGeometry(0.085), new THREE.MeshStandardMaterial({ color: 0xFFFBF5, roughness: 0.4 }));
  mbHeart.position.set(0, 1.2, 0.385); mailboxGroup.add(mbHeart);

  // Pivoting 3D Red Mailbox Flag (flips UP when letters/special dates await!)
  const flagPivot = new THREE.Group();
  flagPivot.position.set(0.25, 1.22, 0.14);
  const flagStem = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.03), mbTrimMat);
  flagStem.position.y = 0.16; flagPivot.add(flagStem);
  const flagTip = new THREE.Mesh(new RoundedBoxGeometry(0.035, 0.12, 0.14, 1, 0.01), new THREE.MeshStandardMaterial({ color: 0xD9455B, roughness: 0.4 }));
  flagTip.position.set(0, 0.28, -0.055); flagPivot.add(flagTip);
  mailboxGroup.add(flagPivot);

  // Tiny flower cluster at the base of the mailbox post
  const mbRose = build3DRose(0xE88296, 0.72);
  mbRose.position.set(-0.18, 0.12, 0.14);
  mailboxGroup.add(mbRose);

  let mailboxFlagUp = true;
  let flagAngle = 0;
  animations.push((t, dt) => {
    const target = mailboxFlagUp ? 0 : Math.PI * 0.46;
    flagAngle += (target - flagAngle) * Math.min(1, dt * 6);
    flagPivot.rotation.x = flagAngle + (mailboxFlagUp ? Math.sin(t * 3.2) * 0.04 : 0);
  });

  root.add(mailboxGroup);
  tagInteractive(mailboxGroup, 'mailbox', 'Garden mailbox');
  hotspots.push({ id: 'mailbox', label: 'Garden mailbox', worldPos: new THREE.Vector3(1.25, 1.85, 5.15) });

  // ---------------------------------------------------------
  // 7. DRIFTING 3D PETALS, FIREFLIES, COZY RAIN & SOFT SNOW
  // ---------------------------------------------------------
  const petalsGroup = new THREE.Group();
  const petalGeo = new THREE.PlaneGeometry(0.14, 0.09);
  const petalMats = [
    new THREE.MeshBasicMaterial({ color: 0xF4A6B8, side: THREE.DoubleSide }),
    new THREE.MeshBasicMaterial({ color: 0xFFF2E6, side: THREE.DoubleSide })
  ];
  const petals = [];
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(petalGeo, petalMats[i % 2]);
    petalsGroup.add(m);
    petals.push({ mesh: m, x0: (Math.random() - 0.5) * 12, z0: (Math.random() - 0.5) * 12, phase: Math.random(), spd: 0.08 + Math.random() * 0.06 });
  }
  root.add(petalsGroup);

  const firefliesGroup = new THREE.Group();
  const flyGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const fireflies = [];
  for (let i = 0; i < 20; i++) {
    const fMat = new THREE.MeshBasicMaterial({ color: 0xFFE996, transparent: true, opacity: 0.85 });
    const m = new THREE.Mesh(flyGeo, fMat);
    firefliesGroup.add(m);
    fireflies.push({
      mesh: m,
      bx: (Math.random() - 0.5) * 12.5,
      by: 0.65 + Math.random() * 2.4,
      bz: (Math.random() - 0.5) * 12.5,
      phase: Math.random() * Math.PI * 2
    });
  }
  firefliesGroup.visible = false;
  root.add(firefliesGroup);

  // Single-draw-call 3D Rain streaks (LineSegments)
  const RAIN_COUNT = 200;
  const rainPos = new Float32Array(RAIN_COUNT * 6);
  const rainData = [];
  for (let i = 0; i < RAIN_COUNT; i++) {
    const rx = (Math.random() - 0.5) * 15;
    const ry = Math.random() * 9.5;
    const rz = (Math.random() - 0.5) * 15;
    rainData.push({ x: rx, y: ry, z: rz, spd: 8.5 + Math.random() * 4.5 });
    const o = i * 6;
    rainPos[o] = rx; rainPos[o + 1] = ry; rainPos[o + 2] = rz;
    rainPos[o + 3] = rx - 0.1; rainPos[o + 4] = ry - 0.55; rainPos[o + 5] = rz + 0.06;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainLines = new THREE.LineSegments(
    rainGeo,
    new THREE.LineBasicMaterial({ color: 0xC8DFF2, transparent: true, opacity: 0.58 })
  );
  rainLines.visible = false;
  root.add(rainLines);

  // Single-draw-call 3D Soft Snowflakes (Points with soft round texture)
  const snowCanvas = document.createElement('canvas');
  snowCanvas.width = 32; snowCanvas.height = 32;
  const sctx = snowCanvas.getContext('2d');
  const sg = sctx.createRadialGradient(16, 16, 2, 16, 16, 15);
  sg.addColorStop(0, 'rgba(255,255,255,0.95)');
  sg.addColorStop(1, 'rgba(255,255,255,0)');
  sctx.fillStyle = sg; sctx.fillRect(0, 0, 32, 32);
  const snowTex = new THREE.CanvasTexture(snowCanvas);

  const SNOW_COUNT = 220;
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  const snowData = [];
  for (let i = 0; i < SNOW_COUNT; i++) {
    const sx = (Math.random() - 0.5) * 15.5;
    const sy = Math.random() * 9.5;
    const sz = (Math.random() - 0.5) * 15.5;
    snowData.push({ x: sx, y: sy, z: sz, spd: 1.0 + Math.random() * 0.9, ph: Math.random() * Math.PI * 2 });
    snowPos[i * 3] = sx; snowPos[i * 3 + 1] = sy; snowPos[i * 3 + 2] = sz;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ map: snowTex, size: 0.24, transparent: true, opacity: 0.9, depthWrite: false })
  );
  snowPoints.visible = false;
  root.add(snowPoints);

  let lastTod = 'day';
  function syncWeatherVisuals() {
    rainLines.visible = weatherMode === 'rain';
    snowPoints.visible = weatherMode === 'snow';
    petalsGroup.visible = weatherMode === 'clear' && lastTod !== 'night';
    firefliesGroup.visible = lastTod === 'night' && weatherMode !== 'rain';
  }

  animations.push((t, dt) => {
    if (petalsGroup.visible) {
      petals.forEach(p => {
        const k = (t * p.spd + p.phase) % 1;
        p.mesh.position.set(p.x0 + Math.sin(k * 6 + p.phase * 10) * 0.8 + k * 1.4, 5.2 - k * 5.0, p.z0 + Math.cos(k * 5) * 0.6);
        p.mesh.rotation.set(k * 5, k * 4, k * 3);
      });
    }
    if (firefliesGroup.visible) {
      fireflies.forEach(f => {
        f.mesh.position.set(
          f.bx + Math.sin(t * 0.7 + f.phase) * 0.45,
          f.by + Math.sin(t * 1.1 + f.phase * 2) * 0.28,
          f.bz + Math.cos(t * 0.6 + f.phase) * 0.45
        );
        f.mesh.material.opacity = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.2 + f.phase * 3));
      });
    }
    if (rainLines.visible) {
      const arr = rainGeo.attributes.position.array;
      for (let i = 0; i < RAIN_COUNT; i++) {
        const d = rainData[i];
        d.y -= d.spd * dt;
        d.x -= 0.7 * dt;
        if (d.y < 0.1) { d.y = 8.8 + Math.random() * 1.5; d.x = (Math.random() - 0.5) * 15; d.z = (Math.random() - 0.5) * 15; }
        const o = i * 6;
        arr[o] = d.x; arr[o + 1] = d.y; arr[o + 2] = d.z;
        arr[o + 3] = d.x - 0.1; arr[o + 4] = d.y - 0.55; arr[o + 5] = d.z + 0.06;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    if (snowPoints.visible) {
      const arr = snowGeo.attributes.position.array;
      for (let i = 0; i < SNOW_COUNT; i++) {
        const d = snowData[i];
        d.y -= d.spd * dt;
        const sx = d.x + Math.sin(t * 1.2 + d.ph) * 0.35;
        const sz = d.z + Math.cos(t * 0.9 + d.ph) * 0.35;
        if (d.y < 0.08) { d.y = 8.8 + Math.random() * 1.5; d.x = (Math.random() - 0.5) * 15.5; d.z = (Math.random() - 0.5) * 15.5; }
        arr[i * 3] = sx; arr[i * 3 + 1] = d.y; arr[i * 3 + 2] = sz;
      }
      snowGeo.attributes.position.needsUpdate = true;
    }
  });

  // Soft grounded ambient-occlusion contact shadows for cozy diorama depth!
  const shCottage = createContactShadow(4.1, 3.15, 0.36); shCottage.position.set(0, 0.015, -2.35); root.add(shCottage);
  const shGazebo = createContactShadow(2.4, 2.4, 0.34); shGazebo.position.set(-4.1, 0.015, 2.65); root.add(shGazebo);
  const shMailbox = createContactShadow(0.55, 0.55, 0.28); shMailbox.position.set(1.25, 0.015, 5.15); root.add(shMailbox);

  // ---------------------------------------------------------
  // LIGHTING, WEATHER, MAILBOX & INTERACTION API
  // ---------------------------------------------------------
  function setTimeOfDay(tod) {
    lastTod = tod;
    const night = tod === 'night', sunset = tod === 'sunset';
    matWindowGlow.emissiveIntensity = night ? 1.75 : sunset ? 0.9 : (weatherMode === 'rain' ? 0.55 : 0.18);
    matLanternGlow.emissiveIntensity = night ? 2.0 : sunset ? 1.0 : (weatherMode === 'rain' ? 0.7 : 0.22);
    porchLight.intensity = night ? 4.4 : sunset ? 1.6 : (weatherMode === 'rain' ? 0.9 : 0);
    gazeboLight.intensity = night ? 4.0 : sunset ? 1.5 : (weatherMode === 'rain' ? 0.8 : 0);
    pondLight.intensity = night ? 3.4 : sunset ? 1.2 : (weatherMode === 'rain' ? 0.7 : 0);
    waterMat.color.setHex(night ? 0x2A4F68 : sunset ? 0x7A8396 : (weatherMode === 'rain' ? 0x4C8094 : 0x5CAEB8));
    syncWeatherVisuals();
  }

  function setWeather(mode) {
    weatherMode = mode;
    setTimeOfDay(lastTod);
  }

  return {
    root,
    hotspots,
    cameraPreset: { pos: new THREE.Vector3(11.8, 9.6, 13.8), target: new THREE.Vector3(0, 1.3, 0.2) },
    update(t, dt) { animations.forEach(fn => fn(t, dt)); },
    setTimeOfDay,
    setWeather,
    setMailboxFlag(up) { mailboxFlagUp = !!up; },
    triggerKoiFeed,
    setDoorHover(hovering) { if (doorTargetAngle < 1.2) doorTargetAngle = hovering ? -0.32 : 0; },
    setDoorOpen(open) { doorTargetAngle = open ? -1.75 : 0; }
  };
}
