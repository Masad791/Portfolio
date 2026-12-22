import React, { useEffect, useRef, useState } from 'react';
import { projects } from '../data/projectsData';
import { MoPortalLink } from '../context/PortalTransitionContext';

const LINKS = [
  ['hero', 'Home'],
  ['skills', 'Stack'],
  ['services', 'What I build'],
  ['projects', 'Featured work'],
  ['gallery', 'Gallery'],
  ['contact', 'Contact'],
];

// Full-screen menu that grows out of the nav pill: sections on the left, every project on the right.
export default function SiteMenu({ open, onClose, onGo }) {
  const ref = useRef(null);
  const closeRef = useRef(null);
  const [preview, setPreview] = useState(0);

  useEffect(() => {
    ref.current.inert = !open;
    if (!open) return;
    const back = document.activeElement;
    const main = document.querySelector('main');
    main.inert = true;
    document.documentElement.style.overflow = 'hidden';
    closeRef.current.focus({ preventScroll: true });
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      main.inert = false;
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      back?.focus?.({ preventScroll: true });
    };
  }, [open]);

  return (
    <div className={`site-menu${open ? ' is-open' : ''}`} id="site-menu" ref={ref} role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" className="site-menu-close" ref={closeRef} onClick={onClose}>Close</button>
      <div className="site-menu-in container">
        <ul className="site-menu-links">
          {LINKS.map(([id, label], i) => (
            <li key={id} style={{ '--i': i }}>
              <a href={`#${id}`} onClick={(e) => { onClose(); onGo(e, id); }}><span>{label}</span></a>
            </li>
          ))}
        </ul>
        <div className="site-menu-work">
          <div className="site-menu-art" aria-hidden="true">
            {projects.map((p, i) => (
              <img key={p.id} src={open ? p.thumb : undefined} alt="" className={i === preview ? 'is-on' : ''} />
            ))}
          </div>
          <ul>
            {projects.map((p, i) => (
              <li key={p.id}>
                <MoPortalLink
                  to={`/project/${p.id}`}
                  transition={p.transition}
                  word={p.transitionWord || p.title}
                  onClick={onClose}
                  onMouseEnter={() => setPreview(i)}
                  onFocus={() => setPreview(i)}
                >
                  {p.title}
                </MoPortalLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
