import * as THREE from 'three';

/**
 * Roster of 6 distinct high-detail realistic vehicles
 * Upgraded with smooth compound-curved lofted 3D automotive body shells (~4,000+ tris per car)
 */
export const VEHICLE_ROSTER = [
  {
    id: 'gtr_apex',
    name: 'N-GTR R36 APEX',
    category: 'JDM TWIN-TURBO AWD',
    origin: 'JAPAN // AWD 3.8L V6 TT',
    description: '圧倒的なトラクションを誇る4WDツインターボ。高速コーナーから山岳トンネルまで安定したグリップを発揮する万能マシン。',
    defaultColor: '#1254c7',
    caliperColor: '#f59e0b',
    accentColor: '#1e293b',
    rimColor: '#222730',
    soundProfile: 'i6_turbo',
    bodyStyle: 'jdm_coupe',
    stats: {
      topSpeedKmh: 322,
      accel: 9.2,
      handling: 9.0,
      nitro: 8.9,
    },
    physics: {
      maxSpeed: 84.5,
      accelForce: 40.5,
      brakeForce: 64.0,
      steerRate: 2.35,
      grip: 8.6,
      driftEase: 0.85,
      nitroBoost: 1.28,
    },
  },
  {
    id: 'rosso_v12',
    name: 'ROSSO V12 STRADALE',
    category: 'ITALIAN MID-ENGINE SUPERCAR',
    origin: 'ITALY // MR 6.5L NA V12',
    description: '鋭く低いウェッジシェイプと官能的な超高回転V12サウンド。海岸線の高速S字を剃刀のように切り裂くスーパースポーツ。',
    defaultColor: '#d91828',
    caliperColor: '#facc15',
    accentColor: '#14161a',
    rimColor: '#cbd5e1',
    soundProfile: 'v12_scream',
    bodyStyle: 'wedge_super',
    stats: {
      topSpeedKmh: 338,
      accel: 9.4,
      handling: 9.2,
      nitro: 8.7,
    },
    physics: {
      maxSpeed: 88.2,
      accelForce: 42.0,
      brakeForce: 66.0,
      steerRate: 2.48,
      grip: 8.8,
      driftEase: 0.95,
      nitroBoost: 1.26,
    },
  },
  {
    id: 'stuttgart_gt',
    name: 'STUTTGART 992 GT-RS',
    category: 'GERMAN TRACK PRECISION',
    origin: 'GERMANY // RR 4.0L FLAT-6',
    description: '大型スワンネックGTウイングが生む強烈なダウンフォース。山岳ヘアピンのブレーキングと旋回性能で右に出る者はいない。',
    defaultColor: '#cfd6df',
    caliperColor: '#22c55e',
    accentColor: '#17191e',
    rimColor: '#d4af37',
    soundProfile: 'flat6',
    bodyStyle: 'fastback_gt',
    stats: {
      topSpeedKmh: 315,
      accel: 9.0,
      handling: 9.9,
      nitro: 8.5,
    },
    physics: {
      maxSpeed: 82.8,
      accelForce: 39.8,
      brakeForce: 72.0,
      steerRate: 2.68,
      grip: 9.8,
      driftEase: 0.72,
      nitroBoost: 1.25,
    },
  },
  {
    id: 'valkyrie_lmp',
    name: 'VALKYRIE LMP-HYPER',
    category: 'LE MANS CARBON PROTOTYPE',
    origin: 'UK // HYBRID V10 HYPERCAR',
    description: 'ティアドロップ型キャノピーとシャークフィンを備えた究極のプロトタイプ。全車種最速の最高速と空力性能を誇る。',
    defaultColor: '#0c6e57',
    caliperColor: '#10b981',
    accentColor: '#0f1318',
    rimColor: '#1e242d',
    soundProfile: 'lmp_hybrid',
    bodyStyle: 'lmp_hyper',
    stats: {
      topSpeedKmh: 354,
      accel: 9.6,
      handling: 9.6,
      nitro: 9.4,
    },
    physics: {
      maxSpeed: 92.0,
      accelForce: 43.5,
      brakeForce: 70.0,
      steerRate: 2.55,
      grip: 9.5,
      driftEase: 0.78,
      nitroBoost: 1.30,
    },
  },
  {
    id: 'titan_v8',
    name: 'TITAN V8 HELLFIRE',
    category: 'SUPERCHARGED MUSCLE GT',
    origin: 'USA // FR 6.2L SUPERCHARGED V8',
    description: 'ボンネットから突き出すスーパーチャージャーと重低音V8トルク。豪快なドリフトでニトロを一気に溜め、直線で爆発的に加速する。',
    defaultColor: '#1b1e24',
    caliperColor: '#ef4444',
    accentColor: '#e2e8f0',
    rimColor: '#94a3b8',
    soundProfile: 'v8_muscle',
    bodyStyle: 'muscle_v8',
    stats: {
      topSpeedKmh: 328,
      accel: 9.1,
      handling: 8.2,
      nitro: 9.8,
    },
    physics: {
      maxSpeed: 86.0,
      accelForce: 41.2,
      brakeForce: 60.0,
      steerRate: 2.25,
      grip: 7.5,
      driftEase: 1.35,
      nitroBoost: 1.35,
    },
  },
  {
    id: 'solaris_ev',
    name: 'SOLARIS EV-PROTO X',
    category: 'NEXT-GEN TRI-MOTOR HYPER EV',
    origin: 'CONCEPT // AWD 1,400HP TRI-MOTOR',
    description: 'レーザーブレードLEDと流麗なエアロボディを持つ次世代ハイパーEV。ゼロ発進からの異次元トルクでライバルを置き去りにする。',
    defaultColor: '#f1f5f9',
    caliperColor: '#06b6d4',
    accentColor: '#0e1726',
    rimColor: '#334155',
    soundProfile: 'ev_hyper',
    bodyStyle: 'ev_concept',
    stats: {
      topSpeedKmh: 342,
      accel: 9.9,
      handling: 9.0,
      nitro: 9.3,
    },
    physics: {
      maxSpeed: 89.2,
      accelForce: 46.5,
      brakeForce: 67.0,
      steerRate: 2.42,
      grip: 8.9,
      driftEase: 0.88,
      nitroBoost: 1.29,
    },
  },
];

export const PAINT_SWATCHES = [
  { name: '純正カラー', hex: null },
  { name: 'ベイサイドブルー', hex: '#1254c7' },
  { name: 'ロッソコルサ', hex: '#d91828' },
  { name: 'チャンピオンホワイト', hex: '#f1f5f9' },
  { name: 'オブシディアンブラック', hex: '#181a20' },
  { name: 'エメラルドグリーン', hex: '#0c6e57' },
  { name: 'サンセットアンバー', hex: '#ea580c' },
  { name: 'チタニウムシルバー', hex: '#94a3b8' },
];

const smoothstep = (e0, e1, x) => {
  const t = THREE.MathUtils.clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Parametric High-Poly Compound-Curved Lofted Car Shell Builder
 * Generates a seamless 52 x 36 smooth-shaded 3D automotive body + flush glass greenhouse
 * with organic 3D fender haunches, coke-bottle waist, rounded plan-view nose/tail, and arched roof.
 */
function createLoftedBodyAndGlass(bodyStyle) {
  // Style tuning parameters for distinct silhouettes
  const cfg = {
    jdm_coupe:   { lenF: 2.28, lenR: -2.26, noseH: 0.46, hoodH: 0.80, roofH: 1.22, deckH: 0.87, cabinW: 0.76, fenderBulge: 0.11, roofZ0: -0.50, roofZ1: 0.25, winStart: 0.78, winEnd: -1.42 },
    wedge_super: { lenF: 2.34, lenR: -2.26, noseH: 0.34, hoodH: 0.68, roofH: 1.11, deckH: 0.76, cabinW: 0.73, fenderBulge: 0.13, roofZ0: -0.38, roofZ1: 0.28, winStart: 0.88, winEnd: -1.35 },
    fastback_gt: { lenF: 2.24, lenR: -2.22, noseH: 0.42, hoodH: 0.74, roofH: 1.20, deckH: 0.70, cabinW: 0.75, fenderBulge: 0.13, roofZ0: -0.42, roofZ1: 0.20, winStart: 0.74, winEnd: -1.55 },
    lmp_hyper:   { lenF: 2.38, lenR: -2.34, noseH: 0.30, hoodH: 0.58, roofH: 1.03, deckH: 0.60, cabinW: 0.54, fenderBulge: 0.16, roofZ0: -0.32, roofZ1: 0.35, winStart: 0.96, winEnd: -1.10 },
    muscle_v8:   { lenF: 2.30, lenR: -2.28, noseH: 0.56, hoodH: 0.85, roofH: 1.23, deckH: 0.86, cabinW: 0.78, fenderBulge: 0.11, roofZ0: -0.52, roofZ1: 0.18, winStart: 0.68, winEnd: -1.45 },
    ev_concept:  { lenF: 2.34, lenR: -2.26, noseH: 0.38, hoodH: 0.71, roofH: 1.13, deckH: 0.79, cabinW: 0.74, fenderBulge: 0.12, roofZ0: -0.44, roofZ1: 0.30, winStart: 0.92, winEnd: -1.48 },
  }[bodyStyle] || { lenF: 2.28, lenR: -2.26, noseH: 0.45, hoodH: 0.78, roofH: 1.20, deckH: 0.84, cabinW: 0.76, fenderBulge: 0.11, roofZ0: -0.45, roofZ1: 0.24, winStart: 0.78, winEnd: -1.42 };

  const zSegs = 54;
  const cSegs = 36; // full closed cross-section loop around car perimeter

  const sampleStation = (z, isGlassLayer = false) => {
    // Plan-view rounded nose & tail taper
    let halfW = 0.94;
    if (z > 1.35) {
      const t = (z - 1.35) / (cfg.lenF - 1.35);
      halfW *= Math.sqrt(Math.max(0.06, 1 - Math.pow(t, 2.3) * 0.72));
    } else if (z < -1.55) {
      const t = (-1.55 - z) / (-1.55 - cfg.lenR);
      halfW *= Math.sqrt(Math.max(0.18, 1 - Math.pow(t, 2.5) * 0.44));
    }

    // Organic 3D muscular wheel-arch fender haunches & coke-bottle door waist
    const frontArch = Math.exp(-Math.pow((z - 1.36) / 0.54, 2));
    const rearArch = Math.exp(-Math.pow((z + 1.34) / 0.58, 2));
    const doorWaist = Math.exp(-Math.pow((z - 0.05) / 0.68, 2));
    halfW += (frontArch * 0.88 + rearArch * 1.0) * cfg.fenderBulge - doorWaist * 0.045;

    // Lower body shoulder height (hood / beltline / rear deck)
    let beltY;
    if (z >= 0.75) {
      const t = smoothstep(cfg.lenF, 0.75, z);
      beltY = THREE.MathUtils.lerp(cfg.noseH * 0.55, cfg.hoodH, Math.pow(t, 0.72));
    } else if (z >= -1.25) {
      const t = smoothstep(0.75, -1.25, z);
      beltY = THREE.MathUtils.lerp(cfg.hoodH, cfg.deckH + 0.04, t);
    } else {
      const t = smoothstep(-1.25, cfg.lenR, z);
      beltY = THREE.MathUtils.lerp(cfg.deckH + 0.04, cfg.deckH * 0.72, Math.pow(t, 1.4));
    }

    // Cabin greenhouse elevation above beltline
    let cabinRaise = 0;
    if (z < cfg.winStart && z > cfg.winEnd) {
      const upF = smoothstep(cfg.winStart, cfg.roofZ1, z);
      const dnR = smoothstep(cfg.winEnd, cfg.roofZ0, z);
      cabinRaise = (cfg.roofH - beltY) * upF * dnR;
    }

    // Underbody ground clearance + wheel arch cutouts on outer rocker
    const wheelCut = Math.max(
      Math.exp(-Math.pow((z - 1.36) / 0.42, 2)),
      Math.exp(-Math.pow((z + 1.34) / 0.43, 2))
    );
    const bottomCenterY = 0.19 + (z > 1.7 ? (z - 1.7) * 0.06 : 0) + (z < -1.8 ? (-1.8 - z) * 0.10 : 0);

    // LMP Hypercar twin-pontoon channel sculpting
    const lmpChannel = bodyStyle === 'lmp_hyper' ? Math.exp(-Math.pow((z - 0.2) / 1.3, 2)) * 0.12 : 0;

    return { halfW, beltY, cabinRaise, bottomCenterY, wheelCut, lmpChannel };
  };

  // Build Main Body Mesh
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iz = 0; iz <= zSegs; iz++) {
    const vz = iz / zSegs;
    // Cosine spacing clusters extra vertices smoothly at curved front nose & rear bumper!
    const cosT = 0.5 - 0.5 * Math.cos(vz * Math.PI);
    const z = THREE.MathUtils.lerp(cfg.lenR, cfg.lenF, cosT);
    const st = sampleStation(z);

    for (let ic = 0; ic <= cSegs; ic++) {
      const u = ic / cSegs;
      // Angle around cross-section: 0 = bottom center, 0.25 = right rocker/door, 0.5 = top roof center, 0.75 = left door, 1 = bottom center
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta); // + right/left X symmetry (+1 at u=0.25, -1 at u=0.75)
      const cosC = -Math.cos(theta); // -1 at bottom (u=0), +1 at top center (u=0.5)

      let x, y;
      if (cosC < 0) {
        // Lower rocker & underbody curve
        const sideFrac = Math.pow(Math.abs(sinT), 0.72);
        x = Math.sign(sinT) * st.halfW * sideFrac;
        const archLift = st.wheelCut * Math.pow(Math.abs(sinT), 3.0) * 0.23;
        y = THREE.MathUtils.lerp(st.bottomCenterY, st.beltY * 0.52 + archLift, Math.pow(Math.abs(sinT), 1.4));
      } else {
        // Upper doors, muscular fender haunch crease, shoulder & cabin greenhouse!
        const absS = Math.abs(sinT);
        if (cosC < 0.58) {
          // Door panel up to fender shoulder crest
          const hFrac = cosC / 0.58;
          const bulge = Math.sin(hFrac * Math.PI) * 0.045;
          x = Math.sign(sinT) * (st.halfW + bulge);
          const archLift = st.wheelCut * 0.05 * (1 - hFrac);
          y = THREE.MathUtils.lerp(st.beltY * 0.52 + st.wheelCut * 0.23, st.beltY + archLift, Math.pow(hFrac, 0.82));
        } else {
          // Hood / Deck / Cabin tumblehome crown
          const topFrac = (cosC - 0.58) / 0.42; // 0 at shoulder -> 1 at centerline
          const lateralFrac = Math.pow(1 - topFrac, 0.86);
          // Smooth greenhouse step inward where cabin rises
          const cabinMask = st.cabinRaise > 0.015 ? smoothstep(0.08, 0.45, topFrac) : 0;
          const widthScale = THREE.MathUtils.lerp(1.0, cfg.cabinW, cabinMask * 0.55);
          x = Math.sign(sinT) * st.halfW * lateralFrac * widthScale;

          const crownCurve = Math.sqrt(Math.max(0, 1 - lateralFrac * lateralFrac)) * 0.045;
          const cabinProfile = Math.pow(Math.sin((1 - lateralFrac * 0.78) * Math.PI * 0.5), 1.35);
          y = st.beltY + crownCurve + st.cabinRaise * cabinProfile * cabinMask - st.lmpChannel * (1 - cabinMask) * Math.sin(lateralFrac * Math.PI);
        }
      }

      positions.push(x, y, z);
      uvs.push(u, vz);
    }
  }

  const stride = cSegs + 1;
  for (let iz = 0; iz < zSegs; iz++) {
    for (let ic = 0; ic < cSegs; ic++) {
      const a = iz * stride + ic;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const bodyGeo = new THREE.BufferGeometry();
  bodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  bodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  bodyGeo.setIndex(indices);
  bodyGeo.computeVertexNormals();

  // Build Matching Curved Flush Glass Cabin Shell (sits 6mm proud over window zones for crisp reflection!)
  const gPos = [];
  const gIdx = [];
  const gZSegs = 24;
  const gCSegs = 22;
  for (let iz = 0; iz <= gZSegs; iz++) {
    const t = iz / gZSegs;
    const z = THREE.MathUtils.lerp(cfg.winEnd + 0.12, cfg.winStart - 0.06, t);
    const st = sampleStation(z);
    const upF = smoothstep(cfg.winStart - 0.04, cfg.roofZ1, z);
    const dnR = smoothstep(cfg.winEnd + 0.08, cfg.roofZ0, z);
    const raise = Math.max(0.02, (cfg.roofH - st.beltY) * upF * dnR);

    for (let ic = 0; ic <= gCSegs; ic++) {
      const sNorm = (ic / gCSegs) * 2 - 1; // -1 (left window sill) .. +1 (right window sill)
      const absS = Math.abs(sNorm);
      // Leave painted roof center strip & A/C-pillar frame visible by arching glass slightly below roof peak
      const x = sNorm * st.halfW * cfg.cabinW * 0.985;
      const dome = Math.pow(Math.max(0, 1 - Math.pow(absS, 1.85)), 0.68);
      const y = st.beltY + 0.015 + raise * dome * 0.985;
      gPos.push(x, y, z);
    }
  }
  const gStride = gCSegs + 1;
  for (let iz = 0; iz < gZSegs; iz++) {
    for (let ic = 0; ic < gCSegs; ic++) {
      const a = iz * gStride + ic;
      const b = a + 1;
      const c = a + gStride;
      const d = c + 1;
      gIdx.push(a, b, c, b, d, c);
    }
  }
  const glassGeo = new THREE.BufferGeometry();
  glassGeo.setAttribute('position', new THREE.Float32BufferAttribute(gPos, 3));
  glassGeo.setIndex(gIdx);
  glassGeo.computeVertexNormals();

  return { bodyGeo, glassGeo, cfg };
}

/**
 * Creates a smooth curved airfoil wing blade geometry
 */
function createAirfoilWingGeometry(span, chord, camber = 0.045) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(chord * 0.35, camber + 0.032, chord, 0.008);
  shape.quadraticCurveTo(chord * 0.4, camber - 0.015, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: span,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-span * 0.5, 0, -chord * 0.5);
  return geo;
}

export function buildVehicleMesh(spec, textures, options = {}) {
  const { isPlayer = false, customColor = null } = options;
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintColor = new THREE.Color(customColor || spec.defaultColor);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintColor,
    metalness: spec.bodyStyle === 'lmp_hyper' && !customColor ? 0.68 : 0.80,
    roughness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    reflectivity: 1.0,
    envMapIntensity: 1.35,
    side: THREE.DoubleSide,
  });

  const carbonMat = new THREE.MeshStandardMaterial({
    map: textures.carbonTex,
    color: 0x20242c,
    roughness: 0.34,
    metalness: 0.45,
    envMapIntensity: 1.0,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a1018,
    metalness: 0.15,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.6,
    side: THREE.DoubleSide,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: 0x11141a,
    roughness: 0.58,
    metalness: 0.28,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe2ec,
    metalness: 0.92,
    roughness: 0.16,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(spec.bodyStyle === 'ev_concept' ? 0x67e8f9 : 0xfff3db),
    emissiveIntensity: 1.85,
    roughness: 0.1,
  });

  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xff1e27,
    emissive: new THREE.Color(0xdc2626),
    emissiveIntensity: 1.2,
    roughness: 0.18,
  });

  // 1. High-Poly Compound-Curved Lofted Body & Flush Tinted Glass Shell
  const { bodyGeo, glassGeo, cfg } = createLoftedBodyAndGlass(spec.bodyStyle);

  const mainBody = new THREE.Mesh(bodyGeo, paintMat);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  bodyGroup.add(mainBody);

  const cabinGlass = new THREE.Mesh(glassGeo, glassMat);
  bodyGroup.add(cabinGlass);

  // Dark Inner Wheel-Well Drums so wheel arches have realistic deep shadow
  const wheelZFront = 1.36;
  const wheelZRear = -1.34;
  const wellGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.42, 24);
  wellGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-0.78, wheelZFront], [0.78, wheelZFront], [-0.80, wheelZRear], [0.80, wheelZRear]]) {
    const well = new THREE.Mesh(wellGeo, darkTrimMat);
    well.position.set(wx, 0.37, wz);
    bodyGroup.add(well);
  }

  // 2. Sculpted Teardrop Side Wing Mirrors
  const mirrorCapGeo = new THREE.SphereGeometry(0.095, 16, 12);
  mirrorCapGeo.scale(1.15, 0.68, 1.45);
  for (const side of [-1, 1]) {
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.20, 10), carbonMat);
    stalk.rotation.z = side * -1.1;
    stalk.position.set(side * 0.84, cfg.hoodH + 0.07, 0.56);
    const cap = new THREE.Mesh(mirrorCapGeo, paintMat);
    cap.position.set(side * 0.96, cfg.hoodH + 0.11, 0.54);
    bodyGroup.add(stalk, cap);
  }

  // 3. Sculpted Carbon Front Splitter, Side Skirts, Rear Diffuser & Recessed Intake Grille
  const splitterGeo = new THREE.CylinderGeometry(0.98, 1.02, 0.045, 28, 1, false, -Math.PI * 0.5, Math.PI);
  const splitter = new THREE.Mesh(splitterGeo, carbonMat);
  splitter.position.set(0, 0.17, cfg.lenF - 0.88);
  splitter.scale.set(1.0, 1, 0.96);
  bodyGroup.add(splitter);

  for (const side of [-1, 1]) {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 1.86), carbonMat);
    skirt.position.set(side * 0.95, 0.18, 0.02);
    bodyGroup.add(skirt);
  }

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.20, 0.36), carbonMat);
  diffuser.position.set(0, 0.23, cfg.lenR + 0.12);
  bodyGroup.add(diffuser);
  for (let s = -0.64; s <= 0.64; s += 0.32) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.20, 0.32), carbonMat);
    fin.position.set(s, 0.22, cfg.lenR + 0.06);
    bodyGroup.add(fin);
  }

  // Front Honeycomb Grille Cavity
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.22, 0.12), darkTrimMat);
  grille.position.set(0, 0.32, cfg.lenF - 0.05);
  bodyGroup.add(grille);

  // 4. Vehicle-Specific High-Detail Aero Wings, Intakes & Signature Taillights
  if (spec.bodyStyle === 'jdm_coupe') {
    const wing = new THREE.Mesh(createAirfoilWingGeometry(1.86, 0.34), carbonMat);
    wing.position.set(0, 1.13, -2.08);
    wing.rotation.x = 0.10;
    bodyGroup.add(wing);
    for (const side of [-1, 1]) {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.22, 0.40), carbonMat);
      endplate.position.set(side * 0.93, 1.13, -2.08);
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.28, 0.18), carbonMat);
      strut.position.set(side * 0.54, 0.99, -2.04);
      bodyGroup.add(endplate, strut);
    }
    const ringGeo = new THREE.TorusGeometry(0.082, 0.025, 14, 28);
    for (const xPos of [-0.70, -0.49, 0.49, 0.70]) {
      const ring = new THREE.Mesh(ringGeo, brakeLightMat);
      ring.position.set(xPos, 0.67, cfg.lenR - 0.01);
      bodyGroup.add(ring);
    }
  } else if (spec.bodyStyle === 'wedge_super') {
    for (const side of [-1, 1]) {
      const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.68), darkTrimMat);
      scoop.position.set(side * 0.92, 0.54, -0.45);
      bodyGroup.add(scoop);
    }
    const wing = new THREE.Mesh(createAirfoilWingGeometry(1.78, 0.28), paintMat);
    wing.position.set(0, 0.92, -2.08);
    wing.rotation.x = 0.09;
    bodyGroup.add(wing);
    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.20), carbonMat);
      strut.position.set(side * 0.68, 0.82, -2.06);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.08), brakeLightMat);
      blade.position.set(side * 0.56, 0.62, cfg.lenR - 0.01);
      bodyGroup.add(strut, blade);
    }
  } else if (spec.bodyStyle === 'fastback_gt') {
    const wing = new THREE.Mesh(createAirfoilWingGeometry(1.92, 0.36), carbonMat);
    wing.position.set(0, 1.22, -2.06);
    wing.rotation.x = 0.13;
    bodyGroup.add(wing);
    for (const side of [-1, 1]) {
      const swan = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.44, 0.22), carbonMat);
      swan.position.set(side * 0.42, 1.02, -1.98);
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.25, 0.42), carbonMat);
      plate.position.set(side * 0.96, 1.20, -2.06);
      bodyGroup.add(swan, plate);
    }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.055, 0.08), brakeLightMat);
    bar.position.set(0, 0.60, cfg.lenR + 0.01);
    bodyGroup.add(bar);
  } else if (spec.bodyStyle === 'lmp_hyper') {
    const finShape = new THREE.Shape();
    finShape.moveTo(-0.28, 1.01);
    finShape.lineTo(-2.12, 0.99);
    finShape.lineTo(-2.12, 0.60);
    finShape.lineTo(-0.28, 0.78);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.036, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006 });
    finGeo.rotateY(Math.PI / 2);
    finGeo.translate(-0.018, 0, 0);
    bodyGroup.add(new THREE.Mesh(finGeo, carbonMat));

    const wing = new THREE.Mesh(createAirfoilWingGeometry(1.98, 0.38), carbonMat);
    wing.position.set(0, 0.99, -2.16);
    wing.rotation.x = 0.12;
    bodyGroup.add(wing);
    for (const side of [-1, 1]) {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.46, 0.46), paintMat);
      plate.position.set(side * 0.99, 0.82, -2.16);
      const vLed = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.08), brakeLightMat);
      vLed.position.set(side * 0.98, 0.82, -2.37);
      bodyGroup.add(plate, vLed);
    }
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.048, 0.06), brakeLightMat);
    strip.position.set(0, 0.52, cfg.lenR - 0.01);
    bodyGroup.add(strip);
  } else if (spec.bodyStyle === 'muscle_v8') {
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.17, 0.74), carbonMat);
    blower.position.set(0, 0.91, 1.22);
    const butterfly = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 16), chromeMat);
    butterfly.rotation.z = Math.PI / 2;
    butterfly.position.set(0, 0.93, 1.60);
    const ducktail = new THREE.Mesh(createAirfoilWingGeometry(1.74, 0.20), carbonMat);
    ducktail.position.set(0, 0.91, -2.18);
    ducktail.rotation.x = 0.38;
    bodyGroup.add(blower, butterfly, ducktail);

    for (const side of [-1, 1]) {
      for (let b = 0; b < 3; b++) {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.21, 0.08), brakeLightMat);
        tl.position.set(side * (0.46 + b * 0.135), 0.67, cfg.lenR + 0.01);
        bodyGroup.add(tl);
      }
    }
  } else if (spec.bodyStyle === 'ev_concept') {
    const frontLaser = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.048, 0.09), headlightMat);
    frontLaser.position.set(0, 0.44, cfg.lenF - 0.06);
    const rearLaser = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.065, 0.08), brakeLightMat);
    rearLaser.position.set(0, 0.66, cfg.lenR + 0.01);
    const wing = new THREE.Mesh(createAirfoilWingGeometry(1.68, 0.24), carbonMat);
    wing.position.set(0, 0.91, -2.06);
    wing.rotation.x = 0.08;
    bodyGroup.add(frontLaser, rearLaser, wing);
  }

  // 5. Sculpted Projector LED Headlight Housings + Dual Inner Lenses
  const lensGeo = new THREE.SphereGeometry(0.068, 16, 12);
  lensGeo.scale(1.4, 0.65, 0.9);
  for (const side of [-1, 1]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.11, 0.20), darkTrimMat);
    housing.position.set(side * 0.63, cfg.noseH + 0.09, cfg.lenF - 0.18);
    housing.rotation.y = side * -0.24;
    const lens1 = new THREE.Mesh(lensGeo, headlightMat);
    lens1.position.set(-0.07, 0, 0.08);
    const lens2 = new THREE.Mesh(lensGeo, headlightMat);
    lens2.position.set(0.08, 0, 0.08);
    housing.add(lens1, lens2);
    bodyGroup.add(housing);
  }

  // Player Car Balanced Road Headlight Beam (clear visibility without blinding whiteout!)
  let headlightBeam = null;
  if (isPlayer) {
    headlightBeam = new THREE.SpotLight(0xfff5e4, 0.0, 88, Math.PI / 5.0, 0.55, 1.35);
    headlightBeam.position.set(0, 0.72, 2.10);
    const target = new THREE.Object3D();
    target.position.set(0, 0.05, 30);
    bodyGroup.add(target);
    headlightBeam.target = target;
    bodyGroup.add(headlightBeam);
  }

  // 6. Chrome Exhaust Tailpipes & Nitro Plasma Flame Cones
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.88 });
  const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 });
  const nitroFlames = [];
  const pipeXs = spec.bodyStyle === 'wedge_super' || spec.bodyStyle === 'lmp_hyper'
    ? [-0.22, 0.22]
    : [-0.58, -0.45, 0.45, 0.58];

  for (const px of pipeXs) {
    if (spec.bodyStyle !== 'ev_concept') {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.24, 18), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(px, 0.27, cfg.lenR);
      bodyGroup.add(pipe);
    }
    const flameGroup = new THREE.Group();
    flameGroup.position.set(px, 0.27, cfg.lenR - 0.12);
    const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.095, 1.0, 14), flameMat);
    outerCone.rotation.x = -Math.PI / 2;
    outerCone.position.z = -0.48;
    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.58, 10), flameInnerMat);
    innerCone.rotation.x = -Math.PI / 2;
    innerCone.position.z = -0.26;
    flameGroup.add(outerCone, innerCone);
    flameGroup.visible = false;
    bodyGroup.add(flameGroup);
    nitroFlames.push(flameGroup);
  }

  // 7. High-Detail 32-Segment Wheels with Rounded Sidewalls, 10-Spoke Twin-Mesh Alloy Rims & Brake Calipers
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.80, metalness: 0.08 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.rimColor),
    metalness: 0.88,
    roughness: 0.20,
    envMapIntensity: 1.3,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.caliperColor),
    metalness: 0.35,
    roughness: 0.25,
  });

  const wheels = [];
  const wheelCoords = [
    { x: -0.90, y: 0.36, z: wheelZFront, isFront: true, side: -1 },
    { x: 0.90, y: 0.36, z: wheelZFront, isFront: true, side: 1 },
    { x: -0.93, y: 0.37, z: wheelZRear, isFront: false, side: -1 },
    { x: 0.93, y: 0.37, z: wheelZRear, isFront: false, side: 1 },
  ];

  for (const wc of wheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wc.x, wc.y, wc.z);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.19, 0.15), caliperMat);
    caliper.position.set(wc.side * 0.05, 0.06, -0.15);
    steerPivot.add(caliper);

    const spinGroup = new THREE.Group();
    const radius = wc.isFront ? 0.355 : 0.370;
    const width = wc.isFront ? 0.28 : 0.32;

    // Smooth 32-segment tire tread + rounded torus sidewalls
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width * 0.82, 32), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);

    for (const sOff of [-1, 1]) {
      const sidewall = new THREE.Mesh(new THREE.TorusGeometry(radius - 0.042, 0.044, 12, 32), tireMat);
      sidewall.rotation.y = Math.PI / 2;
      sidewall.position.x = sOff * (width * 0.38);
      spinGroup.add(sidewall);
    }

    // Deep-dish rim lip + inner dark barrel + brake disc
    const rimLip = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.71, 0.022, 10, 32), rimMat);
    rimLip.rotation.y = Math.PI / 2;
    rimLip.position.x = wc.side * (width * 0.44);
    spinGroup.add(rimLip);

    const innerBarrel = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.68, radius * 0.68, width * 0.90, 24), darkTrimMat);
    innerBarrel.rotation.z = Math.PI / 2;
    spinGroup.add(innerBarrel);

    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, 0.036, 24), chromeMat);
    rotor.rotation.z = Math.PI / 2;
    rotor.position.x = wc.side * 0.04;
    spinGroup.add(rotor);

    // 10 Twin-Mesh Y-Spokes + Center Lock Nut
    for (let sp = 0; sp < 10; sp++) {
      const ang = (sp / 10) * Math.PI * 2 + (sp % 2 === 0 ? 0.09 : -0.09);
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.028, radius * 0.68, 0.028), rimMat);
      spoke.position.set(
        wc.side * (width * 0.41),
        Math.cos(ang) * radius * 0.34,
        Math.sin(ang) * radius * 0.34
      );
      spoke.rotation.x = -ang;
      spinGroup.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, width * 0.92, 16), rimMat);
    hub.rotation.z = Math.PI / 2;
    const lockNut = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, width * 0.96, 12), caliperMat);
    lockNut.rotation.z = Math.PI / 2;
    spinGroup.add(hub, lockNut);

    steerPivot.add(spinGroup);
    root.add(steerPivot);
    wheels.push({ steerPivot, spinGroup, isFront: wc.isFront, radius });
  }

  return {
    root,
    bodyGroup,
    paintMat,
    brakeLightMat,
    headlightBeam,
    nitroFlames,
    wheels,
    setPaintColor(hex) {
      paintMat.color.set(hex || spec.defaultColor);
    },
    updateVisuals({ dt, speed, steerAngle, braking, nitroActive, headlightsOn, pitch, roll }) {
      for (const w of wheels) {
        w.spinGroup.rotation.x += (speed * dt) / w.radius;
        if (w.isFront) {
          w.steerPivot.rotation.y = steerAngle * 0.52;
        }
      }
      bodyGroup.rotation.z = THREE.MathUtils.lerp(bodyGroup.rotation.z, roll, Math.min(1, dt * 11));
      bodyGroup.rotation.x = THREE.MathUtils.lerp(bodyGroup.rotation.x, pitch, Math.min(1, dt * 10));
      brakeLightMat.emissiveIntensity = braking ? 3.2 : 1.05;

      if (headlightBeam) {
        const targetIntensity = headlightsOn ? 38 : 0;
        headlightBeam.intensity = THREE.MathUtils.lerp(headlightBeam.intensity, targetIntensity, Math.min(1, dt * 8));
      }

      for (const nf of nitroFlames) {
        nf.visible = nitroActive;
        if (nitroActive) {
          nf.scale.set(1, 1, 0.85 + Math.random() * 0.42);
        }
      }
    },
  };
}
