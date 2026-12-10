/* Two pictures of the Coral NPU kernels, drawn on a dark stage that stays dark in both themes.
   Coral.race(canvas, {detail, from}) -> play, pause, finish    one convolution layer, the official kernel against ours (homepage and project page)
   Coral.block(canvas) -> play, pause, finish                   one 32 x 32 block of a matrix product on the matrix engine (project page)
   Cycle counts from the cycle-accurate RTL model (docs/report.md of the coral-npu repository):
     layer: input 10 x 10 x 48, filter 4 x 4 x 48 x 48, stride 1, SAME padding, 3,686,400 multiply-adds
     official kernel (vector unit): 1,578,351 cycles
     ours (matrix engine): pack the activations 54,231, matrix product 33,171, requantize 13,853, 101,369 in all
   The race shows 100,000 cycles per second. The block picture is a schematic of one step of the measured schedule:
   two 128-byte loads of 10 cycles each, four 16 x 16 x 4 tile products of 4 cycles each that run under the next step's loads. */
(() => {
  const BG = '#0d161e', TEXT = '#e3ebf0', SOFT = '#b9c8d2', MUTED = '#8fa3b0', TRACK = '#1a2934', WIRE = '#34495a';
  const OURS = '#338ced', OFF = '#e76624', PACK = '#00a888', GEMM = '#d28e05', REQ = '#e24d8b';
  const FONT = (w, s) => `${w} ${s}px Roboto, 'Helvetica Neue', Arial, sans-serif`;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const int = v => Math.round(v).toLocaleString('en-US');

  function loop(draw, { from = 0, end, hold = 2600, rate = 1 }) {
    let t = from, last = 0, playing = false, id = 0;
    const tick = now => { t += Math.min(80, now - (last || now)) * rate; last = now; if (t > end + hold) t = 0; draw(t); if (playing) id = requestAnimationFrame(tick); };
    return {
      play() { if (playing) return; playing = true; last = 0; id = requestAnimationFrame(tick); },
      pause() { playing = false; cancelAnimationFrame(id); draw(t); },
      finish() { playing = false; cancelAnimationFrame(id); t = end; draw(t); },
      redraw() { draw(t); }
    };
  }
  function fit(canvas, g, W, H) {
    const c = canvas.clientWidth || 460, d = Math.min(2, devicePixelRatio || 1), px = Math.round(c * d);
    if (canvas.width !== px || canvas.height !== Math.round(px * H / W)) { canvas.width = px; canvas.height = Math.round(px * H / W); }
    g.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0); g.fillStyle = BG; g.fillRect(0, 0, W, H);
  }

  /* ---- the race ---- */
  const PER_MS = 100;                      /* cycles shown per millisecond of animation */
  const OFFICIAL = 1578351, MACS = 3686400;
  const PHASES = [['pack the activations', 54231, PACK], ['matrix product', 87402, GEMM], ['requantize', 101369, REQ]];
  const LANES = [
    { name: 'Official kernel, vector unit', short: 'Official kernel', end: OFFICIAL, color: OFF, phases: [['running', OFFICIAL, OFF]] },
    { name: 'Ours, matrix engine', short: 'Ours, matrix engine', end: 101369, color: OURS, phases: PHASES }
  ];
  const SMALL = { W: 600, H: 400, clock: [16, 38, 24], lanes: [92, 250], grid: [16, 112], x0: 148, x1: 584, name: 17, status: 14.5, th: 14, detail: false };
  const LARGE = { W: 1100, H: 580, clock: [28, 54, 32], lanes: [176, 372], grid: [28, 128], x0: 220, x1: 1072, name: 20, status: 16, th: 18, detail: true };

  function race(canvas, { detail = false, from = 0 } = {}) {
    const g = canvas.getContext('2d');
    let L = SMALL;
    const X = c => L.x0 + clamp(c / OFFICIAL) * (L.x1 - L.x0);
    function draw(t) {
      const c = canvas.clientWidth || 460; L = detail && c >= 620 ? LARGE : SMALL;
      if (detail) canvas.style.aspectRatio = `${L.W} / ${L.H}`;
      fit(canvas, g, L.W, L.H);
      const cyc = Math.min(t * PER_MS, OFFICIAL), [cx, cy, cs] = L.clock;
      g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = TEXT; g.font = FONT(500, cs); g.fillText(int(cyc) + ' cycles', cx, cy);
      g.font = FONT(400, L.detail ? 16 : 13.5); g.fillStyle = MUTED; g.textAlign = 'right';
      g.fillText('shown at 100,000 cycles per second', L.x1, cy);
      g.textAlign = 'left';
      if (L.detail) {
        g.fillStyle = SOFT; g.font = FONT(400, 16);
        g.fillText('One convolution layer: input 10 x 10 x 48, filter 4 x 4 x 48 x 48, SAME padding, 3.69 million multiply-adds', cx, cy + 36);
        let lx = L.x1; g.font = FONT(400, 15); g.textAlign = 'right';
        for (const [label, , col] of [...PHASES].reverse()) { g.fillStyle = SOFT; g.fillText(label, lx, cy + 68); lx -= g.measureText(label).width + 8; g.fillStyle = col; g.fillRect(lx - 12, cy + 56, 12, 12); lx -= 30; }
        g.fillStyle = MUTED; g.textAlign = 'left'; g.fillText('ours:', lx - g.measureText('ours:').width + 14, cy + 68);
        g.textAlign = 'left';
      }
      LANES.forEach((lane, i) => {
        const top = L.lanes[i], done = cyc >= lane.end, p = clamp(cyc / lane.end);
        /* the output feature map, 10 x 10 pixels, filled in order as the lane progresses */
        const [gx, gs] = L.grid, cell = gs / 10, gy = top + (L.detail ? 14 : 10), filled = Math.floor(p * 100 + 1e-9);
        for (let k = 0; k < 100; k++) {
          const r = Math.floor(k / 10), q = k % 10;
          g.fillStyle = k < filled ? lane.color : TRACK; g.globalAlpha = k < filled ? (done ? .85 : .95) : 1;
          g.fillRect(gx + q * cell + 1, gy + r * cell + 1, cell - 2, cell - 2);
        }
        g.globalAlpha = 1;
        g.fillStyle = MUTED; g.font = FONT(400, L.detail ? 13.5 : 12); g.textAlign = 'center';
        g.fillText('output, 10 x 10 x 48', gx + gs / 2, gy + gs + (L.detail ? 20 : 16)); g.textAlign = 'left';
        /* name and status */
        g.fillStyle = lane.color; g.fillRect(L.x0, top - L.name * .62, 4, L.name * .7);
        g.fillStyle = TEXT; g.font = FONT(700, L.name); g.fillText(L.detail ? lane.name : lane.short, L.x0 + 11, top);
        let status;
        const phase = lane.phases.find(ph => cyc < ph[1]);
        if (done) status = L.detail ? [[int(lane.end), TEXT], [' cycles  ·  ', MUTED], [(MACS / lane.end).toFixed(lane.end > 1e6 ? 2 : 1), TEXT], [' MAC/cycle', MUTED]] : [[int(lane.end), TEXT], [' cycles', MUTED]];
        else status = [[phase[0], MUTED]];
        g.textAlign = 'right'; let sx = L.x1;
        for (let k = status.length - 1; k >= 0; k--) { const [s, col] = status[k]; g.font = FONT(col === TEXT ? 500 : 400, L.status); g.fillStyle = col; g.fillText(s, sx, top); sx -= g.measureText(s).width; }
        g.textAlign = 'left';
        /* the time line: one axis for both lanes, in cycles */
        const ty = top + (L.detail ? 34 : 26), th = L.th;
        g.fillStyle = TRACK; g.beginPath(); g.roundRect(L.x0, ty, L.x1 - L.x0, th, 3); g.fill();
        let at = 0;
        for (const [, endc, col] of lane.phases) { const e = Math.min(cyc, endc); if (e > at) { g.fillStyle = col; g.fillRect(X(at) + (at ? 1 : 0), ty, Math.max(1, X(e) - X(at) - (at ? 1 : 0)), th); } at = endc; }
        if (!done) { g.fillStyle = TEXT; g.globalAlpha = .85; g.fillRect(X(cyc) - 1, ty - 5, 2, th + 10); g.globalAlpha = 1; }
        if (L.detail) {
          g.font = FONT(400, 12.5); g.fillStyle = MUTED; g.textAlign = 'center';
          for (let v = 0; v <= 1.6e6; v += 4e5) { const x = X(v); g.fillRect(x - .5, ty + th + 2, 1, 4); g.fillText(v ? `${(v / 1e6).toFixed(1)}M` : '0', x, ty + th + 19); }
          g.textAlign = 'left';
        }
        if (i === 1 && done) {   /* ours is done: say by how much */
          g.font = FONT(500, L.detail ? 17 : 14.5); g.fillStyle = TEXT;
          const msg = cyc >= OFFICIAL ? `${(OFFICIAL / lane.end).toFixed(1)}x fewer cycles than the official kernel` : 'done; the official kernel is still running';
          g.fillText(msg, L.x0, ty + th + (L.detail ? 48 : 30));
        }
      });
      if (L.detail) { g.font = FONT(400, 14); g.fillStyle = MUTED; g.fillText('Same layer, same inputs, same core; both outputs equal the TFLite reference. Weight preparation is outside both timers.', 28, L.H - 14); }
    }
    const ctl = loop(draw, { from, end: OFFICIAL / PER_MS });
    addEventListener('resize', ctl.redraw); draw(from);
    return ctl;
  }

  /* ---- one block of a matrix product on the matrix engine ---- */
  const STEP = 20, LOAD = 10, MMS = 4, STEPS = 6, CYCLE_MS = 55;
  function block(canvas) {
    const g = canvas.getContext('2d'), W = 1100, H = 390;
    const TILES = [[0, 0, 'tile 0'], [0, 1, 'tile 4'], [1, 0, 'tile 8'], [1, 1, 'tile 12']];
    function draw(tms) {
      const c = canvas.clientWidth || 600, small = c < 620, Wd = small ? 600 : W, Hd = small ? 600 : H;
      canvas.style.aspectRatio = `${Wd} / ${Hd}`; fit(canvas, g, Wd, Hd);
      const cyc = Math.min(tms / CYCLE_MS, (STEPS + 1) * STEP), step = Math.floor(cyc / STEP);
      g.textBaseline = 'alphabetic'; g.textAlign = 'left';
      g.fillStyle = TEXT; g.font = FONT(500, small ? 22 : 26); g.fillText(`cycle ${Math.floor(cyc)}`, small ? 16 : 28, small ? 34 : 46);
      g.fillStyle = MUTED; g.font = FONT(400, small ? 13.5 : 15); g.textAlign = 'right';
      g.fillText('schematic; the cycle counts are measured', Wd - (small ? 16 : 28), small ? 34 : 46); g.textAlign = 'left';
      /* left: A (32 rows), B (32 columns) and the four accumulator tiles */
      const ox = small ? 120 : 150, oy = small ? 92 : 120, cell = small ? 4.6 : 5.6, ts = cell * 16, gap = 6;
      const kOn = cyc - (step * STEP);
      const loadingA = kOn < LOAD && step <= STEPS, loadingB = kOn >= LOAD && step <= STEPS;
      /* B on top: 32 columns, two blocks */
      for (let j = 0; j < 2; j++) { g.fillStyle = loadingB ? '#2f5f88' : WIRE; g.fillRect(ox + j * (ts + gap), oy - 34, ts, 22); g.fillStyle = SOFT; g.font = FONT(400, 13); g.textAlign = 'center'; g.fillText(`B${j}`, ox + j * (ts + gap) + ts / 2, oy - 18); }
      for (let i = 0; i < 2; i++) { g.fillStyle = loadingA ? '#2f5f88' : WIRE; g.fillRect(ox - 34, oy + i * (ts + gap), 22, ts); g.fillStyle = SOFT; g.fillText(`A${i}`, ox - 23, oy + i * (ts + gap) + ts / 2 + 5); }
      g.textAlign = 'left';
      /* tile products of the previous step run during this step: tile k during cycles [4k, 4k+4) */
      const active = step >= 1 && step <= STEPS && kOn < 4 * MMS ? Math.floor(kOn / MMS) : -1;
      TILES.forEach(([r, q, name], k) => {
        const x = ox + q * (ts + gap), y = oy + r * (ts + gap);
        let acc = 0; for (let s = 1; s <= STEPS; s++) if (s * STEP + (k + 1) * MMS <= cyc) acc++;   /* finished products on this tile */
        g.fillStyle = TRACK; g.fillRect(x, y, ts, ts);
        g.fillStyle = OURS; g.globalAlpha = .18 + .7 * acc / STEPS; g.fillRect(x, y, ts, ts); g.globalAlpha = 1;
        g.strokeStyle = k === active ? '#ffffff' : BG; g.lineWidth = k === active ? 2.5 : 1; g.strokeRect(x + .5, y + .5, ts - 1, ts - 1);
        g.fillStyle = TEXT; g.font = FONT(500, 13); g.textAlign = 'center'; g.fillText(name, x + ts / 2, y + ts / 2 + 5); g.textAlign = 'left';
      });
      g.fillStyle = MUTED; g.font = FONT(400, 13.5);
      g.fillText('C, 32 x 32: four 16 x 16 int32 tiles', ox - 34, oy + 2 * ts + gap + 26);
      /* right: the two lanes of the schedule */
      const lx = small ? 16 : 470, lw = small ? Wd - 32 : W - 470 - 28, ly = small ? 360 : 140, span = (STEPS + 1) * STEP, Xc = v => lx + v / span * lw, lh = 26;
      const rows = [['Loads, 128 bytes each (10 cycles)', ly], ['Matrix engine, 16 x 16 x 4 tile products (4 cycles)', ly + 96]];
      for (const [label, y] of rows) { g.fillStyle = SOFT; g.font = FONT(500, 15); g.fillText(label, lx, y - 10); g.fillStyle = TRACK; g.fillRect(lx, y, lw, lh); }
      for (let s = 0; s <= STEPS; s++) {
        for (const [k, name] of [[0, 'A'], [1, 'B']]) {
          const a = s * STEP + k * LOAD, b = a + LOAD; if (a >= cyc) continue;
          g.fillStyle = k ? '#2f7fcf' : '#2a9d8f'; g.fillRect(Xc(a) + 1, ly, Math.max(1, Xc(Math.min(b, cyc)) - Xc(a) - 2), lh);
          if (Math.min(b, cyc) - a > 3) { g.fillStyle = '#ffffff'; g.font = FONT(500, 12.5); g.fillText(`${name}${s}`, Xc(a) + 6, ly + 18); }
        }
        if (s >= 1) for (let k = 0; k < 4; k++) {
          const a = s * STEP + k * MMS, b = a + MMS; if (a >= cyc || s > STEPS) continue;
          g.fillStyle = OURS; g.fillRect(Xc(a) + 1, ly + 96, Math.max(1, Xc(Math.min(b, cyc)) - Xc(a) - 2), lh);
        }
      }
      for (let s = 0; s <= span; s += STEP) { const x = Xc(s); g.fillStyle = MUTED; g.fillRect(x - .5, ly + 96 + lh + 3, 1, 5); g.font = FONT(400, 12); g.textAlign = 'center'; g.fillText(String(s), x, ly + 96 + lh + 20); g.textAlign = 'left'; }
      if (cyc < span) { g.fillStyle = TEXT; g.fillRect(Xc(cyc) - 1, ly - 6, 2, 96 + lh + 12); }
      g.fillStyle = SOFT; g.font = FONT(400, small ? 14 : 15);
      const note = ['Each step: 4 rows of A and 4 rows of B, 128 bytes each, loaded in 10 cycles.', 'The 4 tile products of the step before (4,096 multiply-adds, 16 cycles) run under these loads:', '20 cycles per step, 204.8 multiply-adds per cycle, the limit of the load path.'];
      note.forEach((s, k) => g.fillText(s, lx, ly + 96 + lh + 52 + k * 22));
    }
    const ctl = loop(draw, { end: (STEPS + 1) * STEP * CYCLE_MS, hold: 1800 });
    addEventListener('resize', ctl.redraw); draw(0);
    return ctl;
  }

  window.Coral = { race, block };
})();
