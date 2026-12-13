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

export function Site() {
  const progress = useProgressState();
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const page = pages[pathname];
    document.title = `${page?.title ?? 'Page not found'} · ML Roadmap`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', page?.description ?? '');
    const target = document.getElementById(hash.slice(1) || (pathname === '/journey' ? 'path' : ''));
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname, hash]);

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