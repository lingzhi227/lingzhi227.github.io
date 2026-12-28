/* One layer of GPT-OSS-20B in the second layout, step by step: LayerFigure.mount(element). The first layout is in layer.js.
   North is up, as on the machine. Three regions of 361 x 365 processing elements, one below the other, share their KV caches; four layers in each, "wfwf": sliding window, full attention.
   Times: cycles at 749 MHz on a CS-3. Whole layers are measured without marks (run stack-hw-012); their division follows the marks of run stack-hw-015, and what a longer context adds is the cache's. The finest steps are divided by eye.
   Where the positions lie: the generator's own deal (slots of all rows, region that asks x context x region that keeps). */
(() => {
  const us = c => c / 749, WINDOW = [6369, 6442, 6324], FULL = [7426, 9434, 11556];
  const PART = { w: [440, 750, 1179, 1164, 660, 1303, 1092], f: [440, 750, 2276, 1096, 690, 1350, 1098] };
  const CONTEXT = [{ n: 500, label: '500' }, { n: 32000, label: '32,000' }, { n: 129000, label: '129,000' }];
  const DEAL = [[[125, 0, 0], [7892, 108, 0], [19404, 9360, 3486]], [[0, 125, 0], [152, 7740, 108], [8352, 15804, 8094]], [[0, 0, 125], [0, 216, 7784], [3744, 9354, 19152]]], MOST = [[3, 27, 56], [3, 26, 44], [3, 27, 56]];
  const PLACE = [0, 0, 1, 1, 2, 2]; // of the six regions in the order of the layers: which of the three in its stack
  const STEPS = [
    ['The hidden vector goes out', 'From the middle column west and east to all cells of the region. Each cell multiplies it by its part of the weights.'],
    ['Queries, keys and values', 'The partial results run north and south to the middle row and add up on the way.'],
    ['The KV cache', ''],
    ['Back into the hidden vector', 'Out from the middle row, through the weights again, and back to the middle column.'],
    ['Which 4 of 32 experts', 'The three most likely ones are named early. The fourth is chosen after a look at part of the attention result.'],
    ['The experts compute', 'Every cell holds a slice of all 32 experts and reads the chosen ones. The results meet on the middle row.'],
    ['Out and back once more', 'The second half of the experts. The hidden vector is ready for the next layer.']
  ];
  const CACHE = { near: 'Every cell compares the query with the keys that it keeps itself; the sums come back. In a short chat the region at work keeps all of them.', far: 'The queries run on into the other regions of the column. They have nothing else to do and search their part of the cache.', w: 'A layer with a sliding window looks at the last 128 tokens only. They lie in the cells next to the middle row.' };
  const PACE = 310, N = 36, W = 1180, H = 850, S = .74, RL = 361 * S, RS = 365 * S, X0 = 96, Y0 = 20, X1 = 570; // PACE: milliseconds on the screen for one microsecond
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, bump = (d, w) => Math.exp(-d * d / (2 * w * w)), mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
  const CELL = [30, 52, 66], HOT = [255, 176, 64], KV = [90, 190, 255], BG = '#0d161e', LINE = [82, 120, 142];

  function mount(el) {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.classList.add('layerfig');
    el.innerHTML = `<div class="lf-top"><div class="lf-strip" role="group" aria-label="Layer">${[0, 1, 2, 3, 4, 5].map(r => `<span>${[0, 1, 2, 3].map(i => { const l = r * 4 + i; return `<button type="button" data-l="${l}" title="Layer ${l + 1}, ${l % 2 ? 'full attention' : 'sliding window'}" aria-label="Layer ${l + 1}">${l + 1}</button>`; }).join('')}</span>`).join('')}</div><div class="lf-ctx" role="group" aria-label="Length of the context"><b>Context</b>${CONTEXT.map((c, i) => `<button type="button" data-c="${i}">${c.label}</button>`).join('')}<button type="button" class="lf-play">Pause</button></div></div>
<div class="stage six"><canvas role="img" aria-label="Three regions of the wafer that share their KV caches, while one of them computes a layer"></canvas><span class="lab l0"></span><span class="lab l1"></span><span class="lab l2"></span><span class="lab l3">one cell: 32 experts</span><span class="lab l4">one cell: its part of the KV cache</span></div>
<div class="lf-time" aria-hidden="true"><i class="t0"></i><i class="t1">KV cache</i><i class="t2"></i><i class="t3">experts</i><u></u></div><p class="lf-sum"></p>
<ol class="lf-steps">${STEPS.map(s => `<li><b>${s[0]}</b><span>${s[1]}</span></li>`).join('')}</ol>`;
    const q = s => el.querySelector(s), canvas = q('canvas'), g = canvas.getContext('2d'), lis = [...el.querySelectorAll('.lf-steps li')], bars = [...el.querySelectorAll('.lf-time i')], head = q('.lf-time u');
    let layer = 1, ctx = 2, t = 0, last = 0, playing = false, frame = 0, shown = -1, plan; const LONGEST = us(FULL[2]);
    const picks = () => [0, 1, 2, 3].map(i => (layer * 11 + i * 9 + (i * layer) % 5 + 3) % 32);   // four different ones, only as an example
    const setup = () => {
      const f = layer % 2 === 1, p = f ? PART.f : PART.w, sum = p.reduce((a, b) => a + b), scale = (f ? FULL[0] : WINDOW[ctx]) / sum, d = p.map(v => us(v * scale)); let at = 0; if (f) d[2] += us(FULL[ctx] - FULL[0]);
      const me = PLACE[Math.floor(layer / 4)], deal = DEAL[me][ctx];
      plan = { f, me, deal, most: f ? MOST[me][ctx] : 2, cache: d[2], steps: d.map(x => { const s = [at, at + x]; at += x; return s; }), total: at, chosen: picks() }; t = 0; shown = -1;
      [d[0] + d[1], d[2], d[3], d[4] + d[5] + d[6]].forEach((x, i) => { bars[i].style.width = x / LONGEST * 100 + '%'; });
      el.querySelectorAll('[data-l]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.l === layer))); el.querySelectorAll('[data-c]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.c === ctx)));
      [0, 1, 2].forEach(r => { const l = q('.l' + r); l.textContent = r === me ? 'at work' : f && deal[r] ? 'helps with the cache' : 'waits'; l.classList.toggle('on', r === me); });
      lis[2].lastChild.textContent = CACHE[!f ? 'w' : ctx ? 'far' : 'near'];
      q('.lf-sum').innerHTML = `<b>Layer ${layer + 1}, ${f ? 'full attention' : 'sliding window'}:</b> ${plan.total.toFixed(1)} µs, of which <span class="kv">${d[2].toFixed(1)} µs in the KV cache</span> and ${(d[4] + d[5] + d[6]).toFixed(1)} µs for the experts`;
    };
    function draw() {
      const c = canvas.clientWidth || 600, dpr = Math.min(2, devicePixelRatio || 1), px = Math.round(c * dpr); if (canvas.width !== px) { canvas.width = px; canvas.height = Math.round(px * H / W); }
      g.setTransform(canvas.width / W, 0, 0, canvas.width / W, 0, 0); g.fillStyle = BG; g.fillRect(0, 0, W, H);
      let k = plan.steps.findIndex(s => t < s[1]); if (k < 0) k = 6; const [a, b] = plan.steps[k], u = clamp((t - a) / (b - a)), sx = RL / N, sy = RS / N, mid = Y0 + (plan.me + .5) * RS;
      const glow = (i, j) => {
        const out = (d, v, w = .12) => bump(d - v * 1.1, w) + (d < v * 1.1 ? .3 : 0), home = (d, v) => bump(d - (1 - v) * 1.05, .11) + (d < (1 - v) ? .22 : 0);
        if (k === 0 || k === 4) return out(i, u); if (k === 1 || k === 5) return home(j, u); if (k === 3 || k === 6) return u < .5 ? out(j, u * 2) : home(i, u * 2 - 1); return 0;
      };
      const reach = !plan.f ? .36 : Math.max(...plan.deal.map((n, r) => n ? Math.abs(r - plan.me) + .5 : 0)); // in regions, from the middle of the one at work
      for (let r = 0; r < 3; r++) {
        const y0 = Y0 + r * RS, on = r === plan.me, kept = plan.f ? plan.deal[r] / 360 / 56 : 0;
        for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
          const i = Math.abs((x + .5) / N * 2 - 1), j = Math.abs((y + .5) / N * 2 - 1); let col;
          if (k === 2) { const d = Math.abs(y0 + (y + .5) * sy - mid) / RS, here = d <= reach && (plan.f ? kept > 0 : on), v = u < .4 ? u / .4 : u > .6 ? 1 - (u - .6) / .4 : 1, z = here ? .12 + .3 * kept + .85 * bump(d - v * reach, .06) + (u >= .4 && u <= .6 ? .2 + .15 * Math.sin(t * 5 + x * 1.9 + y * 2.7) : 0) : 0; col = mix(CELL, KV, clamp(z)); }
          else col = mix(CELL, HOT, on ? clamp(glow(i, j)) : 0);
          g.fillStyle = col; g.fillRect(X0 + x * sx + .6, y0 + y * sy + .6, sx - 1.2, sy - 1.2);
        }
        const hl = !on ? 0 : k === 0 || k === 4 ? 1 - u : (k === 3 || k === 6) && u > .5 ? u * 2 - 1 : .15, vl = !on ? 0 : k === 1 || k === 5 ? u : k === 2 ? (u < .12 || u > .86 ? 1 : .35) : (k === 3 || k === 6) && u < .5 ? 1 - u * 2 : .1;
        g.fillStyle = mix(LINE, HOT, hl); g.fillRect(X0 + RL / 2 - 1.6, y0 + 1, 3.2, RS - 2); g.fillStyle = mix(LINE, k === 2 ? KV : HOT, vl); g.fillRect(X0, y0 + RS / 2 - 2.2, RL, 4.4);
        g.fillStyle = BG; if (r) g.fillRect(X0, y0 - 1, RL, 2);
      }
      const cx = X0 + RL / 2, z = k === 4 ? 9 + 4 * Math.sin(u * 18) : 5.5; g.fillStyle = k === 4 ? '#fff' : mix(LINE, [255, 255, 255], .5); g.fillRect(cx - z, mid - z, 2 * z, 2 * z);
      /* one cell: its slices of the 32 experts, and its slots of the cache */
      const by = 330, bk = 560;
      for (let e = 0; e < 32; e++) { const p = plan.chosen.indexOf(e), on = p >= 0 && (k > 4 || k === 4 && u > (p < 3 ? .15 : .7)); g.fillStyle = on ? `rgb(${HOT})` : mix(CELL, [60, 92, 110], .5); g.fillRect(X1 + (e % 16) * 35, by + Math.floor(e / 16) * 44, 31, 38); }
      for (let e = 0; e < 96; e++) { const used = plan.f ? e < plan.most : e < 2, now = k === 2 && used && Math.floor(u * 1.02 * plan.most) === e; g.fillStyle = now ? '#fff' : used ? mix(CELL, KV, k === 2 ? .85 : .5) : mix(CELL, [60, 92, 110], .35); g.fillRect(X1 + (e % 32) * 17.5, bk + Math.floor(e / 32) * 30, 14.5, 26); }
      if (k !== shown) { shown = k; lis.forEach((l, i) => l.classList.toggle('on', i === k)); }
      head.style.left = t / LONGEST * 100 + '%';
    }
    const tick = now => { if (!playing) return; t += Math.min(60, now - (last || now)) / PACE; last = now; if (t >= plan.total) { layer = (layer + 1) % 24; setup(); } draw(); frame = requestAnimationFrame(tick); };
    const api = { play() { if (!playing) { playing = true; last = 0; frame = requestAnimationFrame(tick); } q('.lf-play').textContent = 'Pause'; }, pause() { playing = false; cancelAnimationFrame(frame); q('.lf-play').textContent = 'Play'; }, get playing() { return playing; }, draw, show(l, c, step, u) { layer = l; ctx = c; setup(); const s = plan.steps[step]; t = s[0] + (s[1] - s[0]) * u; api.pause(); draw(); } };
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) { layer = +b.dataset.l; setup(); draw(); } else if (b.dataset.c) { ctx = +b.dataset.c; if (layer % 2 === 0) layer = (layer + 1) % 24; setup(); draw(); } else { playing ? api.pause() : api.play(); } });
    setup(); if (still) { t = plan.steps[2][0] + plan.cache * .5; api.pause(); } draw(); addEventListener('resize', draw);
    if (!still) { let wanted = true; new IntersectionObserver(([e]) => { if (e.isIntersecting && wanted) api.play(); else if (!e.isIntersecting) { wanted = playing; api.pause(); } }, { threshold: .15 }).observe(canvas); }
    return api;
  }
  window.LayerFigure = { mount };
})();
