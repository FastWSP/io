// Where it stops (/play/stops/), the playground's ninth play: each thing a visitor can do there done, and what the
// page then shows held against the same run made here from the same sources, in a real browser (the installed
// Chrome), against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as fw from '@fastwsp/fastwsp';
import { read, SHOWN } from '../../src/play/words.js';
import * as stops from '../../src/play/stops.js';
import { whatSays, sumSays, markOf, textHtml, stopSays, typesHtml, typesNote, typeSays, makeHtml, sightsHtml, typeChartSays, changesHtml, curveSays, stepSays, answerHtml, thresholdOf, drawnOf, TYPES_MOST } from '../../src/play/stops-view.js';
import { NAME, TEXT, KEY } from '../../src/play/stops-text.js';
import { MOST, FOLDER } from '../../src/play/store.js';

const file = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const RULES = { splitter: file('public/text/lex-splitter.txt'), porter: file('public/text/lex-porter-1980.txt'), stop: file('public/text/stop-english.txt') };
const VERSION = JSON.parse(file('node_modules/@fastwsp/fastwsp/package.json')).version;
const HELD_MOST = 16;                               // MiB of the module's memory for the longest text; 8.8 measured
const STEPS = ['LEX-SPLIT', 'LEX-PORTER', 'LEX-PUNKT'];
const HOLDS = { tokens: true, counts: true, scores: true, lists: true, cuts: true, marks: true };
const HINT = 'A word in bold stands before a full stop that could end a sentence. Point at one, or press it, to read why its full stop ends a sentence at this step, or does not.';
const BUILT = 'Counted when this page was built. With JavaScript, WebAssembly and Web Workers, your browser runs the play itself, on the text built in or on one of your own.';
const MENU = ['The play', 'What lights up', 'Find and score', 'Ask to guess', 'Where it turns', 'Weigh the words', 'Learn by mistakes', 'Write the rules', 'Squeeze the words', 'Where it stops'];
const num = (n) => n.toLocaleString('en-GB');
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// markup as a reader sees it: its words
const words = (html) => flat(decode(html.replace(/<[^>]+>/g, '')));
const near = (a, b, by = 0.11) => Math.abs(a - b) <= by;

// The play as the page's Worker runs it, run here, and counted again as the page's second Worker counts it. The
// text's own sentences are known of the text built in alone.
function played(text, opts = {}) {
	const o = { ...stops.DEFAULTS, ...opts, key: text === TEXT ? KEY : null };
	const W = read(fw, RULES, text, undefined, stops.asks(o));
	const r = stops.run(fw, W, stops.settle(W, o), undefined, { text, rules: RULES });
	return { W, r, c: stops.check(W, r), story: stops.storyOf(r), order: stops.orderOf(r), types: stops.typesOf(r), text };
}
const type = (g, word) => { const t = g.r.words.indexOf(word); if (t < 0) throw new Error(`${word} is no type of the text`); return t; };
// Two facts the page's own modules have a function for, counted here another way, so a fault in the function is not
// a fault in the test too. The pieces a type stands in, a place a token, as far as the page lists them: by a pattern.
const placesOf = (r, t) => {
	const out = [];
	r.pieces.forEach((p, x) => { for (const tok of p.split(/\s+/).filter(Boolean)) { const m = tok.match(/[\p{Alphabetic}\p{N}](?:.*[\p{Alphabetic}\p{N}])?/u); if (m && m[0].toLowerCase() === r.words[t] && !tok.slice(m.index + m[0].length).startsWith('..')) out.push(x); } });
	return out.slice(0, 12);
};
// the step at which the list last changed, at or before a step: a type that left changes it as much as one that joined
const changedBy = (story, at) => Math.max(0, ...story.filter((st) => st.i <= at && (st.joined.length || st.left.length)).map((st) => st.i));
// the types a step's list holds, by their spelling
const learnt = (g, i = g.r.steps) => stops.learntAt(g.r, i).map((t) => g.r.words[t]);
// The calls into fastwsp a run takes, step by step: the text cut by the rules as every play has it cut, with no list,
// and with every list at once, then with the list the counts end with, where they make one, and with that and the
// list delivered, where the rules come with one; each word stemmed, once; and the counts read once whole and once at
// every step short of the last.
const CALLS = (g) => { const made = learnt(g).length; return [3 + (made ? 1 : 0) + (made && g.r.given.length ? 1 : 0), 1, g.r.steps]; };

// a run is over once the frame is no longer busy, its foot says so, and the second count has answered
async function settled(page, timeout = 15000) {
	await expect(page.locator('#pg')).not.toHaveAttribute('aria-busy', 'true', { timeout });
	await expect(page.locator('#pg-status')).toHaveText(/^Done in /, { timeout });
	await expect(page.locator('#pg-answer .pg-again.ok, #pg-answer .pg-again.no')).toHaveCount(1, { timeout });
}
// The page opened. A first run reads itself through, a step at a time, unless the visitor asks for less motion: `calm`
// asks for less. From before the page's first script, each thing the page says it has read is noted, with what its
// button says then and when.
async function open(page, query = '', { calm = true } = {}) {
	const errors = [], hosts = new Set();
	page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	page.on('request', (r) => hosts.add(new URL(r.url()).host));
	await page.emulateMedia({ reducedMotion: calm ? 'reduce' : 'no-preference' });
	await page.addInitScript(() => {
		window.saidRead = [];
		new MutationObserver(() => {
			const what = document.getElementById('pg-what'), again = document.getElementById('pg-replay');
			if (!what || !again) return;
			const now = [what.textContent, again.textContent, Math.round(performance.now())], last = window.saidRead.at(-1);
			if (now[0] && now[1] && (!last || last[0] !== now[0] || last[1] !== now[1])) window.saidRead.push(now);
		}).observe(document, { subtree: true, childList: true, characterData: true });
	});
	await page.goto('/play/stops/' + query);
	await settled(page);
	return { errors, hosts, host: new URL(page.url()).host };
}
const said = (page) => page.evaluate(() => window.saidRead);
const forgetSaid = (page) => page.evaluate(() => { window.saidRead = []; });
// what the page said from where a reading began: before it begins, it may say once more what it stood at
const walkOf = (heard) => heard.slice(Math.max(0, heard.findIndex((x) => x[1] === 'Stop'))).map((x) => x.slice(0, 2));
// the text read through to its end: the page has said its steps, and the last of them with its button at rest
const readThrough = (page, g) => expect.poll(() => page.evaluate(() => { const s = window.saidRead; return s.length >= 2 && s.at(-1)[1] === 'Read it again' ? s.at(-1)[0] : null; }), { timeout: 30000, message: 'the text is read through to its end' }).toBe(whatSays(g.r, g.r.steps));
// what the page says as it reads a text through from nothing read: each step in turn, its button saying Stop until the last
const walked = (g) => Array.from({ length: g.r.steps + 1 }, (_, i) => [whatSays(g.r, i), i < g.r.steps ? 'Stop' : 'Read it again']);
const address = (page) => Object.fromEntries(new URL(page.url()).searchParams);
// a check of what stays out of the address waits until the address would have been written
const rested = (page) => page.waitForTimeout(300);
// each type listed: whether it is the one in view, the ring a step's list gives it, and its counts as far as the text is read
const listed = (g, at, pick, ts = g.order) => ts.slice(0, SHOWN.terms).map((t) => { const x = at * g.r.words.length + t, k = g.r.k[x], v = g.r.v[x]; return [t, String(t === pick), v === stops.ABBREVIATION ? 'abbr' : v === stops.UNDECIDED ? '?' : null, k ? `${k}/${k + g.r.c[x]}` : '–']; });
const list = (page) => page.locator('#pg-list .pg-word').evaluateAll((bs) => bs.map((b) => [+b.dataset.t, b.getAttribute('aria-pressed'), b.querySelector('.pg-place')?.textContent ?? null, b.querySelector('.pg-n').textContent]));
// The page's run is the run made here: the dial and the slider, the step in a line, the answer word for word, the
// second count holding, each listed type's marks, and what the view shown shows of the step: the text piece by piece
// with every join and every mark, the types a row each, the type in view taken apart, or the list's changes. `at`
// is the step stood at, `pick` the type in view, and `cursor` the full stop stood at in the text.
async function same(page, want, what, { at = want.r.steps, pick = want.order[0] ?? -1, cursor = -1 } = {}) {
	const { r, c, story, order, types } = want;
	expect(c, `${what}: the run made here holds against its own second count`).toEqual(HOLDS);
	await expect(page.locator('#pg-thr')).toHaveValue(r.threshold);
	await expect(page.locator('#pg-so'), `${what}: the slider`).toHaveValue(String(at));
	await expect(page.locator('#pg-so')).toHaveAttribute('max', String(r.steps));
	await expect(page.locator('#pg-so-out')).toHaveText(num(r.at[at]));
	await expect(page.locator('#pg-what'), `${what}: how far the text is read`).toHaveText(whatSays(r, at));
	await expect(page.locator('#pg-sum'), `${what}: the step in a line`).toHaveText(sumSays(r, story[at]));
	const answer = answerHtml(r, story, { ok: true, ...c });
	expect(flat(await page.locator('#pg-answer').textContent()), `${what}: the answer`).toBe(words(answer));
	// what stands out in the answer is what the page made stand out: no word of a text is taken as markup
	expect(await page.locator('#pg-answer b').count(), `${what}: what stands out in the answer`).toBe((answer.match(/<b>/g) || []).length);
	// counted again in whole numbers, by a Worker that holds nothing of fastwsp's: every part holds, the text's own
	// sentences among them where they are known
	await expect(page.locator('#pg-answer .pg-again.ok .pg-yes'), `${what}: the second count`).toHaveCount(r.truth ? 6 : 5);
	await expect(page.locator('#pg-answer .pg-not')).toHaveCount(0);
	expect(await list(page), `${what}: the list's types`).toEqual(listed(want, at, pick));
	const shown = await page.locator('#pg').getAttribute('data-view'), held = stops.cutAt(r, at, types);
	if (shown === 'text') {
		const [, note, drawn] = textHtml(r, at), xs = Array.from({ length: drawn }, (_, x) => x);
		await expect(page.locator('#pg-drawn')).toHaveText(note);
		expect(flat(await page.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' '))), `${what}: the text, word for word`).toBe(flat(r.pieces.slice(0, drawn).join(' ')));
		expect(await page.locator('#pg-passages .ws-p').evaluateAll((es) => es.map((e) => [+e.dataset.x, e.classList.contains('un')])), `${what}: each piece, read or not`).toEqual(xs.map((x) => [x, x >= r.at[at]]));
		expect(await page.locator('#pg-passages .ws-m').evaluateAll((es) => es.map((e) => [+e.dataset.x, e.className, e.dataset.says ?? null])), `${what}: each join of the text, an end or held`)
			.toEqual(xs.filter((x) => x + 1 < r.n && r.para[x] === r.para[x + 1]).map((x) => { const m = markOf(r, x, !!held[x]); return [x, `ws-m${m.cls}`, m.says || null]; }));
		expect(await page.locator('#pg-passages .ws-e').evaluateAll((es) => es.map((e) => [+e.dataset.x, e.className.replace(' hot', '')])), `${what}: each word before a full stop that could end a sentence`)
			.toEqual(xs.filter((x) => r.single[x]).map((x) => [x, `ws-e${held[x] ? ' on' : ''}${pick >= 0 && types[r.word[x]] === pick ? ' pk' : ''}${x === cursor ? ' at' : ''}`]));
		expect(await page.locator('#pg-passages .ws-t').evaluateAll((es, pick) => es.filter((e) => e.classList.contains('pk') !== (+e.dataset.t === pick)).length, pick), `${what}: the type in view marked wherever else it stands`).toBe(0);
	} else if (shown === 'types') {
		const html = typesHtml(r, order, at, pick);
		expect(flat(await page.locator('#pg-types').textContent()), `${what}: the types, a row each`).toBe(words(html));
		expect(await page.locator('#pg-types tr[data-t]:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => [tr.dataset.t, tr.className.replace(/\bhot\b/, '').trim(), tr.querySelector('.pg-pick').getAttribute('aria-pressed')])), `${what}: each row's type, what the step makes of it, and the one in view`)
			.toEqual([...html.matchAll(/<tr data-t="(\d+)"(?: class="([^"]*)")?><td><button type="button" class="pg-pick" data-t="\d+" aria-pressed="(true|false)">/g)].map((m) => [m[1], m[2] ?? '', m[3]]));
		expect(await page.locator('#pg-types rect').evaluateAll((es) => es.map((e) => [e.getAttribute('class'), e.getAttribute('x'), e.getAttribute('width')])), `${what}: each score's bar`)
			.toEqual([...html.matchAll(/<rect class="([^"]+)" x="([^"]+)" y="2" width="([^"]+)" height="6"\/>/g)].map((m) => m.slice(1)));
		await expect(page.locator('#pg-types-note')).toHaveText(typesNote(r, order));
	} else if (shown === 'type') {
		await expect(page.locator('#pg-type-cap'), `${what}: the type in view, said`).toHaveText(typeSays(r, at, pick).join(''));
		expect(flat(await page.locator('#pg-make').textContent()), `${what}: its score taken apart`).toBe(words(makeHtml(r, at, pick)));
		const found = pick >= 0 ? sightsHtml(r, pick, at) : '';
		expect(await page.locator('#pg-sights li:not(.ws-rest)').evaluateAll((lis) => lis.map((li) => [li.className, li.querySelector('.pg-pick').dataset.step, li.querySelector('.pg-pick').textContent, li.querySelector('.ws-where').textContent.replace(/\s+/g, ' ').trim(), li.querySelector('.ws-dot').className, li.querySelector('.ws-dot').textContent])), `${what}: the places it stands`)
			.toEqual([...found.matchAll(/<li( class="un")?><button type="button" class="pg-pick" data-step="(\d+)">([^<]*)<\/button> <span class="ws-where">(.*?)<\/span> <span class="(ws-dot[^"]*)">([^<]*)<\/span><\/li>/g)].map((m) => [m[1] ? 'un' : '', m[2], m[3], words(m[4]), m[5], m[6]]));
		// a place is quiet until the text is read as far as its piece: the pieces counted here by a pattern
		if (pick >= 0) expect(await page.locator('#pg-sights li:not(.ws-rest)').evaluateAll((lis) => lis.map((li) => [li.querySelector('.pg-pick').textContent, li.classList.contains('un')])), `${what}: each place it stands, read yet or not`).toEqual(placesOf(r, pick).map((x) => [`piece ${num(x + 1)}`, x >= r.at[at]]));
		expect(await page.locator('#pg-sights .ws-rest').allTextContents(), `${what}: the places not listed`).toEqual([...found.matchAll(/<li class="ws-rest">([^<]*)<\/li>/g)].map((m) => m[1]));
		if (pick >= 0) await expect(page.locator('#pg-tchart')).toHaveAttribute('aria-label', typeChartSays(r, pick));
		else await expect(page.locator('#pg-tchart')).toBeHidden();
	} else {
		expect(flat(await page.locator('#pg-rows').textContent()), `${what}: the list's changes, a row each`).toBe(words(changesHtml(r, story, at)));
		expect(await page.locator('#pg-rows tr.hot').evaluateAll((trs) => trs.map((tr) => tr.dataset.step)), `${what}: the row of the list as the step has it`).toEqual([String(changedBy(story, at))]);
		expect(await page.locator('#pg-rows .pg-pick[aria-pressed="true"]').allTextContents(), `${what}: the number pressed in the table`).toEqual([num(story[changedBy(story, at)].read)]);
		await expect(page.locator('#pg-curve')).toHaveAttribute('aria-label', curveSays(r, story));
		expect(await page.locator('#pg-view-curve').evaluate((e) => e.classList.contains('nokey')), `${what}: the columns of mistakes are there where the text's own sentences are known`).toBe(!r.truth);
	}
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
const calls = async (page) => (await stepTimes(page)).map((s) => +(s[2].match(/^(\d+) calls/) || [, s[2] ? '1' : '0'])[1]);
const frames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
const view = (page, v) => page.click(`.pg-seg [data-view="${v}"]`);
const readOut = (page) => page.locator('#pg-read');
const end = (page, x) => page.locator(`#pg-passages .ws-e[data-x="${x}"]`);
const row = (page, t) => page.locator(`#pg-types tr[data-t="${t}"]:not(.pg-facts)`);
// a thing pointed at: the pointer comes to it by moving, as a pointer does
async function point(page, thing) {
	await thing.scrollIntoViewIfNeeded();
	const b = await thing.boundingBox();
	await page.mouse.move(b.x + Math.min(12, b.width / 2) - 3, b.y + b.height / 2);
	await page.mouse.move(b.x + Math.min(12, b.width / 2), b.y + b.height / 2);
}
// the step stood at, moved by the slider
const slide = (page, i) => page.locator('#pg-so').fill(String(i));
// what the step stood at says of a full stop, as the page reads it out
const stopRead = (g, at, x) => stopSays(g.r, at, x, g.types, stops.cutAt(g.r, at, g.types)).join('');

// A chart as it is drawn: its line, its dots and squares, its dashed lines with their names, the numbers along its
// two axes, and the mark of the step stood at.
const chart = (page, id) => page.locator(id).evaluate((svg) => {
	const n = (e, a) => +e.getAttribute(a), all = (sel) => [...svg.querySelectorAll(sel)], ring = svg.querySelector('.tc-ring'), cross = svg.querySelector('.ch-cross');
	return {
		hidden: svg.hasAttribute('hidden'), label: svg.getAttribute('aria-label'), wide: svg.viewBox.baseVal.width,
		line: svg.querySelector('.pg-line')?.getAttribute('d').slice(1).split('L').map((p) => p.split(' ').map(Number)) ?? [],
		dots: all('circle.gg-pt').map((d) => [n(d, 'cx'), n(d, 'cy')]), squares: all('rect.gg-pt').map((d) => [n(d, 'x') + 4, n(d, 'y') + 4]),
		refs: all('.pg-kline').map((l) => n(l, 'y1')), names: all('text.ws-ref').map((t) => t.textContent),
		up: all('text.ch-tick[text-anchor="end"]').map((t) => [t.textContent, n(t, 'y') - 4]), along: all('text.ch-tick[text-anchor="middle"]').map((t) => [t.textContent, n(t, 'x')]),
		cross: cross ? n(cross, 'x1') : null, ring: ring && !ring.hasAttribute('hidden') ? [n(ring, 'cx'), n(ring, 'cy')] : null,
	};
});
// A chart's two scales, read off the numbers along its axes as a reader reads them: where a value stands, the value
// a height is, and where a step stands.
function scales(g, c) {
	const val = (s) => Number(s.replace('−', '-').replace(/,/g, ''));
	const [a, ya] = [val(c.up[0][0]), c.up[0][1]], [b, yb] = [val(c.up.at(-1)[0]), c.up.at(-1)[1]], per = (ya - yb) / (b - a);
	const steps = c.along.map(([s, x]) => [Array.from(g.r.at).indexOf(val(s)), x]), [i0, x0] = steps[0], [i1, x1] = steps.at(-1);
	return { per, y: (v) => ya - (v - a) * per, v: (y) => a + (ya - y) / per, x: (i) => x0 + ((i - i0) * (x1 - x0)) / (i1 - i0), lo: Math.min(a, b), hi: Math.max(a, b), named: steps.map((s) => s[0]) };
}
// where a step stands on a chart, on the screen: the chart is brought into sight first, as a visitor who presses it has it
const chartAt = (page, id, x, y) => page.locator(id).evaluate((svg, [x, y]) => { svg.scrollIntoView({ block: 'center', behavior: 'instant' }); const b = svg.getBoundingClientRect(), k = b.width / svg.viewBox.baseVal.width; return [b.left + x * k, b.top + y * k]; }, [x, y]);
// The curve is the run's: a point a step, as high as the sentences the whole text is with that step's list, a dot at
// each step that changed the list, a dashed line for each cut it is held against, and the step stood at marked.
async function curveIs(page, g, at, what) {
	const { r, story } = g, c = await chart(page, '#pg-curve'), s = scales(g, c);
	expect([c.line.length, c.label], `${what}: a point a step`).toEqual([r.steps + 1, curveSays(r, story)]);
	expect(c.line.filter(([x, y], i) => !near(x, s.x(i)) || !near(y, s.y(story[i].sentences))).length, `${what}: each point as high as its step's sentences, by the numbers on the axis`).toBe(0);
	if (s.per >= 2) expect(c.line.map(([, y]) => Math.round(s.v(y))), `${what}: the sentences read off the curve`).toEqual(story.map((st) => st.sentences));
	const changes = story.filter((st) => st.joined.length || st.left.length);
	expect([c.dots.length, c.dots.filter(([x, y], j) => !near(x, s.x(changes[j].i), 0.01) || !near(y, s.y(changes[j].sentences), 0.01)).length], `${what}: a dot at each step that changed the list`).toEqual([changes.length, 0]);
	const refs = [['the list delivered', stops.marksOf(r, stops.cutGiven(r)).sentences], ...(r.truth ? [['the text\'s own', r.key.length]] : [])].map(([name, v]) => ({ says: `${name}: ${num(v)}`, y: s.y(v) })).sort((p, q) => p.y - q.y);
	expect([c.names, c.refs.filter((y, j) => !near(y, refs[j].y, 0.01)).length], `${what}: the cuts it is held against, each a dashed line at its height`).toEqual([refs.map((x) => x.says), 0]);
	expect(story.every((st) => st.sentences >= s.lo && st.sentences <= s.hi), `${what}: the axis holds every step`).toBe(true);
	expect([near(c.cross, s.x(at), 0.01), c.ring && near(c.ring[0], s.x(at), 0.01) && near(c.ring[1], s.y(story[at].sentences), 0.01)], `${what}: the step stood at is marked on the curve`).toEqual([true, true]);
	await expect(readOut(page)).toHaveText(stepSays(r, story, at).join(''));
	return { c, s };
}
// the steps at which a type is first read before a full stop, read before one again, and read without one
function metAt(g, t) {
	const { r } = g, T = r.words.length, dots = [], squares = [];
	let first = 1;
	while (first < r.steps && !r.k[first * T + t]) first++;
	for (let i = first; i <= r.steps; i++) { const now = i * T + t, was = (i - 1) * T + t; if (r.c[now] > r.c[was] && r.k[was]) squares.push(i); if (r.k[now] > r.k[was]) dots.push(i); }
	return { first, dots, squares };
}
// The chart of one type is the run's: its score at every step from its first full stop, by the numbers on the axis,
// the threshold a dashed line, a dot where it is read before a full stop and a square where without, and the step
// stood at marked, with a ring once the type has been met.
async function typeIs(page, g, at, t, what) {
	const { r } = g, T = r.words.length, c = await chart(page, '#pg-tchart'), s = scales(g, c), { first, dots, squares } = metAt(g, t), score = (i) => r.lo[i * T + t];
	expect([c.hidden, c.label, c.line.length], `${what}: the chart of ${r.words[t]}, a point a step from its first full stop`).toEqual([false, typeChartSays(r, t), r.steps > first ? r.steps - first + 1 : 0]);
	expect(c.line.filter(([x, y], j) => !near(x, s.x(first + j)) || !near(y, s.y(score(first + j)))).length, `${what}: each point as high as the type's score at its step, by the numbers on the axis`).toBe(0);
	expect([c.dots.length, c.dots.filter(([x, y], j) => !near(x, s.x(dots[j]), 0.01) || !near(y, s.y(score(dots[j])), 0.01)).length], `${what}: a dot at each step the type is read before a full stop`).toEqual([dots.length, 0]);
	expect([c.squares.length, c.squares.filter(([x, y], j) => !near(x, s.x(squares[j]), 0.01) || !near(y, s.y(score(squares[j])), 0.01)).length], `${what}: a square at each step the type is read without one`).toEqual([squares.length, 0]);
	expect([c.names, near(c.refs[0], s.y(thresholdOf(r)), 0.01)], `${what}: the threshold, a dashed line at its height`).toEqual([[`the threshold, ${r.threshold}`], true]);
	const all = Array.from({ length: r.steps - first + 1 }, (_, j) => score(first + j));
	expect([s.lo <= Math.min(0, ...all) + 1e-9, s.hi >= Math.max(thresholdOf(r), ...all) - 1e-9], `${what}: the axis holds nought, the threshold and every score`).toEqual([true, true]);
	expect([near(c.cross, s.x(at), 0.01), c.ring ? near(c.ring[0], s.x(at), 0.01) && near(c.ring[1], s.y(score(at)), 0.01) : null], `${what}: the step stood at is marked, with a ring once the type has been met`).toEqual([true, at >= first ? true : null]);
	return { c, s };
}

// a text of this test's own: a day at a village clinic, with its doctors, its hours and a list that ends in etc.
const CLINIC = [
	'Dr. Amara opens the clinic at 8 a.m. and the first patient is waiting. Mrs. Bello has brought her son, who fell from a wall. Dr. Amara looks at the arm and finds no break. The boy goes home with a sling at 9 a.m. and a note for school.',
	'By 11 a.m. the bench is full. Dr. Amara sees a farmer with a cut hand, then Mrs. Bello again, who forgot the note. The nurse counts the stores: bandages, splints, iodine, etc. She writes the list for Dr. Osei, who brings supplies from the town.',
	'Dr. Osei comes at 2 p.m. with two boxes. He stays to see the last patients with Dr. Amara. At 5 p.m. the bench is empty and the nurse locks the stores. Dr. Amara walks home by the river road.',
].join('\n\n');

test('Where it stops opens on its first run from the site alone: the text read through once from nothing read, the run made here, counted again, its Workers closed, and the page whole before any script', async ({ page, browser }) => {
	const { errors, hosts, host } = await open(page, '', { calm: false });
	const want = played(TEXT), { r, story, order } = want, last = r.steps;
	// the first run reads itself through, a step at a time from nothing read: the page says each as it comes to it,
	// and its button says Stop the while
	await readThrough(page, want);
	const heard = await said(page);
	expect(heard.map((x) => x.slice(0, 2)), 'what the page said it had read, step by step').toEqual([[whatSays(r, last), 'Read it again'], ...walked(want)]);
	const gaps = heard.slice(2).map((x, j) => x[2] - heard[j + 1][2]), took = heard.at(-1)[2] - heard[1][2];
	expect([Math.min(...gaps) >= 90, took > 5000 && took < 20000], `a step stays a while on the screen: the shortest ${Math.min(...gaps)} ms, and the whole text ${took} ms`).toEqual([true, true]);
	await same(page, want, 'the first run');
	expect([r.n, last, r.words.length, r.given.length, r.tokens[last], r.periods[last], r.key.length, r.beyond, learnt(want)], 'the first run, as the page\'s account of it has it')
		.toEqual([57, 57, 40, 22, 403, 71, 36, 0, ['a.m', 'capt', 'dr', 'etc', 'is', 'mr', 'p.m', 'st']]);
	await expect(readOut(page)).toHaveText(HINT);
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'text');
	await expect(page).toHaveTitle(/^Where it stops/);
	await expect(page.locator('#pg-text option')).toHaveText([NAME]);
	// what the page says of this run, word for word
	await expect(page.locator('#pg-sum')).toHaveText('8 abbreviations · 37 sentences · 4 false ends, 3 lost');
	expect(await page.locator('#pg-answer p').evaluateAll((ps) => ps.map((p) => p.textContent)), 'the answer, word for word').toEqual([
		'Read to the end, the text\'s own counts make 8 abbreviations: a.m, capt, dr, etc, is, mr, p.m and st. Cut with them the text is 37 sentences. With no list it is 57, and with the list this site\'s rules come with, 44.',
		'The text is 36 sentences of its own. The cut with the list learnt ends 4 where none ends (after no.) and holds 3 that do end (after etc. and is.). With the list delivered: 10 and 2. With no list: 21 and none.',
		'The text is 403 tokens. 71 of them end in one full stop, and they are of 40 types. A type is an abbreviation where its score is 3/10 or more. Read in 57 steps, a piece a step, the list changed 12 times: ebb and no joined it and left again.',
		'Counted again in whole numbers, with nothing of fastwsp\'s: ✓ the tokens at every step, ✓ each type\'s two counts at every step, ✓ every score, between fastwsp\'s two doubles, ✓ what each step makes of each type, ✓ how each piece ends, ✓ where the text\'s own sentences end.',
	]);
	// the words the list holds, in the text's order, and the cut's mistakes: what a mistake is called is no word of
	// the text, and the stylesheet draws it from the mark
	const HELD = ['Capt.', 'St.', 'Mr.', 'Capt.', 'Capt.', 'Dr.', 'Dr.', 'Mr.', 'etc.', 'Capt.', 'St.', 'Mr.', 'Capt.', 'etc.', 'Dr.', 'Dr.', 'Capt.', 'St.', 'is.', 'Mr.'];
	const MISTAKES = [[10, 'false end'], [13, 'false end'], [21, 'false end'], [22, 'end lost'], [37, 'end lost'], [41, 'false end'], [52, 'end lost']];
	expect(await page.locator('#pg-passages .ws-e.on').allTextContents(), 'the words before a full stop the list holds').toEqual(HELD);
	expect(await page.locator('#pg-passages .ws-m[data-says]').evaluateAll((es) => es.map((e) => [+e.dataset.x, e.dataset.says, getComputedStyle(e, '::before').content])), 'the cut\'s mistakes, each drawn from its mark').toEqual(MISTAKES.map(([x, says]) => [x, says, `"${says}"`]));
	expect(r.n - HELD.length, 'the lines of the text: a piece each, less the joins held').toBe(37);
	// a line is a sentence: after an end the next piece begins a new line at the paragraph's left edge, and where the
	// list holds the full stop the line runs on
	const joins = await page.locator('#pg-passages').evaluate((box) => [...box.querySelectorAll('.ws-m')].map((m) => {
		const x = +m.dataset.x, a = [...box.querySelector(`.ws-p[data-x="${x}"]`).getClientRects()].at(-1), b = box.querySelector(`.ws-p[data-x="${x + 1}"]`).getClientRects()[0];
		return [x, m.classList.contains('end'), b.top > a.top + 2, Math.round(b.left - m.closest('p').querySelector('.ws-p').getClientRects()[0].left)];
	}));
	expect(joins.filter(([, ends, below, left]) => ends && !(below && left === 0)).map((j) => j[0]), 'every end begins a new line at the left edge').toEqual([]);
	expect([joins.filter((j) => j[1]).length, joins.find((j) => j[0] === 0).slice(1, 3)], 'the ends inside the paragraphs, and Capt. Reed on one line').toEqual([53 - HELD.length, [false, false]]);
	// every Worker the run started is closed: the one that held fastwsp, the one that counted again, the store's
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	// what it cost, said at the foot: every call into fastwsp counted, the module's memory, where the text was
	expect(CALLS(want)).toEqual([5, 1, 57]);
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`^Done in [\\d.,]+ ms: [\\d.,]+ ms inside fastwsp over ${CALLS(want).reduce((a, b) => a + b)} calls\\.$`));
	const meta = await page.locator('#pg-meta').textContent();
	expect(meta).toMatch(new RegExp(`^fastwsp ${VERSION.replace(/\./g, '\\.')}, ready in [\\d.,]+ ms · its module's memory [\\d.]+ (KiB|MiB) · the text [\\d.]+ KiB, built in · the Worker closed$`));
	const [, held, unit] = meta.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit === 'KiB' ? +held / 1024 : +held, 'the module\'s memory for the text built in, in MiB').toBeLessThan(3);
	// each step of the play ran and says how long it took, in the order the play takes them
	const steps = await stepTimes(page);
	expect(steps.map((s) => s[0])).toEqual(STEPS);
	for (const [code, ran, took] of steps) expect([code, ran, /^(\d+ calls, )?[\d.,]+ ms$/.test(took)], `${code} ran and is timed: ${took}`).toEqual([code, true, true]);
	expect(await calls(page), 'the calls each step took').toEqual(CALLS(want));
	await expect.poll(() => address(page)).toEqual({});
	expect([...hosts], 'everything came from the site itself').toEqual([host]);

	// the plays lead to each other
	await expect(page.locator('.pg-play > *')).toHaveText(MENU);
	await expect(page.locator('.pg-play strong')).toHaveText('Where it stops');
	await page.click('.pg-play a[href="/play/squeeze/"]');
	await expect(page).toHaveURL(/\/play\/squeeze\/$/);
	await expect(page.locator('.pg-play strong')).toHaveText('Squeeze the words');
	await page.click('.pg-play a[href="/play/stops/"]');
	await expect(page).toHaveURL(/\/play\/stops\/$/);
	await settled(page);
	await readThrough(page, want);
	await same(page, want, 'come back to from the eighth play');
	for (const from of ['/play/', '/play/turns/', '/play/rules/']) {
		await page.goto(from);
		await page.click('.pg-play a[href="/play/stops/"]');
		await expect(page.locator('.pg-play strong')).toHaveText('Where it stops');
		await settled(page);
	}
	expect(errors).toEqual([]);

	// with no script at all, the page already holds this run read to its end and its answer, counted when the site was built
	const bare = await browser.newContext({ javaScriptEnabled: false }), still = await bare.newPage();
	await still.goto('/play/stops/');
	expect(flat(await still.locator('#pg-answer').textContent()), 'without scripts: the answer').toBe(`${words(answerHtml(r, story, { ok: true, ...want.c }))} ${BUILT}`);
	expect(flat(await still.locator('#pg-passages .tx').evaluateAll((ps) => ps.map((p) => p.textContent).join(' '))), 'without scripts: the text, word for word').toBe(flat(r.pieces.join(' ')));
	expect([await still.locator('#pg-passages .ws-e.on').allTextContents(), await still.locator('#pg-passages .ws-m[data-says]').evaluateAll((es) => es.map((e) => [+e.dataset.x, e.dataset.says])), await still.locator('#pg-passages .ws-p.un').count()], 'without scripts: the words the list holds, the cut\'s mistakes, and nothing unread').toEqual([HELD, MISTAKES, 0]);
	expect([await still.locator('#pg-view-text').isVisible(), await still.locator('#pg-sum').textContent(), await still.locator('#pg-what').textContent(), await still.locator('#pg-so-out').textContent()], 'without scripts: the text shown, and the step in a line').toEqual([true, sumSays(r, story[last]), whatSays(r, last), '57']);
	expect([flat(await still.locator('#pg-types').textContent()), await still.locator('#pg-types-note').textContent(), await still.locator('#pg-type-cap').textContent(), flat(await still.locator('#pg-make').textContent()), await still.locator('#pg-sights li').count(), await still.locator('#pg-tchart').getAttribute('aria-label')], 'without scripts: the types, and the first of them taken apart')
		.toEqual([words(typesHtml(r, order, last, order[0])), typesNote(r, order), typeSays(r, last, order[0]).join(''), words(makeHtml(r, last, order[0])), 7, typeChartSays(r, order[0])]);
	expect([flat(await still.locator('#pg-rows').textContent()), await still.locator('#pg-curve').getAttribute('aria-label')], 'without scripts: the list\'s changes').toEqual([words(changesHtml(r, story, last)), curveSays(r, story)]);
	// the dial and the slider are there before any script
	await expect(still.locator('#pg-thr')).toHaveValue('3/10');
	await expect(still.locator('#pg-so')).toHaveValue('57');
	await expect(still.locator('#pg-replay')).toHaveText('Read it again');
	await expect(still.locator('#pg-text option')).toHaveText([NAME]);
	await expect(still.locator('#pg-status')).toHaveText('Not run yet.');
	await bare.close();
});

test('the text: a full stop pointed at or pressed is read out with why it ends a sentence or does not, the keys read less or more and move from full stop to full stop, the slider and the button read the text again, and a move runs nothing', async ({ page }) => {
	// a visitor who asks for less motion is shown the text read to its end, and nothing moves by itself
	const { errors } = await open(page);
	const want = played(TEXT), { r, order } = want, last = r.steps, capt = type(want, 'capt'), no = type(want, 'no'), dr = type(want, 'dr');
	expect(await said(page), 'with less motion asked for, the text is not read through').toEqual([[whatSays(r, last), 'Read it again', expect.any(Number)]]);
	await same(page, want, 'the first run, less motion asked for');
	const ran = await page.locator('#pg-status').textContent();
	// a word in bold pointed at is read out and outlined: an end that is right, a full stop held, a false end, an end lost
	await point(page, end(page, 2));
	await expect(readOut(page)).toHaveText(stopRead(want, last, 2));
	await expect(readOut(page)).toHaveText('“wind.” ends a sentence: wind is not on the list. It has stood once before a full stop and twice without, a score of −0.0162 against 3/10. So does the text\'s own.');
	expect([await page.locator('#pg-read b').textContent(), await page.locator('#pg-passages .ws-e.hot').evaluateAll((es) => es.map((e) => e.dataset.x)), await page.locator('#pg-passages .ws-e.at').count()], 'the word pointed at is named and outlined, and none is stood at').toEqual(['“wind.”', ['2'], 0]);
	for (const [x, says] of [
		[0, '“Capt.” is on the list, since piece 36: its full stop ends no sentence, and the line runs on. So does the text\'s own sentence.'],
		[10, '“No.” ends a sentence: no is not on the list. It has stood 4 times before a full stop and twice without, a score of −0.13 against 3/10. The text\'s own sentence runs on: a false end.'],
		[22, '“etc.” is on the list, since piece 38: its full stop ends no sentence, and the line runs on. The text\'s own sentence ends here: an end lost.'],
	]) {
		await point(page, end(page, x));
		await expect(readOut(page), `the full stop of piece ${x + 1}`).toHaveText(says);
		expect(stopRead(want, last, x)).toBe(says);
	}
	await same(page, want, 'full stops pointed at');
	await rested(page);
	expect(await address(page), 'a full stop pointed at is not in the address').toEqual({});
	// the keys, with no full stop stood at: down comes to the first, and moves from one to the next; the type in view stays
	await page.locator('#pg-view-text').focus();
	for (const [key, x] of [['ArrowDown', 0], ['ArrowDown', 1], ['ArrowDown', 2], ['ArrowUp', 1], ['ArrowUp', 0], ['ArrowUp', 0]]) {
		await page.keyboard.press(key);
		await expect(page.locator('#pg-passages .ws-e.at'), `${key} comes to the full stop of piece ${x + 1}`).toHaveAttribute('data-x', String(x));
		await expect(readOut(page)).toHaveText(stopRead(want, last, x));
	}
	await same(page, want, 'the keys, full stop by full stop', { cursor: 0 });
	// a word in bold pressed is stood at, and its type is put in view: marked wherever it stands, and in the list
	await end(page, 13).click();
	await same(page, want, 'a full stop pressed', { cursor: 13, pick: no });
	await expect(readOut(page)).toHaveText(stopRead(want, last, 13));
	expect(await page.locator('#pg-passages .pk').evaluateAll((es) => es.map((e) => [e.className.split(' ')[0], e.textContent])), 'no marked wherever it stands, with a full stop and without').toEqual([['ws-t', 'no'], ['ws-e', 'No.'], ['ws-e', 'No.'], ['ws-e', 'No.'], ['ws-e', 'No.'], ['ws-t', 'no']]);
	await expect.poll(() => address(page)).toEqual({ type: 'no' });
	// a paragraph's last piece ends in no full stop that could be held: down from the one before it comes to the next paragraph's first
	await page.locator('#pg-view-text').focus();
	await page.keyboard.press('ArrowDown');
	await expect(page.locator('#pg-passages .ws-e.at')).toHaveAttribute('data-x', '15');
	expect([r.single[14], r.para[14], r.para[15]], 'piece 15 ends the first paragraph').toEqual([0, 0, 1]);
	await expect(readOut(page)).toHaveText('“Dr.” is on the list, since piece 16: its full stop ends no sentence, and the line runs on. So does the text\'s own sentence.');
	// Enter shows the word stood at taken apart
	await page.keyboard.press('Enter');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'type');
	await same(page, want, 'Enter on a full stop stood at', { cursor: 15, pick: dr });
	await expect(readOut(page)).toHaveText('Above, the score of dr as far as the text is read, and the places it stands. Press a place, or the chart, to read the text as far as there.');
	await expect.poll(() => address(page)).toEqual({ view: 'type', type: 'dr' });
	await view(page, 'text');
	// pressed again, a word stood at is shown taken apart too
	await end(page, 0).click();
	await same(page, want, 'another full stop pressed', { cursor: 0, pick: capt });
	expect(await page.locator('#pg-passages .ws-e.pk').evaluateAll((es) => es.map((e) => +e.dataset.x)), 'every Capt. marked').toEqual([0, 8, 12, 26, 35, 47]);
	await end(page, 0).click();
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'type');
	await same(page, want, 'a full stop pressed again', { cursor: 0, pick: capt });
	await view(page, 'text');
	await expect.poll(() => address(page)).toEqual({ type: 'capt' });
	// the last full stop of the text: down stays on it
	await end(page, 55).click();
	await page.locator('#pg-view-text').focus();
	await page.keyboard.press('ArrowDown');
	await expect(page.locator('#pg-passages .ws-e.at')).toHaveAttribute('data-x', '55');
	await expect(readOut(page)).toHaveText('“high.” ends a sentence: high is not on the list. It has stood once before a full stop and once without, a score of −0.0246 against 3/10. So does the text\'s own.');
	const high = type(want, 'high');

	// left and right read less of the text or more: the list is the step's, the text is cut with it, and nothing runs
	for (const [key, at] of [['ArrowLeft', 56], ['ArrowLeft', 55], ['Home', 0], ['ArrowLeft', 0], ['ArrowRight', 1], ['End', 57], ['ArrowRight', 57]]) {
		await page.keyboard.press(key);
		await expect(page.locator('#pg-what'), `${key} reads as far as step ${at}`).toHaveText(whatSays(r, at));
		await expect(readOut(page)).toHaveText(stopRead(want, at, 55));
	}
	await page.keyboard.press('Home');
	await same(page, want, 'nothing read', { at: 0, cursor: 55, pick: high });
	await expect(page.locator('#pg-sum')).toHaveText('0 abbreviations · 57 sentences · 21 false ends, 0 lost');
	expect([await page.locator('#pg-passages .ws-p:not(.un)').count(), await page.locator('#pg-passages .ws-e.on').count(), await page.locator('#pg-passages .ws-m[data-says="false end"]').count()], 'nothing read: every piece quiet, no full stop held, a false end at every join that is no sentence\'s end').toEqual([0, 0, 21]);
	await point(page, end(page, 0));
	await expect(readOut(page)).toHaveText('“Capt.” ends a sentence: as far as the text is read, capt has not stood before a full stop. The text\'s own sentence runs on: a false end.');
	await expect.poll(() => address(page)).toEqual({ at: '0', type: 'high' });
	// the slider reads as far as it is moved: at piece 42 the counts make No. an abbreviation, and no false end is left
	await slide(page, 42);
	await same(page, want, 'the slider at 42', { at: 42, cursor: 55, pick: high });
	await expect(page.locator('#pg-sum')).toHaveText('9 abbreviations · 32 sentences · 0 false ends, 4 lost');
	expect(await page.locator('#pg-passages .ws-m[data-says]').evaluateAll((es) => es.map((e) => [+e.dataset.x, e.dataset.says])), 'the cut\'s mistakes at piece 42').toEqual([[4, 'end lost'], [7, 'end lost'], [22, 'end lost'], [37, 'end lost']]);
	expect([await page.locator('#pg-passages .ws-p.un').first().getAttribute('data-x'), await page.locator('#pg-passages .ws-p.un').count()], 'what is not read yet is quiet').toEqual(['42', 15]);
	await point(page, end(page, 10));
	await expect(readOut(page)).toHaveText('“No.” is on the list, since piece 42: its full stop ends no sentence, and the line runs on. So does the text\'s own sentence.');
	await expect.poll(() => address(page)).toEqual({ at: '42', type: 'high' });
	// and by the slider's own keys
	await page.locator('#pg-so').focus();
	await page.keyboard.press('ArrowRight');
	await same(page, want, 'the slider\'s own keys', { at: 43, cursor: 55, pick: high });
	await page.keyboard.press('End');
	await same(page, want, 'the slider at its end', { at: 57, cursor: 55, pick: high });
	await expect.poll(() => address(page)).toEqual({ type: 'high' });
	expect(await page.locator('#pg-status').textContent(), 'no run for a step, a full stop or a type').toBe(ran);

	// the button reads the text again from nothing read, whatever motion is asked for: it was asked
	await forgetSaid(page);
	await page.click('#pg-replay');
	await expect(page.locator('#pg-replay')).toHaveAttribute('aria-pressed', 'true');
	await readThrough(page, want);
	expect(walkOf(await said(page)), 'the text read again, step by step').toEqual(walked(want));
	await expect(page.locator('#pg-replay')).toHaveAttribute('aria-pressed', 'false');
	await same(page, want, 'the text read again', { cursor: 55, pick: high });
	// pressed while it reads, the button stops it where it is
	await page.click('#pg-replay');
	await expect.poll(async () => +(await page.locator('#pg-so').inputValue())).toBeGreaterThanOrEqual(3);
	await page.click('#pg-replay');
	await expect(page.locator('#pg-replay')).toHaveText('Read it again');
	const stopped = +(await page.locator('#pg-so').inputValue());
	await page.waitForTimeout(400);
	expect([await page.locator('#pg-so').inputValue(), stopped >= 3 && stopped < last], `the reading stopped at step ${stopped}, and stays there`).toEqual([String(stopped), true]);
	await same(page, want, 'the reading stopped', { at: stopped, cursor: 55, pick: high });
	await expect.poll(() => address(page)).toEqual({ at: String(stopped), type: 'high' });
	// and a step asked for by hand stops it too
	await page.click('#pg-replay');
	await expect.poll(async () => +(await page.locator('#pg-so').inputValue())).toBeGreaterThanOrEqual(2);
	await page.locator('#pg-view-text').focus();
	await page.keyboard.press('End');
	await page.waitForTimeout(400);
	await same(page, want, 'the reading stopped by a key', { cursor: 55, pick: high });
	await expect(page.locator('#pg-replay')).toHaveText('Read it again');
	expect(await page.locator('#pg-status').textContent(), 'no run for a reading').toBe(ran);
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);

	// a link to a step is stood at, not read through, whatever motion is asked for
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/play/stops/?at=20');
	await settled(page);
	await page.waitForTimeout(500);
	await same(page, want, 'a link to a step', { at: 20 });
	expect((await said(page)).map((x) => x.slice(0, 2)), 'a link to a step is not read through').toEqual([[whatSays(r, last), 'Read it again'], [whatSays(r, 20), 'Read it again']]);
	await expect(page.locator('#pg-sum')).toHaveText('5 abbreviations · 44 sentences · 10 false ends, 2 lost');
	expect(await address(page)).toEqual({ at: '20' });
	// and so is a link to a type, at the text's end
	await page.goto('/play/stops/?view=type&type=no');
	await settled(page);
	await page.waitForTimeout(300);
	await same(page, want, 'a link to a type', { pick: no });
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'type');
	expect([(await said(page)).length, await address(page)], 'a link to a type is not read through').toEqual([1, { view: 'type', type: 'no' }]);
	// a type asked for in capitals is found
	await page.goto('/play/stops/?type=Capt');
	await settled(page);
	await same(page, want, 'a link to a type in capitals', { pick: capt });
	expect(await address(page)).toEqual({ type: 'capt' });
	// an address asking for what is not there: a step past the text's end, a threshold and a view the play has none
	// of, a type the text has not: the end, the paper's threshold, the text, and the type that ends highest
	await page.goto('/play/stops/?at=999&thr=7&view=none&type=zebra');
	await settled(page);
	await same(page, want, 'an address asking for what is not there');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'text');
	await expect.poll(() => address(page)).toEqual({});
	expect(r.words[order[0]], 'the type that ends with the highest score').toBe('p.m');
	// a link to another threshold alone is a first run: read through, with that threshold's list
	await page.goto('/play/stops/?thr=1');
	await settled(page);
	const strict = played(TEXT, { threshold: '1' });
	await readThrough(page, strict);
	await same(page, strict, 'a link to a threshold');
	expect((await said(page)).map((x) => x.slice(0, 2)), 'a link to a threshold is read through').toEqual([[whatSays(r, last), 'Read it again'], ...walked(strict)]);
	expect([learnt(strict), await address(page)]).toEqual([['a.m', 'dr', 'mr', 'p.m', 'st'], { thr: '1' }]);
	expect(errors).toEqual([]);
});

test('the types, one type and the curve: a row pointed at or pressed, the keys from type to type, a score taken apart and drawn step by step, the places a type stands, the list\'s changes, and a threshold moved is another run at the same step', async ({ page }) => {
	const { errors } = await open(page, '?view=types');
	const want = played(TEXT), { r, story, order } = want, last = r.steps, capt = type(want, 'capt'), no = type(want, 'no'), etc = type(want, 'etc'), pm = type(want, 'p.m');
	await same(page, want, 'the types');
	await expect(readOut(page)).toHaveText('p.m has stood 7 times before a full stop and never without, among 403 tokens of which 71 end in one. Its score is 6.54, 3/10 or more: an abbreviation, since piece 25.');
	await expect.poll(() => address(page)).toEqual({ view: 'types' });
	const ran = await page.locator('#pg-status').textContent();
	// a row a type, in the order of the scores they end with: its two counts, its score, and what the counts make it
	const cells = () => page.locator('#pg-types tr[data-t]:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((td) => td.textContent)));
	expect((await cells()).slice(0, 4), 'the first rows').toEqual([['p.m', '7', '0', '6.54', '', 'abbreviation'], ['a.m', '4', '0', '3.74', '', 'abbreviation'], ['dr', '4', '0', '1.87', '', 'abbreviation'], ['mr', '4', '0', '1.87', '', 'abbreviation']]);
	expect([(await cells()).length, await page.locator('#pg-types tr.ab').count(), await page.locator('#pg-types-note').textContent()], 'a row for each of the text\'s types, eight of them abbreviations').toEqual([40, 8, '40 types stand before a single full stop somewhere in the text. They are in the order of the scores they end with, so a row stays where it is as the text is read.']);
	expect((await page.locator('#pg-types tr.pg-facts').allTextContents()).slice(0, 2), 'what the counts make it and the count without a full stop under each, for a narrow table').toEqual(['abbreviation · never without a full stop', 'abbreviation · never without a full stop']);
	expect(await page.locator('#pg-types tr.pg-facts.up').count(), 'the row under an abbreviation says so in the ink of its row').toBe(8);
	// each bar runs from nought to the score, and reaches the threshold's line exactly where the counts make an abbreviation
	const bars = await page.locator('#pg-types tr[data-t]:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => { const f = tr.querySelector('.ws-fill'), n = (e, a) => +e.getAttribute(a); return f ? [tr.classList.contains('ab'), n(f, 'x') + n(f, 'width') >= n(tr.querySelector('.ws-thr'), 'x1') - 0.005, f.classList.contains('up'), n(f, 'x') <= n(tr.querySelector('.ws-zero'), 'x1') + 0.005, n(tr.querySelector('.ws-thr'), 'x1') - n(tr.querySelector('.ws-zero'), 'x1')] : null; }));
	expect([bars.length, bars.filter((b) => !b || b[0] !== b[1] || b[0] !== b[2] || !b[3] || b[4] !== 20).length], 'a bar a type, from nought, past the threshold\'s line where the type is an abbreviation and nowhere else').toEqual([40, 0]);
	// a row pointed at is read out and marked, and the row of the type in view keeps its own mark
	await point(page, row(page, capt));
	await expect(readOut(page)).toHaveText(typeSays(r, last, capt).join(''));
	await expect(readOut(page)).toHaveText('capt has stood 6 times before a full stop and never without, among 403 tokens of which 71 end in one. Its score is 0.38, 3/10 or more: an abbreviation, since piece 36.');
	expect([await page.locator('#pg-types tr.hot:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => +tr.dataset.t)), await page.locator('#pg-types tr.pk').evaluateAll((trs) => trs.map((tr) => +tr.dataset.t))], 'the row pointed at, and the row of the type in view').toEqual([[capt], [pm]]);
	// and it is seen: the type in view has a ground and a line at its left, which the row pointed at does not take from it
	expect(await page.evaluate(([inView, pointedAt]) => {
		const look = (t) => { const s = getComputedStyle(document.querySelector(`#pg-types tr[data-t="${t}"]:not(.pg-facts) td`)); return [s.backgroundColor !== 'rgba(0, 0, 0, 0)', s.boxShadow !== 'none']; };
		return [look(inView), look(pointedAt)[1]];
	}, [pm, capt]), 'the type in view keeps its ground and the line at its left while another row is pointed at, and that row has no such line').toEqual([[true, true], false]);
	await same(page, want, 'a row pointed at');
	// a type's name pressed puts it in view; pressed again, it is shown taken apart
	await row(page, capt).locator('.pg-pick').click();
	await same(page, want, 'a type pressed in the table', { pick: capt });
	await expect.poll(() => address(page)).toEqual({ view: 'types', type: 'capt' });
	// the keys: up and down from type to type, in the table's order, stopping at its ends
	await page.locator('#pg-view-types').focus();
	for (const [key, t] of [['ArrowDown', etc], ['ArrowDown', order[8]], ['ArrowUp', etc], ['ArrowUp', capt]]) {
		await page.keyboard.press(key);
		await expect(page.locator('#pg-types tr.pk'), `${key} comes to ${r.words[t]}`).toHaveAttribute('data-t', String(t));
		await expect(readOut(page)).toHaveText(typeSays(r, last, t).join(''));
	}
	expect([order.indexOf(capt), order.indexOf(etc), r.words[order[8]]]).toEqual([6, 7, 'bar']);
	// left and right read less of the text or more: no row moves, and a type not met yet is a quiet row that says when it is
	const rows = () => page.locator('#pg-types tr[data-t]:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => +tr.dataset.t));
	await page.keyboard.press('Home');
	await same(page, want, 'the types, nothing read', { at: 0, pick: capt });
	expect([await rows(), (await cells()).slice(0, 2), (await page.locator('#pg-types tr.pg-facts').allTextContents()).slice(0, 2), await page.locator('#pg-types tr.un').count()], 'nothing read: the rows in their one order, each not met yet').toEqual([order, [['p.m', '–', '–', '–', '', 'not met yet'], ['a.m', '–', '–', '–', '', 'not met yet']], ['not met yet · first read at piece 25', 'not met yet · first read at piece 1'], 40]);
	await expect(readOut(page)).toHaveText('capt has not stood before a full stop yet: it first does at piece 1.');
	await slide(page, 13);
	await same(page, want, 'the types at piece 13', { at: 13, pick: capt });
	await expect(readOut(page)).toHaveText('capt has stood 3 times before a full stop and never without, among 90 tokens of which 18 end in one. Its score is 0.18, under 3/10: an ordinary word.');
	expect(await rows(), 'the rows stay where they are as the text is read').toEqual(order);
	// the list of types: one pressed is put in view, and its row brought into sight; pressed again, it is taken apart
	await page.click(`#pg-list .pg-word[data-t="${no}"]`);
	await same(page, want, 'a type pressed in the list', { at: 13, pick: no });
	expect(await row(page, no).evaluate((tr) => { const b = tr.getBoundingClientRect(), v = tr.closest('.pg-view').getBoundingClientRect(); return b.top >= v.top - 1 && b.bottom <= v.bottom + 1; }), 'the row of the type in view is in sight').toBe(true);
	await expect.poll(() => address(page)).toEqual({ view: 'types', at: '13', type: 'no' });
	await page.click(`#pg-list .pg-word[data-t="${no}"]`);
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'type');
	await same(page, want, 'a type pressed again in the list', { at: 13, pick: no });
	await expect.poll(() => address(page)).toEqual({ view: 'type', at: '13', type: 'no' });

	// one type: its score taken apart, its score step by step, and the places it stands
	await typeIs(page, want, 13, no, 'no at piece 13');
	expect(metAt(want, no), 'no: first before a full stop at piece 11, four times in all, and twice without one after').toEqual({ first: 11, dots: [11, 14, 22, 42], squares: [50] });
	await page.locator('#pg-view-type').focus();
	await page.keyboard.press('End');
	await same(page, want, 'no, the text read', { pick: no });
	await typeIs(page, want, last, no, 'no, the text read');
	await expect(page.locator('#pg-type-cap')).toHaveText('no has stood 4 times before a full stop and twice without, among 403 tokens of which 71 end in one. Its score is −0.13, under 3/10: an ordinary word.');
	await expect(page.locator('#pg-tchart')).toHaveAttribute('aria-label', 'The score of no as the text is read, against the threshold 3/10: on the list from piece 42, off it from piece 50; it ends at −0.13.');
	const made = () => page.locator('#pg-make tr:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((td) => td.textContent)));
	expect(await made(), 'the score of no taken apart').toEqual([
		['The ratio of two chances', '−3.84', 'it has stood 4 times before a full stop and twice without, where 71 of 403 tokens end in one'], ['× for being short', '0.14', 'e to the minus 2: it is 2 characters long, full stops aside'],
		['× for full stops inside', '1', 'none inside it: one'], ['× for standing without one', '0.25', 'divided by its length, 2, twice'], ['Its score', '−0.13', 'under 3/10: an ordinary word']]);
	expect(await page.locator('#pg-make tr.pg-facts').allTextContents(), 'each reason again in a row of its own, for a narrow table').toEqual((await made()).map((m) => m[2]));
	// the four numbers multiplied are the score, as far as they are written
	expect(Math.abs(-3.84 * 0.14 * 1 * 0.25 - -0.13) < 0.01).toBe(true);
	expect(await page.locator('#pg-sights li').evaluateAll((lis) => lis.map((li) => [li.querySelector('.pg-pick').textContent, li.querySelector('.ws-where').textContent, li.querySelector('.ws-where b').textContent, li.querySelector('.ws-dot').textContent])), 'the places no stands, each with whether a full stop follows it').toEqual([
		['piece 3', 'and there was no wind. By 6', 'no', 'none'], ['piece 11', 'deep for berth No. 2 before the', 'No.', 'full stop'], ['piece 14', 'took her to No. 4 and she', 'No.', 'full stop'],
		['piece 22', 'sent word that No. 2 was clear,', 'No.', 'full stop'], ['piece 42', 'she was at No. 2, where the', 'No.', 'full stop'], ['piece 50', 'one man hurt, no damage. He put', 'no', 'none']]);
	// a place pressed reads the text as far as it: the places after it are quiet, and at piece 42 no is an abbreviation
	await page.click('#pg-sights .pg-pick >> nth=4');
	await same(page, want, 'a place pressed', { at: 42, pick: no });
	await typeIs(page, want, 42, no, 'no at piece 42');
	await expect(page.locator('#pg-type-cap')).toHaveText('no has stood 4 times before a full stop and once without, among 298 tokens of which 53 end in one. Its score is 0.33, 3/10 or more: an abbreviation, since piece 42.');
	expect([await page.locator('#pg-sights li.un').count(), await page.locator('#pg-make tr.ws-total').getAttribute('class')], 'one place not read yet, and the score an abbreviation\'s').toEqual([1, 'ws-total ab']);
	await expect.poll(() => address(page)).toEqual({ view: 'type', at: '42', type: 'no' });
	// the keys read less or more, every arrow of them; before the type is met there is nothing to score and no ring
	await page.locator('#pg-view-type').focus();
	for (const [key, at] of [['ArrowUp', 43], ['ArrowRight', 44], ['ArrowDown', 43], ['ArrowLeft', 42], ['Home', 0], ['ArrowDown', 0], ['End', 57], ['ArrowUp', 57]]) {
		await page.keyboard.press(key);
		await expect(page.locator('#pg-what'), `${key} reads as far as step ${at}`).toHaveText(whatSays(r, at));
	}
	await slide(page, 5);
	await same(page, want, 'no, before it is met', { at: 5, pick: no });
	await typeIs(page, want, 5, no, 'no, before it is met');
	await expect(page.locator('#pg-type-cap')).toHaveText('no has not stood before a full stop yet: it first does at piece 11.');
	expect(await made(), 'nothing to score yet').toEqual([['As far as the text is read, no has not stood before a full stop: there is nothing to score yet.']]);
	// the chart pressed reads the text as far as the step under the press, and a pointer held down and drawn along takes the step with it
	let { s } = await typeIs(page, want, 5, no, 'the chart of no');
	const mid = (s.y(s.lo) + s.y(s.hi)) / 2;
	let [x, y] = await chartAt(page, '#pg-tchart', s.x(50), mid);
	await page.mouse.click(x, y);
	await same(page, want, 'the chart of one type pressed', { at: 50, pick: no });
	await typeIs(page, want, 50, no, 'the chart of one type pressed');
	[x, y] = await chartAt(page, '#pg-tchart', s.x(20), mid);
	await page.mouse.move(x, y);
	await page.mouse.down();
	const [x2] = await chartAt(page, '#pg-tchart', s.x(36), mid);
	await page.mouse.move((x + x2) / 2, y, { steps: 3 });
	await page.mouse.move(x2, y, { steps: 3 });
	await page.mouse.up();
	await typeIs(page, want, 36, no, 'the pointer drawn along the chart');
	// a pointer that only passes over it moves nothing
	const [x3] = await chartAt(page, '#pg-tchart', s.x(10), mid);
	await page.mouse.move(x3, y, { steps: 2 });
	await typeIs(page, want, 36, no, 'a pointer passing over the chart');
	await same(page, want, 'the chart of one type, a pointer drawn along it', { at: 36, pick: no });
	await expect.poll(() => address(page)).toEqual({ view: 'type', at: '36', type: 'no' });
	// the box that finds a type: the list is those that hold what is typed, and Enter shows the first taken apart
	await page.fill('#pg-find', 'st');
	expect([await list(page), await page.locator('#pg-words-note').textContent()], 'the types that hold what the box asks for').toEqual([listed(want, 36, no, [type(want, 'st'), type(want, 'west')]), '2 of the text\'s 40 types.']);
	await page.fill('#pg-find', 'ca');
	await page.press('#pg-find', 'Enter');
	await page.fill('#pg-find', '');
	await same(page, want, 'a type found and taken apart', { at: 36, pick: capt });
	await typeIs(page, want, 36, capt, 'capt at piece 36');
	expect(metAt(want, capt), 'capt: six times before a full stop, never without').toEqual({ first: 1, dots: [1, 9, 13, 27, 36, 48], squares: [] });
	await expect(page.locator('#pg-words-note')).toHaveText('40 types before a full stop, among 403 tokens. Beside each, how often it has stood before a full stop, of the times it has stood at all, as far as the text is read. Ringed: an abbreviation by its counts.');
	await slide(page, last);
	expect(await made(), 'the score of capt taken apart').toEqual([
		['The ratio of two chances', '20.7', 'it has stood 6 times before a full stop and never without, where 71 of 403 tokens end in one'], ['× for being short', '0.0183', 'e to the minus 4: it is 4 characters long, full stops aside'],
		['× for full stops inside', '1', 'none inside it: one'], ['× for standing without one', '1.00', 'never without a full stop: one'], ['Its score', '0.38', '3/10 or more: an abbreviation']]);
	expect(Math.abs(20.7 * 0.0183 - 0.38) < 0.01).toBe(true);
	expect(await page.locator('#pg-sights .pg-pick').allTextContents(), 'the places capt stands').toEqual(['piece 1', 'piece 9', 'piece 13', 'piece 27', 'piece 36', 'piece 48']);
	// the chart is drawn again at the size of its place
	const size = page.viewportSize(), before = (await chart(page, '#pg-tchart')).wide;
	await page.setViewportSize({ width: size.width - 60, height: size.height });
	await expect.poll(async () => (await chart(page, '#pg-tchart')).wide).toBeLessThan(before);
	await typeIs(page, want, last, capt, 'the chart drawn again, narrower');
	await page.setViewportSize(size);
	await frames(page);

	// the curve: how many sentences the whole text is with each step's list, and under it a row for each change
	await view(page, 'curve');
	await same(page, want, 'the curve', { pick: capt });
	({ s } = await curveIs(page, want, last, 'the curve'));
	await expect(readOut(page)).toHaveText('57 of 57 pieces read: the list holds 8 types, and cut with it the whole text is 37 sentences, with 4 false ends and 3 ends lost.');
	await expect(page.locator('#pg-curve')).toHaveAttribute('aria-label', 'How many sentences the text is, cut with the list as it stands after each piece read: 57 with nothing read, 37 at the end; with the list delivered 44; the text\'s own, 36.');
	const table = () => page.locator('#pg-rows tr:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((td) => td.textContent.replace(/\s+/g, ' ').trim())));
	expect(await table(), 'the list\'s changes, and the cuts to hold it against').toEqual([
		['0', 'nothing read: no list', '0', '57', '21', '0'], ['1', 'a.m joins', '1', '57', '21', '0'], ['4', 'st joins', '2', '54', '18', '0'], ['6', 'mr joins', '3', '50', '14', '0'], ['8', 'ebb joins', '4', '48', '14', '2'],
		['16', 'dr joins', '5', '44', '10', '2'], ['25', 'p.m joins', '6', '44', '10', '2'], ['36', 'capt joins', '7', '38', '4', '2'], ['38', 'etc joins', '8', '36', '4', '4'], ['42', 'no joins', '9', '32', '0', '4'],
		['50', 'no leaves', '8', '36', '4', '4'], ['53', 'is joins', '9', '35', '4', '5'], ['56', 'ebb leaves', '8', '37', '4', '3'], ['the list delivered, 22 types', '–', '44', '10', '2'], ['the text\'s own sentences', '–', '36', '0', '0']]);
	expect(await page.locator('#pg-rows tr.pg-facts').allTextContents().then((rows) => [rows[9], rows.at(-1)]), 'the same in a row under each, for a narrow table').toEqual(['9 types on the list · 0 false ends, 4 lost', '10 false ends, 2 lost']);
	// every row's numbers are the cut's, counted here from the text's own sentences: a line for each piece less the joins held
	for (const st of story.filter((x) => x.joined.length || x.left.length)) expect([st.sentences, st.size], `the cut at piece ${st.read}`).toEqual([r.n - stops.cutAt(r, st.i, want.types).reduce((a, b) => a + b, 0), learnt(want, st.i).length]);
	// a number pressed in the table reads the text as far as it
	await page.click('#pg-rows .pg-pick[data-step="42"]');
	await same(page, want, 'a number pressed in the table', { at: 42, pick: capt });
	await curveIs(page, want, 42, 'a number pressed in the table');
	await expect(readOut(page)).toHaveText('42 of 57 pieces read: no joins. The list holds 9 types, and cut with it the whole text is 32 sentences, with no false ends and 4 ends lost.');
	// a step between two changes shows the row of the list as it then stands
	await slide(page, 45);
	await same(page, want, 'a step between two changes', { at: 45, pick: capt });
	expect(await page.locator('#pg-rows tr.hot').getAttribute('data-step'), 'the row of the last change').toBe('42');
	// the curve pressed, a pointer drawn along it, and one that only passes
	const half = (s.y(s.lo) + s.y(s.hi)) / 2;
	[x, y] = await chartAt(page, '#pg-curve', s.x(36), half);
	await page.mouse.click(x, y);
	await curveIs(page, want, 36, 'the curve pressed');
	await expect(readOut(page)).toHaveText('36 of 57 pieces read: capt joins. The list holds 7 types, and cut with it the whole text is 38 sentences, with 4 false ends and 2 ends lost.');
	[x, y] = await chartAt(page, '#pg-curve', s.x(8), half);
	await page.mouse.move(x, y);
	await page.mouse.down();
	const [x4] = await chartAt(page, '#pg-curve', s.x(53), half);
	await page.mouse.move((x + x4) / 2, y, { steps: 3 });
	await page.mouse.move(x4, y, { steps: 3 });
	await page.mouse.up();
	await curveIs(page, want, 53, 'the pointer drawn along the curve');
	const [x5] = await chartAt(page, '#pg-curve', s.x(20), half);
	await page.mouse.move(x5, y, { steps: 2 });
	await curveIs(page, want, 53, 'a pointer passing over the curve');
	// the keys, every arrow of them
	await page.locator('#pg-view-curve').focus();
	for (const [key, at] of [['ArrowLeft', 52], ['ArrowDown', 51], ['ArrowUp', 52], ['ArrowRight', 53], ['End', 57], ['ArrowRight', 57], ['Home', 0], ['ArrowLeft', 0], ['ArrowRight', 1]]) {
		await page.keyboard.press(key);
		await curveIs(page, want, at, `${key} on the curve`);
	}
	await slide(page, 36);
	await same(page, want, 'the keys on the curve', { at: 36, pick: capt });
	await expect.poll(() => address(page)).toEqual({ view: 'curve', at: '36', type: 'capt' });
	expect(await page.locator('#pg-status').textContent(), 'no run for a step, a type or a view').toBe(ran);
	// the curve is drawn again at the size of its place
	const wide = (await chart(page, '#pg-curve')).wide;
	await page.setViewportSize({ width: size.width - 60, height: size.height });
	await expect.poll(async () => (await chart(page, '#pg-curve')).wide).toBeLessThan(wide);
	await curveIs(page, want, 36, 'the curve drawn again, narrower');
	await page.setViewportSize(size);
	await frames(page);

	// the threshold moved is another run: another list at every step, the step stood at and the type in view kept
	await page.selectOption('#pg-thr', '1');
	await settled(page);
	const strict = played(TEXT, { threshold: '1' });
	await same(page, strict, 'a threshold of 1', { at: 36, pick: capt });
	await curveIs(page, strict, 36, 'the curve at a threshold of 1');
	expect([learnt(strict), await page.locator('#pg-sum').textContent(), strict.story.at(-1).wrong, strict.story.at(-1).lost], 'at a threshold of 1 fewer types pass, and no end is lost').toEqual([['a.m', 'dr', 'mr', 'p.m', 'st'], sumSays(strict.r, strict.story[36]), 10, 0]);
	expect(await page.locator('#pg-status').textContent(), 'a threshold moved is a run').not.toBe(ran);
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`over ${CALLS(strict).reduce((a, b) => a + b)} calls\\.$`));
	await expect.poll(() => address(page)).toEqual({ thr: '1', view: 'curve', at: '36', type: 'capt' });
	await view(page, 'type');
	await typeIs(page, strict, 36, capt, 'capt at a threshold of 1');
	await expect(page.locator('#pg-tchart')).toHaveAttribute('aria-label', 'The score of capt as the text is read, against the threshold 1: never on the list; it ends at 0.38.');
	await page.selectOption('#pg-thr', '1/20');
	await settled(page);
	const loose = played(TEXT, { threshold: '1/20' });
	await same(page, loose, 'a threshold of 1/20', { at: 36, pick: capt });
	await typeIs(page, loose, 36, capt, 'capt at a threshold of 1/20');
	expect([learnt(loose).length, loose.story.at(-1).sentences, loose.story.at(-1).lost], 'at a threshold of 1/20 many types pass, and ends are lost').toEqual([22, 25, 15]);
	await view(page, 'types');
	await same(page, loose, 'the types at a threshold of 1/20', { at: 36, pick: capt });
	await expect.poll(() => address(page)).toEqual({ thr: '1/20', view: 'types', at: '36', type: 'capt' });
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);

	// a link opens on what it names: the threshold, the view, the step, the type
	await page.goto('/play/stops/?thr=3&view=curve&at=30&type=ebb');
	await settled(page);
	const hard = played(TEXT, { threshold: '3' });
	await same(page, hard, 'a link to a threshold, a view, a step and a type', { at: 30, pick: type(hard, 'ebb') });
	await curveIs(page, hard, 30, 'a link to the curve');
	expect([learnt(hard), hard.story.at(-1).sentences, await address(page)], 'at a threshold of 3 two types pass, and neither holds a join of this text').toEqual([['a.m', 'p.m'], 57, { thr: '3', view: 'curve', at: '30', type: 'ebb' }]);
	expect(errors).toEqual([]);
});

test('a text of the visitor\'s own is read, counted and cut in the browser: read through once, kept there, its words kept out of the address, no cut marked right or wrong, a text with no full stop said to have none, and its marks its words', async ({ page }) => {
	const { errors, hosts, host } = await open(page, '?view=types&type=no&at=20', { calm: false });
	const first = played(TEXT);
	await same(page, first, 'a link to a step and a type', { at: 20, pick: type(first, 'no') });
	expect(await kept(page), 'nothing kept before a text is loaded').toEqual({});
	// a text loaded is read through once, like a first run; the type in view and the step stood at on the text built in
	// are not carried to it
	await forgetSaid(page);
	await load(page, 'clinic.txt', CLINIC);
	await settled(page);
	let want = played(CLINIC);
	await readThrough(page, want);
	expect(walkOf(await said(page)), 'a text loaded is read through, step by step').toEqual(walked(want));
	await same(page, want, 'a text of the visitor\'s own');
	expect([want.r.n, want.r.steps, want.r.words.length, want.r.tokens.at(-1), want.r.periods.at(-1), learnt(want), want.story.map((st) => st.sentences).filter((n, i, all) => i === 0 || n !== all[i - 1]), want.r.truth, want.W.sentences.length], 'the clinic\'s day: 21 pieces, four abbreviations learnt, and twelve sentences, which is what it has')
		.toEqual([21, 21, 16, 136, 26, ['a.m', 'dr', 'mrs', 'p.m'], [21, 14, 12], null, 11]);
	expect(CALLS(want)).toEqual([5, 1, 21]);
	expect(await calls(page), 'the calls each step took').toEqual(CALLS(want));
	expect(await kept(page), 'the text is kept in the browser\'s private file system').toEqual({ 'clinic.txt': CLINIC });
	await expect(page.locator('#pg-meta')).toContainText('read from the private file system');
	await expect(page.locator('#pg-text option')).toHaveText([NAME, /^clinic\.txt · /]);
	await expect.poll(() => address(page)).toEqual({ view: 'types' });
	// the page does not know where this text's sentences end: it says so, and marks no cut right or wrong
	await expect(page.locator('#pg-sum')).toHaveText('4 abbreviations · 12 sentences');
	await expect(page.locator('#pg-answer')).toContainText('Where this text\'s sentences truly end the page does not know, so it marks no cut right or wrong.');
	await expect(page.locator('#pg-answer')).toContainText('Cut with them the text is 12 sentences. With no list it is 21, and with the list this site\'s rules come with, 11.');
	await view(page, 'text');
	await same(page, want, 'the visitor\'s text, line by line');
	expect([await page.locator('#pg-passages .ws-m[data-says]').count(), await page.locator('#pg-passages .ws-e.on').allTextContents()], 'no mistake marked, and the full stops held').toEqual([0, ['Dr.', 'Mrs.', 'Dr.', 'Dr.', 'Mrs.', 'Dr.', 'Dr.', 'Dr.', 'Dr.']]);
	await point(page, end(page, 11));
	await expect(readOut(page)).toHaveText('“etc.” ends a sentence: etc is not on the list. It has stood once before a full stop and never without, a score of 0.16 against 3/10.');
	expect(stopRead(want, want.r.steps, 11)).toBe(await readOut(page).textContent());
	await view(page, 'curve');
	await same(page, want, 'the visitor\'s text, its curve');
	await curveIs(page, want, want.r.steps, 'the curve of the visitor\'s text');
	expect([await page.locator('#pg-view-curve th.ws-key').evaluateAll((ths) => ths.filter((th) => th.offsetParent).length), await page.locator('#pg-rows tr:not(.pg-facts)').evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((td) => td.textContent)))], 'no column of mistakes, and the list\'s three changes').toEqual([0, [
		['0', 'nothing read: no list', '0', '21'], ['2', 'a.m and dr join', '2', '14'], ['10', 'mrs joins', '3', '12'], ['16', 'p.m joins', '4', '12'], ['the list delivered, 22 types', '–', '11']]]);
	// a type of it put in view, and a step stood at: the step's number may stand in the address, no word of the text does
	const mrs = type(want, 'mrs');
	await page.click(`#pg-list .pg-word[data-t="${mrs}"]`);
	await page.click('#pg-rows .pg-pick[data-step="10"]');
	await same(page, want, 'a type of the visitor\'s text in view, and a step stood at', { at: 10, pick: mrs });
	await page.click(`#pg-list .pg-word[data-t="${mrs}"]`);
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'type');
	await same(page, want, 'a type of the visitor\'s text taken apart', { at: 10, pick: mrs });
	await typeIs(page, want, 10, mrs, 'mrs at piece 10');
	await expect(page.locator('#pg-type-cap')).toHaveText(/^mrs has stood twice before a full stop and never without, among \d+ tokens of which \d+ end in one\. Its score is 0\.\d+, 3\/10 or more: an abbreviation, since piece 10\.$/);
	await rested(page);
	expect(await address(page), 'no word of a visitor\'s text is in the address').toEqual({ view: 'type', at: '10' });
	expect(page.url()).not.toMatch(/mrs|clinic|amara|type=/i);
	// a threshold moved is another run of the same text: the step and the type stay
	await page.selectOption('#pg-thr', '1');
	await settled(page);
	want = played(CLINIC, { threshold: '1' });
	await same(page, want, 'the visitor\'s text at a threshold of 1', { at: 10, pick: mrs });
	expect([learnt(want), (await said(page)).at(-1).slice(0, 2)], 'at a threshold of 1 mrs is no abbreviation, and the text is not read through again').toEqual([['a.m', 'dr', 'p.m'], [whatSays(want.r, 10), 'Read it again']]);
	await page.selectOption('#pg-thr', '3/10');
	await settled(page);
	// another text chosen is another first run: read through, the type that ends highest in view
	await forgetSaid(page);
	await page.selectOption('#pg-text', '');
	await settled(page);
	await readThrough(page, first);
	await same(page, first, 'the text built in, chosen again');
	expect(walkOf(await said(page)), 'a text chosen is read through, step by step').toEqual(walked(first));
	await expect.poll(() => address(page)).toEqual({ view: 'type' });

	// a text with no full stop has nothing to count: every view says so, and no key or press finds anything to do
	const bare = 'The tide comes in over the sand and goes out again';
	await forgetSaid(page);
	await load(page, 'bare.txt', bare);
	await settled(page);
	want = played(bare);
	await readThrough(page, want);
	await same(page, want, 'a text with no full stop');
	expect([want.r.n, want.r.steps, want.r.words.length, want.order, CALLS(want)]).toEqual([1, 1, 0, [], [3, 1, 1]]);
	expect(await calls(page), 'no list learnt: the text is cut three times').toEqual([3, 1, 1]);
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('No word of this text stands before a single full stop that could close it: there is nothing to count. The text is 1 sentence.');
	await expect(page.locator('#pg-type-cap')).toHaveText('Point at a type, or press one, to read how it scores as far as the text is read.');
	await expect(readOut(page)).toHaveText('No word of this text stands before a single full stop.');
	expect(await page.locator('#pg-make').textContent()).toContain('No type is in view.');
	await page.locator('#pg-view-type').focus();
	for (const key of ['ArrowUp', 'Home', 'ArrowDown', 'End']) await page.keyboard.press(key);
	await view(page, 'types');
	await same(page, want, 'a text with no full stop, its types');
	await expect(page.locator('#pg-types')).toHaveText('No word of this text stands before a single full stop: there is nothing to count.');
	await page.locator('#pg-view-types').focus();
	for (const key of ['ArrowDown', 'Enter', 'ArrowLeft', 'ArrowRight']) await page.keyboard.press(key);
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'types');
	await view(page, 'text');
	await same(page, want, 'a text with no full stop, its one line');
	await page.locator('#pg-view-text').focus();
	for (const key of ['ArrowDown', 'Enter', 'ArrowUp']) await page.keyboard.press(key);
	await expect(readOut(page)).toHaveText(HINT);
	await page.fill('#pg-find', 'tide');
	await page.press('#pg-find', 'Enter');
	await page.fill('#pg-find', '');
	await view(page, 'curve');
	await same(page, want, 'a text with no full stop, its curve');
	await curveIs(page, want, 1, 'the curve of a text with no full stop');
	await forgetSaid(page);
	await page.click('#pg-replay');
	await readThrough(page, want);
	expect(walkOf(await said(page)), 'a text of one piece read again: nothing read, then all of it').toEqual([['0 of 1 piece', 'Stop'], ['1 of 1 piece', 'Read it again']]);
	// one sentence and its full stop: a type to count, no join to hold, and the sentences said right of one
	const one = 'It rained.';
	await forgetSaid(page);
	await load(page, 'one.txt', one);
	await settled(page);
	want = played(one);
	await readThrough(page, want);
	await same(page, want, 'a text of one sentence');
	expect([want.r.n, want.r.words, learnt(want), Array.from(want.r.single)]).toEqual([1, ['rained'], [], [0]]);
	await expect(page.locator('#pg-answer .pg-said')).toHaveText('Read to the end, the text\'s own counts make no abbreviation: no type scores 3/10. Cut with no list the text is 1 sentence, and with the list this site\'s rules come with, 1.');
	await expect(page.locator('#pg-answer')).toContainText('The text is 2 tokens. 1 of them ends in one full stop, and it is of 1 type. A type is an abbreviation where its score is 3/10 or more. Read in 1 step, a piece a step, the list never changed.');
	await view(page, 'type');
	await same(page, want, 'a text of one sentence, its one type');
	await typeIs(page, want, 1, 0, 'the chart of a text\'s one type');

	// a text's own marks are its words: nothing in it is taken as markup, in the text, the tables, the answer, the list or the title
	const odd = 'Dr. <b>Bold</b> came at 9 a.m. & left by the "gate" <img src=x onerror="document.title=1"> at noon. Mr. <script>document.title=2</script> Vane stayed for tea. The rule he wrote was a<b. Then Dr. <i>Vane</i> read it twice.\n\nMr. Bold & Dr. Vane met again at 9 a.m. by the gate. "It holds," said Mr. Vane. Dr. <u>Bold</u> agreed with him.';
	await forgetSaid(page);
	await load(page, 'odd.txt', odd);
	await settled(page);
	want = played(odd);
	await readThrough(page, want);
	const less = type(want, 'a<b');
	expect([want.r.n, want.r.words, learnt(want), want.story.at(-1).sentences]).toEqual([10, ['a.m', 'a<b', 'dr', 'gate', 'him', 'mr', 'noon', 'tea', 'twice', 'vane'], ['a.m', 'dr', 'mr'], 7]);
	await same(page, want, 'a text holding marks of its own');
	await page.click(`#pg-list .pg-word[data-t="${less}"]`);
	await same(page, want, 'a type that holds a mark, taken apart', { pick: less });
	await expect(page.locator('#pg-type-cap')).toHaveText(/^a<b has stood once before a full stop and never without, /);
	await typeIs(page, want, want.r.steps, less, 'the chart of a type that holds a mark');
	for (const v of ['types', 'curve', 'text']) {
		await view(page, v);
		await same(page, want, `a text holding marks of its own, ${v}`, { pick: less });
	}
	await point(page, end(page, 2));
	await expect(readOut(page)).toHaveText(stopRead(want, want.r.steps, 2));
	await expect(readOut(page)).toHaveText(/^“a<b\.” ends a sentence: a<b is not on the list\. /);
	expect(await page.locator(':is(#pg-view-text, #pg-view-types, #pg-view-type, #pg-view-curve, #pg-answer, #pg-read, #pg-list) :is(img, u, i, script, b:not(.ws-e, .ws-where b, #pg-read b, #pg-answer b, #pg-type-cap b))').count(), 'elements made of the text\'s marks').toBe(0);
	expect(await page.title()).toMatch(/^Where it stops/);
	await rested(page);
	expect(await address(page)).toEqual({});

	// the next visit: the texts are still kept; the page opens on the text built in
	await page.goto('/play/stops/?at=57');
	await settled(page);
	await same(page, first, 'the next visit, on the text built in');
	await expect(page.locator('#pg-text option')).toHaveText([NAME, /^bare\.txt · /, /^clinic\.txt · /, /^odd\.txt · /, /^one\.txt · /]);
	await forgetSaid(page);
	await page.selectOption('#pg-text', 'clinic.txt');
	await settled(page);
	want = played(CLINIC);
	await readThrough(page, want);
	await same(page, want, 'a kept text chosen on the next visit');
	// a visitor who asks for less motion is shown a text of their own read to its end too: nothing moves by itself
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await page.goto('/play/stops/?at=57');
	await settled(page);
	await forgetSaid(page);
	await page.selectOption('#pg-text', 'clinic.txt');
	await settled(page);
	await rested(page);
	expect((await said(page)).filter((x) => x[1] === 'Stop'), 'with less motion asked for, a text chosen is not read through').toEqual([]);
	await same(page, want, 'a kept text chosen, less motion asked for');
	await page.emulateMedia({ reducedMotion: 'no-preference' });
	await page.goto('/play/stops/?at=57');
	await settled(page);
	// forgotten, each text is gone from the browser, and the play is back on the text built in
	for (const name of ['clinic.txt', 'bare.txt', 'one.txt', 'odd.txt']) {
		await page.selectOption('#pg-text', name);
		await settled(page);
		await forgetSaid(page);
		await page.click('#pg-forget');
		await expect(page.locator('#pg-text')).toHaveValue('');
		await settled(page);
	}
	expect(await kept(page), 'the texts are forgotten').toEqual({});
	await readThrough(page, first);
	await same(page, first, 'the text built in, after the others are forgotten');
	expect([...hosts], 'nothing left the site').toEqual([host]);
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('a text near the most the playground takes: every piece read in a few steps, thousands of types scored at each and counted again, the text and the tables drawn in part, the module\'s memory small', async ({ page }) => {
	test.setTimeout(300000);
	// made words in sentences of 6 to 22 that each begin with a capital, a paragraph ending after one in ten. One
	// sentence in four holds a short form with its full stop, the later in the list the rarer, most of them before a
	// word with a capital; and past the middle of the text, no is now and then a plain word. About 1.9 million characters.
	let seed = 20261224;
	const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
	const syll = ['ba', 'ko', 'ri', 'tu', 'len', 'mar', 'vi', 'so', 'dra', 'pel', 'nu', 'gha', 'te', 'wo', 'shi', 'an'];
	const vocab = Array.from({ length: 6000 }, (_, i) => syll[i % 16] + syll[(i >> 4) % 16] + syll[(i >> 8) % 16] + (i >> 12 ? syll[i >> 12] : ''));
	const SHORT = ['Dr.', 'Mr.', 'St.', 'No.', 'a.m.', 'p.m.', 'etc.', 'Capt.', 'Lieut.', 'approx.', 'Messrs.'], cap = (w) => w[0].toUpperCase() + w.slice(1);
	const LENGTH = 1_900_000;
	let text = '';
	while (text.length < LENGTH) {
		const n = 6 + Math.floor(rnd() * 17), ws = Array.from({ length: n }, () => vocab[Math.floor(rnd() * rnd() * 6000)]);
		if (rnd() < 0.25) { const at = 1 + Math.floor(rnd() * (n - 2)); ws.splice(at, 0, SHORT[Math.floor(rnd() * rnd() * SHORT.length)]); if (rnd() < 0.7) ws[at + 1] = cap(ws[at + 1]); }
		if (text.length > LENGTH / 2 && rnd() < 0.02) ws.splice(1 + Math.floor(rnd() * (ws.length - 2)), 0, 'no');
		text += `${cap(ws[0])} ${ws.slice(1).join(' ')}. `;
		if (rnd() < 0.1) text += '\n\n';
	}
	text = text.trim();
	expect(text.length).toBeLessThanOrEqual(MOST);
	const { errors } = await open(page);
	await load(page, 'long.txt', text);
	await settled(page, 180000);
	const want = played(text), { r, story, order } = want, last = r.steps, T = r.words.length;
	// more than four thousand types stand before a full stop, so the text is read in 21 steps, some 900 pieces a step,
	// to keep under 96,000 scores. The short forms are learnt as they grow common enough: most in the first step,
	// lieut in the third, approx in the ninth; Messrs. never is; and no leaves the list once it is read as a plain word.
	expect([r.n, last, T, r.tokens[last], r.periods[last], (last + 1) * T <= stops.CELLS + T, learnt(want), story.filter((st) => st.joined.length || st.left.length).map((st) => [st.i, st.read, st.joined.length, st.left.map((t) => r.words[t]), st.sentences])], 'the long text\'s run')
		.toEqual([19283, 21, 4401, 233421, 20551, true, ['a.m', 'approx', 'capt', 'dr', 'etc', 'lieut', 'mr', 'p.m', 'st'], [[1, 919, 8, [], 16504], [3, 2755, 1, [], 16442], [9, 8265, 1, [], 16402], [11, 10101, 0, ['no'], 16703]]]);
	await same(page, want, 'a text of 1.9 million characters');
	await expect(page.locator('#pg-status')).toHaveText(new RegExp(`over ${CALLS(want).reduce((a, b) => a + b)} calls\\.$`));
	expect(await calls(page), 'the calls each step took').toEqual([5, 1, 21]);
	// the module's memory for the whole run stays small beside the text
	const whole = await page.locator('#pg-meta').textContent();
	const [, held, unit] = whole.match(/memory ([\d.]+) (KiB|MiB)/);
	expect(unit, whole).toBe('MiB');
	expect(+held, `the module's memory for 1.9 million characters, in MiB: ${whole}`).toBeLessThan(HELD_MOST);
	// the text drawn as far as its 400th piece, and said so; the play counts every piece
	await expect(page.locator('#pg-sum')).toHaveText('9 abbreviations · 16,703 sentences');
	expect(await page.locator('#pg-passages .ws-p').count()).toBe(SHOWN.sentences);
	await expect(page.locator('#pg-drawn')).toHaveText(`The first ${num(SHOWN.sentences)} of the text's 19,283 pieces are drawn; the play counts them all.`);
	await expect(page.locator('#pg-answer')).toContainText('Read in 21 steps, 919 pieces or so a step, the list changed 4 times: no joined it and left again.');
	// the list holds the 200 types that end highest, and Find reaches the rest
	expect(await page.locator('#pg-list .pg-word').count()).toBe(SHOWN.terms);
	await expect(page.locator('#pg-words-note')).toHaveText(`4,401 types before a full stop, among 233,421 tokens: the ${SHOWN.terms} that end with the highest scores are listed, and Find reaches the rest. Beside each, how often it has stood before a full stop, of the times it has stood at all, as far as the text is read. Ringed: an abbreviation by its counts.`);
	// a step is some 900 pieces: the slider and the keys move by one, and nothing runs
	const ran = await page.locator('#pg-status').textContent();
	await slide(page, 1);
	await same(page, want, 'the long text, one step read', { at: 1 });
	await expect(page.locator('#pg-sum')).toHaveText('8 abbreviations · 16,504 sentences');
	expect(await page.locator('#pg-passages .ws-p.un').count(), 'the first step reads more pieces than are drawn').toBe(0);
	await slide(page, 0);
	await same(page, want, 'the long text, nothing read', { at: 0 });
	expect(await page.locator('#pg-passages .ws-p.un').count()).toBe(SHOWN.sentences);
	// the types' table draws the 60 that end highest; a type found past them is drawn as one row more
	await view(page, 'types');
	await slide(page, last);
	await same(page, want, 'the long text, its types');
	expect(await page.locator('#pg-types tr[data-t]:not(.pg-facts)').count()).toBe(TYPES_MOST);
	await expect(page.locator('#pg-types-note')).toHaveText(`4,401 types stand before a single full stop somewhere in the text: the ${TYPES_MOST} that end with the highest scores are drawn, and Find reaches the rest. They are in the order of the scores they end with, so a row stays where it is as the text is read.`);
	const far = order.at(-1);
	expect([order.slice(0, 10).map((t) => r.words[t]), r.words[far], order.indexOf(far) >= TYPES_MOST], 'the short forms end highest, and the type that ends lowest is past the rows drawn').toEqual([['dr', 'mr', 'a.m', 'st', 'p.m', 'etc', 'capt', 'lieut', 'approx', 'messrs'], 'soviviko', true]);
	await page.fill('#pg-find', 'soviviko');
	await expect(page.locator('#pg-words-note')).toHaveText('1 of the text\'s 4,401 types.');
	await page.click(`#pg-list .pg-word[data-t="${far}"]`);
	await page.fill('#pg-find', '');
	await same(page, want, 'a type found past the rows drawn', { pick: far });
	expect([await page.locator('#pg-types tr[data-t]:not(.pg-facts)').count(), await page.locator('#pg-types tr.pk').getAttribute('data-t'), drawnOf(order, far).length], 'the type in view is a row of its own, after the 60').toEqual([TYPES_MOST + 1, String(far), TYPES_MOST + 1]);
	// no, found by the box: a type the list held for ten steps, taken apart, its score drawn step by step
	const no = type(want, 'no');
	await page.fill('#pg-find', 'no');
	await page.click(`#pg-list .pg-word[data-t="${no}"]`);
	await page.click(`#pg-list .pg-word[data-t="${no}"]`);
	await page.fill('#pg-find', '');
	await expect(page.locator('#pg')).toHaveAttribute('data-view', 'type');
	await same(page, want, 'no in the long text, taken apart', { pick: no });
	await typeIs(page, want, last, no, 'no in the long text');
	await expect(page.locator('#pg-tchart')).toHaveAttribute('aria-label', /^The score of no as the text is read, against the threshold 3\/10: on the list from piece 919, off it from piece 10,101; it ends at /);
	expect([await page.locator('#pg-sights li:not(.ws-rest)').count(), await page.locator('#pg-sights .ws-rest').count()], 'its first places listed, and the rest counted').toEqual([12, 1]);
	// the curve: 22 points, four of them changes of the list
	await view(page, 'curve');
	await same(page, want, 'the long text, its curve', { pick: no });
	await curveIs(page, want, last, 'the curve of the long text');
	await page.click('#pg-rows .pg-pick[data-step="9"]');
	await same(page, want, 'the long text at the step approx joins', { at: 9, pick: no });
	await curveIs(page, want, 9, 'the long text at the step approx joins');
	await expect(readOut(page)).toHaveText('8,265 of 19,283 pieces read: approx joins. The list holds 10 types, and cut with it the whole text is 16,402 sentences.');
	expect(await page.locator('#pg-status').textContent(), 'no run for a step, a type or a view').toBe(ran);
	await rested(page);
	expect(await address(page), 'nothing of the text in the address but a step\'s number').toEqual({ view: 'curve', at: '9' });
	await page.click('#pg-forget');
	await expect(page.locator('#pg-text')).toHaveValue('');
	await settled(page);
	expect(await kept(page)).toEqual({});
	await expect.poll(() => page.workers().length, 'Workers left open').toBe(0);
	expect(errors).toEqual([]);
});

test('Where it stops at every width: nothing past the screen or its own frame, each part where it belongs, every view with room, the slider wide enough to read a step at a time, the charts at the size of their place, the tables whole', async ({ page }) => {
	const { errors } = await open(page, '?type=no&at=45');
	const want = played(TEXT), no = type(want, 'no');
	// a type has a bar once it is met: by piece 45, 32 of the 40
	const met = want.order.filter((t) => want.r.k[45 * want.r.words.length + t]).length;
	expect(met).toBe(32);
	for (const width of [320, 360, 390, 600, 768, 1024, 1180, 1366, 1680]) {
		await page.setViewportSize({ width, height: 900 });
		for (const v of ['text', 'types', 'type', 'curve']) {
			await view(page, v);
			await frames(page);
			await frames(page);
			const m = await page.evaluate((v) => {
				const pg = document.getElementById('pg'), box = (e) => e.getBoundingClientRect(), frame = box(pg);
				const out = (e, inside = frame) => Math.max(0, inside.left - box(e).left, box(e).right - inside.right);
				const part = (sel) => { const b = box(pg.querySelector(sel)); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
				const shown = document.getElementById(`pg-view-${v}`), inside = box(shown), cs = getComputedStyle(shown), slider = document.getElementById('pg-so'), again = document.getElementById('pg-replay');
				const drawn = v === 'type' ? document.getElementById('pg-tchart') : v === 'curve' ? document.getElementById('pg-curve') : null;
				return {
					page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
					parts: Object.fromEntries(['.pg-bar', '.pg-words', '.pg-stage', '.pg-found', '.pg-maths', '.pg-foot'].map((s) => [s, part(s)])),
					spills: [...pg.querySelectorAll('.pg-bar > *, .pg-stage-head > *, .pg-time > *, .pg-ctl-t > *, .pg-seg > *, .pg-view, .pg-found, .pg-maths, .pg-words, .pg-answer p, .pg-steps > li, .pg-read')].filter((e) => e.offsetParent && out(e) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} ${e.textContent.slice(0, 12)} by ${out(e).toFixed(1)}`),
					inner: [...shown.querySelectorAll('p, table, svg.pg-chart, ol, li')].filter((e) => e.offsetParent && out(e, inside) > 0.5).map((e) => `${e.className.baseVal ?? e.className ?? e.tagName} by ${out(e, inside).toFixed(1)}`).slice(0, 4),
					formulas: [...pg.querySelectorAll('.pg-maths .f-m')].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 1).length,
					view: { w: Math.round(inside.width), h: Math.round(inside.height), across: shown.scrollWidth - shown.clientWidth, room: shown.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) },
					buttons: [...pg.querySelectorAll('.pg-stage-head .pg-seg button')].map((b) => [b.textContent, Math.round(box(b).width), Math.round(box(b).height)]),
					seg: [...pg.querySelectorAll('.pg-stage-head .pg-seg button')].map((b) => [b.innerText.trim(), Math.round(box(b).height), Math.round(box(b).top)]),
					// the slider: wide enough to read a step at a time, what it stands at beside it, the step in a line under or beside it, and the button to read again
					slider: { w: Math.round(box(slider).width), h: Math.round(box(slider).height), said: box(document.getElementById('pg-so-out')).left >= box(slider).right - 0.5, sum: box(document.getElementById('pg-sum')).height, again: [Math.round(box(again).width), Math.round(box(again).height)] },
					// the text: a word to press is high enough for a finger, and what a mistake is called stays inside the view
					text: v !== 'text' ? null : { ends: [...shown.querySelectorAll('.ws-e')].slice(0, 6).map((e) => Math.round(e.getClientRects()[0].height)), keys: [...shown.querySelectorAll('.pg-key')].filter((k) => k.offsetParent && box(k).width >= 8).length },
					// a chart: drawn at the size of its place, its words inside it, the numbers under it apart
					chart: !drawn ? null : { drawn: drawn.viewBox.baseVal.width, shown: Math.round(box(drawn).width), tall: Math.round(box(drawn).height), labels: [...drawn.querySelectorAll('text')].filter((t) => box(t).left < box(drawn).left - 0.5 || box(t).right > box(drawn).right + 0.5).length,
						named: [...drawn.querySelectorAll('text.ch-tick[text-anchor="middle"]')].map((t) => [box(t).left, box(t).right]), refs: [...drawn.querySelectorAll('text.ws-ref')].map((t) => [box(t).top, box(t).bottom]).sort((a, b) => a[0] - b[0]), keys: [...shown.querySelectorAll('.pg-cap .pg-key')].filter((k) => k.offsetParent && box(k).width >= 8).length },
					// a table: its columns where there is room, else the same in a row under each; a bar wide enough to read
					facts: v === 'text' ? null : [...shown.querySelectorAll('tr.pg-facts')].filter((tr) => tr.offsetParent).length, wide: v === 'text' ? null : [...shown.querySelectorAll('th.pg-wide')].filter((th) => th.offsetParent).length,
					bars: v !== 'types' ? null : [...shown.querySelectorAll('.ws-bar')].filter((b) => b.getClientRects().length).map((b) => Math.round(box(b).width)),
					sights: v !== 'type' ? null : [...shown.querySelectorAll('#pg-sights .pg-pick')].map((b) => [Math.round(box(b).width), Math.round(box(b).height)]),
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
			expect([m.slider.w >= 150, m.slider.h >= 16, m.slider.said, m.slider.sum > 10, m.slider.again[0] >= 100, m.slider.again[1] >= 26], `${at}: the slider is ${m.slider.w} wide, what it stands at beside it, the step in a line by it, and the button ${m.slider.again}`).toEqual([true, true, true, true, true, true]);
			// the four views are named on one line; on the narrowest screens without their article
			expect(m.seg.map((s) => s[0]), `${at}: the views' names`).toEqual(width <= 360 ? ['text', 'types', 'one type', 'curve'] : ['the text', 'the types', 'one type', 'the curve']);
			expect([m.seg.every((s) => s[1] < 34), new Set(m.seg.map((s) => s[2])).size], `${at}: the views' names on one line, none broken: ${m.seg}`).toEqual([true, 1]);
			if (m.text) expect([m.text.ends.every((h) => h >= 18), m.text.keys], `${at}: a word to press is ${m.text.ends} high, and the tint is keyed`).toEqual([true, 1]);
			if (m.chart) {
				expect([m.chart.drawn, m.chart.tall >= 190, m.chart.labels, m.chart.keys >= 1], `${at}: the chart is drawn ${m.chart.drawn} wide in a place of ${m.chart.shown}, ${m.chart.tall} high, its words inside it`).toEqual([m.chart.shown, true, 0, true]);
				expect(m.chart.named.every(([left], k) => k === 0 || left >= m.chart.named[k - 1][1] + 2), `${at}: the numbers under the chart stand apart: ${m.chart.named.map((p) => p.map(Math.round))}`).toBe(true);
				expect(m.chart.named.length, `${at}: steps named under the chart`).toBeGreaterThanOrEqual(3);
				expect(m.chart.refs.every(([top], k) => k === 0 || top >= m.chart.refs[k - 1][1] - 1), `${at}: the names of the dashed lines stand apart: ${m.chart.refs.map((p) => p.map(Math.round))}`).toBe(true);
			}
			// a table: its columns where there is room, else the same in a row under each
			if (m.facts !== null) expect([m.facts > 0, m.wide > 0], `${at}: the table shows its counts once, in columns or in a row under each`).toEqual(m.view.w <= 560 ? [true, false] : [false, true]);
			if (m.bars) expect([m.bars.length, m.bars.every((w) => w >= 72)], `${at}: the bars are there where the table has room for them, one for each type met, each wide enough to read: ${m.bars.slice(0, 3)}`).toEqual([m.view.w <= 560 ? 0 : met, true]);
			if (m.sights) expect([m.sights.length, m.sights.every(([w, h]) => w >= 44 && h >= 24)], `${at}: a place to press is large enough: ${m.sights[0]}`).toEqual([6, true]);
			// where each part stands: three columns on a wide screen, two on a middling one, one on a phone
			const p = m.parts, left = (a, b) => p[a].x + p[a].w <= p[b].x + 1, above = (a, b) => p[a].y + p[a].h <= p[b].y + 1;
			if (width > 1180) expect([left('.pg-words', '.pg-stage'), left('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths'), above('.pg-bar', '.pg-stage')], `${at}: words, stage, then what it found over the steps`).toEqual([true, true, true, true]);
			else if (width > 760) expect([left('.pg-words', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-maths')], `${at}: words beside the stage, what it found and the steps below`).toEqual([true, true, true]);
			else expect([above('.pg-bar', '.pg-stage'), above('.pg-stage', '.pg-found'), above('.pg-found', '.pg-words'), above('.pg-words', '.pg-maths'), above('.pg-maths', '.pg-foot')], `${at}: one column, the stage first`).toEqual([true, true, true, true, true]);
			if (v === 'type') await typeIs(page, want, 45, no, `${at}: the chart of no`);
			if (v === 'curve') await curveIs(page, want, 45, `${at}: the curve`);
		}
	}
	await same(page, want, 'after every width', { at: 45, pick: no });
	expect(errors).toEqual([]);
});

// The page follows the system's theme. In each, a key in a caption is the colour of what it stands for: the tint of
// a word whose full stop the list holds, the dot and the square of the chart of one type. What a mistake is called,
// drawn small on the text, reads against its own ground; a piece not read yet is quiet and still readable, and a
// word the list holds in it is in full ink on its tint; and a
// score's bar is told from its ground, an abbreviation's from an ordinary word's. Every other word and mark of the
// play is held to the same floors by the sweep of every play (play.spec.mjs).
test('Where it stops in light and in dark: each key the colour of what it stands for, a mistake\'s name and a piece not read yet readable, a bar told from its ground and an abbreviation\'s from the rest', async ({ page }) => {
	const bad = [], seen = [];
	for (const scheme of ['light', 'dark']) {
		await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
		await page.goto('about:blank');      // a page loaded afresh
		await page.goto('/play/stops/?at=50&type=no');
		await settled(page);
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
			const badge = (sel) => { const e = q(sel); return e ? ratio(seen(e, css(e, 'backgroundColor', '::before'), css(e, 'color', '::before')), seen(e, css(e, 'backgroundColor', '::before'))) : null; };
			const fill = (sel) => { const e = q(sel); return e ? ratio(seen(e, css(e, 'fill')), seen(e)) : null; };
			const both = (a, b) => { const x = q(a), y = q(b); return x && y ? ratio(seen(x, css(x, 'fill')), seen(y, css(y, 'fill'))) : null; };
			return {
				held: q('.pg-key.ws-kheld') && q('#pg-passages .ws-e.on') ? css(q('.pg-key.ws-kheld'), 'backgroundColor') === css(q('#pg-passages .ws-e.on'), 'backgroundColor') : null, tint: word('#pg-passages .ws-p:not(.un) .ws-e.on'), tintUnread: word('#pg-passages .ws-p.un .ws-e.on'), bold: word('#pg-passages .ws-p.un .ws-e:not(.on)'),
				wrong: badge('#pg-passages .ws-m[data-says="false end"]'), lost: badge('#pg-passages .ws-m[data-says="end lost"]'), read: word('#pg-passages .ws-p:not(.un)'), unread: word('#pg-passages .ws-p.un'),
				dot: q('.pg-key.ws-kdot') && q('#pg-tchart circle.gg-pt') ? css(q('.pg-key.ws-kdot'), 'backgroundColor') === css(q('#pg-tchart circle.gg-pt'), 'fill') : null, square: q('.pg-key.ws-ksq') && q('#pg-tchart rect.gg-pt') ? css(q('.pg-key.ws-ksq'), 'backgroundColor') === css(q('#pg-tchart rect.gg-pt'), 'fill') : null,
				up: fill('#pg-types .ws-fill.up'), plain: fill('#pg-types .ws-fill:not(.up)'), apart: both('#pg-types .ws-fill.up', '#pg-types .ws-fill:not(.up)'), not: word('#pg-types tr.un td'), verdict: word('#pg-types tr.ab .ws-v'), ordinary: word('#pg-types tr:not(.ab):not(.un):not(.pg-facts) .ws-v'),
				under: word('#pg-types tr.pg-facts.up td'), underPlain: word('#pg-types tr.pg-facts:not(.up) td'),
				fills: ['#pg-types .ws-fill.up', '#pg-types .ws-fill:not(.up)'].map((s) => q(s) && css(q(s), 'fill')),
				weights: ['#pg-types tr.ab .ws-v', '#pg-types tr:not(.ab):not(.un):not(.pg-facts) .ws-v', '#pg-types tr.pg-facts.up td', '#pg-types tr.pg-facts:not(.up) td'].map((s) => q(s) && +css(q(s), 'fontWeight')),
			};
		});
		// the text at piece 50: full stops held, false ends and ends lost, and pieces not read yet
		let m = await measured();
		if (m.held !== true) bad.push(`${scheme}: the key of a full stop held is not its tint`);
		for (const k of ['tint', 'tintUnread', 'bold', 'wrong', 'lost', 'read', 'unread']) if (!(m[k] >= 4.5)) bad.push(`${scheme}: ${k} in the text is ${m[k]} to 1 against its ground`);
		// what is not read yet is quiet beside what is read, not only readable
		if (!(m.read >= 1.5 * m.unread)) bad.push(`${scheme}: a piece not read yet (${m.unread} to 1) is not quieter than one read (${m.read} to 1)`);
		const text = m;
		// the types: an abbreviation's bar, an ordinary word's, and a type not met yet
		await view(page, 'types');
		await expect(page.locator('#pg-types tr.ab').first()).toBeVisible();
		m = await measured();
		// a wide table has the bars and what the counts make a type in columns; a narrow one says it in a row under the type
		const narrow = await page.locator('#pg-types tr.pg-facts').first().isVisible();
		expect(await page.locator('#pg-types .ws-bar').first().isVisible(), 'the bars are there where the row under each type is not').toBe(!narrow);
		if (!narrow) for (const k of ['up', 'plain']) if (!(m[k] >= 3)) bad.push(`${scheme}: a bar (${k}) is ${m[k]} to 1 against its ground`);
		for (const k of narrow ? ['not', 'under', 'underPlain'] : ['not', 'verdict', 'ordinary']) if (!(m[k] >= 4.5)) bad.push(`${scheme}: ${k} in the types' table is ${m[k]} to 1 against its ground`);
		// an abbreviation is told from the rest twice: its bar is another colour, and what the counts make it is said in fuller ink and heavier
		if (!narrow && !(m.fills[0] && m.fills[1] && m.fills[0] !== m.fills[1])) bad.push(`${scheme}: an abbreviation's bar is the colour of any other (${m.fills})`);
		const [made, plainly, heavy] = narrow ? [m.under, m.underPlain, m.weights.slice(2)] : [m.verdict, m.ordinary, m.weights.slice(0, 2)];
		if (!(made > plainly && heavy[0] >= 600 && heavy[1] < 600)) bad.push(`${scheme}: what the counts make an abbreviation is not said in fuller ink and heavier than of an ordinary word (${made} and ${plainly} to 1, weights ${heavy})`);
		const types = m;
		// one type: the dot and the square of the chart, each the colour of its key
		await view(page, 'type');
		await expect(page.locator('#pg-tchart rect.gg-pt').first()).toBeVisible();
		m = await measured();
		if (m.dot !== true) bad.push(`${scheme}: the key of a dot is not the dot's colour`);
		if (m.square !== true) bad.push(`${scheme}: the key of a square is not the square's colour`);
		seen.push(`${scheme}: ${JSON.stringify({ tint: text.tint, tintUnread: text.tintUnread, bold: text.bold, wrong: text.wrong, lost: text.lost, read: text.read, unread: text.unread, up: types.up, plain: types.plain, apart: types.apart, not: types.not, under: types.under, underPlain: types.underPlain })}`);
	}
	expect(bad, `${bad.join('\n')}\n${seen.join('\n')}`).toEqual([]);
});
