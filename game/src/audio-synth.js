// audio-synth.js — every sound is synthesised live: iron, brass, sea, dawn.
// No audio files, no network. The context wakes on the first interaction.

let audioContext = null;
let seaGain = null;

export function wakeAudio() {
  if (audioContext) {
    if (audioContext.state === "suspended") audioContext.resume();
    return;
  }
  const Constructor = window.AudioContext || window.webkitAudioContext;
  if (!Constructor) return;
  audioContext = new Constructor();
  startSeaWash();
}

function tone({ frequency, endFrequency, type = "sine", seconds = 0.18, gain = 0.12, delay = 0 }) {
  if (!audioContext) return;
  const start = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency) oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + seconds);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(envelope).connect(audioContext.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.05);
}

function noiseBurst({ seconds = 0.12, gain = 0.1, delay = 0, lowpass = 900 }) {
  if (!audioContext) return;
  const start = audioContext.currentTime + delay;
  const frames = Math.floor(audioContext.sampleRate * seconds);
  const buffer = audioContext.createBuffer(1, frames, audioContext.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) channel[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = lowpass;
  const envelope = audioContext.createGain();
  envelope.gain.setValueAtTime(gain, start);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(envelope).connect(audioContext.destination);
  source.start(start);
}

// A slow filtered-noise wash so the room always sounds like the sea is near.
function startSeaWash() {
  const seconds = 4;
  const buffer = audioContext.createBuffer(1, audioContext.sampleRate * seconds, audioContext.sampleRate);
  const channel = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < channel.length; i += 1) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    channel[i] = last * 3.2;
  }
  const source = audioContext.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 420;
  seaGain = audioContext.createGain();
  seaGain.gain.value = 0.05;
  const swell = audioContext.createOscillator();
  swell.frequency.value = 0.09;
  const swellDepth = audioContext.createGain();
  swellDepth.gain.value = 0.022;
  swell.connect(swellDepth).connect(seaGain.gain);
  source.connect(filter).connect(seaGain).connect(audioContext.destination);
  source.start();
  swell.start();
}

export function playCue(cue) {
  if (!audioContext || !cue) return;
  if (cue === "click") {
    tone({ frequency: 1180, type: "triangle", seconds: 0.06, gain: 0.05 });
  } else if (cue === "dial") {
    noiseBurst({ seconds: 0.05, gain: 0.08, lowpass: 2400 });
    tone({ frequency: 640, endFrequency: 880, type: "square", seconds: 0.07, gain: 0.035 });
  } else if (cue === "clunk") {
    tone({ frequency: 130, endFrequency: 62, type: "sine", seconds: 0.24, gain: 0.22 });
    noiseBurst({ seconds: 0.1, gain: 0.1, lowpass: 500 });
  } else if (cue === "buzz") {
    tone({ frequency: 150, type: "sawtooth", seconds: 0.32, gain: 0.07 });
    tone({ frequency: 158, type: "sawtooth", seconds: 0.32, gain: 0.05 });
  } else if (cue === "chime") {
    [784, 988, 1319].forEach((frequency, i) =>
      tone({ frequency, type: "sine", seconds: 0.34, gain: 0.09, delay: i * 0.09 }));
  } else if (cue === "fanfare") {
    [523, 659, 784, 1047].forEach((frequency, i) =>
      tone({ frequency, type: "triangle", seconds: 0.55, gain: 0.11, delay: i * 0.14 }));
    noiseBurst({ seconds: 0.7, gain: 0.04, lowpass: 1600, delay: 0.2 });
  } else if (cue === "flood") {
    noiseBurst({ seconds: 1.4, gain: 0.2, lowpass: 700 });
    tone({ frequency: 220, endFrequency: 55, type: "sine", seconds: 1.2, gain: 0.14 });
  }
}
