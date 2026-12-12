/* fastwsp.com lab, a system: read it back as rules (READ-DECISION-LIST, READ-GRADE; Rivest 1987). A network written for
 * one of the library's tables is read back as a decision list: rules in order, the first that fires decides, an else at
 * the end. The reading stands on a lectern, a card for each rule; beside it every point of the table, in the colour the
 * reading gives it, raised and coral where the reading and the network disagree. The library grades the reading
 * (host.task, the read problem P4): how often it agrees with the network, and how many rules it takes.
 */
import { block, row, mi, mn, mo, mt, says, frac } from '../mathml.js';
import { TABLES, P, archOf, readRules, tiles, tag, q, share } from './kit.js';

const B = window.BABYLON;
const SEED = 20261204, BUDGET = 50;
const TABS = ['D1', 'D2', 'D3', 'D5', 'D6', 'D7'];
const CELL = { D1: 0.7, D2: 0.62, D3: 1.7, D5: 0.42, D6: 0.42, D7: 0.62 };
const READINGS = [['else', 'else only', 'The shortest reading: always the commonest answer'], ['rule', 'the rule', 'The rule the table was made from'], ['longer', 'a rule too many', 'The rule, with a first rule repeated: it can never fire'],
	['off', 'off by two', 'The rule, its first threshold moved by two'], ['yours', 'yours', 'Type your own']];
const BEATS = [
	{ at: 0, label: 'a reading', say: '**Rivest, 1987**: a decision list. Rules in order, the first that fires decides, an else at the end. The threshold network, read back: **if x0 >= 10: yes, else: no**.' },
	{ at: 6, label: 'the shortest', say: 'The shortest reading of all, **else: no**: not one condition, and right on 10 of the 16 points.' },
	{ at: 12, label: 'the rule', say: 'The rule itself: **agrees on all 16**, with one condition.' },
	{ at: 17, label: 'one too many', say: 'A rule that can never fire: the same agreement, one condition longer. **The grade counts both**: agree on more, with fewer conditions.' },
	{ at: 23, label: 'off by two', say: 'The threshold off by two: **14 of 16**. The two points the reading gets wrong stand up, in coral.' },
	{ at: 29, label: 'the truck', say: 'The truck\'s network, read back in four rules with **four conditions**: every one of 512 situations agrees.' },
	{ at: 35, label: 'yours', say: 'Pick a table and a reading, or write your own: if x0 >= 10: 1 / elif … / else: 0.' },
];
const DUR = 40;
const S = { tab: 'D1', which: 'rule', mine: null, sel: -1, key: null };
const stateAt = (t) => ({ tab: t >= 29 && t < 35 ? 'D5' : 'D1', which: t >= 6 && t < 12 ? 'else' : t >= 17 && t < 23 ? 'longer' : t >= 23 && t < 29 ? 'off' : 'rule' });

export default {
	id: 'lectern', codes: ['READ-DECISION-LIST', 'READ-GRADE'], phi: (-170 * Math.PI) / 180, ring: 64,
	name: 'read it back as rules', who: 'Rivest 1987',
	headline: ['Read the network', 'back as rules.'],
	lede: 'A network read back as a decision list, a card for each rule, and every point of its table coloured by the reading. The library grades it: how often it agrees, and how short it is.',
	idea: 'Every reading in fastwsp has one form, a decision list (Rivest 1987): rules in order, the first that fires decides, and an else at the end. Conditions are sums of the inputs against whole numbers, joined by and. The read problem (host.task, P4) gives a network and asks for its reading; the grade is the share of the table on which the reading and the network agree, and the reading\'s size, its conditions counted, so a shorter reading that agrees as well is the better one.',
	mode: 'know.read · host.task',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'READ-DECISION-LIST': 0, 'READ-GRADE': 17 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.parts = null; S.T = null;
		if (!keep) Object.assign(S, stateAt(0), { mine: null, sel: -1 });
		const { W } = ctx;
		const wood = W.mat('lect-wood', () => W.wood(0.36, 0.24, 0.16), 1, 0.05);
		S.wood = wood;
		// the lectern: a post and a sloped desk, at the left
		const post = B.MeshBuilder.CreateBox('lect-post', { width: 0.5, height: 2.6, depth: 0.5 }, W.scene);
		post.parent = root; post.position.set(-9.2, 1.3, 0.5); post.material = wood; post.isPickable = false;
		const foot = B.MeshBuilder.CreateBox('lect-foot', { width: 2.6, height: 0.18, depth: 2 }, W.scene);
		foot.parent = root; foot.position.set(-9.2, 0.09, 0.3); foot.material = wood; foot.isPickable = false;
		this.sync(ctx);
	},
	exit() { if (S.T) S.T.free(); if (S.task) S.task.free(); S.T = null; S.task = null; S.root = null; S.parts = null; },

	// the table, its network's decisions, the reading and the library's grade of it
	sync(ctx) {
		const { fw } = ctx;
		if (!S.T || S.T.name !== S.tab) {
			if (S.T) S.T.free(); if (S.task) S.task.free();
			S.T = fw.make.data.fromRule(S.tab, SEED);
			const ref = S.T.reference;
			S.task = fw.host.task.Task.read(S.T, ref);
			S.net = S.T.points.map(([x]) => fw.ground.net.decide(ref, x));
			const w = fw.host.task.Task.write(S.T, [S.T.features, S.T.classes], archOf(fw, ref), P(ref), BUDGET);
			S.rule = Object.fromEntries(fw.host.task.view(w)).rule;
			w.free(); ref.free();
			const counts = new Map(); for (const [, y] of S.T.points) counts.set(y, (counts.get(y) || 0) + 1);
			S.maj = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
			S.built = null;
		}
		const lines = S.rule.split('\n');
		S.text = S.which === 'else' ? `else: ${S.maj}` : S.which === 'rule' ? S.rule : S.which === 'longer' ? [lines[0], lines[0].replace(/^if/, 'elif'), ...lines.slice(1)].join('\n')
			: S.which === 'off' ? [lines[0].replace(/(>=|<)\s*(-?\d+)/, (m0, op, c) => `${op} ${+c + 2}`), ...lines.slice(1)].join('\n') : S.mine ?? S.rule;
		S.grade = fw.host.task.score(S.task, S.text);
		const f = readRules(S.text, S.T.features.length);
		S.fire = f ? S.T.points.map(([x]) => f(x)) : null;
		S.rules = f ? f.rules.length : 0;
		const agree = S.fire ? S.fire.filter(([k], i) => k === S.net[i]).length : null;
		// the page's reading is shown only where it agrees with the library's grade
		S.shown = !!S.fire && S.grade[0] !== 'refused' && q(S.grade[0]).n * BigInt(S.net.length) === BigInt(agree) * q(S.grade[0]).d;
		S.agree = agree;
		this.draw(ctx.W);
	},
	draw(W) {
		const T = S.T;
		if (S.built !== T.name) {
			if (S.parts) S.parts.dispose(false, true);
			const P0 = new B.TransformNode('lect', W.scene); P0.parent = S.root; S.parts = P0;
			const fieldN = new B.TransformNode('lect-field', W.scene); fieldN.parent = P0; fieldN.position.set(3, 0, 0.5);
			S.f = tiles(W, fieldN, T, { cell: CELL[T.name], name: 'lect-tiles' });
			const [hx, hz] = S.f.half;
			const g = B.MeshBuilder.CreateBox('lect-ground', { width: hx * 2 + 1, height: 0.1, depth: hz * 2 + 1 }, W.scene);
			g.parent = fieldN; g.position.y = -0.05; g.isPickable = false; g.material = W.mat('field-ground', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.1 : 0.07), 1, 0.05);
			tag(W, `${T.name} · ${TABLES.find(([d]) => d === T.name)[1]} · ${T.features.map((f, i) => `x${i} ${f}`).join(', ')}`, 0.44, W.C.mute, fieldN, new B.Vector3(0, 0.3, -hz - 0.8));
			S.fieldN = fieldN;
			S.built = T.name;
			S.cards = null;
		}
		// the cards on the desk: one per rule, its text, the class it gives, and how many points it decides
		if (S.cards) S.cards.dispose(false, true);
		const desk = new B.TransformNode('lect-desk', W.scene); desk.parent = S.parts; desk.position.set(-9.2, 2.6, -0.2); desk.rotation.x = 0.85; S.cards = desk;
		const lines = S.text.split('\n').map((l) => l.trim()).filter(Boolean);
		const h = 1.12, top = lines.length * h + 0.5;
		const board = B.MeshBuilder.CreateBox('lect-board', { width: 10.4, height: top + 0.3, depth: 0.1 }, W.scene);
		board.parent = desk; board.position.set(0, top / 2 - 0.15, 0.08); board.material = S.wood; board.isPickable = false;
		const used = S.fire ? lines.map((_, j) => S.fire.filter(([, r]) => r === j).length) : lines.map(() => null);
		S.used = used;
		lines.forEach((l, j) => {
			const y = top - 0.55 - j * h, k = +(/:\s*(-?\d+)$/.exec(l) || [])[1];
			const card = B.MeshBuilder.CreateBox(`card:${j}`, { width: 10, height: h * 0.86, depth: 0.06 }, W.scene);
			card.parent = desk; card.position.set(0, y, 0); card.metadata = { card: j };
			card.material = j === S.sel ? W.mat('card-sel', (c) => c.amber, 1, 0.45) : W.mat('card-paper', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.78 : 0.03), 1, W.dark ? 0.25 : 0.45);
			const stripe = B.MeshBuilder.CreateBox(`card-k:${j}`, { width: 0.16, height: h * 0.84, depth: 0.08 }, W.scene);
			stripe.parent = desk; stripe.position.set(-4.9, y, -0.01); stripe.isPickable = false; stripe.material = W.mat(`lect-k${k}`, (c) => c.cls[k] || c.mute, 1, 0.5);
			const ink = W.dark ? W.C.bg : W.C.ink;
			W.label(l.replace(/:\s*(-?\d+)$/, `: ${T.classes[k] ?? k}`), 0.4, ink, desk, new B.Vector3(-4.6, y + 0.14, -0.05), { mono: true });
			W.label(used[j] == null ? '' : used[j] ? `decides ${used[j]}` : 'never fires', 0.38, used[j] === 0 ? W.C.coral : ink, desk, new B.Vector3(4.8, y - 0.24, -0.05), { align: 'right' });
		});
		// the grade, above the field
		if (S.gradeLab) S.gradeLab.dispose(false, true);
		const gt = S.grade[0] === 'refused' ? 'refused: the reading does not read' : `agrees on ${share(S.grade[0]) === '1' ? 'every point' : `${S.agree} of ${S.net.length}`} · size ${S.grade[1]}`;
		S.gradeLab = tag(W, gt, 0.8, S.grade[0] === 'refused' ? W.C.coral : W.C.ink, S.parts, new B.Vector3(3, (S.f.half[1] > 3 ? 2.6 : 2.2), S.f.half[1] + 1.6));
		this.paint(W);
		const [hx, hz] = S.f.half;
		S.box = [-14.6, 0, -Math.max(2.4, hz + 1.6), 3 + hx + 0.8, Math.max(5.6, 2.6 + top * 0.6), Math.max(3.2, hz + 2.2)];
	},
	paint(W) {
		const C = W.C;
		S.f.set((i) => {
			if (!S.shown) return B.Color3.Lerp(C.bg, C.ink, 0.35);
			const [k, r] = S.fire[i];
			if (S.sel >= 0 && r === S.sel) return C.amber;
			return k !== S.net[i] ? C.coral : C.cls[k] || C.mute;
		}, (i) => (S.shown && S.fire[i][0] !== S.net[i] ? 0.6 : 0.12));
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const st = stateAt(t), key = JSON.stringify(st);
		if (key === S.key) return;
		S.key = key; S.tab = st.tab; S.which = st.which; S.sel = -1;
		this.sync(ctx);
		this.syncKnobs();
	},
	pose(t, ctx) {
		const k = ctx.W.tall();
		return ctx.W.frame(-Math.PI / 2 + 0.1 * Math.sin(t * 0.16) + 0.3 * k, 1.0 - 0.26 * k, S.box || [-13, 0, -3, 9, 5, 3]);
	},
	poses: {
		Both: (ctx) => ctx.W.frame(-Math.PI / 2, 1.0, S.box, 0.94),
		Lectern: (ctx) => ctx.W.frame(-Math.PI / 2 - 0.1, 0.8, [-14.6, 1.5, -1, -3.8, 6.5, 3.4], 0.94),
		Field: (ctx) => ctx.W.frame(-Math.PI / 2, 0.6, [3 - S.f.half[0] - 0.6, 0, -S.f.half[1] - 0.6, 3 + S.f.half[0] + 0.6, 1, S.f.half[1] + 0.6], 0.94),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const tab = ctx.choices(box, { label: 'the network <b>written for</b>', items: TABS.map((d) => [d, TABLES.find(([i]) => i === d)[1], `${d}: the network written for its ${TABLES.find(([i]) => i === d)[1]} table`]), value: S.tab, onpick: (v) => { S.tab = v; S.sel = -1; S.mine = null; this.sync(ctx); this.syncKnobs(true); } });
		const which = ctx.choices(box, { label: 'the reading', items: READINGS, value: S.which, onpick: (v) => { S.which = v; S.sel = -1; if (v === 'yours' && S.mine == null) S.mine = S.rule; this.sync(ctx); this.syncKnobs(true); } });
		const cap = ctx.group(box, 'yours <b>if x0 >= 5: 1 / elif … / else: 0</b>');
		const ta = ctx.el('textarea', { className: 'rules', spellcheck: false, rows: 4, title: 'if x0 >= 5: 1 / elif … / else: 0 · conditions use < and >= on sums like x0 - x2 or 2*x1, joined by and' });
		ta.setAttribute('aria-label', 'your reading of the network, as rules');
		ta.addEventListener('input', () => { ctx.touch(); S.which = 'yours'; S.mine = ta.value; S.sel = -1; this.sync(ctx); this.syncKnobs(); ctx.refresh(); });
		cap.append(ta);
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'the grade <b>host.task, P4</b>').append(read);
		S.knobs = { tab, which, ta, read };
		this.syncKnobs(true);
	},
	syncKnobs(text = false) {
		const K = S.knobs; if (!K || !S.grade) return;
		K.tab.set(S.tab); K.which.set(S.which);
		if (text || document.activeElement !== K.ta) K.ta.value = S.text;
		const g = S.grade;
		K.read.innerHTML = [
			g[0] === 'refused' ? `<b class="bad">refused</b>: ${g[1].join(', ')}` : `agreement <b>${share(g[0])}</b> = ${S.agree} of ${S.net.length} · size <b>${g[1]}</b> (conditions)`,
			S.used && S.used.some((u) => u === 0) ? '<b class="bad">a rule that never fires</b>: it only makes the reading longer' : 'every rule decides some point',
			'<span>tap a card: the points it decides · a tile: that point</span>',
		].join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.card != null) return `rule ${md.card + 1}: ${S.used[md.card] == null ? '' : S.used[md.card] ? `decides <b>${S.used[md.card]}</b> points (it fires first there)` : '<b class="bad">never fires</b>: every point it covers is taken first'}<br><span>tap: light them</span>`;
		if (md.tile && p.thinInstanceIndex >= 0 && S.shown) {
			const i = p.thinInstanceIndex, [x] = S.T.points[i], [k, r] = S.fire[i];
			return `${x.map((v, j) => `x${j} ${v}`).join(', ')}<br>rule ${r + 1} says <b>${S.T.classes[k]}</b> · the network <b class="${k === S.net[i] ? '' : 'bad'}">${S.T.classes[S.net[i]]}</b>`;
		}
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		if (md.card != null) { S.sel = S.sel === md.card ? -1 : md.card; this.draw(ctx.W); this.syncKnobs(); }
	},

	// ---------------------------------------------------------------- the maths
	maths() {
		const g = S.grade, n = S.net.length;
		const out = [says('the grade of a reading r of the network θ (host.task, P4)')];
		out.push(block(mi('agreement'), mo('='), frac(row(mo('|'), mo('{'), mi('x'), mo(':'), mi('r'), mo('('), mi('x'), mo(')'), mo('='), mi('argmax'), mo('('), mi('f'), mo('('), mi('x'), mo(')'), mo(')'), mo('}'), mo('|')), mn(n)), mo('='), g[0] === 'refused' ? mt('refused', 'bad') : frac(mn(S.agree), mn(n))));
		out.push(block(mi('size'), mo('='), mt('the conditions in its rules: '), mn(g[0] === 'refused' ? '–' : g[1])));
		out.push(says('a decision list: the first rule that fires decides (Rivest 1987)'));
		out.push(block(mi('r'), mo('('), mi('x'), mo(')'), mo('='), sub2('k', 'j'), mt(', for the first j with '), sub2('c', 'j'), mo('('), mi('x'), mo(')')));
		return out;
	},
	code() { return { tabs: [{ id: 'reading', label: 'reading', text: S.text, lang: 'text' }], note: 'The reading as host.task grades it: one rule a line, if … / elif … / else, each giving a class by its number.' }; },
	focus() {},
	probe: () => ({ tab: S.tab, which: S.which, text: S.text, grade: S.grade, agree: S.agree, rules: S.rules, used: S.used, shown: S.shown, sel: S.sel }),

	// ---------------------------------------------------------------- its likeness: a lectern with cards
	emblem(W, node) {
		const wood = W.mat('lect-wood', () => W.wood(0.36, 0.24, 0.16), 1, 0.05);
		const post = B.MeshBuilder.CreateBox('emb-post', { width: 0.24, height: 1.4, depth: 0.24 }, W.scene); post.parent = node; post.position.y = 0.7; post.material = wood;
		const d = new B.TransformNode('emb-desk', W.scene); d.parent = node; d.position.y = 1.4; d.rotation.x = 0.9;
		const bd = B.MeshBuilder.CreateBox('emb-board', { width: 2, height: 1.4, depth: 0.08 }, W.scene); bd.parent = d; bd.position.y = 0.6; bd.material = wood;
		for (let j = 0; j < 3; j++) { const c = B.MeshBuilder.CreateBox('emb-card', { width: 1.7, height: 0.32, depth: 0.04 }, W.scene); c.parent = d; c.position.set(0, 1.05 - j * 0.42, -0.07); c.material = W.mat(`lect-k${j}`, (cc) => cc.cls[j], 1, 0.5); }
	},
};
const sub2 = (a, b) => { const e = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'msub'); e.append(mi(a), mi(b)); return e; };
