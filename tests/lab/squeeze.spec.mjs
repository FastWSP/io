// Squeeze the words (/play/squeeze/), the playground's eighth play: each thing a visitor can do there done, and what the
// page then shows held against the same run made here from the same sources, in a real browser (the installed
// Chrome), against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as fw from '@fastwsp/fastwsp';
import { read, SHOWN } from '../../src/play/words.js';
import * as squeeze from '../../src/play/squeeze.js';
import { gridHtml, gridSays, gridLabel, slotSays, wordSays, textHtml, markOf, sentenceSays, rowsHtml, curveSays, levelSays, ladderHtml, wordsHtml, viewSays, answerHtml, sumSays, slotsSay, depthOf, NONE, GRID_MOST } from '../../src/play/squeeze-view.js';
import { MOST, FOLDER } from '../../src/play/store.js';
import { PIECES } from '../../src/notebook/tiling.js';

const file = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const RULES = { splitter: file('public/text/lex-splitter.txt'), porter: file('public/text/lex-porter-1980.txt'), stop: file('public/text/stop-english.txt') };
const VERSION = JSON.parse(file('node_modules/@fastwsp/fastwsp/package.json')).version;
const BUILT_IN = PIECES.join('\n\n');
const HELD_MOST = 16;                               // MiB of the module's memory for the longest text; 7 measured
const STEPS = ['LEX-SPLIT', 'LEX-PORTER', 'SEED-STREAMS', 'LEX-HASHING', 'DATA-NAIVE-BAYES', 'STAT-SELECTIVE', 'STAT-MCNEMAR', 'TEXT-GRAMMAR', 'NET-FORWARD', 'NET-REJECT-OPTION'];
const HOLDS = { parts: true, hash: true, weights: true, answers: true, score: true, view: true };
const SHORT = 'The text is too short to divide into parts.';
const num = (n) => n.toLocaleString('en-GB');
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// markup as a reader sees it: its words
const words = (html) => flat(decode(html.replace(/<[^>]+>/g, '')));
// the calls into fastwsp a run takes, step by step, for a text squeezed into so many numbers of slots: two to read
// the text, a deal, every word hashed once and each number of slots filled and its sentences' slots found, a network
// a number of slots and one for every word its own, each scored and the pairs of them counted, the exact test a
// number of slots, and the sentence in view written out, put through and answered by each network
const CALLS = (L) => [1, 1, 1, 1 + 2 * L, L + 1, 2 * L + 1, L, L + 1, L + 1, L + 1];
// and those one sentence weighed alone takes: its slots at each number of slots, and each network's answer
const CALLS_AGAIN = (L) => 4 * L + 3;

// The play as the page's Worker runs it, run here, and counted again as the page's second Worker counts it.
function played(text, opts = {}) {
	const o = { ...squeeze.DEFAULTS, ...opts };
	const W = read(fw, RULES, text, undefined, squeeze.asks(o));
	const r = squeeze.run(fw, W, squeeze.settle(W, o));
	return { W, r, c: squeeze.check(W, r), text };
}
const term = (g, word) => { const t = g.W.shown.indexOf(word); if (t < 0) throw new Error(`${word} is no term of the text`); return t; };
// a level of a run read, as the page reads it
const readAt = (g, slots) => squeeze.reading(g.W, g.r, squeeze.levelOf(g.r, slots));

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
	await page.goto('/play/squeeze/' + query);
	await settled(page);
	return { errors, hosts, host: new URL(page.url()).host };
}
const address = (page) => Object.fromEntries(new URL(page.url()).searchParams);
// a check of what stays out of the address waits until the address would have been written
const rested = (page) => page.waitForTimeout(300);
// The page's run is the run made here: the dials and the slider, the run in a line, the answer word for word, the
// slots a square each with the one stood at, every sentence of the text marked with what the squeeze did to it, the
// table of every number of slots, the sentence in view up its ladder and word by word, each listed word's slot, and
// the second count holding. `slots` is the number of slots asked for, `at` the slot stood at, `word` the word
// followed (which says what slot is stood at), and `cursor` the sentence stood at in the text.
async function same(page, want, what, { slots = squeeze.DEFAULTS.slots, at = -1, word = -1, cursor = -1 } = {}) {
	const { W, r, c } = want;
	expect(c, `${what}: the run made here holds against its own second count`).toEqual(HOLDS);
	await expect(page.locator('#pg-parts')).toHaveValue(String(r.asked));
	await expect(page.locator('#pg-way')).toHaveValue(String(r.way));
	const i = r.k ? squeeze.levelOf(r, slots) : 0, R = r.k ? squeeze.reading(W, r, i) : null;
	await expect(page.locator('#pg-sum'), `${what}: the run in a line`).toHaveText(sumSays(r, i));
	await expect(page.locator('#pg-what'), `${what}: what the network is squeezed into`).toHaveText(r.k ? slotsSay(R.slots) : 'nothing');
	const answer = answerHtml(W, r, R, i, { ok: true, ...c });
	expect(flat(await page.locator('#pg-answer').textContent()), `${what}: the answer`).toBe(words(answer));
	// what stands out in the answer is what the page made stand out: no word of a text is taken as markup
	expect(await page.locator('#pg-answer b').count(), `${what}: what stands out in the answer`).toBe((answer.match(/<b>/g) || []).length);
	// counted again in whole numbers, by a Worker that holds nothing of fastwsp's: all six hold
	await expect(page.locator('#pg-answer .pg-again.ok .pg-yes'), `${what}: the second count`).toHaveCount(6);
	await expect(page.locator('#pg-answer .pg-not')).toHaveCount(0);
	const [, drawn, shown] = textHtml(W, r, i);
	await expect(page.locator('#pg-drawn')).toHaveText(drawn);
	expect(flat(await page.locator('#pg-rows').textContent()), `${what}: the table of every number of slots`).toBe(words(rowsHtml(r, i)));
	const list = await page.locator('#pg-list .pg-word').evaluateAll((bs) => bs.map((b) => [+b.dataset.t, b.getAttribute('aria-pressed'), b.querySelector('.pg-place')?.textContent ?? null]));
	const order = [...W.terms.keys()].sort((a, b) => W.count[b] - W.count[a] || a - b).slice(0, SHOWN.terms);
	if (!r.k) {
		// a text too short to divide: no slots, no sentence marked, nothing in view, no word with a slot, and said so
		await expect(page.locator('#pg-slots')).toBeDisabled();
		await expect(page.locator('#pg-slots-out')).toHaveText('–');
		await expect(page.locator('#pg-grid')).toHaveText(words(NONE));
		await expect(page.locator('#pg-grid-cap')).toHaveText('');
		expect(await page.locator('#pg-passages .ws').evaluateAll((es) => es.map((e) => [+e.dataset.s, e.className, e.dataset.says ?? null])), `${what}: the text's sentences, unmarked`).toEqual(Array.from({ length: shown }, (_, s) => [s, 'ws', null]));
		expect([await page.locator('#pg-ladder > li').count(), await page.locator('#pg-walk tr').count(), await page.locator('#pg-walk-cap').textContent()], `${what}: no sentence in view`).toEqual([0, 0, SHORT]);
		expect(list, `${what}: the list's words, none with a slot`).toEqual(order.map((t) => [t, 'false', null]));
		return;
	}
	// the slider stands at the number of slots shown: the one asked for, or the most the text has under it
	await expect(page.locator('#pg-slots')).toBeEnabled();
	await expect(page.locator('#pg-slots')).toHaveValue(String(i));
	await expect(page.locator('#pg-slots')).toHaveAttribute('max', String(r.levels.length - 1));
	await expect(page.locator('#pg-slots-out')).toHaveText(num(R.slots));
	// the slots: a square each as far as the grid draws, the number of words in it, its tint, and the one stood at
	const on = word >= 0 ? squeeze.slotIn(r.low[word], R.slots) : at;
	const cells = await page.locator('#pg-grid .sq-c').evaluateAll((es) => es.map((e) => [e.className.replace(' hot', ''), e.dataset.j, e.textContent]));
	expect(cells, `${what}: the slots, a square each`).toEqual([...gridHtml(r, R, on).matchAll(/<li class="([^"]+)" data-j="(\d+)">([^<]*)<\/li>/g)].map((m) => m.slice(1)));
	expect([cells.length, cells.reduce((a, cell) => a + Number(cell[2].replace(/,/g, '') || 0), 0) === r.terms || R.slots > GRID_MOST], `${what}: a square a slot, and between them every word of the text`).toEqual([Math.min(R.slots, GRID_MOST), true]);
	expect(await page.locator('#pg-grid .sq-grid').evaluate((g) => [g.className, g.dataset.slots]), `${what}: the grid`).toEqual([R.slots > 256 ? 'sq-grid dense' : 'sq-grid', String(R.slots)]);
	await expect(page.locator('#pg-grid')).toHaveAttribute('aria-label', gridLabel(r, R));
	await expect(page.locator('#pg-grid-cap')).toHaveText(gridSays(r, R));
	// the text: each sentence drawn, marked with what the squeeze did to it, the one in view, the one stood at. The part
	// a sentence is of is counted here, from where the parts begin: the last part that begins at it or before it.
	const partOf = (s) => Array.from(r.starts).filter((first) => first <= s).length - 1;
	const marks = await page.locator('#pg-passages .ws').evaluateAll((es) => es.map((e) => [+e.dataset.s, e.className, e.dataset.says ?? null]));
	expect(marks, `${what}: the text's sentences`).toEqual(Array.from({ length: shown }, (_, s) => { const m = markOf(partOf(s), r.at[i].to[s], r.own.to[s]); return [s, `ws${m.cls}${s === r.view.s ? ' on' : ''}${s === cursor ? ' at' : ''}`, m.says || null]; }));
	expect(await page.locator('#pg-rows tr.hot').evaluateAll((trs) => trs.map((tr) => tr.dataset.level)), `${what}: the row of the slots shown`).toEqual([String(i)]);
	expect(await page.locator('#pg-rows .pg-pick[aria-pressed="true"]').evaluateAll((bs) => bs.map((b) => b.textContent)), `${what}: the number pressed in the table`).toEqual([num(R.slots)]);
	// the sentence in view: its answer up the numbers of slots, and its counted words a row each
	expect(await page.locator('#pg-ladder').innerHTML(), `${what}: the sentence's answers, a step a number of slots`).toBe(ladderHtml(r, r.view, i));
	expect(flat(await page.locator('#pg-walk').textContent()), `${what}: the sentence word by word`).toBe(words(wordsHtml(W, r, R, r.view, i)));
	await expect(page.locator('#pg-walk-cap')).toHaveText(viewSays(r, r.view, i));
	// each listed word: the slot it falls in, and the one followed held down
	expect(list, `${what}: the list's words`).toEqual(order.map((t) => [t, String(t === word), num(squeeze.slotIn(r.low[t], R.slots))]));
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
const view = (page, v) => page.click(`.pg-seg [data-view="${v}"]`);
const readOut = (page) => page.locator('#pg-read');
const cell = (page, j) => page.locator(`#pg-grid .sq-c[data-j="${j}"]`);
// a slot pointed at: the pointer comes to it by moving, as a pointer does
async function point(page, j) {
	await cell(page, j).scrollIntoViewIfNeeded();
	const b = await cell(page, j).boundingBox();
	await page.mouse.move(b.x + b.width / 2 - 3, b.y + b.height / 2);
	await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
}
// the slots moved by the slider, to the level of a number of slots
const slide = (page, g, slots) => page.locator('#pg-slots').fill(String(g.r.levels.indexOf(slots)));
// a sentence of the text pressed twice: stood at, then put in view and weighed alone
async function weighed(page, s, timeout = 15000) {
	await page.click(`#pg-passages .ws[data-s="${s}"]`);
	await page.click(`#pg-passages .ws[data-s="${s}"]`);
	await settled(page, timeout);
}
// what is read out of a sentence of the text
const sentenceRead = (g, slots, s) => `${sentenceSays(g.r, squeeze.levelOf(g.r, slots), s).join('')} ${s === g.r.view.s ? 'It is the sentence in view: “the sentence” shows it slot by slot.' : 'Press it again, or Enter, to see it slot by slot.'}`;
// the curve as it is drawn: its line, its points, the line of every word its own, the axis, the mark of the slots shown
const curve = (page) => page.locator('#pg-curve').evaluate((svg) => {
	const n = (sel, a) => +svg.querySelector(sel).getAttribute(a);
	return {
		line: svg.querySelector('.pg-line')?.getAttribute('d').slice(1).split('L').map((p) => p.split(' ').map(Number)) ?? [], dots: [...svg.querySelectorAll('.gg-pt')].map((d) => [+d.getAttribute('cx'), +d.getAttribute('cy')]),
		own: n('.pg-kline', 'y1'), none: n('.ch-axis', 'y1'), cross: n('.ch-cross', 'x1'), ring: [n('.tc-ring', 'cx'), n('.tc-ring', 'cy')], label: svg.getAttribute('aria-label'), says: [...svg.querySelectorAll('text')].map((t) => t.textContent),
	};
});
// the curve is the run's: a point a number of slots, as high as the sentences it has right, and the slots shown marked
async function curveIs(page, g, slots, what) {
	const { r } = g, i = squeeze.levelOf(r, slots), c = await curve(page);
	expect([c.dots.length, c.line.length, c.label], `${what}: a point a number of slots`).toEqual([r.at.length, r.at.length > 1 ? r.at.length : 0, curveSays(r)]);
	const per = (c.none - c.own) / r.own.right;
	expect(c.dots.map(([, y]) => Math.round((c.none - y) / per)), `${what}: each point as high as its sentences right, against every word its own`).toEqual(r.at.map((x) => x.right));
	expect(c.dots.every(([x], l) => l === 0 || x > c.dots[l - 1][0]), `${what}: the points from fewest slots to most`).toBe(true);
	expect([c.cross, ...c.ring].map((v) => Math.round(v * 10)), `${what}: the slots shown are marked on the curve`).toEqual([c.dots[i][0], ...c.dots[i]].map((v) => Math.round(v * 10)));
	expect([c.says.includes(`every word its own: ${num(r.own.right)}`), c.says.includes('slots'), c.says.includes(num(r.levels.at(-1)))], `${what}: the curve's words`).toEqual([true, true, true]);
	await expect(readOut(page)).toHaveText(levelSays(r, i).join(''));
}
const dot = (page, l) => page.locator('#pg-curve').evaluate((svg, l) => { const b = svg.querySelectorAll('.gg-pt')[l].getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, l);

// a text of this test's own, a paragraph a trade: a mill on a river, a forge, a loom and a kiln
const TRADES = [
	'The river turns the mill wheel, and the mill wheel turns the stone. The stone grinds the grain the farmers bring to the mill. When the river runs low in a dry summer the wheel slows, and the miller waits for rain. Rain on the hills fills the river, and the mill grinds again.',
	'The smith lights the forge before dawn and feeds the fire with charcoal. The bellows breathe, and the fire turns from red to white. Iron goes into the fire grey and comes out glowing. The smith lays the iron on the anvil, and the hammer rings on the iron.',
	'The weaver sets the warp on the loom thread by thread. The shuttle carries the weft across the warp, and the reed beats each thread home. Cloth grows on the loom a finger at a time. The weaver cuts the cloth from the loom when the warp runs out.',
	'The potter digs clay from the bank and treads it soft. The clay is thrown on the wheel and drawn up into a pot. The pots dry on a shelf before they go into the kiln. The kiln burns for two days, and the pots come out hard.',
].join('\n\n');

test('Squeeze the words opens on its first run from the site alone: the run made here, counted again, its Workers closed, and the page whole before any script', async ({ page, browser }) => {
	const { errors, hosts, host } = await open(page);
	const want = played(BUILT_IN);
	const { W, r } = want, L = r.levels.length;
	await same(page, want, 'the first run');
	expect([r.n, r.terms, r.k, r.by, Array.from(r.starts), r.levels, r.at.map((x) => x.right), [r.own.right, r.own.wrong, r.own.none], r.at.map((x) => [x.losses, x.wins]), r.view.s], 'the first run, as the page\'s account of it has it')
		.toEqual([34, 173, 4, 'paragraphs', [0, 9, 18, 26], [2, 4, 8, 16, 32, 64, 128, 256], [6, 13, 19, 15, 22, 26, 29, 31], [33, 1, 0], [[27, 0], [20, 0], [14, 0], [19, 1], [11, 0], [8, 1], [5, 1], [2, 0]], 0]);
	await expect(readOut(page)).toHaveText('Point at a slot, or press one, to read which words share it. Press a word in the list of words to find its slot.');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'slots');
	// what the page says of this run, word for word
	await expect(page.locator('#pg-sum')).toHaveText('26 of 34 sentences right · every word its own: 33');
	expect(await page.locator('#pg-answer p').evaluateAll((ps) => ps.map((p) => p.textContent)), 'the answer, word for word').toEqual([
		'Squeezed into 64 slots, the network gives 26 of 34 sentences to their own part. With every word its own weight it gives 33. It has 260 weights, against 696.',
		'173 words in 64 slots: 57 hold a word, the fullest 9, and in 38 of them words that lean to different parts meet. 98 of the words fall in a slot that leans the way they lean on their own; 75 are outweighed in theirs.',
		'Sentence by sentence against every word its own, the squeeze loses 8 and wins 1. Were the squeeze to make no difference, a split that uneven would come about with chance 5/128 (0.04): the test tells the two networks apart.',
		'Sentence 1 is of part 1. Squeezed into 64 slots, the network counted without it gives it to part 1, 6.65 bits ahead of part 2: right. With every word its own: part 1, right.',
		'The text is divided into 4 parts, cut at its paragraph breaks nearest the even places: sentences 1 to 9, sentences 10 to 18, sentences 19 to 26 and sentences 27 to 34. The test: the sentences are dealt into 5 hands, and each is answered by a network counted without its hand. A lead the rounding could have made is no answer.',
		'Counted again in whole numbers, with nothing of fastwsp\'s: ✓ the parts, the deal and each part\'s counts, ✓ every word\'s hash and every slot\'s words, ✓ every weight of every network, ✓ every sentence\'s answer at every number of slots, ✓ the squeeze against every word its own, ✓ the sentence weighed.',
	]);
	// each square's tint is its slot's lean in bits, by the steps the caption keys: under half a bit, half a bit or more, one bit, two
	const R64 = readAt(want, 64), tint = (j) => { const b = R64.slot.by[j] / 2 ** r.f; return !R64.of[j].length ? 'e' : b >= 2 ? 'b4' : b >= 1 ? 'b3' : b >= 0.5 ? 'b2' : 'b1'; };
	const tints = await page.locator('#pg-grid .sq-c').evaluateAll((es) => es.map((e) => e.className.split(' ')[1]));
	expect(tints, 'each square tinted by its slot\'s lean').toEqual(Array.from({ length: 64 }, (_, j) => tint(j)));
	expect(['b1', 'b2', 'b3', 'b4', 'e'].map((c) => tints.filter((x) => x === c).length), 'the squares of each tint, and the empty ones').toEqual([17, 15, 21, 4, 7]);
	await expect(page.locator('#pg-view-slots .pg-cap').nth(1)).toContainText('under half a bit, half a bit or more, one bit, two.');
	await expect(page.locator('#pg-grid .sq-c.on, #pg-grid .sq-c.hot')).toHaveCount(0);
	// what the squeeze did to a sentence is no word of the text: the stylesheet draws it from the mark
	const says = (s) => page.locator(`#pg-passages .ws[data-s="${s}"]`).evaluate((e) => getComputedStyle(e, '::after').content);
	await view(page, 'text');
	await expect(page.locator('#pg-passages .ws[data-s="19"]')).toBeVisible();
	expect([await says(5), await says(19), await says(1), flat(await page.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' ')))], 'a sentence lost and the one won say so, and the text read is the text').toEqual(['"lost → part 4"', '"won"', 'none', flat(W.sentences.join(' '))]);
	await view(page, 'slots');
	// every Worker the run started is closed: the one that held fastwsp, the one that counted again, the store's
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// what it cost, said at the foot: every call into fastwsp counted, the module's memory, where the text was
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`^Done in [\\d.,]+ ms: [\\d.,]+ ms inside fastwsp over ${CALLS(L).reduce((a, b) => a + b)} calls\\.$`));
	const meta = await page.locator('#pg-meta').textContent();
	expect(meta).toMatch(new RegExp(`^fastwsp ${VERSION.replace(/\./g, '\\.')}, ready in [\\d.,]+ ms · its module's memory [\\d.]+ (KiB|MiB) · the text [\\d.]+ KiB, built in · the Worker closed$`));
	const [, held, unit] = meta.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit === 'KiB' ? +held / 1024 : +held, 'the module\'s memory for the text built in, in MiB').toBeLessThan(3);
	// each step of the play ran and says how long it took, in the order the play takes them
	const steps = await stepTimes(page);
	expect(steps.map((s) => s[0])).toEqual(STEPS);
	for (const [code, ran, took] of steps) expect([code, ran, /^(\d+ calls, )?[\d.,]+ ms$/.test(took)], `${code} ran and is timed: ${took}`).toEqual([code, true, true]);
	expect(await calls(page), 'the calls each step took').toEqual(CALLS(L).map(String));
	await expect.poll(() => address(page)).toEqual({});
	expect([...hosts], 'everything came from the site itself').toEqual([host]);

	// the plays lead to each other
	await expect(page.locator('.pg-play > *')).toHaveText(['The play', 'What lights up', 'Find and score', 'Ask to guess', 'Where it turns', 'Weigh the words', 'Learn by mistakes', 'Write the rules', 'Squeeze the words', 'Where it stops']);
	await expect(page.locator('.pg-play strong')).toHaveText('Squeeze the words');
	await page.click('.pg-play a[href="/play/weigh/"]');
	await expect(page).toHaveURL(/\/play\/weigh\/$/);
	await expect(page.locator('.pg-play strong')).toHaveText('Weigh the words');
	await page.click('.pg-play a[href="/play/squeeze/"]');
	await expect(page).toHaveURL(/\/play\/squeeze\/$/);
	await settled(page);
	await same(page, want, 'come back to from the fifth play');
	for (const from of ['/play/', '/play/learn/', '/play/rules/']) {
		await page.goto(from);
		await page.click('.pg-play a[href="/play/squeeze/"]');
		await expect(page.locator('.pg-play strong')).toHaveText('Squeeze the words');
		await settled(page);
	}
	expect(errors).toEqual([]);

	// with no script at all, the page already holds this run and its answer, counted when the site was built
	const bare = await browser.newContext({ javaScriptEnabled: false }), still = await bare.newPage();
	await still.goto('/play/squeeze/');
	const i = squeeze.levelOf(r, squeeze.DEFAULTS.slots), R = readAt(want, squeeze.DEFAULTS.slots);
	expect(flat(await still.locator('#pg-answer').textContent()), 'without scripts: the answer').toBe(`${words(answerHtml(W, r, R, i, { ok: true, ...want.c }))} Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.`);
	expect(await still.locator('#pg-grid .sq-c').evaluateAll((es) => es.map((e) => [e.className, e.dataset.j, e.textContent])), 'without scripts: the slots, a square each').toEqual([...gridHtml(r, R).matchAll(/<li class="([^"]+)" data-j="(\d+)">([^<]*)<\/li>/g)].map((m) => m.slice(1)));
	expect([await still.locator('#pg-view-slots').isVisible(), await still.locator('#pg-grid-cap').textContent(), await still.locator('#pg-grid').getAttribute('aria-label')], 'without scripts: the slots shown and said').toEqual([true, gridSays(r, R), gridLabel(r, R)]);
	expect(flat(await still.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' '))), 'without scripts: the text, word for word').toBe(flat(W.sentences.join(' ')));
	expect(await still.locator('#pg-passages .ws:not([class="ws"])').evaluateAll((es) => es.map((e) => [+e.dataset.s, e.className, e.dataset.says ?? null])), 'without scripts: the sentence in view, and those the squeeze lost and won')
		.toEqual([[0, 'ws on', null], [5, 'ws no', 'lost → part 4'], [6, 'ws no', 'lost → part 4'], [7, 'ws no', 'lost → part 3'], [9, 'ws no', 'lost → part 4'], [13, 'ws no', 'lost → part 1'], [19, 'ws won', 'won'], [20, 'ws no', 'lost → part 2'], [23, 'ws no', 'lost → part 2'], [25, 'ws no', 'lost → part 1']]);
	expect([flat(await still.locator('#pg-rows').textContent()), await still.locator('#pg-ladder').innerHTML(), flat(await still.locator('#pg-walk').textContent()), await still.locator('#pg-walk-cap').textContent(), await still.locator('#pg-sum').textContent(), await still.locator('#pg-curve').getAttribute('aria-label')], 'without scripts: the table, the sentence in view and the run in a line')
		.toEqual([words(rowsHtml(r, i)), ladderHtml(r, r.view, i), words(wordsHtml(W, r, R, r.view, i)), viewSays(r, r.view, i), sumSays(r, i), curveSays(r)]);
	// the dials and the slider are there before any script
	await expect(still.locator('#pg-parts')).toHaveValue('4');
	await expect(still.locator('#pg-way')).toHaveValue('1');
	await expect(still.locator('#pg-slots')).toHaveValue(String(i));
	await expect(still.locator('#pg-slots-out')).toHaveText('64');
	await expect(still.locator('#pg-status')).toHaveText('Not run yet.');
	await bare.close();
});

test('the slots: one pointed at or pressed is read out with the words that share it, the keys move from slot to slot, a word is followed from slot to slot as the slots change, and a move of the slots runs nothing', async ({ page }) => {
	const { errors } = await open(page);
	const want = played(BUILT_IN), { W, r } = want, tide = term(want, 'tides');
	const ran = await page.locator('#pg-status').textContent();
	// a slot pointed at is read out and outlined; the one stood at is not moved by it
	await point(page, 49);
	await expect(readOut(page)).toHaveText(slotSays(W, r, readAt(want, 64), 49).join(''));
	await expect(readOut(page)).toHaveText('Slot 49 holds 5 words: tides (2), dances (3), slice (1), new (2) and edge (4). It leans to part 2 by 1.63 bits: 2 of its 5 words lean that way on their own.');
	expect([await page.locator('#pg-read b').textContent(), await page.locator('#pg-grid .sq-c.hot').evaluateAll((es) => es.map((e) => e.dataset.j)), await page.locator('#pg-grid .sq-c.on').count()], 'the slot pointed at is named and outlined, and none is stood at').toEqual(['Slot 49', ['49'], 0]);
	await point(page, 22);
	await expect(readOut(page)).toHaveText('Slot 22 is empty: none of the text\'s 173 words falls in it.');
	await expect(cell(page, 22)).toHaveClass('sq-c e hot');
	// the keys, with no slot stood at: an arrow comes to the first
	await page.locator('#pg-view-slots').focus();
	await page.keyboard.press('ArrowDown');
	await same(page, want, 'an arrow key, no slot stood at', { at: 0 });
	await expect(readOut(page)).toHaveText(slotSays(W, r, readAt(want, 64), 0).join(''));
	// a slot pressed is stood at, and the keys go on from it: a key a slot, a row up or down as the squares are drawn
	await cell(page, 49).click();
	await same(page, want, 'a slot pressed', { at: 49 });
	await expect(readOut(page)).toHaveText(slotSays(W, r, readAt(want, 64), 49).join(''));
	const row = await page.evaluate(() => { const cs = [...document.querySelectorAll('#pg-grid .sq-c')]; return cs.filter((c) => c.offsetTop === cs[0].offsetTop).length; });
	expect([8, 16], `a row of the slots is ${row} squares`).toContain(row);
	await page.locator('#pg-view-slots').focus();
	for (const [key, to] of [['ArrowRight', 50], ['ArrowUp', 50 - row], ['ArrowDown', 50], ['ArrowLeft', 49], ['End', 63], ['ArrowRight', 63], ['ArrowDown', 63], ['Home', 0], ['ArrowLeft', 0], ['ArrowUp', 0], ['ArrowDown', row]]) {
		await page.keyboard.press(key);
		await expect(page.locator('#pg-grid .sq-c.on'), `${key} comes to slot ${to}`).toHaveAttribute('data-j', String(to));
		await expect(readOut(page)).toHaveText(slotSays(W, r, readAt(want, 64), to).join(''));
	}
	await same(page, want, 'the keys, slot by slot', { at: row });
	await rested(page);
	expect(await address(page), 'a slot stood at is not in the address').toEqual({});
	// a slot stood at that fewer slots no longer have is the one it folds onto
	await cell(page, 49).click();
	await slide(page, want, 32);
	await same(page, want, 'the slot stood at, folded onto its half', { slots: 32, at: 17 });
	await expect(readOut(page)).toHaveText(slotSays(W, r, readAt(want, 32), 17).join(''));
	await slide(page, want, 64);
	await same(page, want, 'more slots again: the slot stood at stays where it folded to', { at: 17 });

	// a word pressed in the list is followed: its slot is the one stood at, and what is hashed for it is read out
	await page.click(`#pg-list .pg-word[data-t="${tide}"]`);
	await same(page, want, 'a word followed', { word: tide });
	await expect(readOut(page)).toHaveText(wordSays(W, r, readAt(want, 64), tide).join(''));
	await expect(readOut(page)).toHaveText('“tides” is hashed as tide: 1e6b89ef2eb27931. Its last 6 bits, 110001, are 49: slot 49, which holds 5 words: tides (2), dances (3), slice (1), new (2) and edge (4). It leans to part 2 by 1.63 bits: 2 of its 5 words lean that way on their own.');
	await expect.poll(() => address(page)).toEqual({ word: 'tides' });
	// the slots moved by the slider's own keys: one bit fewer is read of the word's hash, and it is in another slot
	await page.locator('#pg-slots').focus();
	await page.keyboard.press('ArrowLeft');
	await same(page, want, 'the slots moved to 32, the word followed', { slots: 32, word: tide });
	await expect(readOut(page)).toHaveText('“tides” is hashed as tide: 1e6b89ef2eb27931. Its last 5 bits, 10001, are 17: slot 17, which holds 8 words: tides (2), ocean (2), dances (3), drinks (1), slice (1), new (2), drones (3) and edge (4). It leans to part 2 by 1.44 bits: 3 of its 8 words lean that way on their own.');
	await expect.poll(() => address(page)).toEqual({ word: 'tides', slots: '32' });
	await page.keyboard.press('Home');
	await same(page, want, 'two slots, the word followed', { slots: 2, word: tide });
	await expect(readOut(page)).toHaveText(wordSays(W, r, readAt(want, 2), tide).join(''));
	await expect(readOut(page)).toContainText('Its last bit, 1, is 1: slot 1, which holds 94 words: two (4), tides (2), wall (4), loaf (1), flour (1), sets (4), day (2), hive (3) and 86 more.');
	await page.keyboard.press('End');
	await same(page, want, 'the most slots, the word followed', { slots: 256, word: tide });
	await expect(readOut(page)).toContainText('Its last 8 bits, 00110001, are 49: slot 49, which holds 2 words: tides (2) and new (2). It leans to part 2 by 3.27 bits: all its words lean that way on their own.');
	await expect.poll(() => address(page)).toEqual({ word: 'tides', slots: '256' });
	// a slot pointed at while a word is followed is read out, and the word's slot stays the one stood at
	await point(page, 3);
	await expect(readOut(page)).toHaveText(slotSays(W, r, readAt(want, 256), 3).join(''));
	await expect(page.locator('#pg-grid .sq-c.on')).toHaveAttribute('data-j', '49');
	// every move of the slots was a move of what is shown: nothing ran again
	expect(await page.locator('#pg-status').textContent(), 'no run for a move of the slots').toBe(ran);
	// a slot pressed is stood at, and the word is followed no longer
	await cell(page, 3).click();
	await same(page, want, 'a slot pressed ends the following', { slots: 256, at: 3 });
	await expect.poll(() => address(page)).toEqual({ slots: '256' });
	// the box that finds a word: Enter follows the first it finds
	await page.fill('#pg-find', 'stone');
	await page.press('#pg-find', 'Enter');
	const found = +(await page.locator('#pg-list .pg-word').first().getAttribute('data-t'));
	expect(W.shown[found], 'the word the box finds first').toMatch(/^stone/);
	await page.fill('#pg-find', '');
	await same(page, want, 'a word found and followed', { slots: 256, word: found });
	await expect.poll(() => address(page)).toEqual({ slots: '256', word: W.shown[found] });

	// another way of hashing is another run: the words fall otherwise, the word is still followed, and the curve is another
	await page.click(`#pg-list .pg-word[data-t="${tide}"]`);
	await slide(page, want, 64);
	await page.selectOption('#pg-way', '2');
	await settled(page);
	const second = played(BUILT_IN, { way: 2 });
	await same(page, second, 'the second way, the word still followed', { word: tide });
	expect([second.r.at.map((x) => x.right), second.r.own.right, squeeze.hexOf(second.r, tide) === squeeze.hexOf(r, tide)], 'another way gives another curve, and every word its own is as it was').toEqual([[6, 13, 19, 15, 20, 25, 30, 29], 33, false]);
	await expect(readOut(page)).toHaveText(wordSays(second.W, second.r, readAt(second, 64), tide).join(''));
	await expect(readOut(page)).toContainText('“tides” is hashed as 2:tide: ');
	await expect.poll(() => address(page)).toEqual({ way: '2', word: 'tides' });
	// and fewer parts another again
	await page.selectOption('#pg-parts', '2');
	await settled(page);
	const halves = played(BUILT_IN, { way: 2, parts: 2 });
	await same(page, halves, 'two parts, the second way', { word: tide });
	expect([halves.r.k, Array.from(halves.r.starts)]).toEqual([2, [0, 18]]);
	await expect.poll(() => address(page)).toEqual({ parts: '2', way: '2', word: 'tides' });
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);

	// a link opens on what it names: the parts, the way, the slots, the word followed
	await page.goto('/play/squeeze/?parts=3&way=2&slots=32&word=tides');
	await settled(page);
	const linked = played(BUILT_IN, { parts: 3, way: 2 });
	await same(page, linked, 'a link to a word followed', { slots: 32, word: tide });
	await expect(readOut(page)).toHaveText(wordSays(linked.W, linked.r, readAt(linked, 32), tide).join(''));
	expect(await address(page)).toEqual({ parts: '3', way: '2', slots: '32', word: 'tides' });
	// a word asked for by its stem is found, and the address then names it as the text has it
	await page.goto('/play/squeeze/?word=tide');
	await settled(page);
	await same(page, want, 'a link to a word by its stem', { word: tide });
	await expect.poll(() => address(page)).toEqual({ word: 'tides' });
	// an address asking for what is not there: a word the text has not, a way there is none of, parts there are none
	// of, the sentence after the text's last; and more slots than the text is squeezed into, which show the most it has
	await page.goto('/play/squeeze/?word=zebra&way=99&parts=5&s=35&slots=4096&view=none');
	await settled(page);
	await same(page, want, 'an address asking for what is not there', { slots: 4096 });
	await expect(page.locator('#pg-slots-out')).toHaveText('256');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'slots');
	await expect.poll(() => address(page)).toEqual({ slots: '4096' });
	expect(errors).toEqual([]);
});

test('the text shows what the squeeze did to each sentence: one stood at and read out, pressed again shown slot by slot and weighed alone, and the ladder, the table and the curve move the slots', async ({ page }) => {
	const { errors } = await open(page);
	let want = played(BUILT_IN);
	const { W } = want, L = want.r.levels.length;
	await view(page, 'text');
	await expect(readOut(page)).toHaveText(sentenceRead(want, 64, 0));
	await expect(readOut(page)).toHaveText('Sentence 1 is of part 1. In 64 slots: part 1, right. Every word its own: part 1, right. It is the sentence in view: “the sentence” shows it slot by slot.');
	await expect.poll(() => address(page)).toEqual({ view: 'text' });
	const ran = await page.locator('#pg-status').textContent();
	// a sentence pressed is stood at and read out: nothing runs. One that begins a part is of that part: sentence 10,
	// the first of part 2
	await page.click('#pg-passages .ws[data-s="9"]');
	await same(page, want, 'the first sentence of a part stood at', { cursor: 9 });
	await expect(readOut(page)).toHaveText('Sentence 10 is of part 2. In 64 slots: part 4, wrong. Every word its own: part 2, right. Press it again, or Enter, to see it slot by slot.');
	await expect(page.locator('#pg-passages .ws[data-s="9"]')).toHaveAttribute('data-says', 'lost → part 4');
	await page.click('#pg-passages .ws[data-s="5"]');
	await same(page, want, 'a sentence stood at', { cursor: 5 });
	await expect(readOut(page)).toHaveText('Sentence 6 is of part 1. In 64 slots: part 4, wrong. Every word its own: part 1, right. Press it again, or Enter, to see it slot by slot.');
	// the slots moved while it is stood at: what is said of it is said at the slots shown, and the marks on the text follow
	await slide(page, want, 256);
	await same(page, want, 'the slots moved, a sentence stood at', { slots: 256, cursor: 5 });
	await expect(readOut(page)).toHaveText(sentenceRead(want, 256, 5));
	await expect(readOut(page)).toContainText('In 256 slots: part 1, right.');
	await slide(page, want, 8);
	await same(page, want, 'eight slots: a sentence wrong either way', { slots: 8, cursor: 5 });
	await expect(page.locator('#pg-passages .ws[data-s="19"]')).toHaveClass('ws mute');
	await slide(page, want, 64);
	expect(await page.locator('#pg-status').textContent(), 'no run for a sentence stood at or a move of the slots').toBe(ran);
	await rested(page);
	expect(await address(page), 'a sentence stood at is not in the address').toEqual({ view: 'text' });
	// pressed again it is put in view: weighed alone at every number of slots, by the networks as they stand
	await page.click('#pg-passages .ws[data-s="5"]');
	await settled(page);
	want = played(BUILT_IN, { pick: 5 });
	await same(page, want, 'a sentence pressed again', { cursor: 5 });
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'sentence');
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`over ${CALLS_AGAIN(L)} calls, the rest standing from the run before\\.$`));
	await expect(readOut(page)).toHaveText('Sentence 6, word by word. Press a number of slots to move the slots there, or a word to find its slot.');
	await expect(page.locator('#pg-walk-cap')).toHaveText('Sentence 6 is of part 1. Squeezed into 64 slots, the network counted without it gives it to part 4, 0.31 bits ahead of part 1: wrong. With every word its own: part 1, right.');
	await expect.poll(() => address(page)).toEqual({ view: 'sentence', s: '6' });
	// its answers up the numbers of slots: lost at two, right at four and eight, lost again, and right from 128
	expect(await page.locator('#pg-ladder > li').evaluateAll((lis) => lis.map((li) => { const b = li.querySelector('button') || li; return [b.className, b.textContent, b.getAttribute('aria-label')]; })), 'the ladder of sentence 6').toEqual([
		['sq-step no', '2✗ 2', '2 slots: part 2, wrong'], ['sq-step ok', '4✓ 1', '4 slots: part 1, right'], ['sq-step ok', '8✓ 1', '8 slots: part 1, right'], ['sq-step no', '16✗ 4', '16 slots: part 4, wrong'],
		['sq-step no', '32✗ 3', '32 slots: part 3, wrong'], ['sq-step no', '64✗ 4', '64 slots: part 4, wrong'], ['sq-step ok', '128✓ 1', '128 slots: part 1, right'], ['sq-step ok', '256✓ 1', '256 slots: part 1, right'], ['sq-alone ok', 'own✓ 1', null]]);
	// its counted words a row each: the word, the end of its hash with the bits the slots read in bold, its slot
	expect(await page.locator('#pg-walk tr:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => [tr.querySelector('.pg-pick').textContent, tr.querySelector('.sq-hash').textContent, parseInt(tr.querySelector('.sq-hash b').textContent, 2), +tr.querySelector('td.n').textContent, tr.querySelector('.sq-with').textContent, tr.querySelector('.sq-adds').textContent])), 'the words of sentence 6: the bits in bold the slot, the words that share it, and what it adds')
		.toEqual([['bake', '…000000100000', 32, 32, 'falls, seal, builder and 1 more', 'part 4 +0.98'], ['loaf', '…111010000011', 3, 3, 'build, largest and hearting', 'part 1 +1.21'], ['hot', '…000011010100', 20, 20, 'add, nectar, sounds and 5 more', 'part 3 +0.60'], ['oven', '…110000001011', 11, 11, 'underneath', 'part 3 +0.10']]);
	expect(await page.locator('#pg-walk tr.pg-facts').evaluateAll((trs) => trs.map((tr) => tr.textContent)), 'the same under each word, for a narrow table').toEqual(['shares its slot with falls, seal, builder and 1 more', 'shares its slot with build, largest and hearting', 'shares its slot with add, nectar, sounds and 5 more', 'shares its slot with underneath']);
	// a step of the ladder moves the slots there
	await page.click('#pg-ladder .sq-step[data-level="1"]');
	await same(page, want, 'a step of the ladder pressed', { slots: 4, cursor: 5 });
	await expect(page.locator('#pg-walk-cap')).toContainText('Squeezed into 4 slots, the network counted without it gives it to part 1,');
	await expect.poll(() => address(page)).toEqual({ view: 'sentence', s: '6', slots: '4' });
	// and so do the keys, a key a number of slots, stopping at the fewest and the most
	await page.locator('#pg-view-sentence').focus();
	for (const [key, slots] of [['ArrowRight', 8], ['ArrowUp', 16], ['ArrowLeft', 8], ['ArrowDown', 4], ['Home', 2], ['ArrowLeft', 2], ['End', 256], ['ArrowRight', 256]]) {
		await page.keyboard.press(key);
		await expect(page.locator('#pg-slots-out'), `${key} moves the slots to ${slots}`).toHaveText(String(slots));
		await expect(page.locator('#pg-ladder .sq-step[aria-pressed="true"] b')).toHaveText(String(slots));
	}
	await same(page, want, 'the keys on the sentence', { slots: 256, cursor: 5 });
	// a word of the sentence pressed is followed, in the slots
	const oven = term(want, 'oven');
	await page.click(`#pg-walk .pg-pick[data-t="${oven}"]`);
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'slots');
	await same(page, want, 'a word of the sentence followed', { slots: 256, word: oven, cursor: 5 });
	await expect(readOut(page)).toHaveText(wordSays(W, want.r, readAt(want, 256), oven).join(''));
	await expect.poll(() => address(page)).toEqual({ s: '6', slots: '256', word: 'oven' });

	// the text by the keys: an arrow a sentence, and Enter puts the one stood at in view
	await slide(page, want, 64);
	await view(page, 'text');
	await page.locator('#pg-view-text').focus();
	for (const [key, s] of [['ArrowDown', 6], ['ArrowRight', 7], ['ArrowUp', 6], ['ArrowLeft', 5], ['Home', 0], ['ArrowUp', 0], ['End', 33], ['ArrowDown', 33], ['ArrowUp', 32]]) {
		await page.keyboard.press(key);
		await expect(page.locator('#pg-passages .ws.at'), `${key} comes to sentence ${s + 1}`).toHaveAttribute('data-s', String(s));
		await expect(readOut(page)).toHaveText(sentenceRead(want, 64, s));
	}
	await page.keyboard.press('Enter');
	await settled(page);
	want = played(BUILT_IN, { pick: 32 });
	await same(page, want, 'Enter on a sentence stood at', { word: oven, cursor: 32 });
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'sentence');
	await expect.poll(() => address(page)).toEqual({ view: 'sentence', s: '33', word: 'oven' });

	// the curve: a point a number of slots, as high as the sentences it has right, and the slots shown marked on it
	await view(page, 'curve');
	await curveIs(page, want, 64, 'the curve');
	await expect(readOut(page)).toHaveText('64 slots: 26 of 34 sentences right, 8 wrong, with 260 weights. Against every word its own the squeeze loses 8 and wins 1: chance 5/128 (0.04).');
	await expect(page.locator('#pg-curve')).toHaveAttribute('aria-label', 'The sentences right at each number of slots: 2 slots 6, 4 slots 13, 8 slots 19, 16 slots 15, 32 slots 22, 64 slots 26, 128 slots 29, 256 slots 31; every word its own 33, of 34.');
	// under it a row a number of slots: its weights, the sentences right, those lost and won, and the exact test's chance
	expect(await page.locator('#pg-rows tr:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((td) => td.textContent.replace(/\s+/g, ' ').trim()))), 'the table of every number of slots').toEqual([
		['2', '12', '6 of 34', '27', '0', 'under 0.0001'], ['4', '20', '13 of 34', '20', '0', '1/524288 (under 0.0001)'], ['8', '36', '19 of 34', '14', '0', '1/8192 (0.0001)'], ['16', '68', '15 of 34', '19', '1', '21/524288 (under 0.0001)'],
		['32', '132', '22 of 34', '11', '0', '1/1024 (0.001)'], ['64', '260', '26 of 34', '8', '1', '5/128 (0.04)'], ['128', '516', '29 of 34', '5', '1', '7/32 (0.22)'], ['256', '1,028', '31 of 34', '2', '0', '1/2 (0.50)'], ['every word its own', '696', '33 of 34', '–', '–', '–']]);
	expect(await page.locator('#pg-rows tr.pg-facts').evaluateAll((trs) => trs.map((tr) => tr.textContent.trim())).then((rows) => [rows[5], rows.at(-1)]), 'the same in a row under each, for a narrow table').toEqual(['260 weights · 8 lost, 1 won: chance 5/128 (0.04)', '696 weights, one for each of 173 words in each part']);
	// a point pressed moves the slots there
	let [x, y] = await dot(page, 2);
	await page.mouse.click(x, y);
	await same(page, want, 'a point of the curve pressed', { slots: 8, word: oven, cursor: 32 });
	await curveIs(page, want, 8, 'a point pressed');
	await expect(readOut(page)).toHaveText('8 slots: 19 of 34 sentences right, 15 wrong, with 36 weights. Against every word its own the squeeze loses 14 and wins 0: chance 1/8192 (0.0001).');
	// a pointer drawn along the curve, held down, takes the slots with it
	[x, y] = await dot(page, 0);
	await page.mouse.move(x, y - 12);
	await page.mouse.down();
	const [x5] = await dot(page, 5);
	await page.mouse.move((x + x5) / 2, y - 12, { steps: 3 });
	await page.mouse.move(x5, y - 12, { steps: 3 });
	await page.mouse.up();
	await curveIs(page, want, 64, 'the pointer drawn along the curve');
	// a pointer that only passes over it moves nothing
	const [x1] = await dot(page, 1);
	await page.mouse.move(x1, y - 12, { steps: 2 });
	await curveIs(page, want, 64, 'a pointer passing over the curve');
	// a number pressed in the table, and the keys
	await page.click('#pg-rows .pg-pick[data-level="6"]');
	await same(page, want, 'a number of slots pressed in the table', { slots: 128, word: oven, cursor: 32 });
	await curveIs(page, want, 128, 'a number pressed in the table');
	await page.locator('#pg-view-curve').focus();
	for (const [key, slots] of [['ArrowLeft', 64], ['ArrowUp', 128], ['End', 256], ['ArrowRight', 256], ['Home', 2], ['ArrowDown', 2], ['ArrowRight', 4]]) {
		await page.keyboard.press(key);
		await curveIs(page, want, slots, `${key} on the curve`);
	}
	await same(page, want, 'the keys on the curve', { slots: 4, word: oven, cursor: 32 });
	await expect.poll(() => address(page)).toEqual({ view: 'curve', s: '33', slots: '4', word: 'oven' });
	expect(await page.locator('#pg-status').textContent(), 'the curve moves the slots and runs nothing').toMatch(new RegExp(`over ${CALLS_AGAIN(L)} calls, the rest standing from the run before\\.$`));
	// the curve is drawn again at the size of its place
	const before = await page.locator('#pg-curve').evaluate((svg) => svg.viewBox.baseVal.width);
	const size = page.viewportSize();
	await page.setViewportSize({ width: size.width - 60, height: size.height });
	await expect.poll(() => page.locator('#pg-curve').evaluate((svg) => svg.viewBox.baseVal.width)).toBeLessThan(before);
	await curveIs(page, want, 4, 'the curve drawn again, narrower');
	await page.setViewportSize(size);

	// a link opens on what it names: the curve, the slots, the sentence in view
	await page.goto('/play/squeeze/?view=curve&slots=16&s=20');
	await settled(page);
	want = played(BUILT_IN, { pick: 19 });
	await same(page, want, 'a link to the curve', { slots: 16 });
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'curve');
	await curveIs(page, want, 16, 'a link to the curve');
	expect(await address(page)).toEqual({ view: 'curve', slots: '16', s: '20' });
	// sentence 20, the one every word its own has wrong: the squeeze has it right at three numbers of slots
	await view(page, 'sentence');
	expect(await page.locator('#pg-ladder > li').evaluateAll((lis) => lis.map((li) => (li.querySelector('button') || li).textContent)), 'the ladder of sentence 20').toEqual(['2✗ 4', '4✗ 2', '8✗ 2', '16✓ 3', '32✗ 4', '64✓ 3', '128✓ 3', '256✗ 4', 'own✗ 2']);
	await expect(page.locator('#pg-ladder .sq-alone')).toHaveClass('sq-alone no');
	// and the first sentence of a part in view: sentence 27 is of part 4, lost under 32 slots and right from there
	await page.goto('/play/squeeze/?view=sentence&s=27');
	await settled(page);
	await same(page, played(BUILT_IN, { pick: 26 }), 'a link to the first sentence of a part');
	await expect(page.locator('#pg-walk-cap')).toHaveText('Sentence 27 is of part 4. Squeezed into 64 slots, the network counted without it gives it to part 4, 4.32 bits ahead of part 3: right. With every word its own: part 4, right.');
	expect(await page.locator('#pg-ladder > li').evaluateAll((lis) => lis.map((li) => { const b = li.querySelector('button') || li; return [b.className, b.textContent]; })), 'the ladder of sentence 27').toEqual([['sq-step no', '2✗ 2'], ['sq-step no', '4✗ 3'], ['sq-step no', '8✗ 3'], ['sq-step no', '16✗ 1'], ['sq-step ok', '32✓ 4'], ['sq-step ok', '64✓ 4'], ['sq-step ok', '128✓ 4'], ['sq-step ok', '256✓ 4'], ['sq-alone ok', 'own✓ 4']]);
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('a text of the visitor\'s own is divided, hashed, counted and squeezed in the browser: kept there, its words kept out of the address, fewer parts and fewer slots where it is short, none where it is too short, and its marks its words', async ({ page }) => {
	const { errors, hosts, host } = await open(page, '?word=tides&s=7&slots=32');
	expect(await kept(page), 'nothing kept before a text is loaded').toEqual({});
	// a word followed and a sentence in view on the text built in are not carried to another text; the slots asked for are
	await load(page, 'trades.txt', TRADES);
	await settled(page);
	let want = played(TRADES);
	await same(page, want, 'a text of the visitor\'s own', { slots: 32 });
	expect([want.r.n, want.r.terms, want.r.k, want.r.by, Array.from(want.r.starts), want.r.levels, want.r.at.map((x) => x.right), want.r.own.right], 'four paragraphs, four parts, squeezed as far as 128 slots, and every word its own has every sentence right').toEqual([16, 71, 4, 'paragraphs', [0, 4, 8, 12], [2, 4, 8, 16, 32, 64, 128], [3, 6, 3, 8, 10, 13, 14], 16]);
	expect(await kept(page), 'the text is kept in the browser\'s private file system').toEqual({ 'trades.txt': TRADES });
	await expect(page.locator('#pg-meta')).toContainText('read from the private file system');
	await expect.poll(() => address(page)).toEqual({ slots: '32' });
	// a word of it followed stays out of the address
	const iron = term(want, 'iron');
	await page.click(`#pg-list .pg-word[data-t="${iron}"]`);
	await same(page, want, 'a word of the visitor\'s text followed', { slots: 32, word: iron });
	await expect(readOut(page)).toHaveText(wordSays(want.W, want.r, readAt(want, 32), iron).join(''));
	await expect(readOut(page)).toContainText('“iron” is hashed as iron: ');
	await rested(page);
	expect(await address(page), 'a word of a visitor\'s text is not in the address').toEqual({ slots: '32' });
	// a sentence of it put in view: its number may stand in the address, its words do not
	await view(page, 'text');
	await weighed(page, 5);
	want = played(TRADES, { pick: 5 });
	await same(page, want, 'a sentence of the visitor\'s text in view', { slots: 32, word: iron, cursor: 5 });
	await expect.poll(() => address(page)).toEqual({ slots: '32', view: 'sentence', s: '6' });
	await rested(page);
	expect(page.url(), 'no word of the visitor\'s text in the address').not.toMatch(/iron|smith|forge|word=/i);
	// another text chosen is another run: no word followed, its first sentence in view
	await page.selectOption('#pg-text', '');
	await settled(page);
	await same(page, played(BUILT_IN), 'the text built in, chosen again', { slots: 32 });
	await expect.poll(() => address(page)).toEqual({ slots: '32', view: 'sentence' });

	// a text of five sentences has two parts, not the four asked for, and no more than 16 slots: the page says so
	const few = 'The tide comes in over the sand. The tide goes out again. The moon pulls the sea. A wall stands on the hill. Stones lie on stones along the wall.';
	await load(page, 'few.txt', few);
	await settled(page);
	want = played(few);
	await same(page, want, 'a text of five sentences', { slots: 32 });
	expect([want.r.n, want.r.terms, want.r.k, want.r.asked, want.r.by, Array.from(want.r.starts), want.r.levels]).toEqual([5, 12, 2, 4, 'sentences', [0, 3], [2, 4, 8, 16]]);
	await expect(page.locator('#pg-answer')).toContainText('The text is divided into 2 parts, not the 4 asked for: a part needs two sentences, cut at even places, sentence by sentence: sentences 1 to 3 and sentences 4 to 5.');
	await expect(page.locator('#pg-parts')).toHaveValue('4');
	await expect(page.locator('#pg-slots-out')).toHaveText('16');
	await view(page, 'curve');
	await curveIs(page, want, 32, 'the curve of a text of five sentences');
	// a text too short to divide into parts is said to be, in every view, and nothing is squeezed
	const short = 'One sentence here. And a second one. A third to end.';
	await load(page, 'short.txt', short);
	await settled(page);
	want = played(short);
	expect([want.r.n, want.r.k, want.r.levels, want.r.view, want.r.own]).toEqual([3, 0, [], null, null]);
	await same(page, want, 'a text too short to divide', { slots: 32 });
	await expect(page.locator('#pg-sum')).toHaveText('too short to divide');
	await expect(readOut(page)).toHaveText(SHORT);
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('The text is 3 sentences: too short to divide into parts. Each part needs two sentences, one to count while the other is held out. Load a longer text.');
	expect([await page.locator('#pg-curve').isVisible(), await page.locator('#pg-curve-none').textContent(), await page.locator('#pg-curve-cap').isVisible(), await page.locator('#pg-levels').isVisible()], 'no curve of a text too short').toEqual([false, SHORT, false, false]);
	await page.locator('#pg-view-curve').focus();
	await page.keyboard.press('ArrowRight');
	await view(page, 'sentence');
	await expect(page.locator('#pg-walk-cap')).toHaveText(SHORT);
	await page.locator('#pg-view-sentence').focus();
	await page.keyboard.press('End');
	await view(page, 'slots');
	await expect(page.locator('#pg-grid')).toHaveText('The text is too short to divide into parts, so there is no network to squeeze. Load a longer text.');
	await page.locator('#pg-view-slots').focus();
	await page.keyboard.press('ArrowDown');
	await page.click('#pg-list .pg-word >> nth=0');
	await view(page, 'text');
	await page.click('#pg-passages .ws[data-s="1"]');
	await page.click('#pg-passages .ws[data-s="1"]');
	await page.locator('#pg-view-text').focus();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('Enter');
	await page.selectOption('#pg-way', '3');
	await settled(page);
	await same(page, played(short, { way: 3 }), 'a text too short to divide, its slots, its sentences, its words and its keys pressed', { slots: 32 });
	await expect(readOut(page)).toHaveText(SHORT);
	await page.selectOption('#pg-way', '1');
	await settled(page);

	// a text's own marks are its words: nothing in it is taken as markup, in the slots, the text, the tables, the answer or the title
	const odd = `A <b>bold</b> tide & the "moon" <img src=x onerror="document.title=1"> rise over the sea. The <i>tide</i> turns <script>document.title=2</script> twice a day. The moon pulls the tide & the sea follows.\n\nNo tide here, only a <u>wall</u> of stones laid dry. One stone on two & two on one. A cope of stones on edge along the top of the wall.`;
	await load(page, 'odd.txt', odd);
	await settled(page);
	want = played(odd);
	await same(page, want, 'a text holding marks of its own', { slots: 32 });
	expect([want.r.n, want.r.terms, want.r.k, want.r.by, Array.from(want.r.starts), want.r.levels, [want.r.own.right, want.r.own.wrong, want.r.own.none]]).toEqual([6, 24, 3, 'sentences', [0, 2, 4], [2, 4, 8, 16, 32], [4, 1, 1]]);
	const img = term(want, 'img');
	await page.click(`#pg-list .pg-word[data-t="${img}"]`);
	await same(page, want, 'a word that is a mark of the text followed', { slots: 32, word: img });
	await expect(readOut(page)).toHaveText(wordSays(want.W, want.r, readAt(want, 32), img).join(''));
	await view(page, 'text');
	await weighed(page, 0);
	await same(page, want, 'its first sentence, marks and all, in view', { slots: 32, word: img, cursor: 0 });
	expect(await page.locator('#pg-walk .pg-pick').allTextContents(), 'the marks of the sentence, each a word of it').toEqual(['bold', 'tide', 'moon', 'img', 'src', 'onerror', 'document', 'title', 'rise', 'sea']);
	for (const v of ['slots', 'curve', 'text']) await view(page, v);
	expect(flat(await page.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' ')))).toBe(flat(want.W.sentences.join(' ')));
	expect(await page.locator(':is(#pg-view-slots, #pg-view-text, #pg-view-curve, #pg-view-sentence, #pg-answer, #pg-read, #pg-list) :is(img, u, i, script, b:not(.wp-h b, #pg-read b, #pg-answer b, .sq-step b, .sq-alone b, .sq-hash b))').count(), 'elements made of the text\'s marks').toBe(0);
	expect(await page.title()).toMatch(/^Squeeze the words/);
	await rested(page);
	expect(await address(page)).toEqual({ slots: '32', view: 'text' });

	// the next visit: the texts are still kept; the page opens on the text built in
	await page.goto('/play/squeeze/');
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

test('a text near the most the playground takes: every word hashed, a network counted at every number of slots as far as the play goes and each tested and counted again, the slots and the text drawn in part, a sentence of it weighed alone, the module\'s memory small', async ({ page }) => {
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
	const { W, r } = want, L = r.levels.length;
	expect([r.n, r.terms, r.k, r.by, r.levels, r.at.map((x) => x.right), [r.own.right, r.own.wrong, r.own.none]], 'its sentences by the thousand, in four parts at its paragraphs, squeezed from two slots to 4,096, more sentences right at each')
		.toEqual([15691, 5842, 4, 'paragraphs', squeeze.SLOTS, [3988, 4102, 4347, 4723, 5246, 6709, 7401, 8632, 10543, 12086, 13524, 14241], [14889, 801, 1]]);
	await same(page, want, 'a text of 1.9 million characters');
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`over ${CALLS(L).reduce((a, b) => a + b)} calls\\.$`));
	expect(await calls(page), 'the calls each step took').toEqual(CALLS(L).map(String));
	// the module's memory for the whole run stays small beside the text
	const whole = await page.locator('#pg-meta').textContent();
	const [, held, unit] = whole.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit, whole).toBe('MiB');
	expect(+held, `the module's memory for 1.9 million characters, in MiB: ${whole}`).toBeLessThan(HELD_MOST);
	// the text drawn as far as its 400th sentence, and said so; the test covers every sentence
	expect(await page.locator('#pg-passages .ws').count()).toBe(SHOWN.sentences);
	await expect(page.locator('#pg-drawn')).toHaveText(`The first ${num(SHOWN.sentences)} of the text's ${num(r.n)} sentences are drawn; the play counts and answers them all.`);
	await expect(page.locator('#pg-sum')).toHaveText('6,709 of 15,691 sentences right · every word its own: 14,889');
	// the most slots the play goes to: a square each for the first 1,024, drawn small, and said so; nothing runs
	const ran = await page.locator('#pg-status').textContent();
	await page.locator('#pg-slots').focus();
	await page.keyboard.press('End');
	await same(page, want, 'the long text at the most slots', { slots: 4096 });
	await expect(page.locator('#pg-sum')).toHaveText('14,241 of 15,691 sentences right · every word its own: 14,889');
	expect(await page.locator('#pg-grid .sq-c').count(), 'the squares drawn').toBe(GRID_MOST);
	await expect(page.locator('#pg-grid-cap')).toHaveText('5,842 words in 4,096 slots: 3,053 hold a word, the fullest 8, and in 1,412 of them words that lean to different parts meet. 3,805 of the words fall in a slot that leans the way they lean on their own; 2,037 are outweighed in theirs. The first 1,024 of the 4,096 slots are drawn; the play counts them all.');
	// the keys stop at the last slot drawn
	await page.locator('#pg-view-slots').focus();
	await page.keyboard.press('End');
	await same(page, want, 'the last slot drawn', { slots: 4096, at: GRID_MOST - 1 });
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('#pg-grid .sq-c.on')).toHaveAttribute('data-j', String(GRID_MOST - 1));
	// a word whose slot is past those drawn is followed all the same: read out, with no square to stand at
	const order = [...W.terms.keys()].sort((a, b) => W.count[b] - W.count[a] || a - b).slice(0, SHOWN.terms);
	const far = order.find((t) => squeeze.slotIn(r.low[t], 4096) >= GRID_MOST);
	expect(far, 'a listed word whose slot is not drawn').toBeGreaterThanOrEqual(0);
	await page.click(`#pg-list .pg-word[data-t="${far}"]`);
	await same(page, want, 'a word followed past the slots drawn', { slots: 4096, word: far });
	await expect(readOut(page)).toHaveText(wordSays(W, r, readAt(want, 4096), far).join(''));
	await expect(page.locator('#pg-grid .sq-c.on')).toHaveCount(0);
	await page.locator('#pg-slots').focus();
	await page.keyboard.press('Home');
	await same(page, want, 'the long text at two slots, the word followed', { slots: 2, word: far });
	await page.keyboard.press('End');
	expect(await page.locator('#pg-status').textContent(), 'no run for a move of the slots').toBe(ran);
	// a sentence of it in view: weighed alone, in a few calls, with little of the module's memory
	await view(page, 'text');
	await weighed(page, 321, 60000);
	want = played(text, { pick: 321 });
	await same(page, want, 'a sentence of the long text in view', { slots: 4096, word: far, cursor: 321 });
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`over ${CALLS_AGAIN(L)} calls, the rest standing from the run before\\.$`));
	const part = (await page.locator('#pg-meta').textContent()).match(/memory ([\d.]+) (KiB|MiB)/);
	expect(part[2] === 'KiB' ? +part[1] / 1024 : +part[1], 'the module\'s memory for one sentence weighed, in MiB').toBeLessThan(3);
	await rested(page);
	expect(await address(page), 'nothing of the text in the address but a sentence\'s number').toEqual({ slots: '4096', view: 'sentence', s: '322' });
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(await kept(page)).toEqual({});
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('Squeeze the words at every width: nothing past the screen or its own frame, each part where it belongs, every view with room, the squares in rows of sixteen or eight and large enough for a finger, the curve at the size of its place', async ({ page }) => {
	const { errors } = await open(page, '?slots=256&s=20');
	const want = played(BUILT_IN, { pick: 19 }), L = want.r.levels.length;
	for (const width of [320, 360, 390, 600, 768, 1024, 1180, 1366, 1680]) {
		await page.setViewportSize({ width, height: 900 });
		for (const v of ['slots', 'text', 'curve', 'sentence']) {
			await view(page, v);
			await frames(page);
			await frames(page);
			const m = await page.evaluate((v) => {
				const pg = document.getElementById('pg'), box = (e) => e.getBoundingClientRect(), frame = box(pg);
				const out = (e, inside = frame) => Math.max(0, inside.left - box(e).left, box(e).right - inside.right);
				const part = (sel) => { const b = box(pg.querySelector(sel)); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
				const shown = document.getElementById(`pg-view-${v}`), inside = box(shown), cs = getComputedStyle(shown);
				const cells = [...pg.querySelectorAll('#pg-grid .sq-c')], curve = document.getElementById('pg-curve'), slider = document.getElementById('pg-slots'), steps = [...pg.querySelectorAll('#pg-ladder > li')];
				return {
					page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					parts: Object.fromEntries(['.pg-bar', '.pg-words', '.pg-stage', '.pg-found', '.pg-maths', '.pg-foot'].map((s) => [s, part(s)])),
					spills: [...pg.querySelectorAll('.pg-bar > *, .pg-stage-head > *, .pg-time > *, .pg-ctl-t > *, .pg-seg > *, .pg-view, .pg-found, .pg-maths, .pg-words, .pg-answer p, .pg-steps > li, .pg-read')].filter((e) => e.offsetParent && out(e) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} ${e.textContent.slice(0, 12)} by ${out(e).toFixed(1)}`),
					inner: [...shown.querySelectorAll('p, table, svg, ol, .wp')].filter((e) => e.offsetParent && out(e, inside) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} by ${out(e, inside).toFixed(1)}`).slice(0, 4),
					formulas: [...pg.querySelectorAll('.pg-maths .f-m')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length,
					view: { w: Math.round(inside.width), h: Math.round(inside.height), across: shown.scrollWidth - shown.clientWidth, room: shown.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) },
					buttons: [...pg.querySelectorAll('.pg-stage-head .pg-seg button')].map((b) => [b.textContent, Math.round(box(b).width), Math.round(box(b).height)]),
					seg: [...pg.querySelectorAll('.pg-stage-head .pg-seg button')].map((b) => [b.innerText.trim(), Math.round(box(b).height), Math.round(box(b).top)]),
					// the slider: wide enough to move a slot at a time, what it stands at beside it, the run in a line under or beside it
					slider: { w: Math.round(box(slider).width), h: Math.round(box(slider).height), said: box(document.getElementById('pg-slots-out')).left >= box(slider).right - 0.5, sum: box(document.getElementById('pg-sum')).height },
					// the slots: so many squares a row, every row full, each square of one size, its number inside it
					grid: v !== 'slots' ? null : { n: cells.length, row: cells.filter((c) => c.offsetTop === cells[0].offsetTop).length, rows: new Set(cells.map((c) => c.offsetTop)).size, w: Math.min(...cells.map((c) => box(c).width)), wide: Math.max(...cells.map((c) => box(c).width)), h: Math.min(...cells.map((c) => box(c).height)), cut: cells.filter((c) => c.scrollWidth > c.clientWidth + 1).length, keys: [...shown.querySelectorAll('.pg-key')].filter((k) => k.offsetParent && box(k).width >= 10).length, cap: box(document.getElementById('pg-grid-cap')).height },
					// the curve: drawn at the size of its place, its words inside it
					curve: v !== 'curve' ? null : { drawn: curve.viewBox.baseVal.width, shown: Math.round(box(curve).width), tall: Math.round(box(curve).height), labels: [...curve.querySelectorAll('text')].filter((t) => box(t).left < box(curve).left - 0.5 || box(t).right > box(curve).right + 0.5).length, points: curve.querySelectorAll('.gg-pt').length, named: [...curve.querySelectorAll('text.ch-tick')].filter((t) => /^[\d,]+$/.test(t.textContent) && +t.getAttribute('y') > curve.viewBox.baseVal.height - 30).map((t) => [box(t).left, box(t).right]), cap: box(document.getElementById('pg-curve-cap')).height },
					facts: v === 'curve' || v === 'sentence' ? [...shown.querySelectorAll('tr.pg-facts')].filter((tr) => tr.offsetParent).length : null, wide: v === 'curve' || v === 'sentence' ? [...shown.querySelectorAll('th.pg-wide')].filter((th) => th.offsetParent).length : null,
					ladder: v !== 'sentence' ? null : { n: steps.length, small: steps.map((li) => box(li.querySelector('button') || li)).filter((b) => b.width < 44 || b.height < 26).length, bits: [...shown.querySelectorAll('.pg-cap .pg-wide')].filter((e) => e.offsetParent).length },
					marks: v === 'text' ? [...shown.querySelectorAll('.ws')].slice(0, 3).map((t) => Math.round(t.getClientRects()[0].height)) : null,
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
			expect([m.slider.w >= 150, m.slider.h >= 16, m.slider.said, m.slider.sum > 10], `${at}: the slider is ${m.slider.w} wide, what it stands at beside it, the run in a line by it`).toEqual([true, true, true, true]);
			// the four views are named on one line; on the narrowest screens without their article
			expect(m.seg.map((s) => s[0]), `${at}: the views' names`).toEqual(width <= 360 ? ['slots', 'text', 'curve', 'sentence'] : ['the slots', 'the text', 'the curve', 'the sentence']);
			expect([m.seg.every((s) => s[1] < 34), new Set(m.seg.map((s) => s[2])).size], `${at}: the views' names on one line, none broken: ${m.seg}`).toEqual([true, 1]);
			if (m.grid) {
				// sixteen squares a row, and eight where the place is narrow: both divide the slots, so every row is full
				const row = m.view.room <= 520 ? 8 : 16;
				expect([m.grid.n, m.grid.row, m.grid.rows], `${at}: 256 squares in rows of ${row}, in a place ${m.view.room} wide`).toEqual([256, row, 256 / row]);
				expect([m.grid.w >= 24, m.grid.wide - m.grid.w < 1.5, m.grid.h >= 30, m.grid.cut], `${at}: a square is ${m.grid.w.toFixed(1)} by ${m.grid.h}, every one alike, its number whole`).toEqual([true, true, true, 0]);
				expect([m.grid.keys, m.grid.cap > 10], `${at}: the tints are keyed and the slots said`).toEqual([4, true]);
			}
			if (m.curve) {
				expect([m.curve.drawn, m.curve.tall >= 200, m.curve.labels, m.curve.points, m.curve.cap > 10], `${at}: the curve is drawn ${m.curve.drawn} wide in a place of ${m.curve.shown}, ${m.curve.tall} high, its words inside it`).toEqual([m.curve.shown, true, 0, L, true]);
				// the numbers of slots under the curve do not run into each other
				expect(m.curve.named.every(([left], k) => k === 0 || left >= m.curve.named[k - 1][1] + 2), `${at}: the numbers under the curve stand apart: ${m.curve.named.map((p) => p.map(Math.round))}`).toBe(true);
				expect(m.curve.named.length, `${at}: numbers of slots named under the curve`).toBeGreaterThanOrEqual(3);
			}
			// a table: its columns where there is room, else the same in a row under each
			if (m.facts !== null) expect([m.facts > 0, m.wide > 0], `${at}: the table shows its counts once, in columns or in a row under each`).toEqual(m.view.w <= 560 ? [true, false] : [false, true]);
			if (m.ladder) expect([m.ladder.n, m.ladder.small, m.ladder.bits], `${at}: the ladder's steps, each large enough for a finger, and the bits explained where they are shown`).toEqual([L + 1, 0, m.view.w <= 560 ? 0 : 1]);
			if (m.marks) for (const h of m.marks) expect(h >= 18, `${at}: a sentence to press is ${h} high`).toBe(true);
			// where each part stands: three columns on a wide screen, two on a middling one, one on a phone
			const p = m.parts, left = (a, b) => p[a].x + p[a].w <= p[b].x + 1, above = (a, b) => p[a].y + p[a].h <= p[b].y + 1;
			if (width > 1180) expect([left('.pg-words', '.pg-stage'), left('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths'), above('.pg-bar', '.pg-stage')], `${at}: words, stage, then what it found over the steps`).toEqual([true, true, true, true]);
			else if (width > 760) expect([left('.pg-words', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths')], `${at}: words beside the stage, what it found and the steps below`).toEqual([true, true, true]);
			else expect([above('.pg-bar', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-words'), above('.pg-words', '.pg-maths'), above('.pg-maths', '.pg-foot')], `${at}: one column, the stage first`).toEqual([true, true, true, true, true]);
		}
	}
	await same(page, want, 'after every width', { slots: 256 });
	expect(errors).toEqual([]);
});

// The page follows the system's theme. In each, a slot's number reads against its tint, however deep, and against
// the ink's own ground where the slot is stood at; each tint is deeper than the one before and is the colour of its
// key; and what the squeeze did to a sentence, drawn small on the text, reads against its own ground, as a
// sentence's answers do up its ladder.
test('Squeeze the words in light and in dark: a slot\'s number readable on every tint and where it is stood at, each tint deeper than the last and the colour of its key, the marks on the text and the ladder\'s answers readable', async ({ page }) => {
	const bad = [], seen = [];
	const want = played(BUILT_IN), R = readAt(want, 64);
	// a slot of each depth of tint at 64 slots, an empty one, and one to stand at
	const depths = [1, 2, 3, 4].map((d) => R.of.findIndex((ts, j) => ts.length && depthOf(want.r, R.slot.by[j]) === d));
	expect(depths.every((j) => j >= 0), `the text built in has a slot of every depth at 64 slots: ${depths}`).toBe(true);
	for (const scheme of ['light', 'dark']) {
		await page.emulateMedia({ colorScheme: scheme });
		await page.goto('about:blank');      // a page loaded afresh
		await open(page, '?s=20');
		expect(await page.evaluate(() => document.documentElement.dataset.theme), 'the page follows the system').toBe(scheme);
		const measured = () => page.evaluate(() => {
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
			const word = (sel) => { const e = q(sel); return e ? ratio(seen(e, css(e, 'color')), seen(e)) : null; };
			const mark = (sel) => { const e = q(sel); return e ? ratio(seen(e, css(e, 'backgroundColor', '::after'), css(e, 'color', '::after')), seen(e, css(e, 'backgroundColor', '::after'))) : null; };
			const tint = (d) => { const c = q(`#pg-grid .sq-c.b${d}:not(.on)`), k = q(`#pg-view-slots .pg-key.sk-${d}`); return c ? { number: ratio(seen(c, css(c, 'color')), seen(c)), from: ratio(seen(c), seen(c.parentElement)), key: css(k, 'backgroundColor') === css(c, 'backgroundColor'), edge: ratio(seen(c, css(c, 'borderTopColor')), seen(c.parentElement)) } : null; };
			const on = q('#pg-grid .sq-c.on'), empty = q('#pg-grid .sq-c.e');
			return {
				tints: [1, 2, 3, 4].map(tint), on: on ? [ratio(seen(on, css(on, 'color')), seen(on)), ratio(seen(on), seen(on.parentElement))] : null, empty: empty ? css(empty, 'borderTopStyle') : null,
				no: mark('#pg-passages .ws.no'), won: mark('#pg-passages .ws.won'), mute: mark('#pg-passages .ws.mute'),
				ok: word('#pg-ladder .sq-step.ok span'), lost: word('#pg-ladder .sq-step.no span'), slots: word('#pg-ladder .sq-step b'), alone: word('#pg-ladder .sq-alone span'), pressed: word('#pg-ladder .sq-step[aria-pressed="true"] b'),
				hash: word('#pg-walk .sq-hash'), bits: word('#pg-walk .sq-hash b'), shares: word('#pg-walk .sq-with'), adds: word('#pg-walk .sq-adds'),
			};
		});
		// the slots: a number on each tint, each tint deeper than the last, the colour of its key; the slot stood at in the ink's own ground
		await cell(page, depths[0]).click();
		await page.mouse.move(2, 2);
		let m = await measured();
		m.tints.forEach((t, d) => {
			if (!t) { bad.push(`${scheme}: no slot of tint ${d + 1} is drawn`); return; }
			if (!(t.number >= 4.5)) bad.push(`${scheme}: a number on tint ${d + 1} is ${t.number} to 1`);
			if (!t.key) bad.push(`${scheme}: the key of tint ${d + 1} is not its colour`);
			if (d > 0 && m.tints[d - 1] && !(t.from > m.tints[d - 1].from)) bad.push(`${scheme}: tint ${d + 1} is ${t.from} to 1 from the ground, no deeper than tint ${d} at ${m.tints[d - 1].from}`);
		});
		if (!(m.on && m.on[0] >= 4.5 && m.on[1] >= 3)) bad.push(`${scheme}: the slot stood at: its number ${m.on?.[0]} to 1, its square ${m.on?.[1]} to 1 from the ground`);
		if (m.empty !== 'dashed') bad.push(`${scheme}: an empty slot's edge is ${m.empty}`);
		const slots = m;
		// the text at 64 slots: a sentence lost and the one won; at eight, one wrong either way
		await view(page, 'text');
		await expect(page.locator('#pg-passages .ws.no').first()).toBeVisible();
		m = await measured();
		if (!(m.no >= 4.5)) bad.push(`${scheme}: the mark on a sentence lost is ${m.no} to 1`);
		if (!(m.won >= 4.5)) bad.push(`${scheme}: the mark on a sentence won is ${m.won} to 1`);
		await slide(page, want, 8);
		await expect(page.locator('#pg-passages .ws.mute')).toHaveCount(1);
		const eight = await measured();
		if (!(eight.mute >= 4.5)) bad.push(`${scheme}: the mark on a sentence wrong either way is ${eight.mute} to 1`);
		await slide(page, want, 64);
		// the sentence in view, sentence 20: right at some numbers of slots and wrong at others, and wrong with every word its own
		await view(page, 'sentence');
		await expect(page.locator('#pg-ladder .sq-step.ok').first()).toBeVisible();
		m = await measured();
		for (const k of ['ok', 'lost', 'slots', 'alone', 'pressed', 'adds']) if (!(m[k] >= 4.5)) bad.push(`${scheme}: ${k} in the sentence's view is ${m[k]} to 1 against its ground`);
		// what a narrow table leaves out is measured where it is shown
		for (const k of ['hash', 'bits', 'shares']) if (m[k] !== null && await page.locator('#pg-walk .sq-hash').first().isVisible() && !(m[k] >= 4.5)) bad.push(`${scheme}: ${k} in the sentence's view is ${m[k]} to 1 against its ground`);
		seen.push(`${scheme}: ${JSON.stringify({ slots: { tints: slots.tints, on: slots.on }, no: m.no, won: m.won, mute: eight.mute, ok: m.ok, lost: m.lost, alone: m.alone, hash: m.hash })}`);
	}
	expect(bad, `${bad.join('\n')}\n${seen.join('\n')}`).toEqual([]);
});
