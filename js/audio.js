export class MumbaiAudio {
  constructor() {
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.started = false;
    this.muted = false;
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx || !this.engineGain) return;
    if (muted) {
      this.ctx.suspend().catch(() => {});
    } else {
      this.ctx.resume().catch(() => {});
    }
  }

  suspend() {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume() {
    if (!this.muted && this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  init() {
    if (this.started) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();

    // Subtle bicycle chain & tire rolling hum
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'triangle';
    this.engineOsc.frequency.value = 65;

    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 140;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.015;

    this.engineOsc.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);
    this.engineOsc.start();

    this.started = true;
    this._startWarmFolkTrack();
  }

  _startWarmFolkTrack() {
    if (!this.ctx) return;
    const sr = this.ctx.sampleRate;
    const beatSec = 60 / 92; // Relaxed, chill 92 BPM
    const totalBeats = 32;   // 8 bars of 4/4 (~20.8s seamless loop)
    const len = Math.floor(sr * beatSec * totalBeats);
    const buf = this.ctx.createBuffer(2, len, sr);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);

    // 1. Warm Tanpura / Harmonium Drone (C3 = 130.81Hz, G3 = 196.0Hz)
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const drone =
        Math.sin(2 * Math.PI * 130.81 * t) * 0.05 +
        Math.sin(2 * Math.PI * 131.2 * t) * 0.03 +
        Math.sin(2 * Math.PI * 196.0 * t) * 0.035 +
        Math.sin(2 * Math.PI * 261.63 * t) * 0.015;
      const swell = 0.85 + 0.15 * Math.sin(2 * Math.PI * (t / (beatSec * 8)));
      L[i] += drone * swell;
      R[i] += drone * swell;
    }

    // 2. Karplus-Strong Plucked Santoor / Sitar helper
    const addPluck = (startSec, freq, amp, pan = 0) => {
      const startIdx = Math.floor(startSec * sr);
      const period = Math.max(2, Math.round(sr / freq));
      const ring = new Float32Array(period);
      for (let k = 0; k < period; k++) ring[k] = Math.random() * 2 - 1;
      const durSamples = Math.floor(sr * 0.9);
      let ptr = 0;
      const gL = amp * (1 - Math.max(0, pan) * 0.5);
      const gR = amp * (1 - Math.max(0, -pan) * 0.5);
      for (let j = 0; j < durSamples; j++) {
        const idx = (startIdx + j) % len;
        const nextPtr = (ptr + 1) % period;
        const sample = 0.994 * 0.5 * (ring[ptr] + ring[nextPtr]);
        ring[ptr] = sample;
        ptr = nextPtr;
        const fade = j < 60 ? j / 60 : 1 - j / durSamples;
        L[idx] += sample * fade * gL;
        R[idx] += sample * fade * gR;
      }
    };

    // Joyful, classic Indian Bollywood / Mumbai Folk (Raag Khamaj: Sa Re Ga Ma Pa Dha komal-Ni Sa')
    // Bright C D E F G A Bb C — cheerful Indian folk without Chinese pentatonic or Middle-Eastern Hijaz!
    const scale = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 466.16, 523.25];
    const melody = [
      // Bar 1-2: bouncy Bollywood street melody
      0, 2, 3, 4,  4, 3, 2, -1,  1, 2, 3, 2,  0, -1, -1, -1,
      // Bar 3-4: joyful climb with komal-Ni (6)
      2, 3, 4, 5,  6, 5, 4, -1,  3, 4, 3, 2,  1, -1, -1, -1,
      // Bar 5-6: playful high turnaround
      4, 5, 6, 7,  6, 5, 4, 5,   3, 4, 2, 3,  1, -1, -1, -1,
      // Bar 7-8: happy folk cadence back to Sa
      2, 3, 4, 2,  3, 2, 1, 0,   1, 2, 0, -1, 0, -1, -1, -1,
    ];
    for (let s = 0; s < melody.length; s++) {
      const note = melody[s];
      if (note >= 0) {
        const t = s * (beatSec * 0.5);
        addPluck(t, scale[note], 0.18, s % 2 === 0 ? -0.25 : 0.25);
      }
    }

    // 3. Soft, Warm Dholak / Tabla Groove
    const addDrum = (startSec, fStart, fEnd, dur, amp) => {
      const startIdx = Math.floor(startSec * sr);
      const count = Math.floor(sr * dur);
      let phase = 0;
      for (let j = 0; j < count; j++) {
        const p = j / count;
        const f = fStart * Math.pow(fEnd / fStart, p);
        phase += (2 * Math.PI * f) / sr;
        const env = (1 - p) * (1 - p);
        const val = Math.sin(phase) * env * amp;
        const idx = (startIdx + j) % len;
        L[idx] += val;
        R[idx] += val;
      }
    };

    for (let b = 0; b < totalBeats; b++) {
      const t = b * beatSec;
      if (b % 4 === 0) addDrum(t, 130, 58, 0.24, 0.22);             // Dha (warm bass)
      if (b % 4 === 1) addDrum(t + beatSec * 0.5, 340, 210, 0.08, 0.09); // Na
      if (b % 4 === 2) addDrum(t, 115, 55, 0.2, 0.16);              // Ge
      if (b % 4 === 3) addDrum(t, 420, 260, 0.07, 0.08);            // Tin
      if (b % 2 === 1) addDrum(t + beatSec * 0.5, 360, 220, 0.06, 0.06);
    }

    // 4. Subtle warm stereo delay/reverb pass
    const delaySamples = Math.floor(sr * 0.22);
    for (let i = delaySamples; i < len; i++) {
      L[i] += R[i - delaySamples] * 0.22;
      R[i] += L[i - delaySamples] * 0.22;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const musicGain = this.ctx.createGain();
    musicGain.gain.value = 0.14;
    src.connect(musicGain);
    musicGain.connect(this.ctx.destination);
    src.start();
    this.musicSource = src;
  }

  updateEngine(speedRatio) {
    if (!this.started || !this.ctx) return;
    const mag = Math.min(1, Math.abs(speedRatio));
    const freq = 48 + mag * 95;
    const filterFreq = 140 + mag * 320;
    const vol = mag > 0.04 ? 0.006 + mag * 0.014 : 0.0001;
    this.engineOsc.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.06);
    this.engineFilter.frequency.setTargetAtTime(filterFreq, this.ctx.currentTime, 0.06);
    this.engineGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.08);
  }

  playHorn() {
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;
    // Classic Indian Cycle Rickshaw "Tring-Tring!" bicycle bell
    [0, 0.11, 0.22].forEach((offset) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1950, now + offset);
      osc.frequency.exponentialRampToValueAtTime(1650, now + offset + 0.16);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.14, now + offset + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.19);
    });
  }

  playPotholeThud(waterFilled = false) {
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);

    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);

    if (waterFilled) {
      this._noiseBurst(0.18, 900, 0.12);
    }
  }

  playHit() {
    if (!this.started || !this.ctx) return;
    this._noiseBurst(0.12, 650, 0.22);
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.12);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playCash() {
    if (!this.started || !this.ctx) return;
    const now = this.ctx.currentTime;
    [880, 1174.66].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.14, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.26);
    });
  }

  playThunder() {
    if (!this.started || !this.ctx || this.muted) return;
    this._noiseBurst(1.1, 160, 0.28);
  }

  _noiseBurst(duration, cutoff, volume) {
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;

    const gain = this.ctx.createGain();
    gain.gain.value = volume;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
  }
}
