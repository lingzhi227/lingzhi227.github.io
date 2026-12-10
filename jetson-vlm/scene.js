/* Two pictures of Jetson VLM, drawn on a dark stage that stays dark in both themes.
   Edge.scene(canvas, {detail, from, loop}) -> play, pause, finish     the race of the two stacks (homepage and project page)
   Edge.stream(canvas, {from}) -> play, pause, finish                  one decode step: the weights stream from memory into the tensor cores
   Real times, one 448 x 448 image and "Describe this image." on the same NVIDIA Jetson Orin Nano 8 GB, median of 20 runs (docs/report.md):
     ours      vision encoder 84.4 ms, first token at 161.9 ms, then one token every 10.69 ms (93.5 tokens/s)
     TensorRT  vision encoder 84.6 ms, first token at 165.4 ms, then one token every 14.83 ms (67.4 tokens/s)
   The race runs 8 times slower than real time; the clock shows real milliseconds. Each lane prints its own recorded answer (answers.js).
   With detail the race has more labels; below 620 CSS pixels it always uses the small layout of the homepage (3:2), below 400 with larger letters. */
(() => {
  const SLOW = 8, HOLD = 2600, N = 64, AXIS = 1120;
  const LANES = [
    { key: 'ours', name: 'Ours', vision: 84.4, first: 161.9, step: 10.69, rate: '93.5', id: '#338ced' },
    { key: 'trt', name: 'NVIDIA TensorRT-Edge-LLM', vision: 84.6, first: 165.4, step: 14.83, rate: '67.4', id: '#e76624' }
  ];
  const END = Math.max(...LANES.map(l => l.first + (N - 1) * l.step));
  const BG = '#0d161e', TEXT = '#e3ebf0', SOFT = '#b9c8d2', MUTED = '#8fa3b0', TRACK = '#1a2934', WIRE = '#34495a', VIS = '#00a888', PRE = '#d28e05', TICK = '#c9d6de';
  const FONT = (w, s) => `${w} ${s}px Roboto, 'Helvetica Neue', Arial, sans-serif`;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const ms = v => v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' ms';
  const SMALL = { W: 600, H: 400, clock: [16, 36, 23], frame: [16, 94], x0: 134, x1: 584, lanes: [68, 234], name: 17.5, status: 15, track: [10, 12], text: [50, 18, 25, 4], detail: false };
  const NARROW = { ...SMALL, clock: [16, 36, 25], name: 19.5, status: 16.5, text: [53, 21, 28, 3] };      /* below 400 CSS pixels: fewer lines, larger letters */
  const LARGE = { W: 1100, H: 530, clock: [28, 52, 30], frame: [28, 196], x0: 286, x1: 1072, lanes: [124, 344], name: 20, status: 16, track: [13, 18], text: [86, 18, 27, 4], detail: true };

  /* the camera frame: abstract colour fields, not a photo, cut into 28 x 28 patches */
  function frame(g, x, y, s, glow, dim, t) {
    g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip();
    const sky = g.createLinearGradient(0, y, 0, y + s * .6); sky.addColorStop(0, '#1f3954'); sky.addColorStop(.65, '#9a5a4c'); sky.addColorStop(1, '#e39a5c'); g.fillStyle = sky; g.fillRect(x, y, s, s * .6);
    g.fillStyle = '#ffd08a'; g.beginPath(); g.arc(x + s * .64, y + s * .55, s * .085, 0, Math.PI * 2); g.fill();
    const sea = g.createLinearGradient(0, y + s * .6, 0, y + s * .76); sea.addColorStop(0, '#36607a'); sea.addColorStop(1, '#26475e'); g.fillStyle = sea; g.fillRect(x, y + s * .6, s, s * .16);
    g.fillStyle = '#e8b47a'; g.globalAlpha = .55; g.fillRect(x + s * .6, y + s * .62, s * .08, s * .012); g.fillRect(x + s * .58, y + s * .67, s * .12, s * .012); g.fillRect(x + s * .61, y + s * .72, s * .06, s * .012); g.globalAlpha = 1;
    const sand = g.createLinearGradient(0, y + s * .76, 0, y + s); sand.addColorStop(0, '#a9855f'); sand.addColorStop(1, '#76593f'); g.fillStyle = sand; g.fillRect(x, y + s * .76, s, s * .24);
    const c = s / 28;
    if (glow > 0) for (let i = 0; i < 28; i++) for (let j = 0; j < 28; j++) { g.globalAlpha = glow * (.18 + .3 * (.5 + .5 * Math.sin(t / 95 + i * 1.7 + j * 2.9))); g.fillStyle = VIS; g.fillRect(x + j * c, y + i * c, c, c); }
    g.globalAlpha = dim; g.fillStyle = BG; g.fillRect(x, y, s, s); g.globalAlpha = 1;
    g.strokeStyle = BG; g.globalAlpha = .55; g.lineWidth = Math.max(.6, c * .16); g.beginPath();
    for (let k = 1; k < 28; k++) { g.moveTo(x + k * c, y); g.lineTo(x + k * c, y + s); g.moveTo(x, y + k * c); g.lineTo(x + s, y + k * c); }
    g.stroke(); g.globalAlpha = 1; g.restore();
    g.strokeStyle = '#4d6577'; g.lineWidth = 1.5; g.strokeRect(x - .75, y - .75, s + 1.5, s + 1.5);
  }

  /* the answer so far, wrapped at word boundaries; the newest token is brighter */
  function wrap(g, tokens, n, width) {
    const s = tokens.slice(0, n).join(''), lines = []; let line = '', start = 0;
    for (const m of s.matchAll(/\s*\S+/g)) {
      if (line && g.measureText(line + m[0]).width > width) { lines.push({ text: line, start }); const lead = m[0].length - m[0].trimStart().length; line = m[0].trimStart(); start = m.index + lead; }
      else { if (!line) { const lead = m[0].length - m[0].trimStart().length; start = m.index + lead; line = m[0].trimStart(); } else line += m[0]; }
    }
    if (line) lines.push({ text: line, start });
    return { lines, newest: n ? s.length - tokens[n - 1].length : s.length };
  }

  function scene(canvas, { detail = false, from = 0, loop = true } = {}) {
    const g = canvas.getContext('2d'), words = window.EDGE_ANSWERS || { ours: [], trt: [] };
    let t = from, last = 0, playing = false, frameId = 0, L = SMALL;
    const X = v => L.x0 + clamp(v / AXIS) * (L.x1 - L.x0);
    function draw() {
      const c = canvas.clientWidth || 460; L = detail && c >= 620 ? LARGE : c < 400 ? NARROW : SMALL;
      if (detail) canvas.style.aspectRatio = `${L.W} / ${L.H}`;
      const d = Math.min(2, devicePixelRatio || 1), px = Math.round(c * d); if (canvas.width !== px || canvas.height !== Math.round(px * L.H / L.W)) { canvas.width = px; canvas.height = Math.round(px * L.H / L.W); }
      g.setTransform(canvas.width / L.W, 0, 0, canvas.width / L.W, 0, 0); g.fillStyle = BG; g.fillRect(0, 0, L.W, L.H);
      const r = Math.min(t / SLOW, END), [cx, cy, cs] = L.clock;
      g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = TEXT; g.font = FONT(500, cs); g.fillText(ms(r), cx, cy);
      const clockW = g.measureText('1,000.0 ms').width;
      g.font = FONT(400, L.detail ? 16 : L === NARROW ? 16 : 15); g.fillStyle = MUTED;
      if (L.detail) g.fillText('shown 8x slower than real time', cx + clockW + 18, cy);
      else { g.textAlign = 'right'; g.fillText('shown 8x slower than real time', L.x1, cy); g.textAlign = 'left'; }
      if (L.detail) {           /* legend */
        let lx = L.x1; g.font = FONT(400, 15); g.textAlign = 'right';
        const key = [['one mark per token', TICK, 'tick'], ['prefill', PRE], ['vision encoder', VIS]];
        for (const [label, col, kind] of key) { g.fillStyle = SOFT; g.fillText(label, lx, cy); lx -= g.measureText(label).width + 8; g.fillStyle = col; if (kind) g.fillRect(lx - 4, cy - 13, 3, 15); else g.fillRect(lx - 12, cy - 12, 12, 12); lx -= kind ? 26 : 34; }
        g.textAlign = 'left';
      }
      /* the frame, and the wires that take it to both lanes */
      const [fx, fs] = L.frame, tracks = L.lanes.map(top => top + L.track[0] + L.track[1] / 2), fy = (tracks[0] + tracks[1]) / 2 - fs / 2 + (L.detail ? 40 : 30);
      const vis = clamp(r / 84.5), seeing = r < 84.6;
      frame(g, fx, fy, fs, seeing ? Math.sin(vis * Math.PI) * .9 + .1 : 0, r > 170 ? .28 : 0, t);
      g.fillStyle = MUTED; g.font = FONT(400, L.detail ? 15 : 13); g.textAlign = 'center';
      if (L.detail) { g.fillText('camera frame, 448 x 448', fx + fs / 2, fy - 12); g.fillText('28 x 28 patches', fx + fs / 2, fy + fs + 24); g.fillStyle = SOFT; g.fillText('+ "Describe this image."', fx + fs / 2, fy + fs + 48); }
      else g.fillText('448 x 448', fx + fs / 2, fy + fs + 19);
      g.textAlign = 'left';
      const ex = L.x0 - (L.detail ? 26 : 14), my = fy + fs / 2;
      g.strokeStyle = r < 165.4 ? '#58758a' : WIRE; g.lineWidth = 1.5; g.beginPath(); g.moveTo(fx + fs + 2, my); g.lineTo(ex, my); g.moveTo(ex, tracks[0]); g.lineTo(ex, tracks[1]);
      for (const y of tracks) { g.moveTo(ex, y); g.lineTo(L.x0 - 4, y); } g.stroke();
      if (r < 84.6) { g.fillStyle = VIS; const run = (ex - fx - fs) + (tracks[1] - tracks[0]) / 2 + (L.x0 - ex); for (let k = 0; k < 3; k++) { const u = ((t / 900 + k / 3) % 1) * run; for (const y of tracks) { let px2, py2; const a = ex - fx - fs, b = Math.abs(y - my); if (u < a) { px2 = fx + fs + u; py2 = my; } else if (u < a + b) { px2 = ex; py2 = my + Math.sign(y - my) * (u - a); } else { px2 = Math.min(L.x0 - 4, ex + u - a - b); py2 = y; } g.fillRect(px2 - 2.5, py2 - 2.5, 5, 5); } } }
      LANES.forEach((lane, i) => {
        const top = L.lanes[i], ty = top + L.track[0], th = L.track[1], n = r < lane.first ? 0 : Math.min(N, Math.floor((r - lane.first) / lane.step + 1e-9) + 1);
        /* name, a key in the colour the charts use for this stack, and the counters */
        g.fillStyle = lane.id; g.fillRect(L.x0, top - L.name * .62, 4, L.name * .7);
        g.fillStyle = TEXT; g.font = FONT(700, L.name); g.fillText(lane.name, L.x0 + 11, top);
        g.font = FONT(400, L.status); g.textAlign = 'right';
        let status;
        if (r < lane.vision) status = [['vision encoder', MUTED]];
        else if (!n) status = [['prefill', MUTED]];
        else if (L.detail) status = [['first token ', MUTED], [`${lane.first} ms`, TEXT], ['   tokens ', MUTED], [`${n} of ${N}`, TEXT], ['   ', MUTED], [lane.rate, TEXT], [' tokens/s', MUTED]];
        else status = [[`${n} of ${N}`, TEXT], ['  ·  ', MUTED], [lane.rate, TEXT], [' tokens/s', MUTED]];
        let sx = L.x1; for (let k = status.length - 1; k >= 0; k--) { const [s, col] = status[k]; g.font = FONT(col === TEXT ? 500 : 400, L.status); g.fillStyle = col; g.fillText(s, sx, top); sx -= g.measureText(s).width; }
        g.textAlign = 'left';
        /* the time line: vision encoder, prefill, then one mark per token */
        g.fillStyle = TRACK; g.beginPath(); g.roundRect(L.x0, ty, L.x1 - L.x0, th, 3); g.fill();
        g.fillStyle = VIS; g.fillRect(X(0), ty, X(Math.min(r, lane.vision)) - X(0), th);
        if (r > lane.vision) { g.fillStyle = PRE; g.fillRect(X(lane.vision) + 1.5, ty, Math.max(0, X(Math.min(r, lane.first)) - X(lane.vision) - 1.5), th); }
        const pitch = X(lane.step) - X(0), w = Math.max(1.5, pitch * .45);
        for (let k = 0; k < n; k++) { const x = X(lane.first + k * lane.step); g.fillStyle = k === n - 1 && r < END ? '#ffffff' : TICK; g.fillRect(x + 1.5, ty + (k === n - 1 ? -2 : 0), w, th + (k === n - 1 ? 4 : 0)); }
        if (r < END) { g.fillStyle = TEXT; g.globalAlpha = .85; g.fillRect(X(r) - 1, ty - 5, 2, th + 10); g.globalAlpha = 1; }
        if (L.detail) {         /* a light time axis under each line */
          g.font = FONT(400, 12.5); g.fillStyle = MUTED; g.textAlign = 'center';
          for (let v = 0; v <= 1000; v += 200) { const x = X(v); g.fillRect(x - .5, ty + th + 2, 1, 4); g.fillText(v ? `${v.toLocaleString('en-US')} ms` : '0', x, ty + th + 19); }
          g.textAlign = 'left';
        }
        /* the answer so far */
        const [dy, fsz, lh, keep] = L.text; g.font = FONT(400, fsz);
        const { lines, newest } = wrap(g, words[lane.key], n, L.x1 - L.x0), shown = lines.slice(-keep);
        shown.forEach((ln, k) => {
          const y = top + dy + k * lh, cut = Math.max(0, Math.min(ln.text.length, newest - ln.start));
          g.fillStyle = SOFT; g.fillText(ln.text.slice(0, cut), L.x0, y);
          if (cut < ln.text.length) { g.fillStyle = r < END ? '#ffffff' : SOFT; g.fillText(ln.text.slice(cut), L.x0 + g.measureText(ln.text.slice(0, cut)).width, y); }
        });
        if (n < N && n > 0 && r < END) {        /* the cursor after the last token */
          const ln = shown[shown.length - 1] || { text: '' }, y = top + dy + (shown.length - 1) * lh;
          g.fillStyle = lane.id; g.fillRect(L.x0 + g.measureText(ln.text).width + 3, y - fsz * .78, 2, fsz * .92);
        }
      });
    }
    function tick(now) {
      if (!playing) return; t += Math.min(60, now - (last || now)); last = now;
      if (t > END * SLOW + HOLD) { if (!loop) { playing = false; t = END * SLOW; draw(); return; } t = 0; }
      draw(); frameId = requestAnimationFrame(tick);
    }
    addEventListener('resize', draw); if (document.fonts) document.fonts.ready.then(draw); draw();
    return { play() { if (!playing) { playing = true; last = 0; frameId = requestAnimationFrame(tick); } }, pause() { playing = false; cancelAnimationFrame(frameId); }, finish() { this.pause(); t = END * SLOW; draw(); }, get playing() { return playing; } };
  }

  /* One decode step: 0.89 GB of weights read from memory, at a measured 101.1 GB/s at best, so 8.8 ms is the floor; our step takes 10.69 ms.
     Each 32-bit word holds eight 4-bit weights; it is unpacked in registers and goes straight into the input of a tensor core.
     The counter fills at our average rate over the step (0.89 GB in 10.69 ms); inside the step some operators read faster than others. */
  const STEP = 10.69, FLOOR = 8.8, GB = 0.89, PACE = 520, REST = 1400;
  const WIDE = { W: 1100, H: 420, clock: [28, 46], mem: [28, 112, 270, 168], reg: [436, 112, 270, 168], ten: [800, 112, 272, 168], bars: [28, 338, 1044], flow: 'right', f: 1 };
  const TALL = { W: 600, H: 905, clock: [16, 44], mem: [16, 126, 568, 120], reg: [16, 372, 568, 120], ten: [16, 618, 568, 100], bars: [16, 790, 568], flow: 'down', f: 1.4 };
  const BLUE = '#338ced', CELL = '#1d3242', READ = '#21486c', WAIT = '#1a2a35';
  function stream(canvas, { from = 0 } = {}) {
    const g = canvas.getContext('2d'); let t = from, last = 0, playing = false, frameId = 0, L = WIDE;
    const label = (s, x, y, size, col = TEXT, weight = 500, align = 'left') => { g.font = FONT(weight, size * L.f); g.fillStyle = col; g.textAlign = align; g.fillText(s, x, y); g.textAlign = 'left'; };
    function draw() {
      const c = canvas.clientWidth || 600; L = c >= 620 ? WIDE : TALL; canvas.style.aspectRatio = `${L.W} / ${L.H}`;
      const d = Math.min(2, devicePixelRatio || 1), px = Math.round(c * d); if (canvas.width !== px || canvas.height !== Math.round(px * L.H / L.W)) { canvas.width = px; canvas.height = Math.round(px * L.H / L.W); }
      g.setTransform(canvas.width / L.W, 0, 0, canvas.width / L.W, 0, 0); g.fillStyle = BG; g.fillRect(0, 0, L.W, L.H); g.textBaseline = 'alphabetic';
      const r = Math.min(t / PACE, STEP), p = r / STEP, word = t / 260, wk = Math.floor(word), wu = word - wk;
      label(`${r.toFixed(2)} ms`, L.clock[0], L.clock[1], 24, TEXT, 500);
      label('into one decode step, slowed down', L.clock[0] + 118 * L.f, L.clock[1], 15, MUTED, 400);
      /* memory: every cell a slice of the weights; all of them are read once per token */
      const [mx, my, mw, mh] = L.mem, cols = L.flow === 'right' ? 30 : 46, rows = L.flow === 'right' ? 15 : 10, cw = mw / cols, ch = mh / rows, done = Math.floor(p * cols * rows);
      label('Memory', mx, my - 30 * L.f, 16, TEXT, 700); label(`${GB} GB of weights, read again for every token`, mx, my - 10 * L.f, 14, MUTED, 400);
      for (let k = 0; k < cols * rows; k++) { const i = k % cols, j = Math.floor(k / cols); g.fillStyle = k < done - 3 ? READ : k <= done + 1 && r < STEP ? BLUE : WAIT; g.fillRect(mx + i * cw + .8, my + j * ch + .8, cw - 1.6, ch - 1.6); }
      /* the flow of 32-bit words, and the word in the registers */
      const [rx, ry, rw, rh] = L.reg, [nx, ny, nw, nh] = L.ten;
      const path = L.flow === 'right' ? [[mx + mw + 8, my + mh / 2], [rx - 8, ry + rh / 2]] : [[mx + mw / 2, my + mh + 8], [rx + rw / 2, ry - 50 * L.f]];
      const path2 = L.flow === 'right' ? [[rx + rw + 8, ry + rh / 2], [nx - 8, ny + nh / 2]] : [[rx + rw / 2, ry + rh + 8], [nx + nw / 2, ny - 50 * L.f]];
      g.strokeStyle = WIRE; g.lineWidth = 2; g.beginPath(); for (const [a, b] of [path, path2]) { g.moveTo(...a); g.lineTo(...b); } g.stroke();
      if (L.flow === 'right') { const mx2 = (path[0][0] + path[1][0]) / 2, my2 = path[0][1]; label('101.1 GB/s', mx2, my2 - 34, 13.5, MUTED, 400, 'center'); label('at most', mx2, my2 - 16, 13.5, MUTED, 400, 'center'); }
      else label('101.1 GB/s at most', path[0][0] + 14, (path[0][1] + path[1][1]) / 2 + 5, 13.5, MUTED, 400);
      if (r < STEP) for (let k = 0; k < 3; k++) {          /* three words in flight, each with its eight 4-bit weights */
        const u = (wu + k / 3) % 1, ww = 31, hh = 10, len = Math.hypot(path[1][0] - path[0][0], path[1][1] - path[0][1]), a = (ww / 2 + 2) / len, v = a + u * (1 - 2 * a);
        const x = path[0][0] + (path[1][0] - path[0][0]) * v, y = path[0][1] + (path[1][1] - path[0][1]) * v, vert = L.flow !== 'right';
        for (let b = 0; b < 8; b++) { g.fillStyle = BLUE; g.globalAlpha = .45 + .55 * ((b * 7 + k * 3 + wk) % 5) / 4; if (vert) g.fillRect(x - hh / 2, y - ww / 2 + b * 4, hh, 3); else g.fillRect(x - ww / 2 + b * 4, y - hh / 2, 3, hh); } g.globalAlpha = 1; }
      label('Registers', rx, ry - 30 * L.f, 16, TEXT, 700); label('one 32-bit word: eight 4-bit weights', rx, ry - 10 * L.f, 14, MUTED, 400);
      g.strokeStyle = '#2c3f4c'; g.lineWidth = 1.5; g.strokeRect(rx, ry, rw, rh);
      const nib = Math.min(26, (rw - 40) / 8 - 4), half = Math.min(L.flow === 'right' ? 28 : 56, (rw - 20) / 8 - 4), w1 = 8 * (nib + 4) - 4, w2 = 8 * (half + 4) - 4, ax = rx + (rw - w1) / 2, bx = rx + (rw - w2) / 2;
      const y1 = ry + rh * .2, y2 = ry + rh * .62, stage = r < STEP ? wu : 1;
      for (let b = 0; b < 8; b++) {
        g.fillStyle = BLUE; g.globalAlpha = .35 + .65 * ((b * 5 + wk * 3) % 7) / 6; g.fillRect(ax + b * (nib + 4), y1, nib, nib * .9); g.globalAlpha = 1;
        const on = stage > .3 + b * .05; g.strokeStyle = on ? '#6f8ea2' : '#22323d'; g.lineWidth = 1; g.beginPath(); g.moveTo(ax + b * (nib + 4) + nib / 2, y1 + nib * .9 + 2); g.lineTo(bx + b * (half + 4) + half / 2, y2 - 3); g.stroke();
        g.fillStyle = on ? '#9fc8f2' : CELL; g.fillRect(bx + b * (half + 4), y2, half, nib * .9);
      }
      label('unpacked to FP16', rx + rw / 2, y2 + nib * .9 + 22 * L.f, 13, MUTED, 400, 'center');
      /* the tensor core takes them as they are: no trip through shared memory */
      label('Tensor cores', nx, ny - 30 * L.f, 16, TEXT, 700); label('the unpacked weights are their input', nx, ny - 10 * L.f, 14, MUTED, 400);
      g.strokeStyle = '#2c3f4c'; g.strokeRect(nx, ny, nw, nh);
      const tcols = 8, tr = 8, tc = Math.min((nh - 20) / tr, (nw - 90) / tcols), tx = nx + 16, tyy = ny + (nh - tc * tr) / 2, fill = r < STEP ? wk % tcols : tcols - 1;
      for (let i = 0; i < tcols; i++) for (let j = 0; j < tr; j++) { g.fillStyle = i < fill || (i === fill && wu > .7) ? '#9fc8f2' : CELL; g.fillRect(tx + i * tc + .7, tyy + j * tc + .7, tc - 1.4, tc - 1.4); }
      g.fillStyle = '#5f7a8c'; label('x', tx + tcols * tc + 14, tyy + tc * tr / 2 + 5, 15, MUTED, 400); for (let j = 0; j < tr; j++) g.fillRect(tx + tcols * tc + 34, tyy + j * tc + .7, tc * .7, tc - 1.4);
      /* the byte counter and the two times */
      const [bx0, by, bw] = L.bars, lw = L.flow === 'right' ? 300 : 0, x0 = bx0 + lw, x1 = bx0 + bw - (L.flow === 'right' ? 150 : 0), xs = v => x0 + v / 11 * (x1 - x0), rowH = 40 * L.f;
      const read = Math.min(GB, GB * p);
      label(`${read.toFixed(2)} of ${GB} GB read`, bx0, by - 22 * L.f, 16, TEXT, 500);
      [[`Memory at 101.1 GB/s the whole time`, FLOOR, '#7d909c', '113.6 tokens/s'], ['Our step', STEP, BLUE, '93.5 tokens/s']].forEach(([name, end, col, rate], k) => {
        const y = by + k * rowH + (L.flow === 'right' ? 0 : 18 * L.f);
        if (L.flow === 'right') label(name, bx0, y + 13, 15, SOFT, 400); else label(name, bx0, y - 6, 14, SOFT, 400);
        g.fillStyle = TRACK; g.fillRect(x0, y, x1 - x0, 16); g.fillStyle = col; g.fillRect(x0, y, xs(Math.min(r, end)) - x0, 16);
        g.fillStyle = TEXT; g.fillRect(xs(end) - 1, y - 4, 2, 24);
        const tx2 = `${end} ms`; if (L.flow === 'right') { label(tx2, xs(end) + 8, y + 13, 14, TEXT, 500); label(rate, bx0 + bw, y + 13, 14, MUTED, 400, 'right'); } else { label(`${tx2} · ${rate}`, bx0 + bw, y - 6, 13, MUTED, 400, 'right'); }
      });
    }
    function tick(now) { if (!playing) return; t += Math.min(60, now - (last || now)); last = now; if (t > STEP * PACE + REST) t = 0; draw(); frameId = requestAnimationFrame(tick); }
    addEventListener('resize', draw); if (document.fonts) document.fonts.ready.then(draw); draw();
    return { play() { if (!playing) { playing = true; last = 0; frameId = requestAnimationFrame(tick); } }, pause() { playing = false; cancelAnimationFrame(frameId); }, finish() { this.pause(); t = STEP * PACE; draw(); }, get playing() { return playing; } };
  }
  window.Edge = { scene, stream };
})();
