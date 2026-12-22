# io

The source of [fastwsp.com](https://fastwsp.com). The project itself is [FastWSP/fastwsp](https://github.com/FastWSP/fastwsp).

GitHub Actions builds the site with Vite and deploys it to GitHub Pages on every push to `main`
(`.github/workflows/pages.yml`). The WebAssembly is the npm package `@fastwsp/fastwsp` at the version
`package.json` pins; the deploy stops unless the site carries those bytes unchanged and its tests pass
(`tools/verify.sh`).

```sh
npm ci
npm run build
npm run verify
```

## How the pages are made

- `src/data/library.json` is the library's own account of itself at the pinned version: the registry
  (its capabilities, strata and bands, and the published method each computes and how), each entry's doc comment
  and signature from the crate, and the works in `ATTRIBUTIONS.md` at the same tag. It stops if the crate and the
  score index the release publishes at its tag name a method, relation or departure differently. `npm run library`
  regenerates it (it needs Rust, and optionally `--python <a Python with fastwsp>` to mark which entries the Python
  package has). Run it after a version bump.
- `src/data/wspds.json` is WSPDS, the Weight-Space Programming Determinism Score (the library's design calls it the
  Core Determinism Score, CDS), at every release up to the pinned one: the method from §4 of the design and the score
  index, each read at the release's tag, row for row, with what changed and a fingerprint of the method.
  `npm run wspds` regenerates it after a version bump. The build stops if the scores at the pinned release differ
  from the registry in `library.json`.
- `npm run build` runs `tools/pages.mjs` first: a page for each algorithm (`/algorithms/<code>/`), each stratum,
  the index, WSPDS (`/wspds/`, with its data as JSON and a CSV for every release), the people, the licences
  (`/licenses/`), the 404, the sitemap and `llms.txt`, all from `library.json`, `wspds.json` and the installed
  packages. They are generated and ignored by git. Then Vite builds every HTML page.
- `examples/` holds the code each algorithm's page shows: one program in Python and one in Rust for each algorithm,
  one in JavaScript where the npm package has the entry, and what each printed (`examples/out/`). The page shows the
  program and its output together. `node tools/examples.mjs` runs them against the pinned version and records what
  they print (Python needs `FASTWSP_PYTHON`, a Python with fastwsp at that version; Rust builds in `examples/rust`,
  which pins the crate); `--check` reruns them and compares. `npm run verify` stops the deploy if an algorithm lacks
  a program or its output, and reruns the JavaScript ones. Run them all after a version bump.
- `public/og/fastwsp.png` is the picture link previews show for every page: the pinned version and the count of
  algorithms, drawn from `library.json` by `npm run og` (`tools/og.mjs`, in the installed Chrome) with the site's
  fonts and colours. Run it after `npm run library`; the tests read back what it was drawn from.
- The lab (`lab/index.html`) and the notebook (`notebook/index.html`) are written here, in `src/lab/`. Which
  algorithm has a place of its own, a scene or a tool on the bench is read from that source at each build
  (`tools/playgrounds.mjs`), and the version the lab shows comes from the pin.
- Each place in the lab has a tile, a small picture of the device it builds, in the light theme and the dark
  (`public/lab/places/`), which its card on the home page shows. `npm run tiles` (`tools/tiles.mjs`, after
  `npm run build`) opens each place in the lab as built, in the installed Chrome, holds its film at a chosen moment
  and keeps only what the world draws, cropped to the device. Run it when a place is added or its device, the
  systems' kit or the world changes; the tests read back what each tile was drawn from.
- No page loads anything from another site. Each page carries the same Content-Security-Policy (`tools/site.mjs`),
  which allows no inline script or style.

## Tests

- `npm test` (`tests/site.test.mjs`, run by `npm run verify` on every deploy) checks the build in `dist/` against
  what the site has promised: every address it has ever served and every anchor on its pages
  (`tests/baseline/`), every address other sites link to, the sitemap, `robots.txt`, `llms.txt`, each page's
  title, description, canonical address, link-preview cards and the picture they show, its structured data, every
  version against the pin, every score against the library, every credited work's link as the attributions wrote it,
  the published method each algorithm computes and how, in the registry's words,
  each playground's tile and what it was drawn from,
  the notices of what it redistributes, and that nothing private is served.
  After a build that adds pages, `node tests/baseline.mjs` adds them to the baseline; it never removes anything.
- `npm run lab-check` runs the programs the lab and the notebook show, in Python, JavaScript and Rust, against the
  pinned release, and checks the lab's own exact arithmetic (`interval.js`, `sym.js`) against the Python package
  (`FASTWSP_PYTHON`, as above; Rust needs cargo).
- `npm run test:lab` presses every control of the lab and the notebook in a real browser (the installed Chrome,
  headless) and reads back what the library computed, against the site as built. On a laptop and on a phone it also
  scrolls a page past its playground, by the wheel and by a finger, and checks that the page moves and nothing in the
  playground does; it follows an algorithm's sections, checking that the bar of them holds under the header and
  shows the one reached; and it checks that each playground's card on the home page shows its tile in the theme
  shown, and that the header hides what passes under it.
- `npm run served`, after a build, asks fastwsp.com for every file of `dist/` and checks that each comes back as
  built, byte for byte. The pages workflow runs it after every deploy, because a deploy can be reported done and still
  serve some files empty.

Run the first three after a version bump.

## Licence

The site's content is © 2026 Peter Styk under CC BY 4.0 (`LICENSE-CONTENT.md`): use it for any purpose, crediting Peter
Styk, fastwsp.com and the FastWSP project, for example `© 2026 Peter Styk · fastwsp.com · the FastWSP project · CC BY 4.0`.
Its code is under the Apache License 2.0 (`LICENSE`, `NOTICE`), as is fastwsp itself. The site serves fastwsp and
Babylon.js, both under the Apache License 2.0, two helpers of Vite under the MIT License, and the fonts Inter and Space
Grotesk under the SIL Open Font License;
their licences and notices are at [fastwsp.com/licenses/](https://fastwsp.com/licenses/).
