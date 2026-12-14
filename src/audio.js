/**
 * Procedural Web Audio API Automotive Sound Engine
 * Synthesizes realistic multi-harmonic engine notes (I6 Turbo, V12, Flat-6, LMP Hybrid, Supercharged V8, Hyper EV),
 * tire screech on drift, nitro jet boost, gear shift blow-off, tunnel reverb boost, and race countdown tones.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.started = false;
    this.profile = 'i6_turbo';

    this.masterGain = null;
    this.engineGain = null;
    this.osc1 = null;
    this.osc2 = null;
    this.subOsc = null;
    this.engineFilter = null;
    this.tunnelEchoGain = null;
    this.tunnelDelay = null;

    this.screechGain = null;
    this.screechFilter = null;
    this.nitroGain = null;
  }

  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.enabled ? 0.36 : 0.0;
    this.masterGain.connect(this.ctx.destination);

    // Engine harmonic chain
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 520;
    this.engineFilter.Q.value = 2.8;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    // Subtle waveshaper saturation for realistic exhaust growl
    const shaper = this.ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 256 - 1;
      curve[i] = Math.tanh(x * 2.4);
    }
    shaper.curve = curve;

    this.osc1 = this.ctx.createOscillator();
    this.osc2 = this.ctx.createOscillator();
    this.subOsc = this.ctx.createOscillator();

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    const gSub = this.ctx.createGain();
    g1.gain.value = 0.50;
    g2.gain.value = 0.35;
    gSub.gain.value = 0.40;

    this.osc1.connect(g1);
    this.osc2.connect(g2);
    this.subOsc.connect(gSub);

    g1.connect(shaper);
    g2.connect(shaper);
    gSub.connect(shaper);

    shaper.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    // Tunnel acoustic reflection delay loop
    this.tunnelDelay = this.ctx.createDelay(0.25);
    this.tunnelDelay.delayTime.value = 0.068;
    const feedback = this.ctx.createGain();
    feedback.gain.value = 0.36;
    this.tunnelEchoGain = this.ctx.createGain();
    this.tunnelEchoGain.gain.value = 0.0;

    this.engineGain.connect(this.tunnelDelay);
    this.tunnelDelay.connect(feedback);
    feedback.connect(this.tunnelDelay);
    this.tunnelDelay.connect(this.tunnelEchoGain);
    this.tunnelEchoGain.connect(this.masterGain);

    this.osc1.start();
    this.osc2.start();
    this.subOsc.start();

    // White noise buffer for tire screech & nitro jet roar
    const bufferSize = this.ctx.sampleRate * 2;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    // Tire screech chain
    const screechSrc = this.ctx.createBufferSource();
    screechSrc.buffer = noiseBuffer;
    screechSrc.loop = true;
    this.screechFilter = this.ctx.createBiquadFilter();
    this.screechFilter.type = 'bandpass';
    this.screechFilter.frequency.value = 1350;
    this.screechFilter.Q.value = 7.5;
    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.value = 0.0;

    screechSrc.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.masterGain);
    screechSrc.start();

    // Nitro turbine roar chain
    const nitroSrc = this.ctx.createBufferSource();
    nitroSrc.buffer = noiseBuffer;
    nitroSrc.loop = true;
    const nitroFilter = this.ctx.createBiquadFilter();
    nitroFilter.type = 'bandpass';
    nitroFilter.frequency.value = 420;
    nitroFilter.Q.value = 1.4;
    this.nitroGain = this.ctx.createGain();
    this.nitroGain.gain.value = 0.0;

    nitroSrc.connect(nitroFilter);
    nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.masterGain);
    nitroSrc.start();

    this.started = true;
    this.setProfile(this.profile);
  }

  setProfile(profile) {
    this.profile = profile;
    if (!this.started) return;
    if (profile === 'ev_hyper') {
      this.osc1.type = 'sine';
      this.osc2.type = 'triangle';
      this.subOsc.type = 'sine';
    } else if (profile === 'v8_muscle') {
      this.osc1.type = 'sawtooth';
      this.osc2.type = 'square';
      this.subOsc.type = 'sawtooth';
    } else if (profile === 'v12_scream') {
      this.osc1.type = 'sawtooth';
      this.osc2.type = 'sawtooth';
      this.subOsc.type = 'triangle';
    } else {
      this.osc1.type = 'sawtooth';
      this.osc2.type = 'triangle';
      this.subOsc.type = 'sine';
    }
  }

  toggleMute() {
    this.enabled = !this.enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.enabled ? 0.36 : 0.0, this.ctx.currentTime, 0.05);
    }
    return this.enabled;
  }

  setRacingActive(active) {
    if (!this.started || !this.ctx) return;
    const target = active ? 0.28 : 0.0;
    this.engineGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    if (!active) {
      this.screechGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      this.nitroGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  update({ rpmNorm = 0.2, throttle = 0, slip = 0, nitroActive = false, inTunnel = false }) {
    if (!this.started || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;

    let baseHz = 52;
    let mult2 = 1.5;
    let cutoffBase = 360;
    let cutoffSpan = 1600;

    switch (this.profile) {
      case 'v12_scream':
        baseHz = 68 + rpmNorm * 215;
        mult2 = 2.02;
        cutoffBase = 480;
        cutoffSpan = 2400;
        break;
      case 'flat6':
        baseHz = 56 + rpmNorm * 165;
        mult2 = 1.498;
        cutoffBase = 420;
        cutoffSpan = 1850;
        break;
      case 'lmp_hybrid':
        baseHz = 64 + rpmNorm * 195;
        mult2 = 2.5;
        cutoffBase = 520;
        cutoffSpan = 2200;
        break;
      case 'v8_muscle':
        baseHz = 38 + rpmNorm * 118;
        mult2 = 1.25;
        cutoffBase = 280;
        cutoffSpan = 1350;
        break;
      case 'ev_hyper':
        baseHz = 145 + rpmNorm * 540;
        mult2 = 2.0;
        cutoffBase = 600;
        cutoffSpan = 2600;
        break;
      default: // i6_turbo
        baseHz = 52 + rpmNorm * 160;
        mult2 = 1.5;
        cutoffBase = 380;
        cutoffSpan = 1750;
        break;
    }

    this.osc1.frequency.setTargetAtTime(baseHz, now, 0.03);
    this.osc2.frequency.setTargetAtTime(baseHz * mult2, now, 0.03);
    this.subOsc.frequency.setTargetAtTime(baseHz * 0.5, now, 0.03);

    const cutoff = cutoffBase + rpmNorm * cutoffSpan + throttle * 420 + (nitroActive ? 550 : 0);
    this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.04);

    const engVol = 0.16 + throttle * 0.13 + rpmNorm * 0.07;
    this.engineGain.gain.setTargetAtTime(engVol, now, 0.05);

    // Tunnel echo amplification
    this.tunnelEchoGain.gain.setTargetAtTime(inTunnel ? 0.34 : 0.0, now, 0.12);

    // Tire slip screech
    const screechVol = slip > 0.26 ? Math.min(0.22, (slip - 0.26) * 0.35) : 0.0;
    this.screechGain.gain.setTargetAtTime(screechVol, now, 0.04);
    this.screechFilter.frequency.setTargetAtTime(1150 + slip * 480, now, 0.05);

    // Nitro roar
    this.nitroGain.gain.setTargetAtTime(nitroActive ? 0.24 : 0.0, now, 0.05);
  }

  playBeep(freq = 520, duration = 0.14) {
    if (!this.started || !this.ctx || !this.enabled) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.22, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  playShiftPop() {
    if (!this.started || !this.ctx || !this.enabled || this.profile === 'ev_hyper') return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, this.ctx.currentTime + 0.07);
    g.gain.setValueAtTime(0.12, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.075);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.08);
  }
}
