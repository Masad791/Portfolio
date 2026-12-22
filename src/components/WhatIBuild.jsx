import React from 'react';
import { projects } from '../data/projectsData';
import { MoPortalLink } from '../context/PortalTransitionContext';

const ROWS = [
  ['Real-time apps', 'Live voice and live seat maps, where a slow second is a bug.', ['voice-changer', 'cinebook']],
  ['APIs and back ends', 'Laravel APIs split into modules, with a permission on every admin route.', ['finance-system', 'task-management-api']],
  ['Everyday tools', 'Software that runs on your own machine and keeps your data there.', ['bookmark-panels', 'video-upscaler']],
  ['Interactive web', 'Shaders, WebGL scenes and fast front ends, this page included.', ['singularity', 'devpulse']],
].map(([title, text, ids]) => ({ title, text, items: ids.map((id) => projects.find((p) => p.id === id)) }));

export default function WhatIBuild() {
  return (
    <section id="services" className="build-section">
      <div className="container">
        <h2>What I build</h2>
        <ul className="build-list">
          {ROWS.map((r) => (
            <li className="build-row" key={r.title}>
              <h3>{r.title}</h3>
              <p>{r.text}</p>
              <div className="build-proof">
                {r.items.map((p) => (
                  <MoPortalLink
                    key={p.id}
                    to={`/project/${p.id}`}
                    transition={p.transition}
                    word={p.transitionWord || p.title}
                    aria-label={`${p.title}, open case study`}
                  >
                    <img src={p.thumb} alt="" loading="lazy" width="480" height="480" />
                    <span>{p.title}</span>
                  </MoPortalLink>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
