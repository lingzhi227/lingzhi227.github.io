const $ = s => document.querySelector(s), fmt = n => n.toLocaleString('en-US');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/* wafer animation */
(() => {
  const c = $('#wafer'), x = c.getContext('2d'), b = $('#play'), labs = [...document.querySelectorAll('.lab.r')];
  let t = 0.1, last = 0, run = !still;
  const paint = () => { const s = Wafer.draw(x, c.width, c.height, t); $('#step').textContent = s.step; labs.forEach(l => l.classList.toggle('on', +l.dataset.r === s.region)); };
  const tick = n => { if (run) { t += Math.min(0.05, (n - last) / 1000); paint(); } last = n; requestAnimationFrame(tick); };
  b.textContent = run ? 'Pause' : 'Play'; b.onclick = () => { run = !run; b.textContent = run ? 'Pause' : 'Play'; };
  paint(); requestAnimationFrame(tick);
})();
/* the two views: the whole wafer, or one layer */
(() => {
  const bs = [...document.querySelectorAll('[data-view]')]; let fig;
  bs.forEach(b => { b.onclick = () => { bs.forEach(x => x.setAttribute('aria-pressed', String(x === b))); const one = b.dataset.view === 'layer'; $('.wafer').hidden = one; $('#layer').hidden = !one; if (one && !fig) fig = LayerFigure.mount($('#layer div')); else if (fig) fig.draw(); }; });
})();
/* replay of a recorded answer (models/gptoss20b/evidence/service-acceptance/chat1.txt, turn 2) */
(() => {
  const TEXT = "Provide function and explanation.\n\n```python\ndef merge_sorted_lists(a, b):\n    \"\"\"\n    Merge two already‑sorted lists `a` and `b` into a single sorted list.\n    The function runs in O(len(a)+len(b)) time and uses O(len(a)+len(b)) extra space.\n\n    Parameters\n    ----------\n    a : list\n        First sorted list.\n    b : list\n        Second sorted list.\n\n    Returns\n    -------\n    list\n        A new list containing all elements from `a` and `b` in sorted order.\n    \"\"\"\n    i, j = 0, 0          # indices for a and b\n    merged = []\n\n    # Walk through both lists, picking the smaller current element each time\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            merged.append(a[i])\n            i += 1\n        else:\n            merged.append(b[j])\n            j += 1\n\n    # One list may have leftovers; extend the result with them\n    if i < len(a):\n        merged.extend(a[i:])\n    if j < len(b):\n        merged.extend(b[j:])\n\n    return merged\n```\n\n**Explanation**\n\nThe function uses two pointers (`i` for list `a`, `j` for list `b`).  \nAt each step it compares the current elements and appends the smaller one to the result, then advances the corresponding pointer.  \nWhen one list is exhausted, the remaining elements of the other list are already sorted, so we simply append them.  \nThis linear‑time merge is the core of algorithms like merge sort.", TOK = 348, SECS = 0.154;
  const A = $('#ra'), B = $('#rb'); let id = 0;
  const show = (el, lab, frac, secs) => { el.textContent = TEXT.slice(0, Math.round(TEXT.length * frac)); el.scrollTop = el.scrollHeight; lab.textContent = `${Math.round(TOK * frac)} tokens, ${secs.toFixed(2)} s`; };
  const full = () => { show(A, $('#ca'), 1, SECS); show(B, $('#cb'), 1, TOK / 100); A.scrollTop = B.scrollTop = 0; };
  const play = slow => { const me = ++id, t0 = performance.now(); const f = now => { if (me !== id) return; const s = (now - t0) / 1000 / slow; show(A, $('#ca'), Math.min(1, s / SECS), Math.min(s, SECS)); show(B, $('#cb'), Math.min(1, s / (TOK / 100)), Math.min(s, TOK / 100)); if (s < TOK / 100) requestAnimationFrame(f); }; requestAnimationFrame(f); };
  $('#go').onclick = () => play(1); $('#slow').onclick = () => play(10); full();
  if (!still && 'IntersectionObserver' in window) { const o = new IntersectionObserver(e => { if (e[0].isIntersecting) { o.disconnect(); play(1); } }, { threshold: 0.6 }); o.observe($('.replay')); }
})();
/* decoding speed against prompt length */
(() => {
  /* tokens per second after a prompt of so many tokens; the third value 1 means that the answer has not been compared with the exact reference yet
     gpt-oss: models/gptoss20b/docs/results.md, wafer-hw-005; Qwen3.8: models/qwen38/docs/results.md, rc3; DeepSeek: README, walk of the public code, 2026-12-22; Gemma 4: public README, version 2 with the drafter, run walk-version-2, 2026-12-22;
     Muse Glimmer: public docs/results.md, wafer-hw-010, column "As the service runs"; Qwen4: public README, third release, wafer-hw-019 with drafts; the first point is always the chat question, for Qwen3.8 the mean below position 1,000; Inkling 2 Mini: public docs/results.md, walk-release-r1, with guesses (200K point 823 left out: the axis ends at 130K) */
  const S = [
    { n: 'GPT-OSS-20B, new', c: 'var(--s1)', d: [[85, 4154], [8000, 3957], [32000, 3655], [64000, 3472], [130000, 3237]] }, // whole-hw-102, CS-3 wse002-cs-sy01, 28 December 2026
    { n: 'GPT-OSS-20B, first', c: 'var(--s1)', dash: '6 5', d: [[85, 2199], [8000, 2195], [32000, 1961], [64000, 1902], [130000, 1632]] },
    { n: 'Muse Glimmer 30B', c: 'var(--s4)', d: [[112, 1694], [7979, 2083], [31981, 1991], [63996, 1893], [130583, 1517]] },
    { n: 'Gemma 4 26B', c: 'var(--s5)', d: [[31, 3359], [8000, 3476], [32000, 2938], [64000, 2836], [130000, 2116]] },
    { n: 'DeepSeek-V2-Lite', c: 'var(--s2)', d: [[25, 1980], [8000, 1866], [16000, 1723], [32000, 1704], [64000, 1115], [130000, 811]] },
    { n: 'Qwen4-35B-A3B', c: 'var(--s6)', d: [[41, 1231], [8000, 1627], [32000, 1649], [64000, 1524], [100000, 1545]] },
    { n: 'Inkling 2 Mini', c: 'var(--s7)', d: [[34, 849], [7638, 1113], [31738, 1105], [63908, 1027], [129772, 942]] },
    { n: 'Qwen3.8-27B', c: 'var(--s3)', d: [[1000, 1052], [40417, 568]] }
  ];
  const draw = () => {
  const small = $('#line').clientWidth < 620, w = small ? 400 : 1000, h = small ? 340 : 440, l = small ? 46 : 56, r = small ? 14 : 166, t = 14, b = 46, X = v => l + v / 130000 * (w - l - r), Y = v => h - b - v / 4500 * (h - t - b);
  let g = ''; for (const v of [0, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500]) g += `<line x1="${l}" x2="${w - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${l - 10}" y="${Y(v) + 5}" text-anchor="end">${fmt(v)}</text>`;
  for (const v of small ? [0, 64000, 130000] : [0, 32000, 64000, 96000, 130000]) g += `<text x="${X(v)}" y="${h - b + 22}" text-anchor="middle">${v ? v / 1000 + 'K' : 0}</text>`;
  g += `<text x="${(l + w - r) / 2}" y="${h - 4}" text-anchor="middle">Prompt length, tokens</text>`;
  S.forEach(s => { g += `<polyline fill="none" stroke="${s.c}" stroke-width="2.5" stroke-linejoin="round" stroke-dasharray="${s.dash || 'none'}" points="${s.d.map(p => X(p[0]) + ',' + Y(p[1])).join(' ')}"/>`; s.d.forEach(p => g += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="5" fill="${p[2] ? 'var(--bg)' : s.c}" stroke="${p[2] ? s.c : 'var(--bg)'}" stroke-width="2"/>`); });
  /* names at the line ends: at least 19 units apart at the right edge, below the point where a line ends earlier */
  if (!small) { let last = -99; S.map(s => ({ n: s.n, e: s.d[s.d.length - 1] })).sort((a, b) => b.e[1] - a.e[1]).forEach(({ n, e }) => { const edge = e[0] > 120000, y = edge ? Math.max(Y(e[1]) + 5, last + 19) : Y(e[1]) + 24; if (edge) last = y; g += `<text class="name" x="${edge ? X(130000) + 14 : X(e[0])}" y="${y}"${edge ? '' : ' text-anchor="middle"'}>${n}</text>`; }); }
  $('#line').innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Decoding speed in tokens per second against prompt length for seven models">${g}<line id="cross" y1="${t}" y2="${h - b}" stroke="var(--muted)" stroke-dasharray="3 3" visibility="hidden"/></svg>`;
  $('#legend').innerHTML = S.map(s => `<span><i style="background:${s.dash ? `repeating-linear-gradient(90deg,${s.c} 0 4px,transparent 4px 7px)` : s.c}"></i>${s.n}</span>`).join('') + '<span style="color:var(--muted)">tokens per second</span>';
  const pts = S.flatMap(s => s.d.map(p => ({ s, x: p[0], y: p[1] }))), svg = $('#line svg'), tip = $('#tip'), cross = $('#cross');
  svg.addEventListener('pointermove', e => { const q = svg.getBoundingClientRect(), k = w / q.width, mx = (e.clientX - q.left) * k; const near = pts.reduce((a, p) => Math.abs(X(p.x) - mx) < Math.abs(X(a.x) - mx) ? p : a), same = pts.filter(p => Math.abs(X(p.x) - X(near.x)) < 6); cross.setAttribute('x1', X(near.x)); cross.setAttribute('x2', X(near.x)); cross.setAttribute('visibility', 'visible');
    tip.innerHTML = same.map(p => `<i style="background:${p.s.c}"></i>${p.s.n}, ${fmt(p.x)} tokens: <b>${fmt(p.y)}</b>/s${p.s.d.find(q => q[0] === p.x)[2] ? ', answer not compared yet' : ''}`).join('<br>'); tip.hidden = false; const left = X(near.x) / k + 14; tip.style.left = Math.max(0, Math.min(left, q.width - tip.offsetWidth)) + 'px'; tip.style.top = '60px'; });
  svg.addEventListener('pointerleave', () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); });
  };
  draw(); let was = $('#line').clientWidth < 620; addEventListener('resize', () => { const now = $('#line').clientWidth < 620; if (now !== was) { was = now; draw(); } });
  const rows = [['Short', 0, 1500], ['8,000', 7000, 9000], ['16,000', 15000, 17000], ['32,000', 31000, 33000], ['40,417', 40000, 41000], ['64,000', 63000, 65000], ['100,000', 99000, 101000], ['130,000', 129000, 131000]];
  $('#nums').innerHTML = '<thead><tr><th>Prompt tokens</th>' + S.map(s => `<th>${s.n}</th>`).join('') + '</tr></thead><tbody>' + rows.map(([n, lo, hi]) => `<tr><td>${n}</td>` + S.map(s => { const p = s.d.find(q => q[0] >= lo && q[0] <= hi); return `<td>${p ? fmt(p[1]) + (p[2] ? '*' : '') : ''}</td>`; }).join('') + '</tr>').join('') + '</tbody>' + (S.some(s => s.d.some(p => p[2])) ? '<tfoot><tr><td colspan="9">* answer not compared with the reference yet</td></tr></tfoot>' : '');
})();
