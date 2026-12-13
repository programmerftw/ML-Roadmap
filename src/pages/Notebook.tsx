import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, ChevronDown, Download, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { track } from '../data/inference';
import { milestones, questions } from '../data/inference/reference';
import { numberLabel } from '../data/roadmapData';
import { exportBook, useNotebook, type Entry } from '../notebook';
import { useProgress } from '../progress';

const fields = {
  Insight: ['Concept', 'What I learned', 'Why it matters'],
  Experiment: ['Goal', 'Model', 'GPU', 'Engine', 'Quantization', 'Setup', 'What I tested', 'Result', 'What I learned'],
  Benchmark: [
    'Model', 'Hardware', 'Engine & version', 'Quantization', 'Context length', 'Output length', 'Concurrency',
    'TTFT (ms)', 'TPOT (ms)', 'Throughput (tokens/s)', 'GPU utilization (%)', 'Memory (GiB)',
    'P95 latency (ms)', 'P99 latency (ms)', 'Quality & cost', 'Test conditions',
  ],
  Question: ['Question', 'My answer'],
};

export function PhaseNotes({ id }: { id: string }) {
  const { book, update, temporary } = useNotebook();
  return <div className="phase-notes">
    <textarea aria-label="Phase notes" rows={4} placeholder="Record an insight, experiment or open question…"
      value={book.notes[id] ?? ''} onChange={event => update({ notes: { ...book.notes, [id]: event.target.value } })} />
    <small>{temporary ? 'Storage unavailable. Export your notebook before leaving.' : 'Saved automatically in this browser.'}</small>
  </div>;
}

function Entries({ kind }: { kind: Entry['kind'] }) {
  const { book, update, toggle } = useNotebook();
  const [edit, setEdit] = useState<Entry | null>(null);
  const [adding, setAdding] = useState(false);
  const entries = book.entries.filter(entry => entry.kind === kind);
  const close = () => { setAdding(false); setEdit(null); };
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values: Entry['fields'] = {};
    const form = new FormData(event.currentTarget);
    for (const key of fields[kind]) {
      const value = String(form.get(key)).trim();
      if (value) values[key] = value;
    }
    if (!values[fields[kind][0]]) return;
    const entry = { kind, fields: values, id: edit?.id ?? crypto.randomUUID() };
    update({ entries: edit ? book.entries.map(item => item.id === edit.id ? entry : item) : [entry, ...book.entries] });
    close();
  }
  function remove(entry: Entry) {
    if (!window.confirm(`Delete this ${kind.toLowerCase()} from your notebook?`)) return;
    update({ entries: book.entries.filter(item => item !== entry), checked: book.checked.filter(key => key !== entry.id) });
    if (edit === entry) close();
  }
  return <>
    {adding || edit ? <form className="entry-form" key={edit?.id ?? 'add'} onSubmit={submit}>
      {fields[kind].map((key, i) => <label key={key}>{key}{i === 0 && ' *'}
        <textarea required={i === 0} rows={['Insight', 'Question'].includes(kind) ? 3 : 1} name={key} defaultValue={edit?.fields[key] ?? ''} />
      </label>)}
      <div className="actions"><button className="btn primary">Save {kind.toLowerCase()}</button>
        <button type="button" className="btn" onClick={close}>Cancel</button></div>
    </form> : <button className="btn" onClick={() => setAdding(true)}><Plus /> Add {kind.toLowerCase()}</button>}
    <div className="records">
      {entries.map(entry => <article key={entry.id}>
        {kind === 'Question' && <label><input type="checkbox" checked={book.checked.includes(entry.id)} onChange={() => toggle(entry.id)} /> Resolved</label>}
        {Object.entries(entry.fields).map(([name, value]) => <p key={name}><b>{name}</b> {value}</p>)}
        <div className="flex-line">
          <button className="text-link" onClick={() => setEdit(entry)} disabled={adding || !!edit}>Edit</button>
          <button aria-label={`Delete ${entry.fields[fields[kind][0]]}`} className="icon" onClick={() => remove(entry)}><Trash2 /></button>
        </div>
      </article>)}
    </div>
  </>;
}

export default function Notebook() {
  const { book, toggle, temporary } = useNotebook();
  const { saved, inference } = useProgress();
  return <div className="wrap notebook">
    <Link className="back" to="/inference"><ArrowLeft size={16} /> LLM Inference</Link>
    <div className="page-heading">
      <h1>Notebook<span>.</span></h1>
      <p>{temporary ? 'Storage unavailable. Export before leaving this tab.' : 'These notes live in this browser only. Export a Markdown copy to keep your work before clearing site data.'}</p>
      <div className="actions">
        <button className="btn primary" onClick={() => exportBook(book, saved, inference)}><Download /> Export notes</button>
        <Link className="btn" to="/resources?saved=1">Bookmarks ({saved.length})</Link>
      </div>
    </div>
    <nav className="book-nav" aria-label="Notebook sections">
      {['Notes', 'Experiments', 'Benchmarks', 'Questions', 'Milestones'].map(label =>
        <Link key={label} to={`#${label.toLowerCase()}`}>{label}</Link>)}
    </nav>
    <section id="notes">
      <h2>Phase notes</h2>
      {track.map((phase, index) => <details key={phase.id} className="quiz">
        <summary>{numberLabel(index)} · {phase.title}{book.notes[phase.id]?.trim() ? ' •' : ''}<ChevronDown size={17} /></summary>
        <PhaseNotes id={phase.id} />
      </details>)}
    </section>
    <section><h2>Key insights</h2><Entries kind="Insight" /></section>
    <section id="experiments"><h2>Experiments</h2><Entries kind="Experiment" /></section>
    <section id="benchmarks"><h2>Benchmark log</h2>
      <p>Record one configuration per run. For a fair comparison, keep the workload and hardware fixed and change one setting at a time.</p>
      <Entries kind="Benchmark" />
    </section>
    <section id="questions"><h2>Questions to revisit</h2>
      {questions.map(([question, slug]) => <div key={slug} className="question-row">
        <label><input type="checkbox" checked={book.checked.includes(slug)} onChange={() => toggle(slug)} />{question}</label>
        <Link to={`/inference/${slug}`} className="icon" aria-label={`Review: ${question}`}><ArrowUpRight /></Link>
      </div>)}
      <Entries kind="Question" />
    </section>
    <section id="milestones"><h2>Milestones</h2>
      <p>These are self-assessments. Check off hardware and production tasks only when you can show evidence. They don’t affect course completion.</p>
      {milestones.map(group => <details key={group.title} className="quiz">
        <summary>{group.title} · {group.items.filter(item => book.checked.includes(item)).length}/{group.items.length} <ChevronDown size={17} /></summary>
        {group.items.map(item => <label key={item}>
          <input type="checkbox" checked={book.checked.includes(item)} onChange={() => toggle(item)} />{item}
        </label>)}
      </details>)}
    </section>
  </div>;
}
