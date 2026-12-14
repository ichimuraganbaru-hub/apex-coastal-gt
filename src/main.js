import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { createTextureSuite } from './textures.js';
import { CoastalMountainTrack } from './track.js';
import { VEHICLE_ROSTER, PAINT_SWATCHES, buildVehicleMesh } from './vehicles.js';
import { SoundEngine } from './audio.js';

const NITRO_MIN_READY = 35; // Minimum % required to fire Nitro burst

class ApexCoastalRacingGame {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.sound = new SoundEngine();

    this.mode = 'garage';
    this.selectedCarIdx = 0;
    this.customColors = new Array(VEHICLE_ROSTER.length).fill(null);

    this.controlMode = 'buttons';
    this.steerSensitivity = 1.0;
    this.timeOfDay = 'sunset';
    this.graphicsUltra = true;
    this.totalLaps = 3;
    this.cameraMode = 0;

    this.keys = {};
    this.touchInput = {
      left: false,
      right: false,
      accel: false,
      brake: false,
      nitro: false,
      wheelSteer: 0,
    };
    this.wheelTouchId = null;
    this.wheelCenterX = 0;

    this.garageAngle = 0.55;
    this.garageDragging = false;
    this.garageDragLastX = 0;

    this.racers = [];
    this.playerRacer = null;
    this.raceElapsed = 0;
    this.countdownTimer = 0;
    this.lastBeepSecond = -1;
    this.toastTimer = 0;
    this.wasInTunnel = false;

    this._initRendererAndScene();
    this._initViewportSync();
    this._initEnvironment();
    this._initParticles();
    this._initShowroomStage();
    this._bindUIEvents();
    this._bindInputEvents();

    this._renderGarageUI();
    this._spawnShowroomCar();

    const fill = document.getElementById('loader-bar-fill');
    const status = document.getElementById('loader-status');
    if (fill) fill.style.width = '100%';
    if (status) status.textContent = '準備完了 — ガレージへ移動します';
    setTimeout(() => {
      document.getElementById('loading-overlay')?.classList.add('hidden');
      document.getElementById('garage-screen')?.classList.remove('hidden');
      this._syncViewport();
    }, 280);

    this.clock = new THREE.Clock();
    this._animate = this._animate.bind(this);
    requestAnimationFrame(this._animate);
  }

  _initRendererAndScene() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.85; // Balanced exposure — zero blinding road/sky glare!
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / window.innerHeight,
      0.3,
      3600
    );

    // Subtle high-threshold Bloom: ONLY glows on genuine bright brake LEDs & nitro flames, NEVER washes out sky or road!
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.14,
      0.28,
      1.42
    );
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    this.envRenderTarget = null;
  }

  /**
   * Keeps #app-viewport and WebGL canvas pixel-perfect across iOS/Android Portrait <-> Landscape rotations
   */
  _initViewportSync() {
    this._syncViewport = () => {
      const vv = window.visualViewport;
      const w = Math.round(vv ? vv.width : window.innerWidth);
      const h = Math.round(vv ? vv.height : window.innerHeight);
      const ox = Math.round(vv ? vv.offsetLeft : 0);
      const oy = Math.round(vv ? vv.offsetTop : 0);
      if (w < 10 || h < 10) return;

      const rootStyle = document.documentElement.style;
      rootStyle.setProperty('--vp-w', `${w}px`);
      rootStyle.setProperty('--vp-h', `${h}px`);
      rootStyle.setProperty('--vp-ox', `${ox}px`);
      rootStyle.setProperty('--vp-oy', `${oy}px`);

      window.scrollTo(0, 0);

      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h, true);
      this.composer.setSize(w, h);
    };

    const scheduleSync = () => {
      this._syncViewport();
      setTimeout(this._syncViewport, 80);
      setTimeout(this._syncViewport, 250);
      setTimeout(this._syncViewport, 500);
    };

    window.addEventListener('resize', scheduleSync);
    window.addEventListener('orientationchange', scheduleSync);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', scheduleSync);
      window.visualViewport.addEventListener('scroll', this._syncViewport);
    }
    this._syncViewport();
  }

  _initEnvironment() {
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createTextureSuite(maxAniso);

    this.sky = new Sky();
    this.sky.scale.setScalar(4500);
    this.scene.add(this.sky);
    this.sunDirection = new THREE.Vector3();

    this.sunLight = new THREE.DirectionalLight(0xffe0b8, 2.5);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 260;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.hemiLight = new THREE.HemisphereLight(0x9ec5ff, 0x3b352e, 1.0);
    this.scene.add(this.hemiLight);

    this.track = new CoastalMountainTrack(this.scene, this.textures);
    this.applyTimeOfDay(this.timeOfDay);
    this._prepareMinimap();
  }

  /**
   * Anti-Glare Lighting Presets:
   * Sun positioned high enough to sculpt 3D car curves & shadows WITHOUT blinding the driver's forward road view!
   */
  applyTimeOfDay(preset) {
    this.timeOfDay = preset;
    const skyUniforms = this.sky.material.uniforms;

    let elevation = 24;
    let azimuth = 148;

    if (preset === 'sunset') {
      // Warm Golden Hour Afternoon (24° elevation — rich warm color, zero blinding horizon whiteout!)
      skyUniforms['turbidity'].value = 3.4;
      skyUniforms['rayleigh'].value = 1.65;
      skyUniforms['mieCoefficient'].value = 0.0016;
      skyUniforms['mieDirectionalG'].value = 0.72;
      elevation = 24;
      azimuth = 148;

      this.sunLight.color.setHex(0xffc994);
      this.sunLight.intensity = 2.45;
      this.hemiLight.color.setHex(0x8cb8e8);
      this.hemiLight.groundColor.setHex(0x362e28);
      this.hemiLight.intensity = 1.0;
      this.scene.fog = new THREE.FogExp2(0x8fa6bd, 0.00024);
      this.renderer.toneMappingExposure = 0.85;
      this.bloomPass.strength = 0.13;
      if (this.track.water) {
        this.track.water.material.uniforms['waterColor'].value.setHex(0x063f5c);
        this.track.water.material.uniforms['sunColor'].value.setHex(0xffd8a8);
      }
    } else if (preset === 'noon') {
      // Crisp Mediterranean Clear Day (58° overhead sun — ultra-clear road contrast!)
      skyUniforms['turbidity'].value = 2.1;
      skyUniforms['rayleigh'].value = 1.05;
      skyUniforms['mieCoefficient'].value = 0.0012;
      skyUniforms['mieDirectionalG'].value = 0.70;
      elevation = 58;
      azimuth = 160;

      this.sunLight.color.setHex(0xfffaf2);
      this.sunLight.intensity = 2.65;
      this.hemiLight.color.setHex(0xaad4fa);
      this.hemiLight.groundColor.setHex(0x353f32);
      this.hemiLight.intensity = 1.05;
      this.scene.fog = new THREE.FogExp2(0x9dc4e6, 0.00018);
      this.renderer.toneMappingExposure = 0.82;
      this.bloomPass.strength = 0.10;
      if (this.track.water) {
        this.track.water.material.uniforms['waterColor'].value.setHex(0x045d7c);
        this.track.water.material.uniforms['sunColor'].value.setHex(0xe2e8f0);
      }
    } else {
      // Twilight Dusk Highway (clear road visibility + atmospheric dusk sky & headlights)
      skyUniforms['turbidity'].value = 4.2;
      skyUniforms['rayleigh'].value = 2.8;
      skyUniforms['mieCoefficient'].value = 0.002;
      skyUniforms['mieDirectionalG'].value = 0.74;
      elevation = 1.5;
      azimuth = 215;

      this.sunLight.color.setHex(0x7c9ee0);
      this.sunLight.intensity = 1.35;
      this.hemiLight.color.setHex(0x385282);
      this.hemiLight.groundColor.setHex(0x181e2b);
      this.hemiLight.intensity = 1.05;
      this.scene.fog = new THREE.FogExp2(0x152038, 0.00045);
      this.renderer.toneMappingExposure = 0.94;
      this.bloomPass.strength = 0.22;
      if (this.track.water) {
        this.track.water.material.uniforms['waterColor'].value.setHex(0x031c30);
        this.track.water.material.uniforms['sunColor'].value.setHex(0x7c9ee0);
      }
    }

    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    this.sunDirection.setFromSphericalCoords(1, phi, theta);
    skyUniforms['sunPosition'].value.copy(this.sunDirection);

    const envScene = new THREE.Scene();
    const envSky = new Sky();
    envSky.scale.setScalar(100);
    envSky.material.uniforms['turbidity'].value = skyUniforms['turbidity'].value;
    envSky.material.uniforms['rayleigh'].value = skyUniforms['rayleigh'].value;
    envSky.material.uniforms['mieCoefficient'].value = skyUniforms['mieCoefficient'].value;
    envSky.material.uniforms['mieDirectionalG'].value = skyUniforms['mieDirectionalG'].value;
    envSky.material.uniforms['sunPosition'].value.copy(this.sunDirection);
    envScene.add(envSky);

    if (this.envRenderTarget) this.envRenderTarget.dispose();
    this.envRenderTarget = this.pmremGenerator.fromScene(envScene, 0.03);
    this.scene.environment = this.envRenderTarget.texture;
    envSky.geometry.dispose();
    envSky.material.dispose();

    this._syncSettingsButtons();
  }

  _initShowroomStage() {
    this.showroomGroup = new THREE.Group();
    this.showroomOrigin = new THREE.Vector3(168, 4.35, -138);
    this.showroomGroup.position.copy(this.showroomOrigin);

    const baseGeo = new THREE.CylinderGeometry(5.2, 5.6, 0.35, 48);
    const baseMat = new THREE.MeshStandardMaterial({
      map: this.textures.carbonTex,
      color: 0x1e2430,
      metalness: 0.65,
      roughness: 0.28,
      envMapIntensity: 1.2,
    });
    const podium = new THREE.Mesh(baseGeo, baseMat);
    podium.receiveShadow = true;
    this.showroomGroup.add(podium);

    const ringGeo = new THREE.TorusGeometry(5.22, 0.045, 10, 64);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: new THREE.Color(0xf59e0b),
      emissiveIntensity: 1.4,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.16;
    this.showroomGroup.add(ring);

    this.turntableCarSlot = new THREE.Group();
    this.turntableCarSlot.position.y = 0.18;
    this.showroomGroup.add(this.turntableCarSlot);

    this.scene.add(this.showroomGroup);
    this.showroomVehicle = null;
  }

  _spawnShowroomCar() {
    if (this.showroomVehicle) {
      this.turntableCarSlot.remove(this.showroomVehicle.root);
      this.showroomVehicle = null;
    }
    const spec = VEHICLE_ROSTER[this.selectedCarIdx];
    const customColor = this.customColors[this.selectedCarIdx];
    this.showroomVehicle = buildVehicleMesh(spec, this.textures, {
      isPlayer: true,
      customColor,
    });
    this.turntableCarSlot.add(this.showroomVehicle.root);
    this.sound.setProfile(spec.soundProfile);
  }

  _initParticles() {
    this.particles = [];
    const smokeMat = new THREE.SpriteMaterial({
      map: this.textures.softParticleTex,
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const sparkMat = new THREE.SpriteMaterial({
      map: this.textures.softParticleTex,
      color: 0xffb703,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });

    for (let i = 0; i < 56; i++) {
      const isSpark = i >= 40;
      const sp = new THREE.Sprite(isSpark ? sparkMat.clone() : smokeMat.clone());
      sp.visible = false;
      this.scene.add(sp);
      this.particles.push({
        sprite: sp,
        isSpark,
        active: false,
        life: 0,
        maxLife: 0.6,
        vel: new THREE.Vector3(),
      });
    }
    this.particleCursor = 0;
  }

  _emitParticle(pos, vel, isSpark = false) {
    const start = isSpark ? 40 : 0;
    const count = isSpark ? 16 : 40;
    const idx = start + (this.particleCursor++ % count);
    const p = this.particles[idx];
    p.active = true;
    p.life = 0;
    p.maxLife = isSpark ? 0.28 : 0.60;
    p.sprite.position.copy(pos);
    const initScale = isSpark ? 0.34 : 0.62;
    p.sprite.scale.set(initScale, initScale, 1);
    p.sprite.material.opacity = isSpark ? 0.90 : 0.32;
    p.sprite.visible = true;
    p.vel.copy(vel);
  }

  _updateParticles(dt) {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        p.sprite.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.sprite.position.addScaledVector(p.vel, dt);
      if (p.isSpark) {
        p.vel.y -= 14 * dt;
        p.sprite.material.opacity = 1 - t;
      } else {
        const s = 0.62 + t * 1.8;
        p.sprite.scale.set(s, s, 1);
        p.sprite.material.opacity = 0.32 * (1 - t);
      }
    }
  }

  _renderGarageUI() {
    const rosterStrip = document.getElementById('car-roster-strip');
    rosterStrip.innerHTML = '';

    VEHICLE_ROSTER.forEach((car, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `car-card-btn ${idx === this.selectedCarIdx ? 'active' : ''}`;
      const dotColor = this.customColors[idx] || car.defaultColor;
      btn.innerHTML = `
        <div class="car-card-top">
          <span class="car-color-dot" style="background:${dotColor}"></span>
          <span class="car-card-speed">${car.stats.topSpeedKmh} km/h</span>
        </div>
        <div class="car-card-title">${car.name}</div>
        <div class="car-card-cat">${car.category}</div>
      `;
      btn.addEventListener('click', () => {
        this.sound.init();
        this.sound.playBeep(640, 0.07);
        this.selectedCarIdx = idx;
        this._spawnShowroomCar();
        this._renderGarageUI();
      });
      rosterStrip.appendChild(btn);
    });

    const spec = VEHICLE_ROSTER[this.selectedCarIdx];
    document.getElementById('car-origin').textContent = spec.origin;
    document.getElementById('car-name').textContent = spec.name;
    document.getElementById('car-desc').textContent = spec.description;

    document.getElementById('stat-val-speed').textContent = `${spec.stats.topSpeedKmh} km/h`;
    document.getElementById('stat-bar-speed').style.width = `${((spec.stats.topSpeedKmh - 260) / 105) * 100}%`;

    document.getElementById('stat-val-accel').textContent = spec.stats.accel.toFixed(1);
    document.getElementById('stat-bar-accel').style.width = `${spec.stats.accel * 10}%`;

    document.getElementById('stat-val-handling').textContent = spec.stats.handling.toFixed(1);
    document.getElementById('stat-bar-handling').style.width = `${spec.stats.handling * 10}%`;

    document.getElementById('stat-val-nitro').textContent = spec.stats.nitro.toFixed(1);
    document.getElementById('stat-bar-nitro').style.width = `${spec.stats.nitro * 10}%`;

    const swatchWrap = document.getElementById('paint-swatches');
    swatchWrap.innerHTML = '';
    const activeCustom = this.customColors[this.selectedCarIdx];
    PAINT_SWATCHES.forEach((sw) => {
      const sb = document.createElement('button');
      sb.type = 'button';
      sb.className = `swatch-btn ${activeCustom === sw.hex ? 'active' : ''}`;
      sb.title = sw.name;
      sb.style.background = sw.hex || spec.defaultColor;
      sb.addEventListener('click', () => {
        this.customColors[this.selectedCarIdx] = sw.hex;
        if (this.showroomVehicle) {
          this.showroomVehicle.setPaintColor(sw.hex);
        }
        this._renderGarageUI();
      });
      swatchWrap.appendChild(sb);
    });

    this._syncSettingsButtons();
  }

  _syncSettingsButtons() {
    const timeLabels = {
      sunset: '夕景ゴールデン',
      noon: '快晴コースト',
      night: 'トワイライト',
    };
    document.getElementById('label-garage-time').textContent = timeLabels[this.timeOfDay];
    document.getElementById('label-garage-control').textContent =
      this.controlMode === 'buttons' ? 'ボタン＋ペダル' : '仮想ハンドル';
    document.getElementById('label-garage-laps').textContent = `${this.totalLaps} LAPS`;

    document.getElementById('hud-steer-mode-label').textContent =
      this.controlMode === 'buttons' ? '操作: ボタン' : '操作: ハンドル';

    document.getElementById('steer-buttons-zone')?.classList.toggle('hidden', this.controlMode !== 'buttons');
    document.getElementById('steer-wheel-zone')?.classList.toggle('hidden', this.controlMode !== 'wheel');

    document.getElementById('opt-ctrl-buttons')?.classList.toggle('active', this.controlMode === 'buttons');
    document.getElementById('opt-ctrl-wheel')?.classList.toggle('active', this.controlMode === 'wheel');
    document.getElementById('opt-time-sunset')?.classList.toggle('active', this.timeOfDay === 'sunset');
    document.getElementById('opt-time-noon')?.classList.toggle('active', this.timeOfDay === 'noon');
    document.getElementById('opt-time-night')?.classList.toggle('active', this.timeOfDay === 'night');
    document.getElementById('opt-gfx-ultra')?.classList.toggle('active', this.graphicsUltra);
    document.getElementById('opt-gfx-perf')?.classList.toggle('active', !this.graphicsUltra);
  }

  _bindUIEvents() {
    document.getElementById('btn-garage-time').addEventListener('click', () => {
      const order = ['sunset', 'noon', 'night'];
      const next = order[(order.indexOf(this.timeOfDay) + 1) % order.length];
      this.applyTimeOfDay(next);
    });

    document.getElementById('btn-garage-control').addEventListener('click', () => {
      this.controlMode = this.controlMode === 'buttons' ? 'wheel' : 'buttons';
      this._syncSettingsButtons();
    });

    document.getElementById('btn-garage-laps').addEventListener('click', () => {
      const lapChoices = [2, 3, 5];
      this.totalLaps = lapChoices[(lapChoices.indexOf(this.totalLaps) + 1) % lapChoices.length];
      this._syncSettingsButtons();
    });

    document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
      const docEl = document.documentElement;
      if (!document.fullscreenElement && docEl.requestFullscreen) {
        docEl.requestFullscreen().catch(() => {});
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      setTimeout(() => this._syncViewport(), 150);
    });

    document.getElementById('btn-start-race').addEventListener('click', () => {
      this.sound.init();
      this.startRace();
    });

    document.getElementById('btn-hud-steer-mode').addEventListener('click', () => {
      this.controlMode = this.controlMode === 'buttons' ? 'wheel' : 'buttons';
      this.touchInput.left = false;
      this.touchInput.right = false;
      this.touchInput.wheelSteer = 0;
      this._syncSettingsButtons();
      this._showToast(
        this.controlMode === 'wheel'
          ? '仮想ステアリングホイールに切替'
          : '左右ボタン＋ペダル操作に切替'
      );
    });

    document.getElementById('btn-hud-camera').addEventListener('click', () => {
      this.cameraMode = (this.cameraMode + 1) % 3;
      const names = ['チェイス', 'ダイナミック', 'ボンネット'];
      document.getElementById('hud-camera-label').textContent = `視点: ${names[this.cameraMode]}`;
    });

    document.getElementById('btn-hud-sound').addEventListener('click', (e) => {
      this.sound.init();
      const on = this.sound.toggleMute();
      e.currentTarget.textContent = on ? '🔊' : '🔇';
    });

    document.getElementById('btn-hud-settings').addEventListener('click', () => {
      if (this.mode === 'racing' || this.mode === 'countdown') {
        this.prevRaceMode = this.mode;
        this.mode = 'paused';
        this.sound.setRacingActive(false);
        document.getElementById('settings-modal').classList.remove('hidden');
      }
    });

    const resume = () => {
      document.getElementById('settings-modal').classList.add('hidden');
      if (this.mode === 'paused') {
        this.mode = this.prevRaceMode || 'racing';
        if (this.mode === 'racing') this.sound.setRacingActive(true);
      }
    };
    document.getElementById('btn-close-settings').addEventListener('click', resume);
    document.getElementById('btn-resume-race').addEventListener('click', resume);

    document.getElementById('btn-restart-race').addEventListener('click', () => {
      document.getElementById('settings-modal').classList.add('hidden');
      this.startRace();
    });

    document.getElementById('btn-back-garage').addEventListener('click', () => {
      document.getElementById('settings-modal').classList.add('hidden');
      this.returnToGarage();
    });

    document.getElementById('opt-ctrl-buttons').addEventListener('click', () => {
      this.controlMode = 'buttons';
      this._syncSettingsButtons();
    });
    document.getElementById('opt-ctrl-wheel').addEventListener('click', () => {
      this.controlMode = 'wheel';
      this._syncSettingsButtons();
    });

    document.getElementById('slider-sensitivity').addEventListener('input', (e) => {
      const val = Number(e.target.value);
      this.steerSensitivity = val / 100;
      document.getElementById('val-sensitivity').textContent = `${val}%`;
    });

    document.getElementById('opt-time-sunset').addEventListener('click', () => this.applyTimeOfDay('sunset'));
    document.getElementById('opt-time-noon').addEventListener('click', () => this.applyTimeOfDay('noon'));
    document.getElementById('opt-time-night').addEventListener('click', () => this.applyTimeOfDay('night'));

    document.getElementById('opt-gfx-ultra').addEventListener('click', () => {
      this.graphicsUltra = true;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
      this._syncViewport();
      this._syncSettingsButtons();
    });
    document.getElementById('opt-gfx-perf').addEventListener('click', () => {
      this.graphicsUltra = false;
      this.renderer.setPixelRatio(1);
      this._syncViewport();
      this._syncSettingsButtons();
    });

    document.getElementById('btn-results-retry').addEventListener('click', () => {
      document.getElementById('results-modal').classList.add('hidden');
      this.startRace();
    });
    document.getElementById('btn-results-garage').addEventListener('click', () => {
      document.getElementById('results-modal').classList.add('hidden');
      this.returnToGarage();
    });
  }

  _bindInputEvents() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyC' && (this.mode === 'racing' || this.mode === 'countdown')) {
        document.getElementById('btn-hud-camera').click();
      }
      if (e.code === 'Escape' && (this.mode === 'racing' || this.mode === 'paused')) {
        if (this.mode === 'paused') {
          document.getElementById('btn-resume-race').click();
        } else {
          document.getElementById('btn-hud-settings').click();
        }
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'garage') return;
      this.garageDragging = true;
      this.garageDragLastX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.garageDragging || this.mode !== 'garage') return;
      const dx = e.clientX - this.garageDragLastX;
      this.garageDragLastX = e.clientX;
      this.garageAngle -= dx * 0.008;
    });
    window.addEventListener('pointerup', () => {
      this.garageDragging = false;
    });

    const btnLeft = document.getElementById('btn-touch-left');
    const btnRight = document.getElementById('btn-touch-right');
    const btnAccel = document.getElementById('btn-touch-accel');
    const btnBrake = document.getElementById('btn-touch-brake');
    const btnNitro = document.getElementById('btn-touch-nitro');
    const wheelZone = document.getElementById('steer-wheel-zone');
    const wheelGraphic = document.getElementById('virtual-wheel-graphic');

    const hitRect = (el, x, y, pad = 10) => {
      if (!el || el.offsetParent === null) return false;
      const r = el.getBoundingClientRect();
      return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
    };

    const triggerNitroTap = () => {
      if (this.mode === 'racing' && this.playerRacer && !this.playerRacer.nitroActive) {
        if (this.playerRacer.nitro >= NITRO_MIN_READY) {
          this.playerRacer.nitroBurstLatch = true;
          this.sound.playBeep(920, 0.09);
        } else {
          this._showToast(`ニトロ充填中 (${Math.round(this.playerRacer.nitro)}% / 35%で使用可能)`);
        }
      }
    };

    const evaluateTouches = (touchList) => {
      this.sound.init();
      let left = false;
      let right = false;
      let accel = false;
      let brake = false;
      let nitro = false;
      let activeWheelTouch = null;

      for (let i = 0; i < touchList.length; i++) {
        const t = touchList[i];
        const x = t.clientX;
        const y = t.clientY;

        if (this.controlMode === 'buttons') {
          if (hitRect(btnLeft, x, y, 8)) left = true;
          else if (hitRect(btnRight, x, y, 8)) right = true;
        } else if (this.controlMode === 'wheel') {
          if (this.wheelTouchId === t.identifier) {
            activeWheelTouch = t;
          } else if (this.wheelTouchId === null && hitRect(wheelZone, x, y, 18)) {
            this.wheelTouchId = t.identifier;
            const wr = wheelZone.getBoundingClientRect();
            this.wheelCenterX = wr.left + wr.width * 0.5;
            activeWheelTouch = t;
          }
        }

        if (hitRect(btnNitro, x, y, 8)) nitro = true;
        if (hitRect(btnAccel, x, y, 8)) accel = true;
        if (hitRect(btnBrake, x, y, 8)) brake = true;
      }

      if (nitro && !this.touchInput.nitro) {
        triggerNitroTap();
      }

      if (this.controlMode === 'wheel') {
        if (activeWheelTouch) {
          const dx = activeWheelTouch.clientX - this.wheelCenterX;
          const norm = THREE.MathUtils.clamp(dx / 52, -1, 1);
          this.touchInput.wheelSteer = norm;
          if (wheelGraphic) {
            wheelGraphic.style.transform = `rotate(${(norm * 105).toFixed(1)}deg)`;
          }
        } else {
          this.wheelTouchId = null;
          this.touchInput.wheelSteer = 0;
          if (wheelGraphic) {
            wheelGraphic.style.transform = 'rotate(0deg)';
          }
        }
      }

      this.touchInput.left = left;
      this.touchInput.right = right;
      this.touchInput.accel = accel;
      this.touchInput.brake = brake;
      this.touchInput.nitro = nitro;

      btnLeft?.classList.toggle('pressed', left);
      btnRight?.classList.toggle('pressed', right);
      btnAccel?.classList.toggle('pressed', accel);
      btnBrake?.classList.toggle('pressed', brake);
    };

    const touchLayer = document.querySelector('.touch-controls-layer');
    ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach((ev) => {
      touchLayer.addEventListener(
        ev,
        (e) => {
          e.preventDefault();
          evaluateTouches(e.touches);
        },
        { passive: false }
      );
    });

    let mouseControlTarget = null;
    const bindMouseBtn = (el, key) => {
      el?.addEventListener('mousedown', (e) => {
        e.preventDefault();
        this.sound.init();
        mouseControlTarget = key;
        if (key === 'nitro') triggerNitroTap();
        this.touchInput[key] = true;
        el.classList.add('pressed');
      });
    };
    bindMouseBtn(btnLeft, 'left');
    bindMouseBtn(btnRight, 'right');
    bindMouseBtn(btnAccel, 'accel');
    bindMouseBtn(btnBrake, 'brake');
    bindMouseBtn(btnNitro, 'nitro');

    let mouseWheelDragging = false;
    wheelZone?.addEventListener('mousedown', (e) => {
      e.preventDefault();
      this.sound.init();
      mouseWheelDragging = true;
      const wr = wheelZone.getBoundingClientRect();
      this.wheelCenterX = wr.left + wr.width * 0.5;
      const norm = THREE.MathUtils.clamp((e.clientX - this.wheelCenterX) / 52, -1, 1);
      this.touchInput.wheelSteer = norm;
      wheelGraphic.style.transform = `rotate(${(norm * 105).toFixed(1)}deg)`;
    });

    window.addEventListener('mousemove', (e) => {
      if (!mouseWheelDragging) return;
      const norm = THREE.MathUtils.clamp((e.clientX - this.wheelCenterX) / 52, -1, 1);
      this.touchInput.wheelSteer = norm;
      wheelGraphic.style.transform = `rotate(${(norm * 105).toFixed(1)}deg)`;
    });

    window.addEventListener('mouseup', () => {
      if (mouseControlTarget) {
        this.touchInput[mouseControlTarget] = false;
        mouseControlTarget = null;
        [btnLeft, btnRight, btnAccel, btnBrake, btnNitro].forEach((b) =>
          b?.classList.remove('pressed')
        );
      }
      if (mouseWheelDragging) {
        mouseWheelDragging = false;
        this.touchInput.wheelSteer = 0;
        if (wheelGraphic) wheelGraphic.style.transform = 'rotate(0deg)';
      }
    });
  }

  returnToGarage() {
    this._clearRacers();
    this.sound.setRacingActive(false);
    this.showroomGroup.visible = true;
    this._spawnShowroomCar();

    this.mode = 'garage';
    document.getElementById('race-screen').classList.add('hidden');
    document.getElementById('garage-screen').classList.remove('hidden');
    this._syncViewport();
  }

  _clearRacers() {
    for (const r of this.racers) {
      this.scene.remove(r.mesh.root);
    }
    this.racers = [];
    this.playerRacer = null;
  }

  startRace() {
    this._clearRacers();
    this.showroomGroup.visible = false;

    document.getElementById('garage-screen').classList.add('hidden');
    document.getElementById('race-screen').classList.remove('hidden');
    document.getElementById('hud-lap-total').textContent = `/${this.totalLaps}`;
    this._syncViewport();

    const rivalIndices = [];
    for (let i = 0; i < VEHICLE_ROSTER.length; i++) {
      if (i !== this.selectedCarIdx) rivalIndices.push(i);
    }
    const gridOrder = [...rivalIndices, this.selectedCarIdx];

    gridOrder.forEach((carIdx, gridSlot) => {
      const isPlayer = carIdx === this.selectedCarIdx && gridSlot === gridOrder.length - 1;
      const spec = VEHICLE_ROSTER[carIdx];
      const mesh = buildVehicleMesh(spec, this.textures, {
        isPlayer,
        customColor: isPlayer ? this.customColors[carIdx] : null,
      });
      this.scene.add(mesh.root);

      const row = Math.floor(gridSlot / 2);
      const col = gridSlot % 2 === 0 ? -1 : 1;
      const startOffset = -10 - row * 9.5 - (col === 1 ? 3.5 : 0);
      const lateralOffset = col * 3.4;

      const racer = {
        id: spec.id,
        name: spec.name,
        spec,
        mesh,
        isPlayer,
        progress: startOffset,
        lateral: lateralOffset,
        headingOffset: 0,
        speed: 0,
        nitro: 55, // Starts at 55% (Ready!) so player sees how it charges to 100% or can boost right away!
        nitroActive: false,
        nitroBurstLatch: false,
        steerVisual: 0,
        slipAmount: 0,
        gear: 1,
        rpmNorm: 0.2,
        lap: 1,
        lapStartTime: 0,
        bestLap: Infinity,
        finished: false,
        finishTime: 0,
        aiLaneTarget: lateralOffset,
        aiLaneTimer: 1.5 + Math.random() * 2.5,
        aiSkill: 0.87 + (4 - Math.min(4, gridSlot)) * 0.023,
        worldPos: new THREE.Vector3(),
        forwardDir: new THREE.Vector3(0, 0, 1),
      };

      this._placeRacerOnTrack(racer, 0.016);
      this.racers.push(racer);
      if (isPlayer) this.playerRacer = racer;
    });

    this.sound.setProfile(this.playerRacer.spec.soundProfile);
    this.sound.setRacingActive(true);

    this.raceElapsed = 0;
    this.countdownTimer = 3.3;
    this.lastBeepSecond = 4;
    this.wasInTunnel = false;
    this.mode = 'countdown';

    this._updateRaceCamera(1.0);
  }

  _getPlayerControls() {
    let steer = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA'] || this.touchInput.left) steer -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD'] || this.touchInput.right) steer += 1;
    if (this.controlMode === 'wheel' && Math.abs(this.touchInput.wheelSteer) > 0.02) {
      steer = this.touchInput.wheelSteer;
    }

    const accel = Boolean(this.keys['ArrowUp'] || this.keys['KeyW'] || this.touchInput.accel);
    const brake = Boolean(this.keys['ArrowDown'] || this.keys['KeyS'] || this.touchInput.brake);
    const nitroKey = Boolean(
      this.keys['Space'] || this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.touchInput.nitro
    );

    return {
      steer: THREE.MathUtils.clamp(steer * this.steerSensitivity, -1.35, 1.35),
      accel,
      brake,
      nitroKey,
    };
  }

  _updateCountdown(dt) {
    this.countdownTimer -= dt;
    const banner = document.getElementById('race-center-banner');
    banner.classList.remove('hidden');

    const sec = Math.ceil(this.countdownTimer);
    if (sec >= 1 && sec <= 3) {
      banner.textContent = String(sec);
      banner.style.color = '#f8fafc';
      this.track.setGantrySignal(4 - sec + 1);
      if (sec !== this.lastBeepSecond) {
        this.lastBeepSecond = sec;
        this.sound.playBeep(480, 0.14);
      }
    }

    const ctrl = this._getPlayerControls();
    const rev = ctrl.accel ? 0.72 : 0.22;
    this.playerRacer.rpmNorm = THREE.MathUtils.lerp(this.playerRacer.rpmNorm, rev, dt * 8);
    this.sound.update({
      rpmNorm: this.playerRacer.rpmNorm,
      throttle: ctrl.accel ? 0.8 : 0.1,
      slip: 0,
      nitroActive: false,
      inTunnel: false,
    });

    if (this.countdownTimer <= 0) {
      this.mode = 'racing';
      this.track.setGantrySignal('green');
      this.sound.playBeep(880, 0.28);
      banner.textContent = 'GO!';
      banner.style.color = '#22c55e';
      setTimeout(() => {
        if (this.mode === 'racing') banner.classList.add('hidden');
      }, 750);
    }
  }

  _updateRacerPhysics(racer, dt) {
    const phys = racer.spec.physics;
    const trackDist = this.track.startDistance + racer.progress;
    const frame = this.track.getFrameAtDistance(trackDist);

    let steerInput = 0;
    let throttle = 0;
    let braking = false;

    if (racer.isPlayer && !racer.finished) {
      const ctrl = this._getPlayerControls();
      steerInput = ctrl.steer;
      throttle = ctrl.accel ? 1.0 : 0.0;
      braking = ctrl.brake;

      // Clear 1-Tap Auto-Burst Nitro Logic:
      // Once triggered at >= 35%, Nitro latches ON and automatically applies full 100% throttle until empty (or canceled by hard braking!)
      if ((ctrl.nitroKey || racer.nitroBurstLatch) && !racer.nitroActive && racer.nitro >= NITRO_MIN_READY) {
        racer.nitroActive = true;
        racer.nitroBurstLatch = true;
      }
      if (racer.nitroActive) {
        if (racer.nitro <= 0.5 || (braking && !ctrl.accel)) {
          racer.nitroActive = false;
          racer.nitroBurstLatch = false;
        } else {
          throttle = 1.0; // Auto full-throttle during Nitro boost so 1-thumb mobile play feels awesome!
        }
      } else {
        racer.nitroBurstLatch = false;
      }
    } else {
      const lookAheadFrame = this.track.getFrameAtDistance(trackDist + 36 + racer.speed * 0.45);
      const sharpAhead = Math.abs(lookAheadFrame.curvature);

      racer.aiLaneTimer -= dt;
      if (racer.aiLaneTimer <= 0) {
        racer.aiLaneTimer = 1.4 + Math.random() * 2.2;
        if (Math.abs(lookAheadFrame.curvature) > 0.012) {
          racer.aiLaneTarget = lookAheadFrame.curvature > 0 ? 3.8 : -3.8;
        } else {
          racer.aiLaneTarget = (Math.random() - 0.5) * 8.5;
        }
      }

      for (const other of this.racers) {
        if (other === racer) continue;
        const dProg = other.progress - racer.progress;
        if (dProg > 2 && dProg < 18 && Math.abs(other.lateral - racer.lateral) < 2.3) {
          racer.aiLaneTarget = other.lateral > 0 ? -4.4 : 4.4;
        }
      }

      let paceMult = racer.aiSkill;
      if (!racer.isPlayer && this.playerRacer) {
        const gap = racer.progress - this.playerRacer.progress;
        if (gap > 95) paceMult *= 0.91;
        else if (gap < -85) paceMult *= 1.06;
      }

      const cornerSpeedLimit = sharpAhead > 0.016 ? phys.maxSpeed * 0.72 : phys.maxSpeed * 0.94;
      const targetSpeed = Math.min(phys.maxSpeed * paceMult, cornerSpeedLimit);

      throttle = racer.speed < targetSpeed ? 0.94 : 0.15;
      braking = racer.speed > targetSpeed + 7;

      const latErr = racer.aiLaneTarget - racer.lateral;
      const desiredHeading = THREE.MathUtils.clamp(latErr * 0.11, -0.35, 0.35);
      steerInput = THREE.MathUtils.clamp((desiredHeading - racer.headingOffset) * 3.4, -1, 1);

      if (!racer.isPlayer && sharpAhead < 0.006 && racer.nitro > 72 && racer.speed > 45) {
        racer.nitroActive = true;
      } else if (!racer.isPlayer && (racer.nitro <= 10 || sharpAhead > 0.014)) {
        racer.nitroActive = false;
      }
    }

    if (racer.nitroActive) {
      racer.nitro = Math.max(0, racer.nitro - 25 * dt);
    } else {
      // Charges faster as you drive fast, drift, or slipstream!
      const speedCharge = 2.6 + (racer.speed / phys.maxSpeed) * 3.8;
      racer.nitro = Math.min(100, racer.nitro + speedCharge * dt);
    }

    let slipstreamBonus = 1.0;
    if (racer.speed > 38) {
      for (const other of this.racers) {
        if (other === racer) continue;
        const ahead = other.progress - racer.progress;
        if (ahead > 4.5 && ahead < 26 && Math.abs(other.lateral - racer.lateral) < 2.2) {
          slipstreamBonus = 1.08;
          racer.nitro = Math.min(100, racer.nitro + 12 * dt);
          break;
        }
      }
    }

    const maxSpd = phys.maxSpeed * (racer.nitroActive ? phys.nitroBoost : 1.0) * slipstreamBonus;
    const accelRate = phys.accelForce * (racer.nitroActive ? 1.58 : 1.0);

    if (throttle > 0) {
      const ratio = racer.speed / Math.max(1, maxSpd);
      const torqueCurve = Math.max(0.18, 1.0 - Math.pow(ratio, 2.1));
      racer.speed += accelRate * throttle * torqueCurve * dt;
    }

    if (braking) {
      racer.speed -= phys.brakeForce * dt;
    }

    const drag = 0.0032 * racer.speed * racer.speed + 2.4;
    racer.speed = Math.max(0, racer.speed - drag * dt);
    if (racer.speed > maxSpd) {
      racer.speed = THREE.MathUtils.lerp(racer.speed, maxSpd, dt * 3.5);
    }

    const speedFactor = THREE.MathUtils.clamp(racer.speed / 12, 0, 1);
    const highSpeedDamp = 1.0 / (1.0 + (racer.speed / phys.maxSpeed) * 0.72);
    const isDrifting = braking && Math.abs(steerInput) > 0.35 && racer.speed > 26;
    const turnMultiplier = isDrifting ? 1.28 * phys.driftEase : 1.0;

    const ds = racer.speed * Math.cos(racer.headingOffset) * dt;
    const trackTurnDelta = frame.curvature * (ds / (this.track.totalLength / this.track.sampleCount)) * 0.92;

    racer.headingOffset +=
      steerInput * phys.steerRate * speedFactor * highSpeedDamp * turnMultiplier * dt -
      trackTurnDelta;

    if (Math.abs(steerInput) < 0.08) {
      racer.headingOffset = THREE.MathUtils.lerp(racer.headingOffset, 0, Math.min(1, dt * phys.grip * 0.42));
    }
    racer.headingOffset = THREE.MathUtils.clamp(racer.headingOffset, -0.78, 0.78);

    const targetSlip = isDrifting
      ? Math.min(1.0, Math.abs(steerInput) * 0.85)
      : Math.max(0, Math.abs(racer.headingOffset) * (racer.speed / phys.maxSpeed) - 0.16);
    racer.slipAmount = THREE.MathUtils.lerp(racer.slipAmount, targetSlip, Math.min(1, dt * 9));

    if (racer.slipAmount > 0.28) {
      racer.nitro = Math.min(100, racer.nitro + racer.slipAmount * 20 * dt);
      racer.speed *= 1 - 0.08 * racer.slipAmount * dt;
    }

    const prevProgress = racer.progress;
    racer.progress += ds;
    racer.lateral += racer.speed * Math.sin(racer.headingOffset) * dt;

    const maxLat = this.track.halfWidth - 1.05;
    if (Math.abs(racer.lateral) > maxLat) {
      const side = Math.sign(racer.lateral);
      racer.lateral = side * maxLat;
      racer.headingOffset *= -0.35;
      racer.speed *= 0.91;

      if (racer.speed > 15) {
        const sparkPos = racer.worldPos
          .clone()
          .addScaledVector(frame.right, side * 0.95)
          .add(new THREE.Vector3(0, 0.45, 0));
        this._emitParticle(
          sparkPos,
          new THREE.Vector3((Math.random() - 0.5) * 5, 2 + Math.random() * 4, (Math.random() - 0.5) * 5),
          true
        );
      }
    }

    if (racer.slipAmount > 0.30 && racer.speed > 20 && Math.random() < 0.65) {
      for (const side of [-0.75, 0.75]) {
        const smokePos = racer.worldPos
          .clone()
          .addScaledVector(racer.forwardDir, -1.6)
          .addScaledVector(frame.right, side)
          .add(new THREE.Vector3(0, 0.22, 0));
        this._emitParticle(
          smokePos,
          new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.9 + Math.random() * 0.8, (Math.random() - 0.5) * 1.5),
          false
        );
      }
    }

    const displayKmh = racer.speed * 3.65;
    const gearThresholds = [0, 54, 102, 152, 204, 256, 305, 400];
    let newGear = 1;
    for (let g = 1; g <= 7; g++) {
      if (displayKmh >= gearThresholds[g - 1]) newGear = g;
    }
    if (racer.isPlayer && newGear > racer.gear && this.mode === 'racing') {
      this.sound.playShiftPop();
    }
    racer.gear = newGear;
    const gMin = gearThresholds[newGear - 1] * 0.72;
    const gMax = gearThresholds[newGear];
    racer.rpmNorm = THREE.MathUtils.clamp((displayKmh - gMin) / Math.max(1, gMax - gMin), 0.18, 0.99);

    const lapBefore = Math.floor(prevProgress / this.track.totalLength) + 1;
    const lapAfter = Math.floor(racer.progress / this.track.totalLength) + 1;
    if (lapAfter > lapBefore && prevProgress > 10) {
      const lapDuration = this.raceElapsed - racer.lapStartTime;
      if (lapBefore >= 1 && lapDuration > 8) {
        racer.bestLap = Math.min(racer.bestLap, lapDuration);
      }
      racer.lapStartTime = this.raceElapsed;
      racer.lap = lapAfter;

      if (racer.isPlayer && !racer.finished) {
        if (racer.lap === this.totalLaps) {
          this._showToast('FINAL LAP! ファイナルラップ！');
          this.sound.playBeep(760, 0.2);
        } else if (racer.lap > this.totalLaps) {
          this._onPlayerFinishRace();
        } else {
          this._showToast(`LAP ${racer.lap} / ${this.totalLaps}`);
          this.sound.playBeep(660, 0.14);
        }
      } else if (!racer.isPlayer && racer.lap > this.totalLaps && !racer.finished) {
        racer.finished = true;
        racer.finishTime = this.raceElapsed;
      }
    }

    racer.steerVisual = THREE.MathUtils.lerp(racer.steerVisual, steerInput, Math.min(1, dt * 12));

    this._placeRacerOnTrack(racer, dt, { braking, throttle });
  }

  _resolveCarCollisions() {
    for (let i = 0; i < this.racers.length; i++) {
      for (let j = i + 1; j < this.racers.length; j++) {
        const a = this.racers[i];
        const b = this.racers[j];
        const dz = a.progress - b.progress;
        const dx = a.lateral - b.lateral;
        if (Math.abs(dz) < 4.5 && Math.abs(dx) < 2.05) {
          const overlapX = 2.05 - Math.abs(dx);
          const signX = dx >= 0 ? 1 : -1;
          a.lateral += signX * overlapX * 0.52;
          b.lateral -= signX * overlapX * 0.52;

          if (Math.abs(dx) < 1.55) {
            const front = dz >= 0 ? a : b;
            const rear = dz >= 0 ? b : a;
            if (rear.speed > front.speed) {
              const avg = (front.speed + rear.speed) * 0.5;
              front.speed = avg + 1.8;
              rear.speed = Math.max(0, avg - 2.2);
              const sep = (4.5 - Math.abs(dz)) * 0.5;
              front.progress += sep;
              rear.progress -= sep;
            }
          }
        }
      }
    }
  }

  _placeRacerOnTrack(racer, dt, state = {}) {
    const trackDist = this.track.startDistance + racer.progress;
    const f = this.track.getFrameAtDistance(trackDist);

    racer.worldPos.copy(f.pos).addScaledVector(f.right, racer.lateral);
    racer.mesh.root.position.copy(racer.worldPos);

    const negRight = f.right.clone().negate();
    const basisMat = new THREE.Matrix4().makeBasis(negRight, f.normal, f.tangent);
    const baseQuat = new THREE.Quaternion().setFromRotationMatrix(basisMat);

    const yawQuat = new THREE.Quaternion().setFromAxisAngle(f.normal, -racer.headingOffset);
    racer.mesh.root.quaternion.copy(yawQuat).multiply(baseQuat);

    racer.forwardDir.set(0, 0, 1).applyQuaternion(racer.mesh.root.quaternion).normalize();

    const headlightsOn = f.inTunnel || this.timeOfDay === 'night';
    const roll = racer.steerVisual * 0.045 * Math.min(1, racer.speed / 35);
    const pitch = state.braking ? 0.032 : racer.nitroActive ? -0.028 : (state.throttle || 0) * -0.014;

    racer.mesh.updateVisuals({
      dt,
      speed: racer.speed,
      steerAngle: -racer.steerVisual,
      braking: Boolean(state.braking),
      nitroActive: racer.nitroActive,
      headlightsOn,
      pitch,
      roll,
    });

    if (racer.isPlayer && this.mode === 'racing') {
      if (f.inTunnel && !this.wasInTunnel) {
        this._showToast('MOUNTAIN TUNNEL // オートヘッドライト点灯');
      }
      this.wasInTunnel = f.inTunnel;

      this.sound.update({
        rpmNorm: racer.rpmNorm,
        throttle: state.throttle || 0,
        slip: racer.slipAmount,
        nitroActive: racer.nitroActive,
        inTunnel: f.inTunnel,
      });
    }
  }

  _onPlayerFinishRace() {
    const p = this.playerRacer;
    p.finished = true;
    p.finishTime = this.raceElapsed;
    this.mode = 'finished';

    const sorted = [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });

    const playerRank = sorted.findIndex((r) => r.isPlayer) + 1;
    const rankTitles = {
      1: '第1位 優勝！ VICTORY!',
      2: '第2位 準優勝！ PODIUM!',
      3: '第3位 表彰台獲得！',
    };
    document.getElementById('results-title').textContent =
      rankTitles[playerRank] || `第${playerRank}位 フィニッシュ`;
    document.getElementById('results-badge').textContent =
      playerRank === 1 ? 'CHAMPION // 1ST PLACE' : `RACE FINISH // P${playerRank}`;

    const bestStr = Number.isFinite(p.bestLap) ? this._formatTime(p.bestLap) : '--:--.--';
    document.getElementById('results-summary').textContent =
      `TOTAL ${this._formatTime(p.finishTime)}  //  BEST LAP ${bestStr}`;

    const table = document.getElementById('results-table');
    table.innerHTML = '';
    sorted.forEach((r, idx) => {
      const row = document.createElement('div');
      row.className = `result-row ${r.isPlayer ? 'is-player' : ''}`;
      let timeText = '';
      if (r.finished) {
        timeText = this._formatTime(r.finishTime);
      } else {
        const remMeters = Math.max(5, this.totalLaps * this.track.totalLength - r.progress);
        const estTime = this.raceElapsed + remMeters / Math.max(42, r.speed);
        timeText = `+${(estTime - sorted[0].finishTime).toFixed(2)}s`;
      }
      row.innerHTML = `
        <span class="result-pos">${idx + 1}位</span>
        <span class="result-car">${r.name} ${r.isPlayer ? '(YOU)' : ''}</span>
        <span class="result-time">${timeText}</span>
      `;
      table.appendChild(row);
    });

    this.sound.playBeep(980, 0.35);
    setTimeout(() => {
      this.sound.setRacingActive(false);
      document.getElementById('results-modal').classList.remove('hidden');
    }, 650);
  }

  _updateGarageCamera(dt) {
    if (!this.garageDragging) {
      this.garageAngle += dt * 0.28;
    }
    const isShortLandscape = window.innerHeight < 500 && window.innerWidth > window.innerHeight;
    const radius = isShortLandscape ? 5.6 : window.innerWidth < 600 ? 6.8 : 5.9;
    const camX = this.showroomOrigin.x + Math.sin(this.garageAngle) * radius;
    const camZ = this.showroomOrigin.z + Math.cos(this.garageAngle) * radius;
    const camY = this.showroomOrigin.y + (isShortLandscape ? 1.55 : 1.85);

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(
      this.showroomOrigin.x,
      this.showroomOrigin.y + (isShortLandscape ? 0.62 : 0.72),
      this.showroomOrigin.z
    );
    this.camera.fov = isShortLandscape ? 44 : 48;
    this.camera.updateProjectionMatrix();

    this.sunLight.position.copy(this.showroomOrigin).addScaledVector(this.sunDirection, 95);
    this.sunLight.target.position.copy(this.showroomOrigin);
  }

  _updateRaceCamera(lerpFactor) {
    if (!this.playerRacer) return;
    const p = this.playerRacer;
    const trackDist = this.track.startDistance + p.progress;
    const f = this.track.getFrameAtDistance(trackDist);

    const speedNorm = THREE.MathUtils.clamp(p.speed / p.spec.physics.maxSpeed, 0, 1.25);
    const baseFov = this.cameraMode === 2 ? 65 : this.cameraMode === 1 ? 61 : 57;
    const targetFov = baseFov + speedNorm * 11 + (p.nitroActive ? 7.0 : 0);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, lerpFactor);
    this.camera.updateProjectionMatrix();

    if (this.cameraMode === 2) {
      // Bonnet / Hood Cam
      const aheadFrame = this.track.getFrameAtDistance(trackDist + 22);
      const hoodPos = p.worldPos
        .clone()
        .addScaledVector(f.normal, 1.18)
        .addScaledVector(p.forwardDir, 0.45);
      const lookPos = aheadFrame.pos
        .clone()
        .addScaledVector(aheadFrame.right, p.lateral * 0.7)
        .addScaledVector(aheadFrame.normal, 0.95);
      this.camera.position.copy(hoodPos);
      this.camera.lookAt(lookPos);
    } else {
      // Chase Cam: Follows road elevation at camera's own track position behind car so crests/hills NEVER dip under the road!
      const backDist = this.cameraMode === 1 ? 7.8 : 6.0;
      const upHeight = this.cameraMode === 1 ? 2.75 : 2.15;

      const camBackDir = new THREE.Vector3()
        .lerpVectors(f.tangent, p.forwardDir, 0.58)
        .normalize();

      const desiredPos = p.worldPos
        .clone()
        .addScaledVector(camBackDir, -backDist)
        .addScaledVector(f.normal, upHeight);

      // Guarantee camera stays above road surface behind the car on steep hill crests!
      const behindFrame = this.track.getFrameAtDistance(trackDist - backDist);
      const minRoadClearY = behindFrame.pos.y + 1.55;
      if (desiredPos.y < minRoadClearY) desiredPos.y = minRoadClearY;

      this.camera.position.lerp(desiredPos, lerpFactor);

      // Look slightly ahead along the road surface so downhill crests ALWAYS keep the road clearly in view!
      const aheadFrame = this.track.getFrameAtDistance(trackDist + 14);
      const carLook = p.worldPos.clone().addScaledVector(p.forwardDir, 8.0).addScaledVector(f.normal, 0.85);
      const roadLook = aheadFrame.pos.clone().addScaledVector(aheadFrame.right, p.lateral * 0.6).addScaledVector(aheadFrame.normal, 0.75);
      const lookTarget = carLook.lerp(roadLook, 0.45);
      this.camera.lookAt(lookTarget);
    }

    this.sunLight.position.copy(p.worldPos).addScaledVector(this.sunDirection, 110);
    this.sunLight.target.position.copy(p.worldPos);
  }

  _updateHUD() {
    if (!this.playerRacer) return;
    const p = this.playerRacer;

    let rank = 1;
    for (const r of this.racers) {
      if (r !== p && r.progress > p.progress) rank++;
    }
    document.getElementById('hud-pos').textContent = String(rank);
    document.getElementById('hud-lap').textContent = String(Math.min(p.lap, this.totalLaps));
    document.getElementById('hud-time').textContent = this._formatTime(this.raceElapsed);

    if (Number.isFinite(p.bestLap)) {
      document.getElementById('hud-best').textContent = `BEST ${this._formatTime(p.bestLap)}`;
    } else {
      document.getElementById('hud-best').textContent = 'BEST --:--.--';
    }

    const kmh = Math.round(p.speed * 3.65);
    document.getElementById('hud-speed').textContent = String(kmh);
    document.getElementById('hud-gear').textContent = kmh < 2 ? 'N' : String(p.gear);

    const leds = document.querySelectorAll('#rpm-led-strip span');
    const litCount = Math.round(p.rpmNorm * leds.length);
    leds.forEach((led, idx) => {
      led.className = '';
      if (idx < litCount) {
        if (idx < 5) led.classList.add('on-green');
        else if (idx < 8) led.classList.add('on-amber');
        else led.classList.add('on-red');
      }
    });

    // Update Center Nitro Gauge + Explicit 3-State Nitro Touch Button!
    const nitroPct = Math.round(p.nitro);
    const centerFill = document.getElementById('hud-nitro-fill');
    centerFill.style.width = `${nitroPct}%`;
    centerFill.classList.toggle('charging-low', !p.nitroActive && nitroPct < NITRO_MIN_READY);
    document.getElementById('hud-nitro-pct').textContent = `${nitroPct}%`;

    const nitroBtn = document.getElementById('btn-touch-nitro');
    const nitroBtnFill = document.getElementById('nitro-btn-fill');
    const nitroBtnTitle = document.getElementById('nitro-btn-title');
    const nitroBtnState = document.getElementById('nitro-btn-state');
    if (nitroBtn && nitroBtnFill && nitroBtnTitle && nitroBtnState) {
      nitroBtnFill.style.width = `${nitroPct}%`;
      nitroBtn.classList.remove('state-charging', 'state-ready', 'state-active');
      if (p.nitroActive) {
        nitroBtn.classList.add('state-active');
        nitroBtnTitle.textContent = '🔥 BOOST中!';
        nitroBtnState.textContent = `噴射 ${nitroPct}%`;
      } else if (nitroPct >= NITRO_MIN_READY) {
        nitroBtn.classList.add('state-ready');
        nitroBtnTitle.textContent = '⚡ NITRO';
        nitroBtnState.textContent = nitroPct >= 99 ? 'MAX! タップで噴射' : '噴射OK! TAP';
      } else {
        nitroBtn.classList.add('state-charging');
        nitroBtnTitle.textContent = 'NITRO';
        nitroBtnState.textContent = `充填中 ${nitroPct}%`;
      }
    }

    const trackDist = this.track.startDistance + p.progress;
    const f = this.track.getFrameAtDistance(trackDist);
    let sectorName = 'SEASIDE STRAIGHT';
    if (f.u >= 0.22 && f.u < 0.37) sectorName = 'SEA CABLE BRIDGE';
    else if (f.u >= 0.37 && f.u < 0.495) sectorName = 'COASTAL CLIFF CLIMB';
    else if (f.inTunnel) sectorName = 'MOUNTAIN TUNNEL';
    else if (f.u > 0.665 && f.u < 0.90) sectorName = 'ALPINE WINDING PASS';
    document.getElementById('hud-sector-name').textContent = sectorName;

    this._drawMinimap();
  }

  _prepareMinimap() {
    this.minimapCanvas = document.getElementById('minimap-canvas');
    this.minimapCtx = this.minimapCanvas.getContext('2d');
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const s of this.track.samples) {
      if (s.pos.x < minX) minX = s.pos.x;
      if (s.pos.x > maxX) maxX = s.pos.x;
      if (s.pos.z < minZ) minZ = s.pos.z;
      if (s.pos.z > maxZ) maxZ = s.pos.z;
    }
    this.mapBounds = { minX, maxX, minZ, maxZ };
  }

  _mapTo2D(x, z) {
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const pad = 11;
    const { minX, maxX, minZ, maxZ } = this.mapBounds;
    const scale = Math.min((w - pad * 2) / (maxX - minX), (h - pad * 2) / (maxZ - minZ));
    const cx = w * 0.5 + (x - (minX + maxX) * 0.5) * scale;
    const cy = h * 0.5 + (z - (minZ + maxZ) * 0.5) * scale;
    return [cx, cy];
  }

  _drawMinimap() {
    const ctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.lineWidth = 4.0;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.30)';
    ctx.beginPath();
    this.track.samples.forEach((s, idx) => {
      if (idx % 4 !== 0) return;
      const [mx, my] = this._mapTo2D(s.pos.x, s.pos.z);
      if (idx === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    let started = false;
    this.track.samples.forEach((s, idx) => {
      if (!this.track.isInTunnel(s.u) || idx % 3 !== 0) return;
      const [mx, my] = this._mapTo2D(s.pos.x, s.pos.z);
      if (!started) {
        ctx.moveTo(mx, my);
        started = true;
      } else {
        ctx.lineTo(mx, my);
      }
    });
    ctx.stroke();

    for (const r of this.racers) {
      if (r.isPlayer) continue;
      const [rx, ry] = this._mapTo2D(r.worldPos.x, r.worldPos.z);
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.playerRacer) {
      const [px, py] = this._mapTo2D(this.playerRacer.worldPos.x, this.playerRacer.worldPos.z);
      ctx.fillStyle = '#e63946';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  _showToast(msg) {
    const el = document.getElementById('race-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    this.toastTimer = 2.4;
  }

  _formatTime(sec) {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    const s = Math.floor(rem);
    const cs = Math.floor((rem - s) * 100);
    return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  }

  _animate() {
    requestAnimationFrame(this._animate);
    const rawDelta = this.clock.getDelta();
    const dt = Math.min(0.05, rawDelta);
    const countdownDt = Math.min(0.35, rawDelta);

    this.track.update(dt, this.sunDirection);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        document.getElementById('race-toast')?.classList.add('hidden');
      }
    }

    if (this.mode === 'garage') {
      this.track.updateTunnelLights(0);
      this._updateGarageCamera(dt);
      if (this.showroomVehicle) {
        this.showroomVehicle.updateVisuals({
          dt,
          speed: 0,
          steerAngle: 0.24,
          braking: false,
          nitroActive: false,
          headlightsOn: this.timeOfDay === 'night',
          pitch: 0,
          roll: 0,
        });
      }
    } else if (this.mode === 'countdown') {
      this._updateCountdown(countdownDt);
      this._updateRaceCamera(Math.min(1, dt * 8));
      this._updateHUD();
    } else if (this.mode === 'racing' || this.mode === 'finished') {
      if (this.mode === 'racing') {
        this.raceElapsed += dt;
      }
      for (const r of this.racers) {
        this._updateRacerPhysics(r, dt);
      }
      this._resolveCarCollisions();
      if (this.playerRacer) {
        this.track.updateTunnelLights(this.track.startDistance + this.playerRacer.progress + 12);
      }
      this._updateParticles(dt);
      this._updateRaceCamera(Math.min(1, dt * 11));
      this._updateHUD();
    }

    if (this.graphicsUltra) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new ApexCoastalRacingGame();
});
