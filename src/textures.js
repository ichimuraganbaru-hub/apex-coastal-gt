import * as THREE from 'three';

/**
 * High-resolution procedural PBR texture suite for realistic UE5-style materials
 * (Asphalt micro-grain, roughness, bump, FIA curbs, concrete tunnel, rock cliffs, ocean normals)
 */
export function createTextureSuite(maxAnisotropy = 8) {
  const enhance = (tex, repeatX = 1, repeatY = 1, srgb = true) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAnisotropy;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  // 1. Asphalt Albedo + Roughness + Bump
  const roadW = 512;
  const roadH = 1024;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = roadW;
  albedoCanvas.height = roadH;
  const actx = albedoCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = roadW;
  roughCanvas.height = roadH;
  const rctx = roughCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = roadW;
  bumpCanvas.height = roadH;
  const bctx = bumpCanvas.getContext('2d');

  // Base asphalt fill
  actx.fillStyle = '#25272c';
  actx.fillRect(0, 0, roadW, roadH);
  rctx.fillStyle = '#c8c8c8'; // ~0.78 roughness base
  rctx.fillRect(0, 0, roadW, roadH);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, roadW, roadH);

  // Micro-aggregate stone grain
  const imgA = actx.getImageData(0, 0, roadW, roadH);
  const imgR = rctx.getImageData(0, 0, roadW, roadH);
  const imgB = bctx.getImageData(0, 0, roadW, roadH);
  const dA = imgA.data;
  const dR = imgR.data;
  const dB = imgB.data;

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < roadH; y++) {
    for (let x = 0; x < roadW; x++) {
      const idx = (y * roadW + x) * 4;
      const u = x / roadW; // 0..1 across road width
      const n1 = (rand() - 0.5) * 26;
      const speck = rand() > 0.965 ? 24 : 0;

      // Subtle darkened & polished rubber racing grooves in left/right wheel tracks
      const leftTrack = Math.exp(-Math.pow((u - 0.30) / 0.11, 2));
      const rightTrack = Math.exp(-Math.pow((u - 0.70) / 0.11, 2));
      const groove = Math.max(leftTrack, rightTrack);

      const baseLum = 39 - groove * 8 + n1 + speck * 0.6;
      dA[idx] = Math.max(15, Math.min(240, baseLum));
      dA[idx + 1] = Math.max(15, Math.min(240, baseLum + 1));
      dA[idx + 2] = Math.max(18, Math.min(245, baseLum + 4));
      dA[idx + 3] = 255;

      // Roughness: rubber tracks are slightly smoother (more specular sheen in golden sun)
      const roughVal = 205 - groove * 52 + n1 * 1.1;
      const rv = Math.max(70, Math.min(250, roughVal));
      dR[idx] = dR[idx + 1] = dR[idx + 2] = rv;
      dR[idx + 3] = 255;

      // Bump height
      const bv = Math.max(20, Math.min(235, 128 + n1 * 2.4 + speck * 1.5));
      dB[idx] = dB[idx + 1] = dB[idx + 2] = bv;
      dB[idx + 3] = 255;
    }
  }
  actx.putImageData(imgA, 0, 0);
  rctx.putImageData(imgR, 0, 0);
  bctx.putImageData(imgB, 0, 0);

  // Crisp painted road markings (outer white lines + subtle dashed center line)
  actx.fillStyle = 'rgba(238, 242, 248, 0.92)';
  actx.fillRect(roadW * 0.035, 0, roadW * 0.022, roadH);
  actx.fillRect(roadW * 0.943, 0, roadW * 0.022, roadH);

  // Center dashed amber-yellow highway divider
  actx.fillStyle = 'rgba(240, 182, 48, 0.85)';
  for (let y = 0; y < roadH; y += 256) {
    actx.fillRect(roadW * 0.492, y + 36, roadW * 0.016, 150);
  }

  // Paint lines smoother on roughness map
  rctx.fillStyle = '#888888';
  rctx.fillRect(roadW * 0.035, 0, roadW * 0.022, roadH);
  rctx.fillRect(roadW * 0.943, 0, roadW * 0.022, roadH);

  const roadAlbedo = enhance(new THREE.CanvasTexture(albedoCanvas), 1, 1, true);
  const roadRoughness = enhance(new THREE.CanvasTexture(roughCanvas), 1, 1, false);
  const roadBump = enhance(new THREE.CanvasTexture(bumpCanvas), 1, 1, false);

  // 2. Start / Finish Checker Line Decal Texture
  const startCanvas = document.createElement('canvas');
  startCanvas.width = 512;
  startCanvas.height = 128;
  const sctx = startCanvas.getContext('2d');
  const cols = 16;
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      sctx.fillStyle = (r + c) % 2 === 0 ? '#f4f6f9' : '#16181d';
      sctx.fillRect((c * 512) / cols, (r * 128) / rows, 512 / cols, 128 / rows);
    }
  }
  const startLineTex = enhance(new THREE.CanvasTexture(startCanvas), 1, 1, true);

  // 3. Red & White FIA Racing Curb Texture
  const curbCanvas = document.createElement('canvas');
  curbCanvas.width = 128;
  curbCanvas.height = 256;
  const cctx = curbCanvas.getContext('2d');
  cctx.fillStyle = '#d92626';
  cctx.fillRect(0, 0, 128, 128);
  cctx.fillStyle = '#f1f3f6';
  cctx.fillRect(0, 128, 128, 128);
  // Subtle grime & bevel shading
  const grad = cctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0.32)');
  grad.addColorStop(0.2, 'rgba(255,255,255,0.08)');
  grad.addColorStop(1, 'rgba(0,0,0,0.22)');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, 128, 256);
  const curbTex = enhance(new THREE.CanvasTexture(curbCanvas), 1, 1, true);

  // 4. Tunnel Concrete Arch Wall Texture (with panel seams & acoustic tiles)
  const tunCanvas = document.createElement('canvas');
  tunCanvas.width = 512;
  tunCanvas.height = 512;
  const tctx = tunCanvas.getContext('2d');
  tctx.fillStyle = '#3c4048';
  tctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    const v = 45 + Math.floor(rand() * 35);
    tctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    tctx.fillRect(rand() * 512, rand() * 512, 3, 3);
  }
  // Concrete expansion joints
  tctx.strokeStyle = '#23262b';
  tctx.lineWidth = 4;
  for (let y = 0; y < 512; y += 128) {
    tctx.beginPath();
    tctx.moveTo(0, y);
    tctx.lineTo(512, y);
    tctx.stroke();
  }
  for (let x = 0; x < 512; x += 128) {
    tctx.beginPath();
    tctx.moveTo(x, 0);
    tctx.lineTo(x, 512);
    tctx.stroke();
  }
  // Lower safety stripe along tunnel walls
  tctx.fillStyle = '#e58e26';
  tctx.fillRect(0, 445, 512, 16);
  tctx.fillRect(0, 52, 512, 16);
  const tunnelTex = enhance(new THREE.CanvasTexture(tunCanvas), 2, 1, true);

  // 5. Coastal Cliff & Mountain Rock Texture
  const rockCanvas = document.createElement('canvas');
  rockCanvas.width = 512;
  rockCanvas.height = 512;
  const rkctx = rockCanvas.getContext('2d');
  rkctx.fillStyle = '#5c554d';
  rkctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 18 + rand() * 75;
    const h = 8 + rand() * 32;
    const shade = 62 + Math.floor(rand() * 58);
    const moss = rand() > 0.82;
    rkctx.fillStyle = moss
      ? `rgba(${52 + Math.floor(rand() * 20)}, ${82 + Math.floor(rand() * 25)}, ${44}, 0.45)`
      : `rgba(${shade + 8}, ${shade + 2}, ${shade - 5}, 0.35)`;
    rkctx.fillRect(x, y, w, h);
  }
  const rockTex = enhance(new THREE.CanvasTexture(rockCanvas), 8, 4, true);

  // 6. Ocean Wave Normal Map (seamless multi-frequency ripple normals for Water reflection)
  const waterSize = 256;
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = waterSize;
  waterCanvas.height = waterSize;
  const wctx = waterCanvas.getContext('2d');
  const wImg = wctx.createImageData(waterSize, waterSize);
  const wData = wImg.data;
  const TAU = Math.PI * 2;

  const waveHeight = (u, v) => {
    return (
      Math.sin(u * TAU * 3 + v * TAU * 2) * 0.35 +
      Math.cos(u * TAU * 7 - v * TAU * 5) * 0.20 +
      Math.sin(u * TAU * 13 + v * TAU * 11) * 0.10 +
      Math.cos(u * TAU * 19 - v * TAU * 17) * 0.05
    );
  };

  const eps = 1 / waterSize;
  for (let y = 0; y < waterSize; y++) {
    for (let x = 0; x < waterSize; x++) {
      const u = x / waterSize;
      const v = y / waterSize;
      const dx = (waveHeight(u + eps, v) - waveHeight(u - eps, v)) * 2.2;
      const dy = (waveHeight(u, v + eps) - waveHeight(u, v - eps)) * 2.2;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      const idx = (y * waterSize + x) * 4;
      wData[idx] = Math.floor(((nx / len) * 0.5 + 0.5) * 255);
      wData[idx + 1] = Math.floor(((ny / len) * 0.5 + 0.5) * 255);
      wData[idx + 2] = Math.floor(((nz / len) * 0.5 + 0.5) * 255);
      wData[idx + 3] = 255;
    }
  }
  wctx.putImageData(wImg, 0, 0);
  const waterNormal = enhance(new THREE.CanvasTexture(waterCanvas), 45, 45, false);

  // 7. Soft Radial Glow / Smoke Sprite Texture
  const spriteCanvas = document.createElement('canvas');
  spriteCanvas.width = 128;
  spriteCanvas.height = 128;
  const spctx = spriteCanvas.getContext('2d');
  const rgrad = spctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  rgrad.addColorStop(0, 'rgba(255,255,255,1)');
  rgrad.addColorStop(0.35, 'rgba(255,255,255,0.6)');
  rgrad.addColorStop(1, 'rgba(255,255,255,0)');
  spctx.fillStyle = rgrad;
  spctx.fillRect(0, 0, 128, 128);
  const softParticleTex = new THREE.CanvasTexture(spriteCanvas);

  // 8. Forged Carbon Fiber Micro-Weave Texture
  const carbCanvas = document.createElement('canvas');
  carbCanvas.width = 64;
  carbCanvas.height = 64;
  const cbctx = carbCanvas.getContext('2d');
  cbctx.fillStyle = '#181a1f';
  cbctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      const bright = ((x + y) / 8) % 2 === 0;
      cbctx.fillStyle = bright ? '#2a2e36' : '#121418';
      cbctx.fillRect(x, y, 7, 7);
    }
  }
  const carbonTex = enhance(new THREE.CanvasTexture(carbCanvas), 14, 14, true);

  return {
    roadAlbedo,
    roadRoughness,
    roadBump,
    startLineTex,
    curbTex,
    tunnelTex,
    rockTex,
    waterNormal,
    softParticleTex,
    carbonTex,
  };
}
