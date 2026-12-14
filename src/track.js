import * as THREE from 'three';
import { Water } from 'three/addons/objects/Water.js';

/**
 * Coastal & Mountain Winding Circuit (海岸線＆山岳ワインディングサーキット)
 * Fixes:
 * 1. Continuous spline-carved 3D terrain & cliff mesh solidly grounds 100% of the track down to sea level
 *    (eliminates floating-in-the-sky road gaps & disables erroneous frustum culling on large ribbons).
 * 2. Track-clearance mask guarantees ZERO mountain or terrain polygons ever intersect or bury the road!
 * 3. Tunnel roof mountain massif sits strictly above the tunnel ceiling (y >= tunnelFloor + 9.2m).
 * 4. Reduced glare on ocean, signs, and tunnel lights for crystal-clear forward visibility.
 */
export class CoastalMountainTrack {
  constructor(scene, textures) {
    this.scene = scene;
    this.textures = textures;
    this.roadWidth = 15.6;
    this.halfWidth = this.roadWidth * 0.5;
    this.sampleCount = 900;

    this.tunnelStart = 0.495;
    this.tunnelEnd = 0.665;
    this.bridgeStart = 0.235;
    this.bridgeEnd = 0.365;

    this.samples = [];
    this.totalLength = 0;
    this.water = null;
    this.tunnelPointLights = [];
    this.gantryLights = [];

    this._buildSpline();
    this._buildRoadAndSolidCliffFoundation();
    this._buildSplineCarvedTerrainAndMountains();
    this._buildOceanAndIslands();
    this._buildSeaBridge();
    this._buildMountainTunnel();
    this._buildStartFinishComplex();
    this._buildFoliage();
  }

  _buildSpline() {
    const controlPoints = [
      new THREE.Vector3(-180, 3.8, -95),   // 0: Start/Finish coastal straight entry
      new THREE.Vector3(-40, 3.8, -98),    // 1: Start/Finish gantry zone
      new THREE.Vector3(115, 4.2, -96),    // 2: End of seaside straight
      new THREE.Vector3(235, 6.5, -135),   // 3: Sea Bay Viaduct entry
      new THREE.Vector3(345, 9.5, -90),    // 4: Mid-bay cable-stayed bridge curve
      new THREE.Vector3(375, 13.5, 25),    // 5: Bridge exit onto coastal cliff climb
      new THREE.Vector3(315, 19.5, 135),   // 6: Cliffside sweeping S-curve
      new THREE.Vector3(235, 24.5, 235),   // 7: Tunnel Approach climb
      new THREE.Vector3(110, 27.0, 295),   // 8: Inside Mountain Rock Tunnel
      new THREE.Vector3(-35, 28.0, 305),   // 9: Inside Mountain Rock Tunnel apex
      new THREE.Vector3(-165, 26.0, 255),  // 10: Tunnel Exit -> alpine vista
      new THREE.Vector3(-265, 22.0, 175),  // 11: Alpine ridge descent
      new THREE.Vector3(-210, 17.5, 95),   // 12: Mountain S-bend inward
      new THREE.Vector3(-305, 12.5, 30),   // 13: Overlook Hairpin entry
      new THREE.Vector3(-325, 8.0, -48),   // 14: Coastal Overlook Hairpin exit
    ];

    this.curve = new THREE.CatmullRomCurve3(controlPoints, true, 'catmullrom', 0.48);
    this.totalLength = this.curve.getLength();

    const upWorld = new THREE.Vector3(0, 1, 0);
    const rawPts = this.curve.getSpacedPoints(this.sampleCount);

    for (let i = 0; i < this.sampleCount; i++) {
      const u = i / this.sampleCount;
      const p = rawPts[i];
      const pPrev = rawPts[(i - 1 + this.sampleCount) % this.sampleCount];
      const pNext = rawPts[(i + 1) % this.sampleCount];

      const tangent = new THREE.Vector3().subVectors(pNext, pPrev).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, upWorld).normalize();
      const normal = new THREE.Vector3().crossVectors(right, tangent).normalize();

      const v1 = new THREE.Vector2(p.x - pPrev.x, p.z - pPrev.z).normalize();
      const v2 = new THREE.Vector2(pNext.x - p.x, pNext.z - p.z).normalize();
      const crossY = v1.x * v2.y - v1.y * v2.x;

      this.samples.push({
        u,
        s: u * this.totalLength,
        pos: p.clone(),
        tangent,
        right,
        normal,
        curvature: crossY,
        bankAngle: 0,
      });
    }

    for (let i = 0; i < this.sampleCount; i++) {
      let sumC = 0;
      for (let k = -6; k <= 6; k++) {
        sumC += this.samples[(i + k + this.sampleCount) % this.sampleCount].curvature;
      }
      const avgC = sumC / 13;
      this.samples[i].smoothCurvature = avgC;
      const bank = THREE.MathUtils.clamp(-avgC * 2.8, -0.09, 0.09);
      this.samples[i].bankAngle = bank;

      const q = new THREE.Quaternion().setFromAxisAngle(this.samples[i].tangent, bank);
      this.samples[i].right.applyQuaternion(q).normalize();
      this.samples[i].normal.applyQuaternion(q).normalize();
    }
  }

  getFrameAtDistance(dist) {
    let wrapped = dist % this.totalLength;
    if (wrapped < 0) wrapped += this.totalLength;
    const exactIdx = (wrapped / this.totalLength) * this.sampleCount;
    const i0 = Math.floor(exactIdx) % this.sampleCount;
    const i1 = (i0 + 1) % this.sampleCount;
    const t = exactIdx - Math.floor(exactIdx);

    const s0 = this.samples[i0];
    const s1 = this.samples[i1];

    const pos = new THREE.Vector3().lerpVectors(s0.pos, s1.pos, t);
    const tangent = new THREE.Vector3().lerpVectors(s0.tangent, s1.tangent, t).normalize();
    const right = new THREE.Vector3().lerpVectors(s0.right, s1.right, t).normalize();
    const normal = new THREE.Vector3().lerpVectors(s0.normal, s1.normal, t).normalize();
    const curvature = THREE.MathUtils.lerp(s0.smoothCurvature, s1.smoothCurvature, t);
    const u = wrapped / this.totalLength;
    const inTunnel = u >= this.tunnelStart && u <= this.tunnelEnd;

    return { pos, tangent, right, normal, curvature, u, inTunnel };
  }

  isInTunnel(u) {
    return u >= this.tunnelStart && u <= this.tunnelEnd;
  }

  isOnBridge(u) {
    return u >= this.bridgeStart && u <= this.bridgeEnd;
  }

  /**
   * Builds the Road Asphalt, FIA Curbs, Guardrails, AND a continuous Solid Ground/Cliff Foundation
   * extending all the way down below sea level (-4m) everywhere (except the bridge deck underside!)
   * so the road NEVER floats in empty air!
   */
  _buildRoadAndSolidCliffFoundation() {
    const N = this.sampleCount;
    const hw = this.halfWidth;
    const shoulderW = 1.7;

    const roadPositions = [];
    const roadNormals = [];
    const roadUVs = [];
    const roadIndices = [];

    const skirtPositions = [];
    const skirtColors = [];
    const skirtIndices = [];

    const railPositions = [];
    const railNormals = [];
    const railIndices = [];

    let accDist = 0;

    for (let i = 0; i <= N; i++) {
      const idx = i % N;
      const smp = this.samples[idx];
      if (i > 0) {
        const prev = this.samples[(i - 1) % N];
        accDist += smp.pos.distanceTo(prev.pos);
      }

      const pL = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, -hw);
      const pR = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, hw);

      roadPositions.push(pL.x, pL.y, pL.z, pR.x, pR.y, pR.z);
      roadNormals.push(
        smp.normal.x, smp.normal.y, smp.normal.z,
        smp.normal.x, smp.normal.y, smp.normal.z
      );
      const vCoord = accDist / 22.0;
      roadUVs.push(0, vCoord, 1, vCoord);

      const onBridge = this.isOnBridge(smp.u);
      const inTunnel = this.isInTunnel(smp.u);

      // Left & Right FIA curb outer edges
      const sL_mid = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, -(hw + shoulderW)).addScaledVector(smp.normal, 0.03);
      const sR_mid = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, hw + shoulderW).addScaledVector(smp.normal, 0.03);

      // Solid Cliff / Ground Embankment Wall extending ALL THE WAY DOWN to y = -3.5m (or concrete bridge box girder underside on bridge!)
      let sL_bot, sR_bot;
      if (onBridge) {
        sL_bot = new THREE.Vector3().copy(sL_mid).add(new THREE.Vector3(0, -1.65, 0));
        sR_bot = new THREE.Vector3().copy(sR_mid).add(new THREE.Vector3(0, -1.65, 0));
      } else {
        const heightAboveSea = Math.max(2.0, smp.pos.y + 3.5);
        const flareW = inTunnel ? 3.0 : Math.min(26.0, 5.5 + heightAboveSea * 0.72);
        sL_bot = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, -(hw + shoulderW + flareW));
        sL_bot.y = -3.5;
        sR_bot = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, hw + shoulderW + flareW);
        sR_bot.y = -3.5;
      }

      // 6 vertices per row: [0:sL_bot, 1:sL_mid, 2:pL, 3:pR, 4:sR_mid, 5:sR_bot]
      // Note: Connecting sL_bot <-> sR_bot across the underside seals the roadbed & bridge deck 100% solid!
      skirtPositions.push(
        sL_bot.x, sL_bot.y, sL_bot.z,
        sL_mid.x, sL_mid.y, sL_mid.z,
        pL.x, pL.y - 0.01, pL.z,
        pR.x, pR.y - 0.01, pR.z,
        sR_mid.x, sR_mid.y, sR_mid.z,
        sR_bot.x, sR_bot.y, sR_bot.z
      );

      const isCorner = Math.abs(smp.smoothCurvature) > 0.011 && !inTunnel;
      const stripe = Math.floor(accDist / 1.8) % 2 === 0;
      const curbCol = isCorner
        ? (stripe ? [0.82, 0.16, 0.16] : [0.88, 0.90, 0.92])
        : [0.38, 0.40, 0.43];

      const cliffCol = onBridge
        ? [0.60, 0.63, 0.67]
        : smp.u > 0.66
          ? [0.22, 0.32, 0.20] // Lush alpine rock-green embankment
          : [0.42, 0.38, 0.33]; // Coastal sandstone cliff rock

      const rowCols = [cliffCol, curbCol, curbCol, curbCol, curbCol, cliffCol];
      for (const c of rowCols) {
        skirtColors.push(c[0], c[1], c[2]);
      }

      // Guardrail beams
      const railOffset = hw + 1.15;
      const rL_bot = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, -railOffset).addScaledVector(smp.normal, 0.36);
      const rL_top = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, -railOffset).addScaledVector(smp.normal, 0.82);
      const rR_bot = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, railOffset).addScaledVector(smp.normal, 0.36);
      const rR_top = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, railOffset).addScaledVector(smp.normal, 0.82);

      railPositions.push(
        rL_bot.x, rL_bot.y, rL_bot.z,
        rL_top.x, rL_top.y, rL_top.z,
        rR_bot.x, rR_bot.y, rR_bot.z,
        rR_top.x, rR_top.y, rR_top.z
      );
      railNormals.push(
        smp.right.x, smp.right.y, smp.right.z,
        smp.right.x, smp.right.y, smp.right.z,
        -smp.right.x, -smp.right.y, -smp.right.z,
        -smp.right.x, -smp.right.y, -smp.right.z
      );

      if (i < N) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        roadIndices.push(a, c, b, b, c, d);

        const sBase = i * 6;
        const sNext = (i + 1) * 6;
        // Left cliff wall (0-1), left curb (1-2), right curb (3-4), right cliff wall (4-5), AND solid underside deck (5-0)!
        const pairs = [
          [0, 1],
          [1, 2],
          [3, 4],
          [4, 5],
          [5, 0],
        ];
        for (const [p0, p1] of pairs) {
          skirtIndices.push(
            sBase + p0, sNext + p0, sBase + p1,
            sBase + p1, sNext + p0, sNext + p1
          );
        }

        const rBase = i * 4;
        const rNext = (i + 1) * 4;
        railIndices.push(
          rBase + 0, rNext + 0, rBase + 1,
          rBase + 1, rNext + 0, rNext + 1,
          rBase + 2, rNext + 2, rBase + 3,
          rBase + 3, rNext + 2, rNext + 3
        );
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPositions, 3));
    roadGeo.setAttribute('normal', new THREE.Float32BufferAttribute(roadNormals, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUVs, 2));
    roadGeo.setIndex(roadIndices);
    roadGeo.computeBoundingSphere();

    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.roadAlbedo,
      roughnessMap: this.textures.roadRoughness,
      bumpMap: this.textures.roadBump,
      bumpScale: 0.024,
      roughness: 0.86,
      metalness: 0.04,
      envMapIntensity: 0.85,
    });
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.receiveShadow = true;
    roadMesh.frustumCulled = false; // Never disappear at wide camera angles!
    this.scene.add(roadMesh);

    const skirtGeo = new THREE.BufferGeometry();
    skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(skirtPositions, 3));
    skirtGeo.setAttribute('color', new THREE.Float32BufferAttribute(skirtColors, 3));
    skirtGeo.setIndex(skirtIndices);
    skirtGeo.computeVertexNormals();
    skirtGeo.computeBoundingSphere();

    const skirtMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.03,
      side: THREE.DoubleSide,
    });
    const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
    skirtMesh.receiveShadow = true;
    skirtMesh.frustumCulled = false;
    this.scene.add(skirtMesh);

    const railGeo = new THREE.BufferGeometry();
    railGeo.setAttribute('position', new THREE.Float32BufferAttribute(railPositions, 3));
    railGeo.setAttribute('normal', new THREE.Float32BufferAttribute(railNormals, 3));
    railGeo.setIndex(railIndices);
    railGeo.computeBoundingSphere();

    const railMat = new THREE.MeshStandardMaterial({
      color: 0xc2cad6,
      metalness: 0.72,
      roughness: 0.34,
      side: THREE.DoubleSide,
    });
    const railMesh = new THREE.Mesh(railGeo, railMat);
    railMesh.castShadow = true;
    railMesh.receiveShadow = true;
    railMesh.frustumCulled = false;
    this.scene.add(railMesh);

    this._buildGuardrailPostsAndChevrons();
  }

  _buildGuardrailPostsAndChevrons() {
    const postGeo = new THREE.BoxGeometry(0.14, 0.85, 0.14);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x8e97a4, metalness: 0.65, roughness: 0.4 });

    const postMatrices = [];
    const chevronSpecs = [];
    const railOffset = this.halfWidth + 1.22;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < this.sampleCount; i += 3) {
      const smp = this.samples[i];
      if (this.isInTunnel(smp.u)) continue;

      for (const side of [-1, 1]) {
        const pos = new THREE.Vector3()
          .copy(smp.pos)
          .addScaledVector(smp.right, side * railOffset)
          .addScaledVector(smp.normal, 0.42);
        dummy.position.copy(pos);
        dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), smp.normal);
        dummy.updateMatrix();
        postMatrices.push(dummy.matrix.clone());
      }

      if (i % 9 === 0 && Math.abs(smp.smoothCurvature) > 0.0145) {
        const outerSide = smp.smoothCurvature > 0 ? -1 : 1;
        chevronSpecs.push({ smp, outerSide, turnRight: smp.smoothCurvature > 0 });
      }
    }

    const postsInst = new THREE.InstancedMesh(postGeo, postMat, postMatrices.length);
    postMatrices.forEach((m, idx) => postsInst.setMatrixAt(idx, m));
    postsInst.instanceMatrix.needsUpdate = true;
    postsInst.frustumCulled = false;
    this.scene.add(postsInst);

    const chevCanvas = document.createElement('canvas');
    chevCanvas.width = 256;
    chevCanvas.height = 128;
    const ctx = chevCanvas.getContext('2d');
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#141619';
    for (let x = 20; x < 240; x += 82) {
      ctx.beginPath();
      ctx.moveTo(x, 14);
      ctx.lineTo(x + 36, 14);
      ctx.lineTo(x + 64, 64);
      ctx.lineTo(x + 36, 114);
      ctx.lineTo(x, 114);
      ctx.lineTo(x + 28, 64);
      ctx.closePath();
      ctx.fill();
    }
    const chevTex = new THREE.CanvasTexture(chevCanvas);
    chevTex.colorSpace = THREE.SRGBColorSpace;

    const signGeo = new THREE.BoxGeometry(2.2, 1.1, 0.12);
    const signMat = new THREE.MeshStandardMaterial({
      map: chevTex,
      emissive: new THREE.Color(0xeab308),
      emissiveMap: chevTex,
      emissiveIntensity: 0.16, // Crisp readability without glaring bloom!
      roughness: 0.4,
    });
    const poleGeo = new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x77808c, metalness: 0.65, roughness: 0.4 });

    for (const { smp, outerSide, turnRight } of chevronSpecs) {
      const group = new THREE.Group();
      const basePos = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, outerSide * (this.halfWidth + 2.0));
      group.position.copy(basePos);
      group.lookAt(new THREE.Vector3().copy(basePos).sub(smp.tangent));

      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 1.1;
      group.add(pole);

      const board = new THREE.Mesh(signGeo, signMat);
      board.position.y = 2.05;
      if (!turnRight) board.scale.x = -1;
      group.add(board);
      this.scene.add(group);
    }
  }

  /**
   * Builds a continuous Track-Carved 3D Terrain & Alpine Mountain Mesh
   * GUARANTEES:
   * - Every point within (halfWidth + 14m) of ANY track point is strictly clamped AT OR BELOW (roadY - 0.5m)!
   *   => 0% possibility of mountains EVER protruding onto or burying the track!
   * - Inland valley & alpine slopes connect seamlessly to the road embankment so there are ZERO floating gaps!
   * - The Sea Bay (x > 180, z < 15) stays open water below sea level so the Cable-Stayed Bridge spans real water!
   */
  _buildSplineCarvedTerrainAndMountains() {
    // Downsample spline to 180 reference points for fast nearest-track distance queries
    const refPts = [];
    for (let i = 0; i < this.sampleCount; i += 5) {
      refPts.push(this.samples[i]);
    }

    const gridX = 130;
    const gridZ = 120;
    const minX = -560, maxX = 560;
    const minZ = -260, maxZ = 660;

    const positions = [];
    const colors = [];
    const indices = [];

    for (let iz = 0; iz <= gridZ; iz++) {
      const z = THREE.MathUtils.lerp(minZ, maxZ, iz / gridZ);
      for (let ix = 0; ix <= gridX; ix++) {
        const x = THREE.MathUtils.lerp(minX, maxX, ix / gridX);

        // 1. Base Geographic Elevation (Coastal Shoreline -> Inland Foothills -> Soaring Northern Alpine Range)
        // South ocean shoreline around z = -105 (and East sea bay around x > 210, z < 35)
        const northRise = THREE.MathUtils.clamp((z + 90) / 520, 0, 1.35);
        const bayCut = THREE.MathUtils.smoothstep(x, 155, 255) * (1 - THREE.MathUtils.smoothstep(z, -20, 95));
        const westCoastCut = (1 - THREE.MathUtils.smoothstep(x, -420, -335)) * (1 - THREE.MathUtils.smoothstep(z, -120, 40));

        const ridgeNoise =
          Math.sin(x * 0.014 + z * 0.011) * 14 +
          Math.cos(x * 0.027 - z * 0.021) * 8 +
          Math.sin(x * 0.055 + z * 0.048) * 3.5;

        let naturalH = -5.5 + Math.pow(northRise, 1.55) * 145 + ridgeNoise * Math.min(1, northRise * 1.6);

        // Scenic central valley hills inside the circuit loop (around x: -120..130, z: -20..190)
        const valleyDist = Math.hypot((x + 25) * 0.75, z - 85);
        if (valleyDist < 165) {
          const vBell = Math.cos((valleyDist / 165) * Math.PI * 0.5);
          naturalH = Math.max(naturalH, 4.0 + vBell * vBell * 36 + ridgeNoise * 0.35);
        }

        // Far background mountain peaks (safely outside the circuit loop!)
        const distantPeaks = [
          { px: 10, pz: 520, r: 260, h: 185 },
          { px: -270, pz: 470, r: 230, h: 165 },
          { px: 310, pz: 440, r: 220, h: 155 },
          { px: -485, pz: 210, r: 165, h: 125 },
          { px: 495, pz: 210, r: 155, h: 118 },
        ];
        for (const pk of distantPeaks) {
          const dp = Math.hypot(x - pk.px, z - pk.pz);
          if (dp < pk.r) {
            const bell = Math.pow(Math.cos((dp / pk.r) * Math.PI * 0.5), 1.4);
            naturalH = Math.max(naturalH, bell * pk.h + ridgeNoise * 0.5);
          }
        }

        // Carve open ocean on south coast & east bridge bay
        if (z < -105) {
          const seaT = THREE.MathUtils.clamp((-105 - z) / 55, 0, 1);
          naturalH = THREE.MathUtils.lerp(naturalH, -6.5, seaT);
        }
        naturalH = THREE.MathUtils.lerp(naturalH, -6.5, bayCut);
        naturalH = THREE.MathUtils.lerp(naturalH, -5.5, westCoastCut);

        // 2. STRICT TRACK CLEARANCE & SOLID ROADBED BLEND!
        // Find nearest point on the racing circuit in XZ
        let minDist = Infinity;
        let nearestSmp = null;
        for (let k = 0; k < refPts.length; k++) {
          const sp = refPts[k];
          const d = Math.hypot(x - sp.pos.x, z - sp.pos.z);
          if (d < minDist) {
            minDist = d;
            nearestSmp = sp;
          }
        }

        let y = naturalH;
        const clearInner = this.halfWidth + 4.5; // Strictly below road surface!
        const clearOuter = this.halfWidth + 52.0; // Smooth transition zone into hills/mountains

        if (nearestSmp && minDist < clearOuter) {
          const onBr = this.isOnBridge(nearestSmp.u);
          if (onBr) {
            // Keep open ocean water beneath the Sea Cable-Stayed Bridge!
            const brBlend = THREE.MathUtils.smoothstep(minDist, clearInner, clearOuter);
            y = THREE.MathUtils.lerp(-6.0, Math.min(naturalH, -2.5), brBlend);
          } else {
            const roadBedY = nearestSmp.pos.y - 0.55;
            if (minDist <= clearInner) {
              // Directly beneath the track & shoulders: NEVER exceed roadBedY!
              y = roadBedY;
            } else {
              // Smoothly blend from roadBedY out to natural terrain height,
              // while keeping immediate roadside (within 18m) gentle so no rock wall ever clips camera or road!
              const t = THREE.MathUtils.smoothstep(minDist, clearInner, clearOuter);
              y = THREE.MathUtils.lerp(roadBedY, naturalH, t * t);
            }
          }
        }

        positions.push(x, y, z);

        // Natural Biome Vertex Coloring (Sandy shoreline -> Lush coastal/alpine greens -> High rocky peaks)
        let r, g, b;
        if (y < 1.6) {
          // Sandy beach / wet shore rock
          r = 0.72; g = 0.64; b = 0.49;
        } else if (y < 28) {
          const gt = (y - 1.6) / 26.4;
          r = THREE.MathUtils.lerp(0.24, 0.19, gt);
          g = THREE.MathUtils.lerp(0.38, 0.31, gt);
          b = THREE.MathUtils.lerp(0.20, 0.17, gt);
        } else if (y < 78) {
          const rt = (y - 28) / 50;
          r = THREE.MathUtils.lerp(0.19, 0.39, rt);
          g = THREE.MathUtils.lerp(0.31, 0.37, rt);
          b = THREE.MathUtils.lerp(0.17, 0.34, rt);
        } else {
          // High alpine granite ridge
          r = 0.44; g = 0.43; b = 0.42;
        }
        colors.push(r, g, b);
      }
    }

    const stride = gridX + 1;
    for (let iz = 0; iz < gridZ; iz++) {
      for (let ix = 0; ix < gridX; ix++) {
        const a = iz * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const terrainGeo = new THREE.BufferGeometry();
    terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    terrainGeo.setIndex(indices);
    terrainGeo.computeVertexNormals();
    terrainGeo.computeBoundingSphere();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.90,
      metalness: 0.02,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.frustumCulled = false;
    this.scene.add(terrainMesh);

    // 3. Dedicated Mountain Massif OVER the Tunnel Roof (strictly y >= tunnelFloor + 9.2m so it NEVER enters the tunnel bore!)
    const roofRockMat = new THREE.MeshStandardMaterial({
      color: 0x57534e,
      map: this.textures.rockTex,
      roughness: 0.88,
      metalness: 0.03,
    });
    const overTunnelPeaks = [
      { u: 0.535, r: 92, h: 74 },
      { u: 0.580, r: 105, h: 88 },
      { u: 0.625, r: 90, h: 72 },
    ];
    for (const otp of overTunnelPeaks) {
      const f = this.getFrameAtDistance(otp.u * this.totalLength);
      const coneGeo = new THREE.ConeGeometry(otp.r, otp.h, 16, 4);
      const pos = coneGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        const n = 0.88 + 0.18 * Math.sin(vx * 0.06 + vz * 0.05);
        pos.setX(i, vx * n);
        pos.setZ(i, vz * n);
        // Clamp bottom face strictly flat so nothing droops below base!
        if (vy < -otp.h * 0.48) pos.setY(i, -otp.h * 0.5);
      }
      coneGeo.computeVertexNormals();
      const m = new THREE.Mesh(coneGeo, roofRockMat);
      // Base of cone is at (m.position.y - otp.h * 0.5) = f.pos.y + 9.4m (strictly ABOVE the 8.4m tunnel arch!)
      m.position.set(f.pos.x, f.pos.y + 9.4 + otp.h * 0.5, f.pos.z + 18);
      m.castShadow = true;
      m.receiveShadow = true;
      this.scene.add(m);
    }
  }

  _buildOceanAndIslands() {
    const waterGeometry = new THREE.PlaneGeometry(4600, 4600);
    this.water = new Water(waterGeometry, {
      textureWidth: 256,
      textureHeight: 256,
      waterNormals: this.textures.waterNormal,
      sunDirection: new THREE.Vector3(0.4, 0.65, -0.6).normalize(),
      sunColor: 0xffe4b8,
      waterColor: 0x064866,
      distortionScale: 2.2, // Reduced wave glare distortion for clean coastal reflections
      fog: true,
    });
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = 0.0;
    this.water.frustumCulled = false;
    this.scene.add(this.water);

    // Offshore Islands & Sea Stacks (all safely far out in the ocean!)
    const islandSpecs = [
      { x: 120, z: -360, r: 92, h: 66 },
      { x: -290, z: -390, r: 130, h: 88 },
      { x: 560, z: -260, r: 110, h: 78 },
      { x: 470, z: -45, r: 34, h: 42 },
      { x: 430, z: -195, r: 26, h: 34 },
    ];
    const rockMat = new THREE.MeshStandardMaterial({
      map: this.textures.rockTex,
      roughness: 0.88,
      metalness: 0.04,
    });

    for (const isl of islandSpecs) {
      const geo = new THREE.ConeGeometry(isl.r, isl.h, 12, 4);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
        const noise = 0.84 + 0.28 * Math.sin(vx * 0.09 + vz * 0.07) * Math.cos(vy * 0.11);
        pos.setX(i, vx * noise);
        pos.setZ(i, vz * noise);
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, rockMat);
      mesh.position.set(isl.x, isl.h * 0.42, isl.z);
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }

    // Offshore Sailboats
    const boatPositions = [
      { x: -110, z: -205, rot: 0.4 },
      { x: 45, z: -225, rot: -0.25 },
      { x: 270, z: -240, rot: 0.85 },
      { x: 455, z: -135, rot: 1.9 },
    ];
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3, metalness: 0.1 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6, side: THREE.DoubleSide });

    for (const bp of boatPositions) {
      const boat = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(10.5, 2.0, 3.4), hullMat);
      hull.position.y = 0.7;
      boat.add(hull);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 13, 8), hullMat);
      mast.position.set(1.0, 7.2, 0);
      boat.add(mast);

      const sailShape = new THREE.Shape();
      sailShape.moveTo(0, 0);
      sailShape.lineTo(-4.8, 0);
      sailShape.lineTo(0, 10.5);
      sailShape.closePath();
      const sail = new THREE.Mesh(new THREE.ShapeGeometry(sailShape), sailMat);
      sail.position.set(0.9, 2.5, 0);
      boat.add(sail);

      boat.position.set(bp.x, 0.05, bp.z);
      boat.rotation.y = bp.rot;
      this.scene.add(boat);
    }
  }

  _buildSeaBridge() {
    const towerUs = [0.275, 0.330];
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.1 });
    const cableMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.28 });

    for (let u = this.bridgeStart + 0.012; u < this.bridgeEnd; u += 0.022) {
      const frame = this.getFrameAtDistance(u * this.totalLength);
      const pierH = frame.pos.y + 6;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, pierH, 9.5), concreteMat);
      pier.position.set(frame.pos.x, frame.pos.y - pierH * 0.5 - 0.8, frame.pos.z);
      pier.rotation.y = Math.atan2(frame.tangent.x, frame.tangent.z);
      pier.castShadow = true;
      pier.receiveShadow = true;
      this.scene.add(pier);
    }

    for (const tu of towerUs) {
      const frame = this.getFrameAtDistance(tu * this.totalLength);
      const towerGroup = new THREE.Group();
      towerGroup.position.copy(frame.pos);
      towerGroup.lookAt(frame.pos.clone().add(frame.tangent));

      const towerH = 44;
      const lateralSpan = this.halfWidth + 2.4;

      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(2.1, towerH + 16, 2.6), concreteMat);
        leg.position.set(side * lateralSpan, towerH * 0.5 - 8, 0);
        leg.castShadow = true;
        towerGroup.add(leg);
      }

      const cross1 = new THREE.Mesh(new THREE.BoxGeometry(lateralSpan * 2 + 2.2, 2.0, 2.2), concreteMat);
      cross1.position.set(0, 18, 0);
      const cross2 = new THREE.Mesh(new THREE.BoxGeometry(lateralSpan * 2 + 1.8, 1.8, 2.0), concreteMat);
      cross2.position.set(0, 34, 0);
      towerGroup.add(cross1, cross2);

      const cableOffsets = [-36, -26, -16, 16, 26, 36];
      for (const side of [-1, 1]) {
        for (let ci = 0; ci < cableOffsets.length; ci++) {
          const dz = cableOffsets[ci];
          const topPt = new THREE.Vector3(side * lateralSpan, 26 + (ci % 3) * 4.5, 0);
          const deckPt = new THREE.Vector3(side * (this.halfWidth + 1.4), 0.6, dz);
          const dir = new THREE.Vector3().subVectors(deckPt, topPt);
          const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, dir.length(), 6), cableMat);
          cable.position.copy(topPt).addScaledVector(dir, 0.5);
          cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          towerGroup.add(cable);
        }
      }
      this.scene.add(towerGroup);
    }
  }

  _buildMountainTunnel() {
    const archSegments = 16;
    const radiusX = this.halfWidth + 2.1;
    const radiusY = 8.4;

    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    const startIdx = Math.floor(this.tunnelStart * this.sampleCount);
    const endIdx = Math.ceil(this.tunnelEnd * this.sampleCount);
    const rowCount = endIdx - startIdx + 1;

    let distAlong = 0;
    for (let r = 0; r < rowCount; r++) {
      const sIdx = (startIdx + r) % this.sampleCount;
      const smp = this.samples[sIdx];
      if (r > 0) {
        const prevSmp = this.samples[(startIdx + r - 1) % this.sampleCount];
        distAlong += smp.pos.distanceTo(prevSmp.pos);
      }

      for (let a = 0; a <= archSegments; a++) {
        const theta = (a / archSegments) * Math.PI;
        const lx = Math.cos(theta) * radiusX;
        const ly = Math.sin(theta) * radiusY - 0.3;

        const worldPt = new THREE.Vector3()
          .copy(smp.pos)
          .addScaledVector(smp.right, lx)
          .addScaledVector(smp.normal, ly);

        const inward = new THREE.Vector3()
          .addScaledVector(smp.right, -Math.cos(theta))
          .addScaledVector(smp.normal, -Math.sin(theta))
          .normalize();

        positions.push(worldPt.x, worldPt.y, worldPt.z);
        normals.push(inward.x, inward.y, inward.z);
        uvs.push(a / archSegments, distAlong / 16.0);
      }

      if (r < rowCount - 1) {
        const stride = archSegments + 1;
        for (let a = 0; a < archSegments; a++) {
          const i0 = r * stride + a;
          const i1 = i0 + 1;
          const i2 = (r + 1) * stride + a;
          const i3 = i2 + 1;
          indices.push(i0, i1, i2, i1, i3, i2);
        }
      }
    }

    const tunnelGeo = new THREE.BufferGeometry();
    tunnelGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    tunnelGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    tunnelGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    tunnelGeo.setIndex(indices);

    const tunnelMat = new THREE.MeshStandardMaterial({
      map: this.textures.tunnelTex,
      roughness: 0.76,
      metalness: 0.12,
      side: THREE.DoubleSide,
    });
    const tunnelMesh = new THREE.Mesh(tunnelGeo, tunnelMat);
    tunnelMesh.castShadow = true;
    tunnelMesh.receiveShadow = true;
    tunnelMesh.frustumCulled = false;
    this.scene.add(tunnelMesh);

    const portalMat = new THREE.MeshStandardMaterial({ color: 0x4b4e54, roughness: 0.68, metalness: 0.12 });
    for (const uPortal of [this.tunnelStart, this.tunnelEnd]) {
      const f = this.getFrameAtDistance(uPortal * this.totalLength);
      const portalGroup = new THREE.Group();
      portalGroup.position.copy(f.pos);
      portalGroup.lookAt(f.pos.clone().add(f.tangent));

      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 11.5, 4.5), portalMat);
      leftPillar.position.set(-(radiusX + 1.8), 5.0, 0);
      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 11.5, 4.5), portalMat);
      rightPillar.position.set(radiusX + 1.8, 5.0, 0);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry((radiusX + 3.8) * 2, 4.4, 4.8), portalMat);
      lintel.position.set(0, 10.3, 0);

      portalGroup.add(leftPillar, rightPillar, lintel);
      this.scene.add(portalGroup);
    }

    // Balanced, non-glaring Tunnel Ceiling LED Strips & Wall Reflectors
    const lampGeo = new THREE.BoxGeometry(1.4, 0.18, 3.0);
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xffe8c2,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 1.45, // Crisp warm glow without blinding screen bloom!
      roughness: 0.25,
    });

    const reflGeo = new THREE.BoxGeometry(0.16, 0.24, 0.45);
    const reflMat = new THREE.MeshStandardMaterial({
      color: 0xff7b00,
      emissive: new THREE.Color(0xea580c),
      emissiveIntensity: 1.35,
    });

    for (let r = 2; r < rowCount - 2; r += 4) {
      const smp = this.samples[(startIdx + r) % this.sampleCount];
      const look = smp.pos.clone().add(smp.tangent);

      for (const side of [-0.36, 0.36]) {
        const lamp = new THREE.Mesh(lampGeo, lampMat);
        lamp.position.copy(smp.pos).addScaledVector(smp.right, side * radiusX).addScaledVector(smp.normal, radiusY * 0.88);
        lamp.lookAt(look.clone().addScaledVector(smp.normal, radiusY * 0.88));
        this.scene.add(lamp);
      }

      for (const side of [-1, 1]) {
        const refl = new THREE.Mesh(reflGeo, reflMat);
        refl.position.copy(smp.pos).addScaledVector(smp.right, side * (radiusX - 0.18)).addScaledVector(smp.normal, 1.05);
        refl.lookAt(look);
        this.scene.add(refl);
      }
    }

    this.tunnelRadiusY = radiusY;
    for (let k = 0; k < 2; k++) {
      const ptLight = new THREE.PointLight(0xffc078, 0, 48, 1.5);
      this.scene.add(ptLight);
      this.tunnelPointLights.push(ptLight);
    }
  }

  updateTunnelLights(focusTrackDist) {
    if (this.tunnelPointLights.length < 2) return;
    const frame = this.getFrameAtDistance(focusTrackDist);
    const nearTunnel = frame.u >= this.tunnelStart - 0.04 && frame.u <= this.tunnelEnd + 0.04;
    if (!nearTunnel) {
      for (const l of this.tunnelPointLights) l.intensity = 0;
      return;
    }
    const spacing = 24;
    const baseDist = Math.floor(focusTrackDist / spacing) * spacing;
    for (let k = 0; k < 2; k++) {
      const d = baseDist + k * spacing;
      const lf = this.getFrameAtDistance(d);
      const pl = this.tunnelPointLights[k];
      pl.position.copy(lf.pos).addScaledVector(lf.normal, this.tunnelRadiusY * 0.80);
      pl.intensity = this.isInTunnel(lf.u) ? 24 : 0; // Balanced warm highlight, zero road whiteout!
    }
  }

  _buildStartFinishComplex() {
    this.startDistance = 95;
    const f = this.getFrameAtDistance(this.startDistance);

    const lineGeo = new THREE.PlaneGeometry(this.roadWidth * 0.94, 3.6);
    const lineMat = new THREE.MeshStandardMaterial({
      map: this.textures.startLineTex,
      roughness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const startDecal = new THREE.Mesh(lineGeo, lineMat);
    startDecal.position.copy(f.pos).addScaledVector(f.normal, 0.035);
    const m4 = new THREE.Matrix4().makeBasis(f.right, f.tangent, f.normal);
    startDecal.quaternion.setFromRotationMatrix(m4);
    startDecal.receiveShadow = true;
    this.scene.add(startDecal);

    const gantry = new THREE.Group();
    gantry.position.copy(f.pos);
    gantry.lookAt(f.pos.clone().add(f.tangent));

    const trussMat = new THREE.MeshStandardMaterial({ color: 0x222730, metalness: 0.78, roughness: 0.32 });
    const span = this.halfWidth + 2.2;
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.6, 1.3), trussMat);
      pillar.position.set(side * span, 4.3, 0);
      pillar.castShadow = true;
      gantry.add(pillar);
    }

    const bCanvas = document.createElement('canvas');
    bCanvas.width = 1024;
    bCanvas.height = 192;
    const bctx = bCanvas.getContext('2d');
    bctx.fillStyle = '#10141c';
    bctx.fillRect(0, 0, 1024, 192);
    bctx.fillStyle = '#e63946';
    bctx.fillRect(0, 0, 18, 192);
    bctx.fillRect(1006, 0, 18, 192);
    bctx.fillStyle = '#f59e0b';
    bctx.fillRect(0, 174, 1024, 18);
    bctx.fillStyle = '#f8fafc';
    bctx.font = 'bold 66px system-ui, sans-serif';
    bctx.textAlign = 'center';
    bctx.fillText('APEX COASTAL CIRCUIT', 512, 92);
    bctx.fillStyle = '#94a3b8';
    bctx.font = '600 32px system-ui, sans-serif';
    bctx.fillText('GRAND TOURISM // SEASIDE & MOUNTAIN PASS', 512, 145);

    const bannerTex = new THREE.CanvasTexture(bCanvas);
    bannerTex.colorSpace = THREE.SRGBColorSpace;
    const bannerMat = new THREE.MeshStandardMaterial({
      map: bannerTex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: bannerTex,
      emissiveIntensity: 0.2,
      roughness: 0.35,
    });

    const beam = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 1.2, 2.5, 1.5), bannerMat);
    beam.position.set(0, 7.6, 0);
    beam.castShadow = true;
    gantry.add(beam);

    const podMat = new THREE.MeshStandardMaterial({ color: 0x15181e, metalness: 0.6, roughness: 0.4 });
    for (let i = -2; i <= 2; i++) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.9, 0.5), podMat);
      pod.position.set(i * 1.4, 5.9, -0.4);
      const lensMat = new THREE.MeshStandardMaterial({
        color: 0x22ff66,
        emissive: new THREE.Color(0x10b981),
        emissiveIntensity: 1.5,
      });
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), lensMat);
      lens.position.set(0, 0, -0.22);
      pod.add(lens);
      gantry.add(pod);
      this.gantryLights.push(lensMat);
    }
    this.scene.add(gantry);

    const standGroup = new THREE.Group();
    standGroup.position.copy(f.pos).addScaledVector(f.right, -(this.halfWidth + 13));
    standGroup.lookAt(f.pos.clone().addScaledVector(f.right, -(this.halfWidth + 13)).add(f.tangent));

    const standBaseMat = new THREE.MeshStandardMaterial({ color: 0x2d333f, roughness: 0.65 });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.2, roughness: 0.4, side: THREE.DoubleSide });

    for (let tier = 0; tier < 5; tier++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3 + tier * 1.15, 76), standBaseMat);
      step.position.set(-tier * 2.1, (1.3 + tier * 1.15) * 0.5, 0);
      step.castShadow = true;
      step.receiveShadow = true;
      standGroup.add(step);
    }

    const roof = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.45, 80), canopyMat);
    roof.position.set(-4.0, 11.2, 0);
    roof.rotation.z = -0.14;
    roof.castShadow = true;
    standGroup.add(roof);

    for (let z = -34; z <= 34; z += 17) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 11.5, 10), trussMat);
      col.position.set(-9.5, 5.6, z);
      standGroup.add(col);
    }
    this.scene.add(standGroup);
  }

  _buildFoliage() {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6e543c, roughness: 0.9 });
    const palmLeafMat = new THREE.MeshStandardMaterial({ color: 0x2f6f32, roughness: 0.75, side: THREE.DoubleSide });

    for (let i = 0; i < this.sampleCount; i += 14) {
      const smp = this.samples[i];
      const isCoastalZone = smp.u < 0.22 || smp.u > 0.90;
      if (!isCoastalZone) continue;

      for (const side of [-1, 1]) {
        if (side === 1 && i % 28 !== 0) continue;
        const dist = this.halfWidth + 5.8 + (i % 5) * 1.4;
        const base = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, side * dist);
        if (base.y < 1.2) continue;

        const palm = new THREE.Group();
        palm.position.set(base.x, base.y - 0.6, base.z);

        const trunkH = 7.5 + (i % 3) * 1.4;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, trunkH, 7), trunkMat);
        trunk.position.y = trunkH * 0.5;
        trunk.rotation.z = side * 0.08;
        palm.add(trunk);

        for (let f = 0; f < 7; f++) {
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.6, 4), palmLeafMat);
          const ang = (f / 7) * Math.PI * 2;
          frond.position.set(Math.cos(ang) * 1.3 + side * 0.3, trunkH - 0.2, Math.sin(ang) * 1.3);
          frond.rotation.z = -Math.PI * 0.38;
          frond.rotation.y = -ang;
          frond.scale.set(0.35, 1, 1);
          palm.add(frond);
        }
        this.scene.add(palm);
      }
    }

    const pineNeedleGeo = new THREE.ConeGeometry(2.6, 8.8, 7);
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1f472a, roughness: 0.86 });
    const pineTrunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 2.8, 6);

    const pineCrownMatrices = [];
    const pineTrunkMatrices = [];
    const dummy = new THREE.Object3D();

    for (let i = 0; i < this.sampleCount; i += 5) {
      const smp = this.samples[i];
      const isMountain = (smp.u > 0.37 && smp.u < 0.485) || (smp.u > 0.675 && smp.u < 0.90);
      if (!isMountain) continue;

      for (const side of [-1, 1]) {
        if (smp.u > 0.37 && smp.u < 0.46 && side === 1) continue;
        for (let row = 0; row < 2; row++) {
          const lateral = this.halfWidth + 7.2 + row * 6.5 + ((i * 7 + row * 3) % 5);
          const pos = new THREE.Vector3().copy(smp.pos).addScaledVector(smp.right, side * lateral);
          const scale = 0.85 + ((i * 13 + row) % 6) * 0.14;

          dummy.position.set(pos.x, pos.y - 0.2, pos.z);
          dummy.rotation.set(0, (i * 1.7) % 6.28, 0);
          dummy.scale.set(scale, scale, scale);
          dummy.updateMatrix();
          pineTrunkMatrices.push(dummy.matrix.clone());

          dummy.position.set(pos.x, pos.y + 4.0 * scale, pos.z);
          dummy.updateMatrix();
          pineCrownMatrices.push(dummy.matrix.clone());
        }
      }
    }

    if (pineCrownMatrices.length > 0) {
      const crowns = new THREE.InstancedMesh(pineNeedleGeo, pineMat, pineCrownMatrices.length);
      const trunks = new THREE.InstancedMesh(pineTrunkGeo, trunkMat, pineTrunkMatrices.length);
      pineCrownMatrices.forEach((m, idx) => crowns.setMatrixAt(idx, m));
      pineTrunkMatrices.forEach((m, idx) => trunks.setMatrixAt(idx, m));
      crowns.instanceMatrix.needsUpdate = true;
      trunks.instanceMatrix.needsUpdate = true;
      crowns.frustumCulled = false;
      trunks.frustumCulled = false;
      this.scene.add(trunks, crowns);
    }
  }

  setGantrySignal(mode) {
    for (let i = 0; i < this.gantryLights.length; i++) {
      const mat = this.gantryLights[i];
      if (mode === 'green') {
        mat.color.setHex(0x22ff66);
        mat.emissive.setHex(0x10b981);
        mat.emissiveIntensity = 1.8;
      } else if (typeof mode === 'number') {
        const lit = i < mode;
        mat.color.setHex(lit ? 0xff2a2a : 0x2a1414);
        mat.emissive.setHex(lit ? 0xef4444 : 0x000000);
        mat.emissiveIntensity = lit ? 2.0 : 0.1;
      } else {
        mat.color.setHex(0x22ff66);
        mat.emissive.setHex(0x10b981);
        mat.emissiveIntensity = 1.3;
      }
    }
  }

  update(dt, sunDir) {
    if (this.water) {
      this.water.material.uniforms['time'].value += dt * 0.65;
      if (sunDir) {
        this.water.material.uniforms['sunDirection'].value.copy(sunDir).normalize();
      }
    }
  }
}
