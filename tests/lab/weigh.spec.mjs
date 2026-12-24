// Weigh the words (/play/weigh/), the playground's fifth play: each thing a visitor can do there done, and what the
// page then shows held against the same run made here from the same sources, in a real browser (the installed
// Chrome), against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as fw from '@fastwsp/fastwsp';
import { read, SHOWN } from '../../src/play/words.js';
import * as weigh from '../../src/play/weigh.js';
import { scaleHtml, scaleSays, scaleOf, endsSays, rowSays, sentenceSays, textHtml, verdicts, markOf, weightsHtml, rowsHtml, gridHtml, gridSays, answerHtml, sumSays, whatOf, partName, ROWS_MOST } from '../../src/play/weigh-view.js';
import { MOST, FOLDER } from '../../src/play/store.js';
import { PIECES } from '../../src/notebook/tiling.js';

const file = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const RULES = { splitter: file('public/text/lex-splitter.txt'), porter: file('public/text/lex-porter-1980.txt'), stop: file('public/text/stop-english.txt') };
const VERSION = JSON.parse(file('node_modules/@fastwsp/fastwsp/package.json')).version;
const BUILT_IN = PIECES.join('\n\n');
const HELD_MOST = 16;                               // MiB of the module's memory for the longest text; 7 measured
const STEPS = ['LEX-SPLIT', 'LEX-PORTER', 'SEED-STREAMS', 'DATA-NAIVE-BAYES', 'TEXT-GRAMMAR', 'NET-FORWARD', 'NET-REJECT-OPTION', 'STAT-SELECTIVE'];
const HOLDS = { parts: true, weights: true, held: true, score: true, view: true };
const M = weigh.MARGINS.length;
const SAY = 'The baker watched the tide rise over the old stone wall';
const num = (n) => n.toLocaleString('en-GB');
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// markup as a reader sees it: its words
const words = (html) => flat(decode(html.replace(/<[^>]+>/g, '')));

// The play as the page's Worker runs it, run here, and counted again as the page's second Worker counts it.
function played(text, opts = {}) {
	const o = { ...weigh.DEFAULTS, ...opts };
	const W = read(fw, RULES, text, undefined, weigh.asks(o));
	const r = weigh.run(fw, W, weigh.settle(W, o));
	return { W, r, c: weigh.check(W, r), text };
}
const term = (g, word) => { const t = g.W.shown.indexOf(word); if (t < 0) throw new Error(`${word} is no term of the text`); return t; };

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
	await page.goto('/play/weigh/' + query);
	await settled(page);
	return { errors, hosts, host: new URL(page.url()).host };
}
const address = (page) => Object.fromEntries(new URL(page.url()).searchParams);
// a check of what stays out of the address waits until the address would have been written
const rested = (page) => page.waitForTimeout(300);
// The page's run is the run made here: the dials and the margin, the test in a line, the answer word for word, the
// scale row by row and line by line, every sentence of the text marked as the test has it, the weights, the score's
// table and grid, each listed word's ring, and the second count holding. `at` is the row picked on the scale, and
// `cursor` the sentence stood at in the text.
async function same(page, want, what, { margin = weigh.DEFAULTS.margin, at = -1, cursor = -1 } = {}) {
	const { W, r, c } = want;
	expect(c, `${what}: the run made here holds against its own second count`).toEqual(HOLDS);
	await expect(page.locator('#pg-parts')).toHaveValue(String(r.asked));
	await expect(page.locator('#pg-deal')).toHaveValue(String(r.deal));
	expect(await page.locator('#pg-margin [role=radio]').evaluateAll((bs) => bs.map((b) => [b.dataset.margin, b.getAttribute('aria-checked')])), `${what}: the margin chosen`).toEqual(weigh.MARGINS.map((x) => [x.id, String(x.id === margin)]));
	await expect(page.locator('#pg-sum'), `${what}: the test in a line`).toHaveText(sumSays(r, margin));
	await expect(page.locator('#pg-what'), `${what}: what is on the scale`).toHaveText(r.view ? whatOf(r.view) : 'nothing');
	const answer = answerHtml(W, r, margin, { ok: true, ...c });
	expect(flat(await page.locator('#pg-answer').textContent()), `${what}: the answer`).toBe(words(answer));
	// what stands out in the answer is what the page made stand out: no word of a text is taken as markup
	expect(await page.locator('#pg-answer b').count(), `${what}: what stands out in the answer`).toBe((answer.match(/<b>/g) || []).length);
	// counted again in whole numbers, by a Worker that holds nothing of fastwsp's: all five hold
	await expect(page.locator('#pg-answer .pg-again.ok .pg-yes'), `${what}: the second count`).toHaveCount(5);
	await expect(page.locator('#pg-answer .pg-not')).toHaveCount(0);
	const [, drawn, shown] = textHtml(W, r, margin);
	await expect(page.locator('#pg-drawn')).toHaveText(drawn);
	expect(flat(await page.locator('#pg-weights').textContent()), `${what}: the weights' table`).toBe(words(weightsHtml(W, r)));
	expect(flat(await page.locator('#pg-rows').textContent()), `${what}: the score's table`).toBe(words(rowsHtml(r, margin)));
	expect(flat(await page.locator('#pg-grid').textContent()), `${what}: the grid of the answers`).toBe(words(gridHtml(W, r, margin)));
	if (!r.k) {
		// a text too short to divide: nothing on the scale, no sentence marked, and said so
		await expect(page.locator('#pg-scale')).toHaveText('The text is too short to divide into parts, so there is nothing to weigh a sentence against. Load a longer text.');
		expect(await page.locator('#pg-passages .ws').evaluateAll((es) => es.map((e) => [+e.dataset.s, e.className])), `${what}: the text's sentences, unmarked`).toEqual(Array.from({ length: shown }, (_, s) => [s, 'ws']));
		return;
	}
	// the scale: a row a word, a line a part, each where the run puts it; the margin's band; what each word did
	const html = scaleHtml(W, r, r.view, margin, at);
	const rows = await page.locator('#pg-scale .wg-w').evaluateAll((es) => es.map((e) => [e.textContent, e.className, e.dataset.t ?? null]));
	expect(rows, `${what}: the scale's rows`).toEqual([...html.matchAll(/<li class="(wg-w[^"]*)" data-i="\d+"(?: data-t="(\d+)")?>([^<]*)<\/li>/g)].map((m) => [decode(m[3]), m[1], m[2] ?? null]));
	const lines = await page.locator('#pg-scale polyline').evaluateAll((es) => es.map((e) => [e.getAttribute('class'), e.dataset.c, e.getAttribute('points')]));
	expect(lines, `${what}: the scale's lines, a part each`).toEqual([...html.matchAll(/<polyline class="([^"]*)" data-c="(\d+)" points="([^"]*)"/g)].map((m) => m.slice(1)));
	expect(lines.length, `${what}: a line a part`).toBe(r.k);
	const band = await page.locator('#pg-scale .wm').evaluateAll((es) => es.map((e) => [e.getAttribute('x'), e.getAttribute('y'), e.getAttribute('width')]));
	expect(band, `${what}: the margin's band`).toEqual([...html.matchAll(/<rect class="wm" x="([^"]*)" y="([^"]*)" width="([^"]*)"/g)].map((m) => m.slice(1)));
	expect(await page.locator('#pg-scale .wg-pulls li').evaluateAll((es) => es.map((e) => e.textContent)), `${what}: what each word did`).toEqual([...html.match(/<ol class="wg-pulls">([\s\S]*?)<\/ol>/)[1].matchAll(/<li[^>]*>([^<]*)<\/li>/g)].map((m) => decode(m[1])));
	expect(flat(await page.locator('#pg-scale .wg-ends').textContent()), `${what}: where the weighing ends`).toBe(words(endsSays(r, r.view, margin)));
	await expect(page.locator('#pg-scale')).toHaveAttribute('aria-label', scaleSays(W, r, r.view, margin));
	expect(await page.locator('#pg-scale .on').evaluateAll((es) => es.map((e) => [e.tagName.toLowerCase(), +e.dataset.i])), `${what}: the row picked on the scale`).toEqual(at >= 0 ? [['li', at], ['rect', at], ['li', at]] : []);
	// the text: each sentence drawn, marked where the test has it wrong or leaves it, the one on the scale, the one stood at
	const to = verdicts(W, r, margin), part = weigh.parted(r.starts, r.n);
	const marks = await page.locator('#pg-passages .ws').evaluateAll((es) => es.map((e) => [+e.dataset.s, e.classList.contains('no'), e.classList.contains('mute'), e.classList.contains('on'), e.classList.contains('at'), e.dataset.says ?? null]));
	expect(marks, `${what}: the text's sentences`).toEqual(Array.from({ length: shown }, (_, s) => { const m = markOf(part[s], to[s]); return [s, m.cls === ' no', m.cls === ' mute', s === r.view.s, s === cursor, m.says || null]; }));
	expect(await page.locator('#pg-rows tr.hot').evaluateAll((trs) => trs.map((tr) => tr.dataset.margin)), `${what}: the row of the margin shown`).toEqual([margin]);
	await expect(page.locator('#pg-grid-cap')).toHaveText(gridSays(r, margin));
	// each listed word: the part it leans to by a bit or more, and never held down
	const lean = weigh.leans(r);
	const list = await page.locator('#pg-list .pg-word').evaluateAll((bs) => bs.map((b) => [+b.dataset.t, b.getAttribute('aria-pressed'), b.querySelector('.pg-place')?.textContent ?? null]));
	const order = [...W.terms.keys()].sort((a, b) => W.count[b] - W.count[a] || a - b).slice(0, SHOWN.terms);
	expect(list, `${what}: the list's words`).toEqual(order.map((t) => [t, 'false', weigh.inBits(r, lean.by[t]) >= 1 ? partName(lean.to[t]) : null]));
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
// a sentence typed and sent, with Enter or with the button
async function type(page, sentence, how = 'Enter', timeout = 15000) {
	await page.fill('#pg-say', sentence);
	if (how === 'Enter') await page.press('#pg-say', 'Enter'); else await page.click('#pg-go');
	await settled(page, timeout);
}
// a sentence of the text pressed twice: stood at, then put on the scale
async function weighed(page, s, timeout = 15000) {
	await page.click(`#pg-passages .ws[data-s="${s}"]`);
	await page.click(`#pg-passages .ws[data-s="${s}"]`);
	await settled(page, timeout);
}

// a text of this test's own, a paragraph a trade: a mill on a river, a forge, a loom and a kiln
const TRADES = [
	'The river turns the mill wheel, and the mill wheel turns the stone. The stone grinds the grain the farmers bring to the mill. When the river runs low in a dry summer the wheel slows, and the miller waits for rain. Rain on the hills fills the river, and the mill grinds again.',
	'The smith lights the forge before dawn and feeds the fire with charcoal. The bellows breathe, and the fire turns from red to white. Iron goes into the fire grey and comes out glowing. The smith lays the iron on the anvil, and the hammer rings on the iron.',
	'The weaver sets the warp on the loom thread by thread. The shuttle carries the weft across the warp, and the reed beats each thread home. Cloth grows on the loom a finger at a time. The weaver cuts the cloth from the loom when the warp runs out.',
	'The potter digs clay from the bank and treads it soft. The clay is thrown on the wheel and drawn up into a pot. The pots dry on a shelf before they go into the kiln. The kiln burns for two days, and the pots come out hard.',
].join('\n\n');

test('Weigh the words opens on its first run from the site alone: the run made here, counted again, its Workers closed, and the page whole before any script', async ({ page, browser }) => {
	const { errors, hosts, host } = await open(page);
	const want = played(BUILT_IN);
	const { W, r } = want;
	await same(page, want, 'the first run');
	expect([r.n, r.terms, r.k, r.by, Array.from(r.starts), r.rows.map((x) => [x.right, x.wrong, x.asked]), r.view.s], 'the first run, as the page\'s account of it has it').toEqual([34, 173, 4, 'paragraphs', [0, 9, 18, 26], [[33, 1, 0], [32, 0, 2], [31, 0, 3], [23, 0, 11]], 0]);
	await expect(page.locator('#pg-read')).toHaveText('Press a word on the scale to see what it adds to each part.');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'scale');
	// what the test says of a sentence is no word of the text: the stylesheet draws it from the mark
	const says = (s) => page.locator(`#pg-passages .ws[data-s="${s}"]`).evaluate((e) => getComputedStyle(e, '::after').content);
	await view(page, 'text');
	await expect(page.locator('#pg-passages .ws[data-s="19"]')).toBeVisible();
	expect([await says(19), await says(0), flat(await page.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' ')))], 'the one sentence the test has wrong says so, and the text read is the text').toEqual(['"→ part 2"', 'none', flat(W.sentences.join(' '))]);
	await view(page, 'scale');
	// every Worker the run started is closed: the one that held fastwsp, the one that counted again, the store's
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// what it cost, said at the foot: every call into fastwsp counted, the module's memory, where the text was
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`^Done in [\\d.,]+ ms: [\\d.,]+ ms inside fastwsp over ${6 + 2 * M} calls\\.$`));
	const meta = await page.locator('#pg-meta').textContent();
	expect(meta).toMatch(new RegExp(`^fastwsp ${VERSION.replace(/\./g, '\\.')}, ready in [\\d.,]+ ms · its module's memory [\\d.]+ (KiB|MiB) · the text [\\d.]+ KiB, built in · the Worker closed$`));
	const [, held, unit] = meta.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit === 'KiB' ? +held / 1024 : +held, 'the module\'s memory for the text built in, in MiB').toBeLessThan(3);
	// each step of the play ran and says how long it took: one deal, one count, one sentence written out and put
	// through, an answer a margin, and the test scored a margin
	const steps = await stepTimes(page);
	expect(steps.map((s) => s[0])).toEqual(STEPS);
	for (const [code, ran, took] of steps) expect([code, ran, /^(\d+ calls, )?[\d.,]+ ms$/.test(took)], `${code} ran and is timed: ${took}`).toEqual([code, true, true]);
	expect(await calls(page), 'the calls each step took').toEqual(['1', '1', '1', '1', '1', '1', String(M), String(M)]);
	await expect.poll(() => address(page)).toEqual({});
	expect([...hosts], 'everything came from the site itself').toEqual([host]);

	// the plays lead to each other
	await expect(page.locator('.pg-play > *')).toHaveText(['The play', 'What lights up', 'Find and score', 'Ask to guess', 'Where it turns', 'Weigh the words', 'Learn by mistakes', 'Write the rules', 'Squeeze the words', 'Where it stops']);
	await page.click('.pg-play a[href="/play/turns/"]');
	await expect(page).toHaveURL(/\/play\/turns\/$/);
	await expect(page.locator('.pg-play strong')).toHaveText('Where it turns');
	await page.click('.pg-play a[href="/play/weigh/"]');
	await expect(page).toHaveURL(/\/play\/weigh\/$/);
	await settled(page);
	await same(page, want, 'come back to from the fourth play');
	for (const from of ['/play/', '/play/find/', '/play/guess/']) {
		await page.goto(from);
		await page.click('.pg-play a[href="/play/weigh/"]');
		await expect(page.locator('.pg-play strong')).toHaveText('Weigh the words');
		await settled(page);
	}
	expect(errors).toEqual([]);

	// with no script at all, the page already holds this run and its answer, counted when the site was built
	const bare = await browser.newContext({ javaScriptEnabled: false }), still = await bare.newPage();
	await still.goto('/play/weigh/');
	expect(flat(await still.locator('#pg-answer').textContent()), 'without scripts: the answer').toBe(`${words(answerHtml(W, r, 'any', { ok: true, ...want.c }))} Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.`);
	expect(await still.locator('#pg-scale .wg-w').allTextContents(), 'without scripts: the scale, a row a word of the first sentence').toEqual(scaleOf(W, r, r.view).labels.map(([w]) => w));
	expect([await still.locator('#pg-scale polyline').count(), await still.locator('#pg-view-scale').isVisible(), await still.locator('#pg-scale-cap').isVisible()], 'without scripts: the scale drawn, a line a part').toEqual([4, true, true]);
	expect(flat(await still.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' '))), 'without scripts: the text, word for word').toBe(flat(W.sentences.join(' ')));
	expect(await still.locator('#pg-passages .ws[data-says]').evaluateAll((es) => es.map((e) => [+e.dataset.s, e.className, e.dataset.says])), 'without scripts: the sentence the test has wrong').toEqual([[19, 'ws no', '→ part 2']]);
	expect([flat(await still.locator('#pg-rows').textContent()), flat(await still.locator('#pg-grid').textContent()), await still.locator('#pg-weights tr').count(), await still.locator('#pg-sum').textContent()], 'without scripts: the tables and the test in a line').toEqual([words(rowsHtml(r, 'any')), words(gridHtml(W, r, 'any')), weigh.TOLD_MOST, sumSays(r, 'any')]);
	// the box and the dials are there before any script
	await expect(still.locator('#pg-say')).toHaveAttribute('placeholder', 'Type a sentence, or press words');
	await expect(still.locator('#pg-parts')).toHaveValue('4');
	await expect(still.locator('#pg-status')).toHaveText('Not run yet.');
	await bare.close();
});

test('a sentence typed is weighed word by word: the lead changes hands on the scale, a row read out, the margin\'s band, a sentence longer than the scale draws, words added from the list and the table, and the box emptied', async ({ page }) => {
	const { errors } = await open(page);
	// the page's own example, typed and sent with Enter: it goes on the scale, and the scale is shown
	await view(page, 'text');
	await type(page, SAY);
	let want = played(BUILT_IN, { say: SAY });
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'scale');
	await same(page, want, 'a sentence typed');
	const { W, r } = want;
	expect([r.view.s, r.view.decided, scaleOf(W, r, r.view).steps.map((row) => weigh.lead(row, 0, 4).best)], 'the tide has part 2 ahead until the stone wall carries it to part 4').toEqual([-1, [3, 3, -1, -1], [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 3]]);
	await expect.poll(() => address(page)).toEqual({ say: SAY });
	// the whole play ran for it: the text's reader read the sentence as it read the text
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`^Done in [\\d.,]+ ms: [\\d.,]+ ms inside fastwsp over ${6 + 2 * M} calls\\.$`));
	// a row pressed is read out: a word of the text, one that is none, one left out, the start, and the last
	const picked = () => page.locator('#pg-scale .on').evaluateAll((es) => es.map((e) => [e.tagName.toLowerCase(), +e.dataset.i]));
	for (const i of [5, 2, 1, 0, 11]) {
		await page.locator(`#pg-scale .wg-w[data-i="${i}"]`).click();
		await expect(page.locator('#pg-read'), `row ${i} read out`).toHaveText(rowSays(W, r, r.view, i).join(''));
		expect(await picked(), `row ${i} picked, and no other`).toEqual([['li', i], ['rect', i], ['li', i]]);
		if (i === 5) await expect(page.locator('#pg-read')).toHaveText('“tide” weighs most towards part 2: +2.33 bits against the mean of the parts (part 4 −0.77, part 3 −0.78, part 1 −0.78). After it part 2 leads part 1 by 3.11 bits.');
		if (i === 2) await expect(page.locator('#pg-read')).toHaveText('“baker” is not a word of this text, so the network has no weight for it. It adds nothing, and part 1 and part 2 stand level.');
	}
	await expect(page.locator('#pg-read')).toHaveText('“wall” weighs most towards part 4: +2.27 bits against the mean of the parts (part 3 −0.73, part 1 −0.74, part 2 −0.80). After it part 4 leads part 2 by 1.52 bits.');
	await same(page, want, 'a row picked', { at: 11 });
	// a press on the plot picks the row under it, on a line's own dot as anywhere along the row
	const dot = await page.locator('#pg-scale polyline.lead').evaluate((l) => { const p = l.points.getItem(6), m = l.getScreenCTM(); return [p.x * m.a + m.e, p.y * m.d + m.f]; });
	await page.mouse.click(...dot);
	expect(await picked(), 'a press on the leading line\'s dot picks its row').toEqual([['li', 6], ['rect', 6], ['li', 6]]);
	const plot = await page.locator('#pg-scale .wg-plot').boundingBox(), third = await page.locator('#pg-scale .wg-w[data-i="3"]').boundingBox();
	await page.mouse.click(plot.x + plot.width - 4, third.y + third.height / 2);
	expect(await picked(), 'a press at the edge of the plot picks the row beside it').toEqual([['li', 3], ['rect', 3], ['li', 3]]);
	// the keys move from word to word, and stop at either end; the scale's place takes them in any browser, scrolling or not
	expect([await page.locator('#pg-view-scale').getAttribute('tabindex'), await page.locator('#pg-view-text').getAttribute('tabindex')], 'the two places the arrow keys work in can be reached by the keyboard').toEqual(['0', '0']);
	await page.locator('#pg-view-scale').focus();
	for (const [key, at] of [['ArrowDown', 4], ['ArrowUp', 3], ['End', 11], ['ArrowDown', 11], ['Home', 0], ['ArrowUp', 0], ['ArrowRight', 1]]) {
		await page.keyboard.press(key);
		expect(await picked(), `${key} on the scale`).toEqual([['li', at], ['rect', at], ['li', at]]);
		await expect(page.locator('#pg-read')).toHaveText(rowSays(W, r, r.view, at).join(''));
	}
	// the margin: under two bits the next part lies inside the band, and the sentence is not answered. No run is made.
	const ran = await page.locator('#pg-status').textContent();
	await page.click('#pg-margin [data-margin="two"]');
	await same(page, want, 'under two bits', { margin: 'two', at: 1 });
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('What you typed, weighed by the network counted on the whole text, has part 4 ahead of part 2 by 1.52 bits, not the 2 bits asked for: no answer.');
	const band = await page.evaluate(() => {
		const b = document.querySelector('#pg-scale .wm').getBoundingClientRect(), end = (sel) => { const l = document.querySelector(`#pg-scale polyline.${sel}`), p = l.points.getItem(l.points.numberOfItems - 1), m = l.getScreenCTM(); return p.x * m.a + m.e; };
		return { left: b.left, right: b.right, next: end('next'), lead: end('lead') };
	});
	expect([band.next > band.left && band.next < band.right, Math.abs(band.lead - band.right) < 1.5], `the band reaches back from the leader over the next part: ${JSON.stringify(band)}`).toEqual([true, true]);
	expect(await page.locator('#pg-status').textContent(), 'a margin changed runs nothing').toBe(ran);
	await expect.poll(() => address(page)).toEqual({ say: SAY, margin: 'two' });
	// the margins by the keyboard, and from the score's table
	await page.locator('#pg-margin [data-margin="two"]').focus();
	await page.keyboard.press('ArrowRight');
	await same(page, want, 'the next margin by the keyboard', { margin: 'four', at: 1 });
	await expect(page.locator('#pg-margin [data-margin="four"]')).toBeFocused();
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('#pg-margin [data-margin="any"]')).toBeFocused();
	await page.keyboard.press('ArrowLeft');
	await page.keyboard.press('ArrowRight');
	await same(page, want, 'round to the first margin', { margin: 'any', at: 1 });
	await view(page, 'score');
	await expect(page.locator('#pg-read')).toHaveText('Answering on any lead: 34 of 34 sentences answered · 1 wrong. A margin\'s name in the table shows the answers under it.');
	await page.click('#pg-rows .pg-pick[data-margin="one"]');
	await same(page, want, 'a margin picked in the table', { margin: 'one', at: 1 });
	await expect(page.locator('#pg-rows .pg-pick[data-margin="one"]')).toHaveAttribute('aria-pressed', 'true');
	await page.click('#pg-margin [data-margin="any"]');
	// the button weighs as Enter does
	await type(page, 'Bees carry water to the hive', 'button');
	want = played(BUILT_IN, { say: 'Bees carry water to the hive' });
	await same(page, want, 'a sentence sent with the button');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'scale');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('What you typed, weighed by the network counted on the whole text, gives it to part 3, 3.17 bits ahead of part 1.');
	// a sentence of more words than the scale draws rows for: its first words a row each, the rest in one row, and
	// the last row brought into view by the End key; none of its words is a word of the text, so the parts' sizes decide
	const eighty = 'if so we do it as is '.repeat(12).trim().slice(0, weigh.SAY_MOST);
	await type(page, eighty);
	want = played(BUILT_IN, { say: eighty });
	await same(page, want, 'a sentence of eighty words');
	expect([await page.locator('#pg-scale .wg-w').count(), await page.locator('#pg-scale .wg-w').last().textContent()], 'a row a word as far as the scale draws, then one for the rest').toEqual([ROWS_MOST + 2, 'and 20 more words']);
	await expect(page.locator('#pg-answer')).toContainText('Of its 80 words, none is a word of this text, so the parts\' sizes alone decide.');
	await page.locator('#pg-view-scale').focus();
	await page.keyboard.press('End');
	await expect(page.locator('#pg-read')).toHaveText('The rest of the sentence, 20 more words, is weighed and not drawn word by word: at its end part 1 and part 2 stand level.');
	// the page scrolls by whole pixels and the scale's edge may stand between two, so a row brought into view may
	// reach a pixel or so past the screen's edge: a row out of sight is its whole height out
	const seen = await page.evaluate(() => { const pane = document.getElementById('pg-view-scale').getBoundingClientRect(), row = document.querySelector('#pg-scale .wg-w.on').getBoundingClientRect(); return [row.top >= pane.top - 1, row.bottom <= pane.bottom + 1, row.top >= -2, row.bottom <= innerHeight + 2]; });
	expect(seen, 'the last row is in its place and on the screen').toEqual([true, true, true, true]);
	// a sentence longer than the box takes is cut to what the play reads
	await page.locator('#pg-say').evaluate((e, long) => { e.value = long; }, 'the moon and the tide '.repeat(30));
	await page.press('#pg-say', 'Enter');
	await settled(page);
	const cut = 'the moon and the tide '.repeat(30).trim().slice(0, weigh.SAY_MOST);
	await same(page, played(BUILT_IN, { say: cut }), 'a sentence longer than the play reads');
	await expect.poll(async () => (await address(page)).say).toBe(cut);
	// the box emptied: the text's sentence is back on the scale, weighed alone by the networks as they stand
	await page.fill('#pg-say', '');
	await settled(page);
	await same(page, played(BUILT_IN), 'the box emptied', { cursor: 0 });
	await expect.poll(() => address(page)).toEqual({});
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`over ${2 + M} calls, the rest standing from the run before\\.$`));
	// a word pressed in the list is added to the box and the sentence weighed; another, and one from the weights' table
	await page.click(`#pg-list .pg-word[data-t="${term(want, 'tides')}"]`);
	await settled(page);
	await expect(page.locator('#pg-say')).toHaveValue('tides');
	await same(page, played(BUILT_IN, { say: 'tides' }), 'a word from the list', { cursor: 0 });
	await page.click(`#pg-list .pg-word[data-t="${term(want, 'wall')}"]`);
	await settled(page);
	await view(page, 'weights');
	await expect(page.locator('#pg-read')).toHaveText('Press a word to add it to the sentence on the scale.');
	await page.click(`#pg-weights .pg-pick[data-t="${term(want, 'stones')}"]`);
	await settled(page);
	await expect(page.locator('#pg-say')).toHaveValue('tides wall stones');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'scale');
	want = played(BUILT_IN, { say: 'tides wall stones' });
	await same(page, want, 'three words pressed', { cursor: 0 });
	expect(want.r.view.decided, 'two words of the wall outweigh one of the tides, by more than two bits and under four').toEqual([3, 3, 3, -1]);
	await expect.poll(() => address(page)).toEqual({ say: 'tides wall stones' });
	// a word found with the box over the list and taken with Enter is added too
	await page.fill('#pg-find', 'honey');
	await page.press('#pg-find', 'Enter');
	await settled(page);
	await expect(page.locator('#pg-say')).toHaveValue('tides wall stones honey');
	await expect(page.locator('#pg-what')).toHaveText('what you typed');
	// a link carries the sentence, the margin and the view; a word that is no word of the text is struck through and weighs nothing
	await page.goto('/play/weigh/?say=xyzzy+the+hive&margin=one&view=text');
	await settled(page);
	want = played(BUILT_IN, { say: 'xyzzy the hive' });
	await same(page, want, 'a link to a sentence', { margin: 'one' });
	await expect(page.locator('#pg-say')).toHaveValue('xyzzy the hive');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'text');
	await expect(page.locator('#pg-read')).toHaveText('Press a sentence to read what the test says of it; press it again to put it on the scale.');
	expect(await page.locator('#pg-scale .wg-w').evaluateAll((es) => es.map((e) => [e.textContent, e.className, getComputedStyle(e).textDecorationLine])), 'a word not in the text is struck through, one left out is not').toEqual([['no word yet', 'wg-w base', 'none'], ['xyzzy', 'wg-w un', 'line-through'], ['the', 'wg-w nt', 'none'], ['hive', 'wg-w', 'none']]);
	await expect(page.locator('#pg-answer')).toContainText('Of its 3 words, 1 is a word of this text (hive); xyzzy is not in it and weighs nothing. Common words are left out.');
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('the text shows what the test says of each sentence: one stood at and read out, pressed again onto the scale and weighed alone, the margins, the parts and the deal, and a link back to it all', async ({ page }) => {
	const { errors } = await open(page);
	let want = played(BUILT_IN);
	await view(page, 'text');
	await expect(page.locator('#pg-read')).toHaveText(`${sentenceSays(want.W, want.r, 0, 'any').join('')} It is on the scale.`);
	// a sentence pressed is stood at, and what the test said of it is read out: nothing runs
	const ran = await page.locator('#pg-status').textContent();
	await page.click('#pg-passages .ws[data-s="19"]');
	await same(page, want, 'a sentence stood at', { cursor: 19 });
	await expect(page.locator('#pg-read')).toHaveText('Sentence 20 is of part 3. The network counted without it gives it to part 2, 0.68 bits ahead of part 4: wrong. Press it again, or Enter, to put it on the scale.');
	expect([await page.locator('#pg-status').textContent(), await page.locator('#pg').getAttribute('data-view')], 'a sentence stood at runs nothing and stays in the text').toEqual([ran, 'text']);
	await expect.poll(() => address(page)).toEqual({ view: 'text' });
	// pressed again it goes on the scale: that sentence alone is weighed, by the network counted without it
	await page.click('#pg-passages .ws[data-s="19"]');
	await settled(page);
	want = played(BUILT_IN, { pick: 19 });
	await same(page, want, 'a sentence put on the scale', { cursor: 19 });
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'scale');
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`^Done in [\\d.,]+ ms: [\\d.,]+ ms inside fastwsp over ${2 + M} calls, the rest standing from the run before\\.$`));
	expect(await calls(page), 'the calls each step has taken: the sentence\'s own again, the rest standing').toEqual(['1', '1', '1', '1', '1', '1', String(M), String(M)]);
	await expect.poll(() => address(page)).toEqual({ s: '20' });
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('Sentence 20 is of part 3. The network counted without it gives it to part 2, 0.68 bits ahead of part 4: wrong.');
	// its own part has a line of its own on the scale, neither the leader's nor the next's
	expect(await page.locator('#pg-scale polyline').evaluateAll((es) => es.map((e) => [e.dataset.c, e.getAttribute('class')]).sort()), 'the lines of sentence 20: part 2 leads, part 4 next, part 3 its own').toEqual([['0', 'wl'], ['1', 'wl lead'], ['2', 'wl own'], ['3', 'wl next']]);
	const stroke = (c) => page.locator(`#pg-scale polyline[data-c="${c}"]`).evaluate((e) => getComputedStyle(e).stroke);
	expect(new Set([await stroke(0), await stroke(1), await stroke(2), await stroke(3)]).size, 'four lines, each told from the others').toBe(4);
	// a bit asked for, the test no longer answers it: its mark in the text changes, and so does the row and the grid
	await view(page, 'text');
	await page.click('#pg-margin [data-margin="one"]');
	await same(page, want, 'a bit asked for', { margin: 'one', cursor: 19 });
	await expect(page.locator('#pg-read')).toHaveText('Sentence 20 is of part 3. The network counted without it has part 2 ahead of part 4 by 0.68 bits, not the 1 bit asked for: no answer. It is on the scale.');
	expect(await page.locator('#pg-passages .ws[data-s="19"]').evaluate((e) => [e.className, getComputedStyle(e, '::after').content]), 'the sentence is marked as not answered').toEqual(['ws mute on at', '"no answer"']);
	await page.click('#pg-margin [data-margin="any"]');
	// the keys: from sentence to sentence, the test's word on each read out, and Enter puts the one stood at on the scale
	await page.locator('#pg-view-text').focus();
	for (const [key, cursor] of [['ArrowRight', 20], ['ArrowDown', 21], ['ArrowLeft', 20], ['End', 33], ['ArrowRight', 33], ['Home', 0], ['ArrowUp', 0], ['ArrowRight', 1]]) {
		await page.keyboard.press(key);
		expect(await page.locator('#pg-passages .ws.at').evaluateAll((es) => es.map((e) => +e.dataset.s)), `${key} in the text`).toEqual([cursor]);
		await expect(page.locator('#pg-read')).toHaveText(`${sentenceSays(want.W, want.r, cursor, 'any').join('')} Press it again, or Enter, to put it on the scale.`);
	}
	await same(page, want, 'the keys in the text', { cursor: 1 });
	await page.keyboard.press('Enter');
	await settled(page);
	want = played(BUILT_IN, { pick: 1 });
	await same(page, want, 'the sentence stood at, put on the scale with Enter', { cursor: 1 });
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'scale');
	await expect.poll(() => address(page)).toEqual({ s: '2' });
	// the parts: eight of them cut the text inside its paragraphs, and the test gets half wrong; the sentence stays on the scale
	await page.selectOption('#pg-parts', '8');
	await settled(page);
	want = played(BUILT_IN, { parts: 8, pick: 1 });
	await same(page, want, 'eight parts', { cursor: 1 });
	expect([want.r.by, Array.from(want.r.starts), want.r.rows[0].wrong, want.r.rows[0].risk], 'eight parts, cut sentence by sentence').toEqual(['sentences', [0, 4, 9, 13, 17, 21, 26, 30], 17, '1/2']);
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`over ${6 + 2 * M} calls\\.$`));
	await view(page, 'score');
	expect(await page.locator('#pg-grid tbody tr').evaluateAll((trs) => trs.map((tr) => tr.children.length)), 'the grid: a row a part, a column a part and one for no answer').toEqual(new Array(8).fill(10));
	// the deal: another seed, other hands, and the score moves a little
	await page.selectOption('#pg-parts', '4');
	await settled(page);
	await page.selectOption('#pg-deal', '5');
	await settled(page);
	want = played(BUILT_IN, { deal: 5, pick: 1 });
	await same(page, want, 'the fifth deal', { cursor: 1 });
	expect(want.r.rows.map((x) => [x.right, x.wrong, x.asked]), 'the fifth deal has two wrong on any lead where the first has one').toEqual([[32, 2, 0], [32, 0, 2], [31, 0, 3], [22, 0, 12]]);
	await expect.poll(() => address(page)).toEqual({ deal: '5', view: 'score', s: '2' });
	// a link carries the dials, the margin, the view and the sentence on the scale
	await page.goto('/play/weigh/?parts=3&deal=2&margin=two&view=text&s=30');
	await settled(page);
	want = played(BUILT_IN, { parts: 3, deal: 2, pick: 29 });
	await same(page, want, 'a link to a run', { margin: 'two' });
	expect([want.r.by, Array.from(want.r.starts)], 'three parts: the two middle paragraphs are one').toEqual(['paragraphs', [0, 9, 26]]);
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'text');
	await expect(page.locator('#pg-read')).toHaveText('Sentence 30 is of part 3. The network counted without it gives it to part 3, 12.45 bits ahead of part 1: right. It is on the scale.');
	await expect.poll(() => address(page)).toEqual({ parts: '3', deal: '2', margin: 'two', view: 'text', s: '30' });
	// what a link asks for that the play does not offer is the play's own: the dials as they begin, the first sentence
	await page.goto('/play/weigh/?parts=5&deal=99&margin=none&view=nowhere&s=400');
	await settled(page);
	await same(page, played(BUILT_IN), 'a link that asks for what is not offered');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'scale');
	await expect.poll(() => address(page)).toEqual({});
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('a text of the visitor\'s own is divided, counted and weighed in the browser: kept there, a sentence typed against it kept out of the address, fewer parts where it is short, none where it is too short, and its marks its words', async ({ page }) => {
	const { errors, hosts, host } = await open(page, '?say=tides+wall&s=7');
	expect(await kept(page), 'nothing kept before a text is loaded').toEqual({});
	// a sentence typed on the text built in is not carried to another text
	await load(page, 'trades.txt', TRADES);
	await settled(page);
	let want = played(TRADES);
	await same(page, want, 'a text of the visitor\'s own');
	expect([want.r.n, want.r.terms, want.r.k, want.r.by, Array.from(want.r.starts), want.r.rows.map((x) => [x.right, x.wrong, x.asked])], 'four paragraphs, four parts, every sentence answered right on any lead').toEqual([16, 71, 4, 'paragraphs', [0, 4, 8, 12], [[16, 0, 0], [16, 0, 0], [10, 0, 6], [4, 0, 12]]]);
	await expect(page.locator('#pg-say')).toHaveValue('');
	expect(await kept(page), 'the text is kept in the browser\'s private file system').toEqual({ 'trades.txt': TRADES });
	await expect(page.locator('#pg-meta')).toContainText('read from the private file system');
	await rested(page);
	expect(await address(page), 'nothing of the text in the address').toEqual({});
	// a sentence typed against it is weighed and stays out of the address; so does a word pressed
	await type(page, 'The smith turns the wheel of the loom');
	want = played(TRADES, { say: 'The smith turns the wheel of the loom' });
	await same(page, want, 'a sentence typed against the visitor\'s text');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('What you typed, weighed by the network counted on the whole text, gives it to part 1, 0.77 bits ahead of part 2.');
	await rested(page);
	expect(await address(page), 'a sentence typed against a visitor\'s text is not in the address').toEqual({});
	await page.click(`#pg-list .pg-word[data-t="${term(want, 'iron')}"]`);
	await settled(page);
	await expect(page.locator('#pg-say')).toHaveValue('The smith turns the wheel of the loom iron');
	await rested(page);
	expect(await address(page), 'a word of a visitor\'s text is not in the address').toEqual({});
	expect(page.url(), 'no word of the visitor\'s text in the address').not.toMatch(/smith|loom|iron|wheel|say=/i);
	// a sentence of it put on the scale: its number may stand in the address, its words do not
	await page.fill('#pg-say', '');
	await settled(page);
	await view(page, 'text');
	await weighed(page, 5);
	want = played(TRADES, { pick: 5 });
	await same(page, want, 'a sentence of the visitor\'s text on the scale', { cursor: 5 });
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('Sentence 6 is of part 2. The network counted without it gives it to part 2, 1.39 bits ahead of part 4: right.');
	await expect.poll(() => address(page)).toEqual({ s: '6' });
	// another text chosen is another run: nothing typed, its first sentence on the scale
	await type(page, 'the forge fire');
	await page.selectOption('#pg-text', '');
	await settled(page);
	await same(page, played(BUILT_IN), 'the text built in, chosen again');
	await expect(page.locator('#pg-say')).toHaveValue('');
	await expect.poll(() => address(page)).toEqual({});

	// a text of five sentences has two parts, not the four asked for, and the page says so
	const few = 'The tide comes in over the sand. The tide goes out again. The moon pulls the sea. A wall stands on the hill. Stones lie on stones along the wall.';
	await load(page, 'few.txt', few);
	await settled(page);
	want = played(few);
	await same(page, want, 'a text of five sentences');
	expect([want.r.n, want.r.k, want.r.asked, want.r.by, Array.from(want.r.starts)]).toEqual([5, 2, 4, 'sentences', [0, 3]]);
	await expect(page.locator('#pg-answer')).toContainText('The text is divided into 2 parts, not the 4 asked for: a part needs two sentences, cut at even places, sentence by sentence: sentences 1 to 3 and sentences 4 to 5.');
	await expect(page.locator('#pg-parts')).toHaveValue('4');
	// a text too short to divide into parts is said to be, in every view, and nothing is weighed
	const short = 'One sentence here. And a second one. A third to end.';
	await load(page, 'short.txt', short);
	await settled(page);
	want = played(short);
	expect([want.r.n, want.r.k, want.r.view, want.r.rows]).toEqual([3, 0, null, null]);
	await same(page, want, 'a text too short to divide');
	await expect(page.locator('#pg-sum')).toHaveText('too short to divide');
	await expect(page.locator('#pg-read')).toHaveText('The text is too short to divide into parts.');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('The text is 3 sentences: too short to divide into parts. Each part needs two sentences, one to count while the other is held out. Load a longer text.');
	await view(page, 'score');
	await expect(page.locator('#pg-rows')).toHaveText('The text is too short to divide into parts: each part needs two sentences, one to count while the other is held out.');
	await view(page, 'weights');
	await expect(page.locator('#pg-weights')).toHaveText('The text is too short to divide into parts.');
	await view(page, 'text');
	await page.click('#pg-passages .ws[data-s="1"]');
	await page.click('#pg-passages .ws[data-s="1"]');
	await page.locator('#pg-view-text').focus();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('Enter');
	await page.click('#pg-margin [data-margin="two"]');
	await same(page, want, 'a text too short to divide, its sentences and its keys pressed', { margin: 'two' });
	await page.click('#pg-margin [data-margin="any"]');
	await type(page, 'a second sentence');
	await same(page, played(short, { say: 'a second sentence' }), 'a text too short to divide, a sentence typed at it');
	await page.locator('#pg-view-scale').focus();
	await page.keyboard.press('ArrowDown');
	await expect(page.locator('#pg-read')).toHaveText('The text is too short to divide into parts.');

	// a text's own marks are its words: nothing in it is taken as markup, on the scale, in the text, the tables, the answer or the title
	const odd = `A <b>bold</b> tide & the "moon" <img src=x onerror="document.title=1"> rise over the sea. The <i>tide</i> turns <script>document.title=2</script> twice a day. The moon pulls the tide & the sea follows.\n\nNo tide here, only a <u>wall</u> of stones laid dry. One stone on two & two on one. A cope of stones on edge along the top of the wall.`;
	await load(page, 'odd.txt', odd);
	await settled(page);
	want = played(odd);
	await same(page, want, 'a text holding marks of its own');
	expect([want.r.n, want.r.k, want.r.by, Array.from(want.r.starts)]).toEqual([6, 3, 'sentences', [0, 2, 4]]);
	const marked = `<b>tide</b> & <img src=x onerror="document.title=3"> wall`;
	await type(page, marked);
	want = played(odd, { say: marked });
	await same(page, want, 'a sentence of marks typed against it');
	expect(await page.locator('#pg-scale .wg-w').allTextContents(), 'the marks typed, each a word on the scale').toEqual(['no word yet', 'b', 'tide', 'b', 'img', 'src', 'x', 'onerror', 'document', 'title', '3', 'wall']);
	await view(page, 'text');
	await weighed(page, 0);
	want = played(odd, { pick: 0 });
	await same(page, want, 'its first sentence, marks and all, on the scale', { cursor: 0 });
	expect(flat(await page.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' ')))).toBe(flat(want.W.sentences.join(' ')));
	expect(await page.locator(':is(#pg-view-scale, #pg-view-text, #pg-view-weights, #pg-view-score, #pg-answer, #pg-read, #pg-list) :is(img, u, i, script, b:not(.wg-ends b, .wp-h b, #pg-read b, #pg-answer b))').count(), 'elements made of the text\'s marks').toBe(0);
	expect(await page.title()).toMatch(/^Weigh the words/);
	await rested(page);
	expect(await address(page)).toEqual({});

	// the next visit: the texts are still kept; the page opens on the text built in
	await page.goto('/play/weigh/');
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

test('a text near the most the playground takes: every sentence dealt, counted, weighed by a network that never read it and counted again, the text drawn in part, a sentence of it and a sentence typed on the scale, the module\'s memory small', async ({ page }) => {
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
	const { W, r } = want;
	expect([r.n, r.terms, r.k, r.by, r.rows.map((x) => [x.right, x.wrong, x.asked])], 'its sentences by the thousand, in four parts at its paragraphs, most answered right, fewer answered and fewer wrong as more is asked').toEqual([15691, 5842, 4, 'paragraphs', [[14889, 801, 1], [14760, 584, 347], [14605, 505, 581], [14074, 468, 1149]]]);
	await same(page, want, 'a text of 1.9 million characters');
	// the module's memory for the whole run stays small beside the text
	const whole = await page.locator('#pg-meta').textContent();
	const [, held, unit] = whole.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit, whole).toBe('MiB');
	expect(+held, `the module's memory for 1.9 million characters, in MiB: ${whole}`).toBeLessThan(HELD_MOST);
	// the text drawn as far as its 400th sentence, and said so; the test covers every sentence
	expect(await page.locator('#pg-passages .ws').count()).toBe(SHOWN.sentences);
	await expect(page.locator('#pg-drawn')).toHaveText(`The first ${num(SHOWN.sentences)} of the text's ${num(r.n)} sentences are drawn; the play counts and weighs them all.`);
	await expect(page.locator('#pg-sum')).toHaveText('15,690 of 15,691 sentences answered · 801 wrong');
	// a sentence of it on the scale: weighed alone, in a few calls, with little of the module's memory
	await view(page, 'text');
	await weighed(page, 321, 60000);
	want = played(text, { pick: 321 });
	await same(page, want, 'a sentence of the long text on the scale', { cursor: 321 });
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`over ${2 + M} calls, the rest standing from the run before\\.$`));
	const part = (await page.locator('#pg-meta').textContent()).match(/memory ([\d.]+) (KiB|MiB)/);
	expect(part[2] === 'KiB' ? +part[1] / 1024 : +part[1], 'the module\'s memory for one sentence weighed, in MiB').toBeLessThan(3);
	// a sentence typed against it: the whole play runs again, and nothing of it reaches the address
	const typed = Array.from({ length: 30 }, (_, i) => W.shown[(i * 37) % 900]).join(' ').slice(0, weigh.SAY_MOST).replace(/\s+\S*$/, '');
	await type(page, typed, 'Enter', 180000);
	want = played(text, { say: typed });
	await same(page, want, 'a sentence typed against the long text', { cursor: 321 });
	expect(await page.locator('#pg-scale .wg-w').count(), 'a row a word, the start before them').toBe(typed.split(' ').length + 1);
	await rested(page);
	expect(await address(page), 'a sentence typed against a visitor\'s text is not in the address').toEqual({});
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(await kept(page)).toEqual({});
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('Weigh the words at every width: nothing past the screen or its own frame, each part where it belongs, every view with room, its buttons large enough for a finger, the scale\'s rows and plot in line', async ({ page }) => {
	const { errors } = await open(page, `?say=${SAY.replace(/ /g, '+')}&margin=two&parts=8`);
	for (const width of [320, 360, 390, 600, 768, 1024, 1180, 1366, 1680]) {
		await page.setViewportSize({ width, height: 900 });
		for (const v of ['scale', 'text', 'weights', 'score']) {
			await view(page, v);
			await frames(page);
			await frames(page);
			const m = await page.evaluate((v) => {
				const pg = document.getElementById('pg'), box = (e) => e.getBoundingClientRect(), frame = box(pg);
				const out = (e, inside = frame) => Math.max(0, inside.left - box(e).left, box(e).right - inside.right);
				const part = (sel) => { const b = box(pg.querySelector(sel)); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
				const shown = document.getElementById(`pg-view-${v}`), inside = box(shown);
				const rows = [...pg.querySelectorAll('#pg-scale .wg-w')], plot = pg.querySelector('#pg-scale .wg-plot'), bands = [...pg.querySelectorAll('#pg-scale .wr')];
				return {
					page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					parts: Object.fromEntries(['.pg-bar', '.pg-words', '.pg-stage', '.pg-found', '.pg-maths', '.pg-foot'].map((s) => [s, part(s)])),
					spills: [...pg.querySelectorAll('.pg-bar > *, .pg-stage-head > *, .pg-time > *, .pg-ctl-m > *, .pg-cuts > *, .pg-seg > *, .pg-view, .pg-found, .pg-maths, .pg-words, .pg-answer p, .pg-steps > li, .pg-read')].filter((e) => e.offsetParent && out(e) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} ${e.textContent.slice(0, 12)} by ${out(e).toFixed(1)}`),
					inner: [...shown.querySelectorAll('p, table, svg, ol, .wg, .wp')].filter((e) => e.offsetParent && out(e, inside) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} by ${out(e, inside).toFixed(1)}`).slice(0, 4),
					formulas: [...pg.querySelectorAll('.pg-maths .f-m')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length,
					view: { w: Math.round(inside.width), h: Math.round(inside.height), across: shown.scrollWidth - shown.clientWidth },
					buttons: [...pg.querySelectorAll('.pg-weighing .pg-btn, #pg-margin button, .pg-stage-head .pg-seg button')].map((b) => [b.textContent, Math.round(box(b).width), Math.round(box(b).height)]),
					box: Math.round(box(document.getElementById('pg-say')).width),
					seg: [...pg.querySelectorAll('.pg-stage-head .pg-seg button')].map((b) => [b.innerText.trim(), Math.round(box(b).height), Math.round(box(b).top)]),
					// the scale: each word's row and its band of the plot at one height, the plot wide enough to read, no word cut short
					scale: v !== 'scale' ? null : { n: rows.length, apart: Math.max(...rows.map((li, i) => Math.abs(box(li).top - box(bands[i]).top))), tall: Math.max(...rows.map((li, i) => Math.abs(box(li).height - box(bands[i]).height))), plot: Math.round(box(plot).width), share: box(plot).width / inside.width, cut: rows.filter((li) => li.scrollWidth > li.clientWidth + 1).map((li) => li.textContent), pulls: [...pg.querySelectorAll('#pg-scale .wg-pulls li')].filter((li) => li.offsetParent).length, cap: box(document.getElementById('pg-scale-cap')).height },
					facts: v === 'score' ? [...shown.querySelectorAll('tr.pg-facts')].filter((tr) => tr.offsetParent).length : null, wide: v === 'score' || v === 'weights' ? [...shown.querySelectorAll('th.pg-wide')].filter((th) => th.offsetParent).length : null,
					grid: v === 'score' ? [...shown.querySelectorAll('#pg-grid tbody tr')].map((tr) => tr.children.length) : null,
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
			expect(m.box, `${at}: the box for a sentence is ${m.box} wide`).toBeGreaterThanOrEqual(150);
			// the four views are named on one line; on the narrowest screens without their article
			expect(m.seg.map((s) => s[0]), `${at}: the views' names`).toEqual(width <= 360 ? ['scale', 'text', 'weights', 'score'] : ['the scale', 'the text', 'the weights', 'the score']);
			expect([m.seg.every((s) => s[1] < 34), new Set(m.seg.map((s) => s[2])).size], `${at}: the views' names on one line, none broken: ${m.seg}`).toEqual([true, 1]);
			if (m.scale) {
				expect([m.scale.n, m.scale.apart < 0.6, m.scale.tall < 0.6], `${at}: the scale's ${m.scale.n} rows, each beside its band of the plot`).toEqual([12, true, true]);
				expect([m.scale.plot >= 130, m.scale.share >= 0.4], `${at}: the plot is ${m.scale.plot} wide, ${m.scale.share.toFixed(2)} of its place`).toEqual([true, true]);
				expect(m.scale.cut, `${at}: a word of the scale cut short`).toEqual([]);
				// what each word did stands beside the plot where there is room, and is left to the line read out where there is not
				expect(m.scale.pulls, `${at}: what each word did, beside the plot`).toBe(width <= 560 ? 0 : 12);
				expect(m.scale.cap, `${at}: the scale says what its lines are`).toBeGreaterThan(10);
			}
			// the score's table: its counts in columns where there is room, else in a row under each margin; the grid whole
			if (v === 'score') {
				expect([m.facts > 0, m.wide > 0], `${at}: the table shows the counts once, in columns or in a row under each`).toEqual(m.view.w <= 560 ? [true, false] : [false, true]);
				expect(m.grid, `${at}: the grid, a row a part and a column a part and one for none`).toEqual(new Array(8).fill(10));
			}
			if (m.marks) for (const h of m.marks) expect(h >= 18, `${at}: a sentence to press is ${h} high`).toBe(true);
			// where each part stands: three columns on a wide screen, two on a middling one, one on a phone
			const p = m.parts, left = (a, b) => p[a].x + p[a].w <= p[b].x + 1, above = (a, b) => p[a].y + p[a].h <= p[b].y + 1;
			if (width > 1180) expect([left('.pg-words', '.pg-stage'), left('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths'), above('.pg-bar', '.pg-stage')], `${at}: words, stage, then what it found over the steps`).toEqual([true, true, true, true]);
			else if (width > 760) expect([left('.pg-words', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths')], `${at}: words beside the stage, what it found and the steps below`).toEqual([true, true, true]);
			else expect([above('.pg-bar', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-words'), above('.pg-words', '.pg-maths'), above('.pg-maths', '.pg-foot')], `${at}: one column, the stage first`).toEqual([true, true, true, true, true]);
		}
	}
	expect(errors).toEqual([]);
});

// The page follows the system's theme. In each, the three lines the scale draws apart are told from the plot's
// ground and from each other, the words down its side read against theirs, and what the test says of a sentence,
// drawn small on the text, reads against its own ground.
test('Weigh the words in light and in dark: the scale\'s lines told from their ground and from each other, its words and the marks on the text readable', async ({ page }) => {
	const bad = [], seen = [];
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
			const line = (k) => { const l = q(`#pg-scale polyline.${k}`); return l ? [k, ratio(seen(l, css(l, 'stroke')), seen(l)), css(l, 'stroke')] : [k, null, null]; };
			const word = (sel) => { const e = q(sel); return e ? ratio(seen(e, css(e, 'color')), seen(e)) : null; };
			const mark = (sel) => { const e = q(sel); return e ? ratio(seen(e, css(e, 'backgroundColor', '::after'), css(e, 'color', '::after')), seen(e, css(e, 'backgroundColor', '::after'))) : null; };
			return { lines: ['lead', 'next', 'own'].map(line), dashed: [...document.querySelectorAll('#pg-scale polyline')].filter((l) => css(l, 'strokeDasharray') !== 'none').map((l) => l.getAttribute('class').replace('wl ', '')), word: word('#pg-scale .wg-w:not(.nt):not(.base):not(.un)'), out: word('#pg-scale .wg-w.nt'), start: word('#pg-scale .wg-w.base'), pull: q('#pg-scale .wg-pulls').offsetParent ? word('#pg-scale .wg-pulls li:not(.nt)') : null, no: mark('#pg-passages .ws.no'), mute: mark('#pg-passages .ws.mute') };
		});
		// sentence 20 on the scale, on any lead: its own part's line beside the leader's and the next's; it is the one the test has wrong
		let m = await measured();
		for (const [k, c] of m.lines) if (!(c >= 3)) bad.push(`${scheme}: the ${k} line is ${c} to 1 against the plot's ground`);
		if (new Set(m.lines.map((l) => l[2])).size !== 3) bad.push(`${scheme}: the three lines are not each a colour of their own: ${m.lines.map((l) => l[2])}`);
		// the part the sentence is in is dashed, so it is told from the others without its colour
		if (m.dashed.join() !== 'own') bad.push(`${scheme}: the lines dashed are ${m.dashed}`);
		for (const k of ['word', 'out', 'start'].concat(m.pull === null ? [] : ['pull'])) if (!(m[k] >= 4.5)) bad.push(`${scheme}: ${k} on the scale is ${m[k]} to 1 against its ground`);
		await view(page, 'text');
		await expect(page.locator('#pg-passages .ws.no')).toBeVisible();
		m = await measured();
		if (!(m.no >= 4.5)) bad.push(`${scheme}: the mark on a sentence answered wrongly is ${m.no} to 1`);
		// two bits asked for: the sentence is not answered, and marked so
		await page.click('#pg-margin [data-margin="two"]');
		m = await measured();
		if (!(m.mute >= 4.5)) bad.push(`${scheme}: the mark on a sentence not answered is ${m.mute} to 1`);
		seen.push(`${scheme}: ${JSON.stringify(m)}`);
	}
	expect(bad, `${bad.join('\n')}\n${seen.join('\n')}`).toEqual([]);
});
