/* fastwsp.com lab: numbers that carry their own error. Pick a box of situations (a range for fuel, load and distance);
 * every unit's input becomes an interval over the whole box, worked out exactly (interval.js). A unit that can never
 * switch on in the box is dead, and can be taken out: on the box, nothing changes. The library's know.bound and
 * know.shrink, after Young 1931, Moore 1966 and Tjeng, Xiao & Tedrake 2019.
 */
import { drawNet, span } from '../world.js';
import { makeCube, pair, pairPose } from '../cube.js';
import { propagate, status, decidedOn, dropDead, params } from '../interval.js';
import { q, str } from '../exact.js';
import { block, row, mi, mn, mo, mt, sub, num, says, m, relu, paren } from '../mathml.js';
import { intervalsCode } from '../labcode.js';

const B = window.BABYLON;
const SEED = 20261204;
const S = {};
const FULL = [[0, 7], [0, 7], [0, 7]];
const f = (v) => Number(v.n) / Number(v.d);

// boxes where other units die: a light load (57 → 50 numbers), an empty truck (→ 35), fuel exactly 3, where a unit of
// the second layer dies (→ 47), and low fuel with a light load going somewhere (→ 17)
const WALK = [[[0, 7], [0, 1], [0, 7]], [[0, 7], [0, 0], [0, 7]], [[3, 3], [0, 7], [0, 7]], [[0, 1], [0, 1], [1, 7]]];
// the play's box at time t: the whole truck, then fuel running low, then boxes where other units die
function boxAt(t) {
	if (t < 6) return FULL.map((r) => r.slice());
	if (t < 9.5) { const hi = Math.max(1, 7 - Math.floor((t - 6) / 0.5)); return [[0, hi], [0, 7], [0, 7]]; }
	if (t < 22) return [[0, 1], [0, 7], [0, 7]];
	if (t < 32) return WALK[Math.min(WALK.length - 1, Math.floor((t - 22) / 2.5))].map((r) => r.slice());
	return FULL.map((r) => r.slice());
}
const shrinkAt = (t) => t >= 16 && t < 32;
const inBox = (bx, x) => x.every((v, i) => Number(v) >= bx[i][0] && Number(v) <= bx[i][1]);
const sameBox = (a, b) => a.every((r, i) => r[0] === b[i][0] && r[1] === b[i][1]);

export default {
	id: 'intervals', title: 'Intervals: what a unit can do over a whole box',
	icon: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M8 8.5v7M16 8.5v7M8 12h8"/>',
	headline: ['Numbers that carry', 'their own error.'],
	lede: 'Not one situation but a whole box of them: every unit\'s input becomes an interval, and some units turn out never to switch on.',
	idea: 'Choose a range for fuel, load and distance: a box of situations. Interval arithmetic carries the whole box through the network at once, so each unit gets the lowest and highest input it can see. A unit whose input never rises above zero is dead in the box and can be taken out; on the box, the network decides exactly as before. The bounds are sound, not sampled, but can be loose: a unit marked unstable may in fact never switch.',
	mode: 'know.bound · know.shrink',
	caps: ['BOUND-INTERVAL', 'BOUND-UNIT-STATUS', 'SHRINK-DEAD', 'NUM-INTERVAL'],
	dur: 36,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'BOUND-INTERVAL': 0, 'BOUND-UNIT-STATUS': 6, 'SHRINK-DEAD': 16, 'NUM-INTERVAL': 32 },
	beats: [
		{ at: 0, label: 'a box', say: 'Every unit\'s input, over **every situation in a box**, is an interval. Here the box is the whole truck: 512 situations.' },
		{ at: 6, label: 'low on fuel', say: 'Low on fuel: **fuel 0 or 1**, 128 situations. Three units of the first layer can **never** switch on.' },
		{ at: 16, label: 'take them out', say: 'Take the dead units out: **57 → 36 numbers**, and all **128 of 128** situations in the box decide as before.' },
		{ at: 22, label: 'move the box', say: 'Move the box and other units die, in either layer: **the network shrinks to fit the question.**' },
		{ at: 29.5, label: '57 → 17', say: 'Low on fuel, a light load, somewhere to go: **six units dead, 57 → 17 numbers**, and the same decisions on the box.' },
		{ at: 32, label: 'sound', say: 'No situation in the box falls outside these intervals. They can be loose: **branch and bound** makes them exact.' },
	],
	enter(ctx) {
		const { W, fw } = ctx;
		S.table = fw.make.data.fromRule('D5', SEED);
		S.net = S.table.reference;
		S.full = S.table.points.map(([x]) => fw.ground.net.decide(S.net, x));
		S.box = FULL.map((r) => r.slice()); S.shrink = false; S.sel = [1, 3]; S.key = ''; S.netRoot = null; S.read = null; S.ranges = null; S.kShrink = null; S.lampsOf = null;
		W.floor().parent = ctx.root;
		S.lay = pair(W);
		S.cube = makeCube(W, S.table, ctx.root, { origin: S.lay.cube });
		this.redraw(ctx, true);
	},
	exit() { S.netRoot = null; },
	// side by side or stacked, as the free space is wide or tall
	place(ctx) {
		if (!S.cube) return;
		S.lay = pair(ctx.W);
		S.cube.world.position.copyFrom(S.lay.cube);
		if (S.netRoot) S.netRoot.position.copyFrom(S.lay.net);
	},
	// the network: drawn again only when what it is changes (dead units taken out on another box)
	redraw(ctx, force = false) {
		const { W, fw } = ctx;
		const small = S.shrink ? dropDead(S.net, S.box) : null;
		const key = small ? small.text : 'full';
		if (key !== S.key || force) {
			S.key = key;
			if (S.netRoot) S.netRoot.dispose(false, true);
			S.netRoot = new B.TransformNode('net', W.scene); S.netRoot.parent = ctx.root; S.netRoot.position = S.lay.net.clone();
			S.shown = small ? fw.ground.text.parse(small.text) : S.net;
			S.parts = drawNet(W, S.shown, { root: S.netRoot, gap: 2.7, step: 1.15, names: { inputs: S.table.features, outputs: S.table.classes } });
			S.bars = S.parts.units.filter((u) => u.li > 0).map((u) => {
				const bar = B.MeshBuilder.CreateBox(`iv:${u.li}:${u.j}`, { width: 0.11, height: 1, depth: 0.11 }, W.scene);
				bar.parent = S.netRoot; bar.isPickable = false;
				const zero = B.MeshBuilder.CreateBox(`iz:${u.li}:${u.j}`, { width: 0.3, height: 0.03, depth: 0.13 }, W.scene);
				zero.parent = S.netRoot; zero.isPickable = false; zero.material = W.mat('iv-zero', (c) => c.ink, 0.8, 0.5);
				return { u, bar, zero };
			});
		}
		this.update(ctx);
	},
	// the intervals, the units' states, the cube's box: cheap, done on every change
	update(ctx) {
		const { W, fw } = ctx;
		S.iv = propagate(S.shown.layers(), S.box);
		S.status = S.iv.map(status);
		S.decided = decidedOn(S.iv[S.iv.length - 1]);
		const top = S.iv.map((l) => Math.max(1, ...l.pre.flat().map((v) => Math.abs(f(v)))));
		for (const { u, bar, zero } of S.bars) {
			const [lo, hi] = S.iv[u.li - 1].pre[u.j].map(f);
			const k = 0.5 / top[u.li - 1], p = u.mesh.position;
			bar.scaling.y = Math.max(0.03, (hi - lo) * k);
			bar.position.set(p.x + 0.4, p.y + ((lo + hi) / 2) * k, p.z);
			zero.position.set(p.x + 0.4, p.y, p.z);
			const st = S.status[u.li - 1] ? S.status[u.li - 1][u.j] : 'out';
			u.state = st;
			const key = st === 'out' ? `iv-out${u.j}` : `iv-${st}`;
			const pick = st === 'dead' ? (C) => C.zero : st === 'active' ? (C) => C.cyan : st === 'unstable' ? (C) => C.amber : (C) => C.cls[u.j];
			bar.material = W.mat(key, pick, 1, st === 'dead' ? 0.2 : 0.75);
			const c = pick(W.C);
			u.m.diffuseColor = c; u.m.emissiveColor = c.scale(st === 'dead' ? 0.1 : 0.45);
			u.mesh.scaling.setAll(st === 'dead' ? 0.7 : 1);
		}
		S.parts.units.filter((u) => u.li === 0).forEach((u) => { u.m.diffuseColor = W.C.ink; u.m.emissiveColor = W.C.ink.scale(0.3); });
		// the cube: the box's situations lit, the rest faint, and the box's outline
		S.cube.colour(S.full, (i) => inBox(S.box, S.table.points[i][0]));
		S.cube.outline(sameBox(S.box, FULL) ? null : S.box);
		// taken out, the network must still decide every situation in the box as before: the library decides
		const inside = S.table.points.map(([x], i) => [x, i]).filter(([x]) => inBox(S.box, x));
		S.inBoxN = inside.length;
		S.same = S.shown === S.net ? S.inBoxN : inside.filter(([x, i]) => fw.ground.net.decide(S.shown, x) === S.full[i]).length;
		this.readout();
	},
	readout() {
		if (!S.read) return;
		const st = S.status.flat().filter(Boolean);
		const n = (k) => st.filter((x) => x === k).length;
		const w0 = S.net.widths.map(Number), w1 = S.shown.widths.map(Number);
		S.read.innerHTML = `<b>${S.inBoxN}</b> situations in the box<br><b>${n('dead')}</b> dead · <b>${n('active')}</b> active · <b>${n('unstable')}</b> unstable<br>`
			+ `${S.decided != null ? `decided on the whole box: <b class="k${S.decided}">${S.table.classes[S.decided]}</b>` : 'no output decided on the whole box'}<br>`
			+ (S.shown === S.net ? `the network: <b>${params(w0)}</b> numbers` : `<b>${params(w0)} → ${params(w1)}</b> numbers, <b>${S.same} of ${S.inBoxN}</b> as before`);
		this.lamps();
	},
	// the units' lights: lit while a unit can switch on in the box, hollow when it never can, amber when it may or may not
	lamps() {
		if (!S.lampsOf) return;
		const full = propagate(S.net.layers(), S.box).map(status), dec = S.decided;
		for (const { li, j, lamp } of S.lampsOf) {
			const st = full[li - 1] ? full[li - 1][j] : dec === j ? `k${j}` : '';
			lamp.set(st, S.sel[0] === li && S.sel[1] === j && S.shown === S.net);
		}
	},
	apply(t, ctx) {
		const bx = boxAt(t), sh = shrinkAt(t);
		if (!sameBox(bx, S.box) || sh !== S.shrink) { S.box = bx; S.shrink = sh; this.redraw(ctx); this.syncKnobs(); ctx.refresh(); }
	},
	pose(t, ctx) { return pairPose(ctx.W, S.lay, 'net', span(t, 9, 3) * (1 - span(t, 31, 3)), { director: true }); },
	poses: {
		Front: (ctx) => pairPose(ctx.W, S.lay, 'net', 0, { alpha: [-Math.PI / 2, 0], beta: [1.38, 0] }),
		Network: (ctx) => pairPose(ctx.W, S.lay, 'net', 1),
		Cube: (ctx) => pairPose(ctx.W, S.lay, 'cube', 1, { alpha: [0, -1.1], beta: [0, 1.15] }),
	},
	knobs(ctx, box) {
		const { el } = ctx;
		const box1 = (i, end) => (v) => { S.box[i][end] = v; if (end === 0 && S.box[i][1] < v) S.box[i][1] = v; if (end === 1 && S.box[i][0] > v) S.box[i][0] = v; this.redraw(ctx); this.syncKnobs(); };
		S.ranges = S.table.features.map((name, i) => {
			const g = ctx.group(box, `<b>${name}</b>`);
			const lo = ctx.range(g, { label: 'from', min: 0, max: 7, value: S.box[i][0], def: 0, show: (v) => `${name} from ${v}`, short: String, oninput: box1(i, 0) });
			const hi = ctx.range(g, { label: 'to', min: 0, max: 7, value: S.box[i][1], def: 7, show: (v) => `${name} to ${v}`, short: String, oninput: box1(i, 1) });
			return { lo, hi };
		});
		// a light for each unit: L1, L2 and the outputs; a press works the unit out in the maths panel
		const gu = ctx.group(box, 'units <b>L1 · L2 · out</b>');
		const widths = S.net.widths.map(Number);
		S.lampsOf = [];
		for (let li = 1; li < widths.length; li++) {
			const col = el('div', { className: 'leds' }); gu.append(col);
			for (let j = 0; j < widths[li]; j++) {
				const name = li === widths.length - 1 ? `the output ${S.table.classes[j]}` : `${S.net.names[li - 1]} unit ${j}`;
				const lp = ctx.lamp(col, { title: `${name}: work it out in the maths panel`, onclick: () => {
					ctx.touch();
					if (S.shrink) { S.shrink = false; this.redraw(ctx); this.syncKnobs(); }
					S.sel = [li, j]; this.lamps(); ctx.refresh();
				} });
				S.lampsOf.push({ li, j, lamp: lp });
			}
		}
		const gs = ctx.group(box, 'shrink');
		S.kShrink = ctx.toggle(gs, { label: 'take out the dead', value: S.shrink, title: 'Take out the units that can never switch on in the box', onflip: (v) => { S.shrink = v; this.redraw(ctx); } });
		const acts = el('div', { className: 'acts', style: 'margin-top:4px' }); gs.append(acts);
		ctx.button(acts, 'whole truck', () => { S.box = FULL.map((r) => r.slice()); this.redraw(ctx); this.syncKnobs(); }, 'The box of all 512 situations');
		S.read = el('div', { className: 'readout' });
		ctx.group(box, 'reads').append(S.read);
		this.readout();
	},
	syncKnobs() {
		if (!S.ranges) return;
		S.ranges.forEach(({ lo, hi }, i) => { lo.set(S.box[i][0]); hi.set(S.box[i][1]); });
		if (S.kShrink) S.kShrink.set(S.shrink);
	},
	unitName(li, j) { return li === S.iv.length ? `the output ${S.table.classes[j]}` : `${S.shown.names[li - 1]} unit ${j}`; },
	hover(p) {
		const md = p.pickedMesh.metadata;
		if (md && md.cube) { const [x] = S.table.points[p.thinInstanceIndex]; return `${S.table.features.map((n, i) => `${n} ${x[i]}`).join(' · ')}${inBox(S.box, x) ? ' · <b>in the box</b>' : ''}: ${S.table.classes[S.full[p.thinInstanceIndex]]}<br>tap: a box of this one situation, where every interval is a single number`; }
		if (md && md.addr && md.addr.includes('.W[')) return `<b>${md.addr}</b> = ${md.value}: ${md.what}`;
		if (md && md.unit) {
			const [li, j] = md.unit, iv = S.iv[li - 1].pre[j], st = S.status[li - 1];
			return `<b>${this.unitName(li, j)}</b>: its input lies in [${str(iv[0])}, ${str(iv[1])}]${st ? `, ${st[j]}` : ''}`;
		}
		return null;
	},
	// a unit: worked out in the maths panel; a situation: the box shrinks to it, and the intervals to the forward pass
	tap(p, ctx) {
		const md = p.pickedMesh.metadata;
		if (md && md.cube) { const [x] = S.table.points[p.thinInstanceIndex]; S.box = x.map((v) => [Number(v), Number(v)]); this.redraw(ctx); this.syncKnobs(); return; }
		if (md && md.unit) { S.sel = md.unit.slice(); this.lamps(); }
	},
	maths() {
		const out = [];
		const ok = S.iv[S.sel[0] - 1] && S.iv[S.sel[0] - 1].pre[S.sel[1]];
		const [li, j] = ok ? S.sel : [1, 0];
		const layers = S.shown.layers(), [Wm, b, act] = layers[li - 1];
		const prev = li === 1 ? S.box.map(([a, c]) => [q(a), q(c)]) : S.iv[li - 2].post;
		const ivm = ([a, c], cls) => m('mrow', cls ? { class: cls } : null, mo('['), num(a), mo(','), num(c), mo(']'));
		out.push(says('Interval arithmetic (Moore 1966): a weight times an interval, intervals added, relu at both ends.'));
		out.push(block(mi('w'), mo('·'), row(mo('['), mi('a'), mo(','), mi('b'), mo(']')), mo('='), row(mo('{'), m('mtable', { columnalign: 'left' },
			m('mtr', null, m('mtd', null, row(mo('['), mi('w'), mi('a'), mo(','), mi('w'), mi('b'), mo(']'))), m('mtd', null, row(mi('w'), mo('≥'), mn(0)))),
			m('mtr', null, m('mtd', null, row(mo('['), mi('w'), mi('b'), mo(','), mi('w'), mi('a'), mo(']'))), m('mtd', null, row(mi('w'), mo('<'), mn(0))))))));
		const name = this.unitName(li, j);
		out.push(says(`${name[0].toUpperCase()}${name.slice(1)}, over the box${ok ? '' : ' (tap a unit to choose another)'}:`));
		// a sum written as a person would: a negative term after the first is a minus, never "+ −"
		const signed = (v, body) => { const neg = q(v).n < 0n; return [mo(neg ? '−' : '+'), body(neg ? num(str(q(v)).slice(1)) : num(v))]; };
		const terms = Wm[j].flatMap((w, c) => (q(w).n === 0n ? [] : signed(w, (n) => row(n, mo('·'), ivm(prev[c])))));
		if (terms.length && terms[0].textContent === '+') terms.shift();
		const bias = q(b[j]).n === 0n ? [] : signed(b[j], (n) => n);
		out.push(block(sub(mi('z'), row(mn(li), mo(','), mn(j))), mo('∈'), ...(terms.length ? terms : [mn(0)]), ...bias));
		const iv = S.iv[li - 1].pre[j], st = S.status[li - 1] ? S.status[li - 1][j] : null;
		out.push(block(mo('='), ivm(iv, 'hot'), ...(st ? [mo('⇒'), mt(st === 'dead' ? ' dead: never above 0' : st === 'active' ? ' active: never below 0' : ' unstable: either side of 0', 'hot')] : [])));
		if (act === 'relu') out.push(block(relu(ivm(iv)), mo('='), ivm(S.iv[li - 1].post[j])));
		const sizes = S.box.map(([a, c]) => c - a + 1);
		out.push(says('The box holds:'));
		out.push(block(mo('|'), mi('X'), mo('|'), mo('='), ...sizes.flatMap((n, i) => [i ? mo('×') : null, mn(n)]), mo('='), mn(sizes.reduce((x, y) => x * y, 1), 'hot'), mt(' situations')));
		const w0 = S.net.widths.map(Number), w1 = S.shown.widths.map(Number);
		const P = (ws) => ws.slice(1).flatMap((n, i) => [i ? mo('+') : null, row(mn(ws[i] + 1), mo('·'), mn(n))]);
		out.push(says('The parameter count (notebook §1.2), and after the dead units are taken out:'));
		out.push(block(mi('P'), mo('='), m('munderover', null, mo('∑'), row(mi('ℓ'), mo('='), mn(1)), mi('L')), paren(sub('n', row(mi('ℓ'), mo('−'), mn(1))), mo('+'), mn(1)), sub('n', mi('ℓ'))));
		out.push(block(mo('='), ...P(w0), mo('='), mn(params(w0))));
		if (S.shown !== S.net) out.push(block(mo('→'), ...P(w1), mo('='), mn(params(w1), 'hot')));
		if (S.decided != null) out.push(says(`${S.table.classes[S.decided]} is decided on the whole box: its lowest is above every other output's highest.`));
		return out;
	},
	// the code panel: the box on the screen, with what the library gives for it (the shrunk network checked by the library)
	code(ctx) {
		const small = dropDead(S.net, S.box), net1 = ctx.fw.ground.text.parse(small.text);
		const inside = S.table.points.map(([x], i) => [x, i]).filter(([x]) => inBox(S.box, x));
		const same = inside.filter(([x, i]) => ctx.fw.ground.net.decide(net1, x) === S.full[i]).length;
		return intervalsCode({ box: S.box, status: status(propagate(S.net.layers(), S.box)[0]), small: small.text, p0: params(S.net.widths.map(Number)), p1: params(small.widths), same, inside: inside.length });
	},
	probe: () => ({ box: S.box.map((r) => r.slice()), shrink: S.shrink, inBox: S.inBoxN, same: S.same, widths: S.shown.widths.map(Number), status: S.status, decided: S.decided }),
};
