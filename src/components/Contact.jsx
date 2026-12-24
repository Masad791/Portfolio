import React, { useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { profileData } from '../data/profileData';

gsap.registerPlugin(ScrollTrigger);

const EMPTY = { name: '', message: '', email: '', 'bot-field': '' };

// Opens WhatsApp with what they typed, ready to send. Empty form: the usual hello.
const whatsappLink = ({ name, message, email }) => {
  if (!message.trim()) return profileData.socials.whatsapp;
  const text = [
    `Hi Asad, I'm ${name.trim() || 'a visitor to your portfolio'} and I need help with ${message.trim()}`,
    email.trim() && `Write back to me at ${email.trim()}`,
  ].filter(Boolean).join('\n');
  return `${profileData.socials.whatsapp.split('?')[0]}?text=${encodeURIComponent(text)}`;
};

// "Let's build." starts as one line, then scrolling parts it left and right and the message appears in the gap.
// It opens once and stays open.
export default function Contact() {
  const ref = useRef(null);
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const [sent, setSent] = useState(EMPTY); // the last message, for the WhatsApp copy

  useGSAP(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = ref.current;
    const [a, b] = el.querySelectorAll('.cta-big');

    // Where each word sits when the two read as one centred line. offset* ignores transforms, so this is safe mid-way.
    const joined = (word) => {
      const gap = a.offsetHeight * 0.36;
      const total = a.offsetWidth + gap + b.offsetWidth;
      const scale = Math.min(1.12, (el.clientWidth * 0.88) / total);
      const left = (el.clientWidth - total * scale) / 2 + (word === b ? (a.offsetWidth + gap) * scale : 0);
      const mid = Math.min(el.offsetHeight, window.innerHeight) / 2;
      return {
        x: left + (word.offsetWidth * scale) / 2 - (word.offsetLeft + word.offsetWidth / 2),
        y: mid - (word.offsetTop + word.offsetHeight / 2),
        scale,
      };
    };

    const tl = gsap.timeline({ paused: true });
    [a, b].forEach((w) => tl.fromTo(w,
      { x: () => joined(w).x, y: () => joined(w).y, scale: () => joined(w).scale },
      { x: 0, y: 0, scale: 1, duration: 1, ease: 'power2.inOut' }, 0));
    tl.fromTo('.cta-line label, .cta-send, .cta-facts', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3, stagger: 0.12, ease: 'none' }, 0.6);

    let best = 0;
    const openTo = (p, duration = 0.5) => {
      if (p <= best) return; // never closes again
      best = p;
      gsap.to(tl, { progress: p, duration, ease: 'power2.out', overwrite: true });
    };
    // Someone who jumps here from the menu, or stops half way, still gets the form.
    const finish = gsap.delayedCall(1.2, () => openTo(1, 1.4)).pause();
    const onFocus = () => openTo(1, 0.4);
    el.addEventListener('focusin', onFocus);

    ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: '+=70%',
      pin: true,
      onUpdate: (self) => { openTo(self.progress); finish.restart(true); },
      onToggle: (self) => { if (self.isActive) finish.restart(true); },
      onLeave: () => openTo(1),
      onRefresh: () => {
        if (best) return;
        tl.progress(0).invalidate().progress(0.0001).progress(0);
      },
    });
    return () => el.removeEventListener('focusin', onFocus);
  }, { scope: ref });

  const field = (name) => ({
    name,
    value: form[name],
    required: true,
    onChange: (e) => setForm((f) => ({ ...f, [name]: e.target.value })),
  });

  const submit = async (e) => {
    e.preventDefault();
    if (status === 'sending' || form['bot-field']) return;
    setStatus('sending');
    // Copy for Netlify Forms; the email below is the one that decides success.
    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ 'form-name': 'contact', ...form }).toString(),
    }).catch(() => {});
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${profileData.email}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          message: form.message,
          _subject: `New Portfolio Inquiry from ${form.name}`,
          _template: 'table',
        }),
      });
      const data = await res.json();
      if (!res.ok || String(data.success) !== 'true') throw new Error(data.message || res.status);
      setStatus('sent');
      setSent(form);
      setForm(EMPTY);
    } catch (err) {
      console.error('Form submission error:', err);
      setStatus('error'); // keep what they typed
    }
  };

  const [first, second] = profileData.contactPitch.heading.split(' ');

  return (
    <section id="contact" className="cta" ref={ref}>
      <h2 className="sr-only">{profileData.contactPitch.heading}</h2>
      <span className="cta-big" aria-hidden="true">{first}</span>

      <form className="cta-form" name="contact" method="POST" data-netlify="true" onSubmit={submit}>
        <input type="hidden" name="form-name" value="contact" />
        <input {...field('bot-field')} required={false} hidden tabIndex={-1} aria-hidden="true" />
        <p className="cta-line">
          <label>
            Hi Asad, I'm <input {...field('name')} type="text" autoComplete="name" placeholder="your name" />
          </label>{' '}
          <label>
            and I need help with <textarea {...field('message')} rows="1" placeholder="your project" />
          </label>{' '}
          <label>
            Write back to me at <input {...field('email')} type="email" autoComplete="email" placeholder="your email" />
          </label>
        </p>
        <div className="cta-send">
          <button type="submit" disabled={status === 'sending'}>{status === 'sending' ? 'Sending' : 'Send message'}</button>
          <a href={whatsappLink(form)} target="_blank" rel="noreferrer">{form.message.trim() ? 'or send it on WhatsApp' : 'or say hi on WhatsApp'}</a>
        </div>
        <p className="cta-status" role="status">
          {status === 'sent' && <>Thanks, your message is sent. For a faster reply, <a href={whatsappLink(sent)} target="_blank" rel="noreferrer">send it on WhatsApp too</a>.</>}
          {status === 'error' && <>That didn't send. Please <a href={whatsappLink(form)} target="_blank" rel="noreferrer">send it on WhatsApp</a> or email me at <a href={profileData.socials.email}>{profileData.email}</a>.</>}
        </p>
      </form>

      <span className="cta-big" aria-hidden="true">{second}</span>
      <p className="cta-facts">{profileData.contactPitch.highlights.join('. ')}.</p>
    </section>
  );
}
