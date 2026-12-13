import { Bookmark, Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { phases, resources } from '../data/roadmapData';
import ResourceLink from '../components/ResourceLink';
import { useProgress } from '../progress';

const formats = [...new Set(resources.map(item => item.format))];

export default function Resources() {
  const [params, setParams] = useSearchParams();
  const { saved } = useProgress();
  const term = params.get('q') ?? '';
  const phase = params.get('phase');
  const format = params.get('format');
  const onlySaved = params.has('saved');
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  const matches = resources.filter(item =>
    (!onlySaved || saved.includes(item.url)) && (!phase || phase === item.phase.id) && (!format || format === item.format)
    && `${item.title} ${item.author} ${item.phase.title} ${item.lesson.title}`.toLowerCase().includes(term.trim().toLowerCase()));
  return <div className="wrap library">
    <div className="page-heading">
      <div className="mono accent">Library</div>
      <h1>Resources<span>.</span></h1>
      <p>Courses, papers, videos, and guides from every phase. Bookmark a resource to save it in this browser.</p>
    </div>
    <section className="filters" aria-label="Filter resources">
      <label><Search size={18} /><input type="search" aria-label="Search resources" placeholder="Search by title, topic, or author" value={term} onChange={e => filter('q', e.target.value)} /></label>
      <select aria-label="Phase" value={phase ?? ''} onChange={e => filter('phase', e.target.value)}>
        <option value="">All phases</option>
        {phases.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
      <select aria-label="Format" value={format ?? ''} onChange={e => filter('format', e.target.value)}>
        <option value="">All formats</option>
        {formats.map(item => <option key={item}>{item}</option>)}
      </select>
      <button className="btn" aria-pressed={onlySaved} onClick={() => filter('saved', onlySaved ? '' : '1')}><Bookmark /> Saved ({saved.length})</button>
    </section>
    <div className="result-count">
      <span role="status">{matches.length} {matches.length === 1 ? 'resource' : 'resources'}</span>
      {params.size > 0 && <button onClick={() => setParams({})}>Clear filters</button>}
    </div>
    {matches.length ? <div className="library-list">
      {matches.map(item => <ResourceLink key={item.url} resource={item} topic={item.phase.title} />)}
    </div> : <p className="empty">{onlySaved && !saved.length ? 'No bookmarks yet. Use the bookmark button on a resource to save it here.' : 'Nothing matches these filters. Try a different topic or format.'}</p>}
  </div>;
}
