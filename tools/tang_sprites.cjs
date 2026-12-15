const { PNG } = require("pngjs"),
  fs = require("fs");
const nation = process.argv[2] || "tang";
if (!["tang", "franks", "byzantium"].includes(nation))
  throw Error("Unknown set");
const dir = "art/" + nation + "/";
for (let i = 1; i <= 6; i++) {
  const buf = PNG.sync.read(fs.readFileSync(dir + i + ".png"));
  const { width: w, height: h } = buf,
    p = buf.data,
    q = new Int32Array(w * h),
    seen = new Uint8Array(w * h);
  let tail = 0;
  function add(n) {
    if (seen[n]) return;
    seen[n] = 1;
    const k = n * 4,
      r = p[k],
      g = p[k + 1],
      b = p[k + 2],
      v = Math.min(r, g, b);
    if (
      v > (nation === "tang" ? (i === 4 ? 225 : 205) : 204) ||
      ((nation === "tang"
        ? [2, 3].includes(i)
        : nation === "franks"
          ? [1, 4, 6].includes(i)
          : i === 1) &&
        n % w > w * 0.5 &&
        n > w * h * (nation === "tang" ? 0.54 : 0.64) &&
        b >= r &&
        b >= g &&
        b > 105) ||
      (b > r + 6 && b > g && v > 128 && b > 151)
    ) {
      p[k + 3] = 0;
      p[k] = 20;
      p[k + 1] = 24;
      p[k + 2] = 16;
      q[tail++] = n;
    }
  }
  add(0);
  for (let j = 0; j < tail; j++) {
    const n = q[j];
    if (n >= w) add(n - w);
    if (n < w * h - w) add(n + w);
    if (n % w) add(n - 1);
    if (n % w < w - 1) add(n + 1);
  }

  let l = w,
    t = h,
    r = 0,
    b = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (p[(y * w + x) * 4 + 3] > 128) {
        l = Math.min(l, x);
        r = Math.max(r, x);
        t = Math.min(t, y);
        b = Math.max(b, y);
      }

  console.log(i, l, t, r, b);
  const result = new PNG({ width: r - l + 1, height: b - t + 1 });
  PNG.bitblt(buf, result, l, t, result.width, result.height, 0, 0);
  fs.writeFileSync(dir + "sprite-" + i + ".png", PNG.sync.write(result));
}
