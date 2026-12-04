/* One light or dark state for the whole site. Every page loads this file in its head; light until the visitor chooses dark. */
(() => {
  const KEY = 'lingzhi-color-theme', page = document.documentElement;
  const saved = () => { try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch (_) { return page.dataset.theme || 'light'; } };
  const apply = theme => {
    page.dataset.theme = theme;
    document.querySelectorAll('[data-theme-button]').forEach(b => { const s = `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`; b.setAttribute('aria-label', s); b.title = s; });
  };
  apply(saved());
  document.addEventListener('DOMContentLoaded', () => apply(page.dataset.theme));
  document.addEventListener('click', e => {
    if (!e.target.closest('[data-theme-button]')) return;
    const theme = page.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, theme); } catch (_) {}
    apply(theme);
  });
  addEventListener('storage', e => { if (e.key === KEY || e.key === null) apply(saved()); });   // changed in another tab
  addEventListener('pageshow', e => { if (e.persisted) apply(saved()); });                      // back to a page kept in memory
})();
