/* fastwsp.com lab: the code panel's programs, one set per scene, in fastwsp's three languages, written from what is on the
 * screen. Each returns { python, javascript, rust, note, expect }: expect holds the lines each program prints, and
 * tools/lab-check.mjs runs the three against the release the site pins and compares (Rust with warnings refused).
 * No DOM and no Babylon here, so the check can import it.
 */
import { VERSION } from './version.js';

const RS_HEAD = `// Cargo.toml: fastwsp = "${VERSION}"`;
const pyList = (xs) => `[${xs.map((s) => `'${s}'`).join(', ')}]`;
const rsStatus = (xs) => `Some([${xs.map((s) => s[0].toUpperCase() + s.slice(1)).join(', ')}])`;
const rangeOf = (box) => box.map(([a, b]) => `(${a}, ${b})`).join(', ');

/* intervals: the units' states on a box, the network without its dead units, and the check that it decides every
 * situation in the box as before. status: the first layer's states; small: the shrunk network's text (for JavaScript,
 * which has no know.bound yet); p0, p1: the parameter counts; same, inside: the check. */
export function intervalsCode({ box, status, small, p0, p1, same, inside }) {
	const python = [
		'from fastwsp.ground.net import decide',
		'from fastwsp.know import bound, shrink',
		'from fastwsp.law import count',
		'from fastwsp.make.data import from_rule',
		'',
		'table = from_rule("D5")',
		'net = table.reference',
		`box = [${rangeOf(box)}]  # fuel, load, dist`,
		`print(bound.unit_status(net, box)[0])  # L1: ${status.join(', ')}`,
		'small = shrink.drop_dead(net, box)',
		`print(count.params(net), count.params(small))  # ${p0} ${p1}`,
		'inside = [x for x, _ in table.points if all(lo <= v <= hi for v, (lo, hi) in zip(x, box))]',
		`print(sum(decide(small, x) == decide(net, x) for x in inside), len(inside))  # ${same} ${inside}`,
	].join('\n');
	const javascript = [
		'import { ground, make } from "@fastwsp/fastwsp";',
		'',
		'const table = make.data.fromRule("D5", 20261204);',
		'// know.bound and know.shrink.dropDead are not in the npm package yet: this is what',
		'// Python\'s and Rust\'s drop_dead give for the box',
		'const small = ground.text.parse(`', small, '`);',
		`const box = [${box.map(([a, b]) => `[${a}, ${b}]`).join(', ')}];`,
		'const inside = table.points.filter(([x]) => x.every((v, i) => box[i][0] <= Number(v) && Number(v) <= box[i][1]));',
		'const same = inside.filter(([x]) => ground.net.decide(small, x) === ground.net.decide(table.reference, x));',
		`console.log(same.length, inside.length); // ${same} ${inside}`,
	].join('\n');
	const rust = [
		RS_HEAD,
		'use fastwsp::ground::{net, num::Rational};',
		'use fastwsp::know::{bound, shrink};',
		'use fastwsp::law::count;',
		'use fastwsp::make::data::{self, Points};',
		'',
		'fn main() -> Result<(), fastwsp::Error> {',
		'    let table = data::from_rule("D5", None)?;',
		'    let full = &table.reference;',
		'    let range = |a: i128, b: i128| (Rational::integer(a), Rational::integer(b));',
		`    let bx = [${box.map(([a, b]) => `range(${a}, ${b})`).join(', ')}]; // fuel, load, dist`,
		`    println!("{:?}", bound::unit_status(full, &bx)?[0]); // L1`,
		'    let small = shrink::drop_dead(full, &bx)?;',
		'    let p = |w: Vec<usize>| count::params(&w.iter().map(|&k| k as u64).collect::<Vec<_>>());',
		`    println!("{} {}", p(full.widths())?, p(small.widths())?); // ${p0} ${p1}`,
		'    let Points::Classes(points) = &table.points else { return Ok(()) };',
		'    let (mut same, mut inside) = (0, 0);',
		'    for (x, _) in points {',
		'        if x.iter().zip(&bx).all(|(v, (lo, hi))| lo <= v && v <= hi) {',
		'            inside += 1;',
		'            if net::decide(&small, x)? == net::decide(full, x)? {',
		'                same += 1;',
		'            }',
		'        }',
		'    }',
		`    println!("{same} {inside}"); // ${same} ${inside}`,
		'    Ok(())',
		'}',
	].join('\n');
	return {
		python, javascript, rust,
		note: 'know.bound and know.shrink.dropDead are not in the npm package yet, only in Python and Rust (know.shrink.drop_dead), so this page works the intervals out in exact fractions and the JavaScript checks the result.',
		expect: { python: [pyList(status), `${p0} ${p1}`, `${same} ${inside}`], javascript: [`${same} ${inside}`], rust: [rsStatus(status), `${p0} ${p1}`, `${same} ${inside}`] },
	};
}

/* symmetry: rescale some units of the first layer (c > 0: the library's own move), then put both layers' units in
 * another order. scales: [[unit, 'p/q'] …] on the reference's own unit numbers; o1, o2: the orders (new unit r is old
 * unit o[r]); moved: the result as text (for JavaScript); same: how many of the 512 decide as before. */
export function symmetryCode({ scales, o1, o2, moved, same, canonicalSame }) {
	const frac = (c) => { const [p, q] = String(c).split('/'); return q ? `Fraction(${p}, ${q})` : p; };
	const rsC = (c) => { const [p, q] = String(c).split('/'); return q ? `Rational::new(${p}, ${q})?` : `Rational::integer(${p})`; };
	const python = [
		...(scales.some(([, c]) => String(c).includes('/')) ? ['from fractions import Fraction', ''] : []),
		'from fastwsp.ground.net import decide',
		'from fastwsp.law import sym',
		'from fastwsp.make.data import from_rule',
		'',
		'table = from_rule("D5")',
		'net = table.reference',
		'moved = net',
		...scales.map(([u, c]) => `moved = sym.rescale(moved, "L1", ${u}, ${frac(c)})`),
		`moved = sym.permute(moved, "L1", [${o1.join(', ')}])`,
		`moved = sym.permute(moved, "L2", [${o2.join(', ')}])`,
		`print(sum(decide(moved, x) == decide(net, x) for x, _ in table.points))  # ${same}`,
		`print(sym.canonical(moved) == sym.canonical(net))  # ${canonicalSame ? 'True' : 'False'}`,
	].join('\n');
	const javascript = [
		'import { ground, make } from "@fastwsp/fastwsp";',
		'',
		'const table = make.data.fromRule("D5", 20261204);',
		'// law.sym is not in the npm package yet: this is the moved network, as text',
		'const moved = ground.text.parse(`', moved, '`);',
		'const same = table.points.filter(([x]) => ground.net.decide(moved, x) === ground.net.decide(table.reference, x));',
		`console.log(same.length); // ${same}`,
	].join('\n');
	const rust = [
		RS_HEAD,
		`use fastwsp::ground::{net${scales.length ? ', num::Rational' : ''}};`,
		'use fastwsp::law::sym;',
		'use fastwsp::make::data::{self, Points};',
		'',
		'fn main() -> Result<(), fastwsp::Error> {',
		'    let table = data::from_rule("D5", None)?;',
		'    let full = &table.reference;',
		`    let ${scales.length ? 'mut ' : ''}moved = full.clone();`,
		...scales.map(([u, c]) => `    moved = sym::rescale(&moved, "L1", ${u}, &${rsC(c)})?;`),
		`    let moved = sym::permute(&moved, "L1", &[${o1.join(', ')}])?;`,
		`    let moved = sym::permute(&moved, "L2", &[${o2.join(', ')}])?;`,
		'    let Points::Classes(points) = &table.points else { return Ok(()) };',
		'    let mut same = 0;',
		'    for (x, _) in points {',
		'        if net::decide(&moved, x)? == net::decide(full, x)? {',
		'            same += 1;',
		'        }',
		'    }',
		`    println!("{same}"); // ${same}`,
		`    println!("{}", sym::canonical(&moved)? == sym::canonical(full)?); // ${canonicalSame}`,
		'    Ok(())',
		'}',
	].join('\n');
	return {
		python, javascript, rust,
		note: 'law.sym is not in the npm package yet, only in Python and Rust, so JavaScript reads the moved network as text.',
		expect: { python: [String(same), canonicalSame ? 'True' : 'False'], javascript: [String(same)], rust: [String(same), String(canonicalSame)] },
	};
}
