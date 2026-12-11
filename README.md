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
