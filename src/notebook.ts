import { useSyncExternalStore } from 'react';
import { track } from './data/inference';
import { library } from './data/resourceLibrary';
import { milestones, questions } from './data/inference/reference';

export type Entry = {
  id: string;
  kind: 'Experiment' | 'Benchmark' | 'Insight' | 'Question';
  fields: Record<string, string>;
};

type Book = {
  notes: Record<string, string>;
  entries: Entry[];
  checked: string[];
};

const key = 'ml-roadmap:notebook:v1';
const empty: Book = { notes: {}, entries: [], checked: [] };
const listeners = new Set<() => void>();
let snapshot = empty;
let temporary = false;

function read() {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return empty;
    const data = JSON.parse(raw);
    if (!Array.isArray(data.entries) || !Array.isArray(data.checked) || !data.notes) throw Error();
    return data as Book;
  } catch {
    temporary = true;
    return empty;
  }
}

if (typeof window !== 'undefined') {
  snapshot = read();
  window.addEventListener('storage', event => {
    if (event.key !== key || temporary) return;
    snapshot = read();
    listeners.forEach(listener => listener());
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function update(change: Partial<Book>) {
  snapshot = { ...snapshot, ...change };
  try {
    if (!temporary) localStorage.setItem(key, JSON.stringify(snapshot));
  } catch {
    temporary = true;
  }
  listeners.forEach(listener => listener());
}

export function useNotebook() {
  const book = useSyncExternalStore(subscribe, () => snapshot, () => empty);
  function toggle(item: string) {
    const checked = snapshot.checked;
    update({ checked: checked.includes(item) ? checked.filter(key => key !== item) : [...checked, item] });
  }
  return { book, toggle, update, temporary };
}

export function exportBook(book: Book, saved: string[], done: string[]) {
  const mark = (key: string) => `- [${book.checked.includes(key) ? 'x' : ' '}]`;
  const lines = ['# LLM Inference notebook'];
  for (const phase of track) {
    lines.push(`\n## ${phase.title}`, book.notes[phase.id] || '');
    for (const step of [...phase.lessons, { id: 'lab', title: phase.lab.title }]) {
      lines.push(`- [${done.includes(`/inference/${phase.id}/${step.id}`) ? 'x' : ' '}] ${step.title}`);
    }
  }
  for (const entry of book.entries) {
    lines.push(`\n## ${entry.kind}`, ...Object.entries(entry.fields).map(([key, value]) => `${key}: ${value}\n`));
  }
  lines.push('\n## Questions', ...questions.map(([question, slug]) => `${mark(slug)} ${question}`),
    ...book.entries.filter(e => e.kind === 'Question').map(e => `${mark(e.id)} ${e.fields.Question}`));
  for (const group of milestones) {
    lines.push(`\n## ${group.title}`, ...group.items.map(item => `${mark(item)} ${item}`));
  }
  lines.push('\n## Bookmarks', ...saved.map(url => `- ${library.find(s => s.url === url)?.title ?? 'Resource'}: ${url}`));
  const anchor = document.createElement('a');
  anchor.download = 'inference-notebook.md';
  anchor.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/markdown' }));
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}
