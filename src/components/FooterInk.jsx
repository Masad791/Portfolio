import { useEffect, useRef } from 'react';
import { flash } from './FooterFog';

// Light theme only (style.css hides it in dark): the wordmark printed in ink dots.
// They rise into place on arrival, breathe very slightly, and move away from the pointer.
// Now and then lightning glows inside the fog and shines through them, like the dark footer.
export default function FooterInk() {
  const ref = useRef(null);

  useEffect(() => {
    const c = ref.current;
    const ctx = c.getContext('2d');
    const footer = c.parentElement;
    const wm = footer.querySelector('.footer-watermark');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mouse = { x: -1e4, y: -1e4 };
    let dots = [], step = 6, w = 0, h = 0, dpr = 1, raf = 0, last = 0, on = false, arrived = still, t0 = 0, wordTop = 0;
    let strikeAt = Infinity, bolt = null, fl = 0;

    const build = () => {
      w = c.clientWidth; h = c.clientHeight;
      if (!w) return; // hidden in the dark theme
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = w * dpr; c.height = h * dpr;
      step = w > 768 ? 7 : 4.5;

      // Print the real wordmark off screen, then keep one dot per grid cell it covers.
      const cs = getComputedStyle(wm), fs = parseFloat(cs.fontSize);
      const o = document.createElement('canvas');
      o.width = w; o.height = h;
      const p = o.getContext('2d', { willReadFrequently: true });
      p.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
      p.letterSpacing = cs.letterSpacing;
      p.textAlign = 'center';
      const m = p.measureText(wm.textContent);
      const top = wm.getBoundingClientRect().top - footer.getBoundingClientRect().top;
      p.fillText(wm.textContent, w / 2, top + (parseFloat(cs.lineHeight) + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2);
      wordTop = top;
      bolt = null; fl = 0;
      const px = p.getImageData(0, 0, w, h).data;
      dots = [];
      for (let row = 0, y = step / 2; y < h; y += step * 0.87, row++) {
        for (let x = row % 2 ? step : step / 2; x < w; x += step) {
          if (px[((y | 0) * w + (x | 0)) * 4 + 3] < 128) continue;
          const d = { hx: x, hy: y, x, y, vx: 0, vy: 0, wait: (x / w) * 0.5 + Math.random() * 0.35 };
          if (!arrived) { d.x = x + (Math.random() - 0.5) * w * 0.5; d.y = h + 10 + Math.random() * 120; }
          dots.push(d);
        }
      }
    };

    const move = (time) => {
      const R = w > 768 ? 90 : 60;
      for (const d of dots) {
        if (time < d.wait) continue;
        const dx = d.x - mouse.x, dy = d.y - mouse.y, q = dx * dx + dy * dy;
        if (q < R * R) {
          const l = Math.sqrt(q) || 1, f = (1 - l / R) * 2.6;
          d.vx += (dx / l) * f; d.vy += (dy / l) * f;
        }
        d.vx = (d.vx + (d.hx - d.x) * 0.02) * 0.84;
        d.vy = (d.vy + (d.hy - d.y) * 0.02) * 0.84;
        d.x += d.vx; d.y += d.vy;
      }
    };
    const paint = (time) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#1d1e21';
      ctx.beginPath();
      for (const d of dots) {
        const wave = 0.5 + 0.5 * Math.sin(d.hx * 0.009 - d.hy * 0.012 - time * 0.45);
        const r = step * (0.37 + 0.12 * wave);
        ctx.moveTo(d.x + r, d.y);
        ctx.arc(d.x, d.y, r, 0, 6.2832);
      }
      ctx.fill();
      if (fl && bolt) {
        const R = Math.max(w * 0.2, 130), glow = ctx.createRadialGradient(bolt.x, bolt.y, 0, bolt.x, bolt.y, R);
        [[0, 1.25], [0.22, 1], [0.5, 0.45], [1, 0]].forEach(([at, a]) => glow.addColorStop(at, `rgba(255, 254, 249, ${Math.min(1, a * fl)})`));
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
      }
    };
    const loop = (now) => {
      // Fixed 60 steps a second, so it moves the same on a 144Hz screen.
      const n = Math.min(4, Math.floor((now - last) / 16.6));
      if (n > 0) {
        last = now;
        if (w && now > strikeAt) {
          if (!bolt) bolt = { x: w * (0.25 + Math.random() * 0.5), y: h - (h - wordTop) * (0.2 + Math.random() * 0.3) };
          const age = (now - strikeAt) / 1000;
          fl = flash(age);
          if (age > 1.5) { fl = 0; bolt = null; strikeAt = now + 3000 + Math.random() * 3000; }
          footer.style.setProperty('--strike', fl.toFixed(3));
        }
        for (let i = 0; i < n; i++) move((now - t0) / 1000);
        paint(now / 1000);
      }
      if (on) raf = requestAnimationFrame(loop);
    };

    const refresh = () => { build(); if (still) paint(0); };
    const onMove = (e) => {
      const r = c.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    };
    const onLeave = () => { mouse.x = mouse.y = -1e4; };

    const ro = new ResizeObserver(refresh);
    // The wordmark is the trigger, so the dots only rise once their place is on screen.
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      on = e.isIntersecting && !still;
      if (!on) return;
      last = performance.now();
      strikeAt = last + (arrived ? 900 : 2600); // the first one waits for the letters to form
      if (!arrived && w) { arrived = true; t0 = last; }
      raf = requestAnimationFrame(loop);
    }, { threshold: 0.15 });
    let gone = false;
    document.fonts.ready.then(() => { if (!gone) { ro.observe(c); io.observe(wm); } });
    footer.addEventListener('pointermove', onMove);
    footer.addEventListener('pointerleave', onLeave);
    return () => {
      gone = true; on = false;
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      footer.removeEventListener('pointermove', onMove);
      footer.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return <canvas ref={ref} className="footer-ink" aria-hidden="true" />;
}
