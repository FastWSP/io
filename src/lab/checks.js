/* fastwsp.com: the fastwsp test bench's self-check. Checks from fastwsp's own notebook (FASTWSP-NOTEBOOK.ipynb), written
 * again in JavaScript against the npm package: the Python and JavaScript bindings are twins, the same names in
 * camelCase. A check is taken only where everything it calls is in the npm package (ground, make.data, make.fault,
 * host.task, law.table). law.table.agreement is not in the npm package, so the notebook's agreement is its fold here,
 * law.table.AgreementFold, which over the same points is the same share; its law.count.edit_size is a line here (the
 * statements of the difference). Each row keeps the notebook's group, number and claim, and expects exactly what the
 * notebook asserts. Then the README's JavaScript example, and the truck the puzzles are built on: its four faults, one
 * number moved, and two networks of the same numbers, measured on this release.
 */
const SEED = 20261204;

import { Q, q, sub, div, cmp, abs, str } from './exact.js';
export { q, str };

export function checks(fw) {
	const { ground, make, host, law } = fw;
	const table = (n, seed = SEED) => make.data.fromRule(n, seed);
	const agreement = (net, points) => { const f = new law.table.AgreementFold(net); try { f.addAll(points); return q(f.result()); } finally { f.free(); } };
	const editSize = (a, b) => ground.edit.diff(a, b).length;
	const d5t = table('D5'), d5 = d5t.reference;
	const faults = () => [
		make.fault.plant(d5, 'hot_unit', { unit: 3 }), make.fault.plant(d5, 'output_bias', { row: 0 }),
		make.fault.plant(d5, 'swapped_outputs', { rows: [1, 2] }), make.fault.plant(d5, 'mirrored_inputs', { columns: [0, 2] }),
	];
	const refused = (fn) => { try { fn(); return 'accepted'; } catch (e) { return fw.errorNames.includes(e.name) ? `refused (${e.name})` : `${e.name}: ${e.message}`; } };
	const sevenths = () => ground.net.Network.random([3, 4, 2], SEED, [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6], [7], undefined);
	const key = (p) => JSON.stringify(p);

	const NB = 'the notebook';
	return [
		// ------------------------------------------------------------ nb04_datasets (cell 26)
		{ from: NB, id: 'nb04_datasets #18', claim: 'the 5 tables of 64 points or more (D4, D5, D6, D7, D8) are split with no point in two parts and none left out',
			expected: '5 of 5', run: () => {
				const ok = ['D4', 'D5', 'D6', 'D7', 'D8'].filter((n) => {
					const t = table(n), p = make.data.split(t, SEED, 16);
					return p.split && key([...p.aim, ...p.select, ...p.report].map(key).sort()) === key(t.points.map(key).sort());
				});
				return `${ok.length} of 5`;
			} },
		{ from: NB, id: 'nb04_datasets #19', claim: 'every class appears in every part, no part has fewer than 16 points; the parts of D4, D5, D7 and D8 hold 32/16/16, 255/127/130, 49/24/27 and 32/16/17 points',
			expected: '32/16/16 255/127/130 49/24/27 32/16/17', run: () => {
				const ts = ['D4', 'D5', 'D6', 'D7', 'D8'].map((n) => table(n)), ps = ts.map((t) => make.data.split(t, SEED, 16));
				for (const [i, p] of ps.entries()) {
					const parts = [p.aim, p.select, p.report];
					if (Math.min(...parts.map((x) => x.length)) < 16) return `${ts[i].name}: a part under 16`;
					if (ts[i].classes.length && parts.some((x) => new Set(x.map(([, y]) => y)).size !== ts[i].classes.length)) return `${ts[i].name}: a class missing from a part`;
				}
				return ps.filter((_, i) => i !== 2).map((p) => `${p.aim.length}/${p.select.length}/${p.report.length}`).join(' ');
			} },
		{ from: NB, id: 'nb04_datasets #20', claim: 'the 3 tables under 64 points (D1, D2, D3) are not split: the whole table plays every role',
			expected: '3 of 3', run: () => `${['D1', 'D2', 'D3'].filter((n) => {
				const t = table(n), p = make.data.split(t, SEED, 16), all = key(t.points);
				return !p.split && key(p.aim) === all && key(p.select) === all && key(p.report) === all;
			}).length} of 3` },
		{ from: NB, id: 'nb04_datasets #21', claim: 'a table too small for three parts is refused, not split into an empty part',
			expected: 'refused', match: (g) => g.startsWith('refused'), run: () => refused(() => make.data.split(table('D3'), SEED, 1)) },

		// ------------------------------------------------------------ nb05_faults (cell 30)
		{ from: NB, id: 'nb05_faults #1', claim: 'every planted fault lowers the accuracy below 100%: to 7/16, 11/32, 3/32 and 55/256',
			expected: '7/16 11/32 3/32 55/256', run: () => faults().map((f) => str(agreement(f, d5t.points))).join(' ') },
		{ from: NB, id: 'nb05_faults #2', claim: 'the two visible faults change the set of numbers in the network',
			expected: 'false false', run: () => faults().slice(0, 2).map((f) => make.fault.isInvisible(f, d5)).join(' ') },
		{ from: NB, id: 'nb05_faults #3', claim: 'the two invisible faults leave exactly the same numbers, in other places',
			expected: 'true true', run: () => faults().slice(2).map((f) => make.fault.isInvisible(f, d5)).join(' ') },
		{ from: NB, id: 'nb05_faults #4', claim: 'the output-bias fault is repaired by an edit of one weight; the four faults differ from the healthy network in 2, 1, 6 and 8 weights',
			expected: '2 1 6 8', run: () => faults().map((f) => editSize(f, d5)).join(' ') },
		{ from: NB, id: 'nb05_faults #5', claim: 'recovery is 1 when the edit restores the healthy network, 0 when it changes nothing',
			expected: '1 0', run: () => {
				const pts = d5t.points, sw = make.fault.plant(d5, 'swapped_outputs', { rows: [1, 2] });
				const back = make.fault.plant(sw, 'swapped_outputs', { rows: [1, 2] });
				const lost = sub(agreement(d5, pts), agreement(sw, pts));
				return [div(sub(agreement(back, pts), agreement(sw, pts)), lost), div(sub(agreement(sw, pts), agreement(sw, pts)), lost)].map(str).join(' ');
			} },

		// ------------------------------------------------------------ nb07_gates (cell 38)
		{ from: NB, id: 'nb07_gates #1', claim: 'the reference network passes every gate',
			expected: '[]', run: () => key(ground.gate.check(d5, 3, 3, 57)) },
		{ from: NB, id: 'nb07_gates #2', claim: 'a matrix with one row too many fails the shape gate',
			expected: '["shape"]', run: () => {
				const [l1, [W2, b2, a2], l3] = d5.layers();
				return key(ground.gate.check([l1, [[...W2, W2[0]], b2, a2], l3], 3, 3, 57));
			} },
		{ from: NB, id: 'nb07_gates #3', claim: 'a weight of 10^7 fails the bound |v| <= 10^6',
			expected: '["bound"]', run: () => key(ground.gate.check(ground.edit.apply(d5, 'L1.W[0, 0] = 10000000'), 3, 3, 57)) },
		{ from: NB, id: 'nb07_gates #4', claim: 'a weight that is not a number fails the finite gate',
			expected: '["finite"]', run: () => {
				const [[W1, b1, a1], l2, l3] = d5.layers();
				return key(ground.gate.check([[[[NaN, ...W1[0].slice(1)], ...W1.slice(1)], b1, a1], l2, l3], 3, 3, 57));
			} },
		{ from: NB, id: 'nb07_gates #6', claim: 'the shape gate answers "shape" for a ragged matrix, an empty layer or a wrong activation name; it never fails itself (the notebook\'s case of a text among the numbers does not carry over: in JavaScript a text is how an exact number crosses)',
			expected: '7 of 7', run: () => {
				const [l1, [W2, b2, a2], l3] = d5.layers();
				const cases = [[[3, 3], [l1, [[W2[0].slice(0, -1), ...W2.slice(1)], b2, a2], l3]], [[3, 1], null], [[3, 1], []], [[3, 1], [[]]],
					[[3, 1], [[[], [], 'relu']]], [[3, 1], 'not a network'], [[3, 1], [[[[1, 1, 1]], [0], 'sigmoid']]]];
				return `${cases.filter(([[i, o], c]) => key(ground.gate.check(c, i, o, 57)) === '["shape"]').length} of ${cases.length}`;
			} },
		{ from: NB, id: 'nb07_gates #9', claim: 'one edit statement repairs the output-bias fault: 1 of 57 weights',
			expected: '1 of 57', run: () => {
				const shifted = make.fault.plant(d5, 'output_bias', { row: 0 });
				if (!ground.edit.apply(shifted, 'L3.b[0] -= 3').equals(d5)) return 'not repaired';
				const w = d5.widths.map(Number), params = w.slice(1).reduce((s, n, i) => s + n * w[i] + n, 0);
				return `${editSize(shifted, d5)} of ${params}`;
			} },

		// ------------------------------------------------------------ nb09_cost (cell 46)
		{ from: NB, id: 'nb09_cost #2', claim: 'every compiled reference network uses at most 12 distinct values; D3, D5 and D7 use 5, 7 and 5, with 4/21, 31/57 and 13/31 of their weights exactly zero',
			expected: '4/21·5 31/57·7 13/31·5', run: () => {
				const sig = (net) => { const w = net.weights().map((v) => str(q(v))); return [Q(w.filter((v) => v === '0').length, w.length), new Set(w).size]; };
				for (const n of ['D1', 'D2', 'D3', 'D5', 'D6', 'D7']) for (let s = 0; s < 20; s++) if (sig(table(n, s).reference)[1] > 12) return `${n} at seed ${s}: more than 12`;
				return ['D3', 'D5', 'D7'].map((n) => { const [z, k] = sig(table(n).reference); return `${str(z)}·${k}`; }).join(' ');
			} },
		{ from: NB, id: 'nb09_cost #3', claim: 'every classification reference decides with a margin of at least 1 between the best and the second output',
			expected: '7 of 7 tables', run: () => {
				const one = Q(1);
				const ok = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7'].filter((n) => {
					const t = table(n);
					return t.points.every(([x]) => { const o = ground.net.forward(t.reference, x).map(q).sort(cmp); return cmp(sub(o[o.length - 1], o[o.length - 2]), one) >= 0; });
				});
				return `${ok.length} of 7 tables`;
			} },
		{ from: NB, id: 'nb09_cost #4', claim: 'moving every weight of the D5 reference by up to 0.0005, in any direction, never changes one of its 512 decisions',
			expected: '512 of 512', run: () => `${d5t.points.filter(([x]) => {
				const k = ground.net.decide(d5, x), out = ground.net.forward(d5, x, 'interval', '1/2000');
				return out.every((o, j) => j === k || out[k].lo - o.hi > 0);
			}).length} of 512` },

		// ------------------------------------------------------------ nb10_text (cell 50)
		{ from: NB, id: 'nb10_text #1', claim: 'each of 13 networks (8 references, 4 faulty, 1 random with sevenths) comes back exactly from its text, dense and sparse',
			expected: '26 of 26', run: () => {
				const nets = [...['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'].map((n) => table(n).reference), ...faults(), sevenths()];
				return `${nets.flatMap((n) => ['dense', 'sparse'].map((l) => ground.text.parse(ground.text.render(n, l, undefined)).equals(n))).filter(Boolean).length} of ${nets.length * 2}`;
			} },
		{ from: NB, id: 'nb10_text #2', claim: 'the statement "L3.b[0] -= 3" repairs the output-bias fault',
			expected: 'true', run: () => String(ground.edit.apply(make.fault.plant(d5, 'output_bias', { row: 0 }), 'L3.b[0] -= 3').equals(d5)) },
		{ from: NB, id: 'nb10_text #3', claim: 'for each of the four faults the difference to the healthy network, written as a program, repairs it, with one statement for each weight that differs: 2, 1, 6 and 8 statements',
			expected: '2 1 6 8', run: () => faults().map((f) => { const d = ground.edit.diff(f, d5); return ground.edit.apply(f, d).equals(d5) ? d.length : 'not repaired'; }).join(' ') },
		{ from: NB, id: 'nb10_text #4', claim: 'two range statements undo the hot unit: its row and its bias multiplied by 1/20',
			expected: 'true', run: () => String(ground.edit.apply(make.fault.plant(d5, 'hot_unit', { unit: 3 }), 'L1.W[3, :] *= 1/20\nL1.b[3] *= 1/20').equals(d5)) },
		{ from: NB, id: 'nb10_text #5', claim: 'each of these 10 lines is refused with a reason, and none of them stops the reader',
			expected: '1 2 3 4 5 6 7 8 9 10', run: () => {
				const lines = ['L9.b[0] = 1', 'L3.b[7] = 1', 'L1.W[0, 0:2] = [1, 2, 3]', 'L1.W[0] = 1', 'L1.b[0] = nan', 'L1.b[0] = 1e9', 'L1.b[0] = 1/0', 'L1.b[0] := 1', 'L1.W[2:2, 0] = 1', 'import os'];
				try { ground.edit.apply(d5, lines.join('\n')); return 'accepted'; } catch (e) { return e.name === 'GrammarError' && e.errors.every(([, r]) => r) ? e.errors.map(([n]) => n).join(' ') : `${e.name}`; }
			} },
		{ from: NB, id: 'nb10_text #6', claim: 'one bad line refuses the whole program: the good line before it is not applied',
			expected: 'line 2', run: () => { try { ground.edit.apply(d5, 'L3.b[0] = 5\nthis is not a statement'); return 'applied'; } catch (e) { return `line ${e.errors.map(([n]) => n).join(' ')}`; } } },
		{ from: NB, id: 'nb10_text #7', claim: 'one value too many in a matrix is a count error found while reading: "19 values for 18 places"',
			expected: 'line 4: 19 values for 18 places', match: (g) => g.startsWith('line 4:') && g.includes('19 values for 18 places'), run: () => {
				const one = ground.text.render(d5, undefined, undefined).replace('L2.W[:, :] = [', 'L2.W[:, :] = [0, ');
				try { ground.text.parse(one); return 'read'; } catch (e) { return e.errors.length === 1 ? `line ${e.errors[0][0]}: ${e.errors[0][1]}` : `${e.errors.length} errors`; }
			} },
		{ from: NB, id: 'nb10_text #8', claim: 'written with 3 decimals the network of sevenths comes back with every weight changed, by at most 0.0005',
			expected: '26 of 26', run: () => {
				const s = sevenths(), back = ground.text.parse(ground.text.render(s, undefined, 3)), bound = Q(1, 2000);
				const a = back.weights().map(q), b = s.weights().map(q);
				return `${a.filter((v, i) => { const d = abs(sub(v, b[i])); return d.n !== 0n && cmp(d, bound) <= 0; }).length} of ${b.length}`;
			} },
		{ from: NB, id: 'nb10_text #9', claim: 'for every reference network the dense text is the shorter one (D5: 286 characters against 409)',
			expected: '286 409', run: () => {
				const bad = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'].find((n) => { const r = table(n).reference; return ground.text.length(r, undefined, undefined) >= ground.text.length(r, 'sparse', undefined); });
				return bad ? `${bad}: sparse is shorter` : `${ground.text.length(d5, undefined, undefined)} ${ground.text.length(d5, 'sparse', undefined)}`;
			} },

		// ------------------------------------------------------------ the README's JavaScript example
		{ from: 'the README', id: 'JavaScript', claim: 'a network read from text decides 10 and 11, and gives its exact outputs at 21/2',
			expected: '0 1 1 1', run: () => {
				const net = ground.text.parse('arch 1-2-1-2 relu relu linear\nL1.W[:, :] = [1, 1]\nL1.b[:] = [-10, -11]\nL2.W[:, :] = [1, -1]\nL3.W[:, :] = [0, 2]\nL3.b[:] = [1, 0]');
				return [10, 11].map((x) => ground.net.decide(net, [x])).join(' ') + ' ' + ground.net.forward(net, ['21/2']).join(' ');
			} },
		{ from: 'the README', id: 'JavaScript', claim: 'any other JavaScript number is refused, never approximated',
			expected: 'InexactRefused', run: () => { try { ground.net.forward(ground.text.parse('arch 1-1 linear\nL1.W[:, :] = [1]'), [10.5]); return 'accepted'; } catch (e) { return e.name; } } },
		{ from: 'the README', id: 'JavaScript', claim: 'a repair posed on D5 and scored by the host: recovery, edit share, full',
			expected: '1 2/57 true', run: () => {
				const t = make.data.fromRule('D5', SEED), hot = make.fault.plant(t.reference, 'hot_unit', { unit: 3 });
				const task = host.task.Task.repair(t, hot, 5, make.data.split(t, SEED, 16));
				return host.task.score(task, 'L1.W[3, :] *= 1/20\nL1.b[3] *= 1/20').join(' ');
			} },

		// ------------------------------------------------------------ the truck the puzzles are built on
		{ from: 'the truck', id: 'algo-fault-varam', claim: 'the truck\'s four faults: a hot unit (unit 1), an output bias, swapped outputs, mirrored inputs; points of 512 still right',
			expected: '297 176 48 110', run: () => [['hot_unit', { unit: 1 }], ['output_bias', { row: 0 }], ['swapped_outputs', { rows: [1, 2] }], ['mirrored_inputs', { columns: [0, 2] }]]
				.map(([k, p]) => d5t.points.filter(([x, y]) => ground.net.decide(make.fault.plant(d5, k, p), x) === y).length).join(' ') },
		{ from: 'the truck', id: 'one-number', claim: 'what the truck decides in 512 situations (wait, refuel, deliver), before and after one bias moves by 3',
			expected: '48 275 189 → 384 128 0', run: () => {
				const count = (net) => { const c = [0, 0, 0]; for (const [x] of d5t.points) c[ground.net.decide(net, x)]++; return c.join(' '); };
				return `${count(d5)} → ${count(make.fault.plant(d5, 'output_bias', { row: 0 }))}`;
			} },
		{ from: 'the truck', id: 'same-numbers', claim: 'two networks built from the same 57 numbers: one right on 512 of 512, the other on 48',
			expected: 'true 512 48', run: () => {
				const b = make.fault.plant(d5, 'swapped_outputs', { rows: [1, 2] });
				const right = (n) => d5t.points.filter(([x, y]) => ground.net.decide(n, x) === y).length;
				return `${make.fault.isInvisible(b, d5)} ${right(d5)} ${right(b)}`;
			} },
	];
}

// runs every check; a check that throws is a failure with the error's name, never a stopped page
export function runAll(fw) {
	return checks(fw).map((c) => {
		const t0 = performance.now();
		let got;
		try { got = String(c.run()); } catch (e) { got = `${e.name || 'Error'}: ${e.message}`; }
		const ms = performance.now() - t0;
		return { ...c, got, ms, ok: c.match ? c.match(got) : got === c.expected };
	});
}
