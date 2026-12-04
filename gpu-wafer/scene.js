/* One request on GPUs and a wafer, in three arrangements.
     today    the GPU reads, its KV cache crosses the network between two laboratories, the wafer writes
     direct   Phase 1: both machines on one RDMA link, the cache streams over while the GPU is still reading
     split    Phase 2: several GPUs keep the KV cache, the wafer computes what does not grow, small messages go both ways for every token
   Handoff.scene(canvas, {mode, onState, loop, from}) -> play, pause, finish      Handoff.figure(element, {...}) -> the scene with the two texts below it
   Reading and writing of GPT-OSS-20B run 10 times slower than measured (8,000 tokens in 0.52 s, 200 tokens in 0.097 s); transfers are not to scale, and Phase 2 is a drawing.
   The wafer comes from ../csl-llm-sdk/wafer.js. Its KV cache is drawn where the engine keeps it (CSL-LLM-SDK models/gptoss20b/gen/wafer.py, segs): 44 page rows beside every
   region, the nearest ones first, region after region; brightness is how full a row is. The GPUs are symbols; an A100 uses five of six places for memory. */
(() => {
  const W = 1000, H = 400, KV = '#5aa9ff', HOT = '#ffb040', TOKENS = 8000;
  const TIME = { today: { read: [0, 5200], send: [5200, 8000], write: [8000, 8970], end: 8970 }, direct: { read: [0, 5200], send: [500, 5300], write: [5300, 6270], end: 6270 }, split: { read: [0, 3600], send: [3600, 4200], write: [4200, 9200], end: 9200 } }, HOLD = 3200;
  const SEGS = [[0, 12, 2], [12, 44, 2], [0, 44, 65]], ROWS = 44, COLS = 45, DEPTH = 67;
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const fullness = (row, n) => { let at = 0, s = 0; for (const [a, b, k] of SEGS) { const size = COLS * (b - a), u = Math.max(0, Math.min(n - at, size * k)), whole = Math.floor(u / size); if (row >= a && row < b) s += whole + clamp((u - whole * size - (row - a) * COLS) / COLS); at += size * k; } return s / DEPTH; };

  function scene(canvas, { mode = 'today', onState = () => {}, loop = true, from = 0 } = {}) {
    const g = canvas.getContext('2d'), off = document.createElement('canvas'), o = off.getContext('2d'), T = TIME[mode]; off.width = 660; off.height = 426;
    let t = from, last = 0, playing = false, frame = 0, w = 1.2;
    const part = k => clamp((t - T[k][0]) / (T[k][1] - T[k][0])), during = k => t >= T[k][0] && t < T[k][1];
    const rect = (x, y, a, b, r, fill, stroke, lw = 2) => { g.beginPath(); g.roundRect(x, y, a, b, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } };
    /* a GPU at x, y with scale s: die, five stacks of memory, filled to `full` (0 to 1) */
    function gpu(x, y, s, reading, full, busy, seed) {
      rect(x, y, 290 * s, 276 * s, 14 * s, '#15222c', reading || busy ? '#6f8ea2' : '#2c3f4c'); rect(x + 82 * s, y + 38 * s, 126 * s, 200 * s, 6 * s, '#1d3242');
      for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const on = (reading || busy) && Math.sin(t / 70 + i * 2.1 + j * 3.7 + seed) > (reading ? .1 : .55); g.fillStyle = on ? HOT : '#2b4354'; g.fillRect(x + (90 + i * 22.4) * s, y + (47 + j * 23) * s, 18 * s, 18 * s); }
      for (let k = 0; k < 6; k++) { const a = x + (k < 3 ? 16 : 224) * s, b = y + (38 + (k % 3) * 70) * s; if (k === 5) { rect(a, b, 50 * s, 60 * s, 5 * s, null, '#1f2f3b'); continue; } rect(a, b, 50 * s, 60 * s, 5 * s, '#1b2c38'); const f = clamp(full * 5 - k); g.fillStyle = KV; g.globalAlpha = .9; g.fillRect(a + 5 * s, b + (5 + 50 * (1 - f)) * s, 40 * s, 50 * f * s); g.globalAlpha = 1; }
    }
    function wafer(x, y, a, writing, arrived) {
      const s = a / Wafer.W, b = a * 426 / 660, N = 15; Wafer.draw(o, off.width, off.height, writing ? w : null); g.drawImage(off, x, y, a, b);
      if (arrived !== null) { g.fillStyle = KV; Wafer.regions.forEach((r, k) => { for (let c = 0; c < N; c++) { if (arrived * 4 < k + (c + 1) / N) break; let f = 0, n = 0; for (let q = Math.floor(c * ROWS / N); q < Math.ceil((c + 1) * ROWS / N); q++) { f += fullness(q, TOKENS); n++; } g.globalAlpha = .34 + .6 * f / n; const p = Wafer.P / N, left = r.side < 0 ? r.px + Wafer.P - (c + 1) * p : r.px + c * p; g.fillRect(x + left * s + .4, y + r.y * s, p * s - .8, Wafer.R * s); } }); g.globalAlpha = 1; }
      else { g.setLineDash([7, 6]); for (const r of Wafer.regions) rect(x + r.px * s + 3, y + r.y * s + 3, Wafer.P * s - 6, Wafer.R * s - 6, 4, '#0d161e', '#5d7788', 1.5); g.setLineDash([]); g.fillStyle = '#9db5c4'; g.font = '500 17px Roboto, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const r of Wafer.regions) g.fillText('free', x + (r.px + Wafer.P / 2) * s, y + (r.y + Wafer.R / 2) * s); }
      rect(x - 8, y - 8, a + 16, b + 16, 8, null, writing ? HOT : '#2c3f4c');
    }
    const wire = (x0, x1, y, on, lw) => { g.strokeStyle = on ? '#8fb0c4' : '#2c3f4c'; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); };
    function draw() {
      const c = canvas.clientWidth || 400, d = Math.min(2, devicePixelRatio || 1), px = Math.round(c * d); if (canvas.width !== px) { canvas.width = px; canvas.height = Math.round(px * H / W); }
      g.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0); g.fillStyle = '#0d161e'; g.fillRect(0, 0, W, H);
      const read = part('read'), send = part('send'), write = part('write'), writing = during('write');
      if (mode === 'today') {
        gpu(36, 62, 1, during('read'), read, false, 0); wire(326, 610, 200, during('send'), 3);
        if (during('send')) for (let k = 0; k < 9; k++) { const u = send * 1.9 - k * .105; if (u > 0 && u < 1) rect(326 + u * 270, 190, 20, 20, 4, KV); }
        wafer(618, 82, 352, writing, clamp((send * 1.9 - .1) / 1.8));
      } else if (mode === 'direct') {
        gpu(120, 62, 1, during('read'), read, false, 0); wire(410, 548, 182, during('send'), 5); wire(410, 548, 200, during('send'), 5); wire(410, 548, 218, during('send'), 5);
        if (during('send')) for (let q = 0; q < 3; q++) for (let k = 0; k < 4; k++) { const u = (t / 520 + k / 4 + q * .09) % 1; rect(412 + u * 120, 175 + q * 18, 14, 14, 3, KV); }
        wafer(556, 82, 352, writing, send);
      } else {
        const grow = .72 * read + .2 * write; for (let k = 0; k < 4; k++) gpu(30 + (k % 2) * 160, 46 + Math.floor(k / 2) * 158, .52, during('read'), grow, writing, k * 2.3);
        for (const y of [182, 200, 218]) wire(341, 548, y, during('send') || writing, 4);
        if (during('send') || writing) for (let k = 0; k < 4; k++) { const u = (t / 700 + k / 4) % 1; rect(344 + u * 188, 176, 10, 10, 3, KV); rect(532 - u * 188, 213, 10, 10, 3, HOT); }
        wafer(556, 82, 412, writing, null);
      }
      onState({ read, send, write, reading: during('read'), sending: during('send') || (mode === 'split' && writing), writing, done: t >= T.end });
    }
    function tick(now) {
      if (!playing) return; const dt = Math.min(60, now - (last || now)); last = now; t += dt; if (during('write')) w += dt / 1000 * (mode === 'split' ? 1 : 2.2);
      if (t > T.end + HOLD) { if (!loop) { playing = false; t = T.end; draw(); return; } t = 0; }
      draw(); frame = requestAnimationFrame(tick);
    }
    addEventListener('resize', draw); draw();
    return { play() { if (!playing) { playing = true; last = 0; frame = requestAnimationFrame(tick); } }, pause() { playing = false; cancelAnimationFrame(frame); }, finish() { this.pause(); t = T.end; draw(); }, get playing() { return playing; } };
  }

  /* the scene, three lines about it, what is read and what is written. steps: three pairs [title, text] */
  function figure(el, { mode, steps, left = 'What the GPU reads', right = 'What the wafer writes', label }) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, R = RECORD, N = R.text.length, CODES = /7319.KESTREL|2846.JUNIPER|9053.MARLIN/g, fmt = n => n.toLocaleString('en-US');
    const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), mark = s => esc(s).replace(CODES, '<mark>$&</mark>'), at = [...R.text.matchAll(CODES)].map(m => m.index / N);
    el.innerHTML = `<div class="stage"><canvas role="img" aria-label="${label}"></canvas></div><ol class="way">${steps.map(s => `<li><b>${s[0]}</b><span>${s[1]}</span></li>`).join('')}</ol>
<div class="talk"><div><h3>${left} <span class="n1"></span></h3><div class="map"><i></i>${at.map(a => `<u style="left:${a * 100}%"></u>`).join('')}</div><pre class="in" aria-hidden="true"></pre></div><div><h3>${right} <span class="n2"></span></h3><div class="map out"><i></i></div><pre class="out" tabindex="0"></pre></div></div>`;
    const q = s => el.querySelector(s), li = [...el.querySelectorAll('.way li')], ticks = [...el.querySelectorAll('.map u')], bars = [...el.querySelectorAll('.map i')], a = q('.in'), b = q('.out pre, pre.out'); let r0 = -1, w0 = -1;
    const s = scene(q('canvas'), { mode, onState(x) {
      [x.reading, x.sending, x.writing].forEach((on, i) => li[i].classList.toggle('on', on));
      const r = Math.round(x.read * R.prompt), w = Math.round(x.write * 200);
      if (r !== r0) { r0 = r; const p = Math.round(x.read * N); q('.n1').textContent = `${fmt(r)} of ${fmt(R.prompt)} tokens`; bars[0].style.width = x.read * 100 + '%'; ticks.forEach((k, i) => k.classList.toggle('hit', x.read >= at[i])); a.innerHTML = mark(R.text.slice(Math.max(0, p - 2400), p)); a.scrollTop = a.scrollHeight; }
      if (w !== w0) { w0 = w; q('.n2').textContent = `${w} of 200 tokens`; bars[1].style.width = x.write * 100 + '%'; b.innerHTML = (w ? `<span class="think">${esc(R.think)}</span>\n\n` : '') + mark(R.answer.slice(0, Math.max(0, w - (200 - R.answer.length))).join('')); b.scrollTop = b.scrollHeight; }
    } });
    if (still) s.finish(); else new IntersectionObserver(([e]) => { e.isIntersecting ? s.play() : s.pause(); }, { threshold: .15 }).observe(q('canvas'));
    return s;
  }
  window.Handoff = { scene, figure };
})();
