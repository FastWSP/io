/* fastwsp.com lab, a system: the logic workbench (BUILD-MCCULLOCH-PITTS; McCulloch & Pitts 1943, Minsky & Papert 1969).
 * A slate with a gate chalked on it, as fastwsp's make.build writes it (relu, then linear): AND, OR, NOT and XOR. Two
 * levers are the inputs, a bulb the output; on the floor, the square of the four inputs, each tile lit where the gate
 * says 1. Every value is the library's: the network is written as text, read by ground.text.parse and run exactly by
 * ground.net.forward. With one unit only, a glass blade is the unit's line w0·x0 + w1·x1 + b = 0: turn it, and for
 * XOR no blade gets all four tiles right.
 */
import { block, row, mi, mn, mo, mt, says, sub, paren, relu } from '../mathml.js';

const B = window.BABYLON;
const GATES = {
	AND: { arch: '2-1-1', L: [[[[1, 1]], [-1]], [[[1]], [0]]], truth: [0, 0, 0, 1], say: 'relu(x0 + x1 − 1)' },
	OR: { arch: '2-1-1', L: [[[[-1, -1]], [1]], [[[-1]], [1]]], truth: [0, 1, 1, 1], say: '1 − relu(1 − x0 − x1)' },
	NOT: { arch: '1-1-1', L: [[[[-1]], [1]], [[[1]], [0]]], truth: [1, 0], say: 'relu(1 − x)' },
	XOR: { arch: '2-2-1', L: [[[[1, 1], [1, 1]], [0, -1]], [[[1, -2]], [0]]], truth: [0, 1, 1, 0], say: 'relu(x0 + x1) − 2·relu(x0 + x1 − 1)' },
};
const text = (arch, L) => [`arch ${arch} relu linear`, ...L.flatMap(([W, b], i) => [`L${i + 1}.W[:, :] = [${W.flat().join(', ')}]`, `L${i + 1}.b[:] = [${b.join(', ')}]`])].join('\n');
const fmt = (v) => String(v).replace('-', '−');
const half = (v) => (Number.isInteger(v) ? String(Math.abs(v)) : `${Math.abs(v * 2)}/2`);
// w0·a + w1·b + c, written with its signs: 1·x0 − 1·x1 − 1/2 → x0 − x1 − 1/2
function lin(terms) {
	const out = [];
	for (const [w, x] of terms) {
		if (w === 0) continue;
		out.push(mo(w < 0 ? (out.length ? '−' : '−') : out.length ? '+' : ''));
		if (!x) out.push(mn(half(w)));
		else { if (Math.abs(w) !== 1) out.push(mn(half(w)), mo('·')); out.push(x); }
	}
	return out.length ? out : [mn(0)];
}
const num = (s) => { const [a, b] = String(s).split('/'); return Number(a) / (b ? Number(b) : 1); };
const BEATS = [
	{ at: 0, label: 'AND', say: '**McCulloch & Pitts, 1943**: a neuron adds what comes in and fires past a threshold. AND is relu(x0 + x1 − 1): **five numbers**, written by hand, never trained.' },
	{ at: 8, label: 'OR', say: 'OR is 1 − relu(1 − x0 − x1): the same neuron with other numbers. The bulb lights on three of the four tiles.' },
	{ at: 14, label: 'NOT', say: 'NOT is relu(1 − x): **four numbers**. With AND, OR and NOT, any switching circuit can be written.' },
	{ at: 19, label: 'one line?', say: 'XOR wants 01 and 10, not 00 or 11. **One unit draws one line** across the square, and no line splits them (Minsky & Papert, 1969): three of four at best.' },
	{ at: 28, label: 'two units', say: '**XOR needs a hidden layer**: h1 = relu(x0 + x1), h2 = relu(x0 + x1 − 1), and out = h1 − 2·h2. At 1, 1 that is 2 − 2 = 0. **Nine numbers.**' },
	{ at: 36, label: 'yours', say: 'Pull the levers, pick a gate, or give XOR one unit and turn its line yourself.' },
];
const DUR = 42;
const BOX = [-8.1, 0, -5.6, 8.5, 9.8, 3.5];   // what the camera keeps in view: slate, levers, tray and bulb (measured)
// the line the play sweeps for XOR with one unit: a few honest tries, each scored by the library
const TRIES = [[1, 1, -0.5], [1, 1, -1.5], [1, -1, -0.5], [-1, 1, -0.5], [2, 2, -1], [1, 1, -1]];
const S = { gate: 'AND', x: [1, 1], one: false, w: [1, 1, -0.5], key: null, parts: null };

export default {
	id: 'logic', codes: ['BUILD-MCCULLOCH-PITTS', 'BUILD-STEP', 'BUILD-TRUTH-TABLE'], phi: -Math.PI / 3,
	name: 'AND, OR, NOT, XOR', who: 'McCulloch & Pitts 1943 · Minsky & Papert 1969',
	headline: ['The first neuron.', 'Written by hand.'],
	lede: 'A gate chalked on a slate, run by the library: pull the levers, pick a gate, or try to make XOR with one unit.',
	idea: 'fastwsp\'s make.build writes the old gates as two-layer networks, relu then linear: AND in five numbers, OR in five, NOT in four, XOR in nine. Here each one is written as text, read by the library (ground.text.parse) and run exactly (ground.net.forward), on the inputs the levers set and on all four tiles of the square. One unit draws one line across the square; XOR needs two.',
	mode: 'make.build · ground.net',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'BUILD-MCCULLOCH-PITTS': 0, 'BUILD-STEP': 19, 'BUILD-TRUTH-TABLE': 28 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null;
		if (!keep) Object.assign(S, { gate: 'AND', x: [1, 1], one: false, w: [1, 1, -0.5] });
		const { W } = ctx;
		S.chalk = W.mat('chalk', () => new B.Color3(0.93, 0.91, 0.86), 1, 0.75);
		S.chalkY = W.mat('chalk-y', () => new B.Color3(1, 0.78, 0.36), 1, 0.8);
		// the slate on a walnut frame, standing at the back
		const frame = B.MeshBuilder.CreateBox('slate-frame', { width: 16.2, height: 8.2, depth: 0.3 }, W.scene);
		frame.parent = root; frame.position.set(0, 5.7, 3.35); frame.isPickable = false;
		frame.material = W.mat('walnut', () => W.wood(0.36, 0.24, 0.15), 1, 0.05);
		const slate = B.MeshBuilder.CreatePlane('slate', { width: 15.6, height: 7.6 }, W.scene);
		slate.parent = root; slate.position.set(0, 5.7, 3.18); slate.isPickable = false;
		slate.material = W.mat('slate', () => new B.Color3(0.12, 0.135, 0.14), 1, W.dark ? 0.05 : 0.18);
		W.glow.addExcludedMesh(slate); W.glow.addExcludedMesh(frame);
		// the square of the four inputs, on the floor in front
		// a tray tilted toward the camera, like a lectern: x0 runs across it, x1 up it
		S.tray = new B.TransformNode('tray', W.scene); S.tray.parent = root; S.tray.position.set(0, 0.55, -3.3); S.tray.rotation.x = -0.62;
		const bed = B.MeshBuilder.CreateBox('tray-bed', { width: 4.5, height: 0.16, depth: 4.5 }, W.scene);
		bed.parent = S.tray; bed.position.y = -0.1; bed.isPickable = false;
		bed.material = W.mat('walnut', () => W.wood(0.36, 0.24, 0.15), 1, 0.05);
		S.tiles = [];
		for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
			const t = B.MeshBuilder.CreateBox(`tile:${a}${b}`, { width: 1.8, height: 0.14, depth: 1.8 }, W.scene);
			t.parent = S.tray; t.position.set(-1 + a * 2, 0.07, -1 + b * 2); t.metadata = { tile: [a, b] };
			const lab = W.label(`${a} ${b}`, 0.5, new B.Color3(0.15, 0.1, 0.05), S.tray, new B.Vector3(-1 + a * 2, 0.16, -1 + b * 2), { align: 'centre' });
			lab.rotation.x = Math.PI / 2;
			S.tiles.push({ mesh: t, a, b, lab });
		}
		const ax0 = W.label('x0 →', 0.4, W.C.ink, S.tray, new B.Vector3(0, 0.05, -2.6), { align: 'centre' }); ax0.rotation.x = Math.PI / 2;
		const ax1 = W.label('x1 ↑', 0.4, W.C.ink, S.tray, new B.Vector3(-2.45, 0.05, 0), { align: 'right' }); ax1.rotation.x = Math.PI / 2;
		// the blade: one unit's line across the square
		S.blade = B.MeshBuilder.CreateBox('blade', { width: 5.6, height: 0.9, depth: 0.05 }, W.scene);
		S.blade.parent = S.tray; S.blade.isPickable = false;
		S.blade.material = W.mat('blade', (c) => c.amber, 0.45, 0.7);
		// two levers and the bulb
		S.levers = [0, 1].map((i) => {
			const base = B.MeshBuilder.CreateBox(`lever-base:${i}`, { width: 1.1, height: 0.35, depth: 0.8 }, W.scene);
			base.parent = root; base.position.set(-6.6 + i * 1.6, 0.18, -1.2); base.metadata = { lever: i };
			base.material = W.mat('brass', () => new B.Color3(0.72, 0.55, 0.26), 1, 0.12);
			const pivot = new B.TransformNode(`lever-pivot:${i}`, W.scene); pivot.parent = base; pivot.position.y = 0.18;
			const handle = B.MeshBuilder.CreateCylinder(`lever:${i}`, { diameter: 0.16, height: 1.5 }, W.scene);
			handle.parent = pivot; handle.position.y = 0.75; handle.metadata = { lever: i };
			handle.material = W.mat('steel', (c) => B.Color3.Lerp(c.ink, c.bg, 0.35), 1, 0.1);
			const knob = B.MeshBuilder.CreateSphere(`lever-knob:${i}`, { diameter: 0.42, segments: 16 }, W.scene);
			knob.parent = pivot; knob.position.y = 1.5; knob.metadata = { lever: i };
			W.label(`x${i}`, 0.5, W.C.ink, root, new B.Vector3(-6.6 + i * 1.6, 0.2, -1.95), { align: 'centre' });
			return { base, pivot, knob, tilt: 0 };
		});
		const stand = B.MeshBuilder.CreateCylinder('bulb-stand', { diameterTop: 0.5, diameterBottom: 0.9, height: 0.5 }, W.scene);
		stand.parent = root; stand.position.set(6.6, 0.25, -1.2); stand.isPickable = false;
		stand.material = W.mat('brass', () => new B.Color3(0.72, 0.55, 0.26), 1, 0.12);
		S.bulb = B.MeshBuilder.CreateSphere('bulb', { diameter: 1.25, segments: 24 }, W.scene);
		S.bulb.parent = root; S.bulb.position.set(6.6, 1.15, -1.2); S.bulb.metadata = { bulb: true };
		S.bulbLabel = null;
		this.sync(ctx);
	},
	exit() { S.root = null; S.parts = null; },

	// the network on the slate: the gate as the library has it, or one unit for the line
	net(ctx) {
		const g = GATES[S.gate];
		const t = S.one && S.gate !== 'NOT' ? text('2-1-1', [[[[S.w[0], S.w[1]]], [S.w[2]]], [[[1]], [0]]]) : text(g.arch, g.L);
		return { t, net: ctx.fw.ground.text.parse(t) };
	},
	run(ctx, net, x) { return ctx.fw.ground.net.forward(net, x.map(String), 'exact'); },
	sync(ctx) {
		if (!S.root) return;
		const { W } = ctx, g = GATES[S.gate], n = S.gate === 'NOT' ? 1 : 2;
		const { t, net } = this.net(ctx);
		S.text = t; S.netObj = net;
		const x = S.x.slice(0, n);
		S.out = this.run(ctx, net, x)[0];
		// every tile, run by the library
		S.right = 0;
		S.tileOut = S.tiles.map((tile) => {
			const xi = n === 1 ? [tile.a] : [tile.a, tile.b];
			const y = this.run(ctx, net, xi)[0], want = n === 1 ? g.truth[tile.a] : g.truth[tile.a * 2 + tile.b];
			const fires = num(y) > 0, ok = S.one && S.gate !== 'NOT' ? (fires ? 1 : 0) === want : num(y) === want;
			if (n === 2 || tile.b === 0) S.right += ok ? 1 : 0;
			const here = tile.a === S.x[0] && (n === 1 || tile.b === S.x[1]);
			const off = n === 1 && tile.b === 1;
			tile.mesh.setEnabled(!off); tile.lab.setEnabled(!off);
			tile.mesh.material = off ? null : !ok ? W.mat('tile-bad', (c) => c.coral, 1, 0.45) : (S.one && S.gate !== 'NOT' ? fires : num(y) > 0) ? W.mat('tile-on', (c) => c.amber, 1, 0.55) : W.mat('tile-off', (c) => B.Color3.Lerp(c.bg, c.ink, 0.22), 1, 0.08);
			tile.mesh.position.y = here ? 0.3 : 0.07; tile.lab.position.y = here ? 0.39 : 0.16;
			return { x: xi, y, ok, want };
		});
		S.of = n === 1 ? 2 : 4;
		this.drawSlate(ctx, net, x);
		// the blade, where the unit's line crosses the square (tile centres at x0, x1 ∈ {0, 1})
		const showBlade = S.one && S.gate !== 'NOT';
		S.blade.setEnabled(showBlade);
		if (showBlade) {
			const [w0, w1, b] = S.w, c = [0.5, 0.5];
			const len = Math.hypot(w0, w1) || 1;
			const d = -(w0 * c[0] + w1 * c[1] + b) / len;             // from the square's centre to the line, in tile units
			const px = c[0] + (w0 / len) * d, py = c[1] + (w1 / len) * d;
			S.blade.position.set(-1 + px * 2, 0.45, -1 + py * 2);
			S.blade.rotation.y = Math.atan2(w0, w1);          // its long side along the line: (cos θ, −sin θ) ∥ (−w1, w0)
		}
		S.bulb.material = num(S.out) > 0 ? W.mat('bulb-on', (c) => c.amber, 1, 1) : W.mat('bulb-off', (c) => B.Color3.Lerp(c.bg, c.ink, 0.18), 0.85, 0.05);
		if (S.bulbLabel) S.bulbLabel.dispose(false, true);
		S.bulbLabel = W.label(`out ${fmt(S.out)}`, 0.55, W.C.ink, S.root, new B.Vector3(7.5, 1.15, -1.2), { align: 'left' });
		this.syncKnobs();
	},
	// chalk on the slate: inputs, units with their sums, the output; each weight written on its wire
	drawSlate(ctx, net, x) {
		const { W } = ctx;
		if (S.parts) S.parts.dispose(false, true);
		const P = new B.TransformNode('chalked', W.scene); P.parent = S.root; S.parts = P;
		const layers = net.layers(), widths = net.widths.map(Number), Z = 3.08;
		const col = [-5.2, 0, 5.2];
		const at = (li, j) => new B.Vector3(col[li], 5.7 + ((widths[li] - 1) / 2 - j) * 2.6, Z);
		// the hidden values, worked out here to chalk them (whole numbers: exact); the output is the library's (S.out)
		const h = [x.map(String)];
		let a = x.map(String);
		for (const [Wm, b, act] of layers) {
			const z = Wm.map((r, i) => r.reduce((s, w, c) => s + num(w) * num(a[c]), num(b[i])));
			a = z.map((v) => String(act === 'relu' ? Math.max(0, v) : v));
			h.push(a);
		}
		const lineMat = (w) => (num(w) < 0 ? S.chalkY : S.chalk);
		layers.forEach(([Wm], li) => Wm.forEach((r, i) => r.forEach((w, c) => {
			const p0 = at(li, c), p1 = at(li + 1, i), v = num(w);
			if (v === 0) return;
			const tube = B.MeshBuilder.CreateTube(`chalk:${li}:${i}:${c}`, { path: [p0, p1], radius: 0.035 + 0.03 * Math.min(3, Math.abs(v)), tessellation: 6 }, W.scene);
			tube.parent = P; tube.material = lineMat(w); tube.isPickable = false;
			const mid = B.Vector3.Lerp(p0, p1, 0.42).add(new B.Vector3(0, 0.32, -0.02));
			W.label(fmt(w), 0.46, v < 0 ? new B.Color3(1, 0.78, 0.36) : new B.Color3(0.93, 0.91, 0.86), P, mid, { align: 'centre' });
		})));
		widths.forEach((n, li) => {
			for (let j = 0; j < n; j++) {
				const p = at(li, j), val = num(h[li][j]), on = val > 0;
				const disc = B.MeshBuilder.CreateCylinder(`unit:${li}:${j}`, { diameter: li === 0 ? 1.15 : 1.0, height: 0.12, tessellation: 40 }, W.scene);
				disc.parent = P; disc.rotation.x = Math.PI / 2; disc.position = p.clone();
				disc.material = on ? W.mat(`u-on:${Math.min(2, Math.round(val))}`, (c) => B.Color3.Lerp(c.amber, new B.Color3(1, 0.95, 0.8), Math.min(1, val) * 0.25), 1, 0.35 + 0.3 * Math.min(1, val)) : W.mat('u-off', () => new B.Color3(0.22, 0.23, 0.24), 1, 0.05);
				disc.metadata = li === 0 ? { lever: j } : { unit: [li, j] };
				const rim = B.MeshBuilder.CreateTorus(`rim:${li}:${j}`, { diameter: li === 0 ? 1.2 : 1.05, thickness: 0.06, tessellation: 40 }, W.scene);
				rim.parent = P; rim.rotation.x = Math.PI / 2; rim.position = p.clone(); rim.material = S.chalk; rim.isPickable = false;
				W.label(fmt(h[li][j]), 0.6, on ? new B.Color3(0.15, 0.1, 0.05) : new B.Color3(0.93, 0.91, 0.86), P, p.add(new B.Vector3(0, 0, -0.1)), { align: 'centre' });
				const name = li === 0 ? `x${j}` : li === widths.length - 1 ? 'out' : `h${j + 1}`;
				W.label(name, 0.42, new B.Color3(0.75, 0.74, 0.7), P, p.add(new B.Vector3(0, li === 0 ? -0.95 : 0.85, 0)), { align: 'centre' });
				if (li > 0) W.label(`b ${fmt(layers[li - 1][1][j])}`, 0.36, new B.Color3(0.75, 0.74, 0.7), P, p.add(new B.Vector3(0, -0.85, 0)), { align: 'centre' });
			}
		});
		const g = GATES[S.gate];
		W.label(S.one && S.gate !== 'NOT' ? 'one unit: w0·x0 + w1·x1 + b' : `${S.gate} = ${g.say}`, 0.5, new B.Color3(1, 0.78, 0.36), P, new B.Vector3(-7.3, 9.0, Z), { align: 'left' });
		W.label(`${S.right} of ${S.of} right`, 0.5, S.right === S.of ? new B.Color3(0.93, 0.91, 0.86) : new B.Color3(1, 0.47, 0.4), P, new B.Vector3(7.3, 9.0, Z), { align: 'right' });
		for (const m of P.getChildMeshes()) W.glow.addExcludedMesh(m);
	},
	frame(dt) {
		if (!S.root) return;
		const k = 1 - Math.exp(-dt * 9);
		S.levers.forEach((l, i) => { const goal = S.x[i] ? -0.55 : 0.55; l.tilt += (goal - l.tilt) * k; l.pivot.rotation.z = l.tilt; l.base.setEnabled(i === 0 || S.gate !== 'NOT'); });
		const on = num(S.out) > 0;
		for (const l of S.levers) l.knob.material = S.x[S.levers.indexOf(l)] ? S.ctx.W.mat('knob-on', (c) => c.amber, 1, 0.8) : S.ctx.W.mat('knob-off', (c) => B.Color3.Lerp(c.bg, c.ink, 0.5), 1, 0.1);
		S.bulb.scaling.setAll(1 + (on ? 0.04 * Math.sin(performance.now() / 260) : 0));
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const gate = t < 8 ? 'AND' : t < 14 ? 'OR' : t < 19 ? 'NOT' : 'XOR';
		const one = t >= 19 && t < 28;
		const step = Math.floor(t / 1.6) % 4, x = [(step >> 1) & 1, step & 1];
		const w = one ? TRIES[Math.min(TRIES.length - 1, Math.floor((t - 19) / 1.5))] : S.w;
		const key = JSON.stringify([gate, one, x, w]);
		if (key === S.key) return;
		S.key = key; S.gate = gate; S.one = one; S.x = x; S.w = w.slice();
		this.sync(ctx);
	},
	pose(t, ctx) { const k = ctx.W.tall(); return ctx.W.frame(-Math.PI / 2 + 0.12 * Math.sin(t * 0.2) - 0.42 * k, 1.25 - 0.12 * k, BOX); },
	poses: {
		Slate: (ctx) => ctx.W.frame(-Math.PI / 2, 1.42, [-8.1, 1.6, 3.2, 8.1, 9.8, 3.5], 0.94),
		Square: (ctx) => ({ alpha: -Math.PI / 2, beta: 0.95, radius: ctx.W.fitRadius(7, 6), target: [0, 0.8, -3.3] }),
		Side: (ctx) => ctx.W.frame(-Math.PI / 2 - 0.75, 1.15, BOX),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const gate = ctx.choices(box, { label: 'the gate <b>make.build</b>', items: Object.keys(GATES).map((g) => [g, g, `${g} = ${GATES[g].say}`]), value: S.gate, onpick: (v) => { S.gate = v; this.sync(ctx); } });
		const ins = ctx.group(box, 'the inputs');
		const xs = [0, 1].map((i) => ctx.toggle(ins, { label: `x${i}`, value: !!S.x[i], title: `the lever x${i}: 0 or 1`, onflip: (on) => { S.x[i] = on ? 1 : 0; this.sync(ctx); } }));
		const lineG = ctx.group(box, 'one unit only <b>a line</b>');
		const one = ctx.toggle(lineG, { label: 'one unit', value: S.one, title: 'Replace the gate by one unit, relu(w0·x0 + w1·x1 + b): it fires on one side of a line', onflip: (on) => { S.one = on; this.sync(ctx); } });
		const ws = ['w0', 'w1', 'b'].map((label, i) => ctx.range(lineG, { label, min: -3, max: 3, step: 0.5, value: S.w[i], def: [1, 1, -0.5][i], title: `${label} of the one unit`,
			show: (v) => `${label} = ${fmt(v)}`, short: (v) => fmt(v), oninput: (v) => { S.w[i] = v; if (!S.one) { S.one = true; } this.sync(ctx); } }));
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'the library says <b>ground.net.forward</b>').append(read);
		S.knobs = { gate, xs, one, ws, read };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K) return;
		K.gate.set(S.gate); K.xs.forEach((x, i) => { x.set(!!S.x[i]); x.el.hidden = S.gate === 'NOT' && i === 1; }); K.one.set(S.one); K.ws.forEach((k, i) => k.set(S.w[i]));
		const n = S.gate === 'NOT' ? 1 : 2;
		const lines = [`${S.gate}(${S.x.slice(0, n).join(', ')}) = <b>${fmt(S.out)}</b> · right on <b class="${S.right === S.of ? '' : 'bad'}">${S.right} of ${S.of}</b> tiles`];
		if (S.one && S.gate === 'XOR') lines.push(S.right === 4 ? 'one line split them' : '<b>one line cannot split XOR</b>: 3 of 4 at best');
		else if (S.one && S.gate !== 'NOT') lines.push(S.right === 4 ? `one line does ${S.gate}` : 'turn w0, w1, b: the blade moves');
		else { const w = S.netObj.widths.map(Number); lines.push(`${w.reduce((t, n, i) => (i ? t + (w[i - 1] + 1) * n : 0), 0)} numbers · ${w.join('-')}`); }
		lines.push('<span>tap a lever or a tile · turn the line</span>');
		K.read.innerHTML = lines.join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.lever != null) return `<b>x${md.lever}</b> = ${S.x[md.lever]}<br><span>tap: pull the lever</span>`;
		if (md.tile) { const t = S.tileOut[S.tiles.findIndex((x) => x.a === md.tile[0] && x.b === md.tile[1])]; return `<b>${t.x.join(', ')}</b> → ${fmt(t.y)} ${t.ok ? '✓' : `<b class="bad">✗ should be ${t.want}</b>`}<br><span>tap: set the levers here</span>`; }
		if (md.unit) return `<b>${md.unit[0] === S.netObj.widths.length - 1 ? 'out' : `h${md.unit[1] + 1}`}</b>: the sum of its wires plus its bias, through ${S.netObj.layers()[md.unit[0] - 1][2]}`;
		if (md.bulb) return `the output: <b>${fmt(S.out)}</b>`;
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		if (md.lever != null) { S.x[md.lever] = 1 - S.x[md.lever]; this.sync(ctx); }
		if (md.tile) { S.x = md.tile.slice(); this.sync(ctx); }
	},

	// ---------------------------------------------------------------- the maths and the code
	maths() {
		const n = S.gate === 'NOT' ? 1 : 2, x = S.x.slice(0, n).map(String);
		const out = [];
		const X = (i) => sub(mi('x'), mn(i));
		if (S.one && S.gate !== 'NOT') {
			const [w0, w1, b] = S.w;
			out.push(says('one unit: one line'));
			out.push(block(mi('y'), mo('='), relu(row(sub(mi('w'), mn(0)), X(0), mo('+'), sub(mi('w'), mn(1)), X(1), mo('+'), mi('b')))));
			out.push(block(mi('y'), mo('='), relu(row(...lin([[w0, mn(x[0])], [w1, mn(x[1])], [b, null]]))), mo('='), mn(fmt(S.out))));
			out.push(says('it fires on one side of the line'));
			out.push(block(...lin([[w0, X(0)], [w1, X(1)], [b, null]]), mo('='), mn(0)));
			if (S.gate === 'XOR') out.push(says('no line has 01 and 10 on one side, 00 and 11 on the other: Minsky & Papert 1969'));
		} else if (S.gate === 'XOR') {
			const s = num(x[0]) + num(x[1]);
			out.push(says('XOR, the library\'s nine numbers'));
			out.push(block(sub(mi('h'), mn(1)), mo('='), relu(row(X(0), mo('+'), X(1))), mo('='), mn(Math.max(0, s))));
			out.push(block(sub(mi('h'), mn(2)), mo('='), relu(row(X(0), mo('+'), X(1), mo('−'), mn(1))), mo('='), mn(Math.max(0, s - 1))));
			out.push(block(mi('out'), mo('='), sub(mi('h'), mn(1)), mo('−'), mn(2), sub(mi('h'), mn(2)), mo('='), mn(Math.max(0, s)), mo('−'), mn(2 * Math.max(0, s - 1)), mo('='), mn(fmt(S.out))));
		} else {
			const f = { AND: () => relu(row(X(0), mo('+'), X(1), mo('−'), mn(1))), OR: () => row(mn(1), mo('−'), relu(row(mn(1), mo('−'), X(0), mo('−'), X(1)))), NOT: () => relu(row(mn(1), mo('−'), X(0))) }[S.gate];
			out.push(says(`${S.gate}, as make.build writes it`));
			out.push(block(mi('out'), mo('='), f()));
			out.push(block(mi('out'), paren(row(...x.flatMap((v, i) => (i ? [mo(','), mn(v)] : [mn(v)])))), mo('='), mn(fmt(S.out))));
		}
		out.push(says('the square'));
		out.push(block(mt(`right on ${S.right} of ${S.of} tiles`)));
		return out;
	},
	code() {
		return { tabs: [{ id: 'net', label: 'network', text: S.text, lang: 'text' }], note: 'The network as the library writes it (ground.text.render); in Python, fastwsp.make.build gives the same numbers.' };
	},
	focus() {},
	probe: () => ({ gate: S.gate, x: S.x.slice(), one: S.one, w: S.w.slice(), out: S.out, right: S.right, of: S.of, tiles: (S.tileOut || []).map((t) => t.y) }),

	// ---------------------------------------------------------------- its likeness: a lever and a lit bulb
	emblem(W, node) {
		const base = B.MeshBuilder.CreateBox('emb-lever-base', { width: 1.1, height: 0.35, depth: 0.8 }, W.scene);
		base.parent = node; base.position.set(-0.9, 0.18, 0); base.material = W.mat('brass', () => new B.Color3(0.72, 0.55, 0.26), 1, 0.12);
		const h = B.MeshBuilder.CreateCylinder('emb-lever', { diameter: 0.16, height: 1.5 }, W.scene);
		h.parent = node; h.position.set(-1.2, 0.95, 0); h.rotation.z = 0.5; h.material = W.mat('steel', (c) => B.Color3.Lerp(c.ink, c.bg, 0.35), 1, 0.1);
		const k = B.MeshBuilder.CreateSphere('emb-knob', { diameter: 0.42 }, W.scene);
		k.parent = node; k.position.set(-1.55, 1.62, 0); k.material = W.mat('knob-on', (c) => c.amber, 1, 0.8);
		const bulb = B.MeshBuilder.CreateSphere('emb-bulb', { diameter: 1.2, segments: 20 }, W.scene);
		bulb.parent = node; bulb.position.set(0.9, 0.9, 0); bulb.material = W.mat('bulb-on', (c) => c.amber, 1, 1);
	},
};
