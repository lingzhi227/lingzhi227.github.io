/* The charts of the Jetson VLM page, hand-written SVG in the style of ../csl-llm-sdk/page.js. Every number comes from docs/report.md of the
   jetson-vlm repository and appears again in the table under its chart. Colours are the site's categorical slots (../csl-llm-sdk/style.css):
   --ours slot 1, --trt slot 2, --vis slot 3, --pre slot 4, each with its own dark step; --old is the grey of the first version. */
(() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const num = (v, d = 1) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const C = { ours: 'var(--ours)', trt: 'var(--trt)', vis: 'var(--vis)', pre: 'var(--pre)', old: 'var(--old)' };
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

  /* grouped columns: the first version in grey, the tensor-core version in the colour of ours */
  function columns(fig, plot, s, small) {
    const w = small ? 420 : 1000, h = small ? 320 : 360, left = small ? 46 : 58, right = w - 8, top = 26, base = h - 44, gw = (right - left) / s.groups.length, bw = small ? 18 : 24;
    const Y = v => base - v / 100 * (base - top);
    let o = '', bg = '';
    for (const v of [0, 25, 50, 75, 100]) o += `<line x1="${left}" x2="${right}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>` + txt(left - 10, Y(v) + 5, v + '%', '', 'end');
    s.groups.forEach(([name, a, b], i) => {
      const cx = left + gw * (i + .5), x1 = cx - bw - 1, x2 = cx + 1;
      bg += `<rect class="band row" data-i="${i}" x="${left + gw * i + 6}" y="${top - 20}" width="${gw - 12}" height="${base - top + 20}"/>`;
      o += `<path d="${vbar(x1, Y(a), bw, base - Y(a))}" fill="${C.old}"/><path d="${vbar(x2, Y(b), bw, base - Y(b))}" fill="${C.ours}"/>`;
      o += txt(x2 + bw / 2, Y(b) - 8, num(b), 'v', 'middle') + txt(cx, base + 24, name, 'name', 'middle');
    });
    o += `<line x1="${left}" x2="${right}" y1="${base}" y2="${base}" stroke="var(--axis)"/>`;
    s.groups.forEach(([name, a, b], i) => { const cx = left + gw * (i + .5); o += hit(i, left + gw * i + 6, top - 20, gw - 12, base - top + 48, `${name}: first version ${num(a)}%, tensor-core version ${num(b)}%`, [cx + bw + 6, cx - bw - 6, Y(Math.max(a, b)) + 34]); });
    plot.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(s.label)}">${bg}${o}</svg>`;
    legend(fig, [['first version (v1)', C.old, 'box'], ['tensor-core version (v4)', C.ours, 'box']]);
    hover(fig, plot, s.groups.map(([name, a, b]) => [[C.ours, num(b) + '%', `${name}, tensor-core version`], [C.old, num(a) + '%', `${name}, first version`]]));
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

  /* points: time to first token against the number of image tokens, with a crosshair that snaps to the nearest x */
  function points(fig, plot, s, small) {
    const w = small ? 420 : 1000, h = small ? 340 : 370, left = small ? 46 : 58, right = w - (small ? 16 : 30), top = 30, base = h - 50;
    const X = v => left + v / 600 * (right - left), Y = v => base - v / 500 * (base - top);
    let o = '';
    for (const v of [0, 100, 200, 300, 400, 500]) o += `<line x1="${left}" x2="${right}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/>` + txt(left - 10, Y(v) + 5, num(v, 0), '', 'end');
    for (const v of small ? [0, 200, 400, 600] : [0, 100, 200, 300, 400, 500, 600]) o += txt(X(v), base + 22, num(v, 0), '', 'middle');
    o += txt(left, 14, 'ms to the first token', '') + txt((left + right) / 2, h - 6, 'image tokens', '', 'middle');
    o += `<line class="cross" x1="0" x2="0" y1="${top}" y2="${base}" stroke="var(--muted)" stroke-dasharray="3 3" visibility="hidden"/>`;
    for (const [x, y] of s.pts) o += `<circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="${C.ours}" stroke="var(--bg)" stroke-width="2"/>`;
    for (const [x, y, side] of s.labels) o += txt(X(x) + (side === 'left' ? -12 : 12), Y(y) + 5, num(y) + ' ms', 'v', side === 'left' ? 'end' : 'start');
    const xs = [...new Set(s.pts.map(p => p[0]))];
    xs.forEach((x, i) => { const a = i ? (X(xs[i - 1]) + X(x)) / 2 : left, b = i < xs.length - 1 ? (X(x) + X(xs[i + 1])) / 2 : right; const ys = s.pts.filter(p => p[0] === x).map(p => p[1]); o += hit(i, a, top, b - a, base - top, `${x} image tokens: ${ys.map(y => num(y) + ' ms').join(' and ')}`, [X(x) + 8, X(x) - 8, Y(Math.max(...ys)) - 30]); });
    plot.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(s.label)}">${o}</svg>`;
    const cross = plot.querySelector('.cross');
    plot.querySelectorAll('.hit').forEach(r => { const x = X(xs[+r.dataset.i]); const on = () => { cross.setAttribute('x1', x); cross.setAttribute('x2', x); cross.setAttribute('visibility', 'visible'); }, off = () => cross.setAttribute('visibility', 'hidden'); r.addEventListener('pointerenter', on); r.addEventListener('focus', on); r.addEventListener('pointerleave', off); r.addEventListener('blur', off); });
    hover(fig, plot, xs.map(x => s.pts.filter(p => p[0] === x).map(p => [C.ours, num(p[1]) + ' ms', `with ${x} image tokens`])));
  }

  const CHARTS = {
    /* decode, tokens per second after each change; references: TensorRT-Edge-LLM 0.12.1 with an INT4 and with its default FP16 LM head, and 0.89 GB at 101.1 GB/s */
    'decode-steps': [steps, { label: 'Decode speed after each change, in tokens per second, against TensorRT-Edge-LLM and the memory-bandwidth floor', unit: 'tokens/s', d: 1, color: C.ours, domain: [0, 120], ticks: [0, 20, 40, 60, 80, 100, 120], axis: 'tokens per second (higher is better)',
      rows: [['Our start, driven by PyTorch', 57.3], ['One CUDA Graph per token', 78.4], ['Cheaper 4-bit unpacking', 83.2], ['Matrix-vector products on the tensor cores', 89.8], ['Residual + RMSNorm with all loads in flight', 93.5]],
      refs: [{ v: 53.8, color: C.trt, text: 'TensorRT-Edge-LLM, default: 53.8', short: 'default 53.8', tip: 'TensorRT-Edge-LLM, default', row: 1, anchor: 'end' }, { v: 67.4, color: C.trt, text: 'TensorRT-Edge-LLM: 67.4', short: 'TensorRT 67.4', tip: 'TensorRT-Edge-LLM', row: 1, anchor: 'start' }, { v: 113.6, color: 'var(--muted)', text: 'memory-bandwidth floor: 113.6 (8.8 ms)', short: 'floor 113.6', tip: 'memory-bandwidth floor (8.8 ms)', row: 0, anchor: 'end' }] }],
    /* share of the measured DRAM bandwidth (101.1 GB/s) that each matrix-vector product reaches, first version against the tensor-core version */
    'bandwidth': [columns, { label: 'Share of the measured memory bandwidth for each weight matrix, first version against the tensor-core version',
      groups: [['qkv', 76.1, 90.0], ['o_proj', 66.9, 78.1], ['gate_up', 67.4, 92.8], ['down', 73.1, 84.4], ['lm_head', 70.4, 96.7]] }],
    /* GPU time from the vision encoder to the first token after each change; reference: the GPU phases of TensorRT-Edge-LLM */
    'ttft-steps': [steps, { label: 'GPU time from the vision encoder to the first token after each change, in milliseconds, against TensorRT-Edge-LLM', unit: 'ms', d: 1, color: C.ours, domain: [140, 300], ticks: [150, 200, 250, 300], axis: 'GPU time to the first token, ms (lower is better)',
      rows: [['Transformers + PyTorch FP16', 291.8], ['First path on our kernels', 198.3], ['LayerNorm kernel and a tile per shape', 177.4], ['Standalone runtime, fused residual + RMSNorm', 175.5], ['Vision GEMMs tuned against TensorRT’s|compiled kernels, RoPE fused', 165.4], ['Prefill GEMM output through shared memory', 163.4], ['SiLU fused into the gate_up GEMM', 162.4], ['Request inputs on the GPU, no host wait', 161.1]],
      refs: [{ v: 166.1, color: C.trt, text: 'TensorRT-Edge-LLM GPU phases: 166.1', short: 'TensorRT 166.1', tip: 'TensorRT-Edge-LLM GPU phases', row: 0, anchor: 'start' }] }],
    /* the two phases before the first token */
    'phases': [hbars, { label: 'Vision encoder and prefill time, ours against TensorRT-Edge-LLM, in milliseconds', unit: 'ms', d: 1, max: 180, ticks: [0, 50, 100, 150], axis: 'ms',
      legend: [['vision encoder', C.vis, 'box'], ['prefill (ours: prefill and LM head)', C.pre, 'box']],
      rows: [['Ours', [[84.4, C.vis, 'vision encoder', 'var(--on-vis)'], [78.4, C.pre, 'prefill and LM head', 'var(--on-pre)']]], ['NVIDIA TensorRT-Edge-LLM', [[84.6, C.vis, 'vision encoder', 'var(--on-vis)'], [81.5, C.pre, 'prefill', 'var(--on-pre)']]]] }],
    /* one GEMM of the vision encoder, fc2, 784 x 1024 x 4096, in microseconds */
    'gemm': [hbars, { label: 'Time of one vision GEMM, fc2, 784 x 1024 x 4096, in microseconds', unit: 'µs', d: 0, max: 800, ticks: [0, 200, 400, 600, 800], axis: 'microseconds (lower is better)',
      legend: [['Ours', C.ours, 'box'], ['TensorRT-Edge-LLM', C.trt, 'box']],
      rows: [['Ours, same tile as TensorRT', [[790, C.ours, 'ours']]], ['Ours, BK 64, 3 stages', [[714, C.ours, 'ours']]], ['Ours, epilogue loads issued together', [[645, C.ours, 'ours']]], ['TensorRT-Edge-LLM', [[614, C.trt, 'TensorRT-Edge-LLM']]]] }],
    /* time to first token against the number of image tokens */
    'image-tokens': [points, { label: 'Time to first token against the number of image tokens',
      pts: [[100, 115.4], [192, 150.1], [196, 161.2], [294, 237.7], [294, 238.4], [300, 238.0], [588, 499.1]], labels: [[100, 115.4, 'right'], [588, 499.1, 'left']] }]
  };

  for (const [id, [draw, spec]] of Object.entries(CHARTS)) {
    const fig = document.getElementById(id); if (!fig) continue;
    const plot = fig.querySelector('.plot'); let was = null;
    const render = () => { const small = plot.clientWidth < 620; if (small !== was) { was = small; draw(fig, plot, spec, small); } };
    render(); addEventListener('resize', render);
  }
})();
