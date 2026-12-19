// Real-time Web Audio API DSP Engine for NatyaSound Studio

export const SYNTH_PRESETS = [
  { id: 'tension_drone', label: 'Tension / Suspense Drone', category: 'BGM', defaultFreq: 65.41 },
  { id: 'dramatic_hit', label: 'Dramatic Low Impact Hit', category: 'SFX', defaultFreq: 55 },
  { id: 'rain_ambience', label: 'Monsoon / Heavy Rain Ambience', category: 'Ambience', defaultFreq: 900 },
  { id: 'wind_chime', label: 'Night Wind & Eerie Breeze', category: 'Ambience', defaultFreq: 520 },
  { id: 'crowd_murmur', label: 'Crowd / Hallway Murmur', category: 'Ambience', defaultFreq: 380 },
  { id: 'heartbeat_pulse', label: 'Heartbeat Pulse', category: 'SFX', defaultFreq: 60 },
  { id: 'door_creak', label: 'Creaking Door / Metallic Latch', category: 'SFX', defaultFreq: 260 },
];

class WebAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.analyser = null;
    this.reverbNode = null;
    this.reverbGain = null;
    this.activeCues = new Map();
    this.pendingTimers = new Map();
    this.decodedBuffers = new Map();
    this.listeners = new Set();
    this.pflListeners = new Set();
    this.deviceListeners = new Set();
    this.masterVolume = 0.85;

    // Output routing state (Main PA = theater speakers, PFL = wired/Bluetooth headphones)
    this.mainDeviceId = 'default';
    this.pflDeviceId = '';

    // Dedicated PFL / Headphone preview engine
    this.pflCtx = null;
    this.pflMasterGain = null;
    this.pflReverbNode = null;
    this.pflReverbGain = null;
    this.pflVoice = null;
    this.pflCueId = null;
    this.pflVolume = 0.9;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.masterVolume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(this.ctx, 2.4, 3.0);

      this.reverbGain = this.ctx.createGain();
      this.reverbGain.gain.value = 0.35;

      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.masterGain);

      if (this.mainDeviceId && this.mainDeviceId !== 'default') {
        this.setMainDevice(this.mainDeviceId).catch(() => {});
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  ensurePflContext() {
    if (!this.pflCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.pflCtx = new AudioCtx();

      this.pflMasterGain = this.pflCtx.createGain();
      this.pflMasterGain.gain.value = this.pflVolume;
      this.pflMasterGain.connect(this.pflCtx.destination);

      this.pflReverbNode = this.pflCtx.createConvolver();
      this.pflReverbNode.buffer = this.createImpulseResponse(this.pflCtx, 2.0, 2.8);

      this.pflReverbGain = this.pflCtx.createGain();
      this.pflReverbGain.gain.value = 0.35;

      this.pflReverbNode.connect(this.pflReverbGain);
      this.pflReverbGain.connect(this.pflMasterGain);
    }

    if (this.pflCtx.state === 'suspended') {
      this.pflCtx.resume();
    }
    return this.pflCtx;
  }

  createImpulseResponse(targetCtx = this.ctx, duration = 2.0, decay = 2.5) {
    const ctx = targetCtx || this.ensureContext();
    const rate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(rate * duration));
    const impulse = ctx.createBuffer(2, length, rate);

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return impulse;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  subscribePfl(fn) {
    this.pflListeners.add(fn);
    return () => this.pflListeners.delete(fn);
  }

  subscribeDevices(fn) {
    this.deviceListeners.add(fn);
    return () => this.deviceListeners.delete(fn);
  }

  emit() {
    const activeIds = Array.from(this.activeCues.keys());
    this.listeners.forEach((fn) => fn(activeIds));
  }

  emitPfl() {
    this.pflListeners.forEach((fn) => fn(this.pflCueId));
  }

  emitDevices(devices) {
    this.deviceListeners.forEach((fn) => fn(devices));
  }

  async getOutputDevices() {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) return [];
      const devices = await navigator.mediaDevices.enumerateDevices();
      const outputs = devices.filter((d) => d.kind === 'audiooutput');
      this.emitDevices(outputs);
      return outputs;
    } catch {
      return [];
    }
  }

  async applySinkId(ctx, deviceId) {
    if (!ctx || typeof ctx.setSinkId !== 'function') {
      return { ok: false, reason: 'setSinkId unsupported' };
    }
    const targetId = deviceId || 'default';
    try {
      await ctx.setSinkId(targetId);
      return { ok: true };
    } catch (err) {
      return { ok: false, reason: err?.message || 'Failed to switch output device' };
    }
  }

  async setMainDevice(deviceId) {
    this.mainDeviceId = deviceId || 'default';
    if (!this.ctx) return { ok: true };
    return this.applySinkId(this.ctx, this.mainDeviceId);
  }

  async setPflDevice(deviceId) {
    this.pflDeviceId = deviceId || '';
    if (!this.pflDeviceId) {
      this.stopPflCue(0.05);
      return { ok: true };
    }
    const ctx = this.ensurePflContext();
    const res = await this.applySinkId(ctx, this.pflDeviceId);
    if (!res.ok) {
      this.stopPflCue(0.05);
    }
    return res;
  }

  setPflVolume(val) {
    this.pflVolume = Math.max(0, Math.min(1.5, Number(val)));
    if (this.pflMasterGain && this.pflCtx) {
      this.pflMasterGain.gain.setTargetAtTime(this.pflVolume, this.pflCtx.currentTime, 0.03);
    }
  }

  setMasterVolume(val) {
    this.masterVolume = Math.max(0, Math.min(1, Number(val)));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.03);
    }
  }

  getMasterLevel() {
    if (!this.analyser || this.activeCues.size === 0) return 0;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      const norm = (data[i] - 128) / 128;
      sum += norm * norm;
    }
    return Math.min(1, Math.sqrt(sum / data.length) * 2.6);
  }

  async decodeAudioBlob(cacheKey, arrayBuffer, targetCtx = null) {
    const ctx = targetCtx || this.ensureContext();
    const copy = arrayBuffer.slice(0);
    const audioBuffer = await ctx.decodeAudioData(copy);
    if (!targetCtx || targetCtx === this.ctx) {
      this.decodedBuffers.set(cacheKey, audioBuffer);
    }
    return audioBuffer;
  }

  buildSynthBufferForContext(targetCtx, presetId, durationSec = 5, playbackRate = 1) {
    const ctx = targetCtx;
    const sampleRate = ctx.sampleRate;
    const effDuration = Math.max(0.8, Math.min(20, durationSec / Math.max(0.5, playbackRate)));
    const length = Math.floor(sampleRate * effDuration);
    const buffer = ctx.createBuffer(2, length, sampleRate);

    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    let b0 = 0, b1 = 0, b2 = 0;

    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      const pink = (b0 + b1 + b2 + white * 0.1848) * 0.08;

      let sL = 0;
      let sR = 0;

      switch (presetId) {
        case 'dramatic_hit': {
          const pitch = 110 * Math.exp(-t * 4.5) + 38;
          const env = Math.exp(-t * 3.2);
          const wave = Math.sin(2 * Math.PI * pitch * t) * 0.8 + pink * 1.8;
          sL = sR = wave * env;
          break;
        }
        case 'rain_ambience': {
          const mod = 0.82 + 0.18 * Math.sin(2 * Math.PI * 0.35 * t);
          sL = (pink * 1.4 + white * 0.12) * mod;
          sR = (pink * 1.35 + white * 0.14) * mod * 0.96;
          break;
        }
        case 'wind_chime': {
          const gust = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 0.22 * t));
          const tone = Math.sin(2 * Math.PI * (440 + 90 * Math.sin(0.5 * t)) * t) * 0.07;
          sL = (pink * gust + tone) * 0.9;
          sR = (pink * gust * 0.85 - tone) * 0.9;
          break;
        }
        case 'crowd_murmur': {
          const swell = 0.55 + 0.45 * Math.sin(2 * Math.PI * 0.45 * t + 0.7);
          const hum = Math.sin(2 * Math.PI * 135 * t) * 0.08;
          sL = pink * swell * 1.1 + hum;
          sR = pink * swell * 1.05 - hum * 0.7;
          break;
        }
        case 'heartbeat_pulse': {
          const cycle = t % 0.85;
          const lub = Math.exp(-Math.pow((cycle - 0.1) / 0.045, 2));
          const dub = Math.exp(-Math.pow((cycle - 0.26) / 0.04, 2)) * 0.75;
          sL = sR = Math.sin(2 * Math.PI * 58 * t) * (lub + dub) * 1.3;
          break;
        }
        case 'door_creak': {
          const sweep = 210 + 140 * Math.sin(2 * Math.PI * 0.65 * t);
          const saw = 2 * ((t * sweep) % 1) - 1;
          const env = Math.sin(Math.min(Math.PI, (t / effDuration) * Math.PI));
          sL = saw * 0.22 * env + pink * 0.25;
          sR = saw * 0.18 * env - pink * 0.2;
          break;
        }
        case 'tension_drone':
        default: {
          const f1 = 65.41;
          const f2 = 98.0;
          const slowLfo = 0.65 + 0.35 * Math.sin(2 * Math.PI * 0.18 * t);
          const pad =
            Math.sin(2 * Math.PI * f1 * t) * 0.32 +
            Math.sin(2 * Math.PI * (f1 * 1.004) * t) * 0.22 +
            Math.sin(2 * Math.PI * f2 * t) * 0.16;
          sL = pad * slowLfo + pink * 0.25;
          sR = pad * (1.3 - slowLfo * 0.4) + pink * 0.22;
          break;
        }
      }

      left[i] = Math.max(-1, Math.min(1, sL));
      right[i] = Math.max(-1, Math.min(1, sR));
    }

    return buffer;
  }

  buildSynthBuffer(presetId, durationSec = 5, playbackRate = 1) {
    const ctx = this.ensureContext();
    return this.buildSynthBufferForContext(ctx, presetId, durationSec, playbackRate);
  }

  clearPendingTimer(cueId) {
    const timer = this.pendingTimers.get(cueId);
    if (timer) {
      clearTimeout(timer);
      this.pendingTimers.delete(cueId);
    }
  }

  async resolveBufferForContext(cue, audioBlobOrBuffer, targetCtx, fadeIn) {
    const sound = cue.sound || {};
    const rate = Math.max(0.5, Math.min(1.5, Number(sound.playbackRate ?? 1.0)));
    const loop = Boolean(sound.loop);

    if (audioBlobOrBuffer) {
      const cacheKey = `${cue.id}_${audioBlobOrBuffer.byteLength || audioBlobOrBuffer.size || 'custom'}`;
      if (targetCtx === this.ctx && this.decodedBuffers.has(cacheKey)) {
        return this.decodedBuffers.get(cacheKey);
      }
      const arrBuf =
        audioBlobOrBuffer instanceof ArrayBuffer
          ? audioBlobOrBuffer
          : await audioBlobOrBuffer.arrayBuffer();
      return this.decodeAudioBlob(cacheKey, arrBuf, targetCtx);
    }

    const presetId = sound.synthPreset || 'tension_drone';
    const dur = loop ? 6 : Math.max(3.5, fadeIn + 2.5);
    return this.buildSynthBufferForContext(targetCtx, presetId, dur, rate);
  }

  async playCue(cue, audioBlobOrBuffer = null, options = {}) {
    const { skipPreDelay = false } = options;
    this.stopCue(cue.id, 0.05);
    const ctx = this.ensureContext();

    const sound = cue.sound || {};
    const preDelay = skipPreDelay ? 0 : Math.max(0, Number(sound.preDelay ?? 0));

    if (preDelay > 0) {
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          this.pendingTimers.delete(cue.id);
          resolve();
        }, preDelay * 1000);
        this.pendingTimers.set(cue.id, timer);
      });
    }

    const now = ctx.currentTime;
    const volume = Math.max(0, Math.min(1.5, Number(sound.volume ?? 0.8)));
    const fadeIn = Math.max(0.01, Number(sound.fadeIn ?? 1.5));
    const bassDb = Number(sound.bass ?? 0);
    const midDb = Number(sound.mid ?? 0);
    const trebleDb = Number(sound.treble ?? 0);
    const panVal = Math.max(-1, Math.min(1, Number(sound.pan ?? 0)));
    const reverbMix = Math.max(0, Math.min(1, Number(sound.reverb ?? 0.25)));
    const rate = Math.max(0.5, Math.min(1.5, Number(sound.playbackRate ?? 1.0)));
    const loop = Boolean(sound.loop);

    const buffer = await this.resolveBufferForContext(cue, audioBlobOrBuffer, ctx, fadeIn);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.setValueAtTime(rate, now);
    source.loop = loop;

    const bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowshelf';
    bassFilter.frequency.setValueAtTime(200, now);
    bassFilter.gain.setValueAtTime(bassDb, now);

    const midFilter = ctx.createBiquadFilter();
    midFilter.type = 'peaking';
    midFilter.frequency.setValueAtTime(1000, now);
    midFilter.Q.setValueAtTime(1.1, now);
    midFilter.gain.setValueAtTime(midDb, now);

    const trebleFilter = ctx.createBiquadFilter();
    trebleFilter.type = 'highshelf';
    trebleFilter.frequency.setValueAtTime(3500, now);
    trebleFilter.gain.setValueAtTime(trebleDb, now);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(panVal, now);

    const cueGain = ctx.createGain();
    cueGain.gain.setValueAtTime(0.0001, now);
    cueGain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + fadeIn);

    const dryGain = ctx.createGain();
    dryGain.gain.setValueAtTime(1 - reverbMix * 0.5, now);

    const sendGain = ctx.createGain();
    sendGain.gain.setValueAtTime(reverbMix, now);

    source.connect(bassFilter);
    bassFilter.connect(midFilter);
    midFilter.connect(trebleFilter);
    trebleFilter.connect(panner);
    panner.connect(cueGain);

    cueGain.connect(dryGain);
    dryGain.connect(this.masterGain);

    cueGain.connect(sendGain);
    sendGain.connect(this.reverbNode);

    const voice = {
      cueId: cue.id,
      source,
      cueGain,
      bassFilter,
      midFilter,
      trebleFilter,
      panner,
      sendGain,
      baseVolume: volume,
      ducked: false,
      stopTimer: null,
    };

    source.onended = () => {
      if (this.activeCues.get(cue.id) === voice) {
        if (voice.stopTimer) clearTimeout(voice.stopTimer);
        this.activeCues.delete(cue.id);
        this.emit();
      }
    };

    if (!loop) {
      const actualDuration = (buffer.duration / rate) * 1000;
      voice.stopTimer = setTimeout(() => {
        this.stopCue(cue.id, Math.min(1.5, Number(sound.fadeOut ?? 1.0)));
      }, Math.max(400, actualDuration));
    }

    this.activeCues.set(cue.id, voice);
    source.start(now);
    this.emit();
  }

  // Headphone / PFL preview: completely independent of live theater PA cues
  async playPflCue(cue, audioBlobOrBuffer = null) {
    if (!this.pflDeviceId) {
      return { ok: false, error: 'Select a headphone output device first.' };
    }

    this.stopPflCue(0.03);
    const ctx = this.ensurePflContext();
    const sinkResult = await this.applySinkId(ctx, this.pflDeviceId);
    if (!sinkResult.ok) {
      return { ok: false, error: sinkResult.reason };
    }

    const sound = cue.sound || {};
    const now = ctx.currentTime;
    const volume = Math.max(0.05, Math.min(1.5, Number(sound.volume ?? 0.8)));
    const fadeIn = Math.min(0.4, Math.max(0.01, Number(sound.fadeIn ?? 0.15)));
    const bassDb = Number(sound.bass ?? 0);
    const midDb = Number(sound.mid ?? 0);
    const trebleDb = Number(sound.treble ?? 0);
    const panVal = Math.max(-1, Math.min(1, Number(sound.pan ?? 0)));
    const reverbMix = Math.max(0, Math.min(1, Number(sound.reverb ?? 0.25)));
    const rate = Math.max(0.5, Math.min(1.5, Number(sound.playbackRate ?? 1.0)));
    const loop = Boolean(sound.loop);

    const buffer = await this.resolveBufferForContext(cue, audioBlobOrBuffer, ctx, fadeIn);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.setValueAtTime(rate, now);
    source.loop = loop;

    const bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowshelf';
    bassFilter.frequency.setValueAtTime(200, now);
    bassFilter.gain.setValueAtTime(bassDb, now);

    const midFilter = ctx.createBiquadFilter();
    midFilter.type = 'peaking';
    midFilter.frequency.setValueAtTime(1000, now);
    midFilter.Q.setValueAtTime(1.1, now);
    midFilter.gain.setValueAtTime(midDb, now);

    const trebleFilter = ctx.createBiquadFilter();
    trebleFilter.type = 'highshelf';
    trebleFilter.frequency.setValueAtTime(3500, now);
    trebleFilter.gain.setValueAtTime(trebleDb, now);

    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(panVal, now);

    const cueGain = ctx.createGain();
    cueGain.gain.setValueAtTime(0.0001, now);
    cueGain.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), now + fadeIn);

    const dryGain = ctx.createGain();
    dryGain.gain.setValueAtTime(1 - reverbMix * 0.5, now);

    const sendGain = ctx.createGain();
    sendGain.gain.setValueAtTime(reverbMix, now);

    source.connect(bassFilter);
    bassFilter.connect(midFilter);
    midFilter.connect(trebleFilter);
    trebleFilter.connect(panner);
    panner.connect(cueGain);

    cueGain.connect(dryGain);
    dryGain.connect(this.pflMasterGain);

    cueGain.connect(sendGain);
    sendGain.connect(this.pflReverbNode);

    const voice = {
      cueId: cue.id,
      source,
      cueGain,
      stopTimer: null,
    };

    source.onended = () => {
      if (this.pflVoice === voice) {
        if (voice.stopTimer) clearTimeout(voice.stopTimer);
        this.pflVoice = null;
        this.pflCueId = null;
        this.emitPfl();
      }
    };

    if (!loop) {
      const actualDuration = (buffer.duration / rate) * 1000;
      voice.stopTimer = setTimeout(() => {
        this.stopPflCue(0.2);
      }, Math.max(400, actualDuration));
    }

    this.pflVoice = voice;
    this.pflCueId = cue.id;
    source.start(now);
    this.emitPfl();
    return { ok: true, playing: true };
  }

  stopPflCue(fadeSec = 0.08) {
    const voice = this.pflVoice;
    this.pflVoice = null;
    this.pflCueId = null;
    if (!voice) {
      this.emitPfl();
      return;
    }

    if (voice.stopTimer) {
      clearTimeout(voice.stopTimer);
      voice.stopTimer = null;
    }

    try {
      if (this.pflCtx && voice.cueGain) {
        const now = this.pflCtx.currentTime;
        voice.cueGain.gain.cancelScheduledValues(now);
        voice.cueGain.gain.setValueAtTime(Math.max(0.0001, voice.cueGain.gain.value), now);
        voice.cueGain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.02, fadeSec));
      }
      setTimeout(() => {
        try {
          voice.source.stop();
          voice.source.disconnect();
        } catch {
          // already stopped
        }
      }, Math.max(30, fadeSec * 1000 + 25));
    } catch {
      // ignore cleanup error
    }

    this.emitPfl();
  }

  async togglePflCue(cue, audioBlobOrBuffer = null) {
    if (this.pflCueId === cue.id) {
      this.stopPflCue(0.1);
      return { ok: true, playing: false };
    }
    return this.playPflCue(cue, audioBlobOrBuffer);
  }

  async crossfadeToCue(cue, audioBlobOrBuffer = null, fadeOutSec = 1.5) {
    this.fadeOutAll(fadeOutSec);
    const preDelay = Math.max(0, Number(cue.sound?.preDelay ?? 0));
    if (preDelay > 0) {
      await new Promise((resolve) => setTimeout(resolve, preDelay * 1000));
    }
    return this.playCue(cue, audioBlobOrBuffer, { skipPreDelay: true });
  }

  updateLiveParams(cueId, sound) {
    const voice = this.activeCues.get(cueId);
    if (!voice || !this.ctx) return;
    const now = this.ctx.currentTime;

    const baseVol = Math.max(0, Math.min(1.5, Number(sound.volume ?? 0.8)));
    voice.baseVolume = baseVol;
    const targetVol = voice.ducked ? baseVol * 0.25 : baseVol;

    voice.cueGain.gain.setTargetAtTime(Math.max(0.0001, targetVol), now, 0.05);
    voice.bassFilter.gain.setTargetAtTime(Number(sound.bass ?? 0), now, 0.05);
    voice.midFilter.gain.setTargetAtTime(Number(sound.mid ?? 0), now, 0.05);
    voice.trebleFilter.gain.setTargetAtTime(Number(sound.treble ?? 0), now, 0.05);
    voice.panner.pan.setTargetAtTime(Math.max(-1, Math.min(1, Number(sound.pan ?? 0))), now, 0.05);
    voice.sendGain.gain.setTargetAtTime(Math.max(0, Math.min(1, Number(sound.reverb ?? 0.25))), now, 0.05);
    if (voice.source.playbackRate) {
      voice.source.playbackRate.setTargetAtTime(
        Math.max(0.5, Math.min(1.5, Number(sound.playbackRate ?? 1.0))),
        now,
        0.05
      );
    }
  }

  setDuck(cueId, ducked) {
    const voice = this.activeCues.get(cueId);
    if (!voice || !this.ctx) return;
    voice.ducked = Boolean(ducked);
    const target = voice.ducked ? voice.baseVolume * 0.25 : voice.baseVolume;
    voice.cueGain.gain.setTargetAtTime(Math.max(0.0001, target), this.ctx.currentTime, 0.08);
  }

  fadeOutCue(cueId, fadeOutSec = 1.5) {
    this.clearPendingTimer(cueId);
    const voice = this.activeCues.get(cueId);
    if (!voice || !this.ctx) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.08, Number(fadeOutSec || 1.5));

    voice.cueGain.gain.cancelScheduledValues(now);
    voice.cueGain.gain.setValueAtTime(Math.max(0.0002, voice.cueGain.gain.value), now);
    voice.cueGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    if (voice.stopTimer) clearTimeout(voice.stopTimer);
    voice.stopTimer = setTimeout(() => {
      this.stopCue(cueId, 0.02);
    }, dur * 1000 + 60);
  }

  stopCue(cueId, fadeSec = 0.05) {
    this.clearPendingTimer(cueId);
    const voice = this.activeCues.get(cueId);
    if (!voice) return;
    if (voice.stopTimer) {
      clearTimeout(voice.stopTimer);
      voice.stopTimer = null;
    }
    try {
      if (this.ctx && voice.cueGain) {
        const now = this.ctx.currentTime;
        voice.cueGain.gain.cancelScheduledValues(now);
        voice.cueGain.gain.setValueAtTime(Math.max(0.0001, voice.cueGain.gain.value), now);
        voice.cueGain.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.02, fadeSec));
      }
      setTimeout(() => {
        try {
          voice.source.stop();
          voice.source.disconnect();
        } catch {
          // already stopped
        }
      }, Math.max(30, fadeSec * 1000 + 25));
    } catch {
      // ignore cleanup error
    }
    this.activeCues.delete(cueId);
    this.emit();
  }

  fadeOutAll(fadeOutSec = 1.5) {
    Array.from(this.pendingTimers.keys()).forEach((id) => this.clearPendingTimer(id));
    Array.from(this.activeCues.keys()).forEach((id) => this.fadeOutCue(id, fadeOutSec));
  }

  stopAll() {
    Array.from(this.pendingTimers.keys()).forEach((id) => this.clearPendingTimer(id));
    Array.from(this.activeCues.keys()).forEach((id) => this.stopCue(id, 0.02));
    this.stopPflCue(0.02);
  }

  isPlaying(cueId) {
    return this.activeCues.has(cueId);
  }

  isPflPlaying(cueId) {
    return this.pflCueId === cueId;
  }

  getPflCueId() {
    return this.pflCueId;
  }
}

export const audioEngine = new WebAudioEngine();