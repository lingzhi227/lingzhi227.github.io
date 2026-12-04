(() => {
  const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const text = {
    broadcast: ['broadcast=rows_columns', 'In every round one column sends its blocks of A along the rows, and one row sends its blocks of B down the columns. Everybody multiplies the same numbers at the same time. This is known as SUMMA.'],
    shift: ['exchange=cyclic initial_align=host', 'The blocks start on diagonals. In every round each processor passes A to the left and B up, only to its neighbours. Every processor multiplies something different. This is known as Cannon’s algorithm.']
  };
  const buttons = [...document.querySelectorAll('[data-mode]')];
  let mode = 'broadcast', touched = false;
  const grid = MIMD.grid($('#grid'), {
    onRound: r => { $('#round').textContent = r === MIMD.rounds ? 'Done: the sixteen tiles are the result' : `Round ${r + 1} of ${MIMD.rounds}`; },
    onEnd: () => { if (!touched) show(mode === 'broadcast' ? 'shift' : 'broadcast'); }
  });
  function show(m) {
    mode = m; $('#move').textContent = text[m][0]; $('#what').textContent = text[m][1];
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    const e = MIMD.error(m); $('#err').textContent = e ? e.toExponential(1).replace('e-', ' × 10^-') : 'none'; $('#err').innerHTML = $('#err').textContent.replace(/10\^-(\d+)/, '10<sup>&minus;$1</sup>');
    grid.set(m);
  }
  const label = () => { $('#play').textContent = grid.playing ? 'Pause' : 'Play'; };
  buttons.forEach(b => b.addEventListener('click', () => { touched = true; show(b.dataset.mode); if (!still) grid.play(); label(); }));
  $('#play').addEventListener('click', () => { touched = true; grid.playing ? grid.pause() : grid.play(); label(); });
  $('#next').addEventListener('click', () => { touched = true; grid.next(); $('#play').textContent = 'Play'; });
  show(mode);
  if (still) grid.finish(); else {
    let wanted = true;
    new IntersectionObserver(([e]) => { if (e.isIntersecting && wanted) grid.play(); else if (!e.isIntersecting) { wanted = grid.playing; grid.pause(); } label(); }, { threshold: .15 }).observe($('#grid'));
  }
  label();
  /* programs that passed in the SDK simulator, by family: validation/STATUS.md of the repository, 141 in total */
  const families = [['Parts of language models', 54], ['Matrix products', 25], ['FFT', 13], ['Stencils', 12], ['Cholesky, LU and QR', 10], ['Iterative solvers', 9], ['Reductions and broadcasts', 8], ['Sparse products, dot, norm', 7], ['Other fragments', 3]];
  $('#bars').innerHTML = families.map(([n, c]) => `<div><b style="font-weight:400">${n}</b><span><i style="width:${c / 54 * 88}%"></i>${c}</span></div>`).join('');
})();
