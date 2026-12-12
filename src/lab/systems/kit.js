/* fastwsp.com lab, the places' shared kit: exact fractions as the library writes them, a network's count of numbers, the
 * reading of a decision list (the bench's own, worked out here to colour a table; the library grades it), and a field of
 * tiles, one for each point of one of the library's tables, laid out by the table's own features.
 */
const B = window.BABYLON;

// ---------------------------------------------------------------- exact fractions, as texts like the library's
export const gcd = (a, b) => (b ? gcd(b, a % b) : a < 0n ? -a : a);
export const q = (s) => { const [n, d = '1'] = String(s).split('/'); return { n: BigInt(n), d: BigInt(d) }; };
export const qs = (n, d) => { const k = gcd(n, d) || 1n; n /= k; d /= k; if (d < 0n) { n = -n; d = -d; } return d === 1n ? String(n) : `${n}/${d}`; };
export const qadd = (a, b) => { const x = q(a), y = q(b); return qs(x.n * y.d + y.n * x.d, x.d * y.d); };
export const qsub = (a, b) => { const x = q(a), y = q(b); return qs(x.n * y.d - y.n * x.d, x.d * y.d); };
export const qcmp = (a, b) => { const x = q(a), y = q(b), l = x.n * y.d, r = y.n * x.d; return l < r ? -1 : l > r ? 1 : 0; };
export const toNum = (s) => { const v = q(s); return Number(v.n) / Number(v.d); };
export const fmt = (s) => String(s).replace(/-/g, '−');
// a share like 176/512, in lowest terms as the library gives it
export const share = (s) => { const v = q(s); return v.d === 1n ? String(v.n) : `${v.n}/${v.d}`; };

// ---------------------------------------------------------------- networks
// how many numbers a network holds: each layer's inputs plus one, times its outputs
export const P = (net) => net.widths.map(Number).reduce((s, n, i, w) => (i ? s + (w[i - 1] + 1) * n : 0), 0);
export const archOf = (fw, net) => fw.ground.text.render(net).split('\n')[0];
// every address of a network, in the library's one order: layer by layer, W row by row, then b
export const addresses = (net) => net.layers().flatMap(([Wm, b], li) => [...Wm.flatMap((rw, r) => rw.map((_, c) => `${net.names[li]}.W[${r}, ${c}]`)), ...b.map((_, r) => `${net.names[li]}.b[${r}]`)]);
// a network's hidden units 0 and 1 of its first layer swapped, with their wires: other numbers, the same function
export function swapped(fw, net) {
	const L = net.layers().map(([Wm, b, a]) => [Wm.map((r) => r.slice()), b.slice(), a]);
	[L[0][0][0], L[0][0][1]] = [L[0][0][1], L[0][0][0]]; [L[0][1][0], L[0][1][1]] = [L[0][1][1], L[0][1][0]];
	for (const r of L[1][0]) [r[0], r[1]] = [r[1], r[0]];
	return fw.ground.text.parse([archOf(fw, net), ...L.flatMap(([Wm, b], i) => [`${net.names[i]}.W[:, :] = [${Wm.flat().join(', ')}]`, `${net.names[i]}.b[:] = [${b.join(', ')}]`])].join('\n'));
}
// a draw of the library's seed, as a whole number below n
export const roll = (fw, seed, name, k, n) => { const s = new fw.ground.seed.Seed(seed), v = Number(s.draw(name, k) % BigInt(n)); s.free(); return v; };
export const TABLES = [['D1', 'threshold'], ['D2', 'interval'], ['D3', 'xor'], ['D4', 'parity'], ['D5', 'truck'], ['D6', 'region'], ['D7', 'paddle'], ['D8', 'curve']];
export const FAULTS = [['output_bias', 'bias +3'], ['hot_unit', 'hot unit'], ['swapped_outputs', 'swapped'], ['mirrored_inputs', 'mirrored']];
export const placeOf = (kind, w) => (kind === 'hot_unit' ? { unit: Math.min(3, w[1] - 1) } : kind === 'output_bias' ? { row: 0 }
	: kind === 'swapped_outputs' ? { rows: w[w.length - 1] > 2 ? [1, 2] : [0, 1] } : { columns: w[0] > 2 ? [0, 2] : [0, w[0] - 1] });

// ---------------------------------------------------------------- a reading: a decision list (Rivest 1987), as the library's grammar
// writes one: "if x0 >= 5: 1 / elif … / else: 0", conditions < and >= on sums like x0 - x2 or 2*x1, joined by and.
// Returns, for a point, the class and the rule that fired; null when the text does not read
export function readRules(text, nIn) {
	const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
	const rules = [];
	for (const [i, l] of lines.entries()) {
		const mm = /^(?:(if|elif)\s+(.+?)|else)\s*:\s*(-?\d+)$/.exec(l);
		if (!mm) return null;
		const kw = mm[1] || 'else';
		if ((i === 0 && kw === 'elif') || (i > 0 && kw === 'if') || (kw === 'else' && i !== lines.length - 1)) return null;
		const conds = mm[2] ? mm[2].split(/\s+and\s+/).map((c) => {
			const cm = /^(.+?)\s*(<|>=)\s*(-?\d+)$/.exec(c.trim()); if (!cm) return null;
			const terms = cm[1].replace(/\s+/g, '').replace(/-/g, '+-').split('+').filter(Boolean).map((t) => { const tm = /^(-?\d*)\*?x(\d+)$/.exec(t); if (!tm || +tm[2] >= nIn) return null; return [tm[1] === '' ? 1 : tm[1] === '-' ? -1 : +tm[1], +tm[2]]; });
			return terms.some((t) => !t) ? null : { terms, op: cm[2], c: +cm[3] };
		}) : [];
		if (conds.some((c) => !c)) return null;
		rules.push({ conds, k: +mm[3] });
	}
	const at = (x) => { for (const [j, r] of rules.entries()) if (r.conds.every(({ terms, op, c }) => { const s = terms.reduce((a, [w, i]) => a + w * Number(x[i]), 0); return op === '<' ? s < c : s >= c; })) return [r.k, j]; return [null, -1]; };
	at.rules = rules;
	return at;
}

// ---------------------------------------------------------------- a label that always faces the camera, at a place
// A billboard turns with the camera, not with its parent: under a place's root (turned by its angle round the bench)
// one put off its parent's axis would stand in the wrong spot. So it stands at the origin of a node of its own, and the
// node is put in place; dispose or move the node
export function tag(W, text, size, colour, parent, pos, opts = {}) {
	const node = new B.TransformNode(`tag:${text}`, W.scene); node.parent = parent; node.position = pos.clone();
	const l = W.label(text, size, colour, node, B.Vector3.Zero(), { align: 'centre', ...opts, billboard: true });
	node.__label = l;
	return node;
}

// ---------------------------------------------------------------- a field of tiles: every point of a table, laid out flat
// One feature: a row (wrapped at 16, or one long row for the curve). Two: a grid. Three (the truck): a block of
// x0 by x1 for each value of x2, in two rows of four. Six bits: eight by eight. Tiles are thin instances; set(colour,
// height) recolours and raises them; at(i) is a tile's centre on the field's floor
export function tiles(W, root, table, { cell = 0.5, name = 'tiles' } = {}) {
	const pts = table.points, n = pts.length, F = table.features.length, dom = table.domain.map((d) => d.length);
	const v = (x, k) => table.domain[k].indexOf(String(x[k]));
	let lay;
	if (F === 1 && !table.classes.length) lay = pts.map(([x]) => [v(x, 0), 0]);
	else if (F === 1) lay = pts.map(([x]) => [v(x, 0) % 16, Math.floor(v(x, 0) / 16)]);
	else if (F === 2) lay = pts.map(([x]) => [v(x, 0), v(x, 1)]);
	else if (F === 3) lay = pts.map(([x]) => { const b = v(x, 2); return [(b % 4) * (dom[0] + 1.2) + v(x, 0), Math.floor(b / 4) * (dom[1] + 4) + v(x, 1)]; });   // a wider lane between the rows, for the blocks' names
	else lay = pts.map(([x]) => { const bits = x.map(Number); return [bits[0] * 4 + bits[1] * 2 + bits[2], bits[3] * 4 + bits[4] * 2 + bits[5]]; });
	const xs = lay.map((p) => p[0]), zs = lay.map((p) => p[1]);
	const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
	const pos = lay.map(([a, b]) => [(a - cx) * cell, (b - cz) * cell]);
	const half = [((Math.max(...xs) - Math.min(...xs)) / 2 + 0.5) * cell, ((Math.max(...zs) - Math.min(...zs)) / 2 + 0.5) * cell];
	const mesh = B.MeshBuilder.CreateBox(name, { width: cell * 0.84, height: 1, depth: cell * 0.84 }, W.scene);
	mesh.parent = root;
	const mtl = new B.StandardMaterial(`${name}-m`, W.scene); mtl.specularColor = B.Color3.Black(); mtl.emissiveColor = new B.Color3(0.2, 0.2, 0.2); mesh.material = mtl;
	W.glow.addExcludedMesh(mesh);
	const mats = new Float32Array(n * 16), cols = new Float32Array(n * 4);
	mesh.thinInstanceSetBuffer('matrix', mats, 16, false);
	mesh.thinInstanceSetBuffer('color', cols, 4, false);
	mesh.thinInstanceEnablePicking = true;
	mesh.metadata = { tile: true };
	const f = {
		mesh, n, pos, half, cell,
		set(colour, height = () => 0.12) {
			for (let i = 0; i < n; i++) {
				const h = Math.max(0.02, height(i)), [x, z] = pos[i];
				B.Matrix.Scaling(1, h, 1).multiply(B.Matrix.Translation(x, h / 2, z)).copyToArray(mats, i * 16);
				const c = colour(i); cols.set([c.r, c.g, c.b, 1], i * 4);
			}
			mesh.thinInstanceBufferUpdated('matrix'); mesh.thinInstanceBufferUpdated('color');
			mesh.thinInstanceRefreshBoundingInfo(false);
		},
	};
	return f;
}
