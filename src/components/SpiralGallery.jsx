import React, { useEffect, useRef, useState } from 'react';
import { projects } from '../data/projectsData';
import { usePortalTransition } from '../context/PortalTransitionContext';

const N = projects.length;
const TURN = 48; // degrees between plates
const smooth = (t) => t * t * (3 - 2 * t);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Plates hang on a helix. Page scroll turns it; dragging sideways scrolls the page, so there is one source of truth.
export default function SpiralGallery() {
  const sectionRef = useRef(null);
  const plateRefs = useRef([]);
  const shadeRefs = useRef([]);
  const drag = useRef(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const { navigateWithPortal } = usePortalTransition();

  const scrollToPlate = (i, behavior = 'smooth') => {
    const el = sectionRef.current;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (i / (N - 1)) * (el.offsetHeight - window.innerHeight), behavior });
  };

  useEffect(() => {
    // Reduced motion gets a plain grid from CSS instead.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = sectionRef.current;
    let raf = 0;
    let pos = null;

    const frame = () => {
      if (!plateRefs.current[0]) return; // the page has just been left
      const r = el.getBoundingClientRect();
      const raw = clamp(-r.top / (r.height - window.innerHeight), 0, 1) * (N - 1);
      // Dwell a little on each plate so it faces you before the next one swings in.
      const target = Math.floor(raw) + smooth(raw % 1);
      pos = pos === null ? target : pos + (target - pos) * 0.1;

      const w = plateRefs.current[0].offsetWidth;
      const radius = w * 1.45;
      const rise = w * 0.46;
      for (let i = 0; i < N; i++) {
        let o = i - pos;
        o -= Math.round(o / N) * N; // wrap, so the spiral never runs out
        const angle = o * TURN;
        const facing = Math.cos((angle * Math.PI) / 180);
        const plate = plateRefs.current[i];
        plate.style.transform = `translate(-50%, -50%) translateZ(${-radius}px) translateY(${(o * rise).toFixed(1)}px) rotateY(${angle.toFixed(2)}deg) translateZ(${radius}px)`;
        plate.style.opacity = clamp((N / 2 - Math.abs(o)) * 2, 0, 1).toFixed(2);
        plate.style.pointerEvents = facing > 0.3 ? 'auto' : 'none';
        shadeRefs.current[i].style.opacity = (0.78 * (1 - (facing + 1) / 2) + (Math.abs(o) > 0.5 ? 0.08 : 0)).toFixed(3);
      }
      const near = clamp(Math.round(pos), 0, N - 1);
      if (near !== activeRef.current) {
        activeRef.current = near;
        setActive(near);
      }
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(frame);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const onPointerDown = (e) => {
    if (e.button || drag.current) return;
    drag.current = { id: e.pointerId, x: e.clientX, start: e.clientX, moved: false };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved && Math.abs(e.clientX - d.start) > 6) {
      d.moved = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.moved) window.scrollBy({ top: (d.x - e.clientX) * 1.4, behavior: 'instant' });
    d.x = e.clientX;
  };
  const endDrag = () => {
    const d = drag.current;
    if (d?.moved) setTimeout(() => { drag.current = null; }); // outlive the click that follows a drag
    else drag.current = null;
  };

  const open = (e, p) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    navigateWithPortal(`/project/${p.id}`, e, { transition: p.transition, word: p.transitionWord || p.title });
  };
  const onPlateClick = (e, i) => {
    if (drag.current?.moved) return e.preventDefault();
    const flat = getComputedStyle(plateRefs.current[i]).position !== 'absolute';
    if (flat || i === activeRef.current) return open(e, projects[i]);
    e.preventDefault();
    scrollToPlate(i);
  };

  const p = projects[active];

  return (
    <section id="projects" className="spiral" ref={sectionRef} style={{ '--plates': N }}>
      <div
        className="spiral-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <header className="spiral-head container">
          <h2>Work</h2>
          <p>Eight projects, each made into an object. Scroll or drag to walk around them.</p>
        </header>

        <div className="spiral-scene">
          {projects.map((x, i) => (
            <a
              key={x.id}
              href={`/project/${x.id}`}
              className="plate"
              draggable="false"
              ref={(el) => (plateRefs.current[i] = el)}
              onClick={(e) => onPlateClick(e, i)}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) scrollToPlate(i, 'instant'); }}
              aria-label={`${x.title}, open case study`}
            >
              <img src={x.image} alt="" loading="lazy" draggable="false" />
              <span className="plate-shade" ref={(el) => (shadeRefs.current[i] = el)} />
              <span className="plate-title">{x.title}</span>
            </a>
          ))}
        </div>

        <div className="spiral-label container">
          <div className="spiral-label-in" key={p.id}>
            <h3>{p.title}</h3>
            <p>{p.plate}</p>
            <div className="spiral-actions">
              <a className="spiral-btn" href={`/project/${p.id}`} onClick={(e) => open(e, p)}>Open case study</a>
              {p.live && <a className="spiral-link" href={p.live} target="_blank" rel="noopener noreferrer">Visit live site</a>}
              {!p.live && p.github && <a className="spiral-link" href={p.github} target="_blank" rel="noopener noreferrer">See the code</a>}
            </div>
          </div>
          <ol className="spiral-ticks" aria-hidden="true">
            {projects.map((x, i) => <li key={x.id} className={i === active ? 'is-on' : ''} />)}
          </ol>
        </div>
      </div>
    </section>
  );
}
