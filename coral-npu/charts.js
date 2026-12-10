/* The charts of the Coral NPU page: the drawing functions of ../jetson-vlm/charts.js (hand-written SVG), with this page's data.
   Every number comes from docs/report.md of the coral-npu repository and appears again in the table under its chart.
   Colours are the site's categorical slots: --ours slot 1, --off (the official kernels) slot 2, --pack 3, --gemm 4, --req 5. */
(() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const num = (v, d = 1) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const C = { ours: 'var(--ours)', off: 'var(--off)', pack: 'var(--pack)', gemm: 'var(--gemm)', req: 'var(--req)', old: 'var(--old)', muted: 'var(--muted)' };
  const txt = (x, y, s, cls = '', anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}"${cls ? ` class="${cls}"` : ''}>${esc(s)}</text>`;
  const hbar = (x, y, w, h, r = 4) => { r = Math.min(r, w, h / 2); return `M${x},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h - r}A${r},${r} 0 0 1 ${x + w - r},${y + h}H${x}Z`; };
  const vbar = (x, y, w, h, r = 4) => { r = Math.min(r, h, w / 2); return `M${x},${y + h}V${y + r}A${r},${r} 0 0 1 ${x + r},${y}H${x + w - r}A${r},${r} 0 0 1 ${x + w},${y + r}V${y + h}Z`; };
  const legend = (fig, items) => { const el = fig.querySelector('.legend'); if (!el) return; el.replaceChildren(...items.map(([name, color, kind]) => { const s = document.createElement('span'), i = document.createElement('i'); i.style.background = color; if (kind) i.className = kind; s.append(i, name); return s; })); };

  /* one tooltip per figure: the value first, then what it is; filled with textContent */
  function hover(fig, plot, rows) {
    const tip = fig.querySelector('.tip'), marks = [...plot.querySelectorAll('.hit')];
    const show = h => {
      const i = +h.dataset.i; plot.querySelectorAll('.row').forEach(g => g.classList.toggle('on', +g.dataset.i === i));
      tip.replaceChildren(...rows[i].map(([color, value, label]) => { const d = document.createElement('div'), k = document.createElement('i'), b = document.createElement('b'); k.style.background = color; b.textContent = value; d.append(k, b, ' ' + label); return d; }));
      tip.hidden = false; const f = fig.getBoundingClientRect(), svg = plot.querySelector('svg'), q = svg.getBoundingClientRect(), k = q.width / svg.viewBox.baseVal.width;
      const at = v => +h.dataset[v] * k, x0 = q.left - f.left, y0 = q.top - f.top, tw = tip.offsetWidth, th = tip.offsetHeight;
      /* beside the mark, right of it; where there is no room: under its row (over the last row: above it), or for columns left of the mark */
      let left = x0 + at('ax') + 14, top = y0 + at('ay') - th / 2;
      if (left + tw > f.width) {
        if (h.dataset.top) { left = Math.min(Math.max(0, x0 + at('bx') + 10 - tw), f.width - tw); top = y0 + at('bot') + 4; if (top + th > y0 + q.height - 30) top = y0 + at('top') - th - 4; }
        else left = x0 + at('bx') - tw - 14;
      }
      tip.style.left = Math.max(0, left) + 'px'; tip.style.top = Math.max(0, top) + 'px';
    };
    const hide = () => { tip.hidden = true; plot.querySelectorAll('.row.on').forEach(g => g.classList.remove('on')); };
    marks.forEach(h => { h.addEventListener('pointerenter', () => show(h)); h.addEventListener('focus', () => show(h)); h.addEventListener('pointerleave', hide); h.addEventListener('blur', hide); });
  }
  const hit = (i, x, y, w, h, label, [ax, bx, ay], rows = false) => `<rect class="hit" data-i="${i}" data-ax="${ax}" data-bx="${bx}" data-ay="${ay}"${rows ? ` data-top="${y}" data-bot="${y + h}"` : ''} x="${x}" y="${y}" width="${Math.max(1, w)}" height="${Math.max(1, h)}" tabindex="0" role="img" aria-label="${esc(label)}"/>`;

  /* steps: one row per change, a dot at its value, a thin path from step to step (it turns where it cannot cross a value label: down then across when the value grows, across then down when it falls), reference lines across all rows. A "|" in a label breaks it in two lines. */
  function steps(fig, plot, s, small) {
    const n = s.rows.length, w = small ? 420 : 1000, lw = small ? 10 : 372, right = w - (small ? 60 : 84), top = small ? 64 : 58;
    const lines = s.rows.map(([label]) => label.split('|')), tops = [], heights = lines.map(l => small ? 58 + (l.length - 1) * 18 : 40 + (l.length - 1) * 8);
    heights.reduce((at, x, i) => (tops[i] = at, at + x), top); const bottom = tops[n - 1] + heights[n - 1], h = bottom + (small ? 48 : 52);
    const [lo, hi] = s.domain, X = v => lw + (v - lo) / (hi - lo) * (right - lw), Y = i => small ? tops[i] + heights[i] - 18 : tops[i] + heights[i] / 2;
    const name = (i, x, y, anchor) => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="name">${lines[i].map((l, k) => `<tspan x="${x}" dy="${k ? 18 : 0}">${esc(l)}</tspan>`).join('')}</text>`;
    let o = '';
    for (const v of s.ticks) o += `<line x1="${X(v)}" x2="${X(v)}" y1="${top - 4}" y2="${bottom}" stroke="var(--line)"/>` + txt(X(v), bottom + 20, num(v, 0), '', 'middle');
    o += txt(small ? lw : (lw + right) / 2, bottom + 42, s.axis, '', small ? 'start' : 'middle');
    s.rows.forEach((r, i) => o += (small ? name(i, lw, tops[i] + 20, 'start') : name(i, lw - 18, Y(i) + 5 - (lines[i].length - 1) * 9, 'end')));
    const bg = s.rows.map((r, i) => `<rect class="band row" data-i="${i}" x="0" y="${tops[i]}" width="${w}" height="${heights[i]}"/>`).join('');
    for (const r of s.refs) { const y0 = r.row ? 40 : 18; o += `<line x1="${X(r.v)}" x2="${X(r.v)}" y1="${y0 + 6}" y2="${bottom}" stroke="${r.color}" stroke-width="2"/>` + txt(X(r.v) + (r.anchor === 'end' ? -6 : r.anchor === 'start' ? 6 : 0), y0 + (r.anchor === 'middle' ? 0 : 12), small ? r.short : r.text, 'ref', r.anchor); }
    o += `<path d="M${s.rows.map(([, v], i) => (!i ? `${X(v)},${Y(i)}` : v < s.rows[i - 1][1] ? `H${X(v)}V${Y(i)}` : `V${Y(i)}H${X(v)}`)).join('')}" fill="none" stroke="${s.color}" stroke-width="2" stroke-opacity=".45" stroke-linejoin="round"/>`;
    s.rows.forEach(([, v], i) => o += `<circle cx="${X(v)}" cy="${Y(i)}" r="5" fill="${s.color}" stroke="var(--bg)" stroke-width="2"/>` + txt(X(v) + 11, Y(i) + 5, num(v, s.d), 'v'));
    s.rows.forEach(([label, v], i) => o += hit(i, 0, tops[i], w, heights[i], `${label.replace('|', ' ')}: ${num(v, s.d)} ${s.unit}`, [X(v) + 56, X(v) + 56, Y(i)], true));
    plot.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(s.label)}">${bg}${o}</svg>`;
    hover(fig, plot, s.rows.map(([label, v]) => [[s.color, `${num(v, s.d)} ${s.unit}`, label.replace('|', ' ')], ...s.refs.map(r => [r.color, `${num(r.v, s.d)} ${s.unit}`, r.tip])]));
  }

  /* horizontal bars, stacked or single; a label beside or above each bar */
  function hbars(fig, plot, s, small) {
    const n = s.rows.length, w = small ? 420 : 1000, lw = small ? 10 : 280, right = w - (small ? 70 : 90), top = 8, rh = small ? 64 : 50, bh = 24, h = top + n * rh + 48;
    const X = v => lw + v / s.max * (right - lw), by = i => top + i * rh + (small ? 30 : (rh - bh) / 2);
    let o = '', bg = '', tips = [];
    for (const v of s.ticks) o += `<line x1="${X(v)}" x2="${X(v)}" y1="${top}" y2="${top + n * rh}" stroke="var(--line)"/>` + txt(X(v), top + n * rh + 20, num(v, 0), '', 'middle');
    o += txt(small ? lw : (lw + right) / 2, top + n * rh + 42, s.axis, '', small ? 'start' : 'middle');
    const hits = [];
    s.rows.forEach(([label, parts], i) => {
      bg += `<rect class="band row" data-i="${i}" x="0" y="${top + i * rh}" width="${w}" height="${rh}"/>`; o += small ? txt(lw, top + i * rh + 20, label, 'name') : txt(lw - 18, by(i) + bh / 2 + 5, label, 'name', 'end');
      let at = 0; const row = [];
      parts.forEach(([v, color, name, ink], j) => {
        const x = X(at) + (j ? 1 : 0), wd = X(at + v) - X(at) - (j ? 1 : 0) - (j < parts.length - 1 ? 1 : 0), last = j === parts.length - 1;
        o += last ? `<path d="${hbar(x, by(i), wd, bh)}" fill="${color}"/>` : `<rect x="${x}" y="${by(i)}" width="${wd}" height="${bh}" fill="${color}"/>`;
        if (parts.length > 1) o += `<text x="${x + 10}" y="${by(i) + bh / 2 + 5}" class="in" style="fill:${ink}">${esc(num(v, s.d) + ' ' + s.unit)}</text>`;
        row.push([color, `${num(v, s.d)} ${s.unit}`, name]); at += v;
      });
      if (parts.length === 1) o += txt(X(at) + 9, by(i) + bh / 2 + 5, `${num(at, s.d)} ${s.unit}`, 'v');
      hits.push(hit(i, 0, top + i * rh, w, rh, `${label}: ${row.map(r => `${r[2]} ${r[1]}`).join(', ')}`, [X(at) + (parts.length > 1 ? 6 : 70), X(at) + (parts.length > 1 ? 6 : 70), by(i) + bh / 2], true)); tips.push(row);
    });
    plot.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(s.label)}">${bg}${o}${hits.join('')}</svg>`;
    if (s.legend) legend(fig, s.legend);
    hover(fig, plot, tips);
  }


  const CHARTS = {
    /* Conv2D: cycles of the official kernel divided by ours, per layer (12 layers, largest first) */
    'conv-speedup': [hbars, { label: 'Speedup of our Conv2D over the official kernel, per layer', unit: 'x', d: 1, max: 140, ticks: [0, 35, 70, 105, 140], axis: 'times fewer cycles than the official kernel (higher is better)',
      rows: [['10x10x48, 4x4x48, SAME', [[15.6, C.ours, 'speedup']]], ['10x10x48, 4x4x48', [[17.0, C.ours, 'speedup']]], ['10x10x48, 4x4x16 out', [[32.0, C.ours, 'speedup']]], ['10x10x16, 4x4x48 out', [[50.4, C.ours, 'speedup']]],
        ['10x10x48, 4x4x48, stride 2', [[18.5, C.ours, 'speedup']]], ['8x8x32, 4x4x32', [[48.5, C.ours, 'speedup']]], ['8x8x16, 4x4x48 out', [[67.4, C.ours, 'speedup']]], ['10x10x16, 3x3x16, SAME', [[136.4, C.ours, 'speedup']]],
        ['10x10x16, 4x4x16', [[26.4, C.ours, 'speedup']]], ['8x8x16, 3x3x16', [[136.6, C.ours, 'speedup']]], ['8x8x8, 3x3x16, SAME', [[18.6, C.ours, 'speedup']]], ['10x10x16, 4x4x16, stride 2', [[26.8, C.ours, 'speedup']]]] }],
    /* Conv2D: where our cycles go, four layers */
    'conv-split': [hbars, { label: 'Where our Conv2D cycles go, in thousands of cycles', unit: 'K', d: 1, max: 110, ticks: [0, 25, 50, 75, 100], axis: 'thousands of cycles',
      legend: [['pack the activations', C.pack, 'box'], ['matrix product', C.gemm, 'box'], ['requantize', C.req, 'box']],
      rows: [['10x10x48, 4x4x48, SAME', [[54.2, C.pack, 'pack the activations', '#fff'], [33.2, C.gemm, 'matrix product', '#0b0b0b'], [13.9, C.req, 'requantize', '#fff']]],
        ['10x10x48, 4x4x48', [[29.6, C.pack, 'pack the activations', '#fff'], [16.6, C.gemm, 'matrix product', '#0b0b0b'], [6.9, C.req, 'requantize', '#fff']]],
        ['10x10x48, 4x4x16 out', [[29.6, C.pack, 'pack the activations', '#fff'], [8.2, C.gemm, 'matrix product', '#0b0b0b'], [3.1, C.req, 'requantize', '#fff']]],
        ['8x8x32, 4x4x32', [[10.5, C.pack, 'pack the activations', '#fff'], [3.0, C.gemm, 'matrix product', '#0b0b0b'], [2.0, C.req, 'requantize', '#fff']]]] }],
    /* matrix engine GEMM against the limits */
    'vme-limits': [hbars, { label: 'Matrix product on the matrix engine against the limits of the hardware, in multiply-adds per cycle', unit: 'MAC/cycle', d: 1, max: 260, ticks: [0, 50, 100, 150, 200, 250], axis: 'multiply-adds per cycle (higher is better)',
      rows: [['Peak of the 64 PEs', [[256, C.old, 'peak']]], ['Load bound, 4 accumulator tiles', [[204.8, C.old, 'load bound']]], ['Bound with the int32 stores, K = 512', [[177, C.old, 'bound with stores']]],
        ['Ours, 64 x 512 x 64', [[172.5, C.ours, 'ours']]], ['Ours, 128 x 256 x 128 (bound 157)', [[151.0, C.ours, 'ours']]], ['Official kernel, vector unit, 64 x 512 x 64', [[7.42, C.off, 'official kernel']]]] }],
    /* one step of the 32 x 32 block, three schedules */
    'vme-steps': [steps, { label: 'Multiply-adds per cycle of one step of the 32 x 32 block, by schedule', unit: 'MAC/cycle', d: 1, color: C.ours, domain: [0, 260], ticks: [0, 50, 100, 150, 200, 250], axis: 'multiply-adds per cycle (higher is better)',
      rows: [['Load A, load B, then the 4 tile products', 157.5], ['The same with two register buffers', 157.5], ['Next step’s loads before this step’s products', 204.8]],
      refs: [{ v: 256, color: 'var(--muted)', text: 'peak of the PEs: 256', short: 'peak 256', tip: 'peak of the PEs', row: 0, anchor: 'end' }] }],
    /* vector unit GEMM, versions */
    'rvv-steps': [steps, { label: 'Matrix product on the vector unit, 16 x 256 x 256, by version, in multiply-adds per cycle', unit: 'MAC/cycle', d: 2, color: C.ours, domain: [0, 12], ticks: [0, 2, 4, 6, 8, 10, 12], axis: 'multiply-adds per cycle (higher is better)',
      rows: [['4 x 16 tile, small instructions', 2.85], ['B packed, 2 x 32 tile', 4.58], ['A read with a scalar load', 6.91], ['The whole k loop in assembly', 7.16], ['1 x 64 tile, one whole-register load per k-pair', 7.85]],
      refs: [{ v: 7.40, color: C.off, text: 'official kernel: 7.40', short: 'official 7.40', tip: 'official kernel', row: 1, anchor: 'end' }, { v: 11.1, color: 'var(--muted)', text: 'best instruction mix measured: 11.1', short: 'best mix 11.1', tip: 'best instruction mix measured', row: 0, anchor: 'end' }] }]
  };

  for (const [id, [draw, spec]] of Object.entries(CHARTS)) {
    const fig = document.getElementById(id); if (!fig) continue;
    const plot = fig.querySelector('.plot'); let was = null;
    const render = () => { const small = plot.clientWidth < 620; if (small !== was) { was = small; draw(fig, plot, spec, small); } };
    render(); addEventListener('resize', render);
  }
})();
