// Learn by mistakes (/play/learn/), the playground's sixth play: each thing a visitor can do there done, and what the
// page then shows held against the same run made here from the same sources, in a real browser (the installed
// Chrome), against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as fw from '@fastwsp/fastwsp';
import { read, SHOWN } from '../../src/play/words.js';
import * as learn from '../../src/play/learn.js';
import { stripHtml, stripSays, stripAt, mistakesBy, stepSays, sumSays, mistakeSays, wordSays, movesOf, weightsRows, weightsSays, textHtml, markOf, sentenceSays, rowsHtml, testSays, answerHtml, mistakesOf, partName, TOLD_MOST, TICKS_WIDE } from '../../src/play/learn-view.js';
import { MOST, FOLDER } from '../../src/play/store.js';
import { PIECES } from '../../src/notebook/tiling.js';

const file = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const RULES = { splitter: file('public/text/lex-splitter.txt'), porter: file('public/text/lex-porter-1980.txt'), stop: file('public/text/stop-english.txt') };
const VERSION = JSON.parse(file('node_modules/@fastwsp/fastwsp/package.json')).version;
const BUILT_IN = PIECES.join('\n\n');
const HELD_MOST = 16;                               // MiB of the module's memory for the longest text; 8 measured
const DOTS_MOST = 80;                               // the curve has a dot a mistake as far as this many
const STEPS = ['LEX-SPLIT', 'LEX-PORTER', 'SEED-STREAMS', 'TEXT-GRAMMAR', 'REPAIR-PERCEPTRON', 'NET-FORWARD', 'DATA-NAIVE-BAYES', 'STAT-MCNEMAR'];
const HOLDS = { parts: true, run: true, curve: true, held: true, score: true };
const VIEWS = ['weights', 'text', 'curve', 'score'];
const SHORT = 'The text is too short to divide into parts.';
const OF_THE_TEST = 'The test is the whole run made again five times, each time without one hand of the sentences: it does not move with the mistakes above.';
const num = (n) => n.toLocaleString('en-GB');
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// markup as a reader sees it: its words
const words = (html) => flat(decode(html.replace(/<[^>]+>/g, '')));

// The play as the page's Worker runs it, run here, and counted again as the page's second Worker counts it.
function played(text, opts = {}) {
	const o = { ...learn.DEFAULTS, ...opts };
	const W = read(fw, RULES, text, undefined, learn.asks(o));
	const r = learn.run(fw, W, learn.settle(W, o));
	return { W, r, c: learn.check(W, r), X: r.k ? learn.sparse(W, r.cols, r.hand) : [], text };
}
const term = (g, word) => { const t = g.W.shown.indexOf(word); if (t < 0) throw new Error(`${word} is no term of the text`); return t; };
// the terms of a sentence, each once
const termsOf = (W, s) => new Set(Array.from(W.term.slice(W.first[s], W.first[s + 1])).filter((t) => t >= 0));

// a run is over once the frame is no longer busy, its foot says so, and the second count has answered
async function settled(page, timeout = 15000) {
	await expect(page.locator('#pg')).not.toHaveAttribute('aria-busy', 'true', { timeout });
	await expect(page.locator('#pg-status')).toHaveText(/^Done in /, { timeout });
	await expect(page.locator('#pg-answer .pg-again.ok, #pg-answer .pg-again.no')).toHaveCount(1, { timeout });
}
// a run's mistakes are played one after another once it is done: the play is at rest when its button offers it again
const rest = (page, timeout = 20000) => expect(page.locator('#pg-replay')).toHaveAttribute('aria-pressed', 'false', { timeout });
// `still`: the reader asks for no motion, so a run's mistakes all stand at once and nothing is played
async function open(page, query = '', { still = false } = {}) {
	const errors = [], hosts = new Set();
	page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	page.on('request', (r) => hosts.add(new URL(r.url()).host));
	if (still) await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/play/learn/' + query);
	await settled(page);
	return { errors, hosts, host: new URL(page.url()).host };
}
const address = (page) => Object.fromEntries(new URL(page.url()).searchParams);
// a check of what stays out of the address waits until the address would have been written
const rested = (page) => page.waitForTimeout(300);
const view = (page, v) => page.click(`.pg-seg [data-view="${v}"]`);
// every line the stepper shows is kept, from before the page's own script runs: what a play in time has shown
const watch = (page) => page.addInitScript(() => addEventListener('DOMContentLoaded', () => {
	const out = document.getElementById('pg-t-out');
	if (!out) return;
	window.stood = [out.textContent];
	new MutationObserver(() => { if (window.stood.at(-1) !== out.textContent) window.stood.push(out.textContent); }).observe(out, { childList: true, characterData: true, subtree: true });
}));
// the lines kept, without the dash that stands while a text is read
const watched = async (page) => (await page.evaluate(() => window.stood)).filter((t) => t !== '–');
const step = (page, m) => page.locator('#pg-t').fill(String(m));
const stoodAt = async (page) => +(await page.locator('#pg-t').inputValue());

// the weights' table as a page shows it, and as the run made here has it after `at` mistakes with `word` followed
const tableOn = (page) => page.locator('#pg-weights > tr').evaluateAll((trs) => trs.map((tr) => [tr.dataset.t, tr.className, tr.querySelector('th').textContent, [...tr.querySelectorAll('td.lw')].map((td) => [td.textContent, td.className]), tr.querySelector('.lw-to').textContent, tr.querySelector('.pg-pick')?.getAttribute('aria-pressed') ?? null]));
function tableOf({ W, r, X }, at, word = -1) {
	const lean = learn.leans(r);
	return weightsRows(W, r, learn.standAt(r, X, at)).map(({ t, col, cells }) => (t < 0
		? ['-1', 'lw-own', 'a part\'s own share', cells.map((x) => [x.text, x.cls]), '', null]
		: [String(t), t === word ? 'on' : '', W.shown[t], cells.map((x) => [x.text, x.cls]), lean.by[col] > 0 ? `${partName(lean.to[col])}, by ${num(lean.by[col])}` : 'no part', String(t === word)]));
}
// the strip's lanes: each one's name, its bands and its ticks
const lanesOn = (page) => page.locator('#pg-lanes .ts-row').evaluateAll((rows) => rows.map((row) => [row.className, row.querySelector('.ts-k').textContent, [...row.querySelectorAll('rect')].map((e) => [e.getAttribute('class'), e.getAttribute('x'), e.getAttribute('width')]), [...row.querySelectorAll('line')].map((e) => [e.getAttribute('class'), e.getAttribute('x1')])]));
const lanesOf = ({ W, r }, word = -1) => stripHtml(W, r, word).split('\n').map((row) => [row.match(/^<div class="([^"]*)">/)[1], decode(row.match(/<span class="ts-k">([^<]*)<\/span>/)[1]), [...row.matchAll(/<rect class="([^"]*)" x="([^"]*)" y="0" width="([^"]*)"/g)].map((m) => m.slice(1)), [...row.matchAll(/<line class="([^"]*)" x1="([^"]*)"/g)].map((m) => m.slice(1))]);
// each sentence drawn: its mark as the weights stand, the one last mistaken, the one stood at
const marksOn = (page) => page.locator('#pg-passages .ws').evaluateAll((es) => es.map((e) => [+e.dataset.s, e.className, e.dataset.says ?? null]));
function marksOf({ W, r, X }, at, cursor = -1) {
	const [, , shown] = textHtml(W, r, null), given = learn.givenAt(r, X, learn.standAt(r, X, at)), on = at > 0 ? learn.mistakeAt(r, at - 1).s : -1;
	return Array.from({ length: shown }, (_, s) => { const k = markOf(learn.partAt(r, s), given[s]); return [s, `ws${k.cls}${s === on ? ' on' : ''}${s === cursor ? ' at' : ''}`, k.says || null]; });
}
// what is read out under the view: of the word followed, of the sentence stood at in the text, of the last mistake
function readOf({ W, r, X }, shown, at, word, cursor) {
	if (!r.k) return SHORT;
	if (shown === 'score') return OF_THE_TEST;
	const st = learn.standAt(r, X, at);
	if (shown === 'text' && cursor >= 0) return sentenceSays(r, cursor, learn.givenAt(r, X, st), learn.mistakenOf(r)).join('');
	if (shown === 'weights' && word >= 0) return wordSays(W, r, word, st).join('');
	return mistakeSays(W, r, at).join('');
}
// The page's run is the run made here, as it stands after `at` of its mistakes (all of them unless said): the dials,
// the stepper and the run in a line, the answer word for word, the strip's bands and ticks and where its line stands,
// the weights cell by cell with the ones the last mistake moved, every sentence of the text marked as the weights
// have it, the curve where it is shown, the test's table, each listed word's ring, the line read out, and the second
// count holding. `word` is the term followed, and `cursor` the sentence stood at in the text.
async function same(page, want, what, { at, word = -1, cursor = -1 } = {}) {
	const { W, r, c } = want, M = mistakesOf(r), N = r.taken.length;
	if (at === undefined) at = M;
	expect(c, `${what}: the run made here holds against its own second count`).toEqual(HOLDS);
	await expect(page.locator('#pg-parts')).toHaveValue(String(r.asked));
	await expect(page.locator('#pg-order')).toHaveValue(String(r.order));
	await expect(page.locator('#pg-passes')).toHaveValue(String(r.passes));
	await expect(page.locator('#pg-t-out'), `${what}: the mistake stood at`).toHaveText(stepSays(r, at));
	await expect(page.locator('#pg-sum'), `${what}: the run in a line`).toHaveText(sumSays(r, at));
	const shown = await page.locator('#pg').getAttribute('data-view');
	await expect(page.locator('#pg-read'), `${what}: the line read out`).toHaveText(readOf(want, shown, at, word, cursor));
	const answer = answerHtml(W, r, { ok: true, ...c });
	expect(flat(await page.locator('#pg-answer').textContent()), `${what}: the answer`).toBe(words(answer));
	// what stands out in the answer is what the page made stand out: no word of a text is taken as markup
	expect(await page.locator('#pg-answer b').count(), `${what}: what stands out in the answer`).toBe((answer.match(/<b>/g) || []).length);
	// counted again in whole numbers, by a Worker that holds nothing of fastwsp's: all five hold
	await expect(page.locator('#pg-answer .pg-again.ok .pg-yes'), `${what}: the second count`).toHaveCount(5);
	await expect(page.locator('#pg-answer .pg-not')).toHaveCount(0);
	await expect(page.locator('#pg-drawn')).toHaveText(textHtml(W, r, null)[1]);
	expect(flat(await page.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' '))), `${what}: the text, word for word`).toBe(flat(W.sentences.slice(0, textHtml(W, r, null)[2]).join(' ')));
	await expect(page.locator('#pg-strip')).toHaveAttribute('aria-label', stripSays(r));
	await expect(page.locator('#pg-picked'), `${what}: the word followed`).toHaveText(word >= 0 ? W.shown[word] : 'no word yet');
	expect(flat(await page.locator('#pg-rows').textContent()), `${what}: the test's table`).toBe(words(rowsHtml(r)));
	await expect(page.locator('#pg-test-cap')).toHaveText(testSays(r));
	// each listed word: the part its weights lean to at the end, and held down where it is followed
	const lean = r.k ? learn.leans(r) : null, col = new Map(Array.from(r.cols, (t, i) => [t, i]));
	const list = await page.locator('#pg-list .pg-word').evaluateAll((bs) => bs.map((b) => [+b.dataset.t, b.getAttribute('aria-pressed'), b.querySelector('.pg-place')?.textContent ?? null]));
	const order = [...W.terms.keys()].sort((a, b) => W.count[b] - W.count[a] || a - b).slice(0, SHOWN.terms);
	expect(list, `${what}: the list's words`).toEqual(order.map((t) => { const i = col.get(t); return [t, String(t === word), lean && i !== undefined && lean.by[i] > 0 ? partName(lean.to[i]) : null]; }));
	if (!r.k) {
		// a text too short to divide: nothing to step through, no weight, no sentence marked, and said so
		await expect(page.locator('#pg-weights')).toHaveText(SHORT);
		await expect(page.locator('#pg-rows')).toHaveText('The text is too short to divide into parts: each part needs two sentences.');
		expect(await page.evaluate(() => [document.getElementById('pg-t').disabled, document.getElementById('pg-replay').disabled, document.getElementById('pg-lanes').children.length, document.getElementById('pg-strip-x').hidden, document.getElementById('pg-weights-cap').offsetParent]), `${what}: nothing to step through`).toEqual([true, true, 0, true, null]);
		expect(await marksOn(page), `${what}: the text's sentences, unmarked`).toEqual(Array.from({ length: textHtml(W, r, null)[2] }, (_, s) => [s, 'ws', null]));
		return;
	}
	expect(await page.evaluate(() => { const t = document.getElementById('pg-t'), b = document.getElementById('pg-replay'); return [t.max, t.value, t.disabled, b.disabled, b.getAttribute('aria-pressed'), b.textContent]; }), `${what}: the stepper and the play's button`).toEqual([String(M), String(at), !M, !M, 'false', 'Play the mistakes']);
	// the strip: a band a pass and a tick a mistake, under it a tick at each mistake that moved the word followed
	const lanes = await lanesOn(page);
	expect(lanes, `${what}: the strip's lanes`).toEqual(lanesOf(want, word));
	expect([lanes.length, lanes[0][2].length, lanes[0][3].length, word >= 0 ? lanes[1][3].length : 0], `${what}: a band a pass, a tick a mistake, a tick a mistake that moved the word`).toEqual([word >= 0 ? 2 : 1, r.ran, M, word >= 0 ? movesOf(W, r, word).length : 0]);
	expect(await page.locator('#pg-strip-x').evaluate((e) => [e.hidden, e.style.getPropertyValue('--at')]), `${what}: the line on the strip`).toEqual([false, String(Math.min(1, stripAt(r, at)))]);
	// the weights: a row a word, a column a part, each cell its number and its tint, ringed where the last mistake moved it
	expect(await page.locator('#pg-weights-head th').allTextContents(), `${what}: a column a part`).toEqual(['Word', ...Array.from({ length: r.k }, (_, i) => String(i + 1)), 'Leans to']);
	expect(await tableOn(page), `${what}: the weights as they stand`).toEqual(tableOf(want, at, word));
	await expect(page.locator('#pg-weights-cap')).toHaveText(weightsSays(r));
	// the text: each sentence drawn, marked where the weights as they stand give it to the wrong part
	expect(await marksOn(page), `${what}: the text's sentences`).toEqual(marksOf(want, at, cursor));
	if (shown !== 'curve') return;
	// the curve: the sentences right after each mistake, a dot each while they are few, and the ring on the one stood at
	const drawn = await page.locator('#pg-curve').evaluate((svg) => {
		const q = (s) => svg.querySelector(s), n = (s, a) => +q(s).getAttribute(a);
		return { line: q('.pg-line').getAttribute('d').slice(1).split('L').map((p) => p.split(' ').map(Number)), all: n('.pg-kline', 'y1'), none: n('.ch-axis', 'y1'), dots: svg.querySelectorAll('.gg-pt').length, cross: n('.ch-cross', 'x1'), ring: [n('.tc-ring', 'cx'), n('.tc-ring', 'cy')], cuts: (q('.tc-cut')?.getAttribute('d').match(/M/g) || []).length };
	});
	expect(drawn.line.map(([, y]) => Math.round((N * (drawn.none - y)) / (drawn.none - drawn.all))), `${what}: the curve, the sentences right after each mistake`).toEqual(Array.from(r.right));
	const passes = new Set(Array.from({ length: M }, (_, m) => r.mistakes[3 * m]));
	expect([drawn.dots, drawn.cuts], `${what}: a dot a mistake while they are few, and a line where a pass ends`).toEqual([M <= DOTS_MOST ? M + 1 : 0, Math.max(0, passes.size - 1)]);
	expect([Math.abs(drawn.ring[0] - drawn.line[at][0]) < 0.06, Math.abs(drawn.ring[1] - drawn.line[at][1]) < 0.06, drawn.cross === drawn.ring[0]], `${what}: the ring on the curve at mistake ${at}: ${JSON.stringify(drawn.ring)} against ${JSON.stringify(drawn.line[at])}`).toEqual([true, true, true]);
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
const frames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
// where a mistake's dot stands on the curve, on the screen
const dot = (page, m) => page.locator('#pg-curve').evaluate((svg, m) => { const b = svg.querySelectorAll('.gg-pt')[m].getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, m);

// a text of this test's own, a paragraph a trade: a mill on a river, a forge, a loom and a kiln
const TRADES = [
	'The river turns the mill wheel, and the mill wheel turns the stone. The stone grinds the grain the farmers bring to the mill. When the river runs low in a dry summer the wheel slows, and the miller waits for rain. Rain on the hills fills the river, and the mill grinds again.',
	'The smith lights the forge before dawn and feeds the fire with charcoal. The bellows breathe, and the fire turns from red to white. Iron goes into the fire grey and comes out glowing. The smith lays the iron on the anvil, and the hammer rings on the iron.',
	'The weaver sets the warp on the loom thread by thread. The shuttle carries the weft across the warp, and the reed beats each thread home. Cloth grows on the loom a finger at a time. The weaver cuts the cloth from the loom when the warp runs out.',
	'The potter digs clay from the bank and treads it soft. The clay is thrown on the wheel and drawn up into a pot. The pots dry on a shelf before they go into the kiln. The kiln burns for two days, and the pots come out hard.',
].join('\n\n');

test('Learn by mistakes opens on its first run from the site alone: its mistakes played one after another to the last, the run made here, counted again, its Workers closed, and the page whole before any script', async ({ page, browser }) => {
	await watch(page);
	const { errors, hosts, host } = await open(page);
	const want = played(BUILT_IN);
	const { W, r } = want, M = mistakesOf(r), N = r.taken.length;
	await rest(page);
	// the page opens on the run counted when it was built, at its last mistake; the browser's own run is then played
	// from before any mistake, a mistake at a time, to the last
	expect(await watched(page), 'the mistakes played, one after another').toEqual([stepSays(r, M), ...Array.from({ length: M + 1 }, (_, m) => stepSays(r, m))]);
	await same(page, want, 'the first run');
	expect([r.n, r.terms, r.all, r.k, r.by, Array.from(r.starts), N, M, r.ran, r.converged, r.changed, Array.from(r.right), [r.tests[0].right, r.tests[1].right, r.counted.right, r.tests[0].wins, r.tests[0].losses, r.tests[0].exact]], 'the first run, as the page\'s account of it has it').toEqual([34, 173, 173, 4, 'paragraphs', [0, 9, 18, 26], 34, 11, 2, true, 140, [9, 9, 15, 23, 27, 29, 27, 27, 32, 31, 33, 34], [31, 31, 33, 0, 2, '1/2']]);
	await expect(page.locator('#pg-read')).toHaveText('Mistake 11, pass 1. Sentence 9, of part 1, was given to part 3. Its words (bread, cool, slice, crumb, sets, steam, leaves and loaf) go up for part 1 and down for part 3.');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('After 11 mistakes the network has all 34 sentences right: pass 2 went by without a mistake, and the learning stopped there.');
	await expect(page.locator('#pg-answer')).toContainText('The test, on sentences the networks never read: the last weights have 31 of 34 right, the averaged weights 31, and counting 33. Against counting the last weights win 0 and lose 2, a split that chance alone makes with probability 1/2 (0.50): nothing here tells the two apart.');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'weights');
	await expect(page.locator('#pg-weights > tr')).toHaveCount(TOLD_MOST + 1);
	// every Worker the run started is closed: the one that held fastwsp, the one that counted again, the store's
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// what it cost, said at the foot: every call into fastwsp counted, the module's memory, where the text was
	const made = [1, 1, 1, 1, 1 + 2 * learn.FOLDS, 2 * N, learn.FOLDS, learn.WAYS.length];
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`^Done in [\\d.,]+ ms: [\\d.,]+ ms inside fastwsp over ${made.reduce((a, b) => a + b)} calls\\.$`));
	const meta = await page.locator('#pg-meta').textContent();
	expect(meta).toMatch(new RegExp(`^fastwsp ${VERSION.replace(/\./g, '\\.')}, ready in [\\d.,]+ ms · its module's memory [\\d.]+ (KiB|MiB) · the text [\\d.]+ KiB, built in · the Worker closed$`));
	const [, held, unit] = meta.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit === 'KiB' ? +held / 1024 : +held, 'the module\'s memory for the text built in, in MiB').toBeLessThan(3);
	// each step of the play ran and says how long it took: one order drawn, one network of noughts written, the
	// perceptron on the whole text and twice on the text without each hand, each sentence held out put through two
	// networks, a count a hand, and a test a network
	const steps = await stepTimes(page);
	expect(steps.map((s) => s[0])).toEqual(STEPS);
	for (const [code, ran, took] of steps) expect([code, ran, /^(\d+ calls, )?[\d.,]+ ms$/.test(took)], `${code} ran and is timed: ${took}`).toEqual([code, true, true]);
	expect(await calls(page), 'the calls each step took').toEqual(made.map(String));
	await expect.poll(() => address(page)).toEqual({});
	expect([...hosts], 'everything came from the site itself').toEqual([host]);

	// the plays lead to each other
	await expect(page.locator('.pg-play > *')).toHaveText(['The play', 'What lights up', 'Find and score', 'Ask to guess', 'Where it turns', 'Weigh the words', 'Learn by mistakes', 'Write the rules', 'Squeeze the words', 'Where it stops']);
	await page.click('.pg-play a[href="/play/weigh/"]');
	await expect(page).toHaveURL(/\/play\/weigh\/$/);
	await expect(page.locator('.pg-play strong')).toHaveText('Weigh the words');
	await page.click('.pg-play a[href="/play/learn/"]');
	await expect(page).toHaveURL(/\/play\/learn\/$/);
	await settled(page);
	await rest(page);
	await same(page, want, 'come back to from the fifth play');
	for (const from of ['/play/', '/play/find/', '/play/guess/', '/play/turns/']) {
		await page.goto(from);
		await page.click('.pg-play a[href="/play/learn/"]');
		await expect(page.locator('.pg-play strong')).toHaveText('Learn by mistakes');
		await settled(page);
	}
	expect(errors).toEqual([]);

	// with no script at all, the page already holds this run at its last mistake, and its answer, counted when the site was built
	const bare = await browser.newContext({ javaScriptEnabled: false }), still = await bare.newPage();
	await still.goto('/play/learn/');
	expect(flat(await still.locator('#pg-answer').textContent()), 'without scripts: the answer').toBe(`${words(answerHtml(W, r, { ok: true, ...want.c }))} Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.`);
	expect(await tableOn(still), 'without scripts: the weights as the last mistake left them').toEqual(tableOf(want, M));
	expect([await still.locator('#pg-view-weights').isVisible(), await still.locator('#pg-weights-cap').textContent()], 'without scripts: the weights shown, and what they are').toEqual([true, weightsSays(r)]);
	expect(await lanesOn(still), 'without scripts: the strip, a band a pass and a tick a mistake').toEqual(lanesOf(want));
	expect(await marksOn(still), 'without scripts: the text, every sentence right, the last one mistaken marked').toEqual(marksOf(want, M));
	expect(flat(await still.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' '))), 'without scripts: the text, word for word').toBe(flat(W.sentences.join(' ')));
	expect([flat(await still.locator('#pg-rows').textContent()), await still.locator('#pg-test-cap').textContent(), await still.locator('#pg-sum').textContent(), await still.locator('#pg-t-out').textContent(), await still.locator('#pg-strip').getAttribute('aria-label')], 'without scripts: the test, and the run in a line').toEqual([words(rowsHtml(r)), testSays(r), sumSays(r, M), stepSays(r, M), stripSays(r)]);
	// the dials are there before any script, and what needs one waits for it
	expect([await still.locator('#pg-parts').inputValue(), await still.locator('#pg-order').inputValue(), await still.locator('#pg-passes').inputValue(), await still.locator('#pg-t').inputValue(), await still.locator('#pg-t').isDisabled(), await still.locator('#pg-replay').isDisabled()], 'without scripts: the dials').toEqual(['4', '1', '10', String(M), true, true]);
	await expect(still.locator('#pg-status')).toHaveText('Not run yet.');
	await bare.close();
});

test('the mistakes one at a time: a link to one, the slider, the keys, the strip pressed and dragged along, the curve, played again and stopped; at each the weights, the marks on the text and the line read out', async ({ page }) => {
	const { errors } = await open(page, '?at=0');
	const want = played(BUILT_IN);
	const { W, r } = want, M = mistakesOf(r);
	// a link to before any mistake: nothing is played, every weight is nought, and every sentence goes to part 1
	await same(page, want, 'before any mistake', { at: 0 });
	await expect(page.locator('#pg-read')).toHaveText('Before any mistake. Every weight is nought, so every sum ties, and a tie goes to part 1: the 9 sentences read of part 1 are right, and no other.');
	expect(await page.locator('#pg-weights td.lw').evaluateAll((tds) => [...new Set(tds.map((td) => `${td.textContent} ${td.className}`))]), 'before any mistake every weight shown is nought').toEqual(['0 n lw z']);
	await expect.poll(() => address(page)).toEqual({ at: '0' });
	const ran = await page.locator('#pg-status').textContent();
	// the slider, a mistake at a time: the cells a mistake moved are ringed, up for the part the sentence is in and
	// down for the part it was given to, in the rows of the sentence's own words and in the parts' own shares
	for (let m = 1; m <= M; m++) {
		await step(page, m);
		await same(page, want, `mistake ${m} by the slider`, { at: m });
		const e = learn.mistakeAt(r, m - 1), its = termsOf(W, e.s), [lo, hi] = [e.own, e.chosen].sort((a, b) => a - b);
		const ringed = await page.locator('#pg-weights td.lw.up, #pg-weights td.lw.dn').evaluateAll((tds) => tds.map((td) => [+td.closest('tr').dataset.t, td.cellIndex - 1, td.classList.contains('up') ? 'up' : 'dn']));
		expect(ringed, `mistake ${m}: the cells ringed`).toEqual(tableOf(want, m).filter(([t]) => +t < 0 || its.has(+t)).flatMap(([t]) => [[+t, lo, lo === e.own ? 'up' : 'dn'], [+t, hi, hi === e.own ? 'up' : 'dn']]));
		expect(ringed.length, `mistake ${m}: some cells are ringed`).toBeGreaterThanOrEqual(2);
	}
	await expect.poll(() => address(page), 'the last mistake is where a run stands: the address says nothing of it').toEqual({});
	// a mistake can undo another: after the sixth fewer sentences are right than after the fifth
	await step(page, 5);
	await expect(page.locator('#pg-sum')).toHaveText('29 of 34 sentences right');
	await step(page, 6);
	await expect(page.locator('#pg-sum')).toHaveText('27 of 34 sentences right');
	await expect(page.locator('#pg-t-out')).toHaveText('6 of 11 · pass 1');
	await expect(page.locator('#pg-read')).toHaveText('Mistake 6, pass 1. Sentence 4, of part 1, was given to part 3. Its words (yeast, eats, sugars, flour, breathes, gas, fills, dough and 3 more) go up for part 1 and down for part 3.');
	// the keys, in the weights' place: a key a mistake, and no further than the first and the last
	await page.locator('#pg-view-weights').focus();
	for (const [key, at] of [['Home', 0], ['ArrowLeft', 0], ['ArrowRight', 1], ['ArrowRight', 2], ['End', M], ['ArrowRight', M], ['ArrowLeft', M - 1]]) {
		await page.keyboard.press(key);
		await same(page, want, `${key} in the weights`, { at });
	}
	await expect.poll(() => address(page)).toEqual({ at: String(M - 1) });
	// the strip: a press stands at the mistakes made by that place in the reading; a drag follows the pointer
	await page.locator('#pg-strip').scrollIntoViewIfNeeded();
	const lane = await page.locator('#pg-lanes .ts-cuts .ts-l').boundingBox(), y = lane.y + lane.height / 2;
	for (const [share, at] of [[0.02, 1], [0.125, 5], [0.25, 7], [0.4, 9], [0.75, M], [0, 0]]) {
		expect(mistakesBy(r, share), `the mistakes made by ${share} of the reading`).toBe(at);
		await page.mouse.click(lane.x + lane.width * share + 0.5, y);
		await same(page, want, `the strip pressed at ${share} of the reading`, { at });
	}
	await page.mouse.move(lane.x + lane.width * 0.02, y);
	await page.mouse.down();
	await page.mouse.move(lane.x + lane.width * 0.25, y, { steps: 4 });
	await same(page, want, 'dragged along the strip', { at: 7 });
	await page.mouse.move(lane.x + lane.width * 0.125, y, { steps: 3 });
	await page.mouse.up();
	await same(page, want, 'dragged back along the strip', { at: 5 });
	await page.mouse.move(lane.x + lane.width * 0.75, y, { steps: 3 });
	await same(page, want, 'the pointer moved along the strip, not held down', { at: 5 });
	await expect.poll(() => address(page)).toEqual({ at: '5' });
	// the curve: the sentences right after each mistake; a press on a dot stands at its mistake, and the keys move along
	await view(page, 'curve');
	await same(page, want, 'the curve', { at: 5 });
	await page.locator('#pg-curve').scrollIntoViewIfNeeded();
	for (const m of [8, 0, M, 6]) {
		await page.mouse.click(...(await dot(page, m)));
		await same(page, want, `the curve pressed at mistake ${m}`, { at: m });
	}
	await page.locator('#pg-view-curve').focus();
	for (const [key, at] of [['ArrowRight', 7], ['ArrowLeft', 6], ['ArrowLeft', 5], ['Home', 0], ['End', M]]) {
		await page.keyboard.press(key);
		await same(page, want, `${key} on the curve`, { at });
	}
	await expect.poll(() => address(page)).toEqual({ view: 'curve' });
	expect(await page.locator('#pg-status').textContent(), 'a step through the mistakes runs nothing').toBe(ran);
	// played again from the first: the button stops it, and it stays where it was stopped
	await view(page, 'weights');
	await page.click('#pg-replay');
	expect(await page.locator('#pg-replay').evaluate((b) => [b.textContent, b.getAttribute('aria-pressed')]), 'while it plays the button stops it').toEqual(['Stop', 'true']);
	await expect.poll(() => stoodAt(page), 'the play goes on').toBeGreaterThanOrEqual(2);
	await page.click('#pg-replay');
	const stopped = await stoodAt(page);
	expect(stopped >= 2 && stopped < M, `stopped at mistake ${stopped}`).toBe(true);
	await same(page, want, 'the play stopped', { at: stopped });
	await expect.poll(() => address(page)).toEqual({ at: String(stopped) });
	await page.waitForTimeout(700);
	expect(await stoodAt(page), 'a play stopped stays stopped').toBe(stopped);
	// a mistake stood at by hand stops the play too
	await page.click('#pg-replay');
	await expect.poll(() => stoodAt(page)).toBeGreaterThanOrEqual(1);
	await step(page, 9);
	await same(page, want, 'a mistake stood at while it plays', { at: 9 });
	await page.waitForTimeout(700);
	expect(await stoodAt(page), 'the play does not go on from under the hand').toBe(9);
	// and played to the end, it rests at the last mistake
	await page.click('#pg-replay');
	await rest(page);
	await same(page, want, 'played to the end');
	await expect.poll(() => address(page)).toEqual({});
	expect(await page.locator('#pg-status').textContent(), 'the play runs nothing').toBe(ran);

	// a link carries the dials, the view and the mistake stood at
	await page.goto('/play/learn/?parts=8&order=3&passes=2&view=text&at=5');
	await settled(page);
	const eight = played(BUILT_IN, { parts: 8, order: 3, passes: 2 });
	await same(page, eight, 'a link to a run and a mistake of it', { at: 5 });
	expect([eight.r.k, eight.r.by, Array.from(eight.r.starts), mistakesOf(eight.r), eight.r.ran, eight.r.converged, eight.r.changed, eight.r.right.at(-1)], 'eight parts, cut sentence by sentence, and two passes are not enough').toEqual([8, 'sentences', [0, 4, 9, 13, 17, 21, 26, 30], 28, 2, false, 331, 31]);
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'text');
	await expect(page.locator('#pg-read')).toHaveText('Mistake 5, pass 1. Sentence 28, of part 7, was given to part 8. Its words (stones, hold, place, weight, way and laid) go up for part 7 and down for part 8.');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('After 28 mistakes in 2 passes the network still has 3 of 34 sentences wrong: it was given no more passes.');
	await expect.poll(() => address(page)).toEqual({ parts: '8', order: '3', passes: '2', view: 'text', at: '5' });
	// a mistake past the run's last is its last
	await page.goto('/play/learn/?at=999');
	await settled(page);
	await same(page, want, 'a link to a mistake past the last');
	await expect.poll(() => address(page)).toEqual({});
	// what a link asks for that the play does not offer is the play's own: the dials as they begin, the mistakes played
	await page.goto('/play/learn/?parts=5&order=99&passes=3&view=nowhere&at=-2');
	await settled(page);
	await rest(page);
	await same(page, want, 'a link that asks for what is not offered');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'weights');
	await expect.poll(() => address(page)).toEqual({});
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('a word followed through the mistakes: its lane on the strip, its row, its weights read out as they stand; the text marked as the weights have it, a sentence stood at and taken to its next mistake; the parts, the order and the passes', async ({ page }) => {
	await watch(page);
	const { errors } = await open(page, '', { still: true });
	let want = played(BUILT_IN);
	const { W, r } = want, M = mistakesOf(r);
	// a reader who asks for no motion is shown no play: the run stands at its last mistake at once, and the stepper
	// has shown no other
	await same(page, want, 'no motion asked for');
	await page.waitForTimeout(700);
	expect([...new Set(await watched(page))], 'no mistake before the last is shown to a reader who asks for no motion').toEqual([stepSays(r, M)]);
	expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), 'the page is asked for no motion').toBe(true);
	// a word pressed in the list is followed: named over the picture, a lane of its own on the strip, its row marked
	const day = term(want, 'day'), loaf = term(want, 'loaf'), tides = term(want, 'tides');
	await page.click(`#pg-list .pg-word[data-t="${day}"]`);
	await same(page, want, 'a word followed from the list', { word: day });
	await expect(page.locator('#pg-read')).toHaveText('day. As the weights stand: part 1 −1, part 2 +3, part 3 −1, part 4 −1. 3 mistakes moved it, and at the end it leans to part 2 by 4.');
	// its lane: a tick under each of the three mistakes that moved it
	const ticks = await page.locator('#pg-lanes').evaluate((l) => [[...l.querySelectorAll('.ts-cuts line')].map((e) => e.getAttribute('x1')), [...l.querySelectorAll('.ts-word line')].map((e) => e.getAttribute('x1')), l.querySelector('.ts-word .ts-k').textContent]);
	expect([movesOf(W, r, day), ticks[1], ticks[2]], 'the mistakes that moved the word, each under its own tick').toEqual([[0, 4, 6], [0, 4, 6].map((m) => ticks[0][m]), 'day']);
	// stepped through the mistakes, its weights are read out as they stand
	for (const [m, now] of [[0, 'part 1 0, part 2 0, part 3 0, part 4 0'], [1, 'part 1 −1, part 2 +1, part 3 0, part 4 0'], [5, 'part 1 −1, part 2 +1, part 3 +1, part 4 −1'], [7, 'part 1 −1, part 2 +3, part 3 −1, part 4 −1']]) {
		await step(page, m);
		await expect(page.locator('#pg-read')).toHaveText(`day. As the weights stand: ${now}. 3 mistakes moved it, and at the end it leans to part 2 by 4.`);
		await same(page, want, `the word followed, after mistake ${m}`, { at: m, word: day });
	}
	// a word followed is never in the address
	await rested(page);
	expect(await address(page), 'the mistake stood at is in the address, the word followed is not').toEqual({ at: '7' });
	// in the other views the line read out is the mistake's, and the word stays followed
	await view(page, 'curve');
	await same(page, want, 'the word followed, on the curve', { at: 7, word: day });
	await expect(page.locator('#pg-read')).toHaveText(mistakeSays(W, r, 7).join(''));
	await view(page, 'weights');
	// pressed again it is let go; a word pressed in the table is followed, and another takes its place
	await page.click(`#pg-list .pg-word[data-t="${day}"]`);
	await same(page, want, 'the word let go', { at: 7 });
	await page.click(`#pg-weights .pg-pick[data-t="${loaf}"]`);
	await same(page, want, 'a word followed from the table', { at: 7, word: loaf });
	await page.click(`#pg-weights .pg-pick[data-t="${tides}"]`);
	await same(page, want, 'another word followed in its place', { at: 7, word: tides });
	expect([movesOf(W, r, loaf), movesOf(W, r, tides)], 'the mistakes that moved the two').toEqual([[3, 10], [0]]);
	// a word found with the box over the list and taken with Enter is followed too
	await page.fill('#pg-find', 'honey');
	await page.press('#pg-find', 'Enter');
	await page.fill('#pg-find', '');
	const honey = term(want, 'honey');
	await same(page, want, 'a word found and taken with Enter', { at: 7, word: honey });
	await page.click(`#pg-weights .pg-pick[data-t="${honey}"]`);
	await same(page, want, 'let go from the table', { at: 7 });

	// the text: before any mistake every sentence outside part 1 is marked, each with the part the weights give it
	await view(page, 'text');
	await step(page, 0);
	await same(page, want, 'the text before any mistake', { at: 0 });
	const tags = await page.locator('#pg-passages .ws.no').evaluateAll((es) => es.map((e) => [+e.dataset.s, getComputedStyle(e, '::before').content, getComputedStyle(e, '::after').content]));
	expect(tags, 'what the weights say of a sentence stands before it, drawn by the stylesheet from the mark').toEqual(Array.from({ length: 25 }, (_, i) => [9 + i, '"→ part 1"', 'none']));
	// a sentence pressed is stood at, and what the run and the test make of it is read out: nothing moves
	await page.click('#pg-passages .ws[data-s="12"]');
	await same(page, want, 'a sentence stood at', { at: 0, cursor: 12 });
	await expect(page.locator('#pg-read')).toHaveText('Sentence 13, of part 2. As the weights stand it goes to part 1: wrong. The run was mistaken about it once. In the test, a network that never read it has it right, and counting has it right.');
	// pressed again, the play goes to the mistake made on it: the first of the run
	await page.click('#pg-passages .ws[data-s="12"]');
	await same(page, want, 'the mistake made on the sentence', { at: 1, cursor: 12 });
	await expect(page.locator('#pg-read')).toHaveText('Sentence 13, of part 2. As the weights stand it goes to its own part. The run was mistaken about it once. In the test, a network that never read it has it right, and counting has it right.');
	await expect.poll(() => address(page)).toEqual({ view: 'text', at: '1' });
	// a sentence the run was never mistaken about takes the play nowhere; the weights as they stand may still have it
	// wrong, where it was read only after later mistakes had put it right
	await page.click('#pg-passages .ws[data-s="0"]');
	await page.click('#pg-passages .ws[data-s="0"]');
	await same(page, want, 'a sentence never mistaken, pressed twice', { at: 1, cursor: 0 });
	await expect(page.locator('#pg-read')).toHaveText('Sentence 1, of part 1. As the weights stand it goes to part 2: wrong. The run was never mistaken about it. In the test, a network that never read it has it right, and counting has it right.');
	// the keys: from sentence to sentence, and Enter to the mistake made on the one stood at
	await page.locator('#pg-view-text').focus();
	for (const [key, cursor] of [['ArrowRight', 1], ['ArrowDown', 2], ['ArrowLeft', 1], ['End', 33], ['ArrowRight', 33], ['Home', 0], ['ArrowUp', 0], ['ArrowRight', 1], ['ArrowRight', 2], ['ArrowRight', 3]]) {
		await page.keyboard.press(key);
		await same(page, want, `${key} in the text`, { at: 1, cursor });
	}
	await page.keyboard.press('Enter');
	await same(page, want, 'Enter on a sentence: the mistake made on it', { at: 6, cursor: 3 });
	expect(learn.mistakeAt(r, 5).s, 'the sixth mistake is made on sentence 4').toBe(3);
	// the sentence the test has wrong either way says so
	await page.click('#pg-passages .ws[data-s="19"]');
	await expect(page.locator('#pg-read')).toHaveText('Sentence 20, of part 3. As the weights stand it goes to its own part. The run was mistaken about it once. In the test, a network that never read it has it wrong, for part 4, and counting has it wrong, for part 2.');

	// the dials: each is another run, standing at its last mistake; the sentence stood at stays, and so does a word followed
	await view(page, 'weights');
	await page.click(`#pg-list .pg-word[data-t="${day}"]`);
	await page.selectOption('#pg-parts', '8');
	await settled(page);
	want = played(BUILT_IN, { parts: 8 });
	await same(page, want, 'eight parts', { word: day, cursor: 19 });
	expect([want.r.k, want.r.by, mistakesOf(want.r), want.r.ran, want.r.converged, want.r.tests[0].right, want.r.counted.right], 'eight parts, cut inside the paragraphs: more mistakes, a pass more, and half the test wrong').toEqual([8, 'sentences', 28, 3, true, 18, 19]);
	await expect(page.locator('#pg-status')).toHaveText(/over 90 calls\.$/);
	await expect.poll(() => address(page)).toEqual({ parts: '8' });
	await page.selectOption('#pg-parts', '4');
	await settled(page);
	await page.selectOption('#pg-order', '5');
	await settled(page);
	want = played(BUILT_IN, { order: 5 });
	await same(page, want, 'the fifth order', { word: day, cursor: 19 });
	expect([mistakesOf(want.r), want.r.ran, want.r.converged, want.r.changed, want.r.tests[0].right, want.r.counted.right, want.r.tests[0].exact], 'another order, another record: twelve mistakes over two passes').toEqual([12, 3, true, 165, 29, 32, '1/4']);
	await page.selectOption('#pg-order', '1');
	await settled(page);
	// one pass: every sentence right at its end, and no pass to show it
	await page.selectOption('#pg-passes', '1');
	await settled(page);
	want = played(BUILT_IN, { passes: 1 });
	await same(page, want, 'one pass', { word: day, cursor: 19 });
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('After 11 mistakes in 1 pass the network has all 34 sentences right, and was given no pass more to show it.');
	await view(page, 'score');
	await same(page, want, 'one pass, the test', { word: day, cursor: 19 });
	await expect(page.locator('#pg-read')).toHaveText(OF_THE_TEST);
	expect(await page.locator('#pg-rows tr').evaluateAll((trs) => trs.map((tr) => [tr.dataset.way, ...[...tr.children].map((c) => c.textContent)])), 'the test\'s table: the two networks learned, and counting').toEqual([['last', 'Learned: the last weights', '31', '3', '0 : 2', '1/2 (0.50)'], ['mean', 'Learned: the averaged weights', '29', '5', '0 : 4', '1/8 (0.13)'], ['counted', 'Counted: naive Bayes', '33', '1', '–', '–']]);
	await expect.poll(() => address(page)).toEqual({ passes: '1', view: 'score' });
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('a text of the visitor\'s own is learned in the browser: kept there, nothing of it and no word followed in the address, fewer parts where it is short, none where it is too short, and its marks its words', async ({ page }) => {
	const { errors, hosts, host } = await open(page, '?at=3', { still: true });
	expect(await kept(page), 'nothing kept before a text is loaded').toEqual({});
	await page.click(`#pg-list .pg-word[data-t="${term(played(BUILT_IN), 'day')}"]`);
	await expect(page.locator('#pg-picked')).toHaveText('day');
	// a word followed and a mistake stood at on the text built in are not carried to another text
	await load(page, 'trades.txt', TRADES);
	await settled(page);
	let want = played(TRADES);
	await same(page, want, 'a text of the visitor\'s own');
	expect([want.r.n, want.r.terms, want.r.k, want.r.by, Array.from(want.r.starts), mistakesOf(want.r), want.r.ran, want.r.converged, want.r.changed, Array.from(want.r.right), [want.r.tests[0].right, want.r.tests[1].right, want.r.counted.right, want.r.tests[0].exact]], 'four paragraphs, four parts: eight mistakes over two passes, and counting ahead on the sentences held out').toEqual([16, 71, 4, 'paragraphs', [0, 4, 8, 12], 8, 3, true, 105, [4, 4, 5, 8, 13, 15, 15, 15, 16], [12, 14, 16, '1/8']]);
	expect(await kept(page), 'the text is kept in the browser\'s private file system').toEqual({ 'trades.txt': TRADES });
	await expect(page.locator('#pg-meta')).toContainText('read from the private file system');
	await rested(page);
	expect(await address(page), 'nothing of the text in the address').toEqual({});
	// a word of it followed, and a mistake stood at: the mistake's number may stand in the address, the word does not
	const iron = term(want, 'iron');
	await page.click(`#pg-list .pg-word[data-t="${iron}"]`);
	await same(page, want, 'a word of the visitor\'s text followed', { word: iron });
	await expect(page.locator('#pg-read')).toHaveText('iron. As the weights stand: part 1 0, part 2 +2, part 3 −2, part 4 0. 1 mistake moved it, and at the end it leans to part 2 by 2.');
	await step(page, 3);
	await same(page, want, 'a mistake of the visitor\'s text stood at', { at: 3, word: iron });
	await view(page, 'text');
	await page.click('#pg-passages .ws[data-s="5"]');
	await same(page, want, 'a sentence of the visitor\'s text stood at', { at: 3, word: iron, cursor: 5 });
	await rested(page);
	expect(await address(page), 'the mistake and the view, and no more').toEqual({ view: 'text', at: '3' });
	expect(page.url(), 'no word of the visitor\'s text in the address').not.toMatch(/iron|smith|loom|forge|word/i);
	// another text chosen is another run: no word followed, no sentence stood at
	await page.selectOption('#pg-text', '');
	await settled(page);
	await same(page, played(BUILT_IN), 'the text built in, chosen again');
	await view(page, 'weights');

	// a text of five sentences has two parts, not the four asked for, and the page says so
	const few = 'The tide comes in over the sand. The tide goes out again. The moon pulls the sea. A wall stands on the hill. Stones lie on stones along the wall.';
	await load(page, 'few.txt', few);
	await settled(page);
	want = played(few);
	await same(page, want, 'a text of five sentences');
	expect([want.r.n, want.r.k, want.r.asked, want.r.by, Array.from(want.r.starts), mistakesOf(want.r), want.r.tests.map((x) => [x.right, x.wins, x.losses])]).toEqual([5, 2, 4, 'sentences', [0, 3], 2, [[5, 0, 0], [3, 0, 2]]]);
	await expect(page.locator('#pg-answer')).toContainText('The text is divided into 2 parts, not the 4 asked for: a part needs two sentences, cut at even places, sentence by sentence.');
	await expect(page.locator('#pg-answer')).toContainText('The last weights and counting are right and wrong on the very same sentences: nothing here tells the two apart.');
	await expect(page.locator('#pg-parts')).toHaveValue('4');
	// a text too short to divide into parts is said to be, in every view, and nothing in it is stepped through or followed
	const short = 'One sentence here. And a second one. A third to end.';
	await load(page, 'short.txt', short);
	await settled(page);
	want = played(short);
	expect([want.r.n, want.r.k, want.r.tests, mistakesOf(want.r)]).toEqual([3, 0, null, 0]);
	await same(page, want, 'a text too short to divide');
	await expect(page.locator('#pg-sum')).toHaveText('too short to divide');
	await expect(page.locator('#pg-t-out')).toHaveText('nothing to learn');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('The text is 3 sentences: too short to divide into parts. Each part needs two sentences. Load a longer text.');
	for (const v of VIEWS) {
		await view(page, v);
		await expect(page.locator('#pg-read')).toHaveText(SHORT);
		await page.locator(`#pg-view-${v}`).press('ArrowRight');
		await page.locator(`#pg-view-${v}`).press('Enter');
	}
	expect([await page.locator('#pg-curve').isVisible(), await page.locator('#pg-curve-none').textContent(), await page.locator('#pg-curve-cap').isVisible()], 'no curve of a text too short').toEqual([false, SHORT, false]);
	await view(page, 'text');
	await page.click('#pg-passages .ws[data-s="1"]');
	await page.click('#pg-passages .ws[data-s="1"]');
	await page.click('#pg-list .pg-word >> nth=0');
	await same(page, want, 'a text too short to divide, its sentences, its words and its keys pressed');
	await view(page, 'weights');

	// a text's own marks are its words: nothing in it is taken as markup, in the table, the text, the strip, the answer or the title
	const odd = `A <b>bold</b> tide & the "moon" <img src=x onerror="document.title=1"> rise over the sea. The <i>tide</i> turns <script>document.title=2</script> twice a day. The moon pulls the tide & the sea follows.\n\nNo tide here, only a <u>wall</u> of stones laid dry. One stone on two & two on one. A cope of stones on edge along the top of the wall.`;
	await load(page, 'odd.txt', odd);
	await settled(page);
	want = played(odd);
	await same(page, want, 'a text holding marks of its own');
	expect([want.r.n, want.r.k, want.r.by, Array.from(want.r.starts), mistakesOf(want.r), want.r.converged]).toEqual([6, 3, 'sentences', [0, 2, 4], 6, true]);
	// a mark of the text followed as the word it is: named over the picture and on its lane
	const script = term(want, 'script');
	await page.click(`#pg-weights .pg-pick[data-t="${script}"]`);
	await same(page, want, 'a mark of the text followed', { word: script });
	expect([await page.locator('#pg-picked').textContent(), await page.locator('#pg-lanes .ts-word .ts-k').textContent()], 'the mark is a word, over the picture and on its lane').toEqual(['script', 'script']);
	await step(page, 1);
	await view(page, 'text');
	await same(page, want, 'its text, marks and all, after its first mistake', { at: 1, word: script });
	await expect(page.locator('#pg-read')).toHaveText('Mistake 1, pass 1. Sentence 6, of part 3, was given to part 1. Its words (cope, stones, edge, top and wall) go up for part 3 and down for part 1.');
	for (const v of VIEWS) await view(page, v);
	expect(await page.locator(':is(#pg-view-weights, #pg-view-text, #pg-view-curve, #pg-view-score, #pg-answer, #pg-read, #pg-list, #pg-picked, #pg-lanes) :is(img, u, i, script, b:not(.wp-h b, #pg-read b, #pg-answer b))').count(), 'elements made of the text\'s marks').toBe(0);
	expect(await page.title()).toMatch(/^Learn by mistakes/);
	await rested(page);
	expect(await address(page)).toEqual({ view: 'score', at: '1' });

	// the next visit: the texts are still kept; the page opens on the text built in
	await page.goto('/play/learn/');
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

test('a text near the most the playground takes: learned from a part of itself, every mistake kept and counted again, its mistakes played in strides, the text drawn in part with what is not read set back, the module\'s memory small', async ({ page }) => {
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
	await rest(page);
	await load(page, 'long.txt', text);
	await settled(page, 180000);
	// the play, with motion allowed: its 816 mistakes are played in strides, and it rests at the last within a few seconds
	await rest(page, 30000);
	let want = played(text);
	const { W, r } = want, M = mistakesOf(r), N = r.taken.length;
	expect([r.n, r.all, r.terms, r.k, r.by, N, M, r.ran, r.converged, r.right[M], [r.tests[0].right, r.tests[1].right, r.counted.right, r.tests[0].wins, r.tests[0].losses]], 'its sentences by the thousand, read in part: 398 of them and its 300 commonest terms, ten passes and not settled, and counting ahead on the sentences held out').toEqual([15691, 5842, learn.MOST.terms, 4, 'paragraphs', 398, 816, 10, false, 357, [186, 197, 216, 21, 51]]);
	await same(page, want, 'a text of 1.9 million characters');
	await expect(page.locator('#pg-answer')).toContainText('Of its 15,691 sentences the play reads 398, each part\'s share of them, in the order of their draws by a network of one layer that starts at nought: 300 inputs, the commonest of the text\'s 5,842 terms, and 4 outputs.');
	await expect(page.locator('#pg-answer')).toContainText('Against counting the last weights win 21 and lose 51, a split that chance alone makes with probability 0.0005: the two differ.');
	// the module's memory for the whole run stays small beside the text
	const whole = await page.locator('#pg-meta').textContent();
	const [, held, unit] = whole.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit, whole).toBe('MiB');
	expect(+held, `the module's memory for 1.9 million characters, in MiB: ${whole}`).toBeLessThan(HELD_MOST);
	// a tick a mistake on the strip, drawn thin where they are many; the text drawn as far as its 400th sentence, and
	// said so, with the sentences the play does not read set back
	expect([M > TICKS_WIDE, await page.locator('#pg-lanes .ts-cuts.ts-many line.ts-c').count()], 'a long run\'s ticks are thin').toEqual([true, M]);
	expect(await page.locator('#pg-passages .ws').count()).toBe(SHOWN.sentences);
	await expect(page.locator('#pg-drawn')).toHaveText(`The first ${num(SHOWN.sentences)} of the text's ${num(r.n)} sentences are drawn.`);
	const off = Array.from({ length: SHOWN.sentences }, (_, s) => s).filter((s) => r.hand[s] === learn.OUT);
	expect([off.length > 300, await page.locator('#pg-passages .ws.off').count()], 'most of the sentences drawn are not read, and set back').toEqual([true, off.length]);
	await view(page, 'text');
	await page.click(`#pg-passages .ws[data-s="${off[0]}"]`);
	await expect(page.locator('#pg-read')).toHaveText(`Sentence ${off[0] + 1}, of part 1. The play does not read it: a long text is learned from 400 of its sentences.`);
	// a mistake of it stood at, on the curve: a line with no dots, since the mistakes are many
	await view(page, 'curve');
	await step(page, 400);
	await same(page, want, 'the long text at its 400th mistake', { at: 400, cursor: off[0] });
	// a word followed: the first of the table's rows
	await view(page, 'weights');
	const first = +(await page.locator('#pg-weights .pg-pick').first().getAttribute('data-t'));
	await page.click(`#pg-weights .pg-pick[data-t="${first}"]`);
	await same(page, want, 'a word of the long text followed', { at: 400, word: first, cursor: off[0] });
	await rested(page);
	expect(await address(page), 'the mistake stood at, and nothing of the text').toEqual({ at: '400' });
	// played again from the first, in strides: it rests at the last
	const begun = Date.now();
	await page.click('#pg-replay');
	await rest(page, 30000);
	expect(Date.now() - begun, 'the play of 816 mistakes, in ms').toBeLessThan(15000);
	await same(page, want, 'the long text, played to the end', { word: first, cursor: off[0] });
	// eight parts and twenty passes: the most the dials ask of it, and the module's memory still small
	await page.selectOption('#pg-parts', '8');
	await settled(page, 180000);
	await rest(page, 30000);
	await page.selectOption('#pg-passes', '20');
	await settled(page, 180000);
	await rest(page, 30000);
	want = played(text, { parts: 8, passes: 20 });
	expect([want.r.k, want.r.taken.length, mistakesOf(want.r), want.r.ran, want.r.converged], 'eight parts and twenty passes').toEqual([8, 396, 1669, 20, false]);
	await same(page, want, 'the long text, eight parts and twenty passes', { word: first, cursor: off[0] });
	const most = (await page.locator('#pg-meta').textContent()).match(/memory ([\d.]+) (KiB|MiB)/);
	expect(most[2] === 'KiB' ? +most[1] / 1024 : +most[1], 'the module\'s memory for the most the dials ask, in MiB').toBeLessThan(HELD_MOST);
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(await kept(page)).toEqual({});
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('Learn by mistakes at every width: nothing past the screen or its own frame, each part where it belongs, every view with room, the stepper and its line whole, every part\'s column in the table, its buttons large enough for a finger', async ({ page }) => {
	const { errors } = await open(page, '?parts=8&at=20');
	await page.click('#pg-weights .pg-pick >> nth=0');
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
				const shown = document.getElementById(`pg-view-${v}`), inside = box(shown), row = box(pg.querySelector('.pg-learning'));
				const lane = box(pg.querySelector('#pg-lanes .ts-l')), x = box(document.getElementById('pg-strip-x')), curve = document.getElementById('pg-curve');
				return {
					page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					parts: Object.fromEntries(['.pg-bar', '.pg-words', '.pg-stage', '.pg-found', '.pg-maths', '.pg-foot'].map((s) => [s, part(s)])),
					spills: [...pg.querySelectorAll('.pg-bar > *, .pg-stage-head > *, .pg-learning > *, .pg-ctl-t > *, .ts, .ts-row > *, .pg-seg > *, .pg-view, .pg-found, .pg-maths, .pg-words, .pg-answer p, .pg-steps > li, .pg-read')].filter((e) => e.offsetParent && out(e) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} ${e.textContent.slice(0, 12)} by ${out(e).toFixed(1)}`),
					inner: [...shown.querySelectorAll('p, table, svg, section')].filter((e) => e.offsetParent && out(e, inside) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} by ${out(e, inside).toFixed(1)}`).slice(0, 4),
					formulas: [...pg.querySelectorAll('.pg-maths .f-m')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length,
					view: { w: Math.round(inside.width), h: Math.round(inside.height), across: shown.scrollWidth - shown.clientWidth },
					buttons: [...pg.querySelectorAll('#pg-replay, .pg-stage-head .pg-seg button')].map((b) => [b.textContent, Math.round(box(b).width), Math.round(box(b).height)]),
					// the stepper: its slider wide enough to drag, what it stands at on one line, and none of the row's parts over another
					slider: Math.round(box(document.getElementById('pg-t')).width), out: Math.round(box(document.getElementById('pg-t-out')).height),
					over: [...pg.querySelectorAll('#pg-replay, #pg-t, #pg-t-out, #pg-sum')].flatMap((a, i, all) => all.slice(i + 1).filter((b) => box(a).left < box(b).right - 0.5 && box(b).left < box(a).right - 0.5 && box(a).top < box(b).bottom - 0.5 && box(b).top < box(a).bottom - 0.5).map((b) => `${a.id} over ${b.id}`)),
					row: [row.left >= frame.left - 0.5, row.right <= frame.right + 0.5],
					// the strip: its lanes wide enough to press, the word's lane under the passes', and its line inside them
					strip: { lane: Math.round(lane.width), lanes: pg.querySelectorAll('#pg-lanes .ts-l').length, x: x.left >= lane.left - 1.5 && x.left <= lane.right + 1.5 },
					seg: [...pg.querySelectorAll('.pg-stage-head .pg-seg button')].map((b) => [b.innerText.trim(), Math.round(box(b).height), Math.round(box(b).top)]),
					// the weights: a column a part, every number whole, the last column where there is room for it
					table: v !== 'weights' ? null : { cols: shown.querySelectorAll('thead th.n').length, cut: [...shown.querySelectorAll('td.lw')].filter((td) => td.scrollWidth > td.clientWidth + 1).length, narrow: Math.min(...[...shown.querySelectorAll('tbody tr:first-child td.lw')].map((td) => box(td).width)), wide: [...shown.querySelectorAll('th.pg-wide')].filter((th) => th.offsetParent).length, name: [...shown.querySelectorAll('tbody th')].filter((th) => th.scrollWidth > th.clientWidth + 1).length },
					score: v !== 'score' ? null : { rows: shown.querySelectorAll('tbody tr').length, wide: [...shown.querySelectorAll('th.pg-wide')].filter((th) => th.offsetParent).length },
					curve: v !== 'curve' ? null : { drawn: curve.viewBox.baseVal.width, shown: Math.round(box(curve).width), tall: Math.round(box(curve).height), labels: [...curve.querySelectorAll('text')].filter((t) => box(t).left < box(curve).left - 0.5 || box(t).right > box(curve).right + 0.5).length, cap: box(document.getElementById('pg-curve-cap')).height },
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
			expect([m.slider >= 148, m.out < 30, m.over, m.row], `${at}: the stepper: a slider ${m.slider} wide, what it stands at ${m.out} high, nothing over another, the row inside the frame`).toEqual([true, true, [], [true, true]]);
			expect([m.strip.lane >= 150, m.strip.lanes, m.strip.x], `${at}: the strip's lanes are ${m.strip.lane} wide, two of them, its line inside`).toEqual([true, 2, true]);
			// the four views are named on one line; on the narrowest screens without their article
			expect(m.seg.map((s) => s[0]), `${at}: the views' names`).toEqual(width <= 360 ? VIEWS : VIEWS.map((n) => `the ${n}`));
			expect([m.seg.every((s) => s[1] < 34), new Set(m.seg.map((s) => s[2])).size], `${at}: the views' names on one line, none broken: ${m.seg}`).toEqual([true, 1]);
			if (m.table) {
				expect([m.table.cols, m.table.cut, m.table.name, m.table.narrow >= 20], `${at}: eight columns, a part each, the narrowest ${m.table.narrow.toFixed(1)} wide, no number and no word cut`).toEqual([8, 0, 0, true]);
				expect(m.table.wide > 0, `${at}: the part a word leans to has a column where the table has room`).toBe(m.view.w > 560);
			}
			if (m.score) expect([m.score.rows, m.score.wide > 0], `${at}: the test's three rows, the wins and losses where there is room`).toEqual([3, m.view.w > 560]);
			if (m.curve) {
				expect(Math.abs(m.curve.drawn - m.curve.shown), `${at}: the curve is drawn ${m.curve.drawn} wide and shown ${m.curve.shown} wide`).toBeLessThanOrEqual(1);
				expect([m.curve.labels, m.curve.tall >= 200, m.curve.cap > 10], `${at}: the curve's names inside it, ${m.curve.tall} high, and said what it is`).toEqual([0, true, true]);
			}
			if (m.marks) for (const h of m.marks) expect(h >= 18, `${at}: a sentence to press is ${h} high`).toBe(true);
			if (v === 'text') expect(m.tags, `${at}: a marked sentence begins inside the text's place`).toBe(0);
			// where each part stands: three columns on a wide screen, two on a middling one, one on a phone
			const p = m.parts, left = (a, b) => p[a].x + p[a].w <= p[b].x + 1, above = (a, b) => p[a].y + p[a].h <= p[b].y + 1;
			if (width > 1180) expect([left('.pg-words', '.pg-stage'), left('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths'), above('.pg-bar', '.pg-stage')], `${at}: words, stage, then what it found over the steps`).toEqual([true, true, true, true]);
			else if (width > 760) expect([left('.pg-words', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths')], `${at}: words beside the stage, what it found and the steps below`).toEqual([true, true, true]);
			else expect([above('.pg-bar', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-words'), above('.pg-words', '.pg-maths'), above('.pg-maths', '.pg-foot')], `${at}: one column, the stage first`).toEqual([true, true, true, true, true]);
		}
	}
	expect(errors).toEqual([]);
});

// The page follows the system's theme. In each, a weight reads against its tint at every depth, the ring round a
// weight the last mistake moved is told from the cell it is on, the keys under the table are the colours they stand
// for, a tick on the strip is told from the band it lies on, and what the weights say of a sentence reads on its tag.
test('Learn by mistakes in light and in dark: a weight readable on every depth of its tint, the rings told from their cells, the keys the colours they stand for, the strip\'s ticks told from its bands, the tags on the text readable', async ({ page }) => {
	const bad = [], seen = [];
	for (const scheme of ['light', 'dark']) {
		await page.emulateMedia({ colorScheme: scheme });
		await page.goto('about:blank');      // a page loaded afresh
		await open(page, '?at=6');
		expect(await page.evaluate(() => document.documentElement.dataset.theme), 'the page follows the system').toBe(scheme);
		await page.click('#pg-weights .pg-pick >> nth=0');
		const m = await page.evaluate(() => {
			// a colour as it is seen: every ground under it laid down in turn, the furthest first
			const seen = (e, ...over) => {
				const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), chain = [];
				for (let a = e; a; a = a.parentElement) chain.unshift(getComputedStyle(a).backgroundColor);
				x.canvas.width = x.canvas.height = 1;
				x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1);
				for (const c of [...chain, ...over]) { x.fillStyle = c; x.fillRect(0, 0, 1, 1); }
				return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3);
			};
			const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
			const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
			const q = (sel) => document.querySelector(sel), css = (e, p, pseudo) => getComputedStyle(e, pseudo)[p];
			// a cell of the table given each tint and each ring in turn, and measured as it is then drawn
			const cell = q('#pg-weights td.lw'), was = cell.className, tints = {}, rings = {};
			cell.style.transition = 'none';
			for (const k of ['z', 'p1', 'p2', 'p3', 'p4', 'm1', 'm2', 'm3', 'm4']) {
				cell.className = `n lw ${k}`;
				tints[k] = ratio(seen(cell, css(cell, 'color')), seen(cell));
				for (const way of ['up', 'dn']) { cell.className = `n lw ${k} ${way}`; rings[`${k} ${way}`] = [ratio(seen(cell, css(cell, 'outlineColor')), seen(cell)), css(cell, 'outlineStyle'), ratio(seen(cell, css(cell, 'color')), seen(cell))]; }
			}
			// the deepest tints are told from the table's own ground, and from each other
			cell.className = 'n lw p4';
			const p4 = seen(cell), p4bg = css(cell, 'backgroundColor');
			cell.className = 'n lw m4';
			const m4 = seen(cell), m4bg = css(cell, 'backgroundColor');
			cell.className = 'n lw up';
			const up = [css(cell, 'outlineColor'), css(cell, 'outlineStyle')];
			cell.className = 'n lw dn';
			const dn = [css(cell, 'outlineColor'), css(cell, 'outlineStyle')];
			cell.className = 'n lw z';
			const ground = seen(cell);
			cell.className = was;
			cell.style.transition = '';
			const key = (k) => { const e = q(`#pg-view-weights .pg-key.${k}`); return [css(e, 'backgroundColor'), css(e, 'outlineColor'), css(e, 'outlineStyle')]; };
			// the strip: a tick against the band it lies on, the word's ticks against their lane, the line across both
			const tick = q('#pg-lanes .ts-c'), band = (k) => seen(tick, css(q(`#pg-lanes .ts-${k}`), 'fill')), wtick = q('#pg-lanes .ts-w'), line = q('#pg-strip-x');
			const pick = q('#pg-weights .pg-pick[aria-pressed="true"]'), chip = q('#pg-picked .pt.on');
			return {
				tints, rings, apart: [ratio(p4, ground), ratio(m4, ground)], differ: p4bg !== m4bg,
				keys: { p: key('lk-p')[0] === p4bg, m: key('lk-m')[0] === m4bg, up: key('lk-up').slice(1).join() === up.join(), dn: key('lk-dn').slice(1).join() === dn.join() },
				ticks: [ratio(seen(tick, css(tick, 'stroke')), band('a')), ratio(seen(tick, css(tick, 'stroke')), band('b')), ratio(seen(wtick, css(wtick, 'stroke')), seen(wtick)), ratio(seen(line, css(line, 'borderLeftColor')), seen(line))],
				followed: [ratio(seen(pick, css(pick, 'color')), seen(pick)), ratio(seen(chip, css(chip, 'color')), seen(chip))],
				lean: ratio(seen(q('#pg-weights .lw-to'), css(q('#pg-weights .lw-to'), 'color')), seen(q('#pg-weights .lw-to'))),
			};
		});
		for (const [k, c] of Object.entries(m.tints)) if (!(c >= 4.5)) bad.push(`${scheme}: a weight on the tint ${k} is ${c} to 1`);
		for (const [k, [ring, style, word]] of Object.entries(m.rings)) {
			if (!(ring >= 3)) bad.push(`${scheme}: the ring ${k} is ${ring} to 1 against its cell`);
			if (!(word >= 4.5)) bad.push(`${scheme}: a weight ringed on ${k} is ${word} to 1`);
			// up and down are told apart without their colour: a whole line and a dashed one
			if (style !== (k.endsWith('up') ? 'solid' : 'dashed')) bad.push(`${scheme}: the ring ${k} is ${style}`);
		}
		// towards a part and away from it are two colours, and the number's sign says which without them
		if (!m.differ) bad.push(`${scheme}: the tint towards a part and the tint away from it are one colour`);
		for (const [k, ok] of Object.entries(m.keys)) if (!ok) bad.push(`${scheme}: the key ${k} is not the colour it stands for`);
		m.ticks.forEach((c, i) => { if (!(c >= 3)) bad.push(`${scheme}: ${['a tick on a pass\'s band', 'a tick on the next pass\'s band', 'a tick of the word followed', 'the line across the strip'][i]} is ${c} to 1`); });
		m.followed.forEach((c, i) => { if (!(c >= 4.5)) bad.push(`${scheme}: ${['the word followed, in the table', 'the word followed, over the picture'][i]} is ${c} to 1`); });
		if (!(m.lean >= 4.5)) bad.push(`${scheme}: the part a word leans to is ${m.lean} to 1`);
		// the text: what the weights say of a sentence, on its tag; a sentence the play would not read, set back and still read
		await view(page, 'text');
		await expect(page.locator('#pg-passages .ws.no').first()).toBeVisible();
		const t = await page.evaluate(() => {
			const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
			x.canvas.width = x.canvas.height = 1;
			const seen = (e, ...over) => { const chain = []; for (let a = e; a; a = a.parentElement) chain.unshift(getComputedStyle(a).backgroundColor); x.fillStyle = '#fff'; x.fillRect(0, 0, 1, 1); for (const c of [...chain, ...over]) { x.fillStyle = c; x.fillRect(0, 0, 1, 1); } return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3); };
			const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
			const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
			const no = document.querySelector('#pg-passages .ws.no'), tag = getComputedStyle(no, '::before'), plain = document.querySelector('#pg-passages .ws:not(.no):not(.on)');
			const was = plain.className;
			plain.className = 'ws off';
			const off = ratio(seen(plain, getComputedStyle(plain).color), seen(plain));
			plain.className = was;
			return { tag: ratio(seen(no, tag.backgroundColor, tag.color), seen(no, tag.backgroundColor)), ground: ratio(seen(no, tag.backgroundColor), seen(no)), off, n: document.querySelectorAll('#pg-passages .ws.no').length };
		});
		if (!(t.tag >= 4.5)) bad.push(`${scheme}: the part on a sentence's tag is ${t.tag} to 1`);
		if (!(t.ground >= 3)) bad.push(`${scheme}: a sentence's tag is ${t.ground} to 1 against the text's ground`);
		if (!(t.off >= 4.5)) bad.push(`${scheme}: a sentence the play does not read is ${t.off} to 1`);
		expect(t.n, `${scheme}: sentences marked after the sixth mistake`).toBe(7);
		seen.push(`${scheme}: ${JSON.stringify(m)} ${JSON.stringify(t)}`);
	}
	expect(bad, `${bad.join('\n')}\n${seen.join('\n')}`).toEqual([]);
});
