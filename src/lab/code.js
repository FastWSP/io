/* fastwsp.com: the code view. What is on the screen, written as a program in each of fastwsp's three languages: the puzzle's
 * table, its planted fault, your edit and the decision at the situation shown. The three are twins (the same names,
 * snake_case in Python and Rust, camelCase in JavaScript); tools/lab-check.mjs runs each against the release the site
 * pins and checks it prints the decision the page shows (Rust with warnings refused). A small highlighter of our own
 * colours them: no editor library.
 */
import { VERSION } from './version.js';
const PY_PLACE = { hot_unit: (p) => `unit=${p.unit}`, output_bias: (p) => `row=${p.row}`, swapped_outputs: (p) => `rows=(${p.rows.join(', ')})`, mirrored_inputs: (p) => `columns=(${p.columns.join(', ')})` };
const JS_PLACE = { hot_unit: (p) => `{ unit: ${p.unit} }`, output_bias: (p) => `{ row: ${p.row} }`, swapped_outputs: (p) => `{ rows: [${p.rows.join(', ')}] }`, mirrored_inputs: (p) => `{ columns: [${p.columns.join(', ')}] }` };
const RS_FAULT = { hot_unit: (p) => `Fault::HotUnit { unit: ${p.unit} }`, output_bias: (p) => `Fault::OutputBias { row: ${p.row} }`, swapped_outputs: (p) => `Fault::SwappedOutputs { rows: (${p.rows.join(', ')}) }`, mirrored_inputs: (p) => `Fault::MirroredInputs { columns: (${p.columns.join(', ')}) }` };

// { table: 'D5', kind, place, edit: 'L3.b[0] = 1\n…', x: [3, 1, 2], decision: 1, label: 'refuel' }
export function programs({ table, kind, place, edit, x, decision, label }) {
	const lines = edit.trim() ? edit.trim().split('\n') : [];
	const said = `${decision}: ${label}`;
	const py = [
		...(lines.length ? ['from fastwsp.ground.edit import apply'] : []),
		'from fastwsp.ground.net import decide',
		'from fastwsp.make.data import from_rule',
		'from fastwsp.make.fault import plant',
		'',
		`table = from_rule("${table}")`,
		`faulty = plant(table.reference, "${kind}", ${PY_PLACE[kind](place)})`,
		...(lines.length ? ['mine = apply(faulty, """', ...lines, '""")'] : ['mine = faulty  # no edit yet']),
		`print(decide(mine, [${x.join(', ')}]))  # ${said}`,
	].join('\n');
	const js = [
		'import { ground, make } from "@fastwsp/fastwsp";',
		'',
		`const table = make.data.fromRule("${table}", 20261204);`,
		`const faulty = make.fault.plant(table.reference, "${kind}", ${JS_PLACE[kind](place)});`,
		...(lines.length ? ['const mine = ground.edit.apply(faulty, `', ...lines, '`);'] : ['const mine = faulty; // no edit yet']),
		`console.log(ground.net.decide(mine, [${x.join(', ')}])); // ${said}`,
	].join('\n');
	const rs = [
		`// Cargo.toml: fastwsp = "${VERSION}"`,
		`use fastwsp::ground::{${lines.length ? 'edit, ' : ''}net, num::Rational};`,
		'use fastwsp::make::{data, fault::{self, Fault}};',
		'',
		'fn main() -> Result<(), fastwsp::Error> {',
		`    let table = data::from_rule("${table}", None)?;`,
		`    let faulty = fault::plant(&table.reference, ${RS_FAULT[kind](place)})?;`,
		...(lines.length ? ['    let mine = edit::apply(&faulty, r#"', ...lines, '"#)?;'] : ['    let mine = faulty; // no edit yet']),
		`    let x = [${x.join(', ')}].map(Rational::integer);`,
		`    println!("{}", net::decide(&mine, &x)?); // ${said}`,
		'    Ok(())',
		'}',
	].join('\n');
	return { python: py, javascript: js, rust: rs };
}

// ---------------------------------------------------------------- a small highlighter: comments, strings, keywords, numbers
const KEYWORDS = {
	python: /\b(?:from|import|print|as|def|return)\b/,
	javascript: /\b(?:import|from|const|let|console)\b/,
	rust: /\b(?:use|fn|let|mut|Ok|Result|self|println)\b/,
	// the library's own texts: a network, an edit, a task's view
	text: /\b(?:arch|relu|linear|tanh|if|elif|else|and)\b/,
};
export function highlight(code, lang) {
	const out = document.createDocumentFragment();
	const comment = lang === 'python' || lang === 'text' ? /#.*$/m : /\/\/.*$/m;
	const string = lang === 'python' ? /"""[\s\S]*?"""|"[^"\n]*"/ : lang === 'rust' ? /r#"[\s\S]*?"#|"[^"\n]*"/ : /`[\s\S]*?`|"[^"\n]*"/;
	const parts = new RegExp(`(${comment.source})|(${string.source})|(${KEYWORDS[lang].source})|(\\b\\d+\\b)`, 'gm');
	let at = 0, m;
	while ((m = parts.exec(code))) {
		if (m.index > at) out.append(code.slice(at, m.index));
		const span = document.createElement('span');
		span.className = m[1] ? 'tk-c' : m[2] ? 'tk-s' : m[3] ? 'tk-k' : 'tk-n';
		span.textContent = m[0];
		out.append(span);
		at = m.index + m[0].length;
	}
	out.append(code.slice(at));
	return out;
}
