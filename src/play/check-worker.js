// The playground's second count: a play's result counted again in plain numbers (each play's own `check`), in a Worker
// that loads nothing of fastwsp, so the page stays free while it counts. Answers one message and is closed by the page.
import { check as lights } from "./lights.js";

const CHECKS = { lights };
onmessage = ({ data }) => {
  try {
    const { settled, ...said } = CHECKS[data.play](data.W, data.result);
    postMessage({ ok: true, ...said });
  } catch (e) {
    postMessage({ ok: false, why: e?.message || String(e) });
  }
};
