import type { Resource } from '../roadmapData';

export type InferencePhase = {
  id: string;
  title: string;
  summary: string;
  // A one-line model of the mechanism, in plain text.
  model: string;
  lessons: {
    id: string;
    title: string;
    body: string[];
    example: string;
    question: string;
    answer: string;
  }[];
  lab: {
    title: string;
    goal: string;
    // Standalone Python 3, standard library only. A model, not a hardware benchmark.
    python: string;
    output: string;
    takeaway: string;
    // Follow-up experiments on a real system; include setup and acceptance criteria.
    steps: string[];
  };
  sources: (Resource & { focus: string })[];
};
