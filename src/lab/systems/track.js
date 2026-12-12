/* fastwsp.com lab, a system: every arm against its controls (ARM-NO-EDIT, ARM-REFERENCE, ARM-PLACEBO, ARM-RANDOM-SEARCH,
 * ARM-MAJORITY, PROTOCOL-RUN; Varam, Aminosharieh Najafi & Atienza 2026; Anderson 1953; Brooks 1958; Gross 2026). A
 * repair of the truck's network (host.task, P2, one planted fault) scored as the library scores it, R, beside the arms a
 * run measures it against: no edit (R = 0), the reference repair (R = 1), a placebo (an edit of the same size, drawn at
 * random), random search (the best of B random one-number edits) and the majority (always the commonest answer). Each
 * arm stands as a pillar, its height its mean R over five repeats, a bead for each. The protocol (host.protocol.order)
 * runs every arm in every repeat, in an order the seed fixes before the run: a Latin square, so no arm always goes first.
 * The arms' draws are made here from the library's seed (ground.seed); every score is the library's own.
 */
import { block, row, mi, mn, mo, mt, says, sub, frac, paren } from '../mathml.js';
import { FAULTS, placeOf, addresses, roll, q, qs, toNum, fmt } from './kit.js';

const B = window.BABYLON;
const TSEED = 20261204, BUDGET = 50, REPEATS = 5;
const Y0 = 1.2, H = 4.2;               // R = 0 and R = 1 on the wall
const XS = [-7, -4, -1, 2, 5], BX = 10.4;
const ARMS = [['none', 'no edit', 'N', 'The control every repair has to beat: change nothing'], ['ref', 'the reference', 'R', 'The library\'s own repair: the ceiling'],
	['placebo', 'placebo', 'P', 'An edit of the same size as the reference, drawn at random'], ['search', 'random search', 'S', 'The best of B random one-number edits, nobody reasoning'], ['maj', 'majority', 'M', 'Always the commonest answer: the floor']];
const COL = [(c) => B.Color3.Lerp(c.bg, c.ink, 0.45), (c) => c.good, (c) => c.coral, (c) => c.blue, (c) => c.cyan];
const BS = [10, 50, 200];
const BEATS = [
	{ at: 0, label: 'a repair', say: 'Is a repair any good? Only against its **controls**: what doing nothing scores, what chance scores, what brute force scores, what knowing the answer scores.' },
	{ at: 6, label: 'no edit', say: '**No edit**: R = 0, by definition. The control every repair has to beat.' },
	{ at: 11, label: 'the reference', say: '**The reference**: the library\'s own repair, one number put back. R = 1, the ceiling.' },
	{ at: 16, label: 'placebo', say: '**A placebo** (Varam, Aminosharieh Najafi & Atienza, 2026): an edit as large as the reference, drawn at random. Over five repeats, **R = 0.27** on average.' },
	{ at: 22, label: 'random search', say: '**Random search** (Anderson 1953; Brooks 1958): fifty random one-number edits, the best kept, nobody reasoning. **R = 0.66** on average, never the full repair.' },
	{ at: 28, label: 'majority', say: '**Always the commonest answer**, the floor of a run: **R = 0.24**. A repair has to beat every one of them.' },
	{ at: 33, label: 'the protocol', say: '**Gross, 2026**: every arm in every repeat, in an order the seed fixes before the run starts. A Latin square: no arm always goes first.' },
	{ at: 40, label: 'yours', say: 'Plant another fault, turn the seed, give random search more tries, and run the protocol again.' },
];
const DUR = 45;
const BOX = [-8.8, 0, -2.4, 13.2, 7.4, 2];
const S = { fault: 'output_bias', seed: 7, B: BUDGET, show: 5, done: 25, run: null, key: null };
const stateAt = (t) => ({ show: t < 6 ? 0 : t < 11 ? 1 : t < 16 ? 2 : t < 22 ? 3 : t < 28 ? 4 : 5, done: t < 33 ? 25 : Math.min(25, Math.floor((t - 33) / 0.24)) });

export default {
	id: 'track', codes: ['ARM-NO-EDIT', 'ARM-REFERENCE', 'ARM-PLACEBO', 'ARM-RANDOM-SEARCH', 'ARM-MAJORITY', 'PROTOCOL-RUN'], phi: (-132 * Math.PI) / 180, ring: 64,
	name: 'every arm against its controls', who: 'Brooks 1958 · Varam et al. 2026 · Gross 2026',
	headline: ['Every arm', 'against its controls.'],
	lede: 'A repair scored beside its controls: no edit, the reference, a placebo, random search and the majority, each a pillar of five repeats, run in an order the seed fixes first.',
	idea: 'A score means something only beside its controls. fastwsp runs every arm of a problem against the same ones (search.arm): no edit, the reference answer (the ceiling), a placebo of the same size drawn at random (Varam, Aminosharieh Najafi & Atienza 2026), random search under the same budget (Anderson 1953; Brooks 1958) and the majority answer (the floor). The protocol (host.protocol, Gross 2026) runs every arm in every repeat in an order fixed by the seed before the run, a cyclic Latin square. Here the repair is P2 on the truck table, each answer scored by host.task as R; the placebo\'s and the search\'s edits are drawn here from the seed, named streams arm.placebo and arm.search.',
	mode: 'search.arm · host.protocol',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'ARM-NO-EDIT': 6, 'ARM-REFERENCE': 11, 'ARM-PLACEBO': 16, 'ARM-RANDOM-SEARCH': 22, 'ARM-MAJORITY': 28, 'PROTOCOL-RUN': 33 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.parts = null;
		if (!keep) Object.assign(S, { fault: 'output_bias', seed: 7, B: BUDGET, show: 5, done: 25, run: null });
		const { W } = ctx;
		const stone = W.mat('track-stone', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.12 : 0.1), 1, 0.06);
		const podium = B.MeshBuilder.CreateBox('track-podium', { width: 16.4, height: 0.3, depth: 3.2 }, W.scene);
		podium.parent = root; podium.position.set(-1, 0.15, 0); podium.material = stone; podium.isPickable = false;
		const wall = B.MeshBuilder.CreateBox('track-wall', { width: 16.4, height: 6.6, depth: 0.1 }, W.scene);
		wall.parent = root; wall.position.set(-1, 3.3, 1.65); wall.isPickable = false; wall.material = W.mat('track-wall', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.07 : 0.05), 1, W.dark ? 0.15 : 0.35);
		for (const [r, txt, key] of [[0, 'R = 0 · no edit', 'ink'], [1, 'R = 1 · the reference', 'amber'], [0.5, '1/2', 'faint']]) {
			const l = B.MeshBuilder.CreateBox(`track-rule:${r}`, { width: 16.2, height: r === 0.5 ? 0.025 : 0.05, depth: 0.02 }, W.scene);
			l.parent = root; l.position.set(-1, Y0 + H * r, 1.58); l.isPickable = false; l.material = W.mat(`track-rule-${key}`, (c) => (key === 'amber' ? c.amber : B.Color3.Lerp(c.bg, c.ink, key === 'ink' ? 0.6 : 0.25)), 1, 0.4);
			W.label(txt, 0.5, key === 'amber' ? W.C.amber : W.C.mute, root, new B.Vector3(-9, Y0 + H * r + 0.3, 1.56), { align: 'left' });
		}
		ARMS.forEach(([, name], j) => W.label(name, 0.5, W.C.ink, root, new B.Vector3(XS[j], 0.62, -1.62), { align: 'centre' }));
		// the protocol's board, standing at the right
		const board = B.MeshBuilder.CreateBox('track-board', { width: 5.4, height: 6.4, depth: 0.1 }, W.scene);
		board.parent = root; board.position.set(BX, 3.3, 1.2); board.isPickable = false; board.material = W.mat('track-board', () => W.wood(0.36, 0.24, 0.16), 1, 0.05);
		W.label('the protocol', 0.5, new B.Color3(0.96, 0.93, 0.86), root, new B.Vector3(BX, 5.95, 1.12), { align: 'centre' });
		W.label('host.protocol.order', 0.3, new B.Color3(0.86, 0.8, 0.7), root, new B.Vector3(BX, 5.5, 1.12), { align: 'centre', mono: true });
		for (let r = 0; r < REPEATS; r++) W.label(`repeat ${r + 1}`, 0.32, new B.Color3(0.86, 0.8, 0.7), root, new B.Vector3(BX - 2.55, 4.6 - r * 0.86, 1.12), { align: 'left' });
		this.sync(ctx);
	},
	exit() { S.root = null; S.parts = null; },

	// the fault, the task, and every arm scored by the library in every repeat
	sync(ctx) {
		const { fw } = ctx;
		const T = fw.make.data.fromRule('D5', TSEED), ref = T.reference, split = fw.make.data.split(T, TSEED);
		const f = fw.make.fault.plant(ref, S.fault, placeOf(S.fault, ref.widths.map(Number)));
		const task = fw.host.task.Task.repair(T, f, BUDGET, split);
		const all = addresses(f);
		const refEdit = String(fw.ground.edit.diff(f, ref)).trim(), k = refEdit.split('\n').length;
		const counts = new Map(); for (const [, y] of T.points) counts.set(y, (counts.get(y) || 0) + 1);
		const maj = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
		const z = fw.ground.net.Network.zerosLike(f), zm = fw.ground.edit.apply(z, `${z.names[z.names.length - 1]}.b[${maj}] = 1`);
		const majEdit = String(fw.ground.edit.diff(f, zm)).trim();
		const score = (e) => { const s = fw.host.task.score(task, e); return s[0] === 'refused' ? null : s[0]; };
		S.edits = { ref: refEdit, maj: majEdit };
		S.R = { none: [], ref: [], placebo: [], search: [], maj: [] };
		S.ex = { placebo: [], search: [] };
		const rNone = score(''), rRef = score(refEdit), rMaj = score(majEdit);
		for (let r = 0; r < REPEATS; r++) {
			S.R.none.push(rNone); S.R.ref.push(rRef); S.R.maj.push(rMaj);
			const lines = []; for (let i = 0; i < k; i++) lines.push(`${all[roll(fw, S.seed, 'arm.placebo', 2 * (r * k + i), all.length)]} = ${roll(fw, S.seed, 'arm.placebo', 2 * (r * k + i) + 1, 9) - 4}`);
			S.R.placebo.push(score(lines.join('\n')) ?? '0'); S.ex.placebo.push(lines.join('\n'));
			let best = null;
			for (let i = 0; i < S.B; i++) {
				const e = `${all[roll(fw, S.seed, 'arm.search', 2 * (r * S.B + i), all.length)]} = ${roll(fw, S.seed, 'arm.search', 2 * (r * S.B + i) + 1, 17) - 8}`, s = score(e);
				if (s != null && (!best || toNum(s) > toNum(best.s))) best = { s, e };
			}
			S.R.search.push(best ? best.s : '0'); S.ex.search.push(best ? best.e : '');
		}
		S.order = fw.host.protocol.order(S.seed, ARMS.length, REPEATS);
		S.calls = S.order.flatMap((o, r) => o.map((a, slot) => [r, slot, a]));
		S.k = k; S.maj = maj; S.P = all.length;
		for (const o of [z, zm, task, f, split, ref, T]) o.free();
		this.draw(ctx.W);
	},
	// the mean of the repeats done so far, exact
	mean(a) {
		const done = this.seen(a);
		if (!done.length) return null;
		let n = 0n, d = 1n;
		for (const r of done) { const v = q(S.R[ARMS[a][0]][r]); n = n * v.d + v.n * d; d *= v.d; }
		return qs(n, d * BigInt(done.length));
	},
	// the repeats of arm a whose call the protocol has made
	seen(a) { const out = []; S.calls.forEach(([r, , arm], i) => { if (arm === a && i < S.done) out.push(r); }); return out; },
	draw(W) {
		if (S.parts) S.parts.dispose(false, true);
		const P0 = new B.TransformNode('track', W.scene); P0.parent = S.root; S.parts = P0;
		S.pillars = ARMS.map(([id], j) => {
			const p = B.MeshBuilder.CreateBox(`pillar:${id}`, { width: 1.3, height: 1, depth: 1.1 }, W.scene);
			p.parent = P0; p.material = W.mat(`arm-${id}`, COL[j], 0.82, 0.35); p.metadata = { arm: j };
			W.glow.addExcludedMesh(p);
			const beads = Array.from({ length: REPEATS }, (_, r) => {
				const b = B.MeshBuilder.CreateSphere(`bead:${id}:${r}`, { diameter: 0.26, segments: 10 }, W.scene);
				b.parent = P0; b.material = W.mat(`arm-${id}-bead`, COL[j], 1, 0.6); b.isPickable = false;
				return b;
			});
			return { p, beads, h: 0, label: null };
		});
		S.tiles = S.calls.map(([r, slot, a], i) => {
			const t = B.MeshBuilder.CreateBox(`call:${i}`, { width: 0.7, height: 0.7, depth: 0.08 }, W.scene);
			t.parent = P0; t.position.set(BX - 1.3 + slot * 0.8, 4.6 - r * 0.86, 1.1); t.metadata = { call: i };
			W.label(ARMS[a][2], 0.36, new B.Color3(0.12, 0.08, 0.05), P0, new B.Vector3(t.position.x, t.position.y, 1.05), { align: 'centre', mono: true });
			return t;
		});
		this.paint(W);
	},
	paint(W) {
		if (!S.pillars) return;
		S.pillars.forEach((pl, j) => {
			const on = j < S.show, m = on ? this.mean(j) : null;
			pl.p.setEnabled(on && m != null);
			pl.goal = m == null ? 0 : Math.max(0.12, Y0 + H * toNum(m));
			const seen = on ? this.seen(j) : [];
			pl.beads.forEach((b, r) => { const v = seen.includes(r) ? toNum(S.R[ARMS[j][0]][r]) : null; b.setEnabled(v != null); if (v != null) b.position.set(XS[j] - 0.48 + r * 0.24, Y0 + H * v, -0.72); });
			if (pl.label) pl.label.dispose(false, true);
			pl.label = on && m != null ? W.label(`R = ${(toNum(m)).toFixed(2)}`, 0.42, W.C.ink, S.parts, new B.Vector3(XS[j], 0, -1.2), { align: 'centre' }) : null;
			pl.m = m;
		});
		const idle = W.mat('call-idle', (c) => B.Color3.Lerp(c.bg, c.ink, 0.22), 1, 0.05);
		S.tiles.forEach((t, i) => { const a = S.calls[i][2]; t.material = i < S.done ? W.mat(`arm-${ARMS[a][0]}-bead`, COL[a], 1, 0.6) : idle; });
	},
	frame(dt, ctx) {
		if (!S.pillars) return;
		if (S.run != null) { S.run += dt; const d = Math.min(25, Math.floor(S.run / 0.24)); if (d !== S.done) { S.done = d; this.paint(ctx.W); this.syncKnobs(); ctx.refresh(); } if (d === 25) S.run = null; }
		const k = 1 - Math.exp(-dt * 6);
		S.pillars.forEach((pl, j) => {
			pl.h += ((pl.goal || 0) - pl.h) * k;
			const top = Math.max(0.42, pl.h), hgt = top - 0.3;       // from the podium's top to the arm's mean R
			pl.p.scaling.y = hgt; pl.p.position.set(XS[j], 0.3 + hgt / 2, 0);
			if (pl.label) pl.label.position.set(XS[j], top + 0.5, -0.72);
		});
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const st = stateAt(t), key = JSON.stringify(st);
		if (key === S.key) return;
		S.key = key;
		if (S.fault !== 'output_bias' || S.seed !== 7 || S.B !== BUDGET) { Object.assign(S, { fault: 'output_bias', seed: 7, B: BUDGET }); this.sync(ctx); }
		S.show = st.show; S.done = st.done; S.run = null;
		this.paint(ctx.W);
		this.syncKnobs();
	},
	pose(t, ctx) {
		const k = ctx.W.tall();
		if (t >= 33 && t < 40) return ctx.W.frame(-Math.PI / 2 + 0.22 + 0.25 * k, 1.3 - 0.2 * k, BOX, 0.92);
		return ctx.W.frame(-Math.PI / 2 + 0.08 * Math.sin(t * 0.17) + 0.25 * k, 1.26 - 0.22 * k, BOX, 0.92);
	},
	poses: {
		Track: (ctx) => ctx.W.frame(-Math.PI / 2, 1.26, BOX, 0.94),
		Arms: (ctx) => ctx.W.frame(-Math.PI / 2 - 0.12, 1.3, [-8.8, 0, -2.4, 6.2, 7.4, 2], 0.94),
		Protocol: (ctx) => ctx.W.frame(-Math.PI / 2 + 0.1, 1.4, [BX - 2.8, 1, 0.8, BX + 2.8, 6.6, 1.4], 0.94),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const fault = ctx.choices(box, { label: 'the fault <b>make.fault.plant</b>', items: FAULTS.map(([k, n]) => [k, n, `make.fault.plant(net, "${k}")`]), value: S.fault, onpick: (v) => { S.fault = v; S.show = 5; S.done = 25; this.sync(ctx); this.syncKnobs(); } });
		const g = ctx.group(box, 'the seed <b>ground.seed</b>');
		const seed = ctx.range(g, { label: 'seed', min: 1, max: 99, value: S.seed, def: 7, title: 'The run\'s seed: the protocol\'s order, the placebo\'s and the search\'s draws',
			show: (v) => `seed ${v}`, short: (v) => String(v), oninput: (v) => { S.seed = v; S.show = 5; S.done = 25; this.sync(ctx); this.syncKnobs(); } });
		const b = ctx.choices(box, { label: 'random search <b>tries</b>', items: BS.map((v) => [v, String(v), `the best of ${v} random one-number edits`]), value: S.B, onpick: (v) => { S.B = +v; S.show = 5; S.done = 25; this.sync(ctx); this.syncKnobs(); } });
		ctx.button(ctx.group(box, 'the protocol'), 'run it', () => { S.show = 5; S.done = 0; S.run = 0; this.paint(ctx.W); this.syncKnobs(); }, 'Every arm in every repeat, call by call, in the seed\'s order');
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'R, the mean of five repeats').append(read);
		S.knobs = { fault, seed, b, read };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K || !S.R) return;
		K.fault.set(S.fault); K.seed.set(S.seed); K.b.set(S.B);
		const parts = ARMS.map(([, name], j) => { const m = j < S.show ? this.mean(j) : null; return m == null ? null : `${name} <b>${toNum(m).toFixed(3)}</b>`; }).filter(Boolean);
		K.read.innerHTML = [parts.slice(0, 3).join(' · ') || 'no arm run yet', parts.slice(3).join(' · '), `${S.done} of 25 calls made · the reference edits ${S.k} number${S.k === 1 ? '' : 's'}`, '<span>tap a pillar or a call: its scores</span>'].filter(Boolean).join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.arm != null) { const j = md.arm, id = ARMS[j][0]; return `<b>${ARMS[j][1]}</b>: ${ARMS[j][3]}<br>R per repeat: ${this.seen(j).map((r) => fmt(S.R[id][r])).join(', ')}<br>mean <b>${fmt(this.mean(j))}</b>`; }
		if (md.call != null) { const [r, slot, a] = S.calls[md.call]; return `repeat ${r + 1}, call ${slot + 1}: <b>${ARMS[a][1]}</b><br>R = <b>${fmt(S.R[ARMS[a][0]][r])}</b>${md.call < S.done ? '' : ' · not made yet'}`; }
		return null;
	},

	// ---------------------------------------------------------------- the maths
	maths() {
		const s = (a, b) => sub(mi(a), mi(b));
		const out = [says('the repair score, on the report points (host.task, P2)')];
		out.push(block(mi('R'), mo('='), frac(row(mi('s'), paren(s('θ', 'f'), mo('+'), mi('Δ')), mo('−'), mi('s'), paren(s('θ', 'f'))), row(mi('s'), paren(mi('θ*')), mo('−'), mi('s'), paren(s('θ', 'f'))))));
		out.push(says('each arm, the mean of its repeats'));
		ARMS.forEach(([, name], j) => { const m = j < S.show ? this.mean(j) : null; if (m != null) out.push(block(sub(mi('R'), mt(name)), mo('='), mn(fmt(m)), mo('≈'), mn(toNum(m).toFixed(3)))); });
		out.push(says(`the order, a Latin square from seed ${S.seed} (host.protocol.order)`));
		for (const [r, o] of S.order.entries()) out.push(block(mt(`repeat ${r + 1}: `), mt(o.map((a) => ARMS[a][2]).join(' → '))));
		return out;
	},
	code() {
		return { tabs: [{ id: 'ref', label: 'reference', text: S.edits.ref, lang: 'text' }, { id: 'placebo', label: 'placebo', text: S.ex.placebo.map((e, r) => `# repeat ${r + 1}\n${e}`).join('\n'), lang: 'text' }, { id: 'search', label: 'search', text: S.ex.search.map((e, r) => `# repeat ${r + 1}: the best of ${S.B}\n${e}`).join('\n'), lang: 'text' }],
			note: 'Each arm\'s answer as an edit, the text host.task scores: the reference, the placebos drawn on the stream arm.placebo, the best of each search on arm.search.' };
	},
	focus() {},
	probe() { return { fault: S.fault, seed: S.seed, B: S.B, show: S.show, done: S.done, R: S.R, mean: ARMS.map((_, j) => this.mean(j)), order: S.order, k: S.k }; },

	// ---------------------------------------------------------------- its likeness: five pillars, one reaching the top
	emblem(W, node) {
		[0.3, 2, 0.9, 1.5, 0.7].forEach((h, j) => {
			const p = B.MeshBuilder.CreateBox('emb-pillar', { width: 0.42, height: h, depth: 0.42 }, W.scene);
			p.parent = node; p.position.set(-1.1 + j * 0.55, h / 2, 0); p.material = W.mat(`arm-${ARMS[j][0]}`, COL[j], 0.82, 0.35);
		});
	},
};
