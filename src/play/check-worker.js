// The playground's second count: a play's result counted again in plain numbers (each play's own `check`), in a Worker
// that loads nothing of fastwsp, so the page stays free while it counts. Answers one message and is closed by the page.
import { check as lights } from "./lights.js";
import { check as find } from "./find.js";
import { check as guess } from "./guess.js";
import { check as turns } from "./turns.js";
import { check as weigh } from "./weigh.js";
import { check as learn } from "./learn.js";
import { check as rules } from "./rules.js";
import { check as squeeze } from "./squeeze.js";
import { check as stops } from "./stops.js";

const CHECKS = { lights, find, guess, turns, weigh, learn, rules, squeeze, stops };
onmessage = ({ data }) => {
  try {
    // what the count itself stands on (where the walk settled, each passage's score) stays here: the page needs the verdicts
    const { settled, real, ...said } = CHECKS[data.play](data.W, data.result);
    postMessage({ ok: true, ...said });
  } catch (e) {
    postMessage({ ok: false, why: e?.message || String(e) });
  }
};
