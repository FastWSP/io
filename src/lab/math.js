/* fastwsp.com: the formula panel. One unit of the network, its formula in general and then with the numbers it holds at the
 * situation shown, worked out exactly (exact.js). Written in MathML, which browsers draw themselves: no maths library.
 */
import { q, abs, str, isZero } from './exact.js';

const NS = 'http://www.w3.org/1998/Math/MathML';
function m(tag, attrs, ...kids) {
	const e = document.createElementNS(NS, tag);
	for (const [k, v] of Object.entries(attrs || {})) e.setAttribute(k, v);
	for (const k of kids.flat()) if (k != null) e.append(k);
	return e;
}
const mi = (t, a) => m('mi', a, t), mn = (t, a) => m('mn', a, t), mo = (t, a) => m('mo', a, t), row = (...k) => m('mrow', null, ...k);
// an exact number: an integer, or a fraction drawn as one; a minus sign as a true minus
function num(v, a) {
	v = q(v);
	const neg = v.n < 0n, p = abs(v);
	const body = p.d === 1n ? mn(String(p.n)) : m('mfrac', null, mn(String(p.n)), mn(String(p.d)));
	return neg ? m('mrow', a, mo('−'), body) : (a ? m('mrow', a, body) : body);
}
const paren = (...k) => row(mo('('), ...k, mo(')'));
const sym = (base, sub, sup) => (sup == null ? m('msub', null, mi(base), sub) : m('msubsup', null, mi(base), sub, sup));
const idx = (...k) => row(...k.flatMap((x, i) => (i ? [mo(','), mn(String(x))] : [mn(String(x))])));

/* unit (li, j): li counts layers from 1 (L1 …), j the unit in it. t: trace() of the network at the situation.
 * names: { inputs: ['fuel', …], outputs: ['wait', …], layers: ['L1', …] }; focus: the address being changed */
export function unitFormula({ layers, t, li, j, names, focus, decision }) {
	const [W, b, act] = layers[li - 1];
	const last = li === layers.length;
	const self = last ? sym('o', mi(names.outputs[j])) : sym('h', mn(String(j)), row(mo('('), mn(String(li)), mo(')')));
	const prev = (c) => (li === 1 ? mi(names.inputs[c]) : sym('h', mn(String(c)), row(mo('('), mn(String(li - 1)), mo(')'))));
	const wAddr = (c) => `${names.layers[li - 1]}.W[${j}, ${c}]`, bAddr = `${names.layers[li - 1]}.b[${j}]`;
	const mark = (addr, w) => {
		const cls = [addr.replace(/\s/g, '') === (focus || '').replace(/\s/g, '') ? 'sel' : '', isZero(q(w)) ? 'zero' : ''].filter(Boolean).join(' ');
		return cls ? { class: cls } : null;
	};
	const wrap = (inner) => (act === 'relu' ? row(mi('max'), paren(mn('0'), mo(','), inner)) : inner);
	// in general
	const general = row(...W[j].flatMap((_, c) => [c ? mo('+') : null, sym('w', idx(j, c), row(mo('('), mn(String(li)), mo(')'))), mo('⋅'), prev(c)]),
		mo('+'), sym('b', mn(String(j)), row(mo('('), mn(String(li)), mo(')'))));
	const l1 = m('math', { display: 'block' }, row(self, mo('='), wrap(general)));
	// with the numbers
	const x = t[li - 1].a;
	const terms = row(...W[j].flatMap((w, c) => {
		const v = q(w);
		const term = row(v.n < 0n && c ? paren(num(v)) : num(v), mo('⋅'), num(x[c]));
		return [c ? mo('+') : null, m('mrow', mark(wAddr(c), w), term)];
	}), mo('+'), m('mrow', mark(bAddr, b[j]), q(b[j]).n < 0n ? paren(num(b[j])) : num(b[j])));
	const l2 = m('math', { display: 'block' }, row(mo('='), wrap(terms)));
	const z = t[li].z[j], a = t[li].a[j];
	const l3 = m('math', { display: 'block' }, row(...(act === 'relu' ? [mo('='), wrap(num(z))] : []), mo('='), num(a)));
	const lines = [l1, l2, l3];
	if (last) {
		const outs = t[li].a;
		lines.push(m('math', { display: 'block' }, row(mi('decision'), mo('='), mi('argmax'), paren(...outs.flatMap((v, k) => [k ? mo(',') : null, num(v)])),
			mo('='), mi(names.outputs[decision], { class: `k${decision}` }))));
	}
	return lines;
}
export const plain = (v) => str(q(v));
