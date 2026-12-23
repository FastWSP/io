// Find and score (/play/find/), the playground's second play: each thing a visitor can do there done, and what the
// page then shows held against the same play run here from the same sources, in a real browser (the installed
// Chrome), against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as fw from '@fastwsp/fastwsp';
import { read, SHOWN } from '../../src/play/words.js';
import * as find from '../../src/play/find.js';
import { TOPICS, marksOf } from '../../src/play/topics.js';
import { answerHtml, termsHtml, passageHtml, moreHtml, points, shown, listed, WORDS_SHOWN } from '../../src/play/find-view.js';
import { MOST, FOLDER } from '../../src/play/store.js';
import { PIECES } from '../../src/notebook/tiling.js';

const file = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const RULES = { splitter: file('public/text/lex-splitter.txt'), porter: file('public/text/lex-porter-1980.txt'), stop: file('public/text/stop-english.txt') };
const VERSION = JSON.parse(file('node_modules/@fastwsp/fastwsp/package.json')).version;
const BUILT_IN = PIECES.join('\n\n');
const HELD_MOST = 24;                               // MiB of the module's memory for the longest text; 7 measured
const STEPS = ['LEX-SPLIT', 'LEX-PORTER', 'RANK-BM25', 'RANK-PRECISION-AT-K', 'RANK-DCG', 'RANK-AVERAGE-PRECISION', 'RANK-NDCG'];
const num = (n) => n.toLocaleString('en-GB');
const flat = (s) => s.replace(/\s+/g, ' ').trim();
// markup as a reader sees it: its words
const words = (html) => flat(html.replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
// a topic's marks, a gain a sentence of the text built in
const marked = (topic, more = {}) => { const m = new Uint8Array(34); m.set(marksOf(topic)); for (const s in more) m[s] = more[s]; return m; };

// The play as the page's Worker runs it, run here, and counted again as the page's second Worker counts it.
function found(text, { question = '', start = false, marks = null, ...dials } = {}) {
	const opts = { ...find.DEFAULTS, ...dials, question, start, marks };
	const W = read(fw, RULES, text, undefined, find.asks(opts));
	const r = find.run(fw, W, find.settle(W, opts));
	return { W, r, c: find.check(W, r), question: start ? r.words.map(([w]) => w).join(' ') : question };
}
// a passage as the ranking writes it: its sentences, or its first words where it is a long one
const written = ({ W, r }, p) => (W.first[r.first[p + 1]] - W.first[r.first[p]] <= WORDS_SHOWN ? flat(W.sentences.slice(r.first[p], r.first[p + 1]).join(' ')) : words(passageHtml(W, r, p)));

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
	await page.goto('/play/find/' + query);
	await settled(page);
	return { errors, hosts, host: new URL(page.url()).host };
}
const asked = (page) => Object.fromEntries(new URL(page.url()).searchParams);
// a list of passages as it stands, a row a passage
const rows = (page, list = '#pg-ranked') => page.locator(`${list} > li`).evaluateAll((lis) => lis.map((li) => ({
	p: +li.dataset.p, g: +li.dataset.g, at: li.querySelector('.pr-at')?.textContent ?? null, rank: li.querySelector('.pr-rank')?.textContent ?? null,
	tick: li.querySelector('.pr-mark').textContent, says: li.querySelector('.pr-mark').getAttribute('aria-label'),
	text: li.querySelector('.pr-text').textContent.replace(/\s+/g, ' ').trim(), score: li.querySelector('.pr-score b').textContent, bar: +li.querySelector('rect').getAttribute('width'),
	cut: li.classList.contains('cut'), none: li.classList.contains('none'), para: li.classList.contains('para'), asked: [...li.querySelectorAll('mark.pq')].map((m) => +m.dataset.t),
})));
const SAID = ['not marked', 'marked: it answers the question', 'marked twice: it answers it best'];
// The page's play is the play run here: the question's words, every passage listed in its place with its mark, its
// words and its score, the line under the first k, how many are marked, the answer word for word, and the second
// count holding all three.
async function same(page, want, what) {
	const { W, r, c } = want;
	expect([c.scores, c.order, c.measures], `${what}: the play run here holds against its own second count`).toEqual([true, true, true]);
	await expect(page.locator('#pg-ask'), `${what}: the question`).toHaveValue(want.question);
	expect(flat(await page.locator('#pg-terms').textContent()), `${what}: the question's words`).toBe(words(termsHtml(W, r)));
	const got = await rows(page), top = Math.max(0, points(r, r.scores[0]));
	expect(got.length, `${what}: the passages listed`).toBe(listed(r));
	got.forEach((g, i) => {
		const p = r.order[i], score = points(r, r.scores[i]), at = `${what}: rank ${i + 1}`;
		expect([g.p, g.at, g.g, g.tick, g.says], `${at}: its passage, its rank and its mark`).toEqual([p, String(i + 1), r.gains[i], ['', '✓', '✓✓'][r.gains[i]], `Rank ${i + 1}: ${SAID[r.gains[i]]}. Press to mark it${['', ' twice', ' no more'][r.gains[i]]}.`]);
		expect(g.text, `${at}: its words`).toBe(written(want, p));
		expect([g.score, g.none], `${at}: its score`).toEqual([shown(score), r.scores[i] === '0']);
		expect(Math.abs(g.bar - (top > 0 && score > 0 ? Math.max(0.5, (100 * score) / top) : 0)), `${at}: its bar, ${g.bar}`).toBeLessThanOrEqual(0.051);
		expect(g.cut, `${at}: the line under the first ${r.k}`).toBe(i + 1 === r.k && i + 1 < r.N);
		if (W.first[r.first[p + 1]] - W.first[r.first[p]] <= WORDS_SHOWN) {
			const terms = []; for (let w = W.first[r.first[p]]; w < W.first[r.first[p + 1]]; w++) if (W.at[w] >= 0 && r.distinct.includes(W.term[w])) terms.push(W.term[w]);
			expect(g.asked, `${at}: the question's terms marked in it`).toEqual(terms);
		}
	});
	expect(await page.locator('#pg-more').textContent(), `${what}: what the list leaves out`).toBe(moreHtml(r));
	await expect(page.locator('#pg-marked'), `${what}: how many are marked`).toHaveText(r.relevant ? `${num(r.relevant)} passage${r.relevant === 1 ? '' : 's'} marked` : 'Nothing marked');
	if (r.relevant) await expect(page.locator('#pg-clear')).toBeEnabled(); else await expect(page.locator('#pg-clear')).toBeDisabled();
	expect(flat(await page.locator('#pg-answer').textContent()), `${what}: the answer`).toBe(words(answerHtml(W, r, { ok: true, ...c })));
	// counted again in plain numbers, by a Worker that holds nothing of fastwsp's: all three hold
	await expect(page.locator('#pg-answer .pg-again.ok .pg-yes'), `${what}: the second count`).toHaveCount(3);
	await expect(page.locator('#pg-answer .pg-not')).toHaveCount(0);
	// the words pressed in the list are the question's terms, each with the number of passages that hold it
	const pressed = await page.locator('#pg-list .pg-word[aria-pressed="true"]').evaluateAll((bs) => bs.map((b) => [+b.dataset.t, b.querySelector('.pg-place')?.textContent ?? null]));
	const order = [...W.terms.keys()].sort((a, b) => W.count[b] - W.count[a] || a - b).slice(0, SHOWN.terms);
	expect(pressed, `${what}: the question's terms pressed in the list`).toEqual(order.filter((t) => r.distinct.includes(t)).map((t) => [t, String(r.holds[r.distinct.indexOf(t)])]));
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
const mark = (page, p, list = '#pg-ranked') => page.locator(`${list} > li[data-p="${p}"] .pr-mark`).click();
const stepTimes = (page) => page.locator('.pg-steps > li').evaluateAll((lis) => lis.map((li) => [li.dataset.code, li.classList.contains('ran'), li.querySelector('.pg-ms').textContent]));

// a text of this test's own: a mill on a river
const MILL = [
	'The river turns the mill wheel, and the mill wheel turns the stone. The stone grinds the grain the farmers bring to the mill.',
	'When the river runs low in a dry summer the wheel slows, and the miller waits for rain. Rain on the hills fills the river again.',
	'A miller reads the river as a sailor reads the wind. The river tells the miller how much grain the stone will grind before dark.',
].join('\n\n');

test('Find and score ranks the text built in for its first question from the site alone: the play run here, counted again, its Workers closed, and the page whole before any script', async ({ page, browser }) => {
	const { errors, hosts, host } = await open(page);
	const want = found(BUILT_IN, { question: TOPICS[0].q, marks: marked(TOPICS[0]) });
	const { r } = want;
	await same(page, want, 'the first question');
	expect([r.N, r.relevant, r.precision, r.ap.exact], 'the first question, as the page\'s account of it has it').toEqual([34, 3, '1/5', '1/2']);

	// every Worker the run started is closed: the one that held fastwsp, the one that counted again, the store's
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// what it cost, said at the foot: every call into fastwsp counted, the module's memory, where the text was
	await expect(page.locator('#pg-status')).toHaveText(/^Done in [\d.,]+ ms: [\d.,]+ ms inside fastwsp over 12 calls\.$/);
	const meta = await page.locator('#pg-meta').textContent();
	expect(meta).toMatch(new RegExp(`^fastwsp ${VERSION.replace(/\./g, '\\.')}, ready in [\\d.,]+ ms · its module's memory [\\d.]+ (KiB|MiB) · the text [\\d.]+ KiB, built in · the Worker closed$`));
	const [, held, unit] = meta.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit === 'KiB' ? +held / 1024 : +held, 'the module\'s memory for the text built in, in MiB').toBeLessThan(3);
	// each step of the play ran and says how long it took
	const steps = await stepTimes(page);
	expect(steps.map((s) => s[0])).toEqual(STEPS);
	for (const [code, ran, took] of steps) expect([code, ran, /^(\d+ calls, )?[\d.,]+ ms$/.test(took)], `${code} ran and is timed: ${took}`).toEqual([code, true, true]);
	expect(steps.map((s) => (s[2].match(/^(\d+) calls/) || [, '1'])[1]), 'the calls each step took').toEqual(['1', '1', '3', '2', '2', '1', '2']);
	// the text's own questions are offered, the first chosen; the address is bare
	await expect(page.locator('#pg-topic')).toHaveValue('1');
	await expect(page.locator('#pg-topic option')).toHaveText([...TOPICS.map((t) => t.q), 'A question of your own']);
	expect(asked(page)).toEqual({});
	expect([...hosts], 'everything came from the site itself').toEqual([host]);

	// the plays lead to each other
	await page.click('.pg-play a');
	await expect(page).toHaveURL(/\/play\/$/);
	await expect(page.locator('.pg-play strong')).toHaveText('What lights up');
	await page.click('.pg-play a[href="/play/find/"]');
	await expect(page).toHaveURL(/\/play\/find\/$/);
	await settled(page);
	await same(page, want, 'come back to from the first play');
	expect(errors).toEqual([]);

	// with no script at all, the page already holds this ranking and its answer, counted when the site was built
	const bare = await browser.newContext({ javaScriptEnabled: false }), still = await bare.newPage();
	await still.goto('/play/find/');
	const got = await rows(still);
	expect(got.map((g) => [g.p, g.at, g.g, g.text, g.score]), 'without scripts: the ranking written into the page').toEqual(Array.from({ length: listed(r) }, (_, i) => [r.order[i], String(i + 1), r.gains[i], written(want, r.order[i]), shown(points(r, r.scores[i]))]));
	expect(flat(await still.locator('#pg-answer').textContent()), 'without scripts: the answer').toBe(`${words(answerHtml(want.W, r, { ok: true, ...want.c }))} Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on any question and on a text of your own.`);
	await expect(still.locator('#pg-status')).toHaveText('Not run yet.');
	await bare.close();
});

test('a passage marked, marked twice and cleared, k moved: the measures alone are counted again on the ranking that stands, the mark under the finger never redrawn, and no click lost to a run under way', async ({ page }) => {
	const { errors } = await open(page);
	const q = TOPICS[0].q, row = (p) => page.locator(`#pg-ranked > li[data-p="${p}"]`);
	const before = await stepTimes(page);
	// the passage at rank 2 (the text's sentence 10) marked: its row says so at once, and the measures follow
	await page.evaluate(() => { document.querySelector('#pg-ranked > li[data-p="10"] .pr-mark').held = true; });
	await mark(page, 10);
	await expect(row(10)).toHaveAttribute('data-g', '1');
	await expect(row(10).locator('.pr-mark')).toHaveText('✓');
	await settled(page);
	await same(page, found(BUILT_IN, { question: q, marks: marked(TOPICS[0], { 10: 1 }) }), 'a passage marked');
	// only the measures ran: seven calls, and the steps before them keep the times of the run that ranked
	await expect(page.locator('#pg-status')).toHaveText(/^Done in [\d.,]+ ms: [\d.,]+ ms inside fastwsp over 7 calls, the rest standing from the run before\.$/);
	const after = await stepTimes(page);
	expect(after.slice(0, 3), 'the reading and the ranking were not run again').toEqual(before.slice(0, 3));
	expect(after.slice(3).map((s) => s[1])).toEqual([true, true, true, true]);
	// the mark is the element that was pressed, still holding the keyboard: nothing of the list was made again
	expect(await page.evaluate(() => { const b = document.querySelector('#pg-ranked > li[data-p="10"] .pr-mark'); return [b.held === true, document.activeElement === b]; }), 'the mark pressed is still the one there, with the focus').toEqual([true, true]);
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// pressed again it is marked twice, and once more not at all, by the keyboard as by the pointer
	await page.keyboard.press('Enter');
	await expect(row(10)).toHaveAttribute('data-g', '2');
	await settled(page);
	await same(page, found(BUILT_IN, { question: q, marks: marked(TOPICS[0], { 10: 2 }) }), 'a passage marked twice');
	await page.keyboard.press('Space');
	await expect(row(10)).toHaveAttribute('data-g', '0');
	await settled(page);
	await same(page, found(BUILT_IN, { question: q, marks: marked(TOPICS[0]) }), 'a mark taken off');

	// k: the line under the first k moves at once, and the measures follow, the ranking standing
	for (const k of [10, 3, 20]) {
		await page.selectOption('#pg-k', String(k));
		await expect(page.locator('#pg-ranked > li.cut .pr-at')).toHaveText(String(k));
		await settled(page);
		await same(page, found(BUILT_IN, { question: q, marks: marked(TOPICS[0]), k }), `the top ${k}`);
		await expect(page.locator('#pg-status')).toHaveText(/over 7 calls, the rest standing from the run before\.$/);
		expect(asked(page)).toEqual({ k: String(k) });
	}
	await page.selectOption('#pg-k', '5');
	await settled(page);

	// the marks hold while the question is reworded: they say what is wanted, not how it was asked
	await page.fill('#pg-ask', 'What do the sun and the moon pull?');
	await page.keyboard.press('Enter');
	await settled(page);
	const reworded = found(BUILT_IN, { question: 'What do the sun and the moon pull?', marks: marked(TOPICS[0]) });
	await same(page, reworded, 'the question reworded, its marks kept');
	expect(reworded.r.ap.exact, 'the rewording ranks the marked passages otherwise').not.toBe('1/2');
	await expect(page.locator('#pg-status')).toHaveText(/over 12 calls\.$/);
	await expect(page.locator('#pg-topic')).toHaveValue('1');

	// a mark pressed in the same breath as a new question: the whole play is run, with the mark, and neither is lost
	await page.evaluate(() => {
		const ask = document.getElementById('pg-ask');
		ask.value = 'Why are the tides small?';
		ask.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
		document.querySelector('#pg-ranked > li[data-p="15"] .pr-mark').click();
	});
	await settled(page);
	await same(page, found(BUILT_IN, { question: 'Why are the tides small?', marks: marked(TOPICS[0], { 15: 1 }) }), 'a mark pressed while a new question is being ranked');
	await expect(page.locator('#pg-status')).toHaveText(/over 12 calls\.$/);

	// cleared: nothing is marked, the measures that divide by the marks are not given, and the question is the visitor's own
	await page.click('#pg-clear');
	await settled(page);
	const bare = found(BUILT_IN, { question: 'Why are the tides small?' });
	await same(page, bare, 'the marks cleared');
	expect([bare.r.relevant, bare.r.ap, bare.r.ndcg]).toEqual([0, null, null]);
	await expect(page.locator('#pg-answer .pg-said')).toContainText('Nothing is marked yet');
	await expect(page.locator('#pg-status')).toHaveText(/over 4 calls, the rest standing from the run before\.$/);
	await expect(page.locator('#pg-topic')).toHaveValue('own');
	expect(asked(page)).toEqual({ topic: 'own', q: 'Why are the tides small?' });
	// with nothing marked there is nothing to draw: the scores say so
	await page.click('.pg-seg [data-view="scores"]');
	await expect(page.locator('#pg-chart-none')).toBeVisible();
	await expect(page.locator('#pg-chart')).toBeHidden();
	// marked in the text's own order, a passage is marked in the ranking too
	await page.click('.pg-seg [data-view="text"]');
	await mark(page, 15, '#pg-inorder');
	await expect(page.locator('#pg-inorder > li[data-p="15"]')).toHaveAttribute('data-g', '1');
	await expect(row(15)).toHaveAttribute('data-g', '1');
	await settled(page);
	const one = new Uint8Array(34); one[15] = 1;
	await page.click('.pg-seg [data-view="ranking"]');
	await same(page, found(BUILT_IN, { question: 'Why are the tides small?', marks: one }), 'a passage marked in the text');
	await page.click('.pg-seg [data-view="scores"]');
	await expect(page.locator('#pg-chart')).toBeVisible();
	await expect(page.locator('#pg-chart-none')).toBeHidden();
	expect(errors).toEqual([]);
});

test('a question typed, built from the list\'s words or chosen from the text\'s own, each dial turned: the play run again each time, and the address carries it', async ({ page }) => {
	const { errors } = await open(page);
	const m0 = marked(TOPICS[0]);
	// typed, and sent with the button
	await page.fill('#pg-ask', 'spring tides');
	await page.click('#pg-go');
	await settled(page);
	await same(page, found(BUILT_IN, { question: 'spring tides', marks: m0 }), 'a question typed');
	expect(asked(page)).toEqual({ q: 'spring tides' });
	// a word of the list pressed goes into the question; pressed again, out of it
	const word = (w) => page.locator('#pg-list .pg-word').filter({ has: page.locator('.pg-w', { hasText: new RegExp(`^${w}$`) }) });
	await word('moon').click();
	await expect(page.locator('#pg-ask')).toHaveValue('spring tides moon');
	await settled(page);
	await same(page, found(BUILT_IN, { question: 'spring tides moon', marks: m0 }), 'a word added from the list');
	await expect(word('moon')).toHaveAttribute('aria-pressed', 'true');
	await word('tides').click();
	await expect(page.locator('#pg-ask')).toHaveValue('spring moon');
	await settled(page);
	await same(page, found(BUILT_IN, { question: 'spring moon', marks: m0 }), 'a word taken out by the list');
	// found by a part of it and taken with Enter
	await page.fill('#pg-find', 'bulg');
	await page.keyboard.press('Enter');
	await settled(page);
	const bulge = found(BUILT_IN, { question: 'spring moon bulge' }).W;
	const shownAs = bulge.shown[bulge.phrases[0][2][1]];
	await expect(page.locator('#pg-ask')).toHaveValue(`spring moon ${shownAs}`);
	await page.fill('#pg-find', '');
	await same(page, found(BUILT_IN, { question: `spring moon ${shownAs}`, marks: m0 }), 'a word found in the list and taken');

	// a question with no term of the text, and no question: every passage scores 0, in the text's order, and the page says why
	for (const [q, says, chips] of [['Zebras and unicorns?', 'No word of the question is a term of this text', 'zebras unicorns 1 left out'], ['', 'There is no question yet', 'no question yet']]) {
		await page.fill('#pg-ask', q);
		await page.keyboard.press('Enter');
		await settled(page);
		const none = found(BUILT_IN, { question: q, marks: m0 });
		await same(page, none, q || 'no question');
		expect(Array.from(none.r.order), 'with nothing to rank by, the text\'s order').toEqual(Array.from({ length: 34 }, (_, i) => i));
		await expect(page.locator('#pg-answer .pg-said')).toContainText(says);
		await expect(page.locator('#pg-terms')).toHaveText(chips);
		expect((await rows(page)).every((g) => g.none && g.score === '0.00' && g.bar === 0)).toBe(true);
	}

	// one of the text's own questions chosen: its words and its marks
	await page.selectOption('#pg-topic', '3');
	await expect(page.locator('#pg-ask')).toHaveValue(TOPICS[2].q);
	await settled(page);
	await same(page, found(BUILT_IN, { question: TOPICS[2].q, marks: marked(TOPICS[2]) }), 'the text\'s third question');
	expect(asked(page)).toEqual({ topic: '3' });
	// a question of the visitor's own begins with no mark, and the box is theirs to type in
	await page.selectOption('#pg-topic', 'own');
	await settled(page);
	await same(page, found(BUILT_IN, { question: TOPICS[2].q }), 'a question of the visitor\'s own');
	expect(await page.evaluate(() => document.activeElement.id)).toBe('pg-ask');
	expect(asked(page)).toEqual({ topic: 'own', q: TOPICS[2].q });
	await page.selectOption('#pg-topic', '4');
	await settled(page);

	// each dial runs the whole play again
	const q4 = { question: TOPICS[3].q, marks: marked(TOPICS[3]) };
	for (const size of [2, 3, 0]) {
		await page.selectOption('#pg-size', String(size));
		await settled(page);
		await same(page, found(BUILT_IN, { ...q4, size }), `passages of ${size || 'a paragraph'}`);
		expect(asked(page)).toEqual({ topic: '4', size: size ? String(size) : 'paragraph' });
	}
	expect(found(BUILT_IN, { ...q4, size: 0 }).r.N, 'a paragraph a passage').toBe(PIECES.length);
	await page.selectOption('#pg-size', '1');
	await settled(page);
	// k1 and b by the keys, a stop a key
	await page.locator('#pg-k1').focus();
	await page.keyboard.press('ArrowLeft');
	await expect(page.locator('#pg-k1-out')).toHaveText('3/5');
	await settled(page);
	await same(page, found(BUILT_IN, { ...q4, k1: '3/5' }), 'k1 at 3/5');
	await page.keyboard.press('Home');
	await expect(page.locator('#pg-k1-out')).toHaveText('0');
	await settled(page);
	await same(page, found(BUILT_IN, { ...q4, k1: '0' }), 'k1 at 0');
	await page.locator('#pg-b').focus();
	await page.keyboard.press('End');
	await expect(page.locator('#pg-b-out')).toHaveText('1');
	await settled(page);
	await same(page, found(BUILT_IN, { ...q4, k1: '0', b: '1' }), 'b at 1');
	expect(asked(page)).toEqual({ topic: '4', k1: '0', b: '1' });
	await page.keyboard.press('Home');
	await settled(page);
	await same(page, found(BUILT_IN, { ...q4, k1: '0', b: '0' }), 'b at 0');
	expect(errors).toEqual([]);

	// the address brings a play back: its question, its marks by the text's own question, its dials, its view
	await page.goto('/play/find/?topic=2&q=what+makes+dough+rise&size=2&k1=2&b=1%2F4&k=3&view=text');
	await settled(page);
	await expect(page.locator('#pg-view-text')).toBeVisible();
	for (const [id, value] of [['pg-topic', '2'], ['pg-size', '2'], ['pg-k', '3'], ['pg-k1', '3'], ['pg-b', '1']]) await expect(page.locator(`#${id}`)).toHaveValue(value);
	await expect(page.locator('#pg-k1-out')).toHaveText('2');
	await expect(page.locator('#pg-b-out')).toHaveText('1/4');
	await page.click('.pg-seg [data-view="ranking"]');
	await same(page, found(BUILT_IN, { question: 'what makes dough rise', marks: marked(TOPICS[1]), size: 2, k1: '2', b: '1/4', k: 3 }), 'a play come to by its address');
	// what an address cannot mean is left out, not guessed at
	await page.goto('/play/find/?topic=9&size=7&k1=1&b=2&k=4&view=nowhere');
	await settled(page);
	await expect(page.locator('#pg-view-ranking')).toBeVisible();
	await same(page, found(BUILT_IN, { question: TOPICS[0].q, marks: m0 }), 'an address that means nothing');
	expect(errors).toEqual([]);
});

test('the scores as a chart of two measures after each rank, moved along by the pointer and the keys; the text in its own order; a passage read out', async ({ page }) => {
	const { errors } = await open(page, '?view=scores');
	const want = found(BUILT_IN, { question: TOPICS[0].q, marks: marked(TOPICS[0]) }), { W, r } = want, n = r.precisions.length;
	const frac = (t) => { const [a, b = '1'] = t.split('/'); return a / b; };
	const after = (i) => `After rank ${i + 1}: ${Array.from(r.gains.slice(0, i + 1)).filter((g) => g > 0).length} of ${i + 1} marked, precision ${r.precisions[i]}. The gain cumulated is ${r.cg[i]}, ${r.ncg[i]} of the best order's; discounted by rank, nDCG is ${r.ndcg.lo[i].toFixed(4)}. The passage at rank ${i + 1} is ${['not marked', 'marked', 'marked twice'][r.gains[i]]}.`;
	const chart = () => page.evaluate(() => {
		const svg = document.getElementById('pg-chart'), n = (e, a) => +e.getAttribute(a), pts = (sel) => svg.querySelector(sel).getAttribute('d').slice(1).split('L').map((p) => p.split(' ').map(Number));
		const grid = [...svg.querySelectorAll('.ch-grid')].map((g) => n(g, 'y1'));
		return { s1: pts('.pg-s1'), s2: pts('.pg-s2'), y0: grid[0], y1: grid[grid.length - 1], hits: [...svg.querySelectorAll('.pg-hit')].map((c) => [n(c, 'cx'), n(c, 'r')]), k: svg.querySelector('.pg-kline') && n(svg.querySelector('.pg-kline'), 'x1'),
			cross: n(svg.querySelector('.ch-cross'), 'x1'), d1: [n(svg.querySelector('.pg-d1'), 'cx'), n(svg.querySelector('.pg-d1'), 'cy')], d2: [n(svg.querySelector('.pg-d2'), 'cx'), n(svg.querySelector('.pg-d2'), 'cy')],
			labels: [...svg.querySelectorAll('.pg-lab')].map((t) => t.textContent).sort(), ticks: [...svg.querySelectorAll('.ch-tick')].map((t) => t.textContent) };
	});
	// two lines, a point a rank, each where its measure puts it between the chart's 0 and its 1
	let c = await chart();
	expect([c.s1.length, c.s2.length, n]).toEqual([34, 34, 34]);
	const y = (v) => c.y0 + (c.y1 - c.y0) * v;
	c.s1.forEach(([, py], i) => expect(Math.abs(py - y(frac(r.precisions[i]))), `precision after rank ${i + 1} is drawn at its height`).toBeLessThanOrEqual(0.06));
	c.s2.forEach(([, py], i) => expect(Math.abs(py - y(r.ndcg.lo[i])), `nDCG after rank ${i + 1} is drawn at its height`).toBeLessThanOrEqual(0.06));
	expect(c.s1.map((p) => p[0]), 'both lines stand on the same ranks').toEqual(c.s2.map((p) => p[0]));
	for (let i = 1; i < n; i++) expect(c.s1[i][0]).toBeGreaterThan(c.s1[i - 1][0]);
	// each line named at its end, the first k ruled off, and a dot under each marked rank, larger where it is marked twice
	expect(c.labels).toEqual(['nDCG', 'precision']);
	expect(c.ticks).toContain(`k = ${r.k}`);
	expect(Math.abs(c.k - c.s1[r.k - 1][0])).toBeLessThanOrEqual(0.06);
	const hits = Array.from(r.gains).flatMap((g, i) => (g > 0 ? [[c.s1[i][0], g > 1 ? 4.5 : 3]] : []));
	expect(c.hits.length).toBe(hits.length);
	c.hits.forEach(([cx, rad], i) => expect([Math.abs(cx - hits[i][0]) <= 0.06, rad]).toEqual([true, hits[i][1]]));
	await expect(page.locator('#pg-chart-cap')).toContainText('Precision after each rank');
	// it opens at k, and says what stands there
	await expect(page.locator('#pg-read')).toHaveText(after(r.k - 1));
	expect([Math.abs(c.cross - c.s1[r.k - 1][0]) <= 0.06, Math.abs(c.d1[1] - c.s1[r.k - 1][1]) <= 0.06, Math.abs(c.d2[1] - c.s2[r.k - 1][1]) <= 0.06]).toEqual([true, true, true]);
	// by the keys, a rank a key
	await page.locator('#pg-view-scores').focus();
	for (const [key, i] of [['Home', 0], ['ArrowRight', 1], ['ArrowRight', 2], ['ArrowLeft', 1], ['End', n - 1], ['ArrowRight', n - 1], ['Home', 0], ['ArrowLeft', 0]]) {
		await page.keyboard.press(key);
		await expect(page.locator('#pg-read'), `after ${key}`).toHaveText(after(i));
	}
	// by the pointer, the rank under it; the lines are the ones drawn before, not made again under it
	await page.evaluate(() => { for (const e of document.querySelectorAll('#pg-chart path, #pg-chart .ch-cross')) e.held = true; });
	const box = await page.locator('#pg-chart').boundingBox(), vb = await page.locator('#pg-chart').evaluate((s) => s.viewBox.baseVal.width);
	for (const i of [9, 17, 30, 3]) {
		await page.mouse.move(box.x + (c.s1[i][0] * box.width) / vb, box.y + box.height / 2);
		await expect(page.locator('#pg-read'), `the pointer over rank ${i + 1}`).toHaveText(after(i));
	}
	c = await chart();
	expect([Math.abs(c.cross - c.s1[3][0]) <= 0.06, Math.abs(c.d1[0] - c.s1[3][0]) <= 0.06]).toEqual([true, true]);
	expect(await page.evaluate(() => [...document.querySelectorAll('#pg-chart path, #pg-chart .ch-cross')].every((e) => e.held === true)), 'the chart is not made again under the pointer').toBe(true);
	expect(asked(page)).toEqual({ view: 'scores' });

	// the views by the keys: the next is the text in its own order, a passage a row, each with its rank
	await page.locator('.pg-seg [data-view="scores"]').focus();
	await page.keyboard.press('ArrowRight');
	await expect(page.locator('#pg-view-text')).toBeVisible();
	expect(asked(page)).toEqual({ view: 'text' });
	const rank = new Uint32Array(r.N); r.order.forEach((p, i) => { rank[p] = i; });
	const text = await rows(page, '#pg-inorder');
	expect(text.map((g) => [g.p, g.text, g.rank, g.g, g.score, g.at]), 'the text in its own order').toEqual(W.sentences.map((s, p) => [p, flat(s), `rank ${rank[p] + 1}`, r.gains[rank[p]], shown(points(r, r.scores[rank[p]])), null]));
	let s = 0; const opens = new Set(); for (const count of W.paragraphs) { if (s) opens.add(s); s += count; }
	expect(text.flatMap((g) => (g.para ? [g.p] : [])), 'a paragraph\'s first passage opens it').toEqual([...opens]);
	expect(await page.locator('#pg-drawn').textContent()).toBe('');
	// a passage under the pointer is read out: its rank, its score and what each of the question's terms gave it. The
	// pointer comes to it as a pointer does, in more than one step: the first a page hears of a pointer says where it
	// is and not that it moved, and the last of these is asked just after a page opens
	const said = async (list, p) => {
		const at = page.locator(`${list} > li[data-p="${p}"] .pr-text`);
		await at.hover({ position: { x: 4, y: 4 } });
		await at.hover();
		return page.locator('#pg-read').textContent();
	};
	const first = await said('#pg-inorder', r.order[0]);
	expect(first.startsWith(`Rank 1 of 34 scores ${shown(points(r, r.scores[0]))}: `), first).toBe(true);
	const often = (t) => r.query.filter((x) => x === t).length;
	for (const [j, t] of r.distinct.entries()) {
		const part = points(r, r.parts[0][j]) * often(t);
		expect(first.includes(`${W.shown[t]} ${shown(part)}`), `${W.shown[t]}'s part of the first score, ${shown(part)}: ${first}`).toBe(Math.abs(part) >= 0.005);
	}
	expect(first).toContain(`It is ${r.lengths[r.order[0]]} terms long, where a passage is ${(r.L / r.N).toFixed(1)} on average.`);
	expect(first.endsWith('Its lead over rank 2 is more than the fixed point could hide.'), first).toBe(true);
	await expect(page.locator(`#pg-inorder > li[data-p="${r.order[0]}"]`)).toHaveClass(/hot/);
	// a passage that scores nothing says so, and no more
	const last = await said('#pg-inorder', r.order[33]);
	expect(last).toBe(`Rank 34 of 34 scores 0.00. It is ${r.lengths[r.order[33]]} term${r.lengths[r.order[33]] === 1 ? '' : 's'} long, where a passage is ${(r.L / r.N).toFixed(1)} on average.`);
	// two that score the same stand in the text's order, and the page says so
	await page.goto('/play/find/?topic=3');
	await settled(page);
	const bees = found(BUILT_IN, { question: TOPICS[2].q, marks: marked(TOPICS[2]) }), tie = bees.r.scores.findIndex((x, i) => x !== '0' && x === bees.r.scores[i + 1]);
	expect(tie, 'the third question has two passages of one score').toBeGreaterThanOrEqual(0);
	expect(bees.r.order[tie]).toBeLessThan(bees.r.order[tie + 1]);
	expect(await said('#pg-ranked', bees.r.order[tie])).toContain(`It scores the same as rank ${tie + 2}, and stands first by its place in the text.`);
	await expect(page.locator('#pg-answer')).toContainText(`Rank ${tie + 1} scores the same as the next, and stand in the text's order.`);
	expect(errors).toEqual([]);
});

test('a text of a visitor\'s own: begun from the terms it holds most, asked and marked, its words written as words, nothing of it in the address, there on the next visit, gone when forgotten', async ({ page }) => {
	const { errors, hosts, host } = await open(page);
	expect(await kept(page), 'nothing kept before a text is loaded').toEqual({});
	await load(page, 'the mill.txt', MILL);
	await expect(page.locator('#pg-text')).toHaveValue('the mill.txt');
	await settled(page);
	// no question comes with it: the play begins with its two commonest terms, nothing marked, and says what it asked
	const begun = found(MILL, { start: true });
	expect(begun.question).toBe('river mill');
	await same(page, begun, 'a text loaded from a file');
	await expect(page.locator('#pg-topic-ctl')).toBeHidden();
	expect(await kept(page), 'the text is kept as written').toEqual({ 'the mill.txt': MILL });
	await expect(page.locator('#pg-meta')).toContainText('read from the private file system');
	expect(asked(page), 'nothing of the text in the address').toEqual({});
	// a question asked of it, and the passages that answer it marked
	await page.fill('#pg-ask', 'Who waits for the rain?');
	await page.keyboard.press('Enter');
	await settled(page);
	const rain = found(MILL, { question: 'Who waits for the rain?' });
	await same(page, rain, 'a question asked of it');
	const marks = new Uint8Array(rain.W.sentences.length);
	await mark(page, 2); marks[2] = 1;
	await settled(page);
	await mark(page, 2); marks[2] = 2;
	await settled(page);
	await mark(page, 3); marks[3] = 1;
	await settled(page);
	await same(page, found(MILL, { question: 'Who waits for the rain?', marks }), 'its passages marked');
	expect(asked(page), 'neither the question asked of it nor its marks in the address').toEqual({});
	// the marks hold when its passages are cut another way: a paragraph is worth the most of its sentences
	await page.selectOption('#pg-size', '0');
	await settled(page);
	const paras = found(MILL, { question: 'Who waits for the rain?', marks, size: 0 });
	await same(page, paras, 'its paragraphs as passages');
	expect(Array.from(find.gainsOf(marks, paras.r.first))).toEqual([0, 2, 0]);
	expect(asked(page)).toEqual({ size: 'paragraph' });
	expect(page.url()).not.toMatch(/rain|mill|river|waits/i);
	// marked as a paragraph, every sentence of it is marked
	await mark(page, 0);
	await settled(page);
	await page.selectOption('#pg-size', '1');
	await settled(page);
	marks[0] = 1; marks[1] = 1;
	await same(page, found(MILL, { question: 'Who waits for the rain?', marks }), 'a paragraph marked, then cut into sentences');

	// a text's own marks are its words: nothing in it is taken as markup, in the ranking, the text or the answer
	const odd = 'A <b>bold</b> tide & the "moon" <img src=x onerror="document.title=1"> rise. The <i>tide</i> turns <script>document.title=2</script> twice.\n\nNo tide here, only a moon.';
	await load(page, 'odd.txt', odd);
	await expect(page.locator('#pg-text')).toHaveValue('odd.txt');
	await settled(page);
	const oddly = found(odd, { start: true });
	await same(page, oddly, 'a text holding marks of its own');
	expect((await rows(page)).map((g) => g.text).sort()).toEqual(oddly.W.sentences.map(flat).sort());
	expect(await page.locator(':is(#pg-view-ranking, #pg-view-text, #pg-answer, #pg-terms, #pg-read) :is(img, i, script), :is(#pg-view-ranking, #pg-view-text) b:not(.pr-score > b)').count(), 'elements made of the text\'s marks').toBe(0);
	expect(await page.title()).toMatch(/^Find and score/);

	// the next visit: the texts are still kept; the page opens on the text built in, with its first question and marks
	await page.reload();
	await settled(page);
	await same(page, found(BUILT_IN, { question: TOPICS[0].q, marks: marked(TOPICS[0]) }), 'the next visit, on the text built in');
	await expect(page.locator('#pg-topic-ctl')).toBeVisible();
	await expect(page.locator('#pg-text option')).toHaveText(['Four passages, built in', /^odd\.txt · /, /^the mill\.txt · /]);
	await page.selectOption('#pg-text', 'the mill.txt');
	await settled(page);
	await same(page, begun, 'a kept text chosen on the next visit');
	// forgotten: gone from the browser, and the play is back on the text built in
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(Object.keys(await kept(page))).toEqual(['odd.txt']);
	await same(page, found(BUILT_IN, { question: TOPICS[0].q, marks: marked(TOPICS[0]) }), 'after forgetting, the text built in');
	await expect(page.locator('#pg-topic-ctl')).toBeVisible();
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect([...hosts], 'nothing left the site').toEqual([host]);
	expect(errors).toEqual([]);
});

test('a text near the most the playground takes: every passage ranked and counted, the first of them listed, the text drawn in part, the measures at the first hundred ranks', async ({ page }) => {
	test.setTimeout(180000);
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
	await settled(page, 90000);
	const begun = found(text, { start: true });
	const { W, r } = begun;
	expect(r.N, 'its sentences, each a passage').toBeGreaterThan(10000);
	await same(page, begun, 'a text of 1.9 million characters');
	// the module's memory for the whole play stays small beside the text
	const whole = await page.locator('#pg-meta').textContent();
	const [, held, unit] = whole.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit, whole).toBe('MiB');
	expect(+held, `the module's memory for 1.9 million characters, in MiB: ${whole}`).toBeLessThan(HELD_MOST);
	// nothing is marked yet, so the measures that divide by the marks are not asked for: nine calls
	await expect(page.locator('#pg-status')).toHaveText(/over 9 calls\.$/);
	// listed in part, and said so; every passage ranked
	expect((await rows(page)).length).toBe(SHOWN.passages);
	await expect(page.locator('#pg-more')).toHaveText(new RegExp(`^The first ${SHOWN.passages} of ${num(r.N)} passages are listed; the rest score [\\d.−]+ or less\\. Every one is ranked and counted\\.$`));
	// the text drawn as far as its 400th sentence, and said so
	await page.click('.pg-seg [data-view="text"]');
	const drawn = await rows(page, '#pg-inorder');
	expect(drawn.length).toBe(SHOWN.sentences);
	expect(drawn.map((g) => g.p)).toEqual(Array.from({ length: SHOWN.sentences }, (_, i) => i));
	await expect(page.locator('#pg-drawn')).toHaveText(`The first ${num(W.first[SHOWN.sentences])} of the text's ${num(W.term.length)} words are drawn; the play ranks and counts them all.`);
	// marked: three of the first ranks; the measures alone run again, at the first hundred ranks
	await page.click('.pg-seg [data-view="ranking"]');
	const marks = new Uint8Array(W.sentences.length);
	for (const i of [0, 3, 7]) { await mark(page, r.order[i]); marks[r.order[i]] = 1; await settled(page, 60000); }
	const scored = found(text, { question: begun.question, marks });
	await same(page, scored, 'three of its passages marked');
	await expect(page.locator('#pg-status')).toHaveText(/over 7 calls, the rest standing from the run before\.$/);
	await page.click('.pg-seg [data-view="scores"]');
	expect(await page.locator('#pg-chart .pg-s1').evaluate((p) => p.getAttribute('d').split('L').length)).toBe(find.CURVE);
	// counting the measures again takes a Worker of its own, which holds next to nothing; and the page still answers
	const part = (await page.locator('#pg-meta').textContent()).match(/memory ([\d.]+) (KiB|MiB)/);
	expect(part[2] === 'KiB' ? +part[1] / 1024 : +part[1], 'the module\'s memory for the measures alone, in MiB').toBeLessThan(8);
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	await page.selectOption('#pg-k', '10');
	await settled(page, 60000);
	await expect(page.locator('#pg-answer .pg-said')).toContainText('precision at 10');
	expect(errors).toEqual([]);
});

test('Find and score at every width: nothing past the screen or its own frame, each part where it belongs, every view with room, a mark large enough for a finger', async ({ page }) => {
	const { errors } = await open(page);
	for (const width of [320, 360, 390, 600, 768, 1024, 1180, 1366, 1680]) {
		await page.setViewportSize({ width, height: 900 });
		for (const view of ['ranking', 'scores', 'text']) {
			await page.click(`.pg-seg [data-view="${view}"]`);
			await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
			const m = await page.evaluate((v) => {
				const pg = document.getElementById('pg'), box = (e) => e.getBoundingClientRect(), frame = box(pg);
				const out = (e, inside = frame) => Math.max(0, inside.left - box(e).left, box(e).right - inside.right);
				const part = (sel) => { const b = box(pg.querySelector(sel)); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
				const shown = document.getElementById(`pg-view-${v}`), svg = document.getElementById('pg-chart'), inside = box(shown);
				return {
					page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					parts: Object.fromEntries(['.pg-bar', '.pg-words', '.pg-stage', '.pg-found', '.pg-maths', '.pg-foot'].map((s) => [s, part(s)])),
					spills: [...pg.querySelectorAll('.pg-bar > *, .pg-stage-head > *, .pg-time > *, .pg-view, .pg-found, .pg-maths, .pg-words, .pg-answer p, .pg-steps > li, .pg-read')].filter((e) => e.offsetParent && out(e) > 0.5).map((e) => `${e.className || e.tagName} by ${out(e).toFixed(1)}`),
					rows: [...shown.querySelectorAll('.pr, .pr > *')].filter((e) => e.offsetParent && out(e, inside) > 0.5).map((e) => `${e.className} by ${out(e, inside).toFixed(1)}`).slice(0, 4),
					formulas: [...pg.querySelectorAll('.pg-maths .f-m')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length,
					view: { w: Math.round(inside.width), h: Math.round(inside.height), across: shown.scrollWidth - shown.clientWidth },
					chart: v === 'scores' ? { drawn: +svg.getAttribute('width'), shown: box(svg).width, labels: [...svg.querySelectorAll('.pg-lab, .ch-tick, .ch-name')].filter((t) => box(t).right > box(svg).right + 0.5 || box(t).left < box(svg).left - 0.5).length, cap: box(document.getElementById('pg-chart-cap')).height } : null,
					marks: [...shown.querySelectorAll('.pr-mark')].slice(0, 6).map((b) => [Math.round(box(b).width), Math.round(box(b).height)]),
					ask: box(document.getElementById('pg-ask')).width, text: [...shown.querySelectorAll('.pr-text')].slice(0, 3).map((p) => Math.round(box(p).width)),
					nav: [...pg.querySelectorAll('.pg-play strong, .pg-play a')].map((e) => Math.round(box(e).height)),
				};
			}, view);
			const at = `${width} px, ${view}`;
			expect(m.page, `${at}: the page is wider than the screen`).toBeLessThanOrEqual(0);
			expect(m.spills, `${at}: parts past the playground's frame`).toEqual([]);
			expect(m.rows, `${at}: a passage's row past its view`).toEqual([]);
			expect(m.formulas, `${at}: rules that do not fit their step`).toBe(0);
			expect(m.view.across, `${at}: the view scrolls sideways`).toBeLessThanOrEqual(0);
			expect(m.view.h, `${at}: the view's height`).toBeGreaterThanOrEqual(220);
			expect(m.ask, `${at}: the question has room to be typed`).toBeGreaterThanOrEqual(150);
			expect(m.nav.every((h) => h < 40), `${at}: a play's name is broken over lines: ${m.nav}`).toBe(true);
			if (view !== 'scores') {
				expect(m.marks.length, `${at}: marks to press`).toBeGreaterThan(0);
				for (const [w, h] of m.marks) expect([w >= 32, h >= 26], `${at}: a mark is ${w} by ${h}`).toEqual([true, true]);
				for (const w of m.text) expect(w, `${at}: a passage's words have room`).toBeGreaterThanOrEqual(170);
			}
			if (m.chart) {
				expect(Math.abs(m.chart.drawn - m.chart.shown), `${at}: the chart is drawn ${m.chart.drawn} wide and shown ${m.chart.shown} wide`).toBeLessThanOrEqual(1);
				expect(m.chart.labels, `${at}: words on the chart past its edge`).toBe(0);
				expect(m.chart.cap, `${at}: the chart says what its lines are`).toBeGreaterThan(10);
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
