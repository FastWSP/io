/* fastwsp.com: exact rationals on BigInt, for reading the library's exact texts ("3", "-7/2", "0.857") and for working out a
 * network's every unit exactly, as the formula panel shows it. The library itself does the deciding; the page asks it
 * (fastwsp.ground.net.decide), and checks that what is worked out here agrees (tests/lab/notebook.spec.mjs).
 */
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
export function Q(n, d = 1n) {
	n = BigInt(n); d = BigInt(d);
	if (d === 0n) throw new Error('zero denominator');
	if (d < 0n) { n = -n; d = -d; }
	const g = gcd(n, d) || 1n;
	return { n: n / g, d: d / g };
}
export function q(s) {
	if (typeof s === 'object' && s && 'n' in s) return s;
	s = String(s).trim();
	let m = /^(-?\d+)(?:\/(-?\d+))?$/.exec(s);
	if (m) return Q(m[1], m[2] || 1);
	m = /^(-?)(\d*)\.(\d+)$/.exec(s);
	if (m) return Q(BigInt(m[1] + (m[2] || '0') + m[3]), 10n ** BigInt(m[3].length));
	throw new Error(`not an exact number: ${s}`);
}
export const ZERO = Q(0), ONE = Q(1);
export const add = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => Q(a.n * b.n, a.d * b.d);
export const div = (a, b) => Q(a.n * b.d, a.d * b.n);
export const cmp = (a, b) => { const x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; };
export const abs = (a) => Q(a.n < 0n ? -a.n : a.n, a.d);
export const isZero = (a) => a.n === 0n;
export const str = (a) => (a.d === 1n ? `${a.n}` : `${a.n}/${a.d}`);
export const float = (a) => Number(a.n) / Number(a.d);

// every unit of a network at input x, exactly: [[x], [z and a of L1], ...]; layers as net.layers() gives them
export function trace(layers, x) {
	let a = x.map(q);
	const out = [{ a }];
	for (const [W, b, act] of layers) {
		const z = W.map((row, r) => row.reduce((s, w, c) => add(s, mul(q(w), a[c])), q(b[r])));
		a = z.map((v) => (act === 'relu' ? (v.n < 0n ? ZERO : v) : v));
		out.push({ z, a, act });
	}
	return out;
}
// the decision as the library defines it: the largest output, a tie going to the lowest index
export function argmax(vs) { let k = 0; vs.forEach((v, i) => { if (cmp(v, vs[k]) > 0) k = i; }); return k; }
