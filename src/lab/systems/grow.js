/* fastwsp.com lab, a system: growing without forgetting (GROW-NET2WIDER, GROW-NET2DEEPER, GROW-SILENT-UNIT; Chen,
 * Goodfellow & Shlens 2015, Net2Net). The library's curve
 * table (make.data D8: 65 points of x from 0 to 1) and the network written for it, four units, 1-4-1. Its units are cells on a glass dish; the curve it draws hangs on a glass
 * plate above them. Grow the network: a cell divides in two (the same way in, its way out shared a and 1 − a), a layer
 * is added that passes each unit on, or a silent unit buds with its way out at zero. Each time the library runs the
 * grown network exactly at all 65 points (ground.net.forward) beside the one it grew from; the curve does not move.
 * Copy a cell carelessly, keeping its way out whole in both halves, and the unit counts twice: the curve breaks.
 */
import { block, row, mi, mn, mo, mt, says, sub, paren, relu } from '../mathml.js';

const B = window.BABYLON;
const SEED = 20261204;
const BEATS = [
	{ at: 0, label: 'the curve', say: '**Chen, Goodfellow & Shlens, 2015**: grow a network **without it forgetting** a thing. Four units draw this curve, exactly, at all **65 points**.' },
	{ at: 7, label: 'wider', say: 'Split **h2** in two: the same way in, its way out **shared half and half**. The curve does not move: the library runs both networks at all 65 points.' },
	{ at: 13, label: 'any share', say: 'Any share will do: **a** and **1 − a** add up to the old weight. Watch a run from 0 to 1, and the curve stay put.' },
	{ at: 19, label: 'careless', say: 'Copy the cell and keep its way out **whole in both**, and the unit counts twice: the curve breaks at **48 of 65** points.' },
	{ at: 25, label: 'deeper', say: 'One layer deeper: each new unit passes one old one on. **relu(h) = h**, since h is never negative: the same curve, at every point.' },
	{ at: 31, label: 'a silent unit', say: 'A **silent unit** buds: a new cell, relu(2x − 1), its way out **0**. It hears the input and adds nothing: the same curve at all **65 points**, and room to grow into later.' },
	{ at: 37, label: 'yours', say: 'Tap a cell to split it, choose its share, go deeper, or let a silent unit bud.' },
];
const DUR = 42;
const NEAR = [[-6.2, 0, -1.2, 6.2, 2.7, 1.5], [-1.2, 0, -4.8, 1.2, 1.6, -3]];   // the dividing row and x before it, close
// what the camera keeps in view: the dish with the cells on it, and the plate leaning behind it
// the dish's oval, as three boxes from its long axis to its short (a box's empty corners would push the camera back)
const DISH = [[-8, 0, -2.3, 8, 2.6, 2.3], [-5.6, 0, -4.1, 5.6, 2.6, 4.1], [-3, 0, -5.1, 3, 2.6, 5.1]], PLATE = [-7.4, 0.3, 5.7, 7.4, 6.2, 8.3];
const BOX = [...DISH, PLATE];
const TILT = 0.38;                              // the plate leans back, an easel, its face to the camera above
const KINDS = [['none', 'as it was', 'The network as the library wrote it'], ['wider', 'wider', 'Split a unit: the same way in, the way out shared a and 1 − a'],
	['deeper', 'deeper', 'A new layer, each unit passing one old one on'], ['silent', 'silent', 'A new unit, its way out zero'], ['careless', 'careless', 'Split a unit but keep its way out whole in both halves']];
const SHARES = ['0', '1/4', '1/2', '3/4', '1'];
const S = { kind: 'none', unit: 1, a: '1/2', key: null, cells: new Map() };

// exact fractions, as the library writes them
const gcd = (a, b) => (b ? gcd(b, a % b) : a < 0n ? -a : a);
const F = (s) => { const [n, d = '1'] = String(s).split('/'); return [BigInt(n), BigInt(d)]; };
const Fs = ([n, q]) => { const k = gcd(n, q) || 1n; n /= k; q /= k; if (q < 0n) { n = -n; q = -q; } return q === 1n ? String(n) : `${n}/${q}`; };
const mul = (x, y) => { const [a, b] = F(x), [c, d] = F(y); return Fs([a * c, b * d]); };
const minus = (x, y) => { const [a, b] = F(x), [c, d] = F(y); return Fs([a * d - c * b, b * d]); };
const num = (s) => { const [a, b] = String(s).split('/'); return Number(a) / (b ? Number(b) : 1); };
const fmt = (v) => String(v).replace('-', '−');
const text = (arch, acts, layers) => [`arch ${arch} ${acts}`, ...layers.flatMap(([W, b], i) => [`L${i + 1}.W[:, :] = [${W.flat().join(', ')}]`, `L${i + 1}.b[:] = [${b.join(', ')}]`])].join('\n');

export default {
	id: 'grow', codes: ['GROW-NET2WIDER', 'GROW-NET2DEEPER', 'GROW-SILENT-UNIT'], phi: (-94 * Math.PI) / 180, ring: 64,
	name: 'grow without forgetting', who: 'Chen, Goodfellow & Shlens 2015',
	headline: ['Grow the network.', 'Keep every answer.'],
	lede: 'Four units on a glass dish draw a curve. Split a cell, add a layer, or let a silent one bud: the library checks all 65 points, and the curve stays.',
	idea: 'Net2Net (Chen, Goodfellow & Shlens 2015) grows a network without changing what it computes. Wider: copy a unit\'s way in, and share its way out between the two copies, a and 1 − a; the two halves add up to the old unit. Deeper: insert a layer that passes each unit on, the identity, which relu keeps since its inputs are never negative. A silent unit: any way in, its way out zero. Here the network is the library\'s own for its curve table (make.data D8, written for it, 1-4-1), each grown network is written as text, read by ground.text.parse and run exactly by ground.net.forward at all 65 points beside the original.',
	mode: 'grow · ground.net',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'GROW-NET2WIDER': 0, 'GROW-NET2DEEPER': 25, 'GROW-SILENT-UNIT': 31 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.cells = new Map(); S.parts = null;
		if (!keep) Object.assign(S, { kind: code === 'GROW-NET2DEEPER' ? 'deeper' : code === 'GROW-SILENT-UNIT' ? 'silent' : 'none', unit: 1, a: '1/2' });
		const { W, fw } = ctx;
		S.table = fw.make.data.fromRule('D8', SEED);
		S.ref = S.table.reference;
		S.xs = S.table.points.map(([x]) => x);
		S.base = S.xs.map((x) => fw.ground.net.forward(S.ref, x, 'exact')[0]);
		// the dish: an oval of glass, a slide under the cells, with a pale rim
		const dish = B.MeshBuilder.CreateCylinder('dish', { diameter: 17.4, height: 0.22, tessellation: 96 }, W.scene);
		dish.parent = root; dish.position.y = 0.11; dish.scaling.z = 0.62; dish.isPickable = false;
		dish.material = W.mat('dish-glass', (c) => B.Color3.Lerp(c.cyan, c.bg, W.dark ? 0.55 : 0.35), 0.38, 0.2);
		const rim = B.MeshBuilder.CreateTorus('dish-rim', { diameter: 17.4, thickness: 0.32, tessellation: 96 }, W.scene);
		rim.parent = root; rim.position.y = 0.3; rim.scaling.z = 0.62; rim.isPickable = false;
		rim.material = W.mat('dish-rim', (c) => B.Color3.Lerp(c.cyan, c.bg, W.dark ? 0.35 : 0.2), 0.7, 0.25);
		W.glow.addExcludedMesh(dish); W.glow.addExcludedMesh(rim);
		// the plate behind, leaning back on an easel, the curve on it: x from 0 to 1 across, the output up
		const board = new B.TransformNode('board', W.scene); board.parent = root; board.position.set(0, 0.45, 6.1); board.rotation.x = TILT; S.board = board;
		const frame = B.MeshBuilder.CreateBox('curve-frame', { width: 14.7, height: 5.3, depth: 0.06 }, W.scene);
		frame.parent = board; frame.position.set(0, 2.5, 0.07); frame.isPickable = false;
		frame.material = W.mat('curve-frame', (c) => B.Color3.Lerp(c.amber, c.bg, W.dark ? 0.68 : 0.62), 1, 0.2);
		const plate = B.MeshBuilder.CreateBox('curve-plate', { width: 14.4, height: 5, depth: 0.08 }, W.scene);
		plate.parent = board; plate.position.set(0, 2.5, 0); plate.isPickable = false;
		plate.material = W.mat('curve-plate', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.08 : 0.03), 1, W.dark ? 0.15 : 0.5);
		W.glow.addExcludedMesh(plate); W.glow.addExcludedMesh(frame);
		for (const [y, t] of [[-2, '−2'], [0, '0'], [1.5, '3/2']]) {
			const l = B.MeshBuilder.CreateBox(`curve-rule:${t}`, { width: 13, height: 0.025, depth: 0.02 }, W.scene);
			l.parent = board; l.position.set(0.3, this.Y(y), -0.06); l.isPickable = false; l.material = W.mat('curve-tick', (c) => B.Color3.Lerp(c.bg, c.ink, 0.3), 1, 0.3);
			W.label(t, 0.42, W.C.mute, board, new B.Vector3(-6.45, this.Y(y), -0.08), { align: 'right' });
		}
		W.label('x = 0', 0.42, W.C.mute, board, new B.Vector3(this.X(0), 0.28, -0.08), { align: 'centre' });
		W.label('1', 0.42, W.C.mute, board, new B.Vector3(this.X(1), 0.28, -0.08), { align: 'centre' });
		W.label('dots: the curve as it was · the line: as it is now', 0.4, W.C.ink, board, new B.Vector3(-6.4, 4.72, -0.08), { align: 'left' });
		// the original, as beads that stay: the memory the growing must keep
		const bead = W.mat('curve-ghost', (c) => B.Color3.Lerp(c.bg, c.ink, 0.55), 1, 0.3);
		S.xs.forEach((x, i) => {
			const s = B.MeshBuilder.CreateSphere(`ghost:${i}`, { diameter: 0.17, segments: 6 }, W.scene);
			s.parent = board; s.position.set(this.X(num(x[0])), this.Y(num(S.base[i])), -0.1); s.material = bead; s.isPickable = false;
		});
		this.sync(ctx);
	},
	exit() { S.root = null; S.board = null; S.parts = null; S.onBoard = null; S.cells = new Map(); },
	// the plate's scale, on the plate: x 0..1 across 12 units, the output 0.9 a unit (clamped to the plate)
	X(x) { return -5.7 + 12 * x; },
	Y(y) { return 2.45 + Math.max(-1.95, Math.min(1.9, (y + 0.25) * 0.9)); },

	// the grown network as text, and its cells: id, layer, where it came from, its way out
	grown() {
		const [[W1, b1], [W2, b2]] = S.ref.layers();
		const n = W1.length, u = S.unit;
		if (S.kind === 'wider' || S.kind === 'careless') {
			const W1n = [...W1.map((r) => r.slice()), W1[u].slice()], b1n = [...b1, b1[u]];
			const W2n = W2.map((r) => { const v = r[u], o = r.slice(); o[u] = S.kind === 'careless' ? v : mul(v, S.a); o.push(S.kind === 'careless' ? v : mul(v, minus('1', S.a))); return o; });
			return text(`1-${n + 1}-1`, 'relu linear', [[W1n, b1n], [W2n, b2]]);
		}
		if (S.kind === 'deeper') {
			const I = W1.map((_, i) => W1.map((__, j) => (i === j ? '1' : '0')));
			return text(`1-${n}-${n}-1`, 'relu relu linear', [[W1, b1], [I, b1.map(() => '0')], [W2, b2]]);
		}
		if (S.kind === 'silent') return text(`1-${n + 1}-1`, 'relu linear', [[[...W1, ['2']], [...b1, '-1']], [W2.map((r) => [...r, '0']), b2]]);
		return text(`1-${n}-1`, 'relu linear', [[W1, b1], [W2, b2]]);
	},
	sync(ctx) {
		if (!S.root) return;
		const { fw } = ctx;
		S.text = this.grown();
		S.net = fw.ground.text.parse(S.text);
		S.widths = S.net.widths.map(Number);
		S.ys = S.xs.map((x) => fw.ground.net.forward(S.net, x, 'exact')[0]);
		S.differ = S.ys.reduce((k, y, i) => k + (y === S.base[i] ? 0 : 1), 0);
		S.params = S.widths.reduce((t, w, i) => (i ? t + (S.widths[i - 1] + 1) * w : 0), 0);
		this.draw(ctx);
		this.syncKnobs();
	},
	// the cells, their hyphae and the curve as it is now
	draw(ctx) {
		const { W } = ctx;
		if (S.parts) { S.parts.dispose(false, true); S.onBoard.dispose(false, true); }
		const P = new B.TransformNode('grown', W.scene); P.parent = S.root; S.parts = P;
		const Q = new B.TransformNode('grown-board', W.scene); Q.parent = S.board; S.onBoard = Q;
		const layers = S.net.layers(), widths = S.widths, L = widths.length;
		const rowZ = L === 3 ? [-3.9, 0.2, 4.3] : [-4, -1.3, 1.5, 4.3];
		const ids = (li) => Array.from({ length: widths[li] }, (_, j) => {
			if (li === 0) return 'x';
			if (li === L - 1) return 'out';
			if (li === 2 && L === 4) return `p${j}`;
			return j < 4 ? `h${j}` : S.kind === 'silent' ? 'silent' : `h${S.unit}+`;
		});
		// the cells lie on the glass: x at the front, the out cell at the back by the plate it draws on, each layer a
		// row across, its units side by side, the first on the left
		const goalOf = (li, j) => new B.Vector3((j - (widths[li] - 1) / 2) * 2.35, 1.0, rowZ[li]);
		const seen = new Set();
		S.drawn = [];
		const outW = (li, j) => (li < L - 1 ? (L === 4 && li === 1 ? '1' : layers[li][0][0][j] ?? '0') : null);
		for (let li = 0; li < L; li++) ids(li).forEach((id, j) => {
			seen.add(id);
			const goal = goalOf(li, j);
			let c = S.cells.get(id);
			if (!c) {
				// a new cell starts where it comes from: a split from its parent, a relay from the unit it passes on
				const from = id.endsWith('+') ? S.cells.get(id.slice(0, -1)) : id.startsWith('p') ? S.cells.get(`h${id.slice(1)}`) : id === 'silent' ? S.cells.get('h3') : null;
				c = { pos: (from ? from.pos : goal).clone(), scale: from ? 0.4 : 1 };
				S.cells.set(id, c);
			}
			c.goal = goal; c.li = li; c.j = j;
			const v = li === L - 2 ? layers[L - 2][0][0][j] : outW(li, j);
			const node = new B.TransformNode(`cell:${id}`, W.scene); node.parent = P; node.position.copyFrom(c.pos); node.scaling.setAll(c.scale);
			const memb = B.MeshBuilder.CreateSphere(`memb:${id}`, { diameter: li === 0 || li === L - 1 ? 1.7 : 1.5, segments: 24 }, W.scene);
			memb.parent = node; memb.metadata = { cell: [li, j, id] };
			memb.material = li === 0 || li === L - 1 ? W.mat('memb-io', (cc) => B.Color3.Lerp(cc.amber, cc.bg, W.dark ? 0.3 : 0.2), 0.55, 0.35) : W.mat('memb', (cc) => B.Color3.Lerp(cc.cyan, cc.bg, W.dark ? 0.2 : 0.1), 0.36, W.dark ? 0.1 : 0.3);
			W.glow.addExcludedMesh(memb);
			// the nucleus: as large as its way out, coloured by its sign (a relay's way on is 1)
			if (li > 0 && li < L - 1) {
				const w = num(v ?? '0'), r = w === 0 ? 0.16 : 0.24 + 0.5 * Math.sqrt(Math.min(26, Math.abs(w)) / 26);
				const nuc = B.MeshBuilder.CreateSphere(`nuc:${id}`, { diameter: r * 2, segments: 16 }, W.scene);
				nuc.parent = node; nuc.isPickable = false; W.glow.addExcludedMesh(nuc);
				nuc.material = w === 0 ? W.mat('nuc-zero', (cc) => B.Color3.Lerp(cc.bg, cc.ink, 0.4), 1, 0.2) : w > 0 ? W.mat('nuc-pos', (cc) => cc.pos, 1, W.dark ? 0.3 : 0.5) : W.mat('nuc-neg', (cc) => cc.neg, 1, W.dark ? 0.3 : 0.5);
			}
			const name = li === 0 ? 'x' : li === L - 1 ? 'out' : id === 'silent' ? 'new' : id.startsWith('p') ? `p${j + 1}` : `h${j + 1}`;
			// its labels stand over it, leaning back to face a camera above the dish: its name, and over it its way out
			const lab = W.label(name, 0.6, W.C.ink, node, new B.Vector3(0, 1.15, 0), { align: 'centre' }); lab.rotation.x = 0.6;
			if (li > 0 && li < L - 1 && v != null) W.label(`×${fmt(v)}`, 0.6, num(v) < 0 ? W.C.neg : num(v) > 0 ? W.C.pos : W.C.mute, node, new B.Vector3(0, 1.8, 0.35), { align: 'centre' }).rotation.x = 0.6;
			S.drawn.push({ id, node, c, lab });
		});
		for (const id of [...S.cells.keys()]) if (!seen.has(id)) S.cells.delete(id);
		// the hyphae: from each cell to the next layer's, thick as the weight, its sign the colour (zero: none)
		S.links = [];
		layers.forEach(([Wm], li) => Wm.forEach((r, i) => r.forEach((w, j) => {
			const v = num(w); if (v === 0) return;
			const a = S.drawn.find((d) => d.c.li === li && d.c.j === j), b = S.drawn.find((d) => d.c.li === li + 1 && d.c.j === i);
			const path = this.curve(a.node.position, b.node.position);
			const tube = B.MeshBuilder.CreateTube(`hypha:${li}:${i}:${j}`, { path, radius: 0.04 + 0.05 * Math.sqrt(Math.min(26, Math.abs(v))), tessellation: 8, updatable: true }, W.scene);
			tube.parent = P; tube.isPickable = false;
			tube.material = v > 0 ? W.mat('hypha-pos', (cc) => B.Color3.Lerp(cc.pos, cc.bg, 0.2), 0.85, 0.35) : W.mat('hypha-neg', (cc) => B.Color3.Lerp(cc.neg, cc.bg, 0.2), 0.85, 0.35);
			W.glow.addExcludedMesh(tube);
			S.links.push({ tube, a, b, r: 0.04 + 0.05 * Math.sqrt(Math.min(26, Math.abs(v))) });
		})));
		// the curve as it is now: a line through the 65 points, coral where it left the dots
		const pts = S.ys.map((y, i) => new B.Vector3(this.X(num(S.xs[i][0])), this.Y(num(y)), -0.16));
		const line = B.MeshBuilder.CreateTube('curve-now', { path: pts, radius: 0.07, tessellation: 8 }, W.scene);
		line.parent = Q; line.isPickable = false;
		line.material = S.differ ? W.mat('curve-bad', (cc) => cc.coral, 1, 0.6) : W.mat('curve-ok', (cc) => cc.amber, 1, 0.6);
		S.ys.forEach((y, i) => {
			if (y === S.base[i]) return;
			const s = B.MeshBuilder.CreateSphere(`off:${i}`, { diameter: 0.26, segments: 8 }, W.scene);
			s.parent = Q; s.position.copyFrom(pts[i]); s.isPickable = false; s.material = W.mat('curve-bad', (cc) => cc.coral, 1, 0.6);
		});
		const verdict = S.differ ? `${S.differ} of 65 points moved` : 'the same at all 65 points ✓';
		W.label(verdict, 0.8, S.differ ? W.C.coral : W.C.amber, Q, new B.Vector3(0, 5.65, -0.08), { align: 'centre' });
		W.label(`${widths.join('-')} · ${S.params} numbers`, 0.62, W.C.mute, P, new B.Vector3(0, 0.24, -4.75), { align: 'centre' }).rotation.x = Math.PI / 2;
	},
	// a hypha's path: a soft arc between two cells
	curve(p0, p1) {
		const mid = B.Vector3.Lerp(p0, p1, 0.5).add(new B.Vector3(0, 0.7, 0));
		return Array.from({ length: 9 }, (_, k) => { const t = k / 8, u = 1 - t; return p0.scale(u * u).add(mid.scale(2 * u * t)).add(p1.scale(t * t)); });
	},
	frame(dt) {
		if (!S.root || !S.drawn) return;
		const k = 1 - Math.exp(-dt * 3.2);
		let moved = false;
		for (const d of S.drawn) {
			const c = d.c, before = c.pos.clone();
			c.pos.addInPlace(c.goal.subtract(c.pos).scale(k));
			c.scale += (1 - c.scale) * k;
			// a breath: each cell swells a little in its own time
			const breath = 1 + 0.025 * Math.sin(performance.now() / 700 + c.j * 1.7 + c.li);
			d.node.position.copyFrom(c.pos); d.node.scaling.setAll(c.scale * breath);
			if (B.Vector3.DistanceSquared(before, c.pos) > 1e-7) moved = true;
		}
		if (moved) for (const l of S.links) B.MeshBuilder.CreateTube(l.tube.name, { path: this.curve(l.a.node.position, l.b.node.position), radius: l.r, instance: l.tube });
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const kind = t < 7 ? 'none' : t < 19 ? 'wider' : t < 25 ? 'careless' : t < 31 ? 'deeper' : t < 37 ? 'silent' : 'wider';
		const a = t >= 13 && t < 19 ? SHARES[Math.min(4, Math.floor((t - 13) / 1.2))] : '1/2';
		const key = `${kind}:${a}`;
		if (key === S.key) return;
		S.key = key; S.kind = kind; S.a = a; S.unit = 1;
		this.sync(ctx);
	},
	pose(t, ctx) {
		const W = ctx.W, k = W.tall(), sway = 0.08 * Math.sin(t * 0.19);
		const whole = W.frame(-Math.PI / 2 + 0.2 + sway - 0.2 * k, 0.8 - 0.14 * k, BOX, 0.94);
		// at the split the camera leans in over the dividing column, then settles back
		if (t >= 7 && t < 12) {
			const near = W.frame(-Math.PI / 2 + 0.12, 0.72 - 0.12 * k, NEAR, 0.92), u = Math.min(1, (t - 7) / 1.8), e = u * u * (3 - 2 * u);
			return W.mix(whole, near, 0.8 * (t < 10.5 ? e : e * Math.max(0, (12 - t) / 1.5)));
		}
		return whole;
	},
	poses: {
		Dish: (ctx) => ctx.W.frame(-Math.PI / 2 + 0.2, 0.8 - 0.14 * ctx.W.tall(), BOX, 0.94),
		Cells: (ctx) => ctx.W.frame(-Math.PI / 2 + 0.1, 0.66 - 0.12 * ctx.W.tall(), DISH, 0.94),
		Curve: (ctx) => ctx.W.frame(-Math.PI / 2, Math.PI / 2 - TILT - 0.05, PLATE, 0.96),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const kind = ctx.choices(box, { label: 'the growth <b>Net2Net</b>', items: KINDS, value: S.kind, onpick: (v) => { S.kind = v; this.sync(ctx); } });
		const g = ctx.group(box, 'which cell <b>and its share a</b>');
		const unit = ctx.choices(g, { items: [0, 1, 2, 3].map((j) => [j, `h${j + 1}`, `split h${j + 1}`]), value: S.unit, onpick: (v) => { S.unit = +v; if (S.kind !== 'wider' && S.kind !== 'careless') S.kind = 'wider'; this.sync(ctx); } });
		const share = ctx.range(g, { label: 'a', min: 0, max: 4, step: 1, value: SHARES.indexOf(S.a), def: 2, title: 'the share of the way out the first half keeps; the second keeps 1 − a',
			show: (v) => `a = ${SHARES[v]}`, short: (v) => SHARES[v], oninput: (v) => { S.a = SHARES[v]; if (S.kind !== 'wider') S.kind = 'wider'; this.sync(ctx); } });
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'the library runs both <b>ground.net.forward</b>').append(read);
		S.knobs = { kind, unit, share, read };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K || !S.net) return;
		K.kind.set(S.kind); K.unit.set(S.unit); K.share.set(SHARES.indexOf(S.a));
		const what = { none: 'the network as written', wider: `h${S.unit + 1} split, its way out ${S.a} and ${minus('1', S.a)}`, careless: `h${S.unit + 1} copied, its way out whole in both`, deeper: 'one layer deeper, each unit passed on', silent: 'a silent unit, its way out 0' }[S.kind];
		K.read.innerHTML = [
			`${what} · ${S.widths.join('-')}, ${S.params} numbers`,
			S.differ ? `<b class="bad">${S.differ} of 65 points moved</b>: it forgot` : 'the same output at <b>all 65 points</b> ✓',
			'<span>tap a cell: it divides · the share a · deeper · silent</span>',
		].join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (!md.cell) return null;
		const [li, j] = md.cell, L = S.widths.length, layers = S.net.layers();
		if (li === 0) return '<b>x</b>: from 0 to 1, at 65 points';
		if (li === L - 1) return `<b>out</b>: the curve · ${S.differ ? `<b class="bad">moved at ${S.differ}</b>` : 'unchanged'}`;
		const [Wm, b] = layers[li - 1], v = layers[li][0][0][j];
		const way = li === 1 ? `relu(${fmt(Wm[j][0])}·x ${num(b[j]) < 0 ? '−' : '+'} ${fmt(String(b[j]).replace('-', ''))})` : `passes h${j + 1} on`;
		return `<b>${li === 1 ? `h${j + 1}` : `p${j + 1}`}</b> = ${way}<br>its way out: ×${fmt(v)}${li === 1 && L === 3 ? '<br><span>tap: it divides</span>' : ''}`;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		if (!md.cell) return;
		const [li, j] = md.cell;
		if (li === 1 && S.widths.length === 3 && j < 4) { S.kind = 'wider'; S.unit = j; this.sync(ctx); }
	},

	// ---------------------------------------------------------------- the maths and the code
	maths() {
		const out = [];
		const [[, b1], [W2, b2]] = S.ref.layers();
		const h = (j) => sub(mi('h'), mn(j + 1));
		out.push(says('the curve, as the library wrote it'));
		out.push(block(mi('f'), paren(mi('x')), mo('='), ...W2[0].flatMap((v, j) => [mo(j === 0 ? (num(v) < 0 ? '−' : '') : num(v) < 0 ? '−' : '+'), mn(fmt(String(v).replace('-', ''))), relu(row(mi('x'), ...(num(b1[j]) === 0 ? [] : [mo('−'), mn(fmt(String(b1[j]).replace('-', '')))])))]), mo('−'), mn(fmt(String(b2[0]).replace('-', '')))));
		const u = S.unit, v = W2[0][u];
		if (S.kind === 'wider') {
			out.push(says(`wider: h${u + 1} in two, its way out shared`));
			out.push(block(mn(fmt(v)), h(u), mo('='), mn(fmt(mul(v, S.a))), h(u), mo('+'), mn(fmt(mul(v, minus('1', S.a)))), sub(mi('h'), mi(`${u + 1}′`))));
			out.push(block(mt('since '), sub(mi('h'), mi(`${u + 1}′`)), mo('='), h(u), mt(': '), mi('a'), mo('+'), paren(row(mn(1), mo('−'), mi('a'))), mo('='), mn(1)));
		} else if (S.kind === 'careless') {
			out.push(says(`careless: h${u + 1} copied, its way out kept whole in both`));
			out.push(block(mn(fmt(v)), h(u), mo('+'), mn(fmt(v)), sub(mi('h'), mi(`${u + 1}′`)), mo('='), mn(fmt(mul(v, '2'))), h(u), mo('≠'), mn(fmt(v)), h(u)));
		} else if (S.kind === 'deeper') {
			out.push(says('deeper: a layer that passes each unit on'));
			out.push(block(sub(mi('p'), mi('j')), mo('='), relu(row(sub(mi('h'), mi('j')))), mo('='), sub(mi('h'), mi('j')), mt('  since '), sub(mi('h'), mi('j')), mo('≥'), mn(0)));
		} else if (S.kind === 'silent') {
			out.push(says('silent: a new unit, its way out zero'));
			out.push(block(mn(0), mo('·'), relu(row(mn(2), mi('x'), mo('−'), mn(1))), mo('='), mn(0)));
		}
		out.push(says('the library runs both at every point'));
		out.push(block(mt(S.differ ? `different at ${S.differ} of 65 points` : 'the same at 65 of 65 points'), mt(` · ${S.params} numbers`)));
		return out;
	},
	code() {
		return { tabs: [{ id: 'net', label: 'network', text: S.text, lang: 'text' }], note: 'The grown network as text, as the library reads it (ground.text.parse); ground.net.forward runs it exactly at the 65 points of make.data D8.' };
	},
	focus(ctx, code) {
		const kind = code === 'GROW-NET2DEEPER' ? 'deeper' : code === 'GROW-SILENT-UNIT' ? 'silent' : code === 'GROW-NET2WIDER' ? 'wider' : null;
		if (kind && kind !== S.kind) { S.kind = kind; this.sync(ctx); }
	},
	probe: () => ({ kind: S.kind, unit: S.unit, a: S.a, widths: S.widths, differ: S.differ, params: S.params, out: (S.ys || []).slice(0, 5) }),

	// ---------------------------------------------------------------- its likeness: a cell dividing
	emblem(W, node) {
		const m = W.mat('memb', (cc) => B.Color3.Lerp(cc.cyan, cc.bg, W.dark ? 0.2 : 0.1), 0.36, 0.3);
		for (const dx of [-0.42, 0.42]) {
			const s = B.MeshBuilder.CreateSphere('emb-cell', { diameter: 1.25, segments: 20 }, W.scene);
			s.parent = node; s.position.set(dx, 1.0, 0); s.material = m;
			const n = B.MeshBuilder.CreateSphere('emb-nuc', { diameter: 0.5, segments: 12 }, W.scene);
			n.parent = node; n.position.set(dx * 1.15, 1.0, 0); n.material = W.mat('nuc-neg', (cc) => cc.neg, 1, 0.5);
		}
	},
};
