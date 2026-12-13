import { Bookmark, Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { phases } from '../data/roadmapData';
import { track } from '../data/inference';
import { findResources, resourceFormats } from '../data/resourceLibrary';
import ResourceCard from '../components/ResourceCard';
import { useProgress } from '../progress';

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
  const matches = findResources(params, saved);
  return <div className="wrap library">
    <div className="page-heading">
      <div className="mono accent">Library</div>
      <h1>Resources<span>.</span></h1>
      <p>Videos, courses, papers and guides for every stage of the curriculum. Save useful resources to return to later.</p>
    </div>
    <section className="library-filters" aria-label="Filter resources">
      <label className="library-search"><Search size={18} aria-hidden="true" /><input type="search" aria-label="Search resources" placeholder="Search by title, topic or author" value={term} onChange={e => filter('q', e.target.value)} /></label>
      <select aria-label="Phase" value={phase ?? ''} onChange={e => filter('phase', e.target.value)}>
        <option value="">All phases</option>
        <optgroup label="AI/ML roadmap">
          {phases.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </optgroup>
        <optgroup label="LLM Inference">
          <option value="inference">All inference phases</option>
          {track.map(item => <option key={item.id} value={`inference-${item.id}`}>{item.title}</option>)}
        </optgroup>
        <option value="exploration">Further exploration</option>
      </select>
      <select aria-label="Format" value={format ?? ''} onChange={e => filter('format', e.target.value)}>
        <option value="">All formats</option>
        {resourceFormats.map(item => <option key={item}>{item}</option>)}
      </select>
      <button className="btn library-saved" aria-pressed={onlySaved} onClick={() => filter('saved', onlySaved ? '' : '1')}><Bookmark aria-hidden="true" /> Saved ({saved.length})</button>
    </section>
    <div className="library-results">
      <span role="status" aria-live="polite">{matches.length} {matches.length === 1 ? 'resource' : 'resources'}</span>
      {params.size > 0 && <button onClick={() => setParams({})}>Clear filters</button>}
      <span className="library-order">{term.trim() ? 'Best matches' : 'Curriculum order'}</span>
    </div>
    {matches.length ? <div className="resource-grid">
      {matches.map(item => <ResourceCard key={item.url} resource={item} topic={item.phase.title} />)}
    </div> : <div className="library-empty">
      <Bookmark size={24} aria-hidden="true" />
      <h2>{onlySaved && !saved.length ? 'Your saved resources will appear here' : 'No matching resources'}</h2>
      <p>{onlySaved && !saved.length ? 'Use the bookmark on any resource to keep it in this browser.' : 'Try a broader search or choose another phase or format.'}</p>
      <button className="btn" onClick={() => setParams({})}>Browse all resources</button>
    </div>}
  </div>;
}
