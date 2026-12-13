import { units } from './roadmapData';
import { trackUnits } from './inference';

const home = {
  title: 'AI/ML Curriculum',
  description: 'Learn machine learning from Python through production LLMs with practical projects, inference labs and free study materials.',
};

export const pages: Record<string, typeof home> = {
  '/': home,
  '/journey': { title: 'Learning path', description: home.description },
  '/projects': { title: 'Projects & labs', description: 'Build portfolio projects and run 12 inference labs on a CPU with Python.' },
  '/resources': { title: 'Resources', description: 'Find lectures, research papers, reference code and guides by topic, format and learning phase.' },
  '/inference': { title: 'LLM Inference', description: 'Follow a token from transformer attention to production serving. Study GPU execution, compression, scheduling, distributed inference and deployment in 12 phases.' },
  '/inference/notebook': { title: 'Inference notebook', description: 'Track milestones, capture questions, compare benchmarks and export your local learning notes.' },
};

for (const { phase, path, title } of units) {
  const lesson = phase.lessons.find(item => item.title === title);
  pages[path] = { title, description: lesson?.insight ?? phase.project.goal };
}
for (const { phase, path, title, lesson } of trackUnits) {
  pages[path] = { title: `${title} · ${phase.title}`, description: lesson?.body[0] ?? phase.lab.goal };
}
