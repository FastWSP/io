// Ask to guess (/play/guess/), the playground's third play: each thing a visitor can do there done, and what the page
// then shows held against the same game run here from the same sources, in a real browser (the installed Chrome),
// against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as fw from '@fastwsp/fastwsp';
import { read, SHOWN } from '../../src/play/words.js';
import * as guess from '../../src/play/guess.js';
import { askedHtml, textHtml, boardSays, boardSize, gameRowsHtml, answerHtml, leftSays, b2, b3 } from '../../src/play/guess-view.js';
import { MOST, FOLDER } from '../../src/play/store.js';
import { PIECES } from '../../src/notebook/tiling.js';

const file = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const RULES = { splitter: file('public/text/lex-splitter.txt'), porter: file('public/text/lex-porter-1980.txt'), stop: file('public/text/stop-english.txt') };
const VERSION = JSON.parse(file('node_modules/@fastwsp/fastwsp/package.json')).version;
const BUILT_IN = PIECES.join('\n\n');
const HELD_MOST = 24;                               // MiB of the module's memory for the longest text; 7 measured
const STEPS = ['LEX-SPLIT', 'LEX-PORTER', 'SEED-STREAMS', 'BITS-SET', 'STAT-INFORMATION-GAIN'];
const HOLDS = { draw: true, counts: true, gains: true, choice: true, line: true };
const num = (n) => n.toLocaleString('en-GB');
const flat = (s) => s.replace(/\s+/g, ' ').trim();
// markup as a reader sees it: its words
const words = (html) => flat(html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));

// The game as the page's Worker runs it, run here, and counted again as the page's second Worker counts it: asked by
// terms (`asked`) or by a link's words (`ask`).
function played(text, opts = {}) {
	const o = { ...guess.DEFAULTS, ...opts };
	const W = read(fw, RULES, text, undefined, guess.asks(o));
	const r = guess.run(fw, W, guess.settle(W, o));
	return { W, r, c: guess.check(W, r), text };
}
// a game with one more question asked, and a game played on by its best question every time until it is over
const then = (g, t) => played(g.text, { seed: g.r.seed, size: g.r.size, asked: [...g.r.asked, t] });
function playedOut(g) {
	while (!guess.ended(g.r)) g = then(g, g.r.pick);
	return g;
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
	await page.goto('/play/guess/' + query);
	await settled(page);
	return { errors, hosts, host: new URL(page.url()).host };
}
const address = (page) => Object.fromEntries(new URL(page.url()).searchParams);
// the questions asked, as the page has them: each chip's term
const chips = (page) => page.locator('#pg-asked .pt[data-t]').evaluateAll((es) => es.map((e) => +e.dataset.t));
// The page's game is the game run here: the questions asked with their answers, how many passages are possible, the
// game's number, the answer word for word, the board and the text with every passage ruled out or not, each word
// asked marked where it stands, each listed word's ring, the game's table, the buttons, and the second count holding.
async function same(page, want, what) {
	const { W, r, c } = want, end = guess.ended(r), n = guess.left(r);
	expect(c, `${what}: the game run here holds against its own second count`).toEqual(HOLDS);
	expect(flat(await page.locator('#pg-asked').textContent()), `${what}: the questions asked`).toBe(words(askedHtml(W, r)));
	expect(await chips(page), `${what}: the questions asked, by term`).toEqual(r.asked);
	await expect(page.locator('#pg-left'), `${what}: how many are possible`).toHaveText(leftSays(r));
	await expect(page.locator('#pg-game'), `${what}: the game's number`).toHaveText(`game ${num(r.seed)}`);
	await expect(page.locator('#pg-size')).toHaveValue(String(r.size));
	expect(flat(await page.locator('#pg-answer').textContent()), `${what}: the answer`).toBe(words(answerHtml(W, r, { ok: true, ...c })));
	// counted again in plain numbers, by a Worker that holds nothing of fastwsp's: all four hold
	await expect(page.locator('#pg-answer .pg-again.ok .pg-yes'), `${what}: the second count`).toHaveCount(4);
	await expect(page.locator('#pg-answer .pg-not')).toHaveCount(0);
	// the board and the text: a passage ruled out is marked so on both, with the question that did it; the hidden one
	// only once the game is over
	const out = guess.outAt(r), [, drawn, count] = textHtml(W, r);
	const tiles = await page.locator('#pg-board li').evaluateAll((lis) => lis.map((li) => [+li.dataset.p, li.textContent, li.classList.contains('out'), li.classList.contains('it')]));
	expect(tiles, `${what}: the board`).toEqual(Array.from({ length: count }, (_, p) => [p, String(p + 1), !!out[p], !!end && p === r.hidden]));
	await expect(page.locator('#pg-board')).toHaveAttribute('aria-label', boardSays(r, count));
	await expect(page.locator('#pg-board')).toHaveAttribute('data-n', boardSize(count));
	const spans = await page.locator('#pg-passages .gp').evaluateAll((es) => es.map((e) => [+e.dataset.p, e.querySelector('.gn').textContent, e.classList.contains('out'), e.classList.contains('it'), e.dataset.q ?? null]));
	expect(spans, `${what}: the text's passages`).toEqual(Array.from({ length: count }, (_, p) => [p, String(p + 1), !!out[p], !!end && p === r.hidden, out[p] ? String(out[p]) : null]));
	await expect(page.locator('#pg-drawn')).toHaveText(drawn);
	const yes = new Set(r.rounds.filter((x) => x.answer).map((x) => x.t)), no = new Set(r.rounds.filter((x) => !x.answer).map((x) => x.t));
	const marks = await page.locator('#pg-passages .pw').evaluateAll((es) => es.map((e) => [+e.dataset.t, e.classList.contains('ay'), e.classList.contains('an')]));
	expect(marks.length, `${what}: words to press in the text`).toBeGreaterThan(0);
	expect(marks.filter(([t, ay, an]) => ay !== yes.has(t) || an !== no.has(t)), `${what}: words wrongly marked as asked`).toEqual([]);
	// each listed word: pressed with its answer once asked, else what asking it is worth now, the best marked
	const list = await page.locator('#pg-list .pg-word').evaluateAll((bs) => bs.map((b) => [+b.dataset.t, b.getAttribute('aria-pressed'), b.querySelector('.pg-place')?.textContent ?? null, b.classList.contains('best'), b.classList.contains('no')]));
	const order = [...W.terms.keys()].sort((a, b) => W.count[b] - W.count[a] || a - b).slice(0, SHOWN.terms);
	expect(list, `${what}: the list's words`).toEqual(order.map((t) => {
		const i = r.asked.indexOf(t), a = r.yes[t], splits = !end && a > 0 && a < n;
		if (i >= 0) return [t, 'true', r.rounds[i].answer ? 'yes' : 'no', false, !r.rounds[i].answer];
		return [t, 'false', splits ? b2(r.splits.lo[r.splits.a.indexOf(a)]) : null, splits && r.best.includes(a), false];
	}));
	// the game's table, a question a row
	expect(flat(await page.locator('#pg-rows').textContent()), `${what}: the game's table`).toBe(words(gameRowsHtml(W, r)));
	// what can be done next
	for (const [id, off] of [['#pg-best', !!end], ['#pg-out', !!end], ['#pg-restart', !r.rounds.length]]) expect(await page.locator(id).isDisabled(), `${what}: ${id} is ${off ? 'still to press' : 'not to press'}`).toBe(off);
	await expect(page.locator('#pg-hide')).toBeEnabled();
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
const frames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

// a text of this test's own: a mill on a river
const MILL = [
	'The river turns the mill wheel, and the mill wheel turns the stone. The stone grinds the grain the farmers bring to the mill.',
	'When the river runs low in a dry summer the wheel slows, and the miller waits for rain. Rain on the hills fills the river again.',
	'A miller reads the river as a sailor reads the wind. The river tells the miller how much grain the stone will grind before dark.',
].join('\n\n');

test('Ask to guess opens on its first game from the site alone: the game run here, counted again, its Workers closed, the hidden passage untold, and the page whole before any script', async ({ page, browser }) => {
	const { errors, hosts, host } = await open(page);
	const want = played(BUILT_IN);
	const { W, r } = want;
	await same(page, want, 'the first game');
	expect([r.N, r.seed, r.rounds.length, W.shown[r.pick], r.line.length], 'the first game, as the page\'s account of it has it').toEqual([34, 1, 0, 'stones', 5]);
	// nothing on the page says which passage is hidden
	expect(await page.locator('#pg .it, #pg .out, #pg .pg-it').count(), 'a passage marked before any question').toBe(0);
	expect(await page.content()).not.toMatch(/hidden (one|passage) is number/);

	// every Worker the run started is closed: the one that held fastwsp, the one that counted again, the store's
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// what it cost, said at the foot: every call into fastwsp counted, the module's memory, where the text was
	await expect(page.locator('#pg-status')).toHaveText(/^Done in [\d.,]+ ms: [\d.,]+ ms inside fastwsp over 21 calls\.$/);
	const meta = await page.locator('#pg-meta').textContent();
	expect(meta).toMatch(new RegExp(`^fastwsp ${VERSION.replace(/\./g, '\\.')}, ready in [\\d.,]+ ms · its module's memory [\\d.]+ (KiB|MiB) · the text [\\d.]+ KiB, built in · the Worker closed$`));
	const [, held, unit] = meta.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit === 'KiB' ? +held / 1024 : +held, 'the module\'s memory for the text built in, in MiB').toBeLessThan(3);
	// each step of the play ran and says how long it took: a draw, a set for the possible and one count of every term,
	// then fastwsp's own five questions, each an answer, a count and a choice
	const steps = await stepTimes(page);
	expect(steps.map((s) => s[0])).toEqual(STEPS);
	for (const [code, ran, took] of steps) expect([code, ran, /^(\d+ calls, )?[\d.,]+ ms$/.test(took)], `${code} ran and is timed: ${took}`).toEqual([code, true, true]);
	expect(steps.map((s) => (s[2].match(/^(\d+) calls/) || [, '1'])[1]), 'the calls each step took').toEqual(['1', '1', '1', String(2 + 2 * r.line.length), String(1 + r.line.length)]);
	expect(address(page)).toEqual({});
	expect([...hosts], 'everything came from the site itself').toEqual([host]);

	// the plays lead to each other
	await expect(page.locator('.pg-play > *')).toHaveText(['The play', 'What lights up', 'Find and score', 'Ask to guess', 'Where it turns', 'Weigh the words', 'Learn by mistakes', 'Write the rules', 'Squeeze the words', 'Where it stops']);
	await page.click('.pg-play a[href="/play/find/"]');
	await expect(page).toHaveURL(/\/play\/find\/$/);
	await expect(page.locator('.pg-play strong')).toHaveText('Find and score');
	await page.click('.pg-play a[href="/play/guess/"]');
	await expect(page).toHaveURL(/\/play\/guess\/$/);
	await settled(page);
	await same(page, want, 'come back to from the second play');
	await page.goto('/play/');
	await page.click('.pg-play a[href="/play/guess/"]');
	await expect(page.locator('.pg-play strong')).toHaveText('Ask to guess');
	await settled(page);
	expect(errors).toEqual([]);

	// with no script at all, the page already holds this game and its answer, counted when the site was built
	const bare = await browser.newContext({ javaScriptEnabled: false }), still = await bare.newPage();
	await still.goto('/play/guess/');
	expect(flat(await still.locator('#pg-answer').textContent()), 'without scripts: the answer').toBe(`${words(answerHtml(W, r, { ok: true, ...want.c }))} Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the game itself, on the text built in or on one of your own.`);
	expect(await still.locator('#pg-passages .gp').evaluateAll((es) => es.map((e) => e.textContent.replace(/^\d+/, '').replace(/\s+/g, ' ').trim())), 'without scripts: the text, a passage a sentence').toEqual(W.sentences.map(flat));
	expect(await still.locator('#pg-board li').count()).toBe(r.N);
	await expect(still.locator('#pg-left')).toHaveText(leftSays(r));
	await expect(still.locator('#pg-status')).toHaveText('Not run yet.');
	expect(await still.locator('#pg .it, #pg .out, #pg .pg-it').count(), 'without scripts: a passage marked').toBe(0);
	await bare.close();
});

test('a question asked by a word of the list, a word of the text and the best-question button, two pressed at once, the game played out by fastwsp and stopped, started again, another passage hidden: each the game run here, only the questions run again, and the address carries the game', async ({ page }) => {
	const { errors } = await open(page);
	let g = played(BUILT_IN);
	// a word of the list: a question asked, and only the question is run, on the game as it stood
	const tides = term(g, 'tides');
	await page.click(`#pg-list .pg-word[data-t="${tides}"]`);
	await settled(page);
	g = then(g, tides);
	await same(page, g, 'a word of the list asked');
	await expect(page.locator('#pg-status')).toHaveText(/^Done in [\d.,]+ ms: [\d.,]+ ms inside fastwsp over 4 calls, the rest standing from the run before\.$/);
	expect((await stepTimes(page)).map((s) => (s[2].match(/^(\d+) calls/) || [, '1'])[1]), 'the calls a question takes: a set, an answer, a count; a choice').toEqual(['1', '1', '1', '3', '1']);
	expect(address(page)).toEqual({ ask: 'tides' });
	// a word of the text
	const loaf = term(g, 'loaf');
	await page.locator(`#pg-passages .pw[data-t="${loaf}"]`).first().click();
	await settled(page);
	g = then(g, loaf);
	await same(page, g, 'a word of the text asked');
	// the best question, by its button
	const best = g.r.pick;
	await page.click('#pg-best');
	await settled(page);
	g = then(g, best);
	await same(page, g, 'the best question asked');
	expect(g.r.rounds[2].tied, 'the question the button asked was a best one').toBe(true);
	// two words pressed one after the other, the first still on its way: both are asked, in order
	const [a, b] = [...g.W.terms.keys()].filter((t) => !g.r.asked.includes(t) && g.r.yes[t] > 0 && g.r.yes[t] < guess.left(g.r)).sort((x, y) => g.W.count[y] - g.W.count[x] || x - y);
	await page.evaluate(([x, y]) => { document.querySelector(`#pg-list .pg-word[data-t="${x}"]`).click(); document.querySelector(`#pg-list .pg-word[data-t="${y}"]`).click(); }, [a, b]);
	await settled(page);
	g = then(g, a);
	if (!guess.ended(g.r)) g = then(g, b);
	await same(page, g, 'two words pressed at once');
	// a word already asked, pressed again, is no question
	await page.click(`#pg-list .pg-word[data-t="${tides}"]`);
	await frames(page);
	await settled(page);
	await same(page, g, 'a word asked a second time');
	expect(address(page)).toEqual({ ask: g.r.asked.map((t) => g.W.shown[t]).join(' ') });
	// the address is the game: the page loaded again from it is where it was
	await page.reload();
	await settled(page);
	await same(page, g, 'the game, from its address');

	// started again: the same passage hidden, nothing asked
	await page.click('#pg-restart');
	await settled(page);
	g = played(BUILT_IN);
	await same(page, g, 'started again');
	expect(address(page)).toEqual({});
	// played out by fastwsp, a question at a time, and stopped: no question is asked after
	await page.click('#pg-out');
	await expect(page.locator('#pg-out')).toHaveText('Stop');
	await expect(page.locator('#pg-out')).toHaveAttribute('aria-pressed', 'true');
	await expect.poll(async () => (await chips(page)).length, 'fastwsp asks its first questions').toBeGreaterThanOrEqual(2);
	await page.click('#pg-out');
	await expect(page.locator('#pg-out')).toHaveText('Play it out');
	await expect(page.locator('#pg-out')).toHaveAttribute('aria-pressed', 'false');
	await settled(page);
	const stoppedAt = await chips(page);
	await page.waitForTimeout(1800);
	expect(await chips(page), 'a question asked after Stop').toEqual(stoppedAt);
	expect(stoppedAt, 'the questions fastwsp asked are its own game\'s').toEqual(g.r.line.slice(0, stoppedAt.length).map((x) => x.t));
	g = played(BUILT_IN, { asked: stoppedAt });
	await same(page, g, 'played out and stopped');
	// played out to the end: found, the passage shown and quoted, nothing left to ask
	if (!guess.ended(g.r)) {
		await page.click('#pg-out');
		await expect(page.locator('#pg-left')).toHaveText(/^found in /, { timeout: 20000 });
		await settled(page);
	}
	g = playedOut(g);
	await same(page, g, 'played out to the end');
	expect([guess.ended(g.r), g.r.asked], 'fastwsp\'s own game').toEqual(['found', g.r.line.map((x) => x.t)]);
	await expect(page.locator('#pg-out')).toHaveText('Play it out');
	await expect(page.locator('#pg-passages .gp.it')).toHaveCount(1);
	await expect(page.locator('#pg-passages .gp.it')).toHaveAttribute('data-p', String(g.r.hidden));
	await expect(page.locator('#pg-answer .pg-it')).toHaveText(`${g.r.hidden + 1} ${flat(g.W.sentences[g.r.hidden])}`);
	await expect(page.locator('#pg-answer')).toContainText('Every question asked was fastwsp\'s best at the time.');
	// a word pressed once the game is over is no question
	await page.locator('#pg-passages .pw').first().click();
	await frames(page);
	await same(page, g, 'a word pressed after the end');

	// another passage hidden: another game's number, drawn in the browser, and nothing asked
	await page.click('#pg-hide');
	await settled(page);
	const seed = +(await page.locator('#pg-game').textContent()).replace(/\D/g, '');
	expect(seed > 1 && seed < guess.SEEDS, `another game's number: ${seed}`).toBe(true);
	g = played(BUILT_IN, { seed });
	await same(page, g, 'another passage hidden');
	expect(address(page)).toEqual({ game: String(seed) });
	// the text cut another way is another game: nothing asked
	await page.click('#pg-best');
	await settled(page);
	await page.selectOption('#pg-size', '0');
	await settled(page);
	g = played(BUILT_IN, { seed, size: 0 });
	await same(page, g, 'paragraphs as passages');
	expect([g.r.N, address(page)]).toEqual([4, { game: String(seed), size: 'paragraph' }]);

	// a link: a game's number, the words asked, how the text is cut and the view
	await page.goto('/play/guess/?game=7&size=2&ask=tide+moon+bread&view=game');
	await settled(page);
	g = played(BUILT_IN, { seed: 7, size: 2, ask: 'tide moon bread' });
	await same(page, g, 'a game from a link');
	expect(g.r.asked.length).toBe(Math.min(3, g.r.rounds.length));
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'game');
	await expect(page.locator('#pg-view-game')).toBeVisible();
	// a link's values that are none of the play's are set aside, and a word that is no term of the text is no question
	await page.goto('/play/guess/?game=abc&size=9&view=nowhere&ask=zzz+Tides+the+moon+tides');
	await settled(page);
	g = played(BUILT_IN, { ask: 'zzz Tides the moon tides' });
	await same(page, g, 'a link with values the play does not take');
	expect([g.r.asked.map((t) => g.W.shown[t]), address(page)]).toEqual([['tides', 'moon'], { ask: 'tides moon' }]);
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'text');
	await page.goto(`/play/guess/?game=${guess.SEEDS}&ask=${'x'.repeat(900)}`);
	await settled(page);
	await same(page, played(BUILT_IN), 'a game\'s number past the last, and a question too long to be one');
	expect(address(page), 'a number that is no game\'s is not kept in the address').toEqual({});
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('what every question is worth as a chart of the splits, and the game as a chart against fastwsp\'s own and a table, each moved along by the pointer and the keys; a passage read out from the text and from the board', async ({ page }) => {
	const { errors } = await open(page, '?ask=stones+water+bake&view=worth');
	const g = played(BUILT_IN, { ask: 'stones water bake' }), { W, r } = g, n = guess.left(r), sp = r.splits;
	await same(page, g, 'three questions asked by a link');
	await expect(page.locator('#pg-view-worth')).toBeVisible();
	// a dot a split, the best in the accent; the word the page would ask named at its dot
	expect(await page.locator('#pg-worth .gw-dot').count()).toBe(sp.a.length);
	expect(await page.locator('#pg-worth .gw-dot.best').count()).toBe(r.best.length);
	await expect(page.locator('#pg-worth .pg-lab')).toHaveText(W.shown[r.pick]);
	// every dot lies on the curve of what a split tells: its height is its worth, its place the share that hold the word
	const dots = await page.locator('#pg-worth .gw-dot').evaluateAll((cs) => cs.map((c) => [+c.getAttribute('cx'), +c.getAttribute('cy'), c.classList.contains('best')]));
	const axis = await page.locator('#pg-worth .ch-axis').evaluate((l) => ({ x1: +l.getAttribute('x1'), x2: +l.getAttribute('x2'), y: +l.getAttribute('y1') }));
	const top = await page.locator('#pg-worth .ch-grid').evaluateAll((ls) => Math.min(...ls.map((l) => +l.getAttribute('y1'))));
	const h2 = (p) => -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
	for (let i = 0; i < sp.a.length; i++) {
		const d = dots.find(([x]) => Math.abs(x - (axis.x1 + (axis.x2 - axis.x1) * sp.a[i] / n)) < 0.01);
		expect(d, `the split of ${sp.a[i]} has a dot at its share`).toBeTruthy();
		expect(Math.abs(d[1] - (axis.y - (axis.y - top) * h2(sp.a[i] / n))), `the split of ${sp.a[i]}: its dot's height`).toBeLessThan(0.01);
		expect(d[2], `the split of ${sp.a[i]}: marked as a best one`).toBe(r.best.includes(sp.a[i]));
	}
	// what the chart reads out of a split: how many hold the word, what asking is worth, and the words that split so
	const says = (i) => {
		const a = sp.a[i], k = sp.terms[i], ws = [...W.terms.keys()].filter((t) => r.yes[t] === a && !r.asked.includes(t)).sort((u, v) => W.count[v] - W.count[u] || u - v);
		return `${num(a)} of ${num(n)} hold it, ${num(n - a)} do not: asking is worth ${b3(sp.lo[i])} bits${r.best.includes(a) ? ', and no split is worth more' : ''}. ${k === 1 ? 'One word splits' : `${num(k)} words split`} them so: ${ws.slice(0, 5).map((t) => W.shown[t]).join(', ')}${k > 5 ? ` and ${num(k - 5)} more` : ''}.`;
	};
	const bi = sp.a.indexOf(r.yes[r.pick]);
	await expect(page.locator('#pg-read'), 'the chart opens on the best split').toHaveText(says(bi));
	// by the keys: Home, End and the arrows
	await page.locator('#pg-view-worth').focus();
	await page.keyboard.press('Home');
	await expect(page.locator('#pg-read')).toHaveText(says(0));
	await page.keyboard.press('ArrowLeft');
	await expect(page.locator('#pg-read')).toHaveText(says(0));
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('#pg-read')).toHaveText(says(Math.min(1, sp.a.length - 1)));
	await page.keyboard.press('End');
	await expect(page.locator('#pg-read')).toHaveText(says(sp.a.length - 1));
	// by the pointer: the split nearest it
	const box = await page.locator('#pg-worth').boundingBox(), drawn = +(await page.locator('#pg-worth').getAttribute('width'));
	await page.mouse.move(box.x + (axis.x1 + (axis.x2 - axis.x1) * sp.a[0] / n) * box.width / drawn, box.y + box.height / 2);
	await expect(page.locator('#pg-read')).toHaveText(says(0));
	const ring = await page.locator('#pg-worth .gw-ring').evaluate((c) => [+c.getAttribute('cx'), +c.getAttribute('cy')]);
	expect(dots.some(([x, y]) => Math.abs(x - ring[0]) < 0.01 && Math.abs(y - ring[1]) < 0.01), 'the ring stands on the split read out').toBe(true);

	// the game: the bits still to find after each question, as asked and by fastwsp's best every time
	await page.click('.pg-seg [data-view="game"]');
	await frames(page);
	const q = r.rounds.length, L = r.line.length;
	const pts = (sel) => page.locator(sel).evaluate((p) => p.getAttribute('d').slice(1).split('L').map((xy) => xy.split(' ').map(Number)));
	const mine = await pts('#pg-chart .pg-s1'), own = await pts('#pg-chart .pg-s2');
	expect([mine.length, own.length], 'a point before any question and one after each').toEqual([q + 1, L + 1]);
	expect(await page.locator('#pg-chart .gg-pt').count()).toBe(q + 1);
	expect(await page.locator('#pg-chart .pg-d2').count()).toBe(L + 1);
	// each point's height is the bits left: both lines begin together, a line falls where bits were told, and a game found ends on the axis
	const gx = await page.locator('#pg-chart .ch-axis').evaluate((l) => ({ x1: +l.getAttribute('x1'), x2: +l.getAttribute('x2'), y: +l.getAttribute('y1') }));
	const perBit = (gx.y - mine[0][1]) / r.bits[0].lo;
	mine.forEach(([, y], i) => expect(Math.abs((gx.y - y) / perBit - r.bits[i].lo), `as asked, after question ${i}`).toBeLessThan(0.02));
	own.forEach(([, y], i) => expect(Math.abs((gx.y - y) / perBit - r.lineBits[i].lo), `fastwsp's own, after question ${i}`).toBeLessThan(0.02));
	expect(Math.abs(own[L][1] - gx.y), 'fastwsp\'s own game ends with nothing left to find').toBeLessThan(0.11);
	// each line named at its end where the chart has room beside its plot; on a phone the caption's keys name them
	const roomy = +(await page.locator('#pg-chart').getAttribute('width')) >= 460;
	await expect(page.locator('#pg-chart .pg-lab')).toHaveText(roomy ? ['as asked', 'fastwsp\'s best'] : []);
	await expect(page.locator('#pg-chart-cap .pg-key')).toHaveCount(2);
	// what the chart reads out after a question, by the keys; the question's row in the table lit
	const after = (i) => {
		const x = i ? r.rounds[i - 1] : null, parts = [`${i ? `After question ${i}` : 'Before any question'}: `];
		if (i <= q) {
			parts.push(`${num(i ? x.left : r.N)} possible, ${b2(r.bits[i].lo)} bits to find.`);
			if (x) parts.push(` It asked ${W.shown[x.t]}, and the answer was ${x.answer ? 'yes' : 'no'}: worth ${b3(x.lo)} bits before it was answered${x.tied ? ', the best then' : `, the best then ${b3(x.blo)}`}, and the answer told ${b3(r.bits[i - 1].lo - r.bits[i].lo)}.`);
		} else parts.push('not asked yet.');
		if (i && i <= L) parts.push(` fastwsp's own game has ${num(r.line[i - 1].left)} possible by then.`);
		return parts.join('');
	};
	await expect(page.locator('#pg-read'), 'the chart opens on the last question asked').toHaveText(after(q));
	await page.locator('#pg-view-game').focus();
	await page.keyboard.press('Home');
	await expect(page.locator('#pg-read')).toHaveText(after(0));
	await expect(page.locator('#pg-rows tr.hot')).toHaveCount(0);
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('#pg-read')).toHaveText(after(1));
	expect(await page.locator('#pg-rows tr.hot').evaluateAll((trs) => trs.map((tr) => tr.dataset.q))).toEqual(['1', '1']);
	await page.keyboard.press('End');
	await expect(page.locator('#pg-read')).toHaveText(after(Math.max(q, L)));
	expect(r.rounds.some((x) => !x.tied) && L > q, 'this game asks a question that is not the best, and fastwsp\'s own goes on after it').toBe(true);
	// by the pointer: the question nearest it
	const cb = await page.locator('#pg-chart').boundingBox(), cw = +(await page.locator('#pg-chart').getAttribute('width'));
	await page.mouse.move(cb.x + mine[2][0] * cb.width / cw, cb.y + cb.height / 2);
	await expect(page.locator('#pg-read')).toHaveText(after(2));
	// the table: a question a row, what it was worth against the best then, and what its answer told
	const rows = await page.locator('#pg-rows tr:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((td) => td.textContent.replace(/\s+/g, ' ').trim())));
	expect(rows).toEqual(r.rounds.map((x, i) => [String(i + 1), W.shown[x.t], x.answer ? 'yes' : 'no', `${num(x.n)} → ${num(x.left)}`, `${b3(x.lo)} ${x.tied ? 'the best' : `of ${b3(x.blo)}`}`, b3(r.bits[i].lo - r.bits[i + 1].lo)]));
	await expect(page.locator('#pg-view-game thead th')).toHaveText(['No.', 'Asked', 'Answer', 'Possible', 'Worth, bits', 'Told, bits']);
	expect(address(page)).toEqual({ ask: 'stones water bake', view: 'game' });

	// the text: a passage under the pointer is read out, and lit on the board; a tile of the board does the same
	await page.click('.pg-seg [data-view="text"]');
	const out = guess.outAt(r), gone = out.findIndex((v) => v > 0), stays = out.findIndex((v) => v === 0);
	const read = (p) => {
		if (!out[p]) return `Passage ${p + 1} of ${r.N} is still possible: it answers every question as the hidden passage does.`;
		const x = r.rounds[out[p] - 1];
		return `Passage ${p + 1} of ${r.N} was ruled out by question ${out[p]}: it ${x.answer ? 'does not hold' : 'holds'} ${W.shown[x.t]}, and the hidden passage ${x.answer ? 'does' : 'does not'}.`;
	};
	await page.locator(`#pg-passages .gp[data-p="${stays}"]`).hover();
	await expect(page.locator('#pg-read')).toHaveText(read(stays));
	await expect(page.locator('#pg-board li.hot')).toHaveAttribute('data-p', String(stays));
	await page.locator(`#pg-board li[data-p="${gone}"]`).hover();
	await expect(page.locator('#pg-read')).toHaveText(read(gone));
	await expect(page.locator('#pg-passages .gp.hot')).toHaveAttribute('data-p', String(gone));
	// a tile pressed brings its passage into the text's view
	await page.setViewportSize({ width: 1366, height: 620 });
	await frames(page);
	const last = r.N - 1;
	const inView = (p) => page.evaluate((k) => { const e = document.querySelector(`#pg-passages .gp[data-p="${k}"]`).getBoundingClientRect(), v = document.getElementById('pg-view-text').getBoundingClientRect(); return e.top >= v.top - 1 && e.top < v.bottom; }, p);
	expect(await inView(last), 'the last passage is out of view before its tile is pressed').toBe(false);
	await page.click(`#pg-board li[data-p="${last}"]`);
	expect(await inView(last), 'the last passage is brought into view').toBe(true);
	await expect(page.locator('#pg-read')).toHaveText(read(last));

	// once the game is over there is no question left to chart, and the page says so
	await page.click('#pg-out');
	await expect(page.locator('#pg-left')).toHaveText(/^found in /, { timeout: 20000 });
	await settled(page);
	const done = playedOut(g);
	await same(page, done, 'played out from three questions');
	await page.locator(`#pg-passages .gp[data-p="${done.r.hidden}"]`).hover();
	await expect(page.locator('#pg-read')).toHaveText(`Passage ${done.r.hidden + 1} of ${done.r.N} is the hidden passage.`);
	await page.click('.pg-seg [data-view="worth"]');
	await expect(page.locator('#pg-worth-none')).toBeVisible();
	await expect(page.locator('#pg-worth')).toBeHidden();
	await page.click('.pg-seg [data-view="game"]');
	await expect(page.locator('#pg-answer')).toContainText('Asking its best question every time, fastwsp finds this game\'s passage in');
	expect((await pts('#pg-chart .pg-s1')).length).toBe(done.r.rounds.length + 1);
	expect(errors).toEqual([]);
});

test('a text of a visitor\'s own: a game on it at once, its words asked, nothing of it in the address, its marks written as words, there on the next visit, gone when forgotten', async ({ page }) => {
	const { errors, hosts, host } = await open(page);
	expect(await kept(page), 'nothing kept before a text is loaded').toEqual({});
	// a question asked on the text built in is not carried to another text
	await page.click('#pg-best');
	await settled(page);
	await load(page, 'the mill.txt', MILL);
	await expect(page.locator('#pg-text')).toHaveValue('the mill.txt');
	await settled(page);
	let g = played(MILL);
	await same(page, g, 'a text loaded from a file');
	expect(g.r.N).toBe(6);
	expect(await kept(page), 'the text is kept as written').toEqual({ 'the mill.txt': MILL });
	await expect(page.locator('#pg-meta')).toContainText('read from the private file system');
	expect(address(page), 'nothing of the text in the address').toEqual({});
	// its words asked: the game goes on, and no word of it reaches the address
	const rain = term(g, 'rain');
	await page.click(`#pg-list .pg-word[data-t="${rain}"]`);
	await settled(page);
	g = then(g, rain);
	await same(page, g, 'a word of it asked');
	await page.click('#pg-best');
	await settled(page);
	g = then(g, g.r.pick);
	await same(page, g, 'its best question asked');
	expect(address(page), 'a word asked of a visitor\'s text in the address').toEqual({});
	// another passage of it hidden: the address holds the game's number alone
	await page.click('#pg-hide');
	await settled(page);
	const seed = +(await page.locator('#pg-game').textContent()).replace(/\D/g, '');
	g = played(MILL, { seed });
	await same(page, g, 'another passage of it hidden');
	await page.click('#pg-out');
	await expect(page.locator('#pg-out')).toBeDisabled({ timeout: 20000 });
	await settled(page);
	g = playedOut(g);
	await same(page, g, 'played out on a visitor\'s text');
	expect(address(page)).toEqual({ game: String(seed) });
	expect(page.url()).not.toMatch(/rain|mill|river|stone|grain/i);
	// cut by the paragraph: three passages
	await page.selectOption('#pg-size', '0');
	await settled(page);
	g = played(MILL, { seed, size: 0 });
	await same(page, g, 'its paragraphs as passages');
	expect(g.r.N).toBe(3);

	// a text's own marks are its words: nothing in it is taken as markup, in the text, the answer, the table or the title
	const odd = 'A <b>bold</b> tide & the "moon" <img src=x onerror="document.title=1"> rise. The <i>tide</i> turns <script>document.title=2</script> twice.\n\nNo tide here, only a moon. A <u>wall</u> of stones.';
	await load(page, 'odd.txt', odd);
	await expect(page.locator('#pg-text')).toHaveValue('odd.txt');
	await settled(page);
	await page.selectOption('#pg-size', '1');
	await settled(page);
	g = played(odd, { seed });
	await same(page, g, 'a text holding marks of its own');
	await page.click('#pg-out');
	await expect(page.locator('#pg-out')).toBeDisabled({ timeout: 20000 });
	await settled(page);
	g = playedOut(g);
	await same(page, g, 'a text holding marks of its own, played out');
	expect(await page.locator('#pg-passages .gp').evaluateAll((es) => es.map((e) => e.textContent.replace(/^\d+/, '').replace(/\s+/g, ' ').trim()))).toEqual(g.W.sentences.map(flat));
	expect(await page.locator(':is(#pg-view-text, #pg-view-game, #pg-answer, #pg-asked, #pg-read, #pg-board) :is(img, i, u, script), #pg-view-text b').count(), 'elements made of the text\'s marks').toBe(0);
	expect(await page.title()).toMatch(/^Ask to guess/);

	// a text of one passage: nothing to guess, and the page says so
	await load(page, 'one.txt', 'Only the tide and the moon, and nothing else at all');
	await expect(page.locator('#pg-text')).toHaveValue('one.txt');
	await settled(page);
	g = played('Only the tide and the moon, and nothing else at all', { seed });
	await same(page, g, 'a text of one passage');
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('The text is one passage here, so there is nothing to guess. Cut it into sentences, or load a longer text.');
	await expect(page.locator('#pg-left')).toHaveText('one passage, nothing to guess');

	// the next visit: the texts are still kept; the page opens on the text built in
	await page.goto('/play/guess/');
	await settled(page);
	await same(page, played(BUILT_IN), 'the next visit, on the text built in');
	await expect(page.locator('#pg-text option')).toHaveText(['Four passages, built in', /^odd\.txt · /, /^one\.txt · /, /^the mill\.txt · /]);
	await page.selectOption('#pg-text', 'the mill.txt');
	await settled(page);
	await same(page, played(MILL), 'a kept text chosen on the next visit');
	// forgotten: gone from the browser, and the play is back on the text built in
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(Object.keys(await kept(page)).sort()).toEqual(['odd.txt', 'one.txt']);
	await same(page, played(BUILT_IN), 'after forgetting, the text built in');
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect([...hosts], 'nothing left the site').toEqual([host]);
	expect(errors).toEqual([]);
});

test('a text near the most the playground takes: every passage in the game and counted again, the text and the board drawn in part, the module\'s memory small, a question asked on it', async ({ page }) => {
	test.setTimeout(240000);
	// made words, some far commoner than others, in sentences of 6 to 22 words that each begin with a capital: about
	// 1.9 million characters, tens of thousands of sentences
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
	expect(r.N, 'its sentences, each a passage').toBeGreaterThan(10000);
	await same(page, g, 'a text of 1.9 million characters');
	// the module's memory for the whole game stays small beside the text: a set is built, counted and let go, one at a time
	const whole = await page.locator('#pg-meta').textContent();
	const [, held, unit] = whole.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit, whole).toBe('MiB');
	expect(+held, `the module's memory for 1.9 million characters, in MiB: ${whole}`).toBeLessThan(HELD_MOST);
	// the text drawn as far as its 400th sentence, with a tile for each of those, and said so
	expect(await page.locator('#pg-passages .gp').count()).toBe(SHOWN.sentences);
	expect(await page.locator('#pg-board li').count()).toBe(SHOWN.sentences);
	await expect(page.locator('#pg-drawn')).toHaveText(`The first ${num(W.first[SHOWN.sentences])} of the text's ${num(W.term.length)} words are drawn; the play counts them all.`);
	await expect(page.locator('#pg-board')).toHaveAttribute('aria-label', new RegExp(`${num(r.N)} still possible, 0 ruled out; the first ${SHOWN.sentences} of ${num(r.N)} are drawn\\.$`));
	// a question asked: the questions alone run again, in a Worker of their own, and the page still answers
	await page.click('#pg-best');
	await settled(page, 120000);
	g = then(g, r.pick);
	await same(page, g, 'its best question asked');
	await expect(page.locator('#pg-status')).toHaveText(/over 4 calls, the rest standing from the run before\.$/);
	const part = (await page.locator('#pg-meta').textContent()).match(/memory ([\d.]+) (KiB|MiB)/);
	expect(part[2] === 'KiB' ? +part[1] / 1024 : +part[1], 'the module\'s memory for a question alone, in MiB').toBeLessThan(HELD_MOST);
	await page.click('.pg-seg [data-view="worth"]');
	await frames(page);
	expect(await page.locator('#pg-worth .gw-dot').count()).toBe(g.r.splits.a.length);
	await page.click('.pg-seg [data-view="game"]');
	await frames(page);
	expect(await page.locator('#pg-chart .pg-s2').evaluate((p) => p.getAttribute('d').split('L').length)).toBe(g.r.line.length + 1);
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('Ask to guess at every width: nothing past the screen or its own frame, each part where it belongs, every view with room, its buttons large enough for a finger, the charts\' words inside them', async ({ page }) => {
	const { errors } = await open(page, '?ask=stones+water+bake');
	for (const width of [320, 360, 390, 600, 768, 1024, 1180, 1366, 1680]) {
		await page.setViewportSize({ width, height: 900 });
		for (const view of ['text', 'worth', 'game']) {
			await page.click(`.pg-seg [data-view="${view}"]`);
			await frames(page);
			await frames(page);
			const m = await page.evaluate((v) => {
				const pg = document.getElementById('pg'), box = (e) => e.getBoundingClientRect(), frame = box(pg);
				const out = (e, inside = frame) => Math.max(0, inside.left - box(e).left, box(e).right - inside.right);
				const part = (sel) => { const b = box(pg.querySelector(sel)); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
				const shown = document.getElementById(`pg-view-${v}`), svg = document.getElementById(v === 'worth' ? 'pg-worth' : 'pg-chart'), inside = box(shown);
				return {
					page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					parts: Object.fromEntries(['.pg-bar', '.pg-words', '.pg-stage', '.pg-found', '.pg-maths', '.pg-foot'].map((s) => [s, part(s)])),
					spills: [...pg.querySelectorAll('.pg-bar > *, .pg-stage-head > *, .pg-time > *, .gb, .gb > li, .pg-view, .pg-found, .pg-maths, .pg-words, .pg-answer p, .pg-answer blockquote, .pg-steps > li, .pg-read')].filter((e) => e.offsetParent && out(e) > 0.5).map((e) => `${e.className || e.tagName} by ${out(e).toFixed(1)}`),
					inner: [...shown.querySelectorAll('p, table, svg, .gp')].filter((e) => e.offsetParent && out(e, inside) > 0.5).map((e) => `${e.className || e.tagName} by ${out(e, inside).toFixed(1)}`).slice(0, 4),
					formulas: [...pg.querySelectorAll('.pg-maths .f-m')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length,
					view: { w: Math.round(inside.width), h: Math.round(inside.height), across: shown.scrollWidth - shown.clientWidth },
					chart: v === 'text' ? null : { drawn: +svg.getAttribute('width'), shown: box(svg).width, plot: box(svg.querySelector('.ch-axis')).width / box(svg).width, labels: [...svg.querySelectorAll('.pg-lab, .ch-tick, .ch-name')].filter((t) => box(t).right > box(svg).right + 0.5 || box(t).left < box(svg).left - 0.5).map((t) => t.textContent), cap: box(document.getElementById(v === 'worth' ? 'pg-worth-cap' : 'pg-chart-cap')).height },
					buttons: [...pg.querySelectorAll('.pg-guessing .pg-btn')].map((b) => [b.textContent, Math.round(box(b).width), Math.round(box(b).height)]),
					tiles: [...pg.querySelectorAll('.gb > li')].slice(0, 3).map((t) => [t.offsetWidth, t.offsetHeight]),
					board: Math.round(box(pg.querySelector('.gb')).height),
					facts: v === 'game' ? [...shown.querySelectorAll('tr.pg-facts')].filter((tr) => tr.offsetParent).length : null, wide: v === 'game' ? [...shown.querySelectorAll('th.pg-wide')].filter((th) => th.offsetParent).length : null,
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
			for (const [says, w, h] of m.buttons) expect([w >= 84, h >= 28], `${at}: the ${says} button is ${w} by ${h}`).toEqual([true, true]);
			for (const [w, h] of m.tiles) expect([w, h], `${at}: a tile of the board`).toEqual([22, 20]);
			expect(m.board, `${at}: the board's height`).toBeLessThanOrEqual(96);
			if (m.chart) {
				expect(Math.abs(m.chart.drawn - m.chart.shown), `${at}: the chart is drawn ${m.chart.drawn} wide and shown ${m.chart.shown} wide`).toBeLessThanOrEqual(1);
				expect(m.chart.labels, `${at}: words on the chart past its edge`).toEqual([]);
				expect(m.chart.cap, `${at}: the chart says what its marks are`).toBeGreaterThan(10);
				expect(m.chart.plot, `${at}: the plot's share of its chart's width`).toBeGreaterThanOrEqual(0.6);
			}
			// the game's table: all its columns where there is room, else what a question was worth in a row under it
			if (view === 'game') expect([m.facts > 0, m.wide > 0], `${at}: the table shows a question's worth once, in columns or in a row under it`).toEqual(m.view.w <= 560 ? [true, false] : [false, true]);
			// where each part stands: three columns on a wide screen, two on a middling one, one on a phone
			const p = m.parts, left = (a, b) => p[a].x + p[a].w <= p[b].x + 1, above = (a, b) => p[a].y + p[a].h <= p[b].y + 1;
			if (width > 1180) expect([left('.pg-words', '.pg-stage'), left('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths'), above('.pg-bar', '.pg-stage')], `${at}: words, stage, then what it found over the steps`).toEqual([true, true, true, true]);
			else if (width > 760) expect([left('.pg-words', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths')], `${at}: words beside the stage, what it found and the steps below`).toEqual([true, true, true]);
			else expect([above('.pg-bar', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-words'), above('.pg-words', '.pg-maths'), above('.pg-maths', '.pg-foot')], `${at}: one column, the stage first`).toEqual([true, true, true, true, true]);
		}
	}
	expect(errors).toEqual([]);
});
