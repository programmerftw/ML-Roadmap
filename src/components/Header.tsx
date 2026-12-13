import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Github, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { phases, resources, unitPath } from '../data/roadmapData';
import { lectures } from '../data/examples';
import { pathFor, topics, track, trackUnits } from '../data/inference';
import { useProgress } from '../progress';
import { creator, creatorResources } from '../data/creatorResources';

const shortcuts = [
  { title: 'LLM Inference', info: 'Specialization · 12 phases', path: '/inference', keywords: 'gpu serving' },
  { title: 'Inference notebook', info: 'Notes, questions & benchmarks', path: '/inference/notebook', keywords: 'milestones checklist experiments' },
  ...phases.map(phase => ({ title: phase.title, info: 'AI/ML', path: unitPath(phase), keywords: phase.summary })),
  ...track.map((phase, i) => ({ title: phase.title, info: 'LLM Inference', path: pathFor(phase), keywords: topics[i] })),
];
const normalize = (s: string) => s.toLowerCase().replace(/[-_‐–]/g, ' ');
const entries = [
  ...shortcuts,
  ...creatorResources.map(item => ({
    title: item.title, info: `${item.format} · ${creator.authorName}`, path: `/resources#${item.id}`,
    keywords: `${item.author} ${creator.searchAliases} ${item.focus} ${item.prerequisites} ${item.series ?? ''}`,
    priority: item.tier === 'essential' ? 2 : 1,
  })),
  ...resources.map(({ phase, lesson, title, author }) => ({
    title: lesson.title, info: phase.title, path: unitPath(phase, lesson.id), keywords: `${title} ${author} ${lesson.insight}`,
  })),
  ...phases.map(phase => ({ title: phase.project.title, info: 'Project', path: unitPath(phase, 'project'), keywords: phase.project.goal })),
  ...lectures.map(video => ({
    title: video.title, info: `Video · ${video.phase.title}`, path: `${unitPath(video.phase)}#watch`, keywords: video.author,
  })),
  ...trackUnits.map(({ phase, lesson, path, title }) => ({
    title, info: `${lesson ? 'Inference' : 'Lab'} · ${phase.title}`, path,
    keywords: lesson ? `${lesson.body.join(' ')} ${lesson.question}` : phase.lab.goal,
  })),
  ...track.flatMap(phase => phase.sources.map(item => ({
    title: item.title, info: `${item.format} · ${phase.title}`, path: `${pathFor(phase)}#sources`, keywords: item.author,
  }))),
].map(item => ({ ...item, priority: 'priority' in item && typeof item.priority === 'number' ? item.priority : 0, text: normalize(`${item.title} ${item.info} ${item.keywords}`) }));

export default function Header() {
  const { dark, setState } = useProgress();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [query, setQuery] = useState('');
  const header = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const term = normalize(query.trim());
  const terms = term.split(/\s+/);
  const titleScore = (title: string) => terms.filter(word => normalize(title).includes(word)).length;
  const results = !term ? shortcuts : entries.filter(item => terms.every(word => item.text.includes(word)))
    .sort((a, b) => titleScore(b.title) - titleScore(a.title) || b.priority - a.priority);

  function openSearch() {
    setQuery('');
    setMenu(false);
    dialog.current?.showModal();
  }
  useEffect(() => {
    function dismissMenu(event: Event) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setMenu(false);
    }
    function handleKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        openSearch();
      }
      if (event.key === 'Escape') setMenu(false);
    }
    window.addEventListener('keydown', handleKey);
    document.addEventListener('pointerdown', dismissMenu);
    document.addEventListener('focusin', dismissMenu);
    return () => {
      window.removeEventListener('keydown', handleKey);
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
          {[['/', 'Roadmap'], ['/inference', 'LLM Inference'], ['/projects', 'Projects'], ['/resources', 'Resources']].map(([url, title]) => (
            <Link key={url} to={url} onClick={() => setMenu(false)}
              aria-current={pathname === url || (url === '/' && pathname.startsWith('/journey')) || (url === '/inference' && pathname.startsWith('/inference/')) ? 'page' : undefined}>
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
          {results.map(item => (
            <Link key={item.path + item.title} to={item.path} onClick={() => dialog.current?.close()}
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
