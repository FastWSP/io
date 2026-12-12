/* fastwsp.com lab: the bench. A network on a workbench, a problem the library poses about it; round it, in the world, the
 * places of the blocks that have a system of their own (systems/), each marked by a beacon: its likeness, its name and
 * the people who first worked it out.
 *
 * Pick one of the notebook's six problems (fastwsp.host.task: write, repair, grow, read, a healthy network, choose) on one
 * of its rule tables (make.data), tap a unit, turn its numbers: every turn is applied by the library (ground.edit.apply),
 * the table of situations shows each decision (ground.net.decide), and the library scores the answer exactly
 * (host.task.score), with its four gates lit over the network (ground.gate.check). A block that runs on the bench turns the
 * block panel into its tool; a block with a place of its own is flown to.
 *
 * The play: the bench at work (a fault planted and put back, the gates), then the camera rises over the world to show
 * the places round it, then back to the bench, which is yours.
 */
import { drawNet, lerp, ease, clamp01 } from '../world.js';
import { makeCube } from '../cube.js';
import { q, str, add, mul, trace, argmax } from '../exact.js';
import { m, block, row, mi, mn, mo, mt, num, says, vec, relu, frac, Wl, bl, hl, ftheta, delta0, paren } from '../mathml.js';
import { SAY, RUN, people } from '../toolbox.js';
import { SYSTEMS, stageOf, RING } from '../systems/index.js';
import { inWords } from '../words.js';

const B = window.BABYLON;
const SEED = 20261204;
const BUDGET = 50;
const GAP = 2.7, STEP = 1.15;
const PROBLEMS = [
	['write', 'write', 'P1 · write: a network for the rule, from every weight at zero'],
	['repair', 'repair', 'P2 · repair: one fault was planted; find the edit that undoes it'],
	['grow', 'grow', 'P3 · grow: one more unit arrived with random numbers; keep every answer'],
	['read', 'read', 'P4 · read: write the network back as rules'],
	['healthy', 'healthy', 'P5 · a healthy network: improve it, or leave it alone'],
	['choose', 'choose', 'P6 · choose: keep one of three candidates'],
];
const TABLES = [['D1', 'threshold'], ['D2', 'interval'], ['D3', 'xor'], ['D4', 'parity'], ['D5', 'truck'], ['D6', 'region'], ['D7', 'paddle'], ['D8', 'curve']];
const FAULTS = [['output_bias', 'bias +3'], ['hot_unit', 'hot unit'], ['swapped_outputs', 'swapped'], ['mirrored_inputs', 'mirrored']];
const placeOf = (kind, w) => (kind === 'hot_unit' ? { unit: Math.min(3, w[1] - 1) } : kind === 'output_bias' ? { row: 0 }
	: kind === 'swapped_outputs' ? { rows: w[w.length - 1] > 2 ? [1, 2] : [0, 1] } : { columns: w[0] > 2 ? [0, 2] : [0, w[0] - 1] });
const GATES = [['shape', 'the shape: the architecture and the inputs and outputs asked for'], ['finite', 'finite: every number a number'], ['bound', 'the bound: every weight inside it'], ['size', 'the size: no more weights than the limit']];
const BEATS = [
	{ at: 0, label: 'the bench', tool: 'DATA-RULE-TABLE', say: 'On the bench: a **truck\'s rule** as a table of 512 situations, and a network of 57 numbers **written for it by hand**, never trained. Right on 512 of 512.' },
	{ at: 8, label: 'a fault', tool: 'FAULT-VARAM', say: '**Varam, Aminosharieh Najafi & Atienza, 2026**: break a network on purpose. One number moved by 3, and the truck waits when it should go: 176 of 512.' },
	{ at: 16, label: 'the repair', tool: 'EDIT-PROGRAM', say: 'The repair is **one line of text**: one number of 57, turned back. The library scores it exactly: **R = 1**, a full repair.' },
	{ at: 25, label: 'the gates', tool: 'GATE-VALIDITY', say: 'Before any score, **four gates** (Gross 2026; Reini 2026): the shape, finite numbers, a bound, the size. A failure is refused, never approximated.' },
	{ at: 32, label: 'the world', tool: null, say: 'Round the bench, **places of their own**: blocks of the library built as something to play with, each with the people who first worked it out. Tap one to go there, or choose it in the library (its light is amber).' },
	{ at: 44, label: 'your turn', tool: 'TASK-PROBLEMS', say: '**Your turn.** Pick a problem, tap a unit, turn its numbers: the library scores your answer exactly. Blocks lit blue in the library work on the bench.' },
];
const DUR = 54;

const S = { kind: 'healthy', tableId: 'D5', fault: 'output_bias', live: true, tables: {}, beacons: new Map(), seed: 7, radius: 3, roles: false };
const fmt = (s) => str(q(s)).replace('-', '−');
const exactOf = (x) => { const n = Math.round(x * 2); return n % 2 === 0 ? String(n / 2) : `${n}/2`; };
const toNum = (s) => { const v = q(s); return Number(v.n) / Number(v.d); };
const addrRe = /^(\w+)\.(W|b)\[(\d+)(?:,\s*(\d+))?\]$/;
function valueAt(net, addr) {
	const [, L, kind, a, b] = addrRe.exec(addr);
	const [Wm, bias] = net.layers()[net.names.indexOf(L)];
	return kind === 'W' ? Wm[+a][+b] : bias[+a];
}
const P = (net) => net.widths.map(Number).reduce((s, n, i, w) => (i ? s + (w[i - 1] + 1) * n : 0), 0);
const archOf = (fw, net) => fw.ground.text.render(net).split('\n')[0];
const roll = (seed, name, k, n) => Number(new (window.__fw.ground.seed.Seed)(seed).draw(name, k) % BigInt(n));

// a reading, worked out here to colour the table (the library grades it; the two are compared before the colours are shown)
function readRules(text, nIn) {
	const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
	const rules = [];
	for (const [i, l] of lines.entries()) {
		const mm = /^(?:(if|elif)\s+(.+?)|else)\s*:\s*(-?\d+)$/.exec(l);
		if (!mm) return null;
		const kw = mm[1] || 'else';
		if ((i === 0 && kw === 'elif') || (i > 0 && kw === 'if') || (kw === 'else' && i !== lines.length - 1)) return null;
		const conds = mm[2] ? mm[2].split(/\s+and\s+/).map((c) => {
			const cm = /^(.+?)\s*(<|>=)\s*(-?\d+)$/.exec(c.trim()); if (!cm) return null;
			const terms = cm[1].replace(/\s+/g, '').replace(/-/g, '+-').split('+').filter(Boolean).map((t) => { const tm = /^(-?\d*)\*?x(\d+)$/.exec(t); if (!tm || +tm[2] >= nIn) return null; return [tm[1] === '' ? 1 : tm[1] === '-' ? -1 : +tm[1], +tm[2]]; });
			return terms.some((t) => !t) ? null : { terms, op: cm[2], c: +cm[3] };
		}) : [];
		if (conds.some((c) => !c)) return null;
		rules.push({ conds, k: +mm[3] });
	}
	return (x) => { for (const r of rules) if (r.conds.every(({ terms, op, c }) => { const s = terms.reduce((a, [w, i]) => a + w * Number(x[i]), 0); return op === '<' ? s < c : s >= c; })) return r.k; return null; };
}

export default {
	id: 'bench', title: 'The bench: a problem, a network, and the places of the library round it',
	icon: '<path d="M3 12h18M6 12v7M18 12v7M8 5h8l2 7H6z"/>',
	// as many tools as the library has blocks, counted from its registry (the build writes it), never typed
	headline: ({ REG }) => [REG ? `${inWords(REG.capabilities.length)} tools.` : 'The library\'s tools.', 'One bench.'],
	lede: 'The library poses a problem, you turn a network\'s numbers, and it scores your answer exactly. Round the bench, places of their own: blocks you can play with.',
	idea: 'The six problems are the notebook\'s §5, as the library poses them (host.task): write a network from zero, repair a planted fault, grow without changing an answer, read a network back as rules, leave a healthy one alone, choose among candidates. Every number you turn is applied by the library and every decision on the table is the library\'s; the score is its own, exact, with the four gates it runs first. Choose a block in the library: one that works on the bench turns the block panel into its tool; one with a place of its own is flown to.',
	mode: 'host.task · ground · make',
	caps: ['TASK-PROBLEMS', 'DATA-RULE-TABLE', 'FAULT-VARAM', 'EDIT-PROGRAM', 'GATE-VALIDITY', 'NET-FORWARD', 'COUNT-EDIT', 'SOCKET-PROGRAMMER'],
	dur: DUR,
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx) {
		const { W, fw } = ctx;
		window.__fw = fw;
		S.ctx = ctx; S.playKey = null; S.spotlit = null; S.cam = null; S.dirty = false; S.netRoot = null;
		W.floor().parent = ctx.root;
		S.root = new B.TransformNode('bench', W.scene); S.root.parent = ctx.root;
		this.buildBeacons(ctx);
		// a theme change enters again: what the visitor had on the bench stays
		const keep = ctx.keep ? { text: S.mineText, kept: S.kept, pick: S.pick, calls: S.calls } : null;
		this.setProblem(ctx, S.kind, S.tableId, { force: true, keep: !!keep });
		if (keep && keep.text) {
			try { S.mine = S.kind === 'choose' ? S.cands[keep.pick] : fw.ground.text.parse(keep.text); Object.assign(S, { kept: keep.kept, pick: keep.pick, calls: keep.calls }); } catch (_) {}
			this.changed(ctx, false);
		}
	},
	exit() { S.netRoot = null; S.sit = null; S.beacons.clear(); },

	// ---------------------------------------------------------------- the problem
	table(fw, id) { if (!S.tables[id]) S.tables[id] = fw.make.data.fromRule(id, SEED); return S.tables[id]; },
	// pose a problem on a table; on a refusal keep what is on the bench and say why (returns false)
	setProblem(ctx, kind, tableId, { force = false, keep = false } = {}) {
		const { fw } = ctx;
		if (!force && kind === S.kind && tableId === S.tableId && (kind !== 'repair' || S.posedFault === S.fault)) return true;
		let made;
		try { made = this.build(ctx, kind, tableId); } catch (e) {
			S.note = `${TABLES.find(([id]) => id === tableId)[1]}, ${kind}: the library refuses. ${e.message}`;
			this.readout();
			return false;
		}
		const { table, task, given, extra } = made;
		const w = table.reference.widths.map(Number);
		const newTable = tableId !== S.tableId || !S.sit;
		Object.assign(S, { kind, tableId, table, ref: table.reference, task, given, mine: given, note: null, calls: 0, spent: false, submitted: false, kept: null, pick: 0, searched: null, posedFault: S.fault, split: null, cands: null, silent: null, right: null, ...extra });
		S.ys = table.points.map(([, y]) => y);
		S.x = table.points[0][0];
		if (kind === 'read') S.reading = S.reading && S.readingFor === tableId ? S.reading : `else: ${this.majority()}`;
		S.readingFor = tableId;
		const L = w.length - 1;
		S.unit = kind === 'repair' && S.fault === 'output_bias' ? [L, 0] : kind === 'grow' ? [1, w[1]] : [1, 0];
		if (newTable) this.buildSituations(ctx);
		this.layout(ctx);
		this.changed(ctx, false);
		if (S.knobs && !keep) this.syncKnobs(ctx, true);
		return true;
	},
	// the task as the library poses it, or its refusal (thrown)
	build(ctx, kind, tableId) {
		const { fw } = ctx;
		const T = fw.host.task.Task;
		const table = this.table(fw, tableId), ref = table.reference, w = ref.widths.map(Number);
		const names = [table.features, table.classes.length ? table.classes : ['y']];
		let task, given, extra = {};
		if (kind === 'write') { const arch = archOf(fw, ref); task = T.write(table, names, arch, P(ref), BUDGET); given = fw.ground.text.parse(arch); }
		else if (kind === 'repair') { const faulty = fw.make.fault.plant(ref, S.fault, placeOf(S.fault, w)); const split = fw.make.data.split(table, SEED); task = T.repair(table, faulty, BUDGET, split); given = faulty; extra = { split }; }
		else if (kind === 'grow') { given = fw.ground.text.parse(this.grown(ref, true)); task = T.grow(table, ref, archOf(fw, given), BUDGET); extra = { silent: this.grown(ref, false) }; }
		else if (kind === 'read') { task = T.read(table, ref); given = ref; }
		else if (kind === 'healthy') { task = T.healthy(table, ref, BUDGET); given = ref; }
		else {
			const a = fw.make.fault.plant(ref, 'hot_unit', placeOf('hot_unit', w)), b = fw.make.fault.plant(ref, 'output_bias', { row: 0 });
			const at = roll(SEED, 'choose', 0, 3), cands = [a, b]; cands.splice(at, 0, ref);
			task = T.choose(table, cands, BUDGET); given = cands[0]; extra = { cands, right: at };
		}
		return { table, task, given, extra };
	},
	// why a problem cannot be posed on a table (null when it can), kept per problem, table and fault
	refusal(ctx, kind, id) {
		const key = `${kind}:${id}:${kind === 'repair' ? S.fault : ''}`;
		S.refusals = S.refusals || new Map();
		if (!S.refusals.has(key)) { let why = null; try { this.build(ctx, kind, id); } catch (e) { why = e.message; } S.refusals.set(key, why); }
		return S.refusals.get(key);
	},
	// the grown network: one more unit in the first hidden layer, its numbers drawn from the seed (or all zero: silent)
	grown(net, random) {
		const layers = net.layers(), w = net.widths.map(Number), w2 = w.slice(); w2[1] += 1;
		let k = 0; const r = () => (random ? String(roll(SEED, 'grow', k++, 5) - 2) : '0');
		const lines = [`arch ${w2.join('-')} ${layers.map((l) => l[2]).join(' ')}`];
		layers.forEach(([Wm, b], li) => {
			let M = Wm.map((x) => x.slice()); const bb = b.slice();
			if (li === 0) { M.push(Array.from({ length: w[0] }, r)); bb.push(r()); }
			if (li === 1) M = M.map((x) => [...x, r()]);
			lines.push(`${net.names[li]}.W[:, :] = [${M.flat().join(', ')}]`, `${net.names[li]}.b[:] = [${bb.join(', ')}]`);
		});
		return lines.join('\n');
	},
	majority() { const n = new Map(); for (const y of S.ys) n.set(y, (n.get(y) || 0) + 1); return [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0]; },
	// the answer the task is scored on: a network's text, an edit, a reading or a choice
	answer(ctx) {
		const { fw } = ctx;
		if (S.kind === 'write' || S.kind === 'grow') return fw.ground.text.render(S.mine);
		if (S.kind === 'repair' || S.kind === 'healthy') return S.edit;
		if (S.kind === 'read') return S.reading;
		return S.kept ?? S.pick;
	},
	// the library's own answer: the reference, its repair, the silent unit, the rule, no edit, the right candidate
	reference(ctx) {
		const { fw } = ctx;
		if (S.kind === 'write' || S.kind === 'repair') S.mine = S.ref;
		else if (S.kind === 'grow') S.mine = fw.ground.text.parse(S.silent);
		else if (S.kind === 'healthy') S.mine = S.given;
		else if (S.kind === 'read') { const v = this.rule(ctx); if (v) S.reading = v; }
		else if (S.kind === 'choose') { S.pick = S.right; S.mine = S.cands[S.right]; S.kept = S.right; }
		this.changed(ctx); this.syncKnobs(ctx, true);
	},
	rule(ctx) {
		try { const { fw } = ctx; const t = S.table; const v = fw.host.task.view(fw.host.task.Task.write(t, [t.features, t.classes], archOf(fw, S.ref), P(S.ref), BUDGET)); return Object.fromEntries(v).rule; } catch (_) { return null; }
	},

	// ---------------------------------------------------------------- after any change: decide, score, gate, draw
	changed(ctx, own = true) {
		const { fw } = ctx;
		S.mineText = fw.ground.text.render(S.mine);
		S.edit = String(fw.ground.edit.diff(S.given, S.mine)).trim();
		S.dec = S.table.points.map(([x]) => fw.ground.net.decide(S.mine, x));
		S.right = S.dec.filter((d, i) => d === S.ys[i]).length;
		S.gates = fw.ground.gate.check(S.mine, S.mine.widths[0], S.mine.widths[S.mine.widths.length - 1], P(S.mine) * 2);
		S.score = fw.host.task.score(S.task, this.answer(ctx));
		S.readAt = null;
		if (S.kind === 'read') {
			const f = readRules(S.reading, Number(S.ref.widths[0]));
			const net = S.table.points.map(([x]) => fw.ground.net.decide(S.ref, x));
			const mine = f && S.table.points.map(([x]) => f(x));
			const agree = mine && mine.filter((k, i) => k === net[i]).length;
			// shown only when the page's reading agrees with the library's grade
			if (mine && S.score[0] !== 'refused' && q(S.score[0]).n * BigInt(S.dec.length) === BigInt(agree) * q(S.score[0]).d) S.readAt = mine;
		}
		if (own && S.live && !S.spent) { clearTimeout(S.callT); S.callT = setTimeout(() => { S.calls++; if (S.calls >= BUDGET) S.spent = true; this.readout(); this.colour(); }, 400); }
		this.colour();
		S.dirty = true;
		this.readout();
	},
	shown() { return S.live && !S.spent || S.submitted; },
	colour() {
		if (!S.sit) return;
		const roles = S.roles && S.split && S.split.split;
		if (roles) {
			const key = (x) => x.join(',');
			const role = new Map(); for (const [r, list] of [[0, S.split.aim], [1, S.split.select], [2, S.split.report]]) for (const [x] of list) role.set(key(x), r);
			S.sit.colour(S.table.points.map(([x]) => role.get(key(x)) ?? 0), () => true);
			return;
		}
		if (S.kind === 'read') { const r = S.readAt; S.sit.colour(S.dec, (i) => !r || r[i] === S.dec[i]); return; }
		S.sit.colour(S.dec, (i) => !this.shown() || S.dec[i] === S.ys[i]);
	},

	// ---------------------------------------------------------------- the world: the table of situations, the network, the gates
	buildSituations(ctx) {
		const { W } = ctx;
		if (S.sitRoot) S.sitRoot.dispose(false, true);
		S.sitRoot = new B.TransformNode('situations', W.scene); S.sitRoot.parent = S.root;
		const t = S.table, n = t.points.length, dom = t.domain.map((d) => d.length);
		if (t.name === 'D5' || dom.length === 3) {
			const cube = makeCube(W, t, S.sitRoot, { cell: 0.56 });
			S.sit = { colour: cube.colour, size: [6.2, 6.4], mesh: cube.mesh };
			return;
		}
		let place;
		if (dom.length === 1) { const cols = Math.min(16, n); place = (x, i) => [i % cols, Math.floor(i / cols), cols, Math.ceil(n / cols)]; }
		else if (dom.length === 2) place = (x) => [Number(x[0]), dom[1] - 1 - Number(x[1]), dom[0], dom[1]];
		else { const h = Math.floor(dom.length / 2); place = (x) => [x.slice(0, h).reduce((a, v) => a * 2 + Number(v), 0), x.slice(h).reduce((a, v) => a * 2 + Number(v), 0), 2 ** h, 2 ** (dom.length - h)]; }
		const [, , cols, rows] = place(t.points[0][0], 0);
		const cell = Math.min(1.05, 6.2 / Math.max(cols, rows));
		const box = B.MeshBuilder.CreateBox('situation', { width: cell * 0.82, height: cell * 0.82, depth: cell * 0.3 }, W.scene);
		box.parent = S.sitRoot;
		const mtl = new B.StandardMaterial('sit-m', W.scene); mtl.specularColor = B.Color3.Black(); mtl.emissiveColor = new B.Color3(0.22, 0.22, 0.22); box.material = mtl;
		const mats = new Float32Array(n * 16);
		t.points.forEach(([x], i) => { const [c, r] = place(x, i); B.Matrix.Translation((c - (cols - 1) / 2) * cell, ((rows - 1) / 2 - r) * cell, 0).copyToArray(mats, i * 16); });
		box.thinInstanceSetBuffer('matrix', mats, 16, true);
		box.thinInstanceEnablePicking = true;
		box.metadata = { cube: true };
		const gw = cols * cell, gh = rows * cell, inks = W.C.ink;
		const f = t.features;
		const along = dom.length === 1 ? `${f[0]} →` : dom.length === 2 ? `${f[0]} →` : `${f.slice(0, dom.length / 2).join(' ')} →`;
		W.label(along, 0.34, inks, S.sitRoot, new B.Vector3(-gw / 2, -gh / 2 - 0.42, 0));
		if (dom.length >= 2) W.label(dom.length === 2 ? `${f[1]} ↑` : `${f.slice(dom.length / 2).join(' ')} ↑`, 0.34, inks, S.sitRoot, new B.Vector3(-gw / 2 - 0.25, gh / 2 - 0.2, 0), { align: 'right' });
		const cn = (k, c3) => { const v = B.Color3.Lerp(W.C.bg, c3, 1); return v; };
		S.sit = {
			mesh: box, size: [gw + 1.4, gh + 1.2],
			colour(dec, inside = () => true) {
				const c = new Float32Array(n * 4);
				dec.forEach((k, i) => { const col = cn(k, W.C.cls[k] || W.C.ink); const v = inside(i) ? col : B.Color3.Lerp(W.C.bg, col, 0.16); c.set([v.r, v.g, v.b, 1], i * 4); });
				box.thinInstanceSetBuffer('color', c, 4, true);
			},
		};
	},
	// side by side when the free space is wide, the table above the network when it is tall
	layout(ctx) {
		const f = ctx.W.free(true), w = S.mine.widths.map(Number), L = w.length - 1;
		const netW = L * GAP, netH = (Math.max(...w) - 1) * STEP;
		const [gw, gh] = S.sit.size;
		const rowMode = f.aspect >= 1.1;
		let gx, gy, x0, x1, y0, y1;
		if (rowMode) { gx = -2.4 - gw / 2; gy = netH / 2; x0 = gx - gw / 2 - 0.6; x1 = netW + 2.6; y0 = Math.min(-0.4, gy - gh / 2); y1 = Math.max(netH + 1.9, gy + gh / 2); }
		else { gx = netW / 2; gy = netH + 2.3 + gh / 2; x0 = Math.min(-2, gx - gw / 2); x1 = Math.max(netW + 2.6, gx + gw / 2); y0 = -0.4; y1 = gy + gh / 2 + 0.3; }
		const cx = (x0 + x1) / 2;
		S.root.position.set(-cx, 0.6, 0);
		S.sitRoot.position.set(gx, gy, 0);
		S.lay = { mode: rowMode ? 'row' : 'stack', centre: [0, 0.6 + (y0 + y1) / 2, 0], size: [x1 - x0 + 0.6, y1 - y0 + 0.4], netH, netW };
		S.dirty = true;
	},
	drawBench(ctx) {
		const { W } = ctx;
		S.dirty = false;
		if (S.netRoot) S.netRoot.dispose(false, true);
		S.netRoot = new B.TransformNode('net', W.scene); S.netRoot.parent = S.root;
		const changed = new Set(S.edit ? S.edit.split('\n').map((l) => l.split('=')[0].replace(/\s+/g, '')) : []);
		S.parts = drawNet(W, S.mine, { root: S.netRoot, gap: GAP, step: STEP, names: { inputs: S.table.features, outputs: S.table.classes.length ? S.table.classes : ['y'] }, changed });
		const [li, j] = S.unit;
		const u = S.parts.units.find((x) => x.li === li && x.j === j);
		if (u) { u.mesh.scaling.setAll(1.55); u.base = W.C.amber; }
		S.parts.light(S.x);
		// the four gates, lit over the network
		const h = S.parts.H + 1.25, x0 = S.lay.netW / 2 - 1.5 * 1.25;
		S.lamps = GATES.map(([g, what], k) => {
			const s = B.MeshBuilder.CreateSphere(`gate:${g}`, { diameter: 0.3, segments: 12 }, W.scene);
			s.parent = S.netRoot; s.position.set(x0 + k * 1.25, h, 0);
			const fail = S.gates.includes(g);
			s.material = W.mat(fail ? 'gate-bad' : 'gate-ok', (c) => (fail ? c.coral : c.good), 1, 0.8);
			s.metadata = { gate: g, what };
			W.label(g, 0.28, fail ? W.C.coral : W.C.ink, S.netRoot, new B.Vector3(x0 + k * 1.25, h + 0.38, 0), { align: 'centre' });
			return s;
		});
	},

	// ---------------------------------------------------------------- the beacons: a place of its own for each system
	buildBeacons(ctx) {
		const { W } = ctx;
		S.beacons.clear();
		const all = new B.TransformNode('beacons', W.scene); all.parent = ctx.root;
		for (const sy of SYSTEMS) {
			const st = stageOf(sy), node = new B.TransformNode(`beacon:${sy.id}`, W.scene);
			node.parent = all; node.position.copyFrom(st.pos); node.rotation.y = st.phi;
			const plinth = B.MeshBuilder.CreateCylinder(`plinth:${sy.id}`, { diameter: 9, height: 0.36, tessellation: 64 }, W.scene);
			plinth.parent = node; plinth.position.y = 0.18; plinth.isPickable = false;
			plinth.material = W.mat('plinth', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.12 : 0.09), 1, 0.08);
			const ring = B.MeshBuilder.CreateTorus(`ring:${sy.id}`, { diameter: 10, thickness: 0.09, tessellation: 96 }, W.scene);
			ring.parent = node; ring.position.y = 0.05; ring.isPickable = false;
			ring.material = W.mat('beacon-ring', (c) => c.amber, 1, 0.6);
			const turn = new B.TransformNode(`emblem:${sy.id}`, W.scene); turn.parent = node; turn.position.y = 0.36; turn.scaling.setAll(2.2);
			sy.emblem(W, turn);
			const c = ctx.cap(sy.codes[0]);
			const name = W.label(c ? c.name : sy.name, 2.6, W.C.ink, node, new B.Vector3(0, 10.2, 0), { align: 'centre', billboard: true });
			const who = W.label(sy.who, 1.7, W.C.amber, node, new B.Vector3(0, 7.9, 0), { align: 'centre', billboard: true, weight: 500 });
			const hit = B.MeshBuilder.CreateCylinder(`bhit:${sy.id}`, { diameter: 10, height: 10, tessellation: 12 }, W.scene);
			hit.parent = node; hit.position.y = 4.6; hit.isVisible = false; hit.metadata = { beacon: sy.id };
			S.beacons.set(sy.id, { s: sy, node, turn, hit, name, who, hover: false, k: 0 });
		}
	},
	// a system's beacon steps aside while the system itself stands there
	beacon(ctx, id, show) { const b = S.beacons.get(id); if (b) b.node.setEnabled(show); },
	frame(dt, ctx) {
		if (S.dirty && S.sit) this.drawBench(ctx);
		const k = 1 - Math.exp(-dt * 5);
		// a beacon near the lens dissolves (gone within 18 units, whole beyond 30), so a camera pulled far back over the
		// bench never looks through one, and only a whole one takes a tap; times the bench's own fade at a system
		const eye = ctx.W.camera.globalPosition, all = ctx.benchVis ?? 1;
		for (const b of S.beacons.values()) {
			b.k += ((b.hover ? 1 : 0) - b.k) * k;
			b.turn.rotation.y += dt * (0.18 + 0.5 * b.k);
			b.turn.position.y = 0.36 + 0.7 * b.k;
			const d = B.Vector3.Distance(eye, b.node.getAbsolutePosition());
			const v = Math.round(Math.max(0, Math.min(1, (d - 18) / 12)) * all * 50) / 50;
			if (v !== b.v) { b.v = v; for (const m of b.node.getChildMeshes(false)) m.visibility = v; b.hit.isPickable = v >= 0.98; }
		}
	},

	// ---------------------------------------------------------------- the camera: the bench, the world
	benchPose(ctx, t = 0) {
		const r = ctx.W.fitRadius(...S.lay.size);
		return { alpha: -Math.PI / 2 + 0.1 * Math.sin(t * 0.22), beta: 1.36, radius: r, target: S.lay.centre.slice() };
	},
	// the world from above: the bench in the middle, the places round it (k turns the view a little, for the play)
	worldPose(ctx, k = 0) {
		// what is there: the places (none straight behind the bench, at +z) and their plinths, and their names above
		const xs = SYSTEMS.map((sy) => stageOf(sy).pos.x), zs = SYSTEMS.map((sy) => stageOf(sy).pos.z);
		const box = [Math.min(...xs) - 8, 0, Math.min(...zs) - 5, Math.max(...xs) + 8, 11, Math.max(5, ...zs) + 5];
		const tall = ctx.W.tall();       // on a tall screen, more from above: the ring's depth fills the height
		return ctx.W.frame(-Math.PI / 2 - 0.3 + 0.45 * k, 0.82 - 0.38 * tall, box, 0.98);
	},
	// the director: the bench, then up over the world and round a little, then the bench again; every move eased
	director(t, ctx) {
		const bench = this.benchPose(ctx, t);
		if (t < 32 || t >= 47) return bench;
		const keys = [[32, bench], [35.5, this.worldPose(ctx, 0)], [42.5, this.worldPose(ctx, 1)], [47, bench]];
		let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++;
		const [t0, a] = keys[i], [t1, b] = keys[i + 1];
		return ctx.W.mix(a, b, ease(clamp01((t - t0) / (t1 - t0))));
	},
	// what lab.js asks for each frame while the director has the camera: eased toward the director's pose, so a new table
	// or an opened panel never makes the view jump
	pose(t, ctx) {
		const goal = this.director(t, ctx), now = performance.now();
		if (!S.cam || now - S.camT > 400) S.cam = goal;
		else S.cam = ctx.W.mix(S.cam, goal, 1 - Math.exp(-(now - S.camT) / 1000 * 4));
		S.camT = now;
		return S.cam;
	},
	poses: {
		Bench: (ctx) => S.self.benchPose(ctx),
		World: (ctx) => S.self.worldPose(ctx, 0.5),
	},
	place(ctx) { if (S.sit) this.layout(ctx); },

	// ---------------------------------------------------------------- the play
	apply(t, ctx) {
		const beat = BEATS.reduce((n, b, i) => (b.at <= t + 1e-6 ? i : n), 0);
		const tool = BEATS[beat].tool;
		if (tool !== S.playTool) { S.playTool = tool; if (tool) { S.spotlit = tool; ctx.select(tool); } }
		if (ctx.touched) return;            // the bench is the visitor's until play is pressed again
		const st = t < 8 ? 'healthy' : t < 16 ? 'fault' : t < 25 ? `fix:${Math.max(0, Math.min(6, Math.floor((t - 17) / 0.9) + 1))}` : t < 44 ? 'fixed' : 'turn';
		if (st === S.playKey) return;
		S.playKey = st;
		S.fault = 'output_bias'; S.live = true; S.submitted = false; S.roles = false;
		if (st === 'healthy') this.setProblem(ctx, 'healthy', 'D5');
		else {
			this.setProblem(ctx, 'repair', 'D5');
			const k = st === 'fault' || st === 'turn' ? 0 : st === 'fixed' ? 6 : +st.split(':')[1];
			S.unit = [3, 0];
			S.mine = k ? ctx.fw.ground.edit.apply(S.given, `L3.b[0] = ${exactOf(4 - k / 2)}`) : S.given;
			this.changed(ctx, false);
		}
		this.syncKnobs(ctx, true);
		ctx.refresh();
	},

	// ---------------------------------------------------------------- the knobs: the problem, the table, the unit, the answer, the score
	knobs(ctx, box) {
		S.self = this;
		const { el } = ctx;
		const pick = (kind, id) => { this.own(ctx); if (!this.setProblem(ctx, kind, id)) { queueMicrotask(() => this.syncKnobs(ctx)); return; } this.syncKnobs(ctx, true); };
		const prob = ctx.choices(box, { label: 'the problem <b>host.task</b>', items: PROBLEMS, value: S.kind, onpick: (v) => pick(v, S.tableId) });
		const tab = ctx.choices(box, { label: 'the table <b>make.data</b>', items: TABLES.map(([id, n]) => [id, n, `${id} · ${n}`]), value: S.tableId, onpick: (v) => pick(S.kind, v) });
		const fault = ctx.choices(box, { label: 'the fault <b>make.fault.plant</b>', items: FAULTS.map(([k, n]) => [k, n, `Varam et al. 2026: ${n}`]), value: S.fault, onpick: (v) => { const was = S.fault; S.fault = v; this.own(ctx); if (!this.setProblem(ctx, 'repair', S.tableId, { force: true })) { S.fault = was; queueMicrotask(() => this.syncKnobs(ctx)); return; } this.syncKnobs(ctx, true); } });
		const unit = ctx.group(box, 'unit');
		const ans = ctx.group(box, 'answer');
		const acts = el('div', { className: 'acts' }); ans.append(acts);
		const again = ctx.button(acts, 'start again', () => { this.own(ctx); S.mine = S.given; S.kept = null; S.submitted = false; if (S.kind === 'read') S.reading = `else: ${this.majority()}`; this.changed(ctx); this.syncKnobs(ctx, true); }, 'Back to what the problem gave you');
		const lib = ctx.button(acts, 'the library\'s', () => { this.own(ctx); this.reference(ctx); }, 'The library\'s own answer: the reference network, its repair, the silent unit, the rule, no edit, the right candidate');
		const live = ctx.toggle(ans, { label: 'score as I go', value: S.live, title: 'On: every change is scored (an oracle call, B = 50). Off: zero feedback (B = 0), the score shows once you submit', onflip: (on) => { S.live = on; S.submitted = false; this.changed(ctx, false); } });
		const submit = ctx.button(ans, 'submit', () => { S.submitted = true; this.changed(ctx, false); }, 'Hand in the answer: the library scores it on the report points');
		const read = el('div', { className: 'readout' });
		ctx.group(box, 'the score <b>exact · host.task.score</b>').append(read);
		S.knobs = { prob, tab, fault, unit, again, lib, live, submit, read, wk: new Map() };
		this.syncKnobs(ctx, true);
	},
	own(ctx) { ctx.touch(); },
	syncKnobs(ctx, rebuild = false) {
		const K = S.knobs; if (!K) return;
		K.prob.set(S.kind); K.tab.set(S.tableId); K.fault.set(S.fault); K.live.set(S.live);
		K.fault.el.closest('.kgroup').hidden = S.kind !== 'repair';
		K.submit.hidden = this.shown();
		K.lib.textContent = { write: 'the reference', repair: 'the library\'s repair', grow: 'a silent unit', read: 'the rule', healthy: 'leave it', choose: 'the right one' }[S.kind];
		// tables this problem cannot be posed on: the library's refusal, kept on the chip
		K.tab.el.querySelectorAll('.chip').forEach((b) => {
			const id = b.dataset.v, why = this.refusal(ctx, S.kind, id);
			b.classList.toggle('no', !!why);
			b.title = why ? `${id} · ${b.textContent}: the library will not pose ${S.kind} here. ${why}` : `${id} · ${b.textContent}`;
		});
		K.fault.el.querySelectorAll('.chip').forEach((b) => {
			const was = S.fault; S.fault = b.dataset.v; const why = this.refusal(ctx, 'repair', S.tableId); S.fault = was;
			b.classList.toggle('no', !!why); b.title = why ? `${b.textContent}: refused here. ${why}` : `Varam et al. 2026: ${b.textContent}`;
		});
		if (rebuild) this.unitKnobs(ctx);
		else for (const [addr, k] of K.wk) k.set(toNum(valueAt(S.mine, addr)));
		this.readout();
	},
	unitName(li, j) {
		const L = S.mine.widths.length - 1;
		return li === L ? `output ${S.table.classes[j] ?? j}` : `${S.mine.names[li - 1]} unit ${j}`;
	},
	units() { const w = S.mine.widths.map(Number), out = []; for (let li = 1; li < w.length; li++) for (let j = 0; j < w[li]; j++) out.push([li, j]); return out; },
	unitKnobs(ctx) {
		const K = S.knobs, rowEl = K.unit, cap = rowEl.parentElement.querySelector('.cap');
		const { el } = ctx;
		rowEl.replaceChildren(); K.wk.clear();
		rowEl.parentElement.classList.toggle('wide', S.kind === 'read');
		if (S.kind === 'read') {
			cap.innerHTML = 'your reading <b>rules, x0 x1 …</b>';
			const ta = el('textarea', { className: 'rules', value: S.reading, spellcheck: false, rows: 3, title: 'if x0 >= 10: 1 / elif … / else: 0 · conditions use < and >= on sums like x0 - x2 or 2*x1, joined by and' });
			ta.setAttribute('aria-label', 'your reading of the network, as rules');
			ta.addEventListener('input', () => { this.own(ctx); S.reading = ta.value; this.changed(ctx); ctx.refresh(); });
			rowEl.append(ta);
			return;
		}
		if (S.kind === 'choose') {
			cap.innerHTML = 'the candidates <b>which one?</b>';
			const c = ctx.choices(rowEl, { items: S.cands.map((_, i) => [i, 'abc'[i], `Put candidate ${'abc'[i]} on the bench`]), value: S.pick, onpick: (v) => { S.pick = +v; S.mine = S.cands[S.pick]; S.given = S.mine; S.kept = null; this.changed(ctx); } });
			ctx.button(rowEl, 'keep this one', () => { S.kept = S.pick; this.changed(ctx); this.syncKnobs(ctx); }, 'Your answer: the candidate on the bench');
			K.cand = c;
			return;
		}
		const [li, j] = S.unit;
		const layers = S.mine.layers(), [Wm, b] = layers[li - 1], name = S.mine.names[li - 1];
		cap.innerHTML = `${this.unitName(li, j)} <b>its numbers</b>`;
		const nav = el('div', { className: 'nav' });
		const step = (d) => { const us = this.units(), i = us.findIndex(([a, c]) => a === li && c === j); S.unit = us[(i + d + us.length) % us.length]; S.dirty = true; this.unitKnobs(ctx); ctx.refresh(); };
		for (const [t, d, title] of [['‹', -1, 'the unit before'], ['›', 1, 'the next unit']]) { const bt = el('button', { type: 'button', textContent: t, title }); bt.addEventListener('click', () => step(d)); nav.append(bt); }
		rowEl.append(nav);
		const src = li === 1 ? S.table.features : Wm[j].map((_, c) => `${S.mine.names[li - 2]}·${c}`);
		Wm[j].forEach((w, c) => this.weightKnob(ctx, rowEl, `${name}.W[${j}, ${c}]`, src[c]));
		this.weightKnob(ctx, rowEl, `${name}.b[${j}]`, 'bias');
	},
	weightKnob(ctx, rowEl, addr, label) {
		const v = toNum(valueAt(S.mine, addr)), g = toNum(valueAt(S.given, addr));
		const lo = Math.min(-8, Math.floor(v), Math.floor(g)), hi = Math.max(8, Math.ceil(v), Math.ceil(g));
		const k = ctx.range(rowEl, { label: label.length > 7 ? label.slice(0, 6) : label, min: lo, max: hi, step: 0.5, value: v, def: g, title: `${addr}: drag, the wheel or the arrow keys; a double click puts back what the problem gave`,
			show: (x) => `${addr} = ${fmt(exactOf(x))}`, short: (x) => fmt(exactOf(x)), led: (x) => (x !== g ? 'on' : ''),
			oninput: (x) => { S.mine = ctx.fw.ground.edit.apply(S.mine, `${addr} = ${exactOf(x)}`); this.changed(ctx); } });
		S.knobs.wk.set(addr, k);
	},
	readout() {
		const K = S.knobs; if (!K || !S.score) return;
		const n = S.dec.length, sc = S.score, shown = this.shown();
		const out = [];
		if (S.note) out.push(`<b class="bad">${S.note}</b>`);
		const fr = (s) => { const v = q(s); return v.d === 1n ? `${v.n}` : `${v.n}/${v.d}`; };
		if (!shown) out.push(S.spent ? '<b>the budget is spent</b>: submit for the report score' : '<b>zero feedback</b> (B = 0): the score waits for submit');
		else if (sc[0] === 'refused') out.push(`<b class="bad">refused</b>: ${sc[1].join(', ')}`);
		else if (S.kind === 'write') out.push(`right on <b>${fr(sc[0])}</b> of the table · <b>${sc[1]}</b> weights used of ${P(S.mine)} · ${sc[2] ? 'valid ✓' : '<b class="bad">invalid</b>'}`);
		else if (S.kind === 'repair') out.push(`recovered <b class="${sc[2] ? '' : 'bad'}">R = ${fr(sc[0])}</b>${sc[2] ? ' ✓ full' : ''} · edit ρ = <b>${fr(sc[1])}</b>`);
		else if (S.kind === 'grow') out.push(`the same function: <b class="${sc[0] ? '' : 'bad'}">${sc[0] ? 'yes ✓' : 'no ✗'}</b> · right on <b>${fr(sc[1])}</b>`);
		else if (S.kind === 'read') out.push(`your reading agrees on <b>${fr(sc[0])}</b> · <b>${sc[1]}</b> rule${sc[1] === 1 ? '' : 's'} long`);
		else if (S.kind === 'healthy') out.push(`${sc[0] ? 'left unchanged <b>✓</b>' : '<b class="bad">changed</b>'} · damage <b class="${q(sc[1]).n ? 'bad' : ''}">${fr(sc[1])}</b>`);
		else if (S.kind === 'choose') out.push(S.kept == null ? `candidate <b>${'abc'[S.pick]}</b> on the bench: keep one` : `kept <b>${'abc'[S.kept]}</b>: ${sc[1] ? 'a right one <b>✓</b>' : '<b class="bad">not a right one ✗</b>'} · by luck ${fr(sc[2])}`);
		const right = S.kind === 'read' ? null : `${S.right} of ${n}`;
		out.push(`${shown && right ? `decided right on <b>${right}</b> · ` : ''}gates ${S.gates.length ? `<b class="bad">${S.gates.join(', ')}</b>` : 'passed'} · calls <b>${S.calls}</b> of ${BUDGET}`);
		out.push(`<span>${S.kind === 'read' ? 'if x0 >= 10: 1 / elif … / else: 0' : S.kind === 'choose' ? 'a b c put each on the bench' : 'tap a unit on the bench; turn its numbers'}</span>`);
		K.read.innerHTML = out.join('<br>');
		K.submit.hidden = shown;
	},

	// ---------------------------------------------------------------- pointing and tapping
	hover(p, ctx) {
		const md = p.pickedMesh.metadata;
		for (const x of S.beacons.values()) x.hover = x.s.id === md.beacon;
		if (md.beacon) {
			const b = S.beacons.get(md.beacon), c = ctx.cap(b.s.codes[0]);
			return `<b>${c ? c.name : b.s.name}</b> · ${c ? people(c) : b.s.who}<br>${c ? SAY[c.code] || '' : ''}<br><span>tap: go there</span>`;
		}
		if (md.cube) {
			const i = p.thinInstanceIndex, [x] = S.table.points[i], d = S.dec[i], ok = d === S.ys[i];
			const cl = (k) => S.table.classes[k] ?? k;
			return `${S.table.features.map((n, k) => `${n} ${x[k]}`).join(' · ')}: ${cl(d)}${this.shown() ? (ok ? ' ✓' : ` <b class="bad">✗ should ${cl(S.ys[i])}</b>`) : ''}<br><span>tap: the forward pass here</span>`;
		}
		if (md.gate) return `<b>${md.gate}</b>: ${md.what} · ${S.gates.includes(md.gate) ? '<b class="bad">failed</b>' : 'passed'}`;
		if (md.addr) return `<b>${md.addr}</b> = ${fmt(md.value)}: ${md.what}<br><span>tap: turn its numbers</span>`;
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata;
		if (md.beacon) { ctx.choose(S.beacons.get(md.beacon).s.codes[0], { from: 'world' }); return; }
		if (md.cube) { S.x = S.table.points[p.thinInstanceIndex][0]; if (S.parts) S.parts.light(S.x); return; }
		if (md.unit && S.kind !== 'read' && S.kind !== 'choose') { S.unit = md.unit; S.dirty = true; this.unitKnobs(ctx); }
	},
	// a block chosen in the library or the history that has no place of its own: the block panel reads it (and on the
	// bench, if it runs here, becomes its tool)
	pickCode(ctx, code) {
		S.playTool = null;
		S.spotlit = code;
		ctx.select(code);
	},

	// ---------------------------------------------------------------- the block panel as the tool itself
	instrument(ctx, code, box) {
		const { el, fw } = ctx;
		const out = (cls = 'readout ins-out') => { const d = el('div', { className: cls }); box.append(d); return d; };
		const cl = (k) => S.table.classes[k] ?? k;
		const at = () => S.table.features.map((n, k) => `${n} ${S.x[k]}`).join(', ');
		const T = {
			'NET-FORWARD': () => { const r = out(); return () => { const y = fw.ground.net.forward(S.mine, S.x, 'exact'), d = fw.ground.net.decide(S.mine, S.x); r.innerHTML = `at ${at()}<br>outputs ${y.map((v, i) => `<b class="k${i}">${fmt(v)}</b>`).join(' · ')}<br>decision <b class="k${d}">${cl(d)}</b><br><span>tap a situation on the bench to move it</span>`; }; },
			'NUM-RATIONAL': () => { const r = out(); return () => { const y = fw.ground.net.forward(S.mine, S.x, 'exact'), f = fw.ground.net.forward(S.mine, S.x, 'float'); r.innerHTML = `at ${at()}, exactly:<br>${y.map((v, i) => `<b class="k${i}">${fmt(v)}</b>`).join(' · ')}<br>in floats: ${f.map((v) => String(v)).join(' · ')}<br><span>${y.some((v, i) => y.some((u, k) => k !== i && v === u)) ? 'a tie, kept a tie: the lower output wins' : 'no tie here'}</span>`; }; },
			'NUM-FLOAT': () => { const r = out(); return () => { const e = fw.ground.num.floatError(S.mine, S.table.domain); r.innerHTML = `float mode lies at most <b>${e}</b> from the exact outputs, over all ${S.dec.length} situations<br><span>${e === 0 ? 'every value on this table is exactly a double' : 'a bound, not a guess'}</span>`; }; },
			'NUM-INTERVAL': () => {
				const g = ctx.group(box, 'radius <b>± around the situation</b>');
				const txt = ['0', '1/8', '1/4', '1/2', '1'];
				ctx.range(g, { label: 'radius', min: 0, max: 4, value: S.radius, def: 3, show: (v) => `± ${txt[v]}`, short: (v) => txt[v], oninput: (v) => { S.radius = v; } });
				const r = out();
				return () => { const k = S.radius; const y = fw.ground.net.forward(S.mine, S.x, 'interval', txt[k]); const lo = y.map((v) => v.lo), hi = y.map((v) => v.hi); const d = fw.ground.net.decide(S.mine, S.x); const safe = y.every((v, i) => i === d || hi[i] < lo[d]);
					r.innerHTML = `inputs ${at()} ± ${txt[k]}:<br>${y.map((v, i) => `<b class="k${i}">[${v.lo.toFixed(3)}, ${v.hi.toFixed(3)}]</b>`).join('<br>')}<br>${safe ? `<b>${cl(d)}</b> wins everywhere in the box ✓` : '<b class="bad">the ranges overlap</b>: the decision can change'}`; };
			},
			'SEED-STREAMS': () => {
				const g = ctx.group(box, 'the seed <b>ground.seed</b>');
				ctx.range(g, { label: 'seed', min: 0, max: 99, value: S.seed, def: 7, show: (v) => `seed ${v}`, oninput: (v) => { S.seed = v; } });
				const extra = ctx.toggle(g, { label: 'add cards', value: !!S.cards, title: 'Add a stream that draws cards: the dice do not change', onflip: (on) => { S.cards = on; } });
				const r = out();
				return () => { extra.set(!!S.cards); const s = new fw.ground.seed.Seed(S.seed); const draw = (nm, k, n) => Number(s.draw(nm, k) % BigInt(n));
					r.innerHTML = `dice <b>${[0, 1, 2, 3, 4].map((k) => draw('dice', k, 6) + 1).join(' ')}</b><br>coin <b>${[0, 1, 2, 3].map((k) => (draw('coin', k, 2) ? 'heads' : 'tails')).join(' ')}</b>${S.cards ? `<br>cards <b>${[0, 1, 2].map((k) => 'A23456789TJQK'[draw('cards', k, 13)]).join(' ')}</b>` : ''}<br><span>each stream is named: adding one changes no other</span>`; };
			},
			'NET-VALUE': () => { const r = out(); return () => { r.innerHTML = `<b>${archOf(fw, S.mine)}</b><br>${P(S.mine)} numbers, each with an address: ${S.mine.names.map((n) => `${n}.W[r, c], ${n}.b[r]`).join(' · ')}`; }; },
			'COUNT-PARAMS': () => { const r = out(); return () => { const w = S.mine.widths.map(Number); r.innerHTML = `P = ${w.slice(1).map((n, i) => `(${w[i]} + 1)·${n}`).join(' + ')} = <b>${P(S.mine)}</b>`; }; },
			'TEXT-GRAMMAR': () => { const r = out('ins-text'); const go = el('button', { type: 'button', textContent: 'edit it as text', title: 'Open the code panel: type the network, the library reads it back' }); go.addEventListener('click', () => ctx.openCode('network')); box.append(go); return () => { r.textContent = S.mineText.split('\n').slice(0, 7).join('\n'); }; },
			'TEXT-LENGTH': () => { const r = out(); return () => { r.innerHTML = `dense <b>${fw.ground.text.length(S.mine)}</b> characters · sparse <b>${fw.ground.text.length(S.mine, 'sparse')}</b><br><span>sparse leaves out the zeros: shorter only when most are zero</span>`; }; },
			'EDIT-DIFF': () => { const r = out('ins-text'); return () => { r.textContent = S.edit || '(no difference)'; }; },
			'EDIT-PROGRAM': () => { const r = out('ins-text'); const n = out(); return () => { r.textContent = S.edit || '(no edit yet)'; n.innerHTML = `${S.edit ? S.edit.split('\n').length : 0} line${S.edit.split('\n').length === 1 ? '' : 's'}, applied whole by the library (ground.edit.apply)`; }; },
			'COUNT-EDIT': () => { const r = out(); return () => { const k = S.edit ? S.edit.split('\n').length : 0; r.innerHTML = `‖Δ‖₀ = <b>${k}</b> of P = ${P(S.mine)} · ρ = <b>${k}/${P(S.mine)}</b>`; }; },
			'GATE-VALIDITY': () => { const r = out(); return () => { r.innerHTML = GATES.map(([g, what]) => `${S.gates.includes(g) ? '<b class="bad">✗</b>' : '<b>✓</b>'} ${what}`).join('<br>') + `<br>"hello world" fails: <b class="bad">${fw.ground.gate.check('hello world', 3, 3, 60).join(', ')}</b>`; }; },
			'GATE-SPOT-CHECK': () => { const r = out(); return () => { const cases = S.table.points.slice(0, 8); const wrong = fw.ground.gate.spotCheck(S.mine, cases); r.innerHTML = `the first 8 situations, stated: <b class="${wrong.length ? 'bad' : ''}">${wrong.length ? `${wrong.length} wrong (case ${wrong.join(', ')})` : 'all 8 right ✓'}</b>`; }; },
			'TABLE-AGREEMENT': () => { const r = out(); return () => { const n = S.dec.length, maj = this.majority(), floor = S.ys.filter((y) => y === maj).length; r.innerHTML = `s(θ) = <b>${S.right}/${n}</b> · the floor, always <b>${cl(maj)}</b>: ${floor}/${n}`; }; },
			'TABLE-EXHAUSTIVE': () => { const r = out(); return () => { r.innerHTML = `every one of the <b>${S.dec.length}</b> situations decided, none sampled: <b>${S.right}</b> right`; }; },
			'TABLE-SAME-FUNCTION': () => { const r = out(); return () => { const g = S.kind === 'grow' ? S.ref : S.given; const diff = S.table.points.filter(([x]) => fw.ground.net.forward(S.mine, x, 'exact').join() !== fw.ground.net.forward(g, x, 'exact').join()).length; r.innerHTML = `against ${S.kind === 'grow' ? 'the network before it grew' : 'what the problem gave'}: <b class="${diff ? 'bad' : ''}">${diff ? `${diff} situations differ` : 'the same on every situation ✓'}</b>`; }; },
			'DATA-RULE-TABLE': () => { const r = out(); return () => { const rule = this.rule(ctx); r.innerHTML = `<b>${S.tableId} · ${TABLES.find(([i]) => i === S.tableId)[1]}</b>: ${S.dec.length} situations · ${S.table.features.join(', ')} → ${S.table.classes.join(', ') || 'a value'}${rule ? `<br><code>${rule.replace(/\n/g, '<br>')}</code>` : ''}`; }; },
			'DATA-SPLIT': () => {
				const g = ctx.group(box, 'the bench <b>colour by role</b>');
				const t = ctx.toggle(g, { label: 'aim · select · report', value: S.roles, onflip: (on) => { S.roles = on; this.colour(); } });
				const r = out();
				return () => { t.set(S.roles); const sp = S.split || fw.make.data.split(S.table, SEED); r.innerHTML = sp.split ? `aim <b class="k0">${sp.aim.length}</b> · select <b class="k1">${sp.select.length}</b> · report <b class="k2">${sp.report.length}</b>` : `${S.dec.length} points: too few to split, the whole table plays every role`; };
			},
			'FAULT-VARAM': () => {
				const g = ctx.group(box, 'plant one <b>into the bench</b>');
				const r = out();
				for (const [k, n] of FAULTS) ctx.button(g, n, () => { try { S.mine = fw.make.fault.plant(S.mine, k, placeOf(k, S.mine.widths.map(Number))); S.faultNote = null; this.changed(ctx); this.syncKnobs(ctx); } catch (e) { S.faultNote = e.message; } }, `make.fault.plant(net, "${k}")`);
				return () => { r.innerHTML = S.faultNote ? `<b class="bad">refused</b>: ${S.faultNote}` : `decided right on <b>${S.right}</b> of ${S.dec.length}`; };
			},
			'FAULT-INVISIBLE': () => { const r = out(); return () => { const inv = fw.make.fault.isInvisible(S.mine, S.kind === 'repair' ? S.ref : S.given); r.innerHTML = `${S.kind === 'repair' ? 'the broken network against the healthy one' : 'the bench against what the problem gave'}: <b>${inv ? 'the same numbers, in other places' : 'not the same numbers'}</b>`; }; },
			'TASK-PROBLEMS': () => { const r = out('ins-text'); return () => { r.textContent = `${S.task.problem} · ${S.task.kind}\n${fw.host.task.view(S.task).filter(([k]) => !/network|candidate/.test(k)).map(([k, v]) => `${k}: ${v}`).join('\n')}\ndigest ${S.task.digest().slice(0, 16)}…`; }; },
			'ARM-NO-EDIT': () => { const r = out(); return () => { const s = fw.host.task.score(S.task, S.kind === 'write' || S.kind === 'grow' ? fw.ground.text.render(S.given) : S.kind === 'read' ? `else: ${this.majority()}` : S.kind === 'choose' ? 0 : ''); r.innerHTML = s[0] === 'refused' ? `no edit: <b class="bad">refused</b> (${s[1].join(', ')})` : `no edit scores <b>${s.map((v) => (typeof v === 'string' ? fmt(v) : String(v))).join(' · ')}</b><br><span>the control any answer has to beat</span>`; }; },
			'ARM-REFERENCE': () => { ctx.button(box, 'use it', () => { this.own(ctx); this.reference(ctx); }, 'The library\'s own answer'); const r = out(); return () => { r.innerHTML = 'the ceiling: the library\'s own answer, put on the bench'; }; },
			'ARM-MAJORITY': () => { const r = out(); return () => { const maj = this.majority(), f = S.ys.filter((y) => y === maj).length; r.innerHTML = `always <b>${cl(maj)}</b>: right on ${f} of ${S.ys.length}, the floor`; }; },
			'ARM-PLACEBO': () => {
				const r = out();
				return () => {
					if (S.kind !== 'repair') { r.innerHTML = 'a placebo needs a repair: pick repair'; return; }
					const k = S.edit ? S.edit.split('\n').length : 1, us = [];
					for (let i = 0; i < k; i++) { const all = S.given.layers().flatMap(([Wm, b], li) => [...Wm.flatMap((rw, a) => rw.map((_, c) => `${S.given.names[li]}.W[${a}, ${c}]`)), ...b.map((_, a) => `${S.given.names[li]}.b[${a}]`)]); us.push(`${all[roll(SEED, 'placebo', 2 * i, all.length)]} = ${roll(SEED, 'placebo', 2 * i + 1, 9) - 4}`); }
					const s = fw.host.task.score(S.task, us.join('\n'));
					r.innerHTML = `a random edit of ${k} number${k === 1 ? '' : 's'}: R = <b>${s[0] === 'refused' ? 'refused' : fmt(s[0])}</b><br>yours: R = <b>${S.score[0] === 'refused' ? 'refused' : fmt(S.score[0])}</b>`;
				};
			},
			'ARM-RANDOM-SEARCH': () => {
				const r = out();
				ctx.button(box, 'roll 50 edits', () => {
					if (S.kind !== 'repair') return;
					const all = S.given.layers().flatMap(([Wm, b], li) => [...Wm.flatMap((rw, a) => rw.map((_, c) => `${S.given.names[li]}.W[${a}, ${c}]`)), ...b.map((_, a) => `${S.given.names[li]}.b[${a}]`)]);
					let best = null;
					for (let i = 0; i < BUDGET; i++) { const e = `${all[roll(SEED, 'search', 2 * i, all.length)]} = ${roll(SEED, 'search', 2 * i + 1, 17) - 8}`; const s = fw.host.task.score(S.task, e); if (s[0] !== 'refused' && (!best || q(s[0]).n * q(best.s[0]).d > q(best.s[0]).n * q(s[0]).d)) best = { e, s }; }
					S.searched = best;
				}, 'Fifty random one-number edits from the seed; the best kept');
				return () => { r.innerHTML = S.kind !== 'repair' ? 'random search needs a repair: pick repair' : S.searched ? `best of 50 random edits: <b>${S.searched.e}</b>, R = <b>${fmt(S.searched.s[0])}</b><br><span>dice, under the same budget, nobody reasoning</span>` : 'fifty random edits of one number, from the seed: how far does luck get?'; };
			},
			'STAT-STANDARD-ERROR': () => { const r = out(); return () => { const n = S.dec.length, se = S.ctx.fw.measure.stat.se(`${S.right}/${n}`, n); r.innerHTML = `a share of ${S.right}/${n} measured once wobbles by <b>± ${(se * 100).toFixed(1)}</b> points (SE = √(p(1 − p)/m), notebook §8.1, the library's measure.stat.se)`; }; },
			'ORACLE-BUDGET': () => { const r = out(); return () => { r.innerHTML = `calls spent <b>${S.calls}</b> of ${BUDGET}${S.spent ? ' · <b class="bad">spent</b>' : ''}<br><span>each change you pause on is one scored try</span>`; }; },
			'PROTOCOL-RUN': () => { const r = out('ins-text'); return () => { const arms = ['no edit', 'reference', 'placebo', 'search']; r.textContent = fw.host.protocol.order(SEED, 4, 4).map((o, i) => `repeat ${i + 1}: ${o.map((a) => arms[a]).join(' → ')}`).join('\n'); }; },
		};
		// the socket's own blocks, and the problems' blocks, read the bench as it stands
		for (const c of ['SOCKET-PROGRAMMER', 'SOCKET-ZERO-FEEDBACK', 'SOCKET-BUDGETED', 'SOCKET-HEALTHY', 'CHOOSE-BEST-OF-K', 'STAT-OFFER', 'GROW-SILENT-UNIT', 'READ-GRADE', 'READ-DECISION-LIST']) {
			T[c] = () => {
				const want = { 'SOCKET-HEALTHY': 'healthy', 'CHOOSE-BEST-OF-K': 'choose', 'STAT-OFFER': 'choose', 'GROW-SILENT-UNIT': 'grow', 'READ-GRADE': 'read', 'READ-DECISION-LIST': 'read' }[c];
				if (want && S.kind !== want) ctx.button(box, `pose ${want}`, () => { this.own(ctx); this.setProblem(ctx, want, S.tableId); this.syncKnobs(ctx, true); }, 'Put this problem on the bench');
				if (c === 'SOCKET-ZERO-FEEDBACK' || c === 'SOCKET-BUDGETED') ctx.button(box, c === 'SOCKET-ZERO-FEEDBACK' ? 'feedback off (B = 0)' : 'feedback on (B = 50)', () => { this.own(ctx); S.live = c !== 'SOCKET-ZERO-FEEDBACK'; S.submitted = false; this.changed(ctx, false); this.syncKnobs(ctx); });
				const r = out();
				return () => { r.innerHTML = S.knobs ? S.knobs.read.innerHTML : ''; };
			};
		}
		const make = T[code];
		if (!make) return null;
		return { update: make() };
	},

	// ---------------------------------------------------------------- the maths: the score's formula and the unit you turn
	maths() {
		const out = [];
		const n = S.dec.length, sc = S.score, L = S.mine.widths.length - 1;
		const s = (a, b) => m('msub', null, mi(a), mi(b));
		const exact = (v, c) => num(v, c);
		out.push(says(`How ${S.task.problem} is scored (notebook §5), with the numbers on the bench:`));
		if (sc[0] === 'refused') out.push(block(mt('refused: '), mt(sc[1].join(', '), 'bad')));
		else if (S.kind === 'repair') {
			const r0 = S.table.points.filter(([x], i) => S.ctx.fw.ground.net.decide(S.given, x) === S.ys[i]).length;
			out.push(block(mi('R'), mo('='), frac(row(mi('s'), paren(s('θ', 'f'), mo('+'), mi('Δ')), mo('−'), mi('s'), paren(s('θ', 'f'))), row(mi('s'), paren(m('msup', null, mi('θ'), mo('*'))), mo('−'), mi('s'), paren(s('θ', 'f'))))));
			out.push(block(mo('='), exact(sc[0], 'hot'), mt('  on the report points'), mo(','), mi('ρ'), mo('='), frac(delta0(), mi('P')), mo('='), exact(sc[1])));
			out.push(block(mt('on the whole table: '), mn(S.right), mt(' right, from '), mn(r0)));
		} else if (S.kind === 'write' || S.kind === 'grow') {
			const sh = S.kind === 'write' ? sc[0] : sc[1];
			if (S.kind === 'grow') out.push(block(munder('max', 'x'), m('mrow', null, mo('|'), m('msub', null, mi('f'), m('msup', null, mi('θ'), mo('′'))), paren(mi('x')), mo('−'), ftheta(), mo('|')), mo('='), mn(0), mo('?'), mt(sc[0] ? '  yes' : '  no', sc[0] ? 'hot' : 'bad')));
			out.push(block(mi('s'), paren(mi('θ')), mo('='), frac(mn(1), row(mo('|'), mi('T'), mo('|'))), m('munder', null, mo('∑'), row(paren(mi('x'), mo(','), mi('y')), mo('∈'), mi('T'))), m('mrow', null, mo('['), op('argmax'), ftheta(), mo('='), mi('y'), mo(']')), mo('='), frac(mn(S.right), mn(n)), mo('='), exact(sh)));
			if (S.kind === 'write') out.push(block(mt('weights used '), mn(sc[1]), mo('≤'), mn(P(S.mine))));
		} else if (S.kind === 'read') {
			out.push(block(mt('agreement'), mo('='), frac(mt('situations where the rules and the network agree'), mn(n)), mo('='), exact(sc[0]), mo(','), mt('  size'), mo('='), mn(sc[1])));
		} else if (S.kind === 'healthy') {
			out.push(block(mt('damage'), mo('='), mi('s'), paren(m('msup', null, mi('θ'), mo('*'))), mo('−'), mi('s'), paren(m('msup', null, mi('θ'), mo('*')), mo('+'), mi('Δ')), mo('='), exact(sc[1]), mt(sc[0] ? '   left unchanged ✓' : '   changed', sc[0] ? 'hot' : 'bad')));
		} else if (S.kind === 'choose') {
			out.push(block(mt('right among the k: '), mt(sc[0] ? 'yes' : 'no'), mo(','), mt('  kept a right one: '), mt(S.kept == null ? '…' : sc[1] ? 'yes' : 'no', 'hot'), mo(','), mt('  by luck '), frac(mn(1), mi('k')), mo('='), exact(sc[2])));
		}
		if (S.kind !== 'read' && S.kind !== 'choose') {
			const [li, j] = S.unit, layers = S.mine.layers(), tr = trace(layers, S.x), [Wm, b, act] = layers[li - 1];
			const a = tr[li - 1].a, z = tr[li].z[j];
			out.push(says(`${this.unitName(li, j)} at ${S.table.features.map((f, k) => `${f} ${S.x[k]}`).join(', ')}, the numbers you turn:`));
			const terms = Wm[j].flatMap((w, c) => (q(w).n === 0n ? [] : [mo('+'), row(num(w, 'hot'), mo('·'), num(a[c]))])).slice(1);
			out.push(block(m('msub', null, mi('z'), mn(j)), mo('='), ...(terms.length ? terms : [mn(0)]), mo('+'), num(b[j], 'hot'), mo('='), num(z)));
			if (act === 'relu') out.push(block(m('msub', null, mi('a'), mn(j)), mo('='), relu(num(z)), mo('='), num(tr[li].a[j])));
			const y = tr[L].z, d = argmax(y);
			out.push(says('and the decision there:'));
			out.push(block(op('argmax'), mo('⁡'), ftheta(), mo('='), op('argmax'), vec(y, (r) => `k${r}`), mo('='), mt(S.table.classes[d] ?? d, `k${d}`)));
		}
		return out;
	},
	// the code panel: the network as text (type it: the library reads it back), the edit, and the task as posed
	code(ctx) {
		const { fw } = ctx;
		return {
			tabs: [
				{ id: 'network', label: 'network', text: S.mineText, lang: 'text', edit: (t) => { try { const net = fw.ground.text.parse(t); if (net.widths.join() !== S.given.widths.join()) return `the architecture must stay ${archOf(fw, S.given)}`; this.own(ctx); S.mine = net; this.changed(ctx); this.syncKnobs(ctx); return ''; } catch (e) { return e.errors ? e.errors.map(([l, why]) => `line ${l}: ${why}`).join(' · ') : e.message; } } },
				{ id: 'edit', label: 'edit', text: S.edit || '# no edit yet: the bench is what the problem gave', lang: 'text' },
				{ id: 'task', label: 'task', text: fw.host.task.view(S.task).map(([k, v]) => `${k}: ${String(v).includes('\n') ? `\n  ${String(v).split('\n').join('\n  ')}` : v}`).join('\n'), lang: 'text' },
			],
			note: 'The network tab is the library\'s own text (ground.text.render): type in it and the library reads it back (ground.text.parse), naming any line it cannot read.',
		};
	},
	probe: () => ({ kind: S.kind, table: S.tableId, fault: S.fault, score: S.score, right: S.right, n: S.dec.length, unit: S.unit, tool: S.spotlit, edit: S.edit, calls: S.calls, gates: S.gates, note: S.note, x: S.x.map(String), live: S.live, shown: S.self.shown(), pick: S.pick, kept: S.kept, mine: S.mineText, beacons: S.beacons.size, readAt: !!S.readAt }),
	beaconOf: (id) => { const b = S.beacons.get(id); return b ? { hit: b.hit, shown: b.node.isEnabled() } : null; },
	live: false,
};
const op = (name) => m('mi', { mathvariant: 'normal' }, name);
const munder = (a, b) => m('munder', null, op(a), mi(b));
