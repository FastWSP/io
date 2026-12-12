/* fastwsp.com: the lab's formulas, in the notebook's own symbols (FASTWSP-NOTEBOOK.ipynb: W_ℓ, b_ℓ, h_ℓ, f_θ, ‖Δ‖₀,
 * Π, relu), as MathML, which the browser draws itself: no maths library. Numbers are exact (exact.js); a fraction is
 * drawn as one, a minus sign is a true minus. A class on any part colours it: hot (the part that changed or is
 * selected), mute (a zero), k0/k1/k2 (the outputs' colours).
 */
import { q, abs, str } from './exact.js';

const NS = 'http://www.w3.org/1998/Math/MathML';
export function m(tag, attrs, ...kids) {
	const e = document.createElementNS(NS, tag);
	for (const [k, v] of Object.entries(attrs || {})) if (v != null) e.setAttribute(k, v);
	for (const k of kids.flat(Infinity)) if (k != null && k !== false) e.append(k);
	return e;
}
const cls = (c) => (c ? { class: c } : null);
export const mi = (t, c) => m('mi', cls(c), t);
export const mn = (t, c) => m('mn', cls(c), String(t));
export const mo = (t, a) => m('mo', a, t);
// text inside a formula: its outer spaces kept (MathML drops them), as no-break spaces
export const mt = (t, c) => m('mtext', cls(c), String(t).replace(/^ +| +$/g, (sp) => '\u00a0'.repeat(sp.length)));
export const row = (...k) => m('mrow', null, ...k);
export const rowc = (c, ...k) => m('mrow', cls(c), ...k);
export const sub = (b, s) => m('msub', null, typeof b === 'string' ? mi(b) : b, typeof s === 'string' || typeof s === 'number' ? mn(s) : s);
export const sup = (b, s) => m('msup', null, typeof b === 'string' ? mi(b) : b, typeof s === 'string' || typeof s === 'number' ? mn(s) : s);
export const frac = (a, b) => m('mfrac', null, a, b);
export const paren = (...k) => row(mo('('), ...k, mo(')'));
export const block = (...k) => m('math', { display: 'block' }, row(...k));
export const inline = (...k) => m('math', null, row(...k));
export const op = (name) => m('mi', { mathvariant: 'normal' }, name);       // relu, max, argmax: upright, as operators
export const relu = (...k) => row(op('relu'), mo('⁡'), paren(...k));
// an exact number: an integer, or a fraction drawn as one; a minus sign as a true minus
export function num(v, c) {
	v = q(v);
	const neg = v.n < 0n, p = abs(v);
	const body = p.d === 1n ? mn(String(p.n)) : frac(mn(String(p.n)), mn(String(p.d)));
	return rowc(c, neg ? [mo('−'), body] : body);
}
// a matrix or a column vector of exact numbers; mark(r, c) may give an entry a class
export function matrix(rows, mark = () => null) {
	const t = m('mtable', { columnspacing: '0.55em', rowspacing: '0.25em' },
		rows.map((r, i) => m('mtr', null, r.map((v, j) => m('mtd', null, v instanceof Node ? v : num(v, mark(i, j)))))));
	return row(mo('['), t, mo(']'));
}
export const vec = (vs, mark = () => null) => matrix(vs.map((v) => [v]), (i) => mark(i));
// the notebook's names: W_ℓ, b_ℓ, h_ℓ, f_θ(x), ‖Δ‖₀
export const Wl = (l) => sub(mi('W'), mn(l));
export const bl = (l) => sub(mi('b'), mn(l));
export const hl = (l) => sub(mi('h'), mn(l));
export const ftheta = (x = 'x') => row(sub(mi('f'), mi('θ')), paren(typeof x === 'string' ? mi(x) : x));
export const delta0 = () => sub(row(mo('‖'), mi('Δ'), mo('‖')), mn(0));
export const says = (text) => Object.assign(document.createElement('p'), { className: 'say', textContent: text });

export const M = {
	// a block's score: the four parts, added (the registry's own fields: guarantee, check, cost, scope)
	cds(c) {
		const band = c.cds >= 95 ? 'Law' : c.cds >= 80 ? 'Proof' : c.cds >= 60 ? 'Bound' : c.cds >= 40 ? 'Trial' : 'Frontier';
		const low = { Law: 95, Proof: 80, Bound: 60, Trial: 40, Frontier: 0 }[band];
		const box = document.createElement('div'); box.className = 'maths';
		box.append(block(mt('WSPDS'), mo('='), mt('guarantee'), mo('+'), mt('check'), mo('+'), mt('cost'), mo('+'), mt('scope')),
			block(mo('='), mn(c.g), mo('+'), mn(c.k), mo('+'), mn(c.c), mo('+'), mn(c.s), mo('='), mn(c.cds, 'hot')),
			block(mn(c.cds), mo(c.cds >= low ? '≥' : '<'), mn(low), mo('⇒'), mt(band, 'hot')));
		return box;
	},
};
export { str };
