import { ChevronDown } from 'lucide-react';
import { resourcesForLesson } from '../data/creatorResources';
import ResourceCard from './ResourceCard';

export default function LessonResources({ path }: { path: string }) {
  const items = resourcesForLesson(path);
  if (!items.length) return null;

  return <section className="lesson-resources" aria-labelledby="lesson-resources-heading">
    <h2 id="lesson-resources-heading">Related resources</h2>
    <p className="lesson-resources-intro">Additional explanations and examples for this lesson.</p>
    <div className="lesson-resource-list">
      {items.slice(0, 3).map(item => <ResourceCard resource={item} key={item.id} heading="h3" showPrerequisites />)}
    </div>
    {items.length > 3 && <details className="lesson-resources-more">
      <summary>More resources ({items.length - 3}) <ChevronDown size={16} aria-hidden="true" /></summary>
      <div className="lesson-resource-list">
        {items.slice(3).map(item => <ResourceCard resource={item} key={item.id} heading="h3" showPrerequisites />)}
      </div>
    </details>}
  </section>;
}
