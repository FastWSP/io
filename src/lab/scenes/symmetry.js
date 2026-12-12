/* fastwsp.com lab: many networks, one function. The truck's units put in another order, or one unit's incoming weights
 * turned up by c and its outgoing ones down by 1/c: other numbers, the same decision in all 512 situations. Turn c
 * below zero and the function breaks: relu does not let a sign through. At the end every order falls into the one
 * canonical form the library writes them all as. fastwsp's law.sym (notebook §2.1, §2.2, §13.4).
 */
import { drawNet, span, ease } from '../world.js';
import { makeCube, pair, pairPose } from '../cube.js';
import { exact, rescale, permute, canonical, canonicalMoves, toText, nthOrder, fact } from '../sym.js';
import { q, cmp, ZERO, mul } from '../exact.js';
import { m, block, row, mi, mn, mo, mt, sub, sup, num, says, matrix, vec, relu, paren, Wl, bl } from '../mathml.js';
import { symmetryCode } from '../labcode.js';

const B = window.BABYLON;
const SEED = 20261204;
const S = {};
const CS = ['-1', '1/3', '1/2', '2/3', '1', '3/2', '2', '3'];
const ONE_AT = CS.indexOf('1');
// the k of an order (its place among all orders, the inverse of nthOrder)
function orderIndex(o) {
	const pool = o.map((_, i) => i); let k = 0;
	o.forEach((v, i) => { const j = pool.indexOf(v); k += j * fact(o.length - 1 - i); pool.splice(j, 1); });
	return k;
}
const inverse = (o) => { const inv = []; o.forEach((v, r) => { inv[v] = r; }); return inv; };

// the play: [time, order of L1, order of L2, unit rescaled, c]
const PLAY = [[0, 0, 0, 3, '1'], [5.5, 719, 0, 3, '1'], [8, 300, 0, 3, '1'], [10.5, 77, 0, 3, '1'], [14, 77, 3, 3, '1'], [16.5, 77, 5, 3, '1'],
	[19, 77, 5, 3, '2'], [21, 77, 5, 3, '3'], [23, 77, 5, 3, '1/2'], [26.5, 77, 5, 3, '-1'], [31, 'canon', 'canon', 3, '1']];

export default {
	id: 'symmetry', title: 'Symmetry: many networks, one function',
	icon: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M5 8.5l14 7M5 15.5l14-7"/>',
	headline: ['Other numbers,', 'the same function.'],
	lede: 'Swap two units, or turn one up and the next layer down to match: every weight can move and the truck still decides the same in all 512 situations.',
	idea: 'A hidden unit has no fixed place: put the units of a layer in another order, carry their outgoing weights with them, and the network computes the same function. A relu unit also has no fixed scale: multiply what comes in by c > 0 and what goes out by 1/c, because relu(cz) = c·relu(z). So the 57 numbers are one writing among many. The library\'s canonical form picks one writing for all of them: equal canonical forms, equal functions.',
	mode: 'law.sym',
	caps: ['SYM-PERMUTE', 'SYM-RESCALE', 'SYM-CANONICAL', 'SYM-COPY'],
	dur: 36,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'SYM-PERMUTE': 5.5, 'SYM-COPY': 14, 'SYM-RESCALE': 19, 'SYM-CANONICAL': 31 },
	beats: [
		{ at: 0, label: 'one function', say: 'The truck\'s network: **57 numbers**. Each unit carries a number so you can follow it.' },
		{ at: 5.5, label: 'reorder', say: 'Put the first layer\'s units in another order, their wires with them: **512 of 512** situations decide the same.' },
		{ at: 14, label: 'and the next', say: 'The second layer too. **6! · 3! = 4320** orders, all one function.' },
		{ at: 19, label: 'rescale', say: 'Turn unit 3 up by c and its outgoing weights down by 1/c: **relu(cz) = c · relu(z)** for c > 0.' },
		{ at: 26.5, label: 'c below 0', say: 'c = −1: **the function breaks.** relu does not let a sign through, and the library refuses the move.' },
		{ at: 31, label: 'canonical', say: 'Every writing falls into **one canonical form**: same form, same function.' },
	],
	enter(ctx) {
		const { W, fw } = ctx;
		S.table = fw.make.data.fromRule('D5', SEED);
		S.net = S.table.reference;
		S.ex = exact(S.net);
		S.full = S.table.points.map(([x]) => fw.ground.net.decide(S.net, x));
		S.canon0 = toText(canonical(S.ex));
		const cm = canonicalMoves(S.ex).moves;
		S.canonK = [orderIndex(cm[0].order), orderIndex(cm[1].order)];
		S.k1 = 0; S.k2 = 0; S.unit = 3; S.pick = null; S.scales = Array(6).fill('1'); S.key = ''; S.netRoot = null; S.knobs = null; S.read = null;
		S.slots = null; S.tween = null;
		W.floor().parent = ctx.root;
		S.lay = pair(W);
		S.cube = makeCube(W, S.table, ctx.root, { origin: S.lay.cube });
		this.update(ctx, true);
	},
	exit() { S.netRoot = null; },
	// side by side or stacked, as the free space is wide or tall
	place(ctx) {
		if (!S.cube) return;
		S.lay = pair(ctx.W);
		S.cube.world.position.copyFrom(S.lay.cube);
		if (S.netRoot) S.netRoot.position.copyFrom(S.lay.net);
	},
	// the moved network (rescales, then the two orders), as the library's text; and its decisions, by the library
	update(ctx, now = false) {
		const { W, fw } = ctx;
		S.o1 = nthOrder(6, S.k1); S.o2 = nthOrder(3, S.k2);
		let n = S.ex;
		S.scales.forEach((c, u) => { if (c !== '1') n = rescale(n, 0, u, c); });
		S.scaled = n;
		S.moved = permute(permute(n, 0, S.o1), 1, S.o2);
		S.text = toText(S.moved);
		S.movedNet = fw.ground.text.parse(S.text);
		S.dec = S.table.points.map(([x]) => fw.ground.net.decide(S.movedNet, x));
		S.same = S.dec.filter((d, i) => d === S.full[i]).length;
		S.illegal = S.scales.some((c) => q(c).n <= 0n);
		S.canonSame = toText(canonical(S.moved)) === S.canon0;
		// the drawing: the rescaled network, unit by unit, in the places the orders give them
		const key = S.scales.join(',');
		if (key !== S.key) {
			S.key = key;
			if (S.netRoot) S.netRoot.dispose(false, true);
			S.netRoot = new B.TransformNode('net', W.scene); S.netRoot.parent = ctx.root; S.netRoot.position = S.lay.net.clone();
			S.parts = drawNet(W, fw.ground.text.parse(toText(S.scaled)), { root: S.netRoot, gap: 2.7, step: 1.15, names: { inputs: S.table.features, outputs: S.table.classes } });
			S.tags = S.parts.units.filter((u) => u.li === 1 || u.li === 2).map((u) => {
				const l = W.label(String(u.j), 0.44, u.li === 1 ? W.C.cyan : W.C.amber, u.mesh, new B.Vector3(0, 0.5, 0), { billboard: true, align: 'center', mono: true });
				return { u, l };
			});
			if (S.slots) S.parts.move((li, j) => S.parts.home(li, S.slots[li] ? S.slots[li][j] : j));
		}
		const target = [null, inverse(S.o1), inverse(S.o2), null];
		const from = S.slots || [null, [0, 1, 2, 3, 4, 5], [0, 1, 2], null];
		S.slots = target;
		const changed = [1, 2].some((li) => from[li].some((v, j) => v !== target[li][j]));
		if (changed) S.tween = { from, to: target, t0: performance.now(), ms: now ? 0 : 750 };
		if (now || !changed) S.parts.move((li, j) => S.parts.home(li, target[li] ? target[li][j] : j));
		// colours: the unit being rescaled lit, coral when c breaks the function
		for (const u of S.parts.units) {
			const sel = u.li === 1 && u.j === S.unit, bad = u.li === 1 && q(S.scales[u.j]).n <= 0n;
			const picked = S.pick && S.pick[0] === u.li && S.pick[1] === u.j;
			const c = bad ? W.C.coral : sel || picked ? W.C.amber : u.li === 3 ? W.C.cls[u.j] : W.C.ink;
			u.m.diffuseColor = c; u.m.emissiveColor = c.scale(sel || picked ? 0.7 : 0.3);
			u.mesh.scaling.setAll(picked ? 1.55 : sel ? 1.3 : 1);
		}
		S.cube.colour(S.dec);
		this.readout();
	},
	frame() {
		if (!S.tween) return;
		const { from, to, t0, ms } = S.tween;
		const k = ms ? ease((performance.now() - t0) / ms) : 1;
		S.parts.move((li, j) => {
			if (!to[li]) return S.parts.home(li, j);
			const a = S.parts.home(li, from[li][j]), b = S.parts.home(li, to[li][j]);
			const lift = Math.sin(Math.PI * k) * (li === 1 ? 0.9 : 0.6) * (from[li][j] === to[li][j] ? 0 : 1);
			return B.Vector3.Lerp(a, b, k).add(new B.Vector3(0, 0, -lift));
		});
		if (k >= 1) S.tween = null;
	},
	readout() {
		if (!S.read) return;
		const bad = S.same < 512;
		S.read.innerHTML = `<b class="${bad ? 'bad' : ''}">${S.same} of 512</b> decide as before${bad ? ' <b class="bad">✗</b>' : ' ✓'}<br>`
			+ `canonical form: ${S.canonSame ? '<b>the same</b> ✓' : '<b class="bad">another ✗</b>'}<br>`
			+ `${S.illegal ? '<span class="bad">c ≤ 0 on relu: refused</span>' : `${fact(6) * fact(3)} orders × every c > 0`}<br>`
			+ `<span>tap two units of a layer: they swap</span>`;
	},
	apply(t, ctx) {
		let st = PLAY[0];
		for (const p of PLAY) if (p[0] <= t + 1e-9) st = p;
		const [, a, b, u, c] = st;
		const k1 = a === 'canon' ? S.canonK[0] : a, k2 = b === 'canon' ? S.canonK[1] : b;
		const scales = Array(6).fill('1'); scales[u] = c;
		if (k1 !== S.k1 || k2 !== S.k2 || u !== S.unit || scales.join() !== S.scales.join()) {
			S.k1 = k1; S.k2 = k2; S.unit = u; S.scales = scales;
			this.update(ctx); this.syncKnobs(); ctx.refresh();
		}
	},
	pose(t, ctx) { return pairPose(ctx.W, S.lay, 'net', span(t, 4.5, 2.5) * (1 - span(t, 25.5, 2)), { alpha: [-1.6, -1.34], beta: [1.32, 1.22], director: true }); },
	poses: {
		Front: (ctx) => pairPose(ctx.W, S.lay, 'net', 0, { alpha: [-Math.PI / 2, 0], beta: [1.38, 0] }),
		Network: (ctx) => pairPose(ctx.W, S.lay, 'net', 1, { alpha: [0, -1.34], beta: [0, 1.22] }),
		Above: (ctx) => pairPose(ctx.W, S.lay, 'net', 1, { alpha: [0, -Math.PI / 2], beta: [0, 0.35] }),
	},
	knobs(ctx, box) {
		const { el } = ctx;
		const go = ctx.group(box, 'order <b>Π</b>');
		const k1 = ctx.range(go, { label: 'L1', min: 0, max: 719, value: S.k1, def: 0, title: 'The order of the first layer: one of 6! = 720',
			show: (v) => `L1 in the order ${nthOrder(6, v).join(' ')} (${v + 1} of 720)`, short: (v) => `#${v}`, oninput: (v) => { S.k1 = v; this.update(ctx); } });
		const k2 = ctx.range(go, { label: 'L2', min: 0, max: 5, value: S.k2, def: 0, title: 'The order of the second layer: one of 3! = 6',
			show: (v) => `L2 in the order ${nthOrder(3, v).join(' ')}`, short: (v) => nthOrder(3, v).join(''), oninput: (v) => { S.k2 = v; this.update(ctx); } });
		const gc = ctx.group(box, 'rescale <b>c</b> · the first layer\'s units');
		const cs = [0, 1, 2, 3, 4, 5].map((u) => ctx.range(gc, { label: `unit ${u}`, min: 0, max: CS.length - 1, value: CS.indexOf(S.scales[u]), def: ONE_AT,
			title: `Unit ${u}: in by c, out by 1/c. Below zero, relu lets nothing through`,
			show: (i) => `unit ${u}: c = ${CS[i].replace('-', '−')}${i === 0 ? ', the library refuses it' : ''}`, short: (i) => CS[i].replace('-', '−'),
			led: (i) => (q(CS[i]).n <= 0n ? 'bad' : i !== ONE_AT ? 'on' : ''), oninput: (i) => { S.scales[u] = CS[i]; S.unit = u; this.update(ctx); } }));
		const acts = el('div', { className: 'acts' });
		ctx.group(box, 'moves').append(acts);
		const act = (text, title, fn) => ctx.button(acts, text, () => { fn(); S.pick = null; this.update(ctx); this.syncKnobs(); }, title);
		act('shuffle', 'Both layers in a random order', () => { S.k1 = Math.floor(Math.random() * 720); S.k2 = Math.floor(Math.random() * 6); });
		act('canonical', 'The one writing the library picks for all of them', () => { S.scales = Array(6).fill('1'); [S.k1, S.k2] = S.canonK; });
		act('as built', 'Back to the network as the library built it', () => { S.scales = Array(6).fill('1'); S.k1 = 0; S.k2 = 0; });
		S.knobs = { k1, k2, cs };
		S.read = el('div', { className: 'readout' });
		ctx.group(box, 'reads').append(S.read);
		this.readout();
	},
	syncKnobs() {
		if (!S.knobs) return;
		S.knobs.k1.set(S.k1); S.knobs.k2.set(S.k2); S.knobs.cs.forEach((k, u) => k.set(CS.indexOf(S.scales[u])));
	},
	hover(p) {
		const md = p.pickedMesh.metadata;
		if (md && md.cube) {
			const i = p.thinInstanceIndex, [x] = S.table.points[i];
			const was = S.table.classes[S.full[i]], now = S.table.classes[S.dec[i]];
			return `${S.table.features.map((n, k) => `${n} ${x[k]}`).join(' · ')}: ${now}${now !== was ? ` <b class="bad">✗ was ${was}</b>` : ''}`;
		}
		if (md && md.unit && (md.unit[0] === 1 || md.unit[0] === 2)) return `<b>${md.unit[0] === 1 ? 'L1' : 'L2'} unit ${md.unit[1]}</b>: ${S.pick && S.pick[0] === md.unit[0] && S.pick[1] !== md.unit[1] ? `tap to swap it with unit ${S.pick[1]}` : 'tap to pick it, then tap another of its layer: the two swap places'}`;
		if (md && md.addr) return `<b>${md.addr}</b> = ${md.value} (as built, rescaled): ${md.what}`;
		return null;
	},
	// tap a unit to pick it (in the first layer, it is the one rescaled); tap another of its layer and the two swap places
	tap(p, ctx) {
		const md = p.pickedMesh.metadata;
		if (!md || !md.unit || (md.unit[0] !== 1 && md.unit[0] !== 2)) return;
		const [li, j] = md.unit;
		if (li === 1) S.unit = j;
		if (S.pick && S.pick[0] === li && S.pick[1] !== j) {
			const o = (li === 1 ? S.o1 : S.o2).slice(), a = o.indexOf(S.pick[1]), b = o.indexOf(j);
			[o[a], o[b]] = [o[b], o[a]];
			if (li === 1) S.k1 = orderIndex(o); else S.k2 = orderIndex(o);
			S.pick = null;
		} else S.pick = S.pick && S.pick[0] === li && S.pick[1] === j ? null : [li, j];
		this.update(ctx); this.syncKnobs();
	},
	maths() {
		const out = [];
		const P1 = S.o1.map((o) => S.o1.map((_, c) => (c === o ? 1 : 0)));
		out.push(says('Reorder the first layer (notebook §2.1): Π moves its rows, and the next layer\'s columns go with them.'));
		out.push(block(paren(Wl(1), mo(','), bl(1), mo(','), Wl(2)), mo('↦'), paren(row(mi('Π'), Wl(1)), mo(','), row(mi('Π'), bl(1)), mo(','), row(Wl(2), sup(mi('Π'), mi('⊤'))))));
		out.push(block(mi('Π'), mo('='), matrix(P1, (r, c) => (P1[r][c] ? 'hot' : 'mute'))));
		out.push(says('Orders that leave the function alone, in this network:'));
		out.push(block(m_prod(), mo('='), row(mn(6), mo('!')), mo('·'), row(mn(3), mo('!')), mo('='), mn(720), mo('·'), mn(6), mo('='), mn(4320, 'hot')));
		// the rescale, with the unit's own numbers
		const u = S.unit, c = q(S.scales[u]), bad = c.n <= 0n;
		const w0 = S.ex.layers[0][0][u], b0 = S.ex.layers[0][1][u], v0 = S.ex.layers[1][0].map((r) => r[u]);
		const w1 = S.scaled.layers[0][0][u], b1 = S.scaled.layers[0][1][u], v1 = S.scaled.layers[1][0].map((r) => r[u]);
		out.push(says(`Rescale unit ${u} of the first layer (notebook §2.2): in by c, out by 1/c.`));
		out.push(block(paren(mi('w'), mo(','), mi('b'), mo(','), mi('v')), mo('↦'), paren(row(mi('c'), mi('w')), mo(','), row(mi('c'), mi('b')), mo(','), row(mi('v'), mo('/'), mi('c'))), mo(','), row(mi('c'), mo('>'), mn(0))));
		out.push(block(mi('c'), mo('='), num(c, bad ? 'bad' : 'hot'), mo(':'), mi('w'), mo('='), vec(w0), mo('↦'), vec(w1, () => 'hot')));
		out.push(block(mi('b'), mo('='), num(b0), mo('↦'), num(b1, 'hot'), mo(','), mi('v'), mo('='), vec(v0), mo('↦'), vec(v1, () => 'hot')));
		// why it holds for c > 0 and fails below: relu at one input, z = 2
		const z = q(2), cz = mul(c, z), lhs = cz.n < 0n ? ZERO : cz, rhs = mul(c, z);
		out.push(says('It holds because relu lets a positive factor through. At z = 2:'));
		out.push(block(relu(row(num(c), mo('·'), mn(2))), mo('='), num(lhs, bad ? 'bad' : 'hot'), mo(cmp(lhs, rhs) ? '≠' : '='), row(num(c), mo('·'), relu(mn(2))), mo('='), num(rhs, bad ? 'bad' : 'hot')));
		out.push(says('The check, by the library, over all 512 situations, d being the decision:'));
		out.push(block(sub(mi('d'), mi('θ')), paren(mi('x')), mo('='), m('munder', null, m('mi', { mathvariant: 'normal' }, 'argmax'), mi('k')), mo('⁡'), sub(row(sub(mi('f'), mi('θ')), paren(mi('x'))), mi('k'))));
		out.push(block(mo('#'), row(mo('{'), mi('x'), mo(':'), sub(mi('d'), mi('θ′')), paren(mi('x')), mo('='), sub(mi('d'), mi('θ')), paren(mi('x')), mo('}')), mo('='), mn(S.same, S.same < 512 ? 'bad' : 'hot')));
		out.push(block(mi('canonical'), paren(mi('θ′')), mo(S.canonSame ? '=' : '≠'), mi('canonical'), paren(mi('θ')), mt(S.canonSame ? '  ✓' : '  ✗', S.canonSame ? 'hot' : 'bad')));
		return out;
	},
	// the code panel: the legal moves on the screen (rescale refuses c ≤ 0 on relu, so the program leaves it out)
	code(ctx) {
		const legal = S.scales.map((c, u) => [u, c]).filter(([, c]) => c !== '1' && q(c).n > 0n);
		let n = S.ex; legal.forEach(([u, c]) => { n = rescale(n, 0, u, c); });
		const moved = permute(permute(n, 0, S.o1), 1, S.o2), text = toText(moved), net1 = ctx.fw.ground.text.parse(text);
		const same = S.table.points.filter(([x], i) => ctx.fw.ground.net.decide(net1, x) === S.full[i]).length;
		const out = symmetryCode({ scales: legal, o1: S.o1, o2: S.o2, moved: text, same, canonicalSame: toText(canonical(moved)) === S.canon0 });
		if (S.illegal) out.note = `c = −1 is refused by rescale on a relu unit, so the programs leave it out. ${out.note}`;
		return out;
	},
	probe: () => ({ k1: S.k1, k2: S.k2, o1: S.o1, o2: S.o2, unit: S.unit, scales: S.scales.slice(), same: S.same, canonSame: S.canonSame, illegal: S.illegal, text: S.text }),
};
// ∏ n_ℓ! over the hidden layers
function m_prod() { return row(m('munder', null, mo('∏'), mi('ℓ')), row(sub(mi('n'), mi('ℓ')), mo('!'))); }
