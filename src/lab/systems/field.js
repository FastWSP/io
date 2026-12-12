/* fastwsp.com lab, a system: every point of a table (DATA-RULE-TABLE, TABLE-EXHAUSTIVE, TABLE-AGREEMENT,
 * TABLE-SAME-FUNCTION, DATA-SPLIT). The library's eight rule tables (make.data D1 to D8), each laid out as a field of
 * tiles, one for every point of its domain: nothing sampled. A network decides every tile (ground.net.decide); the
 * field shows the decisions, which are right, the floor any network reaches by always giving the commonest answer, where
 * two networks differ (the same function only if nowhere), and the split of the points into aim, select and report
 * (make.data.split), drawn class by class from the seed.
 */
import { block, row, mi, mn, mo, mt, says, sub, frac } from '../mathml.js';
import { TABLES, placeOf, tiles, tag, swapped, toNum, fmt } from './kit.js';

const B = window.BABYLON;
const SEED = 20261204;
const CELL = { D1: 0.62, D2: 0.62, D3: 1.7, D4: 0.9, D5: 0.5, D6: 0.5, D7: 0.72, D8: 0.3 };
const NETS = [['ref', 'written for it', 'The network the library wrote for the table'], ['shuffled', 'two units swapped', 'Its first hidden units 0 and 1 swapped, with their wires: other numbers'],
	['fault', 'a planted fault', 'The same network, its first output\'s bias moved by 3'], ['random', 'random', 'A random network of the same architecture, drawn from the seed']];
const COLOURS = [['decision', 'decision', 'Each tile in the colour of the network\'s decision there'], ['right', 'right or wrong', 'Each tile right (green) or wrong (coral) against the table'], ['role', 'aim · select · report', 'Each tile in the colour of its part of the split']];
const BEATS = [
	{ at: 0, label: 'every point', say: '**Every point** of the table, none sampled: the truck\'s 512 situations, each a tile, each decided by the network written for it. Right on all 512.' },
	{ at: 7, label: 'the floor', say: 'The floor: always give the commonest answer, **refuel**, and be right on **275 of 512**. A network must beat the floor to have learned anything.' },
	{ at: 13, label: 'a fault', say: 'Plant a fault and run every point again: right on **176 of 512**, and every wrong one shown, not estimated.' },
	{ at: 19, label: 'same function?', say: '**The same function?** Swap two hidden units with their wires: **4 numbers** change, and at every one of the 512 points the outputs are the same. Other numbers, the same function.' },
	{ at: 25, label: 'the split', say: '**Aim, select, report**: the points split class by class from the seed, 255, 127 and 130. Steer on aim, choose on select, be judged on report.' },
	{ at: 31, label: 'eight tables', say: '**Eight rule tables**, each with a network written for it: a threshold, an interval, xor, parity, the truck, a region, a paddle, a curve.' },
	{ at: 45, label: 'yours', say: 'Pick a table and a network, colour by decision, by right or wrong, or by the split; compare it with the one written for it.' },
];
const DUR = 50;
const CYCLE = ['D1', 'D2', 'D3', 'D4', 'D6', 'D7', 'D8'];
const S = { tab: 'D5', net: 'ref', colour: 'decision', compare: false, sel: null, key: null };
const stateAt = (t) => {
	if (t < 7) return { tab: 'D5', net: 'ref', colour: 'decision', compare: false };
	if (t < 13) return { tab: 'D5', net: 'ref', colour: 'right', compare: false };
	if (t < 19) return { tab: 'D5', net: 'fault', colour: 'right', compare: false };
	if (t < 25) return { tab: 'D5', net: 'shuffled', colour: 'decision', compare: true };
	if (t < 31) return { tab: 'D5', net: 'ref', colour: 'role', compare: false };
	if (t < 45) return { tab: CYCLE[Math.min(CYCLE.length - 1, Math.floor((t - 31) / 2))], net: 'ref', colour: 'decision', compare: false };
	return { tab: 'D5', net: 'ref', colour: 'decision', compare: false };
};

export default {
	id: 'field', codes: ['DATA-RULE-TABLE', 'TABLE-EXHAUSTIVE', 'TABLE-AGREEMENT', 'TABLE-SAME-FUNCTION', 'DATA-SPLIT'], phi: (170 * Math.PI) / 180, ring: 64,
	name: 'every point of a table', who: 'written for fastwsp',
	headline: ['Every point,', 'none sampled.'],
	lede: 'Each of the library\'s eight tables as a field of tiles, one for every point. A network decides them all: see which it gets right, where two networks differ, and how the points are split.',
	idea: 'fastwsp judges a network on every point of a finite domain, never a sample (law.table): its share right against the table, the floor any network reaches by always giving the commonest answer, and whether two networks are the same function, which holds only if they agree everywhere. Its eight rule tables (make.data, D1 to D8) each come with a network written for them, and make.data.split divides a table class by class, from the seed, into aim, select and report points, so the points a result is judged on are never the ones it was steered or chosen on.',
	mode: 'make.data · law.table',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'TABLE-EXHAUSTIVE': 0, 'TABLE-AGREEMENT': 7, 'TABLE-SAME-FUNCTION': 19, 'DATA-SPLIT': 25, 'DATA-RULE-TABLE': 31 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.parts = null; S.T = null;
		if (!keep) Object.assign(S, stateAt(0), { sel: null, colour: code === 'DATA-SPLIT' ? 'role' : code === 'TABLE-AGREEMENT' ? 'right' : 'decision', compare: code === 'TABLE-SAME-FUNCTION', net: code === 'TABLE-SAME-FUNCTION' ? 'shuffled' : 'ref' });
		this.sync(ctx);
	},
	exit() { for (const k of ['T', 'mine']) if (S[k] && S[k].free) S[k].free(); S.T = null; S.mine = null; S.root = null; S.parts = null; },

	// the table, the network on it, and every point decided by the library
	sync(ctx) {
		const { fw } = ctx;
		if (!S.T || S.T.name !== S.tab) { if (S.T) S.T.free(); S.T = fw.make.data.fromRule(S.tab, SEED); S.built = null; S.sel = null; }
		const T = S.T, ref = T.reference, curve = !T.classes.length;
		if (S.mine && S.mine !== ref) S.mine.free();
		S.mine = S.net === 'ref' ? ref : S.net === 'shuffled' ? swapped(fw, ref) : S.net === 'fault' ? fw.make.fault.plant(ref, 'output_bias', placeOf('output_bias', ref.widths.map(Number))) : fw.ground.net.Network.random(ref.widths.map(Number), SEED);
		S.moved = S.net === 'ref' ? 0 : String(fw.ground.edit.diff(ref, S.mine)).trim().split('\n').filter(Boolean).length;
		S.ys = T.points.map((p) => p[1]);
		S.out = T.points.map(([x]) => fw.ground.net.forward(S.mine, x, 'exact'));
		S.dec = curve ? S.out.map((y) => y[0]) : T.points.map(([x]) => fw.ground.net.decide(S.mine, x));
		S.ok = S.dec.map((d, i) => (curve ? d === S.ys[i] : d === S.ys[i]));
		S.right = S.ok.filter(Boolean).length;
		S.n = T.points.length;
		const counts = new Map(); for (const y of S.ys) counts.set(String(y), (counts.get(String(y)) || 0) + 1);
		S.maj = curve ? null : [...counts.entries()].sort((a, b) => b[1] - a[1] || +a[0] - +b[0])[0];
		const base = S.net === 'ref' ? null : T.points.map(([x]) => fw.ground.net.forward(ref, x, 'exact').join());
		S.diff = base ? S.out.map((y, i) => y.join() !== base[i]) : S.out.map(() => false);
		S.differ = S.diff.filter(Boolean).length;
		if (S.mine !== ref) ref.free();
		try { const sp = fw.make.data.split(T, SEED); S.split = sp.split ? { aim: sp.aim, select: sp.select, report: sp.report } : null; sp.free(); } catch (e) { S.split = null; }
		S.role = null;
		if (S.split) { const key = (x) => x.join(','), m = new Map(); [['aim', 0], ['select', 1], ['report', 2]].forEach(([k, r]) => { for (const [x] of S.split[k]) m.set(key(x), r); }); S.role = T.points.map(([x]) => m.get(key(x)) ?? 0); }
		this.draw(ctx.W);
	},
	draw(W) {
		const T = S.T, curve = !T.classes.length;
		if (S.built !== T.name) {
			if (S.parts) S.parts.dispose(false, true);
			const P0 = new B.TransformNode('field', W.scene); P0.parent = S.root; S.parts = P0;
			S.f = tiles(W, P0, T, { cell: CELL[T.name], name: 'field-tiles' });
			const [hx, hz] = S.f.half;
			const ground = B.MeshBuilder.CreateBox('field-ground', { width: hx * 2 + 1.2, height: 0.1, depth: hz * 2 + 1.2 }, W.scene);
			ground.parent = P0; ground.position.y = -0.05; ground.isPickable = false;
			ground.material = W.mat('field-ground', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.1 : 0.07), 1, 0.05);
			// the features, along the edges
			const F = T.features, lab = (t, x, z) => tag(W, t, 0.62, W.C.mute, P0, new B.Vector3(x, 0.36, z));
			if (F.length === 3) {
				for (let b = 0; b < 8; b++) { const i = T.points.findIndex(([x]) => +x[0] === 0 && +x[1] === 7 && +x[2] === b); const [px, pz] = S.f.pos[i]; lab(`${F[2]} ${b}`, px + 3.5 * S.f.cell, pz + 0.95 * S.f.cell); }
				lab(`${F[0]} →`, -hx + 1.2, -hz - 0.7); lab(`${F[1]} →`, -hx - 0.9, -hz + 1.2);
			} else if (F.length === 6) { lab('b0 b1 b2 →', 0, -hz - 0.7); lab('b3 b4 b5 →', -hx - 1.4, 0); }
			else if (F.length === 2) { lab(`${F[0]} →`, 0, -hz - 0.7); lab(`${F[1]} →`, -hx - 1.1, 0); }
			else lab(curve ? `${F[0]} from 0 to 1 →` : `${F[0]} →`, 0, -hz - 0.7);
			// the table's name, and a key to its classes, on a board behind
			const nm = TABLES.find(([d]) => d === T.name)[1];
			tag(W, `${T.name} · ${nm}`, 0.7, W.C.ink, P0, new B.Vector3(0, curve ? 5.6 : 2.4, hz + 1.2));
			S.keyLabs = [];
			S.built = T.name;
		}
		this.paint(W);
	},
	// colour and height, as the knobs ask
	paint(W) {
		const T = S.T, curve = !T.classes.length, C = W.C;
		const fade = (c) => B.Color3.Lerp(C.bg, c, 0.3);
		const roleC = [C.cls[0], C.cls[1], C.cls[2]];
		S.f.set((i) => {
			let c;
			if (S.sel === i) c = C.amber;
			else if (S.colour === 'role') c = S.role ? roleC[S.role[i]] : B.Color3.Lerp(C.bg, C.ink, 0.4);
			else if (S.colour === 'right' || curve) c = S.ok[i] ? C.good : C.coral;
			else c = C.cls[S.dec[i]] || C.mute;
			return S.compare && !S.diff[i] && S.sel !== i ? fade(c) : c;
		}, (i) => {
			if (curve) return 0.1 + (toNum(S.dec[i]) + 2.1) * 1.15;
			return (S.compare && S.diff[i] ? 0.62 : 0.12) + (S.sel === i ? 0.3 : 0);
		});
		for (const l of S.keyLabs || []) l.dispose(false, true);
		S.keyLabs = [];
		const [hx, hz] = S.f.half;
		const items = S.colour === 'role' ? (S.split ? ['aim', 'select', 'report'].map((r, k) => [r, `cls${k}`, (cc) => cc.cls[k]]) : [['too few points to split: every point plays every role', 'mute', (cc) => cc.mute]])
			: S.colour === 'right' || curve ? [['right', 'good', (cc) => cc.good], ['wrong', 'coral', (cc) => cc.coral]] : T.classes.map((c, k) => [c, `cls${k}`, (cc) => cc.cls[k]]);
		items.forEach(([t, key, c], k) => {
			const x = -hx + k * 4;
			const dot = B.MeshBuilder.CreateBox(`key:${k}`, { width: 0.46, height: 0.46, depth: 0.08 }, W.scene);
			dot.parent = S.parts; dot.position.set(x, 0.3, -hz - 1.6); dot.material = W.mat(`field-key-${key}`, c, 1, 0.5); dot.isPickable = false;
			S.keyLabs.push(dot, W.label(t, 0.56, C.ink, S.parts, new B.Vector3(x + 0.35, 0.3, -hz - 1.6), { align: 'left' }));
		});
		S.box = [-hx - 1.6, 0, -hz - 2, hx + 1.6, curve ? 6 : 2.8, hz + 1.6];
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const st = stateAt(t), key = JSON.stringify(st);
		if (key === S.key) return;
		S.key = key;
		const again = st.tab !== S.tab || st.net !== S.net;
		Object.assign(S, st);
		if (again || !S.T) this.sync(ctx); else this.paint(ctx.W);
		this.syncKnobs();
	},
	pose(t, ctx) {
		const k = ctx.W.tall();
		return ctx.W.frame(-Math.PI / 2 + 0.12 * Math.sin(t * 0.15) + 0.3 * k, 0.86 - 0.3 * k, S.box || [-9, 0, -6, 9, 3, 6]);
	},
	poses: {
		Field: (ctx) => ctx.W.frame(-Math.PI / 2, 0.86, S.box, 0.94),
		Above: (ctx) => ctx.W.frame(-Math.PI / 2, 0.2, S.box, 0.94),
		Low: (ctx) => ctx.W.frame(-Math.PI / 2 - 0.45, 1.25, S.box, 0.94),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const tab = ctx.choices(box, { label: 'the table <b>make.data</b>', items: TABLES.map(([d, nm]) => [d, nm, `${d}: ${nm}`]), value: S.tab, onpick: (v) => { S.tab = v; this.sync(ctx); this.syncKnobs(); } });
		const net = ctx.choices(box, { label: 'the network', items: NETS, value: S.net, onpick: (v) => { S.net = v; this.sync(ctx); this.syncKnobs(); } });
		const col = ctx.choices(box, { label: 'colour by', items: COLOURS, value: S.colour, onpick: (v) => { S.colour = v; this.paint(ctx.W); this.syncKnobs(); } });
		const cg = ctx.group(box, 'the same function?');
		const cmp = ctx.toggle(cg, { label: 'against the one written for it', value: S.compare, title: 'Raise every tile where the two networks\' outputs differ', onflip: (on) => { S.compare = on; this.paint(ctx.W); this.syncKnobs(); } });
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'every point').append(read);
		S.knobs = { tab, net, col, cmp, read };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K || !S.T) return;
		K.tab.set(S.tab); K.net.set(S.net); K.col.set(S.colour); K.cmp.set(S.compare);
		const T = S.T, curve = !T.classes.length;
		const lines = [`every one of <b>${S.n}</b> points ${curve ? 'run' : 'decided'}, none sampled: <b class="${S.right < S.n ? 'bad' : ''}">${S.right}</b> right`];
		if (S.maj) lines.push(`the floor, always <b>${T.classes[+S.maj[0]]}</b>: ${S.maj[1]} of ${S.n}`);
		else lines.push('a curve: no classes, no floor');
		lines.push(S.net === 'ref' ? 'the one written for it' : `${S.moved} numbers moved · <b class="${S.differ ? 'bad' : ''}">${S.differ ? `outputs differ at ${S.differ}` : 'the same function ✓'}</b>`);
		lines.push(S.split ? `split: aim <b>${S.split.aim.length}</b> · select <b>${S.split.select.length}</b> · report <b>${S.split.report.length}</b>` : `split: ${S.n} points are too few, every point plays every role`);
		if (S.sel != null) { const [x, y] = T.points[S.sel]; lines.push(`${T.features.map((f, k) => `${f} ${fmt(x[k])}`).join(', ')}: table <b>${curve ? fmt(y) : T.classes[y]}</b> · network <b class="${S.ok[S.sel] ? '' : 'bad'}">${curve ? fmt(S.dec[S.sel]) : T.classes[S.dec[S.sel]]}</b>`); }
		else lines.push('<span>tap a tile: that point</span>');
		K.read.innerHTML = lines.join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.tile && p.thinInstanceIndex >= 0) {
			const i = p.thinInstanceIndex, T = S.T, curve = !T.classes.length, [x, y] = T.points[i];
			const role = S.role ? ['aim', 'select', 'report'][S.role[i]] : null;
			return `${T.features.map((f, k) => `${f} <b>${fmt(x[k])}</b>`).join(', ')}<br>table ${curve ? fmt(y) : T.classes[y]} · network <b class="${S.ok[i] ? '' : 'bad'}">${curve ? fmt(S.dec[i]) : T.classes[S.dec[i]]}</b>${S.diff[i] ? ' · <b class="bad">differs</b>' : ''}${role ? ` · ${role}` : ''}`;
		}
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		if (md.tile && p.thinInstanceIndex >= 0) { S.sel = S.sel === p.thinInstanceIndex ? null : p.thinInstanceIndex; this.paint(ctx.W); this.syncKnobs(); }
	},

	// ---------------------------------------------------------------- the maths
	maths() {
		const T = S.T, curve = !T.classes.length;
		const out = [says(`every point of ${T.name}, none sampled`)];
		out.push(block(mi('s'), mo('('), mi('θ'), mo(')'), mo('='), frac(mn(1), row(mo('|'), mi('T'), mo('|'))), mo('∑'), mo('['), curve ? sub(mi('f'), mi('θ')) : mi('argmax'), mo('('), mi('x'), mo(')'), mo('='), mi('y'), mo(']'), mo('='), frac(mn(S.right), mn(S.n))));
		if (S.maj) { out.push(says('the floor: always the commonest answer')); out.push(block(mi('floor'), mo('='), frac(mn(S.maj[1]), mn(S.n)), mt(` (${T.classes[+S.maj[0]]})`))); }
		out.push(says('the same function: equal outputs at every point'));
		out.push(block(sub(mi('f'), mi('θ')), mo('≡'), sub(mi('f'), mi('θ′')), mo('⇔'), mo('∀'), mi('x'), mo('∈'), mi('D'), mo(':'), sub(mi('f'), mi('θ')), mo('('), mi('x'), mo(')'), mo('='), sub(mi('f'), mi('θ′')), mo('('), mi('x'), mo(')'), mt(S.net === 'ref' ? '' : S.differ ? `   no: ${S.differ} points` : '   yes', S.differ ? 'bad' : 'hot')));
		out.push(says('the split, class by class from the seed (make.data.split)'));
		out.push(S.split ? block(mn(S.n), mo('='), mn(S.split.aim.length), mo('+'), mn(S.split.select.length), mo('+'), mn(S.split.report.length)) : block(mt(`${S.n} points: fewer than 4 · 16, not split`)));
		return out;
	},
	focus(ctx, code) {
		const want = { 'DATA-SPLIT': ['role', false], 'TABLE-SAME-FUNCTION': ['decision', true], 'TABLE-AGREEMENT': ['right', false] }[code];
		if (want) { [S.colour, S.compare] = want; if (code === 'TABLE-SAME-FUNCTION' && S.net === 'ref') { S.net = 'shuffled'; this.sync(ctx); } else this.paint(ctx.W); this.syncKnobs(); }
	},
	probe: () => ({ tab: S.tab, net: S.net, colour: S.colour, compare: S.compare, n: S.n, right: S.right, floor: S.maj ? S.maj[1] : null, differ: S.differ, moved: S.moved, split: S.split ? [S.split.aim.length, S.split.select.length, S.split.report.length] : null, sel: S.sel }),

	// ---------------------------------------------------------------- its likeness: a small field, a few tiles raised
	emblem(W, node) {
		for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
			const h = (r * 4 + c) % 5 === 0 ? 0.55 : 0.14;
			const t = B.MeshBuilder.CreateBox('emb-tile', { width: 0.5, height: h, depth: 0.5 }, W.scene);
			t.parent = node; t.position.set(-0.9 + c * 0.6, h / 2, -0.9 + r * 0.6); t.material = W.mat(`emb-tile-${(r + c) % 3}`, (cc) => cc.cls[(r + c) % 3], 1, 0.4);
		}
	},
};
