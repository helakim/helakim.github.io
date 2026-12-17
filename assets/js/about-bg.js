// About background: an animated LiDAR-style point cloud (three.js + anime.js).
// Libraries load only when the About section comes near the viewport,
// and rendering stops while it is off screen.
const section = document.getElementById('about');
const canvas = section && section.querySelector('.about-bg');

if (canvas) {
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    start().catch(() => canvas.remove()); // No WebGL or CDN unreachable: keep the plain section.
  }, { rootMargin: '300px 0px' });
  io.observe(section);
}

async function start() {
  const [THREE, { createTimeline, stagger, random }, { getInstances }] = await Promise.all([
    import('three'),
    import('animejs'),
    import('animejs/adapters/three'),
  ]);

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const small = () => section.clientWidth < 720;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 1, 2000);
  camera.position.set(0, 150, -190);
  camera.lookAt(0, 0, 60);

  // Build the cloud: ground scan rings, lane edges and a few objects, in decimetres around the ego car.
  const pts = buildCloud(small() ? 1400 : 3400);
  const N = pts.length;

  const geo = new THREE.OctahedronGeometry(0.75, 0);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false });
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  const m = new THREE.Matrix4();
  pts.forEach((p, i) => mesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
  mesh.instanceMatrix.needsUpdate = true;

  const group = new THREE.Group();
  group.add(mesh);
  scene.add(group);

  // Colour by distance like a LiDAR intensity map, using the theme's accent colours.
  const paint = () => {
    const css = getComputedStyle(document.documentElement);
    const near = new THREE.Color(css.getPropertyValue('--accent').trim());
    const far = new THREE.Color(css.getPropertyValue('--muted').trim());
    const obj = new THREE.Color(css.getPropertyValue('--accent-2').trim());
    const c = new THREE.Color();
    pts.forEach((p, i) => {
      if (p.obj) c.copy(obj);
      else c.copy(near).lerp(far, Math.min(Math.hypot(p.x, p.z) / 230, 1));
      mesh.setColorAt(i, c);
    });
    mesh.instanceColor.needsUpdate = true;
    mat.opacity = document.documentElement.dataset.theme === 'dark' ? 0.85 : 0.7;
  };
  paint();
  new MutationObserver(() => { paint(); draw(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Fit the canvas; on wide screens shift the cloud right, away from the text column.
  const resize = () => {
    const w = section.clientWidth, h = section.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (small()) camera.clearViewOffset();
    else camera.setViewOffset(w, h, -w * 0.24, 0, w, h);
    camera.updateProjectionMatrix();
    draw();
  };
  const draw = () => renderer.render(scene, camera);
  new ResizeObserver(resize).observe(section);
  resize();

  // Points drift along x and settle back, each at its own random moment.
  const parts = getInstances(mesh);
  const tl = createTimeline({ loop: true, alternate: true, loopDelay: 800, autoplay: false })
    .add(parts, {
      x: (_, i) => pts[i].x + random(6, 30, 2),
      delay: stagger(5, { from: 'random' }),
      duration: 1600,
      ease: 'inOut(3)',
    });

  let last = 0;
  const loop = (t) => {
    group.rotation.y += Math.min(t - last, 50) * 0.00004; // Slow sensor-style turn.
    last = t;
    draw();
  };

  let visible = true;
  const run = () => {
    if (visible && !reduceMotion.matches) {
      last = performance.now();
      tl.play();
      renderer.setAnimationLoop(loop);
    } else {
      tl.pause();
      renderer.setAnimationLoop(null);
      draw();
    }
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(section);
  reduceMotion.addEventListener('change', run);
}

function buildCloud(target) {
  const out = [];
  const jitter = (s) => (Math.random() - 0.5) * s;

  // Ground: concentric scan rings with gaps, as a spinning sensor draws them.
  for (let r = 28; r < 240; r *= 1.11) {
    const count = Math.round((2 * Math.PI * r) / 4.2);
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + jitter(0.01);
      if (Math.sin(a * 3 + r) > 0.92) continue; // Small dropouts.
      out.push({ x: Math.cos(a) * r, y: jitter(0.8), z: Math.sin(a) * r });
    }
  }

  // Lane edges / curbs on both sides of the road.
  for (const side of [-58, 58]) {
    for (let z = -200; z < 240; z += 2.6) out.push({ x: side + jitter(1.2), y: 1.5 + jitter(1), z });
  }

  // Objects: only the faces that look toward the sensor at the origin return points.
  const box = (cx, cz, l, w, h, n) => {
    for (let k = 0; k < n; k++) {
      const onFront = Math.random() < 0.5;
      const sx = Math.sign(-cx) || 1, sz = Math.sign(-cz) || 1;
      const x = onFront ? cx + jitter(w) : cx + (sx * w) / 2;
      const z = onFront ? cz + (sz * l) / 2 : cz + jitter(l);
      out.push({ x, y: 2 + Math.random() * h, z, obj: true });
    }
  };
  const person = (cx, cz, n) => {
    for (let k = 0; k < n; k++) {
      const a = Math.atan2(-cz, -cx) + jitter(Math.PI * 0.9);
      out.push({ x: cx + Math.cos(a) * 3, y: Math.random() * 17, z: cz + Math.sin(a) * 3, obj: true });
    }
  };
  box(-26, 70, 45, 19, 15, 160);
  box(28, 130, 48, 20, 16, 130);
  box(-24, -60, 45, 19, 15, 120);
  box(26, -20, 60, 24, 30, 170);
  person(70, 40, 40);
  person(-75, 95, 40);
  person(78, 150, 30);

  // Thin out evenly to the target size.
  if (out.length > target) {
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    out.length = target;
  }
  return out;
}
