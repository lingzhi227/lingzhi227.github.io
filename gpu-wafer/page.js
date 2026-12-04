(() => {
  const $ = s => document.querySelector(s), fmt = n => n.toLocaleString('en-US'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), mark = s => esc(s).replace(/7319.KESTREL|2846.JUNIPER|9053.MARLIN/g, '<mark>$&</mark>');
  /* one request on two machines */
  const Q = { chat_lisbon: 'I have one free afternoon in Lisbon. What should I do, and in what order?', long: 'The text above contains three laboratory notes, each giving the access code of a room. List every room with its code. Then summarise in four sentences what the text says about the with statement.' };
  let key = 'long_32000', step = -1;
  const steps = [...document.querySelectorAll('.way li')], answer = $('#answer');
  const write = u => { const a = ANSWERS[key], n = a.answer.length, all = 200 - n, k = Math.round(u * 200); $('#count').textContent = `${k} of 200 tokens`; answer.innerHTML = (k ? `<span class="think">${esc(a.think)}</span>\n\n` : '') + mark(a.answer.slice(0, Math.max(0, k - all)).join('')); answer.scrollTop = answer.scrollHeight; };
  const scene = Handoff.scene($('#scene'), { onStep(s, u) { if (s !== step) { step = s; steps.forEach((l, i) => l.classList.toggle('on', i === s)); if (s < 2) write(0); $('#same').hidden = s < 3; } if (s >= 2) write(s > 2 ? 1 : u); if (s === 0) $('#read').textContent = fmt(Math.round(u * ANSWERS[key].prompt)); else if ($('#read').textContent !== fmt(ANSWERS[key].prompt)) $('#read').textContent = fmt(ANSWERS[key].prompt); } });
  const label = () => { $('#play').textContent = scene.playing ? 'Pause' : 'Play'; };
  const pick = k => { key = k; step = -1; const a = ANSWERS[k]; $('#mb').textContent = fmt(a.mb); $('#speed').textContent = fmt(a.speed); $('#question').textContent = k === 'chat_lisbon' ? Q[k] : Q.long; $('#codes').hidden = k === 'chat_lisbon'; document.querySelectorAll('[data-key]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.key === k))); scene.restart(); };
  document.querySelectorAll('[data-key]').forEach(b => { b.onclick = () => { pick(b.dataset.key); if (still) scene.finish(); else scene.play(); label(); }; });
  $('#play').onclick = () => { scene.playing ? scene.pause() : scene.play(); label(); };
  pick(key);
  if (still) scene.finish(); else { let wanted = true; new IntersectionObserver(([e]) => { if (e.isIntersecting && wanted) scene.play(); else if (!e.isIntersecting) { wanted = scene.playing; scene.pause(); } label(); }, { threshold: .15 }).observe($('#scene')); }
  label();
  /* line charts: microseconds against the length of the context */
  const chart = (el, S, top, unit, name) => {
    const box = $(el), draw = () => {
      const small = box.clientWidth < 620, w = small ? 400 : 1000, h = small ? 280 : 360, l = small ? 44 : 60, r = small ? 14 : 250, t = 12, b = 46, X = v => l + v / 131072 * (w - l - r), Y = v => h - b - v / top * (h - t - b); let s = '';
      for (let v = 0; v <= top; v += unit) s += `<line x1="${l}" x2="${w - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l - 10}" y="${Y(v) + 5}" text-anchor="end">${fmt(v)}</text>`;
      for (const v of small ? [0, 65536, 131072] : [0, 32768, 65536, 98304, 131072]) s += `<text x="${X(v)}" y="${h - b + 22}" text-anchor="middle">${v ? Math.round(v / 1024) + 'K' : 0}</text>`;
      s += `<text x="${(l + w - r) / 2}" y="${h - 4}" text-anchor="middle">Context, tokens</text>`;
      S.forEach(q => { s += `<polyline fill="none" stroke="${q.c}" stroke-width="2.5" stroke-linejoin="round" points="${q.d.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>`; q.d.forEach(p => { s += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="5" fill="${q.c}" stroke="var(--bg)" stroke-width="2"><title>${q.n}, ${fmt(p[0])} tokens: ${fmt(p[1])} µs</title></circle>`; }); const e = q.d[q.d.length - 1]; if (!small) s += `<text class="name" x="${X(e[0]) + 13}" y="${Y(e[1]) + 5 + (q.dy || 0)}">${q.n}</text>`; });
      box.innerHTML = `<div class="legend">${S.map(q => `<span><i style="background:${q.c}"></i>${q.n}</span>`).join('')}<span style="color:var(--muted)">microseconds</span></div><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${name}">${s}</svg>`;
    };
    draw(); let was = box.clientWidth < 620; addEventListener('resize', () => { const now = box.clientWidth < 620; if (now !== was) { was = now; draw(); } });
  };
  const us = c => Math.round(c / 74.9) / 10;                  // cycles at 749 MHz
  /* GPT-OSS-20B on a CS-3, run wafer-hw-003: time stamps inside the wafer, median of 360 processing elements */
  const at = [896, 8257, 32260, 64377, 130429], col = v => at.map((x, i) => [x, us(v[i])]);
  chart('#grow', [{ n: 'Full attention', c: 'var(--s1)', d: col([8164, 10096, 13950, 18429, 25914]) }, { n: 'Sliding-window attention', c: 'var(--s2)', dy: -9, d: col([7582, 7578, 7578, 7578, 7578]) }, { n: 'Mixture of experts', c: 'var(--s3)', dy: 13, d: col([7130, 7131, 7132, 7131, 7134]) }], 40, 10, 'Time of one block against the context: only full attention grows');
  /* one GPT-OSS-20B layer on an A100 40 GB, one conversation: g2-cuda-40-003 and g2-scan-40-002 */
  const ctx = [1024, 2048, 4096, 8192, 16384, 32768, 44352, 65536, 131072], c2 = v => ctx.map((x, i) => [x, v[i]]);
  chart('#scan', [{ n: 'PyTorch, as a CUDA graph', c: 'var(--s2)', d: c2([29, 32, 43, 95, 177, 331, 440, 656, 1366]) }, { n: 'My CUDA kernel', c: 'var(--s1)', d: c2([28, 30, 31, 46, 67, 105, 113, 177, 296]) }], 1500, 500, 'Time to read the KV cache of one layer on an A100: 1,366 microseconds in PyTorch and 296 with my kernel at 131,072 tokens');
})();
