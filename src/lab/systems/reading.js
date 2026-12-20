/* fastwsp.com lab, a system: ask the text a question (LEX-SPLIT, LEX-PORTER, LEX-HASHING, VEC-INT8, RANK-BM25; Porter
 * 1980, Weinberger et al. 2009, Dettmers et al. 2022, Robertson & Zaragoza 2009). The home page's text, the same steps
 * the home page's tool runs (src/text/text.js), set out in a reading room: each sentence a card on a long table, its
 * words stemmed, hashed into signed slots and held as int8 vectors, a carpet on the floor in front with a row a sentence
 * and a column a slot; and at the table's edge a ruler for each sentence, risen by its BM25 score for the question, or
 * hanging below the edge when the question's words are too common in the text to count for it.
 */
import { block, row, mi, mn, mo, mt, says, frac, sub, op } from '../mathml.js';
import { tag } from './kit.js';
import { run, programs, SAMPLE, QUESTION, PLACES } from '../../text/text.js';
import SPLITTER from '../../../examples/data/lex-splitter.txt?raw';
import PORTER from '../../../examples/data/lex-porter-1980.txt?raw';

const B = window.BABYLON;
const RULES = { splitter: SPLITTER, porter: PORTER };
const QUESTIONS = [['agree', 'why agree?', QUESTION], ['split', 'what splits?', 'What splits the inputs into boxes?'],
	['parity', 'compute parity?', 'How does the network compute parity?'], ['flip', 'flip a decision?', 'Which weight can flip a decision?']];
const K1S = [['1/2', '1/2'], ['6/5', '6/5'], ['2', '2']], BS = [['0', '0'], ['3/4', '3/4'], ['1', '1']], SLOTS = [['64', '64'], ['256', '256'], ['1024', '1024']];
const GAP = 3.7, CW = 3.3, TOP = 3.2, SCALE = 1.2, CARPET = 27, ROW = 0.62;
const BEATS = [
	{ at: 0, label: 'the text', say: '**Split** (LEX-SPLIT): the text cut into its eight sentences, each a card, by fixed rules the caller hands in. fastwsp holds no language.' },
	{ at: 7, label: 'stems', say: '**Porter, 1980**: each word cut to its stem by suffix rules read as a value: “agrees” and “agree” are both **agre**, “machines” is **machin**.' },
	{ at: 14, label: 'slots', say: '**Weinberger et al., 2009**: each stem hashed by FNV-1a to one of 64 slots, with a sign. A sentence becomes a row on the carpet.' },
	{ at: 20, label: 'int8', say: '**Dettmers et al., 2022**: each row held as whole numbers from −127 to 127 and one exact scale: the taller the tile, the more it counts.' },
	{ at: 26, label: 'BM25', say: '**Robertson & Zaragoza, 2009**: every sentence scored for the question. The fourth rises: it alone holds **two**, **machin** and **agre**.' },
	{ at: 32, label: 'common words', say: '**a** is in seven of the eight sentences: it counts **against** each that holds it, so they hang below the edge. **weight**, in four of eight, counts nothing.' },
	{ at: 38, label: 'b = 0', say: 'With **b = 0** a sentence\'s length no longer counts: the second, third, sixth and eighth now **tie**.' },
	{ at: 43, label: 'yours', say: 'Ask your own question; turn k1 and b; choose the slots.' },
];
const DUR = 48;
const S = { q: 'agree', mine: null, k1: '6/5', b: '3/4', slots: 64, stage: 4, sel: -1, key: null };
const stateAt = (t) => ({ stage: t < 7 ? 0 : t < 14 ? 1 : t < 20 ? 2 : t < 26 ? 3 : 4, b: t >= 38 && t < 43 ? '0' : '3/4', sel: t >= 7 && t < 14 ? 3 : -1, q: 'agree', k1: '6/5', slots: 64 });
const words = (s, n) => { const w = s.split(/\s+/); return w.length > n ? `${w.slice(0, n).join(' ')}…` : s; };
const score = (s) => Number(s) / 2 ** PLACES;

export default {
	id: 'reading', codes: ['RANK-BM25', 'LEX-SPLIT', 'LEX-PORTER', 'LEX-HASHING', 'VEC-INT8'], phi: (75 * Math.PI) / 180, ring: 88,
	name: 'ask the text a question', who: 'Porter 1980 · Robertson & Zaragoza 2009',
	headline: ['Ask the text', 'a question.'],
	lede: 'The home page\'s text, a card for each sentence: its words stemmed, hashed and held as small whole numbers on the carpet, and each card\'s ruler raised by its BM25 score for the question, or hanging below the table where the question\'s words are too common to count.',
	idea: 'What the home page\'s tool runs, set out to see. fastwsp holds no language: the splitter\'s rules and Porter\'s suffix rules of 1980 are values the caller hands in. The stems are hashed into signed slots (the hashing trick, on FNV-1a) and each sentence held as an int8 vector with one exact scale; and the sentences are scored for a question by BM25 as Robertson & Zaragoza (2009) give it, the logarithm in base 2, each term floored at 2^-16, from a collection that keeps counts and nothing else.',
	mode: 'ground.lex · ground.vec · measure.rank',
	dur: DUR,
	starts: { 'LEX-SPLIT': 0, 'LEX-PORTER': 7, 'LEX-HASHING': 14, 'VEC-INT8': 20, 'RANK-BM25': 26 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.parts = null; S.carpet = null; S.built = null;
		if (!keep) Object.assign(S, stateAt(this.starts[code] || 0), { mine: null });
		const { W } = ctx;
		const wood = W.mat('read-wood', () => W.wood(0.42, 0.3, 0.2), 1, 0.05);
		S.wood = wood;
		// the long table, its top at TOP, its front edge at z = 0
		const n = 8, len = n * GAP + 1.2;
		const top = B.MeshBuilder.CreateBox('read-top', { width: len, height: 0.22, depth: 3 }, W.scene);
		top.parent = root; top.position.set(0, TOP - 0.11, 1.5); top.material = wood; top.isPickable = false;
		for (const x of [-len / 2 + 0.5, len / 2 - 0.5]) for (const z of [0.4, 2.6]) {
			const leg = B.MeshBuilder.CreateBox('read-leg', { width: 0.3, height: TOP - 0.2, depth: 0.3 }, W.scene);
			leg.parent = root; leg.position.set(x, (TOP - 0.2) / 2, z); leg.material = wood; leg.isPickable = false;
		}
		this.sync(ctx);
	},
	exit() { S.root = null; S.parts = null; S.carpet = null; S.built = null; },

	// the steps, through the library: the same pipeline as the home page's tool, every sentence ranked; and, for the
	// best, each asked term's part of its score, from a collection of the same sentences
	sync(ctx) {
		const { fw } = ctx;
		S.question = S.q === 'yours' ? (S.mine ?? QUESTION) : QUESTIONS.find(([k]) => k === S.q)[2];
		let r;
		try { r = run(fw, RULES, { text: SAMPLE, question: S.question, slots: S.slots, top: 8, k1: S.k1, b: S.b }); S.err = null; }
		catch (e) { S.err = e.message || String(e); return; }
		S.r = r;
		S.score = new Array(r.sentences.length).fill(0n);
		for (const [i, s] of r.ranked) S.score[i] = BigInt(s);
		S.best = r.ranked[0] ? r.ranked[0][0] : -1;
		const { Collection } = fw.measure.rank;
		const distinct = [...new Set(r.stems.flat())], index = new Map(distinct.map((s, i) => [s, i]));
		const terms = r.stems.map((s) => s.map((w) => index.get(w)));
		const c = new Collection();
		for (const t of terms) c.add(t);
		S.N = c.documents; S.L = c.length;
		S.asked = r.asked.map((w) => ({ w, n: c.containing(index.get(w)) }));
		S.parts = S.best >= 0 && S.score[S.best] !== undefined ? r.asked.map((w) => [w, terms[S.best].filter((t) => t === index.get(w)).length, c.bm25([index.get(w)], terms[S.best], S.k1, S.b, PLACES)]) : [];
		c.free();
		this.draw(ctx.W);
	},
	draw(W) {
		if (!S.root || !S.r) return;
		const r = S.r, n = r.sentences.length, x0 = -((n - 1) * GAP) / 2;
		if (S.built) S.built.dispose(false, true);
		const P0 = new B.TransformNode('read', W.scene); P0.parent = S.root; S.built = P0;
		const ink = W.C.ink;
		// the cards, standing on the table, each its number and first words; the chosen one in amber, its stems below it
		r.sentences.forEach((s, i) => {
			const x = x0 + i * GAP;
			const card = B.MeshBuilder.CreateBox(`read-card:${i}`, { width: CW, height: 2.1, depth: 0.08 }, W.scene);
			card.parent = P0; card.position.set(x, TOP + 1.05, 1.6); card.rotation.x = -0.12; card.metadata = { card: i };
			card.material = i === S.sel ? W.mat('read-sel', (c) => c.amber, 1, 0.45) : W.mat('read-paper', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.78 : 0.03), 1, W.dark ? 0.25 : 0.45);
			const on = W.dark || i === S.sel ? W.C.bg : ink;
			W.label(`${i + 1}`, 0.56, on, card, new B.Vector3(-CW / 2 + 0.22, 0.62, -0.06), { mono: true });
			const ws = s.split(/\s+/), lines = [];
			for (const w of ws) { if (!lines.length || lines.at(-1).length + w.length > 17) lines.push(w); else lines[lines.length - 1] += ` ${w}`; }
			lines.slice(0, 4).forEach((l, k) => W.label(k === 3 && lines.length > 4 ? `${l}…` : l, 0.3, on, card, new B.Vector3(-CW / 2 + 0.22, 0.2 - k * 0.36, -0.06)));
		});
		if (S.stage >= 1 && S.sel >= 0) tag(W, `${S.sel + 1}: ${r.stems[S.sel].join(' · ')}`, 0.52, W.C.amber, P0, new B.Vector3(0, TOP + 3.1, 1.5));
		// the rulers at the table's edge: up for a score above 0, down for one below, a flat mark at 0
		if (S.stage >= 4) r.sentences.forEach((_, i) => {
			const v = score(S.score[i]), h = Math.max(0.04, Math.abs(v) * SCALE), x = x0 + i * GAP;
			const bar = B.MeshBuilder.CreateBox(`read-bar:${i}`, { width: 1.2, height: h, depth: 0.6 }, W.scene);
			bar.parent = P0; bar.position.set(x, v >= 0 ? TOP + h / 2 : TOP - h / 2, -0.5); bar.metadata = { bar: i };
			bar.material = v > 0 ? W.mat('read-up', (c) => c.amber, 1, 0.55) : v < 0 ? W.mat('read-down', (c) => c.coral, 1, 0.4) : W.mat('read-zero', (c) => c.mute, 1, 0.3);
			tag(W, v.toFixed(2), 0.52, v < 0 ? W.C.coral : ink, P0, new B.Vector3(x, v >= 0 ? TOP + h + 0.5 : TOP - h - 0.45, -0.9));
		});
		// the question above it all, and the stems it asks
		tag(W, `“${S.question}”`, 0.8, ink, P0, new B.Vector3(0, TOP + 6.0, 1.5));
		if (S.stage >= 4) tag(W, S.asked.map(({ w, n: k }) => `${w} ${k}/${S.N}`).join('  ·  '), 0.48, W.C.mute, P0, new B.Vector3(0, TOP + 5.1, 1.5), { mono: true });
		this.drawCarpet(W);
		const left = x0 - CW / 2 - 1, right = -x0 + CW / 2 + 1;
		S.box = [Math.min(left, -CARPET / 2 - 1.4), 0, -2.6 - n * ROW - 0.6, Math.max(right, CARPET / 2 + 0.6), TOP + 6.4, 3.2];
	},
	// the carpet: a row a sentence, a column a slot, a tile's height its int8 code's size, amber for + and green for −
	drawCarpet(W) {
		if (S.carpet) { S.carpet.dispose(false, true); S.carpet = null; }
		if (S.stage < 2) return;
		const r = S.r, n = r.sentences.length, m = r.slots, cell = CARPET / m;
		const node = new B.TransformNode('read-carpet', W.scene); node.parent = S.built; S.carpet = node;
		const mesh = B.MeshBuilder.CreateBox('read-tiles', { width: cell * 0.86, height: 1, depth: ROW * 0.82 }, W.scene);
		mesh.parent = node;
		const mtl = new B.StandardMaterial('read-tiles-m', W.scene); mtl.specularColor = B.Color3.Black(); mtl.emissiveColor = new B.Color3(0.22, 0.22, 0.22); mesh.material = mtl;
		W.glow.addExcludedMesh(mesh);
		const mats = new Float32Array(n * m * 16), cols = new Float32Array(n * m * 4);
		const C = W.C, faint = B.Color3.Lerp(C.bg, C.ink, W.dark ? 0.16 : 0.1);
		for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
			const v = r.codes[i * m + j], k = i * m + j;
			const h = S.stage >= 3 ? 0.03 + (Math.abs(v) / 127) * 0.9 : v ? 0.1 : 0.03;
			B.Matrix.Scaling(1, h, 1).multiply(B.Matrix.Translation(-CARPET / 2 + (j + 0.5) * cell, h / 2, -2.6 - i * ROW)).copyToArray(mats, k * 16);
			const c = !v ? faint : v > 0 ? C.amber : C.good;
			const lit = S.sel < 0 || S.sel === i;
			const cc = lit ? c : B.Color3.Lerp(c, C.bg, 0.6);
			cols.set([cc.r, cc.g, cc.b, 1], k * 4);
		}
		mesh.thinInstanceSetBuffer('matrix', mats, 16, true);
		mesh.thinInstanceSetBuffer('color', cols, 4, true);
		mesh.thinInstanceEnablePicking = true;
		mesh.metadata = { tile: true };
		for (let i = 0; i < n; i++) W.label(`${i + 1}`, 0.34, C.mute, node, new B.Vector3(-CARPET / 2 - 0.7, 0.05, -2.6 - i * ROW - 0.1), { mono: true });
		tag(W, `${m} slots · int8, one scale a row`, 0.38, C.mute, node, new B.Vector3(0, 0.3, -2.6 - n * ROW - 0.5));
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const st = stateAt(t), key = JSON.stringify(st);
		if (key === S.key) return;
		S.key = key; Object.assign(S, st);
		this.sync(ctx);
		this.syncKnobs();
	},
	pose(t, ctx) {
		const k = ctx.W.tall();
		return ctx.W.frame(-Math.PI / 2 + 0.12 * Math.sin(t * 0.15) + 0.6 * k, 1.02 - 0.2 * k, S.box || [-17, 0, -8, 17, 9, 3.2]);
	},
	poses: {
		All: (ctx) => ctx.W.frame(-Math.PI / 2, 1.0, S.box, 0.94),
		Table: (ctx) => ctx.W.frame(-Math.PI / 2, 1.18, [-16, 0.5, -1.2, 16, TOP + 6, 3], 0.94),
		Carpet: (ctx) => ctx.W.frame(-Math.PI / 2, 0.55, [-CARPET / 2 - 1.2, 0, -2.6 - 8 * ROW - 0.4, CARPET / 2 + 0.4, 1, -2.2], 0.94),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const pick = (f) => (v) => { f(v); S.stage = 4; this.sync(ctx); this.syncKnobs(true); };
		const q = ctx.choices(box, { label: 'the question', items: [...QUESTIONS.map(([k, l, t]) => [k, l, t]), ['yours', 'yours', 'Type your own']], value: S.q, onpick: pick((v) => { S.q = v; if (v === 'yours' && S.mine == null) S.mine = S.question; }) });
		const cap = ctx.group(box, 'yours <b>any question</b>');
		const input = ctx.el('input', { type: 'text', className: 'question', spellcheck: false, value: S.question });
		input.setAttribute('aria-label', 'your question');
		input.addEventListener('input', () => { ctx.touch(); S.q = 'yours'; S.mine = input.value; S.stage = 4; this.sync(ctx); this.syncKnobs(); ctx.refresh(); });
		cap.append(input);
		const k1 = ctx.choices(box, { label: 'k1 <b>how soon a word saturates</b>', items: K1S, value: S.k1, onpick: pick((v) => { S.k1 = v; }) });
		const b = ctx.choices(box, { label: 'b <b>how much length counts</b>', items: BS, value: S.b, onpick: pick((v) => { S.b = v; }) });
		const slots = ctx.choices(box, { label: 'slots <b>for the carpet</b>', items: SLOTS, value: String(S.slots), onpick: pick((v) => { S.slots = +v; }) });
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'the scores <b>measure.rank, at 2^-16</b>').append(read);
		S.knobs = { q, input, k1, b, slots, read };
		this.syncKnobs(true);
	},
	syncKnobs(text = false) {
		const K = S.knobs; if (!K) return;
		K.q.set(S.q); K.k1.set(S.k1); K.b.set(S.b); K.slots.set(String(S.slots));
		if (text || document.activeElement !== K.input) K.input.value = S.question;
		if (S.err) { K.read.innerHTML = `<b class="bad">stopped</b>: ${S.err}`; return; }
		const up = S.score.filter((s) => s > 0n).length;
		K.read.innerHTML = [
			S.best >= 0 && S.score[S.best] > 0n ? `best: sentence <b>${S.best + 1}</b>, ${score(S.score[S.best]).toFixed(4)}` : '<b class="bad">no sentence scores above 0</b>',
			`${up} of ${S.score.length} above 0 · N ${S.N}, average length ${(S.L / S.N).toFixed(2)}`,
			'<span>tap a card: its stems and its row on the carpet</span>',
		].join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.card != null || md.bar != null) {
			const i = md.card ?? md.bar;
			return `sentence ${i + 1}: “${words(S.r.sentences[i], 14)}”<br>BM25 <b class="${S.score[i] < 0n ? 'bad' : ''}">${score(S.score[i]).toFixed(4)}</b> · ${S.score[i]} at 2^-16<br><span>tap: its stems and its row</span>`;
		}
		if (md.tile && p.thinInstanceIndex >= 0) {
			const k = p.thinInstanceIndex, m = S.r.slots, i = Math.floor(k / m), j = k % m;
			const [mm, e] = S.r.scales[i];
			return `sentence ${i + 1}, slot ${j}: code <b>${S.r.codes[k]}</b>, of −127 to 127<br>its row's scale ${mm}·2<sup>${e}</sup>, so the slot holds ${S.r.codes[k]} × ${mm}·2<sup>${e}</sup>`;
		}
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		const i = md.card ?? md.bar;
		if (i != null) { ctx.touch(); S.sel = S.sel === i ? -1 : i; S.stage = 4; this.draw(ctx.W); this.syncKnobs(); }
	},

	// ---------------------------------------------------------------- the maths
	maths() {
		if (S.err || !S.r) return [says(S.err ? `stopped: ${S.err}` : '')];
		const out = [says('BM25 of a sentence D for the question Q (Robertson & Zaragoza 2009, eq. 3.15), the logarithm in base 2')];
		out.push(block(mi('score'), mo('('), mi('D'), mo(')'), mo('='), m_sum(), mo('⌊'), sup2(mn(2), mn(PLACES)), mo('·'), sub(mi('w'), mi('t')), mo('⌋')));
		out.push(block(sub(mi('w'), mi('t')), mo('='), sub(op('log'), mn(2)), frac(row(mi('N'), mo('−'), sub(mi('n'), mi('t')), mo('+'), mn('0.5')), row(sub(mi('n'), mi('t')), mo('+'), mn('0.5'))), mo('·'), sub(mi('s'), mi('t'))));
		out.push(block(sub(mi('s'), mi('t')), mo('='), frac(mi('tf'), row(sub(mi('k'), mn(1)), mo('·'), mi('ℓ'), mo('+'), mi('tf')))));
		out.push(block(mi('ℓ'), mo('='), mn(1), mo('−'), mi('b'), mo('+'), mi('b'), mo('·'), frac(mi('dl'), mi('avdl'))));
		out.push(block(mi('N'), mo('='), mn(S.N), mt(',  '), mi('avdl'), mo('='), frac(mn(S.L), mn(S.N)), mt(',  '), sub(mi('k'), mn(1)), mo('='), mn(S.k1), mt(',  '), mi('b'), mo('='), mn(S.b)));
		if (S.best >= 0) {
			out.push(says(`sentence ${S.best + 1}, the best, term by term: n, the sentences that hold it; tf, its count here; then 2^16 · w, floored`));
			for (const [k, [w, tf, v]] of S.parts.entries()) out.push(block(mt(w), mt(`  n ${S.asked[k].n}, tf ${tf}  `), mo(k ? (+v < 0 ? '−' : '+') : +v < 0 ? '−' : ''), mn(String(v).replace('-', ''))));
			out.push(block(mi('score'), mo('='), mn(S.score[S.best])));
		}
		return out;
	},
	code() { return { ...programs({ question: S.question, slots: S.slots }), note: 'The home page\'s programs for this question and these slots: each prints the three lines its tool prints, with k1 6/5 and b 3/4 as it runs them.' }; },
	focus() {},
	probe: () => ({ question: S.question, k1: S.k1, b: S.b, slots: S.slots, stage: S.stage, sel: S.sel, asked: S.asked, ranked: S.r ? S.r.ranked : null, digest: S.r ? S.r.digest : null, parts: S.parts, err: S.err, N: S.N, L: S.L }),

	// ---------------------------------------------------------------- its likeness: a table with rulers, one risen
	emblem(W, node) {
		const wood = W.mat('read-wood', () => W.wood(0.42, 0.3, 0.2), 1, 0.05);
		const t = B.MeshBuilder.CreateBox('emb-read-top', { width: 2.6, height: 0.14, depth: 1 }, W.scene); t.parent = node; t.position.y = 0.9; t.material = wood;
		for (const x of [-1.1, 1.1]) { const l = B.MeshBuilder.CreateBox('emb-read-leg', { width: 0.12, height: 0.9, depth: 0.12 }, W.scene); l.parent = node; l.position.set(x, 0.45, 0); l.material = wood; }
		[[-0.8, 0.5, 'read-down', (c) => c.coral, -1], [0, 1.3, 'read-up', (c) => c.amber, 1], [0.8, 0.35, 'read-down', (c) => c.coral, -1]].forEach(([x, h, key, col, s]) => {
			const b = B.MeshBuilder.CreateBox('emb-read-bar', { width: 0.4, height: h, depth: 0.3 }, W.scene); b.parent = node; b.position.set(x, 0.97 + (s * h) / 2, -0.55); b.material = W.mat(key, col, 1, s > 0 ? 0.55 : 0.4);
		});
	},
};
const m_sum = () => { const u = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'munder'); u.append(mo('∑'), row(mi('t'), mo('∈'), mi('Q'))); return u; };
const sup2 = (a, b) => { const e = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'msup'); e.append(a, b); return e; };
