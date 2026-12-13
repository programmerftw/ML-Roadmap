import { ArrowUpRight, BookOpen, Bookmark, Code2, FileText, GraduationCap, PlayCircle } from 'lucide-react';
import type { Resource } from '../data/roadmapData';
import { useProgress } from '../progress';

const icons = { Course: GraduationCap, Video: PlayCircle, Guide: BookOpen, Paper: FileText, Code: Code2 };
type StudyResource = Resource & { id?: string; focus: string; duration?: string; prerequisites?: string };

export default function ResourceCard({ resource, topic, heading = 'h2', showPrerequisites = false }: {
  resource: StudyResource; topic?: string; heading?: 'h2' | 'h3'; showPrerequisites?: boolean;
}) {
  const { saved, toggle } = useProgress();
  const selected = saved.includes(resource.url);
  const Icon = icons[resource.format];
  const Heading = heading;

  return <article className="resource-card" id={resource.id}>
    <div className="resource-card-meta">
      <span className="resource-card-format"><Icon size={16} aria-hidden="true" />{resource.format}</span>
      {resource.duration && <span className="resource-card-duration">{resource.duration}</span>}
      <button className="resource-save" onClick={() => toggle('saved', resource.url)}
        aria-pressed={selected} aria-label={`${selected ? 'Unsave' : 'Save'} ${resource.title}`}>
        <Bookmark size={18} fill={selected ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
    </div>
    <Heading className="resource-card-title">
      <a href={resource.url} target="_blank" rel="noreferrer">
        <span>{resource.title}</span><ArrowUpRight size={18} aria-hidden="true" />
      </a>
    </Heading>
    <p className="resource-card-author">{resource.author}</p>
    <p className="resource-card-focus">{resource.focus}</p>
    {showPrerequisites && resource.prerequisites && <details className="resource-prerequisites">
      <summary>Before you start</summary>
      <p>{resource.prerequisites}</p>
    </details>}
    {topic && <div className="resource-card-topic">{topic}</div>}
  </article>;
}
