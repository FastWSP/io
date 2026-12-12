/* fastwsp.com lab, a system: the optimizer's curse (STAT-OPTIMIZERS-CURSE, CHOOSE-BEST-OF-K, STAT-STANDARD-ERROR; Smith &
 * Winkler 2006). k candidates, every one truly right on 80 of 100 items, are each measured on m items; the best measured
 * is kept. Trial after trial its measured score lands above 80: the gain came from choosing, not from the candidate.
 * Measured again on fresh items, it falls back to 80.
 *
 * The draws are fastwsp's own (src/measure/stat.rs, selection_gain): one stream "stat.selection" whose counter runs
 * across trials, then candidates, then items; an item is right when below(q) < a for p = a/q. The library's
 * measure.stat.selectionGain gives the gain over all the trials at once; the place shows them one by one, so the same
 * draws run here (SplitMix64 after Steele, Lea & Flood, the name hashed after Fowler, Noll & Vo), and when the last
 * trial is in, the page's gain is set beside the library's, computed in this browser (k = 10, p = 4/5, m = 100, 2000
 * trials, seed 7: 747/12500 in both). SE is the library's measure.stat.se. The fresh re-measure is the lab's own
 * illustration, from a stream of its own ("lab.fresh").
 */
import { block, row, mi, mn, mo, mt, says, sub, frac, paren } from '../mathml.js';

const B = window.BABYLON;
const M64 = (1n << 64n) - 1n, GAMMA = 0x9e3779b97f4a7c15n;
const mix = (z) => { z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & M64; z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & M64; return z ^ (z >> 31n); };
const fnv = (s) => { let h = 0xcbf29ce484222325n; for (const b of new TextEncoder().encode(s)) h = ((h ^ BigInt(b)) * 0x100000001b3n) & M64; return h; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
// a stream of fastwsp's draws: below(q), rejecting the top sliver so every value is equally likely
function stream(seed, name, q) {
	const key = mix(BigInt(seed) ^ fnv(name)), Q = BigInt(q), limit = ((1n << 64n) / Q) * Q;
	let ctr = 0n;
	return () => { for (;;) { const x = mix((key + GAMMA * (ctr + 1n)) & M64); ctr++; if (x < limit) return Number(x % Q); } };
}
const H = 6;                       // a column's height for a perfect score
const BAR = 3.1;                   // the tally's tallest bar, under the words on its wall
const TRIALS = 2000, A = 4, Qd = 5, SEED = 7;
const KS = [1, 2, 5, 10, 20, 50], MS = [25, 100, 400];
// the library's numbers for these settings (p = 4/5, m = 100, 2000 trials, seed 7), for the caption to agree with
const BEATS = [
	{ at: 0, label: 'ten candidates', say: '**Smith & Winkler, 2006**: ten candidates, every one truly right on **80 of 100**. Each is measured on 100 items, and the best measured is kept.' },
	{ at: 9, label: 'the curse', say: 'The kept one always looks better than it is: on average **85.98**, not 80. The choosing put that gain there, not the candidate.' },
	{ at: 18, label: 'fifty', say: 'Choose among **fifty** and the false gain grows to **+8.54**; the bound √(2 ln k)·SE says how far it can go.' },
	{ at: 26, label: 'measure again', say: 'Measure the kept one again on **fresh items**: back to **80**. fastwsp keeps a report part that no choice has touched, for exactly this.' },
	{ at: 32, label: 'yours', say: 'Choose k and m, and watch the kept score drift above the truth; measure it again to see it fall back.' },
];
const DUR = 37;
const BOX = [-10.4, 0, -2, 11.8, 6.9, 5];     // what the camera keeps in view: the columns, their ruler wall and the tally (measured)
const S = { k: 10, m: 100, fresh: false, run: null, show: null, key: null };

export default {
	id: 'curse', codes: ['STAT-OPTIMIZERS-CURSE', 'CHOOSE-BEST-OF-K', 'STAT-STANDARD-ERROR'], phi: Math.PI / 3,
	name: 'false gain from choosing', who: 'Smith & Winkler 2006',
	headline: ['Choose the best,', 'and it looks better than it is.'],
	lede: 'Candidates that are all equally good, measured with a little noise: the one you keep always measured high. Change how many you choose from, and how much you measure.',
	idea: 'fastwsp\'s measure.stat.selection_gain(k, p, m, trials, seed) gives the false gain exactly: k candidates each right on a share p of m items, the best measured kept, averaged over the trials, minus p. It grows like √(2 ln k)·SE, where SE = √(p(1 − p)/m). The library\'s answer: choose among an aim part, score on a report part no choice has seen. Here the same draws run in the browser, trial by trial, and when the last one is in, the library\'s selectionGain, run in this browser too, gives its own gain beside the page\'s.',
	mode: 'measure.stat · search.choose',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'STAT-OPTIMIZERS-CURSE': 0, 'CHOOSE-BEST-OF-K': 0, 'STAT-STANDARD-ERROR': 18 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.cols = []; S.bars = [];
		if (!keep) Object.assign(S, { k: 10, m: 100, fresh: false });
		const { W } = ctx;
		const slab = B.MeshBuilder.CreateBox('curse-slab', { width: 13, height: 0.24, depth: 7 }, W.scene);
		slab.parent = root; slab.position.set(-3.5, 0.12, 1.5); slab.isPickable = false;
		slab.material = W.mat('curse-slab', (c) => B.Color3.Lerp(c.ink, c.bg, W.dark ? 0.82 : 0.2), 1, 0.04);
		const shelf = B.MeshBuilder.CreateBox('curse-shelf', { width: 8.6, height: 0.24, depth: 2.4 }, W.scene);
		shelf.parent = root; shelf.position.set(7.4, 0.12, 0.6); shelf.isPickable = false; shelf.material = slab.material;
		this.build(ctx);
		this.restart(ctx);
	},
	exit() { S.root = null; S.cols = []; S.bars = []; },
	// the k columns (rows of ten) and the tally's bars
	build(ctx) {
		const { W } = ctx;
		if (S.P) S.P.dispose(false, true);
		const P = new B.TransformNode('curse', W.scene); P.parent = S.root; S.P = P;
		const glass = W.mat('cand', (c) => B.Color3.Lerp(c.bg, c.ink, 0.35), 0.55, 0.12);
		const amber = W.mat('truth-line', (c) => c.amber, 1, 0.7), y80 = 0.24 + 0.8 * H;
		S.cols = Array.from({ length: S.k }, (_, c) => {
			const b = B.MeshBuilder.CreateBox(`cand:${c}`, { width: 0.62, height: 1, depth: 0.62 }, W.scene);
			const per = Math.min(10, S.k), row0 = Math.floor(c / 10);
			b.parent = P; b.position.set(-3.5 + (c % 10 - (per - 1) / 2) * 1.05, 0.24, -0.4 + row0 * 1.05); b.material = glass; b.metadata = { cand: c };
			W.glow.addExcludedMesh(b);
			// its truth, worn as an amber collar at 80: what rises above it is luck
			const collar = B.MeshBuilder.CreateBox(`collar:${c}`, { width: 0.74, height: 0.06, depth: 0.74 }, W.scene);
			collar.parent = P; collar.position.set(b.position.x, y80, b.position.z); collar.material = amber; collar.isPickable = false; W.glow.addExcludedMesh(collar);
			return { b, h: 0.8, goal: 0.8 };
		});
		// a ruler wall behind them, 50 to 100, the truth's line amber across it
		const rows = Math.ceil(S.k / 10), zw = -0.4 + (rows - 1) * 1.05 + 0.85;
		const tone = W.mat('curse-wall', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.1 : 0.16), 1, W.dark ? 0.2 : 0.04);
		const wall = B.MeshBuilder.CreateBox('curse-wall', { width: 11.4, height: H * 0.55 + 0.5, depth: 0.1 }, W.scene);
		wall.parent = P; wall.position.set(-3.5, 0.24 + H * 0.45 + (H * 0.55 + 0.5) / 2, zw); wall.material = tone; wall.isPickable = false;
		const ink = W.mat('curse-tick', (c) => B.Color3.Lerp(c.bg, c.ink, 0.35), 1, 0.3);
		for (let v = 50; v <= 100; v += 10) {
			const y = 0.24 + (v / 100) * H, truth = v === 80;
			const l = B.MeshBuilder.CreateBox(`rule:${v}`, { width: 11.4, height: truth ? 0.08 : 0.03, depth: 0.02 }, W.scene);
			l.parent = P; l.position.set(-3.5, y, zw - 0.06); l.material = truth ? amber : ink; l.isPickable = false;
			W.label(truth ? 'truth 80' : String(v), truth ? 0.5 : 0.4, truth ? W.C.amber : W.C.mute, P, new B.Vector3(-9.35, y, zw - 0.08), { align: 'right' });
		}
		S.keptLabel = null;
		// the tally of kept scores (and, measured again, of fresh ones): a bar for each percent from 70 to 100
		S.bars = [];
		for (let v = 70; v <= 100; v++) {
			const x = 3.6 + (v - 70) * 0.25;
			const kept = B.MeshBuilder.CreateBox(`kept:${v}`, { width: 0.2, height: 1, depth: 0.5 }, W.scene);
			kept.parent = P; kept.position.set(x, 0.24, 0.9); kept.material = W.mat('kept', (c) => c.coral, 1, 0.35); kept.isPickable = false;
			const fresh = B.MeshBuilder.CreateBox(`fresh:${v}`, { width: 0.2, height: 1, depth: 0.5 }, W.scene);
			fresh.parent = P; fresh.position.set(x, 0.24, 0.2); fresh.material = W.mat('fresh', () => new B.Color3(0.32, 0.62, 0.66), 1, 0.3); fresh.isPickable = false;
			S.bars.push({ v, kept, fresh });
			if (v % 5 === 0) W.label(String(v), 0.42, W.C.mute, P, new B.Vector3(x, 0.02, -0.35), { align: 'centre' });
		}
		// the tally's wall: its title, and the truth's line at 80
		const tw = B.MeshBuilder.CreateBox('tally-wall', { width: 8.6, height: 5.2, depth: 0.1 }, W.scene);
		tw.parent = P; tw.position.set(7.4, 0.24 + 2.6, 1.55); tw.material = tone; tw.isPickable = false;
		W.label('the kept one, as measured when chosen', 0.46, W.C.coral, P, new B.Vector3(3.3, 5.05, 1.45), { align: 'left' });
		S.meanBar = B.MeshBuilder.CreateBox('kept-mean', { width: 0.06, height: 3.81, depth: 0.06 }, W.scene);
		S.meanBar.parent = P; S.meanBar.material = W.mat('kept', (c) => c.coral, 1, 0.35); S.meanBar.isPickable = false;
		S.freshBar = B.MeshBuilder.CreateBox('fresh-mean', { width: 0.06, height: 3.36, depth: 0.06 }, W.scene);
		S.freshBar.parent = P; S.freshBar.material = W.mat('fresh', () => new B.Color3(0.32, 0.62, 0.66), 1, 0.3); S.freshBar.isPickable = false;
		const t80 = B.MeshBuilder.CreateBox('tally-80', { width: 0.08, height: 4.3, depth: 0.02 }, W.scene);
		t80.parent = P; t80.position.set(3.6 + 10 * 0.25, 0.24 + 2.15, 1.48); t80.material = amber; t80.isPickable = false;
		W.label('truth 80', 0.42, W.C.amber, P, new B.Vector3(3.6 + 10 * 0.25, 4.62, 1.45), { align: 'centre' });
		// the false gain itself: a coral bracket on the wall from the truth to where the kept ones land on average
		const coral = W.mat('kept', (c) => c.coral, 1, 0.35);
		S.gainBar = B.MeshBuilder.CreateBox('gain-bar', { width: 1, height: 0.07, depth: 0.02 }, W.scene);
		S.gainBar.parent = P; S.gainBar.material = coral; S.gainBar.isPickable = false;
		S.gainEnds = [0, 1].map((i) => { const e = B.MeshBuilder.CreateBox(`gain-end:${i}`, { width: 0.06, height: 0.34, depth: 0.02 }, W.scene); e.parent = P; e.material = coral; e.isPickable = false; return e; });
		// measured again: a teal bracket under it, from the truth to where the fresh measures land
		const teal = W.mat('fresh', () => new B.Color3(0.32, 0.62, 0.66), 1, 0.3);
		S.againBar = B.MeshBuilder.CreateBox('again-bar', { width: 1, height: 0.07, depth: 0.02 }, W.scene);
		S.againBar.parent = P; S.againBar.material = teal; S.againBar.isPickable = false;
		S.againEnds = [0, 1].map((i) => { const e = B.MeshBuilder.CreateBox(`again-end:${i}`, { width: 0.06, height: 0.34, depth: 0.02 }, W.scene); e.parent = P; e.material = teal; e.isPickable = false; return e; });
		S.builtK = S.k;
	},
	// a new run of the library's draws for k and m; the trials are worked through a few each frame
	restart(ctx) {
		const p = { a: A, q: Qd };
		S.run = { k: S.k, m: S.m, draw: stream(SEED, 'stat.selection', Qd), fresh: stream(SEED, 'lab.fresh', Qd), done: 0, kept: 0, freshSum: 0, hist: new Map(), fhist: new Map(), p };
		S.show = null; S.last = 0;
		this.syncKnobs();
	},
	trial() {
		const R = S.run, counts = [];
		let best = 0, bi = 0;
		for (let c = 0; c < R.k; c++) { let r = 0; for (let i = 0; i < R.m; i++) if (R.draw() < A) r++; counts.push(r); if (r > best) { best = r; bi = c; } }
		R.kept += best; R.done++;
		const pc = Math.round((best / R.m) * 100); R.hist.set(pc, (R.hist.get(pc) || 0) + 1);
		let f = 0; for (let i = 0; i < R.m; i++) if (R.fresh() < A) f++;
		R.freshSum += f; const fp = Math.round((f / R.m) * 100); R.fhist.set(fp, (R.fhist.get(fp) || 0) + 1);
		return { counts, best, bi, f };
	},
	// the gain, exact: Σ best / (m · trials) − p
	gain() { return gainOf(S.run); },
	// the standard error of p on m items, the library's
	se() { return S.ctx.fw.measure.stat.se(`${A}/${Qd}`, S.run.m); },
	frame(dt, ctx) {
		if (!S.root || !S.run) return;
		if (S.builtK !== S.k) this.build(ctx);
		// work through trials for a few milliseconds a frame; show one every 0.3 s
		const t0 = performance.now();
		let lastTrial = null;
		while (S.run.done < TRIALS && performance.now() - t0 < 7) lastTrial = this.trial();
		S.last += dt;
		if (lastTrial && (S.last > 0.3 || !S.show)) { S.show = lastTrial; S.last = 0; this.showTrial(ctx); }
		const k = 1 - Math.exp(-dt * 8);
		for (const c of S.cols) { c.h += (c.goal - c.h) * k; c.b.scaling.y = Math.max(0.01, c.h * H); c.b.position.y = 0.24 + (c.h * H) / 2; }
		// the tally
		const R = S.run, top = Math.max(1, ...R.hist.values(), ...(S.fresh ? R.fhist.values() : [1]));
		for (const b of S.bars) {
			const hk = ((R.hist.get(b.v) || 0) / top) * BAR, hf = S.fresh ? ((R.fhist.get(b.v) || 0) / top) * BAR : 0;
			b.kept.scaling.y = Math.max(0.001, hk); b.kept.position.y = 0.24 + hk / 2;
			b.fresh.scaling.y = Math.max(0.001, hf); b.fresh.position.y = 0.24 + hf / 2; b.fresh.setEnabled(S.fresh);
		}
		const mean = R.done ? (R.kept / R.done / R.m) * 100 : 80, fmean = R.done ? (R.freshSum / R.done / R.m) * 100 : 80;
		S.meanBar.position.set(3.6 + (mean - 70) * 0.25, 0.24 + 3.81 / 2, 1.42);   // up to its bracket
		const x80 = 3.6 + 10 * 0.25, xm = 3.6 + (mean - 70) * 0.25, w = Math.max(0.01, xm - x80);
		S.gainBar.scaling.x = w; S.gainBar.position.set(x80 + w / 2, 4.05, 1.47);
		S.gainEnds[0].position.set(x80, 4.05, 1.47); S.gainEnds[1].position.set(xm, 4.05, 1.47);
		const xf = 3.6 + (fmean - 70) * 0.25, lo = Math.min(x80, xf), wf = Math.max(0.01, Math.abs(xf - x80));
		S.againBar.scaling.x = wf; S.againBar.position.set(lo + wf / 2, 3.6, 1.47);
		S.againEnds[0].position.set(x80, 3.6, 1.47); S.againEnds[1].position.set(xf, 3.6, 1.47);
		for (const m of [S.againBar, ...S.againEnds]) m.setEnabled(S.fresh);
		S.freshBar.position.set(3.6 + (fmean - 70) * 0.25, 0.24 + 3.36 / 2, 1.42); S.freshBar.setEnabled(S.fresh);
		if (R.done === TRIALS && !S.doneShown) {
			// all trials in: the library's own gain for the same k, m and seed, beside the page's
			S.doneShown = true; R.lib = ctx.fw.measure.stat.selectionGain(R.k, `${A}/${Qd}`, R.m, TRIALS, SEED)[0];
			this.syncKnobs(); ctx.refresh();
		}
		const tick = `${Math.floor(R.done / 100)}:${S.fresh}`;
		if (tick !== S.lastTick) { S.lastTick = tick; this.syncKnobs(); this.meanLabels(ctx, mean, fmean); ctx.refresh(); }
	},
	// the two averages, written over their lines
	meanLabels(ctx, mean, fmean) {
		const { W } = ctx;
		for (const l of S.meanLabs || []) l.dispose(false, true);
		const g = mean - 80, sign = g >= 0 ? '+' : '−';
		S.meanLabs = [W.label(`${sign}${Math.abs(g).toFixed(2)} false gain`, 0.5, W.C.coral, S.P, new B.Vector3(3.6 + (mean - 70) * 0.25 + 0.25, 4.05, 1.42), { align: 'left' })];
		if (S.fresh) { const f = fmean - 80; S.meanLabs.push(W.label(`${f >= 0 ? '+' : '−'}${Math.abs(f).toFixed(2)} measured again`, 0.44, new B.Color3(0.32, 0.62, 0.66), S.P, new B.Vector3(3.6 + (Math.max(fmean, 80) - 70) * 0.25 + 0.25, 3.6, 1.42), { align: 'left' })); }
	},
	showTrial(ctx) {
		const { W } = ctx, T = S.show;
		S.cols.forEach((c, i) => { c.goal = T.counts[i] / S.run.m; c.b.material = i === T.bi ? W.mat('cand-kept', (cc) => cc.coral, 1, 0.45) : W.mat('cand', (cc) => B.Color3.Lerp(cc.bg, cc.ink, 0.35), 0.55, 0.12); });
		if (S.keptLabel) S.keptLabel.dispose(false, true);
		const c = S.cols[T.bi];
		S.keptLabel = W.label(`kept: ${T.best}`, 0.7, W.C.coral, S.P, new B.Vector3(c.b.position.x, 0.24 + (T.best / S.run.m) * H + 0.62, c.b.position.z - 0.4), { align: 'centre' });
		S.keptLabel.renderingGroupId = 1;     // drawn over the columns in front of it: the tag is always read
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const k = t >= 18 && t < 26 ? 50 : 10, fresh = t >= 26;
		const key = `${k}:${fresh}`;
		if (key === S.key) return;
		S.key = key;
		const again = k !== S.k || S.m !== 100;
		S.k = k; S.m = 100; S.fresh = fresh;
		if (again || !S.run) { S.doneShown = false; this.restart(ctx); }
		this.syncKnobs();
	},
	pose(t, ctx) { const k = ctx.W.tall(); return ctx.W.frame(-Math.PI / 2 + 0.16 + 0.1 * Math.sin(t * 0.18) + 0.55 * k, 1.2 - 0.25 * k, BOX); },
	poses: {
		Candidates: (ctx) => ({ alpha: -Math.PI / 2 - 0.2, beta: 1.15, radius: ctx.W.fitRadius(13, 8.5), target: [-3.5, 2.8, 1.2] }),
		Tally: (ctx) => ({ alpha: -Math.PI / 2 + 0.15, beta: 1.35, radius: ctx.W.fitRadius(10, 6), target: [7.4, 2.2, 0.6] }),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const k = ctx.choices(box, { label: 'choose among <b>k</b>', items: KS.map((v) => [v, String(v), `${v} candidates`]), value: S.k, onpick: (v) => { S.k = +v; S.doneShown = false; this.restart(ctx); } });
		const m = ctx.choices(box, { label: 'items each <b>m</b>', items: MS.map((v) => [v, String(v), `each candidate measured on ${v} items`]), value: S.m, onpick: (v) => { S.m = +v; S.doneShown = false; this.restart(ctx); } });
		const fg = ctx.group(box, 'the kept one');
		const fresh = ctx.toggle(fg, { label: 'measure it again', value: S.fresh, title: 'Measure the kept candidate again on fresh items (the lab\'s own stream)', onflip: (on) => { S.fresh = on; this.syncKnobs(); } });
		ctx.button(fg, 'run again', () => { S.doneShown = false; this.restart(ctx); }, 'The trials from the start');
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'the false gain <b>exact</b>').append(read);
		S.knobs = { k, m, fresh, read };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K || !S.run) return;
		K.k.set(S.k); K.m.set(S.m); K.fresh.set(S.fresh);
		const R = S.run, g = this.gain(), se = this.se(), bound = Math.sqrt(2 * Math.log(Math.max(1, R.k))) * se;
		const kept = R.done ? (R.kept / R.done / R.m) * 100 : 0, fresh = R.done ? (R.freshSum / R.done / R.m) * 100 : 0;
		K.read.innerHTML = [
			`${R.done} of ${TRIALS} trials · kept on average <b class="bad">${kept.toFixed(2)}</b> of 100${S.fresh ? ` · again: <b>${fresh.toFixed(2)}</b>` : ''}`,
			`gain = <b>${g.num}/${g.den}</b> = ${(g.v * 100 >= 0 ? '+' : '')}${(g.v * 100).toFixed(3)} · bound +${(bound * 100).toFixed(2)}${R.done === TRIALS ? ' · all trials in' : ''}`,
			...(R.lib ? [`the library's selectionGain: <b${R.lib === `${g.num}/${g.den}` ? '' : ' class="bad"'}>${R.lib}</b> ${R.lib === `${g.num}/${g.den}` ? '✓ the same' : '✗ not the same'}`] : []),
			'<span>k, m · measure the kept one again</span>',
		].join('<br>');
	},
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.cand != null && S.show) return `candidate <b>${md.cand}</b>: measured <b>${S.show.counts[md.cand]}</b> of ${S.run.m}${md.cand === S.show.bi ? ' · kept' : ''}<br>truly 80 of 100, like every other`;
		return null;
	},

	// ---------------------------------------------------------------- the maths
	maths() {
		const R = S.run, g = this.gain(), done = R.done;
		const out = [says('the false gain, over the trials')];
		out.push(block(mi('gain'), mo('='), frac(row(mo('∑'), sub(mi('best'), mi('t'))), row(mi('m'), mo('·'), mi('T'))), mo('−'), mi('p')));
		out.push(block(mi('gain'), mo('='), frac(mn(R.kept), row(mn(R.m), mo('·'), mn(done || 1))), mo('−'), frac(mn(A), mn(Qd)), mo('='), frac(mn(g.num), mn(g.den))));
		out.push(says('how far it can go'));
		out.push(block(mi('SE'), mo('='), m0sqrt(row(frac(row(mi('p'), paren(row(mn(1), mo('−'), mi('p')))), mi('m')))), mo('='), mn(this.se().toFixed(3))));
		out.push(block(mi('gain'), mo('≲'), m0sqrt(row(mn(2), mi('ln'), mi('k'))), mo('·'), mi('SE'), mo('='), mn((Math.sqrt(2 * Math.log(Math.max(1, R.k))) * this.se()).toFixed(4))));
		out.push(says(`k = ${R.k}, m = ${R.m}, p = 4/5, seed 7: ${done} of ${TRIALS} trials`));
		return out;
	},
	focus() {},
	probe: () => { const R = S.run, g = gainOf(R); return { k: S.k, m: S.m, fresh: S.fresh, done: R ? R.done : 0, kept: R ? R.kept : 0, gain: R && R.done ? `${g.num}/${g.den}` : null, library: R && R.lib ? R.lib : null }; },

	// ---------------------------------------------------------------- its likeness: columns, one taller and coral
	emblem(W, node) {
		const glass = W.mat('cand', (c) => B.Color3.Lerp(c.bg, c.ink, 0.35), 0.55, 0.12);
		[1.4, 1.7, 1.2, 2.4, 1.5].forEach((h, i) => {
			const b = B.MeshBuilder.CreateBox(`emb-cand:${i}`, { width: 0.45, height: h, depth: 0.45 }, W.scene);
			b.parent = node; b.position.set(-1.2 + i * 0.6, h / 2, 0); b.material = i === 3 ? W.mat('cand-kept', (c) => c.coral, 1, 0.45) : glass;
		});
	},
};
// the gain so far, exact: Σ best / (m · trials) − a/q, in lowest terms
function gainOf(R) {
	if (!R || !R.done) return { num: 0, den: 1, v: 0 };
	const num = R.kept * Qd - A * R.m * R.done, den = R.m * R.done * Qd, g = gcd(Math.abs(num), den) || 1;
	return { num: num / g, den: den / g, v: num / den };
}
// a square root over an expression
function m0sqrt(inner) { const e = document.createElementNS('http://www.w3.org/1998/Math/MathML', 'msqrt'); e.append(inner); return e; }
