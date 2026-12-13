import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import { Github, Linkedin, Twitter } from 'lucide-react';
import Header from './components/Header';
import Home from './pages/Home';
import LearningJourney from './pages/LearningJourney';
import Resources from './pages/Resources';
import { ProgressContext, useProgressState } from './progress';
import { pages } from './data/pages';
import Inference from './pages/Inference';
import InferenceReader from './pages/InferenceReader';
import Notebook from './pages/Notebook';
import { resourceStructuredData } from './data/resourceSeo';
import { findResources } from './data/resourceLibrary';

export function Site() {
  const progress = useProgressState();
  const { pathname, hash, search } = useLocation();
  useEffect(() => {
    const page = pages[pathname];
    document.title = `${page?.title ?? 'Page not found'} · ML Roadmap`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', page?.description ?? '');
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', page?.description ?? '');
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = new URL(pathname, canonical.href).href;
    const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (pathname === '/inference/notebook') {
      const meta = robots ?? document.createElement('meta');
      meta.name = 'robots';
      meta.content = 'noindex';
      if (!robots) document.head.appendChild(meta);
    } else robots?.remove();
    const target = document.getElementById(hash.slice(1) || (pathname === '/journey' ? 'path' : ''));
    if (target) {
      target.scrollIntoView();
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    } else {
      window.scrollTo(0, 0);
      document.getElementById('main')?.focus({ preventScroll: true });
    }
  }, [pathname, hash]);

  useEffect(() => {
    const structuredData = document.getElementById('resource-structured-data');
    if (pathname !== '/resources') {
      structuredData?.remove();
      return;
    }
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    const origin = canonical ? new URL(canonical.href).origin : window.location.origin;
    const script = structuredData ?? document.createElement('script');
    script.id = 'resource-structured-data';
    script.setAttribute('type', 'application/ld+json');
    script.textContent = JSON.stringify(resourceStructuredData(origin, findResources(new URLSearchParams(search), progress.saved)));
    if (!structuredData) document.head.appendChild(script);
  }, [pathname, search, progress.saved]);

  return (
    <ProgressContext.Provider value={progress}>
      <a href="#main" className="skip">Skip to content</a>
      <Header />
      {progress.temporary && <p role="status" className="wrap">Storage unavailable. Your progress will only last for this session.</p>}
      <main id="main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/journey" element={<Home />} />
          <Route path="/journey/:phaseId/:unitId" element={<LearningJourney />} />
          <Route path="/inference" element={<Inference />} />
          <Route path="/inference/notebook" element={<Notebook />} />
          <Route path="/inference/:phaseId/:unitId" element={<InferenceReader key={pathname} />} />
          <Route path="/projects" element={<Home projects />} />
          <Route path="/resources" element={<Resources />} />
          <Route path="*" element={<div className="wrap page-heading"><h1>Page not found</h1><Link to="/">Return to the roadmap</Link></div>} />
        </Routes>
      </main>
      <footer className="wrap">
        <span>Built by <a href="https://github.com/programmerftw">Ujjwal Balaji</a></span>
        <a href="https://github.com/programmerftw/ML-Roadmap" aria-label="View source on GitHub"><Github /></a>
        <a href="https://x.com/UjjwalCodes" aria-label="Ujjwal on X"><Twitter /></a>
        <a href="https://www.linkedin.com/in/ujjwal-balaji-a26711254/" aria-label="Ujjwal on LinkedIn"><Linkedin /></a>
      </footer>
    </ProgressContext.Provider>
  );
}

export default function App() {
  return <BrowserRouter><Site /></BrowserRouter>;
}
