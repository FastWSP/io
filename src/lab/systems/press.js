/* fastwsp.com lab, a system: a network, set in type (NET-VALUE, COUNT-PARAMS, TEXT-GRAMMAR, TEXT-LENGTH; Reini 2026;
 * Farnschläder 2026). The library's network for one of its tables is a value: an architecture and its numbers, each at
 * an address. Here its numbers are sorts in a printer's case, layer by layer, a zero a blank; behind it the proof: the
 * network as the library sets it in text (ground.text.render), dense or sparse, measured (ground.text.length), and read
 * back (ground.text.parse) to the very same network. A misprint is not guessed at: the grammar names the line.
 */
import { block, row, mi, mn, mo, mt, says, sub, paren } from '../mathml.js';
import { P, fmt, TABLES } from './kit.js';

const B = window.BABYLON;
const SEED = 20261204;
const NETS = ['D1', 'D3', 'D5', 'D7', 'D8', 'D4'];
const PITCH = 0.7, LEAN = 0.95;
const LEAD = new B.Color3(0.17, 0.12, 0.07), FACE = new B.Color3(0.96, 0.93, 0.86);   // ink on the maple case; a sort's face
const MISPRINTS = [['none', 'as set', 'The network\'s own text'], ['missing', 'a value missing', 'The last value of line 2 left out'], ['letter', 'a letter', 'A letter where line 2\'s first number should be'],
	['acts', 'an activation short', 'One activation fewer than the layers on line 1'], ['stray', 'a stray line', 'A line that is not a statement, after line 2']];
const BEATS = [
	{ at: 0, label: 'a value', say: '**A network as a value**: its architecture, its numbers, and an address for every one. The truck\'s network, 3-6-3-3, its numbers set like type; a zero is a blank.' },
	{ at: 6, label: 'the count', say: 'How many numbers, from the architecture alone: **(3 + 1)·6 + (6 + 1)·3 + (3 + 1)·3 = 57**. Each layer\'s inputs plus one, times its outputs.' },
	{ at: 12, label: 'the text', say: '**Reini, 2026**: one strict grammar. The library sets the network as text, and reads it back to **exactly the same network**.' },
	{ at: 18, label: 'sparse', say: 'Sparse leaves the blanks out, one line for each number that is not zero. **Farnschläder, 2026**: what a language model reads, and pays for, is the length. Here sparse is longer.' },
	{ at: 25, label: 'a misprint', say: 'A misprint: one value left out of line 2. The grammar does not guess: it names the line, **17 values for 18 places**, and reads nothing.' },
	{ at: 31, label: 'yours', say: 'Pick a network, a layout, a misprint; tap a number for its address.' },
];
const DUR = 37;
const S = { tab: 'D5', layout: 'dense', dec: null, mis: 'none', sel: null, key: null };
const stateAt = (t) => ({ tab: 'D5', layout: t >= 18 && t < 25 ? 'sparse' : 'dense', dec: null, mis: t >= 25 && t < 31 ? 'missing' : 'none', sel: t >= 12 && t < 25 ? 'L1.W[2, 0]' : null });

export default {
	id: 'press', codes: ['NET-VALUE', 'COUNT-PARAMS', 'TEXT-GRAMMAR', 'TEXT-LENGTH'], phi: (94 * Math.PI) / 180, ring: 64,
	name: 'a network, set in type', who: 'Reini 2026 · Farnschläder 2026',
	headline: ['A network,', 'set in type.'],
	lede: 'Every number of a network at its own address, set like type, and the text the library prints from it, which reads back to the same network. Count the numbers, measure the text, slip in a misprint.',
	idea: 'In fastwsp a network is a value (ground.net.Network): widths, activations and exact weights, each at an address like L1.W[2, 0] or L2.b[1]. Its count follows from the architecture alone: each layer\'s inputs plus one, times its outputs. Its text has one strict grammar (ground.text): render writes it, dense or sparse, parse reads it back to an equal network, and a line that does not read is named, never guessed (GrammarError). The text\'s length is what a language model reads (ground.text.length).',
	mode: 'ground.net · ground.text',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'NET-VALUE': 0, 'COUNT-PARAMS': 6, 'TEXT-GRAMMAR': 12, 'TEXT-LENGTH': 18 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.P = null;
		if (!keep) Object.assign(S, stateAt(0), { sel: null });
		const { W } = ctx;
		const walnut = W.mat('press-walnut', () => W.wood(0.34, 0.23, 0.15), 1, 0.05);
		S.walnut = walnut;
		// the case leans back toward the camera (drawn with its sorts); the proof stands behind it
		const legs = B.MeshBuilder.CreateBox('case-stand', { width: 12, height: 0.42, depth: 3.6 }, W.scene);
		legs.parent = root; legs.position.set(0, 0.21, 0.2); legs.material = walnut; legs.isPickable = false;
		S.proofN = new B.TransformNode('proof', W.scene); S.proofN.parent = root; S.proofN.position.set(0, 3.5, 3.6);
		const sheet = B.MeshBuilder.CreateBox('proof-sheet', { width: 16.4, height: 6.6, depth: 0.08 }, W.scene);
		sheet.parent = S.proofN; sheet.position.set(0, 3.3, 0.06); sheet.isPickable = false;
		sheet.material = W.mat('proof-paper', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.08 : 0.02), 1, W.dark ? 0.12 : 0.45);
		const frame = B.MeshBuilder.CreateBox('proof-frame', { width: 16.7, height: 6.9, depth: 0.05 }, W.scene);
		frame.parent = S.proofN; frame.position.set(0, 3.3, 0.12); frame.material = walnut; frame.isPickable = false;
		for (const x of [-7.6, 7.6]) { const leg = B.MeshBuilder.CreateBox('proof-leg', { width: 0.22, height: 3.5, depth: 0.22 }, W.scene); leg.parent = root; leg.position.set(x, 1.75, 3.7); leg.material = walnut; leg.isPickable = false; }
		W.glow.addExcludedMesh(sheet);
		this.sync(ctx);
	},
	exit() { if (S.net) S.net.free(); if (S.table) S.table.free(); S.net = null; S.table = null; S.root = null; S.P = null; },

	// the network, its text (perhaps misprinted), read back by the library
	sync(ctx) {
		const { fw } = ctx;
		if (S.net) S.net.free();
		if (S.table) S.table.free();
		S.table = fw.make.data.fromRule(S.tab, SEED);
		S.net = S.table.reference;
		S.count = P(S.net);
		S.text = fw.ground.text.render(S.net, S.layout, S.dec);
		S.len = { dense: fw.ground.text.length(S.net, 'dense', S.dec), sparse: fw.ground.text.length(S.net, 'sparse', S.dec) };
		const lines = S.text.split('\n');
		if (S.mis === 'missing') lines[1] = lines[1].includes('[') ? lines[1].replace(/,\s*[^,\]]+\]$/, ']') : lines[1].replace(/=.*$/, '=');
		else if (S.mis === 'letter') lines[1] = lines[1].includes('[') ? lines[1].replace(/\[([^,\]]+)/, '[x') : lines[1].replace(/=\s*.*$/, '= x');
		else if (S.mis === 'acts') lines[0] = lines[0].replace(/\s+\w+$/, '');
		else if (S.mis === 'stray') lines.splice(2, 0, 'the network goes here');
		S.lines = lines;
		S.errors = [];
		S.same = false;
		try { const back = fw.ground.text.parse(lines.join('\n')); S.same = back.equals(S.net); back.free(); } catch (e) { S.errors = e.errors || [[0, e.message]]; }
		this.draw(ctx);
	},
	// the sorts on the case and the lines on the proof
	draw(ctx) {
		const { W, fw } = ctx;
		if (S.P) S.P.dispose(false, true);
		const P0 = new B.TransformNode('press', W.scene); P0.parent = S.root; S.P = P0;
		const caseN = new B.TransformNode('case-face', W.scene); caseN.parent = P0; caseN.position.set(0, 0.42, -1.6); caseN.rotation.x = LEAN;
		const layers = S.net.layers(), names = S.net.names, read = !S.errors.length;
		// the columns: each layer's W, a narrow gap, its b, a wide gap
		let cols = 0; for (const [Wm] of layers) cols += Wm[0].length + 1;
		const width = cols * PITCH + layers.length * 0.3 + (layers.length - 1) * 0.6, rows = Math.max(...layers.map(([Wm]) => Wm.length));
		S.caseW = width; S.caseH = rows * PITCH + 1.1;
		const board = B.MeshBuilder.CreateBox('case-board', { width: width + 0.9, height: S.caseH + 0.3, depth: 0.12 }, W.scene);
		board.parent = caseN; board.position.set(0, S.caseH / 2, 0.06); board.material = W.mat('press-maple', () => new B.Color3(0.76, 0.62, 0.44), 1, W.dark ? 0.12 : 0.2); board.isPickable = false;
		const metal = W.mat('sort-lead', () => new B.Color3(0.24, 0.23, 0.23), 1, 0.12);
		const blank = W.mat('sort-blank', () => new B.Color3(0.58, 0.46, 0.31), 1, 0.06);
		const lit = W.mat('sort-sel', (c) => c.amber, 1, 0.6);
		const dim = W.mat('sort-unread', (c) => B.Color3.Lerp(c.bg, c.ink, 0.22), 0.6, 0.05);
		let x = -width / 2;
		S.sorts = [];
		layers.forEach(([Wm, b], li) => {
			const nIn = Wm[0].length, nOut = Wm.length, L = names[li];
			const head = `${L} · ${nIn} → ${nOut}${li === layers.length - 1 ? '' : ` · ${S.net.acts[li]}`}`;
			W.label(head, 0.32, LEAD, caseN, new B.Vector3(x + (nIn * PITCH) / 2, S.caseH - 0.35, -0.02), { align: 'centre', mono: true });
			const put = (v, addr, cx, r) => {
				const zero = v === '0', sel = addr === S.sel;
				const h = zero ? 0.08 : 0.24;
				const s = B.MeshBuilder.CreateBox(`sort:${addr}`, { width: PITCH * 0.86, height: PITCH * 0.86, depth: h }, W.scene);
				s.parent = caseN; s.position.set(cx, S.caseH - 0.95 - r * PITCH, -h / 2);
				s.material = !read ? dim : sel ? lit : zero ? blank : metal; s.metadata = { sort: addr, v };
				if (!zero && read) W.label(fmt(v), v.length > 3 ? 0.26 : 0.36, sel ? LEAD : FACE, caseN, new B.Vector3(cx, s.position.y, -h - 0.01), { align: 'centre', mono: true });
				S.sorts.push(addr);
			};
			for (let r = 0; r < nOut; r++) for (let c = 0; c < nIn; c++) put(Wm[r][c], `${L}.W[${r}, ${c}]`, x + (c + 0.5) * PITCH, r);
			const bx = x + nIn * PITCH + 0.3 + PITCH / 2;
			W.label('b', 0.32, LEAD, caseN, new B.Vector3(bx, S.caseH - 0.35, -0.02), { align: 'centre', mono: true });
			for (let r = 0; r < nOut; r++) put(b[r], `${L}.b[${r}]`, bx, r);
			x = bx + PITCH / 2 + 0.6;
		});
		// the count, on a brass plaque in front
		const w = S.net.widths.map(Number);
		S.countText = `P = ${w.slice(1).map((n, i) => `(${w[i]} + 1)·${n}`).join(' + ')} = ${S.count}`;
		const plaque = new B.TransformNode('plaque', W.scene); plaque.parent = P0; plaque.position.set(0, 0.3, -2.75); plaque.rotation.x = 0.7;
		const pb = B.MeshBuilder.CreateBox('plaque-board', { width: Math.max(7, S.countText.length * 0.23 + 1), height: 0.86, depth: 0.06 }, W.scene);
		pb.parent = plaque; pb.position.z = 0.05; pb.isPickable = false; pb.material = W.mat('press-brass', () => (W.dark ? new B.Color3(0.78, 0.6, 0.3) : new B.Color3(0.72, 0.53, 0.24)), 1, 0.3);
		W.label(S.countText, 0.44, new B.Color3(0.17, 0.1, 0.04), plaque, new B.Vector3(0, 0, -0.01), { align: 'centre', mono: true });
		// the proof: the text in as many columns as read best, on a node of this drawing's own
		const pr = new B.TransformNode('proof-text', W.scene); pr.parent = P0; pr.position.copyFrom(S.proofN.position);
		const lines = S.lines, n = lines.length, long = Math.max(...lines.map((l) => l.length));
		let best = null;
		for (let c = 1; c <= 4; c++) { const rws = Math.ceil(n / c), size = Math.min(0.42, 4.7 / (rws * 1.32), (15.4 / c - 0.5) / (0.36 * long)); if (!best || size > best.size + 0.01) best = { c, rws, size }; }
		const bad = new Set(S.errors.map(([l]) => l)), selLine = this.lineOf(S.sel);
		const colW = 15.4 / best.c, top = 6.25;
		lines.forEach((l, i) => {
			const c = Math.floor(i / best.rws), r = i % best.rws;
			const colour = bad.has(i + 1) ? W.C.coral : i === selLine ? W.C.amber : W.C.ink;
			W.label(`${String(i + 1).padStart(2)}  ${l}`, best.size, colour, pr, new B.Vector3(-7.7 + c * colW, top - r * best.size * 1.32, -0.03), { mono: true });
		});
		const verdict = S.errors.length ? S.errors.map(([l, why]) => `line ${l} does not read: ${why}`).join(' · ') : S.same ? 'read back by the library: the same network ✓' : 'read back: another network (rounded)';
		W.label(verdict, 0.4, S.errors.length || !S.same ? W.C.coral : W.C.amber, pr, new B.Vector3(0, 1.32, -0.03), { align: 'centre' });
		// the length, as two rules under the text
		const mx = Math.max(S.len.dense, S.len.sparse);
		[['dense', S.len.dense, 0.78], ['sparse', S.len.sparse, 0.42]].forEach(([k, v, y]) => {
			const wv = (v / mx) * 11;
			const bar = B.MeshBuilder.CreateBox(`len:${k}`, { width: wv, height: 0.2, depth: 0.03 }, W.scene);
			bar.parent = pr; bar.position.set(-4.6 + wv / 2, y, -0.04); bar.isPickable = false;
			bar.material = k === S.layout ? W.mat('len-on', (c) => c.amber, 1, 0.6) : W.mat('len-off', (c) => B.Color3.Lerp(c.bg, c.ink, 0.35), 1, 0.2);
			W.label(`${k} ${v}`, 0.3, k === S.layout ? W.C.ink : W.C.mute, pr, new B.Vector3(-4.8, y, -0.04), { align: 'right', mono: true });
		});
		S.box = [-Math.max(8.4, width / 2 + 0.6), 0, -3.2, Math.max(8.4, width / 2 + 0.6), 10.1, 3.8];
	},
	// the line of the text that holds an address
	lineOf(addr) {
		if (!addr || !S.lines) return -1;
		const [, L, k] = /^(\w+)\.(W|b)/.exec(addr) || [];
		if (S.layout === 'sparse') return S.lines.findIndex((l) => l.startsWith(`${addr} =`));
		return S.lines.findIndex((l) => l.startsWith(`${L}.${k}[`));
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const st = stateAt(t), key = JSON.stringify(st);
		if (key === S.key) return;
		S.key = key;
		const again = st.tab !== S.tab || st.layout !== S.layout || st.mis !== S.mis || st.dec !== S.dec;
		Object.assign(S, st);
		if (again || !S.net) this.sync(ctx); else this.draw(ctx);
		this.syncKnobs();
	},
	pose(t, ctx) {
		const k = ctx.W.tall(), b = S.box;
		if (t >= 6 && t < 12) return ctx.W.frame(-Math.PI / 2 - 0.12, 0.92 - 0.2 * k, [b[0], 0, -3.2, b[3], 3.4, 2.4]);
		if (t >= 12 && t < 31) return ctx.W.frame(-Math.PI / 2 + 0.08 * Math.sin(t * 0.2), 1.3 - 0.2 * k, [-8.4, 3.4, 3.2, 8.4, 10.1, 3.8]);
		return ctx.W.frame(-Math.PI / 2 + 0.1 * Math.sin(t * 0.17) + 0.25 * k, 1.12 - 0.22 * k, b);
	},
	poses: {
		Press: (ctx) => ctx.W.frame(-Math.PI / 2, 1.1, S.box, 0.94),
		Case: (ctx) => ctx.W.frame(-Math.PI / 2, 0.86, [S.box[0], 0, -3.2, S.box[3], 3.4, 2.4], 0.94),
		Proof: (ctx) => ctx.W.frame(-Math.PI / 2, 1.42, [-8.4, 3.4, 3.2, 8.4, 10.1, 3.8], 0.94),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const tab = ctx.choices(box, { label: 'the network <b>written for</b>', items: NETS.map((d) => [d, TABLES.find(([i]) => i === d)[1], `${d}: the network the library wrote for its ${TABLES.find(([i]) => i === d)[1]} table`]), value: S.tab, onpick: (v) => { S.tab = v; S.sel = null; this.sync(ctx); this.syncKnobs(); } });
		const lay = ctx.choices(box, { label: 'the text <b>ground.text.render</b>', items: [['dense', 'dense', 'Each layer\'s W and b on one line'], ['sparse', 'sparse', 'One line for each number that is not zero']], value: S.layout, onpick: (v) => { S.layout = v; this.sync(ctx); this.syncKnobs(); } });
		const dec = ctx.choices(box, { label: 'the numbers', items: [['exact', 'exact', 'Every number as the exact fraction it is'], ['1', '1 decimal', 'Rounded to one decimal: shorter, and no longer the same network']], value: S.dec == null ? 'exact' : String(S.dec), onpick: (v) => { S.dec = v === 'exact' ? null : +v; this.sync(ctx); this.syncKnobs(); } });
		const mis = ctx.choices(box, { label: 'a misprint <b>ground.text.parse</b>', items: MISPRINTS, value: S.mis, onpick: (v) => { S.mis = v; this.sync(ctx); this.syncKnobs(); } });
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'the value and its text').append(read);
		S.knobs = { tab, lay, dec, mis, read };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K || !S.net) return;
		K.tab.set(S.tab); K.lay.set(S.layout); K.dec.set(S.dec == null ? 'exact' : String(S.dec)); K.mis.set(S.mis);
		const v = S.sel ? this.valueAt(S.sel) : null;
		K.read.innerHTML = [
			`<b>${S.count}</b> numbers · ${S.countText.replace(/ = \d+$/, '')}`,
			`${S.layout} text: <b>${S.len[S.layout]}</b> characters (${S.layout === 'dense' ? 'sparse' : 'dense'} ${S.len[S.layout === 'dense' ? 'sparse' : 'dense']})`,
			S.errors.length ? `<b class="bad">not read</b>: ${S.errors.map(([l, why]) => `line ${l}, ${why}`).join(' · ')}` : S.same ? 'read back: <b>the same network</b> ✓' : '<b class="bad">read back: another network</b>, rounded',
			v != null ? `${S.sel} = <b>${fmt(v)}</b>` : '<span>tap a number on the case: its address</span>',
		].join('<br>');
	},
	// the library's own reading of one weight: net.get(Address)
	valueAt(addr) {
		const { fw } = S.ctx, m = /^(\w+)\.(W|b)\[(\d+)(?:, (\d+))?\]$/.exec(addr);
		if (!m) return null;
		const a = m[2] === 'W' ? new fw.ground.net.Address(m[1], +m[3], +m[4]) : new fw.ground.net.Address(m[1], +m[3]);
		const v = S.net.get(a); a.free();
		return v;
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.sort) return `<b>${md.sort}</b> = ${fmt(md.v)}${md.v === '0' ? ' · a blank' : ''}<br><span>its address · line ${this.lineOf(md.sort) + 1} of the ${S.layout} text · tap: in the maths</span>`;
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		if (md.sort) { S.sel = S.sel === md.sort ? null : md.sort; this.draw(ctx); this.syncKnobs(); }
	},

	// ---------------------------------------------------------------- the maths
	maths() {
		const w = S.net.widths.map(Number);
		const out = [says('the count, from the architecture alone (law.count)')];
		out.push(block(mi('P'), mo('='), mo('∑'), paren(sub(mi('n'), row(mi('l'), mo('−'), mn(1))), mo('+'), mn(1)), mo('·'), sub(mi('n'), mi('l'))));
		out.push(block(mi('P'), mo('='), ...w.slice(1).flatMap((n, i) => [...(i ? [mo('+')] : []), paren(mn(w[i]), mo('+'), mn(1)), mo('·'), mn(n)]), mo('='), mn(S.count)));
		out.push(says('the text, measured (ground.text.length)'));
		out.push(block(mt('dense '), mn(S.len.dense), mo(','), mt('  sparse '), mn(S.len.sparse), mt(' characters')));
		out.push(says('read back (ground.text.parse)'));
		out.push(block(mi('parse'), paren(mi('render'), paren(mi('θ'))), S.errors.length ? mo('↯') : mo(S.same ? '=' : '≠'), S.errors.length ? mt('not read', 'bad') : mi('θ')));
		if (S.errors.length) out.push(block(mt(`line ${S.errors[0][0]}: ${S.errors[0][1]}`, 'bad')));
		if (S.sel) { const v = this.valueAt(S.sel); out.push(says(`one number, at its address`)); out.push(block(mt(S.sel), mo('='), mn(fmt(v)))); }
		return out;
	},
	code() { return { tabs: [{ id: 'text', label: 'text', text: S.lines.join('\n'), lang: 'text' }], note: S.errors.length ? 'The text with its misprint: the library reads none of it, and names the line.' : `The network as the library sets it (ground.text.render, ${S.layout}).` }; },
	focus(ctx, code) {},
	probe() { return { tab: S.tab, layout: S.layout, dec: S.dec, mis: S.mis, count: S.count, sorts: S.sorts ? S.sorts.length : 0, len: S.len, errors: S.errors, same: S.same, sel: S.sel, value: S.sel ? this.valueAt(S.sel) : null, lines: S.lines ? S.lines.length : 0 }; },

	// ---------------------------------------------------------------- its likeness: a few sorts on a case
	emblem(W, node) {
		const wood = W.mat('press-walnut', () => W.wood(0.34, 0.23, 0.15), 1, 0.05);
		const metal = W.mat('sort', () => (W.dark ? new B.Color3(0.62, 0.6, 0.56) : new B.Color3(0.52, 0.5, 0.47)), 1, 0.2);
		const c = new B.TransformNode('emb-case', W.scene); c.parent = node; c.position.y = 0.4; c.rotation.x = 0.9;
		const bd = B.MeshBuilder.CreateBox('emb-board', { width: 2.6, height: 1.9, depth: 0.1 }, W.scene); bd.parent = c; bd.position.y = 0.95; bd.material = wood;
		for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) if ((r + k) % 3) {
			const s = B.MeshBuilder.CreateBox('emb-sort', { size: 0.42 }, W.scene); s.parent = c; s.position.set(-0.85 + k * 0.56, 0.45 + r * 0.56, -0.2); s.material = metal;
		}
	},
};
