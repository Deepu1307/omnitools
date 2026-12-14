/**
 * Shared client-side Web Audio API utilities for encoding WAV,
 * merging/crossfading buffers, applying EQ/volume/speed/reverse/silence-trim,
 * and synthesizing focus noise or binaural tones.
 */

export function encodeWav16(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = Array.from({ length: numChannels }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export function trimSilenceFromBuffer(buffer: AudioBuffer, threshold = 0.01): AudioBuffer {
  const sr = buffer.sampleRate;
  const chCount = buffer.numberOfChannels;
  const len = buffer.length;
  if (len === 0) return buffer;

  let first = 0;
  let last = len - 1;

  outerStart: for (let i = 0; i < len; i++) {
    for (let c = 0; c < chCount; c++) {
      if (Math.abs(buffer.getChannelData(c)[i]) > threshold) {
        first = i;
        break outerStart;
      }
    }
  }
  outerEnd: for (let i = len - 1; i >= first; i--) {
    for (let c = 0; c < chCount; c++) {
      if (Math.abs(buffer.getChannelData(c)[i]) > threshold) {
        last = i;
        break outerEnd;
      }
    }
  }

  const keepLen = Math.max(1, last - first + 1);
  const out = new AudioBuffer({ numberOfChannels: chCount, length: keepLen, sampleRate: sr });
  for (let c = 0; c < chCount; c++) {
    out.copyToChannel(buffer.getChannelData(c).subarray(first, last + 1), c);
  }
  return out;
}

export function reverseAudioBuffer(buffer: AudioBuffer): AudioBuffer {
  const out = new AudioBuffer({
    numberOfChannels: buffer.numberOfChannels,
    length: buffer.length,
    sampleRate: buffer.sampleRate,
  });
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const src = buffer.getChannelData(c);
    const dst = out.getChannelData(c);
    for (let i = 0; i < src.length; i++) {
      dst[i] = src[src.length - 1 - i];
    }
  }
  return out;
}

export function mergeWithCrossfade(
  buffers: AudioBuffer[],
  crossfadeSec: number,
  targetSampleRate = 44100
): AudioBuffer {
  if (buffers.length === 0) {
    return new AudioBuffer({ numberOfChannels: 1, length: 1, sampleRate: targetSampleRate });
  }
  const channels = Math.max(...buffers.map((b) => b.numberOfChannels), 1);
  const sr = buffers[0].sampleRate || targetSampleRate;
  const fadeSamples = Math.max(0, Math.round(crossfadeSec * sr));

  let totalFrames = 0;
  buffers.forEach((b, idx) => {
    totalFrames += b.length;
    if (idx > 0) {
      const overlap = Math.min(fadeSamples, Math.floor(b.length / 2), Math.floor(buffers[idx - 1].length / 2));
      totalFrames -= overlap;
    }
  });
  totalFrames = Math.max(1, totalFrames);

  const out = new AudioBuffer({ numberOfChannels: channels, length: totalFrames, sampleRate: sr });
  let cursor = 0;

  buffers.forEach((b, idx) => {
    const overlap =
      idx > 0
        ? Math.min(fadeSamples, Math.floor(b.length / 2), Math.floor(buffers[idx - 1].length / 2))
        : 0;
    const startOffset = Math.max(0, cursor - overlap);

    for (let c = 0; c < channels; c++) {
      const src = b.getChannelData(Math.min(c, b.numberOfChannels - 1));
      const dst = out.getChannelData(c);

      for (let i = 0; i < b.length; i++) {
        const pos = startOffset + i;
        if (pos >= totalFrames) break;
        let sample = src[i];
        if (idx > 0 && i < overlap && overlap > 0) {
          const t = i / overlap;
          // Fade out tail of previous track while fading in head of current
          dst[pos] = dst[pos] * (1 - t) + sample * t;
        } else {
          dst[pos] = sample;
        }
      }
    }
    cursor = startOffset + b.length;
  });

  return out;
}

export async function applyAudioEffectsOffline(
  source: AudioBuffer,
  opts: {
    volumePct: number;
    bassDb: number;
    midDb: number;
    trebleDb: number;
    speed: number;
    normalizePeak: boolean;
  }
): Promise<AudioBuffer> {
  const rate = Math.max(0.5, Math.min(2.0, opts.speed));
  const outLength = Math.max(1, Math.round(source.length / rate));
  const offline = new OfflineAudioContext(source.numberOfChannels, outLength, source.sampleRate);

  const srcNode = offline.createBufferSource();
  srcNode.buffer = source;
  srcNode.playbackRate.value = rate;

  const bass = offline.createBiquadFilter();
  bass.type = 'lowshelf';
  bass.frequency.value = 180;
  bass.gain.value = opts.bassDb;

  const mid = offline.createBiquadFilter();
  mid.type = 'peaking';
  mid.frequency.value = 1200;
  mid.Q.value = 1;
  mid.gain.value = opts.midDb;

  const treble = offline.createBiquadFilter();
  treble.type = 'highshelf';
  treble.frequency.value = 4500;
  treble.gain.value = opts.trebleDb;

  const gain = offline.createGain();
  gain.gain.value = Math.max(0.05, opts.volumePct / 100);

  srcNode.connect(bass);
  bass.connect(mid);
  mid.connect(treble);
  treble.connect(gain);
  gain.connect(offline.destination);
  srcNode.start(0);

  const rendered = await offline.startRendering();

  if (opts.normalizePeak) {
    let peak = 0;
    for (let c = 0; c < rendered.numberOfChannels; c++) {
      const ch = rendered.getChannelData(c);
      for (let i = 0; i < ch.length; i++) {
        const a = Math.abs(ch[i]);
        if (a > peak) peak = a;
      }
    }
    if (peak > 0.001) {
      const mult = 0.94 / peak;
      for (let c = 0; c < rendered.numberOfChannels; c++) {
        const ch = rendered.getChannelData(c);
        for (let i = 0; i < ch.length; i++) {
          ch[i] = Math.max(-1, Math.min(1, ch[i] * mult));
        }
      }
    }
  }

  return rendered;
}

export function createDemoMelodyBuffer(freqHz = 440, durationSec = 2.5): AudioBuffer {
  const sr = 44100;
  const len = Math.round(sr * durationSec);
  const buf = new AudioBuffer({ numberOfChannels: 2, length: len, sampleRate: sr });
  const notes = [freqHz, freqHz * 1.25, freqHz * 1.5, freqHz * 1.25];
  for (let c = 0; c < 2; c++) {
    const ch = buf.getChannelData(c);
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const noteIdx = Math.min(notes.length - 1, Math.floor((t / durationSec) * notes.length));
      const f = notes[noteIdx];
      const env = Math.min(1, t * 12) * Math.min(1, (durationSec - t) * 8);
      ch[i] = 0.35 * env * Math.sin(2 * Math.PI * f * t);
    }
  }
  return buf;
}
