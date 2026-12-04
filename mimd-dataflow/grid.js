/* A 64 x 64 matrix product on 4 x 4 processors, really computed with the two schedules of the repository.
   Broadcast: benchmarks/linear_algebra/sdk_examples/mesh_gemm_64x64x64_4x4_vector (docs/contracts/SUMMA.md)
   Shift:     benchmarks/linear_algebra/matrix_algorithms/mesh_cannon_64_4x4_vector (docs/contracts/CANNON-CONTRACT.md)
   C = A B with A = X Q and B = Q^T for a random orthogonal Q, so that the finished C is the picture X. */
(() => {
  const N = 64, P = 4, T = N / P, TAU = 2 * Math.PI;
  const FONT = { M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'] };
  const X = new Float32Array(N * N);
  [['M', 0, 0], ['I', 32, 0], ['M', 0, 32], ['D', 32, 32]].forEach(([c, ox, oy]) => FONT[c].forEach((row, j) => [...row].forEach((v, i) => {
    if (v === '1') for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) X[(oy + 2 + j * 4 + y) * N + ox + 6 + i * 4 + x] = 1;
  })));
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed + .5) / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(TAU * rnd());
  const Q = [];                                               // rows of an orthogonal matrix, by Gram-Schmidt
  for (let i = 0; i < N; i++) {
    let v = Float64Array.from({ length: N }, gauss);
    for (let rep = 0; rep < 2; rep++) for (const q of Q) { let d = 0; for (let j = 0; j < N; j++) d += q[j] * v[j]; for (let j = 0; j < N; j++) v[j] -= d * q[j]; }
    const n = Math.hypot(...v); Q.push(v.map(a => a / n));
  }
  const A = new Float32Array(N * N), B = new Float32Array(N * N);
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { let s = 0; for (let j = 0; j < N; j++) s += X[i * N + j] * Q[k][j]; A[i * N + k] = s; B[k * N + i] = Q[k][i]; }

  /* which block k processor (x, y) multiplies in round r: the whole difference between the two programs */
  const blockOf = { broadcast: (x, y, r) => r, shift: (x, y, r) => (x + y + r) % P };

  const run = mode => {                                       // tiles after every round, each computed only from blocks A[y][k] and B[k][x]
    const C = new Float32Array(N * N), after = [C.slice()];
    for (let r = 0; r < P; r++) {
      for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
        const k = blockOf[mode](x, y, r);
        for (let i = y * T; i < (y + 1) * T; i++) for (let m = k * T; m < (k + 1) * T; m++) { const a = A[i * N + m]; for (let j = x * T; j < (x + 1) * T; j++) C[i * N + j] = Math.fround(C[i * N + j] + a * B[m * N + j]); }
      }
      after.push(C.slice());
    }
    return after;
  };
  const tiles = { broadcast: run('broadcast'), shift: run('shift') };
  const plain = new Float32Array(N * N);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { let s = 0; for (let k = 0; k < N; k++) s = Math.fround(s + A[i * N + k] * B[k * N + j]); plain[i * N + j] = s; }
  const error = mode => { let e = 0; tiles[mode][P].forEach((v, i) => { e = Math.max(e, Math.abs(v - plain[i])); }); return e; };

  const MOVE = 1250, MUL = 950, REST = 260, HOLD = 2600, ROUND = MOVE + MUL + REST, TOTAL = P * ROUND + HOLD;
  const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, clamp = t => Math.min(1, Math.max(0, t));
  const CA = '#5aa9ff', CB = '#ff9a45';

  function grid(canvas, { from = 0, onRound = () => {}, onEnd = () => {} } = {}) {
    const S = 640, M = 40, pitch = (S - 2 * M + 18) / P, cell = pitch - 18, g = canvas.getContext('2d');
    const img = document.createElement('canvas'); img.width = img.height = T; const ig = img.getContext('2d'), id = ig.createImageData(T, T);
    let mode = 'broadcast', t = from * ROUND, last = 0, playing = false, frame = 0, shown = -1, stopAt = Infinity;
    const fit = () => { const w = canvas.clientWidth || 320, d = Math.min(2, devicePixelRatio || 1); if (canvas.width !== Math.round(w * d)) { canvas.width = canvas.height = Math.round(w * d); } g.setTransform(canvas.width / S, 0, 0, canvas.height / S, 0, 0); };
    const px = x => M + x * pitch, slotA = (x, y) => [px(x) + 15, px(y) + cell / 2 + 10], slotB = (x, y) => [px(x) + cell / 2 + 10, px(y) + 15];
    const block = (cx, cy, color, k, alpha = 1) => { g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); g.roundRect(cx - 12, cy - 12, 24, 24, 5); g.fill(); g.fillStyle = '#0d161e'; g.font = '700 16px Roboto, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(k, cx, cy + 1); g.globalAlpha = 1; };
    const line = (x0, y0, x1, y1, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };

    function draw() {
      fit(); g.clearRect(0, 0, S, S); g.fillStyle = '#0d161e'; g.fillRect(0, 0, S, S);
      const r = Math.min(P - 1, Math.floor(t / ROUND)), u = t - r * ROUND, done = t >= P * ROUND;
      const mv = done ? 1 : ease(clamp(u / MOVE)), mul = done ? 1 : clamp((u - MOVE) / MUL);
      for (let i = 0; i < P; i++) { const c = px(i) + cell / 2; line(px(0) + 10, c, px(P - 1) + cell - 10, c, '#24343f', 2); line(c, px(0) + 10, c, px(P - 1) + cell - 10, '#24343f', 2); }
      const before = tiles[mode][r], after = tiles[mode][r + 1];
      for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
        const x0 = px(x), y0 = px(y), k = blockOf[mode](x, y, r), busy = mul > 0 && mul < 1;
        g.fillStyle = busy ? '#1d3242' : '#15222c'; g.strokeStyle = busy ? '#6f8ea2' : '#2c3f4c'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x0, y0, cell, cell, 8); g.fill(); g.stroke();
        for (let j = 0; j < T; j++) for (let i = 0; i < T; i++) {
          const q = (y * T + j) * N + x * T + i, v = clamp((before[q] + (after[q] - before[q]) * mul + .12) / 1.12), o = 4 * (j * T + i);
          id.data[o] = 22 + 226 * v; id.data[o + 1] = 45 + 206 * v; id.data[o + 2] = 60 + 193 * v; id.data[o + 3] = 255;
        }
        ig.putImageData(id, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(img, x0 + 31, y0 + 31, cell - 38, cell - 38);
        for (let b = 0; b < P; b++) {                          // four marks: which products are already in this tile
          let has = false; for (let s = 0; s < r + (mul >= 1 ? 1 : 0); s++) has = has || blockOf[mode](x, y, s) === b;
          g.fillStyle = has ? '#e9f3f8' : '#31444f'; g.beginPath(); g.arc(x0 + 10 + (b % 2) * 9, y0 + 10 + (b >> 1) * 9, 3, 0, TAU); g.fill();
        }
      }
      if (done) return;
      for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) {
        const k = blockOf[mode](x, y, r), [ax, ay] = slotA(x, y), [bx, by] = slotB(x, y);
        if (mode === 'broadcast') {
          const [sx] = slotA(r, y), [, sy] = slotB(x, r), ca = sx + (ax - sx) * mv, cb = sy + (by - sy) * mv;
          if (mv < 1 && x !== r) line(sx, ay, ca, ay, CA + '99', 4);
          if (mv < 1 && y !== r) line(bx, sy, bx, cb, CB + '99', 4);
          block(ca, ay, CA, k); block(bx, cb, CB, k);
        } else if (r === 0) { block(ax, ay, CA, k, mv); block(bx, by, CB, k, mv); }
        else {                                                 // block k came from the right and from below; the first one goes round the ring
          const wx = x === P - 1, wy = y === P - 1, [ox] = slotA(wx ? 0 : x + 1, y), [, oy] = slotB(x, wy ? 0 : y + 1);
          const la = wx ? px(y) + cell + 9 : ay, lb = wy ? px(x) + cell + 9 : bx, ca = ox + (ax - ox) * mv, cb = oy + (by - oy) * mv, lift = Math.min(1, 8 * Math.min(mv, 1 - mv));
          const ya = wx ? ay + (la - ay) * lift : ay, xb = wy ? bx + (lb - bx) * lift : bx;
          if (mv < 1) { line(ox, ya, ca, ya, CA + (wx ? '55' : '99'), wx ? 2 : 4); line(xb, oy, xb, cb, CB + (wy ? '55' : '99'), wy ? 2 : 4); }
          block(ca, ya, CA, k); block(xb, cb, CB, k);
        }
      }
    }
    const tell = () => { const r = t >= P * ROUND ? P : Math.floor(t / ROUND); if (r !== shown) { shown = r; onRound(r, mode); } };
    function tick(now) {
      if (!playing) return;
      t += Math.min(60, now - (last || now)); last = now;
      if (t >= stopAt) { t = stopAt; stopAt = Infinity; playing = false; draw(); tell(); return; }
      if (t >= TOTAL) { t = 0; shown = -1; onEnd(mode); }
      draw(); tell(); frame = requestAnimationFrame(tick);
    }
    const play = () => { if (!playing) { playing = true; last = 0; frame = requestAnimationFrame(tick); } };
    const pause = () => { playing = false; cancelAnimationFrame(frame); };
    addEventListener('resize', draw);
    draw(); tell();
    return {
      play, pause, get playing() { return playing; },
      set(m) { mode = m; t = 0; shown = -1; stopAt = Infinity; draw(); tell(); },
      next() { pause(); const r = t >= P * ROUND ? -1 : Math.floor(t / ROUND + 1e-6); if (r < 0 || t === 0) { t = 0; } const end = (Math.floor(t / ROUND + 1e-6) + 1) * ROUND; stopAt = end >= P * ROUND ? P * ROUND : end - 1; if (t >= stopAt) { t = end >= P * ROUND ? 0 : end; stopAt = Math.min(P * ROUND, (Math.floor(t / ROUND + 1e-6) + 1) * ROUND - 1); } play(); },
      finish() { pause(); t = P * ROUND; draw(); tell(); }
    };
  }
  window.MIMD = { grid, error, rounds: P };
})();
