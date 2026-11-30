# Surya Study Materials

A Docusaurus 3 site for DSA visual walkthroughs, beginner-first System Design interviews, and JavaScript polyfills. Node.js 20+ is required; Java is **not** required to build the site or display its Java examples.

## Development and validation

- Install the locked dependencies with `npm ci`.
- Start local development with `npm start`.
- Generate the production site with `npm run build`.
- Preview that build with `npm run serve`.
- After building, run `npm run test:system-design` for the browser checks. Tests start and stop their own preview server on port 4173.
- For **no-server validation**, build first and run `npm run test:lld-notes:offline`. It checks all 15 playbooks at desktop/mobile widths, note anchors, rendered diagrams, light/dark overflow, and the four supporting pages. Browser requests are fulfilled from local build files; no HTTP server or listening port is opened. Screenshots go to the ignored `test-results/lld-notes-offline` directory. This focused check does not replace the full walkthrough interaction suite.

Browser tests use installed Microsoft Edge on Windows. On other platforms, install Playwright Chromium with `npx playwright install chromium` first. The optional `PLAYWRIGHT_CHANNEL` environment variable can select a different installed browser channel. Test reports and failure screenshots are ignored by Git.

The build checks documentation routes and anchors. Browser tests validate all catalog destinations and pattern anchors, filtering and empty state, mobile layout in light/dark themes, beginner script navigation, and every Mermaid diagram in System Design. Java snippets are educational examples; they are not compiled by these tests.

## Visual study coverage

All 53 DSA problems include an implementation-specific reasoning diagram, invariant explanation and edge-case checkpoint alongside their existing interactive dry runs. The foundations and all 25 pattern topics have focused diagrams; all 15 LLD cases add a state, ownership or accounting invariant to their class/runtime views. Polyfill guides explain microtasks, iterable aggregation, race ordering and cooperative cancellation with executable examples.

The shared visual viewer covers Mermaid, theme-rendered Markdown images, and DSA boards/slide images. It provides zoom, pan, fit, Escape-to-close, keyboard focus restoration and original-image download where available. Mermaid remains SVG and live boards remain HTML/CSS, so enlargement does not rasterize them. Enlarging a low-resolution bitmap cannot recover missing source detail.

- `npm run test:examples` executes the displayed polyfill snippets and selected DSA examples directly from documentation. It is not exhaustive verification of every algorithm or native Promise conformance.
- After a fresh build, `npm run test:study-site:offline` visits every documentation route plus home, blog, welcome post and 404 at desktop/mobile widths, checks diagram rendering, local images, browser errors and light/dark page overflow.
- `node tests/lld-notes.offline.cjs --zoom-only` checks the shared viewer on live DSA boards and Mermaid diagrams, keyboard focus, zoom/reset, Escape and slider navigation.
- `node tests/lld-notes.offline.cjs --asset-only` validates the original SVG illustrations in `static/img/concepts`, including XML, accessible descriptions and text bounds. After building, `--image-only` checks every embedded placement in both themes and viewport sizes, including vector-preserving zoom, mobile pan, download availability and focus restoration.

The spatial illustrations supplement rather than replace dry-run boards and UML: board positions, partition boundaries, water volume, pointer identity, DP witnesses, booking intervals, stale ownership, payment knowledge, hash redistribution, shared glyph state and microtask order each use a representation suited to the concept. Their captions state concrete assumptions and connect the picture to the relevant implementation.

Both offline modes fulfill browser requests from build files without opening a listening port. Screenshots are saved under `test-results/lld-notes-offline`; inspect them for legibility because width assertions alone cannot prove that text is readable. Build and browser checks do not execute Java or verify external PDF images.

## DSA study progress

The [DSA index](docs/dsa/intro.mdx) tracks each problem as Not started, Revisit or Confident. Search matches names and patterns; pattern, difficulty and study-status filters combine. The next-study link prioritizes Revisit problems within the filtered results, then problems not yet started. Confidence is self-reported, not a correctness score. Clearing filters does not clear progress.

Progress stays in local storage in the current browser and site origin, using one versioned key per problem. Open tabs synchronize changes. There is no account, cloud sync or cross-device backup; clearing site data removes progress. Invalid saved statuses are ignored. When storage is blocked or full, the index stays usable but displays a save warning.

After building, `node tests/lld-notes.offline.cjs --progress-only` verifies reload persistence, combined filters, empty-state recovery, single-problem reset, cross-tab updates, invalid and unavailable storage, and desktop/mobile layouts in both themes without starting a server.

## System Design learning area

All 14 non-Parking case studies now include a linked **Complete worked interview lesson** extending the original roadmaps, diagrams and short scripts. Each lesson walks through the customer story, assumptions, object ownership, whiteboard narration, concrete state or arithmetic examples, the critical Java contract, failures and a spoken close. The expansion follows Parking Lot's patient teaching style without copying its domain model or requiring every problem to have the same page count. Parking Lot itself remains unchanged in this pass.

Run `node tests/lld-notes.offline.cjs --playbook-content` for source-only Markdown compilation and coverage checks across those 14 lessons. This does not require a production build or start a browser/server. It does not validate rendered Mermaid, execute Java, verify worked domain semantics, or visually audit source PDFs; use the separate build/browser checks for rendering. Cached PDFs and prior bounded source observations were reused, and previously unreviewed repositories/notes remain explicitly labeled.

Start at [the introduction](docs/system-design/intro.mdx), then SOLID → Strategy → [Parking Lot](docs/system-design/case-studies/parking-lot.md). All 15 case studies have detailed beginner roadmaps, drawing steps, full speaking scripts, worked runtime/failure examples, Java explanations and answered follow-ups. Parking Lot preserves the supplied full playbook and source audit, with an added model-consistency checklist and failure drills. Use the [reusable authoring and rehearsal prompt](docs/system-design/playbook-method.md) for future guides.

The 2026-11-30 expansion fully read seven additional cached case-study PDF text extracts, including both Car Rental files. Together with Parking, all eight supplied case-study PDFs have full text review. This is not visual verification of PDF diagrams or execution of Java; cases without PDFs and unreviewed external sources remain labeled explicitly.

The catalog contains 43 entries: three foundations, 25 patterns (including two clearly marked supplemental topics), and 15 case studies. Multiple pattern entries link to anchored sections in three grouped guides. Collection folders are not counted as additional lessons, and Splitwise implementation is part of the Splitwise guide.

- [Catalog component](src/components/SystemDesignCatalog/index.js): search and category filtering.
- [Foundation metadata](src/data/system-design/foundations.json), [pattern metadata](src/data/system-design/patterns.json), [Parking metadata](src/data/system-design/parking.json), and [case metadata](src/data/system-design/cases.json): one shared source for catalog cards and the source library.
- [Source library](docs/system-design/sources.mdx): original links and narrowly stated review scope.
- [PDF access audit](docs/system-design/source-access.md): public access and extraction results, **not** a blanket content-verification claim.

### Adding or extending a topic

1. Add a Markdown guide under the relevant System Design directory. Use `.md` for CommonMark (Java generics are safe inside fenced code blocks) and `.mdx` only when JSX is needed.
2. Provide requirements/invariants, minimal diagram, incremental DRAW/SAY steps, runtime and failure flows, an original Java example, a justified pattern decision, and practice checkpoints.
3. Add one catalog entry with unique `id` and `slug`, plus `title`, `category`, `kind`, `summary`, `sourceNote`, and labelled HTTPS `sources`. Slugs are relative to `/docs/system-design/`; a grouped topic can include an explicit heading anchor.
4. Distinguish PDF requirements, specific commit-pinned source observations, and original interview models. A downloaded PDF or reachable repository directory is not evidence that every implementation was reviewed. Preserve unverified labels where appropriate.
5. Link third-party PDFs and source instead of copying them into this repository. Keep downloaded research outside the site. Never add credentials or private Drive URLs.
6. Update the intentional topic-count assertion in [the browser tests](tests/system-design.spec.js) and this README if the catalog grows, then build and test.

The original playbook in Downloads is not modified or required at build time; its integrated copy is checked into the site's documentation when committed.

## Deployment

The production URL is configured for Vercel. Use `npm run build` as the build command and `build` as the output directory. Generated output is ignored; commit the source documentation, configuration, and lockfile. No deployment or Git push is performed automatically by development or browser tests.
