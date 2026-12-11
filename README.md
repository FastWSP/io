# io

The source of [fastwsp.com](https://fastwsp.com). The project itself is [FastWSP/fastwsp](https://github.com/FastWSP/fastwsp).

GitHub Actions builds the site with Vite and deploys it to GitHub Pages on every push to `main`
(`.github/workflows/pages.yml`). The WebAssembly is the npm package `@fastwsp/fastwsp` at the version
`package.json` pins; the deploy stops unless the site carries those bytes unchanged (`tools/verify.sh`).

```sh
npm ci
npm run build
npm run verify
```

## How the pages are made

- `src/data/library.json` is the library's own account of itself at the pinned version: the registry
  (91 capabilities, strata, bands), each entry's doc comment and signature from the crate, and the works in
  `ATTRIBUTIONS.md` at the same tag. `npm run library` regenerates it (it needs Rust, and optionally
  `--python <a Python with fastwsp>` to mark which entries the Python package has). Run it after a version bump.
- `src/data/wspds.json` is WSPDS, the Weight-Space Programming Determinism Score (the library's design calls it the
  Core Determinism Score, CDS), at every release: the method from §4 of the design and the score index, each read at
  the release's tag, with what changed and a fingerprint of the method. `npm run wspds` regenerates it after a version
  bump. The build stops if the scores at the pinned release differ from the registry in `library.json`.
- `npm run build` runs `tools/pages.mjs` first: a page for each algorithm (`/algorithms/<code>/`), each stratum,
  the index, WSPDS (`/wspds/`, with its data as CSV and JSON), the people, the 404, the sitemap and `llms.txt`, all from `library.json`. They are generated and
  ignored by git. Then Vite builds every HTML page.
- `src/lab/`, `lab/index.html`, `notebook/index.html` and `src/data/playgrounds.json` are exported from the source
  of the lab on styk.tv. A change made here is overwritten by the next export.
- No page loads anything from another site. Each page carries the same Content-Security-Policy (`tools/site.mjs`),
  which allows no inline script or style.
