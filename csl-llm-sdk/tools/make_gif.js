// node tools/make_gif.js | ffmpeg ... (see README): renders wafer-six.js into raw RGB frames without a browser
const { Wafer } = require('../wafer-six.js');
const w = +process.argv[2] || 780, h = +process.argv[3] || Math.round(w * Wafer.H / Wafer.W / 2) * 2, fps = 20, n = Math.round(Wafer.LOOP * fps);
const buf = Buffer.alloc(w * h * 3); let fill = [0, 0, 0], alpha = 1;
const ctx = {
  set fillStyle(s) { fill = s.match(/\d+/g).map(Number); }, set globalAlpha(a) { alpha = a; },
  fillRect(x, y, a, b) {
    const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(w, Math.round(x + a)), y1 = Math.min(h, Math.round(y + b));
    for (let q = y0; q < y1; q++) for (let p = x0; p < x1; p++) { const o = (q * w + p) * 3; for (let c = 0; c < 3; c++) buf[o + c] = buf[o + c] * (1 - alpha) + fill[c] * alpha; }
  }
};
process.stderr.write(`${w}x${h} ${n} frames ${fps} fps\n`);
(async () => { for (let i = 0; i < n; i++) { Wafer.draw(ctx, w, h, i / fps); if (!process.stdout.write(Buffer.from(buf))) await new Promise(r => process.stdout.once('drain', r)); } })();
