import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RATE = 44_100;
const RING_SECONDS = 0.8;
const FADE_SECONDS = 0.15;
const RING_TIME = 0.3;
const PEAK = 10 ** (-3 / 20);
const DECAY = 0.999;

type Chord = readonly number[];

interface Sound {
  name: string;
  step: number;
  notes: readonly Chord[];
}

const SOUNDS: readonly Sound[] = [
  { name: 'recurring_due', step: 0.4, notes: [[124], [124, 185]] },
  { name: 'drafts_waiting', step: 0.3, notes: [[175, 233], [175]] },
  { name: 'budget_near', step: 0.33, notes: [[326.6], [493.9]] },
  { name: 'budget_over', step: 0.33, notes: [[326.6], [493.9], [523.3]] },
  { name: 'daily_digest', step: 0.35, notes: [[185], [233], [185, 233]] },
];

const seeded = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 1_073_741_824 - 1;
  };
};

const pluck = (frequency: number, length: number): Float64Array => {
  const out = new Float64Array(length);
  const period = RATE / frequency;
  const size = Math.floor(period);
  const fraction = period - size;
  const noise = seeded(Math.round(frequency * 100));
  const ring = Float64Array.from({ length: size + 1 }, noise);
  let previous = 0;

  for (let i = 0; i < length; i += 1) {
    const at = i % ring.length;
    const next = (at + 1) % ring.length;
    const sample =
      (ring[at] ?? 0) * (1 - fraction) + (ring[next] ?? 0) * fraction;
    out[i] = sample * Math.exp(-i / RATE / RING_TIME);
    ring[at] = DECAY * 0.5 * (sample + previous);
    previous = sample;
  }

  return out;
};

const strike = (chord: Chord, length: number): Float64Array => {
  const out = new Float64Array(length);
  for (const frequency of chord) {
    const string = pluck(frequency, length);
    string.forEach((value, i) => {
      out[i] = (out[i] ?? 0) + value / chord.length;
    });
  }
  return out;
};

const fade = (samples: Float64Array): Float64Array => {
  const fadeLength = Math.floor(FADE_SECONDS * RATE);
  const start = samples.length - fadeLength;
  return samples.map((value, i) =>
    i < start ? value : value * ((samples.length - i) / fadeLength),
  );
};

const render = (sound: Sound): Float64Array => {
  const step = Math.floor(sound.step * RATE);
  const length =
    step * (sound.notes.length - 1) + Math.floor(RING_SECONDS * RATE);
  const out = new Float64Array(length);

  sound.notes.forEach((chord, index) => {
    const start = index * step;
    strike(chord, length - start).forEach((value, i) => {
      out[start + i] = (out[start + i] ?? 0) + value;
    });
  });

  return fade(out);
};

const normalise = (samples: Float64Array): Float64Array => {
  const loudest = samples.reduce(
    (top, value) => Math.max(top, Math.abs(value)),
    0,
  );
  return loudest === 0
    ? samples
    : samples.map((value) => (value / loudest) * PEAK);
};

const wav = (samples: Float64Array): Buffer => {
  const dataSize = samples.length * 2;
  const file = Buffer.alloc(44 + dataSize);

  file.write('RIFF', 0, 'ascii');
  file.writeUInt32LE(36 + dataSize, 4);
  file.write('WAVE', 8, 'ascii');
  file.write('fmt ', 12, 'ascii');
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(RATE, 24);
  file.writeUInt32LE(RATE * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write('data', 36, 'ascii');
  file.writeUInt32LE(dataSize, 40);

  samples.forEach((value, i) => {
    file.writeInt16LE(Math.round(value * 32_767), 44 + i * 2);
  });

  return file;
};

const folder = join(import.meta.dir, '..', 'sounds');
mkdirSync(folder, { recursive: true });

for (const sound of SOUNDS) {
  const samples = normalise(render(sound));
  writeFileSync(join(folder, `${sound.name}.wav`), wav(samples));
  console.log(`${sound.name}.wav ${(samples.length / RATE).toFixed(2)} s`);
}
