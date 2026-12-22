import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger);

const TOOLS = [
  ['Laravel', 'APIs, queues and permissions'],
  ['PHP', 'The base of my back ends'],
  ['Postgres', 'Data that has to be right'],
  ['Redis', 'Seat holds and caching'],
  ['WebSockets', 'Screens that update live'],
  ['TypeScript', 'Front ends that stay tidy'],
  ['Three.js', 'Black holes and small games'],
  ['GLSL', 'Shaders written by hand'],
  ['Docker', 'The same setup everywhere'],
];
const STEP = 21; // degrees between two names

// "I build with ___": the names sit on a wheel that page scroll turns.
export default function Stack() {
  const ref = useRef(null);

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
      now = next;
      mark();
      gsap.to(at, { v: now, duration: 0.55, ease: 'power3.out', overwrite: true, onUpdate: draw });
    };
    draw();
    mark();
    ScrollTrigger.create({
      trigger: ref.current, start: 'center 76%', end: 'center 30%', onUpdate: pick, onRefresh: pick,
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
      </div>
    </section>
  );
}
