import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { pathFor, track } from '../data/inference';
import { numberLabel } from '../data/roadmapData';
import { useProgress } from '../progress';

export function LabList() {
  const { inference } = useProgress();
  return <section id="labs" className="lab-list">
    <h2>LLM inference labs</h2>
    <p>Run the first experiment in each lab with Python 3 on a CPU. The follow-up projects use real models, and some require GPU access.</p>
    <div className="library-list">
      {track.map((phase, i) => <Link className="resource" key={phase.id} to={pathFor(phase, 'lab')}>
        <span className="mono accent">{numberLabel(i)}</span>
        <span>{phase.lab.title}<small>{phase.title}</small></span>
        {inference.includes(pathFor(phase, 'lab')) ? <CheckCircle2 className="complete" /> : <ArrowUpRight />}
      </Link>)}
    </div>
  </section>;
}
