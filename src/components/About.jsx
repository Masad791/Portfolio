import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { profileData } from '../data/profileData';

gsap.registerPlugin(ScrollTrigger);

// Words wrapped in *asterisks* get the accent color.
const TEXT =
  "I'm Asad, a *full stack developer* who builds things out of *passion*. I love turning ideas into tools people actually use, I help out in the *community* whenever I can, and I'm always ready to *learn something new*.";
const PARTS = TEXT.split('*');

// The name is laid over the portrait and inverts where the two cross.
export default function About() {
  const ref = useRef(null);

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const scrub = { trigger: ref.current, start: 'top bottom', end: 'top top', scrub: 0.5 };
    gsap.fromTo('.about-photo', { clipPath: 'inset(38% 26% 0% 26%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: scrub });
    gsap.fromTo('.about-photo img', { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: scrub });
    gsap.fromTo('.about-name', { xPercent: -14 }, { xPercent: 0, ease: 'none', scrollTrigger: scrub });
  }, { scope: ref });

  return (
    <section id="about" className="about" ref={ref}>
      <div className="about-photo">
        <img src={profileData.morphImage} alt={profileData.fullName} width="1254" height="1254" />
      </div>
      <h2 className="about-name">{profileData.name}</h2>
      <p className="about-text">
        {PARTS.map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t))}
      </p>
    </section>
  );
}
