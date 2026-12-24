import { ground } from "@fastwsp/fastwsp";
const { feasible, feasibleBytes, feasibleDigest, feasibleRead, verifyFeasible } = ground.lp;
const { Rational } = ground.num;

// what the checker says of an answer: that it holds, or each reason it fails, a line each
const verdict = (reasons) => (reasons.length ? ["fails", ...reasons].join("\n  ") : "holds");
// a list of exact numbers, written out
const show = (v) => `(${v.join(", ")})`;

// a train to fit between a bus that comes in at 9 and a ferry that leaves at 11, in hours:
// it leaves after the bus, takes an hour at least, and arrives before the ferry
const rows = (ferry) => [[[-1, 0], -9], [[1, -1], -1], [[0, 1], ferry]];
// over x = (leave, arrive), a row a, b says a · x <= b, and a row marked strict a · x < b
const strict = [true, false, true];
// the answer is a point, with the gap it keeps from every strict row:
// the largest they can all keep at once, up to 1
const answer = feasible(rows(11), strict);
const [kind, [leave, arrive], gap] = answer;
console.log(`${kind}: leave at ${leave}, arrive at ${arrive}, with a gap of ${gap}`);

// a train that leaves after 9 and takes an hour at least arrives after 10: with the ferry
// at 10 or half past nine no point meets the rows; y has a multiplier a row, none negative
for (const ferry of [10, "19/2"]) {
  const early = rows(ferry);
  const [kind, y] = feasible(early, strict);
  // the rows times y, added: the left sides cancel and the right sides add to t
  let t = new Rational(0, 1);
  for (const [r, v] of y.entries()) {
    const yr = Rational.parse(v), term = yr.mul(early[r][1]), sum = t.add(term);
    for (const q of [t, yr, term]) q.free();
    t = sum;
  }
  // t below zero says 0 <= t; t at 0 says 0 < 0, as y uses a strict row
  const says = t.equals(0) ? "0 < 0" : `0 <= ${t}`;
  console.log(`the ferry at ${ferry}: ${kind}, y = ${show(y)}, so ${says}`);
  t.free();
}

// the checker reads an answer against the rows and the marks alone, and says why it fails
const half = "1/2";
// leave as the bus comes in, arrive as the ferry leaves: on the edge of both strict rows
const forged = ["point", [9, 11], half];
const edges = verdict(verifyFeasible(rows(11), strict, forged));
console.log(`leave at 9, arrive at 11, with a gap of ${half}: ${edges}`);
// multipliers of a half each refute the ferry at 10, and not the ferry at 11
const halves = ["none", [half, half, half]];
const reused = verdict(verifyFeasible(rows(11), strict, halves));
console.log(`y of a half each, with the ferry at 11: ${reused}`);
const found = verdict(verifyFeasible(rows(11), strict, answer));
console.log(`the point found: ${found}`);

// an answer has one form in bytes: a line padded with spaces to a multiple of 8 bytes with
// its line feed, then each number, x and then the gap, as its numerator and denominator
const data = feasibleBytes(answer);
const size = data.length;
const head = data.indexOf("\n".charCodeAt(0)) + 1;
const line = new TextDecoder().decode(data.subarray(0, head - 1));
const numbers = (size - head) / 32;
console.log(`${size} bytes: "${line}" and its line feed, then ${numbers} numbers of 32 bytes`);
// the digest is the SHA-256 of those bytes, and only those bytes read back as this answer
const digest = feasibleDigest(answer);
const same = feasibleDigest(feasibleRead(data)) === digest;
console.log(`digest ${digest.slice(0, 16)}, read back from its bytes the same: ${same}`);
