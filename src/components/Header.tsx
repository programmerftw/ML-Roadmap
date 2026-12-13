import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Github, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { phases, resources, unitPath } from '../data/roadmapData';
import { useProgress } from '../progress';

const entries = [
  ...phases.map(phase => ({ title: phase.title, info: 'Phase', path: unitPath(phase), keywords: phase.summary })),
  ...resources.map(({ phase, lesson, title, author }) => ({
    title: lesson.title, info: phase.title, path: unitPath(phase, lesson.id), keywords: `${title} ${author} ${lesson.insight}`,
  })),
  ...phases.map(phase => ({ title: phase.project.title, info: 'Project', path: unitPath(phase, 'project'), keywords: phase.project.goal })),
];

export default function Header() {
  const { dark, setState } = useProgress();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState('');
  const header = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const term = query.trim().toLowerCase();
  const results = entries.filter(item => `${item.title} ${item.info} ${item.keywords}`.toLowerCase().includes(term))
    .sort((a, b) => Number(b.title.toLowerCase().includes(term)) - Number(a.title.toLowerCase().includes(term)));

  function openSearch() {
    setQuery('');
    setMenu(false);
    dialog.current?.showModal();
  }
  useEffect(() => {
    function dismissMenu(event: Event) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setMenu(false);
    }
    function shortcuts(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      }
      if (event.key === 'Escape') setMenu(false);
    }
    window.addEventListener('keydown', shortcuts);
    document.addEventListener('pointerdown', dismissMenu);
    document.addEventListener('focusin', dismissMenu);
    return () => {
      window.removeEventListener('keydown', shortcuts);
      document.removeEventListener('pointerdown', dismissMenu);
      document.removeEventListener('focusin', dismissMenu);
    };
  }, []);

  return (
    <header ref={header}>
      <div className="wrap bar">
        <Link className="brand" to="/" onClick={() => setMenu(false)}>
          <img src="/mark.svg" alt="" width="33" height="33" />ML Roadmap
        </Link>
        <nav id="navigation" className={menu ? 'open' : ''} aria-label="Main">
          {[['/', 'Roadmap'], ['/projects', 'Projects'], ['/resources', 'Resources']].map(([url, title]) => (
            <Link key={url} to={url} onClick={() => setMenu(false)}
              aria-current={pathname === url || (url === '/' && pathname.startsWith('/journey')) ? 'page' : undefined}>
              {title}
            </Link>
          ))}
        </nav>
        <div className="utilities">
          <button className="search-trigger" onClick={openSearch} aria-label="Search curriculum">
            <Search size={17} /><span>Search</span><kbd>⌘ K</kbd>
          </button>
          <a className="icon github" href="https://github.com/programmerftw/ML-Roadmap" target="_blank" rel="noreferrer" aria-label="GitHub repository"><Github /></a>
          <button className="icon" aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}
            onClick={() => setState(prev => ({ ...prev, dark: !prev.dark }))}>
            {dark ? <Sun /> : <Moon />}
          </button>
          <button className="icon menu" aria-label="Menu" aria-controls="navigation" aria-expanded={menu} onClick={() => setMenu(!menu)}>
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      <dialog ref={dialog} aria-label="Search curriculum" onClick={e => {
        if (e.target === dialog.current) dialog.current?.close();
      }}>
        <div className="search-field">
          <Search />
          <input type="search" value={query} aria-label="Search curriculum" placeholder="Search lessons, projects, resources…"
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') dialog.current?.querySelector('a')?.click();
              if (e.key === 'ArrowDown') dialog.current?.querySelector('a')?.focus();
            }} />
          <button className="icon" aria-label="Close search" onClick={() => dialog.current?.close()}><X /></button>
        </div>
        <div className="matches" key={term}>
          <p className="mono" role="status">{term ? `${results.length} ${results.length === 1 ? 'result' : 'results'}` : 'Jump to a phase'}</p>
          {(term ? results : results.slice(0, phases.length)).map(item => (
            <Link key={item.title} to={item.path} onClick={() => dialog.current?.close()}
              onKeyDown={event => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  const next = event.key === 'ArrowDown' ? event.currentTarget.nextElementSibling : event.currentTarget.previousElementSibling;
                  if (next instanceof HTMLAnchorElement) next.focus();
                  else if (event.key === 'ArrowUp') dialog.current?.querySelector('input')?.focus();
                }
              }}>
              <span>{item.title}<small>{item.info}</small></span><ArrowRight size={17} />
            </Link>
          ))}
          {!results.length && <p>Try “Python”, “RAG” or “attention”.</p>}
        </div>
      </dialog>
    </header>
  );
}
