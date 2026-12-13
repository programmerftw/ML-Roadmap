import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Code2, NotebookPen } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CacheEstimator } from '../components/InferenceTools';
import { nextStep, topics, track, trackUnits } from '../data/inference';
import { numberLabel } from '../data/roadmapData';
import { useProgress } from '../progress';

export default function Inference() {
  const { inference, lastInference } = useProgress();
  const resume = nextStep(inference, lastInference);
  const completed = track.filter(phase => trackUnits.every(unit => unit.phase !== phase || inference.includes(unit.path)));
  return <div className="track">
    <section className="hero">
      <div className="wrap track-hero">
        <div className="page-heading">
          <div className="edition mono"><i />Systems specialization</div>
          <h1>LLM Inference<span>.</span></h1>
          <p>Follow a token from attention to a production GPU cluster. Learn where time and memory go, then test one optimization at a time.</p>
          <div className="track-stats"><BookOpen size={17} /> {trackUnits.length - track.length} lessons <Code2 size={18} /> {track.length} Python labs</div>
          <div className="actions">
            <Link className="btn primary" to={resume?.path ?? '#syllabus'}>
              {!resume ? 'Review track' : lastInference || inference.length ? 'Resume track' : 'Start track'} <ArrowRight />
            </Link>
            <Link className="btn" to="/inference/notebook"><NotebookPen /> Notebook</Link>
          </div>
        </div>
        <CacheEstimator />
      </div>
    </section>
    <section className="wrap syllabus" id="syllabus">
      <div className="section-heading">
        <h2>Course syllabus</h2>
        <div className="overall">
          <progress value={inference.length} max={trackUnits.length} aria-label="Inference track progress" />
          {completed.length} / {track.length} phases complete
        </div>
      </div>
      <p>Comfortable with Python and matrix multiplication? Start here. Otherwise, begin with <Link className="text-link" to="/journey">AI/ML foundations</Link>. Every lab starts on CPU; real GPU experiments are optional.</p>
      {track.map((phase, index) => {
        const steps = trackUnits.filter(unit => unit.phase === phase);
        const left = steps.filter(unit => !inference.includes(unit.path));
        return <details className="syllabus-row" key={phase.id}>
          <summary>
            <span className="mono accent">{numberLabel(index)}</span>
            <span><strong>{phase.title}</strong><small>{phase.summary}</small></span>
            <span className="phase-total">{left.length === 0 ? <CheckCircle2 className="complete" /> :
              left.length < steps.length ? `${steps.length - left.length} / ${steps.length} done` : `${phase.lessons.length} lessons + lab`}</span>
            <ChevronDown size={20} />
          </summary>
          <div className="syllabus-body">
            <p>{topics[index]}</p>
            {steps.map(unit => <Link key={unit.path} to={unit.path}>
              {inference.includes(unit.path) ? <CheckCircle2 className="complete" /> : unit.lesson ? <BookOpen /> : <Code2 />}
              {unit.title}<ArrowRight />
            </Link>)}
          </div>
        </details>;
      })}
      <div className="path-note">
        <Link className="text-link" to="/resources?phase=inference&format=Video">Browse the video collection</Link>
        <Link className="btn" to="/inference/notebook#milestones">Check milestones <ArrowRight /></Link>
      </div>
    </section>
  </div>;
}
