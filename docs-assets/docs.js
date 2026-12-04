(() => {
  const $ = s => document.querySelector(s), root = document.body.dataset.root || '';
  const menu = $('.menu'), side = $('#side');
  const open = v => { side.classList.toggle('open', v); menu.setAttribute('aria-expanded', String(v)); menu.textContent = v ? 'Close' : 'Menu'; document.body.style.overflow = v ? 'hidden' : ''; };
  menu.onclick = () => open(!side.classList.contains('open'));
  const here = side.querySelector('[aria-current]'); if (here && here.offsetTop > side.clientHeight * .7) side.scrollTop = here.offsetTop - side.clientHeight / 2;
  document.querySelectorAll('.copy').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.closest('.codebox').querySelector('code').innerText); b.textContent = 'Copied'; } catch (_) { b.textContent = 'Not copied'; } setTimeout(() => { b.textContent = 'Copy'; }, 1600); });
  const links = [...document.querySelectorAll('.toc a')], heads = links.map(a => document.getElementById(decodeURIComponent(a.hash.slice(1))));
  if (links.length) { const mark = () => { let i = 0; heads.forEach((h, j) => { if (h && h.getBoundingClientRect().top < 110) i = j; }); links.forEach((a, j) => a.classList.toggle('on', j === i)); }; addEventListener('scroll', mark, { passive: true }); mark(); }
  const q = $('#q'), hits = $('#hits'); let index, at = -1;
  const load = async () => { if (!index) index = await fetch(root + 'search.json').then(r => r.json()).catch(() => []); };
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const find = async () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean); at = -1; if (!words.length) { hits.hidden = true; return; }
    await load();
    const found = index.map(e => { const head = (e[1] + ' ' + e[3]).toLowerCase(), text = e[4].toLowerCase(); let s = 0; for (const w of words) { const h = head.includes(w), t = text.includes(w); if (!h && !t) return null; s += (h ? 6 : 0) + (t ? 1 : 0); } return [s, e]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 8);
    hits.innerHTML = found.length ? found.map(([, e]) => { const i = Math.max(0, e[4].toLowerCase().indexOf(words[0]) - 40); return `<a href="${root}${e[0] ? e[0] + '/' : ''}${e[2] ? '#' + e[2] : ''}">${esc(e[3] || e[1])}<small>${esc(e[3] ? e[1] + ': ' : '')}${i ? '…' : ''}${esc(e[4].slice(i, i + 110))}…</small></a>`; }).join('') : '<p>Nothing found.</p>';
    hits.hidden = false;
  };
  q.oninput = find; q.onfocus = load;
  q.onkeydown = e => { const a = [...hits.querySelectorAll('a')]; if (e.key === 'Escape') { hits.hidden = true; q.blur(); } else if (a.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : a.length - 1)) % a.length; a.forEach((x, i) => x.classList.toggle('on', i === at)); } else if (e.key === 'Enter' && a.length) { location.href = a[Math.max(0, at)].href; } };
  document.addEventListener('click', e => { if (!e.target.closest('.find')) hits.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } if (e.key === 'Escape') open(false); });
})();
