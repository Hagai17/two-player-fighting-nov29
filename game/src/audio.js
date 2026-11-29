// Synthesised sound effects, made with the Web Audio API only — no audio
// files, so the game loads nothing over the network. Every sound is a short
// burst of an oscillator or filtered noise, shaped by an envelope.
export function createSoundBank() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') void context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.32;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freqFrom, freqTo, duration, type, volume) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function noise(duration, filterFreq, volume) {
    if (!ensure() || muted) return;
    const t0 = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * duration));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(t0);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    hit(light) {
      if (light) tone(190, 70, 0.09, 'square', 0.5);
      else tone(150, 45, 0.16, 'square', 0.7);
      noise(0.08, 2400, 0.35);
    },
    block() {
      tone(900, 620, 0.07, 'triangle', 0.4);
      noise(0.05, 5200, 0.22);
    },
    whiff() {
      noise(0.12, 1400, 0.16);
    },
    jump() {
      tone(280, 520, 0.12, 'sine', 0.22);
    },
    dash() {
      noise(0.14, 900, 0.2);
    },
    special() {
      tone(220, 880, 0.28, 'sawtooth', 0.4);
      noise(0.25, 3600, 0.3);
    },
    knockdown() {
      tone(120, 40, 0.3, 'sine', 0.6);
      noise(0.2, 700, 0.4);
    },
    bell() {
      tone(1180, 1170, 0.5, 'sine', 0.35);
      tone(1760, 1750, 0.4, 'sine', 0.18);
    },
    ko() {
      tone(90, 30, 0.7, 'sawtooth', 0.7);
      noise(0.6, 500, 0.5);
    },
    select() {
      tone(660, 880, 0.08, 'triangle', 0.3);
    },
  };
}
