// The playground's Worker: fastwsp's WebAssembly runs here, off the page's thread, on the text a play is run on. The
// page starts one for each run and closes it after: a WebAssembly memory grows and never shrinks, and closing the
// Worker is what gives it back. Each call into fastwsp is synchronous and timed; after each the Worker says what it
// ran, how long it took and what the module's memory is. The text comes in the message (the one built in) or is read
// here from the browser's private file system (one a visitor loaded). Nothing leaves the browser.
//
// From the page:  { play, text | name, opts }     the play run on a text: what opts holds is the play's own
//                 { play, again, opts }           a part of the play run again on what the last run gave, no text read
// To the page:
//   { type: "ready", version, memory }            the package loaded, its module instantiated
//   { type: "step", code, ms, memory }            one call into fastwsp done
//   { type: "words", W, bytes, chars }            the text read (src/play/words.js)
//   { type: "done", result, total, memory }       the play's result (its own module)
//   { type: "error", message }
import * as fw from "@fastwsp/fastwsp";
import init from "fastwsp-glue";
import { read, RULES } from "./words.js";
import { textOf, MOST } from "./store.js";
import * as lights from "./lights.js";
import * as find from "./find.js";
import * as guess from "./guess.js";
import * as turns from "./turns.js";
import * as weigh from "./weigh.js";
import * as learn from "./learn.js";
import * as rules from "./rules.js";
import * as squeeze from "./squeeze.js";
import * as stops from "./stops.js";

// a play: asks(opts), what it has read beside the text; settle(W, opts), its options as this text has them;
// run(fw, W, opts, step, more), where `more` holds the text as it was read and the rules it was read by, for a play
// that reads the text again itself; and again(fw, part, opts, step) where a part of it can be run again
const PLAYS = { lights, find, guess, turns, weigh, learn, rules, squeeze, stops };
// the glue's init gives back the instance the package already made: its memory is the module's own
const wasm = await init();
const memory = () => wasm.memory.buffer.byteLength;
postMessage({ type: "ready", version: fw.version, memory: memory() });

const get = async (url) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.text();
};

onmessage = async ({ data }) => {
  try {
    const play = PLAYS[data.play];
    if (!play) throw new Error(`no play is called ${data.play}`);
    const t0 = performance.now();
    const step = (code, fn) => {
      const t = performance.now(), out = fn();
      if (code !== "read") postMessage({ type: "step", code, ms: performance.now() - t, memory: memory() });
      return out;
    };
    if (data.again) {
      if (!play.again) throw new Error(`no part of ${data.play} is run again`);
      return postMessage({ type: "done", result: play.again(fw, data.again, data.opts, step), total: performance.now() - t0, memory: memory() });
    }
    const [splitter, porter, stop, text] = await Promise.all([get(RULES.splitter), get(RULES.porter), get(RULES.stop), data.name ? textOf(data.name) : data.text]);
    if (text.length > MOST) throw new Error(`the text is ${text.length.toLocaleString("en-GB")} characters, and the playground takes ${MOST.toLocaleString("en-GB")}`);
    const W = read(fw, { splitter, porter, stop }, text, step, play.asks(data.opts));
    if (!W.terms.length) throw new Error("the text has no word that counts as a term");
    postMessage({ type: "words", W, chars: text.length, bytes: new TextEncoder().encode(text).length });
    const result = play.run(fw, W, play.settle(W, data.opts), step, { text, rules: { splitter, porter, stop } });
    postMessage({ type: "done", result, total: performance.now() - t0, memory: memory() });
  } catch (e) {
    postMessage({ type: "error", message: e?.message || String(e) });
  }
};
