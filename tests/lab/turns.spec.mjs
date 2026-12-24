// Where it turns (/play/turns/), the playground's fourth play: each thing a visitor can do there done, and what the
// page then shows held against the same run made here from the same sources, in a real browser (the installed
// Chrome), against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as fw from '@fastwsp/fastwsp';
import { read, SHOWN } from '../../src/play/words.js';
import * as turns from '../../src/play/turns.js';
import { textHtml, stripSays, rowsHtml, answerHtml, sumSays, after, STRIP } from '../../src/play/turns-view.js';
import { MOST, FOLDER } from '../../src/play/store.js';
import { PIECES } from '../../src/notebook/tiling.js';

const file = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const RULES = { splitter: file('public/text/lex-splitter.txt'), porter: file('public/text/lex-porter-1980.txt'), stop: file('public/text/stop-english.txt') };
const VERSION = JSON.parse(file('node_modules/@fastwsp/fastwsp/package.json')).version;
const BUILT_IN = PIECES.join('\n\n');
const HELD_MOST = 24;                               // MiB of the module's memory for the longest text; 9 measured
const STEPS = ['LEX-SPLIT', 'LEX-PORTER', 'LEX-TEXTTILING', 'LEX-TEXTTILING-DEPTH', 'STAT-PK', 'STAT-WINDOWDIFF'];
const HOLDS = { scores: true, depths: true, cuts: true, probes: true };
const ROWS = turns.CUTOFFS.length + turns.BASES.length;
const num = (n) => n.toLocaleString('en-GB');
const flat = (s) => s.replace(/\s+/g, ' ').trim();
// markup as a reader sees it: its words
const words = (html) => flat(html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));

// The play as the page's Worker runs it, run here, and counted again as the page's second Worker counts it.
function played(text, opts = {}) {
	const o = { ...turns.DEFAULTS, ...opts };
	const W = read(fw, RULES, text, undefined, turns.asks(o));
	const r = turns.run(fw, W, turns.settle(W, o));
	return { W, r, c: turns.check(W, r), text };
}
const term = (g, word) => { const t = g.W.shown.indexOf(word); if (t < 0) throw new Error(`${word} is no term of the text`); return t; };
// the turns as the page keeps them once one is marked or taken away at gap g: the words they stand at
function toggled(g, gap) {
	const { r } = g, gapOf = (s) => Math.round(s / r.w) - 1;
	return Array.from(r.seams).includes(gap) ? Array.from(r.turns).filter((s) => gapOf(s) !== gap) : Array.from(turns.turnsOf([...r.turns, after(r, gap)], r.n));
}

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
	await page.goto('/play/turns/' + query);
	await settled(page);
	return { errors, hosts, host: new URL(page.url()).host };
}
const address = (page) => Object.fromEntries(new URL(page.url()).searchParams);
// the address follows a gap picked once the picking rests: a check of what stays out of it waits past that
const rested = (page) => page.waitForTimeout(400);
// The page's run is the run made here: the dials and the cutoff, the run in a line, the answer word for word, every
// gap of the text marked as cut or as a turn or neither, the gap picked and its two blocks, the strip's lanes, the
// words followed, each listed word's ring, the score's table, the buttons, and the second count holding.
async function same(page, want, what, { cut = turns.DEFAULTS.cut, gap = -1, picked = [] } = {}) {
	const { W, r, c } = want, cuts = turns.cutsOf(r, cut), seams = Array.from(r.seams);
	expect(c, `${what}: the run made here holds against its own second count`).toEqual(HOLDS);
	await expect(page.locator('#pg-w')).toHaveValue(String(r.w));
	await expect(page.locator('#pg-k')).toHaveValue(String(r.k));
	expect(await page.locator('#pg-cut [role=radio]').evaluateAll((bs) => bs.map((b) => [b.dataset.cut, b.getAttribute('aria-checked')])), `${what}: the cutoff chosen`).toEqual(turns.CUTOFFS.map((x) => [x.id, String(x.id === cut)]));
	await expect(page.locator('#pg-sum'), `${what}: the run in a line`).toHaveText(sumSays(r, cut));
	expect(flat(await page.locator('#pg-answer').textContent()), `${what}: the answer`).toBe(words(answerHtml(W, r, cut, { ok: true, ...c })));
	// counted again in whole numbers, by a Worker that holds nothing of fastwsp's: all four hold
	await expect(page.locator('#pg-answer .pg-again.ok .pg-yes'), `${what}: the second count`).toHaveCount(4);
	await expect(page.locator('#pg-answer .pg-not')).toHaveCount(0);
	// the text: a mark at every gap drawn, a cut and a turn where the run has them, the gap picked and no other
	const [, drawn, gaps] = textHtml(W, r);
	const marks = await page.locator('#pg-passages .tg').evaluateAll((es) => es.map((e) => [+e.dataset.g, e.classList.contains('cut'), e.classList.contains('turn'), e.classList.contains('hot')]));
	expect(marks, `${what}: the text's gaps`).toEqual(Array.from({ length: gaps }, (_, g) => [g, cuts.includes(g), seams.includes(g), g === gap]));
	await expect(page.locator('#pg-drawn')).toHaveText(drawn);
	const tinted = await page.locator('#pg-passages .tq').evaluateAll((es) => es.filter((e) => e.classList.contains('bl') || e.classList.contains('br')).map((e) => [+e.dataset.u, e.classList.contains('bl')]));
	const sequences = Math.min(r.units, gaps + 1), block = [];
	if (gap >= 0) for (let u = Math.max(0, gap - r.k + 1); u <= Math.min(r.units - 1, gap + r.k); u++) if (u < sequences) block.push([u, u <= gap]);
	expect(tinted, `${what}: the two blocks of the gap picked`).toEqual(block);
	// the strip: a band a stretch and a line a cut, a tick a turn, a lane a word followed; a line across at the gap picked
	const lanes = await page.locator('#pg-lanes .ts-row').evaluateAll((rows) => rows.map((row) => ({ name: row.querySelector('.ts-k').textContent, bands: row.querySelectorAll('rect').length, at: [...row.querySelectorAll('line')].map((l) => +l.getAttribute('x1')) })));
	const xOf = (word) => +((STRIP * word) / r.n).toFixed(1), uniq = (xs) => [...new Set(xs)];
	expect(lanes.slice(0, 2), `${what}: the strip's cuts and turns`).toEqual([
		{ name: 'fastwsp cuts', bands: cuts.length + 1, at: uniq(cuts.map((g) => xOf(after(r, g)))) },
		{ name: r.own ? 'your turns' : 'paragraphs', bands: 0, at: uniq(seams.map((g) => xOf(after(r, g)))) },
	]);
	expect(lanes.slice(2).map((l) => [l.name, l.at.length > 0]), `${what}: the words followed along the strip`).toEqual(picked.map((t) => [W.shown[t], true]));
	await expect(page.locator('#pg-strip')).toHaveAttribute('aria-label', stripSays(r, cut));
	expect(await page.locator('#pg-strip-x').isHidden(), `${what}: the strip's line at the gap picked`).toBe(gap < 0);
	expect(await page.locator('#pg-picked .pt[data-t]').evaluateAll((es) => es.map((e) => +e.dataset.t)), `${what}: the words followed`).toEqual(picked);
	const lit = await page.locator('#pg-passages .pw.on').evaluateAll((es) => [...new Set(es.map((e) => +e.dataset.t))]);
	expect(lit.sort((a, b) => a - b), `${what}: the words lit in the text`).toEqual(picked.filter((t) => Array.from(W.term.slice(0, gaps < r.units - 1 ? (gaps + 1) * r.w : r.n)).includes(t)).sort((a, b) => a - b));
	// each listed word: followed or not, and in how many of the stretches it stands
	const of = turns.spread(W, r, cuts), stretches = cuts.length + 1;
	const list = await page.locator('#pg-list .pg-word').evaluateAll((bs) => bs.map((b) => [+b.dataset.t, b.getAttribute('aria-pressed'), b.querySelector('.pg-place')?.textContent ?? null, b.classList.contains('best')]));
	const order = [...W.terms.keys()].sort((a, b) => W.count[b] - W.count[a] || a - b).slice(0, SHOWN.terms);
	expect(list, `${what}: the list's words`).toEqual(order.map((t) => [t, String(picked.includes(t)), stretches > 1 ? `${of[t]}/${stretches}` : null, !picked.includes(t) && stretches > 1 && of[t] === 1 && W.count[t] > 1]));
	// the score's table: a row a way of cutting, the one shown marked
	expect(flat(await page.locator('#pg-rows').textContent()), `${what}: the score's table`).toBe(words(rowsHtml(r, cut)));
	expect(await page.locator('#pg-rows tr.hot').evaluateAll((trs) => trs.map((tr) => tr.dataset.cut)), `${what}: the row of the cutoff shown`).toEqual(r.rows ? [cut] : []);
	// what can be done next
	const turn = gap >= 0 && seams.includes(gap);
	await expect(page.locator('#pg-mark')).toHaveText(turn ? 'Unmark this turn' : 'Mark a turn here');
	await expect(page.locator('#pg-mark')).toHaveAttribute('aria-pressed', String(turn));
	expect([await page.locator('#pg-mark').isDisabled(), await page.locator('#pg-reset').isDisabled()], `${what}: the buttons to press`).toEqual([gap < 0, !r.own]);
}
// the texts kept in the browser's private file system, each with what it holds
const kept = (page) => page.evaluate(async (folder) => {
	const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(folder, { create: true }), out = {};
	for await (const [name, h] of dir.entries()) out[name] = await (await h.getFile()).text();
	return out;
}, FOLDER);
async function load(page, name, text, mimeType = 'text/plain') {
	await page.setInputFiles('#pg-file', { name, mimeType, buffer: Buffer.from(text, 'utf8') });
}
const stepTimes = (page) => page.locator('.pg-steps > li').evaluateAll((lis) => lis.map((li) => [li.dataset.code, li.classList.contains('ran'), li.querySelector('.pg-ms').textContent]));
const calls = async (page) => (await stepTimes(page)).map((s) => (s[2].match(/^(\d+) calls/) || [, s[2] ? '1' : '0'])[1]);
const frames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
// a press on the strip, a share of the way along the text
async function pressStrip(page, share) {
	await page.locator('#pg-lanes .ts-l').first().scrollIntoViewIfNeeded();
	const box = await page.locator('#pg-lanes .ts-l').first().boundingBox();
	await page.mouse.click(box.x + box.width * share, box.y + box.height / 2);
}
// a press on a chart, a share of the way along its plot (the plot runs the length of its axis)
async function pressChart(page, id, share, down = 0.3) {
	// a press past the foot of the screen presses nothing: the chart is brought into view first, as a finger would have it
	await page.locator(`#${id}`).evaluate((svg) => svg.scrollIntoView({ block: 'center' }));
	const at = await page.locator(`#${id}`).evaluate((svg, [share, down]) => {
		const b = svg.getBoundingClientRect(), axis = svg.querySelector('.ch-axis, .tp-lane'), w = svg.viewBox.baseVal.width;
		const x0 = +(axis.getAttribute('x1') ?? axis.getAttribute('x')), pw = axis.hasAttribute('x1') ? +axis.getAttribute('x2') - x0 : +axis.getAttribute('width');
		return { x: b.left + ((x0 + pw * share) * b.width) / w, y: b.top + b.height * down };
	}, [share, down]);
	await page.mouse.click(at.x, at.y);
}

// a text of this test's own, with no paragraph to it: a mill on a river, then a forge
const MILL = [
	'The river turns the mill wheel, and the mill wheel turns the stone. The stone grinds the grain the farmers bring to the mill.',
	'When the river runs low in a dry summer the wheel slows, and the miller waits for rain. Rain on the hills fills the river again.',
	'A miller reads the river as a sailor reads the wind. The river tells the miller how much grain the stone will grind before dark.',
	'The smith lights the forge before dawn and feeds the fire with charcoal. The bellows breathe, and the fire turns from red to white.',
	'Iron goes into the fire grey and comes out glowing. The smith lays the iron on the anvil and the hammer rings on the iron.',
	'A blade is drawn out by the hammer, quenched in oil, and ground on a wet wheel. The smith tests the edge of the blade on a hair.',
];

test('Where it turns opens on its first run from the site alone: the run made here, counted again, its Workers closed, and the page whole before any script', async ({ page, browser }) => {
	const { errors, hosts, host } = await open(page);
	const want = played(BUILT_IN);
	const { W, r } = want;
	await same(page, want, 'the first run');
	expect([r.n, r.units, turns.cutsOf(r, 'liberal'), Array.from(r.seams), r.probe, r.rows[0].pk], 'the first run, as the page\'s account of it has it').toEqual([637, 32, [6, 15, 22, 30], [7, 15, 23], 4, '5/28']);
	await expect(page.locator('#pg-read')).toHaveText('Press a gap, in the text, on the strip or on the curve, to see what it compares.');
	// a mark holds no word of its own, so the text read is the text: the stylesheet says which is a cut and which a turn
	const says = (g, pseudo) => page.locator(`#pg-passages .tg[data-g="${g}"]`).evaluate((e, p) => getComputedStyle(e, p).content, pseudo);
	expect([await says(6, '::before'), await says(7, '::after'), await says(15, '::before'), await page.locator('#pg-passages .tg').evaluateAll((es) => es.map((e) => e.textContent).join(''))], 'a cut, a turn, a cut at a turn, and no word in any mark').toEqual(['"cut"', '"turn"', '"cut at a turn"', '']);
	// every Worker the run started is closed: the one that held fastwsp, the one that counted again, the store's
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// what it cost, said at the foot: every call into fastwsp counted, the module's memory, where the text was
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`^Done in [\\d.,]+ ms: [\\d.,]+ ms inside fastwsp over ${3 + turns.CUTOFFS.length + 2 * ROWS} calls\\.$`));
	const meta = await page.locator('#pg-meta').textContent();
	expect(meta).toMatch(new RegExp(`^fastwsp ${VERSION.replace(/\./g, '\\.')}, ready in [\\d.,]+ ms · its module's memory [\\d.]+ (KiB|MiB) · the text [\\d.]+ KiB, built in · the Worker closed$`));
	const [, held, unit] = meta.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit === 'KiB' ? +held / 1024 : +held, 'the module\'s memory for the text built in, in MiB').toBeLessThan(3);
	// each step of the play ran and says how long it took: one pass of the block comparison, the depth stage a
	// cutoff, and a probe read for each way of cutting
	const steps = await stepTimes(page);
	expect(steps.map((s) => s[0])).toEqual(STEPS);
	for (const [code, ran, took] of steps) expect([code, ran, /^(\d+ calls, )?[\d.,]+ ms$/.test(took)], `${code} ran and is timed: ${took}`).toEqual([code, true, true]);
	expect(await calls(page), 'the calls each step took').toEqual(['1', '1', '1', String(turns.CUTOFFS.length), String(ROWS), String(ROWS)]);
	await expect.poll(() => address(page)).toEqual({});
	expect([...hosts], 'everything came from the site itself').toEqual([host]);

	// the plays lead to each other
	await expect(page.locator('.pg-play > *')).toHaveText(['The play', 'What lights up', 'Find and score', 'Ask to guess', 'Where it turns', 'Weigh the words', 'Learn by mistakes', 'Write the rules', 'Squeeze the words', 'Where it stops']);
	await page.click('.pg-play a[href="/play/guess/"]');
	await expect(page).toHaveURL(/\/play\/guess\/$/);
	await expect(page.locator('.pg-play strong')).toHaveText('Ask to guess');
	await page.click('.pg-play a[href="/play/turns/"]');
	await expect(page).toHaveURL(/\/play\/turns\/$/);
	await settled(page);
	await same(page, want, 'come back to from the third play');
	for (const from of ['/play/', '/play/find/']) {
		await page.goto(from);
		await page.click('.pg-play a[href="/play/turns/"]');
		await expect(page.locator('.pg-play strong')).toHaveText('Where it turns');
		await settled(page);
	}
	expect(errors).toEqual([]);

	// with no script at all, the page already holds this run and its answer, counted when the site was built
	const bare = await browser.newContext({ javaScriptEnabled: false }), still = await bare.newPage();
	await still.goto('/play/turns/');
	expect(flat(await still.locator('#pg-answer').textContent()), 'without scripts: the answer').toBe(`${words(answerHtml(W, r, 'liberal', { ok: true, ...want.c }))} Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.`);
	expect(flat(await still.locator('#pg-passages').textContent()), 'without scripts: the text, word for word, with nothing of the marks in it').toBe(flat(W.sentences.join(' ')));
	expect(await still.locator('#pg-passages .tg').evaluateAll((es) => es.filter((e) => e.classList.contains('cut')).map((e) => +e.dataset.g)), 'without scripts: the cuts marked').toEqual(turns.cutsOf(r, 'liberal'));
	expect(await still.locator('#pg-passages .tg.turn').count()).toBe(r.seams.length);
	expect(await still.locator('#pg-lanes .ts-cuts rect').count(), 'without scripts: the strip').toBe(turns.cutsOf(r, 'liberal').length + 1);
	await expect(still.locator('#pg-sum')).toHaveText(sumSays(r, 'liberal'));
	expect(flat(await still.locator('#pg-rows').textContent())).toBe(words(rowsHtml(r, 'liberal')));
	await expect(still.locator('#pg-status')).toHaveText('Not run yet.');
	await bare.close();
});

test('a gap picked in the text, on the strip and by the keys; a turn marked there and taken away, and the paragraphs\' own again; each cutoff; each dial; words followed: each the run made here, only the scoring run again, and the address carries the run', async ({ page }) => {
	const { errors } = await open(page);
	let g = played(BUILT_IN), state = {};
	// a gap of the text pressed: its two blocks tinted, and what it compares read out; nothing is run
	await page.click('#pg-passages .tg[data-g="6"]');
	state = { gap: 6 };
	await same(page, g, 'a gap of the text picked', state);
	await expect(page.locator('#pg-read')).toHaveText('Gap 7, after word 140: the blocks either side are 0.08 alike, 0.09 smoothed, at a depth of 0.49: fastwsp cuts here. Both hold loaf, water, add; only before, dough, flour, yeast; only after, moon, tides, day.');
	await expect.poll(() => address(page)).toEqual({ gap: '7' });
	await expect(page.locator('#pg-status')).toHaveText(/over 16 calls\.$/);
	// a turn marked there: the scoring alone runs again, on the cuts as they stand, and the turns are the reader's now
	await page.click('#pg-mark');
	await settled(page);
	g = played(BUILT_IN, { turns: toggled(g, 6) });
	await same(page, g, 'a turn marked at a gap', state);
	expect([g.r.own, Array.from(g.r.seams)]).toEqual([true, [6, 7, 15, 23]]);
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`^Done in [\\d.,]+ ms: [\\d.,]+ ms inside fastwsp over ${2 * ROWS} calls, the rest standing from the run before\\.$`));
	expect(await calls(page), 'the calls scoring again takes: a probe read for each way of cutting').toEqual(['1', '1', '1', String(turns.CUTOFFS.length), String(ROWS), String(ROWS)]);
	await expect.poll(() => address(page)).toEqual({ gap: '7', turns: '140.155.322.482' });
	await expect(page.locator('#pg-read')).toContainText('fastwsp cuts here, and you say it turns here.');
	// the paragraph's own turn beside it taken away, by the keys: the next gap, then Enter
	await page.locator('#pg-view-text').focus();
	await page.keyboard.press('ArrowRight');
	state = { gap: 7 };
	await same(page, g, 'the next gap by a key', state);
	await page.keyboard.press('Enter');
	await settled(page);
	g = played(BUILT_IN, { turns: toggled(g, 7) });
	await same(page, g, 'a turn taken away by Enter', state);
	expect([Array.from(g.r.turns), Array.from(g.r.seams), g.r.rows[0].pk]).toEqual([[140, 322, 482], [6, 15, 23], '3/28']);
	await expect.poll(() => address(page)).toEqual({ gap: '8', turns: '140.322.482' });
	// Home and End, and the keys stop at the text's ends
	await page.keyboard.press('Home');
	await page.keyboard.press('ArrowLeft');
	await same(page, g, 'the first gap', { gap: 0 });
	await page.keyboard.press('End');
	await page.keyboard.press('ArrowRight');
	await same(page, g, 'the last gap', { gap: g.r.units - 2 });
	// a press on the strip picks the gap nearest it
	await pressStrip(page, 322 / g.r.n);
	state = { gap: 15 };
	await same(page, g, 'a gap picked on the strip', state);
	await expect(page.locator('#pg-mark')).toHaveText('Unmark this turn');
	const wide = (await page.locator('#pg-mark').boundingBox()).width;
	// the pointer passing over the strip, nothing pressed, picks nothing: the way from a gap to the button crosses it
	const over = await page.locator('#pg-lanes .ts-l').first().boundingBox();
	await page.mouse.move(over.x + over.width * 0.1, over.y + over.height / 2);
	await page.mouse.move(over.x + over.width * 0.8, over.y + over.height / 2);
	await same(page, g, 'the pointer passed over the strip', state);
	// every turn taken away: nothing to score against, said so, and still counted again
	for (const at of [6, 15, 23]) {
		await page.click(`#pg-passages .tg[data-g="${at}"]`);
		await page.click('#pg-mark');
		await settled(page);
	}
	g = played(BUILT_IN, { turns: [] });
	state = { gap: 23 };
	await same(page, g, 'every turn taken away', state);
	expect([g.r.own, g.r.rows]).toEqual([true, null]);
	await expect(page.locator('#pg-sum')).toHaveText('4 cuts · no turn to score them against');
	// the button says what it would do now, in the room it had: nothing beside it moves when its words change
	await expect(page.locator('#pg-mark')).toHaveText('Mark a turn here');
	expect(Math.abs((await page.locator('#pg-mark').boundingBox()).width - wide), 'the button keeps its width when its words change').toBeLessThan(0.6);
	await expect(page.locator('#pg-answer')).toContainText('You have marked no turn, so there is nothing to hold the cuts against.');
	await expect.poll(() => address(page)).toEqual({ gap: '24', turns: 'none' });
	await expect(page.locator('#pg-status')).toHaveText(/over 0 calls, the rest standing from the run before\.$/);
	// the paragraphs' own again
	await page.click('#pg-reset');
	await settled(page);
	g = played(BUILT_IN);
	await same(page, g, 'the paragraphs\' own turns again', state);
	await expect.poll(() => address(page)).toEqual({ gap: '24' });

	// what is read out of a gap is under the cutoff shown: the last gap is cut by the liberal cutoff and not by the fixed one
	await page.locator('#pg-view-text').focus();
	await page.keyboard.press('End');
	await expect(page.locator('#pg-read')).toHaveText(/^Gap 31, after word 620: .* at a depth of 0\.\d\d: fastwsp cuts here\. Both hold /);
	await page.click('#pg-cut [data-cut="quarter"]');
	await expect(page.locator('#pg-read')).toHaveText(/^Gap 31, after word 620: .* at a depth of 0\.\d\d: no cut here\. Both hold /);
	await page.click('#pg-cut [data-cut="liberal"]');
	await page.click('#pg-passages .tg[data-g="23"]');
	await same(page, g, 'the gap picked before', state);
	// each cutoff: nothing is run, the cuts shown are that cutoff's, and the answer and the address say so
	for (const [cut, by] of [['quarter', 'button'], ['conservative', 'key'], ['liberal', 'row']]) {
		if (by === 'button') await page.click(`#pg-cut [data-cut="${cut}"]`);
		else if (by === 'key') { await page.locator('#pg-cut [data-cut="quarter"]').focus(); await page.keyboard.press('ArrowLeft'); }
		else { await page.click('.pg-seg [data-view="score"]'); await page.click(`#pg-rows .pg-pick[data-cut="${cut}"]`); await page.click('.pg-seg [data-view="text"]'); }
		await same(page, g, `the ${cut} cutoff, by its ${by}`, { ...state, cut });
		await expect.poll(() => address(page)).toEqual({ gap: '24', ...(cut === 'liberal' ? {} : { cut }) });
		await expect(page.locator('#pg-status')).toHaveText(/over 10 calls, the rest standing from the run before\.$/);
	}
	expect(turns.cutsOf(g.r, 'quarter')).toEqual([6, 15, 22]);
	// a word followed, from the list and from the text; a fourth lets the first go; pressed again, it is let go
	const [moon, loaf, wall, stones] = ['moon', 'loaf', 'wall', 'stones'].map((w) => term(g, w));
	await page.click(`#pg-list .pg-word[data-t="${moon}"]`);
	await same(page, g, 'a word of the list followed', { ...state, picked: [moon] });
	await page.locator(`#pg-passages .pw[data-t="${loaf}"]`).first().click();
	await same(page, g, 'a word of the text followed', { ...state, picked: [moon, loaf] });
	await expect.poll(() => address(page)).toEqual({ gap: '24', words: 'moon loaf' });
	expect(await page.locator('#pg-lanes .ts-word').first().evaluate((row) => row.querySelectorAll('line').length), 'a tick wherever the word stands').toBe(g.W.count[moon]);
	// each tick at its word's place along the text, on the strip's own width
	const places = Array.from(g.W.term, (t, i) => (t === moon ? i : -1)).filter((i) => i >= 0);
	expect(await page.locator('#pg-lanes .ts-word').first().evaluate((row) => [...row.querySelectorAll('line')].map((l) => +l.getAttribute('x1'))), 'each tick where its word stands').toEqual([...new Set(places.map((i) => ((STRIP * (i + 0.5)) / g.r.n).toFixed(1)))].map(Number));
	await page.click(`#pg-list .pg-word[data-t="${wall}"]`);
	await page.fill('#pg-find', 'stone');
	await page.keyboard.press('Enter');
	await page.fill('#pg-find', '');
	await same(page, g, 'a fourth word followed', { ...state, picked: [loaf, wall, stones] });
	await page.click(`#pg-list .pg-word[data-t="${wall}"]`);
	await same(page, g, 'a word let go', { ...state, picked: [loaf, stones] });
	// the dials: another size is another run, the turns kept as the words they stand at, the words still followed
	await page.click('#pg-passages .tg[data-g="15"]');
	await page.click('#pg-mark');
	await settled(page);
	g = played(BUILT_IN, { turns: toggled(g, 15) });
	await page.selectOption('#pg-w', '10');
	await settled(page);
	g = played(BUILT_IN, { w: 10, turns: Array.from(g.r.turns) });
	await same(page, g, 'sequences of ten words', { picked: [loaf, stones] });
	expect([g.r.units, Array.from(g.r.turns), Array.from(g.r.seams)]).toEqual([64, [155, 482], [15, 47]]);
	await expect(page.locator('#pg-status')).toHaveText(/over 16 calls\.$/);
	await page.selectOption('#pg-k', '10');
	await settled(page);
	g = played(BUILT_IN, { w: 10, k: 10, turns: Array.from(g.r.turns) });
	await same(page, g, 'blocks of ten sequences', { picked: [loaf, stones] });
	await expect.poll(() => address(page)).toEqual({ w: '10', k: '10', turns: '155.482', words: 'loaf stones' });
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);

	// a link opens the run it names: the dials, the cutoff, the view, the gap, the turns and the words followed
	await page.goto('/play/turns/?w=10&k=10&cut=quarter&view=curve&gap=16&turns=155.482&words=Tides+LOAF+zzz');
	await settled(page);
	g = played(BUILT_IN, { w: 10, k: 10, turns: [155, 482] });
	await same(page, g, 'a link to a run', { cut: 'quarter', gap: 15, picked: [term(g, 'tides'), loaf] });
	await expect(page.locator('.pg-seg [data-view="curve"]')).toHaveAttribute('aria-checked', 'true');
	await expect.poll(() => address(page)).toEqual({ w: '10', k: '10', cut: 'quarter', view: 'curve', gap: '16', turns: '155.482', words: 'tides loaf' });
	// what a link cannot name is left out: sizes the play does not offer, a gap the text does not have, turns that are no words of it
	await page.goto('/play/turns/?w=7&k=x&cut=deep&view=sky&gap=900&turns=0.x.-4.99999.322&words=zzz');
	await settled(page);
	g = played(BUILT_IN, { turns: [322] });
	await same(page, g, 'a link that names what the play has not');
	await expect.poll(() => address(page)).toEqual({ turns: '322' });
	await page.goto('/play/turns/?turns=none&gap=0');
	await settled(page);
	await same(page, played(BUILT_IN, { turns: [] }), 'a link to no turn at all');
	await expect.poll(() => address(page)).toEqual({ turns: 'none' });
	expect(errors).toEqual([]);
});

test('the curve of every gap\'s score and depth, and the probes of the two measures, each moved along by a press and by the keys; a turn marked from the curve; the table of the cuts scored', async ({ page }) => {
	const { errors } = await open(page, '?view=curve');
	let g = played(BUILT_IN);
	const { r } = g, gaps = r.units - 1, cuts = turns.cutsOf(r, 'liberal');
	await frames(page);
	// the curve: a dot a gap, the smoothed line through every gap, a bar a depth (the cut ones apart), a line a cut, a flag a turn
	const curve = page.locator('#pg-curve');
	expect(await curve.locator('.tc-dot').count(), 'a dot a gap').toBe(gaps);
	expect(await curve.locator('.pg-line').evaluate((p) => p.getAttribute('d').split('L').length), 'the smoothed line, a point a gap').toBe(gaps);
	const depths = r.depths.map(turns.value);
	expect(await curve.locator('.tc-depth').evaluateAll((ps) => ps.map((p) => p.getAttribute('d').split('M').length - 1)), 'a bar a depth above 0: the gaps not cut, and the cuts').toEqual([depths.filter((d, i) => d > 0 && !cuts.includes(i)).length, cuts.length]);
	expect(await curve.locator('.tc-cut').evaluate((p) => p.getAttribute('d').split('M').length - 1), 'a line a cut').toBe(cuts.length);
	expect(await curve.locator('.tc-turn').evaluate((p) => p.getAttribute('d').split('M').length - 1), 'a flag a turn').toBe(r.seams.length);
	// each mark stands where its gap is along the text
	const plot = await curve.evaluate((svg) => { const a = svg.querySelector('.ch-axis'); return { x0: +a.getAttribute('x1'), pw: +a.getAttribute('x2') - +a.getAttribute('x1') }; });
	const gx = (i) => plot.x0 + (plot.pw * Math.min(r.n, after(r, i))) / r.n;
	const dots = await curve.locator('.tc-dot').evaluateAll((cs) => cs.map((c) => +c.getAttribute('cx')));
	dots.forEach((x, i) => expect(Math.abs(x - gx(i)), `gap ${i + 1}'s dot stands at its place`).toBeLessThan(0.06));
	expect((await curve.locator('.tc-cut').getAttribute('d')).split('M').slice(1).map((s) => +s.split(' ')[0]), 'the cuts\' lines').toEqual(cuts.map((c) => +gx(c).toFixed(1)));
	// nothing is picked yet: no line, no blocks
	expect(await curve.locator('.ch-cross, .tc-ring, .tc-bl, .tc-br').evaluateAll((es) => es.map((e) => e.hasAttribute('hidden')))).toEqual([true, true, true, true]);
	expect(await curve.locator('.ch-cross, .tc-ring, .tc-bl, .tc-br').evaluateAll((es) => es.map((e) => getComputedStyle(e).display)), 'what the chart hides is not drawn').toEqual(['none', 'none', 'none', 'none']);
	// a press on the curve picks the gap nearest it; passing over it picks nothing
	await pressChart(page, 'pg-curve', after(r, 15) / r.n);
	await same(page, g, 'a gap picked on the curve', { gap: 15 });
	await expect(page.locator('#pg-read')).toHaveText(/^Gap 16, after word 320: the blocks either side are 0\.\d\d alike, 0\.\d\d smoothed, at a depth of 0\.37: fastwsp cuts here, and a paragraph begins nearest here\. Both hold /);
	await expect.poll(() => address(page)).toEqual({ view: 'curve', gap: '16' });
	expect(Math.abs(+(await curve.locator('.ch-cross').getAttribute('x1')) - gx(15)), 'the curve\'s line at the gap picked').toBeLessThan(0.06);
	const band = await curve.locator('.tc-bl, .tc-br').evaluateAll((es) => es.map((e) => [+e.getAttribute('x'), +e.getAttribute('width')]));
	// gap 16's two blocks, six sequences of twenty words each side of word 320
	const b = { left: [200, 320], right: [320, 440] }, x = (word) => plot.x0 + (plot.pw * word) / r.n;
	expect([r.w, r.k]).toEqual([20, 6]);
	band.forEach(([at, wide], i) => { const [from, to] = i ? b.right : b.left; expect([Math.abs(at - x(from)) < 0.06, Math.abs(wide - (x(to) - x(from))) < 0.06], `the ${i ? 'second' : 'first'} block's band`).toEqual([true, true]); });
	const box = await curve.boundingBox();
	await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
	await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.3);
	await same(page, g, 'the pointer passed over the curve', { gap: 15 });
	// the keys move from gap to gap, and Enter marks a turn there: the scoring alone runs again
	await page.locator('#pg-view-curve').focus();
	await page.keyboard.press('ArrowLeft');
	await page.keyboard.press('Enter');
	await settled(page);
	g = played(BUILT_IN, { turns: toggled(g, 14) });
	await same(page, g, 'a turn marked from the curve', { gap: 14 });
	expect(await curve.locator('.tc-turn').evaluate((p) => p.getAttribute('d').split('M').length - 1), 'a flag a turn, the one marked with them').toBe(4);
	await expect(page.locator('#pg-status')).toHaveText(/over 10 calls, the rest standing from the run before\.$/);
	await page.click('#pg-reset');
	await settled(page);
	g = played(BUILT_IN);
	// another cutoff moves the line across the depths, and the cut bars with it
	await page.click('#pg-cut [data-cut="quarter"]');
	await frames(page);
	const quarter = turns.cutsOf(r, 'quarter');
	expect(await curve.locator('.tc-depth.cut').evaluate((p) => p.getAttribute('d').split('M').length - 1)).toBe(quarter.length);
	const lines = await curve.evaluate((svg) => ({ off: +svg.querySelector('.tc-off').getAttribute('y1'), base: +svg.querySelectorAll('.ch-axis')[1].getAttribute('y1') }));
	expect(lines.base - lines.off, 'the fixed cutoff stands above the depths\' floor').toBeGreaterThan(10);
	// each cutoff's line stands at its own depth: the mean depth less one deviation, less half of one, a quarter of the scale
	const scale = 2 ** r.f, mean = depths.reduce((a, d) => a + d, 0) / depths.length / scale, sd = Math.sqrt(depths.reduce((a, d) => a + (d / scale - mean) ** 2, 0) / depths.length);
	const rise = {}, floored = {};
	for (const cut of ['quarter', 'conservative', 'liberal']) {
		await page.click(`#pg-cut [data-cut="${cut}"]`);
		await frames(page);
		floored[cut] = await page.locator('#pg-curve-floor').isVisible();
		rise[cut] = await curve.evaluate((svg) => +svg.querySelectorAll('.ch-axis')[1].getAttribute('y1') - +svg.querySelector('.tc-off').getAttribute('y1'));
	}
	// (on this text the mean depth less one deviation is under nought, so the liberal line lies on the floor: every valley is deep enough)
	const at = (depth) => Math.max(0, depth) / 0.25;
	expect(floored, 'the caption says when a cutoff lies on the floor, and only then').toEqual({ quarter: false, conservative: false, liberal: true });
	expect([mean - sd < 0, Math.abs(rise.liberal / rise.quarter - at(mean - sd)) < 0.02, Math.abs(rise.conservative / rise.quarter - at(mean - sd / 2)) < 0.02, rise.conservative > 4], `the cutoffs' lines stand ${JSON.stringify(rise)} above the floor, the mean depth ${mean.toFixed(3)} and its deviation ${sd.toFixed(3)}`).toEqual([true, true, true, true]);
	await page.click('#pg-cut [data-cut="liberal"]');

	// the score: a lane for the turns and one for the cuts, and a lane a measure, dark where it counts a probe
	await page.click('.pg-seg [data-view="score"]');
	await frames(page);
	const chart = page.locator('#pg-probes');
	// the lanes of a run under some cuts, held against a count made here: Pk's lane dark where one side has a boundary
	// inside the probe and the other none, WindowDiff's where the two have not as many
	const lanesHold = async (x, cutsNow, what) => {
		const { ref, hyp } = turns.probes(x.units, Array.from(x.seams), cutsNow, x.probe);
		const pk = Array.from(ref, (a, i) => (a > 0) !== (hyp[i] > 0)), wd = Array.from(ref, (a, i) => a !== hyp[i]);
		expect(await chart.locator('.tp-turn').evaluate((p) => p.getAttribute('d').split('M').length - 1), `${what}: a tick a turn`).toBe(x.seams.length);
		expect(await chart.locator('.tp-cut').evaluate((p) => p.getAttribute('d').split('M').length - 1), `${what}: a tick a cut`).toBe(cutsNow.length);
		const lane = await chart.evaluate((svg) => { const ls = [...svg.querySelectorAll('.tp-lane')]; return { x0: +ls[0].getAttribute('x'), pw: +ls[0].getAttribute('width'), tops: ls.map((l) => +l.getAttribute('y')) }; });
		const px = (u) => lane.x0 + (lane.pw * u) / x.units;
		const missed = await chart.locator('.tp-miss').evaluateAll((rs) => rs.map((e) => [+e.getAttribute('y'), +e.getAttribute('x')]));
		const want = [...pk.map((m, i) => (m ? [lane.tops[2], px(i + x.probe / 2)] : null)), ...wd.map((m, i) => (m ? [lane.tops[3], px(i + x.probe / 2)] : null))].filter(Boolean);
		expect(missed.length, `${what}: a dark place for each probe a measure counts`).toBe(want.length);
		missed.forEach(([y, at], i) => expect([y, Math.abs(at - want[i][1]) < 0.06], `${what}: the ${i + 1}th probe counted stands in its lane at its place`).toEqual([want[i][0], true]));
		expect([pk.filter(Boolean).length, wd.filter(Boolean).length], `${what}: the probes counted are the row's penalties`).toEqual([x.rows[0].pkPenalties, x.rows[0].windowDiffPenalties]);
		return { ref, hyp, pk, wd, px };
	};
	const { ref, hyp, pk, wd, px } = await lanesHold(r, cuts, 'the first run');
	// it opens at the first probe a measure counts, read out; a press and the keys move it
	const first = wd.indexOf(true), says = (i) => {
		const many = (n) => (n ? `${n} ${n === 1 ? 'boundary' : 'boundaries'}` : 'no boundary');
		return `Probe ${i + 1} of ${ref.length}: its ends are sequences ${i + 1} and ${i + r.probe + 1}. Between them the turns put ${many(ref[i])} and the cuts ${many(hyp[i])}: ${pk[i] ? 'both measures count it, one side with a boundary inside and the other with none.' : wd[i] ? 'WindowDiff counts it, Pk does not, since each side has one at least, and not as many.' : 'neither measure counts it.'}`;
	};
	await expect(page.locator('#pg-read')).toHaveText(says(first));
	await page.locator('#pg-view-score').focus();
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('#pg-read')).toHaveText(says(first + 1));
	await page.keyboard.press('Home');
	await page.keyboard.press('ArrowLeft');
	await expect(page.locator('#pg-read')).toHaveText(says(0));
	await page.keyboard.press('End');
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('#pg-read')).toHaveText(says(ref.length - 1));
	const span = await chart.locator('.tp-win').evaluate((e) => [+e.getAttribute('x'), +e.getAttribute('width')]);
	expect([Math.abs(span[0] - px(ref.length - 1 + 0.5)) < 0.06, Math.abs(span[1] - (px(r.probe) - px(0))) < 0.06], 'the probe picked spans its sequences over the turns and the cuts').toEqual([true, true]);
	await pressChart(page, 'pg-probes', (12 + r.probe / 2 + 0.5) / r.units, 0.4);
	await expect(page.locator('#pg-read')).toHaveText(says(12));
	// the table: the three cutoffs and the two that need no reading, each with its cuts and both measures, exact
	expect(await page.locator('#pg-rows tr:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => [tr.dataset.cut, tr.cells[1].textContent]))).toEqual(r.rows.map((row) => [row.id, String(row.cuts)]));
	await expect(page.locator('#pg-rows tr[data-cut="liberal"]:not(.pg-facts)')).toContainText('0.179 5/28');
	await expect(page.locator('#pg-rows tr[data-cut="every"]:not(.pg-facts)')).toContainText('0.571 4/7');
	// another cutoff chosen from the table: the probes are counted against its cuts
	await page.click('#pg-rows .pg-pick[data-cut="quarter"]');
	await frames(page);
	await same(page, g, 'a cutoff chosen from the table', { cut: 'quarter', gap: 14 });
	expect(await chart.locator('.tp-cut').evaluate((p) => p.getAttribute('d').split('M').length - 1)).toBe(quarter.length);
	const q = turns.probes(r.units, Array.from(r.seams), quarter, r.probe);
	expect(await chart.locator('.tp-miss').count()).toBe(Array.from(q.ref, (a, i) => ((a > 0) !== (q.hyp[i] > 0) ? 1 : 0) + (a !== q.hyp[i] ? 1 : 0)).reduce((a, b) => a + b, 0));
	await expect(page.locator('#pg-rows .pg-pick[data-cut="quarter"]')).toBeFocused();
	// A turn marked beside another, so that one probe holds two turns and one cut: WindowDiff counts it and Pk lets it
	// pass. Here the two measures differ, and each is shown in its own lane, its own column and its own words.
	await page.click('#pg-rows .pg-pick[data-cut="liberal"]');
	await page.click('#pg-mark');
	await settled(page);
	g = played(BUILT_IN, { turns: toggled(g, 14) });
	await frames(page);
	await same(page, g, 'a turn marked beside another', { gap: 14 });
	const two = await lanesHold(g.r, cuts, 'two turns in one probe');
	expect([Array.from(g.r.seams), g.r.probe, two.pk.filter(Boolean).length, two.wd.filter(Boolean).length, g.r.rows[0].pk, g.r.rows[0].windowDiff]).toEqual([[7, 14, 15, 23], 3, 6, 8, '6/29', '8/29']);
	await expect(page.locator('#pg-sum')).toHaveText('4 cuts · Pk 0.207 · WindowDiff 0.276');
	expect(await page.locator('#pg-rows tr[data-cut="liberal"]:not(.pg-facts)').evaluate((tr) => [...tr.cells].map((c) => c.textContent.trim())), 'a row of the table: its cuts, then Pk, then WindowDiff').toEqual(['liberal', '4', '0.207 6/29', '0.276 8/29']);
	expect(await page.locator('#pg-rows tr.pg-facts[data-cut="liberal"]').evaluate((tr) => tr.textContent.trim()), 'the same in the row a narrow table shows').toBe('Pk 0.207 6/29, WindowDiff 0.276 8/29');
	await expect(page.locator('#pg-answer')).toContainText('Against your turns, by a probe of 3 sequences: Pk 0.207 (6/29) and WindowDiff 0.276 (8/29)');
	await pressChart(page, 'pg-probes', (13 + g.r.probe / 2 + 0.5) / g.r.units, 0.4);
	const fourteenth = 'Probe 14 of 29: its ends are sequences 14 and 17. Between them the turns put 2 boundaries and the cuts 1 boundary: WindowDiff counts it, Pk does not, since each side has one at least, and not as many.';
	await expect(page.locator('#pg-read')).toHaveText(fourteenth);
	// the pointer passing over the probes, nothing pressed, moves nothing
	const pb = await chart.boundingBox();
	await page.mouse.move(pb.x + pb.width * 0.3, pb.y + pb.height * 0.4);
	await page.mouse.move(pb.x + pb.width * 0.7, pb.y + pb.height * 0.4);
	await expect(page.locator('#pg-read')).toHaveText(fourteenth);
	expect(errors).toEqual([]);
});

test('a text of a visitor\'s own: with no paragraphs, nothing to score until a turn is marked; with paragraphs, scored against them; nothing of it in the address, its marks written as words, there on the next visit, gone when forgotten', async ({ page }) => {
	const { errors, hosts, host } = await open(page, '?words=moon');
	expect(await kept(page), 'nothing kept before a text is loaded').toEqual({});
	// a turn marked and a word followed on the text built in are not carried to another text
	await page.click('#pg-passages .tg[data-g="3"]');
	await page.click('#pg-mark');
	await settled(page);
	const flatText = MILL.join(' ');
	await load(page, 'the mill.txt', flatText);
	await expect(page.locator('#pg-text')).toHaveValue('the mill.txt');
	await settled(page);
	let g = played(flatText);
	await same(page, g, 'a text of one paragraph');
	expect([g.r.units, g.r.starts.length, g.r.rows, g.r.own]).toEqual([8, 0, null, false]);
	expect(await kept(page), 'the text is kept as written').toEqual({ 'the mill.txt': flatText });
	await expect(page.locator('#pg-meta')).toContainText('read from the private file system');
	await expect(page.locator('#pg-answer')).toContainText('The text is one paragraph, so there is nothing to hold the cuts against.');
	await rested(page);
	expect(address(page), 'nothing of the text in the address').toEqual({});
	// a turn marked where the mill ends and the forge begins: now the cuts are scored, and no word of it reaches the address
	const seam = Math.round(g.W.first[6] / g.r.w) - 1;
	await page.click(`#pg-passages .tg[data-g="${seam}"]`);
	await page.click('#pg-mark');
	await settled(page);
	g = played(flatText, { turns: toggled(g, seam) });
	await same(page, g, 'a turn marked on a visitor\'s text', { gap: seam });
	expect([g.r.own, Array.from(g.r.seams), g.r.rows.length]).toEqual([true, [seam], ROWS]);
	const forge = term(g, 'smith');
	await page.click(`#pg-list .pg-word[data-t="${forge}"]`);
	await same(page, g, 'a word of it followed', { gap: seam, picked: [forge] });
	await rested(page);
	expect(address(page), 'a visitor\'s turns and words in the address').toEqual({ gap: String(seam + 1) });
	expect(page.url()).not.toMatch(/smith|mill|river|forge|turns=|words=/i);
	// the same text with its paragraphs: scored against them at once
	const paras = [MILL.slice(0, 3).join(' '), MILL.slice(3).join(' ')].join('\n\n');
	await load(page, 'two.md', `# A mill\n\n${MILL.slice(0, 3).join(' ')}\n\n## A forge\n\n${MILL.slice(3).join(' ')}`, 'text/markdown');
	await expect(page.locator('#pg-text')).toHaveValue('two.md');
	await settled(page);
	g = played(`A mill.\n\n${MILL.slice(0, 3).join(' ')}\n\nA forge.\n\n${MILL.slice(3).join(' ')}`);
	await same(page, g, 'a Markdown text with paragraphs');
	expect([g.r.own, g.r.starts.length > 0, Array.isArray(g.r.rows)]).toEqual([false, true, true]);
	await page.selectOption('#pg-w', '10');
	await settled(page);
	g = played(g.text, { w: 10 });
	await same(page, g, 'its sequences made shorter');
	await expect.poll(() => address(page)).toEqual({ w: '10' });
	void paras;

	// a text's own marks are its words: nothing in it is taken as markup, in the text, the answer, the strip or the title
	const odd = `A <b>bold</b> tide & the "moon" <img src=x onerror="document.title=1"> rise over the sea, and the <i>tide</i> turns <script>document.title=2</script> twice a day.\n\nNo tide here, only a <u>wall</u> of stones laid dry, one on two and two on one, with a cope of stones on edge along the top of the wall.`;
	await load(page, 'odd.txt', odd);
	await expect(page.locator('#pg-text')).toHaveValue('odd.txt');
	await settled(page);
	g = played(odd, { w: 10 });
	await same(page, g, 'a text holding marks of its own');
	const tide = term(g, 'tide');
	await page.click(`#pg-list .pg-word[data-t="${tide}"]`);
	await page.click('#pg-passages .tg[data-g="1"]');
	await same(page, g, 'a text holding marks of its own, a word followed and a gap picked', { gap: 1, picked: [tide] });
	expect(flat(await page.locator('#pg-passages').textContent())).toBe(flat(g.W.sentences.join(' ')));
	expect(await page.locator(':is(#pg-view-text, #pg-view-score, #pg-answer, #pg-picked, #pg-read, #pg-strip) :is(img, u, script, b:not(#pg-read b, #pg-answer b), i:not(.ts-x))').count(), 'elements made of the text\'s marks').toBe(0);
	expect(await page.title()).toMatch(/^Where it turns/);

	// a text of one sequence: no gap to cut at, and the page says so in every view
	const short = 'Only the tide and the moon.';
	await load(page, 'short.txt', short);
	await expect(page.locator('#pg-text')).toHaveValue('short.txt');
	await settled(page);
	g = played(short, { w: 10 });
	await same(page, g, 'a text of one sequence');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('The text is 6 words: one sequence of 10 at most, with no gap to cut at. Take a shorter sequence, or load a longer text.');
	await expect(page.locator('#pg-sum')).toHaveText('too short to cut');
	await expect(page.locator('#pg-read')).toHaveText('The text is one sequence: there is no gap to pick.');
	await page.click('.pg-seg [data-view="curve"]');
	await expect(page.locator('#pg-curve-none')).toBeVisible();
	await expect(page.locator('#pg-curve')).toBeHidden();
	await page.click('.pg-seg [data-view="score"]');
	await expect(page.locator('#pg-probes')).toBeHidden();
	await expect(page.locator('#pg-rows')).toHaveText('The text is one sequence: there is no gap to cut at.');
	await page.locator('#pg-view-score').focus();
	await page.keyboard.press('ArrowRight');
	await page.click('.pg-seg [data-view="text"]');
	await page.locator('#pg-view-text').focus();
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('Enter');
	await same(page, g, 'a text of one sequence, its keys pressed');

	// the next visit: the texts are still kept; the page opens on the text built in
	await page.goto('/play/turns/');
	await settled(page);
	await same(page, played(BUILT_IN), 'the next visit, on the text built in');
	await expect(page.locator('#pg-text option')).toHaveText(['Four passages, built in', /^odd\.txt · /, /^short\.txt · /, /^the mill\.txt · /, /^two\.md · /]);
	await page.selectOption('#pg-text', 'the mill.txt');
	await settled(page);
	await same(page, played(flatText), 'a kept text chosen on the next visit');
	// forgotten: gone from the browser, and the play is back on the text built in
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(Object.keys(await kept(page)).sort()).toEqual(['odd.txt', 'short.txt', 'two.md']);
	await same(page, played(BUILT_IN), 'after forgetting, the text built in');
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect([...hosts], 'nothing left the site').toEqual([host]);
	expect(errors).toEqual([]);
});

test('a text near the most the playground takes: every gap scored and counted again, the text drawn in part and the strip and the charts whole, the module\'s memory small, a turn marked on it', async ({ page }) => {
	test.setTimeout(240000);
	// made words, some far commoner than others, in sentences of 6 to 22 words that each begin with a capital, a
	// paragraph ending after one in ten: about 1.9 million characters
	let seed = 12345;
	const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
	const syll = ['ba', 'ko', 'ri', 'tu', 'len', 'mar', 'vi', 'so', 'dra', 'pel', 'nu', 'gha', 'te', 'wo', 'shi', 'an'];
	const vocab = Array.from({ length: 6000 }, (_, i) => syll[i % 16] + syll[(i >> 4) % 16] + syll[(i >> 8) % 16] + (i >> 12 ? syll[i >> 12] : ''));
	let text = '';
	while (text.length < 1_900_000) {
		const n = 6 + Math.floor(rnd() * 17), ws = Array.from({ length: n }, () => vocab[Math.floor(rnd() * rnd() * vocab.length)]);
		text += `${ws[0][0].toUpperCase()}${ws[0].slice(1)} ${ws.slice(1).join(' ')}. `;
		if (rnd() < 0.1) text += '\n\n';
	}
	text = text.trim();
	expect(text.length).toBeLessThanOrEqual(MOST);
	const { errors } = await open(page);
	await load(page, 'long.txt', text);
	await expect(page.locator('#pg-text')).toHaveValue('long.txt', { timeout: 30000 });
	await settled(page, 120000);
	let g = played(text);
	const { W, r } = g;
	expect([r.units > 10000, r.seams.length > 1000, turns.cutsOf(r, 'liberal').length > 1000], 'its sequences, its paragraphs and its cuts, by the thousand').toEqual([true, true, true]);
	await same(page, g, 'a text of 1.9 million characters');
	// the module's memory for the whole run stays small beside the text
	const whole = await page.locator('#pg-meta').textContent();
	const [, held, unit] = whole.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit, whole).toBe('MiB');
	expect(+held, `the module's memory for 1.9 million characters, in MiB: ${whole}`).toBeLessThan(HELD_MOST);
	// the text drawn as far as its 400th sentence, its gaps with it, and said so
	const [, drawn, gaps] = textHtml(W, r);
	expect(await page.locator('#pg-passages .tg').count()).toBe(gaps);
	expect(gaps).toBe(Math.floor((W.first[SHOWN.sentences] - 1) / r.w));
	await expect(page.locator('#pg-drawn')).toHaveText(`The first ${num(W.first[SHOWN.sentences])} of the text's ${num(W.term.length)} words are drawn; the play cuts and scores them all.`);
	expect(drawn).toBe(await page.locator('#pg-drawn').textContent());
	// a gap far past what is drawn, picked on the strip, and a turn marked there: the scoring alone runs again
	await pressStrip(page, 0.5);
	const gap = Math.round((0.5 * r.n) / r.w) - 1, near = [gap - 1, gap, gap + 1];
	const read = await page.locator('#pg-read').textContent();
	const picked = near.find((x) => read.startsWith(`Gap ${num(x + 1)}, after word ${num(after(r, x))}:`));
	expect(picked, `the gap picked half way along: ${read.slice(0, 60)}`).toBeGreaterThanOrEqual(0);
	const was = Array.from(r.seams).includes(picked);
	await page.click('#pg-mark');
	await settled(page, 120000);
	g = played(text, { turns: toggled(g, picked) });
	await same(page, g, 'a turn marked on it, or one taken away', { gap: picked });
	expect(Array.from(g.r.seams).includes(picked)).toBe(!was);
	await expect(page.locator('#pg-status')).toHaveText(/over 10 calls, the rest standing from the run before\.$/);
	const part = (await page.locator('#pg-meta').textContent()).match(/memory ([\d.]+) (KiB|MiB)/);
	expect(part[2] === 'KiB' ? +part[1] / 1024 : +part[1], 'the module\'s memory for the scoring alone, in MiB').toBeLessThan(HELD_MOST);
	// the charts cover all of it: the line through every gap, no dot a gap; the probes binned to the room there is
	await page.click('.pg-seg [data-view="curve"]');
	await frames(page);
	expect(await page.locator('#pg-curve .pg-line').evaluate((p) => p.getAttribute('d').split('L').length)).toBe(r.units - 1);
	expect(await page.locator('#pg-curve .tc-dot').count()).toBe(0);
	await page.click('.pg-seg [data-view="score"]');
	await frames(page);
	const bins = await page.locator('#pg-probes .tp-miss').count();
	expect([bins > 20, bins < 2400], `the probes' dark places: ${bins}`).toEqual([true, true]);
	await expect(page.locator('#pg-read')).toHaveText(new RegExp(`^Probe [\\d,]+ of ${num(g.r.rows[0].probes)}: `));
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('Where it turns at every width: nothing past the screen or its own frame, each part where it belongs, every view with room, its buttons large enough for a finger, the charts\' words inside them, the strip as wide as its place', async ({ page }) => {
	const { errors } = await open(page, '?gap=7&words=moon+loaf+stones');
	for (const width of [320, 360, 390, 600, 768, 1024, 1180, 1366, 1680]) {
		await page.setViewportSize({ width, height: 900 });
		for (const view of ['text', 'curve', 'score']) {
			await page.click(`.pg-seg [data-view="${view}"]`);
			await frames(page);
			await frames(page);
			const m = await page.evaluate((v) => {
				const pg = document.getElementById('pg'), box = (e) => e.getBoundingClientRect(), frame = box(pg);
				const out = (e, inside = frame) => Math.max(0, inside.left - box(e).left, box(e).right - inside.right);
				const part = (sel) => { const b = box(pg.querySelector(sel)); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
				const shown = document.getElementById(`pg-view-${v}`), svg = document.getElementById(v === 'curve' ? 'pg-curve' : 'pg-probes'), inside = box(shown);
				const lanes = [...pg.querySelectorAll('#pg-lanes .ts-l')].map((l) => box(l)), names = [...pg.querySelectorAll('#pg-lanes .ts-k')];
				const cross = box(document.getElementById('pg-strip-x')), plotOf = (s) => { const a = s.querySelector('.ch-axis, .tp-lane'); return a.hasAttribute('x1') ? +a.getAttribute('x2') - +a.getAttribute('x1') : +a.getAttribute('width'); };
				return {
					page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					parts: Object.fromEntries(['.pg-bar', '.pg-words', '.pg-stage', '.pg-found', '.pg-maths', '.pg-foot'].map((s) => [s, part(s)])),
					spills: [...pg.querySelectorAll('.pg-bar > *, .pg-stage-head > *, .pg-time > *, .pg-cuts > *, .ts, .ts-row > *, .pg-view, .pg-found, .pg-maths, .pg-words, .pg-answer p, .pg-steps > li, .pg-read')].filter((e) => e.offsetParent && out(e) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} by ${out(e).toFixed(1)}`),
					inner: [...shown.querySelectorAll('p, table, svg, .tg.cut')].filter((e) => e.offsetParent && out(e, inside) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} by ${out(e, inside).toFixed(1)}`).slice(0, 4),
					formulas: [...pg.querySelectorAll('.pg-maths .f-m')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length,
					view: { w: Math.round(inside.width), h: Math.round(inside.height), across: shown.scrollWidth - shown.clientWidth },
					chart: v === 'text' ? null : { drawn: +svg.getAttribute('width'), shown: box(svg).width, plot: plotOf(svg) / +svg.getAttribute('width'), labels: [...svg.querySelectorAll('.ch-tick, .ch-name')].filter((t) => box(t).right > box(svg).right + 0.5 || box(t).left < box(svg).left - 0.5).map((t) => t.textContent), cap: box(document.getElementById(v === 'curve' ? 'pg-curve-cap' : 'pg-probes-cap')).height },
					buttons: [...pg.querySelectorAll('.pg-turning .pg-btn, .pg-cuts button')].map((b) => [b.textContent, Math.round(box(b).width), Math.round(box(b).height)]),
					lanes: { n: lanes.length, wide: Math.round(Math.min(...lanes.map((l) => l.width))), same: Math.max(...lanes.map((l) => l.left)) - Math.min(...lanes.map((l) => l.left)), share: lanes[0].width / box(pg.querySelector('.ts')).width, cut: names.filter((k) => k.scrollWidth > k.clientWidth + 1).map((k) => k.textContent) },
					cross: (cross.left - lanes[0].left) / lanes[0].width,
					facts: v === 'score' ? [...shown.querySelectorAll('tr.pg-facts')].filter((tr) => tr.offsetParent).length : null, wide: v === 'score' ? [...shown.querySelectorAll('th.pg-wide')].filter((th) => th.offsetParent).length : null,
					marks: v === 'text' ? [...shown.querySelectorAll('.tg:not(.cut):not(.turn)')].slice(0, 3).map((t) => [Math.round(box(t).width), Math.round(box(t).height)]) : null,
					nav: [...pg.querySelectorAll('.pg-play strong, .pg-play a')].map((e) => Math.round(box(e).height)),
				};
			}, view);
			const at = `${width} px, ${view}`;
			expect(m.page, `${at}: the page is wider than the screen`).toBeLessThanOrEqual(0);
			expect(m.spills, `${at}: parts past the playground's frame`).toEqual([]);
			expect(m.inner, `${at}: parts of the view past it`).toEqual([]);
			expect(m.formulas, `${at}: rules that do not fit their step`).toBe(0);
			expect(m.view.across, `${at}: the view scrolls sideways`).toBeLessThanOrEqual(0);
			expect(m.view.h, `${at}: the view's height`).toBeGreaterThanOrEqual(220);
			expect(m.nav.every((h) => h < 40), `${at}: a play's name is broken over lines: ${m.nav}`).toBe(true);
			for (const [says, w, h] of m.buttons) expect([w >= 56, h >= 26], `${at}: the ${says} button is ${w} by ${h}`).toEqual([true, true]);
			// the strip: its two lanes and one a word followed, each the same width and most of the strip's, no name cut
			// short, and its line at the gap picked, a share of the way along
			expect([m.lanes.n, m.lanes.same < 0.5, m.lanes.share >= 0.6, m.lanes.wide >= 180], `${at}: the strip's lanes, ${m.lanes.wide} wide, ${m.lanes.share.toFixed(2)} of the strip`).toEqual([5, true, true, true]);
			expect(m.lanes.cut, `${at}: a lane's name cut short`).toEqual([]);
			expect(Math.abs(m.cross - 140 / 637), `${at}: the strip's line stands at the gap picked`).toBeLessThan(0.01);
			if (m.chart) {
				expect(Math.abs(m.chart.drawn - m.chart.shown), `${at}: the chart is drawn ${m.chart.drawn} wide and shown ${m.chart.shown} wide`).toBeLessThanOrEqual(1);
				expect(m.chart.labels, `${at}: words on the chart past its edge`).toEqual([]);
				expect(m.chart.cap, `${at}: the chart says what its marks are`).toBeGreaterThan(10);
				expect(m.chart.plot, `${at}: the plot's share of its chart's width`).toBeGreaterThanOrEqual(0.6);
			}
			// a gap's mark in the text is wide enough to press
			if (m.marks) for (const [w, h] of m.marks) expect([w >= 14, h >= 14], `${at}: a gap's mark is ${w} by ${h}`).toEqual([true, true]);
			// the score's table: both measures in columns where there is room, else in a row under each way of cutting
			if (view === 'score') expect([m.facts > 0, m.wide > 0], `${at}: the table shows the measures once, in columns or in a row under each`).toEqual(m.view.w <= 560 ? [true, false] : [false, true]);
			// where each part stands: three columns on a wide screen, two on a middling one, one on a phone
			const p = m.parts, left = (a, b) => p[a].x + p[a].w <= p[b].x + 1, above = (a, b) => p[a].y + p[a].h <= p[b].y + 1;
			if (width > 1180) expect([left('.pg-words', '.pg-stage'), left('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths'), above('.pg-bar', '.pg-stage')], `${at}: words, stage, then what it found over the steps`).toEqual([true, true, true, true]);
			else if (width > 760) expect([left('.pg-words', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths')], `${at}: words beside the stage, what it found and the steps below`).toEqual([true, true, true]);
			else expect([above('.pg-bar', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-words'), above('.pg-words', '.pg-maths'), above('.pg-maths', '.pg-foot')], `${at}: one column, the stage first`).toEqual([true, true, true, true, true]);
		}
	}
	expect(errors).toEqual([]);
});

// A window can be wide and low. The frame keeps a least height of its own for this play and the curve gives up some
// margins and some height, so that with three words followed over it and a gap read out under it the curve and its
// caption stand whole in their place, nothing scrolling inside it, and no word of the chart stands on another. Once
// the caption was pushed out of sight behind the place's own scrolling.
test('the curve and its caption stand whole in their place in a window however low, three words followed and a gap picked, no word of the chart on another', async ({ page }) => {
	const bad = [];
	for (const [w, h] of [[1920, 1080], [1440, 800], [1366, 768], [1366, 600], [1250, 600], [1200, 560], [1181, 500], [1180, 600], [1000, 560], [800, 600], [761, 500]]) {
		await page.setViewportSize({ width: w, height: h });
		await page.goto('/play/turns/?view=curve&words=loaf+dough+water&gap=18');
		await settled(page);
		await frames(page);
		await frames(page);
		const m = await page.evaluate(() => {
			const pane = document.querySelector('#pg-view-curve'), chart = document.querySelector('#pg-curve'), cap = document.querySelector('#pg-curve-cap');
			const ts = [...chart.querySelectorAll('text')].map((t) => [t.textContent, t.getBoundingClientRect()]), over = [];
			for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
				const a = ts[i][1], b = ts[j][1];
				if (a.left < b.right - 1.5 && b.left < a.right - 1.5 && a.top < b.bottom - 1.5 && b.top < a.bottom - 1.5) over.push(`"${ts[i][0]}" on "${ts[j][0]}"`);
			}
			return {
				scrolls: pane.scrollHeight - pane.clientHeight, chart: chart.getBoundingClientRect().height, lanes: document.querySelectorAll('#pg-lanes .ts-row').length,
				capBelow: cap.getBoundingClientRect().bottom - pane.getBoundingClientRect().bottom, read: document.querySelector('#pg-read').textContent.slice(0, 7), over,
				wider: document.documentElement.scrollWidth - innerWidth,
			};
		});
		const at = `${w} x ${h}`;
		if (m.lanes !== 5 || m.read !== 'Gap 18,') bad.push(`${at}: the strip has ${m.lanes} lanes and the readout begins "${m.read}"`);
		if (m.scrolls > 1) bad.push(`${at}: the curve's place scrolls ${m.scrolls} px inside itself`);
		if (m.capBelow > 1) bad.push(`${at}: the caption ends ${m.capBelow.toFixed(1)} px under its place`);
		if (m.chart < 185) bad.push(`${at}: the chart is ${m.chart.toFixed(0)} px high`);
		if (m.over.length) bad.push(`${at}: ${m.over.join(', ')}`);
		if (m.wider > 0) bad.push(`${at}: the page is ${m.wider} px wider than the window`);
	}
	expect(bad, bad.join('\n')).toEqual([]);
});
