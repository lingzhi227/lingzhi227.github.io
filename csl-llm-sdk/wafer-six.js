/* Draws GPT-OSS-20B on one WSE-3 as the second layout has it, to scale and as the machine counts: north is up, west is left.
   Six regions of 361 x 365 PEs with four layers each; every cell keeps weights and a part of the KV cache; the three regions of a column share their caches.
   Only fillStyle / globalAlpha / fillRect are used, so tools/make_gif.js can run the same code without a browser. The first layout is in wafer.js. */
(function (root) {
  const W = 755, H = 1170, RL = 361, RS = 365, GAP = 14, OX = (W - 2 * RL - GAP) / 2, OY = (H - 3 * RS) / 2; // RL: a region from west to east, RS: from north to south
  const N = 24, SL = RL / N, SS = RS / N;
  const at = (c, r) => ({ x: OX + c * (RL + GAP), y: OY + r * RS, c, r });
  const regions = [at(0, 0), at(1, 0), at(1, 1), at(0, 1), at(0, 2), at(1, 2)]; // in the order in which a token passes them
  const TOKEN = 240, SLOWER = 20000, LOOP = TOKEN * SLOWER / 1e6; // microseconds of one token
  const STEPS = [
    { at: 0.00, text: 'The hidden vector spreads west and east from the middle column to every cell' },
    { at: 0.22, text: 'Cells multiply by their weights; the sums flow north and south to the middle row' },
    { at: 0.40, text: 'Queries search the KV cache in the cells, in a long chat also in the two other regions of the column' },
    { at: 0.68, text: 'The second half of the layer: out to the cells and back' },
    { at: 0.92, text: 'The result crosses to the next region' }
  ];
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, bump = (d, w) => Math.exp(-(d * d) / (2 * w * w));
  const mix = (a, b, k) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')';
  const BG = [13, 22, 30], CELL = [30, 52, 66], HOT = [255, 176, 64], KV = [86, 190, 255], LINE = [72, 108, 128];
  function glow(u, i, j) { // i: from the middle column to the west and east, j: from the middle row to the north and south; both -1..1
    const ai = Math.abs(i), aj = Math.abs(j); let g = 0;
    if (u < 0.24) g = Math.max(g, bump(ai - u / 0.22, 0.13));
    if (u > 0.2 && u < 0.44) g = Math.max(g, 0.9 * bump(aj - (1 - (u - 0.2) / 0.22), 0.13));
    if (u > 0.68 && u < 0.84) g = Math.max(g, bump(aj - (u - 0.68) / 0.14, 0.13));
    if (u > 0.8 && u < 0.98) g = Math.max(g, 0.9 * bump(ai - (1 - (u - 0.8) / 0.16), 0.13));
    return clamp(g);
  }
  function draw(ctx, w, h, t) { // t in seconds, or null for a wafer that does nothing
    const k = Math.min(w / W, h / H), ox = (w - W * k) / 2, oy = (h - H * k) / 2;
    const rect = (x, y, a, b) => ctx.fillRect(ox + x * k, oy + y * k, a * k, b * k);
    ctx.globalAlpha = 1; ctx.fillStyle = mix(BG, BG, 0); ctx.fillRect(0, 0, w, h);
    const phase = t === null ? 0 : (t % LOOP) / LOOP * 6, cur = t === null ? -1 : Math.floor(phase) % 6, u = phase - Math.floor(phase), me = regions[cur];
    regions.forEach((r, n) => {
      const on = n === cur, asked = me && r.c === me.c;
      for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) {
        const i = (a + 0.5) / N * 2 - 1, j = (b + 0.5) / N * 2 - 1; let c = mix(CELL, HOT, on ? glow(u, i, j) : 0);
        if (asked && u > 0.4 && u < 0.7) { // the queries run out from the middle of the region at work, on into the two others of its column, and the answers come back
          const d = Math.abs(r.y + (b + 0.5) * SS - me.y - RS / 2) / (1.5 * RS), v = u < 0.55 ? (u - 0.4) / 0.15 : 1 - (u - 0.55) / 0.15; c = mix(CELL, KV, clamp((on ? 1 : 0.75) * bump(d - v, 0.09)));
        }
        ctx.fillStyle = c; rect(r.x + a * SL + 1.2, r.y + b * SS + 1.2, SL - 2.4, SS - 2.4);
      }
      ctx.globalAlpha = on ? 0.95 : 0.5; ctx.fillStyle = mix(LINE, HOT, on ? 0.35 : 0);
      rect(r.x + RL / 2 - 1.4, r.y + 2, 2.8, RS - 4); rect(r.x + 2, r.y + RS / 2 - 2.5, RL - 4, 5); ctx.globalAlpha = 1;
    });
    if (u > 0.92 && me) { // hand-off to the next region; after the last one the chosen token goes back to the first
      const v = (u - 0.92) / 0.08, b = regions[(cur + 1) % 6], cx = me.x + RL / 2 + (b.x - me.x) * v, cy = me.y + RS / 2 + (b.y - me.y) * v;
      ctx.fillStyle = mix(HOT, [255, 255, 255], 0.5); rect(cx - 9, cy - 9, 18, 18);
    }
    let s = STEPS[0]; STEPS.forEach(x => { if (u >= x.at) s = x; });
    return { region: cur, step: s.text, u };
  }
  root.Wafer = { W, H, LOOP, TOKEN, SLOWER, draw, regions };
})(typeof module !== 'undefined' ? module.exports : window);
