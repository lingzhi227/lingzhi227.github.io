/* One layer of GPT-OSS-20B on the wafer, step by step: LayerFigure.mount(element).
   Geometry and steps: CSL-LLM-SDK models/gptoss20b/docs/design.md, sections 2, 5 and 6. A region of 361 x 361 processing elements, its KV cache of 44 page rows
   beside it (row 0 nearest), 8 groups of heads. Order of the layers: gen/wafer.py, "wmfm": sliding window, experts, full attention, experts.
   Times: run wafer-hw-003 on a CS-3, cycles at 749 MHz. Measured are whole blocks and, for full attention, the round trip to the cache; what is left of an attention block
   is the same at every context (3,180 to 3,204 cycles). How this rest and the expert block are divided into steps is drawn by eye. */
(() => {
  const us = c => c / 749, REST = us(3190), WINDOW = us(7578) - REST, MOE = us(7130);
  const CONTEXT = [{ n: 896, label: '900', cache: us(4980) }, { n: 32260, label: '32,000', cache: us(10760) }, { n: 130429, label: '130,000', cache: us(22710) }];
  const STEPS = [
    ['The hidden vector goes out', 'From the horizontal line to all 129,600 cells. Each cell multiplies it by its part of the weights.'],
    ['Queries, keys and values', 'The partial results run to the vertical line and add up on the way.'],
    ['The KV cache', ''],
    ['Back into the hidden vector', 'Out from the vertical line, through the weights again, and back to the horizontal line.'],
    ['The router picks 4 of 32 experts', 'The hidden vector goes out again. The element in the centre chooses, and tells every cell.'],
    ['The experts compute', 'Every cell holds a slice of all 32 experts and reads the four chosen ones. The results meet on the vertical line.'],
    ['Out and back once more', 'The second half of the experts. The hidden vector is ready for the next layer.']
  ];
  const CACHE = { f: 'The new key and value are stored. Every filled page compares the query with its own keys and adds up its values; the sums come back.', w: 'A layer with a sliding window looks at the last 128 tokens only. They lie in the three rows nearest to the region.' };
  const SEGS = [[0, 12, 2], [12, 44, 2], [0, 44, 65]], ROWS = 44, COLS = 45, DEPTH = 67, GROUPS = 8, PACE = 310;         // milliseconds on the screen for one microsecond
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, bump = (d, w) => Math.exp(-d * d / (2 * w * w)), mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
  const full = (row, n) => { let at = 0, s = 0; for (const [a, b, k] of SEGS) { const size = COLS * (b - a), u = Math.max(0, Math.min(n - at, size * k)), whole = Math.floor(u / size); if (row >= a && row < b) s += whole + clamp((u - whole * size - (row - a) * COLS) / COLS); at += size * k; } return s / DEPTH; };
  const owner = n => { let at = 0; for (const [a, b, k] of SEGS) { const size = COLS * (b - a); if (n < at + size * k) return [a + Math.floor((n - at) % size / COLS), (n - at) % size % COLS]; at += size * k; } return [0, 0]; };
  const CELL = [30, 52, 66], HOT = [255, 176, 64], POOL = [26, 44, 62], KV = [90, 190, 255], BG = '#0d161e', LINE = [82, 120, 142];
  const W = 1180, H = 620, S = 1.6, X0 = 22, Y0 = 21, RX = X0 + 221 * S + 8, R = 361 * S, N = 36;

  function mount(el) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.classList.add('layerfig');
    el.innerHTML = `<div class="lf-top"><div class="lf-strip" role="group" aria-label="Layer">${[0, 1, 2, 3].map(r => `<span>${[0, 1, 2, 3, 4, 5].map(i => { const l = r * 6 + i; return `<button type="button" data-l="${l}" title="Layer ${l + 1}, ${l % 2 ? 'full attention' : 'sliding window'}" aria-label="Layer ${l + 1}">${l + 1}</button>`; }).join('')}</span>`).join('')}</div><div class="lf-ctx" role="group" aria-label="Length of the context"><b>Context</b>${CONTEXT.map((c, i) => `<button type="button" data-c="${i}">${c.label}</button>`).join('')}<button type="button" class="lf-play">Pause</button></div></div>
<div class="stage"><canvas role="img" aria-label="One region of the wafer and its KV cache while one layer is computed"></canvas><span class="lab lf-a">KV cache</span><span class="lab lf-b">129,600 cells with the weights</span><span class="lab lf-c">one cell: 32 experts</span></div>
<div class="lf-time" aria-hidden="true"><i class="t0"></i><i class="t1">KV cache</i><i class="t2"></i><i class="t3">experts</i><u></u></div><p class="lf-sum"></p>
<ol class="lf-steps">${STEPS.map(s => `<li><b>${s[0]}</b><span>${s[1]}</span></li>`).join('')}</ol>`;
    const q = s => el.querySelector(s), canvas = q('canvas'), g = canvas.getContext('2d'), lis = [...el.querySelectorAll('.lf-steps li')], bars = [...el.querySelectorAll('.lf-time i')], head = q('.lf-time u');
    let layer = 1, ctx = 1, t = 0, last = 0, playing = false, frame = 0, shown = -1, plan;
    const picks = () => new Set([0, 1, 2, 3].map(i => (layer * 11 + i * 9 + (i * layer) % 5 + 3) % 32));   // four different ones, only as an example
    const setup = () => {
      const f = layer % 2 === 1, cache = f ? CONTEXT[ctx].cache : WINDOW, d = [REST * .22, REST * .28, cache, REST * .5, MOE * .24, MOE * .4, MOE * .36]; let at = 0;
      plan = { f, cache, steps: d.map(x => { const s = [at, at + x]; at += x; return s; }), total: at, chosen: picks() }; t = 0; shown = -1;
      const max = REST + CONTEXT[2].cache + MOE; [d[0] + d[1], cache, d[3], MOE].forEach((x, i) => { bars[i].style.width = x / max * 100 + '%'; });
      el.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.l === layer))); el.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.c === ctx)));
      lis[2].lastChild.textContent = CACHE[f ? 'f' : 'w'];
      q('.lf-sum').innerHTML = `<b>Layer ${layer + 1}, ${f ? 'full attention' : 'sliding window'}:</b> ${(REST + cache + MOE).toFixed(1)} µs, of which <span class="kv">${cache.toFixed(1)} µs in the KV cache</span> and ${MOE.toFixed(1)} µs for the experts`;
    };
    function draw() {
      const c = canvas.clientWidth || 600, dpr = Math.min(2, devicePixelRatio || 1), px = Math.round(c * dpr); if (canvas.width !== px) { canvas.width = px; canvas.height = Math.round(px * H / W); }
      g.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0); g.fillStyle = BG; g.fillRect(0, 0, W, H);
      let k = plan.steps.findIndex(s => t < s[1]); if (k < 0) k = 6; const [a, b] = plan.steps[k], u = clamp((t - a) / (b - a)), n = CONTEXT[ctx].n;
      /* the region: 36 x 36 squares of 10 x 10 elements; i is the distance from the horizontal line, j from the vertical one */
      const s = R / N, glow = (i, j) => {
        const out = (d, v, w = .12) => bump(d - v * 1.1, w) + (d < v * 1.1 ? .3 : 0), home = (d, v) => bump(d - (1 - v) * 1.05, .11) + (d < (1 - v) ? .22 : 0);
        if (k === 0 || k === 4) return out(i, u); if (k === 1 || k === 5) return home(j, u); if (k === 3 || k === 6) return u < .5 ? out(j, u * 2) : home(i, u * 2 - 1); return 0;
      };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = Math.abs((y + .5) / N * 2 - 1), j = Math.abs((x + .5) / N * 2 - 1); g.fillStyle = mix(CELL, HOT, clamp(glow(i, j))); g.fillRect(RX + x * s + .8, Y0 + y * s + .8, s - 1.6, s - 1.6); }
      const hl = k === 0 || k === 4 ? 1 - u : (k === 3 || k === 6) && u > .5 ? u * 2 - 1 : .15, vl = k === 1 || k === 5 ? u : k === 2 ? (u < .12 || u > .86 ? 1 : .35) : (k === 3 || k === 6) && u < .5 ? 1 - u * 2 : .1;
      g.fillStyle = mix(LINE, HOT, hl); g.fillRect(RX, Y0 + R / 2 - 2.5, R, 5); g.fillStyle = mix(LINE, k === 2 ? KV : HOT, vl); g.fillRect(RX + R / 2 - 2.5, Y0, 5, R);
      if (k === 4) { const z = 9 + 5 * Math.sin(u * 18); g.fillStyle = '#fff'; g.fillRect(RX + R / 2 - z, Y0 + R / 2 - z, 2 * z, 2 * z); } else { g.fillStyle = mix(LINE, [255, 255, 255], .5); g.fillRect(RX + R / 2 - 6, Y0 + R / 2 - 6, 12, 12); }
      /* from the vertical line to the cache and back: straight across the region */
      if (k === 2 && (u < .12 || u > .86)) { const v = u < .12 ? u / .12 : 1 - (u - .86) / .14, x = RX + R / 2 - v * R / 2; g.fillStyle = `rgb(${KV})`; g.globalAlpha = .75; for (let m = 0; m < GROUPS * 4; m++) g.fillRect(x - 5, Y0 + (m + .5) * R / (GROUPS * 4) - 3, 10, 6); g.globalAlpha = 1; }
      /* the cache: 44 page rows, the nearest one beside the region, in 8 groups */
      const w = 221 * S / ROWS, gh = R / GROUPS, active = plan.f ? (n < 1080 ? 12 : ROWS) : 3, v = k === 2 && u > .1 && u < .9 ? clamp((u - .1) / .78) : -1;
      for (let r = 0; r < ROWS; r++) for (let m = 0; m < GROUPS; m++) {
        let z = plan.f ? (full(r, n) > 0 ? .1 + .45 * full(r, n) : 0) : r < 3 ? .5 : 0;
        if (v >= 0 && r < active) { const go = v * 4 * active, back = (v - .72) / .28 * active, d = active - back; if (v < .25) z += .9 * bump(r - go, 1.3); else if (v < .72) z += .3 + .22 * Math.sin(t * 5 + r * 1.9 + m * 2.7); else z += .9 * bump(r - d, 1.6); if (v > .25 && v < .72 && !plan.f) z += .2; }
        g.fillStyle = mix(POOL, KV, clamp(z)); g.fillRect(X0 + 221 * S - (r + 1) * w + .6, Y0 + m * gh + 1.5, w - 1.2, gh - 3);
      }
      if (v > .06 && v < .5) { const [row, col] = plan.f ? owner(n) : [Math.floor(n % 135 / COLS), n % 135 % COLS]; g.fillStyle = '#fff'; for (let m = 0; m < GROUPS; m++) g.fillRect(X0 + 221 * S - (row + 1) * w - 1, Y0 + m * gh + 4 + col / COLS * (gh - 16), w + 2, 8); }
      /* one cell: its slices of the 32 experts */
      const ex = 1000, ey = 196, cx = RX + R * .86, cy = Y0 + R * .2; g.strokeStyle = '#48606f'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + 8, cy); g.lineTo(ex - 12, ey + 110); g.stroke(); g.strokeRect(cx - 8, cy - 8, 16, 16); g.strokeRect(ex - 12, ey - 12, 172, 252);
      for (let e = 0; e < 32; e++) { const on = k >= 4 && (k > 4 || u > .45) && plan.chosen.has(e); g.fillStyle = on ? `rgb(${HOT})` : mix(CELL, [60, 92, 110], .5); g.fillRect(ex + (e % 4) * 38, ey + Math.floor(e / 4) * 29, 33, 24); }
      if (k !== shown) { shown = k; lis.forEach((l, i) => l.classList.toggle('on', i === k)); }
      head.style.left = t / (REST + CONTEXT[2].cache + MOE) * 100 + '%';
    }
    const tick = now => { if (!playing) return; t += Math.min(60, now - (last || now)) / PACE; last = now; if (t >= plan.total) { layer = (layer + 1) % 24; setup(); } draw(); frame = requestAnimationFrame(tick); };
    const api = { play() { if (!playing) { playing = true; last = 0; frame = requestAnimationFrame(tick); } q('.lf-play').textContent = 'Pause'; }, pause() { playing = false; cancelAnimationFrame(frame); q('.lf-play').textContent = 'Play'; }, get playing() { return playing; }, draw };
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) { layer = +b.dataset.l; setup(); draw(); } else if (b.dataset.c) { ctx = +b.dataset.c; if (layer % 2 === 0) layer = (layer + 1) % 24; setup(); draw(); } else { playing ? api.pause() : api.play(); } });
    setup(); if (still) { t = plan.steps[2][0] + plan.cache * .5; api.pause(); } draw(); addEventListener('resize', draw);
    if (!still) { let wanted = true; new IntersectionObserver(([e]) => { if (e.isIntersecting && wanted) api.play(); else if (!e.isIntersecting) { wanted = playing; api.pause(); } }, { threshold: .15 }).observe(canvas); }
    return api;
  }
  window.LayerFigure = { mount };
})();
