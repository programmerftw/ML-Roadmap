import { ArrowUpRight, BookOpen, Bookmark, Code2, FileText, GraduationCap, PlayCircle } from 'lucide-react';
import { type Resource } from '../data/roadmapData';
import { useProgress } from '../progress';

const types = { Course: GraduationCap, Video: PlayCircle, Guide: BookOpen, Paper: FileText, Code: Code2 };

export default function ResourceLink({ resource, topic }: { resource: Resource; topic?: string }) {
  const { saved, toggle } = useProgress();
  const { title, author, url, format } = resource;
  const selected = saved.includes(url);
  const Icon = types[format];
  return (
    <div className="resource">
      <a href={url} target="_blank" rel="noreferrer">
        <span className="resource-icon"><Icon /></span>
        <span>{title}<small>{author} · {format}{topic && ` · ${topic}`}</small></span>
        <ArrowUpRight />
      </a>
      <button className="icon" onClick={() => toggle('saved', url)} aria-pressed={selected}
        aria-label={`${selected ? 'Unsave' : 'Save'} ${title}`}>
        <Bookmark fill={selected ? 'currentColor' : 'none'} />
      </button>
    </div>
  );
}
