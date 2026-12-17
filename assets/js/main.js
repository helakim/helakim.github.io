// theme toggle, hero image fallback, projects 2x3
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

  // Projects 2×3. Set media to an image or GIF path to show it in the card;
  // a GIF plays on repeat when the file itself is saved with an infinite loop.
  const projects = [
    { title: 'Project 01', media: 'assets/images/projects/project-01.webp' },
    { title: 'Project 02', media: 'assets/images/projects/project-02.webp' },
    { title: 'Project 03' },
    { title: 'Project 04' },
    { title: 'Project 05' },
    { title: 'Project 06' },
  ];
  document.getElementById('projGrid').innerHTML = projects.map((p, i) => {
    const no = String(i + 1).padStart(2, '0');
    const thumb = p.media
      ? `<div class="thumb has-media"><img src="${p.media}" alt="${p.title} preview" loading="lazy" decoding="async"></div>`
      : `<div class="thumb"><span>[thumbnail]</span><span>P-${no}</span></div>`;
    return `<article class="proj">
      ${thumb}
      <div class="body">
        <h3>${p.title}</h3>
        <p>TBD</p>
        <div><span class="tbd">TBD</span></div>
      </div>
    </article>`;
  }).join('');
})();
