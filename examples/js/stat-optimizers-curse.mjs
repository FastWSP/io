import { measure } from "@fastwsp/fastwsp";
const { selectionGain } = measure.stat;

const value = (q) => { const [a, b = "1"] = q.split("/"); return Number(a) / Number(b); };
for (const k of [1, 2, 4, 8, 16]) {
  const [gain, bound] = selectionGain(k, "3/4", 128, 400, 20261204);
  const about = value(gain).toFixed(4);
  console.log(`best of ${k}: false gain ${gain} = ${about}, bound ${bound.toFixed(4)}`);
}
