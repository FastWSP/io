// The playground (/play/): each thing a visitor can do there done, and what the page then shows held against the same
// play run here from the same sources, in a real browser (the installed Chrome), against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as fw from '@fastwsp/fastwsp';
import { read, plainText } from '../../src/play/words.js';
import { run, D, DEFAULTS } from '../../src/play/lights.js';
import { MOST, FOLDER } from '../../src/play/store.js';
import { PIECES } from '../../src/notebook/tiling.js';

const file = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const RULES = { splitter: file('public/text/lex-splitter.txt'), porter: file('public/text/lex-porter-1980.txt'), stop: file('public/text/stop-english.txt') };
const VERSION = JSON.parse(file('node_modules/@fastwsp/fastwsp/package.json')).version;
const BUILT_IN = PIECES.join('\n\n');
const num = (n) => n.toLocaleString('en-GB');
const flat = (s) => s.replace(/\s+/g, ' ').trim();

// The play as the page's Worker runs it, run here: from the word asked for where the text has it, else from the term
// the text holds most. `rows` is what the table should say, a row a term, in the order proved.
function played(text, { seed = null, window = DEFAULTS.window, d = DEFAULTS.d, k = DEFAULTS.k } = {}) {
	const W = read(fw, RULES, text, undefined, seed ? [seed] : []);
	let s = W.asked[0] ?? -1;
	if (s < 0) s = W.count.reduce((best, c, t) => (c > W.count[best] ? t : best), 0);
	const r = run(fw, W, { seed: s, window, d, k });
	const rows = r.groups.flatMap((g) => g.map((v) => ({ term: W.shown[v], share: 100 * r.estimates[v], count: W.count[v], links: r.links[v], seed: v === s })));
	return { W, r, seed: W.shown[s], rows, top: rows.filter((x) => !x.seed).map((x) => x.term) };
}

// a run is over once the frame is no longer busy and the second count has answered
async function settled(page) {
	await expect(page.locator('#pg')).not.toHaveAttribute('aria-busy', 'true');
	await expect(page.locator('#pg-answer .pg-again.ok, #pg-answer .pg-again.no')).toHaveCount(1);
}
async function open(page, query = '') {
	const errors = [], hosts = new Set();
	page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	page.on('request', (r) => hosts.add(new URL(r.url()).host));
	await page.goto('/play/' + query);
	await settled(page);
	return { errors, hosts, host: new URL(page.url()).host };
}
const asked = (page) => Object.fromEntries(new URL(page.url()).searchParams);
// the table as it stands: a row a term
const table = (page) => page.locator('#pg-rows tr').evaluateAll((trs) => trs.map((tr) => ({
	term: tr.querySelector('.pg-pick').textContent,
	share: parseFloat(tr.querySelector('.pg-share').textContent),
	count: +tr.children[tr.children.length - 2].textContent.replace('×', ''),
	links: parseInt(tr.lastElementChild.textContent, 10),
	seed: tr.classList.contains('seed'),
})));
// the page's play is the play run here: the word picked, the terms in their order, each one's share as far as it is
// written (a place of decimals past 10%, two under), how often it stands in the text and how many terms it is joined to
async function same(page, want, what) {
	await expect(page.locator('#pg-seed'), `${what}: the word picked`).toHaveText(want.seed);
	const got = await table(page);
	expect(got.map((x) => x.term), `${what}: the terms, in order`).toEqual(want.rows.map((x) => x.term));
	got.forEach((g, i) => {
		const w = want.rows[i];
		expect(Math.abs(g.share - w.share), `${what}: ${w.term}'s share, ${g.share}% for ${w.share}%`).toBeLessThanOrEqual(w.share >= 10 ? 0.0501 : 0.00501);
		expect([g.count, g.links, g.seed], `${what}: ${w.term}'s count, joins and whether it is the word picked`).toEqual([w.count, w.links, w.seed]);
	});
	// the same two facts under each term, for a screen too narrow for their columns
	await expect(page.locator('#pg-rows .pg-facts'), `${what}: each term's count and joins under it`).toHaveText(want.rows.map((w) => `×${w.count} in the text, joined to ${w.links} term${w.links === 1 ? '' : 's'}`));
	// the answer in words: the word picked, then every other term in the order proved
	const said = await page.locator('#pg-answer .pg-said').textContent();
	expect(said.startsWith(`${want.seed} lights up `), `${what}: the answer begins with the word picked: ${said}`).toBe(true);
	let at = want.seed.length;
	for (const t of want.top) { const next = said.indexOf(t, at); expect(next, `${what}: ${t} in its place in the answer: ${said}`).toBeGreaterThan(-1); at = next + t.length; }
	await expect(page.locator('#pg-answer .pg-proof'), `${what}: how far it is proved`).toContainText(`in ${want.r.steps} steps`);
	await expect(page.locator('#pg-answer .pg-proof')).toContainText(`over ${num(want.r.nodes)} terms and ${num(want.r.joins)} joins`);
	// counted again in plain numbers, by a Worker that holds nothing of fastwsp's: all three hold
	await expect(page.locator('#pg-answer .pg-again.ok .pg-yes'), `${what}: the second count`).toHaveCount(3);
	await expect(page.locator('#pg-answer .pg-not')).toHaveCount(0);
}
// each word marked in the text: its term and its light
const lights = (page) => page.locator('#pg-view-text .pw').evaluateAll((ws) => ws.map((w) => [+w.dataset.t, +w.style.getPropertyValue('--lit'), w.className]));
// the slider, moved as a visitor's keys move it
async function stepTo(page, key) { await page.locator('#pg-t').focus(); await page.keyboard.press(key); }
// the texts kept in the browser's private file system, each with what it holds
const kept = (page) => page.evaluate(async (folder) => {
	const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(folder, { create: true }), out = {};
	for await (const [name, h] of dir.entries()) out[name] = await (await h.getFile()).text();
	return out;
}, FOLDER);
async function load(page, name, text, mimeType = 'text/plain') {
	await page.setInputFiles('#pg-file', { name, mimeType, buffer: Buffer.from(text, 'utf8') });
}

// a text of this test's own: a mill on a river
const MILL = [
	'The river turns the mill wheel, and the mill wheel turns the stone. The stone grinds the grain the farmers bring to the mill.',
	'When the river runs low in a dry summer the wheel slows, and the miller waits for rain. Rain on the hills fills the river again.',
	'A miller reads the river as a sailor reads the wind. The river tells the miller how much grain the stone will grind before dark.',
].join('\n\n');

test('the playground plays the text built in from the site alone: the play run here, lit in the text, counted again, its Workers closed', async ({ page }) => {
	const { errors, hosts, host } = await open(page);
	const want = played(BUILT_IN, { seed: 'moon' });
	const { W, r } = want;
	await same(page, want, 'the text built in, from moon');

	// every Worker the run started is closed: the one that held fastwsp, the one that counted again, the store's
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// what it cost, said at the foot: every call into fastwsp counted, the module's memory, where the text was
	const calls = 2 + 1 + r.ts.length + 1;
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`^Done in [\\d.,]+ ms: [\\d.,]+ ms inside fastwsp over ${calls} calls\\.$`));
	const meta = await page.locator('#pg-meta').textContent();
	expect(meta).toMatch(new RegExp(`^fastwsp ${VERSION.replace(/\./g, '\\.')}, ready in [\\d.,]+ ms · its module's memory [\\d.]+ (KiB|MiB) · the text [\\d.]+ KiB, built in · the Worker closed$`));
	const [, held, unit] = meta.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit === 'KiB' ? +held / 1024 : +held, 'the module\'s memory for the text built in, in MiB').toBeLessThan(3);
	// each step of the play ran and says how long it took
	const steps = await page.locator('.pg-steps > li').evaluateAll((lis) => lis.map((li) => [li.dataset.code, li.classList.contains('ran'), li.querySelector('.pg-ms').textContent]));
	expect(steps.map((s) => s[0])).toEqual(['LEX-SPLIT', 'LEX-PORTER', 'GRAPH-ROWS', 'GRAPH-PROPAGATE', 'RANK-PAGERANK']);
	for (const [code, ran, took] of steps) expect([code, ran, /^(\d+ calls, )?[\d.,]+ ms$/.test(took)], `${code} ran and is timed: ${took}`).toEqual([code, true, true]);
	expect(steps[3][2]).toMatch(new RegExp(`^${r.ts.length} calls, `));

	// the text as the play read it is the text built in, word for word, every term marked where it stands
	const paragraphs = await page.locator('#pg-view-text p').allTextContents();
	expect(paragraphs.map(flat)).toEqual(PIECES.map(flat));
	const marks = await lights(page);
	expect(marks.length, 'every word that is a term is marked').toBe(W.term.filter((t) => t >= 0).length);
	expect(marks.map((m) => m[0]), 'each mark carries its word\'s term, in the text\'s order').toEqual([...W.term].filter((t) => t >= 0));
	const texts = await page.locator('#pg-view-text .pw').allTextContents();
	const written = [];
	W.sentences.forEach((s, i) => { for (let w = W.first[i]; w < W.first[i + 1]; w++) if (W.term[w] >= 0) written.push(s.slice(W.at[w], W.at[w] + W.len[w])); });
	expect(texts, 'each mark holds the word as written').toEqual(written);
	expect(marks.filter((m) => m[2].includes('seed')).length, 'every place the word picked stands').toBe(W.count[r.seed]);
	expect(new Set(marks.filter((m) => m[2].includes('seed')).map((m) => m[0]))).toEqual(new Set([r.seed]));
	expect(new Set(marks.filter((m) => m[2].includes('top')).map((m) => m[0])), 'the terms underlined are the top k').toEqual(new Set(r.groups.flat().filter((v) => v !== r.seed)));

	// the walk before its first step: all of it on the word picked, and nothing else lit
	await stepTo(page, 'Home');
	await expect(page.locator('#pg-t-out')).toHaveText(`0 of ${r.ts[r.ts.length - 1]}`);
	for (const [t, light] of await lights(page)) expect([t, light], 'before the first step only the word picked is lit').toEqual([t, t === r.seed ? 1 : 0]);
	// one step on: the terms joined to it, and no other
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('#pg-t-out')).toHaveText(`1 of ${r.ts[r.ts.length - 1]}`);
	const joined = new Set([r.seed]);
	W.sentences.forEach((_, i) => { for (let a = W.first[i]; a < W.first[i + 1]; a++) for (let b = a + 1; b <= a + r.window && b < W.first[i + 1]; b++) { if (W.term[a] === r.seed && W.term[b] >= 0) joined.add(W.term[b]); if (W.term[b] === r.seed && W.term[a] >= 0) joined.add(W.term[a]); } });
	for (const [t, light] of await lights(page)) expect([t, light > 0], `after one step ${W.shown[t]} is lit only if it stands within ${r.window} words of the word picked`).toEqual([t, joined.has(t)]);
	// where it settles: brighter where the share is greater, the brightest term but the word picked in full, none where the walk never comes
	await stepTo(page, 'End');
	await expect(page.locator('#pg-t-out')).toHaveText(`settled, after ${r.steps}`);
	const lit = new Map((await lights(page)).map(([t, light]) => [t, light]));
	const byShare = [...lit.keys()].sort((a, b) => r.estimates[b] - r.estimates[a]);
	for (let i = 1; i < byShare.length; i++) expect(lit.get(byShare[i]), `${W.shown[byShare[i]]} is no brighter than ${W.shown[byShare[i - 1]]}, whose share is greater`).toBeLessThanOrEqual(lit.get(byShare[i - 1]));
	const first = r.groups.flat().find((v) => v !== r.seed);
	expect([lit.get(r.seed), lit.get(first)], 'the word picked and the first term after it are lit in full').toEqual([1, 1]);
	for (const [t, light] of lit) if (r.estimates[t] === 0) expect(light, `${W.shown[t]}, which the walk never reaches, is dark`).toBe(0);
	expect([...lit.values()].filter((v) => v > 0 && v < 1).length, 'terms lit in between').toBeGreaterThan(20);

	// the steps played again from the start, to where it settles
	await page.click('#pg-replay');
	await expect(page.locator('#pg-t-out')).toHaveText(/^\d+ of \d+$/);
	await expect(page.locator('#pg-t-out')).toHaveText(`settled, after ${r.steps}`);

	// the words to pick from: every term, the commonest first, the word picked pressed, each top term with its place
	const words = await page.locator('#pg-list .pg-word').evaluateAll((bs) => bs.map((b) => ({ t: +b.dataset.t, word: b.querySelector('.pg-w').textContent, n: b.querySelector('.pg-n').textContent, place: b.querySelector('.pg-place')?.textContent ?? null, on: b.getAttribute('aria-pressed') })));
	const order = [...W.terms.keys()].sort((a, b) => W.count[b] - W.count[a] || a - b).slice(0, 200);
	expect(words.map((w) => [w.t, w.word, w.n])).toEqual(order.map((t) => [t, W.shown[t], `×${W.count[t]}`]));
	expect(words.filter((w) => w.on === 'true').map((w) => w.word)).toEqual([want.seed]);
	const places = new Map(want.rows.map((row, i) => [row.term, row.seed ? null : String(i + 1)]));
	for (const w of words) expect([w.word, w.place], `${w.word}'s place in the list`).toEqual([w.word, places.get(w.word) ?? null]);
	await expect(page.locator('#pg-words-note')).toContainText(`${num(W.terms.length)} terms among ${num(W.term.length)} words in ${num(W.sentences.length)} sentences`);

	expect([...hosts], 'every request goes to the site itself').toEqual([host]);
	expect(errors).toEqual([]);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'nothing wider than the screen').toBe(true);
});

test('a word picked in the text, the list, the table or the chart starts the play from it, each dial runs it again, and the address carries the play', async ({ page }) => {
	const { errors } = await open(page);
	// in the text
	await page.locator('#pg-view-text .pw', { hasText: /^water$/ }).first().click();
	await expect(page.locator('#pg-seed')).toHaveText('water');
	await settled(page);
	await same(page, played(BUILT_IN, { seed: 'water' }), 'water, picked in the text');
	expect(asked(page)).toEqual({ seed: 'water' });

	// found in the list by a part of it, and taken with Enter
	const all = played(BUILT_IN).W;
	await page.fill('#pg-find', 'tid');
	const found = [...all.terms.keys()].filter((t) => all.shown[t].includes('tid') || all.terms[t].includes('tid')).sort((a, b) => all.count[b] - all.count[a] || a - b);
	expect(found.length).toBeGreaterThan(0);
	await expect(page.locator('#pg-list .pg-w')).toHaveText(found.map((t) => all.shown[t]));
	await expect(page.locator('#pg-words-note')).toContainText(`${found.length} of the text's ${all.terms.length} terms`);
	await page.press('#pg-find', 'Enter');
	await expect(page.locator('#pg-seed')).toHaveText(all.shown[found[0]]);
	await settled(page);
	await same(page, played(BUILT_IN, { seed: all.shown[found[0]] }), 'the first word found, taken with Enter');
	await page.fill('#pg-find', 'no such word');
	await expect(page.locator('#pg-list .pg-word')).toHaveCount(0);
	await page.fill('#pg-find', '');
	await expect(page.locator('#pg-list .pg-word')).toHaveCount(Math.min(200, all.terms.length));
	// in the list
	await page.locator('#pg-list .pg-word', { has: page.locator('.pg-w', { hasText: /^dough$/ }) }).click();
	await expect(page.locator('#pg-seed')).toHaveText('dough');
	await settled(page);
	await same(page, played(BUILT_IN, { seed: 'dough' }), 'dough, picked in the list');

	// the dials: each runs the play again, and the address says what was asked
	await page.selectOption('#pg-window', '8');
	await settled(page);
	await same(page, played(BUILT_IN, { seed: 'dough', window: 8 }), 'joined within 8 words');
	await page.selectOption('#pg-k', '5');
	await settled(page);
	const five = played(BUILT_IN, { seed: 'dough', window: 8, k: 5 });
	await same(page, five, 'the top 5');
	expect(five.rows.length).toBe(5);
	await page.locator('#pg-d').focus();
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('#pg-d-out')).toHaveText('9/10');
	await settled(page);
	await same(page, played(BUILT_IN, { seed: 'dough', window: 8, k: 5, d: '9/10' }), 'walking on 9 times in 10');
	await page.keyboard.press('Home');
	await expect(page.locator('#pg-d-out')).toHaveText(D[0]);
	await settled(page);
	const asks = { seed: 'dough', window: 8, k: 5, d: D[0] };
	await same(page, played(BUILT_IN, asks), `walking on ${D[0]}`);
	expect(asked(page)).toEqual({ seed: 'dough', within: '8', k: '5', d: D[0] });

	// the table: shown, and a term picked in it
	await page.click('.pg-seg [data-view="table"]');
	await expect(page.locator('#pg-view-table')).toBeVisible();
	await expect(page.locator('#pg-view-text')).toBeHidden();
	expect(asked(page).view).toBe('table');
	const next = played(BUILT_IN, asks).top[1];
	await page.locator('#pg-rows .pg-pick', { hasText: new RegExp(`^${next}$`) }).click();
	await expect(page.locator('#pg-seed')).toHaveText(next);
	await settled(page);
	await same(page, played(BUILT_IN, { ...asks, seed: next }), `${next}, picked in the table`);

	// the address opens the same play: the word, the dials, the view
	const address = page.url();
	await page.goto('/play/');
	await settled(page);
	await page.goto(address);
	await settled(page);
	await same(page, played(BUILT_IN, { ...asks, seed: next }), 'the play opened by its address');
	await expect(page.locator('#pg-window')).toHaveValue('8');
	await expect(page.locator('#pg-k')).toHaveValue('5');
	await expect(page.locator('#pg-d-out')).toHaveText(D[0]);
	await expect(page.locator('#pg-view-table')).toBeVisible();
	await expect(page.locator('.pg-seg [aria-checked="true"]')).toHaveText('the table');

	// an address that asks for what is not there: each dial falls to its own start, and a word the text has not, or one
	// that is no term, gives the play from the term the text holds most
	const plain = played(BUILT_IN);
	for (const seed of ['zzzz', 'the', 'a']) {
		await page.goto(`/play/?seed=${seed}&within=99&d=7&k=3&view=nope`);
		await settled(page);
		await same(page, plain, `an address asking for "${seed}" and dials that are not there`);
		await expect(page.locator('#pg-view-text')).toBeVisible();
		expect(asked(page), 'the address put right').toEqual(plain.seed === 'moon' ? {} : { seed: plain.seed });
	}
	// a word written another way is read as the text's words are: its stem finds its term
	const other = played(BUILT_IN, { seed: 'Pulling' });
	expect(other.seed).not.toBe(plain.seed);
	await page.goto('/play/?seed=Pulling');
	await settled(page);
	await same(page, other, 'Pulling, asked for in the address');
	expect(asked(page)).toEqual({ seed: other.seed });
	expect(errors).toEqual([]);
});

test('the steps as a chart: a line a term, the step under the pointer, a term picked by its name; the views by the keys; a word read out', async ({ page }) => {
	const { errors } = await open(page);
	const want = played(BUILT_IN, { seed: 'moon' }), { r, W } = want, last = r.ts[r.ts.length - 1];
	await stepTo(page, 'End');
	await page.click('.pg-seg [data-view="steps"]');
	await expect(page.locator('#pg-view-steps')).toBeVisible();
	expect(asked(page)).toEqual({ view: 'steps' });
	const chart = () => page.locator('#pg-chart').evaluate((svg) => {
		const box = svg.getBoundingClientRect(), axis = svg.querySelector('.ch-axis'), place = svg.parentElement, cs = getComputedStyle(place);
		return {
			box: { x: box.x, y: box.y, width: box.width, height: box.height }, drawn: +svg.getAttribute('width'), room: place.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
			x1: +axis.getAttribute('x1'), x2: +axis.getAttribute('x2'),
			lines: [...svg.querySelectorAll('.pg-line')].map((p) => p.getAttribute('d').split(/[ML]/).length - 1), on: svg.querySelectorAll('.pg-line.on').length,
			labels: [...svg.querySelectorAll('.pg-lab')].map((t) => t.textContent), named: [...svg.querySelectorAll('.pg-lab.on')].map((t) => t.textContent),
		};
	});
	let c = await chart();
	// a line for each top term but the word picked, each drawn through every step; one told apart; the names at the right
	expect(c.lines).toEqual(want.top.map(() => r.ts.length));
	expect(c.on).toBe(1);
	expect(new Set(c.labels)).toEqual(new Set(want.top.slice(0, 10)));
	expect(c.named).toEqual([want.top[0]]);
	// drawn at the size of its place, not scaled into it
	expect(Math.abs(c.box.width - c.drawn), `the chart is drawn ${c.drawn} wide and shown ${c.box.width} wide`).toBeLessThanOrEqual(1);
	expect(c.drawn).toBeLessThanOrEqual(c.room + 1);
	// the pointer over a step: the lines drawn that far, the slider there, a term read out
	for (const step of [0, 7, 20, last]) {
		await page.mouse.move(c.box.x + c.x1 + ((c.x2 - c.x1) * step) / last, c.box.y + 6);
		await expect(page.locator('#pg-t-out')).toHaveText(`${step} of ${last}`);
		await expect(page.locator('#pg-t')).toHaveValue(String(step));
		c = await chart();
		expect(c.lines, `the lines drawn as far as step ${step}`).toEqual(want.top.map(() => step + 1));
		await expect(page.locator('#pg-read')).toContainText(`of the walk after step ${step}`);
	}
	// the term read out is the line nearest the pointer; at the top of the plot, the term whose share is greatest there
	const most = r.groups.flat().filter((v) => v !== r.seed).reduce((best, v) => (r.frames[last][v] > r.frames[last][best] ? v : best));
	await expect(page.locator('#pg-read b')).toHaveText(W.shown[most]);
	expect((await chart()).named).toEqual([W.shown[most]]);

	// the views by the keys: right and left, round the three, the one shown checked and in the address
	await page.locator('.pg-seg [data-view="steps"]').focus();
	for (const [key, view, name] of [['ArrowRight', 'table', 'the table'], ['ArrowRight', 'text', 'the text'], ['ArrowLeft', 'table', 'the table'], ['ArrowLeft', 'steps', 'the steps']]) {
		await page.keyboard.press(key);
		await expect(page.locator(`#pg-view-${view}`)).toBeVisible();
		await expect(page.locator('.pg-view:visible')).toHaveCount(1);
		await expect(page.locator('.pg-seg [aria-checked="true"]')).toHaveText(name);
		await expect(page.locator('.pg-seg button:focus')).toHaveText(name);
		expect(asked(page).view ?? 'text').toBe(view);
	}
	// a term picked by its name at the end of its line
	const name = want.top[2];
	await page.locator('#pg-chart .pg-lab', { hasText: new RegExp(`^${name}$`) }).click();
	await expect(page.locator('#pg-seed')).toHaveText(name);
	await settled(page);
	await same(page, played(BUILT_IN, { seed: name }), `${name}, picked by its name on the chart`);

	// a word of the text under the pointer: every place it stands is marked, and it is read out below
	await page.click('.pg-seg [data-view="text"]');
	await stepTo(page, 'End');
	const now = played(BUILT_IN, { seed: name });
	const tides = now.W.terms.findIndex((_, t) => now.W.shown[t] === 'tides');
	await page.locator(`#pg-view-text .pw[data-t="${tides}"]`).first().hover();
	await expect(page.locator('#pg-view-text .pw.hot')).toHaveCount(now.W.count[tides]);
	await expect(page.locator('#pg-read b')).toHaveText('tides');
	await expect(page.locator('#pg-read')).toContainText(`Written ${now.W.count[tides]} times, joined to ${now.r.links[tides]} terms`);
	await expect(page.locator('#pg-read')).toContainText('of the walk where it settles');
	expect(errors).toEqual([]);
});

test('a text of a visitor\'s own: read from a file, kept in the browser and played from there, kept out of the address, there on the next visit, gone when forgotten', async ({ page }) => {
	const { errors, hosts, host } = await open(page);
	expect(await kept(page), 'nothing kept before a text is loaded').toEqual({});
	await expect(page.locator('#pg-forget')).toBeHidden();

	// plain text
	await load(page, 'the mill.txt', MILL);
	await expect(page.locator('#pg-text')).toHaveValue('the mill.txt');
	await settled(page);
	const mill = played(MILL);
	expect(mill.seed).toBe('river');
	await same(page, mill, 'a text loaded from a file');
	expect(await kept(page), 'the text is kept as written').toEqual({ 'the mill.txt': MILL });
	await expect(page.locator('#pg-text option:checked')).toHaveText(`the mill.txt · ${Buffer.byteLength(MILL)} bytes`);
	await expect(page.locator('#pg-meta')).toContainText('read from the private file system');
	await expect(page.locator('#pg-forget')).toBeVisible();
	expect((await page.locator('#pg-view-text p').allTextContents()).map(flat)).toEqual(MILL.split('\n\n').map(flat));
	// the file loaded again under its name, one word of it another of the same length: the new words are the ones shown
	const mended = MILL.replace('before dark', 'before dusk');
	expect([mended.length, mended === MILL]).toEqual([MILL.length, false]);
	await load(page, 'the mill.txt', mended);
	await expect(page.locator('#pg-view-text')).toContainText('before dusk');
	await settled(page);
	expect(await kept(page)).toEqual({ 'the mill.txt': mended });
	await same(page, played(mended), 'the file loaded again with a word changed');
	// and again with less in it: what is kept is the new text and no more, nothing of the longer one left after it
	const less = MILL.split('\n\n')[0];
	await load(page, 'the mill.txt', less);
	await expect(page.locator('#pg-view-text p')).toHaveCount(1);
	await settled(page);
	expect(await kept(page)).toEqual({ 'the mill.txt': less });
	await same(page, played(less), 'the file loaded again with less in it');
	await load(page, 'the mill.txt', MILL);
	await expect(page.locator('#pg-view-text')).toContainText('before dark');
	await settled(page);
	// a word of it picked: the play runs from it, and the address says nothing of it
	await page.locator('#pg-view-text .pw', { hasText: /^grain$/ }).first().click();
	await expect(page.locator('#pg-seed')).toHaveText('grain');
	await settled(page);
	await same(page, played(MILL, { seed: 'grain' }), 'grain, picked in a text of the visitor\'s own');
	expect(new URL(page.url()).search, 'no word of a visitor\'s text in the address').toBe('');
	await page.selectOption('#pg-k', '5');
	await settled(page);
	expect(asked(page)).toEqual({ k: '5' });
	await page.selectOption('#pg-k', '10');
	await settled(page);

	// Markdown: its marks are taken off, its words kept
	const md = `# The mill\n\nThe **river** turns the [mill wheel](https://example.test/wheel), and the *mill* wheel turns the \`stone\`.\n\n> The stone grinds the grain.\n\n---\n\n${MILL}\n`;
	await load(page, 'notes.md', md, 'text/markdown');
	await expect(page.locator('#pg-text')).toHaveValue('notes.md');
	await settled(page);
	const read1 = plainText('notes.md', md);
	expect(read1).not.toMatch(/[#*`>\]\[]|https|---/);
	expect((await kept(page))['notes.md']).toBe(read1);
	await same(page, played(read1), 'a Markdown file');
	expect(await page.locator('#pg-view-text').textContent()).not.toMatch(/[#*`]|example\.test/);

	// HTML: read as a browser shows it; what a page does not show is not read, and nothing in it runs
	const html = `<!doctype html><html><head><title>Not this title</title><style>p { color: red }</style><script>window.ranFromFile = 1; document.title = "ran";</script></head>
<body><nav>Skip navigation links</nav><h1>The mill</h1><p>The river turns the <b>mill</b> wheel,<br>and the mill wheel turns the stone.</p><script>window.ranFromFile = 2;</script>
<div>The stone grinds the grain the farmers bring to the mill.</div><img src="/no-such-picture.png" onerror="window.ranFromFile = 3"><footer>Footer words</footer></body></html>`;
	await load(page, 'page.html', html, 'text/html');
	await expect(page.locator('#pg-text')).toHaveValue('page.html');
	await settled(page);
	const read2 = (await kept(page))['page.html'];
	expect(read2).toBe('The mill\n\nThe river turns the mill wheel,\nand the mill wheel turns the stone.\n\nThe stone grinds the grain the farmers bring to the mill.');
	await same(page, played(read2), 'a page of HTML');
	expect(await page.evaluate(() => [window.ranFromFile, document.title.includes('ran')]), 'nothing in a loaded page runs').toEqual([undefined, false]);
	expect([...hosts], 'and nothing it names is fetched').toEqual([host]);

	// dropped on the playground
	await page.evaluate(([name, text]) => {
		const data = new DataTransfer();
		data.items.add(new File([text], name, { type: 'text/plain' }));
		document.getElementById('pg').dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
	}, ['dropped: a/b?.txt', MILL.split('\n\n')[2]]);
	await expect(page.locator('#pg-text')).toHaveValue('dropped- a-b-.txt');
	await settled(page);
	await same(page, played(MILL.split('\n\n')[2]), 'a file dropped on the playground');
	expect(Object.keys(await kept(page)).sort()).toEqual(['dropped- a-b-.txt', 'notes.md', 'page.html', 'the mill.txt']);

	// a file with no text in it, and one past what the playground takes: said, nothing kept, the play on the screen left
	const before = await table(page);
	await load(page, 'empty.txt', ' \n\n ');
	await expect(page.locator('#pg-answer .pg-stopped')).toHaveText('empty.txt holds no text.');
	await load(page, 'long.txt', 'word '.repeat(MOST / 5) + 'x');
	await expect(page.locator('#pg-answer .pg-stopped')).toHaveText(`long.txt holds ${num(MOST + 1)} characters, and the playground takes ${num(MOST)}.`);
	await expect(page.locator('#pg-answer .pg-stopped')).toHaveCount(1);
	await expect(page.locator('#pg-status')).toHaveText('That file was not taken; the play shown is the one before.');
	expect(await table(page)).toEqual(before);
	await expect(page.locator('#pg-text')).toHaveValue('dropped- a-b-.txt');
	expect(Object.keys(await kept(page)).length).toBe(4);

	// the next visit: the texts are there to choose, and the one chosen is played from where it is kept
	await page.reload();
	await settled(page);
	await expect(page.locator('#pg-text')).toHaveValue('');
	await expect(page.locator('#pg-text option')).toHaveText(['Four passages, built in', /^dropped- a-b-\.txt · /, /^notes\.md · /, /^page\.html · /, /^the mill\.txt · /]);
	await same(page, played(BUILT_IN, { seed: 'moon' }), 'the text built in, on the next visit');
	await page.selectOption('#pg-text', 'the mill.txt');
	await settled(page);
	await same(page, mill, 'a kept text chosen on the next visit');
	await expect(page.locator('#pg-meta')).toContainText('read from the private file system');
	expect(new URL(page.url()).search).toBe('');

	// forgotten: gone from the list and from the browser, the play back on the text built in
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	await same(page, played(BUILT_IN, { seed: 'moon' }), 'the text built in, after a text is forgotten');
	expect(Object.keys(await kept(page)).sort()).toEqual(['dropped- a-b-.txt', 'notes.md', 'page.html']);
	await expect(page.locator('#pg-forget')).toBeHidden();
	for (const name of ['dropped- a-b-.txt', 'notes.md', 'page.html']) {
		await page.selectOption('#pg-text', name);
		await settled(page);
		await page.click('#pg-forget');
		await expect(page.locator('#pg-text')).toHaveValue('');
		await settled(page);
	}
	expect(await kept(page)).toEqual({});
	await expect(page.locator('#pg-text option')).toHaveCount(1);
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('where the browser offers no private file system, a text is kept for the visit and played all the same', async ({ page }) => {
	// the Worker that stores texts is served with its file system taken away, as a browser's private window may
	await page.route(/\/assets\/store-worker-[^/]+\.js$/, async (route) => {
		const answer = await route.fetch();
		await route.fulfill({ response: answer, body: `Object.defineProperty(WorkerNavigator.prototype, 'storage', { get() { return undefined; } });\n${await answer.text()}` });
	});
	const { errors } = await open(page);
	await same(page, played(BUILT_IN, { seed: 'moon' }), 'the text built in, with no file system');
	await load(page, 'the mill.txt', MILL);
	await expect(page.locator('#pg-text option:checked')).toHaveText('the mill.txt · this visit only');
	await settled(page);
	await same(page, played(MILL), 'a text kept for the visit');
	await expect(page.locator('#pg-meta')).toContainText('kept for this visit only');
	expect(await kept(page), 'nothing is written').toEqual({});
	expect(new URL(page.url()).search).toBe('');
	// back to the text built in and to the visit's text again
	await page.selectOption('#pg-text', '');
	await settled(page);
	await same(page, played(BUILT_IN, { seed: 'moon' }), 'the text built in again');
	await page.selectOption('#pg-text', { label: 'the mill.txt · this visit only' });
	await settled(page);
	await same(page, played(MILL), 'the visit\'s text again');
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text option')).toHaveCount(1);
	await settled(page);
	await same(page, played(BUILT_IN, { seed: 'moon' }), 'the text built in, the visit\'s text forgotten');
	expect(errors).toEqual([]);
});

test('a text near the most the playground takes: played whole, drawn in part, the module\'s memory small, the page still answering', async ({ page }) => {
	test.setTimeout(120000);
	// made words, some far commoner than others, in sentences of 6 to 22 words: about 1.9 million characters
	let seed = 12345;
	const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
	const syll = ['ba', 'ko', 'ri', 'tu', 'len', 'mar', 'vi', 'so', 'dra', 'pel', 'nu', 'gha', 'te', 'wo', 'shi', 'an'];
	const vocab = Array.from({ length: 6000 }, (_, i) => syll[i % 16] + syll[(i >> 4) % 16] + syll[(i >> 8) % 16] + (i >> 12 ? syll[i >> 12] : ''));
	let text = '';
	while (text.length < 1_900_000) {
		const n = 6 + Math.floor(rnd() * 17);
		text += `${Array.from({ length: n }, () => vocab[Math.floor(rnd() * rnd() * vocab.length)]).join(' ')}. `;
		if (rnd() < 0.1) text += '\n\n';
	}
	text = text.trim();
	expect(text.length).toBeLessThanOrEqual(MOST);
	const { errors } = await open(page);
	await load(page, 'long.txt', text);
	await expect(page.locator('#pg-text')).toHaveValue('long.txt', { timeout: 30000 });
	await expect(page.locator('#pg')).not.toHaveAttribute('aria-busy', 'true', { timeout: 60000 });
	await expect(page.locator('#pg-answer .pg-again.ok, #pg-answer .pg-again.no')).toHaveCount(1, { timeout: 60000 });
	const want = played(text);
	await same(page, want, 'a text of 1.9 million characters');
	// drawn in part, and said so; every term still listed to pick from
	// drawn as far as the sentence that passes the 12,000th word: with no capital after a full stop, the splitter's
	// rules end a sentence here only where a paragraph ends, so its sentences are long and that comes before the 400th
	let upto = 0, sentence = 0;
	while (sentence < 400 && upto < 12000) upto = want.W.first[++sentence];
	expect([want.W.sentences.length > 400, sentence < 400, upto >= 12000, upto < 13000]).toEqual([true, true, true, true]);
	await expect(page.locator('#pg-view-text .pw')).toHaveCount([...want.W.term.slice(0, upto)].filter((t) => t >= 0).length);
	await expect(page.locator('#pg-view-text .pg-more')).toHaveText(`The first ${num(upto)} of the text's ${num(want.W.term.length)} words are drawn; the play counts them all.`);
	await expect(page.locator('#pg-list .pg-word')).toHaveCount(200);
	await expect(page.locator('#pg-words-note')).toContainText(`${num(want.W.terms.length)} terms among ${num(want.W.term.length)} words`);
	// what it held: the module's memory, far under the text's own size many times over
	const meta = await page.locator('#pg-meta').textContent();
	const [, held] = meta.match(/memory ([\d.]+) MiB/);
	expect(+held, `the module's memory in MiB: ${meta}`).toBeLessThan(48);
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// a term past the 200 listed is found and picked
	const far = [...want.W.terms.keys()].sort((a, b) => want.W.count[b] - want.W.count[a] || a - b)[1500];
	await page.fill('#pg-find', want.W.shown[far]);
	await expect(page.locator('#pg-list .pg-w').first()).toHaveText(want.W.shown[far]);
	await page.press('#pg-find', 'Enter');
	await expect(page.locator('#pg-seed')).toHaveText(want.W.shown[far]);
	await expect(page.locator('#pg-answer .pg-again.ok, #pg-answer .pg-again.no')).toHaveCount(1, { timeout: 60000 });
	await same(page, played(text, { seed: want.W.shown[far] }), 'a rare term of the long text');
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(await kept(page)).toEqual({});

	// a text with no full stop in it, 50,000 words that are one sentence: played whole, drawn as far as its 12,000th word
	const run1 = Array.from({ length: 50000 }, () => vocab[Math.floor(rnd() * rnd() * vocab.length)]).join(' ');
	await load(page, 'one sentence.txt', run1);
	await expect(page.locator('#pg-text')).toHaveValue('one sentence.txt', { timeout: 30000 });
	await expect(page.locator('#pg')).not.toHaveAttribute('aria-busy', 'true', { timeout: 60000 });
	await expect(page.locator('#pg-answer .pg-again.ok, #pg-answer .pg-again.no')).toHaveCount(1, { timeout: 60000 });
	const one = played(run1);
	expect([one.W.sentences.length, one.W.term.length]).toEqual([1, 50000]);
	await same(page, one, 'a text that is one sentence of 50,000 words');
	await expect(page.locator('#pg-view-text .pw')).toHaveCount([...one.W.term.slice(0, 12000)].filter((t) => t >= 0).length);
	await expect(page.locator('#pg-view-text .pg-more')).toHaveText('The first 12,000 of the text\'s 50,000 words are drawn; the play counts them all.');
	expect((await page.locator('#pg-view-text p').first().textContent()).startsWith(run1.slice(0, 2000)), 'the words drawn are the text\'s first').toBe(true);
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(await kept(page)).toEqual({});

	// a text of 600 short sentences: drawn as far as its 400th, which comes before the 12,000th word
	const cap = (w) => w[0].toUpperCase() + w.slice(1);
	const short = Array.from({ length: 600 }, () => `${Array.from({ length: 6 + Math.floor(rnd() * 7) }, (_, i) => { const w = vocab[Math.floor(rnd() * rnd() * vocab.length)]; return i ? w : cap(w); }).join(' ')}.`).join(' ');
	await load(page, 'short sentences.txt', short);
	await expect(page.locator('#pg-text')).toHaveValue('short sentences.txt');
	await settled(page);
	const many = played(short);
	expect([many.W.sentences.length, many.W.first[400] < 12000]).toEqual([600, true]);
	await same(page, many, 'a text of 600 short sentences');
	await expect(page.locator('#pg-view-text .pw')).toHaveCount([...many.W.term.slice(0, many.W.first[400])].filter((t) => t >= 0).length);
	await expect(page.locator('#pg-view-text .pg-more')).toHaveText(`The first ${num(many.W.first[400])} of the text's ${num(many.W.term.length)} words are drawn; the play counts them all.`);
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(await kept(page)).toEqual({});
	expect(errors).toEqual([]);
});

test('the playground at every width: nothing past the screen or its own frame, each part where it belongs, every view with room', async ({ page }) => {
	const { errors } = await open(page);
	await stepTo(page, 'End');
	for (const width of [320, 360, 390, 600, 768, 1024, 1180, 1366, 1680]) {
		await page.setViewportSize({ width, height: 900 });
		for (const view of ['text', 'steps', 'table']) {
			await page.click(`.pg-seg [data-view="${view}"]`);
			await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
			const m = await page.evaluate((v) => {
				const pg = document.getElementById('pg'), box = (e) => e.getBoundingClientRect(), frame = box(pg);
				const out = (e, inside = frame) => Math.max(0, inside.left - box(e).left, box(e).right - inside.right);
				const part = (sel) => { const b = box(pg.querySelector(sel)); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
				const shown = document.getElementById(`pg-view-${v}`), svg = document.getElementById('pg-chart');
				return {
					page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					parts: Object.fromEntries(['.pg-bar', '.pg-words', '.pg-stage', '.pg-found', '.pg-maths', '.pg-foot'].map((s) => [s, part(s)])),
					spills: [...pg.querySelectorAll('.pg-bar > *, .pg-stage-head > *, .pg-time > *, .pg-view, .pg-found, .pg-maths, .pg-words, .pg-answer p, .pg-steps > li, .pg-read')].filter((e) => e.offsetParent && out(e) > 0.5).map((e) => `${e.className || e.tagName} by ${out(e).toFixed(1)}`),
					formulas: [...pg.querySelectorAll('.pg-maths .f-m')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length,
					view: { w: Math.round(box(shown).width), h: Math.round(box(shown).height), across: shown.scrollWidth - shown.clientWidth },
					chart: v === 'steps' ? { drawn: +svg.getAttribute('width'), shown: box(svg).width, labels: [...svg.querySelectorAll('.pg-lab')].filter((t) => box(t).right > box(svg).right + 0.5).length } : null,
					seed: box(document.getElementById('pg-seed')).width,
				};
			}, view);
			const at = `${width} px, ${view}`;
			expect(m.page, `${at}: the page is wider than the screen`).toBeLessThanOrEqual(0);
			expect(m.spills, `${at}: parts past the playground's frame`).toEqual([]);
			expect(m.formulas, `${at}: rules that do not fit their step`).toBe(0);
			expect(m.view.across, `${at}: the view scrolls sideways`).toBeLessThanOrEqual(0);
			expect(m.view.h, `${at}: the view's height`).toBeGreaterThanOrEqual(220);
			expect(m.seed, `${at}: the word picked is shown`).toBeGreaterThan(10);
			// the table's last two columns where it has room for them (it is 560 px wide or more); under each term where not
			if (view === 'table') {
				expect(await page.locator('#pg-view-table .pg-wide').evaluateAll((cells) => cells.filter((c) => c.offsetParent).length > 0), `${at}: the columns for the count and the joins are shown`).toBe(m.view.w > 560);
				expect(await page.locator('#pg-rows .pg-facts').evaluateAll((notes) => notes.filter((n) => n.offsetParent).length), `${at}: the count and the joins under each term`).toBe(m.view.w > 560 ? 0 : await page.locator('#pg-rows tr').count());
			}
			if (m.chart) {
				expect(Math.abs(m.chart.drawn - m.chart.shown), `${at}: the chart is drawn ${m.chart.drawn} wide and shown ${m.chart.shown} wide`).toBeLessThanOrEqual(1);
				expect(m.chart.labels, `${at}: names on the chart past its edge`).toBe(0);
			}
			// where each part stands: three columns on a wide screen, two on a middling one, one on a phone
			const p = m.parts, left = (a, b) => p[a].x + p[a].w <= p[b].x + 1, above = (a, b) => p[a].y + p[a].h <= p[b].y + 1;
			if (width > 1180) expect([left('.pg-words', '.pg-stage'), left('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths'), above('.pg-bar', '.pg-stage')], `${at}: words, stage, then what it found over the steps`).toEqual([true, true, true, true]);
			else if (width > 760) expect([left('.pg-words', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths')], `${at}: words beside the stage, what it found and the steps below`).toEqual([true, true, true]);
			else expect([above('.pg-bar', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-words'), above('.pg-words', '.pg-maths'), above('.pg-maths', '.pg-foot')], `${at}: one column, the stage first`).toEqual([true, true, true, true, true]);
		}
	}
	expect(errors).toEqual([]);
});

// The plays' menu, in every play's bar: one line at every width, however many plays there come to be. The play's own
// name stands first and whole and the other plays follow in their order; a name with no room is reached by a swipe or
// by the Tab key, never by the page going wider or the bar taller; and a row with more to it than is shown fades at its
// end, with a button beside it that moves it on and, from its end, back. Under each play the others are named with a
// line on what each does, so none is known by its place in a row alone.
const MENU = [['/play/', 'What lights up'], ['/play/find/', 'Find and score'], ['/play/guess/', 'Ask to guess'], ['/play/turns/', 'Where it turns'], ['/play/weigh/', 'Weigh the words'], ['/play/learn/', 'Learn by mistakes'], ['/play/rules/', 'Write the rules']];
test('the plays\' menu at every width: one line, the play\'s own name first and whole, every other play within reach, and all of them named under the play', async ({ page }) => {
	test.setTimeout(240_000);
	const errors = [];
	page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	for (const [path, name] of MENU) {
		const others = MENU.filter(([p]) => p !== path);
		await page.setViewportSize({ width: 1366, height: 844 });
		await page.goto(path);
		await expect(page.locator('#pg-status')).toHaveText(/^Done in /, { timeout: 60_000 });
		for (const width of [320, 360, 390, 430, 600, 768, 1024, 1366, 1680]) {
			await page.setViewportSize({ width, height: 844 });
			await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
			const m = await page.evaluate((FADE) => {
				const nav = document.querySelector('.pg-play'), bar = nav.closest('.pg-bar'), on = document.getElementById('pg-on'), full = document.getElementById('pg-full'), box = (e) => e.getBoundingClientRect();
				const own = nav.querySelector('[aria-current="page"]'), links = [...nav.querySelectorAll('a')], label = nav.querySelector('.pg-k');
				// in the row, and clear of the fade at its end (FADE px, as the style sheet has it), to the pixel: a row
				// scrolls by whole pixels, and a name's edge is not on one
				const inside = (e) => box(e).left >= box(nav).left - 1 && box(e).right <= box(nav).right - FADE + 1;
				const mid = (e) => (box(e).top + box(e).bottom) / 2;
				nav.scrollLeft = 0;
				const n = box(nav), b = box(bar), o = box(own), css = getComputedStyle(nav);
				const first = {
					page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					nav: [Math.round(n.height), n.left >= b.left - 0.5, n.right <= b.right + 0.5],
					line: [...nav.children].filter((e) => e.offsetParent).every((e) => mid(e) > o.top && mid(e) < o.bottom),
					own: [own.textContent, inside(own), links.every((a) => box(a).left >= o.right - 0.5)],
					label: label.offsetParent ? box(label).right <= o.left + 0.5 : null,
					order: [links.map((a) => a.textContent), links.every((a, i) => i === 0 || box(a).left >= box(links[i - 1]).right - 0.5)],
					high: Math.min(...links.map((a) => box(a).height)),
					more: nav.scrollWidth - nav.clientWidth,
					cue: css.maskImage && css.maskImage !== 'none' ? css.maskImage : css.webkitMaskImage,
					bars: css.scrollbarWidth, clear: css.scrollPaddingInlineEnd,
					// the button beside the row: there where the row has more, to its right on its line, and no stop for the Tab key
					on: [!on.hidden, on.hidden || (box(on).left >= n.right - 0.5 && box(on).right <= b.right + 0.5 && mid(on) > n.top && mid(on) < n.bottom), on.tabIndex, on.getAttribute('aria-hidden')],
					// the full-screen button, where the browser offers it: on the row's line and after it, or lower in the bar
					full: full.hidden ? null : [mid(full) > n.top && mid(full) < n.bottom, box(full).left >= box(nav.parentElement).right - 0.5, box(full).right <= b.right + 0.5],
				};
				// each of the others can be brought whole into the row, and the Tab key brings the last one there
				const reach = links.map((a) => { a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return inside(a); });
				nav.scrollLeft = 0;
				links.at(-1).focus();
				const tabbed = inside(links.at(-1));
				links.at(-1).blur();
				nav.scrollLeft = 0;
				return { ...first, reach, tabbed };
			}, 22);
			const at = `${path} at ${width} px`;
			expect(m.page, `${at}: the page is wider than the screen`).toBeLessThanOrEqual(0);
			expect([m.nav[0] <= 40, m.nav[1], m.nav[2]], `${at}: the menu is ${m.nav[0]} high, and inside the bar`).toEqual([true, true, true]);
			expect(m.line, `${at}: the menu is one line`).toBe(true);
			expect(m.own, `${at}: the play's own name is first and whole`).toEqual([name, true, true]);
			expect(m.label, `${at}: the menu's label stands before the name where there is room for it`).toBe(width > 760 ? true : null);
			expect(m.order, `${at}: the other plays follow in their order`).toEqual([others.map(([, n]) => n), true]);
			expect(m.high >= (width <= 760 ? 28 : 24), `${at}: a play's name to press is ${m.high} high`).toBe(true);
			expect(m.reach, `${at}: every other play can be brought into the row`).toEqual(others.map(() => true));
			expect(m.tabbed, `${at}: the Tab key brings the last play into the row`).toBe(true);
			expect(m.bars, `${at}: the row shows no scroll bar of its own`).toBe('none');
			expect(m.on, `${at}: the button that moves the row on is there where the row has more (${m.more} px), beside it, and no stop for the Tab key`).toEqual([m.more > 1, true, -1, 'true']);
			// seven names and the menu's label take some 960 px of the bar: on a laptop's screen every play is named at once
			if (width >= 1366) expect(m.more, `${at}: every play is named with room to spare`).toBeLessThanOrEqual(1);
			// on a narrow screen the row and the full-screen button have the bar's first line to themselves
			if (width <= 760 && m.full) expect(m.full, `${at}: the full-screen button stands on the row's line, after it, inside the bar`).toEqual([true, true, true]);
			expect(m.full === null, `${at}: the browser offers full screen, so the button's place is tested`).toBe(false);
			if (m.more > 1) expect([m.cue.includes('gradient') && m.cue.includes('100% - 22px'), m.clear], `${at}: a row with ${m.more} px more to it fades over its last 22 px, and brings a name clear of them`).toEqual([true, '22px']);
		}
		// the button is there or not by the window's width alone, whichever way the window came to that width
		const shown = async (widths) => { const out = []; for (const w of widths) { await page.setViewportSize({ width: w, height: 844 }); await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); out.push(await page.locator('#pg-on').evaluate((b) => !b.hidden)); } return out; };
		const edge = Array.from({ length: 31 }, (_, i) => 1000 + 4 * i), up = await shown(edge), down = (await shown([...edge].reverse())).reverse();
		expect(down, `${path}: from 1,120 px down to 1,000 the button is there at the widths it is there at on the way up`).toEqual(up);
		expect([up[0], up.at(-1), up.filter((on, i) => i > 0 && on !== up[i - 1]).length], `${path}: the button is there at 1,000 px, gone at 1,120, and changes once between`).toEqual([true, false, 1]);
		// the Tab key, pressed from the first of the others to the last: each name it comes to stands whole in the row
		await page.setViewportSize({ width: 768, height: 844 });
		await page.locator('.pg-play a').first().focus();
		for (let i = 1; i < others.length; i++) {
			await page.keyboard.press('Tab');
			expect(await page.evaluate(() => {
				const nav = document.querySelector('.pg-play'), a = document.activeElement, n = nav.getBoundingClientRect(), b = a.getBoundingClientRect();
				return [a.textContent, b.left >= n.left - 0.5 && b.right <= n.right - 22 + 0.5];
			}), `${path} at 768 px: the Tab key comes to the play after ${others[i - 1][1]}, whole in the row`).toEqual([others[i][1], true]);
		}
		await page.evaluate(() => { document.activeElement.blur(); document.querySelector('.pg-play').scrollLeft = 0; });
		// a phone has no room for seven names: there the row has more to it than is shown, and the button moves it on,
		// press by press to its end, and from there back to its start
		await page.setViewportSize({ width: 390, height: 844 });
		const row = page.locator('.pg-play'), on = page.locator('#pg-on'), left = () => row.evaluate((nav) => Math.round(nav.scrollLeft)), rest = await row.evaluate((nav) => nav.scrollWidth - nav.clientWidth);
		expect(rest, `${path}: at 390 px the row scrolls`).toBeGreaterThan(40);
		await expect(on).toBeVisible();
		await expect(on).toHaveAttribute('title', 'More plays');
		let presses = 0;
		for (let was = 0; !(await on.evaluate((b) => b.classList.contains('back'))); presses++) {
			expect(presses, `${path}: the button comes to the row's end`).toBeLessThan(8);
			await on.click();
			await expect.poll(left, `${path}: press ${presses + 1} moves the row on`).toBeGreaterThan(was);
			await expect.poll(async () => { const a = await left(); await page.waitForTimeout(80); return a === await left(); }, `${path}: the row comes to rest`).toBe(true);
			was = await left();
		}
		expect([presses >= 2, Math.abs(await left() - rest) <= 1], `${path}: ${presses} presses to the row's end`).toEqual([true, true]);
		expect(await row.evaluate((nav) => { const a = [...nav.querySelectorAll('a')].at(-1).getBoundingClientRect(), n = nav.getBoundingClientRect(); return a.right <= n.right - 22 + 0.5 && a.left >= n.left - 0.5; }), `${path}: at the row's end the last play stands whole, clear of the fade`).toBe(true);
		await expect(on).toHaveAttribute('title', 'Back to the first plays');
		await on.click();
		await expect.poll(left, `${path}: from its end the button takes the row back`).toBe(0);
		await expect(on).toHaveAttribute('title', 'More plays');
		// the others, named under the play with a line on each
		const list = await page.locator('#pl-plays').evaluate((h) => {
			const sec = h.closest('section'), box = (e) => e.getBoundingClientRect();
			return { says: h.textContent, items: [...sec.querySelectorAll('li')].map((li) => [li.querySelector('a').getAttribute('href'), li.querySelector('a').textContent, li.textContent.trim().length - li.querySelector('a').textContent.length]), wide: [...sec.querySelectorAll('li, p')].filter((e) => box(e).right > innerWidth + 0.5).length, own: sec.querySelectorAll(`a[href="${location.pathname}"]`).length };
		});
		expect(list.says, `${path}: the list's heading`).toBe('The other plays');
		expect(list.items.map(([href, says]) => [href, says]), `${path}: the other plays, in their order`).toEqual(others);
		expect(list.items.every(([, , more]) => more > 40), `${path}: each with a line on what it does: ${list.items.map((i) => i[2])}`).toBe(true);
		expect([list.wide, list.own], `${path}: the list inside the screen, and without the play itself`).toEqual([0, 0]);
	}
	// a name in the list leads to its play
	await page.click('#pl-plays ~ ul a[href="/play/turns/"]');
	await expect(page).toHaveURL(/\/play\/turns\/$/);
	await expect(page.locator('.pg-play [aria-current="page"]')).toHaveText('Where it turns');
	// and what the list says of a text is so: one loaded in a play is there in every other
	await load(page, 'the mill.txt', MILL);
	await expect(page.locator('#pg-text option:checked')).toHaveText(`the mill.txt · ${Buffer.byteLength(MILL)} bytes`);
	await expect(page.locator('#pg-status')).toHaveText(/^Done in /, { timeout: 60_000 });
	for (const [path] of MENU) {
		await page.goto(path);
		await expect(page.locator('#pg-status')).toHaveText(/^Done in /, { timeout: 60_000 });
		expect(await page.locator('#pg-text option').allTextContents(), `${path}: the text loaded in another play is offered`).toContain(`the mill.txt · ${Buffer.byteLength(MILL)} bytes`);
	}
	expect(errors).toEqual([]);
});

// Every play, every view, in light and in dark: each mark of a chart is told from its ground (3 to 1) and each word can
// be read on its own (4.5 to 1). The page is asked for every mark and word it shows, so a new one is held to the same
// floors the day it is drawn. What is quiet on purpose is named here with its reason, and nothing else is let off.
// ---------------------------------------------------------------- a pointer at rest
// Where a play reads out what a pointer points at: the page, the things pointed at there, and how the read-out begins
// for one of them, by the number the thing carries (`shown` are the terms of the text built in, `order` the second
// play's passages from the first in rank)
const POINTED = [
	['/play/', '#pg-view-text .pw', (t, { shown }) => `${shown[t]} holds `],
	['/play/', '#pg-list .pg-word', (t, { shown }) => `${shown[t]} holds `],
	['/play/?view=table', '#pg-rows tr', (t, { shown }) => `${shown[t]} holds `],
	['/play/find/', '#pg-ranked > li', (p, { order }) => `Rank ${order.indexOf(p) + 1} of `],
	['/play/find/?view=text', '#pg-inorder > li', (p, { order }) => `Rank ${order.indexOf(p) + 1} of `],
	['/play/guess/', '#pg-passages .gp', (p) => `Passage ${p + 1} of `],
	['/play/guess/', '#pg-board li', (p) => `Passage ${p + 1} of `],
];
const begins = (words) => new RegExp('^' + words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const DOWN = 40;                 // how far the page is moved under the pointer, in px
// A browser tells a page of the thing that came under a pointer at rest as if the pointer had gone there, at the place
// the pointer already was. That is no pointing: a line read out, which a visitor at the keys may be listening to, must
// not be taken over by it.
for (const [path, sel, says] of POINTED) test(`a page that moves under a pointer at rest points at nothing, and a pointer that moves does, and a finger: ${path} ${sel}`, async ({ page }) => {
	const errors = [];
	page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	await page.goto(path);
	await expect(page.locator('#pg-status')).toHaveText(/^Done in /, { timeout: 60_000 });
	await expect(page.locator('#pg-answer .pg-again.ok, #pg-answer .pg-again.no')).toHaveCount(1);
	if (path.startsWith('/play/?') || path === '/play/') await stepTo(page, 'End');       // the first play's steps are at their end, so a word's line stands still
	const known = { shown: played(BUILT_IN).W.shown, order: await page.locator('#pg-ranked > li').evaluateAll((es) => es.map((e) => +e.dataset.p)) };
	// the thing: one with others before it, brought to the middle of the screen, and the place DOWN px above a point of it
	const at = await page.evaluate(([sel, DOWN]) => {
		const all = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length);
		const e = all[Math.min(all.length - 2, 4)], other = all[all.length - 1];
		scrollTo({ top: scrollY + e.getClientRects()[0].top - innerHeight / 2, behavior: 'instant' });
		const box = e.getClientRects()[0];
		Object.assign(window, { thing: e, other, seen: null, told: 0 });
		// where the pointer is, as the page is told it, and each time the browser tells of the thing with no move made
		for (const type of ['pointermove', 'pointerover']) addEventListener(type, (ev) => {
			if (!ev.isTrusted) return;
			if (type === 'pointerover' && window.seen && ev.clientX === window.seen[0] && ev.clientY === window.seen[1] && ev.target.closest(sel) === e) window.told += 1;
			window.seen = [ev.clientX, ev.clientY];
		}, true);
		const id = (x) => +(x.dataset.t ?? x.dataset.p);
		return { n: all.length, id: id(e), other: id(other), x: Math.round(box.left + Math.min(12, box.width / 2)), y: Math.round(box.top + Math.min(8, box.height / 2)) - DOWN, seen: window.seen,
			room: document.documentElement.scrollHeight - innerHeight - scrollY };
	}, [sel, DOWN]);
	expect(at.n, 'there are things to point at').toBeGreaterThan(2);
	expect(at.id, 'the two things are two').not.toBe(at.other);
	expect(at.room, 'the page can be moved').toBeGreaterThan(DOWN);
	const state = () => page.evaluate(([sel, x, y]) => ({
		read: document.getElementById('pg-read').textContent,
		hot: [...document.querySelectorAll('.hot')].map((e) => `${e.tagName} ${e.dataset.t ?? e.dataset.p}`).join(', '),
		under: document.elementFromPoint(x, y)?.closest(sel) === window.thing, told: window.told,
	}), [sel, at.x, at.y]);
	const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
	// a thing told of at a place, as a browser tells it: `here` is where the pointer is known to be
	const tell = (which, pointerType, here = null) => page.evaluate(([which, pointerType, here]) => {
		const [clientX, clientY] = here || window.seen;
		window[which].dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType, clientX, clientY }));
	}, [which, pointerType, here]);
	// the first a page hears of a pointer: the thing under it where the page opened, which says where the pointer is
	// and not that it moved
	expect(at.seen, 'the page has heard of no pointer yet').toBe(null);
	const opened = await state();
	await tell('thing', 'mouse', [at.x, at.y + DOWN]);
	expect(await state(), 'the first a page hears of a pointer').toEqual(opened);

	// the pointer goes to its place by moving, and whatever lies there is pointed at as it always was
	await page.mouse.move(at.x - 4, at.y - 4);
	await page.mouse.move(at.x, at.y);
	const before = await state();
	expect(before.under, 'the thing is not under the pointer yet').toBe(false);
	expect(before.read.startsWith(says(at.id, known)), 'the thing is not read out yet').toBe(false);

	// the page moves, the pointer does not: the thing is under it, the browser tells of it, and nothing is read out
	await page.evaluate((DOWN) => scrollBy({ top: DOWN, behavior: 'instant' }), DOWN);
	await page.waitForFunction(() => window.told > 0, null, { timeout: 1500 }).catch(() => {});     // a browser that tells nothing has nothing to get wrong
	await frames();
	const moved = await state();
	expect(moved.under, 'the thing came under the pointer').toBe(true);
	expect([moved.read, moved.hot], `the page moved under the pointer (the browser told of the thing ${moved.told} time(s))`).toEqual([before.read, before.hot]);
	// the same told by hand, as a browser tells it: the thing, at the place the pointer already was
	await tell('thing', 'mouse');
	const told = await state();
	expect([told.read, told.hot], 'the thing told of at the place the pointer already was').toEqual([before.read, before.hot]);

	// the pointer moves by a pixel, over the thing it already lies on: now it points at it
	await page.mouse.move(at.x + 1, at.y);
	await expect(page.locator('#pg-read')).toHaveText(begins(says(at.id, known)));
	const pointed = await state();
	expect(pointed.hot, 'the marks follow the pointer').not.toBe(before.hot);

	// another thing told of at that place: by a mouse it is the page that moved, by a finger it is a touch
	await tell('other', 'mouse');
	expect(await state(), 'another thing told of at the place the pointer already was').toEqual(pointed);
	await tell('other', 'touch');
	await expect(page.locator('#pg-read')).toHaveText(begins(says(at.other, known)));
	// and the pointer moved straight down by a pixel points at the thing it lies on again
	await page.mouse.move(at.x + 1, at.y + 1);
	await expect(page.locator('#pg-read')).toHaveText(begins(says(at.id, known)));
	expect(await state(), 'the pointer back on the thing').toEqual(pointed);
	expect(errors).toEqual([]);
});

const PLAYS_SEEN = [
	['/play/', ['text', 'steps', 'table']],
	['/play/find/', ['ranking', 'scores', 'text']],
	['/play/guess/?ask=stones+water+bake', ['text', 'worth', 'game']],
	['/play/turns/?gap=7&words=moon+loaf+stones', ['text', 'curve', 'score']],
	['/play/weigh/?s=20', ['scale', 'text', 'weights', 'score']],
	['/play/learn/?at=6', ['weights', 'text', 'curve', 'score']],
	['/play/rules/?shuffle=1&s=31', ['rules', 'network', 'text', 'score']],
];
const QUIET = {
	'ch-grid': 'a chart\'s grid',
	'ch-axis': 'a chart\'s axis',
	'gg-half': 'a guide across the game\'s chart, a bit a question',
	'ts-a': 'a stretch of the strip: the cuts between two stretches are lines of their own',
	'ts-b': 'a stretch of the strip: the cuts between two stretches are lines of their own',
	'tc-bl': 'a wash over the block left of the gap picked, under the curve',
	'tc-br': 'a wash over the block right of the gap picked, under the curve',
	'tp-lane': 'a lane the probes are laid on',
	'tp-win': 'the window of the probe picked: it has an outline of its own',
};
// the site's accent as ink is a colour of the whole site, 4.2 to 1 on its page ground in the light theme and no less
const ACCENT_INK = 4.2;
// in the guessing play a passage ruled out falls back, and is whole again under the pointer: quiet, and still 3 to 1
const FALLEN = '.gp.out, .gb li.out', FALLEN_INK = 3;
// a key in a caption is the colour of the line it stands for, whole or dashed
const KEYS = {
	'/play/find/ scores': [['.pg-key1', '.pg-s1'], ['.pg-key2', '.pg-s2']],
	'/play/guess/ game': [['.pg-key1', '.pg-s1'], ['.pg-key2.gg-key', '.pg-s2']],
	'/play/weigh/ scale': [['.wk-lead', 'polyline.wl.lead'], ['.wk-next', 'polyline.wl.next'], ['.wk-own', 'polyline.wl.own']],
	'/play/learn/ curve': [['.pg-key1', '.pg-s1']],
	'/play/rules/ network': [['.rk-pos', '.rn-e:not(.neg):not(.on)'], ['.rk-neg', '.rn-e.neg:not(.on)'], ['.rk-on', '.rn-e.on']],
};
const seenIn = (fallen) => {
	const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
	x.canvas.width = x.canvas.height = 1;
	// a colour as it is seen: every ground under it laid down in turn, the furthest first
	const seen = (e, ...over) => {
		const chain = [];
		for (let a = e; a; a = a.parentElement) chain.unshift(getComputedStyle(a).backgroundColor);
		x.globalCompositeOperation = 'source-over';
		x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1);
		for (const c of [...chain, ...over]) { x.fillStyle = c; x.fillRect(0, 0, 1, 1); }
		return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3);
	};
	const clear = (c) => { x.clearRect(0, 0, 1, 1); x.fillStyle = c; x.fillRect(0, 0, 1, 1); return x.getImageData(0, 0, 1, 1).data[3] === 0; };
	const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
	const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
	const probe = document.createElement('i');
	probe.style.color = 'var(--accent)';
	document.body.append(probe);
	const accent = getComputedStyle(probe).color;
	probe.remove();
	const out = new Map();
	const note = (kind, e, colour, r) => {
		const classes = (e.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).sort();
		const key = `${kind} ${e.tagName.toLowerCase()}${classes.map((c) => '.' + c).join('')}${e.closest(fallen) ? ' of one ruled out' : ''} in #${(e.closest('[id]') || {}).id || '?'}`;
		const was = out.get(key);
		if (!was || r < was.r) out.set(key, { key, kind, classes, r, colour, accent: colour === accent, fallen: !!e.closest(fallen), n: (was ? was.n : 0) + 1 });
		else was.n++;
	};
	for (const e of document.querySelector('#pg').querySelectorAll('*')) {
		const cs = getComputedStyle(e);
		if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0 || e.closest('[hidden]') || e.matches(':disabled')) continue;
		if (e instanceof SVGGeometryElement) {
			const box = e.getBoundingClientRect();
			if (!box.width && !box.height) continue;
			const ground = seen(e), open = /^(polyline|line)$/i.test(e.tagName);
			const filled = !open && cs.fill !== 'none' && !clear(cs.fill), fill = filled ? ratio(seen(e, cs.fill), ground) : null;
			if (filled) note('fill', e, cs.fill, fill);
			if (cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0 && !clear(cs.stroke)) {
				const r = ratio(seen(e, cs.stroke), ground);
				// a ring in the ground's own colour sets a filled mark apart from the line under it: it is not a mark
				if (!(r === 1 && filled)) note('stroke', e, cs.stroke, r);
			}
		} else if (e instanceof SVGTextElement) {
			if (e.textContent.trim() && e.getBoundingClientRect().width) note('word', e, cs.fill, ratio(seen(e, cs.fill), seen(e)));
		} else if (e instanceof HTMLElement) {
			if (!e.getClientRects().length) continue;
			if ([...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) note('word', e, cs.color, ratio(seen(e, cs.color), seen(e)));
			for (const pseudo of ['::before', '::after']) {
				const p = getComputedStyle(e, pseudo);
				if (/^"[^"]+"$/.test(p.content) && p.content.trim() !== '" "') note('word', e, p.color, ratio(seen(e, p.backgroundColor, p.color), seen(e, p.backgroundColor)));
			}
		}
	}
	return [...out.values()];
};
test('every play in light and in dark: each mark of a chart told from its ground, each word readable, and what is quiet named with its reason', async ({ page }) => {
	test.setTimeout(240_000);
	const bad = [], quiet = new Set();
	let measured = 0, fallen = 0, keys = 0;
	for (const scheme of ['light', 'dark']) {
		await page.emulateMedia({ colorScheme: scheme });
		for (const [path, views] of PLAYS_SEEN) {
			await page.goto('about:blank');      // a page loaded afresh
			await page.goto(path);
			await expect(page.locator('#pg-status')).toHaveText(/^Done in /, { timeout: 60_000 });
			expect(await page.evaluate(() => document.documentElement.dataset.theme), `${path} follows the system`).toBe(scheme);
			for (const v of views) {
				await page.click(`.pg-seg [data-view="${v}"]`);
				await expect(page.locator(`#pg-view-${v}`)).toBeVisible();
				const rows = await page.evaluate(seenIn, FALLEN);
				expect(rows.length, `${scheme} ${path} ${v}: marks and words to measure`).toBeGreaterThan(20);
				for (const [key, mark, same, is, line] of await page.evaluate(([view, pairs]) => pairs.map(([key, mark]) => {
					const k = getComputedStyle(document.querySelector(`#pg-view-${view} ${key}`)), line = getComputedStyle(document.querySelector(`#pg-view-${view} ${mark}`)).stroke;
					return [key, mark, k.backgroundColor === line || k.backgroundImage.includes(line), k.backgroundImage === 'none' ? k.backgroundColor : k.backgroundImage, line];
				}), [v, KEYS[`${path.split('?')[0]} ${v}`] || []])) {
					keys++;
					if (!same) bad.push(`${scheme} ${path.split('?')[0]} ${v}: the key ${key} is ${is}, and the line it stands for, ${mark}, is ${line}`);
				}
				for (const row of rows) {
					measured++;
					const let_off = row.kind !== 'word' && row.classes.find((c) => QUIET[c]);
					if (let_off) { quiet.add(let_off); continue; }
					if (row.fallen) fallen++;
					const need = row.kind !== 'word' ? 3 : row.fallen ? FALLEN_INK : row.accent && scheme === 'light' ? ACCENT_INK : 4.5;
					if (!(row.r >= need)) bad.push(`${scheme} ${path.split('?')[0]} ${v}: ${row.key} is ${row.r} to 1 (${row.colour}, ${row.n} of them), under ${need}`);
				}
			}
		}
	}
	expect(bad, bad.join('\n')).toEqual([]);
	// a name on the list of what is quiet that no play draws any more has no reason left
	expect(Object.keys(QUIET).filter((c) => !quiet.has(c)), 'every mark let off is still drawn').toEqual([]);
	expect(fallen, 'words of passages ruled out, measured in both themes').toBeGreaterThan(4);
	expect(keys, 'keys held against their lines, both themes').toBe(2 * Object.values(KEYS).flat().length);
	expect(measured, 'kinds of mark and word measured, both themes').toBeGreaterThan(600);
});
