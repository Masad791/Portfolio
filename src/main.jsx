import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ThemeProvider } from './context/ThemeContext';
import { sound } from './lib/sound';
import './style.css';

sound.bind(document);

// Ink buttons (style.css): the fill starts where the pointer enters and drains to where it leaves.
['pointerover', 'pointerout'].forEach((type) => document.addEventListener(type, (e) => {
  const b = e.target.closest?.('.spiral-btn, .project-link-btn, .cta-send button');
  if (!b || b.contains(e.relatedTarget)) return;
  const r = b.getBoundingClientRect();
  b.style.setProperty('--mx', `${e.clientX - r.left}px`);
  b.style.setProperty('--my', `${e.clientY - r.top}px`);
}, { passive: true }));

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </React.StrictMode>
);
