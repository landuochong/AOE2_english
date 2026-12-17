// Original score "苇岸晨曲". 48 bars of 6/8, dotted quarter = 54.
// node tools/river-music.cjs | ffmpeg -f f32le -ar 44100 -ac 2 -i - -b:a 160k art/reed-bank.mp3
const sr = 44100,
  beat = 60 / 54 / 3,
  N = Math.round(sr * beat * 288);
const left = new Float32Array(N),
  right = new Float32Array(N);
const { sin, cos, exp, PI } = Math,
  tau = 2 * PI;
let seed = 7643;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function play(kind, start, pitch, length, volume, pan) {
  const f = 440 * 2 ** ((pitch - 69) / 12),
    duration = length * beat;
  const offset = Math.round((start * beat + 0.008 * random()) * sr);
  let air = 0,
    phi = 0;
  const wind = kind === "flute",
    pad = kind === "bow",
    drum = kind === "drum";
  const l = cos((pan * PI) / 2) * volume,
    r = sin((pan * PI) / 2) * volume;
  const drift = random() * tau;
  for (let i = 0; i < duration * sr; i++) {
    const t = i / sr,
      noise = random() - 0.5;
    air += 0.25 * (noise - air);
    phi +=
      ((tau * f) / sr) *
      (1 +
        (wind ? 0.0035 : pad ? 0.0015 : 0) *
          sin(t * 30 + drift) *
          Math.min(t * 3, 1) -
        (wind ? 0.023 : 0) * exp(-34 * t));
    let v;
    if (wind) {
      const breath = (1 - exp(-23 * t)) * Math.min(1, (duration - t) * 6);
      v =
        breath *
          (0.84 + 0.1 * sin(4 * t) + 0.04 * sin(31 * t)) *
          (sin(phi) + 0.15 * sin(2 * phi) + 0.092 * sin(3 * phi) + air * 0.18) +
        air * 0.22 * exp(-19 * t);
    } else if (pad) {
      const swell = Math.sin((PI * t) / duration) ** 1.3;
      v =
        swell *
        (sin(phi) +
          0.51 * sin(phi * 1.003 + drift) +
          0.27 * sin(2 * phi) +
          0.115 * sin(3 * phi) +
          0.05 * sin(4 * phi));
    } else if (drum) {
      v =
        (sin(phi + 4 * (1 - exp(-35 * t))) * exp(-10 * t) +
          0.5 * air * exp(-27 * t)) *
        (1 - exp(-700 * t));
    } else {
      const d = kind === "lute" ? 2.5 : 1.45;
      v =
        (1 - exp(-360 * t)) *
        Math.min(1, (duration - t) * 6) *
        (sin(phi) * exp(-t * d) +
          0.52 * sin(phi * 2.001) * exp(-t * d * 1.65) +
          0.33 * sin(phi * 3.004) * exp(-t * d * 2.6) +
          0.19 * sin(phi * 5.009) * exp(-t * d * 4) +
          0.3 * air * exp(-60 * t));
    }
    const j = (i + offset) % N;
    left[j] += l * v;
    right[j] += r * v;
  }
}
const chords = [
  [38, 50, 57, 62, 65],
  [34, 53, 58, 62, 65],
  [41, 48, 57, 60, 65],
  [36, 48, 55, 60, 64],
  [43, 50, 55, 58, 62],
  [33, 52, 57, 60, 64],
  [36, 48, 55, 62, 67],
  [38, 50, 57, 62, 65],
];
const phrases = [
  [
    [0, 69, 3],
    [3, 72, 2],
    [5, 74, 1],
    [6, 77, 4],
    [11, 76, 1],
    [12, 72, 3],
    [15, 69, 2],
    [18, 67, 4],
  ],
  [
    [0, 65, 2],
    [2, 67, 1],
    [3, 69, 3],
    [6, 72, 3],
    [9, 69, 2],
    [12, 67, 2],
    [14, 64, 1],
    [15, 65, 2],
    [18, 62, 5],
  ],
  [
    [0, 74, 5],
    [5, 77, 1],
    [6, 79, 3],
    [9, 77, 2],
    [12, 76, 2],
    [14, 72, 1],
    [15, 69, 2],
    [18, 72, 4],
  ],
  [
    [0, 70, 3],
    [3, 74, 2],
    [6, 72, 2],
    [8, 69, 1],
    [9, 67, 3],
    [12, 65, 4],
    [16, 64, 1],
    [18, 62, 5],
  ],
];
const order = [
  0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7, 1, 3, 5, 0, 4, 1, 6, 5, 0, 1,
  2, 3, 4, 5, 6, 7, 1, 3, 5, 0, 4, 1, 6, 5, 0, 1, 2, 3, 4, 5, 6, 7,
];
for (let bar = 0; bar < 48; bar++) {
  const ch = chords[order[bar]],
    a = bar * 6;
  const rich = bar >= 8 && bar < 44;
  play("bass", a, ch[0], 8, 0.19, 0.49);
  play("bow", a, ch[1], 9, 0.087, 0.27);
  play("bow", a + 0.28, ch[2], 8, 0.07, 0.74);
  const pattern = bar % 2 ? [1, 2, 4, 3, 2, 3] : [1, 3, 2, 4, 3, 2];
  for (let k = 0; k < 6; k++) {
    if ((bar % 4 === 3 && k >= 4) || (!rich && k === 2)) continue;
    play(
      "lute",
      a + k,
      ch[pattern[k]],
      5,
      (k % 3 ? 0.095 : 0.15) * (0.88 + 0.19 * random()),
      0.27,
    );
  }
  if (rich) {
    play("drum", a, 38, 2, 0.095, 0.5);
    if (bar % 2 === 0) play("drum", a + 3, 47, 1, 0.046, 0.58);
  }
  if (bar % 4 === 0) {
    const line = [-1, 1, 0, 1, 2, 3, -1, 1, 2, 3, 0, 1][bar / 4];
    if (line !== -1)
      for (const [k, n, len] of phrases[line]) {
        const flute = bar >= 8 && bar < 44 && bar !== 24;
        play(
          flute ? "flute" : "harp",
          a + k + 0.06,
          n,
          flute ? len + 0.13 : len + 3,
          flute ? 0.135 : 0.105,
          0.61,
        );
      }
  }
  if (bar % 4 === 3 || bar === 24 || bar === 26)
    for (let k = 0; k < 3; k++)
      play("harp", a + 3 + k, ch[4 - k] + 12, 5, 0.055, 0.72);
}
// Circular early reflections and a diffuse tail preserve the loop boundary.
for (const [ms, gain] of [
  [53, 0.18],
  [87, 0.14],
  [139, 0.12],
  [224, 0.11],
  [347, 0.09],
  [427, 0.07],
  [629, 0.052],
  [812, 0.036],
]) {
  const d = Math.round((sr * ms) / 1000);
  for (let i = 0; i < N; i++) {
    const j = (i + N - d) % N;
    left[i] += right[j] * gain;
    right[j] += left[(j + 389) % N] * gain;
  }
}
let peak = 0;
for (let i = 0; i < N; i++)
  peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
const out = new Float32Array(N * 2);
for (let i = 0; i < N; i++) {
  const gain = (0.86 / peak) * Math.min(1, i / 1000, (N - 1 - i) / 1000);
  out[i * 2] = left[i] * gain;
  out[i * 2 + 1] = right[i] * gain;
}
process.stdout.write(Buffer.from(out.buffer));
