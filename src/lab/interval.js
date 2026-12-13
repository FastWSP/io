/* fastwsp.com lab: numbers that carry their own error, from the library. Interval arithmetic (Young 1931, Sunaga 1958;
 * made a method of computation by Moore 1966), carried layer by layer through a network over a box of inputs, exactly:
 *   w·[a, b] = [w a, w b] for w ≥ 0 and [w b, w a] for w < 0;  [a, b] + [c, d] = [a + c, b + d];  relu([a, b]) = [relu a, relu b].
 * know.bound.interval gives every layer's intervals, know.bound.unitStatus says which units are dead, active or unstable
 * on the box (after Tjeng, Xiao & Tedrake 2019), know.shrink.dropDead takes the dead ones out and law.count.params
 * counts what is left. Here: the intervals as exact fractions for drawing, after relu as well, and the output the box
 * decides. tools/lab-check.mjs checks the npm package's answers against the Python package's on 729 boxes. */
import { q, cmp, ZERO } from './exact.js';

const max = (a, b) => (cmp(a, b) >= 0 ? a : b);
// per layer: its pre-activation intervals as the library gives them, and the same after the layer's activation
export function propagate(fw, net, box) {
	const acts = net.acts;
	return fw.know.bound.interval(net, box, true).map((layer, li) => {
		const pre = layer.map(([l, h]) => [q(l), q(h)]);
		return { pre, post: acts[li] === 'relu' ? pre.map(([l, h]) => [max(l, ZERO), max(h, ZERO)]) : pre, act: acts[li] };
	});
}
// per layer: each unit dead, active or unstable on the box; null for a layer that is not relu
export const status = (fw, net, box) => fw.know.bound.unitStatus(net, box);
// the output decided on the whole box: its lower end above every other's upper end; null if none is
export function decidedOn(last) {
	const pre = last.pre;
	for (let o = 0; o < pre.length; o++) if (pre.every(([, h], k) => k === o || cmp(pre[o][0], h) > 0)) return o;
	return null;
}
// the network without its dead units (a layer keeps one unit if every unit in it is dead), and as the library's text
export function dropDead(fw, net, box) {
	const small = fw.know.shrink.dropDead(net, box);
	return { net: small, text: fw.ground.text.render(small), widths: small.widths.map(Number) };
}
export const params = (fw, widths) => Number(fw.law.count.params(widths));
