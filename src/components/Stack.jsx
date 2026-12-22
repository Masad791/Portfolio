import React, { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import ToolGlyph from './ToolGlyph';
import { projects } from '../data/projectsData';
import { usePortalTransition } from '../context/PortalTransitionContext';

gsap.registerPlugin(ScrollTrigger);

// Name, what I use it for, and the projects it is in.
const TOOLS = [
  ['Laravel', 'APIs, queues and permissions', ['cinebook', 'finance-system', 'task-management-api']],
  ['PHP', 'The base of my back ends', ['finance-system', 'task-management-api']],
  ['Postgres', 'Data that has to be right', ['cinebook']],
  ['Redis', 'Seat holds and caching', ['cinebook']],
  ['WebSockets', 'Screens that update live', ['cinebook', 'voice-changer']],
  ['TypeScript', 'Front ends that stay tidy', ['devpulse']],
  ['Three.js', 'Black holes and small games', ['singularity']],
  ['GLSL', 'Shaders written by hand', ['singularity', 'video-upscaler']],
  ['Docker', 'The same setup everywhere', ['cinebook']],
];
const STEP = 21; // degrees between two names

// "I build with ___": the line holds still while page scroll turns the wheel, about one name per mouse notch.
export default function Stack() {
  const ref = useRef(null);
  const [active, setActive] = useState(0);
  const { navigateWithPortal } = usePortalTransition();
  const [tool, use, ids] = TOOLS[active];

  const open = (e, p) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    navigateWithPortal(`/project/${p.id}`, e, { transition: p.transition, word: p.transitionWord || p.title });
  };

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // CSS shows a plain list
    const items = gsap.utils.toArray('.wheel li', ref.current);
    const reach = window.innerWidth > 768 ? 4 : 2; // how many neighbours stay visible
    const at = { v: 0 };
    let now = 0;
    const draw = () => items.forEach((li, i) => {
      const o = i - at.v, d = Math.abs(o);
      li.style.transform = `rotateX(${(-o * STEP).toFixed(2)}deg)`;
      li.style.opacity = Math.max(1 - d * 1.5, 0.35 * (1 - d / reach), 0).toFixed(3);
    });
    const mark = () => items.forEach((li, i) => li.classList.toggle('is-on', i === now));
    // Scroll picks the name, the wheel then always settles exactly on it.
    const pick = ({ progress }) => {
      const next = Math.round(progress * (items.length - 1));
      if (next === now) return;
      const far = Math.abs(next - at.v);
      now = next;
      mark();
      setActive(now);
      gsap.to(at, { v: now, duration: Math.min(0.6 + far * 0.12, 1.3), ease: 'power3.out', overwrite: true, onUpdate: draw });
    };
    draw();
    mark();
    // The whole time the line is held still (position: sticky in style.css).
    const line = ref.current.querySelector('.stack-line');
    const rest = () => parseFloat(getComputedStyle(line).top);
    ScrollTrigger.create({
      trigger: ref.current,
      start: () => `top ${rest()}px`,
      end: () => `bottom ${rest() + line.offsetHeight}px`,
      onUpdate: pick,
      onRefresh: pick,
    });
  }, { scope: ref });

  return (
    <section id="skills" className="stack" ref={ref}>
      <div className="container stack-line">
        <h2>I build with</h2>
        <ul className="wheel">
          {TOOLS.map(([name, use]) => (
            <li key={name}>
              <strong>{name}</strong>
              <span>{use}</span>
            </li>
          ))}
        </ul>
        <div className="stack-note">
          <ToolGlyph name={tool} />
          <p aria-hidden="true">{use}</p>
          <p className="stack-used">
            Used in{' '}
            {ids.map((id, i) => {
              const p = projects.find((x) => x.id === id);
              return <React.Fragment key={id}>{i > 0 && ', '}<a href={`/project/${id}`} onClick={(e) => open(e, p)}>{p.title}</a></React.Fragment>;
            })}
          </p>
        </div>
      </div>
    </section>
  );
}
