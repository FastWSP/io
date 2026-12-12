/* fastwsp.com lab, a system: the hash chain (LEDGER-HASH-CHAIN, LEDGER-REPLAY; Haber & Stornetta 1991). Six records of a
 * run's calls stand on a rail, each linked to the one before by the fingerprint (SHA-256) of its bytes; at the end, the
 * head, written down where others can see it. Change a score: its fingerprint changes, the next record no longer points
 * at it and the link snaps. Re-forge every record after it: the chain holds again, but the head is not the one that was
 * written down.
 *
 * The chain is the library's, from its npm package: the sealed records are measure.ledger's Ledger, each fingerprint
 * its sha256 and the break its firstBreak (13334780…, eee7ce33…, 5f07a111…, checked by the lab's test). A field is
 * "<name> <byte length>\n<value>\n", a record its kind, prev, streams and then its own fields; prev is the lower-case
 * hex SHA-256 of the previous record's whole bytes, the first one 64 zeros. What the library will not do, a forger's
 * edit, is done here: a record written again with another score, or another prev, in those same bytes, which the lab
 * checks against the library's own records whenever it seals.
 */
import { block, row, mi, mn, mo, mt, says, sub } from '../mathml.js';

const B = window.BABYLON;
const N = 6, GAP = 4.5, CW = 3.3, CH = 4.3;
const ZERO = '0'.repeat(64);
const enc = new TextEncoder();
const field = (n, v) => { const b = enc.encode(v); return [...enc.encode(`${n} ${b.length}\n`), ...b, 10]; };
const bytesOf = (r) => [...field('kind', 'call'), ...field('prev', r.prev), ...field('streams', '-'), ...field('n', r.n), ...field('score', r.score)];
// the library's measure.ledger, in this browser
const LG = () => S.ctx.fw.measure.ledger;
const sha = (bytes) => LG().sha256(new Uint8Array(bytes));
const xOf = (i) => (i - (N - 1) / 2) * GAP - 1.6;
const BEATS = [
	{ at: 0, label: 'the chain', say: '**Haber & Stornetta, 1991**: each record carries the **fingerprint** (SHA-256) of the one before it. fastwsp keeps every call of a run this way.' },
	{ at: 8, label: 'the head', say: 'The last fingerprint, **the head**, is written down where others can see it. Everything before it is now fixed: change anything, and some fingerprint changes.' },
	{ at: 14, label: 'an edit', say: 'One score changed, **102 → 999**: its fingerprint changes in **60 of 64 characters**, and the next record no longer points at it. **The chain breaks at record 3.**' },
	{ at: 22, label: 're-forged', say: 'A forger rewrites every record after it, and the links hold again. But the head is **not the one written down**: the edit is caught.' },
	{ at: 29, label: 'yours', say: 'Tap a record and turn its score; re-forge the rest if you like. The head will tell.' },
];
const DUR = 34;
const BOX = [-14.8, 0, 0.2, 17.2, 4.7, 1.8];  // what the camera keeps in view: the rail, the cards and the seal (measured)
const fresh = () => Array.from({ length: N }, (_, k) => ({ n: String(k), score: String(100 + k), prev: '' }));
const S = { recs: fresh(), orig: [], hash: [], sel: 2, head0: '', key: null, built: 0, busy: null };

export default {
	id: 'ledger', codes: ['LEDGER-HASH-CHAIN', 'LEDGER-REPLAY'], phi: Math.PI,
	name: 'append-only chained record', who: 'Haber & Stornetta 1991',
	headline: ['A chain of fingerprints.', 'Edit one, and it shows.'],
	lede: 'Six records of a run, each holding the fingerprint of the one before. Change a score and watch the link snap; re-forge the rest and the written-down head still gives it away.',
	idea: 'fastwsp\'s measure.ledger keeps a run as records, each one\'s prev the SHA-256 of the previous record\'s whole bytes (Haber & Stornetta 1991, later inside Bitcoin). first_break names the first record whose prev does not match; replay re-runs a session to identical bytes. Here the sealed chain, every fingerprint and the first break are the library\'s, run in this browser; only the forger\'s edits are written by the page, in the library\'s bytes.',
	mode: 'measure.ledger',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'LEDGER-HASH-CHAIN': 0, 'LEDGER-REPLAY': 14 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.cards = []; S.links = [];
		const { W } = ctx;
		const rail = B.MeshBuilder.CreateBox('rail', { width: N * GAP + 5, height: 0.3, depth: 1.6 }, W.scene);
		rail.parent = root; rail.position.set(1.2, 0.15, 1); rail.isPickable = false;
		rail.material = W.mat('rail', (c) => B.Color3.Lerp(c.ink, c.bg, W.dark ? 0.7 : 0.25), 1, 0.04);
		for (let i = 0; i < N; i++) {
			const card = B.MeshBuilder.CreatePlane(`record:${i}`, { width: CW, height: CH }, W.scene);
			card.parent = root; card.position.set(xOf(i), CH / 2 + 0.35, 1); card.metadata = { record: i };
			const tex = new B.DynamicTexture(`record-t:${i}`, { width: 512, height: 668 }, W.scene, true);
			const mat = new B.StandardMaterial(`record-m:${i}`, W.scene);
			mat.emissiveTexture = tex; mat.disableLighting = true; mat.backFaceCulling = false; mat.diffuseColor = B.Color3.Black();
			card.material = mat; W.glow.addExcludedMesh(card);
			const back = B.MeshBuilder.CreateBox(`record-back:${i}`, { width: CW + 0.16, height: CH + 0.16, depth: 0.1 }, W.scene);
			back.parent = root; back.position.set(xOf(i), CH / 2 + 0.35, 1.07); back.isPickable = false;
			back.material = W.mat('record-back', (c) => B.Color3.Lerp(c.ink, c.bg, 0.55), 1, 0.05); W.glow.addExcludedMesh(back);
			S.cards.push({ card, tex, back, k: 1 });
		}
		// a link between each record and the next: two rings through each other
		for (let i = 0; i < N - 1; i++) {
			const node = new B.TransformNode(`link:${i}`, W.scene); node.parent = root; node.position.set((xOf(i) + xOf(i + 1)) / 2, CH / 2 + 0.35, 1);
			const a = B.MeshBuilder.CreateTorus(`link-a:${i}`, { diameter: 0.9, thickness: 0.17, tessellation: 32 }, W.scene);
			a.parent = node; a.rotation.x = Math.PI / 2; a.scaling.x = 1.5; a.isPickable = false;
			const b = B.MeshBuilder.CreateTorus(`link-b:${i}`, { diameter: 0.9, thickness: 0.17, tessellation: 32 }, W.scene);
			b.parent = node; b.scaling.x = 1.5; b.isPickable = false;
			S.links.push({ node, a, b, open: 0, goal: 0 });
		}
		// the head, written down: a brass seal at the end of the rail
		const post = B.MeshBuilder.CreateCylinder('seal-post', { diameter: 0.25, height: 2.4 }, W.scene);
		post.parent = root; post.position.set(xOf(N - 1) + 4.2, 1.2, 1); post.isPickable = false;
		post.material = W.mat('brass', () => new B.Color3(0.72, 0.55, 0.26), 1, 0.12);
		S.seal = B.MeshBuilder.CreatePlane('seal', { width: 3.1, height: 2.0 }, W.scene);
		S.seal.parent = root; S.seal.position.set(xOf(N - 1) + 4.2, 3.4, 1); S.seal.metadata = { seal: true };
		S.sealTex = new B.DynamicTexture('seal-t', { width: 512, height: 330 }, W.scene, true);
		const sm = new B.StandardMaterial('seal-m', W.scene); sm.emissiveTexture = S.sealTex; sm.disableLighting = true; sm.backFaceCulling = false; sm.diffuseColor = B.Color3.Black();
		S.seal.material = sm; W.glow.addExcludedMesh(S.seal);
		if (!keep) { S.recs = fresh(); S.sel = 2; }
		S.ready = this.seal(ctx).then(() => this.sync(ctx));
	},
	exit() { S.root = null; S.cards = []; S.links = []; },

	// the original chain, sealed by the library: its records, their fingerprints, its head; and the page's way of writing
	// a record checked against them, byte for byte
	async seal() {
		const ledger = new (LG().Ledger)(), recs = fresh();
		for (const r of recs) ledger.append('call', [['n', r.n], ['score', r.score]]);
		const records = ledger.records;
		S.orig = records.map((b) => LG().sha256(b)); S.head0 = ledger.head;
		recs.forEach((r, i) => { r.prev = i ? S.orig[i - 1] : ZERO; });
		S.bytesSame = recs.every((r, i) => { const b = bytesOf(r); return b.length === records[i].length && b.every((x, j) => x === records[i][j]); });
		if (!S.recs[0].prev) S.recs.forEach((r, i) => { r.prev = recs[i].prev; });
	},
	// the chain as it stands: each record's fingerprint, and the first record whose prev does not match (the library's)
	async compute() {
		const records = S.recs.map((r) => new Uint8Array(bytesOf(r)));
		S.hash = records.map((b) => LG().sha256(b));
		S.brk = LG().firstBreak(records);
		S.head = S.hash[N - 1];
	},
	async sync(ctx) {
		if (!S.root) return;
		const ticket = {}; S.busy = ticket;
		await this.compute();
		if (S.busy !== ticket || !S.root) return;
		const { W } = ctx;
		S.cards.forEach((c, i) => this.drawCard(W, c, i));
		S.links.forEach((l, i) => { l.goal = S.brk === i + 1 ? 1 : 0; l.bad = S.brk != null && i + 1 >= S.brk; });
		this.drawSeal(W);
		this.syncKnobs();
		ctx.refresh();
	},
	drawCard(W, c, i) {
		const r = S.recs[i], g = c.tex.getContext(), w = 512, h = 668, dark = W.dark;
		const after = S.brk != null && i >= S.brk, edited = r.score !== String(100 + i), sel = i === S.sel;
		g.fillStyle = dark ? '#1c1a17' : '#fbf7ee'; g.fillRect(0, 0, w, h);
		g.fillStyle = sel ? '#e0952c' : dark ? '#3a342c' : '#d8cfbf'; g.fillRect(0, 0, w, 10);
		const ink = dark ? '#efe9df' : '#1d1a16', mute = dark ? '#9a9288' : '#857c70', amber = dark ? '#f0a64a' : '#b8650f', coral = dark ? '#ff7a6b' : '#c8412f';
		g.textBaseline = 'alphabetic';
		g.font = "600 26px Inter, system-ui, sans-serif"; g.fillStyle = mute; g.fillText(`RECORD ${i} · call`, 30, 58);
		g.font = "600 60px 'Space Grotesk', Inter, sans-serif"; g.fillStyle = ink; g.fillText(`n ${r.n}`, 30, 136);
		g.fillStyle = edited ? amber : ink; g.fillText(`score ${r.score}`, 30, 206);
		// prev: what this record says the one before was
		const prevOk = i === 0 ? r.prev === ZERO : r.prev === S.hash[i - 1];
		g.font = "600 24px Inter, system-ui, sans-serif"; g.fillStyle = mute; g.fillText('prev', 30, 262);
		g.font = "500 27px ui-monospace, Menlo, monospace"; g.fillStyle = prevOk ? ink : coral;
		g.fillText(`${r.prev.slice(0, 20)}…`, 100, 262);
		if (!prevOk) { g.font = "600 24px Inter, system-ui, sans-serif"; g.fillText('✗ does not match', 30, 298); }
		// its own fingerprint, 4 rows of 16; characters that differ from the sealed chain in amber
		g.font = "600 24px Inter, system-ui, sans-serif"; g.fillStyle = mute; g.fillText('fingerprint  SHA-256', 30, 352);
		g.font = "500 36px ui-monospace, Menlo, monospace";
		const hx = S.hash[i] || '', o = S.orig[i] || '';
		for (let row0 = 0; row0 < 4; row0++) for (let k = 0; k < 16; k++) {
			const j = row0 * 16 + k, ch = hx[j] || '';
			g.fillStyle = ch !== o[j] ? amber : ink;
			g.fillText(ch, 30 + k * 28.5, 408 + row0 * 52);
		}
		if (after) { g.fillStyle = dark ? 'rgba(28,26,23,0.55)' : 'rgba(251,247,238,0.55)'; g.fillRect(0, 12, w, h - 12); g.fillStyle = coral; g.fillRect(0, h - 14, w, 14); }
		c.tex.update();
		c.back.material = sel ? W.mat('record-sel', (cc) => cc.amber, 1, 0.6) : W.mat('record-back', (cc) => B.Color3.Lerp(cc.ink, cc.bg, 0.55), 1, 0.05);
	},
	drawSeal(W) {
		const g = S.sealTex.getContext(), w = 512, h = 330, ok = S.head === S.head0, dark = W.dark;
		const grad = g.createLinearGradient(0, 0, w, h);
		grad.addColorStop(0, dark ? '#c39a4c' : '#e6c785'); grad.addColorStop(1, dark ? '#80602a' : '#b0843d');
		g.fillStyle = grad; g.fillRect(0, 0, w, h);
		g.fillStyle = '#2b1b07'; g.font = "600 30px Inter, system-ui, sans-serif"; g.fillText('THE HEAD, WRITTEN DOWN', 28, 52);
		g.font = "600 44px ui-monospace, Menlo, monospace"; g.fillText(`${S.head0.slice(0, 16)}`, 28, 122); g.fillText(`${S.head0.slice(16, 32)}…`, 28, 172);
		g.font = "600 30px Inter, system-ui, sans-serif"; g.fillStyle = ok ? '#2b1b07' : '#8f1d10';
		g.fillText(ok ? 'the chain\'s head: the same ✓' : `the chain's head: ${S.head.slice(0, 8)}… ✗`, 28, 248);
		g.fillText(ok ? '' : 'it is not the one written down', 28, 290);
		S.sealTex.update();
	},
	frame(dt, ctx) {
		if (!S.root) return;
		const k = 1 - Math.exp(-dt * 6);
		for (const l of S.links) {
			l.open += (l.goal - l.open) * k;
			l.a.position.x = -0.55 * l.open; l.b.position.x = 0.55 * l.open; l.b.position.y = -0.6 * l.open; l.b.rotation.z = 0.7 * l.open;
			const m = l.bad && l.goal ? 'link-broken' : l.bad ? 'link-after' : 'link';
			l.a.material = l.b.material = m === 'link-broken' ? ctx.W.mat('link-broken', (c) => c.coral, 1, 0.6) : m === 'link-after' ? ctx.W.mat('link-after', (c) => c.faint, 1, 0.1) : ctx.W.mat('link', () => new B.Color3(0.86, 0.66, 0.3), 1, 0.25);
		}
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const st = t < 14 ? 'sealed' : t < 22 ? 'edit' : t < 29 ? 'forged' : 'yours';
		if (st === S.key) return;
		S.key = st;
		S.recs = fresh(); S.sel = 2;
		const go = async () => {
			await S.ready; await this.seal();
			if (st !== 'sealed') S.recs[2].score = '999';
			if (st === 'forged' || st === 'yours') await this.reforge(2);
			await this.sync(ctx);
		};
		go();
	},
	// rewrite every prev after record i with the chain as it now stands
	async reforge(i) {
		for (let j = i + 1; j < N; j++) S.recs[j].prev = sha(bytesOf(S.recs[j - 1]));
	},
	// the camera: the chain from its first record, receding toward the seal; then round to the seal's side for the head;
	// close on the edit; on the seal when the forgery is checked; and square on for your turn
	pose(t, ctx) {
		const W = ctx.W, sway = 0.06 * Math.sin(t * 0.2);
		// on a tall screen the camera looks further down the chain, so the chain fills the height instead of a strip
		const ob = 0.62 + 0.6 * W.tall();
		const pair = (a, b) => [xOf(a) - CW / 2 - 0.6, 0, 0.2, xOf(b) + CW / 2 + 0.6, CH + 0.6, 1.8];
		const shots = [
			[0, () => W.frame(-Math.PI / 2 - ob + sway, 1.3, BOX)],
			[8, () => W.frame(-Math.PI / 2 + ob - 0.05 + sway, 1.32, BOX)],
			[14, () => W.frame(-Math.PI / 2 - 0.2, 1.42, pair(2, 3), 0.96)],
			[22, () => W.frame(-Math.PI / 2 + 0.35, 1.38, [xOf(N - 2) - CW / 2 - 0.4, 0, 0.2, BOX[3], CH + 0.6, 1.8], 0.96)],
			[29, () => W.frame(-Math.PI / 2 + sway, 1.36, BOX)],
		];
		let k = 0;
		while (k + 1 < shots.length && t >= shots[k + 1][0]) k++;
		const now = shots[k][1]();
		if (k === 0) return now;
		const u = Math.min(1, (t - shots[k][0]) / 2.5);
		return W.mix(shots[k - 1][1](), now, u * u * (3 - 2 * u));
	},
	poses: {
		Chain: (ctx) => ctx.W.frame(-Math.PI / 2, 1.36, BOX, 0.94),
		Record: (ctx) => ({ alpha: -Math.PI / 2, beta: 1.5, radius: ctx.W.fitRadius(GAP + 2.4, CH + 1.2), target: [xOf(S.sel), CH / 2 + 0.35, 1] }),
		Head: (ctx) => ({ alpha: -Math.PI / 2 + 0.15, beta: 1.45, radius: ctx.W.fitRadius(GAP + 5, CH + 1.4), target: [xOf(N - 1) + 2.2, CH / 2 + 0.4, 1] }),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const recG = ctx.group(box, 'the record <b>tap one</b>');
		const rec = ctx.choices(recG, { items: S.recs.map((_, i) => [i, String(i), `record ${i}`]), value: S.sel, onpick: (v) => { S.sel = +v; this.sync(ctx); } });
		const score = ctx.range(recG, { label: 'score', min: 0, max: 999, value: +S.recs[S.sel].score, def: 100 + S.sel, title: 'Change this record\'s score: its fingerprint changes',
			show: (v) => `score ${v}`, short: (v) => String(v), oninput: (v) => { S.recs[S.sel].score = String(v); this.sync(ctx); } });
		const acts = ctx.group(box, 'a forger <b>and the truth</b>');
		ctx.button(acts, 're-forge the rest', async () => { await this.reforge(S.brk != null ? S.brk - 1 : S.sel); this.sync(ctx); }, 'Rewrite every prev after the break, so the links hold again');
		ctx.button(acts, 'as written', async () => { S.recs = fresh(); await this.seal(); this.sync(ctx); }, 'Every record back as it was sealed');
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'the chain <b>first_break · head</b>').append(read);
		S.knobs = { rec, score, read };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K) return;
		K.rec.set(S.sel); K.score.set(+S.recs[S.sel].score);
		const diff = (S.hash[S.sel] || '').split('').filter((ch, j) => ch !== (S.orig[S.sel] || '')[j]).length;
		K.read.innerHTML = [
			`record ${S.sel}: fingerprint <b>${(S.hash[S.sel] || '').slice(0, 12)}…</b>${diff ? ` · <b class="bad">${diff} of 64</b> characters changed` : ''}`,
			S.brk == null ? 'every link holds' : `<b class="bad">first break: record ${S.brk}</b> (its prev is not the fingerprint before it)`,
			S.head === S.head0 ? `the head: <b>${S.head0.slice(0, 12)}…</b>, as written down ✓` : `<b class="bad">the head ${(S.head || '').slice(0, 12)}… is not the one written down</b>`,
		].join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.record != null) { const r = S.recs[md.record]; return `<b>record ${md.record}</b>: n ${r.n}, score ${r.score}<br>fingerprint ${(S.hash[md.record] || '').slice(0, 24)}…<br><span>tap: choose it, then turn its score</span>`; }
		if (md.seal) return `<b>the head, written down</b>: ${S.head0.slice(0, 24)}…<br>the chain's head now: ${(S.head || '').slice(0, 24)}…`;
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		if (md.record != null) { S.sel = md.record; this.sync(ctx); }
	},

	// ---------------------------------------------------------------- the maths and the code
	maths() {
		const i = S.sel, r = S.recs[i];
		const out = [says('a field')];
		out.push(block(mt('name'), mo('␣'), mt('length'), mo('↵'), mt('value'), mo('↵')));
		out.push(says(`record ${i}, its bytes`));
		out.push(block(mt(`kind call · prev ${r.prev.slice(0, 8)}… · streams - · n ${r.n} · score ${r.score}`)));
		out.push(says('its fingerprint, and the link'));
		out.push(block(sub(mi('h'), mn(i)), mo('='), mi('SHA256'), mo('('), mt(`record ${i}`), mo(')'), mo('='), mt(`${(S.hash[i] || '').slice(0, 10)}…`)));
		out.push(block(sub(mi('prev'), mn(i + 1)), mo(S.brk === i + 1 ? '≠' : '='), sub(mi('h'), mn(i))));
		out.push(says('the head'));
		out.push(block(sub(mi('h'), mn(N - 1)), mo(S.head === S.head0 ? '=' : '≠'), mt(`${S.head0.slice(0, 10)}… (written down)`)));
		return out;
	},
	code() {
		const lines = S.recs.map((r, i) => `# record ${i}\nkind 4\ncall\nprev 64\n${r.prev}\nstreams 1\n-\nn ${r.n.length}\n${r.n}\nscore ${r.score.length}\n${r.score}\n# SHA-256: ${S.hash[i] || ''}`);
		return { tabs: [{ id: 'bytes', label: 'bytes', text: lines.join('\n\n'), lang: 'text' }], note: 'Each record\'s bytes as fastwsp writes them (measure.ledger), and its SHA-256 by the library\'s sha256, in this browser.' };
	},
	focus() {},
	probe: () => ({ sel: S.sel, scores: S.recs.map((r) => r.score), hash: S.hash.map((h) => h.slice(0, 8)), brk: S.brk, head: (S.head || '').slice(0, 8), head0: S.head0.slice(0, 8), same: S.head === S.head0, bytesSame: S.bytesSame,
		changed: (S.hash[S.sel] || '').split('').filter((ch, j) => ch !== (S.orig[S.sel] || '')[j]).length }),

	// ---------------------------------------------------------------- its likeness: three links
	emblem(W, node) {
		const m = W.mat('link', () => new B.Color3(0.86, 0.66, 0.3), 1, 0.25);
		for (let i = 0; i < 3; i++) {
			const t = B.MeshBuilder.CreateTorus(`emb-link:${i}`, { diameter: 1.1, thickness: 0.22, tessellation: 32 }, W.scene);
			t.parent = node; t.position.set(-1.2 + i * 1.2, 1.2, 0); t.scaling.x = 1.4; t.material = m;
			if (i % 2) t.rotation.x = Math.PI / 2; else t.rotation.z = 0;
			t.rotation.y = i % 2 ? 0 : 0; t.rotation.x = i % 2 ? 0 : Math.PI / 2;
		}
	},
};
