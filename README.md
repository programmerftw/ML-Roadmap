# ML Roadmap

A free, self-paced AI/ML curriculum by Ujjwal Balaji. Learners can start with Python, math and classical ML, or jump to transformers, LLM applications, retrieval, agents, post-training and production systems.

Each phase includes five lessons with a reference, an exercise and a quick check, followed by a project. Time estimates include practice. Some training and serving exercises need extra memory or compute; the website does not run models or require API keys.

## Use the roadmap

- Open `/` or `/journey` for the curriculum. Use **Print / Save PDF** below the phases for an offline checklist.
- Press Cmd/Ctrl + K to find a phase, lesson, project or learning resource.
- Browse `/projects` for project briefs and `/resources` for searchable references and bookmarks.
- Completion, last visited lesson, bookmarks, layout and theme are stored in this browser. Clearing site data removes them. There is no account or cross-device sync.

## Local development

Use Node.js 22.18+ with npm. The tests use Node’s native TypeScript support.

```sh
npm ci
npm run dev
```

Run `npm test` for curriculum checks, `npm run lint` for ESLint, and `npm run build` to type-check and create `dist/`. Use `npm run preview` to inspect that build.

This is a React + TypeScript single-page app built with Vite. `vercel.json` handles direct visits to client routes. Other static hosts need an equivalent fallback to `index.html`.

## Updating the course

Edit `src/data/roadmapData.ts` and add a matching question in `src/data/checks.ts`. Correct answer indices start at zero. Use stable phase and lesson IDs: they form the shared URLs and saved completion keys. Resource URLs double as bookmark keys. For new phases, add the matching illustration in `src/components/PhaseArt.tsx` and color in `src/index.css`.

