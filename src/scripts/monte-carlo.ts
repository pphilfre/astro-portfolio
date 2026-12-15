import { results } from '../data/research/pi';

const el = (id: string) => document.getElementById(id)!;
const choice = (id: string) =>
  el(id).querySelector<HTMLInputElement>('input:checked')!.value;
const canvas = (id: string) => el(id) as HTMLCanvasElement;
const square = canvas('square').getContext('2d')!;
const points = new Float64Array(200000);
const counts = new Uint32Array(100001);
const format = (n: number) => n.toLocaleString('en-GB');
const theme = getComputedStyle(el('square'));
const colour = (name: string) => theme.getPropertyValue('--' + name).trim();
let count = 0,
  generated = 0,
  running = false,
  frame = 0,
  last = 0,
  fraction = 0;
const target = () => Number(choice('target'));
const play = el('play');

function drawPoints(start: number) {
  const green = colour('inside'),
    red = colour('outside');
  if (!start) {
    square.clearRect(0, 0, 800, 800);
    square.beginPath();
    square.moveTo(0, 800);
    square.arc(0, 800, 800, -Math.PI / 2, 0);
    square.closePath();
    square.fillStyle = green + '0c';
    square.fill();
  }
  const radius = count <= 1000 ? 4 : count <= 10000 ? 2.5 : 1.4;
  for (let i = start; i < count; i++) {
    const x = points[i * 2] * 800,
      y = (1 - points[i * 2 + 1]) * 800;
    square.fillStyle = counts[i + 1] > counts[i] ? green : red;
    square.beginPath();
    square.arc(x, y, radius, 0, 2 * Math.PI);
    square.fill();
  }
  square.beginPath();
  square.arc(0, 800, 800, -Math.PI / 2, 0);
  square.strokeStyle = colour('foreground');
  square.lineWidth = 3;
  square.stroke();
}

function chart(id: string) {
  const node = canvas(id);
  const ratio = Math.min(devicePixelRatio, 2);
  const w = node.clientWidth,
    h = node.clientHeight;
  node.width = w * ratio;
  node.height = h * ratio;
  const c = node.getContext('2d')!;
  c.scale(ratio, ratio);
  c.font = '13px Satoshi, sans-serif';
  const x = (f: number) => 36 + f * (w - 60);
  const y = (f: number) => h - 28 - f * (h - 42);
  function axis(xs: [number, string][], ys: [number, string][]) {
    c.fillStyle = colour('muted');
    c.textAlign = 'center';
    for (const [v, label] of xs) c.fillText(label, x(v), h - 6);
    c.textAlign = 'right';
    for (const [v, label] of ys) {
      c.fillText(label, 29, y(v) + 4);
      c.strokeStyle = colour('line');
      c.beginPath();
      c.moveTo(x(0), y(v));
      c.lineTo(x(1), y(v));
      c.stroke();
    }
    c.strokeStyle = colour('accent');
    c.lineWidth = 2;
  }
  return { c, x, y, axis, w };
}

function convergence() {
  const { c, x, y, axis, w } = chart('curve');
  const ticks = [0, 1, 2, 3, 4];
  const scale = (v: number) => (v - ticks[0]) / (ticks[4] - ticks[0]);
  const max = Math.max(count, 10);
  const half = Math.round(max / 2);
  const label = (v: number) =>
    v >= 10000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(v);
  axis(
    [
      [0, '0'],
      [half / max, label(half)],
      [1, label(max)],
    ],
    ticks.map((v) => [scale(v), String(v)]),
  );
  c.beginPath();
  c.rect(x(0) - 3, y(1), x(1) - x(0) + 6, y(0) - y(1));
  c.clip();
  c.strokeStyle = colour('muted');
  c.setLineDash([5, 4]);
  c.beginPath();
  c.moveTo(x(0), y(scale(Math.PI)));
  c.lineTo(x(1), y(scale(Math.PI)));
  c.stroke();
  c.setLineDash([]);
  c.strokeStyle = colour('accent');
  c.beginPath();
  const step = Math.max(1, Math.floor(count / w));
  for (let i = 1; i < count; i += step)
    c.lineTo(x(i / max), y(scale((4 * counts[i]) / i)));
  if (count) {
    const end = x(count / max),
      value = y(scale((4 * counts[count]) / count));
    c.lineTo(end, value);
    c.stroke();
    c.beginPath();
    c.arc(end, value, 3, 0, 2 * Math.PI);
    c.fillStyle = colour('accent');
    c.fill();
  }
}

function display(n: number) {
  const previous = count;
  count = n;
  while (generated < count) {
    const i = generated++;
    const x = (points[i * 2] = Math.random()),
      y = (points[i * 2 + 1] = Math.random());
    counts[i + 1] = counts[i] + Number(x * x + y * y < 1);
  }
  const redraw =
    count <= previous || [1000, 10000].some((k) => previous <= k && count > k);
  drawPoints(redraw ? 0 : previous);
  convergence();
  const inside = counts[count],
    estimate = (4 * inside) / count;
  const error = Math.abs(estimate - Math.PI);
  const percent = count ? ((100 * error) / Math.PI).toFixed(4) + '%' : '—';
  [
    count ? estimate.toFixed(6) : '—',
    percent,
    format(count),
    format(inside),
  ].forEach((v, i) => (el('stat' + i).textContent = v));
  el('worked').textContent = count
    ? 'Current sample · 4 × ' +
      format(inside) +
      ' / ' +
      format(count) +
      ' = ' +
      estimate.toFixed(6) +
      ' (rounded). Absolute error ≈ ' +
      error.toFixed(6) +
      ', or ' +
      percent +
      '.'
    : 'Play the simulation to see the calculation for your sample.';
  canvas('curve').setAttribute(
    'aria-label',
    count
      ? 'Estimate after ' +
          format(count) +
          ' points: ' +
          estimate.toFixed(6) +
          '. Reference π ≈ 3.14159.'
      : 'No points yet.',
  );
}

function stop() {
  running = false;
  cancelAnimationFrame(frame);
  play.title = count === target() ? 'Replay' : 'Play';
  play.setAttribute('aria-label', play.title);
  el('run').textContent =
    (count === target() ? 'Complete' : count ? 'Paused' : 'Ready') +
    ' · ' +
    format(count) +
    ' of ' +
    format(target()) +
    ' points' +
    (count ? ' · π estimate ' + el('stat0').textContent : '');
}
function tick(now: number) {
  fraction +=
    ((Math.max(0, Math.min(80, now - last)) * target()) / 12000) *
    Number(choice('speed'));
  last = now;
  const batch = Math.floor(fraction);
  fraction -= batch;
  if (batch) display(Math.min(count + batch, target()));
  if (count === target()) stop();
  else frame = requestAnimationFrame(tick);
}
function reset() {
  generated = 0;
  fraction = 0;
  display(0);
  stop();
}
play.onclick = () => {
  if (running) return stop();
  if (count === target()) reset();
  running = true;
  last = performance.now();
  play.title = 'Pause';
  play.setAttribute('aria-label', play.title);
  el('run').textContent = 'Running to ' + format(target()) + ' points';
  frame = requestAnimationFrame(tick);
};
el('reset').onclick = reset;
el('target').onchange = () => {
  if (count > target()) display(target());
  if (!running || count === target()) stop();
  else el('run').textContent = 'Running to ' + format(target()) + ' points';
};
el('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(
      document.querySelector('.investigation pre code')!.textContent!,
    );
    el('copied').textContent = 'Copied';
  } catch {
    el('copied').textContent = 'Select the code below to copy manually.';
  }
};

const scales = () => [
  Number(choice('xscale') === 'log'),
  Number(choice('yscale') === 'log'),
];
let [sx, sy] = scales(),
  animation = 0;
function plot() {
  const { c, x, y, axis } = chart('results');
  const xs: [number, string][] =
    sx >= 0.5
      ? [
          [0, '100'],
          [1 / 3, '1k'],
          [2 / 3, '10k'],
          [1, '100k'],
        ]
      : [
          [0, '0'],
          [0.25, '25k'],
          [0.5, '50k'],
          [0.75, '75k'],
          [1, '100k'],
        ];
  const ly = (e: number) => Math.log10(e * 10) / Math.log10(50);
  axis(
    xs,
    (sy >= 0.5 ? [0.1, 0.2, 0.5, 1, 2, 5] : [0, 1, 2, 3, 4, 5]).map((e) => [
      sy >= 0.5 ? ly(e) : e / 5,
      String(e),
    ]),
  );
  const coords = results.map(([n, e], i) => [
    x((sx * i) / 3 + ((1 - sx) * n) / 100000),
    y(sy * ly(e) + ((1 - sy) * e) / 5),
  ]);
  c.beginPath();
  for (const [a, b] of coords) c.lineTo(a, b);
  c.stroke();
  for (const [a, b] of coords) {
    c.beginPath();
    c.arc(a, b, 5, 0, Math.PI * 2);
    c.fillStyle = colour('accent');
    c.fill();
  }
}
function changeScale() {
  cancelAnimationFrame(animation);
  const [tx, ty] = scales(),
    ox = sx,
    oy = sy,
    start = performance.now();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function update(now: number) {
    const t = reduced ? 1 : Math.min(1, (now - start) / 360);
    sx = tx + (ox - tx) * (1 - t) ** 3;
    sy = ty + (oy - ty) * (1 - t) ** 3;
    plot();
    if (t < 1) animation = requestAnimationFrame(update);
  }
  animation = requestAnimationFrame(update);
}
el('xscale').onchange = el('yscale').onchange = changeScale;
new ResizeObserver(convergence).observe(canvas('curve'));
new ResizeObserver(plot).observe(canvas('results'));
new MutationObserver(() => {
  drawPoints(0);
  convergence();
  plot();
}).observe(document.documentElement, {
  attributes: true,
  attributeFilter: ['class'],
});
display(100);
stop();
plot();
