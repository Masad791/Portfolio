import React, { useLayoutEffect, useRef } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import CustomCursor from './components/CustomCursor';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import ProjectDetailPage from './pages/ProjectDetailPage';
import { projects } from './data/projectsData';
import { PortalTransitionProvider } from './context/PortalTransitionContext';

// Back from a project: the gallery, turned to the project you just had open.
function scrollToProject(id) {
  const gallery = document.getElementById('projects');
  const i = projects.findIndex((p) => p.id === id);
  if (!gallery || i < 0) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { // plain grid
    gallery.querySelector(`a[href="/project/${id}"]`)?.scrollIntoView({ block: 'center', behavior: 'instant' });
    return;
  }
  const top = gallery.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: top + (i / (projects.length - 1)) * (gallery.offsetHeight - window.innerHeight), behavior: 'instant' });
}

function ScrollHandler() {
  const { pathname, hash } = useLocation();
  const last = useRef(pathname);

  useLayoutEffect(() => {
    const from = last.current;
    last.current = pathname;
    if (pathname === '/' && from.startsWith('/project/') && (!hash || hash === '#projects')) {
      scrollToProject(from.slice('/project/'.length));
    } else if (hash) {
      // From another page jump straight there: a smooth scroll gets cut off while the page is still settling.
      const target = document.getElementById(hash.slice(1));
      if (target) setTimeout(() => target.scrollIntoView({ behavior: from === pathname ? 'smooth' : 'instant' }), 100);
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname, hash]);

  return null;
}

function MainLayout() {
  const location = useLocation();
  const isHomePage = location.pathname === '/';

  return (
    <>
      <CustomCursor />
      <ScrollHandler />

      {/* Render Main Navigation on Home Page */}
      {isHomePage && <Navbar />}

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/project/:id" element={<ProjectDetailPage />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <PortalTransitionProvider>
        <MainLayout />
      </PortalTransitionProvider>
    </BrowserRouter>
  );
}
