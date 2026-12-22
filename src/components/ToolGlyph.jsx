import { useEffect, useRef } from 'react';

// One drawing per tool on a fixed screen of ink dots; only the dot sizes change.
// Each returns how dark a point is, 0 to 1. x and y run from -1 to 1.
const box = (x, y, cx, cy, w, h) => Math.abs(x - cx) < w && Math.abs(y - cy) < h;
const oval = (x, y, cx, cy, w, h) => ((x - cx) / w) ** 2 + ((y - cy) / h) ** 2 < 1;
const dot = (v) => Math.round((v + 1) * 12.5 - 0.5); // back to the dot's column or row, 0 to 24
const DRAW = {
  // layers
  Laravel: (x, y) => { for (const [cy, ink] of [[-0.42, 1], [0, 0.62], [0.42, 0.36]]) if (Math.abs(x) / 0.88 + Math.abs(y - cy) / 0.42 < 1) return ink; return 0; },
  // its elephant
  PHP: (x, y) => {
    if (box(x, y, -0.56, -0.24, 0.05, 0.05)) return 0; // eye
    if (oval(x, y, -0.12, -0.2, 0.21, 0.33)) return 0.4; // ear
    return oval(x, y, -0.42, -0.24, 0.4, 0.4) || oval(x, y, 0.28, -0.04, 0.56, 0.52)
      || box(x, y, -0.72, 0.18, 0.1, 0.42) || box(x, y, -0.84, 0.56, 0.13, 0.09) // trunk
      || box(x, y, 0.0, 0.5, 0.15, 0.3) || box(x, y, 0.6, 0.5, 0.15, 0.3) // legs
      || box(x, y, 0.88, 0.08, 0.05, 0.2) ? 1 : 0; // tail
  },
  // a database drum
  Postgres: (x, y) => {
    const lid = (cy) => (x / 0.68) ** 2 + ((y - cy) / 0.235) ** 2 < 1;
    if (lid(-0.6)) return 0.4;
    for (const cy of [-0.12, 0.3, 0.72]) if ((lid(cy - 0.08) || box(x, y, 0, cy - 0.23, 0.68, 0.15)) && !lid(cy - 0.42)) return 1;
    return 0;
  },
  // seats, two of them held
  Redis: (x, y) => {
    const c = Math.floor((x + 1) * 2), r = Math.floor((y + 1) * 2);
    if (Math.abs(((x + 1) * 2) % 1 - 0.5) > 0.36 || Math.abs(((y + 1) * 2) % 1 - 0.5) > 0.36) return 0;
    return r === 2 && (c === 1 || c === 2) ? 1 : 0.4;
  },
  // a signal going out
  WebSockets: (x, y, t) => { const d = Math.hypot(x, y); return d > 0.98 ? 0 : d < 0.17 ? 1 : Math.max(0, Math.sin(d * 15 - t * 2.2)) * (1.15 - d); },
  // its square, letters at the bottom right
  TypeScript: (x, y) => {
    const i = dot(x), j = dot(y);
    if (i < 2 || i > 22 || j < 2 || j > 22) return 0;
    if (j < 11 || j > 20) return 1;
    const bar = Math.floor((j - 11) / 2); // the S is five bars, two dots each
    const t = i > 4 && i < 12 && (bar === 0 || i === 8 || i === 7 || i === 9);
    const s = i > 13 && i < 21 && (bar % 2 === 0 || (bar === 1 ? i < 16 : i > 18));
    return t || s ? 0.2 : 1;
  },
  // one face, split into smaller ones
  'Three.js': (x, y) => {
    const inside = y < 0.8 && Math.abs(x) < (y + 0.9) * 0.56;
    if (!inside) return 0;
    return y < -0.05 ? 1 : Math.abs(x) < (0.8 - y) * 0.56 ? 0.3 : x < 0 ? 0.65 : 1;
  },
  // a lit ball
  GLSL: (x, y, t) => {
    const d = (x * x + y * y) / 0.8; if (d > 1) return 0;
    const a = t * 0.5, light = (x * Math.cos(a) * 0.7 - y * 0.55) / 0.9 + Math.sqrt(1 - d) * 0.6;
    return Math.min(1, Math.max(0.12, 1 - light));
  },
  // its whale, carrying containers
  Docker: (x, y) => {
    const i = dot(x), j = dot(y), row = [1, 5, 9].findIndex((r) => j >= r && j < r + 3);
    if (row >= 0 && i > 1 && i < 17 && (i - 2) % 4 < 3 && Math.floor((i - 2) / 4) >= [2, 1, 0][row] && !(row === 0 && i > 12)) return 0.55;
    if (i === 5 && j === 16) return 0; // eye
    if (j > 12 && oval(x, y, -0.1, 0.06, 0.86, 0.68)) return 1;
    return (j > 9 && j < 15 && i > 18 && i < 22) || (j > 7 && j < 12 && (i === 18 || i === 19 || i > 21) && i < 24) ? 1 : 0; // tail
  },
};
// Each tool's own colour, then a lighter tone of it. Three.js is black and white, so it uses the page's ink.
const INK = {
  Laravel: [[255, 45, 32], [255, 150, 135]],
  PHP: [[119, 123, 180], [176, 179, 220]],
  Postgres: [[65, 105, 225], [140, 170, 245]],
  Redis: [[220, 56, 44], [240, 150, 140]],
  WebSockets: [[240, 150, 30], [250, 195, 110]], // no official colour
  TypeScript: [[49, 120, 198], [255, 255, 255]],
  GLSL: [[85, 134, 164], [150, 195, 220]],
  Docker: [[36, 150, 237], [110, 190, 250]],
};
const N = 25;

export default function ToolGlyph({ name }) {
  const ref = useRef(null);
  const nameRef = useRef(name);
  nameRef.current = name;

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // CSS hides it
    const c = ref.current, ctx = c.getContext('2d');
    const size = new Float32Array(N * N), ink = new Float32Array(N * N * 3);
    let raf = 0, last = 0;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const w = c.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (!w) return;
      if (c.width !== Math.round(w * dpr)) c.width = c.height = Math.round(w * dpr);
      const ease = 1 - Math.exp(-Math.max(0, Math.min(now - last, 60)) / 130); last = now;
      const step = c.width / N, draw = DRAW[nameRef.current], own = INK[nameRef.current];
      const plain = getComputedStyle(c).color.match(/[\d.]+/g).map(Number);
      const [full, light] = own || [plain, [140, 140, 138]];
      ctx.clearRect(0, 0, c.width, c.height);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = j * N + i, x = ((i + 0.5) / N) * 2 - 1, y = ((j + 0.5) / N) * 2 - 1;
        const tone = draw(x, y, now / 1000);
        size[k] += (Math.max(0.09, 0.47 * Math.sqrt(tone)) - size[k]) * ease;
        for (let n = 0; n < 3; n++) ink[k * 3 + n] += ((tone > 0.04 ? light[n] + (full[n] - light[n]) * tone : plain[n]) - ink[k * 3 + n]) * ease;
        const cx = (i + 0.5) * step, cy = (j + 0.5) * step, r = size[k] * step;
        ctx.fillStyle = `rgb(${ink[k * 3]}, ${ink[k * 3 + 1]}, ${ink[k * 3 + 2]})`;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.fill();
      }
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(frame); }
    });
    io.observe(c);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  return <canvas ref={ref} aria-hidden="true" />;
}
