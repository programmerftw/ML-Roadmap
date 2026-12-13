import { resources, units, type Resource } from './roadmapData.ts';
import { trackSources, trackUnits } from './inference/index.ts';
import { lectures } from './examples/index.ts';
import { creator, creatorResources } from './creatorResources.ts';

export type LibraryResource = Resource & {
  key: string;
  phase: { id: string; title: string };
  focus: string;
  creator?: 'avb';
  priority: number;
  id?: string;
  duration?: string;
};

const allUnits = [...units, ...trackUnits];
const creatorEntries: LibraryResource[] = creatorResources.flatMap(item => {
  const matches = allUnits.filter(unit => item.lessons.includes(unit.path));
  const phases = [...new Map<string, { id: string; title: string }>(matches.map(unit => [
    `${unit.path.startsWith('/inference/') ? 'inference-' : ''}${unit.phase.id}`, unit.phase,
  ])).entries()];
  if (!phases.length) phases.push(['exploration', { id: 'exploration', title: 'Further exploration' }]);
  return phases.map(([key, phase]) => ({
    ...item, key, phase, creator: 'avb' as const, priority: item.tier === 'essential' ? 2 : 1,
  }));
});

export const library: LibraryResource[] = [
  ...resources.map(item => ({ ...item, key: item.phase.id, focus: item.lesson.insight, priority: 0 })),
  ...lectures.map(item => ({ ...item, priority: 0 })),
  ...trackSources.map(item => ({ ...item, priority: 0 })),
  ...creatorEntries,
];

export const bookmarkUrls = [...new Set(library.map(item => item.url))];
export const resourceFormats = [...new Set(library.map(item => item.format))];
const normalize = (value: string) => value.toLowerCase().replace(/[-_‐–]/g, ' ');
const phaseOrder = [...new Set(library.map(item => item.key))];

export function findResources(params: URLSearchParams, saved: string[]) {
  const terms = normalize(params.get('q')?.trim() ?? '').split(/\s+/).filter(Boolean);
  const phase = params.get('phase');
  const format = params.get('format');
  const author = params.get('creator');
  const eligible = library.filter(item => {
    const text = normalize(`${item.title} ${item.author} ${item.phase.title} ${item.focus} ${item.creator === 'avb' ? creator.searchAliases : ''}`);
    return (!params.has('saved') || saved.includes(item.url))
      && (!phase || phase === item.key || (phase === 'inference' && item.key.startsWith('inference-')))
      && (!format || item.format === format)
      && (!author || item.creator === author)
      && terms.every(term => text.includes(term));
  });
  // Browse in curriculum order. Within a topic or equally relevant search results,
  // use the curated recommendations as a tie-breaker.
  const titleScore = (item: LibraryResource) => terms.filter(term => normalize(item.title).includes(term)).length;
  const phaseScore = (item: LibraryResource) => phaseOrder.indexOf(item.key);
  eligible.sort((a, b) => terms.length
    ? titleScore(b) - titleScore(a) || b.priority - a.priority || phaseScore(a) - phaseScore(b)
    : phaseScore(a) - phaseScore(b) || b.priority - a.priority);
  const unique = new Map<string, LibraryResource>();
  for (const item of eligible) if (!unique.has(item.url)) unique.set(item.url, item);
  return [...unique.values()];
}
