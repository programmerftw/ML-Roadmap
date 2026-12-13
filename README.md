# ML Roadmap

A free, self-paced AI/ML curriculum by Ujjwal Balaji. Learners can start with Python, math and classical ML, or jump to transformers, LLM applications, retrieval, agents, post-training and production systems.

The core roadmap has nine phases, 45 lessons and nine projects. Each lesson has a worked Python example, a study resource, an exercise and a quick check. Each phase includes a video and viewing prompts.

The separate **LLM Inference** specialization has 12 phases, 71 lessons and 12 Python labs. Start with attention and decoding, then study GPU execution, quantization, serving engines, scheduling, caching, measurement, distributed inference and deployment. Labs and core examples use the Python standard library. Optional extensions can require additional packages, GPUs or paid compute. The site itself does not run models or require API keys.

## Use the roadmap

- Open `/` or `/journey` for the curriculum. Use **Print / Save PDF** below the phases for an offline checklist.
- Open `/inference` for the systems track. Phase progress includes completing its lessons and CPU lab. Real hardware work is recorded separately.
- Use `/inference/notebook` to record phase notes, insights, benchmarks, experiments, questions and milestone evidence. Export a Markdown copy before clearing local storage.
- Press Cmd/Ctrl + K to find a phase, lesson, project or learning resource.
- Browse `/projects` for project briefs and `/resources` for searchable references and bookmarks.
- The resource library includes 60 public educational videos and 20 public guide/code companions from **Avishek Biswas · Neural Breakdown with AVB**, integrated with the existing sources. Related lessons include matching explanations, and Cmd/Ctrl + K can find individual resources. Browse by curriculum phase, format, or author search.
- Completion, last visited lesson, bookmarks, layout and theme are stored in this browser. Clearing site data removes them. There is no account or cross-device sync.

## Local development

Use Node.js 22.18+ with npm. The tests use Node’s native TypeScript support.

```sh
npm ci
npm run dev
```

Run `npm test` for curriculum and simulation checks, `npm run test:python` to execute all example and lab programs with `python3` and verify output, and `npm run lint` for ESLint. Review submitted Python before executing it. Run `npm run build` to type-check and build `dist/`, then `npm run preview` to inspect it.

The production build renders a separate HTML document per route and hydrates it with React. Vercel serves these with `cleanUrls`. Other static hosts need to serve `/path.html` for `/path`. Set `SITE_URL` to your public origin (for example `https://example.org`) for canonical URLs, `sitemap.xml` and `robots.txt`. The build falls back to `VERCEL_PROJECT_PRODUCTION_URL` if present. The notebook is excluded from the sitemap. Never put private notes into course files: all published material is public.

## Updating the course

Edit `src/data/roadmapData.ts`, add a matching question in `src/data/checks.ts` and a worked example in `src/data/examples/`. Correct answer indices start at zero. Add phase art and colors in `src/components/PhaseArt.tsx` and `src/index.css`.

Inference content lives in `src/data/inference/`. Each phase includes a mental model, lessons, a Python lab, real-system extensions and sources with viewing/reading prompts. Update the syllabus keywords and review the question links when changing lessons. Keep IDs stable across both tracks: they form shared URLs and saved completion keys. Resource URLs double as bookmark keys.

AVB resources are curated in `src/data/creatorResources.ts`, with video metadata in `src/data/avbVideos.ts` and public guide/code companions in `src/data/avbCompanions.ts`. Prefer a resource when its content and prerequisites fit the lesson; keep advanced research optional. `/resources` includes structured metadata for the entire library, with source attribution and original links. There is no dedicated creator page or promotional placement. See [the curation notes](docs/avb-curation.md) for public-access checks, research limits and maintenance, and [the source audit](docs/avb-public-sources.json) for the verified public inventory. Update the audit and run `npm test`, `npm run lint` and `npm run build` when changing the collection.

