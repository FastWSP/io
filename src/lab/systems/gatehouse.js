/* fastwsp.com lab, a system: four gates before any score (GATE-VALIDITY, GATE-SPOT-CHECK; Gross 2026; Reini 2026). A
 * candidate answer walks a path through four arches: the shape (a network with the inputs and outputs asked for), finite
 * (every number a number), the bound (every weight inside ±10⁶), the size (no more numbers than the limit). The
 * library's ground.gate.check names every gate it fails, and never throws: the candidate stops at the first. One that
 * passes all four reaches the spot check (ground.gate.spotCheck): a few cases with their stated answers, and the ones
 * it gets wrong named. The gates check the form; only the spot check looks at answers.
 */
import { block, row, mi, mn, mo, mt, says, sub } from '../mathml.js';
import { P, tag } from './kit.js';

const B = window.BABYLON;
const SEED = 20261204;
const GX = [-6.4, -2.4, 1.6, 5.6], TABLE_X = 10.4, START = -9.4, SPEED = 3.4;
const GATES = [['shape', 'the shape', 'a network, with the inputs and outputs asked for'], ['finite', 'finite', 'every number a number: no NaN, no ∞'], ['bound', 'the bound', 'every weight inside ±10⁶'], ['size', 'the size', 'no more numbers than the limit']];
const CANDS = [['truck', 'the truck\'s network', 'The network the library wrote for its truck table: 57 numbers'], ['hello', '"hello world"', 'Not a network at all'], ['nan', 'a NaN', 'The truck\'s network with one weight NaN'],
	['big', 'a weight of 10⁷', 'The truck\'s network with one weight of ten million'], ['many', '147 numbers', 'A random 3-12-6-3 network: 147 numbers'], ['fault', 'a planted fault', 'The truck\'s network with its output bias moved by 3']];
const KS = [4, 8, 16, 32];
const BEATS = [
	{ at: 0, label: 'four gates', say: '**Gross, 2026; Reini, 2026**: four gates before any score. The truck\'s network: the right shape, every number finite, every weight inside ±10⁶, no more numbers than the limit. Through.' },
	{ at: 7, label: 'hello world', say: '**"hello world"** is not a network: refused at the shape gate. A refusal is an answer, never a crash.' },
	{ at: 12, label: 'a NaN', say: 'The right shape, but a **NaN** among its numbers: the finite gate refuses it.' },
	{ at: 17, label: 'too large', say: 'One weight of **ten million**: outside the bound, ±10⁶.' },
	{ at: 22, label: 'too many', say: '**147 numbers** against a limit of 114: the size gate.' },
	{ at: 27, label: 'a planted fault', say: 'A planted fault passes all four: the gates check the form, not the answers. **The spot check** does: eight cases with their stated answers, and it names **the six it gets wrong**.' },
	{ at: 34, label: 'yours', say: 'Send a candidate down the path, move the size limit, state more cases.' },
];
const DUR = 40;
const BOX = [-10.6, 0, -2.4, 12.6, 5.8, 2.6];
const S = { cand: 'truck', limit: 114, k: 8, key: null, x: START, flip: 0 };
const candAt = (t) => (t < 7 ? 'truck' : t < 12 ? 'hello' : t < 17 ? 'nan' : t < 22 ? 'big' : t < 27 ? 'many' : t < 34 ? 'fault' : 'truck');

export default {
	id: 'gatehouse', codes: ['GATE-VALIDITY', 'GATE-SPOT-CHECK'], phi: (132 * Math.PI) / 180, ring: 64,
	name: 'four gates before any score', who: 'Gross 2026 · Reini 2026',
	headline: ['Four gates', 'before any score.'],
	lede: 'A candidate walks through four gates: the shape, finite numbers, the bound, the size. The first it fails stops it; one that passes all four meets the spot check.',
	idea: 'fastwsp gates every candidate before it scores one (ground.gate.check, after Gross 2026 and Reini 2026): the shape, finite numbers, every weight inside ±10⁶, and no more numbers than the limit. It takes a network, its text, or plain arrays, whatever they hold, and answers with the gates failed, never an error: a refusal costs nothing and is never approximated. The spot check (ground.gate.spotCheck, Gross 2026) runs a network on a few cases with stated answers and names the cases it gets wrong, the first look at what it computes.',
	mode: 'ground.gate',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'GATE-VALIDITY': 0, 'GATE-SPOT-CHECK': 27 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.parts = null;
		if (!keep) Object.assign(S, { cand: 'truck', limit: 114, k: 8 });
		const { W, fw } = ctx;
		S.table = fw.make.data.fromRule('D5', SEED);
		S.ref = S.table.reference;
		const stone = W.mat('gate-stone', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.2 : 0.24), 1, 0.08);
		const path = W.mat('gate-path', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.1 : 0.08), 1, 0.05);
		const road = B.MeshBuilder.CreateBox('gate-road', { width: 23, height: 0.12, depth: 2.6 }, W.scene);
		road.parent = root; road.position.set(0.9, 0.06, 0); road.material = path; road.isPickable = false;
		S.arches = GATES.map(([g, name, what], i) => {
			const x = GX[i], node = new B.TransformNode(`arch:${g}`, W.scene); node.parent = root; node.position.x = x;
			for (const z of [-1.55, 1.55]) {
				const p = B.MeshBuilder.CreateBox(`pillar:${g}:${z}`, { width: 0.7, height: 3.5, depth: 0.7 }, W.scene);
				p.parent = node; p.position.set(0, 1.75, z); p.material = stone; p.metadata = { gate: i };
			}
			const lintel = B.MeshBuilder.CreateBox(`lintel:${g}`, { width: 0.9, height: 0.6, depth: 4 }, W.scene);
			lintel.parent = node; lintel.position.y = 3.8; lintel.material = stone; lintel.metadata = { gate: i };
			const lamp = B.MeshBuilder.CreateSphere(`gate-lamp:${g}`, { diameter: 0.5, segments: 16 }, W.scene);
			lamp.parent = node; lamp.position.y = 4.4; lamp.isPickable = false;
			// the portcullis: down only for a gate the candidate fails
			const grid = new B.TransformNode(`port:${g}`, W.scene); grid.parent = node;
			const bars = W.mat('gate-port', (c) => c.coral, 1, 0.5);
			for (let j = 0; j < 6; j++) { const b = B.MeshBuilder.CreateBox(`port-bar:${g}:${j}`, { width: 0.08, height: 3, depth: 0.08 }, W.scene); b.parent = grid; b.position.set(0, 1.5, -1.05 + j * 0.42); b.material = bars; b.isPickable = false; }
			for (const y of [0.9, 2.1]) { const b = B.MeshBuilder.CreateBox(`port-rail:${g}:${y}`, { width: 0.08, height: 0.08, depth: 2.4 }, W.scene); b.parent = grid; b.position.set(0, y, 0); b.material = bars; b.isPickable = false; }
			W.label(name, 0.86, W.C.ink, node, new B.Vector3(0, 5.3, 0), { align: 'centre', billboard: true });
			return { node, lamp, grid, drop: 0 };
		});
		// the spot check's table, at the end of the path
		const top = B.MeshBuilder.CreateBox('spot-table', { width: 3.8, height: 0.16, depth: 3.4 }, W.scene);
		top.parent = root; top.position.set(TABLE_X, 1.1, 0); top.material = W.mat('spot-wood', () => W.wood(0.36, 0.24, 0.16), 1, 0.05); top.isPickable = false;
		for (const [dx, dz] of [[-1.6, -1.4], [1.6, -1.4], [-1.6, 1.4], [1.6, 1.4]]) { const l = B.MeshBuilder.CreateBox('spot-leg', { width: 0.16, height: 1.05, depth: 0.16 }, W.scene); l.parent = root; l.position.set(TABLE_X + dx, 0.52, dz); l.material = top.material; l.isPickable = false; }
		tag(W, 'the spot check', 0.86, W.C.ink, root, new B.Vector3(TABLE_X, 3.2, 0));
		// the candidate: a card on the path
		S.card = B.MeshBuilder.CreateBox('cand-card', { width: 0.16, height: 1.7, depth: 1.3 }, W.scene);
		S.card.parent = root; S.card.metadata = { card: true };
		W.glow.addExcludedMesh(S.card);
		this.sync(ctx);
	},
	exit() { if (S.ref) S.ref.free(); if (S.table) S.table.free(); S.ref = null; S.table = null; S.root = null; S.parts = null; },

	// the candidate, as the library is handed it, and what its gates and the spot check say
	candidate(fw) {
		const plain = () => S.ref.layers().map(([Wm, b, a]) => [Wm.map((r) => r.map(Number)), b.map(Number), a]);
		if (S.cand === 'truck') return S.ref;
		if (S.cand === 'hello') return 'hello world';
		if (S.cand === 'nan') { const c = plain(); c[1][0][0][1] = NaN; return c; }
		if (S.cand === 'big') { const c = plain(); c[0][0][0][0] = 1e7; return c; }
		if (S.cand === 'many') return fw.ground.net.Network.random([3, 12, 6, 3], SEED);
		return fw.make.fault.plant(S.ref, 'output_bias', { row: 0 });
	},
	sync(ctx) {
		const { fw, W } = ctx;
		const c = this.candidate(fw);
		S.P = typeof c === 'string' ? null : Array.isArray(c) ? c.reduce((s, [Wm, b]) => s + Wm.length * Wm[0].length + b.length, 0) : P(c);
		S.fails = fw.ground.gate.check(c, 3, 3, S.limit);
		S.stop = S.fails.length ? GATES.findIndex(([g]) => g === S.fails[0]) : 4;
		S.idx = Array.from({ length: S.k }, (_, i) => Math.floor(((i + 0.5) * S.table.points.length) / S.k));
		S.wrong = S.stop === 4 ? fw.ground.gate.spotCheck(c, S.idx.map((i) => S.table.points[i])) : null;
		S.dec = S.stop === 4 ? S.idx.map((i) => fw.ground.net.decide(c, S.table.points[i][0])) : null;
		S.text = typeof c === 'string' ? c : Array.isArray(c) ? c.map(([Wm, b, a], i) => `L${i + 1} ${a}\n  W = ${JSON.stringify(Wm)}\n  b = ${JSON.stringify(b)}`).join('\n') : fw.ground.text.render(c);
		if (c !== S.ref && c.free && typeof c !== 'string' && !Array.isArray(c)) c.free();
		S.x = START; S.flip = 0;
		this.draw(W);
	},
	// the plates of the spot check, and the card's name
	draw(W) {
		if (S.parts) S.parts.dispose(false, true);
		const P0 = new B.TransformNode('gate-parts', W.scene); P0.parent = S.root; S.parts = P0;
		const per = S.k <= 8 ? 4 : 8, rows = Math.ceil(S.k / per), size = S.k <= 8 ? 0.72 : 0.4;
		S.plates = S.idx.map((pi, i) => {
			const r = Math.floor(i / per), c = i % per;
			const p = B.MeshBuilder.CreateBox(`plate:${i}`, { width: size * 0.86, height: 0.08, depth: size * 0.86 }, W.scene);
			p.parent = P0; p.position.set(TABLE_X + (c - (per - 1) / 2) * size, 1.22, ((rows - 1) / 2 - r) * size); p.metadata = { plate: i };
			return p;
		});
		const name = CANDS.find(([k]) => k === S.cand)[1];
		S.cardLab = tag(W, name, 0.56, W.C.ink, P0, new B.Vector3(START, 2.4, 0));
		for (const m of S.cardLab.getChildMeshes()) m.renderingGroupId = 1;   // the walker's name is never hidden by an arch
		this.paint(W);
	},
	paint(W) {
		const mute = W.mat('plate-idle', (c) => B.Color3.Lerp(c.bg, c.ink, 0.3), 1, 0.1), ok = W.mat('plate-ok', (c) => c.good, 1, 0.5), bad = W.mat('plate-bad', (c) => c.coral, 1, 0.55);
		S.plates.forEach((p, i) => { p.material = S.wrong && i < S.flip ? (S.wrong.includes(i) ? bad : ok) : mute; });
		const refused = S.stop < 4 && S.x >= GX[S.stop] - 1.25;
		S.card.material = refused ? W.mat('card-bad', (c) => c.coral, 1, 0.5) : W.mat('card-amber', (c) => c.amber, 1, 0.45);
		S.arches.forEach((a, i) => {
			const failed = S.fails.includes(GATES[i][0]), reached = S.x >= GX[i] - 1.25;
			a.lamp.material = !reached ? W.mat('lamp-idle', (c) => B.Color3.Lerp(c.bg, c.ink, 0.3), 1, 0.1) : failed ? W.mat('lamp-bad', (c) => c.coral, 1, 0.9) : W.mat('lamp-ok', (c) => c.good, 1, 0.9);
		});
	},
	frame(dt, ctx) {
		if (!S.root || !S.arches) return;
		const goal = S.stop < 4 ? GX[S.stop] - 1.25 : TABLE_X - 2.4;
		const was = S.x;
		S.x = Math.min(goal, S.x + dt * SPEED);
		if (S.x >= goal && S.stop === 4 && S.flip < S.k) { S.flipT = (S.flipT || 0) + dt; if (S.flipT > 0.14) { S.flipT = 0; S.flip++; this.paint(ctx.W); if (S.flip === S.k) { this.syncKnobs(); ctx.refresh(); } } }
		if (S.x !== was || S.flip === 0) this.paint(ctx.W);
		S.card.position.set(S.x, 0.95 + 0.06 * Math.abs(Math.sin(S.x * 2.2)), 0);
		S.cardLab.position.set(S.x, 2.4, 0);
		const k = 1 - Math.exp(-dt * 6);
		S.arches.forEach((a, i) => {
			const down = S.stop === i && S.x >= GX[i] - 2.4 ? 1 : 0;
			a.drop += (down - a.drop) * k;
			a.grid.position.y = 3.4 * (1 - a.drop);
			a.grid.setEnabled(a.drop > 0.02);
		});
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const cand = candAt(t), key = cand;
		if (key === S.key) return;
		S.key = key; S.cand = cand; S.limit = 114; S.k = 8;
		this.sync(ctx);
		this.syncKnobs();
	},
	pose(t, ctx) {
		const k = ctx.W.tall();
		return ctx.W.frame(-Math.PI / 2 - 0.82 + 0.06 * Math.sin(t * 0.2) + 0.2 * k, 1.04 - 0.2 * k, BOX);
	},
	poses: {
		Path: (ctx) => ctx.W.frame(-Math.PI / 2 - 0.82, 1.04, BOX, 0.94),
		Gates: (ctx) => ctx.W.frame(-Math.PI + 0.35, 1.2, [-7.4, 0, -2, 6.6, 5.4, 2], 0.94),
		Check: (ctx) => ctx.W.frame(-Math.PI / 2 + 0.2, 0.7, [TABLE_X - 2, 0.8, -1.8, TABLE_X + 2, 3.2, 1.8], 0.92),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const cand = ctx.choices(box, { label: 'the candidate', items: CANDS, value: S.cand, onpick: (v) => { S.cand = v; this.sync(ctx); this.syncKnobs(); } });
		const g = ctx.group(box, 'the size gate <b>limit</b>');
		const limit = ctx.range(g, { label: 'limit', min: 20, max: 200, value: S.limit, def: 114, title: 'The most numbers a candidate may hold',
			show: (v) => `at most ${v} numbers`, short: (v) => String(v), oninput: (v) => { S.limit = v; this.sync(ctx); this.syncKnobs(); } });
		const k = ctx.choices(box, { label: 'the spot check <b>cases</b>', items: KS.map((v) => [v, String(v), `${v} of the truck\'s 512 situations, evenly spread, with their stated answers`]), value: S.k, onpick: (v) => { S.k = +v; this.sync(ctx); this.syncKnobs(); } });
		ctx.button(ctx.group(box, 'again'), 'walk again', () => { S.x = START; S.flip = 0; this.paint(ctx.W); }, 'Send the candidate down the path again');
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'what the library says').append(read);
		S.knobs = { cand, limit, k, read };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K || !S.fails) return;
		K.cand.set(S.cand); K.limit.set(S.limit); K.k.set(S.k);
		K.read.innerHTML = [
			`ground.gate.check: <b class="${S.fails.length ? 'bad' : ''}">${S.fails.length ? `refused: ${S.fails.join(', ')}` : 'all four passed'}</b>`,
			S.P != null ? `${S.P} numbers, limit ${S.limit}` : 'not a network: no numbers to count',
			S.wrong ? `spot check: <b class="${S.wrong.length ? 'bad' : ''}">${S.wrong.length ? `${S.wrong.length} of ${S.k} wrong (case ${S.wrong.join(', ')})` : `all ${S.k} right ✓`}</b>` : '<span>the spot check runs only behind the four gates</span>',
		].join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.gate != null) { const [g, name, what] = GATES[md.gate], f = S.fails.includes(g); return `<b>${name}</b>: ${what}<br>${f ? '<b class="bad">failed</b>' : 'passed'}${md.gate === 3 && S.P != null ? ` · ${S.P} of at most ${S.limit}` : ''}`; }
		if (md.plate != null && S.wrong) { const i = md.plate, [x, y] = S.table.points[S.idx[i]], cl = S.table.classes; return `case ${i}: fuel ${x[0]}, load ${x[1]}, dist ${x[2]}<br>stated <b>${cl[y]}</b> · the network says <b class="${S.dec[i] === y ? '' : 'bad'}">${cl[S.dec[i]]}</b>`; }
		if (md.card) return `<b>${CANDS.find(([k]) => k === S.cand)[1]}</b><br>${CANDS.find(([k]) => k === S.cand)[2]}<br><span>tap: walk again</span>`;
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		if (md.card) { S.x = START; S.flip = 0; this.paint(ctx.W); }
	},

	// ---------------------------------------------------------------- the maths
	maths() {
		const out = [says('the four gates, in order (ground.gate.check)')];
		const mark = (g) => mt(S.fails.includes(g) ? '  ✗' : '  ✓', S.fails.includes(g) ? 'bad' : 'hot');
		out.push(block(mt('shape: '), sub(mi('n'), mn(0)), mo('='), mn(3), mo(','), sub(mi('n'), mi('L')), mo('='), mn(3), mark('shape')));
		out.push(block(mt('finite: '), mo('∀'), mi('w'), mo(':'), mi('w'), mo('∈'), mi('ℚ'), mark('finite')));
		out.push(block(mt('bound: '), mo('∀'), mi('w'), mo(':'), mo('|'), mi('w'), mo('|'), mo('≤'), m10(6), mark('bound')));
		out.push(block(mt('size: '), mi('P'), mo('='), mn(S.P == null ? '–' : S.P), mo('≤'), mn(S.limit), mark('size')));
		out.push(says('the spot check (ground.gate.spotCheck)'));
		if (!S.wrong) out.push(block(mt('not run: refused at the gate of the '), mt(S.fails[0], 'bad')));
		else { out.push(block(mt('wrong'), mo('='), mo('{'), mi('i'), mo(':'), mi('argmax'), sub(mi('f'), mi('θ')), mo('('), sub(mi('x'), mi('i')), mo(')'), mo('≠'), sub(mi('y'), mi('i')), mo('}'))); out.push(block(mo('='), mo('{'), mt(S.wrong.join(', ') || ' '), mo('}'), mt(`  ${S.wrong.length} of ${S.k}`, S.wrong.length ? 'bad' : 'hot'))); }
		return out;
	},
	code() { return { tabs: [{ id: 'cand', label: 'candidate', text: S.text, lang: 'text' }], note: 'The candidate as the library is handed it: a network, a text, or plain arrays. ground.gate.check answers for any of them.' }; },
	focus() {},
	probe: () => ({ cand: S.cand, fails: S.fails, stop: S.stop, P: S.P, limit: S.limit, k: S.k, wrong: S.wrong, x: S.x, flip: S.flip }),

	// ---------------------------------------------------------------- its likeness: an arch with its lamp lit
	emblem(W, node) {
		const stone = W.mat('gate-stone', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.2 : 0.24), 1, 0.08);
		for (const x of [-0.75, 0.75]) { const p = B.MeshBuilder.CreateBox('emb-pillar', { width: 0.42, height: 1.9, depth: 0.42 }, W.scene); p.parent = node; p.position.set(x, 0.95, 0); p.material = stone; }
		const l = B.MeshBuilder.CreateBox('emb-lintel', { width: 2.1, height: 0.36, depth: 0.5 }, W.scene); l.parent = node; l.position.y = 2.05; l.material = stone;
		const lamp = B.MeshBuilder.CreateSphere('emb-lamp', { diameter: 0.4, segments: 12 }, W.scene); lamp.parent = node; lamp.position.y = 2.45; lamp.material = W.mat('lamp-ok', (c) => c.good, 1, 0.9);
	},
};
const m10 = (k) => { const e = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'msup'); e.append(mn(10), mn(k)); return e; };
