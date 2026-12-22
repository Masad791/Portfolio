import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { profileData } from '../data/profileData';
import { projects } from '../data/projectsData';
import { usePortalTransition } from '../context/PortalTransitionContext';
import { VariablePhysicsText } from 'motion-organic/react';

gsap.registerPlugin(ScrollTrigger);

const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const DARK = ['singularity', 'devpulse', 'cinebook']; // pictures that need light letters on them
const FLICKS = projects.length; // quick changes while the page opens, one per project

// A project picture in the middle, the two words split out from behind it. The picture
// flicks through every project once, then changes slowly, dissolving through ink dots.
export default function Hero() {
  const ref = useRef(null);
  const [step, setStep] = useState(0);
  const { navigateWithPortal } = usePortalTransition();
  const at = (n) => projects[(n + projects.length) % projects.length];
  const project = at(step);

  useEffect(() => {
    if (still()) return;
    let timer = 0, seen = true;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; });
    io.observe(ref.current);
    const next = (n) => {
      timer = setTimeout(() => {
        const go = seen && !document.hidden && (n < FLICKS || !ref.current.querySelector('.hero-shot:hover'));
        if (go) setStep(n + 1);
        next(go ? n + 1 : n);
      }, n < FLICKS ? 110 : 2800);
    };
    // Start once the pictures are here, so the opening never flicks through blanks.
    const ready = Promise.all(projects.map((p) => { const i = new Image(); return new Promise((r) => { i.onload = i.onerror = r; i.src = p.image; }); }));
    let gone = false;
    Promise.race([ready, new Promise((r) => setTimeout(r, 2500))]).then(() => { if (!gone) next(0); });
    return () => { gone = true; clearTimeout(timer); io.disconnect(); };
  }, []);

  useGSAP(() => {
    if (still()) return;
    gsap.timeline()
      .from('.hero-shot', { scale: 0, duration: 0.9, ease: 'expo.out' }, 0.1)
      .from('.hero-word.is-top span', { yPercent: 105, duration: 1.1, ease: 'expo.out' }, 0.95)
      .from('.hero-word.is-low span', { yPercent: -105, duration: 1.1, ease: 'expo.out' }, 0.95)
      .from('.hero-side, .hero-meta', { autoAlpha: 0, duration: 0.7 }, 1.4);

    // Leaving: the words part and the picture carries on between them.
    const away = { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: 0.5 };
    gsap.to('.hero-word.is-top', { xPercent: -16, ease: 'none', scrollTrigger: away });
    gsap.to('.hero-word.is-low', { xPercent: 16, ease: 'none', scrollTrigger: away });
  }, { scope: ref });

  const open = (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    navigateWithPortal(`/project/${project.id}`, e, { transition: project.transition, word: project.transitionWord || project.title });
  };

  const words = (
    <>
      <span className="hero-word is-top" aria-hidden="true"><span>{profileData.rolePrefix}</span></span>
      <span className="hero-word is-low" aria-hidden="true"><span>{profileData.roleHighlight}</span></span>
    </>
  );

  return (
    <section id="hero" ref={ref}>
      <h1 className="hero-words" aria-label={`${profileData.rolePrefix} ${profileData.roleHighlight}`}>{words}</h1>
      <a className="hero-shot" href={`/project/${project.id}`} onClick={open} aria-label={`Open ${project.title}`}>
        <img src={at(step - 1).image} alt="" />
        <img key={step} className={step > FLICKS ? 'is-inking' : undefined} src={project.image} alt="" />
      </a>
      {/* The same words again, cut to the picture, in whichever colour reads on it. */}
      <div className={`hero-words on-shot ${DARK.includes(project.id) ? 'is-pale' : ''} ${step > FLICKS ? 'is-slow' : ''}`} aria-hidden="true">{words}</div>
      <p className="hero-side is-left">{profileData.fullName}</p>
      <p className="hero-side is-right">Full stack developer</p>
      <div className="hero-meta">
        <VariablePhysicsText color="var(--muted)" minWeight={300} maxWeight={800} continuousWave={true}>
          Scroll to explore
        </VariablePhysicsText>
      </div>
    </section>
  );
}
