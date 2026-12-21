// node:assert/strict, as much of it as the library's examples use, for a browser: assert(v) and ok, equal and
// notEqual (Object.is), deepEqual and notDeepEqual (deep and strict: the same prototypes, the same own keys, each
// value deep-equal) and throws (an error thrown; given an object, each of its properties found on the error, deep-equal;
// a RegExp, matched by the error's text; a class, its instance). Each call is counted, so a page can say how many
// checks a program made. tests/site.test.mjs holds it to node:assert/strict on every case it is given and on every
// example a page runs. No DOM: the run Worker and Node both import it.
export class AssertionError extends Error {
  constructor(message) {
    super(message);
    this.name = "AssertionError";
  }
}

const show = (v) => {
  if (typeof v === "string") return JSON.stringify(v);
  if (typeof v === "bigint") return `${v}n`;
  if (Object.is(v, -0)) return "-0";
  if (v === null || typeof v !== "object") return String(v);
  try {
    return JSON.stringify(v, (k, x) => (typeof x === "bigint" ? `${x}n` : x));
  } catch {
    return Object.prototype.toString.call(v);
  }
};

const typed = (v) => ArrayBuffer.isView(v) && !(v instanceof DataView);

export function deepStrict(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  if (typed(a)) return a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
  if (Array.isArray(a) && a.length !== b.length) return false;
  if (a instanceof Map || a instanceof Set || a instanceof Date || a instanceof RegExp) {
    // none of the library's examples compares these; refuse rather than guess
    throw new AssertionError(`deepEqual of a ${a.constructor.name} is not taken here`);
  }
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepStrict(a[k], b[k]));
}

// a fresh assert, its count at 0
export function strict() {
  let count = 0;
  const fail = (message, given) => {
    throw new AssertionError(given === undefined ? message : given instanceof Error ? given.message : String(given));
  };
  const assert = (value, message) => assert.ok(value, message);
  assert.ok = (value, message) => {
    count++;
    if (!value) fail(`The expression evaluated to a falsy value: ${show(value)}`, message);
  };
  assert.equal = (actual, expected, message) => {
    count++;
    if (!Object.is(actual, expected)) fail(`Expected values to be strictly equal: ${show(actual)} !== ${show(expected)}`, message);
  };
  assert.notEqual = (actual, expected, message) => {
    count++;
    if (Object.is(actual, expected)) fail(`Expected "actual" to be strictly unequal to: ${show(expected)}`, message);
  };
  assert.deepEqual = (actual, expected, message) => {
    count++;
    if (!deepStrict(actual, expected)) fail(`Expected values to be strictly deep-equal: ${show(actual)} and ${show(expected)}`, message);
  };
  assert.notDeepEqual = (actual, expected, message) => {
    count++;
    if (deepStrict(actual, expected)) fail(`Expected "actual" not to be strictly deep-equal to: ${show(expected)}`, message);
  };
  assert.throws = (fn, expected, message) => {
    count++;
    if (typeof fn !== "function") fail("The \"fn\" argument must be a function");
    if (typeof expected === "string") [message, expected] = [expected, undefined];
    let error, threw = false;
    try {
      fn();
    } catch (e) {
      threw = true;
      error = e;
    }
    if (!threw) fail("Missing expected exception.", message);
    if (expected === undefined) return;
    if (expected instanceof RegExp) {
      if (!expected.test(String(error))) fail(`The error did not match ${expected}: ${show(String(error))}`, message);
      return;
    }
    if (typeof expected === "function") {
      if (!(error instanceof expected)) fail(`The error is not a ${expected.name}: ${show(String(error))}`, message);
      return;
    }
    for (const k of Object.keys(expected)) {
      if (error === null || typeof error !== "object" || !(k in error) || !deepStrict(error[k], expected[k])) {
        fail(`The error's ${k} is ${show(error?.[k])}, not ${show(expected[k])}`, message);
      }
    }
  };
  Object.defineProperty(assert, "count", { get: () => count });
  return assert;
}
