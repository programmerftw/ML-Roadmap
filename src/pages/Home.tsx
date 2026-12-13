import { ArrowRight, ArrowUpRight, BookOpen, CheckCircle2, Clock3, Download, FolderKanban, LayoutGrid, List } from 'lucide-react';
import { Link } from 'react-router-dom';
import ModelStack from '../components/ModelStack';
import PhaseArt from '../components/PhaseArt';
import { numberLabel, phases, unitPath, units } from '../data/roadmapData';
import { useProgress } from '../progress';

function Hero() {
  const { last, done } = useProgress();
  const index = units.findIndex(unit => unit.path === last);
  const resume = units.find((unit, i) => i >= index && !done.includes(unit.path))
    ?? units.find(unit => !done.includes(unit.path));
  return (
    <section className="hero">
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <div className="edition mono"><i />Updated for 2026</div>
          <h1>The AI/ML<br />Roadmap<span>.</span></h1>
          <p>A free, step-by-step curriculum from Python basics to building and shipping production LLM applications.</p>
          <div className="actions">
            <Link className="btn primary" to={resume?.path ?? '/journey'}>
              {!resume ? 'Review roadmap' : index > 0 || done.length ? 'Continue learning' : 'Start learning'} <ArrowRight />
            </Link>
            <Link className="btn" to="/resources"><BookOpen /> Browse resources</Link>
          </div>
        </div>
        <ModelStack />
      </div>
    </section>
  );
}

function PrintGuide() {
  return <div className="print-guide">
    <h1>ML Roadmap · 2026</h1>
    {phases.map(phase => <section key={phase.id}>
      <h2>{phase.title} · ~{phase.hours} hours</h2>
      {phase.lessons.map(({ id, title, resource, exercise }) => <article key={id}>
        <h3>□ {title}</h3><p>{exercise}</p><a href={resource.url}>{resource.title} · {resource.author}</a>
      </article>)}
      <h3>□ Project: {phase.project.title}</h3>
      <ol>{phase.project.steps.map(step => <li key={step}>{step}</li>)}</ol>
    </section>)}
  </div>;
}

export default function Home({ projects = false }: { projects?: boolean }) {
  const { done, list, setState } = useProgress();
  const percent = Math.round(100 * done.length / units.length);
  return (
    <>
      {projects ? <div className="wrap page-heading">
        <div className="mono accent">Practice</div>
        <h1>Projects<span>.</span></h1>
        <p>Build a portfolio one phase at a time. Each brief includes a goal, deliverables, and the lessons you’ll need.</p>
      </div> : <Hero />}
      <section id="path" className="wrap curriculum">
        <div className="section-heading">
          <h2>{projects ? 'All projects' : 'Learning path'}</h2>
          <span className="count">{phases.length} {projects ? 'projects' : 'phases'}</span>
          {!projects && <div className="overall">
            <progress value={done.length} max={units.length} aria-label="Overall progress" />
            {percent}% complete
          </div>}
          <div className="switch" role="group" aria-label="Layout">
            {[LayoutGrid, List].map((Icon, index) => <button key={index} aria-label={index ? 'List view' : 'Grid view'}
              aria-pressed={list === Boolean(index)} onClick={() => setState(prev => ({ ...prev, list: Boolean(index) }))}>
              <Icon size={17} />
            </button>)}
          </div>
        </div>
        <div className={`cards ${list ? 'rows' : ''} ${projects ? 'projects' : ''}`}>
          {phases.map((phase, index) => {
            const steps = units.filter(unit => unit.phase === phase);
            const left = steps.filter(unit => !done.includes(unit.path));
            const projectPath = unitPath(phase, 'project');
            const complete = projects ? done.includes(projectPath) : !left.length;
            return <Link key={phase.id} className={`card color-${index}`} to={projects ? projectPath : left[0]?.path ?? unitPath(phase)}>
              <PhaseArt index={index} />
              <div className="card-copy">
                <div className="mono phase-label">Phase {numberLabel(index)}</div>
                <h3>{projects ? phase.project.title : phase.title}</h3>
                <p>{projects ? phase.project.goal : phase.summary}</p>
              </div>
              <div className="card-meta">
                {complete ? <span className="complete"><CheckCircle2 />Completed</span> : projects ?
                  <span><FolderKanban />{phase.level}</span> : <>
                    <span><BookOpen />{left.length === steps.length ? `${phase.lessons.length} lessons` : `${steps.length - left.length}/${steps.length} done`}</span>
                    <span><Clock3 />~{phase.hours} hrs</span>
                  </>}
                <ArrowUpRight className="open-arrow" />
              </div>
            </Link>;
          })}
        </div>
        {!projects && <div className="path-note">
          <p>Estimates include one project per phase. Progress is saved in this browser.</p>
          <button className="btn" onClick={() => window.print()}><Download /> Print / Save PDF</button>
        </div>}
      </section>
      {!projects && <PrintGuide />}
    </>
  );
}