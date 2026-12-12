/* fastwsp.com lab: a broken network, put back a step at a time. The library plants one of four faults in the truck's
 * network (fastwsp.make.fault.plant); the repair is the library's diff back to the healthy one (ground.edit.diff), and
 * the knob slides every changed number from where the fault left it to where it belongs, in eighths, each step applied
 * by the library (ground.edit.apply). The cube fills in as the situations come right. The forward pass is written out
 * at one situation, with the numbers being moved lit.
 */
import { drawNet } from '../world.js';
import { makeCube, pair, pairPose } from '../cube.js';
import { q, add, sub, mul, Q, str, trace, argmax } from '../exact.js';
import { m, block, row, mi, mn, mo, mt, num, says, matrix, vec, relu, frac, Wl, bl, hl, ftheta, delta0, paren } from '../mathml.js';
import { PUZZLES } from '../puzzles.js';
import { programs } from '../code.js';

const B = window.BABYLON;
const SEED = 20261204;
const STEPS = 8;
const S = {};
const FAULTS = PUZZLES.filter((p) => p.table === 'D5');
const SAY = {
	'one-number': 'One number moved by 3, the bias of **deliver**: the truck never delivers. Slide it back.',
	'hot-unit': 'One unit **turned up twenty times**: it shouts over the others, and the truck refuels almost everywhere.',
	'spot-the-difference': '**The same 57 numbers**, two rows swapped: refuel and deliver have traded places.',
	mirrored: '**Fuel and distance plugged in swapped**: as often right as wrong, in the wrong situations.',
};
const PER = 9;   // seconds a fault takes in the play: 1.5 broken, 5 put back, 2.5 healthy

const addrRe = /^(\w+)\.(W|b)\[(\d+)(?:,\s*(\d+))?\]$/;
function valueAt(net, addr) {
	const [, L, kind, a, b] = addrRe.exec(addr);
	const [W, bias] = net.layers()[net.names.indexOf(L)];
	return q(kind === 'W' ? W[+a][+b] : bias[+a]);
}

export default {
	id: 'repair', title: 'Repair: a broken network, put back',
	icon: '<path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5z"/>',
	headline: ['Broken in one place.', 'Put back by hand.'],
	lede: 'The library breaks the truck\'s network in one of four ways. Slide the changed numbers back and watch the situations come right, one by one.',
	idea: 'Each fault is planted by the library and leaves a different trace: one number moved, one unit turned up, two rows swapped, two inputs crossed. The repair is the library\'s own difference between the broken network and the healthy one; the knob moves every number in it part of the way, in exact eighths. The cube shows each situation in the colour of its decision; the faint ones are decided wrong.',
	mode: 'make.fault · ground.edit',
	caps: ['FAULT-VARAM', 'FAULT-INVISIBLE', 'EDIT-DIFF', 'EDIT-PROGRAM', 'NET-FORWARD', 'COUNT-EDIT', 'REPAIR-INVISIBLE'],
	dur: PER * FAULTS.length,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'FAULT-VARAM': 0, 'EDIT-DIFF': 0, 'EDIT-PROGRAM': 0, 'NET-FORWARD': 0, 'COUNT-EDIT': PER, 'FAULT-INVISIBLE': 2 * PER, 'REPAIR-INVISIBLE': 2 * PER },
	beats: FAULTS.map((p, i) => ({ at: i * PER, label: p.id.replace(/-/g, ' '), say: SAY[p.id] })),
	enter(ctx) {
		const { W, fw } = ctx;
		S.table = fw.make.data.fromRule('D5', SEED);
		S.ref = S.table.reference;
		S.ys = S.table.points.map(([, y]) => y);
		S.knobs = null; S.read = null; S.netRoot = null; S.key = '';
		W.floor().parent = ctx.root;
		S.lay = pair(W);
		S.cube = makeCube(W, S.table, ctx.root, { origin: S.lay.cube });
		this.setFault(ctx, 0, 0, true);
	},
	exit() { S.netRoot = null; },
	// side by side or stacked, as the free space is wide or tall
	place(ctx) {
		if (!S.cube) return;
		S.lay = pair(ctx.W);
		S.cube.world.position.copyFrom(S.lay.cube);
		if (S.netRoot) S.netRoot.position.copyFrom(S.lay.net);
	},
	setFault(ctx, i, step, force = false) {
		const { fw } = ctx;
		if (i !== S.fault || force) {
			S.fault = i; S.p = FAULTS[i];
			S.faulty = fw.make.fault.plant(S.ref, S.p.kind, S.p.place);
			S.fix = String(fw.ground.edit.diff(S.faulty, S.ref)).trim().split('\n').map((l) => { const [a, v] = l.split(/\s*=\s*/); return { addr: a, to: q(v), from: valueAt(S.faulty, a) }; });
			S.wrong0 = S.table.points.map(([x], k) => [x, k]).filter(([x, k]) => fw.ground.net.decide(S.faulty, x) !== S.ys[k]);
			S.x = S.wrong0.length ? S.wrong0[0][0] : S.table.points[0][0];
			S.right0 = S.table.points.length - S.wrong0.length;
			S.step = -1;
		}
		this.setStep(ctx, step);
	},
	// part of the way back: every changed number at from + (to − from)·step/8, applied by the library
	setStep(ctx, step) {
		const { W, fw } = ctx;
		if (step === S.step) return;
		S.step = step;
		const k = Q(step, STEPS);
		S.lines = step === 0 ? [] : S.fix.map((e) => `${e.addr} = ${str(add(e.from, mul(sub(e.to, e.from), k)))}`);
		S.edit = S.lines.join('\n');
		S.cur = S.lines.length ? fw.ground.edit.apply(S.faulty, S.edit) : S.faulty;
		S.dec = S.table.points.map(([x]) => fw.ground.net.decide(S.cur, x));
		S.right = S.dec.filter((d, i) => d === S.ys[i]).length;
		S.cube.colour(S.dec, (i) => S.dec[i] === S.ys[i]);
		const key = `${S.fault}:${step}`;
		if (key !== S.key) {
			S.key = key;
			if (S.netRoot) S.netRoot.dispose(false, true);
			S.netRoot = new B.TransformNode('net', W.scene); S.netRoot.parent = ctx.root; S.netRoot.position = S.lay.net.clone();
			S.parts = drawNet(W, S.cur, { root: S.netRoot, gap: 2.7, step: 1.15, names: { inputs: S.table.features, outputs: S.table.classes }, changed: new Set(S.fix.map((e) => e.addr.replace(/\s+/g, ''))) });
		}
		S.parts.light(S.x);
		this.readout();
	},
	readout() {
		if (!S.read) return;
		const n = S.table.points.length, done = S.right === n;
		const R = S.right0 === n ? 1 : (S.right - S.right0) / (n - S.right0);
		S.read.innerHTML = `<b class="${done ? '' : 'bad'}">${S.right} of ${n}</b> decided right${done ? ' ✓' : ' <b class="bad">✗</b>'}<br>`
			+ `${S.fix.length} number${S.fix.length === 1 ? '' : 's'} to put back · <b>${S.step}/${STEPS}</b><br>recovered: <b>${Math.round(R * 100)} in 100</b><br>`
			+ '<span>tap a small cube: the pass at it</span>';
	},
	apply(t, ctx) {
		const i = Math.min(FAULTS.length - 1, Math.floor(t / PER)), u = t - i * PER;
		const step = u < 1.5 ? 0 : Math.min(STEPS, Math.floor((u - 1.5) / 5 * STEPS) + 1);
		if (i !== S.fault || step !== S.step) { this.setFault(ctx, i, Math.min(step, STEPS)); this.syncKnobs(); ctx.refresh(); }
	},
	pose(t, ctx) {
		const u = (t % PER) / PER, p = pairPose(ctx.W, S.lay, 'net', 0, { alpha: [-1.62, 0], beta: [1.3, 0] });
		p.alpha += 0.16 * Math.sin(u * Math.PI * 2);
		return p;
	},
	poses: {
		Front: (ctx) => pairPose(ctx.W, S.lay, 'net', 0, { alpha: [-Math.PI / 2, 0], beta: [1.38, 0] }),
		Network: (ctx) => pairPose(ctx.W, S.lay, 'net', 1, { alpha: [0, -1.4], beta: [0, 1.3] }),
		Cube: (ctx) => pairPose(ctx.W, S.lay, 'cube', 1, { alpha: [0, -1.1], beta: [0, 1.1] }),
	},
	knobs(ctx, box) {
		const { el } = ctx;
		const fault = ctx.choices(box, { label: 'the fault <b>make.fault.plant</b>', items: FAULTS.map((p, i) => [i, p.id.replace(/-/g, ' ')]), value: S.fault, onpick: (v) => { this.setFault(ctx, +v, 0); this.syncKnobs(); } });
		const g = ctx.group(box, 'repair <b>ground.edit</b>');
		const step = ctx.range(g, { label: 'put back', min: 0, max: STEPS, value: S.step, def: STEPS, title: 'Slide every changed number from the fault back to the healthy network, in eighths',
			show: (v) => (v === 0 ? 'broken' : v === STEPS ? 'all the way back' : `${v}/${STEPS} of the way back`), short: (v) => `${v}/${STEPS}`,
			led: (v) => (v === STEPS ? 'cool' : 'bad'), oninput: (v) => this.setStep(ctx, v) });
		S.knobs = { fault, step };
		S.read = el('div', { className: 'readout' });
		ctx.group(box, 'reads').append(el('div', null, S.read, el('a', { href: 'index.html', className: 'go', textContent: 'type the repair yourself: the bench →' })));
		this.readout();
	},
	syncKnobs() { if (S.knobs) { S.knobs.fault.set(S.fault); S.knobs.step.set(S.step); } },
	hover(p) {
		const md = p.pickedMesh.metadata;
		if (md && md.cube) {
			const i = p.thinInstanceIndex, [x] = S.table.points[i], ok = S.dec[i] === S.ys[i];
			return `${S.table.features.map((n, k) => `${n} ${x[k]}`).join(' · ')}: ${S.table.classes[S.dec[i]]}${ok ? '' : ` <b class="bad">✗ should ${S.table.classes[S.ys[i]]}</b>`}`;
		}
		if (md && md.addr) return `<b>${md.addr}</b> = ${md.value}${S.fix.some((e) => e.addr === md.addr) ? ' · <b>being put back</b>' : ''}: ${md.what}`;
		return null;
	},
	tap(p) { const md = p.pickedMesh.metadata; if (md && md.cube) { S.x = S.table.points[p.thinInstanceIndex][0]; S.parts.light(S.x); } },
	maths() {
		const out = [];
		const layers = S.cur.layers(), tr = trace(layers, S.x), L = layers.length;
		const hot = new Set(S.fix.map((e) => e.addr));
		const nm = S.cur.names[L - 1];
		const [W3, b3] = layers[L - 1];
		const h2 = tr[L - 1].a, z = tr[L].z, d = argmax(z), want = S.ys[S.table.points.findIndex(([x]) => x.every((v, i) => v === S.x[i]))];
		const at = S.table.features.map((n, i) => `${n} ${S.x[i]}`).join(', ');
		out.push(says(`The forward pass at ${at} (notebook §1.1), the last layer written out:`));
		out.push(block(ftheta(), mo('='), Wl(L), hl(L - 1), mo('+'), bl(L)));
		out.push(block(mo('='), matrix(W3, (r, c) => (hot.has(`${nm}.W[${r}, ${c}]`) ? 'hot' : q(W3[r][c]).n === 0n ? 'mute' : null)), vec(h2), mo('+'), vec(b3, (r) => (hot.has(`${nm}.b[${r}]`) ? 'hot' : null)), mo('='), vec(z, (r) => `k${r}`)));
		out.push(block(mi('argmax'), mo('⁡'), ftheta(), mo('='), mt(S.table.classes[d], `k${d}`), ...(d === want ? [mt('  ✓')] : [mo('≠'), mt(S.table.classes[want], `k${want}`), mt('  ✗', 'bad')])));
		out.push(says('with the hidden layers before it:'));
		out.push(block(hl(1), mo('='), relu(Wl(1), mi('x'), mo('+'), bl(1)), mo('='), vec(tr[1].a)));
		out.push(block(hl(2), mo('='), relu(Wl(2), hl(1), mo('+'), bl(2)), mo('='), vec(tr[2].a)));
		const n = S.table.points.length, P = 57, moved = S.step === 0 ? 0 : S.fix.length;
		out.push(says('The edit: how many numbers it touches, and what share of the network (notebook §5):'));
		out.push(block(delta0(), mo('='), mn(moved, 'hot'), mo(','), mi('ρ'), mo('='), frac(delta0(), mi('P')), mo('='), frac(mn(moved), mn(P))));
		out.push(says('How much of the damage it undoes, counted in situations:'));
		out.push(block(mi('R'), mo('='), frac(row(mi('s'), paren(sub2('θ', 'f'), mo('+'), mi('Δ')), mo('−'), mi('s'), paren(sub2('θ', 'f'))), row(mi('s'), paren(m('msup', null, mi('θ'), mo('*'))), mo('−'), mi('s'), paren(sub2('θ', 'f'))))));
		out.push(block(mo('='), frac(row(mn(S.right), mo('−'), mn(S.right0)), row(mn(n), mo('−'), mn(S.right0))), mo('='), S.right0 === n ? mn(1) : num(Q(S.right - S.right0, n - S.right0), 'hot')));
		return out;
	},
	code() {
		const d = S.dec[S.table.points.findIndex(([x]) => x.every((v, i) => v === S.x[i]))];
		const out = programs({ table: 'D5', kind: S.p.kind, place: S.p.place, edit: S.edit, x: S.x.map(String), decision: d, label: S.table.classes[d] });
		out.note = 'The fault, the edit on the screen and the decision at the situation in the maths panel; each language prints that decision.';
		return out;
	},
	probe: () => ({ fault: S.p.id, step: S.step, right: S.right, right0: S.right0, edit: S.edit, x: S.x.map(String), changed: S.fix.length }),
};
const sub2 = (a, b) => m('msub', null, mi(a), mi(b));
