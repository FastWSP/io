// The site's pages in a real browser, where a build-time test cannot see: what is laid out, at every width.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync, existsSync } from 'node:fs';
import { pointing } from './pointing.mjs';

// A pointer comes to a thing in more than one step. The first a page hears of a pointer says where it is and not that
// it moved (src/site/pointed.js), so a test that points at a thing on a page just opened comes to it as a pointer does.
const point = async (at) => { await at.hover({ position: { x: 3, y: 3 } }); await at.hover(); };

const json = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const F = json('../../src/data/formulas.json').formulas;
const P = json('../../src/data/people.json').people;
const LIB = json('../../src/data/library.json');
// the algorithms whose docs, or whose module's notes, write a formula of their own, between $$ and $$
const TEX = /\$\$[\s\S]+?\$\$/;
const DOCS_TEX = LIB.capabilities.filter((c) => c.docs.some((d) => TEX.test(d.doc || '')) || TEX.test((LIB.modules[c.module] || {}).doc || '')).map((c) => c.code);
const WIDTHS = [320, 360, 390, 768, 1024, 1366];

// each formula shown, a line of a typeset rule (.f-m) or a docs formula (.tex), as laid out: its size against the size
// the stylesheet gives it, how far the math reaches past its place on either side (0 when it is inside), and how
// much of it, a glyph's line above or below included, the box would have to clip (0 when it holds all of it)
const measure = (page) => page.evaluate(async () => {
	await document.fonts.ready;
	await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
	// a long sum is drawn as several pieces that wrap: each is measured; and each part of a live run's law, which
	// scrolls inside itself when it is wider than its place, so its box alone would never be past it
	return [...document.querySelectorAll('.f-m, .tex, .live-part')].filter((box) => box.offsetParent).map((box) => {
		const ms = [...box.children], b = box.getBoundingClientRect(), m = ms[0];
		const now = parseFloat(getComputedStyle(m).fontSize);
		m.style.fontSize = ''; const full = parseFloat(getComputedStyle(m).fontSize); m.style.fontSize = `${now}px`;
		const past = Math.max(0, ...ms.map((x) => { const r = x.getBoundingClientRect(); return Math.max(b.left - r.left, r.right - b.right); }));
		// a box cuts what stands above or below it only when it clips: one whose overflow shows draws it whole
		const clips = getComputedStyle(box).overflowY === 'visible' ? 0 : box.scrollHeight - box.clientHeight;
		return { kind: box.className, pieces: ms.length, scale: now / full, past, scrolls: box.scrollWidth - box.clientWidth, clips };
	});
});

test('every formula, a typeset rule or the docs\' own, fits its place at every width, set no smaller than 0.7 of its size, cut at no edge', async ({ page }) => {
	// every algorithm's page at every width: the sweep grows with the library, so it has room of its own
	test.setTimeout(240000);
	expect(DOCS_TEX.length, 'some docs write formulas of their own').toBeGreaterThan(0);
	const bad = [];
	for (const code of [...new Set([...Object.keys(F), ...DOCS_TEX])]) {
		await page.goto(`/algorithms/${code.toLowerCase()}/`);
		for (const w of WIDTHS) {
			await page.setViewportSize({ width: w, height: 900 });
			const lines = await measure(page);
			if (F[code]) expect(lines.filter((l) => l.kind === 'f-m').length, `${code} shows its typeset rule`).toBe(F[code].math.length);
			if (DOCS_TEX.includes(code)) expect(lines.some((l) => l.kind === 'tex'), `${code} shows its docs' formula`).toBe(true);
			lines.forEach((l, i) => {
				if (l.past > 0.5 || l.scrolls > 1) bad.push(`${code} ${l.kind} ${i + 1} at ${w} px: ${l.past.toFixed(1)} px past its place`);
				if (l.clips > 0) bad.push(`${code} ${l.kind} ${i + 1} at ${w} px: ${l.clips} px cut above or below`);
				if (l.scale < 0.7 - 1e-6) bad.push(`${code} ${l.kind} ${i + 1} at ${w} px: set at ${l.scale.toFixed(2)} of its size`);
			});
			const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
			if (wide > 0) bad.push(`${code} at ${w} px: the page is ${wide} px wider than the window`);
		}
	}
	// the notebook, every run's law on it, as it is on each page the run is on
	await page.goto('/notebook/');
	for (const w of WIDTHS) {
		await page.setViewportSize({ width: w, height: 900 });
		const laws = (await measure(page)).filter((l) => /live-tex|live-part/.test(l.kind));
		expect(laws.length, 'the notebook sets its runs\' laws').toBeGreaterThan(10);
		laws.forEach((l, i) => {
			if (l.past > 0.5 || l.scrolls > 1) bad.push(`the notebook's ${l.kind} ${i + 1} at ${w} px: ${l.past.toFixed(1)} px past its place`);
			if (l.clips > 0) bad.push(`the notebook's ${l.kind} ${i + 1} at ${w} px: ${l.clips} px cut above or below`);
			if (l.scale < 0.7 - 1e-6) bad.push(`the notebook's ${l.kind} ${i + 1} at ${w} px: set at ${l.scale.toFixed(2)} of its size`);
		});
	}
	expect(bad, bad.join('\n')).toEqual([]);
});

// a subscript or a superscript in running text leaves its line as tall as the others: a line holding one stood taller,
// so a caption's lines stood unevenly apart (SAMPLE-QUANTILE's x₁ ≤ … ≤ xₙ, 42.4 px for two lines of 20, seen in Chrome)
test('a line holding a subscript or a superscript is as tall as the others', async ({ page }) => {
	const bad = [];
	for (const [path, sel] of [['/algorithms/sample-quantile/', '.f-is'], ['/algorithms/span-cover/', '.f-is'], ['/algorithms/stat-information-gain/', '.f-is'], ['/algorithms/vec-int8/', '.live-law']]) {
		await page.goto(path);
		await page.evaluate(() => document.fonts.ready);
		for (const w of [390, 1366]) {
			await page.setViewportSize({ width: w, height: 900 });
			const held = await page.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => e.querySelector('sub, sup')).map((e) => ({ text: e.textContent.slice(0, 40), lines: e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight) })), sel);
			if (!held.length) bad.push(`${path}: no ${sel} holds a subscript or a superscript`);
			for (const x of held) if (Math.abs(x.lines - Math.round(x.lines)) > 0.02) bad.push(`${path} at ${w} px: "${x.text}" is ${x.lines.toFixed(2)} lines tall`);
		}
	}
	expect(bad, bad.join('\n')).toEqual([]);
});

// every prime in a rule or a docs formula, as laid out: U+2032 is drawn high already, so a prime set as a script's small
// tick stood above its letter (GROW-NET2WIDER's W′ₙ, seen in Chrome); set at its letter's size and lowered by a
// superscript's rise (tools/tex.mjs), it stands as TeX's does, its top a little above the letter's and its foot in it
const primes = (t) => (t.replace(/\\text\{[^}]*\}/g, '').match(/'/g) || []).length;
const formulasOf = (c) => [...(F[c.code]?.math || []).map((m) => m.tex), ...c.docs.flatMap((d) => [...(d.doc || '').matchAll(/\$\$([\s\S]+?)\$\$/g)].map((m) => m[1]))];
test('every prime in a formula stands by its letter as TeX sets it: at the letter\'s size, from just above its top into it', async ({ page }) => {
	test.setTimeout(120000);
	const codes = LIB.capabilities.filter((c) => formulasOf(c).some(primes));
	expect(codes.length, 'the formulas carry primes on 25 or more algorithms\' pages').toBeGreaterThanOrEqual(25);
	await page.setViewportSize({ width: 1366, height: 900 });
	const bad = [];
	// each prime shown, against the letter or name it marks: sizes and heights in that letter's size
	const shown = () => page.evaluate(async () => {
		await document.fonts.ready;
		await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
		return [...document.querySelectorAll('mo')].filter((mo) => mo.textContent === '′' && mo.getBoundingClientRect().height > 0).map((mo) => {
			const base = mo.closest('msup, msubsup')?.firstElementChild;
			if (!base) return { base: null };
			const q = mo.getBoundingClientRect(), b = base.getBoundingClientRect(), em = parseFloat(getComputedStyle(base).fontSize);
			return { base: base.textContent, size: parseFloat(getComputedStyle(mo).fontSize) / em, above: (b.top - q.top) / em, into: (q.bottom - b.top) / em };
		});
	});
	const judge = (where, set, written) => {
		if (set.length < written) bad.push(`${where}: ${set.length} primes shown, fewer than the ${written} its rules write`);
		for (const p of set) {
			const at = `${where}'s ${p.base}′`;
			if (p.base === null) { bad.push(`${where}: a prime marks nothing, set outside a script`); continue; }
			if (Math.abs(p.size - 1) > 0.01) bad.push(`${at}: set at ${p.size.toFixed(2)} of its letter's size`);
			if (p.above > 0.3) bad.push(`${at}: its top ${p.above.toFixed(2)} of the letter's size above the letter's`);
			if (p.into < 0.03) bad.push(`${at}: its foot ${(-p.into).toFixed(2)} of the letter's size above the letter, a tick over it`);
		}
	};
	const ruled = (code) => (F[code]?.math || []).reduce((n, m) => n + primes(m.tex), 0);
	for (const c of codes) {
		await page.goto(`/algorithms/${c.code.toLowerCase()}/`);
		judge(c.code, await shown(), ruled(c.code));
	}
	// and on the index, where each card sets its rule a line at a time, fitted to the card
	await page.goto('/algorithms/');
	judge('the index', await shown(), Object.keys(F).reduce((n, code) => n + ruled(code), 0));
	// and where the design and the plays set one: N′(Dx) of §6.2 in its text, the rules the plays show
	for (const at of ['/lld/6-2/', '/play/learn/', '/play/weigh/', '/play/rules/', '/play/squeeze/']) {
		await page.goto(at);
		judge(at, await shown(), 1);
	}
	expect(bad, bad.join('\n')).toEqual([]);
});

// every algorithm's page on a phone: nothing in it, a long name in its docs included, makes the page wider than the
// window (a strip of tabs or a block of code scrolls inside itself)
test('every algorithm\'s page is no wider than a phone\'s window', async ({ page }) => {
	test.setTimeout(240000);
	const bad = [];
	for (const c of LIB.capabilities) {
		await page.goto(`/algorithms/${c.code.toLowerCase()}/`);
		for (const w of [320, 390]) {
			await page.setViewportSize({ width: w, height: 900 });
			const wide = await page.evaluate(async () => { await document.fonts.ready; return document.documentElement.scrollWidth - innerWidth; });
			if (wide > 0) bad.push(`${c.code} at ${w} px: ${wide} px wider than the window`);
		}
	}
	expect(bad, bad.join('\n')).toEqual([]);
});

// "Run it here" on every algorithm's page whose JavaScript a browser can run: the program run in a Worker prints, byte
// for byte, what Node printed when the site was built; on a phone, three of them
test('each algorithm\'s JavaScript example, run here in the browser, prints what Node printed, and says which languages printed the same', async ({ page }, info) => {
	test.setTimeout(300000);
	const { runs } = await import('../../tools/run.mjs');
	const root = new URL('../../', import.meta.url).pathname;
	let slugs = [...runs(root).keys()].sort();
	if (info.project.name === 'phone') slugs = ['stat-cohen-kappa', 'lp-simplex', 'seed-streams'];
	const errors = [], bad = [];
	page.on('pageerror', (e) => errors.push(e.message));
	for (const s of slugs) {
		await page.goto(`/algorithms/${s}/`);
		const box = page.locator('.ed-here');
		await box.locator('.ed-go').click();
		await expect(box).toHaveAttribute('data-done', /ok|bad|error/, { timeout: 30000 });
		const done = await box.getAttribute('data-done');
		const want = readFileSync(new URL(`../../examples/out/${s}.js.txt`, import.meta.url), 'utf8').replace(/\s+$/, '');
		const got = await box.locator('.ed-live code').textContent();
		if (done !== 'ok' || got !== want) { bad.push(`${s}: ${done}, ${await box.locator('.ed-said').textContent()}`); continue; }
		// each language marked as the outputs on the page compare
		for (const [lang, file] of [['python', 'py'], ['rust', 'rs']]) {
			const f = new URL(`../../examples/out/${s}.${file}.txt`, import.meta.url);
			const theirs = existsSync(f) ? readFileSync(f, 'utf8').replace(/\s+$/, '') : null;
			const mark = await box.locator(`.ed-match li[data-lang="${lang}"]`).getAttribute('data-same');
			if (mark !== (theirs === null ? 'none' : theirs === want ? 'same' : 'other')) bad.push(`${s}: ${lang} marked ${mark}`);
		}
	}
	expect(bad, bad.join('\n')).toEqual([]);
	expect(errors).toEqual([]);
});

// the home page runs every program again once its grid is in view: each prints what Node printed, byte for byte; then
// the library's own examples, each holding every assert, as many as it made in Node
test('the home page runs every algorithm\'s JavaScript example again, by itself once in view, each as Node printed it, then the library\'s own examples', async ({ page }) => {
	test.setTimeout(120000);
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	const { runs } = await import('../../tools/run.mjs');
	const n = runs(new URL('../../', import.meta.url).pathname).size;
	await page.goto('/');
	await page.waitForTimeout(400);
	expect(await page.locator('#three').getAttribute('data-done'), 'the programs ran before they were in view').toBeNull();
	await page.locator('#three .th-grid:not(.th-docs)').scrollIntoViewIfNeeded();
	await expect(page.locator('#three')).toHaveAttribute('data-done', 'ok', { timeout: 90000 });
	const counts = json('../../examples/docs/ran.json').asserts, d = Object.keys(counts).length, made = Object.values(counts).reduce((a, b) => a + b, 0);
	expect(d).toBeGreaterThan(100);
	await expect(page.locator('#three')).toHaveAttribute('data-held', String(d));
	await expect(page.locator('#three .th-docs a[data-held="yes"]')).toHaveCount(d);
	await expect(page.locator('#three .th-read')).toContainText(`And the library's own ${d} examples made ${made} asserts here, every one holding, each example as many as in Node.`);
	await expect(page.locator('#three')).toHaveAttribute('data-node', String(n));
	await expect(page.locator('#three .th-grid a[data-ran="same"]')).toHaveCount(n);
	await expect(page.locator('#three .th-read')).toContainText(`All ${n} printed, byte for byte, what Node printed`);
	// a square read by pointer names its algorithm and how it ran
	await point(page.locator('#three .th-grid a[data-s="stat-cohen-kappa"]'));
	await expect(page.locator('#three .th-read')).toContainText('(STAT-COHEN-KAPPA): run here in');
	await expect(page.locator('#three .th-read')).toContainText('Python printed the same bytes; Rust, the same bytes.');
	await page.locator('#three .th-docs a[data-d="lp-simplex"]').hover();
	await expect(page.locator('#three .th-read')).toContainText(`(LP-SIMPLEX), the library's own example: run here in`);
	await expect(page.locator('#three .th-read')).toContainText(`${counts['lp-simplex']} asserts, every one holding, as many as in Node.`);
	expect(errors).toEqual([]);
});

// a doc example that holds but makes one assert more than it made in Node is not taken as holding, nor is one that
// fails an assert: each square says why, and the section says how many did not hold
test('the home page takes a library example as holding only when it makes as many asserts as in Node, every one holding', async ({ page }) => {
	test.setTimeout(120000);
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	const counts = json('../../examples/docs/ran.json').asserts, d = Object.keys(counts).length;
	const served = (s) => readFileSync(new URL(`../../dist/run/docs/${s}.mjs`, import.meta.url), 'utf8');
	await page.route('**/run/docs/lp-simplex.mjs', (r) => r.fulfill({ contentType: 'text/javascript', body: served('lp-simplex').replace(/\n\}\n$/, '\nassert.ok(true);\n}\n') }));
	await page.route('**/run/docs/sym-copy.mjs', (r) => r.fulfill({ contentType: 'text/javascript', body: served('sym-copy').replace('assert.ok(canonical(copy).equals(canonical(xor)));', 'assert.ok(!canonical(copy).equals(canonical(xor)));') }));
	expect(served('sym-copy')).toContain('assert.ok(canonical(copy).equals(canonical(xor)));');
	await page.goto('/');
	await page.locator('#three .th-grid:not(.th-docs)').scrollIntoViewIfNeeded();
	await expect(page.locator('#three')).toHaveAttribute('data-done', 'bad', { timeout: 90000 });
	await expect(page.locator('#three')).toHaveAttribute('data-held', String(d - 2));
	await expect(page.locator('#three .th-docs a[data-held="no"]')).toHaveCount(2);
	await expect(page.locator('#three .th-read')).toContainText(`2 of the library's own ${d} examples did NOT hold here as they held in Node.`);
	await point(page.locator('#three .th-docs a[data-d="lp-simplex"]'));
	await expect(page.locator('#three .th-read')).toContainText(`run here, and NOT as in Node: ${counts['lp-simplex'] + 1} asserts here, ${counts['lp-simplex']} in Node.`);
	await page.locator('#three .th-docs a[data-d="sym-copy"]').hover();
	await expect(page.locator('#three .th-read')).toContainText('run here, and NOT as in Node: assert 2 failed: The expression evaluated to a falsy value');
	expect(errors).toEqual([]);
});

test('the people pages are no wider than the window, from a phone to a laptop', async ({ page }) => {
	// the index, everyone with a photo, and the person with the most co-authors
	const paths = ['/people/', ...Object.values(P).filter((q) => q.photo).map((q) => `/people/${q.slug}/`), '/people/maximilian-lindholz/'];
	const bad = [];
	for (const path of paths) {
		await page.goto(path);
		for (const w of [320, 390, 1366]) {
			await page.setViewportSize({ width: w, height: 900 });
			const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
			if (wide > 0) bad.push(`${path} at ${w} px: ${wide} px wider than the window`);
		}
	}
	expect(bad, bad.join('\n')).toEqual([]);
});

// each algorithm a work is credited in is a chip with its score's pie beside it: a long name wraps inside its chip and
// the pie stays on its right, centred on it, never dropped onto a line of its own (as it was at 360 px until 0.8.10)
test('each credited algorithm\'s score pie stays beside its chip, from a phone to a laptop', async ({ page }) => {
	await page.goto('/people/');
	const n = await page.locator('.credit-algos li').count();
	expect(n).toBeGreaterThanOrEqual(99);
	for (const w of [320, 360, 390, 1366]) {
		await page.setViewportSize({ width: w, height: 900 });
		const bad = await page.locator('.credit-algos li').evaluateAll((lis) => lis.map((li) => {
			const a = li.querySelector('a').getBoundingClientRect(), p = li.querySelector('.pie').getBoundingClientRect();
			return p.left >= a.right && p.right <= li.parentElement.getBoundingClientRect().right + 1 && Math.abs((p.top + p.bottom) / 2 - (a.top + a.bottom) / 2) < 1.5 ? null : li.querySelector('a').textContent;
		}).filter(Boolean));
		expect(bad, `at ${w} px`).toEqual([]);
	}
});

// a work's picture floats beside its credit: the credit's words, its caption last, run at least about as tall as the
// picture, so no picture leaves a band of empty space under a short credit (as a narrow caption under it once did)
test('every work\'s picture stands no taller than its credit\'s words, from a phone to a laptop, drawn at its full size', async ({ page }) => {
	const FIG = json('../../src/data/figures.json').figures;
	const codes = [...new Set(Object.values(FIG).flatMap((f) => LIB.works.find((w) => w.title === f.work).credited))];
	expect(codes.length, 'some algorithms show a picture').toBeGreaterThan(0);
	const bad = [];
	for (const code of codes) {
		await page.goto(`/algorithms/${code.toLowerCase()}/`);
		for (const w of [320, 390, 768, 1024, 1366]) {
			await page.setViewportSize({ width: w, height: 900 });
			const credits = await page.evaluate(async () => {
				const imgs = [...document.querySelectorAll('.credit.has-fig .work-fig img')];
				for (const i of imgs) i.loading = 'eager';
				await Promise.all(imgs.map((i) => i.decode().catch(() => {})));
				return [...document.querySelectorAll('.credit.has-fig')].map((c) => {
					const img = c.querySelector('.work-fig img'), r = img.getBoundingClientRect();
					const last = [...c.children].filter((x) => !x.classList.contains('work-fig')).pop().getBoundingClientRect();
					return { past: r.bottom - last.bottom, natural: img.naturalWidth, cap: !!c.querySelector('.fig-cap') };
				});
			});
			expect(credits.length, `${code} shows a picture`).toBeGreaterThan(0);
			credits.forEach((c, i) => {
				if (c.past > 24) bad.push(`${code} picture ${i + 1} at ${w} px: ${c.past.toFixed(0)} px past its credit's words`);
				if (c.natural !== 384) bad.push(`${code} picture ${i + 1}: drawn ${c.natural} px wide, not 384`);
				if (!c.cap) bad.push(`${code} picture ${i + 1}: no caption`);
			});
		}
	}
	expect(bad, bad.join('\n')).toEqual([]);
});

// how the algorithms stack: the index ordered by level shows each level's group with its own algorithms, keeps the
// order in its address, and a link to a level (each algorithm's page has one) opens the index on it
test('the algorithms ordered by level: each in its level\'s group, the order kept in the address, a level\'s link landing on it', async ({ page }) => {
	const at = (k) => LIB.capabilities.filter((c) => c.level === k).map((c) => c.code.toLowerCase());
	const top = Math.max(...LIB.capabilities.map((c) => c.level));
	await page.goto('/algorithms/');
	await expect(page.locator('#levels')).toBeHidden();
	await page.selectOption('#sort', 'level');
	await expect(page.locator('#levels')).toBeVisible();
	await expect(page.locator('#groups')).toBeHidden();
	await expect(page).toHaveURL(/[?&]order=level\b/);
	for (let k = 0; k <= top; k++) {
		const hrefs = await page.locator(`#levels .group[data-level="${k}"] .acard a.acard-name`).evaluateAll((as) => as.map((a) => a.getAttribute('href').split('/')[2]));
		expect(hrefs, `level ${k}`).toEqual(at(k));
	}
	// a find narrows the levels and hides a level left empty
	await page.fill('#q', 'socket-reader');
	await expect(page.locator(`#levels .group[data-level="${top}"]`)).toBeVisible();
	await expect(page.locator('#levels .group[data-level="0"]')).toBeHidden();
	await page.selectOption('#sort', 'stratum');
	await expect(page).not.toHaveURL(/order=/);
	// the link each algorithm's page gives to its level
	const c = LIB.capabilities.find((x) => x.level === 3);
	await page.goto(`/algorithms/${c.code.toLowerCase()}/`);
	await page.locator('#stack .note a', { hasText: 'by level' }).click();
	await expect(page).toHaveURL(/\/algorithms\/\?order=level#level-3$/);
	await expect(page.locator('#sort')).toHaveValue('level');
	await expect(page.locator('#level-3')).toBeInViewport();
	await expect(page.locator(`#levels .group[data-level="3"] .acard a.acard-name[href="/algorithms/${c.code.toLowerCase()}/"]`)).toBeVisible();
});

// the index ordered by release: each release that brought an algorithm has its group, the newest first, with its own
// algorithms and no other; a find hides a release left with nothing; the record's row of a release opens the index on
// its group, its heading clear of the header; and at every width a group's heading and line stay inside the screen
test('the algorithms ordered by release: each in the group of the release it arrived in, the newest first, the record\'s row of a release landing on its group', async ({ page }) => {
	const W = json('../../src/data/wspds.json');
	const arrived = {};
	for (const r of W.releases) for (const x of r.scores) arrived[x.code] ??= r.version;
	const of = (v) => LIB.capabilities.filter((c) => arrived[c.code] === v).map((c) => c.code.toLowerCase());
	const brought = W.releases.map((r) => r.version).reverse().filter((v) => of(v).length);
	const first = W.releases[0].version;
	const groupsShown = () => page.locator('#releases .group').evaluateAll((gs) => gs.filter((g) => !g.hidden).map((g) => [g.dataset.release, [...g.querySelectorAll('.acard:not([hidden]) a.acard-name')].map((a) => a.getAttribute('href').split('/')[2])]));
	await page.goto('/algorithms/');
	await expect(page.locator('#releases')).toBeHidden();
	await page.selectOption('#sort', 'release');
	await expect(page.locator('#releases')).toBeVisible();
	await expect(page.locator('#groups')).toBeHidden();
	await expect(page.locator('#levels')).toBeHidden();
	await expect(page.locator('#flat')).toBeHidden();
	await expect(page).toHaveURL(/[?&]order=release\b/);
	// every release that brought one, the newest first, each with its own in the index's order
	const shown = await groupsShown();
	expect(shown.map((g) => g[0])).toEqual(brought);
	for (const [v, hrefs] of shown) expect(hrefs, 'release ' + v).toEqual(of(v));
	expect(shown.reduce((n, g) => n + g[1].length, 0)).toBe(LIB.capabilities.length);
	// and in that order down the page: each group under the one before it
	const tops = await page.locator('#releases .group').evaluateAll((gs) => gs.map((g) => g.getBoundingClientRect().top));
	expect(tops.every((t, i) => i === 0 || t > tops[i - 1]), 'the groups do not stand one under another').toBe(true);
	// a find narrows the releases: the groups left are those of the cards left, and the first release's is gone
	const one = LIB.capabilities.find((c) => arrived[c.code] !== first && c.code === 'LEX-PUNKT');
	await page.fill('#q', 'kiss');
	const found = await groupsShown();
	expect(found.length).toBeGreaterThan(0);
	expect(found.map((g) => g[0])).toContain(arrived[one.code]);
	for (const [v, hrefs] of found) { expect(hrefs.length, 'release ' + v + ' is shown with nothing in it').toBeGreaterThan(0); for (const h of hrefs) expect(of(v)).toContain(h); }
	await expect(page.locator('#releases .group[data-release="' + first + '"]')).toBeHidden();
	await page.fill('#q', '');
	// from the releases straight to a flat order, back, and to another grouping: the cards stand where the order says
	// and nowhere else, and the releases are shown under no other order
	await page.selectOption('#sort', 'name');
	await expect(page.locator('#flat')).toBeVisible();
	await expect(page.locator('#releases'), 'the releases stay on under a flat order').toBeHidden();
	expect(await page.locator('#releases .acard').count()).toBe(0);
	await page.selectOption('#sort', 'release');
	await expect(page.locator('#releases')).toBeVisible();
	await expect(page.locator('#flat')).toBeHidden();
	expect(await page.locator('#releases .acard').count()).toBe(LIB.capabilities.length);
	expect(await page.locator('#flat .acard').count()).toBe(0);
	await page.selectOption('#sort', 'level');
	await expect(page.locator('#releases'), 'the releases stay on under the levels').toBeHidden();
	await expect(page.locator('#levels')).toBeVisible();
	expect(await page.locator('#releases .acard').count()).toBe(0);
	await page.selectOption('#sort', 'release');
	await expect(page.locator('#levels')).toBeHidden();
	expect(await page.locator('#releases .acard').count()).toBe(LIB.capabilities.length);
	// the order is kept in the address: the page opened on it again is ordered by release
	await page.reload();
	await expect(page.locator('#sort')).toHaveValue('release');
	await expect(page.locator('#releases')).toBeVisible();
	await page.selectOption('#sort', 'stratum');
	await expect(page).not.toHaveURL(/order=/);
	// the record's row of a release leads to its group, by the words that say what arrived in it
	const v = arrived[one.code];
	await page.goto('/wspds/');
	await page.locator('tr[id="fastwsp-' + v + '"] a', { hasText: 'added' }).click();
	await expect(page).toHaveURL(new RegExp('/algorithms/\\?order=release#release-' + v.replace(/\./g, '\\.') + '$'));
	await expect(page.locator('#sort')).toHaveValue('release');
	const head = page.locator('[id="release-' + v + '"]');
	await expect(head).toBeInViewport();
	await expect(head).toHaveText(new RegExp('^Release ' + v.replace(/\./g, '\\.') + ' \\d{4}-\\d\\d-\\d\\d · one algorithm$'));
	// clear of the header that stays at the top
	const clear = await page.evaluate((id) => document.getElementById(id).getBoundingClientRect().top - document.querySelector('.site-head, body > header').getBoundingClientRect().bottom, 'release-' + v);
	expect(clear, 'the heading stands under the header').toBeGreaterThanOrEqual(0);
	await expect(page.locator('#releases .group[data-release="' + v + '"] .acard a.acard-name[href="/algorithms/' + one.code.toLowerCase() + '/"]')).toBeVisible();
	// and the group's heading leads back to the record's row
	await expect(head.locator('a')).toHaveAttribute('href', '/wspds/#fastwsp-' + v);
	// at every width: nothing of the page past the screen, each heading and each line inside it
	for (const w of WIDTHS) {
		await page.setViewportSize({ width: w, height: 800 });
		const out = await page.evaluate(() => {
			const vw = document.documentElement.clientWidth, bad = [];
			if (document.documentElement.scrollWidth > vw) bad.push('the page is ' + document.documentElement.scrollWidth + ' wide');
			for (const el of document.querySelectorAll('#releases .group:not([hidden]) h2, #releases .group:not([hidden]) .group-note, #releases .levels-lede')) { const r = el.getBoundingClientRect(); if (r.left < 0 || r.right > vw + 0.5) bad.push(el.textContent.slice(0, 40) + ' reaches ' + Math.round(r.right)); }
			return bad;
		});
		expect(out, 'at ' + w + ': ' + out.join('; ')).toEqual([]);
	}
});

// an algorithm's layers by the release each arrived in: at every width each release stands beside the layers that
// arrived in it, none reaching past the row; and a release's link lands on that release's row of the record, clear of
// the header, where the row names what arrived
test('an algorithm\'s layers stand by the release each arrived in, at every width, and a release\'s link lands on its row of the record', async ({ page }) => {
	const size = page.viewportSize();
	for (const w of WIDTHS) {
		await page.setViewportSize({ width: w, height: 800 });
		await page.goto('/algorithms/lex-punkt-token/');
		await expect(page.locator('#stack .stack-rel dt', { hasText: 'In the library' })).toHaveCount(1);
		await expect(page.locator('#stack .st-in')).toHaveText('since fastwsp 0.8.19');
		const rows = await page.locator('#stack .st-laid li').evaluateAll((lis) => lis.map((li) => {
			const v = li.querySelector('.st-v').getBoundingClientRect(), box = li.getBoundingClientRect(), dd = li.closest('dd').getBoundingClientRect();
			const chips = [...li.querySelectorAll('.st-chips .st')].map((c) => c.getBoundingClientRect());
			return { v: li.querySelector('.st-v').textContent, n: chips.length, beside: chips.every((c) => c.left >= v.right && c.right <= dd.right + 0.5 && c.width > 40), level: Math.abs(chips[0].top - v.top) < 12, inside: box.left >= dd.left - 0.5 && box.right <= dd.right + 0.5, tall: v.height };
		}));
		// what the record has of this algorithm's layers, pinned here: two that came with the first release, then one a release
		expect(rows.map((r) => [r.v, r.n]), `${w} px: the releases, and how many layers arrived in each`).toEqual([['0.1.0', 2], ['0.6.4', 1], ['0.6.5', 1], ['0.8.17', 1], ['0.8.18', 1], ['0.8.19', 1]]);
		for (const r of rows) expect([r.beside, r.level, r.inside, r.tall >= 20], `${w} px, fastwsp ${r.v}: its layers stand beside it, level with it, inside the row, the release tall enough to press`).toEqual([true, true, true, true]);
		expect(await page.locator('#stack .st-laid .st.self').count(), `${w} px: this one, once`).toBe(1);
		// the earliest release is the first of the list, and each stands under the one before it
		const tops = await page.locator('#stack .st-laid li').evaluateAll((lis) => lis.map((li) => li.getBoundingClientRect().top));
		expect(tops.every((y, i) => i === 0 || y > tops[i - 1]), `${w} px: one release under another`).toBe(true);
	}
	await page.setViewportSize(size);
	await page.goto('/algorithms/lex-punkt-token/');
	await page.locator('#stack .st-laid .st-v', { hasText: '0.8.17' }).click();
	await expect(page).toHaveURL(/\/wspds\/#fastwsp-0\.8\.17$/);
	const row = page.locator('tr[id="fastwsp-0.8.17"]');
	await expect(row).toBeInViewport();
	const [top, head] = await page.evaluate(() => [document.getElementById('fastwsp-0.8.17').getBoundingClientRect().top, document.querySelector('.site-head').getBoundingClientRect().bottom]);
	expect(top, 'the row stands under the header, not behind it').toBeGreaterThanOrEqual(head);
	await expect(row.locator('th')).toHaveText('0.8.17');
	await expect(row).toContainText('1 added (LEX-PUNKT)');
	expect(await row.locator('a[href="/algorithms/lex-punkt/"]').count()).toBe(1);
	// an algorithm that rests on nothing says its release and lays no layers
	await page.goto('/algorithms/num-rational/');
	await expect(page.locator('#stack .st-in')).toHaveText('since fastwsp 0.1.0, the first release published');
	await expect(page.locator('#stack .st-laid')).toHaveCount(0);
});

// an algorithm's card in the index: every line of its rule fitted to the card at every width (set no smaller than 0.6
// of its size, scrolling inside itself only when set that small, never past the card); ‹ and › step through the lines,
// one showing at a time, and the card keeps its height; the card opens its page, and its people and its level open
// theirs
test('each card in the index shows its rule a line at a time, fitted to the card at every width, and opens its page, its people and its level', async ({ page }) => {
	const all = Object.values(F).reduce((n, f) => n + f.math.length, 0);
	await page.goto('/algorithms/');
	const bad = [];
	for (const w of WIDTHS) {
		await page.setViewportSize({ width: w, height: 900 });
		const lines = await page.evaluate(async () => {
			await document.fonts.ready;
			await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
			return [...document.querySelectorAll('.acard.ix .ac-lines > li')].map((li) => {
				const card = li.closest('.acard'), box = li.querySelector('.f-m'), ms = [...box.children], m = ms[0];
				const b = box.getBoundingClientRect(), k = card.getBoundingClientRect();
				const now = parseFloat(getComputedStyle(m).fontSize);
				m.style.fontSize = ''; const full = parseFloat(getComputedStyle(m).fontSize); m.style.fontSize = `${now}px`;
				const past = Math.max(0, ...ms.map((x) => { const r = x.getBoundingClientRect(); return Math.max(b.left - r.left, r.right - b.right); }));
				return { code: card.querySelector('.acard-meta code').textContent, scale: now / full, past, scrolls: box.scrollWidth - box.clientWidth, out: Math.max(k.left - b.left, b.right - k.right), clips: box.scrollHeight - box.clientHeight };
			});
		});
		expect(lines.length, `at ${w} px, the cards carry every line of every rule`).toBe(all);
		lines.forEach((l) => {
			const least = l.scale < 0.6 + 0.01;
			if (l.scale < 0.6 - 1e-6) bad.push(`${l.code} at ${w} px: a line set at ${l.scale.toFixed(2)} of its size`);
			if ((l.past > 0.5 || l.scrolls > 1) && !least) bad.push(`${l.code} at ${w} px: a line ${l.past.toFixed(1)} px past its place, set at ${l.scale.toFixed(2)}, which is not as small as it may be`);
			if (l.out > 0.5) bad.push(`${l.code} at ${w} px: a line's box ${l.out.toFixed(1)} px past its card`);
			if (l.clips > 0) bad.push(`${l.code} at ${w} px: a line cut ${l.clips} px above or below`);
		});
		const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
		if (wide > 0) bad.push(`the index at ${w} px is ${wide} px wider than the window`);
	}
	expect(bad, bad.join('\n')).toEqual([]);
	// stepping through a rule of three lines, and round again
	await page.setViewportSize({ width: 1366, height: 900 });
	const code = 'NUM-RATIONAL', n = F[code].math.length, slug = code.toLowerCase();
	const card = page.locator('.acard.ix', { has: page.locator(`a.acard-name[href="/algorithms/${slug}/"]`) });
	const line = (k) => card.locator('.ac-lines > li').nth(k);
	await card.scrollIntoViewIfNeeded();
	await expect(card.locator('.ac-step')).toBeVisible();
	await expect(card.locator('.ac-at')).toHaveText(`1 of ${n}`);
	const tall = (await card.boundingBox()).height;
	for (let k = 1; k <= n; k++) {
		await card.locator('.ac-next').click();
		const at = k % n;
		await expect(card.locator('.ac-at')).toHaveText(`${at + 1} of ${n}`);
		for (let j = 0; j < n; j++) await (j === at ? expect(line(j)).toBeVisible() : expect(line(j)).toBeHidden());
		await expect(line(at).locator('.ac-is')).toHaveText(F[code].math[at].is);
		expect(Math.abs((await card.boundingBox()).height - tall), 'the card changed its height').toBeLessThan(1);
	}
	await card.locator('.ac-prev').click();
	await expect(card.locator('.ac-at')).toHaveText(`${n} of ${n}`);
	await expect(line(n - 1)).toBeVisible();
	// the card's level opens the map of all of them on its box
	await card.locator('.ac-lv').click();
	await expect(page).toHaveURL(new RegExp(`/algorithms/stack/#${slug}$`));
	await expect(page.locator(`#${slug}`)).toBeInViewport();
	// anywhere on the card that is not its own link opens the algorithm's page
	await page.goto('/algorithms/');
	const box = await card.boundingBox();
	await page.mouse.click(box.x + box.width - 6, box.y + box.height - 6);
	await expect(page).toHaveURL(new RegExp(`/algorithms/${slug}/$`));
	// a card's people open the people page on them
	await page.goto('/algorithms/');
	const made = LIB.capabilities.find((c) => c.code === 'NUM-INTERVAL');
	const who = page.locator('.acard.ix', { has: page.locator('a.acard-name[href="/algorithms/num-interval/"]') }).locator('a.who').first();
	const id = (await who.getAttribute('href')).split('#')[1];
	expect(made.works.length, 'the interval has its people').toBeGreaterThan(0);
	await who.click();
	await expect(page).toHaveURL(new RegExp(`/people/#${id}$`));
	await expect(page.locator(`[id="${id}"]`)).toBeInViewport();
});

// the list of every algorithm beside each algorithm's page: a name a line or two at full width (a class of the same
// name elsewhere once squeezed it to a word a line), and a find by every word typed, in any order
test('beside each algorithm, the list of all of them reads at its full width and finds by every word typed', async ({ page }) => {
	const n = LIB.capabilities.length;
	await page.goto('/algorithms/stat-two-way-anova/');
	const sw = page.locator('details.sw');
	if (!(await sw.evaluate((d) => d.open))) await page.locator('details.sw > summary').click();
	const box = await page.locator('aside.switcher').boundingBox();
	const widths = await page.locator('.sw li a').evaluateAll((as) => as.map((a) => a.getBoundingClientRect().width));
	expect(Math.min(...widths), 'a name squeezed').toBeGreaterThan(Math.min(140, box.width * 0.4));
	const cur = await page.locator('.sw li a[aria-current="page"]').boundingBox();
	expect(cur.height, 'the open one takes more than three lines').toBeLessThan(64);
	const q = page.locator('.sw-q');
	await q.fill('1980 porter');
	await expect(page.locator('.sw li:not([hidden]) a').first()).toHaveAttribute('href', '/algorithms/lex-porter/');
	await expect(page.locator('.sw-n')).toContainText(new RegExp(`^\\d+ of ${n}:`));
	await q.press('ArrowDown');
	await expect(page.locator('.sw li:not([hidden]) a').first()).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(q).toBeFocused();
	await q.fill('porter zzz');
	await expect(page.locator('.sw li:not([hidden])')).toHaveCount(0);
	await expect(page.locator('.sw-n')).toContainText('No algorithm has all those words');
	await q.press('Escape');
	await expect(q).toHaveValue('');
	await expect(page.locator('.sw li:not([hidden])')).toHaveCount(n);
	await expect(page.locator('.sw-n')).toBeHidden();
	await q.fill('porter');
	await q.press('Enter');
	await expect(page).toHaveURL(/\/algorithms\/lex-porter\/$/);
});

// the home page's tool: the Worker prints what the same pipeline gives in Node (and lab-check holds that Python and
// Rust print it too), keeps its vectors in OPFS and reads them back the same, and redraws its programs for the
// visitor's own question and slots
test('the home page runs your text through fastwsp in a Worker, and prints what Node, Python and Rust print', async ({ page }) => {
	const fw = await import('@fastwsp/fastwsp');
	const home = await import('../../src/text/text.js');
	const rules = { splitter: readFileSync(new URL('../../public/text/lex-splitter.txt', import.meta.url), 'utf8'), porter: readFileSync(new URL('../../public/text/lex-porter-1980.txt', import.meta.url), 'utf8') };
	const want = (text, question, slots) => home.lines(home.run(fw, rules, { text, question, slots })).join('\n');
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/');
	// by itself, once the page is idle: the sample
	await expect(page.locator('#try-lines')).toHaveText(want(home.SAMPLE, home.QUESTION, 256), { timeout: 20000 });
	await expect(page.locator('#try-status')).toContainText('read them back the same');
	await expect(page.locator('#try-steps li')).toHaveCount(5);
	await expect(page.locator('#try-rank li').first()).toContainText('two machines always agree');
	expect(await page.locator('#try-array').evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return n; })).toBeGreaterThan(0);
	// a text of its own, another question and 64 slots: the same lines as Node, and the programs say them
	const text = 'Ships sail from the harbour at dawn. The harbour is quiet at night.\n\nTrains leave the station every hour. A ship is not a train.';
	await page.fill('#try-text', text);
	await page.fill('#try-q', 'When do ships leave the harbour?');
	await page.selectOption('#try-slots', '64');
	await page.click('#try-go');
	await expect(page.locator('#try-lines')).toHaveText(want(text, 'When do ships leave the harbour?', 64), { timeout: 20000 });
	await expect(page.locator('#try-code #ed-p-python code')).toContainText('"When do ships leave the harbour?"');
	await expect(page.locator('#try-code #ed-p-rust code')).toContainText('Int8Vectors::from_sparse(64, &rows)');
	// a large text: 1,600 sentences, the array drawn for the first 400
	const big = Array.from({ length: 200 }, () => home.SAMPLE).join('\n\n');
	await page.fill('#try-text', big);
	await page.click('#try-go');
	await expect(page.locator('#try-lines')).toHaveText(want(big, 'When do ships leave the harbour?', 64), { timeout: 30000 });
	await expect(page.locator('#try-array-cap')).toContainText('The first 400 rows are drawn.');
	// nothing to run
	await page.fill('#try-text', '. . .');
	await page.click('#try-go');
	await expect(page.locator('#try-status')).toHaveText('Stopped: the text has no word in it.', { timeout: 20000 });
	await page.fill('#try-text', '   ');
	await page.click('#try-go');
	await expect(page.locator('#try-status')).toHaveText('Paste a text first.');
	expect(errors).toEqual([]);
});

// the map of how an algorithm stacks, on its page: a box lit and named by the pointer or by focus, and chosen by a
// click or Enter, the map moving onto it and a bar leading to its page or back
test('an algorithm\'s map of how it stacks lights a box\'s paths and moves onto the box chosen, by pointer and by keys', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/algorithms/net-value/#stack');
	const fig = page.locator('figure.sx');
	await expect(fig).toHaveAttribute('data-centre', 'NET-VALUE');
	await expect(fig.locator('.sx-node.self')).toHaveAttribute('data-code', 'NET-VALUE');
	await expect(fig.locator('.sx-bar')).toBeHidden();
	const rat = fig.locator('.sx-node[data-code="NUM-RATIONAL"]');
	await point(rat);
	await expect(fig.locator('.sx-say')).toContainText('NUM-RATIONAL: Exact rationals. Level 0');
	// the stylesheet lights its chain, all resting on it, and sets the rest faint
	await expect(fig.locator('.sx-node[data-code="SEED-STREAMS"]')).toHaveCSS('opacity', '0.3');
	await expect(rat).toHaveCSS('opacity', '1');
	await expect(fig.locator('.sx-node[data-code="NET-VALUE"]')).toHaveCSS('opacity', '1');
	await expect(fig.locator('.sx-net.c-NUM-RATIONAL path').first()).toHaveCSS('stroke-width', '2px');
	await rat.click();
	await expect(fig).toHaveAttribute('data-centre', 'NUM-RATIONAL');
	await expect(fig.locator('.sx-node.self')).toHaveAttribute('data-code', 'NUM-RATIONAL');
	await expect(fig.locator('.sx-bar')).toBeVisible();
	await expect(fig.locator('.sx-open')).toHaveAttribute('href', '/algorithms/num-rational/#stack');
	await expect(fig.locator('.sx-node[data-code="NET-VALUE"]')).toHaveClass(/over/);
	await fig.locator('.sx-home').click();
	await expect(fig).toHaveAttribute('data-centre', 'NET-VALUE');
	await expect(fig.locator('.sx-bar')).toBeHidden();
	// by keys: a box takes focus, is named, and Enter moves the map onto it. The pointer leaves the map first: the map
	// redrawn round its home sets a box under a pointer at rest, and Chrome lights it by pointer as the box takes focus
	await page.mouse.move(0, 0);
	await fig.locator('.sx-node[data-code="SEED-STREAMS"]').focus();
	await expect(fig.locator('.sx-say')).toContainText('SEED-STREAMS:');
	await page.keyboard.press('Enter');
	await expect(fig).toHaveAttribute('data-centre', 'SEED-STREAMS');
	await expect(fig.locator('.sx-node[data-code="SEED-STREAMS"]')).toBeFocused();
	expect(errors).toEqual([]);
});

// a map of how algorithms stack, where no script runs for it (under a part of the design, here PageRank's, a page
// that holds still under the pointer): a box pointed at, or reached by
// the keyboard, lights its chain by the stylesheet alone, every box and line the drawing marks as on it at full strength
// and in colour, the rest faint; nothing moves for a reader who asks for no motion
test('a map of how algorithms stack lights the chain of the box pointed at or reached by keys, by the stylesheet alone', async ({ page }) => {
	await page.goto('/lld/6-34/');
	const map = page.locator('figure.stack-map').first();
	await map.scrollIntoViewIfNeeded();
	const codes = await map.locator('.sx-node').evaluateAll((bs) => bs.map((b) => b.dataset.code));
	const onOf = (x) => map.locator(`.sx-node.c-${x}`).evaluateAll((bs) => bs.map((b) => b.dataset.code));
	// a box whose chain leaves some out, so that the faint can be seen
	let x = null, on = [];
	for (const c of codes) { on = await onOf(c); if (on.length < codes.length) { x = c; break; } }
	expect(x, 'every box on the map is on every chain').not.toBeNull();
	const lit = async (c, chain) => {
		for (const y of codes) await expect(map.locator(`.sx-node[data-code="${y}"]`)).toHaveCSS('opacity', chain.includes(y) ? '1' : '0.3');
		const nets = map.locator('.sx-net');
		for (let i = 0; i < await nets.count(); i++) {
			const n = nets.nth(i), lights = (await n.getAttribute('class')).split(' ').includes(`c-${c}`);
			await expect(n).toHaveCSS('opacity', lights ? '1' : '0.3');
			await expect(n.locator('path')).toHaveCSS('stroke-width', lights ? '2px' : '1.25px');
		}
	};
	await map.locator(`.sx-node[data-code="${x}"]`).hover();
	await lit(x, on);
	await page.mouse.move(0, 0);
	for (const y of codes) await expect(map.locator(`.sx-node[data-code="${y}"]`)).toHaveCSS('opacity', '1');
	// by keys: the box after the first, reached by Tab
	await map.locator('.sx-node').first().focus();
	await page.keyboard.press('Tab');
	const k = codes[1];
	await expect(map.locator(`.sx-node[data-code="${k}"]`)).toBeFocused();
	await lit(k, await onOf(k));
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await expect(map.locator('.sx-net').first()).toHaveCSS('transition-duration', '0s');
	await expect(map.locator('.sx-node').first()).toHaveCSS('transition-duration', '0s');
});

// all the algorithms on one map: a link to a box's id opens the map on it, its chain lit and the rest faint; the find box
// marks every box whose code or name holds what is typed, Enter takes the reader to each in turn, lit, and Escape comes
// back; the page itself is never wider than the window, the map scrolling inside its own frame
test('the map of all the algorithms opens on a box a link names, and finds a box by its code or name, its chain lit', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	const box = (c) => page.locator(`.sa-svg .sx-node[data-code="${c}"]`);
	await page.goto('/algorithms/stack/#rank-pagerank');
	await expect(box('RANK-PAGERANK')).toBeFocused();
	await expect(box('RANK-PAGERANK')).toBeInViewport();
	await expect(box('NUM-INTERVAL')).toHaveCSS('opacity', '1');
	await expect(box('NUM-RATIONAL')).toHaveCSS('opacity', '1');
	await expect(box('SOCKET-READER')).toHaveCSS('opacity', '0.3');
	await expect(page.locator('.sa-say')).toContainText('RANK-PAGERANK: Personalised PageRank');
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
	// found by name: one box, gone to and lit
	const q = page.locator('#sa-q');
	await expect(q).toBeVisible();
	await q.fill('bm25');
	await expect(page.locator('.sa-hits')).toHaveText('1 found: Enter goes to it');
	await expect(page.locator('.sa-svg .sx-node.found')).toHaveCount(1);
	await q.press('Enter');
	await expect(box('RANK-BM25')).toBeFocused();
	await expect(box('RANK-BM25')).toBeInViewport();
	await expect(box('NUM-LOG2-FIXED')).toHaveCSS('opacity', '1');
	await expect(box('RANK-PAGERANK')).toHaveCSS('opacity', '0.3');
	await page.keyboard.press('Escape');
	await expect(q).toBeFocused();
	// found by code: several, each in turn
	await q.fill('rank-');
	const n = await page.locator('.sa-svg .sx-node.found').count();
	expect(n).toBe(LIB.capabilities.filter((c) => c.code.startsWith('RANK-') || c.name.toLowerCase().includes('rank-')).length);
	await q.press('Enter');
	const first = await page.evaluate(() => document.activeElement.dataset.code);
	await page.keyboard.press('Escape');
	await q.press('Enter');
	const second = await page.evaluate(() => document.activeElement.dataset.code);
	expect(first).toMatch(/^RANK-/);
	expect(second).toMatch(/^RANK-/);
	expect(second).not.toBe(first);
	expect(errors).toEqual([]);
});

// every box a map of how algorithms stack can draw, set as the drawing sets it (src/site/stack-layout.js) in the page's
// own fonts: each algorithm's box, and each floor any algorithm's page draws, its code, name and band and score each
// inside its frame with room to spare, and none over another
test('every box on a map of how algorithms stack holds its words: its code, its name, its band and score, floors too', async ({ page }) => {
	const S = await import('../../src/site/stack-layout.js');
	const by = Object.fromEntries(LIB.capabilities.map((c) => [c.code, c]));
	const { around } = S.stackAround(by), all = [];
	for (const c of LIB.capabilities) all.push({ code: c.code, p: { w: S.BOX.W, h: S.BOX.H, floor: false } });
	const floors = new Set();
	for (const c of LIB.capabilities) {
		const v = around(c.code), s = S.scaffold(by, v.all, v.edges);
		for (const [code, p] of s.place) if (p.floor && !floors.has(`${code} ${p.w}`)) { floors.add(`${code} ${p.w}`); all.push({ code, p }); }
	}
	expect(floors.size, 'no page draws a floor').toBeGreaterThan(5);
	let y = 0;
	const svg = all.map(({ code, p }) => { const g = `<g class="sx-node" data-code="${code}" data-floor="${p.floor}" transform="translate(0 ${y})">${S.boxInner(by, code, p)}</g>`; y += p.h + 10; return g; }).join('');
	await page.goto('/algorithms/');
	const bad = await page.evaluate(async ([markup, H, W]) => {
		await document.fonts.ready;
		const host = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		host.setAttribute('class', 'scaf'); host.setAttribute('width', W); host.setAttribute('height', H);
		host.innerHTML = markup;
		document.querySelector('main').append(host);
		const out = [];
		for (const g of host.querySelectorAll('.sx-node')) {
			const r = g.querySelector('rect').getBBox(), t = [...g.querySelectorAll('text')].map((e) => ({ cls: e.getAttribute('class'), b: e.getBBox() }));
			for (const { cls, b } of t) if (b.x < r.x + 5 || b.x + b.width > r.x + r.width - 5 || b.y < r.y + 2 || b.y + b.height > r.y + r.height - 2) out.push(`${g.dataset.code}${g.dataset.floor === 'true' ? ' (floor)' : ''}: its ${cls} leaves its frame`);
			for (const p of t) for (const q of t) if (p !== q && p.b.x < q.b.x + q.b.width && q.b.x < p.b.x + p.b.width && p.b.y < q.b.y + q.b.height - 1 && q.b.y < p.b.y + p.b.height - 1) out.push(`${g.dataset.code}: its ${p.cls} runs into its ${q.cls}`);
			const dot = g.querySelector('circle'), band = t.find((x) => x.cls === 'sx-band');
			if (dot && band) { const c = dot.getBBox(); if (c.x + c.width > band.b.x - 2 || c.x < r.x + 4) out.push(`${g.dataset.code}: its band's dot runs into its band`); }
		}
		host.remove();
		return [...new Set(out)];
	}, [svg, y, Math.max(...all.map((a) => a.p.w))]);
	expect(bad).toEqual([]);
});

// a run on the page of the algorithm it is about: the same run as in the notebook, its button on that page, and that
// algorithm ringed in the run's map of how it stacks
test('an algorithm\'s page runs the notebook\'s run about it: the linear program, every answer certified', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/algorithms/lp-simplex/');
	await page.locator('.algo-tabs a[href="#run"]').click();
	await expect(page.locator('#run-h')).toBeInViewport();
	await expect(page.locator('#run-lp .sm-node.here')).toHaveAttribute('data-code', 'LP-SIMPLEX');
	await page.locator('#run-lp .live-go').click();
	await expect(page.locator('#run-lp')).toHaveAttribute('data-done', 'ok', { timeout: 30000 });
	await expect(page.locator('#run-lp')).toHaveAttribute('data-checked', '360');
	await expect(page.locator('#run-lp .pl-region')).toHaveCount(1);
	expect(errors).toEqual([]);
});

// the home page's agreement tool: two people's labels, counted in a Worker, give the lines Node gives from the same
// reading (and lab-check holds that Python and Rust print them too); the table drawn is the count, and labels.tsv is
// what the programs read
test('the home page counts two people\'s labels in a Worker: kappa and pi exact, as Node, Python and Rust give them', async ({ page }) => {
	const fw = await import('@fastwsp/fastwsp');
	const ag = await import('../../src/text/agree.js');
	const want = (text, named = true) => ag.lines(ag.run(fw, ag.read(text, { named }))).join('\n');
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/');
	// by itself, once the page is idle: the sample
	await expect(page.locator('#ag-lines')).toHaveText(want(ag.SAMPLE), { timeout: 20000 });
	const r = ag.run(fw, ag.read(ag.SAMPLE));
	await expect(page.locator('.ag-facts')).toHaveAttribute('data-kappa', r.kappa);
	await expect(page.locator('.ag-facts')).toHaveAttribute('data-pi', r.pi);
	await expect(page.locator('#ag-svg .ag-cell')).toHaveCount(r.names.length ** 2);
	await expect(page.locator('#ag-svg .ag-same text')).toHaveText(r.names.map((_, i) => String(r.table[i][i])));
	await expect(page.locator('#ag-cap')).toContainText(`${r.agreed} items of ${r.items}`);
	// a paste of its own, with commas, quotes, spaces and no line of names
	const mine = 'yes, yes\n"no" ,maybe\nmaybe,  no\n\nyes,yes\nno, no\nmaybe,maybe\nyes,no\n';
	await page.fill('#ag-text', mine);
	await page.uncheck('#ag-named');
	await page.click('#ag-go');
	await expect(page.locator('#ag-lines')).toHaveText(want(mine, false), { timeout: 20000 });
	await expect(page.locator('#ag-cap')).toContainText('a row for each kind first chose');
	// labels.tsv: what the programs read
	await page.locator('#ag-code summary').click();
	const [file] = await Promise.all([page.waitForEvent('download'), page.click('#ag-dl')]);
	expect(readFileSync(await file.path(), 'utf8')).toBe(ag.tsv(ag.read(mine, { named: false })));
	// one kind only: refused, with the reason
	await page.fill('#ag-text', 'a,a\na,a\n');
	await page.click('#ag-go');
	await expect(page.locator('#ag-status')).toContainText('Stopped: every item is “a” to both people', { timeout: 20000 });
	await expect(page.locator('#ag-figure')).toBeHidden();
	await page.fill('#ag-text', '  ');
	await page.click('#ag-go');
	await expect(page.locator('#ag-status')).toHaveText('Paste two columns of labels first.');
	expect(errors).toEqual([]);
});

// the notebook's live runs, each in Workers, on the package the site pins: every law each run checks holds, and the
// sizes its words give are the sizes it ran
// the home page's second tool: a text of any size, read by a Worker a megabyte at a time, gives what Node gives when it
// reads the same text in pieces (and tests/site.test.mjs holds that this is what the whole text gives), its numbers
// through OPFS, the Worker's memory flat from the first megabyte to the last
test('the home page reads a text of any size a megabyte at a time, in flat memory, and gives what the whole text gives', async ({ page }) => {
	test.setTimeout(120000);
	const fw = await import('@fastwsp/fastwsp');
	const home = await import('../../src/text/text.js'), st = await import('../../src/text/stream.js');
	const rules = { splitter: readFileSync(new URL('../../public/text/lex-splitter.txt', import.meta.url), 'utf8'), porter: readFileSync(new URL('../../public/text/lex-porter-1980.txt', import.meta.url), 'utf8') };
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/');
	const big = page.locator('#big');
	await expect(big.locator('#big-status')).toHaveText('Nothing runs until you choose.');
	// the made-up text of 8 MB
	await big.locator('[data-mb="8"]').click();
	await expect(big).toHaveAttribute('data-done', 'ok', { timeout: 60000 });
	const made = st.streamAll(fw, rules, [...st.made(8 << 20)], { question: home.QUESTION });
	expect(JSON.parse(await big.getAttribute('data-lines'))).toEqual(st.streamLines(made));
	await expect(big.locator('#big-lines')).toHaveText(st.streamLines(made).join('\n'));
	expect(await big.getAttribute('data-where')).toBe('opfs');
	expect(+(await big.getAttribute('data-spread')), 'the memory moved from the first megabyte to the last').toBeLessThan(0.25);
	expect(await big.locator('#big-svg .ch-line').count()).toBe(1);
	await expect(big.locator('#big-rank li').first()).toContainText('two machines agree');
	await expect(big.locator('#big-facts')).toContainText('written to the private file system and read back');
	// a file of its own, 2.5 MB: Windows line ends, a \r\n and letters of two bytes or more cut by the megabyte's edge
	const para = 'Café owners agree on a price. The façade is old, déjà vu for some.\r\nNaïve rules still round a weight! Why do two machines agree?\r\n\r\n';
	let text = '';
	for (let k = 0; Buffer.byteLength(text) < 2.5 * (1 << 20); k++) text += para.replace('price', `price ${k % 97}`);
	await big.locator('#big-file').setInputFiles({ name: 'cafe.txt', mimeType: 'text/plain', buffer: Buffer.from(text) });
	await expect(big).toHaveAttribute('data-done', 'ok', { timeout: 60000 });
	const own = st.streamAll(fw, rules, [text], { question: home.QUESTION });
	expect(JSON.parse(await big.getAttribute('data-lines'))).toEqual(st.streamLines(own));
	await expect(big.locator('#big-status')).toContainText('“cafe.txt”');
	// stopped, the Worker is closed and the choices are back
	await big.locator('[data-mb="128"]').click();
	await expect(big.locator('#big-stop')).toBeVisible();
	await big.locator('#big-stop').click();
	await expect(big).toHaveAttribute('data-done', 'stopped');
	await expect(big.locator('[data-mb="8"]')).toBeEnabled();
	await expect(big.locator('#big-stop')).toBeHidden();
	expect(errors).toEqual([]);
});

test('the notebook measures fastwsp live in Workers: every scaled sum exact, a million points folded in flat memory, tables growing in a line, every int8 similarity within its bound, every linear program certified, every permutation dealt, a text cut where its subject changes, a network bounded three ways, a network grown and shrunk back, a network moved by its symmetries, a rule list compiled two ways, a broken network mended nine ways five times over', async ({ page }) => {
	test.setTimeout(240000);
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/notebook/');
	await page.click('#live-all');
	await page.waitForFunction(() => ['forward', 'stream', 'tables', 'int8', 'lp', 'perm', 'tiling', 'bounds', 'grow', 'sym', 'rules', 'repair'].every((n) => document.getElementById(`run-${n}`).dataset.done), null, { timeout: 200000 });
	for (const n of ['forward', 'stream', 'tables', 'int8', 'lp', 'perm', 'tiling', 'bounds', 'grow', 'sym', 'rules', 'repair']) await expect(page.locator(`#run-${n}`), n).toHaveAttribute('data-done', 'ok');
	// five kinds of weight, each timed three ways over 1,000 points three times, every scaled sum the exact one
	await expect(page.locator('#run-forward tbody tr')).toHaveCount(5);
	await expect(page.locator('#run-forward tbody td:last-child')).toHaveText(Array(5).fill('equal'));
	await expect(page.locator('#run-forward .live-status')).toContainText('45,000 points');
	await expect(page.locator('#run-forward .live-bars path.ch-bar')).toHaveCount(15);
	// 2,000 batches of D5's 512 points, the fold read back from OPFS the same, its memory one value all through
	await expect(page.locator('#run-stream tbody')).toContainText('1,024,000');
	await expect(page.locator('#run-stream tbody')).toContainText('the same fold');
	const [lo, hi] = JSON.parse(await page.locator('#run-stream').getAttribute('data-during'));
	expect(hi - lo, 'the fold\'s memory grew with the stream').toBeLessThan(0.25);
	// seven tables, 250 to 4,096 inputs, and memory in a line with them: about a KiB an input
	await expect(page.locator('#run-tables tbody tr')).toHaveCount(7);
	await expect(page.locator('#run-tables tbody tr th').first()).toHaveText('250');
	await expect(page.locator('#run-tables tbody tr th').last()).toHaveText('4,096');
	const kib = +(await page.locator('#run-tables .live-read').textContent()).match(/about ([\d.]+) KiB/)[1];
	expect(kib).toBeGreaterThan(0.5); expect(kib).toBeLessThan(2);
	// a thousand pairs of int8 vectors, 16 to 4,096 dimensions: every true dot product within the bound fastwsp gives
	await expect(page.locator('#run-int8 tbody tr')).toHaveCount(5);
	await expect(page.locator('#run-int8 tbody tr td:nth-child(3)')).toHaveText(Array(5).fill('all'));
	await expect(page.locator('#run-int8')).toHaveAttribute('data-within', 'true');
	await expect(page.locator('#run-int8 .live-bars path.ch-bar')).toHaveCount(10);
	await expect(page.locator('#run-int8 .live-read')).toContainText('All 1,000 pairs lay within the bound');
	// twelve rows and g turned a degree a step: every certificate held twice, and the corners are the ones the npm
	// package finds here in Node, from the same rows, to the digit
	const { ground } = await import('@fastwsp/fastwsp');
	let s = 2026;
	const draw = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s; };
	const rows = Array.from({ length: 12 }, (_, r) => { const t = (2 * Math.PI * (r + (draw() % 40) / 100)) / 12; return [[Math.round(10 * Math.cos(t)), Math.round(10 * Math.sin(t))], 60 + (draw() % 30)]; });
	const corners = new Set(), priced = new Set();
	for (let k = 0; k < 360; k++) {
		const p = (2 * Math.PI * k) / 360, [, , x, u] = ground.lp.maximize(rows, [Math.round(100 * Math.cos(p)), Math.round(100 * Math.sin(p))]);
		corners.add(`(${x.join(', ')})`); u.forEach((v, r) => v !== '0' && priced.add(r));
	}
	await expect(page.locator('#run-lp')).toHaveAttribute('data-checked', '360');
	const shown = (await page.locator('#run-lp tbody tr th').allTextContents()).map((t) => t.replaceAll('−', '-'));
	expect(new Set(shown)).toEqual(corners);
	await expect(page.locator('#run-lp tbody tr td:last-child')).toHaveText(Array(corners.size).fill('all'));
	const never = rows.map((_, r) => r).filter((r) => !priced.has(r)).map((r) => r + 1);
	await expect(page.locator('#run-lp .live-read')).toContainText(`Rows ${never.join(' and ')} never carry a price`);
	await expect(page.locator('#run-lp .pl-region')).toHaveCount(1);
	// a pointer turns g by hand: the figure shows that direction's answer, its arrow and the rows that price it
	await page.locator('#run-lp svg.live-plane').scrollIntoViewIfNeeded();
	const at = await page.locator('#run-lp svg.live-plane').boundingBox();
	await page.mouse.move(at.x + at.width - 4, at.y + at.height / 2);
	await expect(page.locator('#run-lp .live-read')).toContainText(/^g = \([−-]?\d+, [−-]?\d+\), \d+°: the best is x = .* both checks hold\.$/);
	await expect(page.locator('#run-lp .pl-g')).toHaveCount(1);
	// every arrangement of twelve plants within two beds of six dealt: fastwsp's p, which the page counts again, is the
	// p the npm package gives here in Node from the same plants
	const { measure } = await import('@fastwsp/fastwsp');
	const G = [31, 27, 35, 24, 29, 22, 26, 30, 21, 25, 19, 23], NEW = [0, 1, 2, 6, 7, 8], T = (o) => NEW.reduce((a, i) => a + G[o[i]], 0);
	const P = new measure.stat.Permutations([6, 6], 600000, 2026, 'site.live');
	const p = P.pValue(T(G.map((_, i) => i)), Array.from({ length: P.count }, (_, k) => T(P.arrangement(k)))).p;
	await expect(page.locator('#run-perm')).toHaveAttribute('data-p', p);
	await expect(page.locator('#run-perm')).toHaveAttribute('data-same', 'true');
	await expect(page.locator('#run-perm .live-read')).toContainText(`p = ${p}`);
	await expect(page.locator('#run-perm .ch-mark')).toHaveCount(1);
	expect(await page.locator('#run-perm rect.ch-bar').count()).toBeGreaterThan(0);
	expect(await page.locator('#run-perm rect.ch-bar-muted').count()).toBeGreaterThan(0);
	// the four passages cut where the npm package cuts them here in Node, every score held and the depth stage counted
	// again on the page; a cut marked in the chart and in the text for each
	const want = await tiled(T_SAMPLE);
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-same', 'true');
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-held', String(want.gaps));
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-cuts', JSON.stringify(want.liberal));
	await expect(page.locator('#run-tiling svg .ch-mark')).toHaveCount(want.liberal.length);
	await expect(page.locator('#run-tiling .tl-cut-mark')).toHaveCount(want.liberal.length);
	await expect(page.locator('#run-tiling .tl-began')).toHaveCount(3);
	await expect(page.locator('#run-tiling .live-read')).toContainText('The passages begin at words 155');
	// the cuts scored against the seams, Pk and WindowDiff as the npm package gives them, and again under a fixed depth
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-pk', want.liberalProbe.pk);
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-wd', want.liberalProbe.wd);
	await expect(page.locator('#run-tiling .live-read')).toContainText(`Pk ${want.liberalProbe.pk}, `);
	await expect(page.locator('#run-tiling .live-read')).toContainText(`of ${want.liberalProbe.probes} probes`);
	await expect(page.locator('#run-tiling .live-read')).toContainText('and counted every probe again: the same.');
	await page.locator(`#run-tiling .tl-cut input[value="${T_FIXED}"]`).check();
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-cuts', JSON.stringify(want.fixed));
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-pk', want.fixedProbe.pk);
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-wd', want.fixedProbe.wd);
	await page.locator('#run-tiling .tl-cut input[value="liberal"]').check();
	// the box grown from (8, 4) to a radius of 8, every size bounded as the npm package bounds it here in Node, the three
	// ranges nested and both certificates checked at every size
	const B = await bounded();
	await expect(page.locator('#run-bounds')).toHaveAttribute('data-steps', String(B.length));
	await expect(page.locator('#run-bounds')).toHaveAttribute('data-checked', String(B.length));
	await expect(page.locator('#run-bounds tbody tr')).toHaveCount(B.length);
	const bRows = await page.locator('#run-bounds tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((c) => c.textContent)));
	B.forEach((b, i) => {
		expect(bRows[i].slice(2, 5), `radius ${b.r}`).toEqual([b.interval, b.linear, b.exact].map((x) => `[${x.join(', ')}]`));
		expect(bRows[i][6], `radius ${b.r}`).toBe('all four');
	});
	await expect(page.locator('#run-bounds .live-read')).toContainText('first falls at radius 2.5, from 2 to 1');
	await expect(page.locator('#run-bounds .bd-map .bd-box line')).toHaveCount(4);
	await expect(page.locator('#run-bounds .bd-map .bd-box .bd-cut')).toHaveCount(2);
	await expect(page.locator('#run-bounds .bd-map .bd-centre')).toHaveCount(1);
	await expect(page.locator('#run-bounds .bd-funnel path.bd-band')).toHaveCount(3);
	// the network grown three ways and shrunk back: every step's parameters as the npm package counts them here in
	// Node, the same outputs at every step, the first network again at the end
	const GR = await grown();
	await expect(page.locator('#run-grow')).toHaveAttribute('data-params', JSON.stringify(GR.params));
	await expect(page.locator('#run-grow')).toHaveAttribute('data-same', String(GR.params.length));
	await expect(page.locator('#run-grow')).toHaveAttribute('data-back', 'true');
	await expect(page.locator('#run-grow')).toHaveAttribute('data-forward', '256');
	await expect(page.locator('#run-grow .gr-step')).toHaveCount(GR.params.length);
	await expect(page.locator('#run-grow tbody td:nth-child(4)')).toHaveText(Array(GR.params.length).fill('same, 256 of 256'));
	// the network moved by its symmetries: every step's weights moved as the npm package counts them here in Node, the
	// same outputs and canonical form at every step, the copy's canonical form the start's to the character
	const SY = await symmetric();
	expect(SY.same && SY.canon && SY.form).toBe(true);
	await expect(page.locator('#run-sym')).toHaveAttribute('data-moved', JSON.stringify(SY.moved));
	await expect(page.locator('#run-sym')).toHaveAttribute('data-same', String(SY.moved.length));
	await expect(page.locator('#run-sym')).toHaveAttribute('data-form', 'true');
	await expect(page.locator('#run-sym')).toHaveAttribute('data-forward', '256');
	await expect(page.locator('#run-sym tbody td:nth-child(3)')).toHaveText(Array(SY.moved.length).fill('same, 256 of 256'));
	await expect(page.locator('#run-sym tbody td:nth-child(4)')).toHaveText(Array(SY.moved.length).fill('the start\'s'));
	// the sample rule list compiled both ways: each network's parameters as the npm package counts them here in Node,
	// and both deciding as the list does at all 256 points
	const RL = await ruled();
	expect(RL.agree).toEqual([256, 256]);
	await expect(page.locator('#run-rules')).toHaveAttribute('data-params', JSON.stringify(RL.params));
	await expect(page.locator('#run-rules')).toHaveAttribute('data-agree', '[256,256]');
	// five faults planted in D5's network and nine ways to mend each: every network's situations right of 512 and every
	// recovery as the npm package gives them here in Node, and the page's own count of all of it holding
	const RP = await repaired();
	await expect(page.locator('#run-repair')).toHaveAttribute('data-steps', String(RP.right.length));
	await expect(page.locator('#run-repair')).toHaveAttribute('data-checked', String(RP.right.length));
	await expect(page.locator('#run-repair')).toHaveAttribute('data-right', JSON.stringify(RP.right));
	await expect(page.locator('#run-repair')).toHaveAttribute('data-recovery', JSON.stringify(RP.recovery));
	await expect(page.locator('#run-repair .gr-step')).toHaveCount(10);
	await expect(page.locator('#run-repair tbody tr')).toHaveCount(10);
	await expect(page.locator('#run-repair .rp-map rect.rl-a0, #run-repair .rp-map rect.rl-a1, #run-repair .rp-map rect.rl-a2')).toHaveCount(512);
	expect(errors).toEqual([]);
});

// D5's network with each fault planted, mended each way as the npm package does it here in Node: the situations of 512
// where each network decides as the table says, and each run's recovery on the host's report part
async function repaired() {
	const { make, ground, measure, search } = await import('@fastwsp/fastwsp');
	const { FAULTS, WAYS, SPEC, SEED, BUDGET, LABELS } = await import('../../src/notebook/repair.js');
	const t = make.data.fromRule('D5'), parts = make.data.split(t, SEED), out = { right: [], recovery: [] };
	const right = (n) => t.points.filter(([x, y]) => ground.net.decide(n, x) === y).length;
	for (const f of FAULTS) {
		const faulty = f.plant.reduce((n, [kind, place]) => make.fault.plant(n, kind, place), t.reference);
		out.right.push(right(faulty)); out.recovery.push(null);
		for (const w of WAYS) {
			const host = new measure.oracle.Host(t, parts, new measure.oracle.Budget(w.id === 'search' ? BUDGET : 0));
			let r;
			if (w.reads === 'rules') {
				const [net] = search.repair[w.id === 'reading' ? 'fromReading' : w.id](faulty, SPEC, t.domain);
				r = net === null ? search.arm.noEdit(host, faulty) : search.arm.reference(host, faulty, net);
			} else r = { none: () => search.arm.noEdit(host, faulty), placebo: () => search.arm.placebo(host, faulty, 2, 0), majority: () => search.arm.majority(host, faulty),
				search: () => search.arm.randomSearch(host, faulty, 2, 0), trained: () => search.arm.trained(host, faulty, LABELS, 300, '1/10', 0), reference: () => search.arm.reference(host, faulty, t.reference) }[w.id]();
			out.right.push(right(r.final));
			const g = measure.stat.gains(r).recovery;
			out.recovery.push(g === null || g === undefined ? null : String(g));
		}
	}
	return out;
}

// the repair run on an algorithm's page: another fault picked after the run is shown without running again, a way
// pointed at shows its map, and a situation read by the keys and by pointer
test('an algorithm\'s page mends a broken network nine ways, another fault shown without running again, a situation read', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/algorithms/repair-by-reading/');
	const run = page.locator('#run-repair');
	await run.locator('.live-go').click();
	await expect(run).toHaveAttribute('data-done', 'ok', { timeout: 60000 });
	await expect(run.locator('.gr-step b')).toHaveText(['224', '512', '224', '224', '224', '149', '275', '323', '457', '512']);
	await expect(run.locator('.live-read')).toContainText('A hot unit, visible: it decides as the rules do at 224 of 512. Mended everywhere by structure');
	// three outputs in a cycle: only reading mends it, and the map has every situation crossed until it does
	await run.locator('input[value="cycle"]').check();
	await expect(run.locator('.gr-step b')).toHaveText(['0', '0', '0', '512', '0', '48', '275', '259', '457', '512']);
	await expect(run.locator('.live-read')).toContainText('Three outputs in a cycle, invisible: it decides as the rules do at 0 of 512. Mended everywhere by reading;');
	await expect(run.locator('.rp-map path.rp-miss')).toHaveCount(512);
	await run.locator('.gr-step').nth(3).click();
	await expect(run.locator('.rp-map path.rp-miss')).toHaveCount(0);
	await expect(run.locator('.live-read')).toContainText('It made: outputs [2, 0, 1].');
	await expect(run.locator('tbody tr').nth(3)).toContainText('outputs [2, 0, 1]');
	// a situation by the keys: the first, then along fuel and up a load (the pointer moved off the steps first, since
	// pointing at a step shows it)
	await page.mouse.move(0, 0);
	await run.locator('.rp-map').focus();
	await page.keyboard.press('ArrowRight');
	await expect(run.locator('.live-read')).toHaveText('Fuel 0, load 0, distance 0: the rules say refuel (fuel < 2: refuel); by reading decides refuel.');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('PageUp');
	await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowRight');
	await expect(run.locator('.live-read')).toHaveText('Fuel 3, load 1, distance 0: the rules say deliver (load ≥ 1 and fuel − distance ≥ 1: deliver); by reading decides deliver.');
	// and by pointer, on the fault's own map, where every situation is wrong
	await run.locator('.gr-step').nth(0).click();
	const box = await run.locator('.rp-map').boundingBox();
	await page.mouse.move(box.x + 22, box.y + box.height - 24);
	await expect(run.locator('.live-read')).toContainText(', NOT the rules\' answer.');
	expect(errors).toEqual([]);
});

// a rule list compiled both ways as the npm package does it here in Node, read by the page's own reader: each network's
// parameters, and the points of the square where it decides as the list does
async function ruled(text) {
	const { make, ground, law } = await import('@fastwsp/fastwsp');
	const { parse, answer, POINTS, SAMPLE, TOP, ACTIONS } = await import('../../src/notebook/rules.js');
	const list = parse(text ?? SAMPLE), domain = [0, 1].map(() => Array.from({ length: TOP + 1 }, (_, i) => i));
	const out = { params: [], agree: [] };
	for (const layout of ['weighted', 'layered']) {
		const n = make.build.compileRules(list.rules, list.def, ACTIONS, domain, layout);
		out.params.push(Number(law.count.params(n)));
		out.agree.push(POINTS.filter((x) => ground.net.decide(n, x) === answer(list, x)).length);
	}
	return out;
}

// a rule list on an algorithm's page: the sample compiled, a point read by pointer, a list of one's own compiled, and a
// list that does not read refused with its line named
test('an algorithm\'s page compiles a rule list of one\'s own both ways, each network held to the list at every point', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/algorithms/build-decision-list/');
	const run = page.locator('#run-rules');
	await run.locator('.live-go').click();
	await expect(run).toHaveAttribute('data-done', 'ok', { timeout: 60000 });
	await expect(run.locator('.rl-map rect:not(.rl-cur)')).toHaveCount(256);
	await expect(run.locator('.rl-map path.rl-miss')).toHaveCount(0);
	await expect(run.locator('tbody td:nth-child(4)')).toHaveText(['256 of 256', '256 of 256']);
	// the point (2, 3): x1 + x2 < 8, so rule 1 answers 1, and both networks decide 1
	const map = run.locator('.rl-map'), b = await map.boundingBox();
	const cell = await map.locator('rect').nth(3 * 16 + 2).boundingBox();
	await page.mouse.move(cell.x + cell.width / 2, cell.y + cell.height / 2);
	await expect(run.locator('.live-read')).toHaveText('x₁ = 2, x₂ = 3: rule 1, x1 + x2 < 8 -> 1, answers 1; the weighted network decides 1 and the layered one 1.');
	await expect(run.locator('.rl-cur')).toHaveAttribute('visibility', 'visible');
	expect(b.width).toBeGreaterThan(150);
	// the same reading by keys: the first key lands on the corner (0, 0); three right, one back and thirteen up is (2, 13),
	// where no rule holds
	await page.mouse.move(0, 0);
	await map.focus();
	for (let k = 0; k < 4; k++) await page.keyboard.press('ArrowRight');
	await page.keyboard.press('ArrowLeft');
	for (let k = 0; k < 13; k++) await page.keyboard.press('ArrowUp');
	await expect(run.locator('.live-read')).toHaveText('x₁ = 2, x₂ = 13: no rule holds, so the default answers 0; the weighted network decides 0 and the layered one 0.');
	// a list of one's own: a band and a corner, the default named
	const own = 'x1 >= 5 and x1 <= 9 -> 2\n2 x2 - x1 > 14 -> 3\nelse 1';
	await run.locator('.rl-text').fill(own);
	await run.locator('.live-go').click();
	await expect(run).toHaveAttribute('data-done', 'ok', { timeout: 60000 });
	const R = await ruled(own);
	expect(R.agree).toEqual([256, 256]);
	await expect(run).toHaveAttribute('data-params', JSON.stringify(R.params));
	await expect(run.locator('.live-read')).toContainText('2 rules and a default, compiled two ways');
	// a list that does not read: refused, its line named, and nothing compiled
	await run.locator('.rl-text').fill('x1 < 3 -> 1\nx3 > 2 -> 2');
	await run.locator('.live-go').click();
	await expect(run).toHaveAttribute('data-done', 'error');
	await expect(run.locator('.live-status')).toHaveText('Stopped: line 2: "x3" is not a whole multiple of x1 or x2');
	expect(errors).toEqual([]);
});

// D6's network moved by its symmetries as the npm package does it here in Node: the weights each step leaves other than
// the start's, and whether every step keeps the function and the canonical form
async function symmetric() {
	const { make, law } = await import('@fastwsp/fastwsp');
	const n0 = make.data.fromRule('D6', 7).reference, form = law.sym.canonical(n0), u = n0.layers()[0][0].length;
	const domain = [0, 1].map(() => Array.from({ length: 16 }, (_, i) => i));
	const steps = [(n) => n, (n) => law.sym.permute(n, 'L1', Array.from({ length: u }, (_, i) => u - 1 - i)), (n) => law.sym.rescale(n, 'L1', 1, 3),
		(n) => law.sym.rescale(n, 'L2', 0, '1/2'), () => law.sym.symmetricCopy(n0, 20261220), (n) => law.sym.canonical(n)];
	let n = n0, same = true, canon = true;
	const moved = steps.map((f) => {
		n = f(n);
		same &&= law.table.sameFunction(n0, n, domain);
		canon &&= law.sym.canonical(n).equals(form);
		return Number(law.count.editSize(n0, n));
	});
	return { moved, same, canon, form: String(n) === String(form) };
}

// the symmetries on an algorithm's page: a step pointed at shows its network, what it moved lit and ringed, a unit read
test('an algorithm\'s page moves a network by its symmetries, each step shown by pointer, what it moved lit, a unit read', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/algorithms/sym-copy/');
	await page.locator('#run-sym .live-go').click();
	await expect(page.locator('#run-sym')).toHaveAttribute('data-done', 'ok', { timeout: 60000 });
	const SY = await symmetric();
	await expect(page.locator('#run-sym .gr-step')).toHaveCount(SY.moved.length);
	await expect(page.locator('#run-sym .gr-step b').first()).toHaveText(/^0 of \d+$/);
	// the reordering: L1's six units in the reverse order, so their biases move, and none of the units is new
	await page.locator('#run-sym .gr-step').nth(1).hover();
	await expect(page.locator('#run-sym .gr-step').nth(1)).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('#run-sym .gr-net circle.gr-fresh')).toHaveCount(0);
	await expect(page.locator('#run-sym .gr-net circle.gr-shifted')).toHaveCount(6);
	await expect(page.locator('#run-sym .live-read')).toContainText(`L1's 6 units put in the reverse order: ${SY.moved[1]} of its`);
	// the scaling by 3: one unit's bias moved, and the weights in and out of it lit
	await page.locator('#run-sym .gr-step').nth(2).hover();
	await expect(page.locator('#run-sym .gr-net circle.gr-shifted')).toHaveCount(1);
	expect(await page.locator('#run-sym .gr-net path.gr-glow').count()).toBeGreaterThan(0);
	// a unit read by pointer: that unit, the second of L1, its bias three times what it was
	const dot = page.locator('#run-sym .gr-net circle.gr-shifted'), b = await dot.boundingBox();
	await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
	await expect(page.locator('#run-sym .live-read')).toContainText('L1, unit 2 (relu): weights');
	await expect(page.locator('#run-sym .live-read')).toContainText('the next layer gives it -1/3');
	expect(errors).toEqual([]);
});

// D6's network grown and shrunk back as the npm package does it here in Node: each step's parameter count
async function grown() {
	const { make, know, law } = await import('@fastwsp/fastwsp');
	const n0 = make.data.fromRule('D6', 7).reference;
	const steps = [(n) => n, (n) => make.grow.addSilentUnit(n, 'L1', [1, -1], 2), (n) => make.grow.splitUnit(n, 'L1', 0), (n) => make.grow.addIdentityLayer(n, 'L1'),
		(n) => know.shrink.dropIdentityLayers(n), (n) => know.shrink.mergeDuplicates(n), (n) => know.shrink.dropUnheard(n)];
	let n = n0;
	const params = steps.map((f) => { n = f(n); return Number(law.count.params(n)); });
	return { params, back: n.equals(n0) };
}

// grow and shrink on an algorithm's page: a step pointed at shows its network, what it added lit, and a unit read
test('an algorithm\'s page grows a network and shrinks it back, each step shown by pointer, a unit read', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/algorithms/grow-net2deeper/');
	await page.locator('#run-grow .live-go').click();
	await expect(page.locator('#run-grow')).toHaveAttribute('data-done', 'ok', { timeout: 60000 });
	const G = await grown();
	expect(G.back).toBe(true);
	// the identity layer's step: eight new units lit, and the readout names it
	await page.locator('#run-grow .gr-step').nth(3).hover();
	await expect(page.locator('#run-grow .gr-step').nth(3)).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('#run-grow .gr-net circle.gr-fresh')).toHaveCount(8);
	await expect(page.locator('#run-grow .live-read')).toContainText(`An identity layer after L1: ${G.params[3]} parameters`);
	// the silent unit's step: one new unit, its zeros dashed
	await page.locator('#run-grow .gr-step').nth(1).hover();
	await expect(page.locator('#run-grow .gr-net circle.gr-fresh')).toHaveCount(1);
	expect(await page.locator('#run-grow .gr-net path.gr-zero').count()).toBeGreaterThan(0);
	// a unit read by pointer: the silent unit, last in L1, its weights 1 and -1 and bias 2, heard with 0
	const dot = page.locator('#run-grow .gr-net circle.gr-fresh'), b = await dot.boundingBox();
	await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
	await expect(page.locator('#run-grow .live-read')).toContainText('L1, unit 7 (relu): weights 1, -1 and bias 2; the next layer gives it 0');
	expect(errors).toEqual([]);
});

// the bounds of D6's output yes as the npm package gives them here in Node, the box grown from (8, 4) by a half each
// side to a radius of 8: by intervals, by linear relaxation, and exactly, by branch and bound
async function bounded() {
	const { make, know } = await import('@fastwsp/fastwsp');
	const t = make.data.fromRule('D6', 7), net = t.reference, yes = t.classes.indexOf('yes');
	const up = [t.classes.map((_, i) => (i === yes ? 1 : 0)), 0], down = [up[0].map((v) => -v), 0];
	const neg = (q) => (q === '0' ? '0' : q.startsWith('-') ? q.slice(1) : `-${q}`);
	const q = (v) => (Number.isInteger(v) ? String(v) : `${v * 2}/2`);
	const out = [];
	for (let k = 0; k <= 16; k++) {
		const r = k / 2, box = [8, 4].map((c) => [q(Math.max(0, c - r)), q(Math.min(15, c + r))]);
		const hi = know.bound.complete(net, box, up), lo = know.bound.complete(net, box, down);
		out.push({ r, box, interval: know.bound.interval(net, box)[yes], linear: know.bound.linear(net, box)[yes], exact: [neg(`${lo.bound}`), `${hi.bound}`], hiX: hi.x, loX: lo.x });
	}
	return out;
}

// the bounds on an algorithm's page: read by pointer, the map following the radius read
test('an algorithm\'s page bounds a network on a growing box, and the map follows the radius the pointer reads', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/algorithms/bound-branch-and-bound/');
	await expect(page.locator('#run-bounds')).toHaveCount(1);
	await page.locator('#run-bounds .live-go').click();
	await expect(page.locator('#run-bounds')).toHaveAttribute('data-done', 'ok', { timeout: 60000 });
	const B = await bounded();
	await expect(page.locator('#run-bounds')).toHaveAttribute('data-checked', String(B.length));
	// the funnel's radius axis ends at 8, where its lines do, with no number past it, at a phone's width too
	const xTicks = await page.locator('#run-bounds .bd-funnel text.ch-tick[text-anchor="middle"]').allTextContents();
	expect(xTicks.length, 'the radius axis\'s numbers').toBeGreaterThanOrEqual(3);
	expect(xTicks.at(-1)).toBe('8');
	// the pointer at the left of the funnel reads radius 0, where the box is a point and the three ranges are one
	const f = page.locator('#run-bounds .bd-funnel');
	await f.scrollIntoViewIfNeeded();
	const fb = await f.boundingBox();
	await page.mouse.move(fb.x + 41, fb.y + fb.height / 2);
	await expect(page.locator('#run-bounds .live-read')).toContainText('Radius 0: ');
	await expect(page.locator('#run-bounds .live-read')).toContainText(`exactly, by branch and bound`);
	await expect(page.locator('#run-bounds .bd-funnel .ch-cross')).toHaveCount(1);
	const boxWidth = () => page.locator('#run-bounds .bd-map g.bd-box').evaluate((g) => g.getBBox().width);
	const w0 = await boxWidth();
	// further right, a bigger box on the map
	await page.mouse.move(fb.x + fb.width - 100, fb.y + fb.height / 2);
	await expect(page.locator('#run-bounds .live-read')).toContainText('Radius 8: ');
	await expect(page.locator('#run-bounds .live-read')).toContainText('cut short where the square ends (x₁ at 15 and x₂ at 0)');
	expect(await boxWidth()).toBeGreaterThan(w0 + 100);
	// the map drawn where the numbers say: each edge of the box through the middles of the cells at its ends, the edges
	// the square cut short dashed, the cross on (8, 4), and the two dots on the points Node's certificates give
	const geo = await page.locator('#run-bounds .bd-map').evaluate((svg) => {
		const cells = [...svg.querySelectorAll('rect.bd-yes, rect.bd-no')];
		const mid = (k) => { const r = cells[k]; return [Number(r.getAttribute('x')) + Number(r.getAttribute('width')) / 2, Number(r.getAttribute('y')) + Number(r.getAttribute('height')) / 2]; };
		const sides = Object.fromEntries([...svg.querySelectorAll('.bd-box line')].map((l) => [l.dataset.side, { x1: +l.getAttribute('x1'), y1: +l.getAttribute('y1'), x2: +l.getAttribute('x2'), y2: +l.getAttribute('y2'), cut: l.classList.contains('bd-cut') }]));
		const dot = (sel) => { const c = svg.querySelector(sel); return [+c.getAttribute('cx'), +c.getAttribute('cy')]; };
		const b = svg.querySelector('.bd-centre').getBBox();
		return { cells: cells.length, origin: mid(0), next: mid(17), sides, hi: dot('circle.ch-dot'), lo: dot('circle.bd-lo'), centre: [b.x + b.width / 2, b.y + b.height / 2] };
	});
	expect(geo.cells).toBe(256);
	const step = [geo.next[0] - geo.origin[0], geo.next[1] - geo.origin[1]];
	const fx = (t) => { const [p, q = '1'] = String(t).split('/'); return Number(p) / Number(q); };
	const at = (x) => [geo.origin[0] + fx(x[0]) * step[0], geo.origin[1] + fx(x[1]) * step[1]];
	const last = B.at(-1), [[a0, a1], [b0, b1]] = last.box;
	const near = (got, want, what) => { expect(Math.abs(got[0] - want[0]), `${what} across`).toBeLessThan(1.5); expect(Math.abs(got[1] - want[1]), `${what} up`).toBeLessThan(1.5); };
	near([geo.sides.left.x1, geo.sides.top.y1], at([a0, b1]), 'the box\'s top left corner');
	near([geo.sides.right.x1, geo.sides.bottom.y1], at([a1, b0]), 'the box\'s bottom right corner');
	expect(Object.fromEntries(Object.entries(geo.sides).map(([k, v]) => [k, v.cut]))).toEqual({ top: false, right: true, bottom: true, left: false });
	near(geo.centre, at([8, 4]), 'the cross');
	near(geo.hi, at(last.hiX), 'yes at its most');
	near(geo.lo, at(last.loX), 'yes at its least');
	// the pointer gone, the summary is back
	await page.mouse.move(0, 0);
	await expect(page.locator('#run-bounds .live-read')).toContainText('From the point (8, 4)');
	expect(errors).toEqual([]);
});

// the library's own example on an algorithm's page, in three languages: the docs' Rust without rustdoc's hidden lines,
// a language chosen there turning the page's main editor to it too, and every page after opening in it
test('an algorithm\'s page shows the library\'s own example in three languages, and a language chosen there turns the page\'s code to it', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto('/algorithms/bound-branch-and-bound/');
	const dx = page.locator('.doc .editor.dx');
	await expect(dx).toHaveCount(1);
	await expect(dx.locator('[role=tab]')).toHaveText(['Python', 'JavaScript', 'Rust']);
	await expect(dx.locator('[role=tab][aria-selected=true]')).toHaveText('Python');
	await expect(dx.locator('.ed-panel.on code')).toContainText('from fastwsp.know.bound import complete');
	await expect(dx.locator('.dx-note')).toContainText('Python, JavaScript and Rust ran to the end against fastwsp');
	// the note belongs to the box: its rule runs from edge to edge, not to a paragraph's measure
	const span = await dx.evaluate((e) => {
		const box = e.getBoundingClientRect();
		const note = e.querySelector('.dx-note').getBoundingClientRect();
		return [note.left - box.left, box.right - note.right];
	});
	for (const gap of span) expect(gap).toBeLessThanOrEqual(2);
	await dx.locator('[role=tab][data-lang=rust]').click();
	await expect(dx.locator('.ed-panel.on code')).toContainText('use fastwsp::know::bound::complete;');
	await expect(dx.locator('.ed-panel.on code')).not.toContainText('Ok::<');
	const main = page.locator('#code .editor');
	await expect(main.locator('[role=tab][aria-selected=true]')).toHaveText('Rust');
	await expect(main.locator('.ed-panel.on')).toHaveAttribute('data-lang', 'rust');
	// the choice kept: the next page opens in Rust, its code scrolling in its box and never the page
	await page.goto('/algorithms/repair-winnow/');
	await expect(page.locator('.doc .editor.dx [role=tab][aria-selected=true]')).toHaveText('Rust');
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	expect(errors).toEqual([]);
});

// a program or an example port within 100 columns a line, as tests/site.test.mjs holds them, is shown whole: every
// panel of three pages' editors at a laptop's width, its code unwrapped, none scrolling; and 100 columns of the code's
// own font are shown whole at a window 1,100 px wide, the narrowest the unit test and the list of widths speak of
test('a program or example whose lines are within 100 characters fits its editor at a laptop\'s width: no line scrolls out of sight, in any language', async ({ page }, info) => {
	test.skip(info.project.name !== 'laptop', 'a phone shows fewer characters a line, and its code scrolls');
	let fit = 0;
	const room = async () => page.evaluate(() => {
		const pre = document.querySelector('.editor .ed-panel.on pre.ed-code'), code = pre.querySelector('code') || pre, s = getComputedStyle(pre);
		const probe = document.createElement('span');
		probe.textContent = '0'.repeat(100);
		code.append(probe);
		const width = probe.getBoundingClientRect().width;
		probe.remove();
		return { width, box: pre.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) };
	});
	for (const width of [1366, 1100]) {
		await page.setViewportSize({ width, height: 768 });
		await page.goto('/algorithms/align-edit/');
		const r = await room();
		expect(r.width, `at ${width} px, 100 columns of code are not shown whole: ${r.width} px of text in a box of ${r.box}`).toBeLessThanOrEqual(r.box);
	}
	await page.setViewportSize({ width: 1366, height: 768 });
	for (const slug of ['align-edit', 'align-diff', 'num-rational']) {
		await page.goto(`/algorithms/${slug}/`);
		// each panel of each editor shown in turn, as its tab shows it, and the one shown before shown again
		const panels = await page.evaluate(() => {
			const out = [];
			for (const ed of document.querySelectorAll('.editor')) {
				const all = [...ed.querySelectorAll('.ed-panel')], was = all.find((p) => p.classList.contains('on'));
				for (const p of all) {
					const pre = p.querySelector('pre.ed-code');
					if (!pre) continue;
					for (const q of all) q.classList.toggle('on', q === p);
					out.push({ id: p.id, widest: Math.max(...pre.textContent.split('\n').map((l) => [...l].length)), scroll: pre.scrollWidth, client: pre.clientWidth, wrap: getComputedStyle(pre).whiteSpace });
				}
				for (const q of all) q.classList.toggle('on', q === was);
			}
			return out;
		});
		// a line the editor wrapped, or a panel drawn with no width, would fit without being shown as written
		for (const p of panels) expect([p.wrap, p.client > 0], `${slug}, ${p.id}: its code wraps, or is drawn with no width`).toEqual(['pre', true]);
		for (const p of panels.filter((x) => x.widest <= 100)) {
			fit++;
			expect(p.scroll, `${slug}, ${p.id}: its widest line, ${p.widest} characters, scrolls out of sight`).toBeLessThanOrEqual(p.client);
		}
	}
	expect(fit).toBeGreaterThan(20);
});

// every example an algorithm's docs give, the capability's own and one for each other entry, in its own editor: none
// drawn in Rust alone, a language chosen in one turning the others that have it, each run at its own button with as
// many asserts as the same program makes in Node; and where a binding cannot take an example's steps, its tab says why
test('every example of an algorithm\'s entries sits in its own editor, each run at its own button; a language that cannot take one says why', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	const ran = json('../../examples/docs/ran.json'), only = json('../../examples/docs/rust-only.json');
	const { strict } = await import('../../src/site/assert.js');
	const fw = await import('@fastwsp/fastwsp');
	await page.goto('/algorithms/align-edit/');
	await expect(page.locator('.doc .snip[data-lang=rust]')).toHaveCount(0);
	const eds = page.locator('.doc .editor.dx');
	const keys = await eds.evaluateAll((all) => all.map((e) => e.querySelector('[role=tab]').id.replace(/^dx-/, '').replace(/-python$/, '')));
	expect(keys[0]).toBe('align-edit');
	expect(keys.length).toBeGreaterThan(2);
	expect(keys.slice(1).every((k) => k.startsWith('align-edit--'))).toBe(true);
	// Rust chosen in the last turns every one to Rust; Python chosen in the first turns those that have it
	await eds.last().locator('[role=tab][data-lang=rust]').click();
	for (let i = 0; i < keys.length; i++) await expect(eds.nth(i).locator('[role=tab][aria-selected=true]')).toHaveText('Rust');
	await eds.first().locator('[role=tab][data-lang=python]').click();
	for (let i = 0; i < keys.length; i++) await expect(eds.nth(i).locator('[role=tab][aria-selected=true]')).toHaveText(ran.py.includes(keys[i]) ? 'Python' : 'Rust');
	// each runs at its own button, as many asserts as in Node
	let runs = 0;
	for (let i = 0; i < keys.length; i++) {
		const run = eds.nth(i).locator('.dx-run');
		if (!ran.asserts[keys[i]]) { await expect(run).toHaveCount(0); continue; }
		const served = readFileSync(new URL(`../../dist/run/docs/${keys[i]}.mjs`, import.meta.url), 'utf8');
		const node = strict();
		await (await import(`data:text/javascript;base64,${Buffer.from(served).toString('base64')}`)).default(fw, node);
		expect(node.count).toBe(ran.asserts[keys[i]]);
		await expect(run).toHaveAttribute('data-doc', keys[i]);
		await run.locator('.dx-go').click();
		await expect(run).toHaveAttribute('data-done', 'ok', { timeout: 30000 });
		await expect(run).toHaveAttribute('data-asserts', String(node.count));
		runs++;
	}
	expect(runs).toBeGreaterThan(1);
	// where a binding cannot take an example's steps, its tab says why, as rust-only.json words it
	await page.goto('/algorithms/oracle-batch/');
	const ob = page.locator('.doc .editor.dx');
	await expect(ob).toHaveCount(1);
	await expect(ob.locator('[role=tab][aria-selected=true]')).toHaveText('Rust');
	await expect(ob.locator('.dx-run')).toHaveCount(0);
	await ob.locator('[role=tab][data-lang=python]').click();
	await expect(ob.locator('.ed-panel.on .ed-none')).toHaveText(only['oracle-batch'].python);
	await ob.locator('[role=tab][data-lang=javascript]').click();
	await expect(ob.locator('.ed-panel.on .ed-none')).toHaveText(only['oracle-batch'].javascript);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	expect(errors).toEqual([]);
});

// the library's own example, run at its button in a Worker: the page says every assert held, as many as the same program
// made here in Node through the same assert; and a program broken on its way to the page is caught at the assert it breaks
test('the library\'s own example runs here at a button, every assert holding, as many as in Node; a broken one is caught at its assert', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	const slug = 'lp-simplex';
	const { strict } = await import('../../src/site/assert.js');
	const fw = await import('@fastwsp/fastwsp');
	const served = readFileSync(new URL(`../../dist/run/docs/${slug}.mjs`, import.meta.url), 'utf8');
	const node = strict();
	await (await import(`data:text/javascript;base64,${Buffer.from(served).toString('base64')}`)).default(fw, node);
	expect(node.count).toBeGreaterThan(1);
	await page.goto(`/algorithms/${slug}/`);
	const run = page.locator('.doc .editor.dx .dx-run');
	await expect(run).toHaveCount(1);
	await expect(run.locator('.dx-said')).toHaveText('In a Web Worker in this browser, every assert checked again.');
	await run.locator('.dx-go').click();
	await expect(run).toHaveAttribute('data-done', 'ok', { timeout: 30000 });
	await expect(run).toHaveAttribute('data-asserts', String(node.count));
	await expect(run.locator('.dx-said')).toHaveText(new RegExp(`^Ran here in [\\d.]+ (µs|ms): ${node.count} asserts, every one holding, in [\\d.]+ MiB of WebAssembly memory\\.$`));
	// the same page, its program changed on the way: the second assert expects another answer
	await page.route(`**/run/docs/${slug}.mjs`, (r) => r.fulfill({ contentType: 'text/javascript', body: served.replace('[value, x], ["3", ["1", "2"]]', '[value, x], ["4", ["1", "2"]]') }));
	expect(served).toContain('[value, x], ["3", ["1", "2"]]');
	await page.goto(`/algorithms/${slug}/`);
	await run.locator('.dx-go').click();
	await expect(run).toHaveAttribute('data-done', 'error', { timeout: 30000 });
	await expect(run.locator('.dx-said')).toContainText('Assert 2 did not hold: Expected values to be strictly deep-equal');
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
	expect(errors).toEqual([]);
});

// TextTiling as the npm package gives it here in Node, on the page's own tokens: the gaps, and the cuts by each cutoff
const T_SAMPLE = 'sample', T_FIXED = String(2 ** 14);
async function tiled(text) {
	const { ground } = await import('@fastwsp/fastwsp');
	const T = await import('../../src/notebook/tiling.js');
	const { tokens } = T.tokenise(text === T_SAMPLE ? T.SAMPLE : text);
	const scores = ground.lex.blockScores(tokens, T.W, T.K, T.F);
	const cut = (id) => Array.from(ground.lex.tile(scores, T.WIDTH, T.ROUNDS, id, T.APART).boundaries);
	const out = { gaps: scores.length, liberal: cut(T.CUTOFFS[0].id), fixed: cut(T.CUTOFFS[2].id) };
	// and the sample's cuts scored against its seams, as the npm package scores them here
	if (text === T_SAMPLE) {
		const { measure } = await import('@fastwsp/fastwsp');
		const units = scores.length + 1, seams = T.seamGaps(T.STARTS, units), k = T.probeOf(units, seams);
		for (const c of ['liberal', 'fixed']) { const p = measure.stat.segmentProbes(units, seams, out[c], k); out[`${c}Probe`] = { pk: p.pk, wd: p.windowDiff, probes: Number(p.probes) }; }
	}
	return out;
}

// the home page's rules: the rule list compiled two ways, which waits until it is in view and then starts by itself
test('the home page compiles a rule list into a network two ways, by itself once in view, both held to the list at every point', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	const want = await ruled();
	await page.goto('/');
	await expect(page.locator('.claims a[href="#rules"]')).toHaveCount(1);
	await page.waitForTimeout(500);
	expect(await page.locator('#run-rules').getAttribute('data-done'), 'the run started before it was in view').toBeNull();
	await page.locator('#run-rules .live-chart').scrollIntoViewIfNeeded();
	await expect(page.locator('#run-rules')).toHaveAttribute('data-done', 'ok', { timeout: 30000 });
	await expect(page.locator('#run-rules')).toHaveAttribute('data-params', JSON.stringify(want.params));
	await expect(page.locator('#run-rules')).toHaveAttribute('data-agree', '[256,256]');
	expect(errors).toEqual([]);
});

// the home page's repair: reached from the opening line, it waits until it is in view and then starts by itself; every
// network as the npm package gives it here in Node
test('the home page breaks a network and mends it nine ways, by itself once in view, reached from its opening line', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	const want = await repaired();
	await page.goto('/');
	await expect(page.locator('.lede a[href="#repair"]')).toHaveText('repair them');
	await page.waitForTimeout(500);
	expect(await page.locator('#run-repair').getAttribute('data-done'), 'the run started before it was in view').toBeNull();
	await page.locator('#run-repair .live-chart').scrollIntoViewIfNeeded();
	await expect(page.locator('#run-repair')).toHaveAttribute('data-done', 'ok', { timeout: 30000 });
	await expect(page.locator('#run-repair')).toHaveAttribute('data-right', JSON.stringify(want.right));
	await expect(page.locator('#run-repair')).toHaveAttribute('data-checked', String(want.right.length));
	expect(errors).toEqual([]);
});

// the home page's seams: the TextTiling run, which waits until it is in view and then starts by itself
test('the home page cuts a text where its subject changes, by itself once it is in view, as fastwsp cuts it in Node', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	const want = await tiled(T_SAMPLE);
	await page.goto('/');
	await expect(page.locator('.claims a[href="#seams"]')).toHaveCount(1);
	await page.waitForTimeout(500);
	expect(await page.locator('#run-tiling').getAttribute('data-done'), 'the run started before it was in view').toBeNull();
	await page.locator('#run-tiling .live-chart').scrollIntoViewIfNeeded();
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-done', 'ok', { timeout: 30000 });
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-same', 'true');
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-cuts', JSON.stringify(want.liberal));
	await expect(page.locator('#run-tiling .tl-cut-mark')).toHaveCount(want.liberal.length);
	expect(errors).toEqual([]);
});

// TextTiling on its own page: a text of the reader's own, its gaps read by pointer with the two blocks lit in the text,
// and the cutoff switched without running again
test('an algorithm\'s page tiles a text of the reader\'s own: cut as fastwsp cuts it, read by pointer, its cutoff switched', async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	const T = await import('../../src/notebook/tiling.js');
	const mine = [T.PIECES[3], T.PIECES[1], T.PIECES[0], T.PIECES[2]].join('\n\n');
	const want = await tiled(mine);
	await page.goto('/algorithms/lex-texttiling-depth/');
	await expect(page.locator('#run-tiling .sm-node.here')).toHaveAttribute('data-code', 'LEX-TEXTTILING-DEPTH');
	await page.locator('#run-tiling .tl-own summary').click();
	await page.locator('#tl-own-text').fill(mine);
	await page.locator('#run-tiling .tl-go').click();
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-done', 'ok', { timeout: 30000 });
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-same', 'true');
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-cuts', JSON.stringify(want.liberal));
	await expect(page.locator('#run-tiling .tl-began')).toHaveCount(0);
	// a pointer over the chart reads the gap under it out and lights its two blocks in the text
	const svg = page.locator('#run-tiling svg.live-svg');
	await svg.scrollIntoViewIfNeeded();
	const box = await svg.boundingBox();
	await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
	await expect(page.locator('#run-tiling .live-read')).toContainText(/^Gap \d+, after word [\d,]+: the blocks either side have a cosine of /);
	expect(await page.locator('#run-tiling .tl-l').count()).toBeGreaterThan(0);
	expect(await page.locator('#run-tiling .tl-r').count()).toBeGreaterThan(0);
	await page.mouse.move(0, 0);
	await expect(page.locator('#run-tiling .tl-l')).toHaveCount(0);
	// the fixed cutoff, chosen after the run: the cuts it gives, drawn and marked, without running again
	await page.locator(`#run-tiling .tl-cut input[value="${T.CUTOFFS[2].id}"]`).check();
	await expect(page.locator('#run-tiling')).toHaveAttribute('data-cuts', JSON.stringify(want.fixed));
	await expect(page.locator('#run-tiling .tl-cut-mark')).toHaveCount(want.fixed.length);
	expect(errors).toEqual([]);
});

// the second notebook, as it was stored: shown whole at every width, what each cell printed laid out as it printed
// it, and a law reached from an algorithm's page lands on its lines, its test there to read in full
test('the second notebook shows what it printed as it was stored, no wider than the window, a law reached from an algorithm\'s page', async ({ page }) => {
	const SC = json('../../src/data/scaffold.json');
	await page.goto('/notebook/scaffold/');
	for (const w of [320, 390, 768, 1366]) {
		await page.setViewportSize({ width: w, height: 900 });
		expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${w} px`).toBeLessThanOrEqual(0);
		// what each cell printed wraps rather than scrolls, so every law's test is read in full at any width
		const hidden = await page.$$eval('.nb-out', (els) => els.filter((e) => e.scrollWidth > e.clientWidth).length);
		expect(hidden, `${w} px: a cell's output scrolls`).toBe(0);
	}
	expect(await page.$$eval('.nb-out', (els) => els.map((e) => e.textContent))).toEqual(SC.cells.filter((c) => c.output).map((c) => c.output.replace(/\n$/, '')));
	expect(await page.locator('math mtext', { hasText: /^\\/ }).count(), 'a command is set as its name').toBe(0);
	// from the page of an algorithm a law names, to the law: its lines marked, in view, its test a link at the tag
	const law = SC.laws.find((l) => l.codes.includes('SYM-CANONICAL'));
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/algorithms/sym-canonical/#notebook');
	await page.locator(`a[href="/notebook/scaffold/#law-${law.n}"]`).click();
	await expect(page).toHaveURL(new RegExp(`/notebook/scaffold/#law-${law.n}$`));
	const target = page.locator(`#law-${law.n}`);
	await expect(target).toBeInViewport();
	expect(await target.evaluate((e) => getComputedStyle(e).outlineStyle)).toBe('solid');
	await expect(target.locator('.nb-held a')).toHaveAttribute('href', new RegExp(`/blob/v${SC.version.replace(/\./g, '\\.')}/${law.path.replace(/\./g, '\\.')}#L${law.line}$`));
	await expect(target).toContainText(`held by ${law.path}::${law.test}`);
});

test('the second notebook\'s laws run again here, in a Worker, at a button: every cell prints what it printed when stored', async ({ page }) => {
	const SC = json('../../src/data/scaffold.json');
	await page.goto('/notebook/scaffold/');
	const run = page.locator('#run-laws');
	await expect(run.locator('.live-status')).toHaveText('Not run yet.');
	await run.locator('button').click();
	await expect(run).toHaveAttribute('data-done', 'same', { timeout: 60000 });
	await expect(run.locator('.live-status')).toContainText(`All ${SC.laws.length} laws green`);
	const code = SC.cells.flatMap((c, i) => (c.type === 'code' ? [i] : []));
	await expect(page.locator('.nb-here')).toHaveCount(code.length);
	for (const i of code) {
		const cell = page.locator(`.nb-cell[data-cell="${i}"]`);
		await expect(cell).toHaveAttribute('data-same', 'true');
		expect(await cell.locator('.nb-here pre').textContent()).toBe(SC.cells[i].output.replace(/\n$/, ''));
	}
	// run again: the cells printed here are replaced, not added to
	await run.locator('button').click();
	await expect(run).toHaveAttribute('data-done', 'same', { timeout: 60000 });
	await expect(page.locator('.nb-here')).toHaveCount(code.length);
});

// the design (LLD), taken apart into pages, and the site's other pages that are not an algorithm's or a person's: none
// wider than the window from a phone to a laptop, every formula inside its place, and the menu's six items in one
// line, none scrolled out of sight, from 320 px up
const LLD = json('../../src/data/lld.json');
test('the design\'s pages and the site\'s top pages are no wider than the window, their formulas fit, and the menu shows all seven in one line', async ({ page }) => {
	test.setTimeout(240000);
	const parts = LLD.headings.filter((h) => h.level === 3 && /^6\.\d+ /.test(h.title)).map((h) => `/lld/${h.title.split(' ')[0].replace('.', '-')}/`);
	const paths = ['/', '/algorithms/', '/wspds/', '/people/', '/notebook/', '/notebook/scaffold/', '/play/', '/play/find/', '/play/guess/', '/play/turns/', '/play/weigh/', '/play/learn/', '/play/rules/', '/play/squeeze/', '/play/stops/', '/licenses/', '/lld/', ...Array.from({ length: 12 }, (_, k) => `/lld/${k}/`), ...parts];
	expect(parts.length).toBeGreaterThanOrEqual(33);
	const bad = [];
	for (const path of paths) {
		await page.goto(path);
		for (const w of [320, 390, 1366]) {
			await page.setViewportSize({ width: w, height: 900 });
			const wide = await page.evaluate(async () => { await document.fonts.ready; return document.documentElement.scrollWidth - innerWidth; });
			if (wide > 0) bad.push(`${path} at ${w} px: ${wide} px wider than the window`);
			const nav = await page.evaluate(() => { const n = document.querySelector('.site-nav'); return { items: n.querySelectorAll('a').length, over: n.scrollWidth - n.clientWidth }; });
			if (nav.items !== 7 || nav.over > 0) bad.push(`${path} at ${w} px: the menu has ${nav.items} items, ${nav.over} px of them out of sight`);
			if (path.startsWith('/lld/')) for (const [i, l] of (await measure(page)).entries()) if (l.past > 0.5 || l.scrolls > 1 || l.clips > 0) bad.push(`${path} formula ${i + 1} at ${w} px: ${l.past.toFixed(1)} px past its place, ${l.scrolls} scrolled, ${l.clips} cut`);
		}
	}
	expect(bad, bad.join('\n')).toEqual([]);
});

// A page that takes the window's whole width (the playground's plays, the map of every algorithm) begins its
// breadcrumb where it begins itself, on a screen however wide: once the breadcrumb kept the narrow pages' measure and
// stood in from the left edge of all under it.
test('on a page as wide as the window the breadcrumb begins where the page does, at every width', async ({ page }) => {
	const bad = [];
	for (const path of ['/play/', '/play/find/', '/play/guess/', '/play/turns/', '/play/weigh/', '/play/learn/', '/play/rules/', '/play/squeeze/', '/play/stops/', '/algorithms/stack/']) {
		await page.goto(path);
		expect(await page.evaluate(() => document.body.classList.contains('wide-page')), `${path} is a page as wide as the window`).toBe(true);
		for (const w of [390, 1024, 1366, 1680, 1920, 2560]) {
			await page.setViewportSize({ width: w, height: 900 });
			const m = await page.evaluate(() => {
				const left = (e) => e.getBoundingClientRect().left;
				return { crumbs: left(document.querySelector('.crumbs ol')), page: left(document.querySelector('main .page-head') || document.querySelector('main > *')), wide: document.documentElement.scrollWidth - innerWidth };
			});
			if (Math.abs(m.crumbs - m.page) > 1) bad.push(`${path} at ${w} px: the breadcrumb begins at ${m.crumbs.toFixed(1)} and the page at ${m.page.toFixed(1)}`);
			if (m.wide > 0) bad.push(`${path} at ${w} px: ${m.wide} px wider than the window`);
		}
	}
	expect(bad, bad.join('\n')).toEqual([]);
});

// The menu at every width between a small phone and a wide screen: its seven places on one line, each whole and in
// sight, none on another, the name and the two buttons beside or above them, and nothing wider than the window. Under
// 761 px the places have a line of their own; from there up the header is one line.
test('the menu keeps its seven places on one line at every width, each whole and apart from the next', async ({ page }) => {
	await page.goto('/play/');
	await page.evaluate(() => document.fonts.ready);
	const bad = [];
	for (const w of [320, 333, 340, 360, 375, 390, 412, 480, 560, 640, 641, 700, 760, 761, 800, 900, 1000, 1001, 1100, 1366]) {
		await page.setViewportSize({ width: w, height: 800 });
		const m = await page.evaluate(() => {
			const nav = document.querySelector('.site-nav'), links = [...nav.querySelectorAll('a')].map((a) => a.getBoundingClientRect()), n = nav.getBoundingClientRect();
			const size = parseFloat(getComputedStyle(nav.querySelector('a')).fontSize);
			return {
				names: [...nav.querySelectorAll('a')].map((a) => a.textContent), rows: new Set(links.map((r) => Math.round(r.top))).size, over: nav.scrollWidth - nav.clientWidth,
				out: links.filter((r) => r.left < -0.5 || r.right > innerWidth + 0.5).length, apart: Math.min(...links.slice(1).map((r, i) => r.left - links[i].right + 2 * parseFloat(getComputedStyle(nav.querySelector('a')).paddingLeft))),
				size, head: document.querySelector('.site-head').getBoundingClientRect().height, navTop: n.top, brandBottom: document.querySelector('.brand').getBoundingClientRect().bottom,
				wide: document.documentElement.scrollWidth - innerWidth,
			};
		});
		if (m.names.join(' ') !== 'Algorithms WSPDS People Notebook Play LLD Lab') bad.push(`${w} px: the menu reads ${m.names.join(' ')}`);
		if (m.rows !== 1) bad.push(`${w} px: the menu's places stand on ${m.rows} lines`);
		if (m.over > 0 || m.out > 0) bad.push(`${w} px: ${m.over} px of the menu out of sight, ${m.out} places past the window`);
		if (m.apart < 4) bad.push(`${w} px: two names are ${m.apart.toFixed(1)} px apart`);
		if (m.size < 12) bad.push(`${w} px: the menu is set at ${m.size} px`);
		if (m.wide > 0) bad.push(`${w} px: the page is ${m.wide} px wider than the window`);
		if (w > 760 && m.head > 62) bad.push(`${w} px: the header is ${m.head} px tall, not one line`);
		if (w <= 760 && m.navTop < m.brandBottom - 1) bad.push(`${w} px: the menu is not on a line of its own under the name`);
	}
	expect(bad, bad.join('\n')).toEqual([]);
});

// a heading of the design whose words changed keeps the anchor it had: a link made before 0.8.10 to §5.5, when it
// counted 21 capabilities, lands on it now that it counts 23, just where a link to its new anchor lands, in full view
test('a link to an anchor the design had before its words changed still lands on its heading, below the header', async ({ page }) => {
	const h = page.locator('h2:has([id="55-measure-21-capabilities-mean-cds-912"])');
	const lands = async (hash) => {
		await page.goto('/lld/');
		await page.goto(`/lld/5/#${hash}`);
		await expect(h).toBeInViewport({ ratio: 1 });
		const [top, under] = await Promise.all([h.evaluate((e) => e.getBoundingClientRect().top), page.locator('.site-head').evaluate((e) => e.getBoundingClientRect().bottom)]);
		expect(top).toBeGreaterThanOrEqual(under);
		return top;
	};
	await page.goto('/lld/5/');
	const now = await h.getAttribute('id');
	expect(now).toMatch(/^55-measure-/);
	expect(now).not.toBe('55-measure-21-capabilities-mean-cds-912');
	expect(Math.abs(await lands('55-measure-21-capabilities-mean-cds-912') - await lands(now))).toBeLessThan(2);
});

// the design's side list: §6's parts always open, a find by a section's name, the algorithms it designs and its
// question, then through the design's own text once it has come, a few words of it shown where it was found
test('beside each page of the design, the list of its sections finds by name, by number and through its text', async ({ page }) => {
	await page.goto('/lld/4/');
	const side = page.locator('.lld-side details.sw');
	if (!(await side.evaluate((d) => d.open))) await page.locator('.lld-side summary').click();
	const visible = page.locator('.lld-side li:visible > a');
	// §6's parts open on a page of another chapter, and that chapter's own sections; §5's folded
	await expect(page.locator('.lld-side a[href="/lld/6-32/"]')).toBeVisible();
	await expect(page.locator('.lld-side a[href="/lld/4/#45-the-second-scoring"]')).toBeVisible();
	await expect(page.locator('.lld-side a[href^="/lld/5/#51-"]')).toBeHidden();
	const before = await visible.count();
	const q = page.locator('.lld-side .sw-q');
	// by name: the algorithm a part designs finds it, and Enter opens it before the sections found in the text
	await q.fill('kappa');
	await expect(page.locator('.lld-side .sw-n')).toContainText(/^\d+ of \d+ sections \(1 by name, \d+ in the text\): Enter opens §6\.31/);
	await expect(page.locator('.lld-side li:visible > .lld-snip mark').first()).toHaveText(/kappa/i);
	await expect(page.locator('.lld-side a[href^="/lld/5/#55-"]')).toBeVisible();
	// a number finds its section alone
	await q.fill('§6.3');
	await expect(visible).toHaveCount(2);
	await expect(page.locator('.lld-side li:not(.ctx):visible > a')).toHaveAttribute('href', '/lld/6-3/');
	// through the text alone, accents and case aside
	await q.fill('RUGER ossen');
	await expect(page.locator('.lld-side .sw-n')).toContainText(/in the text/);
	// found in the text alone, the section whose name holds a word typed is the one Enter opens
	await q.fill('simplex dual');
	await expect(page.locator('.lld-side .sw-n')).toContainText(/ in the text: Enter opens §6\.32,/);
	await q.fill('zzz kappa');
	await expect(page.locator('.lld-side .sw-n')).toContainText('No section has all those words');
	await q.press('Escape');
	await expect(q).toHaveValue('');
	await expect(visible).toHaveCount(before);
	await expect(page.locator('.lld-side .lld-snip')).toHaveCount(0);
	await q.fill('naive bayes laplace');
	await q.press('ArrowDown');
	await expect(page.locator('.lld-side a[href="/lld/6-27/"]')).toBeFocused();
	await page.keyboard.press('ArrowUp');
	await expect(q).toBeFocused();
	await q.press('Enter');
	await expect(page).toHaveURL(/\/lld\/6-27\/$/);
});

// whose the site is: the line to credit it by, on the home page and /licenses/, copies whole at its button, and fits the
// window; every page's footer says it too
test('the line to credit the site by has a copy button that copies it whole, and fits a phone', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	for (const [url, w] of [['/', 320], ['/licenses/', 1366]]) {
		await page.setViewportSize({ width: w, height: 800 });
		await page.goto(url + '#credit-line');
		const box = page.locator('#credit-line');
		const line = (await box.locator('code').textContent()).trim();
		expect(line).toBe('© 2026 Peter Styk · fastwsp.com · the FastWSP project · CC BY 4.0');
		const b = box.locator('figcaption button.copy');
		await expect(b).toHaveText('copy');
		await b.click();
		await expect(b).toHaveText('copied');
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(line);
		const fit = await box.evaluate((e) => ({ right: e.getBoundingClientRect().right, scrolls: e.querySelector('pre').scrollWidth - e.querySelector('pre').clientWidth }));
		expect(fit.right).toBeLessThanOrEqual(w);
		expect(fit.scrolls).toBeLessThanOrEqual(0);
		await expect(page.locator('.foot-rights')).toContainText('crediting Peter Styk, fastwsp.com and the FastWSP project');
	}
});

// ---------------------------------------------------------------- a pointer at rest
// Where the site reads out what a pointer points at, outside the playground: the page, how it is brought to rest, the
// things pointed at, the line read out, and what shows a thing pointed at (the line begins with its code or its name;
// a step of a run is the step shown)
const three = async (page) => {
	await page.locator('#three .th-grid:not(.th-docs)').scrollIntoViewIfNeeded();
	await expect(page.locator('#three')).toHaveAttribute('data-done', 'ok', { timeout: 90000 });
};
// a run started by the keys, so the page has heard of no pointer when the run is done
const ran = (id) => async (page) => {
	await page.locator(`${id} .live-go`).focus();
	await page.keyboard.press('Enter');
	await expect(page.locator(id)).toHaveAttribute('data-done', 'ok', { timeout: 60000 });
};
const byCode = (s, which) => s.read.startsWith(`${s[which].id}: `), byName = (s, which) => s.read.startsWith(`${s[which].label}: `), byStep = (s, which) => s[which].pressed === 'true';
const steps = (id) => ({ open: ran(id), sel: `${id} .gr-step`, read: `${id} .live-read`, marks: `${id} .gr-step[aria-pressed="true"]`, points: byStep });
const AT_REST = [
	{ what: 'the map of every algorithm', path: '/algorithms/stack/', sel: '.sa-svg .sx-node', read: '.sa-say', points: byCode },
	{ what: 'the map on an algorithm\'s page', path: '/algorithms/rank-pagerank/', sel: 'figure.sx .sx-node', read: 'figure.sx .sx-say', points: byCode },
	{ what: 'the squares of the home page', path: '/', open: three, sel: '#three .th-grid:not(.th-docs) a', read: '#three .th-read', points: byName },
	{ what: 'the library\'s own examples on the home page', path: '/', open: three, sel: '#three .th-docs a', read: '#three .th-read', points: byName },
	{ what: 'the steps of a network grown', path: '/algorithms/grow-net2deeper/', ...steps('#run-grow') },
	{ what: 'the steps of a network moved by its symmetries', path: '/algorithms/sym-copy/', ...steps('#run-sym') },
	{ what: 'the ways a network is mended', path: '/algorithms/repair-by-reading/', ...steps('#run-repair') },
];
// The way of it is one for the whole site (pointing.mjs): the page moved under a pointer at rest, the first a page
// hears of a pointer, a move of one pixel, a finger, and the pointer's own wheel.
for (const { what, path, open, ...place } of AT_REST) test(`a page that moves under a pointer at rest points at nothing; a pointer that moves does, and a finger, and the pointer's own wheel: ${what}`, async ({ page }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));
	await page.goto(path);
	if (open) await open(page);
	await pointing(page, { ...place, writes: true });
	expect(errors).toEqual([]);
});
