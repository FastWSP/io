// Loads the WebAssembly build of @fastwsp/fastwsp from this origin and shows the version it reports, and starts the
// tool that runs it on your own text in a Worker (src/text/try.js).
import "./text/try.js";
const out = document.getElementById("wasm");

try {
  const { version } = await import("@fastwsp/fastwsp");
  out.dataset.version = version;
  out.textContent = `WebAssembly: fastwsp ${version}, loaded from this site`;
} catch (e) {
  out.dataset.error = "1";
  out.textContent = `WebAssembly: failed to load (${e.message})`;
}
