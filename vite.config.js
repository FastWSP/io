// fastwsp.com: Vite bundles and minifies every page and content-hashes every asset. The wasm is copied as a
// file and never inlined, so the bytes served are the bytes npm published (tools/verify.sh checks this).
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    sourcemap: false,
  },
});
