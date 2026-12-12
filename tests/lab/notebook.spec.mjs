// The notebook (/notebook/): every control of the bench pressed, and what it then does read from the page and from the
// library itself, in a real browser (the installed Chrome), against the site as built in dist/.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';

const D5 = { faulty: { 'one-number': [384, 128, 0], 'hot-unit': [8, 490, 14], 'spot-the-difference': [48, 189, 275], mirrored: [48, 275, 189] }, healthy: [48, 275, 189] };

async function open(page, query = '') {
	const errors = [], hosts = new Set();
	page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	page.on('request', (r) => hosts.add(new URL(r.url()).host));
	await page.goto('/notebook/' + query);
	await page.waitForFunction(() => window.bench && window.bench.ready);
	return { errors, hosts, host: new URL(page.url()).host };
}
const state = (page) => page.evaluate(() => window.bench.state());
async function puzzle(page, id) {
	await page.click(`#puzzles button[data-id="${id}"]`);
	await expect(page.locator(`#puzzles button[data-id="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
}

test('loads from the site alone; the notebook\'s checks hold in this browser', async ({ page }) => {
	const { errors, hosts, host } = await open(page);
	const checks = await page.evaluate(() => window.bench.checks);
	expect(checks.filter((c) => !c.ok), 'checks that differ').toEqual([]);
	expect(checks.length).toBeGreaterThanOrEqual(33);
	await expect(page.locator('#status')).toContainText(`${checks.length} of ${checks.length} checks as expected`);
	await expect(page.locator('#checks-sum')).toContainText(`${checks.length} of ${checks.length}`);
	expect(await page.locator('#checks-list').evaluate((d) => d.open), 'the list stays folded when every check holds').toBe(false);
	await page.click('#checks-sum');
	await expect(page.locator('#check-rows tr.ok')).toHaveCount(checks.length);
	expect([...hosts], 'every request goes to the site itself (no CDN)').toEqual([host]);
	expect(errors).toEqual([]);
	// nothing wider than the screen
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

test('every puzzle: a refused answer, an empty one, the full repair, a bad edit, the budget, starting again', async ({ page }) => {
	const { errors } = await open(page);
	const ids = await page.evaluate(() => window.bench.puzzles);
	expect(ids).toEqual(['one-number', 'hot-unit', 'spot-the-difference', 'mirrored', 'paddle']);
	for (const [i, id] of ids.entries()) {
		await puzzle(page, id);
		await expect(page.locator('#p-eyebrow')).toContainText(`Puzzle ${i + 1} of 5`);
		await expect(page.locator('#game-controls')).toBeVisible({ visible: id === 'paddle' });
		// the host's view: the task, never the rule or the fault
		await expect(page.locator('#view dt').first()).toHaveText('task');
		await expect(page.locator('#view')).toContainText('repair');
		await expect(page.locator('#view')).not.toContainText(/hot_unit|output_bias|swapped|mirrored/);
		const s0 = await state(page);
		if (D5.faulty[id]) expect(s0.decisions, `${id}: the faulty truck's decisions`).toEqual(D5.faulty[id]);
		await expect(page.locator('#ask')).toHaveText('Ask the host (5 left)');

		// an answer that does not read is refused, not thrown, and spends an ask
		await page.fill('#edit', 'this is not a statement');
		await page.click('#ask');
		await expect(page.locator('#verdicts li').last()).toHaveText(/^Refused: does not read/);
		// an empty answer changes nothing: recovery 0
		await page.fill('#edit', '');
		await page.click('#ask');
		await expect(page.locator('#verdicts li').last()).toHaveText(/^Recovery 0, changing 0 of the weights: not a full repair yet/);

		// a bad edit is not applied, and says which line
		await page.fill('#edit', 'L1.W[0, 0] = 1\nL9.b[0] = 1');
		await page.click('#apply');
		await expect(page.locator('#msg')).toHaveClass(/bad/);
		await expect(page.locator('#msg')).toContainText('line 2');
		expect((await state(page)).changed, 'nothing applied').toEqual([]);

		// the facilitator's repair, applied, then judged by the host
		const fix = await page.evaluate(() => window.bench.fix());
		await page.click('#reveal summary');
		await expect(page.locator('#reveal-fix')).toHaveText(fix);
		await page.fill('#edit', fix);
		await page.click('#apply');
		await expect(page.locator('#msg')).toHaveClass(/ok/);
		const s1 = await state(page);
		expect(s1.changed.length, `${id}: one changed weight per statement`).toBe(fix.trim().split('\n').length);
		if (D5.faulty[id]) expect(s1.decisions, `${id}: repaired, the truck decides as the healthy one`).toEqual(D5.healthy);
		await page.click('#ask');
		await expect(page.locator('#verdicts li.full')).toHaveCount(1);
		await expect(page.locator('#verdicts li').last()).toHaveText(/^Recovery 1, changing \d+\/\d+ of the weights: a full repair\./);
		await expect(page.locator('#ask')).toHaveText('Ask the host (2 left)');
		await page.click('#ask'); await page.click('#ask');
		await expect(page.locator('#ask')).toHaveText('No asks left');
		await expect(page.locator('#ask')).toBeDisabled();
		await expect(page.locator('#verdicts li')).toHaveCount(5);

		// start again: the puzzle as it was posed
		await page.click('#clear');
		const s2 = await state(page);
		expect(s2.budget).toBe(5);
		expect(s2.changed).toEqual([]);
		expect(s2.decisions).toEqual(s0.decisions);
		await expect(page.locator('#edit')).toHaveValue('');
		await expect(page.locator('#verdicts li')).toHaveCount(0);
		await expect(page.locator('#ask')).toBeEnabled();
	}
	expect(errors).toEqual([]);
});

test('the paddle: the faulty network misses, the repaired one catches every ball, on the same balls', async ({ page }) => {
	const { errors } = await open(page);
	await puzzle(page, 'paddle');
	await page.click('#run');
	await expect(page.locator('#run')).toHaveText('Play');
	await page.click('#restart');
	expect((await state(page)).game).toMatchObject({ played: 0, caught: 0, paddle: 4, running: false });
	for (let k = 0; k < 60; k++) await page.click('#step');
	const broken = (await state(page)).game;
	expect(broken.played).toBe(6);
	expect(broken.caught, 'the faulty paddle misses').toBeLessThan(6);
	await expect(page.locator('#hud')).toContainText(`Caught ${broken.caught} of 6`);
	await page.fill('#edit', await page.evaluate(() => window.bench.fix()));
	await page.click('#apply');
	expect((await state(page)).game.played, 'the run starts again on applying').toBe(0);
	for (let k = 0; k < 60; k++) await page.click('#step');
	expect((await state(page)).game).toMatchObject({ played: 6, caught: 6 });
	// play runs on by itself, pause holds it
	await page.click('#run');
	await expect(page.locator('#run')).toHaveText('Pause');
	const before = (await state(page)).game.played;
	await page.waitForTimeout(3400);
	const after = (await state(page)).game;
	expect(after.played, 'a ball falls in about three seconds').toBeGreaterThan(before);
	expect(after.caught).toBe(after.played);
	await page.click('#run');
	const held = (await state(page)).game.played;
	await page.waitForTimeout(800);
	expect((await state(page)).game.played).toBe(held);
	expect(errors).toEqual([]);
});

test('a line or a unit clicked in the network opens its knobs; the cube names a situation', async ({ page }) => {
	const { errors } = await open(page);
	await puzzle(page, 'one-number');
	await page.locator('#scene').scrollIntoViewIfNeeded();   // the mouse reaches only what is in the viewport
	const box = await page.locator('#scene').boundingBox();
	await page.mouse.move(box.x + 5, box.y + 5);      // the pointer on the stage stops the cube turning
	for (const [addr, unit, what, value] of [['L3.b[0]', '3:0', 'the output wait', '4'], ['L3.W[1, 0]', '3:1', 'the output refuel', '8'], ['L1.W[0, 0]', '1:0', 'L1 unit 0', '1']]) {
		const p = await page.evaluate((a) => window.bench.screenOf(a), addr);
		expect(p, addr).not.toBeNull();
		await page.mouse.click(box.x + p.x, box.y + p.y);
		await expect(page.locator('#sel-what')).toHaveText(`· ${what}`);
		await expect(page.locator('#unit')).toHaveValue(unit);
		const row = page.locator(`#knobs .k[data-addr="${addr}"]`);
		await expect(row, `${addr}: its knob is marked`).toHaveClass(/focus/);
		await expect(row.locator('input[type=text]')).toHaveValue(value);
		expect(await page.evaluate(() => window.bench.pickText())).toMatch(/selected: its knobs are under the picture/);
	}
	expect((await state(page)).changed, 'selecting changes nothing').toEqual([]);
	// the warm-up, by its knob: the bias back to 1, typed exactly; the edit box then holds the library's own statement
	await page.selectOption('#unit', '3:0');
	const bias = page.locator('#knobs .k[data-addr="L3.b[0]"] input[type=text]');
	await bias.fill('1'); await bias.press('Enter');
	expect((await state(page)).decisions).toEqual(D5.healthy);
	expect((await state(page)).changed).toEqual(['L3.b[0]']);
	await expect(page.locator('#edit')).toHaveValue('L3.b[0] = 1\n');
	// a situation in the cube: its inputs and the network's decision (the page may have scrolled: measure again)
	await page.locator('#scene').scrollIntoViewIfNeeded();
	const box2 = await page.locator('#scene').boundingBox();
	await page.mouse.move(box2.x + 5, box2.y + 5);
	await page.waitForTimeout(300);
	const c = await page.evaluate(() => window.bench.cubeAt(0));
	await page.mouse.move(box2.x + c.x, box2.y + c.y);
	await expect.poll(() => page.evaluate(() => window.bench.pickText())).toMatch(/fuel \d · load \d · dist \d: the network says (wait|refuel|deliver)/);
	// pointing at a situation moves the situation's sliders to it
	const named = (await page.evaluate(() => window.bench.pickText())).match(/fuel (\d) · load (\d) · dist (\d)/).slice(1);
	for (const [i, v] of named.entries()) await expect(page.locator(`#in${i}-out`)).toHaveText(v);
	expect(errors).toEqual([]);
});

test('the knobs: a slider, exact numbers, loudness, the switch and the wiring each repair or break, exactly', async ({ page }) => {
	const { errors } = await open(page);
	// the warm-up by its slider: half a unit a step, 4 down to 1, then back to the puzzle's value
	await puzzle(page, 'one-number');
	await expect(page.locator('#unit'), 'the warm-up opens on its output').toHaveValue('3:0');
	const range = page.locator('#knobs .k[data-addr="L3.b[0]"] input[type=range]');
	for (let k = 0; k < 6; k++) await range.press('ArrowLeft');
	expect(await page.evaluate(() => window.bench.value('L3.b[0]'))).toBe('1');
	expect((await state(page)).decisions).toEqual(D5.healthy);
	await page.locator('#knobs .k[data-addr="L3.b[0]"] button.reset').click();
	expect(await page.evaluate(() => window.bench.value('L3.b[0]'))).toBe('4');
	expect((await state(page)).decisions).toEqual(D5.faulty['one-number']);
	await expect(page.locator('#edit')).toHaveValue('');
	// a number that is not exact is refused, and nothing changes
	const text = page.locator('#knobs .k[data-addr="L3.b[0]"] input[type=text]');
	await text.fill('four'); await text.press('Enter');
	await expect(text).toHaveAttribute('aria-invalid', 'true');
	await expect(page.locator('#msg')).toHaveClass(/bad/);
	expect((await state(page)).changed).toEqual([]);
	await text.fill('-1/2'); await text.press('Enter');
	await expect(text).not.toHaveAttribute('aria-invalid', 'true');
	expect(await page.evaluate(() => window.bench.value('L3.b[0]'))).toBe('-1/2');

	// the hot unit, by loudness: one unit turned down twenty times is the healthy truck again, and the host says so
	await puzzle(page, 'hot-unit');
	await page.selectOption('#unit', '1:1');
	for (let k = 0; k < 5; k++) await page.locator('#gain').press('ArrowLeft');
	await expect(page.locator('#gain-out')).toHaveText('×1/20');
	expect((await state(page)).decisions).toEqual(D5.healthy);
	await page.click('#ask');
	await expect(page.locator('#verdicts li').last()).toHaveText(/a full repair\./);
	// the switch: a unit off is its weights and bias at zero; on again puts back what it held
	await page.selectOption('#unit', '1:0');
	const sw = page.locator('#unit-on');
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	await sw.click();
	await expect(sw).toHaveAttribute('aria-checked', 'false');
	await expect(page.locator('#gain')).toBeDisabled();
	for (const v of await page.locator('#knobs .k input[type=text]').all()) await expect(v).toHaveValue('0');
	expect((await state(page)).decisions).not.toEqual(D5.healthy);
	await sw.click();
	await expect(sw).toHaveAttribute('aria-checked', 'true');
	expect((await state(page)).decisions).toEqual(D5.healthy);

	// the two invisible faults, by the wiring
	for (const [id, label] of [['spot-the-difference', 'Swap refuel ⇄ deliver'], ['mirrored', 'Swap fuel ⇄ dist']]) {
		await puzzle(page, id);
		await page.click(`#wiring button:text-is("${label}")`);
		expect((await state(page)).decisions, `${id}: swapped back`).toEqual(D5.healthy);
		expect((await page.locator('#edit').inputValue()).trim(), `${id}: the edit box holds the swap`).toBe((await page.evaluate(() => window.bench.fix())).trim());
		await page.click('#ask');
		await expect(page.locator('#verdicts li').last()).toHaveText(/a full repair\./);
	}

	// the situation: a slider moves it; the maths and the label say what the library decides there, worked out exactly
	await puzzle(page, 'one-number');
	await page.locator('#in0').press('End');
	await expect(page.locator('#in0-out')).toHaveText('7');
	const says = await page.locator('#says b').innerText();
	expect(await page.evaluate(() => window.bench.formula())).toContain(`=${says}`);
	expect(await page.evaluate(() => window.bench.formula())).toContain('argmax');
	await page.selectOption('#unit', '1:2');
	expect(await page.evaluate(() => window.bench.formula())).toMatch(/^h2\(1\)=max/);
	for (const id of ['one-number', 'hot-unit', 'spot-the-difference', 'mirrored', 'paddle']) {
		await puzzle(page, id);
		expect(await page.evaluate(() => window.bench.agree()), `${id}: the exact sums decide as the library at every point`).toBe(id === 'paddle' ? 100 : 512);
	}
	// the paddle: a situation slider stops the run and places the ball
	await page.locator('#in0').press('Home');
	expect((await state(page)).game).toMatchObject({ ball: 0, running: false });
	await expect(page.locator('#run')).toHaveText('Play');

	// the same in code, in three languages (each one run by tools/lab-check.mjs)
	await puzzle(page, 'one-number');
	await page.selectOption('#unit', '3:0');
	await page.locator('#knobs .k[data-addr="L3.b[0]"] input[type=text]').fill('1');
	await page.locator('#knobs .k[data-addr="L3.b[0]"] input[type=text]').press('Enter');
	for (const [lang, has] of [['python', ['from_rule("D5")', 'plant(table.reference, "output_bias", row=0)', 'L3.b[0] = 1']],
		['javascript', ['make.data.fromRule("D5", 20261204)', '{ row: 0 }', 'L3.b[0] = 1']], ['rust', ['Fault::OutputBias { row: 0 }', 'r#"', 'L3.b[0] = 1']]]) {
		await page.click(`#tab-${lang}`);
		await expect(page.locator(`#tab-${lang}`)).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('#panel-edit')).toBeHidden();
		for (const h of has) await expect(page.locator('#code')).toContainText(h);
	}
	await page.click('#tab-edit');
	await expect(page.locator('#panel-edit')).toBeVisible();
	await expect(page.locator('#panel-code')).toBeHidden();

	// the credits, from the library's registry (registry.json, written by the build)
	await expect(page.locator('#puzzle-caps')).toContainText('FAULT-VARAM');
	await expect(page.locator('#puzzle-caps')).toContainText('Varam, Aminosharieh Najafi & Atienza 2026');
	await expect(page.locator('#formula-caps')).toContainText('NET-FORWARD');
	await expect(page.locator('#edit-caps')).toContainText('Reini 2026');
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'nothing wider than the screen').toBe(true);
	expect(errors).toEqual([]);
});

test('light and dark: by the system, and by ?theme=', async ({ page }) => {
	await page.emulateMedia({ colorScheme: 'light' });
	await open(page);
	const light = (await state(page)).clear;
	await page.emulateMedia({ colorScheme: 'dark' });
	await expect.poll(async () => (await state(page)).clear).not.toBe(light);
	expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
	await page.emulateMedia({ colorScheme: 'light' });
	await open(page, '?theme=dark');
	expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('dark');
});
