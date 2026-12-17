// Circular HUD frame drawn around the About burst: glowing colour arcs, a tick ring,
// thin guide rings, a rotating sweep, drawing arcs and a dot grid.
// Coordinates use a viewBox of -100..100, so radius 100 is the frame's outer edge.
const NS = 'http://www.w3.org/2000/svg';

const el = (name, attrs = {}, parent) => {
  const n = document.createElementNS(NS, name);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
};

// Angles in degrees, clockwise from 12 o'clock.
const pt = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return `${(r * Math.sin(a)).toFixed(3)} ${(-r * Math.cos(a)).toFixed(3)}`;
};
const arc = (r, a0, a1) => `M${pt(r, a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${pt(r, a1)}`;

// Colour arcs: per quadrant a long and a short segment.
const SEGMENTS = [
  [0, 58, '#FFE22A'], [58, 90, '#4D9CFF'],
  [90, 148, '#26F2D5'], [148, 180, '#8DFF55'],
  [180, 238, '#33B3F1'], [238, 270, '#05DBE9'],
  [270, 328, '#FFA828'], [328, 360, '#00FFAA'],
];
const TICKS = 192;
const PEACH = '#FFC8A2';

export function createHud(svg, { animate, createTimeline, stagger, random }) {
  svg.setAttribute('viewBox', '-100 -100 200 200');

  const defs = el('defs', {}, svg);
  const glow = el('filter', { id: 'hudGlow', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
  el('feGaussianBlur', { stdDeviation: '1.1', result: 'b' }, glow);
  const merge = el('feMerge', {}, glow);
  el('feMergeNode', { in: 'b' }, merge);
  el('feMergeNode', { in: 'SourceGraphic' }, merge);
  const fade = el('radialGradient', { id: 'hudDotFade' }, defs);
  el('stop', { offset: '0', 'stop-color': '#fff', 'stop-opacity': '1' }, fade);
  el('stop', { offset: '1', 'stop-color': '#fff', 'stop-opacity': '0' }, fade);
  const mask = el('mask', { id: 'hudDotMask' }, defs);
  el('circle', { r: 52, fill: 'url(#hudDotFade)' }, mask);

  // Dot grid in the centre, fading out toward the edge.
  const dots = el('g', { class: 'hud-dots', mask: 'url(#hudDotMask)' }, svg);
  for (let y = -50.4; y <= 50.4; y += 8.4) {
    for (let x = -50.4; x <= 50.4; x += 8.4) el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 0.55 }, dots);
  }

  // Thin guide rings.
  const rings = el('g', { class: 'hud-rings', fill: 'none' }, svg);
  for (const r of [99.2, 92.6, 84.2, 81.6, 79.2, 69]) el('circle', { r }, rings);

  // Rotating grey sweep, a soft wedge inside the rings.
  const sweepRot = el('g', {}, svg);
  el('path', {
    class: 'hud-sweep',
    d: `${arc(76, -70, 0)}L${pt(64, 0)}A64 64 0 0 0 ${pt(64, -70)}Z`,
  }, sweepRot);

  // Tick ring.
  const ticks = el('g', { class: 'hud-ticks' }, svg);
  let d = '';
  for (let i = 0; i < TICKS; i++) d += `M${pt(86.2, (i * 360) / TICKS)}L${pt(90.6, (i * 360) / TICKS)}`;
  el('path', { d }, ticks);

  // Peach drawing arcs at the lower right.
  const peachG = el('g', { fill: 'none', stroke: PEACH, 'stroke-linecap': 'butt' }, svg);
  const peach = [[73.5, 104, 160, 0.6], [77.5, 110, 152, 1.2], [81.5, 114, 146, 1.4], [85.5, 118, 140, 2]]
    .map(([r, a0, a1, w]) => el('path', { d: arc(r, a0, a1), 'stroke-width': w, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 }, peachG));

  // Glowing colour arcs: a dim full track plus a lit part that fills and empties.
  const segG = el('g', { fill: 'none', 'stroke-width': 1.7, filter: 'url(#hudGlow)' }, svg);
  const lit = SEGMENTS.map(([a0, a1, color]) => {
    el('path', { d: arc(95.6, a0 + 0.6, a1 - 0.6), stroke: color, opacity: 0.22 }, segG);
    return el('path', { d: arc(95.6, a0 + 0.6, a1 - 0.6), stroke: color, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 0 }, segG);
  });

  // Animations.
  const sweepState = { a: 0 };
  const anims = [
    animate(sweepState, {
      a: 360, duration: 24000, ease: 'linear', loop: true, autoplay: false,
      onUpdate: () => sweepRot.setAttribute('transform', `rotate(${sweepState.a.toFixed(2)})`),
    }),
    createTimeline({ loop: true, loopDelay: 900, autoplay: false })
      .add(peach, { strokeDashoffset: [1, 0], duration: 1300, ease: 'inOut(3)' }, stagger(140))
      .add(peach, { strokeDashoffset: [0, -1], duration: 1300, ease: 'inOut(3)' }, stagger(140, { start: 2600 })),
    animate(lit, {
      strokeDashoffset: [
        { to: random({ min: 0.05, max: 0.7, decimals: 2, perTarget: true, seed: 31 }), duration: 1800 },
        { to: 0, duration: 1800 },
      ],
      delay: stagger([0, 2400], { from: 'random', seed: 32 }),
      loopDelay: 600,
      ease: 'inOut(3)',
      loop: true,
      autoplay: false,
    }),
  ];
  // Start with the last quadrant partly drained, as a resting state.
  lit[6].setAttribute('stroke-dashoffset', 0.45);
  lit[7].setAttribute('stroke-dashoffset', 1);

  return {
    // Place the frame: centre (cx, cy) and radius R in section pixels.
    layout(cx, cy, R) {
      Object.assign(svg.style, { left: `${cx - R}px`, top: `${cy - R}px`, width: `${2 * R}px`, height: `${2 * R}px` });
    },
    play() { anims.forEach((a) => a.play()); },
    pause() { anims.forEach((a) => a.pause()); },
  };
}
