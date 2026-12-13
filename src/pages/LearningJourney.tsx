import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronDown, Circle, Code2, FolderKanban } from 'lucide-react';
import { checks } from '../data/checks';
import { numberLabel, phases, units } from '../data/roadmapData';
import { useProgress } from '../progress';
import ResourceLink from '../components/ResourceLink';
import PythonExample from '../components/PythonExample';
import { examples, lectures } from '../data/examples';
import LessonResources from '../components/LessonResources';

function QuickCheck({ id }: { id: keyof typeof checks }) {
  const [choice, select] = useState<number>();
  const { question, choices, correct, explanation } = checks[id];
  return <details className="quiz">
    <summary>Quick check <ChevronDown size={18} /></summary>
    <fieldset>
      <legend>{question}</legend>
      {choices.map((text, index) => <label key={text}>
        <input type="radio" name={id} checked={choice === index} onChange={() => select(index)} />
        {text}
      </label>)}
    </fieldset>
    <p role="status">{choice !== undefined && <>
      <strong>{choice === correct ? 'Correct.' : 'Not quite.'}</strong> {explanation}
    </>}</p>
  </details>;
}

export default function LearningJourney() {
  const { pathname } = useLocation();
  const { done, toggle, setState, temporary } = useProgress();
  const index = units.findIndex(unit => unit.path === pathname);
  useEffect(() => {
    if (index !== -1) setState(prev => ({ ...prev, last: pathname }));
  }, [index, pathname, setState]);

  if (index === -1) return <Navigate to="/journey" replace />;
  const unit = units[index];
  const { phase } = unit;
  const steps = units.filter(item => item.phase === phase);
  const position = steps.indexOf(unit);
  const lesson = phase.lessons[position];
  const lecture = lectures.find(video => video.phase === phase);
  const complete = done.includes(pathname);
  const next = units[index + 1];
  const count = steps.filter(step => done.includes(step.path)).length;

  return <div className={`wrap study core-reader color-${phases.indexOf(phase)}`}>
    <Link className="back" to="/journey"><ArrowLeft size={16} /> Learning path</Link>
    <div className="study-layout">
      <aside>
        <div className="mono phase-label">Phase {numberLabel(phases.indexOf(phase))}</div>
        <h2>{phase.title}</h2>
        <p>{phase.level} · ~{phase.hours} hours</p>
        <progress value={count} max={steps.length} aria-label="Phase progress" />
        <nav aria-label="Lessons in this phase">
          {steps.map(step => <Link key={step.path} to={step.path} aria-current={step === unit ? 'step' : undefined}>
            {done.includes(step.path) ? <CheckCircle2 className="complete" aria-label="Completed" />
              : step === steps[steps.length - 1] ? <FolderKanban /> : <Circle />}
            {step.title}
          </Link>)}
        </nav>
        {!temporary && <small>{count} of {steps.length} complete · Saved in this browser</small>}
      </aside>
      <article className="lesson">
        <div className="mono phase-label">{phase.title} · {lesson ? `Lesson ${numberLabel(position)} / ${numberLabel(phase.lessons.length - 1)}` : 'Project'}</div>
        <h1>{unit.title}</h1>
        {lesson ? <>
          <p>{lesson.insight}</p>
          {lesson.id === 'python' && <p className="setup">First time coding? <a className="text-link" href="https://www.python.org/downloads/" target="_blank" rel="noreferrer">Install Python 3</a>, then open the downloaded example in IDLE and choose Run → Run Module. You can also use a terminal.</p>}
          <h2>Worked example</h2>
          <p>{examples[lesson.id].walkthrough}</p>
          <PythonExample key={lesson.id} example={examples[lesson.id]} name={`demo-${lesson.id}`} />
          <h2>Study material</h2>
          <ResourceLink resource={lesson.resource} />
          <section className="task">
            <h2><Code2 size={20} /> Try it yourself</h2>
            <p>{lesson.exercise}</p>
          </section>
          <QuickCheck key={lesson.id} id={lesson.id} />
        </> : <>
          <p>{phase.project.goal}</p>
          <section className="task">
            <h2><FolderKanban size={20} /> Project brief</h2>
            <ol>{phase.project.steps.map(step => <li key={step}>{step}</li>)}</ol>
          </section>
          <p>Use the lessons in this phase for reference. Include setup instructions, your results, and one thing you would improve in your project README.</p>
        </>}
        <div className="lesson-actions">
          <button className={`btn ${complete ? 'complete' : 'primary'}`} aria-pressed={complete}
            onClick={() => toggle('done', pathname)}>
            <Check />{complete ? 'Completed · Undo' : 'Mark complete'}
          </button>
          <Link className="next" to={next?.path ?? '/journey'}>
            {!next ? 'Back to path' : !lesson ? 'Next phase' : position === phase.lessons.length - 1 ? 'Project' : 'Next lesson'} <ArrowRight />
          </Link>
        </div>
        <LessonResources path={pathname} />
        {lecture && <section id="watch" className="source-item">
          <h2>Watch for this phase</h2>
          <ResourceLink resource={lecture} />
          <p>{lecture.focus}</p>
        </section>}
      </article>
    </div>
  </div>;
}
