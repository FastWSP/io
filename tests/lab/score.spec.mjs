// The WSPDS score card, as laid out: on /wspds/, where the method's worked examples stand in a list of their own, and on every algorithm's page,
// in a real browser (the installed Chrome), against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const LIB = JSON.parse(readFileSync(new URL('../../src/data/library.json', import.meta.url), 'utf8'));
const W = JSON.parse(readFileSync(new URL('../../src/data/wspds.json', import.meta.url), 'utf8'));
const slug = (code) => code.toLowerCase();

// each row of each card (G, K, C, S): its letter, its points and its word inside the card and on one line; a rule
// meant for the list round the cards once set each row as one of the list's own, its points out past the card's edge
// and its word on a line of its own
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('aside.wspds')].filter((a) => a.offsetParent).flatMap((card, k) => {
	const c = card.getBoundingClientRect();
	return [...card.querySelectorAll('.wb-parts li')].map((li) => {
		const parts = [...li.children].map((x) => x.getBoundingClientRect());
		const out = Math.max(0, ...parts.map((r) => Math.max(c.left - r.left, r.right - c.right, c.top - r.top, r.bottom - c.bottom)));
		const oneLine = Math.max(...parts.map((r) => r.top)) < Math.min(...parts.map((r) => r.bottom));
		return { card: k + 1, row: li.firstElementChild.textContent, parts: parts.length, out, oneLine };
	});
}));
const faults = (where, list) => list.flatMap((r) => [
	...(r.parts !== 3 ? [`${where}: card ${r.card}, row ${r.row} has ${r.parts} parts, not 3`] : []),
	...(r.out > 0.5 ? [`${where}: card ${r.card}, row ${r.row} reaches ${r.out.toFixed(1)} px past its card`] : []),
	...(!r.oneLine ? [`${where}: card ${r.card}, row ${r.row} is not on one line`] : []),
]);

test('on /wspds/, each score card holds its own rows, one line each, at every width', async ({ page }) => {
	await page.goto('/wspds/');
	const bad = [];
	for (const w of [320, 390, 768, 1024, 1170, 1366]) {
		await page.setViewportSize({ width: w, height: 900 });
		const list = await rows(page);
		// one card for each worked example the method gives, four rows each
		expect(list.length, 'the examples\' cards, four rows each').toBe(4 * W.method.examples.length);
		bad.push(...faults(`/wspds/ at ${w} px`, list));
	}
	expect(bad, bad.join('\n')).toEqual([]);
});

test('on every algorithm\'s page, its score card holds its own rows, one line each', async ({ page }) => {
	const bad = [];
	for (const c of LIB.capabilities) {
		const path = `/algorithms/${slug(c.code)}/`;
		await page.goto(path, { waitUntil: 'domcontentloaded' });
		const list = await rows(page);
		expect(list.length, `${path} shows its card`).toBeGreaterThanOrEqual(4);
		bad.push(...faults(path, list));
	}
	expect(bad, bad.join('\n')).toEqual([]);
});
