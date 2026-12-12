/* fastwsp.com lab, a system: parity with n units (BUILD-PARITY; Rumelhart, Hinton & Williams 1986), as a harbour.
 * The bits are stones on a pier; the count s is the water, one step higher for every bit that is 1. Hidden unit k is
 * relu(s − k): exactly the depth of water over step k. The output adds the depths with the signs 1, −2, 2, −2 … and
 * the lamp at the end of the pier burns when that sum is 1: odd. The network is fastwsp's make.build.parity(n), written
 * as text, read and run exactly by the library; the library also runs every one of the 2^n inputs. Between whole
 * counts the same network draws a triangle wave, exact where it is asked and 1/2 between.
 */
import { block, row, mi, mn, mo, mt, says, sub, sup, paren, relu } from '../mathml.js';

const B = window.BABYLON;
const H = 0.7, XW = 1.3;            // a step's rise and its width
const parityText = (n) => [`arch ${n}-${n}-1 relu linear`, `L1.W[:, :] = [${Array(n * n).fill(1).join(', ')}]`, `L1.b[:] = [${Array.from({ length: n }, (_, k) => -k).join(', ')}]`,
	`L2.W[:, :] = [${Array.from({ length: n }, (_, k) => (k === 0 ? 1 : k % 2 ? -2 : 2)).join(', ')}]`, 'L2.b[:] = [0]'].join('\n');
const sign = (k) => (k === 0 ? 1 : k % 2 ? -2 : 2);
const fmt = (v) => String(v).replace('-', '−');
const num = (s) => { const [a, b] = String(s).split('/'); return Number(a) / (b ? Number(b) : 1); };
// a count in quarters, as the library reads numbers: 3, 1/2, 5/4
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const quarter = (s) => { const q = Math.round(s * 4), g = gcd(q, 4) || 4; return 4 / g === 1 ? String(q / g) : `${q / g}/${4 / g}`; };
const BEATS = [
	{ at: 0, label: 'odd or even', say: '**Rumelhart, Hinton & Williams, 1986**: odd or even? Each bit that is 1 raises the water one step. Hidden unit k is relu(s − k): **the depth over step k**.' },
	{ at: 9.6, label: 'the signs', say: 'The lamp adds the depths with the signs **1, −2, 2, −2 …**: each new step takes back what the last one gave. At every whole count that is s mod 2.' },
	{ at: 16, label: 'eight bits', say: 'Eight bits, eight steps: **(8 + 1)² = 81 numbers**, never trained. The library runs **all 256 inputs**: right on every one.' },
	{ at: 24, label: 'between', say: 'Between whole counts the same network draws a **triangle wave**: exact at 0, 1, 2 …, and 1/2 at s = 1/2. It is right where it is asked, and nowhere is it claimed to be more.' },
	{ at: 31, label: 'yours', say: 'Tap the stones, add bits, or let the water stand between two steps.' },
];
const DUR = 36;
// what the camera keeps in view for n bits: the pier, the steps, the lamp and the wave above (measured at n 4 and 8)
const box = (n) => [1.2 - 0.825 * n, 0, -3.6, 0.9 + 0.825 * n, 2.5 + 0.875 * n, 2.5];
const S = { n: 3, bits: [0, 0, 0], frac: false, s: 0, key: null, all: new Map() };

export default {
	id: 'parity', codes: ['BUILD-PARITY'], phi: -(2 * Math.PI) / 3,
	name: 'parity with n units', who: 'Rumelhart, Hinton & Williams 1986',
	headline: ['Odd or even.', 'Water over steps.'],
	lede: 'Each bit that is 1 raises the water a step; the lamp at the end of the pier says odd or even. Tap the stones, add bits, let the water stand between two steps.',
	idea: 'fastwsp\'s make.build.parity(n) writes parity in (n + 1)² numbers: n units, unit k = relu(s − k) where s counts the ones, and an output that adds them with the signs 1, −2, 2, −2 … At every whole s the sum is s mod 2. Here the network is written as text, read by the library and run exactly; the library also runs all 2^n inputs. The water is the count, a step\'s depth of water is its unit\'s value.',
	mode: 'make.build · ground.net',
	dur: DUR,
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null; S.parts = null;
		if (!keep) Object.assign(S, { n: 3, bits: [0, 0, 0], frac: false, s: 0 });
		const { W } = ctx;
		const sea = B.MeshBuilder.CreateDisc('harbour', { radius: 11, tessellation: 72 }, W.scene);
		sea.parent = root; sea.rotation.x = Math.PI / 2; sea.position.set(0, 0.02, 0.5); sea.isPickable = false;
		sea.material = W.mat('harbour', () => (W.dark ? new B.Color3(0.04, 0.16, 0.18) : new B.Color3(0.13, 0.33, 0.35)), 1, 0.12);
		W.glow.addExcludedMesh(sea);
		this.build(ctx);
	},
	exit() { S.root = null; S.parts = null; },
	// the network for n, and every input run by the library (cached per n)
	net(ctx) {
		if (!S.nets) S.nets = new Map();
		if (!S.nets.has(S.n)) S.nets.set(S.n, ctx.fw.ground.text.parse(parityText(S.n)));
		return S.nets.get(S.n);
	},
	every(ctx) {
		if (S.all.has(S.n)) return S.all.get(S.n);
		const net = this.net(ctx), n = S.n;
		let right = 0;
		for (let v = 0; v < 1 << n; v++) {
			const x = Array.from({ length: n }, (_, i) => String((v >> i) & 1));
			const y = ctx.fw.ground.net.forward(net, x, 'exact')[0], pop = x.filter((b) => b === '1').length;
			if (y === String(pop % 2)) right++;
		}
		const r = { right, of: 1 << n };
		S.all.set(n, r);
		return r;
	},
	// the pier, the steps, the lamp and the wave for this n (rebuilt when n changes)
	build(ctx) {
		const { W } = ctx, n = S.n;
		if (S.parts) S.parts.dispose(false, true);
		const P = new B.TransformNode('parity', W.scene); P.parent = S.root; S.parts = P;
		const x0 = -(n * XW) / 2;
		S.xOf = (s) => x0 + s * XW;
		const sand = W.mat('sand', () => new B.Color3(0.84, 0.72, 0.52), 1, 0.1);
		S.steps = [];
		for (let k = 0; k < n; k++) {
			const hgt = k * H + 0.3;
			const st = B.MeshBuilder.CreateBox(`step:${k}`, { width: XW * 0.96, height: hgt, depth: 2.4 }, W.scene);
			st.parent = P; st.position.set(S.xOf(k + 0.5), hgt / 2, 0.6); st.material = sand; st.metadata = { step: k };
			const lab = W.label(fmt(sign(k) > 0 ? `+${sign(k)}` : sign(k)), 0.5, sign(k) > 0 ? new B.Color3(0.55, 0.25, 0.04) : new B.Color3(0.06, 0.3, 0.33), P, new B.Vector3(S.xOf(k + 0.5), Math.max(0.25, hgt - 0.35), -0.62), { align: 'centre' });
			const depth = B.MeshBuilder.CreateBox(`depth:${k}`, { width: XW * 0.9, height: 1, depth: 2.2 }, W.scene);
			depth.parent = P; depth.isPickable = false;
			depth.material = sign(k) > 0 ? W.mat('depth-plus', () => new B.Color3(1, 0.55, 0.16), 0.82, 0.75) : W.mat('depth-minus', () => new B.Color3(0.5, 0.88, 0.9), 0.7, 0.6);
			S.steps.push({ st, lab, depth, hgt });
		}
		// the water: the count s
		S.water = B.MeshBuilder.CreateBox('water', { width: n * XW + 0.4, height: 1, depth: 2.7 }, W.scene);
		S.water.parent = P; S.water.isPickable = false;
		S.water.material = W.mat('water', () => new B.Color3(0.3, 0.62, 0.66), 0.32, 0.25);
		// the pier of bits in front
		S.stones = [];
		for (let i = 0; i < n; i++) {
			const b = B.MeshBuilder.CreateBox(`bit:${i}`, { width: 1.0, height: 0.4, depth: 1.0 }, W.scene);
			b.parent = P; b.position.set((i - (n - 1) / 2) * 1.25, 0.2, -2.8); b.metadata = { bit: i };
			S.stones.push(b);
		}
		W.label('the bits', 0.36, W.C.mute, P, new B.Vector3(-((n - 1) / 2) * 1.25 - 0.6, 0.25, -3.55), { align: 'left' });
		// the lamp at the end of the pier
		const tower = B.MeshBuilder.CreateCylinder('lamp-tower', { diameterTop: 0.5, diameterBottom: 0.8, height: 2.6, tessellation: 24 }, W.scene);
		tower.parent = P; tower.position.set(S.xOf(n) + 1.8, 1.3, -1.6); tower.material = sand; tower.isPickable = false;
		S.lamp = B.MeshBuilder.CreateSphere('lamp', { diameter: 1.0, segments: 20 }, W.scene);
		S.lamp.parent = P; S.lamp.position.set(S.xOf(n) + 1.8, 3.0, -1.6); S.lamp.metadata = { lamp: true };
		// the wave behind: the output for every s from 0 to n, at quarter steps, from the library
		const net = this.net(ctx), pts = [];
		S.wave = [];
		for (let q = 0; q <= 4 * n; q++) {
			const s = q / 4, x = [quarter(s), ...Array(n - 1).fill('0')];
			const y = ctx.fw.ground.net.forward(net, x, 'exact')[0];
			S.wave.push([s, y]);
			pts.push(new B.Vector3(S.xOf(s), n * H + 1.6 + num(y) * 1.6, 2.4));
		}
		const wave = B.MeshBuilder.CreateTube('wave', { path: pts, radius: 0.06, tessellation: 8 }, W.scene);
		wave.parent = P; wave.isPickable = false; wave.material = W.mat('wave', () => new B.Color3(0.92, 0.9, 0.84), 1, 0.6);
		const base = B.MeshBuilder.CreateTube('wave-zero', { path: [new B.Vector3(S.xOf(0), n * H + 1.6, 2.45), new B.Vector3(S.xOf(n), n * H + 1.6, 2.45)], radius: 0.02 }, W.scene);
		base.parent = P; base.isPickable = false; base.material = W.mat('wave-zero', (c) => c.mute, 1, 0.2);
		for (let s = 0; s <= n; s++) W.label(String(s), 0.34, W.C.mute, P, new B.Vector3(S.xOf(s), n * H + 1.2, 2.4), { align: 'centre' });
		W.label('the output for every s, from the library', 0.34, W.C.mute, P, new B.Vector3(S.xOf(0), n * H + 3.75, 2.4), { align: 'left' });
		S.marker = B.MeshBuilder.CreateSphere('wave-marker', { diameter: 0.34 }, W.scene);
		S.marker.parent = P; S.marker.isPickable = false; S.marker.material = W.mat('signal', () => new B.Color3(1, 0.5, 0.12), 1, 0.9);
		for (const m of P.getChildMeshes()) if (m.name !== 'lamp') W.glow.addExcludedMesh(m);
		S.builtN = n;
		this.sync(ctx);
	},
	sync(ctx) {
		if (!S.root) return;
		if (S.builtN !== S.n) { this.build(ctx); return; }
		const { W } = ctx, n = S.n, net = this.net(ctx);
		const x = S.frac ? [quarter(S.s), ...Array(n - 1).fill('0')] : S.bits.map(String);
		S.count = S.frac ? S.s : S.bits.reduce((a, b) => a + b, 0);
		S.out = ctx.fw.ground.net.forward(net, x, 'exact')[0];
		S.steps.forEach((st, k) => {
			const d = Math.max(0, num(S.count) - k);
			st.depth.setEnabled(d > 0);
			st.depth.scaling.y = Math.max(0.001, d * H);
			st.depth.position.set(S.xOf(k + 0.5), st.hgt + (d * H) / 2, 0.6);
		});
		const wl = Math.max(0.02, num(S.count) * H + 0.3);
		S.water.scaling.y = wl; S.water.position.set(S.xOf(n / 2), wl / 2, 0.6);
		S.stones.forEach((b, i) => { const on = !S.frac && S.bits[i]; b.material = on ? W.mat('signal', () => new B.Color3(1, 0.5, 0.12), 1, 0.9) : W.mat('sand', () => new B.Color3(0.84, 0.72, 0.52), 1, 0.1); b.setEnabled(!S.frac); });
		const o = num(S.out);
		S.lamp.material = o >= 1 ? W.mat('signal', () => new B.Color3(1, 0.5, 0.12), 1, 0.9) : o > 0 ? W.mat('signal-half', () => new B.Color3(1, 0.72, 0.45), 1, 0.5) : W.mat('lamp-off', (c) => B.Color3.Lerp(c.bg, c.ink, 0.25), 0.9, 0.05);
		S.marker.position.set(S.xOf(num(S.count)), n * H + 1.6 + o * 1.6, 2.3);
		if (S.lampLabel) S.lampLabel.dispose(false, true);
		S.lampLabel = W.label(S.frac ? `out ${fmt(S.out)}` : o === 1 ? 'odd' : 'even', 0.55, W.C.ink, S.parts, new B.Vector3(S.xOf(n) + 1.8, 4.0, -1.6), { align: 'centre' });
		this.syncKnobs(ctx);
	},
	frame() { if (S.lamp) S.lamp.scaling.setAll(1 + (num(S.out) > 0 ? 0.05 * Math.sin(performance.now() / 240) : 0)); },

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		let n = 3, bits, frac = false, s = 0;
		if (t < 16) { const v = Math.floor(t / 1.2) % 8; bits = [0, 1, 2].map((i) => (v >> i) & 1); }
		else if (t < 24) { n = 8; const v = (Math.floor((t - 16) / 0.8) * 37) % 256; bits = Array.from({ length: 8 }, (_, i) => (v >> i) & 1); }
		else if (t < 31) { frac = true; s = Math.min(3, Math.round(((t - 24) / 6) * 3 * 4) / 4); bits = [0, 0, 0]; }
		else { n = 4; bits = [1, 0, 1, 1]; }
		const key = JSON.stringify([n, bits, frac, s]);
		if (key === S.key) return;
		S.key = key; S.n = n; S.bits = bits; S.frac = frac; S.s = s;
		this.sync(ctx);
		this.syncKnobs(ctx, true);
	},
	pose(t, ctx) { const k = ctx.W.tall(); return ctx.W.frame(-Math.PI / 2 - 0.24 + 0.1 * Math.sin(t * 0.2) - 0.3 * k, 1.22 - 0.1 * k, box(S.n)); },
	poses: {
		Pier: (ctx) => ({ alpha: -Math.PI / 2, beta: 1.05, radius: ctx.W.fitRadius(S.n * XW + 7, 8), target: [0.8, 1.2, -0.6] }),
		Steps: (ctx) => ({ alpha: -Math.PI / 2 - 0.55, beta: 1.3, radius: ctx.W.fitRadius(S.n * XW + 3, S.n * H + 3), target: [0, (S.n * H) / 2, 0.6] }),
		Wave: (ctx) => ({ alpha: -Math.PI / 2, beta: 1.5, radius: ctx.W.fitRadius(S.n * XW + 3, 5), target: [0, S.n * H + 2.4, 2.4] }),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const g = ctx.group(box, 'bits <b>n</b>');
		const n = ctx.range(g, { label: 'n', min: 1, max: 8, value: S.n, def: 3, title: 'How many bits: n units, (n + 1)² numbers', show: (v) => `n = ${v}: ${(v + 1) ** 2} numbers`,
			oninput: (v) => { S.n = v; S.bits = Array.from({ length: v }, (_, i) => S.bits[i] || 0); this.sync(ctx); this.syncKnobs(ctx, true); } });
		const bitsBox = ctx.group(box, 'the stones <b>1 or 0</b>', { wrap: true });
		const cnt = ctx.button(g, 'count +1', () => { let v = S.bits.reduce((a, b, i) => a + (b << i), 0); v = (v + 1) % (1 << S.n); S.bits = S.bits.map((_, i) => (v >> i) & 1); S.frac = false; this.sync(ctx); this.syncKnobs(ctx, true); }, 'Add one, in binary');
		const fr = ctx.group(box, 'between counts');
		const frac = ctx.toggle(fr, { label: 'let the water stand', value: S.frac, title: 'Feed the network a count that is not whole: the first input s, the others 0', onflip: (on) => { S.frac = on; this.sync(ctx); } });
		const s = ctx.range(fr, { label: 's', min: 0, max: 8, step: 0.25, value: S.s, def: 0, title: 'the count, in quarters', show: (v) => `s = ${v}`, short: (v) => String(v),
			oninput: (v) => { S.s = Math.min(v, S.n); S.frac = true; this.sync(ctx); } });
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'the library says <b>ground.net.forward</b>').append(read);
		S.knobs = { n, bitsBox, cnt, frac, s, read, bits: [] };
		this.syncKnobs(ctx, true);
	},
	syncKnobs(ctx, rebuild = false) {
		const K = S.knobs; if (!K) return;
		K.n.set(S.n); K.frac.set(S.frac); K.s.set(S.s);
		if (rebuild || K.bits.length !== S.n) {
			K.bitsBox.replaceChildren();
			K.bits = S.bits.map((b, i) => ctx.toggle(K.bitsBox, { label: `${i}`, value: !!b, title: `bit ${i}`, onflip: (on) => { S.bits[i] = on ? 1 : 0; S.frac = false; this.sync(ctx); } }));
		} else K.bits.forEach((c, i) => c.set(!!S.bits[i]));
		const all = this.every(ctx);
		K.read.innerHTML = [
			`s = <b>${S.count}</b> · out = <b>${fmt(S.out)}</b>${S.frac ? '' : ` · ${num(S.out) === 1 ? 'odd' : 'even'}`}`,
			`all ${all.of} inputs: right on <b class="${all.right === all.of ? '' : 'bad'}">${all.right} of ${all.of}</b> · ${(S.n + 1) ** 2} numbers`,
			'<span>tap a stone · count · let the water stand</span>',
		].join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.bit != null) return `bit <b>${md.bit}</b> = ${S.bits[md.bit]}<br><span>tap: flip it</span>`;
		if (md.step != null) { const k = md.step, d = Math.max(0, num(S.count) - k); return `unit <b>${k}</b> = relu(s − ${k}) = ${d}<br>its sign to the lamp: ${fmt(sign(k))} · it gives ${fmt(sign(k) * d)}`; }
		if (md.lamp) return `the lamp: <b>${fmt(S.out)}</b>`;
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		if (md.bit != null) { S.bits[md.bit] = 1 - S.bits[md.bit]; S.frac = false; this.sync(ctx); }
	},

	// ---------------------------------------------------------------- the maths and the code
	maths() {
		const n = S.n, s = num(S.count);
		const out = [says('the count')];
		out.push(block(mi('s'), mo('='), mo('∑'), sub(mi('x'), mi('i')), mo('='), mn(S.count)));
		out.push(says('unit k is the depth over step k'));
		out.push(block(sub(mi('h'), mi('k')), mo('='), relu(row(mi('s'), mo('−'), mi('k')))));
		out.push(says('the lamp: the depths with their signs'));
		const terms = [], wet = Math.min(n, Math.ceil(s));
		for (let k = 0; k < Math.max(1, wet); k++) { if (k) terms.push(mo(sign(k) < 0 ? '−' : '+')); terms.push(row(mn(Math.abs(sign(k))), mo('·'), mn(Math.max(0, s - k)))); }
		if (wet < n) terms.push(mo('+'), mn(0), mo('…'));
		out.push(block(mi('out'), mo('='), ...terms));
		out.push(block(mi('out'), mo('='), mn(fmt(S.out)), S.frac ? mt('') : row(mo('='), mi('s'), mo('mod'), mn(2))));
		out.push(says('its size'));
		out.push(block(sup(paren(row(mi('n'), mo('+'), mn(1))), 2), mo('='), mn((n + 1) ** 2), mt(' numbers')));
		return out;
	},
	code() { return { tabs: [{ id: 'net', label: 'network', text: parityText(S.n), lang: 'text' }], note: `make.build.parity(${S.n}), as text: read and run by the library.` }; },
	focus() {},
	probe: () => ({ n: S.n, bits: S.bits.slice(), frac: S.frac, s: S.s, count: S.count, out: S.out, all: S.all.get(S.n) || null, wave: (S.wave || []).slice(0, 7).map(([a, y]) => `${a}:${y}`) }),

	// ---------------------------------------------------------------- its likeness: three steps and the lamp
	emblem(W, node) {
		const sand = W.mat('sand', () => new B.Color3(0.84, 0.72, 0.52), 1, 0.1);
		for (let k = 0; k < 3; k++) {
			const b = B.MeshBuilder.CreateBox(`emb-step:${k}`, { width: 0.8, height: 0.4 + k * 0.5, depth: 1.2 }, W.scene);
			b.parent = node; b.position.set(-1 + k * 0.82, (0.4 + k * 0.5) / 2, 0); b.material = sand;
		}
		const lamp = B.MeshBuilder.CreateSphere('emb-lamp', { diameter: 0.7 }, W.scene);
		lamp.parent = node; lamp.position.set(1.5, 1.9, 0); lamp.material = W.mat('signal', () => new B.Color3(1, 0.5, 0.12), 1, 0.9);
		const t = B.MeshBuilder.CreateCylinder('emb-tower', { diameterTop: 0.3, diameterBottom: 0.5, height: 1.6 }, W.scene);
		t.parent = node; t.position.set(1.5, 0.8, 0); t.material = sand;
	},
};
