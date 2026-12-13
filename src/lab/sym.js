/* fastwsp.com lab: the symmetries of weight space, in exact fractions, as fastwsp's law.sym defines them (NB §2), for the
 * symmetry scene, which draws each move on the way to the canonical form (canonicalMoves); law.sym.canonical gives the
 * form, not the moves. A network here is its layers, [[W, b, act] …] with exact entries, and its names.
 *   rescale: unit r's incoming row and bias times c, its outgoing column times 1/c (relu keeps the function for c > 0);
 *   permute: new unit r is old unit order[r], the next layer's columns moved with them;
 *   canonical: each hidden unit scaled to coprime whole numbers, then the units ordered by row (weights, then bias)
 *   and outgoing column, compared as exact rationals.
 * tools/lab-check.mjs checks permute, rescale and canonical against the Python package. No DOM here.
 */
import { q, Q, mul, div, cmp, str, ONE } from './exact.js';

const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
export const exact = (net) => ({ names: net.names.slice(), layers: net.layers().map(([W, b, act]) => [W.map((r) => r.map(q)), b.map(q), act]) });
const copy = (n) => ({ names: n.names.slice(), layers: n.layers.map(([W, b, act]) => [W.map((r) => r.slice()), b.slice(), act]) });

export function rescale(n, li, unit, c) {
	c = q(c);
	const out = copy(n), [W, b] = out.layers[li], next = out.layers[li + 1][0], inv = div(ONE, c);
	W[unit] = W[unit].map((v) => mul(v, c)); b[unit] = mul(b[unit], c);
	next.forEach((row) => { row[unit] = mul(row[unit], inv); });
	return out;
}
export function permute(n, li, order) {
	const out = copy(n), [W, b, act] = out.layers[li];
	out.layers[li] = [order.map((o) => W[o]), order.map((o) => b[o]), act];
	out.layers[li + 1][0] = out.layers[li + 1][0].map((row) => order.map((o) => row[o]));
	return out;
}
const lex = (a, b) => { for (let i = 0; i < Math.min(a.length, b.length); i++) { const k = cmp(a[i], b[i]); if (k) return k; } return a.length - b.length; };
// the positive whole-number factor that makes a row coprime whole numbers: lcm of the denominators over gcd of the numerators
function factor(row) {
	let l = 1n, g = 0n;
	for (const v of row) { l = (l / gcd(l, v.d)) * v.d; g = gcd(g, v.n); }
	return Q(l, g);
}
// how canonical() would scale and order each hidden layer: { scale: [per unit], order: [new r is old order[r]] }
export function canonicalMoves(n) {
	let cur = copy(n);
	const moves = [];
	for (let li = 0; li < cur.layers.length - 1; li++) {
		const [W, b, act] = cur.layers[li];
		const scale = W.map((row, r) => {
			const full = [...row, b[r]], first = full.find((v) => v.n !== 0n);
			if (!first) return ONE;
			if (act === 'relu') return factor(full);
			if (act === 'linear') { const c = factor(full); return first.n < 0n ? Q(-c.n, c.d) : c; }
			return act === 'tanh' && first.n < 0n ? Q(-1) : ONE;
		});
		scale.forEach((c, r) => { if (cmp(c, ONE)) cur = rescale(cur, li, r, c); });
		const [W2, b2] = cur.layers[li], nx = cur.layers[li + 1][0];
		const order = W2.map((_, r) => r).sort((a, c) => lex([...W2[a], b2[a]], [...W2[c], b2[c]]) || lex(nx.map((row) => row[a]), nx.map((row) => row[c])));
		cur = permute(cur, li, order);
		moves.push({ scale, order });
	}
	return { moves, net: cur };
}
export const canonical = (n) => canonicalMoves(n).net;
export function toText(n) {
	const widths = [n.layers[0][0][0].length, ...n.layers.map(([W]) => W.length)];
	const lines = [`arch ${widths.join('-')} ${n.layers.map(([, , a]) => a).join(' ')}`];
	n.layers.forEach(([W, b], li) => {
		lines.push(`${n.names[li]}.W[:, :] = [${W.flat().map(str).join(', ')}]`);
		lines.push(`${n.names[li]}.b[:] = [${b.map(str).join(', ')}]`);
	});
	return lines.join('\n');
}
// the k-th order of n things (0 ≤ k < n!), by the factorial number system: 0 is 0, 1, … n−1
export function nthOrder(n, k) {
	const pool = Array.from({ length: n }, (_, i) => i), out = [];
	let f = 1; for (let i = 2; i < n; i++) f *= i;
	for (let i = n - 1; i >= 0; i--) { const j = Math.floor(k / f); out.push(pool.splice(j, 1)[0]); k %= f; f = i > 0 ? f / i : 1; }
	return out;
}
export const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
