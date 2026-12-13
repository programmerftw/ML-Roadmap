import { useEffect } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronDown, Circle, Code2, NotebookPen } from 'lucide-react';
import PythonExample from '../components/PythonExample';
import { InferenceTool } from '../components/InferenceTools';
import ResourceLink from '../components/ResourceLink';
import { pathFor, track, trackUnits } from '../data/inference';
import type { InferencePhase } from '../data/inference/types';
import { numberLabel } from '../data/roadmapData';
import { useProgress } from '../progress';
import { PhaseNotes } from './Notebook';
import LessonResources from '../components/LessonResources';

function Lab({ phase }: { phase: InferencePhase }) {
  const { lab } = phase;
  return <>
    <p>{lab.goal}</p>
    <PythonExample example={lab} name={`${phase.id}-lab`} />
    <section className="task">
      <h2>Optional project · Test a real system</h2>
      <p>Check hardware, memory and any cloud costs first. Use your own test environment.</p>
      <ol>{lab.steps.map(step => <li key={step}>{step}</li>)}</ol>
    </section>
    <Link className="text-link" to={`/inference/notebook#${phase.id === 'metrics' ? 'benchmarks' : 'experiments'}`}>Record your results in the notebook</Link>
  </>;
}

function Sources({ phase }: { phase: InferencePhase }) {
  const videos = phase.sources.filter(item => item.format === 'Video');
  const other = phase.sources.filter(item => item.format !== 'Video');
  return <section id="sources">
    <h2>Watch for this phase</h2>
    {videos.map(source => <div className="source-item" key={source.url}>
      <ResourceLink resource={source} /><p>{source.focus}</p>
    </div>)}
    <h2>Further reading & code</h2>
    {other.map(source => <div className="source-item" key={source.url}>
      <ResourceLink resource={source} /><p>{source.focus}</p>
    </div>)}
  </section>;
}

export default function InferenceReader() {
  const { pathname } = useLocation();
  const { inference, toggle, setState } = useProgress();
  const index = trackUnits.findIndex(unit => unit.path === pathname);
  useEffect(() => {
    if (index >= 0) setState(prev => ({ ...prev, lastInference: pathname }));
  }, [index, pathname, setState]);
  if (index < 0) return <Navigate to="/inference" replace />;
  const unit = trackUnits[index];
  const { phase, lesson } = unit;
  const position = track.indexOf(phase);
  const steps = trackUnits.filter(item => item.phase === phase);
  const count = steps.filter(item => inference.includes(item.path)).length;
  const next = trackUnits[index + 1];
  const complete = inference.includes(pathname);
  const nav = <nav aria-label="Phase contents">
    {steps.map(item => <Link key={item.path} to={item.path} aria-current={item === unit ? 'step' : undefined}>
      {inference.includes(item.path) ? <CheckCircle2 className="complete" aria-label="Completed" /> : item.lesson ? <Circle /> : <Code2 />}
      {item.title}
    </Link>)}
  </nav>;
  return <div className={`wrap study inference-reader color-${position % 9}`}>
    <div className="flex-line reader-top">
      <Link className="back" to="/inference#syllabus"><ArrowLeft size={16} /> LLM Inference</Link>
      <Link className="back" to="/inference/notebook"><NotebookPen size={16} /> Notebook</Link>
    </div>
    <details className="quiz mobile-toc">
      <summary>{phase.title} · {count}/{steps.length}<ChevronDown size={17} /></summary>
      {nav}
    </details>
    <div className="study-layout">
      <aside>
        <div className="mono phase-label">Phase {numberLabel(position)} / {track.length}</div>
        <h2>{phase.title}</h2>
        <small>{count} of {steps.length} complete</small>
        <progress value={count} max={steps.length} aria-label="Phase progress" />
        {nav}
        <div className="side-links">
          <Link to="#sources">Watch & read</Link><Link to="#notes">My notes</Link>
        </div>
      </aside>
      <article className="lesson">
        <div className="mono phase-label">{lesson ? `Lesson ${numberLabel(position)}.${numberLabel(steps.indexOf(unit))}` : `Python lab ${numberLabel(position)}`}</div>
        <h1>{unit.title}</h1>
        {lesson ? <>
          {unit === steps[0] && <div className="mental-model">{phase.model}</div>}
          {lesson.body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          <section className="task">
            <h2>Worked example</h2>
            <p>{lesson.example}</p>
          </section>
          <InferenceTool id={lesson.id} />
          <section className="prediction">
            <h2>Check your understanding</h2>
            <p>{lesson.question}</p>
            <details className="quiz">
              <summary>Reveal explanation <ChevronDown size={18} /></summary>
              <p>{lesson.answer}</p>
            </details>
          </section>
        </> : <Lab phase={phase} />}
        <div className="lesson-actions">
          <button className={`btn ${complete ? 'complete' : 'primary'}`} aria-pressed={complete} onClick={() => toggle('inference', pathname)}>
            <Check />{complete ? 'Completed · Undo' : 'Mark complete'}
          </button>
          <Link className="next" to={next?.path ?? '/inference/notebook#milestones'}>
            {!next ? 'Milestones' : !lesson ? 'Next phase' : next.lesson ? 'Next lesson' : 'Python lab'} <ArrowRight />
          </Link>
        </div>
        <section id="notes"><h2>Phase notes</h2><PhaseNotes id={phase.id} /></section>
        <LessonResources path={pathname} />
        <Sources phase={phase} />
        <div className="flex-line reader-tail">
          <Link className="text-link" to={pathFor(phase, 'lab')}>Phase lab</Link>
          <Link className="next" to={next?.path ?? '/inference'}>{next ? 'Continue' : 'Track overview'} <ArrowRight /></Link>
        </div>
      </article>
    </div>
  </div>;
}
