// Write the rules (/play/rules/), the playground's seventh play: each thing a visitor can do there done, and what the
// page then shows held against the same run made here from the same sources, in a real browser (the installed
// Chrome), against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as fw from '@fastwsp/fastwsp';
import { read, SHOWN } from '../../src/play/words.js';
import * as rules from '../../src/play/rules.js';
import { listHtml, listCap, didSays, ruleSays, sumSays, pointHtml, netHtml, netSays, netCap, textHtml, sentenceSays, rowsHtml, testSays, answerHtml, wordOf, partName, chance, NONE } from '../../src/play/rules-view.js';
import { markOf } from '../../src/play/learn-view.js';
import { MOST, FOLDER } from '../../src/play/store.js';
import { PIECES } from '../../src/notebook/tiling.js';

const file = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const RULES = { splitter: file('public/text/lex-splitter.txt'), porter: file('public/text/lex-porter-1980.txt'), stop: file('public/text/stop-english.txt') };
const VERSION = JSON.parse(file('node_modules/@fastwsp/fastwsp/package.json')).version;
const BUILT_IN = PIECES.join('\n\n');
const HELD_MOST = 16;                               // MiB of the module's memory for the longest text; 8 measured
const NET_LEAST = 260;                              // the least width the network is drawn at
const STEPS = ['LEX-SPLIT', 'LEX-PORTER', 'SEED-STREAMS', 'STAT-INFORMATION-GAIN', 'BUILD-DECISION-LIST', 'COUNT-PARAMS', 'COUNT-COMPILED', 'TABLE-EXHAUSTIVE', 'TABLE-AGREEMENT', 'READ-STRUCTURE', 'READ-POSITION', 'SYM-PERMUTE', 'SYM-RESCALE', 'TABLE-SAME-FUNCTION', 'COUNT-EDIT', 'SYM-CANONICAL', 'DATA-NAIVE-BAYES', 'STAT-MCNEMAR'];
const HOLDS = { parts: true, suggested: true, answers: true, network: true, read: true, shuffle: true, held: true, score: true };
const VIEWS = ['rules', 'network', 'text', 'score'];
const PRESS = 'Press a rule to read what it does. Press a word in the list of words to make a rule of it.';
const NO_RULE = 'The list has no rule, so there is nothing to compile. Press a word in the list of words to make a rule of it.';
const BUILT = 'Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.';
const num = (n) => n.toLocaleString('en-GB');
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// markup as a reader sees it: its words
const words = (html) => flat(decode(html.replace(/<[^>]+>/g, '')));

// each call into fastwsp counted under its step, as the page's foot counts them (the rules' own reading is no step)
const counter = () => { const n = {}; return [n, (code, fn) => { if (code !== 'read') n[code] = (n[code] || 0) + 1; return fn(); }]; };
// The play as the page's Worker runs it, run here, and counted again as the page's second Worker counts it. `spent`
// is the calls each step has taken as the page's steps show them, `took` the calls of the run last made.
function played(text, opts = {}) {
	const o = { ...rules.DEFAULTS, ...opts }, [n, step] = counter();
	const W = read(fw, RULES, text, step, rules.asks(o));
	const r = rules.run(fw, W, rules.settle(W, o), step);
	return { W, r, c: rules.check(W, r), g: r.k ? rules.kept(W, r) : null, text, spent: n, took: n, whole: true };
}
// A part of it run again, as the page's Worker runs it on what the page keeps of the run before: another list, the
// next rule suggested, or the units shuffled. The steps it does not take keep what they showed.
function again(was, { list, chose = null, suggest = false, shuffle = was.r.shuffle }) {
	const [n, step] = counter();
	const r = { ...was.r, ...rules.again(fw, was.g, { parts: was.r.asked, shuffle, list: { rules: list, def: chose }, ...(suggest ? { suggest: true } : {}) }, step) };
	return { ...was, r, c: rules.check(was.W, r), spent: { ...was.spent, ...n }, took: n, whole: false };
}
const term = (g, word) => { const t = g.W.shown.indexOf(word); if (t < 0) throw new Error(`${word} is no term of the text`); return t; };
// the column a word has among the terms a rule may be made of
const col = (g, word) => { const c = Array.from(g.r.cols).indexOf(term(g, word)); if (c < 0) throw new Error(`${word} is no column of the network`); return c; };
// a list as a link writes it: a word and a part a rule
const listOf = ({ W, r }) => r.list.rules.map(([c, to]) => `${wordOf(W, r, c)}-${to + 1}`).join(' ');
// the rules of the list in force, to change
const now = (g) => g.r.list.rules.map(([c, to]) => [c, to]);
// What a rule made of each column would do, counted here sentence by sentence: of the sentences no rule of the list
// answers, how many hold the column, the part most of those are of (the lowest of those as common), and how many are of it.
function worthOf({ r, g }) {
	const R = r.list.rules.length, hold = Array.from({ length: r.terms }, () => new Array(r.k).fill(0));
	g.X.forEach((x, s) => { if (r.fired[s] === R) for (const c of x.c) hold[c][g.part[s]]++; });
	return hold.map((row) => { const n = row.reduce((a, b) => a + b, 0), to = row.indexOf(Math.max(...row)); return { n, to, right: row[to] }; });
}
// the point the words held make among the ways the list's words can stand: the first word the highest bit
const pointOf = ({ r }, held) => { const R = r.list.rules.length; return r.list.rules.reduce((p, [c], i) => (held.has(c) ? p | (1 << (R - 1 - i)) : p), 0); };
// how many of the text's sentences hold just those of the list's words
const standsAt = (g, p) => g.g.X.filter((x) => pointOf(g, new Set(x.c)) === p).length;

// a run is over once the frame is no longer busy, its foot says so, and the second count has answered
async function settled(page, timeout = 15000) {
	await expect(page.locator('#pg')).not.toHaveAttribute('aria-busy', 'true', { timeout });
	await expect(page.locator('#pg-status')).toHaveText(/^Done in /, { timeout });
	await expect(page.locator('#pg-answer .pg-again.ok, #pg-answer .pg-again.no')).toHaveCount(1, { timeout });
}
async function open(page, query = '') {
	const errors = [], hosts = new Set();
	page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	page.on('request', (r) => hosts.add(new URL(r.url()).host));
	await page.goto('/play/rules/' + query);
	await settled(page);
	return { errors, hosts, host: new URL(page.url()).host };
}
const address = (page) => Object.fromEntries(new URL(page.url()).searchParams);
// a check of what stays out of the address waits until the address would have been written
const rested = (page) => page.waitForTimeout(300);
const view = (page, v) => page.click(`.pg-seg [data-view="${v}"]`);
const frames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
// markup as the browser writes it back, so that what the page drew can be held against what the view writes here
const canon = (page, html) => page.evaluate((html) => { const d = document.createElement('div'); d.innerHTML = html; return d.innerHTML; }, html);
// the list's rows as drawn, and the rows of a list written here as the browser has them: each row's number, its
// marks, and all that is in it
const rowsOn = (page, html) => page.evaluate((html) => {
	const rows = (e) => [...e.children].map((li) => [li.dataset.i ?? null, [...li.classList].sort().join(' '), li.innerHTML]);
	const d = document.createElement('ol');
	d.innerHTML = html;
	return [rows(document.getElementById('pg-rules')), rows(d)];
}, html);
// each row as a reader has it: whether it is stood at, its word, the part chosen, what it does, and which of its buttons wait
const listOn = (page) => page.locator('#pg-rules > li').evaluateAll((lis) => lis.map((li) => [li.dataset.i ?? null, li.classList.contains('on'), (li.querySelector('.rl-if') ?? li).textContent, li.querySelector('select')?.value ?? null, li.querySelector('.rl-did')?.textContent ?? null, [...li.querySelectorAll('.rl-b')].map((b) => b.disabled)]));
function listAs({ W, r }, at) {
	if (!r.k) return [[null, false, NONE, null, null, []]];
	const R = r.list.rules.length;
	return [...r.list.rules.map(([c, to], i) => [String(i), i === at, `holds ${wordOf(W, r, c)}`, String(to), didSays(...r.tally.rules[i]), [i === 0, i === R - 1, false]]), ['-1', at === -1, R ? 'any other sentence' : 'every sentence', String(r.list.def), didSays(...r.tally.rest), []]];
}
// each sentence drawn: its marks, the rule that answers it, and the part the list wrongly gives it
const marksOn = (page) => page.locator('#pg-passages .ws').evaluateAll((es) => es.map((e) => [+e.dataset.s, [...e.classList].sort().join(' '), e.dataset.rule ?? null, e.dataset.says ?? null]));
function marksOf({ W, r }, pick, cursor) {
	const R = r.list.rules.length;
	return Array.from({ length: textHtml(W, r, -1)[2] }, (_, s) => {
		if (!r.k) return [s, 'ws', null, null];
		const at = r.fired[s], k = markOf(rules.partAt(r, s), at < R ? r.list.rules[at][1] : r.list.def);
		return [s, ['ws', ...k.cls.split(' ').filter(Boolean), ...(r.net && s === pick ? ['on'] : []), ...(s === cursor ? ['at'] : [])].sort().join(' '), at < R ? String(at + 1) : null, k.says || null];
	});
}
// each listed word: whether a rule is made of it, the rule's number or the part a rule of it would send to, and why
const wordsOn = (page) => page.locator('#pg-list .pg-word').evaluateAll((bs) => bs.map((b) => [+b.dataset.t, b.getAttribute('aria-pressed'), b.querySelector('.pg-place')?.textContent ?? null, b.getAttribute('title')]));
function wordsOf(want) {
	const { W, r } = want, order = [...W.terms.keys()].sort((a, b) => W.count[b] - W.count[a] || a - b).slice(0, SHOWN.terms);
	if (!r.k) return order.map((t) => [t, 'false', null, null]);
	const cols = new Map(Array.from(r.cols, (t, i) => [t, i])), worth = worthOf(want);
	return order.map((t) => {
		const c = cols.get(t), i = c === undefined ? -1 : r.list.rules.findIndex((x) => x[0] === c), w = c === undefined ? null : worth[c];
		if (i >= 0) return [t, 'true', `rule ${i + 1}`, null];
		return w && w.n ? [t, 'false', partName(w.to), `${num(w.right)} of the ${num(w.n)} sentences it would answer are of ${partName(w.to)}`] : [t, 'false', null, null];
	});
}
// what is read out under the view: of the rule stood at, of the words standing in the network, of the sentence stood at
function readOf(want, shown, { at, pick, cursor, held }) {
	const { W, r } = want;
	if (!r.k) return NONE;
	if (shown === 'rules') return at >= -1 ? ruleSays(W, r, at).join('') : PRESS;
	if (shown === 'network') {
		if (!r.net) return netSays(W, r, 0, 0).join('');
		const p = pointOf(want, held);
		return netSays(W, r, p, standsAt(want, p)).join('') + (pick >= 0 ? ` These are the words of sentence ${num(pick + 1)}; press a word to switch it.` : '');
	}
	if (shown === 'text') {
		const s = cursor >= 0 ? cursor : pick;
		if (s < 0) return 'Press a sentence to read which rule answers it; press it again to put its words in the network.';
		return sentenceSays(W, r, s).join('') + (r.net ? (s === pick ? ' Its words stand in the network.' : ' Press it again, or Enter, to put its words in the network.') : '');
	}
	return `The list on the page: ${sumSays(r)}. Lists suggested without a hand: ${num(r.tests.rules.right)} right on sentences they never read; counting: ${num(r.tests.counted.right)}.`;
}
// The network as the page has it: the words to switch, the drawing at the width it has, what is under it, and the
// line read out. In the drawing, the outputs are the ones fastwsp tabulated for the point, and the part that leads
// is the list's answer there. `held` is the columns standing in the network.
async function netSame(page, want, what, held, shown) {
	const { W, r } = want;
	const net = await page.evaluate(() => {
		const box = document.getElementById('pg-netbox'), svg = box.querySelector('svg'), none = document.getElementById('pg-net-none');
		return {
			none: [none.hidden, none.textContent], cap: document.getElementById('pg-net-cap').textContent, point: document.getElementById('pg-point').innerHTML, drawn: box.innerHTML,
			width: svg ? +svg.getAttribute('width') : 0, room: Math.floor(box.clientWidth), label: svg?.getAttribute('aria-label') ?? null,
			outs: svg ? [...svg.querySelectorAll('.rn-p .rn-v')].map((t) => t.textContent) : [], top: svg ? [...svg.querySelectorAll('.rn-o')].map((c) => c.classList.contains('top')) : [],
			words: svg ? [...svg.querySelectorAll('.rn-in')].map((g) => g.classList.contains('on')) : [], units: svg ? svg.querySelectorAll('circle.rn-n').length : 0,
			lines: svg ? ['.rn-e', '.rn-e.neg', '.rn-e.on'].map((s) => svg.querySelectorAll(s).length) : [],
			lit: svg ? [...svg.querySelectorAll('circle.rn-n:not(.rn-o)')].map((c) => c.classList.contains('on')) : [],
		};
	});
	if (!r.net) {
		expect([net.none, net.cap, net.point, net.drawn], `${what}: no network, and said so`).toEqual([[false, r.k ? NO_RULE : NONE], '', '', '']);
		return;
	}
	const R = r.list.rules.length, p = pointOf(want, held), x = rules.pointAt(p, R);
	expect([net.none[0], net.cap], `${what}: under the network`).toEqual([true, netCap(r)]);
	expect(net.point, `${what}: the words to switch`).toBe(await canon(page, pointHtml(W, r, p)));
	if (shown === 'network') expect(net.width, `${what}: the network is drawn at the width it has`).toBe(Math.max(NET_LEAST, net.room));
	expect(net.drawn, `${what}: the network as drawn`).toBe(await canon(page, netHtml(W, r, p, net.width)));
	// what the drawing holds, counted here: a unit a word, two that step a word, one a rule, one a part; the outputs
	// fastwsp tabulated at the point; and the part that leads the one the list answers with
	expect([net.units, net.words, net.outs, net.top], `${what}: the network's units, its words switched, its outputs and the part that leads`).toEqual([4 * R + r.k, x.map((v) => v === 1), Array.from(r.table.subarray(p * r.k, p * r.k + r.k), String), Array.from({ length: r.k }, (_, c) => c === rules.answerAt(r.list, x))]);
	// a line a weight that is not nought, dashed where it is under nought, lit where the unit it comes from holds
	// more than nought; and a unit lit where it holds more than nought, as the weights drawn make it at the point
	const layers = r.shuffled ? r.shuffled.layers : r.net.layers, holds = rules.valuesAt(rules.readLayers(layers), x), weights = layers.flatMap(([rows], l) => rows.flatMap((row) => row.map((w, i) => [w, holds[l][i]]))).filter(([w]) => w !== '0');
	expect([net.lines, net.lit], `${what}: the network's lines, those under nought and those lit, and the units lit`).toEqual([[weights.length, weights.filter(([w]) => w.startsWith('-')).length, weights.filter(([, v]) => v !== '0').length], holds.slice(0, 3).flat().map((v) => v !== '0')]);
}
// The page's run is the run made here: the dials, the buttons, the run in a line, the answer word for word, the list
// row by row, the network, every sentence of the text with the rule that answers it, the test's table and the lists
// it was made with, each listed word's ring, the line read out, the calls each step took, and the second count
// holding. `at` is the row of the list stood at (-1 the last, -2 none), `pick` the sentence whose words stand in the
// network (-1: switched by hand, `held` the columns standing), `cursor` the sentence stood at in the text, and
// `chose` the part the reader chose for the sentences no rule answers.
async function same(page, want, what, { at = -2, pick = 0, cursor = -1, held = null, chose = null } = {}) {
	const { W, r, c, g } = want, R = r.list.rules.length;
	held = new Set(held ?? (g && pick >= 0 ? g.X[pick].c : []));
	expect(c, `${what}: the run made here holds against its own second count`).toEqual(HOLDS);
	await expect(page.locator('#pg-parts')).toHaveValue(String(r.asked));
	await expect(page.locator('#pg-shuffle')).toHaveValue(String(r.shuffle));
	await expect(page.locator('#pg-sum'), `${what}: the run in a line`).toHaveText(sumSays(r));
	const shown = await page.locator('#pg').getAttribute('data-view');
	await expect(page.locator('#pg-read'), `${what}: the line read out`).toHaveText(readOf(want, shown, { at, pick, cursor, held }));
	const answer = answerHtml(W, r, { ok: true, ...c });
	expect(flat(await page.locator('#pg-answer').textContent()), `${what}: the answer`).toBe(words(answer));
	// what stands out in the answer is what the page made stand out: no word of a text is taken as markup
	expect(await page.locator('#pg-answer b').count(), `${what}: what stands out in the answer`).toBe((answer.match(/<b>/g) || []).length);
	// counted again in whole numbers and exact fractions, by a Worker that holds nothing of fastwsp's: all eight hold
	await expect(page.locator('#pg-answer .pg-again.ok .pg-yes'), `${what}: the second count`).toHaveCount(8);
	await expect(page.locator('#pg-answer .pg-not')).toHaveCount(0);
	// what it cost: the calls of the run last made at the foot, and beside each step the calls it has taken
	await expect(page.locator('#pg-status'), `${what}: the run's calls`).toHaveText(new RegExp(`^Done in [\\d.,]+ ms: [\\d.,]+ ms inside fastwsp over ${Object.values(want.took).reduce((a, b) => a + b, 0)} calls?${want.whole ? '' : ', the rest standing from the run before'}\\.$`));
	expect(await calls(page), `${what}: the calls each step took`).toEqual(STEPS.map((code) => String(want.spent[code] || 0)));
	// what can be done to the list: a rule suggested while the list has room and the library a rule, the list
	// suggested where the list is another, the list cleared and its units shuffled where it has a rule
	const suggested = !!r.suggested && chose === null && R === r.suggested.rules.length && r.list.rules.every(([col, to], i) => col === r.suggested.rules[i][0] && to === r.suggested.rules[i][1]);
	expect(await page.evaluate(() => ['pg-suggest', 'pg-anew', 'pg-clear', 'pg-shuffle'].map((id) => document.getElementById(id).disabled)), `${what}: what can be done to the list`).toEqual([!r.k || R >= rules.RULES_MOST || r.none, !r.k || suggested, !r.k || !R, !r.k || !R]);
	// the list: a rule a row and the row of the sentences no rule answers
	expect(await listOn(page), `${what}: the list, row by row`).toEqual(listAs(want, at));
	const [rows, written] = await rowsOn(page, listHtml(W, r, at));
	expect(rows, `${what}: the list as drawn`).toEqual(written);
	await expect(page.locator('#pg-rules-cap')).toHaveText(listCap(r));
	await netSame(page, want, what, held, shown);
	// the text: before each sentence the rule that answers it, and marked where the list gives it to the wrong part
	expect(await marksOn(page), `${what}: the text's sentences`).toEqual(marksOf(want, pick, cursor));
	const drawn = textHtml(W, r, -1);
	await expect(page.locator('#pg-drawn')).toHaveText(drawn[1]);
	expect(flat(await page.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' '))), `${what}: the text, word for word`).toBe(flat(W.sentences.slice(0, drawn[2]).join(' ')));
	expect(await page.locator('#pg-passages .wp-h').allTextContents(), `${what}: the parts' heads`).toEqual(Array.from({ length: r.k }, (_, i) => i).filter((i) => r.starts[i] < drawn[2]).map((i) => `Part ${i + 1} sentences ${num(r.starts[i] + 1)} to ${num(i + 1 < r.k ? r.starts[i + 1] : r.n)}`));
	// the test: lists suggested against counting, on sentences neither read, and the list suggested without each hand
	const T = r.tests;
	expect(await page.locator('#pg-rows > tr').evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((td) => td.textContent))), `${what}: the test's table`).toEqual(T
		? [['Written: rules suggested', num(T.rules.right), num(T.rules.wrong), `${num(T.wins)} : ${num(T.losses)}`, chance(T)], ['Counted: naive Bayes', num(T.counted.right), num(T.counted.wrong), '–', '–']]
		: [['The text is too short to divide into parts: each part needs two sentences.']]);
	expect(flat(await page.locator('#pg-rows').textContent())).toBe(words(rowsHtml(r)));
	await expect(page.locator('#pg-test-cap')).toHaveText(testSays(r));
	expect((await page.locator('#pg-hands > li').allTextContents()).map(flat), `${what}: the list suggested without each hand`).toEqual(T ? T.lists.flatMap((l, h) => (l ? [`Without hand ${h + 1} ${l.rules.map(([col, to]) => `${wordOf(W, r, col)} → ${to + 1}`).join(', ')}${l.rules.length ? '; ' : ''}any other → ${l.def + 1}`] : [])) : []);
	// each listed word: held down with its rule's number where a rule is made of it, else the part a rule of it would send to
	expect(await wordsOn(page), `${what}: the list's words`).toEqual(wordsOf(want));
}
// the texts kept in the browser's private file system, each with what it holds
const kept = (page) => page.evaluate(async (folder) => {
	const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(folder, { create: true }), out = {};
	for await (const [name, h] of dir.entries()) out[name] = await (await h.getFile()).text();
	return out;
}, FOLDER);
async function load(page, name, text, mimeType = 'text/plain') {
	await page.setInputFiles('#pg-file', { name, mimeType, buffer: Buffer.from(text, 'utf8') });
	await expect(page.locator('#pg-text')).toHaveValue(name, { timeout: 30000 });
}
const stepTimes = (page) => page.locator('.pg-steps > li').evaluateAll((lis) => lis.map((li) => [li.dataset.code, li.classList.contains('ran'), li.querySelector('.pg-ms').textContent]));
const calls = async (page) => (await stepTimes(page)).map((s) => (s[2].match(/^(\d+) calls/) || [, s[2] ? '1' : '0'])[1]);
// where the focus is: in the list, the row and the control; elsewhere the element's own name
const focusOn = (page) => page.evaluate(() => { const e = document.activeElement, li = e?.closest?.('#pg-rules li'); return li ? [li.dataset.i, e.tagName === 'SELECT' ? 'select' : e.dataset.do] : [e?.id || e?.tagName || null]; });
// a part chosen as a reader chooses it: the list's own control, with the focus on it
async function choose(page, row, part) {
	const select = page.locator(`#pg-rules li[data-i="${row}"] select`);
	await select.focus();
	await select.selectOption(String(part));
}
const pressWord = (page, want, word) => page.click(`#pg-list .pg-word[data-t="${term(want, word)}"]`);
const memory = async (page) => { const meta = await page.locator('#pg-meta').textContent(), [, held, unit] = meta.match(/memory ([\d.]+) (KiB|MiB)/); return unit === 'KiB' ? +held / 1024 : +held; };

// a text of this test's own, a paragraph a trade: a mill on a river, a forge, a loom and a kiln
const TRADES = [
	'The river turns the mill wheel, and the mill wheel turns the stone. The stone grinds the grain the farmers bring to the mill. When the river runs low in a dry summer the wheel slows, and the miller waits for rain. Rain on the hills fills the river, and the mill grinds again.',
	'The smith lights the forge before dawn and feeds the fire with charcoal. The bellows breathe, and the fire turns from red to white. Iron goes into the fire grey and comes out glowing. The smith lays the iron on the anvil, and the hammer rings on the iron.',
	'The weaver sets the warp on the loom thread by thread. The shuttle carries the weft across the warp, and the reed beats each thread home. Cloth grows on the loom a finger at a time. The weaver cuts the cloth from the loom when the warp runs out.',
	'The potter digs clay from the bank and treads it soft. The clay is thrown on the wheel and drawn up into a pot. The pots dry on a shelf before they go into the kiln. The kiln burns for two days, and the pots come out hard.',
].join('\n\n');

test('Write the rules opens on its first run from the site alone: the list the library suggests, the network it compiles to, the run made here, counted again, its Workers closed, and the page whole before any script', async ({ page, browser }) => {
	const { errors, hosts, host } = await open(page);
	const want = played(BUILT_IN);
	const { W, r } = want;
	await same(page, want, 'the first run');
	expect([r.n, r.terms, r.all, r.k, r.by, Array.from(r.starts), listOf(want), r.list.def, r.tally.rules, r.tally.rest, r.tally.right, [r.net.params, r.net.law, r.agrees, r.read.structure.same, r.read.position.same], [r.tests.rules.right, r.tests.counted.right, r.tests.wins, r.tests.losses, r.tests.exact]], 'the first run, as the page\'s account of it has it')
		.toEqual([34, 173, 173, 4, 'paragraphs', [0, 9, 18, 26], 'stones-4 loaf-1 dough-1 tides-2 wall-4 moon-2', 2, [[7, 7], [6, 6], [3, 3], [5, 5], [1, 1], [2, 2]], [10, 8], 32, [190, 190, '1', true, true], [26, 33, 0, 7, '1/64']]);
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'rules');
	await expect(page.locator('#pg-read')).toHaveText(PRESS);
	await expect(page.locator('#pg-sum')).toHaveText('32 of 34 sentences right');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('The list of 6 rules gives 32 of the 34 sentences their part.');
	await expect(page.locator('#pg-answer')).toContainText('The text is divided into 4 parts, cut at its paragraph breaks nearest the even places. fastwsp compiled the list into a network of 190 weights, the number the size law gives. Run at all 64 ways its 6 words can stand in a sentence, it decides as the list at every one. Read back from the weights alone, it is the same list, rule for rule.');
	await expect(page.locator('#pg-answer')).toContainText('The test, on sentences the lists never read: lists the library suggests have 26 of 34 right, and counting 33. Against counting the lists win 0 and lose 7, a split that chance alone makes with probability 1/64 (0.02): the two differ.');
	expect((await page.locator('#pg-rules > li').allTextContents()).map(flat), 'the list as a reader has it').toEqual([
		'1holds stonesgoes to part 1part 2part 3part 47 sentences, all right↑↓×', '2holds loafgoes to part 1part 2part 3part 46 sentences, all right↑↓×', '3holds doughgoes to part 1part 2part 3part 43 sentences, all right↑↓×',
		'4holds tidesgoes to part 1part 2part 3part 45 sentences, all right↑↓×', '5holds wallgoes to part 1part 2part 3part 41 sentence, right↑↓×', '6holds moongoes to part 1part 2part 3part 42 sentences, all right↑↓×', 'any other sentencegoes to part 1part 2part 3part 410 sentences, 8 right',
	]);
	// every Worker the run started is closed: the one that held fastwsp, the one that counted again, the store's
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// what it cost, said at the foot: every call into fastwsp counted, the module's memory, where the text was
	await expect(page.locator('#pg-status')).toHaveText(/^Done in [\d.,]+ ms: [\d.,]+ ms inside fastwsp over 52 calls\.$/);
	const meta = await page.locator('#pg-meta').textContent();
	expect(meta).toMatch(new RegExp(`^fastwsp ${VERSION.replace(/\./g, '\\.')}, ready in [\\d.,]+ ms · its module's memory [\\d.]+ (KiB|MiB) · the text [\\d.]+ KiB, built in · the Worker closed$`));
	expect(await memory(page), 'the module\'s memory for the text built in, in MiB').toBeLessThan(3);
	// each step the run took says how long it took: a hand a sentence drawn at once, a rule suggested at a time for
	// the whole text and for the text without each hand, one list compiled, counted, tabulated and read by both
	// readers, a count a hand, and one test. The steps of a shuffle wait: nothing is shuffled yet.
	const steps = await stepTimes(page), idle = ['SYM-PERMUTE', 'SYM-RESCALE', 'TABLE-SAME-FUNCTION', 'COUNT-EDIT', 'SYM-CANONICAL'];
	expect(steps.map((s) => s[0])).toEqual(STEPS);
	for (const [code, ran, took] of steps) expect([code, ran, idle.includes(code) ? took === '' : /^(\d+ calls, )?[\d.,]+ ms$/.test(took)], `${code} ${idle.includes(code) ? 'waits' : 'ran and is timed'}: ${took}`).toEqual([code, !idle.includes(code), true]);
	expect(await calls(page), 'the calls each step took').toEqual(['1', '1', '1', String(rules.SUGGESTED * (1 + rules.FOLDS)), '1', '1', '1', '1', '1', '1', '1', '0', '0', '0', '0', '0', String(rules.FOLDS), '1']);
	await expect.poll(() => address(page)).toEqual({});
	expect([...hosts], 'everything came from the site itself').toEqual([host]);

	// the plays lead to each other
	await expect(page.locator('.pg-play > *')).toHaveText(['The play', 'What lights up', 'Find and score', 'Ask to guess', 'Where it turns', 'Weigh the words', 'Learn by mistakes', 'Write the rules', 'Squeeze the words', 'Where it stops']);
	await expect(page.locator('.pg-play strong')).toHaveText('Write the rules');
	await page.click('.pg-play a[href="/play/learn/"]');
	await expect(page).toHaveURL(/\/play\/learn\/$/);
	await expect(page.locator('.pg-play strong')).toHaveText('Learn by mistakes');
	await page.click('.pg-play a[href="/play/rules/"]');
	await expect(page).toHaveURL(/\/play\/rules\/$/);
	await settled(page);
	await same(page, want, 'come back to from the sixth play');
	for (const from of ['/play/', '/play/find/', '/play/guess/', '/play/turns/', '/play/weigh/']) {
		await page.goto(from);
		await page.click('.pg-play a[href="/play/rules/"]');
		await expect(page.locator('.pg-play strong')).toHaveText('Write the rules');
		await settled(page);
	}
	expect(errors).toEqual([]);

	// with no script at all, the page already holds this run: its list, its network, its text, its test and its
	// answer, counted when the site was built, and every control of the list waiting
	const bare = await browser.newContext({ javaScriptEnabled: false }), still = await bare.newPage();
	await still.goto('/play/rules/');
	expect(flat(await still.locator('#pg-answer').textContent()), 'without scripts: the answer').toBe(`${words(answerHtml(W, r, { ok: true, ...want.c }))} ${BUILT}`);
	const [rows, written] = await rowsOn(still, listHtml(W, r, -2, false));
	expect(rows, 'without scripts: the list').toEqual(written);
	expect((await listOn(still)).map((row) => row.slice(0, 5)), 'without scripts: the list, row by row').toEqual(listAs(want, -2).map((row) => row.slice(0, 5)));
	expect(await still.locator('#pg-rules :is(select, button)').evaluateAll((es) => [es.length, es.every((e) => e.disabled)]), 'without scripts: a part to choose a row and three buttons a rule, all waiting').toEqual([7 + 3 * 6, true]);
	expect([await still.locator('#pg-view-rules').isVisible(), await still.locator('#pg-rules-cap').textContent(), await still.locator('#pg-sum').textContent()], 'without scripts: the list shown, and what it is').toEqual([true, listCap(r), sumSays(r)]);
	const p0 = pointOf(want, new Set(want.g.X[0].c));
	expect(await still.locator('#pg-netbox').evaluate((e) => e.innerHTML), 'without scripts: the network, the first sentence\'s words standing in it').toBe(await canon(still, netHtml(W, r, p0)));
	expect(await still.locator('#pg-point').evaluate((e) => e.innerHTML), 'without scripts: the words to switch, waiting').toBe(await canon(still, pointHtml(W, r, p0, false)));
	expect([await still.locator('#pg-net-cap').textContent(), await still.locator('#pg-net-none').evaluate((e) => e.hidden)], 'without scripts: under the network').toEqual([netCap(r), true]);
	expect(await marksOn(still), 'without scripts: the text, each sentence with the rule that answers it').toEqual(marksOf(want, 0, -1));
	expect(flat(await still.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' '))), 'without scripts: the text, word for word').toBe(flat(W.sentences.join(' ')));
	expect([flat(await still.locator('#pg-rows').textContent()), await still.locator('#pg-test-cap').textContent(), await still.locator('#pg-hands > li').count()], 'without scripts: the test').toEqual([words(rowsHtml(r)), testSays(r), rules.FOLDS]);
	// the dials are there before any script, and what needs one waits for it
	expect([await still.locator('#pg-parts').inputValue(), await still.locator('#pg-shuffle').inputValue(), await still.locator('#pg-suggest').isDisabled(), await still.locator('#pg-anew').isDisabled(), await still.locator('#pg-clear').isDisabled()], 'without scripts: the dials and the buttons').toEqual(['4', '0', true, true, true]);
	await expect(still.locator('#pg-status')).toHaveText('Not run yet.');
	await bare.close();
});

test('the list written rule by rule: a row stood at, a word pressed into a rule and out of one, a rule\'s part, its place by a press and by a key with the focus kept, the part of the rest, the list cleared, suggested rule by rule to the end, full at ten, and linked to', async ({ page }) => {
	const { errors } = await open(page);
	let want = played(BUILT_IN);
	const first = now(want);
	// a row stood at is read out: what the rule does, and what its unit sends in the network
	await page.click('#pg-rules li[data-i="1"] .rl-if');
	await same(page, want, 'a rule stood at', { at: 1 });
	await expect(page.locator('#pg-read')).toHaveText('Rule 2. A sentence that holds loaf goes to part 1. It answers 6 sentences that no rule above it answers, all rightly. In the network its unit sends 32 to part 1, and all that comes after it in the list sends 31 at the most.');
	await page.click('#pg-rules .rl-rest .rl-if');
	await same(page, want, 'the last row stood at', { at: -1 });
	await expect(page.locator('#pg-read')).toHaveText('Any other sentence. 10 sentences hold none of the list\'s words and go to part 3, 8 of them rightly. In the network that part\'s output starts at 1, before any rule speaks.');
	const ran = await page.locator('#pg-status').textContent();
	expect(ran, 'a row stood at runs nothing').toMatch(/over 52 calls\.$/);

	// a word pressed becomes the list's last rule, for the part its ring names; the list is compiled again and no text is read
	const sea = col(want, 'sea');
	expect(worthOf(want)[sea], 'what a rule on sea would do after the six').toEqual({ n: 1, to: 1, right: 1 });
	await pressWord(page, want, 'sea');
	await settled(page);
	want = again(want, { list: [...first, [sea, 1]] });
	await same(page, want, 'a word pressed into a rule', { at: 6 });
	await expect(page.locator('#pg-status')).toHaveText(/^Done in [\d.,]+ ms: [\d.,]+ ms inside fastwsp over 7 calls, the rest standing from the run before\.$/);
	await expect(page.locator('#pg-sum')).toHaveText('33 of 34 sentences right');
	await expect(page.locator('#pg-read')).toHaveText('Rule 7. A sentence that holds sea goes to part 2. It answers 1 sentence that no rule above it answers, rightly. In the network its unit sends 2 to part 2, and all that comes after it in the list sends 1 at the most.');
	await expect(page.locator('#pg-answer')).toContainText('fastwsp compiled the list into a network of 249 weights, the number the size law gives. Run at all 128 ways its 7 words can stand in a sentence, it decides as the list at every one.');
	await expect.poll(() => address(page), 'a list on the text built in can be linked to').toEqual({ rules: 'stones-4 loaf-1 dough-1 tides-2 wall-4 moon-2 sea-2' });

	// the rule's part chosen: the row is the one stood at, and the focus is back on the control used
	await choose(page, 6, 0);
	await settled(page);
	want = again(want, { list: [...first, [sea, 0]] });
	await same(page, want, 'a rule\'s part chosen', { at: 6 });
	expect(await focusOn(page), 'the focus after a part is chosen').toEqual(['6', 'select']);
	await expect(page.locator('#pg-sum')).toHaveText('32 of 34 sentences right');
	// moved up by a press, then by the key, the focus going up with it; at the top its way up is shut, and the focus
	// is on its way down
	let list = now(want);
	const up = (i) => { list = list.slice(); [list[i - 1], list[i]] = [list[i], list[i - 1]]; return list; };
	await page.click('#pg-rules li[data-i="6"] [data-do="up"]');
	await settled(page);
	want = again(want, { list: up(6) });
	await same(page, want, 'a rule moved up by a press', { at: 5 });
	expect(await focusOn(page), 'the focus after a rule is moved up').toEqual(['5', 'up']);
	for (let i = 5; i > 0; i--) {
		await page.keyboard.press('Enter');
		await settled(page);
		want = again(want, { list: up(i) });
		await same(page, want, `the rule moved up to row ${i} by the key`, { at: i - 1 });
		expect(await focusOn(page), `the focus after the rule is moved up to row ${i}`).toEqual([String(i - 1), i > 1 ? 'up' : 'down']);
	}
	expect(listOf(want), 'the rule on sea is now the first').toBe('sea-1 stones-4 loaf-1 dough-1 tides-2 wall-4 moon-2');
	await page.keyboard.press('Enter');
	await settled(page);
	want = again(want, { list: up(1) });
	await same(page, want, 'the rule moved down by the key', { at: 1 });
	expect(await focusOn(page)).toEqual(['1', 'down']);
	await expect.poll(() => address(page)).toEqual({ rules: 'stones-4 sea-1 loaf-1 dough-1 tides-2 wall-4 moon-2' });

	// the part of the sentences no rule answers, chosen: it stands in the address beside the list
	await choose(page, -1, 0);
	await settled(page);
	want = again(want, { list, chose: 0 });
	await same(page, want, 'the part of the rest chosen', { at: -1, chose: 0 });
	expect([await focusOn(page), want.r.list.def]).toEqual([['-1', 'select'], 0]);
	await expect(page.locator('#pg-read')).toHaveText(ruleSays(want.W, want.r, -1).join(''));
	await expect.poll(() => address(page)).toEqual({ rules: 'stones-4 sea-1 loaf-1 dough-1 tides-2 wall-4 moon-2', else: '1' });
	// a rule taken out: the focus is on the rule that came up into its row, and so that row is the one stood at
	await page.click('#pg-rules li[data-i="2"] [data-do="drop"]');
	await settled(page);
	list = list.filter((_, i) => i !== 2);
	want = again(want, { list, chose: 0 });
	await same(page, want, 'a rule taken out', { at: 2, chose: 0 });
	expect([await focusOn(page), listOf(want)]).toEqual([['2', 'drop'], 'stones-4 sea-1 dough-1 tides-2 wall-4 moon-2']);
	// the last rule taken out: the focus is on the rule that is now the last
	await page.click('#pg-rules li[data-i="5"] [data-do="drop"]');
	await settled(page);
	list = list.slice(0, 5);
	want = again(want, { list, chose: 0 });
	await same(page, want, 'the last rule taken out', { at: 4, chose: 0 });
	expect(await focusOn(page)).toEqual(['4', 'drop']);
	// a word that is a rule, pressed again: its rule is taken out, and no row is stood at
	await pressWord(page, want, 'stones');
	await settled(page);
	list = list.slice(1);
	want = again(want, { list, chose: 0 });
	await same(page, want, 'a rule taken out by its word', { chose: 0 });
	await expect.poll(() => address(page)).toEqual({ rules: 'sea-1 dough-1 tides-2 wall-4', else: '1' });

	// the list cleared: no rule, no network, every sentence to the commonest part, and nothing of fastwsp's is called
	await page.click('#pg-clear');
	await settled(page);
	want = again(want, { list: [] });
	await same(page, want, 'the list cleared');
	expect([want.r.list.def, want.r.tally.rest, want.r.net, Object.keys(want.took)], 'a list with no rule').toEqual([0, [34, 9], null, []]);
	await expect(page.locator('#pg-status')).toHaveText(/ inside fastwsp over 0 calls, the rest standing from the run before\.$/);
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('The list has no rule: every sentence goes to part 1, and 9 of the 34 sentences are of it.');
	await expect(page.locator('#pg-answer')).toContainText('A list with no rule compiles to nothing: there is no network to read.');
	await expect(page.locator('#pg-rules .rl-rest')).toHaveText(/^every sentence.*34 sentences, 9 right$/);
	await expect.poll(() => address(page), 'an empty list is a list too').toEqual({ rules: '' });
	await view(page, 'network');
	await same(page, want, 'the network of a list with no rule');
	await expect(page.locator('#pg-net-none')).toBeVisible();
	await expect(page.locator('#pg-read')).toHaveText('No rule, no network. Every sentence goes to part 1. Press a word in the list of words to make a rule of it.');
	await view(page, 'text');
	await same(page, want, 'the text under a list with no rule');
	await expect(page.locator('#pg-read')).toHaveText('Sentence 1, of part 1. The list has no rule, so it goes to part 1: right. In the test, a list suggested without it has it right, and counting has it right.');

	// a rule suggested: the library's next, shown in the list; six of them are the list the page opened with, two
	// more have every sentence right, and then the library has no rule more
	for (let i = 0; i < 8; i++) {
		await page.click('#pg-suggest');
		await settled(page);
		want = again(want, { list: now(want), suggest: true });
		await expect(page.locator('#pg')).toHaveAttribute('data-view', 'rules');
		await same(page, want, `rule ${i + 1} suggested`, { at: i });
		expect([want.r.list.rules.length, want.r.none], `rule ${i + 1} suggested`).toEqual([i + 1, false]);
		if (i === 5) await expect.poll(() => address(page), 'the list suggested is the page\'s own: the address says nothing').toEqual({});
	}
	expect([listOf(want), want.r.tally.right, want.r.list.def], 'the list suggested to its end').toEqual(['stones-4 loaf-1 dough-1 tides-2 wall-4 moon-2 pulls-2 sea-2', 34, 2]);
	await page.click('#pg-suggest');
	await settled(page);
	want = again(want, { list: now(want), suggest: true });
	await same(page, want, 'a ninth rule asked for');
	expect([want.r.list.rules.length, want.r.none], 'the library has no ninth rule').toEqual([8, true]);
	await expect(page.locator('#pg-suggest')).toBeDisabled();
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('The list of 8 rules gives 34 of the 34 sentences their part. The library has no rule more to suggest: no word tells anything of the sentences left.');
	await expect.poll(() => address(page)).toEqual({ rules: 'stones-4 loaf-1 dough-1 tides-2 wall-4 moon-2 pulls-2 sea-2' });
	// the list changed, the library may have a rule again
	await page.click('#pg-rules li[data-i="7"] [data-do="drop"]');
	await settled(page);
	want = again(want, { list: now(want).slice(0, 7) });
	await same(page, want, 'a rule taken out after the last was suggested', { at: 6 });
	expect(await focusOn(page)).toEqual(['6', 'drop']);
	await expect(page.locator('#pg-suggest')).toBeEnabled();
	// the list suggested, asked for by its button
	await page.click('#pg-anew');
	await settled(page);
	want = again(want, { list: first });
	await same(page, want, 'the list suggested, asked for');
	await expect(page.locator('#pg-anew')).toBeDisabled();
	await expect.poll(() => address(page)).toEqual({});

	// ten rules is a full list: a network of 474 weights, run at 1,024 points; an eleventh word is refused, and said why
	for (const word of ['sea', 'pulls', 'bread', 'water']) {
		const c = col(want, word), to = worthOf(want)[c].to;
		await pressWord(page, want, word);
		await settled(page);
		want = again(want, { list: [...now(want), [c, to]] });
		await same(page, want, `${word} pressed into a rule`, { at: want.r.list.rules.length - 1 });
	}
	expect([want.r.list.rules.length, want.r.net.params, want.r.table.length / want.r.k]).toEqual([10, 474, 1024]);
	await expect(page.locator('#pg-suggest')).toBeDisabled();
	await expect(page.locator('#pg-rules-cap')).toHaveText('Read from the top: the first rule whose word a sentence holds answers it, and a rule lower down never sees that sentence. The list is full at 10 rules.');
	await expect(page.locator('#pg-answer')).toContainText('fastwsp compiled the list into a network of 474 weights, the number the size law gives. Run at all 1,024 ways its 10 words can stand in a sentence, it decides as the list at every one.');
	const full = await page.locator('#pg-status').textContent();
	await pressWord(page, want, 'crumb');
	await expect(page.locator('#pg-read')).toHaveText('crumb. The list is full at 10 rules: the network is run at every way its words can stand, 1,024 of them for 10. Take a rule out first.');
	expect([await page.locator('#pg-status').textContent(), await page.locator('#pg-rules > li').count()], 'an eleventh rule is not made, and nothing runs').toEqual([full, 11]);
	await view(page, 'network');
	await same(page, want, 'the network of ten rules', { at: 9 });
	await view(page, 'rules');
	await page.click('#pg-rules li[data-i="9"] .rl-if');
	await same(page, want, 'the tenth rule stood at', { at: 9 });

	// another division is another list: the library's, for the parts as they now are
	await page.selectOption('#pg-parts', '2');
	await settled(page);
	want = played(BUILT_IN, { parts: 2 });
	await same(page, want, 'two parts');
	expect([want.r.k, Array.from(want.r.starts), want.r.list.rules.length, want.r.net.params], 'two parts, and the list suggested for them').toEqual([2, [0, 18], 5, rules.sizeOf(5, 2)]);
	await expect.poll(() => address(page)).toEqual({ parts: '2' });

	// a link to a list: its words are read as the text's own words are, and its address is written as the page writes one
	await open(page, '?rules=stones-4+loaf-1');
	want = played(BUILT_IN, { words: ['stones', 'loaf'], to: [3, 0], def: null });
	await same(page, want, 'a link to a list of two rules');
	expect([listOf(want), want.r.list.def, want.r.tally.right]).toEqual(['stones-4 loaf-1', 1, 22]);
	await expect.poll(() => address(page)).toEqual({ rules: 'stones-4 loaf-1' });
	// a word written another way is the same term; a word the text does not hold, a part it does not have, a rule
	// with no part and a second rule on a word are left out; the part of the rest is kept
	await open(page, '?rules=tide-2+nosuchword-1+loaf-9+dough-7+wall+stones-4+tides-3&else=1');
	want = played(BUILT_IN, { words: ['tide', 'nosuchword', 'dough', 'stones', 'tides'], to: [1, 0, 6, 3, 2], def: 0 });
	await same(page, want, 'a link with rules that cannot be', { chose: 0 });
	expect([listOf(want), want.r.list.def]).toEqual(['tides-2 stones-4', 0]);
	await expect.poll(() => address(page), 'the address is written again as the list is').toEqual({ rules: 'tides-2 stones-4', else: '1' });
	// a link to a list with no rule
	await open(page, '?rules=');
	want = played(BUILT_IN, { list: { rules: [], def: null } });
	await same(page, want, 'a link to a list with no rule');
	await expect.poll(() => address(page)).toEqual({ rules: '' });
	await expect(page.locator('#pg-shuffle')).toBeDisabled();
	expect(errors).toEqual([]);
});

test('the network: every way the list\'s words can stand, switched by the buttons and in the drawing, with the outputs fastwsp tabulated; every shuffle, its weights other numbers and its outputs the same; a sentence of the text put in the network, by a press and by the keys; and a link to it all', async ({ page }) => {
	const { errors } = await open(page, '?view=network');
	let want = played(BUILT_IN);
	const X = want.g.X, R = want.r.list.rules.length;
	await same(page, want, 'the network of the first run');
	await expect(page.locator('#pg-read')).toHaveText('With loaf. Rule 2 answers first, on loaf: part 1. The outputs are 32, 0, 1 and 0, and the largest is part 1\'s. 4 sentences of the text stand so. These are the words of sentence 1; press a word to switch it.');
	await expect(page.locator('#pg-net')).toHaveAttribute('aria-label', 'The network the list compiles to: 6 inputs, a word each; 12 units that step, two a word; 6 units, a rule each; and 4 outputs, a part each. As the words stand, the output of part 1 is the largest.');
	expect(await page.locator('#pg-net .rn-e').count(), 'a line a weight that is not nought: two a word into the steps, two a rule out of them, one a rule to its part').toBe(5 * R);
	const ran = await page.locator('#pg-status').textContent();
	// every one of the 64 ways the six words can stand, a word switched at a time: by its button and in the drawing,
	// turn about. The page counts what every unit holds itself, and nothing runs.
	const held = new Set(X[0].c), seen = new Set([pointOf(want, held)]);
	for (let n = 1; n < 1 << R; n++) {
		const i = Math.log2(n & -n), c = want.r.list.rules[i][0];
		if (held.has(c)) held.delete(c); else held.add(c);
		if (n % 2) await page.click(`#pg-point [data-i="${i}"]`);
		else await page.click(`#pg-net .rn-in[data-i="${i}"]`);
		const p = pointOf(want, held);
		await netSame(page, want, `the words switched to point ${p}`, held, 'network');
		await expect(page.locator('#pg-read'), `the line read out at point ${p}`).toHaveText(netSays(want.W, want.r, p, standsAt(want, p)).join(''));
		if (n % 2) expect(await page.evaluate(() => document.activeElement?.dataset.i), 'the focus stays on the word switched').toBe(String(i));
		seen.add(p);
	}
	expect(seen.size, 'every way the words can stand was shown').toBe(1 << R);
	expect(await page.locator('#pg-status').textContent(), 'a word switched runs nothing').toBe(ran);
	await same(page, want, 'the network after every point', { pick: -1, held });
	await expect.poll(() => address(page), 'words switched by hand are no sentence: the address names none').toEqual({ view: 'network' });
	// stones and wall together: the first rule answers, and the fifth rule's unit is put out by the first's
	for (const i of [0, 1, 2, 3, 4, 5]) if (held.has(want.r.list.rules[i][0]) !== (i === 0 || i === 4)) { await page.click(`#pg-point [data-i="${i}"]`); const c = want.r.list.rules[i][0]; if (held.has(c)) held.delete(c); else held.add(c); }
	await same(page, want, 'stones and wall switched on', { pick: -1, held });
	await expect(page.locator('#pg-read')).toHaveText('With stones and wall. Rule 1 answers first, on stones: part 4. The outputs are 0, 0, 1 and 68, and the largest is part 4\'s. 6 sentences of the text stand so.');

	// every shuffle: the hidden units in another order and scaled, weights that are other numbers, and every output as it was
	const moved = [];
	for (let i = 1; i <= rules.SHUFFLES; i++) {
		await page.selectOption('#pg-shuffle', String(i));
		await settled(page);
		want = again(want, { list: now(want), shuffle: i });
		await same(page, want, `shuffle ${i}`, { pick: -1, held });
		const S = want.r.shuffled;
		expect([S.same, S.structure?.same, S.position, S.canonical], `shuffle ${i}: the same outputs, the list read by what the weights do, nothing read by where they are, one form`).toEqual([true, true, null, 0]);
		moved.push(S.moved);
		await expect(page.locator('#pg-net-cap')).toHaveText(`190 weights, as the size law says for 6 rules and 4 parts: each word has two units that step, each rule one unit, each part one output. Shuffle ${i} put the hidden units in another order and scaled each one, in by a number and out by one over it: ${S.moved} of the weights are other numbers now, and every output is the same.`);
		await expect(page.locator('#pg-answer')).toContainText(`Shuffle ${i}: the hidden units in another order, each scaled. ${S.moved} of the 190 weights are other numbers, and the outputs are the same at every one of the 64 points. The reader that looks where the compiler put things reads nothing; the reader that goes by what the weights do reads the same list. Brought to one form, the two networks are weight for weight the same.`);
		await expect(page.locator('#pg-status')).toHaveText(/ inside fastwsp over 33 calls, the rest standing from the run before\.$/);
		await expect.poll(() => address(page)).toEqual({ view: 'network', shuffle: String(i) });
	}
	expect(moved, 'the weights each shuffle moved').toEqual([62, 62, 62, 66, 62, 66, 60, 57]);
	// under a shuffle a unit holds a fraction, and the outputs are whole all the same
	expect(await page.locator('#pg-net circle.rn-n.on + .rn-v').allTextContents(), 'what the lit hidden units hold under shuffle 8').toEqual(rules.valuesAt(rules.readLayers(want.r.shuffled.layers), rules.pointAt(pointOf(want, held), R)).slice(1, 3).flat().filter((v) => v !== '0'));
	expect((await page.locator('#pg-net circle.rn-n.on + .rn-v').allTextContents()).some((v) => v.includes('/')), 'a unit scaled holds a fraction').toBe(true);
	expect(await page.locator('.pg-steps > li.ran').evaluateAll((lis) => lis.map((li) => li.dataset.code)), 'the steps of a shuffle have run').toEqual(STEPS);
	await page.selectOption('#pg-shuffle', '0');
	await settled(page);
	want = again(want, { list: now(want), shuffle: 0 });
	await same(page, want, 'the units as compiled again', { pick: -1, held });
	await expect.poll(() => address(page)).toEqual({ view: 'network' });

	// a sentence of the text pressed is read out; pressed again, its words go into the network
	await view(page, 'text');
	await same(page, want, 'the text, words switched by hand', { pick: -1, held });
	await expect(page.locator('#pg-read')).toHaveText('Press a sentence to read which rule answers it; press it again to put its words in the network.');
	await page.click('#pg-passages .ws[data-s="13"]');
	await same(page, want, 'a sentence stood at', { pick: -1, held, cursor: 13 });
	await expect(page.locator('#pg-read')).toHaveText('Sentence 14, of part 2. No rule answers it, so it goes to part 3: wrong, for it is of part 2. In the test, a list suggested without it has it right, and counting has it right. Press it again, or Enter, to put its words in the network.');
	await page.click('#pg-passages .ws[data-s="13"]');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'network');
	await same(page, want, 'a sentence put in the network', { pick: 13, cursor: 13 });
	await expect(page.locator('#pg-read')).toHaveText('With none of the list\'s words. No rule answers, so part 3. The outputs are 0, 0, 1 and 0, and the largest is part 3\'s. 10 sentences of the text stand so. These are the words of sentence 14; press a word to switch it.');
	await expect.poll(() => address(page), 'a sentence\'s number may stand in the address').toEqual({ view: 'network', s: '14' });
	// the keys, in the text: a sentence at a time, the first and the last, and Enter puts one in the network
	await view(page, 'text');
	await page.locator('#pg-view-text').focus();
	for (const [key, cursor] of [['ArrowDown', 14], ['ArrowRight', 15], ['ArrowUp', 14], ['End', 33], ['ArrowDown', 33], ['Home', 0], ['ArrowLeft', 0], ['ArrowDown', 1]]) {
		await page.keyboard.press(key);
		await same(page, want, `${key} in the text`, { pick: 13, cursor });
	}
	await page.keyboard.press('Enter');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'network');
	await same(page, want, 'a sentence put in the network by Enter', { pick: 1, cursor: 1 });
	await expect.poll(() => address(page)).toEqual({ view: 'network', s: '2' });
	expect(await page.locator('#pg-status').textContent(), 'a sentence put in the network runs nothing').toMatch(/over 7 calls, the rest standing/);

	// a rule made while a sentence stands in the network: the sentence stands, with the new word as it holds it
	await pressWord(page, want, 'sea');
	await settled(page);
	want = again(want, { list: [...now(want), [col(want, 'sea'), 1]] });
	await same(page, want, 'a rule made while a sentence stands in the network', { at: 6, pick: 1, cursor: 1 });
	// the drawing is made for the width it has: made again when the screen is another width
	await view(page, 'network');
	for (const width of [390, 1366]) {
		await page.setViewportSize({ width, height: 900 });
		await frames(page);
		await same(page, want, `the network at ${width} px`, { at: 6, pick: 1, cursor: 1 });
		expect(await page.locator('#pg-net .rn-p').first().textContent(), `${width} px: a part's name beside its output`).toMatch(width < 600 ? /^p\. 1/ : /^part 1/);
	}

	// a link to it all: a list, a shuffle, a sentence, the view
	await open(page, '?shuffle=3&s=31&view=network&rules=wall-4+stones-4');
	want = played(BUILT_IN, { shuffle: 3, words: ['wall', 'stones'], to: [3, 3], def: null });
	await same(page, want, 'a link to a shuffled network with a sentence in it', { pick: 30 });
	await expect(page.locator('#pg-read')).toHaveText('With wall and stones. Rule 1 answers first, on wall: part 4. The outputs are 1, 0, 0 and 6, and the largest is part 4\'s. 6 sentences of the text stand so. These are the words of sentence 31; press a word to switch it.');
	await expect.poll(() => address(page)).toEqual({ shuffle: '3', s: '31', view: 'network', rules: 'wall-4 stones-4' });
	// a sentence the text does not have, a shuffle and parts there are none of: the page opens as it does with no address
	await open(page, '?s=99&shuffle=9&parts=5&view=none');
	want = played(BUILT_IN);
	await same(page, want, 'a link that asks for what there is none of');
	await expect.poll(() => address(page)).toEqual({});
	expect(errors).toEqual([]);
});

test('a text of the visitor\'s own has its rules written in the browser: kept there, no word of it and no rule made of its words in the address, fewer parts where it is short, none where it is too short, and its marks its words', async ({ page }) => {
	const { errors, hosts, host } = await open(page, '?shuffle=2');
	expect(await kept(page), 'nothing kept before a text is loaded').toEqual({});
	let want = played(BUILT_IN, { shuffle: 2 });
	await pressWord(page, want, 'sea');
	await settled(page);
	await expect.poll(() => address(page)).toEqual({ shuffle: '2', rules: 'stones-4 loaf-1 dough-1 tides-2 wall-4 moon-2 sea-2' });
	// a list written on the text built in is not carried to another text: there the list is the library's
	await load(page, 'trades.txt', TRADES);
	await settled(page);
	want = played(TRADES, { shuffle: 2 });
	await same(page, want, 'a text of the visitor\'s own');
	expect([want.r.n, want.r.terms, want.r.k, want.r.by, Array.from(want.r.starts), listOf(want), want.r.list.def, want.r.tally.right, want.r.net.params, want.r.shuffled.moved, [want.r.tests.rules.right, want.r.tests.counted.right, want.r.tests.wins, want.r.tests.losses, want.r.tests.exact]], 'four paragraphs, four parts: six rules have every sentence right, and on sentences never read counting is ahead')
		.toEqual([16, 71, 4, 'paragraphs', [0, 4, 8, 12], 'mill-1 fire-2 warp-3 river-1 iron-2 loom-3', 3, 16, 190, 64, [9, 16, 0, 7, '1/64']]);
	expect(await kept(page), 'the text is kept in the browser\'s private file system').toEqual({ 'trades.txt': TRADES });
	await expect(page.locator('#pg-meta')).toContainText('read from the private file system');
	await rested(page);
	expect(await address(page), 'nothing of the text in the address').toEqual({ shuffle: '2' });
	// a rule made of one of its words, a rule moved, the part of the rest chosen: the list changes, and the address does not
	const kiln = col(want, 'kiln');
	expect(worthOf(want)[kiln], 'what a rule on kiln would do').toEqual({ n: 2, to: 3, right: 2 });
	await pressWord(page, want, 'kiln');
	await settled(page);
	want = again(want, { list: [...now(want), [kiln, 3]] });
	await same(page, want, 'a rule made of a word of the visitor\'s text', { at: 6 });
	await page.click('#pg-rules li[data-i="6"] [data-do="up"]');
	await settled(page);
	let list = now(want);
	[list[5], list[6]] = [list[6], list[5]];
	want = again(want, { list });
	await same(page, want, 'a rule of the visitor\'s text moved', { at: 5 });
	await choose(page, -1, 0);
	await settled(page);
	want = again(want, { list, chose: 0 });
	await same(page, want, 'the part of the rest chosen on the visitor\'s text', { at: -1, chose: 0 });
	await rested(page);
	expect(await address(page), 'the dial, and no rule').toEqual({ shuffle: '2' });
	// a sentence of it put in the network: its number may stand in the address, no word does
	await view(page, 'text');
	await page.click('#pg-passages .ws[data-s="5"]');
	await page.click('#pg-passages .ws[data-s="5"]');
	await same(page, want, 'a sentence of the visitor\'s text in the network', { at: -1, chose: 0, pick: 5, cursor: 5 });
	await rested(page);
	expect(await address(page), 'the dial, the view and the sentence\'s number').toEqual({ shuffle: '2', view: 'network', s: '6' });
	expect(new URL(page.url()).search, 'no word of the visitor\'s text in the address').not.toMatch(/kiln|loom|iron|mill|rules|else/i);
	// another text chosen is another list: the library's, no row stood at, the first sentence in the network
	await page.selectOption('#pg-text', '');
	await settled(page);
	await same(page, played(BUILT_IN, { shuffle: 2 }), 'the text built in, chosen again');
	await view(page, 'rules');
	await page.selectOption('#pg-shuffle', '0');
	await settled(page);

	// a text of five sentences has two parts, not the four asked for, and the page says so
	const few = 'The tide comes in over the sand. The tide goes out again. The moon pulls the sea. A wall stands on the hill. Stones lie on stones along the wall.';
	await load(page, 'few.txt', few);
	await settled(page);
	want = played(few);
	await same(page, want, 'a text of five sentences');
	expect([want.r.n, want.r.k, want.r.asked, want.r.by, Array.from(want.r.starts), listOf(want), want.r.tally.right, want.r.tests.lists.map((l) => (l ? l.rules.length : null))], 'five sentences in two parts: one rule has them all right, and two of the five hands hold no sentence').toEqual([5, 2, 4, 'sentences', [0, 3], 'wall-2', 5, [1, 1, 1, null, null]]);
	await expect(page.locator('#pg-answer')).toContainText('The text is divided into 2 parts, not the 4 asked for: a part needs two sentences, cut at even places, sentence by sentence.');
	await expect(page.locator('#pg-parts')).toHaveValue('4');
	expect(await page.locator('#pg-rules li[data-i="0"] select option').allTextContents(), 'a rule of it has two parts to choose from').toEqual(['part 1', 'part 2']);
	// a text too short to divide into parts is said to be, in every view, and nothing in it can be pressed into anything
	const short = 'One sentence here. And a second one. A third to end.';
	await load(page, 'short.txt', short);
	await settled(page);
	want = played(short);
	expect([want.r.n, want.r.k, want.r.tests, want.r.net, want.r.list.rules]).toEqual([3, 0, null, null, []]);
	await same(page, want, 'a text too short to divide');
	await expect(page.locator('#pg-sum')).toHaveText('too short to divide');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('The text is 3 sentences: too short to divide into parts. Each part needs two sentences. Load a longer text.');
	const stopped = await page.locator('#pg-status').textContent();
	for (const v of VIEWS) {
		await view(page, v);
		await expect(page.locator('#pg-read')).toHaveText(NONE);
		await page.locator(`#pg-view-${v}`).press('ArrowRight');
		await page.locator(`#pg-view-${v}`).press('Enter');
	}
	await view(page, 'text');
	await page.click('#pg-passages .ws[data-s="1"]');
	await page.click('#pg-passages .ws[data-s="1"]');
	await page.click('#pg-list .pg-word >> nth=0');
	await same(page, want, 'a text too short to divide, its sentences, its words and its keys pressed');
	expect(await page.locator('#pg-status').textContent(), 'nothing runs on a text too short').toBe(stopped);
	await view(page, 'rules');

	// a text's own marks are its words: nothing in it is taken as markup, in the list, the network, the text, the answer or the title
	const odd = `A <b>bold</b> tide & the "moon" <img src=x onerror="document.title=1"> rise over the sea. The <i>tide</i> turns <script>document.title=2</script> twice a day. The moon pulls the tide & the sea follows.\n\nNo tide here, only a <u>wall</u> of stones laid dry. One stone on two & two on one. A cope of stones on edge along the top of the wall.`;
	await load(page, 'odd.txt', odd);
	await settled(page);
	want = played(odd);
	await same(page, want, 'a text holding marks of its own');
	expect([want.r.n, want.r.k, want.r.by, Array.from(want.r.starts)]).toEqual([6, 3, 'sentences', [0, 2, 4]]);
	// marks of the text made into rules as the words they are: named in the list, on the network's buttons and in its drawing
	list = [];
	for (const word of ['script', 'img', 'onerror']) {
		const c = col(want, word);
		list = [...list, [c, worthOf(again(want, { list }))[c].to]];
	}
	await page.click('#pg-clear');
	await settled(page);
	want = again(want, { list: [] });
	for (let i = 0; i < list.length; i++) {
		await pressWord(page, want, wordOf(want.W, want.r, list[i][0]));
		await settled(page);
		want = again(want, { list: list.slice(0, i + 1) });
		await same(page, want, `a mark of the text made rule ${i + 1}`, { at: i });
	}
	expect(await page.locator('#pg-rules .rl-if b').allTextContents(), 'the marks are words in the list').toEqual(['script', 'img', 'onerror']);
	for (const v of VIEWS) {
		await view(page, v);
		await same(page, want, `a text holding marks of its own, the ${v}`, { at: 2 });
	}
	expect([await page.locator('#pg-point .rn-t').allTextContents(), await page.locator('#pg-net .rn-w').allTextContents()], 'the marks are words on the network').toEqual([['script', 'img', 'onerror'], ['script', 'img', 'onerror']]);
	expect(await page.locator(':is(#pg-view-rules, #pg-view-network, #pg-view-text, #pg-view-score, #pg-answer, #pg-read, #pg-list) :is(img, u, i, script, b:not(.rl-if b, .wp-h b, #pg-read b, #pg-answer b))').count(), 'elements made of the text\'s marks').toBe(0);
	expect(await page.title()).toMatch(/^Write the rules/);
	await rested(page);
	expect(await address(page), 'the view, and no rule').toEqual({ view: 'score' });

	// the next visit: the texts are still kept; the page opens on the text built in
	await page.goto('/play/rules/');
	await settled(page);
	await same(page, played(BUILT_IN), 'the next visit, on the text built in');
	await expect(page.locator('#pg-text option')).toHaveText(['Four passages, built in', /^few\.txt · /, /^odd\.txt · /, /^short\.txt · /, /^trades\.txt · /]);
	await page.selectOption('#pg-text', 'trades.txt');
	await settled(page);
	await same(page, played(TRADES), 'a kept text chosen on the next visit');
	// forgotten, each text is gone from the browser, and the play is back on the text built in
	for (const name of ['trades.txt', 'few.txt', 'short.txt', 'odd.txt']) {
		await page.selectOption('#pg-text', name);
		await settled(page);
		await page.click('#pg-forget');
		await expect(page.locator('#pg-text')).toHaveValue('');
		await settled(page);
	}
	expect(await kept(page), 'the texts are forgotten').toEqual({});
	await same(page, played(BUILT_IN), 'the text built in, after the others are forgotten');
	expect([...hosts], 'nothing left the site').toEqual([host]);
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('a text near the most the playground takes: every one of its sentences answered by a list of its commonest terms, the list suggested to ten rules, shuffled, cut in eight, counted again each time, the text drawn in part, the module\'s memory small', async ({ page }) => {
	test.setTimeout(300000);
	// made words in sentences of 6 to 22 that each begin with a capital, a paragraph ending after one in ten; four
	// subjects one after another, each with words of its own among words they share, and no sentence twice: about
	// 1.9 million characters
	let seed = 20261223;
	const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	const syll = ['ba', 'ko', 'ri', 'tu', 'len', 'mar', 'vi', 'so', 'dra', 'pel', 'nu', 'gha', 'te', 'wo', 'shi', 'an'];
	const vocab = Array.from({ length: 6000 }, (_, i) => syll[i % 16] + syll[(i >> 4) % 16] + syll[(i >> 8) % 16] + (i >> 12 ? syll[i >> 12] : ''));
	const LENGTH = 1_900_000;
	let text = '';
	while (text.length < LENGTH) {
		const subject = Math.min(3, Math.floor((4 * text.length) / LENGTH)), n = 6 + Math.floor(rnd() * 17);
		const ws = Array.from({ length: n }, () => (rnd() < 0.3 ? vocab[4000 + subject * 500 + Math.floor(rnd() * rnd() * 500)] : vocab[Math.floor(rnd() * rnd() * 4000)]));
		text += `${ws[0][0].toUpperCase()}${ws[0].slice(1)} ${ws.slice(1).join(' ')}. `;
		if (rnd() < 0.1) text += '\n\n';
	}
	text = text.trim();
	expect(text.length).toBeLessThanOrEqual(MOST);
	const { errors } = await open(page);
	await load(page, 'long.txt', text);
	await settled(page, 180000);
	let want = played(text);
	const { r } = want;
	expect([r.n, r.all, r.terms, r.k, r.by, listOf(want), r.list.def, r.tally.rules, r.tally.rest, r.tally.right, r.net.params, [r.tests.rules.right, r.tests.counted.right, r.tests.wins, r.tests.losses, r.tests.exact]], 'its sentences by the thousand, all of them answered: six rules on six of its 300 commonest terms answer a few hundred, and counting is far ahead on the sentences held out')
		.toEqual([15691, 5842, 300, 4, 'paragraphs', 'tesomarko-4 lenpelkoko-2 dradratuko-3 banuan-1 wosomarko-4 shisomarko-4', 0, [[244, 244], [271, 257], [218, 210], [217, 208], [173, 173], [160, 160]], [14408, 3718], 4970, 190, [4960, 9591, 1214, 5845, null]]);
	await same(page, want, 'a text of 1.9 million characters');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('The list of 6 rules gives 4,970 of the 15,691 sentences their part.');
	await expect(page.locator('#pg-answer')).toContainText('The test, on sentences the lists never read: lists the library suggests have 4,960 of 15,691 right, and counting 9,591. Against counting the lists win 1,214 and lose 5,845, a split that chance alone makes with probability under 0.0001: the two differ.');
	// the module's memory for the whole run stays small beside the text
	const whole = await page.locator('#pg-meta').textContent();
	expect(whole).toMatch(/memory [\d.]+ MiB/);
	expect(await memory(page), `the module's memory for 1.9 million characters, in MiB: ${whole}`).toBeLessThan(HELD_MOST);
	// the text drawn as far as its 400th sentence, and said so; the rest row answers the thousands no rule does
	expect(await page.locator('#pg-passages .ws').count()).toBe(SHOWN.sentences);
	await expect(page.locator('#pg-drawn')).toHaveText(`The first ${num(SHOWN.sentences)} of the text's ${num(r.n)} sentences are drawn.`);
	await expect(page.locator('#pg-rules .rl-rest .rl-did')).toHaveText('14,408 sentences, 3,718 right');
	// the list suggested on to ten rules: each a run on what the page keeps, no text read again
	for (let i = 6; i < rules.RULES_MOST; i++) {
		await page.click('#pg-suggest');
		await settled(page, 60000);
		want = again(want, { list: now(want), suggest: true });
		await same(page, want, `rule ${i + 1} suggested for the long text`, { at: i });
	}
	expect([want.r.list.rules.length, want.r.none, want.r.tally.right, want.r.net.params]).toEqual([10, false, 5533, 474]);
	await expect(page.locator('#pg-suggest')).toBeDisabled();
	// a sentence of it put in the network, and the units shuffled
	await view(page, 'text');
	await page.click('#pg-passages .ws[data-s="399"]');
	await page.click('#pg-passages .ws[data-s="399"]');
	await same(page, want, 'the long text\'s 400th sentence in the network', { at: 9, pick: 399, cursor: 399 });
	await page.selectOption('#pg-shuffle', '5');
	await settled(page, 60000);
	want = again(want, { list: now(want), shuffle: 5 });
	await same(page, want, 'the long text\'s network shuffled', { at: 9, pick: 399, cursor: 399 });
	await rested(page);
	expect(await address(page), 'the dial, the view and a sentence\'s number, and nothing of the text').toEqual({ shuffle: '5', view: 'network', s: '400' });
	// eight parts: the most the dials ask of it, and the module's memory still small
	await page.selectOption('#pg-parts', '8');
	await settled(page, 180000);
	want = played(text, { parts: 8, shuffle: 5 });
	expect([want.r.k, listOf(want), want.r.tally.right, want.r.net.params, want.r.shuffled.moved, [want.r.tests.rules.right, want.r.tests.counted.right, want.r.tests.wins, want.r.tests.losses]], 'eight parts').toEqual([8, 'tesomarko-8 lenpelkoko-4 dradratuko-6 banuan-2 wosomarko-8 shisomarko-8', 2539, 218, 60, [2500, 4759, 1392, 3651]]);
	await same(page, want, 'the long text in eight parts, shuffled', { pick: 399, cursor: 399 });
	expect(await memory(page), 'the module\'s memory for the most the dials ask, in MiB').toBeLessThan(HELD_MOST);
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(await kept(page)).toEqual({});
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('Write the rules at every width: nothing past the screen or its own frame, each part where it belongs, every view with room, a full list\'s rows whole with their buttons large enough for a finger, the network inside its box with every name in it', async ({ page }) => {
	const { errors } = await open(page, '?parts=8&rules=stones-8+loaf-1+dough-2+tides-3+wall-7+moon-4+sea-3+pulls-4+bread-1+water-2&s=31');
	const want = played(BUILT_IN, { parts: 8, words: ['stones', 'loaf', 'dough', 'tides', 'wall', 'moon', 'sea', 'pulls', 'bread', 'water'], to: [7, 0, 1, 2, 6, 3, 2, 3, 0, 1], def: null });
	expect([want.r.k, want.r.list.rules.length, want.r.net.params]).toEqual([8, 10, rules.sizeOf(10, 8)]);
	await same(page, want, 'a full list in eight parts', { pick: 30 });
	for (const width of [320, 360, 390, 600, 768, 1024, 1180, 1366, 1680]) {
		await page.setViewportSize({ width, height: 900 });
		for (const v of VIEWS) {
			await view(page, v);
			await frames(page);
			await frames(page);
			const m = await page.evaluate((v) => {
				const pg = document.getElementById('pg'), box = (e) => e.getBoundingClientRect(), frame = box(pg);
				const out = (e, inside = frame) => Math.max(0, inside.left - box(e).left, box(e).right - inside.right);
				const part = (sel) => { const b = box(pg.querySelector(sel)); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
				const shown = document.getElementById(`pg-view-${v}`), inside = box(shown), row = box(pg.querySelector('.pg-writing'));
				const svg = document.getElementById('pg-net'), netbox = document.getElementById('pg-netbox');
				const over = (a, b) => box(a).left < box(b).right - 0.5 && box(b).left < box(a).right - 0.5 && box(a).top < box(b).bottom - 0.5 && box(b).top < box(a).bottom - 0.5;
				return {
					page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					parts: Object.fromEntries(['.pg-bar', '.pg-words', '.pg-stage', '.pg-found', '.pg-maths', '.pg-foot'].map((s) => [s, part(s)])),
					spills: [...pg.querySelectorAll('.pg-bar > *, .pg-stage-head > *, .pg-writing > *, .pg-seg > *, .pg-view, .pg-found, .pg-maths, .pg-words, .pg-answer p, .pg-steps > li, .pg-read')].filter((e) => e.offsetParent && out(e) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} ${e.textContent.slice(0, 12)} by ${out(e).toFixed(1)}`),
					inner: [...shown.querySelectorAll('p, table, svg, section, ol, li, li > *, button, select')].filter((e) => e.offsetParent && out(e, inside) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} by ${out(e, inside).toFixed(1)}`).slice(0, 4),
					formulas: [...pg.querySelectorAll('.pg-maths .f-m')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length,
					view: { w: Math.round(inside.width), h: Math.round(inside.height), across: shown.scrollWidth - shown.clientWidth, own: shown.clientWidth - parseFloat(getComputedStyle(shown).paddingLeft) - parseFloat(getComputedStyle(shown).paddingRight) },
					buttons: [...pg.querySelectorAll('.pg-writing .pg-btn, .pg-stage-head .pg-seg button')].map((b) => [b.textContent, Math.round(box(b).width), Math.round(box(b).height)]),
					// what is done to the whole list: its buttons and the sum, none over another, the row inside the frame
					over: [...pg.querySelectorAll('#pg-suggest, #pg-anew, #pg-clear, #pg-sum')].flatMap((a, i, all) => all.slice(i + 1).filter((b) => over(a, b)).map((b) => `${a.id} over ${b.id}`)),
					row: [row.left >= frame.left - 0.5, row.right <= frame.right + 0.5],
					seg: [...pg.querySelectorAll('.pg-stage-head .pg-seg button')].map((b) => [b.innerText.trim(), Math.round(box(b).height), Math.round(box(b).top)]),
					// the list: each rule's parts in its row, on one line where there is room and on two where there is not,
					// its buttons a finger wide, and no part of a row over another
					list: v !== 'rules' ? null : [...shown.querySelectorAll('#pg-rules > li')].map((li) => {
						const q = (s) => li.querySelector(s), kids = [...li.children].filter((e) => e.offsetParent && box(e).width > 0);
						return {
							i: li.dataset.i, lines: box(q('.rl-did')).top >= box(q('.rl-if')).bottom - 1 ? 2 : 1, tall: Math.round(box(li).height),
							over: kids.flatMap((a, j) => kids.slice(j + 1).filter((b) => over(a, b)).map((b) => `${a.className} over ${b.className}`)),
							b: [...li.querySelectorAll('.rl-b')].map((b) => [Math.round(box(b).width), Math.round(box(b).height)]), select: Math.round(box(q('select')).height),
							to: !!q('.rl-then > span').offsetParent, word: q('.rl-if').scrollWidth <= q('.rl-if').clientWidth + 1, did: Math.round(box(q('.rl-did')).height),
							begins: [Math.round(box(q('.rl-did')).left - box(li).left), Math.round(box(q('.rl-if')).left - box(li).left)],
						};
					}),
					// the network: drawn at the width of its box, every name and number inside the drawing, a place a finger
					// high to press on each word, and the words' buttons inside the view
					net: v !== 'network' ? null : {
						drawn: svg.viewBox.baseVal.width, shown: Math.round(box(svg).width), room: Math.floor(netbox.clientWidth), tall: Math.round(box(svg).height),
						labels: [...svg.querySelectorAll('text')].filter((t) => box(t).left < box(svg).left - 0.5 || box(t).right > box(svg).right + 0.5 || box(t).top < box(svg).top - 0.5 || box(t).bottom > box(svg).bottom + 0.5).map((t) => t.textContent),
						hits: [...svg.querySelectorAll('.rn-hit')].map((e) => Math.round(box(e).height)), t: [...shown.querySelectorAll('.rn-t')].map((b) => Math.round(box(b).height)),
						// the columns' heads: two on a line stand 4 px apart or more, to be read as two words
						heads: [...svg.querySelectorAll('.rn-h')].flatMap((a, i, all) => all.slice(i + 1).filter((b) => box(a).top < box(b).bottom - 0.5 && box(b).top < box(a).bottom - 0.5 && box(a).left < box(b).right + 4 && box(b).left < box(a).right + 4).map((b) => `${a.textContent} runs into ${b.textContent}`)),
						// a word's name ends before its unit, and a part's begins after its own
						names: [...svg.querySelectorAll('.rn-in')].filter((g) => box(g.querySelector('.rn-w')).right > box(g.querySelector('circle')).left + 0.5).length + [...svg.querySelectorAll('.rn-p')].filter((t, i) => box(t).left < box(svg.querySelectorAll('.rn-o')[i]).right - 0.5).length,
						part: svg.querySelector('.rn-p').textContent,
					},
					score: v !== 'score' ? null : { rows: shown.querySelectorAll('tbody tr').length, wide: [...shown.querySelectorAll('th.pg-wide')].filter((th) => th.offsetParent).length, hands: shown.querySelectorAll('#pg-hands > li').length },
					marks: v === 'text' ? [...shown.querySelectorAll('.ws')].slice(0, 3).map((t) => Math.round(t.getClientRects()[0].height)) : null,
					tags: v === 'text' ? [...shown.querySelectorAll('.ws.no')].filter((t) => { const r = t.getClientRects()[0]; return r.left < inside.left - 0.5 || r.right > inside.right + 0.5; }).length : null,
					nav: [...pg.querySelectorAll('.pg-play strong, .pg-play a')].map((e) => Math.round(box(e).height)),
				};
			}, v);
			const at = `${width} px, ${v}`;
			expect(m.page, `${at}: the page is wider than the screen`).toBeLessThanOrEqual(0);
			expect(m.spills, `${at}: parts past the playground's frame`).toEqual([]);
			expect(m.inner, `${at}: parts of the view past it`).toEqual([]);
			expect(m.formulas, `${at}: rules that do not fit their step`).toBe(0);
			expect(m.view.across, `${at}: the view scrolls sideways`).toBeLessThanOrEqual(0);
			expect(m.view.h, `${at}: the view's height`).toBeGreaterThanOrEqual(220);
			expect(m.nav.every((h) => h < 40), `${at}: a play's name is broken over lines: ${m.nav}`).toBe(true);
			for (const [says, w, h] of m.buttons) expect([w >= 44, h >= 26], `${at}: the ${says} button is ${w} by ${h}`).toEqual([true, true]);
			expect([m.over, m.row], `${at}: what is done to the whole list: nothing over another, the row inside the frame`).toEqual([[], [true, true]]);
			// the four views are named on one line; on the narrowest screens without their article
			expect(m.seg.map((s) => s[0]), `${at}: the views' names`).toEqual(width <= 360 ? VIEWS : VIEWS.map((n) => `the ${n}`));
			expect([m.seg.every((s) => s[1] < 34), new Set(m.seg.map((s) => s[2])).size], `${at}: the views' names on one line, none broken: ${m.seg}`).toEqual([true, 1]);
			if (m.list) {
				expect(m.list.map((li) => li.i), `${at}: ten rules and the row of the rest`).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '-1']);
				// a rule on one line where the list is wider than 600 px, on two where it is not; "goes to" where there is room for it
				expect([...new Set(m.list.map((li) => li.lines))], `${at}: the lines a rule takes in a list ${m.view.own} wide`).toEqual([m.view.own > 600 ? 1 : 2]);
				expect([...new Set(m.list.map((li) => li.to))], `${at}: "goes to" before a rule's part`).toEqual([m.view.own > 400]);
				// on two lines, what a rule does stands under its word; in a list no wider than 400 px it begins at the row's
				// edge, to have the room a longer count needs
				if (m.view.own <= 600) expect([...new Set(m.list.map((li) => Math.sign(li.begins[1] - li.begins[0])))], `${at}: where what a rule does begins, against its word: ${m.list[0].begins}`).toEqual([m.view.own > 400 ? 0 : 1]);
				for (const li of m.list) {
					// what a rule does is on one line; in a list under 300 px wide, the narrowest a phone has, it may take two
					expect([li.over, li.word, li.did < (m.view.own < 300 ? 40 : 24), li.select >= 28], `${at}, rule ${li.i}: nothing over another, its word whole, what it does ${li.did} high, its part ${li.select} high`).toEqual([[], true, true, true]);
					expect(li.b, `${at}, rule ${li.i}: its three buttons, each 30 by 30`).toEqual(li.i === '-1' ? [] : [[30, 30], [30, 30], [30, 30]]);
				}
			}
			if (m.net) {
				// drawn for the width of its box; in a box narrower than the least it is drawn at, the drawing is shown smaller, whole
				expect([m.net.drawn, Math.abs(Math.min(m.net.drawn, m.net.room) - m.net.shown) <= 1, m.net.room >= 0.9 * m.net.drawn], `${at}: the network is drawn ${m.net.drawn} wide and shown ${m.net.shown} wide, in a box ${m.net.room} wide`).toEqual([Math.max(NET_LEAST, m.net.room), true, true]);
				expect([m.net.labels, m.net.names, m.net.heads], `${at}: every name and number inside the drawing, a name clear of its unit, the columns' heads clear of each other`).toEqual([[], 0, []]);
				// a word is switched by its button, a finger high; in the drawing its place is as high as a full list's rows are apart
				expect([m.net.hits.length, m.net.hits.every((h) => h >= (m.net.room < NET_LEAST ? 20 : 22)), m.net.t.length, m.net.t.every((h) => h >= 26)], `${at}: a place to press a word, ${m.net.hits[0]} high in the drawing and ${m.net.t[0]} high above it`).toEqual([10, true, 10, true]);
				expect(m.net.part, `${at}: a part's name beside its output`).toMatch(m.net.drawn < 520 ? /^p\. 1/ : /^part 1/);
			}
			if (m.score) expect([m.score.rows, m.score.wide > 0, m.score.hands], `${at}: the test's two rows, the wins and losses where there is room, a list a hand`).toEqual([2, m.view.w > 560, rules.FOLDS]);
			if (m.marks) for (const h of m.marks) expect(h >= 18, `${at}: a sentence to press is ${h} high`).toBe(true);
			if (v === 'text') expect(m.tags, `${at}: a marked sentence begins inside the text's place`).toBe(0);
			// where each part stands: three columns on a wide screen, two on a middling one, one on a phone
			const p = m.parts, left = (a, b) => p[a].x + p[a].w <= p[b].x + 1, above = (a, b) => p[a].y + p[a].h <= p[b].y + 1;
			if (width > 1180) expect([left('.pg-words', '.pg-stage'), left('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths'), above('.pg-bar', '.pg-stage')], `${at}: words, stage, then what it found over the steps`).toEqual([true, true, true, true]);
			else if (width > 760) expect([left('.pg-words', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths')], `${at}: words beside the stage, what it found and the steps below`).toEqual([true, true, true]);
			else expect([above('.pg-bar', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-words'), above('.pg-words', '.pg-maths'), above('.pg-maths', '.pg-foot')], `${at}: one column, the stage first`).toEqual([true, true, true, true, true]);
		}
	}
	await same(page, want, 'the full list after every width', { pick: 30 });
	expect(errors).toEqual([]);
});

// The page follows the system's theme. In each, a line of the network is told from its ground and a line that
// carries something from one that does not by more than its colour, a unit lit is told from one that is not, what a
// unit holds reads over the lines it stands on, a word switched on reads on its button, a row stood at reads on its
// ground, and the number of the rule that answers a sentence reads on every ground a sentence can have.
test('Write the rules in light and in dark: the network\'s lines and units told from their ground and from each other, what a unit holds readable over the lines, the words on their buttons, the list\'s rows and the rule\'s number before a sentence readable', async ({ page }) => {
	const bad = [], seen = [];
	for (const scheme of ['light', 'dark']) {
		await page.emulateMedia({ colorScheme: scheme });
		await page.goto('about:blank');      // a page loaded afresh
		await open(page, '?shuffle=1&s=31&view=network');
		expect(await page.evaluate(() => document.documentElement.dataset.theme), 'the page follows the system').toBe(scheme);
		const m = await page.evaluate(() => {
			// a colour as it is seen: every ground under it laid down in turn, the furthest first
			const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
			x.canvas.width = x.canvas.height = 1;
			const seen = (e, ...over) => { const chain = []; for (let a = e; a; a = a.parentElement) chain.unshift(getComputedStyle(a).backgroundColor); x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); for (const c of [...chain, ...over]) { x.fillStyle = c; x.fillRect(0, 0, 1, 1); } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
			const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
			const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
			const q = (sel) => document.querySelector(sel), css = (e, p) => getComputedStyle(e)[p];
			const on = (sel, p) => { const e = q(sel); return ratio(seen(e, css(e, p)), seen(e)); };
			const plain = q('#pg-net .rn-e:not(.on):not(.neg)'), neg = q('#pg-net .rn-e.neg'), lit = q('#pg-net .rn-e.on'), unit = q('#pg-net circle.rn-n:not(.on):not(.top)'), held = q('#pg-net circle.rn-n.on'), top = q('#pg-net .rn-o.top'), v = q('#pg-net circle.rn-n.on + .rn-v');
			const pressed = q('#pg-point .rn-t[aria-pressed="true"]'), idle = q('#pg-point .rn-t[aria-pressed="false"]');
			return {
				lines: { plain: on('#pg-net .rn-e:not(.on):not(.neg)', 'stroke'), neg: ratio(seen(neg, css(neg, 'stroke')), seen(neg)), lit: ratio(seen(lit, css(lit, 'stroke')), seen(lit)) },
				// told apart without their colour: a line that carries something is the thicker, one under nought is dashed
				widths: [parseFloat(css(plain, 'strokeWidth')), parseFloat(css(lit, 'strokeWidth'))], dashes: [css(plain, 'strokeDasharray'), css(neg, 'strokeDasharray')],
				units: { ring: ratio(seen(unit, css(unit, 'stroke')), seen(unit)), held: ratio(seen(held, css(held, 'fill')), seen(held)), top: ratio(seen(top, css(top, 'fill')), seen(top)) },
				fills: [css(unit, 'fill'), css(held, 'fill'), css(top, 'fill')],
				// what a unit holds: its number against the ground its own outline lays under it, and that outline the page's ground
				value: [ratio(seen(v, css(v, 'stroke'), css(v, 'fill')), seen(v, css(v, 'stroke'))), ratio(seen(v, css(v, 'stroke')), seen(v)), css(v, 'paintOrder')],
				names: { word: on('#pg-net .rn-in:not(.on) .rn-w', 'fill'), held: on('#pg-net .rn-in.on .rn-w', 'fill'), part: on('#pg-net .rn-p:not(.top)', 'fill'), top: on('#pg-net .rn-p.top', 'fill'), head: on('#pg-net .rn-h', 'fill') },
				weights: [css(q('#pg-net .rn-in:not(.on) .rn-w'), 'fontWeight'), css(q('#pg-net .rn-in.on .rn-w'), 'fontWeight'), css(q('#pg-net .rn-p:not(.top)'), 'fontWeight'), css(q('#pg-net .rn-p.top'), 'fontWeight')],
				switches: { on: ratio(seen(pressed, css(pressed, 'color')), seen(pressed)), off: ratio(seen(idle, css(idle, 'color')), seen(idle)), told: ratio(seen(pressed), seen(idle)), weights: [css(idle, 'fontWeight'), css(pressed, 'fontWeight')] },
			};
		});
		for (const [k, c] of Object.entries(m.lines)) if (!(c >= 3)) bad.push(`${scheme}: a line of the network (${k}) is ${c} to 1`);
		if (!(m.widths[1] >= 2 * m.widths[0])) bad.push(`${scheme}: a line that carries something is ${m.widths[1]} wide beside ${m.widths[0]}`);
		if (!(m.dashes[0] === 'none' && m.dashes[1] !== 'none')) bad.push(`${scheme}: a weight under nought is drawn ${m.dashes[1]}, one above it ${m.dashes[0]}`);
		for (const [k, c] of Object.entries(m.units)) if (!(c >= 3)) bad.push(`${scheme}: a unit (${k}) is ${c} to 1`);
		// a unit that holds nothing is a ring, one that holds something is filled: told apart without their colour
		if (!(m.fills[0] === 'none' && m.fills[1] !== 'none' && m.fills[2] !== 'none')) bad.push(`${scheme}: the units are filled ${m.fills}`);
		if (!(m.value[0] >= 4.5 && m.value[1] === 1 && m.value[2].startsWith('stroke'))) bad.push(`${scheme}: what a unit holds is ${m.value[0]} to 1 on an outline ${m.value[1]} to 1 from the ground, painted ${m.value[2]}`);
		for (const [k, c] of Object.entries(m.names)) if (!(c >= 4.5)) bad.push(`${scheme}: a name in the network (${k}) is ${c} to 1`);
		// a word the sentence holds and the part that leads are the heavier: told without their colour
		if (!(+m.weights[1] > +m.weights[0] && +m.weights[3] > +m.weights[2])) bad.push(`${scheme}: the names' weights are ${m.weights}`);
		// a word switched on is told from one switched off by its ground, and without colour by its weight
		if (!(m.switches.on >= 4.5 && m.switches.off >= 4.5 && m.switches.told >= 3 && +m.switches.weights[1] > +m.switches.weights[0])) bad.push(`${scheme}: a word's button: on ${m.switches.on}, off ${m.switches.off}, on against off ${m.switches.told}, their weights ${m.switches.weights}`);
		// the list: a row stood at, and what a rule does
		await view(page, 'rules');
		await page.click('#pg-rules li[data-i="1"] .rl-if');
		const l = await page.evaluate(() => {
			const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
			x.canvas.width = x.canvas.height = 1;
			const seen = (e, ...over) => { const chain = []; for (let a = e; a; a = a.parentElement) chain.unshift(getComputedStyle(a).backgroundColor); x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); for (const c of [...chain, ...over]) { x.fillStyle = c; x.fillRect(0, 0, 1, 1); } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
			const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
			const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
			const text = (e) => ratio(seen(e, getComputedStyle(e).color), seen(e));
			const row = (sel) => { const li = document.querySelector(sel); return Object.fromEntries(['.rl-n', '.rl-if', '.rl-if b', '.rl-then > span', '.rl-did', 'select', '.rl-b:not(:disabled)'].map((s) => [s, li.querySelector(s) ? text(li.querySelector(s)) : null])); };
			const on = document.querySelector('#pg-rules li.on');
			return { on: row('#pg-rules li.on'), plain: row('#pg-rules li[data-i="3"]'), rest: row('#pg-rules li.rl-rest'), bar: getComputedStyle(on).boxShadow !== 'none' && getComputedStyle(on.nextElementSibling).boxShadow === 'none' };
		});
		for (const [name, row] of [['the row stood at', l.on], ['a row', l.plain], ['the last row', l.rest]]) for (const [k, c] of Object.entries(row)) if (c !== null && !(c >= 4.5)) bad.push(`${scheme}: ${name}: ${k} is ${c} to 1`);
		// the row stood at is told from the others without colour: a bar down its side
		if (!l.bar) bad.push(`${scheme}: the row stood at has no bar of its own`);
		// the text: the number of the rule that answers, on a plain sentence, the one in the network, one stood at and one marked wrong
		await page.click('#pg-clear');
		await settled(page);
		await page.click('#pg-list .pg-word:has(.pg-w:text-is("stones"))');
		await settled(page);
		await view(page, 'text');
		await page.locator('#pg-passages .ws[data-rule]:not(.on)').first().click();
		const t = await page.evaluate(() => {
			const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
			x.canvas.width = x.canvas.height = 1;
			const seen = (e, ...over) => { const chain = []; for (let a = e; a; a = a.parentElement) chain.unshift(getComputedStyle(a).backgroundColor); x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); for (const c of [...chain, ...over]) { x.fillStyle = c; x.fillRect(0, 0, 1, 1); } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
			const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
			const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
			const of = (sel) => { const e = document.querySelector(sel); if (!e) return null; const n = getComputedStyle(e, '::before'); return [n.content, ratio(seen(e, n.color), seen(e)), ratio(seen(e, getComputedStyle(e).color), seen(e))]; };
			const no = document.querySelector('#pg-passages .ws.no'), tag = getComputedStyle(no, '::after');
			return { plain: of('#pg-passages .ws[data-rule]:not(.on):not(.at):not(.no)'), on: of('#pg-passages .ws.on[data-rule]'), at: of('#pg-passages .ws.at[data-rule]'), tag: [tag.content, ratio(seen(no, tag.backgroundColor, tag.color), seen(no, tag.backgroundColor)), ratio(seen(no, tag.backgroundColor), seen(no))], none: getComputedStyle(document.querySelector('#pg-passages .ws:not([data-rule])'), '::before').content };
		});
		for (const k of ['plain', 'on', 'at']) if (!(t[k] && t[k][0] === '"1"' && t[k][1] >= 4.5 && t[k][2] >= 4.5)) bad.push(`${scheme}: the rule's number before a sentence (${k}) is ${JSON.stringify(t[k])}`);
		if (!(t.tag[0].includes('part') && t.tag[1] >= 4.5 && t.tag[2] >= 3)) bad.push(`${scheme}: the part a sentence is wrongly given is ${JSON.stringify(t.tag)}`);
		if (t.none !== 'none') bad.push(`${scheme}: a sentence no rule answers has ${t.none} before it`);
		seen.push(`${scheme}: ${JSON.stringify(m)} ${JSON.stringify(l)} ${JSON.stringify(t)}`);
	}
	expect(bad, `${bad.join('\n')}\n${seen.join('\n')}`).toEqual([]);
});
