// Loads the WebAssembly build of @fastwsp/fastwsp from this origin and shows the version it reports, and starts the
// tools that run it on your own text in a Worker (src/text/try.js), on a text of any size (src/text/big.js), and on two people's labels (src/text/agree-page.js).
import "./text/try.js";
import "./text/big.js";
import "./text/agree-page.js";
const out = document.getElementById("wasm");

try {
  const { version } = await import("@fastwsp/fastwsp");
  out.dataset.version = version;
  out.textContent = `WebAssembly: fastwsp ${version}, loaded from this site`;
} catch (e) {
  out.dataset.error = "1";
  out.textContent = `WebAssembly: failed to load (${e.message})`;
}
