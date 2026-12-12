/* fastwsp.com lab: numbers that carry their own error. Interval arithmetic (Young 1931, Sunaga 1958; made a method of
 * computation by Moore 1966), carried layer by layer through a network over a box of inputs, in exact fractions:
 *   w·[a, b] = [w a, w b] for w ≥ 0 and [w b, w a] for w < 0;  [a, b] + [c, d] = [a + c, b + d];  relu([a, b]) = [relu a, relu b].
 * A unit whose input interval lies wholly at or below zero is dead on the box, wholly at or above zero active, else
 * unstable (after Tjeng, Xiao & Tedrake 2019). tools/lab-check.mjs checks all of it against the Python package
 * (fastwsp.know.bound.interval, unit_status and fastwsp.know.shrink.drop_dead) on thousands of boxes. */
import { q, add, mul, cmp, ZERO, str } from './exact.js';

const max = (a, b) => (cmp(a, b) >= 0 ? a : b);
// layers: net.layers() ([W, b, act] with exact texts); box: [[lo, hi] …]. Per layer: its pre-activation intervals.
export function propagate(layers, box) {
	let cur = box.map(([l, h]) => [q(l), q(h)]);
	const out = [];
	for (const [W, b, act] of layers) {
		const pre = W.map((row, r) => {
			let lo = q(b[r]), hi = q(b[r]);
			row.forEach((w, c) => {
				const wq = q(w);
				if (wq.n >= 0n) { lo = add(lo, mul(wq, cur[c][0])); hi = add(hi, mul(wq, cur[c][1])); } else { lo = add(lo, mul(wq, cur[c][1])); hi = add(hi, mul(wq, cur[c][0])); }
			});
			return [lo, hi];
		});
		const post = act === 'relu' ? pre.map(([l, h]) => [max(l, ZERO), max(h, ZERO)]) : pre;
		out.push({ pre, post, act });
		cur = post;
	}
	return out;
}
export const status = (layer) => (layer.act !== 'relu' ? null : layer.pre.map(([l, h]) => (cmp(h, ZERO) <= 0 ? 'dead' : cmp(l, ZERO) >= 0 ? 'active' : 'unstable')));
// the output decided on the whole box: its lower end above every other's upper end; null if none is
export function decidedOn(last) {
	const pre = last.pre;
	for (let o = 0; o < pre.length; o++) if (pre.every(([, h], k) => k === o || cmp(pre[o][0], h) > 0)) return o;
	return null;
}
// the network without its dead units (a layer keeps one unit if every unit in it is dead), as the library's text
export function dropDead(net, box) {
	const layers = net.layers(), ivs = propagate(layers, box);
	const keep = layers.map(([W, , act], li) => {
		if (act !== 'relu' || li === layers.length - 1) return W.map((_, r) => r);
		const st = status(ivs[li]);
		const alive = st.map((s, r) => (s === 'dead' ? -1 : r)).filter((r) => r >= 0);
		return alive.length ? alive : [0];
	});
	const widths = [layers[0][0][0].length, ...keep.map((k) => k.length)];
	const lines = [`arch ${widths.join('-')} ${layers.map(([, , a]) => a).join(' ')}`];
	layers.forEach(([W, b], li) => {
		const cols = li === 0 ? W[0].map((_, c) => c) : keep[li - 1];
		const rows = keep[li];
		lines.push(`${net.names[li]}.W[:, :] = [${rows.flatMap((r) => cols.map((c) => str(q(W[r][c])))).join(', ')}]`);
		lines.push(`${net.names[li]}.b[:] = [${rows.map((r) => str(q(b[r]))).join(', ')}]`);
	});
	return { text: lines.join('\n'), keep, widths };
}
export const params = (widths) => widths.slice(1).reduce((s, n, i) => s + (widths[i] + 1) * n, 0);
