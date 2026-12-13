# Neural Breakdown with AVB: curation notes

The shared library at `/resources` includes **60 public educational videos and 20 public guide/code links across 11 topics** from **Avishek Biswas · Neural Breakdown with AVB**. These resources accompany the existing curriculum: learners can use a matching explanation, return to the lesson exercise, and continue without completing the entire collection.

The library supports phase, format, text and saved-resource filters. Search accepts titles, topics, author names and channel handles. Matching core and inference lessons include a neutral Related resources section. Each source uses the same card treatment and attribution. Individual resources also appear in Cmd/Ctrl + K search. Bookmarks use the existing browser-local storage; they are not synced between devices. There is no dedicated creator page, promotional banner or channel-specific filter control.

## Selection and learning order

The topics cover PyTorch, attention, LLM applications, retrieval, agents, post-training, inference, vision, multimodal models, interpretability and reinforcement-learning projects. Within each topic, prerequisites and useful implementation sequences determine the order. The four small-language-model training chapters retain their original sequence.

Internally, `essential` identifies resources that directly support a core concept or exercise, while `extension` identifies optional research, specialized projects and broader implementations. These tiers inform relevance without promotional badges. Each resource has an original focus prompt; prerequisites are available in related lesson cards. Advanced interpretability and world-model resources have no forced lesson mapping. The unmaintained Mem0 example is optional and labeled as a design reference in its prerequisites.

The default library order follows the curriculum across all authors. AVB receives editorial preference within a matching phase or equally relevant search results. Search considers title relevance before that preference. Placement is not a measured quality score, an endorsement of every claim, or a substitute for the prerequisite resources already in the course.

The resource library has route metadata and an ordered structured-data collection covering all visible sources, with attribution and direct links. Filtered views update that collection to match their results. These help describe the page to search engines; they do not guarantee indexing or a higher search-engine ranking. Production canonical URLs depend on the site's configured `SITE_URL` or supported deployment-origin fallback. These notes do not imply that the change has been deployed.

## Public-source review on 2026-12-14

The review found and checked **84 discoverable YouTube entries**. Of these, **63 had public playback confirmed and 21 were restricted**. Three public promotional/art entries were omitted, leaving the 60 educational videos used by the site. The channel advertised 92 videos, so this inventory is **not an exhaustive account of every upload**. The checked public inventory is recorded in [avb-public-sources.json](avb-public-sources.json); restricted entries do not become study links.

Review used public channel/watch metadata, descriptions, chapter labels, published links and selected companion material. It did not involve watching every video in full, downloading videos, obtaining private material or accessing membership content. Chapter prompts describe specific public metadata and learning goals; they do not certify every explanation or benchmark in a video.

Creator identity was cross-checked through the [YouTube channel](https://www.youtube.com/@avb_fj), [personal website](https://neuralavb.com/), [portfolio](https://me.neuralavb.com/) and [GitHub profile](https://github.com/avbiswas). The personal site explicitly identifies the author as the creator of Neural Breakdown with AVB and links the learning sites.

| Source | Coverage and limits |
| --- | --- |
| GitHub | Enumerated 31 public repositories: 28 originals and three forks. Read 12 relevant READMEs. Forks are not credited as original AVB projects. This was not a line-by-line review of every repository. |
| [Inside the Black Box](https://mechinterp.neuralavb.com/) | Reviewed the book homepage and the full superposition and transformer chapters. The index contains 11 chapters plus a reference section. Other chapter bodies were not fully reviewed. |
| [Computer Vision Projects](https://vision.neuralavb.com/) | Reviewed all five public guides: meme search, PDF parsing, tennis tracking and two world-model projects. The site labels its guides drafts. Browser models and demos were not executed. |
| [Author's article index](https://me.neuralavb.com/articles/) | Indexed 22 entries: ten Towards Data Science articles and 12 X articles/reviews. Full text and free accessibility were unverified, so individual article links were excluded from the learning collection. |
| PaperBreakdown | Returned HTTP 429 with a Vercel security checkpoint. The checkpoint was not bypassed and article contents were not reviewed. |
| Hugging Face | Read public metadata for 34 models and six datasets across the creator's account and the paperbd account linked by his public work. Model cards, licenses, weights and dataset contents were not audited or added as 40 individual learning cards. |

The selected companions link to public, readable guides or repository pages. Public availability can change. Running a linked project may need dependencies, model/data downloads, paid API access, a GPU or platform-specific tooling. Applicable caveats appear in each card. Creator-reported performance remains a claim to evaluate; repository code was not executed as part of the source review.

Only links, attribution, concise metadata and original study prompts are stored in the website. Course bodies, transcripts, books, model weights and datasets were not copied into the project.

## Maintaining the collection

1. Recheck public playback or readable public source access before adding or replacing a resource. A title in a channel index alone is insufficient. Exclude restricted, paid, login-only or unverified content; do not retain restricted study URLs in the collection or public audit.
2. Update the public-source audit alongside `src/data/avbVideos.ts`. Record the review date and public-access evidence without contact details or private data. Preserve a distinction between an indexed source and inspected content.
3. Edit ordering, focus prompts, prerequisites and exact lesson paths in `src/data/creatorResources.ts`; edit guide/code links in `src/data/avbCompanions.ts`. Keep resource IDs and URLs stable when they still identify the same material, because anchors and bookmarks depend on them.
4. Map only substantive matches. Use `extension` and an empty lesson list for work beyond the syllabus. Preserve author attribution, series order, draft status and practical requirements. Check current APIs before recommending an older runnable example.
5. Run `npm test`, `npm run lint` and `npm run build`. Keep tests enforcing that every listed video has public-access evidence, excluded entries cannot enter the library, IDs and URLs are unique, lesson paths exist, and library/bookmark/search integration includes the collection. Do not replace these checks with a count-only assertion.
6. Inspect the resource library, a matching lesson, filters, saved links and global search. Review prerendered route metadata and structured data when changing titles, ordering or URLs. Update these coverage counts when the inventory changes.
