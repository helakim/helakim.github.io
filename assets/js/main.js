// theme toggle, hero image fallback, projects 3x3 (TBD)
(() => {
  const root = document.documentElement;
  const btn = document.getElementById('themeBtn');
  const label = () => { btn.textContent = root.dataset.theme === 'dark' ? '☀ Light' : '☾ Dark'; };
  try { const t = localStorage.getItem('hk-theme'); if (t) root.dataset.theme = t; } catch (e) {}
  label();
  btn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('hk-theme', root.dataset.theme); } catch (e) {}
    label();
  });

  const img = document.getElementById('heroPhoto');
  const markMissing = () => { img.remove(); document.getElementById('home').classList.add('noimg'); };
  if (img.complete && img.naturalWidth === 0) markMissing(); else img.addEventListener('error', markMissing);

  // Projects 3×3: keep TBD cards only, with no detail pages
  const n = 9;
  document.getElementById('projGrid').innerHTML = Array.from({ length: n }, (_, i) => {
    const no = String(i + 1).padStart(2, '0');
    return `<article class="proj">
      <div class="thumb"><span>[thumbnail]</span><span>P-${no}</span></div>
      <div class="body">
        <h3>Project ${no}</h3>
        <p>TBD</p>
        <div><span class="tbd">TBD</span></div>
      </div>
    </article>`;
  }).join('');
})();
