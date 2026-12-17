// About background: a burst of 360 primitive parts animated with the anime.js Three.js adapter.
// The parts start packed into a sphere, burst into a spinning ring, then reassemble, on a loop.
// They are drawn as outlines only: an ID-colour pass feeds a screen-space edge pass,
// so the section background shows through and only the edges are painted.
// A circular HUD frame (about-hud.js) is drawn around the burst.
// Libraries load when About nears the viewport, and rendering stops while it is off screen.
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

const COUNT = 360;        // Number of parts.
const SIZE = 2.85;        // Base size of one part.
const COPIES = 3;         // Each shape exists in 3 colour variants.
const LINE_PX = 0.55;     // Outline thickness in CSS pixels.
const BURST_R = 28;       // Outer radius of the burst ring, in scene units.

async function start() {
  const [THREE, anime, _adapter, { createHud }] = await Promise.all([
    import('three'),
    import('animejs'),
    import('animejs/adapters/three'),
    import('./about-hud.js'),
  ]);
  const { createTimeline, animate, stagger, random, utils } = anime;
  const hud = createHud(section.querySelector('.about-hud'), anime);

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 1000);
  const VIEW_DIR = new THREE.Vector3(0, Math.sin(0.38), Math.cos(0.38)); // About 22 degrees above the ring.

  // pose (scroll lean) > content (burst turn) > plane (random heading) > orbit (turns) > part > grow
  const pose = new THREE.Group();
  const content = new THREE.Group();
  pose.add(content);
  scene.add(pose);

  const parts = [], planes = [], turns = [], grows = [];
  for (let i = 0; i < COUNT; i++) {
    const grow = new THREE.Object3D();
    grow.scale.setScalar(0);
    const part = new THREE.Object3D().add(grow);
    const orbit = new THREE.Group().add(part);
    const plane = new THREE.Group().add(orbit);
    content.add(plane);
    parts.push(part);
    planes.push(plane);
    grows.push(grow);
    turns.push({
      get turns() { return orbit.rotation.y / (Math.PI * 2); },
      set turns(v) { orbit.rotation.y = v * Math.PI * 2; },
    });
  }

  // Shapes: box, sphere, cone, disc and torus, each face group in its own ID colour.
  const makeShapes = () => [
    new THREE.BoxGeometry(SIZE, SIZE, SIZE),
    new THREE.SphereGeometry(SIZE / 2, 24, 12),
    new THREE.ConeGeometry(SIZE / 2, SIZE, 24),
    new THREE.CylinderGeometry(SIZE / 2, SIZE / 2, SIZE * 0.2, 24),
    new THREE.TorusGeometry(SIZE * 0.35, SIZE * 0.15, 12, 24),
  ];
  const geos = Array.from({ length: COPIES }, makeShapes).flat();
  const c = new THREE.Color();
  let hue = 0;
  for (const g of geos) {
    const geo = g.index ? g.toNonIndexed() : g;
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const groups = geo.groups.length ? geo.groups : [{ start: 0, count: pos.count }];
    for (const { start, count } of groups) {
      c.setHSL((hue++ * 0.618) % 1, 0.7, 0.6);
      for (let v = start; v < start + count; v++) c.toArray(col, v * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos[geos.indexOf(g)] = geo;
  }

  // One instanced mesh per shape variant; part i uses variant i % 15.
  const idMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const perGeo = Math.ceil(COUNT / geos.length);
  const meshes = geos.map((geo) => {
    const m = new THREE.InstancedMesh(geo, idMat, perGeo);
    m.frustumCulled = false;
    for (let k = 0; k < perGeo; k++) m.setColorAt(k, c.setHSL(Math.random(), 0.5, 0.75));
    scene.add(m);
    return m;
  });
  const syncInstances = () => {
    pose.updateMatrixWorld(true);
    for (let i = 0; i < COUNT; i++) {
      meshes[i % geos.length].setMatrixAt(Math.floor(i / geos.length), grows[i].matrixWorld);
    }
    meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };

  // Edge pass: paint the outline colour where neighbouring ID pixels differ.
  const idTarget = new THREE.WebGLRenderTarget(1, 1, { samples: 4 });
  const edgeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      tId: { value: idTarget.texture },
      texel: { value: new THREE.Vector2() },
      lineColor: { value: new THREE.Color() },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      uniform sampler2D tId; uniform vec2 texel; uniform vec3 lineColor; varying vec2 vUv;
      float diff(vec4 a, vec4 b) { return max(length(a.rgb - b.rgb), abs(a.a - b.a) * 2.); }
      void main() {
        vec4 c = texture2D(tId, vUv);
        float d = max(max(diff(c, texture2D(tId, vUv + vec2(texel.x, 0.))), diff(c, texture2D(tId, vUv - vec2(texel.x, 0.)))),
                      max(diff(c, texture2D(tId, vUv + vec2(0., texel.y))), diff(c, texture2D(tId, vUv - vec2(0., texel.y)))));
        float a = smoothstep(.04, .22, d);
        if (a <= 0.) discard;
        gl_FragColor = vec4(lineColor, a);
      }`,
  });
  const edgeScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), edgeMat);
  quad.frustumCulled = false;
  edgeScene.add(quad);
  const edgeCam = new THREE.Camera();

  // Outline colour follows the theme: anime.js orange in dark, a deeper orange in light.
  const toRgb = (css) => {
    const ctx = document.createElement('canvas').getContext('2d');
    ctx.fillStyle = css;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return new THREE.Color().setRGB(r / 255, g / 255, b / 255); // Raw sRGB: the edge shader writes it as is.
  };
  const paint = () => {
    const css = getComputedStyle(section).getPropertyValue('--about-line').trim() || '#FFA828';
    edgeMat.uniforms.lineColor.value.copy(toRgb(css));
  };
  paint();

  const draw = () => {
    syncInstances();
    renderer.setRenderTarget(idTarget);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(edgeScene, edgeCam);
  };
  new MutationObserver(() => { paint(); draw(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  // Fit to the section; on wide screens shift the burst right, away from the text column.
  const resize = () => {
    const w = section.clientWidth, h = section.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    idTarget.setSize(Math.round(w * dpr), Math.round(h * dpr));
    edgeMat.uniforms.texel.value.set(LINE_PX / w, LINE_PX / h);
    camera.aspect = w / h;
    // The HUD frame sits right of the text on wide screens and centred on narrow ones;
    // the camera distance makes the burst ring fill about two thirds of the frame.
    const narrow = w < 720;
    const R = narrow ? Math.min(w, h) * 0.46 : Math.min(h * 0.46, w * 0.25);
    const cx = narrow ? w / 2 : Math.min(w * 0.72, w - R - 24);
    hud.layout(cx, h / 2, R);
    const dist = (BURST_R * h) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * R * 0.74);
    camera.position.copy(VIEW_DIR).multiplyScalar(dist);
    camera.lookAt(0, 0, 0);
    camera.near = dist / 10;
    camera.far = dist * 10;
    camera.setViewOffset(w, h, w / 2 - cx, 0, w, h);
    camera.updateProjectionMatrix();
    draw();
  };
  new ResizeObserver(resize).observe(section);

  // Lean with scroll: face-on as About enters, settled once it is centred in the viewport.
  const lean = () => {
    const r = section.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(Math.max((vh - r.top) / ((vh + r.height) / 2), 0), 1);
    pose.rotation.x = (1 - p) * Math.PI / 2;
  };
  addEventListener('scroll', lean, { passive: true });
  lean();

  // Burst timeline: same parameters as the anime.js Three.js adapter demo.
  utils.set(content, { rotateX: 0, scale: 1 });
  utils.set(planes, { rotateY: random({ min: 0, max: 360, decimals: 2, perTarget: true, seed: 1 }) });
  const tl = createTimeline({ loop: true, autoplay: false })
    .add(parts, {
      x: { from: stagger([12.5, 0], { from: 'center', ease: 'inCirc' }), to: random({ min: 6, max: 26, perTarget: true, seed: 0 }) },
      y: { from: stagger([-12.5, 12.5]), to: random({ min: -0.5, max: 0.5, decimals: 2, perTarget: true, seed: 2 }) },
      rotateX: { from: random({ min: -180, max: 0, perTarget: true, seed: 10 }), to: random({ min: 70, max: 110, perTarget: true, seed: 3 }) },
      rotateY: { from: random({ min: 0, max: 180, perTarget: true, seed: 11 }), to: random({ min: -20, max: 20, perTarget: true, seed: 4 }) },
      rotateZ: { from: random({ min: -90, max: 90, perTarget: true, seed: 12 }), to: random({ min: -90, max: 90, perTarget: true, seed: 5 }) },
      scale: { from: random({ min: 0.65, max: 1, decimals: 2, perTarget: true, seed: 6 }), to: random({ min: 0.48, max: 0.72, decimals: 2, perTarget: true, seed: 6 }) },
      delay: stagger([0, 1280], { from: 'random', seed: 7 }),
      duration: 1390,
      ease: 'inOut(3)',
    }, 0)
    .add(parts, {
      rotateX: random({ min: -270, max: 270, perTarget: true, seed: 14 }),
      rotateY: random({ min: -270, max: 270, perTarget: true, seed: 20 }),
      rotateZ: random({ min: -270, max: 270, perTarget: true, seed: 21 }),
      delay: stagger([0, 4554], { from: 'random', seed: 7 }),
      duration: stagger([7400, 2846], { from: 'random', seed: 7 }),
      ease: 'inOut(2)',
    }, 0)
    .add(turns, {
      turns: [
        { to: random({ min: 0, max: 0.3, decimals: 2, perTarget: true, seed: 8 }), duration: 3700 },
        { to: 0, duration: 3700 },
      ],
      ease: 'inOut(2)',
    }, 0)
    .add(content, { rotateY: 360, duration: 7400, ease: 'linear' }, 0)
    .add(parts, {
      x: stagger([12.5, 0], { from: 'center', ease: 'inCirc' }),
      y: stagger([-12.5, 12.5]),
      rotateX: random({ min: -180, max: 0, perTarget: true, seed: 10 }),
      rotateY: random({ min: 0, max: 180, perTarget: true, seed: 11 }),
      rotateZ: random({ min: -90, max: 90, perTarget: true, seed: 12 }),
      scale: random({ min: 0.65, max: 1, decimals: 2, perTarget: true, seed: 6 }),
      delay: stagger([0, 1600], { from: 'random', seed: 9 }),
      duration: 1600,
      ease: 'inOut(3)',
    }, 4200)
    .init();

  resize();

  let growAnim = null;
  const enter = () => {
    growAnim && growAnim.pause();
    if (reduceMotion.matches) {
      tl.seek(0); // Static: the packed sphere.
      hud.pause();
      utils.set(grows, { scale: 1 });
      renderer.setAnimationLoop(null);
      draw();
      return;
    }
    tl.play();
    hud.play();
    growAnim = animate(grows, { scale: 1, duration: 450, ease: 'out(3)', delay: stagger([0, 400], { from: 'random', seed: 13 }) });
    renderer.setAnimationLoop(draw);
  };
  const leave = () => {
    growAnim && growAnim.pause();
    growAnim = animate(grows, {
      scale: 0, duration: 250, ease: 'out(3)',
      onComplete: () => { tl.pause(); hud.pause(); renderer.setAnimationLoop(null); },
    });
  };
  new IntersectionObserver(([e]) => (e.isIntersecting ? enter() : leave())).observe(section);
  reduceMotion.addEventListener('change', () => { tl.pause(); enter(); });
}
