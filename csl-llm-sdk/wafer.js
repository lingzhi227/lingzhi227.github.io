/* Draws GPT-OSS-20B on one WSE-3, to scale (long side of the wafer drawn horizontally).
   Geometry from models/gptoss20b/docs/design.md: four regions of 361 x 361 PEs, four KV pools of 361 x 221, 33 spare lines.
   Only fillStyle / globalAlpha / fillRect are used, so tools/make_gif.js can run the same code without a browser. */
(function (root) {
  const W = 1170, H = 755, R = 361, P = 221, GAP = 33;
  const OFF = 3; // (1170 - 2*221 - 2*361) / 2
  const N = 24, S = R / N, PN = 15, PS = P / PN;
  const regions = [
    { x: OFF + P, y: 0, px: OFF, side: -1 },
    { x: OFF + P, y: R + GAP, px: OFF, side: -1 },
    { x: OFF + P + R, y: R + GAP, px: OFF + P + 2 * R, side: 1 },
    { x: OFF + P + R, y: 0, px: OFF + P + 2 * R, side: 1 }
  ];
  const LOOP = 4.85; // seconds: one token of 485 us, 10,000 times slower
  const STEPS = [
    { at: 0.00, text: 'The hidden vector spreads from the centre line to every cell' },
    { at: 0.22, text: 'Cells multiply by their weights; sums flow to the other centre line' },
    { at: 0.42, text: 'Attention reads the KV cache in the pool next to the region' },
    { at: 0.68, text: 'The second half of the layer: out to the cells and back' },
    { at: 0.92, text: 'The result crosses to the next region' }
  ];
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const bump = (d, w) => Math.exp(-(d * d) / (2 * w * w));
  function mix(a, b, k) { return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')'; }
  const BG = [13, 22, 30], CELL = [30, 52, 66], HOT = [255, 176, 64], POOL = [26, 44, 62], KV = [86, 190, 255], LINE = [72, 108, 128];

  function glow(u, i, j) { // i across the streams (vertical), j along (horizontal); both -1..1 from the centre lines
    const ai = Math.abs(i), aj = Math.abs(j); let g = 0;
    if (u < 0.24) g = Math.max(g, bump(ai - u / 0.22, 0.13));
    if (u > 0.2 && u < 0.46) g = Math.max(g, 0.9 * bump(aj - (1 - (u - 0.2) / 0.24), 0.13));
    if (u > 0.66 && u < 0.84) g = Math.max(g, bump(aj - (u - 0.66) / 0.15, 0.13));
    if (u > 0.8 && u < 0.98) g = Math.max(g, 0.9 * bump(ai - (1 - (u - 0.8) / 0.16), 0.13));
    return clamp(g);
  }
  function draw(ctx, w, h, t) { // t in seconds, or null for a wafer that does nothing
    const k = Math.min(w / W, h / H), ox = (w - W * k) / 2, oy = (h - H * k) / 2;
    const rect = (x, y, a, b) => ctx.fillRect(ox + x * k, oy + y * k, a * k, b * k);
    ctx.globalAlpha = 1; ctx.fillStyle = mix(BG, BG, 0); ctx.fillRect(0, 0, w, h);
    const phase = t === null ? 0 : (t % LOOP) / LOOP * 4, cur = t === null ? -1 : Math.floor(phase) % 4, u = phase - Math.floor(phase);
    regions.forEach((r, n) => {
      const on = n === cur;
      for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
        const i = (b + 0.5) / N * 2 - 1, j = (a + 0.5) / N * 2 - 1;
        ctx.fillStyle = mix(CELL, HOT, on ? glow(u, i, j) : 0);
        rect(r.x + a * S + 1.2, r.y + b * S + 1.2, S - 2.4, S - 2.4);
      }
      for (let b = 0; b < N; b++) for (let a = 0; a < PN; a++) {
        const far = r.side < 0 ? (PN - 1 - a) / PN : a / PN; let g = 0;
        if (on && u > 0.4 && u < 0.72) g = bump(far - (u < 0.56 ? (u - 0.4) / 0.16 : 1 - (u - 0.56) / 0.16), 0.16);
        ctx.fillStyle = mix(POOL, KV, clamp(g));
        rect(r.px + a * PS + 1.2, r.y + b * S + 1.2, PS - 2.4, S - 2.4);
      }
      ctx.globalAlpha = on ? 0.95 : 0.5; ctx.fillStyle = mix(LINE, HOT, on ? 0.35 : 0);
      rect(r.x, r.y + R / 2 - 1.4, R, 2.8); rect(r.x + R / 2 - 1.4, r.y, 2.8, R); ctx.globalAlpha = 1;
    });
    if (u > 0.92) { // hand-off to the next region
      const v = (u - 0.92) / 0.08, a = regions[cur], b = regions[(cur + 1) % 4];
      const cx = a.x + R / 2 + (b.x - a.x) * v, cy = a.y + R / 2 + (b.y - a.y) * v;
      ctx.fillStyle = mix(HOT, [255, 255, 255], 0.5); rect(cx - 9, cy - 9, 18, 18);
    }
    let s = STEPS[0]; STEPS.forEach(x => { if (u >= x.at) s = x; });
    return { region: cur, step: s.text, u };
  }
  root.Wafer = { W, H, LOOP, draw, R, P, GAP, OFF, regions };
})(typeof module !== 'undefined' ? module.exports : window);
