/* fastwsp.com lab, a system: exact, or nearly (NUM-RATIONAL, NUM-FLOAT). Two balances weigh the same two outputs of one
 * small network, 2-2 linear at the input (1, 1): the left pan holds output 0 (one weight), the right pan output 1 (two
 * weights, added). The left balance weighs them exactly, as fractions (ground.net.forward, exact); the right one in
 * doubles (the same call, float). Three tenths against one tenth and two tenths is a tie: the exact balance stays level
 * and the lower output wins; in doubles 0.1 + 0.2 comes to 0.30000000000000004 and the wrong output wins. Float mode
 * carries its own bound (ground.num.floatError): a decision is safe in doubles only when its margin is more than twice it.
 */
import { block, mi, mn, mo, mt, says, sub } from '../mathml.js';
import { qsub, qcmp, fmt, toNum } from './kit.js';

const B = window.BABYLON;
const X = 5.2;                          // each balance's distance from the middle
const ENGRAVE = new B.Color3(0.17, 0.1, 0.04), WRONG = new B.Color3(0.6, 0.08, 0.04);   // cut into the brass signs
const TOP = 4.7, ARM = 3, DROP = 1.9;   // the pivot's height, half the beam, the pans' hang
const DENS = [[10, 'tenths', 'Weights in tenths: a double holds none of them exactly'], [4, 'quarters', 'Weights in quarters: a double holds each exactly'], [3, 'thirds', 'Weights in thirds: rounded, but evenly']];
const BEATS = [
	{ at: 0, label: 'a tie', say: '**Exact rationals**: three tenths on the left pan, one tenth and two tenths on the right. Exactly a tie, so the balance stays level, and **the lower output wins**.' },
	{ at: 7, label: 'in doubles', say: 'In doubles a tenth is not a tenth: **0.1 + 0.2 comes to 0.30000000000000004**. The balance tips, and the wrong output wins.' },
	{ at: 14, label: 'quarters', say: '**Quarters** are exact in binary: 3/4 against 1/4 + 2/4 stays a tie on both balances.' },
	{ at: 21, label: 'a clear win', say: 'Four tenths against three: a margin of **1/10**. Float mode lies at most about **10⁻¹⁶** from the exact outputs here, far inside the margin: the decision is **safe in doubles**.' },
	{ at: 28, label: 'the bound', say: 'At a tie the margin is **0**, and no bound fits inside zero. Only exact arithmetic keeps a tie a tie.' },
	{ at: 33, label: 'yours', say: 'Put your own weights on the pans, in tenths, quarters or thirds, and watch which balance tips.' },
];
const DUR = 38;
const BOX = [-9.2, 0, -3.1, 9.2, 7.3, 1.4];      // both balances, their plaques above and their signs in front
const FLOATBOX = [1.6, 0, -3.1, 9.2, 7.3, 1.4];  // the float balance alone
const S = { den: 10, a: 3, b: 1, c: 2, key: null, tilt: [0, 0], goal: [0, 0] };
const stateAt = (t) => (t >= 14 && t < 21 ? { den: 4, a: 3, b: 1, c: 2 } : t >= 21 && t < 28 ? { den: 10, a: 4, b: 1, c: 2 } : { den: 10, a: 3, b: 1, c: 2 });

// a double, written out in full: every double is a whole number times a power of two, so its decimal ends
function exactDecimal(x) {
	if (!Number.isFinite(x) || x === 0) return String(x);
	const dv = new DataView(new ArrayBuffer(8)); dv.setFloat64(0, Math.abs(x));
	const bits = dv.getBigUint64(0), ex = Number((bits >> 52n) & 0x7ffn), frac0 = bits & ((1n << 52n) - 1n);
	const m0 = ex ? frac0 | (1n << 52n) : frac0, e = ex ? ex - 1075 : -1074;
	if (e >= 0) return (x < 0 ? '-' : '') + String(m0 << BigInt(e));
	let d = String(m0 * 5n ** BigInt(-e)).padStart(-e + 1, '0');
	d = `${d.slice(0, d.length + e)}.${d.slice(d.length + e)}`.replace(/0+$/, '').replace(/\.$/, '');
	return (x < 0 ? '-' : '') + d;
}
// a double as JavaScript prints it: the shortest decimal that reads back to the same double
const d17 = (x) => fmt(String(x));
const sci = (e) => { if (!e) return '0'; const k = Math.floor(Math.log10(e)), m = e / 10 ** k; return `${m.toFixed(1)}×10${String(k).replace('-', '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])}`; };

export default {
	id: 'scale', codes: ['NUM-RATIONAL', 'NUM-FLOAT'], phi: (56 * Math.PI) / 180, ring: 64,
	name: 'exact, or nearly', who: 'written for fastwsp',
	headline: ['Weigh it exactly,', 'or nearly.'],
	lede: 'Two balances weigh the same two outputs: one in exact fractions, one in doubles. A tenth and two tenths against three tenths is a tie, until a double weighs it.',
	idea: 'fastwsp computes in exact rationals by default (ground.net.forward, exact): a tie stays a tie, and the decision goes to the lower output, by rule. Float mode is quicker and carries a bound on how far it can lie (ground.num.floatError), so a float decision is safe only when its margin is more than twice the bound. Here a network of four weights, 2-2 linear, is run at the input (1, 1): output 0 is the left pan, output 1 the right, and both balances are the library\'s own calls.',
	mode: 'ground.num',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'NUM-RATIONAL': 0, 'NUM-FLOAT': 7 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.labs = []; S.tilt = [0, 0];
		if (!keep) Object.assign(S, { den: 10, a: 3, b: 1, c: 2, focus: code === 'NUM-FLOAT' ? 'float' : null });
		const { W } = ctx;
		const brass = W.mat('scale-brass', () => (W.dark ? new B.Color3(0.78, 0.6, 0.3) : new B.Color3(0.72, 0.53, 0.24)), 1, 0.28);
		const walnut = W.mat('scale-walnut', () => W.wood(0.36, 0.24, 0.16), 1, 0.05);
		const stone = W.mat('scale-stone', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.14 : 0.1), 1, 0.06);
		S.brass = brass;
		const floor = B.MeshBuilder.CreateBox('scale-floor', { width: 20, height: 0.16, depth: 6.4 }, W.scene);
		floor.parent = root; floor.position.set(0, 0.08, -0.6); floor.material = stone; floor.isPickable = false;
		S.sc = [-1, 1].map((side, k) => {
			const x = side * X, node = new B.TransformNode(`scale:${k}`, W.scene); node.parent = root; node.position.x = x;
			const base = B.MeshBuilder.CreateBox(`scale-base:${k}`, { width: 3, height: 0.34, depth: 1.7 }, W.scene);
			base.parent = node; base.position.y = 0.33; base.material = walnut; base.isPickable = false;
			const col = B.MeshBuilder.CreateCylinder(`scale-col:${k}`, { diameter: 0.28, height: TOP - 0.5, tessellation: 24 }, W.scene);
			col.parent = node; col.position.y = 0.5 + (TOP - 0.5) / 2; col.material = brass; col.isPickable = false;
			const cap = B.MeshBuilder.CreateSphere(`scale-cap:${k}`, { diameter: 0.5, segments: 16 }, W.scene);
			cap.parent = node; cap.position.y = TOP; cap.material = brass; cap.isPickable = false;
			// the needle, standing up from the pivot: it leans with the beam
			const beam = new B.TransformNode(`beam:${k}`, W.scene); beam.parent = node; beam.position.y = TOP;
			const bar = B.MeshBuilder.CreateBox(`beam-bar:${k}`, { width: ARM * 2 + 0.3, height: 0.16, depth: 0.24 }, W.scene);
			bar.parent = beam; bar.material = brass; bar.isPickable = false;
			const needle = B.MeshBuilder.CreateBox(`needle:${k}`, { width: 0.06, height: 1.3, depth: 0.06 }, W.scene);
			needle.parent = beam; needle.position.y = 0.65; needle.material = W.mat('scale-needle', (c) => c.ink, 1, 0.3); needle.isPickable = false;
			const dial = B.MeshBuilder.CreateBox(`dial:${k}`, { width: 1.1, height: 0.05, depth: 0.05 }, W.scene);
			dial.parent = node; dial.position.y = TOP + 1.42; dial.material = walnut; dial.isPickable = false;
			const zero = B.MeshBuilder.CreateBox(`dial-0:${k}`, { width: 0.05, height: 0.22, depth: 0.05 }, W.scene);
			zero.parent = node; zero.position.y = TOP + 1.33; zero.material = brass; zero.isPickable = false;
			// the two pans, kept level whatever the beam does
			const pans = [-1, 1].map((ps, j) => {
				const hang = new B.TransformNode(`hang:${k}:${j}`, W.scene); hang.parent = beam; hang.position.x = ps * ARM;
				const rod = B.MeshBuilder.CreateCylinder(`rod:${k}:${j}`, { diameter: 0.05, height: DROP, tessellation: 8 }, W.scene);
				rod.parent = hang; rod.position.y = -DROP / 2; rod.material = brass; rod.isPickable = false;
				const pan = B.MeshBuilder.CreateCylinder(`pan:${k}:${j}`, { diameter: 2.3, height: 0.1, tessellation: 48 }, W.scene);
				pan.parent = hang; pan.position.y = -DROP; pan.material = brass; pan.metadata = { pan: [k, j] };
				const ring = B.MeshBuilder.CreateTorus(`win:${k}:${j}`, { diameter: 2.5, thickness: 0.08, tessellation: 48 }, W.scene);
				ring.parent = hang; ring.position.y = -DROP + 0.04; ring.material = W.mat('scale-win', (c) => c.amber, 1, 0.9); ring.isPickable = false;
				return { hang, pan, ring, w: [] };
			});
			W.label(k ? 'in doubles' : 'exactly', 0.62, W.C.ink, node, new B.Vector3(0, TOP + 2.25, 0), { align: 'centre' });
			W.label(k ? 'ground.net.forward, float' : 'ground.net.forward, exact', 0.34, W.C.mute, node, new B.Vector3(0, TOP + 1.8, 0), { align: 'centre', mono: true });
			// a sign in front, leaning back: the two pans' weights as each balance reads them, and who wins
			const sign = new B.TransformNode(`sign:${k}`, W.scene); sign.parent = node; sign.position.set(0, 0.62, -2.35); sign.rotation.x = 0.55;
			const board = B.MeshBuilder.CreateBox(`sign-board:${k}`, { width: 7.6, height: 1.2, depth: 0.08 }, W.scene);
			board.parent = sign; board.position.z = 0.06; board.material = brass; board.isPickable = false;
			return { node, beam, pans, sign };
		});
		this.sync(ctx);
	},
	exit() { S.root = null; S.sc = null; S.labs = []; },

	// the network for the pans, run by the library both ways at (1, 1)
	sync(ctx) {
		const { fw, W } = ctx;
		const t = `arch 2-2 linear\nL1.W[:, :] = [${S.a}/${S.den}, 0, ${S.b}/${S.den}, ${S.c}/${S.den}]\nL1.b[:] = [0, 0]`;
		const net = fw.ground.text.parse(t);
		S.text = fw.ground.text.render(net);
		const [[Wm]] = net.layers();
		S.w = [Wm[0][0], Wm[1][0], Wm[1][1]];                      // the three weights, as the library keeps them
		S.y = fw.ground.net.forward(net, [1, 1], 'exact');
		S.f = fw.ground.net.forward(net, [1, 1], 'float');
		S.d = fw.ground.net.decide(net, [1, 1]);
		S.fd = S.f[1] > S.f[0] ? 1 : 0;                            // the float outputs' argmax, a tie to the lower
		S.err = fw.ground.num.floatError(net, [[1], [1]]);
		S.margin = qsub(S.y[0], S.y[1]);
		S.safe = qcmp(S.margin, '0') !== 0 && Math.abs(toNum(S.margin)) > 2 * S.err;
		const cmp = qcmp(S.y[0], S.y[1]);
		S.goal = [cmp === 0 ? 0 : cmp > 0 ? 0.2 : -0.2, S.f[0] === S.f[1] ? 0 : S.f[0] > S.f[1] ? 0.2 : -0.2];
		net.free();
		this.draw(W);
	},
	// the weights on the pans, their labels, and each sign
	draw(W) {
		if (!S.sc) return;
		for (const l of S.labs) l.dispose(false, true);
		S.labs = [];
		const vals = [[S.w[0]], [S.w[1], S.w[2]]];
		S.sc.forEach((sc, k) => {
			sc.pans.forEach((p, j) => {
				for (const m of p.w) m.dispose(false, true);
				p.w = [];
				const ws = vals[j];
				ws.forEach((v, i) => {
					const n = toNum(v); if (!n) return;
					const h = 0.18 + 0.55 * n, x = ws.length === 1 ? 0 : (i ? 0.48 : -0.48);
					const wt = B.MeshBuilder.CreateCylinder(`wt:${k}:${j}:${i}`, { diameter: 0.7, height: h, tessellation: 32 }, W.scene);
					wt.parent = p.hang; wt.position.set(x, -DROP + 0.05 + h / 2, 0); wt.material = S.brass; wt.metadata = { weight: [k, v] };
					p.w.push(wt);
					const text = k ? d17(toNum(v)) : fmt(v);
					S.labs.push(W.label(text, 0.36, W.C.ink, p.hang, new B.Vector3(x, -DROP + 0.32 + h, -0.45), { align: 'centre', mono: k === 1 }));
				});
				p.ring.setEnabled(j === (k ? S.fd : S.d));
			});
			const sum = k ? `${d17(S.f[0])}   against   ${d17(S.f[1])}` : `${fmt(S.y[0])}   against   ${S.w[1] === '0' ? '' : fmt(S.w[1])}${S.w[1] !== '0' && S.w[2] !== '0' ? ' + ' : ''}${S.w[2] === '0' ? '' : fmt(S.w[2])}${S.w[1] !== '0' && S.w[2] !== '0' ? ` = ${fmt(S.y[1])}` : ''}`;
			const tie = k ? S.f[0] === S.f[1] : qcmp(S.y[0], S.y[1]) === 0;
			const who = (k ? S.fd : S.d) ? 'the right pan wins' : 'the left pan wins';
			const say = tie ? 'a tie: the lower output wins, the left' : k && S.fd !== S.d ? `${who}: not the exact answer` : who;
			const bad = k && S.fd !== S.d;
			S.labs.push(W.label(sum, k ? 0.34 : 0.42, ENGRAVE, sc.sign, new B.Vector3(0, 0.22, -0.02), { align: 'centre', mono: true }));
			S.labs.push(W.label(bad ? `✗ ${say}` : say, 0.36, bad ? WRONG : ENGRAVE, sc.sign, new B.Vector3(0, -0.28, -0.02), { align: 'centre' }));
		});
	},
	frame(dt) {
		if (!S.sc) return;
		const k = 1 - Math.exp(-dt * 3.2);
		S.sc.forEach((sc, i) => {
			S.tilt[i] += (S.goal[i] - S.tilt[i]) * k;
			sc.beam.rotation.z = S.tilt[i];
			for (const p of sc.pans) p.hang.rotation.z = -S.tilt[i];
		});
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		const near = (t >= 7 && t < 14) || (t >= 28 && t < 33);
		S.focus = near ? 'float' : null;
		if (ctx.touched) return;
		const st = stateAt(t), key = JSON.stringify(st);
		if (key === S.key) return;
		S.key = key;
		Object.assign(S, st);
		this.sync(ctx);
		this.syncKnobs();
	},
	pose(t, ctx) {
		const k = ctx.W.tall();
		if (S.focus === 'float') return ctx.W.frame(-Math.PI / 2 + 0.22 + 0.04 * Math.sin(t * 0.3), 1.2 - 0.2 * k, FLOATBOX);
		return ctx.W.frame(-Math.PI / 2 + 0.1 * Math.sin(t * 0.16) + 0.3 * k, 1.22 - 0.24 * k, BOX);
	},
	poses: {
		Both: (ctx) => ctx.W.frame(-Math.PI / 2, 1.24, BOX, 0.94),
		Exactly: (ctx) => ctx.W.frame(-Math.PI / 2 - 0.2, 1.2, [-9.2, 0, -3.1, -1.6, 7.3, 1.4], 0.92),
		Doubles: (ctx) => ctx.W.frame(-Math.PI / 2 + 0.2, 1.2, FLOATBOX, 0.92),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const den = ctx.choices(box, { label: 'the weights <b>in</b>', items: DENS, value: S.den, onpick: (v) => { S.den = +v; this.sync(ctx); this.syncKnobs(); } });
		const g = ctx.group(box, 'the pans <b>numerators</b>');
		const name = () => DENS.find(([d]) => d === S.den)[1].replace(/s$/, '');
		const mk = (key, label, title) => ctx.range(g, { label, min: 0, max: 10, value: S[key], def: { a: 3, b: 1, c: 2 }[key], title,
			show: (v) => `${v}/${S.den}`, short: (v) => String(v), oninput: (v) => { S[key] = v; this.sync(ctx); this.syncKnobs(); } });
		const a = mk('a', 'left', 'The left pan: output 0, one weight'), b = mk('b', 'right 1', 'The right pan\'s first weight'), c = mk('c', 'right 2', 'The right pan\'s second weight: output 1 is their sum');
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'the two balances').append(read);
		S.knobs = { den, a, b, c, read, name };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K || !S.y) return;
		K.den.set(S.den); K.a.set(S.a); K.b.set(S.b); K.c.set(S.c);
		const side = (d) => (d ? 'right' : 'left');
		K.read.innerHTML = [
			`exactly: ${fmt(S.y[0])} against ${fmt(S.y[1])} · <b>${qcmp(S.y[0], S.y[1]) === 0 ? 'a tie, the left wins' : `the ${side(S.d)} wins`}</b>`,
			`in doubles: ${d17(S.f[0])} against ${d17(S.f[1])} · <b class="${S.fd !== S.d ? 'bad' : ''}">the ${side(S.fd)} wins</b>`,
			`bound ${sci(S.err)} · margin ${fmt(S.margin)} · <b class="${S.safe ? '' : 'bad'}">${S.safe ? 'safe in doubles' : 'not safe in doubles'}</b>`,
			'<span>tenths, quarters, thirds · the three weights</span>',
		].join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.weight) { const [k, v] = md.weight, x = toNum(v); return k ? `a weight of ${fmt(v)}, as a double:<br><b>${exactDecimal(x)}</b>${String(exactDecimal(x)) === String(x) ? '' : '<br><span>the nearest double, not the fraction</span>'}` : `a weight of exactly <b>${fmt(v)}</b>`; }
		if (md.pan) { const [k, j] = md.pan; return `output ${j}${k ? ` in doubles: <b>${d17(S.f[j])}</b>` : `, exactly: <b>${fmt(S.y[j])}</b>`}`; }
		return null;
	},

	// ---------------------------------------------------------------- the maths
	maths() {
		const y = (i, hat) => sub(mi(hat ? 'ŷ' : 'y'), mn(i));
		const out = [says('the two outputs at (1, 1), exactly')];
		out.push(block(y(0), mo('='), mn(fmt(S.w[0])), mo(','), y(1), mo('='), mn(fmt(S.w[1])), mo('+'), mn(fmt(S.w[2])), mo('='), mn(fmt(S.y[1]))));
		out.push(block(y(0), mo('−'), y(1), mo('='), mn(fmt(S.margin)), mo('⇒'), mt(qcmp(S.margin, '0') === 0 ? 'a tie: output 0, the lower' : `output ${S.d}`)));
		out.push(says('in doubles'));
		out.push(block(y(0, 1), mo('='), mn(d17(S.f[0]))));
		out.push(block(y(1, 1), mo('='), mn(d17(S.f[1])), mo('⇒'), mt(`output ${S.fd}`, S.fd !== S.d ? 'bad' : null)));
		const x = toNum(S.w[1]), ex = exactDecimal(x);
		if (x && ex !== String(x)) out.push(block(mi('fl'), mo('('), mn(fmt(S.w[1])), mo(')'), mo('='), mn(ex.length > 24 ? `${ex.slice(0, 24)}…` : ex)));
		out.push(says('the bound, ground.num.floatError'));
		out.push(block(mo('|'), y('i', 1), mo('−'), y('i'), mo('|'), mo('≤'), mi('e'), mo('='), mn(sci(S.err))));
		out.push(block(mt('safe in doubles ⇔ '), mo('|'), y(0), mo('−'), y(1), mo('|'), mo('>'), mn(2), mi('e'), mo(':'), mt(S.safe ? ' yes' : ' no', S.safe ? 'hot' : 'bad')));
		return out;
	},
	code() { return { tabs: [{ id: 'net', label: 'network', text: S.text, lang: 'text' }], note: 'The network as the library writes it (ground.text.render): output 0 is the left pan, output 1 the right, run at (1, 1).' }; },
	focus(ctx, code) { S.focus = code === 'NUM-FLOAT' ? 'float' : null; },
	probe: () => ({ den: S.den, a: S.a, b: S.b, c: S.c, exact: S.y, float: S.f, d: S.d, fd: S.fd, err: S.err, margin: S.margin, safe: S.safe, tilt: S.goal }),

	// ---------------------------------------------------------------- its likeness: a balance, tipped
	emblem(W, node) {
		const brass = W.mat('scale-brass', () => (W.dark ? new B.Color3(0.78, 0.6, 0.3) : new B.Color3(0.72, 0.53, 0.24)), 1, 0.28);
		const col = B.MeshBuilder.CreateCylinder('emb-col', { diameter: 0.14, height: 1.9, tessellation: 12 }, W.scene);
		col.parent = node; col.position.y = 0.95; col.material = brass;
		const beam = new B.TransformNode('emb-beam', W.scene); beam.parent = node; beam.position.y = 1.9; beam.rotation.z = 0.2;
		const bar = B.MeshBuilder.CreateBox('emb-bar', { width: 2.6, height: 0.08, depth: 0.1 }, W.scene); bar.parent = beam; bar.material = brass;
		for (const s of [-1, 1]) {
			const pan = B.MeshBuilder.CreateCylinder('emb-pan', { diameter: 0.9, height: 0.06, tessellation: 24 }, W.scene);
			pan.parent = node; pan.position.set(s * 1.27, 1.9 + s * 1.27 * Math.sin(0.2) - 0.75, 0); pan.material = brass;
		}
	},
};
