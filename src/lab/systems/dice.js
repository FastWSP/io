/* styk.tv lab, a system: one seed, named streams (SEED-STREAMS; Fowler, Noll & Vo 1991; Stafford 2011; Steele, Lea &
 * Flood 2014). Six lanes of dice, one for each stream a run draws from by name; every die is one draw of the library,
 * Seed(s).draw(name, k), shown as (draw mod 6) + 1. A stream switched on or off moves no other die; the old way, one
 * shared stream dealt out in turn, moves nearly all of them when one more consumer joins.
 */
import { clamp01, ease } from '../world.js';
import { m, block, row, mi, mn, mo, mt, says, sub, paren } from '../mathml.js';

const B = window.BABYLON;
// six of the streams the library draws from by name (src/: stream("data.split") …); sym.copy and stat.selection join in the play
const NAMES = ['data.split', 'arm.placebo', 'arm.search', 'net.random', 'sym.copy', 'stat.selection'];
const FIRST = ['data.split', 'arm.placebo', 'arm.search', 'net.random'];
const LANE = 2.5, PITCH = 1.45, SIZE = 0.92;
const ENGRAVE = new B.Color3(0.17, 0.1, 0.04), ENGRAVE_SOFT = new B.Color3(0.38, 0.25, 0.11), OFF_TEXT = new B.Color3(0.72, 0.62, 0.5);   // on brass, and on walnut
const BEATS = [
	{ at: 0, label: 'one seed', say: '**One seed, named streams** (Fowler, Noll & Vo 1991; Stafford 2011; Steele, Lea & Flood 2014). Every random number a run uses is drawn **by name**: each die here is one draw, Seed(2026).draw(name, k).' },
	{ at: 6, label: 'a new stream', say: 'A **new stream** joins: sym.copy. Not one of the other dice moves. A draw depends on the seed, its stream\'s name and its place, nothing else.' },
	{ at: 12, label: 'one shared stream', say: 'The **old way**: one shared stream, dealt out in turn to whoever draws. The same seed; now each die depends on how many are drawing.' },
	{ at: 18, label: 'one more', say: 'One more consumer joins, and **every draw changes**. A result can no longer be reproduced without knowing everything else that ran.' },
	{ at: 24, label: 'named again', say: 'Named again: **every die back**, exactly. The same seed and the same names give the same dice, on any machine, in any order.' },
	{ at: 29, label: 'another seed', say: '**Another seed**, another world, just as reproducible. Same seed, same number, every machine.' },
];
const DUR = 35;
// what the camera keeps in view: the six trays and the draws on them (measured), deeper with more draws
const box = () => [-(NAMES.length * LANE) / 2 + 0.2, 0, -2, (NAMES.length * LANE) / 2 - 0.2, 2, S.k * PITCH + 0.4];
const S = { seed: 2026, on: new Set(FIRST), k: 6, shared: false, sel: ['data.split', 0], vals: new Map(), change: null, dice: new Map(), lanes: new Map(), key: null };

// the play's state at t (the knobs are the visitor's once touched)
const stateAt = (t) => {
	const on = [...FIRST];
	if (t >= 6) on.push('sym.copy');
	if (t >= 18) on.push('stat.selection');
	return { seed: t >= 29 ? 2027 : 2026, on, shared: t >= 12 && t < 24 };
};

export default {
	id: 'dice', codes: ['SEED-STREAMS'], phi: (2 * Math.PI) / 3,
	name: 'one seed, named streams', who: 'Fowler, Noll & Vo 1991 · Steele, Lea & Flood 2014',
	headline: ['One seed.', 'Named streams.'],
	lede: 'Every random number in a run is drawn by name. Switch a stream on, turn the seed, deal from one shared stream instead: watch which dice move.',
	idea: 'fastwsp never keeps a random generator that is passed around: a number is Seed(s).draw(name, k), a function of the seed, the stream\'s name and the draw\'s place (the name hashed after Fowler, Noll & Vo, mixed after Stafford and SplitMix: Steele, Lea & Flood). So a new part of a run that draws its own numbers changes nothing anyone else draws, and any run is reproduced from its seed alone. Each die shows one draw of the library as (draw mod 6) + 1; tap one to see the draw itself.',
	mode: 'ground.seed',
	dur: DUR,
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.dice.clear(); S.lanes.clear(); S.key = null;
		if (!keep) { S.vals.clear(); S.change = null; }
		const { W } = ctx;
		S.faces = [1, 2, 3, 4, 5, 6].map((v) => pipMaterial(W, v));
		const ivory = W.mat('ivory', () => (W.dark ? new B.Color3(0.88, 0.82, 0.71) : new B.Color3(0.98, 0.95, 0.88)), 1, W.dark ? 0.16 : 0.12);
		S.ivory = ivory;
		S.flash = W.mat('ivory-flash', (c) => c.coral, 1, 0.55);
		S.lit = W.mat('ivory-sel', (c) => c.amber, 1, 0.5);
		NAMES.forEach((name, i) => {
			const x = (i - (NAMES.length - 1) / 2) * LANE;
			// a walnut tray for each stream, as long as its draws
			const strip = B.MeshBuilder.CreateBox(`lane:${name}`, { width: LANE * 0.84, height: 0.16, depth: 1 }, W.scene);
			strip.parent = root; strip.position.set(x, 0.08, 0);
			strip.material = W.mat('tray', () => (W.dark ? new B.Color3(0.2, 0.13, 0.09) : new B.Color3(0.33, 0.22, 0.15)), 1, 0.04);
			strip.isPickable = false;
			// its name on a brass plate at the head of the tray, leaning back toward the camera: the stream's name
			// large, its part of the run small above it. A stream switched off turns its plate to walnut
			const [pre, last] = name.split('.');
			const plate = new B.TransformNode(`plate:${name}`, W.scene); plate.parent = root; plate.position.set(x, 0.62, -1.5); plate.rotation.x = 0.5;
			const slab = B.MeshBuilder.CreateBox(`plate-slab:${name}`, { width: LANE * 0.8, height: 1.05, depth: 0.08 }, W.scene);
			slab.parent = plate; slab.position.z = 0.06; slab.isPickable = false;
			const label = W.label(last, 0.46, ENGRAVE, plate, new B.Vector3(0, -0.12, -0.005), { align: 'centre' });
			const small = W.label(`${pre}.`, 0.26, ENGRAVE_SOFT, plate, new B.Vector3(0, 0.3, -0.005), { align: 'centre' });
			const leg = B.MeshBuilder.CreateBox(`plate-leg:${name}`, { width: 0.16, height: 0.6, depth: 0.16 }, W.scene);
			leg.parent = root; leg.position.set(x, 0.3, -1.3); leg.isPickable = false; leg.material = W.mat('tray', () => (W.dark ? new B.Color3(0.2, 0.13, 0.09) : new B.Color3(0.33, 0.22, 0.15)), 1, 0.04);
			label.__small = small; label.__slab = slab;
			const hit = B.MeshBuilder.CreateBox(`lanehit:${name}`, { width: LANE * 0.8, height: 1.2, depth: 0.5 }, W.scene);
			hit.parent = root; hit.position.set(x, 0.62, -1.45); hit.isVisible = false; hit.metadata = { lane: name };
			S.lanes.set(name, { x, label, strip });
		});
		this.sync(ctx, true);
	},
	exit() { S.dice.clear(); S.lanes.clear(); S.root = null; },

	// the draws, as the library makes them: named, or dealt in turn from one shared stream
	draw(name, k) {
		const fw = S.ctx.fw, seed = new fw.ground.seed.Seed(S.seed);
		let v;
		if (!S.shared) v = seed.draw(name, k);
		else { const on = NAMES.filter((n) => S.on.has(n)), j = on.indexOf(name); v = seed.draw('one', k * on.length + j); }
		seed.free();
		return v;
	},
	// every die worked out again; the ones that changed tumble (and, dealt from one stream, flash)
	sync(ctx, quiet = false) {
		const W = ctx.W, before = new Map(S.vals);
		S.vals.clear();
		let changed = 0, faces = 0, of = 0;
		for (const lane of S.lanes.values()) { const len = S.k * PITCH + 0.9; lane.strip.scaling.z = len; lane.strip.position.z = len / 2 - 0.45; }
		for (const name of NAMES) {
			const lane = S.lanes.get(name), on = S.on.has(name);
			lane.label.__slab.material = on ? W.mat('plate-on', () => new B.Color3(0.78, 0.6, 0.3), 1, 0.3) : W.mat('plate-off', () => (W.dark ? new B.Color3(0.24, 0.17, 0.12) : new B.Color3(0.45, 0.34, 0.25)), 1, 0.08);
			lane.label.__setColour(on ? ENGRAVE : OFF_TEXT); lane.label.__small.__setColour(on ? ENGRAVE_SOFT : OFF_TEXT);
			for (let k = 0; k < 12; k++) {
				const id = `${name}:${k}`, want = on && k < S.k;
				let d = S.dice.get(id);
				if (!want) { if (d) { d.goal = 0; } continue; }
				const raw = this.draw(name, k), v = Number(raw % 6n) + 1;
				S.vals.set(id, { raw, v });
				const was = before.get(id);
				if (was) { of++; if (was.raw !== raw) changed++; if (was.v !== v) faces++; }
				if (!d) {
					const box = B.MeshBuilder.CreateBox(`die:${id}`, { size: SIZE }, W.scene);
					box.parent = S.root; box.material = S.ivory; box.metadata = { die: [name, k] };
					const top = B.MeshBuilder.CreatePlane(`pips:${id}`, { size: SIZE * 0.9 }, W.scene);
					top.parent = box; top.rotation.x = Math.PI / 2; top.position.y = SIZE / 2 + 0.003; top.isPickable = false;
					W.glow.addExcludedMesh(box); W.glow.addExcludedMesh(top);
					d = { box, top, x: lane.x, z: k * PITCH + 0.4, v, k: quiet ? 1 : 0, goal: 1, roll: 0, rollTo: 0, flash: 0, drop: quiet ? 0 : 1 + (k % 4) * 0.12 };
					S.dice.set(id, d);
				}
				d.goal = 1;
				if (d.v !== v) {
					d.next = v; d.roll = 0; d.rollTo = 1;
					if (S.shared && was) d.flash = 1.4;
				}
				d.v = d.next || v;
				d.top.material = S.faces[(d.next ? d.top.__v || v : v) - 1];
				if (!d.next) { d.top.material = S.faces[v - 1]; d.top.__v = v; }
			}
		}
		if (!quiet) S.change = { changed, faces, of, shared: S.shared };
		this.select(S.sel);
	},
	select(sel) {
		S.sel = sel;
		for (const [id, d] of S.dice) { const on = id === `${sel[0]}:${sel[1]}`; d.sel = on; }
	},
	frame(dt) {
		if (!S.root) return;
		const k = 1 - Math.exp(-dt * 7);
		for (const [id, d] of S.dice) {
			d.k += (d.goal - d.k) * k;
			if (d.goal === 0 && d.k < 0.02) { d.box.dispose(false, true); S.dice.delete(id); continue; }
			if (d.drop > 0) d.drop = Math.max(0, d.drop - dt * 2.2);
			let y = 0.16 + SIZE / 2 + ease(clamp01(d.drop)) * 6, rx = 0;
			if (d.rollTo) {
				d.roll = Math.min(1, d.roll + dt * 2.4);
				const e = ease(d.roll);
				y += Math.sin(Math.PI * e) * 0.9; rx = e * Math.PI / 2;
				if (d.roll >= 0.5 && d.next) { d.top.material = S.faces[d.next - 1]; d.top.__v = d.next; d.next = null; }
				if (d.roll >= 1) { d.rollTo = 0; rx = 0; }
			}
			if (d.sel) y += 0.28;
			d.box.position.set(d.x, y, d.z);
			d.box.rotation.x = rx;
			d.box.scaling.setAll(Math.max(0.001, d.k));
			if (d.flash > 0) d.flash = Math.max(0, d.flash - dt);
			d.box.material = d.sel ? S.lit : d.flash > 0.05 ? S.flash : S.ivory;
		}
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const st = stateAt(t), key = JSON.stringify(st);
		if (key === S.key) return;
		S.key = key;
		S.seed = st.seed; S.on = new Set(st.on); S.shared = st.shared; S.k = 6;
		this.sync(ctx);
		this.syncKnobs();
	},
	pose(t, ctx) {
		const k = ctx.W.tall();
		return ctx.W.frame(-Math.PI / 2 + 0.16 * Math.sin(t * 0.18) + 0.22 * k, 0.98 - 0.36 * k, box());
	},
	poses: {
		Lanes: (ctx) => ctx.W.frame(-Math.PI / 2, 1.02, box(), 0.94),
		Above: (ctx) => ctx.W.frame(-Math.PI / 2, 0.32, box(), 0.94),
		Low: (ctx) => ({ alpha: -Math.PI / 2 - 0.5, beta: 1.42, radius: ctx.W.fitRadius(10, 4), target: [0, 0.8, 3] }),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const touch = () => { ctx.touch(); };
		const seed = ctx.range(ctx.group(box, 'the seed <b>ground.seed.Seed</b>'), { label: 'seed', min: 2000, max: 2099, value: S.seed, def: 2026, title: 'The run\'s one seed: every die is a function of it',
			show: (v) => `Seed(${v})`, short: (v) => String(v), oninput: (v) => { touch(); S.seed = v; this.sync(ctx); } });
		const k = ctx.range(ctx.group(box, 'draws'), { label: 'draws', min: 1, max: 12, value: S.k, def: 6, title: 'How many draws each stream makes (k = 0 … )',
			show: (v) => `k = 0 … ${v - 1}`, short: (v) => String(v), oninput: (v) => { touch(); S.k = v; this.sync(ctx); } });
		const sw = ctx.group(box, 'the streams <b>by name</b>', { wrap: true });
		const chips = NAMES.map((n) => ctx.toggle(sw, { label: n.split('.')[1], value: S.on.has(n), title: `the ${n} stream: draw(“${n}”, k)`, onflip: (on) => { if (on) S.on.add(n); else S.on.delete(n); this.sync(ctx); } }));
		const old = ctx.group(box, 'the old way');
		const shared = ctx.toggle(old, { label: 'one shared stream', value: S.shared, title: 'Deal every draw from one stream, in turn: draw(“one”, k·m + j) for the j-th of m streams', onflip: (on) => { S.shared = on; this.sync(ctx); } });
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'what moved').append(read);
		S.knobs = { seed, k, chips, shared, read };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K) return;
		K.seed.set(S.seed); K.k.set(S.k); K.shared.set(S.shared);
		NAMES.forEach((n, i) => K.chips[i].set(S.on.has(n)));
		const c = S.change, sel = S.vals.get(`${S.sel[0]}:${S.sel[1]}`);
		const lines = [];
		if (c && c.of) lines.push(c.changed ? `<b class="${c.shared ? 'bad' : ''}">${c.changed} of ${c.of}</b> draws that were there changed (${c.faces} faces)${c.shared ? ': dealt from one stream' : ''}` : `<b>0 of ${c.of}</b> draws that were there changed`);
		else lines.push(`${S.on.size} streams · ${S.on.size * S.k} dice`);
		if (sel) lines.push(`${S.shared ? 'draw(“one”, …)' : `draw(“${S.sel[0]}”, ${S.sel[1]})`} = <b>${sel.raw}</b> → ${sel.v}`);
		lines.push('<span>tap a die: its draw · a lane\'s name: that stream on or off</span>');
		K.read.innerHTML = lines.join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.die) {
			const [name, k] = md.die, v = S.vals.get(`${name}:${k}`); if (!v) return null;
			const j = NAMES.filter((n) => S.on.has(n)).indexOf(name), m = S.on.size;
			return `<b>${name}</b>, draw ${k}: ${v.v}<br>${S.shared ? `Seed(${S.seed}).draw(“one”, ${k}·${m} + ${j})` : `Seed(${S.seed}).draw(“${name}”, ${k})`} = ${v.raw}<br><span>mod 6, plus 1 · tap: in the maths</span>`;
		}
		if (md.lane) return `the <b>${md.lane}</b> stream: ${S.on.has(md.lane) ? 'on' : 'off'}<br><span>tap: switch it ${S.on.has(md.lane) ? 'off' : 'on'}</span>`;
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		if (md.die) { this.select(md.die); this.syncKnobs(); }
		if (md.lane) { if (S.on.has(md.lane)) S.on.delete(md.lane); else S.on.add(md.lane); this.sync(ctx); this.syncKnobs(); }
	},

	// ---------------------------------------------------------------- the maths
	maths() {
		const [name, k] = S.sel, v = S.vals.get(`${name}:${k}`);
		const on = NAMES.filter((n) => S.on.has(n)), m0 = on.length, j = on.indexOf(name);
		const d = () => sub(mi('d'), row(mt(name), mo(','), mn(k)));
		const out = [says('a die is one draw')];
		out.push(block(mi('d'), mo('='), paren(row(mi('draw'), mo('mod'), mn(6))), mo('+'), mn(1)));
		out.push(block(mi('draw'), mo('='), mi('draw'), paren(row(mi('s'), mo(','), mt(`“${S.shared ? 'one' : name}”`), mo(','), S.shared ? row(mi('k'), mi('m'), mo('+'), mi('j')) : mi('k')))));
		if (v) { out.push(says(`this die: ${name}, k = ${k}`)); out.push(block(mi('draw'), mo('='), mn(String(v.raw)))); out.push(block(d(), mo('='), mn(Number(v.raw % 6n)), mo('+'), mn(1), mo('='), mn(v.v))); }
		out.push(says(S.shared ? 'one shared stream: the place depends on everyone' : 'named: the place is its own'));
		if (S.shared) out.push(block(mi('m'), mo('='), mn(m0), mt(' streams drawing, '), mi('j'), mo('='), mn(Math.max(0, j)), mt(` (${name})`)));
		else { out.push(block(mi('draw'), paren(row(mi('s'), mo(','), mi('name'), mo(','), mi('k'))), mo('='), mi('mix'), paren(row(mi('K'), mo('+'), paren(row(mi('k'), mo('+'), mn(1))), mo('·'), mi('γ'))))); out.push(block(mi('K'), mo('='), mi('mix'), paren(row(mi('s'), mo('⊕'), mi('fnv'), paren(mi('name')))))); out.push(says('nothing else: not how many streams, not their order')); }
		out.push(says('what moved'));
		const c = S.change;
		out.push(block(mt(c && c.of ? `${c.changed} of ${c.of} draws, ${c.faces} faces` : 'nothing changed yet')));
		if (c && c.of) out.push(block(mt(c.shared ? 'dealt from one shared stream' : 'each drawn by its name')));
		return out;
	},
	focus(ctx, code) {},
	probe: () => ({ seed: S.seed, on: NAMES.filter((n) => S.on.has(n)), k: S.k, shared: S.shared, change: S.change, dice: S.dice.size, sel: S.sel,
		vals: Object.fromEntries([...S.vals].map(([id, v]) => [id, v.v])) }),

	// ---------------------------------------------------------------- its likeness, for the beacon round the bench
	emblem(W, node) {
		const faces = [5, 3].map((v) => pipMaterial(W, v));
		[[-0.55, 0, 0.2, 5], [0.6, 0.15, -0.3, 3]].forEach(([x, ry, z, v], i) => {
			const b = B.MeshBuilder.CreateBox(`emb-die:${i}`, { size: 1.3 }, W.scene);
			b.parent = node; b.position.set(x, 0.65 + i * 0.05, z); b.rotation.y = ry + 0.3 * i;
			b.material = W.mat('ivory', () => (W.dark ? new B.Color3(0.88, 0.82, 0.71) : new B.Color3(0.98, 0.95, 0.88)), 1, W.dark ? 0.16 : 0.12);
			const top = B.MeshBuilder.CreatePlane(`emb-pips:${i}`, { size: 1.2 }, W.scene);
			top.parent = b; top.rotation.x = Math.PI / 2; top.position.y = 0.655; top.material = faces[i];
			W.glow.addExcludedMesh(b); W.glow.addExcludedMesh(top);
		});
	},
};

// the pips of a face: dark ink on clear, over the ivory
function pipMaterial(W, v) {
	const key = `pips:${v}:${W.dark ? 'd' : 'l'}`;
	const have = W.scene.getMaterialByName(key); if (have) return have;
	const n = 128, tex = new B.DynamicTexture(`${key}:t`, { width: n, height: n }, W.scene, true);
	tex.hasAlpha = true;
	const g = tex.getContext(); g.clearRect(0, 0, n, n); g.fillStyle = '#ffffff';
	const P = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]], 5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]] }[v];
	for (const [a, b] of P) { g.beginPath(); g.arc((a * n) / 4, (b * n) / 4, v === 1 ? 15 : 11, 0, Math.PI * 2); g.fill(); }
	tex.update();
	const mat = new B.StandardMaterial(key, W.scene);
	mat.diffuseTexture = tex; mat.opacityTexture = tex; mat.disableLighting = true; mat.backFaceCulling = false;
	mat.emissiveColor = v === 1 ? new B.Color3(0.72, 0.2, 0.12) : new B.Color3(0.17, 0.11, 0.04); mat.diffuseColor = B.Color3.Black();
	return mat;
}
