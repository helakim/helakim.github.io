// theme toggle, hero image fallback, projects 2x3 with looping preview videos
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

  // Projects 2×3. A card shows a looping muted video (video + poster) or an image (media), else a placeholder.
  // desc and tags fall back to TBD when left out; fit: 'contain' shows wide media whole instead of cropping it.
  const projects = [
    {
      title: 'Real-Time VLA Inference on Edge Devices',
      desc: "Deploys an end-to-end VLA driving model on an edge device for real-time inference, using quantization, CUDA graph capture and kernel-level optimization. The clip compares the model's inferred trajectory with the ground truth (GT).",
      tags: ['Edge Inference', 'Quantization', 'CUDA Graph'],
      video: 'assets/images/projects/edge-inference.mp4',
      poster: 'assets/images/projects/edge-inference.jpg',
      fit: 'contain', // Wide 1024×380 clip: show it whole instead of cropping.
    },
    {
      title: 'Weather-Conditioned Driving World Model',
      desc: 'Re-renders a real driving clip under rain, snow and fire while keeping the scene layout and vehicle motion, to create rare and adverse-condition data for AV 2.0.',
      tags: ['World Model', 'Video Generation', 'Sim Data'],
      video: 'assets/images/projects/project-01.mp4',
      poster: 'assets/images/projects/project-01.jpg',
    },
    {
      title: 'Real-Time 3D Gaussian Splatting Reconstruction',
      desc: 'Incrementally reconstructs the driving scene as 3D Gaussian splats in real time from multi-camera video, accumulating confidence-filtered geometry frame by frame along the ego trajectory into a dense, photorealistic 3D map.',
      tags: ['3D Gaussian Splatting', 'Scene Reconstruction', 'Real-Time'],
      video: 'assets/images/projects/gaussian-splat.mp4',
      poster: 'assets/images/projects/gaussian-splat.jpg',
    },
    {
      title: 'Attention Query Visualization for E2E Path Planning',
      desc: "Projects the planner's attention queries onto the BEV map as a heatmap during closed-loop driving, showing which agents, lanes and intersection regions the end-to-end path-planning model attends to while it generates each trajectory.",
      tags: ['Interpretability', 'Attention Map', 'Closed-Loop'],
      video: 'assets/images/projects/attention-query.mp4',
      poster: 'assets/images/projects/attention-query.jpg',
      fit: 'contain', // Square 4-panel clip: keep the heatmap panel in view.
    },
    {
      title: 'E2E Planning Trajectory Visualization',
      desc: "Projects the ego vehicle's future trajectory onto front-camera frames from real-vehicle logs, used to build and check targets for end-to-end planning with VLM/VLA models.",
      tags: ['E2E Planning', 'VLA', 'Real-Vehicle Data'],
      video: 'assets/images/projects/project-02.mp4',
      poster: 'assets/images/projects/project-02.jpg',
    },
    {
      title: 'E2E Planning from LiDAR Perception and HD Maps',
      desc: 'Plans the ego trajectory end to end from LiDAR perception outputs (3D boxes of tracked vehicles and pedestrians) fused with vectorized HD-map lanes, route and crosswalk polygons in BEV, validated across four urban intersection scenarios.',
      tags: ['LiDAR Perception', 'HD Map', 'E2E Planning'],
      video: 'assets/images/projects/lidar-hdmap-planning.mp4',
      poster: 'assets/images/projects/lidar-hdmap-planning.jpg',
      fit: 'contain',
    },
  ];
  const grid = document.getElementById('projGrid');
  grid.innerHTML = projects.map((p, i) => {
    const no = String(i + 1).padStart(2, '0');
    let thumb = `<div class="thumb"><span>[thumbnail]</span><span>P-${no}</span></div>`;
    if (p.video) {
      thumb = `<div class="thumb has-media${p.fit === 'contain' ? ' fit-contain' : ''}"><video src="${p.video}" poster="${p.poster || ''}" muted loop playsinline autoplay preload="none" aria-label="${p.title} preview"></video></div>`;
    } else if (p.media) {
      thumb = `<div class="thumb has-media"><img src="${p.media}" alt="${p.title} preview" loading="lazy" decoding="async"></div>`;
    }
    return `<article class="proj">
      ${thumb}
      <div class="body">
        <h3>${p.title}</h3>
        <p>${p.desc || 'TBD'}</p>
        <div class="tags">${(p.tags || ['TBD']).map((t) => `<span class="tbd">${t}</span>`).join('')}</div>
      </div>
    </article>`;
  }).join('');

  // Play preview videos only while they are on screen; with reduced motion, show the poster and controls instead.
  const videos = grid.querySelectorAll('video');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    videos.forEach((v) => { v.autoplay = false; v.controls = true; v.pause(); });
  } else {
    const vio = new IntersectionObserver((entries) => entries.forEach(({ target: v, isIntersecting }) => {
      if (isIntersecting) v.play().catch(() => {}); else v.pause();
    }), { rootMargin: '200px 0px' });
    videos.forEach((v) => vio.observe(v));
  }
})();
