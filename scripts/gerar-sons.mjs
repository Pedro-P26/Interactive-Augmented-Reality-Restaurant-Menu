import { mkdir, writeFile } from 'node:fs/promises';

const RATE = 22050;
// Each note: [frequency in Hz, start in s, duration in s].
const sounds = {
  marcador: [[659, 0, .16], [988, .1, .3]],
  troca: [[523, 0, .12], [440, .06, .16]],
  fotografia: [[1400, 0, .04], [900, .07, .06]],
};
await mkdir('assets/sons', { recursive: true });
for (const [name, notes] of Object.entries(sounds)) {
  const length = Math.ceil(Math.max(...notes.map(([, start, duration]) => start + duration)) * RATE);
  const samples = new Float32Array(length);
  for (const [frequency, start, duration] of notes) {
    for (let i = 0; i < duration * RATE; i++) {
      const at = Math.floor(start * RATE) + i;
      if (at >= length) break;
      const time = i / RATE;
      // Fast attack and decay to zero, to avoid clicks.
      const envelope = Math.min(1, time / .008) * (1 - time / duration) ** 2;
      samples[at] += Math.sin(2 * Math.PI * frequency * time) * envelope * .4;
    }
  }
  const wav = Buffer.alloc(44 + length * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + length * 2, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(length * 2, 40);
  samples.forEach((value, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, value)) * 32767), 44 + i * 2));
  await writeFile(`assets/sons/${name}.wav`, wav);
}
console.log('Sons criados em assets/sons/.');
