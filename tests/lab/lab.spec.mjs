// The lab (/lab/): every scene played, every knob turned (by the keys, and some by a real drag, the wheel and a double
// click), the library searched, the history pressed, the maths folded, the world tapped, and what it then shows read
// back from the page and, where it can be, from the library itself, in a real browser (the installed Chrome), against
// the site as built in dist/. The counts are the registry's and the lab's own, so they follow each release.
//   npm run build && npm run test:lab
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { playgrounds } from '../../tools/playgrounds.mjs';
import { inWords } from '../../src/lab/words.js';
import { yearOf, yearSpan, originOf } from '../../src/lab/blocks.js';

const REG = JSON.parse(readFileSync(new URL('../../src/lab/registry.json', import.meta.url), 'utf8'));
const PG = playgrounds();
const N = REG.capabilities.length;
const WITH_PLACE = new Set(PG.places.flatMap((p) => p.codes));
const ON_BENCH = PG.tools.filter((c) => !WITH_PLACE.has(c));
const LAW = REG.capabilities.filter((c) => c.band === 'Law').length;

async function open(page, query = '?play=0') {
	const errors = [], hosts = new Set();
	page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	page.on('request', (r) => hosts.add(new URL(r.url()).host));
	await page.goto('/lab/' + query);
	await page.waitForFunction(() => window.lab && window.lab.ready, null, { timeout: 30000 });
	return { errors, hosts, host: new URL(page.url()).host };
}
const probe = (page) => page.evaluate(() => window.lab.probe());
// a panel by its icon on the edge (on a phone they start put away)
async function panel(page, id) {
	if (await page.locator(`[data-panel="${id}"]`).isHidden()) await page.locator(`button[data-open="${id}"]`).click();
	await expect(page.locator(`[data-panel="${id}"]`)).toBeVisible();
}
// a knob, by its group's caption and its own label
const kn = (page, group, label) => page.locator('#knobs .kgroup', { has: page.locator('.cap', { hasText: group }) })
	.locator('.kn', { has: page.locator('.lab', { hasText: new RegExp(`^${label}$`) }) });
async function turn(page, group, label, v) {
	const k = kn(page, group, label);
	await k.scrollIntoViewIfNeeded();
	await k.focus();
	if (v === +(await k.getAttribute('aria-valuemax'))) await k.press('End');
	else {
		await k.press('Home');
		for (let i = 0; i < 800 && +(await k.getAttribute('aria-valuenow')) < v; i++) await k.press('ArrowUp');
	}
	expect(+(await k.getAttribute('aria-valuenow')), `${group} ${label}`).toBe(v);
}
const chip = (page, text) => page.locator('#knobs .chip', { hasText: text }).first().click();
const press = (page, text) => page.locator('#knobs button:not(.chip):not(.lamp)', { hasText: text }).first().click();
const screenOf = (page, name) => page.evaluate((n) => { const m = BABYLON.EngineStore.LastCreatedScene.getMeshByName(n); return window.lab.screenOf(m); }, name);

test('loads from the site alone; every scene plays by itself and writes its maths', async ({ page }) => {
	const { errors, hosts, host } = await open(page, '');
	const ids = await page.evaluate(() => window.lab.scenes);
	expect(ids).toEqual(['bench', 'symmetry', 'intervals', 'repair']);
	for (const id of ids) {
		await page.locator(`#scenes button[data-id="${id}"]`).click();
		expect(await page.evaluate(() => window.lab.scene())).toBe(id);
		await expect(page.locator(`#scenes button[data-id="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
		if (!(await page.evaluate(() => window.lab.playing()))) await page.click('#play');
		const t0 = await page.evaluate(() => window.lab.t());
		await page.waitForTimeout(900);
		expect(await page.evaluate(() => window.lab.t()), `${id}: time moves`).toBeGreaterThan(t0);
		await expect(page.locator('#caption')).not.toBeEmpty();
		await expect(page.locator('#op-h')).not.toBeEmpty();
		// the bench counts the library's blocks as its tools, from the registry, and says so in both its titles
		if (id === 'bench') for (const t of ['#op-h', '#scene-title']) await expect(page.locator(t)).toContainText(`${inWords(N)} tools.`);
		expect((await page.evaluate(() => window.lab.maths())).length, `${id}: the maths panel`).toBeGreaterThan(40);
		expect(await page.locator('#knobs .kn, #knobs .chip').count(), `${id}: knobs`).toBeGreaterThan(1);
	}
	expect([...hosts], 'every request goes to the site itself (no CDN)').toEqual([host]);
	expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
	// the panels leave the world most of the window
	const free = await page.evaluate(() => window.lab.free());
	expect(free.left + free.right).toBeLessThan(page.viewportSize().width - 200);
	expect(errors).toEqual([]);
});

test('the player: pause, play, the track, a beat, the keys, speed, loop, from the start', async ({ page }) => {
	const { errors } = await open(page, '?scene=symmetry');
	await page.click('#play');
	expect(await page.evaluate(() => window.lab.playing())).toBe(false);
	await expect(page.locator('#play')).toHaveAttribute('aria-label', 'Play');
	const tr = await page.locator('#track').boundingBox();
	await page.mouse.click(tr.x + tr.width / 2, tr.y + tr.height / 2);
	expect(await page.evaluate(() => window.lab.t())).toBeCloseTo(18, 0);
	const beat = await page.locator('#beats .beat', { hasText: 'c below 0' }).boundingBox();
	await page.mouse.click(beat.x + 2, beat.y + beat.height / 2);
	expect(await page.evaluate(() => window.lab.t())).toBeGreaterThan(26.3);
	await expect(page.locator('#beats .beat.now')).toHaveText('c below 0');
	expect((await probe(page)).same, 'c = −1 breaks the function').toBeLessThan(512);
	await page.locator('#track').focus();
	await page.keyboard.press('ArrowLeft');
	expect(await page.evaluate(() => window.lab.t())).toBeLessThan(23);
	await page.click('#speed');
	await expect(page.locator('#speed')).toHaveText('2×');
	await page.click('#loop');
	await expect(page.locator('#loop')).toHaveAttribute('aria-pressed', 'false');
	await page.click('#loop');
	await page.evaluate(() => window.lab.seek(35.7));
	await page.click('#play');
	await page.waitForTimeout(900);
	expect(await page.evaluate(() => window.lab.t()), 'looped round to the start').toBeLessThan(5);
	await page.click('#restart');
	expect(await page.evaluate(() => window.lab.t())).toBeLessThan(1);
	expect(await page.evaluate(() => window.lab.playing())).toBe(true);
	expect(errors).toEqual([]);
});

// the bench's knobs: a chip in a group (by its caption), the answer's buttons, the block panel's tool
const chipIn = (page, cap, text) => page.locator('#knobs .kgroup', { has: page.locator('.cap', { hasText: cap }) })
	.locator('.chip', { hasText: new RegExp(`^${text}$`) });
const answer = (page, name) => page.locator('#knobs').getByRole('button', { name }).click();
const pose = async (page, kind, table) => { await chipIn(page, 'the problem', kind).click(); if (table) await chipIn(page, 'the table', table).click(); };

test('the bench: six problems on eight tables, scored by the library; what it refuses is marked and refused', async ({ page }) => {
	const { errors } = await open(page, '?scene=bench&play=0');
	// on the truck, each problem as the library poses it, scored before anything is turned
	const given = { write: ['3/32', 0, true], repair: ['0', '0', false], grow: [false, '275/512'], read: ['275/512', 0], healthy: [true, '0'], choose: [true, false, '1/3'] };
	for (const [kind, score] of Object.entries(given)) {
		await pose(page, kind, 'truck');
		const p = await probe(page);
		expect([p.kind, p.table, p.note], kind).toEqual([kind, 'D5', null]);
		expect(p.score, `${kind} on the truck`).toEqual(score);
		expect(await page.evaluate(() => window.lab.playing()), 'a knob pauses the play').toBe(false);
	}
	// nothing to write on parity (no rule list) or the curve (no classes): the chips say so, and the bench stays
	await pose(page, 'write', 'xor');
	for (const t of ['parity', 'curve']) {
		await expect(chipIn(page, 'the table', t)).toHaveClass(/\bno\b/);
		await expect(chipIn(page, 'the table', t)).toHaveAttribute('title', /.+/);
		await chipIn(page, 'the table', t).click();
		const p = await probe(page);
		expect([p.table, typeof p.note], `write on ${t} is refused`).toEqual(['D3', 'string']);
	}
	await pose(page, 'grow', 'parity');
	expect((await probe(page)).table).toBe('D4');
	// four gates, all passed, and the library's decisions on every situation of the table
	const p = await probe(page);
	expect(p.gates).toEqual([]);
	expect(p.n).toBe(64);
	await expect(page.locator('#knobs .readout')).toContainText('gates passed');
	expect(errors).toEqual([]);
});

test('repair on the truck: each fault; a knob turned back to R = 1; the library\'s repair; start again; zero feedback', async ({ page }) => {
	const { errors } = await open(page, '?scene=bench&play=0');
	await pose(page, 'repair', 'truck');
	const right = { 'hot unit': ['hot_unit', 224], swapped: ['swapped_outputs', 48], mirrored: ['mirrored_inputs', 110], 'bias \\+3': ['output_bias', 176] };
	for (const [chip, [fault, n]] of Object.entries(right)) {
		await chipIn(page, 'the fault', chip).click();
		const p = await probe(page);
		expect([p.fault, p.right, p.score], chip).toEqual([fault, n, ['0', '0', false]]);
	}
	// the planted bias is on L3 unit 0: turned down six half steps, 4 → 1, and the library scores it whole
	expect((await probe(page)).unit).toEqual([3, 0]);
	const bias = page.locator('#knobs .kn', { has: page.locator('.lab', { hasText: /^bias$/ }) }).first();
	await bias.scrollIntoViewIfNeeded();
	await bias.focus();
	for (let i = 0; i < 6; i++) await bias.press('ArrowDown');
	let p = await probe(page);
	expect([p.edit, p.score, p.right]).toEqual(['L3.b[0] = 1', ['1', '1/57', true], 512]);
	await expect(bias.locator('.led')).toHaveClass(/\bon\b/);
	await expect(page.locator('#knobs .readout')).toContainText('512 of 512');
	await expect.poll(async () => (await probe(page)).calls, 'one oracle call, once the knob rests').toBe(1);
	expect(await page.evaluate(() => window.lab.maths())).toMatch(/512\s+right,\s+from\s+176/);
	await answer(page, /start again/i);
	p = await probe(page);
	expect([p.edit, p.score]).toEqual(['', ['0', '0', false]]);
	await answer(page, /the library's repair/i);
	p = await probe(page);
	expect([p.edit, p.score]).toEqual(['L3.b[0] = 1', ['1', '1/57', true]]);
	await page.locator('#knobs .nav button').nth(1).click();
	expect((await probe(page)).unit).toEqual([3, 1]);
	// zero feedback: the score waits for submit
	await page.locator('#knobs').getByRole('switch', { name: /score as I go/ }).click();
	expect((await probe(page)).shown).toBe(false);
	await expect(page.locator('#knobs .readout').first()).toContainText('zero feedback');
	await answer(page, /^submit$/i);
	expect((await probe(page)).shown).toBe(true);
	// in the world: tap a unit, and the knobs are its numbers
	await page.waitForTimeout(900);
	const u = await screenOf(page, 'n:1:2');
	await page.mouse.click(u.x, u.y);
	expect((await probe(page)).unit).toEqual([1, 2]);
	expect(errors).toEqual([]);
});

test('read, choose, grow, write: a reading typed, a candidate kept, a silent unit, the reference', async ({ page }) => {
	const { errors } = await open(page, '?scene=bench&play=0');
	await pose(page, 'read', 'truck');
	const rules = page.locator('#knobs textarea.rules');
	await rules.fill('if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0');
	let p = await probe(page);
	expect([p.score, p.readAt]).toEqual([['1', 4], true]);
	await rules.fill('if x0 < 2: 1\nelse: 2');
	expect((await probe(page)).score).toEqual(['317/512', 1]);
	await rules.fill('if fuel < 2: 1');
	expect((await probe(page)).score).toEqual(['refused', ['does not read']]);
	await pose(page, 'choose');
	for (const [c, n, kept] of [['a', 224, false], ['b', 512, true], ['c', 176, false]]) {
		await page.locator('#knobs .chip', { hasText: new RegExp(`^${c}$`) }).click();
		await answer(page, /keep this one/);
		p = await probe(page);
		expect([p.right, p.score[1]], `candidate ${c}`).toEqual([n, kept]);
	}
	await pose(page, 'grow');
	expect((await probe(page)).score).toEqual([false, '275/512']);
	await answer(page, /a silent unit/);
	expect((await probe(page)).score).toEqual([true, '1']);
	await pose(page, 'write', 'threshold');
	p = await probe(page);
	expect([p.score, p.right, p.n]).toEqual([['5/8', 0, true], 10, 16]);
	await answer(page, /the reference/);
	expect((await probe(page)).score).toEqual(['1', 8, true]);
	expect(errors).toEqual([]);
});

test('the library and the world: names and people; a block with a place of its own flown to and back; a beacon; the history; the cameras', async ({ page }) => {
	const { errors } = await open(page, '?scene=bench&play=0');
	expect((await probe(page)).beacons).toBe(PG.places.length);
	// the library: every block by name and people; amber, those with a place of their own; blue, those more that work on the bench
	await panel(page, 'library');
	await expect(page.locator('#lib-list .lib-row')).toHaveCount(N);
	await expect(page.locator('#lib-list .lib-row.sys')).toHaveCount(WITH_PLACE.size);
	await expect(page.locator('#lib-list .lib-row.run')).toHaveCount(ON_BENCH.length);
	await page.fill('#lib-q', 'mcculloch');
	await expect(page.locator('#lib-list .lib-row')).toHaveCount(1);
	await expect(page.locator('#lib-list .lib-row b')).toHaveText('AND, OR, NOT, XOR');
	await expect(page.locator('#lib-list .lib-row em')).toContainText('McCulloch & Pitts 1943');
	// chosen, it is flown to: its own play, knobs, maths and cameras; the way back
	await page.locator('#lib-list .lib-row').first().click();
	expect(await page.evaluate(() => window.lab.system())).toBe('logic');
	expect(await page.evaluate(() => window.lab.selected())).toBe('BUILD-MCCULLOCH-PITTS');
	await expect(page.locator('#beats .beat').first()).toHaveText('AND');
	await expect(page.locator('#knobs button', { hasText: 'back' })).toBeVisible();
	await expect(page.locator('#cams button', { hasText: 'slate' })).toHaveCount(1);
	expect(await page.evaluate(() => window.lab.beacon('logic').shown), 'its beacon steps aside').toBe(false);
	expect(await page.evaluate(() => window.lab.maths())).toContain('relu');
	await page.locator('#knobs button', { hasText: 'back' }).click();
	expect(await page.evaluate(() => window.lab.system())).toBe(null);
	await expect(page.locator('#beats .beat').first()).toHaveText('the bench');
	await expect.poll(() => page.evaluate(() => window.lab.beacon('logic').shown), { timeout: 6000 }).toBe(true);
	// the play rises over the world; a beacon tapped there goes to its place; Esc comes back
	await page.evaluate(() => window.lab.seek(40));
	await page.waitForTimeout(2500);
	const at = await page.evaluate(() => window.lab.screenOf(window.lab.beacon('dice').hit));
	await page.mouse.click(at.x, at.y);
	expect(await page.evaluate(() => window.lab.system())).toBe('dice');
	await page.keyboard.press('Escape');
	expect(await page.evaluate(() => window.lab.system())).toBe(null);
	// search reaches what a block does, not only its name; bands; by year
	await panel(page, 'library');
	await page.fill('#lib-q', 'parity');
	expect(await page.locator('#lib-list .lib-row').count()).toBeGreaterThan(1);
	await page.fill('#lib-q', '');
	// every band starts shown: the law chip puts the Law band away, and back
	await page.locator('#lib-bands .chip', { hasText: 'law' }).click();
	await expect(page.locator('#lib-count')).toHaveText(`${N - LAW} of ${N}`);
	await page.locator('#lib-bands .chip', { hasText: 'law' }).click();
	await page.locator('#lib-sort button', { hasText: 'year' }).click();
	// by year, the block of the earliest credited year comes first, as the registry dates it (index order breaks a tie)
	const earliest = REG.capabilities.map((c, i) => [yearOf(c) || 9999, i, c.code]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2];
	await expect(page.locator('#lib-list .lib-row').first()).toHaveAttribute('data-code', earliest);
	// the history: a mark for each block
	await panel(page, 'history');
	expect(await page.locator('#hist i[data-code]').count()).toBe(N);
	// what it says of them is counted and dated from the registry, not typed
	const ry = REG.capabilities.filter((c) => originOf(c) === 'research').map(yearOf), py = REG.capabilities.filter((c) => originOf(c) === 'paper').map(yearOf);
	await expect(page.locator('#hist-say')).toHaveText(`${ry.length} from research ${yearSpan(ry)} · ${py.length} papers of ${yearSpan(py)} · ${N - ry.length - py.length} for fastwsp`);
	await page.locator('#hist i[data-code="NUM-INTERVAL"]').click();
	expect(await page.evaluate(() => window.lab.selected())).toBe('NUM-INTERVAL');
	await panel(page, 'block');
	await expect(page.locator('#spec')).toContainText('Young');
	// the cameras
	for (const c of ['bench', 'world']) {
		await page.locator('#cams button', { hasText: new RegExp(`^${c}$`) }).click();
		await expect(page.locator('#cams button', { hasText: 'director' })).toHaveAttribute('aria-pressed', 'false');
	}
	await page.locator('#cams button', { hasText: 'director' }).click();
	await expect(page.locator('#cams button', { hasText: 'director' })).toHaveAttribute('aria-pressed', 'true');
	expect(errors).toEqual([]);
});

test('the places menu: every place round the bench by name and people; one chosen from another, marked, and left', async ({ page }) => {
	const { errors } = await open(page, '?scene=bench&play=0');
	const menu = page.locator('#scenes .places'), rows = page.locator('#scenes .places-list button');
	await expect(rows).toHaveCount(PG.places.length);
	// shut, it shows only its name; opened, each place by its own name and people, none marked off a place
	await expect(page.locator('#scenes .places-list')).toBeHidden();
	await menu.locator('summary').click();
	for (const p of PG.places) {
		const b = page.locator(`#scenes .places-list button[data-id="${p.id}"]`);
		await expect(b.locator('.pl-name')).toHaveText(p.name);
		await expect(b.locator('.pl-who')).toHaveText(p.who);
	}
	await expect(page.locator('#scenes .places-list button[aria-current]')).toHaveCount(0);
	// a place chosen: flown to, as from its block, the menu shut, the place marked and in the address
	const [a, b] = [PG.places[0], PG.places[1]];
	await page.locator(`#scenes .places-list button[data-id="${a.id}"]`).click();
	expect(await page.evaluate(() => window.lab.system())).toBe(a.id);
	expect(await menu.evaluate((d) => d.open)).toBe(false);
	expect(new URL(page.url()).searchParams.get('sys')).toBe(a.codes[0]);
	// from one place straight to another, without going back to the bench
	await menu.locator('summary').click();
	await expect(page.locator('#scenes .places-list button[aria-current="true"]')).toHaveAttribute('data-id', a.id);
	await page.locator(`#scenes .places-list button[data-id="${b.id}"]`).click();
	expect(await page.evaluate(() => window.lab.system())).toBe(b.id);
	expect(new URL(page.url()).searchParams.get('sys')).toBe(b.codes[0]);
	await expect(page.locator('#scenes .places-list button[aria-current="true"]')).toHaveCount(1);
	await expect(page.locator('#scenes .places-list button[aria-current="true"]')).toHaveAttribute('data-id', b.id);
	await expect(menu).toHaveClass(/\bat\b/);
	// Esc shuts the menu and leaves the place where it is; a click elsewhere shuts it too
	await menu.locator('summary').click();
	await page.keyboard.press('Escape');
	expect(await menu.evaluate((d) => d.open)).toBe(false);
	expect(await page.evaluate(() => window.lab.system())).toBe(b.id);
	await menu.locator('summary').click();
	await page.mouse.click(5, 450);
	expect(await menu.evaluate((d) => d.open)).toBe(false);
	// left, nothing is marked and the address has no place
	await page.keyboard.press('Escape');
	expect(await page.evaluate(() => window.lab.system())).toBe(null);
	await expect(page.locator('#scenes .places-list button[aria-current]')).toHaveCount(0);
	await expect(menu).not.toHaveClass(/\bat\b/);
	expect(new URL(page.url()).searchParams.get('sys')).toBe(null);
	expect(errors).toEqual([]);
});

test('the systems: each one\'s numbers are the library\'s; its knobs and its world answer', async ({ page }) => {
	test.setTimeout(120000);
	const go = async (code) => { await page.evaluate((c) => window.lab.choose(c), code); await page.evaluate(() => window.lab.seek(0)); };
	const sysChip = (group, text) => page.locator('#knobs .kgroup', { has: page.locator('.cap', { hasText: group }) }).locator('.chip', { hasText: new RegExp(`^${text}$`) });
	const { errors } = await open(page, '?scene=bench&sys=BUILD-MCCULLOCH-PITTS&play=0');
	// the logic workbench: the gates as make.build writes them, run by the library on all four tiles
	expect(await page.evaluate(() => window.lab.system())).toBe('logic');
	let p = await probe(page);
	expect([p.gate, p.tiles, p.right]).toEqual(['AND', ['0', '0', '0', '1'], 4]);
	for (const [g, tiles] of [['OR', ['0', '1', '1', '1']], ['XOR', ['0', '1', '1', '0']]]) {
		await sysChip('the gate', g).click();
		p = await probe(page);
		expect([p.tiles, p.right], g).toEqual([tiles, 4]);
	}
	await page.locator('#knobs .chip', { hasText: /^one unit$/ }).click();
	expect((await probe(page)).right, 'one line cannot split XOR').toBeLessThan(4);
	await turn(page, 'one unit only', 'b', -3);
	expect((await probe(page)).right).toBeLessThan(4);
	// a lever pulled in the world
	await page.waitForTimeout(800);
	const lever = await page.evaluate(() => window.lab.screenOf(BABYLON.EngineStore.LastCreatedScene.getMeshByName('lever-knob:0')));
	const x0 = (await probe(page)).x[0];
	await page.mouse.click(lever.x, lever.y);
	expect((await probe(page)).x[0]).toBe(1 - x0);
	// parity: (n + 1)² numbers, every input run by the library; between counts, a triangle wave
	await go('BUILD-PARITY');
	expect(await page.evaluate(() => window.lab.system())).toBe('parity');
	await turn(page, 'bits', 'n', 8);
	p = await probe(page);
	expect([p.n, p.all]).toEqual([8, { right: 256, of: 256 }]);
	await turn(page, 'between counts', 's', 1.5);
	p = await probe(page);
	expect([p.frac, p.out]).toEqual([true, '1/2']);
	expect(p.wave.slice(0, 5)).toEqual(['0:0', '0.25:1/4', '0.5:1/2', '0.75:3/4', '1:1']);
	// dice: the faces for seed 2026; a named stream joins and nothing moves; dealt from one stream, nearly all move
	await go('SEED-STREAMS');
	p = await probe(page);
	expect([0, 1, 2, 3, 4, 5].map((k) => p.vals[`data.split:${k}`])).toEqual([2, 1, 1, 6, 3, 1]);
	await page.locator('#knobs .chip', { hasText: /^copy$/ }).click();
	p = await probe(page);
	expect([p.on.includes('sym.copy'), p.change.changed]).toEqual([true, 0]);
	await page.locator('#knobs .chip', { hasText: /^one shared stream$/ }).click();
	await page.locator('#knobs .chip', { hasText: /^selection$/ }).click();
	p = await probe(page);
	expect(p.change.changed).toBeGreaterThan(20);
	// the ledger: the library's fingerprints; an edit breaks the next link; re-forged, the head gives it away
	await go('LEDGER-HASH-CHAIN');
	await expect.poll(async () => (await probe(page)).hash.join(' ')).toBe('13334780 eee7ce33 5f07a111 466c19f3 d2404611 4cbd743c');
	expect((await probe(page)).bytesSame, 'the page writes a record as the library\'s Ledger does, byte for byte').toBe(true);
	await sysChip('the record', '2').click();
	const sk = kn(page, 'the record', 'score');
	await sk.focus(); await sk.press('End');
	await expect.poll(async () => (await probe(page)).brk).toBe(3);
	p = await probe(page);
	expect([p.scores[2], p.hash[2], p.changed, p.same]).toEqual(['999', '93e0bed1', 60, true]);
	await page.locator('#knobs button', { hasText: 're-forge the rest' }).click();
	await expect.poll(async () => (await probe(page)).brk).toBe(null);
	expect((await probe(page)).same, 'the head is not the one written down').toBe(false);
	await page.locator('#knobs button', { hasText: 'as written' }).click();
	await expect.poll(async () => (await probe(page)).same).toBe(true);
	// the optimizer's curse: all trials in, the false gain is the library's exactly
	await go('STAT-OPTIMIZERS-CURSE');
	await sysChip('choose among', '10').click();
	await expect.poll(async () => (await probe(page)).done, { timeout: 60000 }).toBe(2000);
	expect((await probe(page)).gain).toBe('747/12500');
	// and the library's own selectionGain, run in the browser when the last trial is in, says the same
	await expect.poll(async () => (await probe(page)).library).toBe('747/12500');
	await expect(page.locator('#knobs .readout')).toContainText("the library's selectionGain: 747/12500 ✓ the same");
	expect(await page.evaluate(() => window.lab.maths())).toContain('12500');
	// growing without forgetting: every Net2Net growth keeps all 65 points of the library's curve; a careless copy does not
	await go('GROW-NET2WIDER');
	expect(await page.evaluate(() => window.lab.system())).toBe('grow');
	p = await probe(page);
	expect([p.kind, p.widths, p.differ, p.params]).toEqual(['none', [1, 4, 1], 0, 13]);
	// the play: at 8 s a cell has divided and nothing moved; at 20 s the careless copy breaks the curve
	for (const [t, kind, widths, differ] of [[8, 'wider', [1, 5, 1], 0], [20, 'careless', [1, 5, 1], 48], [26, 'deeper', [1, 4, 4, 1], 0]]) {
		await page.evaluate((s) => window.lab.seek(s), t);
		p = await probe(page);
		expect([p.kind, p.widths, p.differ], `at ${t} s`).toEqual([kind, widths, differ]);
	}
	for (const [kind, widths, differ] of [['careless', [1, 5, 1], 48], ['deeper', [1, 4, 4, 1], 0], ['silent', [1, 5, 1], 0], ['as it was', [1, 4, 1], 0]]) {
		await sysChip('the growth', kind).click();
		p = await probe(page);
		expect([p.widths, p.differ], kind).toEqual([widths, differ]);
	}
	for (const v of [0, 4]) { await turn(page, 'which cell', 'a', v); expect((await probe(page)).differ, `a at ${v}`).toBe(0); }
	// a cell tapped divides
	await sysChip('the growth', 'as it was').click();
	// tapped where it stands once it has stopped: the network moves for about two seconds after the chip, so each try
	// reads the cell's place on the screen twice, 100 ms apart, and taps when the two are within half a pixel. A fixed
	// wait could tap a cell still moving; a poll comparing one read with the last made its first two reads at once
	const where = () => page.evaluate(() => window.lab.screenOf(BABYLON.EngineStore.LastCreatedScene.getMeshByName('memb:h3')));
	let cell;
	await expect.poll(async () => { const was = await where(); await page.waitForTimeout(100); cell = await where(); return Math.hypot(cell.x - was.x, cell.y - was.y) < 0.5; }, { intervals: [50], timeout: 10000 }).toBe(true);
	await page.mouse.click(cell.x, cell.y);
	await expect.poll(async () => { p = await probe(page); return [p.kind, p.unit, p.differ]; }).toEqual(['wider', 3, 0]);
	expect(errors).toEqual([]);
});

test('the tools: those that work on the bench answer there; a fault planted, an interval; the network as text', async ({ page }) => {
	const { errors } = await open(page, '?scene=bench&play=0');
	await pose(page, 'repair', 'truck');
	await panel(page, 'block');
	const run = await page.evaluate(() => window.lab.tools());
	expect(run).toEqual(ON_BENCH);
	for (const code of run) {
		await page.evaluate((c) => window.lab.choose(c), code);
		await expect(page.locator('#spec'), code).toContainText('on the bench, now');
	}
	// one that is not on the bench says where it runs: in JavaScript too exactly when the npm package has it (since
	// 0.4.7 every algorithm has its JavaScript, so there may be none that runs only in Python and Rust)
	const off = REG.capabilities.filter((c) => !PG.tools.includes(c.code) && !WITH_PLACE.has(c.code));
	const ask = [off.find((x) => x.js), off.find((x) => !x.js)].filter(Boolean);
	expect(ask.length, 'an algorithm off the bench, to ask where it runs').toBeGreaterThan(0);
	for (const c of ask) {
		await page.evaluate((code) => window.lab.choose(code), c.code);
		await expect(page.locator('#spec'), c.code).toContainText(c.js ? 'it runs in JavaScript, as in Python and Rust' : 'Not in the browser yet: it runs in Python and Rust');
	}
	const spec = page.locator('#spec');
	await page.evaluate(() => window.lab.choose('FAULT-VARAM'));
	await spec.getByRole('button', { name: 'swapped' }).click();
	expect((await probe(page)).right).toBe(48);
	await page.evaluate(() => window.lab.choose('NUM-INTERVAL'));
	await expect(spec.locator('.ins .readout')).toContainText('± 1/2');
	// the network as the library writes it: typed back in, read by the library; a line it cannot read is named
	await answer(page, /start again/i);
	expect((await probe(page)).right, 'back to the planted bias').toBe(176);
	await panel(page, 'code');
	await page.locator('#code-tabs button', { hasText: /^network$/ }).click();
	const code = page.locator('#code textarea.code-edit');
	await expect(code).toBeVisible();
	const text = await code.inputValue();
	expect(text).toContain('L3.b[:] = [4, 0, 0]');
	await code.fill('arch 3-6-3-3 relu relu linear\nL1.W[0, 0] = x');
	await expect(page.locator('#code-note')).toContainText('not read: line 2');
	await expect(page.locator('#code-note')).toHaveClass(/\bbad\b/);
	await code.fill(text.replace('L3.b[:] = [4, 0, 0]', 'L3.b[:] = [1, 0, 0]'));
	const p = await probe(page);
	expect([p.edit, p.right, p.score[0]]).toEqual(['L3.b[0] = 1', 512, '1']);
	expect(errors).toEqual([]);
});

// the places of the second ring: each opened at its own address and played, then its knobs turned; every number is
// the library's (worked out beside it in node against @fastwsp/fastwsp)
test('the second ring: scale, press, gatehouse, field, lectern, arms, socket; their play and their knobs', async ({ page }) => {
	test.setTimeout(180000);
	const errs = [];
	const at = async (code, t) => {
		const { errors } = await open(page, `?scene=bench&sys=${code}&play=0`);
		errs.push(errors);
		await page.evaluate((s) => window.lab.seek(s), t);
		return probe(page);
	};
	const pick = async (text) => { await page.locator('#knobs .chip', { hasText: new RegExp(`^${text}$`) }).first().click(); return probe(page); };
	const push = async (text) => { await press(page, text); return probe(page); };
	// the scale: 1/10 + 2/10 against 3/10, a tie exactly and not in doubles; in quarters, a tie in both
	let p = await at('NUM-RATIONAL', 0);
	expect([p.exact, p.float, p.d, p.fd]).toEqual([['3/10', '3/10'], [0.3, 0.30000000000000004], 0, 1]);
	expect(p.err).toBeGreaterThan(1e-16);
	p = await pick('quarters');
	expect([p.den, p.exact, p.fd, p.err]).toEqual([4, ['3/4', '3/4'], 0, 0]);
	// the press: the truck's 57 numbers as sorts; its text dense and sparse, by length
	p = await at('NET-VALUE', 0);
	expect([p.count, p.sorts, p.len, p.lines, p.errors]).toEqual([57, 57, { dense: 286, sparse: 409 }, 7, []]);
	p = await pick('sparse');
	expect([p.layout, p.lines]).toEqual(['sparse', 27]);
	// the gatehouse: the truck's network walks through; 147 numbers stop at the size gate
	p = await at('GATE-VALIDITY', 0);
	expect([p.cand, p.fails, p.P, p.limit]).toEqual(['truck', [], 57, 114]);
	p = await pick('147 numbers');
	expect([p.cand, p.fails, p.P]).toEqual(['many', ['size'], 147]);
	// the field: every point of the truck's table; the floor; the split; a planted fault right at 176
	p = await at('DATA-RULE-TABLE', 0);
	expect([p.n, p.right, p.floor, p.split]).toEqual([512, 512, 275, [255, 127, 130]]);
	p = await pick('a planted fault');
	expect([p.net, p.right]).toEqual(['fault', 176]);
	// … and two hidden units swapped: four numbers move, no output does (the same function)
	p = await at('TABLE-SAME-FUNCTION', 20);
	expect([p.net, p.compare, p.moved, p.differ]).toEqual(['shuffled', true, 4, 0]);
	// the lectern: the threshold read back, graded by the library; off by two, 14 of 16
	p = await at('READ-DECISION-LIST', 0);
	expect([p.text, p.grade, p.agree]).toEqual(['if x0 >= 10: 1\nelse: 0', ['1', 1], 16]);
	p = await pick('off by two');
	expect([p.grade, p.agree]).toEqual([['7/8', 1], 14]);
	// the arms: five repeats of each, scored by the library; random search given 200 tries
	p = await at('ARM-NO-EDIT', 30);
	expect(p.mean).toEqual(['0', '1', '108/395', '259/395', '19/79']);
	expect(p.order[1]).toEqual([1, 2, 3, 4, 0]);
	p = await pick('200');
	expect([p.B, p.mean[3]]).toEqual([200, '383/395']);
	p = await push('run it');
	expect(p.done).toBeLessThan(25);
	await expect.poll(async () => (await probe(page)).done, { timeout: 15000 }).toBe(25);
	// the socket: with feedback, four calls and R = 1; blind, R = 48/79; the healthy one left alone; the right one kept.
	// Every verdict is the library's socket session's, submitted in the setting the socket poses (host.socket.Session)
	p = await at('SOCKET-PROGRAMMER', 25.6);
	expect([p.prob, p.calls, p.answer, p.aim, p.score, p.coins, p.setting]).toEqual(['P2', 4, 'L3.b[0] = 1', 255, ['1', '1/57', true], 46, 'budgeted']);
	p = await at('SOCKET-ZERO-FEEDBACK', 29);
	expect([p.fb, p.answer, p.score, p.coins, p.setting]).toEqual([false, 'L3.b[0] = 3', ['48/79', '1/57', false], 0, 'once']);
	p = await at('SOCKET-HEALTHY', 38);
	expect([p.prob, p.answer, p.score, p.setting]).toEqual(['P5', 'L3.b[1] = -1', [false, '147/512'], 'healthy']);
	p = await pick('B = 50');
	await pick('P5 healthy');
	p = await push('ask the oracle');
	expect([p.calls, p.aim, p.coins], 'the blind step costs 76 aim points').toEqual([1, 179, 49]);
	await turn(page, 'your edit', 'bias', 0);
	p = await push('ask the oracle');
	expect([p.answer, p.calls, p.aim, p.coins], 'put back').toEqual(['', 2, 255, 48]);
	p = await push('send it');
	expect([p.score, p.setting]).toEqual([[true, '0'], 'healthy']);
	await pick('P6 choose');
	await pick('network 3');
	p = await push('send it');
	expect([p.score, p.setting]).toEqual([[true, true, '1/4'], 'budgeted']);
	await pick('P4 read');
	p = await push('ask the oracle');
	expect([p.calls, p.aim], 'a reading has no oracle').toEqual([0, null]);
	p = await push('send it');
	expect([p.score, p.setting]).toEqual([['1', 4], 'once']);
	for (const e of errs) expect(e).toEqual([]);
});

// a block named (an algorithm's page embeds the lab with ?block=CODE): its place's or its scene's film starts at the beat
// that shows it, not at the place's opening; a beacon still visits a place from its start
// the reading room, on the third ring: the home page's text and pipeline, every sentence ranked, as Node ranks it with
// @fastwsp/fastwsp; k1, b, the slots and a question of its own; each asked term's part summing to the best's score
test('the reading room: the home page\'s text split, stemmed, hashed, held as int8 and ranked by BM25, as Node gives it', async ({ page }) => {
	const fw = await import('@fastwsp/fastwsp');
	const home = await import('../../src/text/text.js');
	const rules = { splitter: readFileSync(new URL('../../examples/data/lex-splitter.txt', import.meta.url), 'utf8'), porter: readFileSync(new URL('../../examples/data/lex-porter-1980.txt', import.meta.url), 'utf8') };
	const want = (o) => home.run(fw, rules, { text: home.SAMPLE, question: home.QUESTION, slots: 64, top: 8, ...o });
	const { errors } = await open(page, '?scene=bench&sys=RANK-BM25&play=0');
	expect(await page.evaluate(() => window.lab.system())).toBe('reading');
	const pick = async (text) => { await page.locator('#knobs .chip', { hasText: new RegExp(`^${text.replace(/[/?]/g, '\\$&')}$`) }).first().click(); return probe(page); };
	// at the BM25 beat: the sample's question, every sentence ranked as Node ranks it; the parts sum to the best's score
	await page.evaluate(() => window.lab.seek(28));
	let p = await probe(page), w = want({});
	expect([p.question, p.k1, p.b, p.slots, p.stage]).toEqual([home.QUESTION, '6/5', '3/4', 64, 4]);
	expect(p.ranked).toEqual(w.ranked);
	expect(p.digest).toBe(w.digest);
	expect([p.N, p.L]).toEqual([8, 106]);
	expect(p.asked.map((a) => [a.w, a.n])).toEqual([['two', 1], ['machin', 1], ['agre', 1], ['on', 1], ['a', 7], ['weight', 4]]);
	expect(p.parts.reduce((s, [, , v]) => s + BigInt(v), 0n)).toBe(BigInt(w.ranked[0][1]));
	// the film's b = 0: four sentences tie
	await page.evaluate(() => window.lab.seek(39));
	p = await probe(page);
	expect([p.b, p.ranked]).toEqual(['0', want({ b: '0' }).ranked]);
	// the knobs: k1, b and the slots, each the library's numbers
	p = await pick('2');
	expect(p.ranked).toEqual(want({ k1: '2', b: '0' }).ranked);
	p = await pick('1');
	expect(p.ranked).toEqual(want({ k1: '2', b: '1' }).ranked);
	p = await pick('1024');
	expect(p.digest).toBe(want({ k1: '2', b: '1', slots: 1024 }).digest);
	p = await pick('what splits?');
	expect(p.ranked).toEqual(want({ question: 'What splits the inputs into boxes?', k1: '2', b: '1', slots: 1024 }).ranked);
	// a question of its own, typed
	await page.fill('#knobs input.question', 'Is a fraction exact?');
	p = await probe(page);
	expect([p.question, p.ranked]).toEqual(['Is a fraction exact?', want({ question: 'Is a fraction exact?', k1: '2', b: '1', slots: 1024 }).ranked]);
	// the maths writes BM25 and the best's parts; the code is the home page's programs for this question and slots
	expect(await page.evaluate(() => window.lab.maths())).toContain('avdl');
	await panel(page, 'code');
	await page.locator('#code-tabs button', { hasText: /^python$/ }).click();
	await expect(page.locator('#code')).toContainText('Is a fraction exact?');
	expect(errors).toEqual([]);
});

test('a block named plays its own part of the film; a beacon visits a place from its start', async ({ page }) => {
	const errs = [];
	const now = () => page.evaluate(() => ({ t: window.lab.t(), beat: document.querySelector('#beats .beat.now').textContent, sys: window.lab.system(), scene: window.lab.scene() }));
	for (const [query, at, beat, where] of [
		['?block=BUILD-MCCULLOCH-PITTS', 0, 'AND', 'logic'], ['?block=SOCKET-ZERO-FEEDBACK', 27, 'no feedback', 'socket'],
		['?block=STAT-OFFER', 40, 'choose', 'socket'], ['?block=ARM-PLACEBO', 16, 'placebo', 'track'], ['?block=DATA-SPLIT', 25, 'the split', 'field'],
		['?block=GROW-SILENT-UNIT', 31, 'a silent unit', 'grow'], ['?block=READ-GRADE', 17, 'one too many', 'lectern'],
		['?scene=symmetry&block=SYM-RESCALE', 19, 'rescale', 'symmetry'], ['?scene=intervals&block=SHRINK-DEAD', 16, 'take them out', 'intervals'],
		['?scene=repair&block=FAULT-INVISIBLE', 18, 'spot the difference', 'repair'],
	]) {
		const { errors } = await open(page, `${query}&embed=1&play=0`);
		errs.push(...errors);
		const n = await now();
		expect([n.t, n.beat, n.sys || n.scene], query).toEqual([at, beat, where]);
	}
	// from the library the film plays from the block's beat; from a beacon (the world) the place opens at its start
	await open(page, '?scene=bench&play=0');
	await page.evaluate(() => window.lab.choose('SOCKET-PROGRAMMER'));
	let n = await now();
	expect([n.sys, n.beat]).toEqual(['socket', 'the socket']);
	expect(n.t).toBeGreaterThanOrEqual(7);
	await page.evaluate(() => window.lab.back());
	await page.evaluate(() => window.lab.choose('SOCKET-PROGRAMMER', { from: 'world' }));
	n = await now();
	expect([n.sys, n.beat]).toEqual(['socket', 'six problems']);
	expect(n.t).toBeLessThan(2);
	expect(errs).toEqual([]);
});

// embedded in a page (the home page's playground, an algorithm's), the page scrolls past it: the wheel and a swipe up
// or down are the page's, and turn no knob, move no camera and stop no film; a click inside takes hold of the wheel
test('embedded in a page: scrolling past the playground scrolls the page and changes nothing in it; a click takes hold', async ({ page, isMobile }) => {
	const errors = [];
	page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
	await page.goto('/');
	const stage = page.locator('.play-stage').first();
	await stage.scrollIntoViewIfNeeded();
	let frame;
	for (let i = 0; i < 150 && !frame; i++) { frame = page.frames().find((f) => f.url().includes('embed=1')); if (!frame) await page.waitForTimeout(200); }
	await frame.waitForFunction(() => window.lab && window.lab.ready, null, { timeout: 30000 });
	await page.waitForTimeout(1500);
	const box = await page.locator('.play-stage iframe').boundingBox();
	const scrollY = () => page.evaluate(() => Math.round(window.scrollY));
	const inside = () => frame.evaluate(() => ({ cam: window.lab.camera(), playing: window.lab.playing(), knobs: [...document.querySelectorAll('#knobs .kn')].map((k) => k.getAttribute('aria-valuenow')) }));
	// the knob row scrolls sideways where it is narrow: bring the first knob into it, and count what the world hears
	const knob = await frame.evaluate(() => {
		const row = document.querySelector('#knobs'), k = row.querySelector('.kn');
		row.scrollLeft += k.getBoundingClientRect().left - row.getBoundingClientRect().left - 20;
		window.__wheels = 0; document.querySelector('#world').addEventListener('wheel', () => window.__wheels++);
		const r = k.getBoundingClientRect(), t = document.querySelector('#track').getBoundingClientRect();
		return { x: r.x + r.width / 2, y: r.y + r.height / 2, tx: t.x + t.width * 0.6, ty: t.y + t.height / 2 };
	});
	expect(knob.x, 'the first knob is in view').toBeLessThan(box.width - 10);
	const places = [['the world', box.x + box.width / 2, box.y + box.height * 0.3], ['a knob', box.x + knob.x, box.y + knob.y], ['the track', box.x + knob.tx, box.y + knob.ty]];
	const back = async (y) => { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(150); };
	if (!isMobile) {
		for (const [name, x, y] of places) {
			const y0 = await scrollY(), was = await inside();
			await page.mouse.move(x, y); await page.waitForTimeout(80);
			await page.mouse.wheel(0, 240);
			await expect.poll(scrollY, { message: `the wheel over ${name} scrolls the page` }).toBeGreaterThan(y0);
			const now = await inside();
			expect(now.knobs, `the wheel over ${name} turns no knob`).toEqual(was.knobs);
			expect(await frame.evaluate(() => window.__wheels), `the world hears no wheel over ${name}`).toBe(0);
			expect(now.cam.director, `the wheel over ${name} keeps the director`).toBe(was.cam.director);
			await back(y0);
		}
		await expect(frame.locator('#hold-hint')).toHaveClass(/show/);
		// a click on the world takes hold: the wheel zooms it, and the page stays
		const [, x, y] = places[0];
		await page.mouse.click(x, y);
		const y0 = await scrollY(), r0 = (await inside()).cam.radius;
		await page.mouse.wheel(0, 240);
		await expect.poll(async () => (await inside()).cam.radius, { message: 'held, the wheel zooms the world' }).not.toBe(r0);
		expect(await scrollY(), 'held, the page stays').toBe(y0);
		// the pointer leaves: the wheel is the page's again
		await page.mouse.move(x, box.y - 40); await page.waitForTimeout(80);
		await page.mouse.move(x, y); await page.waitForTimeout(80);
		await page.mouse.wheel(0, 240);
		await expect.poll(scrollY, { message: 'let go, the wheel scrolls the page' }).toBeGreaterThan(y0);
		// each panel's button there opens a panel the page shows
		const dead = await frame.evaluate(() => [...document.querySelectorAll('button[data-open]')].filter((b) => b.offsetParent).filter((b) => {
			const p = document.querySelector(`[data-panel="${b.dataset.open}"]`), was = p.hidden;
			p.hidden = false; const none = getComputedStyle(p).display === 'none'; p.hidden = was; return none;
		}).map((b) => b.dataset.open));
		expect(dead, 'a panel button in a page opens what the page shows').toEqual([]);
		// the keyboard: from the link before it, every control it reaches in the playground shows where it is
		await page.locator('a', { hasText: 'Run the notebook' }).first().focus();
		const unringed = [];
		for (let i = 0; i < 40; i++) {
			await page.keyboard.press('Tab');
			if (!(await page.evaluate(() => document.activeElement && document.activeElement.tagName === 'IFRAME'))) { if (i > 3) break; continue; }
			const r = await frame.evaluate(() => {
				const a = document.activeElement; if (!a || a === document.body || !a.matches(':focus-visible')) return null;
				const ringed = (e) => { const cs = getComputedStyle(e); return (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none'; };
				return ringed(a) || [...a.querySelectorAll('.dial')].some(ringed) ? null : `${a.tagName.toLowerCase()}${a.id ? '#' + a.id : ''} ${a.getAttribute('aria-label') || a.textContent.trim().slice(0, 20)}`;
			});
			if (r) unringed.push(r);
		}
		expect(unringed, 'the keyboard is seen wherever it is in the playground').toEqual([]);
	} else {
		const cdp = await page.context().newCDPSession(page);
		const swipe = async (x, y0, dx, dy) => {
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0 }] });
			for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + (dx * i) / 10, y: y0 + (dy * i) / 10 }] }); await page.waitForTimeout(16); }
			await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
			await page.waitForTimeout(500);
		};
		for (const [name, x, y] of places) {
			const y0 = await scrollY(), was = await inside();
			await swipe(x, y, 24, -200);     // a finger going up drifts a little sideways
			await expect.poll(scrollY, { message: `a swipe up over ${name} scrolls the page` }).toBeGreaterThan(y0 + 100);
			const now = await inside();
			expect(now.knobs, `a swipe over ${name} turns no knob`).toEqual(was.knobs);
			expect([now.cam.director, now.playing], `a swipe over ${name} keeps the camera and the film`).toEqual([was.cam.director, was.playing]);
			await back(y0);
		}
		// sideways, a finger turns a knob, and the page stays
		const y0 = await scrollY(), before = (await inside()).knobs[0];
		const [, kx, ky] = places[1];
		await swipe(kx, ky, 90, 0);
		expect((await inside()).knobs[0], 'a knob dragged sideways turns').not.toBe(before);
		expect(await scrollY(), 'and the page stays').toBe(y0);
	}
	expect(errors).toEqual([]);
});

// an algorithm's page: the bar of its sections holds under the site's header as the page goes by, marks the section
// reached and keeps that tab in sight; a section a link lands on opens with its heading in view, below the bar
test('an algorithm page: the bar of its sections holds under the header, marks the one reached and keeps it in sight', async ({ page, isMobile }) => {
	await page.goto('/algorithms/net-forward/');
	const state = () => page.evaluate(() => {
		const b = document.querySelector('.algo-tabs'), r = b.getBoundingClientRect(), on = b.querySelector('a.on'), o = on.getBoundingClientRect();
		const head = document.querySelector('.site-head'), held = getComputedStyle(head).position === 'sticky';
		return { top: r.top, bottom: r.bottom, under: held ? Math.floor(head.getBoundingClientRect().bottom) : 0, on: on.getAttribute('href'),
			inBar: o.left >= r.left - 1 && o.right <= r.right + 1, more: [b.classList.contains('more-l'), b.classList.contains('more-r')] };
	});
	if (isMobile) expect((await state()).more, 'on a phone the bar fades on the right, where there is more').toEqual([false, true]);
	for (const id of ['how', 'score', 'people', 'code', 'notebook']) {
		await page.evaluate((v) => { location.hash = v; }, id);      // as a link from anywhere lands on it
		await expect.poll(async () => (await state()).on, { message: `following ${id} marks it` }).toBe(`#${id}`);
		await page.waitForTimeout(400);
		const s = await state();
		expect(s.inBar, `the ${id} tab is in sight in the bar`).toBe(true);
		expect(Math.abs(s.top - s.under), `the bar holds under the header at ${id}`).toBeLessThanOrEqual(1);
		const h = await page.locator(`#${id} h2`).first().boundingBox();
		expect(h.y, `the ${id} heading opens below the bar`).toBeGreaterThanOrEqual(s.bottom - 1);
	}
	if (isMobile) expect((await state()).more[0], 'and fades on the left once scrolled').toBe(true);
});

test('the home page: each playground\'s card shows its device in the theme shown; the header hides what passes under it', async ({ page, isMobile }) => {
	for (const theme of ['light', 'dark']) {
		await page.emulateMedia({ colorScheme: theme });
		await page.goto('about:blank');      // a page loaded afresh, not a jump within it
		await page.goto('/#places-h');
		expect(await page.evaluate(() => document.documentElement.dataset.theme), 'the page follows the system').toBe(theme);
		await expect(page.locator('.places .acard')).toHaveCount(PG.places.length);
		for (const p of PG.places) {
			const card = page.locator(`.places a[href="/algorithms/${p.codes[0].toLowerCase()}/"]`);
			await card.scrollIntoViewIfNeeded();
			const shown = () => card.evaluate((a) => [...a.querySelectorAll('.place-tile img')].filter((i) => getComputedStyle(i).display !== 'none')
				.map((i) => { const r = i.getBoundingClientRect(); return { src: new URL(i.currentSrc || i.src).pathname, w: i.naturalWidth, h: i.naturalHeight, box: [Math.round(r.width), Math.round(r.height)] }; }));
			await expect.poll(async () => (await shown()).map((x) => x.w), { message: `${p.id}: one tile shown, and loaded` }).toEqual([192]);
			expect(await shown(), `${p.id}: its ${theme} tile, whole, at half its size`).toEqual([{ src: `/lab/places/${p.id}-${theme}.webp`, w: 192, h: 144, box: [96, 72] }]);
		}
	}
	// the header is whole, not frosted: what scrolls under it (the playground's frame, its canvas, a heading) does not show
	const head = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('.site-head')); return { bg: s.backgroundColor, blur: s.backdropFilter }; });
	expect(head.bg, 'the header has no see-through colour').toMatch(/^rgb\(/);
	if (!isMobile) {
		await page.goto('/#places-h');
		const at = await page.evaluate(() => ({ h: document.querySelector('#places-h').getBoundingClientRect().top, under: document.querySelector('.site-head').getBoundingClientRect().bottom }));
		expect(at.h, 'a link to a heading opens it below the header').toBeGreaterThanOrEqual(at.under);
		// the playground at the top of the page, scrolled under the header: the header is what is seen there
		await page.goto('/');
		const stage = page.locator('.home .play-stage');
		await page.evaluate(() => { const s = document.querySelector('.home .play-stage'), h = document.querySelector('.site-head'); scrollBy(0, s.getBoundingClientRect().top - h.getBoundingClientRect().height / 2); });
		const hit = await page.evaluate(() => { const h = document.querySelector('.site-head').getBoundingClientRect(), s = document.querySelector('.home .play-stage').getBoundingClientRect(); return { under: s.top < h.bottom && s.bottom > h.bottom, top: document.elementFromPoint(innerWidth / 2, h.top + h.height / 2)?.closest('.site-head') !== null }; });
		expect(hit, 'the playground passes under the header, which covers it').toEqual({ under: true, top: true });
		await expect(stage).toBeVisible();
	}
});

test('symmetry: any order and any c > 0 keep all 512; c = −1 breaks it; two units tapped swap; the canonical form', async ({ page }) => {
	const { errors } = await open(page, '?scene=symmetry&play=0');
	await turn(page, 'order', 'L1', 719);
	let p = await probe(page);
	expect(p.o1).toEqual([5, 4, 3, 2, 1, 0]);
	expect([p.same, p.canonSame]).toEqual([512, true]);
	// the wheel and a double click, on a real knob
	const l2 = kn(page, 'order', 'L2');
	await l2.hover();
	await page.mouse.wheel(0, -100);
	expect((await probe(page)).k2).toBe(1);
	await l2.dblclick();
	expect((await probe(page)).k2).toBe(0);
	await turn(page, 'rescale', 'unit 5', 7);          // c = 3
	p = await probe(page);
	expect(p.scales[5]).toBe('3');
	expect([p.same, p.canonSame, p.illegal]).toEqual([512, true, false]);
	await expect(page.locator('#knobs .readout')).toContainText('512 of 512');
	await turn(page, 'rescale', 'unit 5', 0);          // c = −1
	p = await probe(page);
	expect(p.illegal).toBe(true);
	expect(p.same).toBeLessThan(512);
	await expect(page.locator('#knobs .readout')).toContainText('✗');
	await expect(kn(page, 'rescale', 'unit 5').locator('.led')).toHaveClass(/bad/);
	expect(await page.evaluate(() => window.lab.maths())).toContain('≠');
	await press(page, 'canonical');
	p = await probe(page);
	expect([p.same, p.canonSame, p.illegal]).toEqual([512, true, false]);
	await press(page, 'shuffle');
	expect((await probe(page)).same).toBe(512);
	await press(page, 'as built');
	p = await probe(page);
	expect([p.k1, p.k2]).toEqual([0, 0]);
	// in the world: tap unit 0 of the first layer, then unit 1: they swap places
	await page.waitForTimeout(900);
	const a = await screenOf(page, 'n:1:0'); await page.mouse.click(a.x, a.y);
	const b = await screenOf(page, 'n:1:1'); await page.mouse.click(b.x, b.y);
	p = await probe(page);
	expect(p.o1.slice(0, 2)).toEqual([1, 0]);
	expect(p.same).toBe(512);
	// the code panel: three languages
	await panel(page, 'code');
	for (const tab of ['python', 'javascript', 'rust']) await expect(page.locator('#code-tabs button', { hasText: tab })).toHaveCount(1);
	await expect(page.locator('#code')).toContainText('sym.permute');
	expect(errors).toEqual([]);
});

test('intervals: a box, its dead units and their lights, taken out, the same decisions; one situation tapped', async ({ page }) => {
	const { errors } = await open(page, '?scene=intervals&play=0');
	expect((await probe(page)).inBox).toBe(512);
	// a real drag: the fuel "to" knob pulled down six steps, 7 → 1
	const k = kn(page, 'fuel', 'to');
	await k.scrollIntoViewIfNeeded();
	const kb = await k.boundingBox();
	await page.mouse.move(kb.x + kb.width / 2, kb.y + 14);
	await page.mouse.down();
	for (let i = 1; i <= 10; i++) await page.mouse.move(kb.x + kb.width / 2, kb.y + 14 + i * 13);
	await page.mouse.up();
	let p = await probe(page);
	expect(p.box[0]).toEqual([0, 1]);
	expect(p.inBox).toBe(128);
	expect(p.status[0]).toEqual(['dead', 'dead', 'active', 'unstable', 'unstable', 'dead']);
	expect(await page.locator('#knobs .lamp.dead').count(), 'three dead lights').toBe(3);
	await page.locator('#knobs .chip', { hasText: 'take out the dead' }).click();
	p = await probe(page);
	expect(p.widths).toEqual([3, 3, 3, 3]);
	expect(p.same).toBe(128);
	await expect(page.locator('#knobs .readout')).toContainText('57 → 36');
	await turn(page, 'load', 'to', 1);
	await turn(page, 'dist', 'from', 1);
	p = await probe(page);
	expect([p.inBox, p.same]).toEqual([28, 28]);
	expect(p.widths).toEqual([3, 1, 2, 3]);
	// a unit's light: the maths works that unit out (the dead are put back to show it)
	await page.locator('#knobs .lamp').nth(4).click();
	expect((await probe(page)).shrink).toBe(false);
	expect(await page.evaluate(() => window.lab.maths())).toContain('L1 unit 4');
	await press(page, 'whole truck');
	expect((await probe(page)).inBox).toBe(512);
	// in the world: tap a small cube, and the box is that one situation
	await page.waitForTimeout(900);
	const c = await screenOf(page, 'situations');
	await page.mouse.click(c.x, c.y);
	p = await probe(page);
	expect(p.inBox, 'a box of one situation').toBe(1);
	expect(p.box.every(([lo, hi]) => lo === hi)).toBe(true);
	expect(errors).toEqual([]);
});

test('repair: each fault, broken and put back, and part of the way', async ({ page }) => {
	const { errors } = await open(page, '?scene=repair&play=0');
	const broken = { 'one-number': 176, 'hot-unit': 297, 'spot-the-difference': 48, mirrored: 110 };
	for (const [name, right] of Object.entries(broken)) {
		await chip(page, name.replace(/-/g, ' '));
		await turn(page, 'repair', 'put back', 0);
		let p = await probe(page);
		expect([p.fault, p.right], `${name} broken`).toEqual([name, right]);
		await turn(page, 'repair', 'put back', 8);
		p = await probe(page);
		expect(p.right, `${name} put back`).toBe(512);
		await expect(page.locator('#knobs .readout')).toContainText('512 of 512');
		await turn(page, 'repair', 'put back', 3);
		p = await probe(page);
		expect(p.edit.split('\n')).toHaveLength(p.changed);
	}
	expect(await page.evaluate(() => window.lab.maths())).toContain('argmax');
	expect(errors).toEqual([]);
});

test('panels: put away and back, a whole side, the maths folded; the theme; the cameras', async ({ page }) => {
	const { errors } = await open(page, '?scene=intervals&play=0');
	await panel(page, 'maths');
	await page.locator('[data-panel="maths"] h3 .min').click();
	await expect(page.locator('[data-panel="maths"]')).toBeHidden();
	await page.locator('button[data-open="maths"]').click();
	await expect(page.locator('[data-panel="maths"]')).toBeVisible();
	// a part of the maths folds to its result, and opens again; then every part at once
	await page.locator('#maths .fh').first().click();
	await expect(page.locator('#maths .fold.shut')).toHaveCount(1);
	await page.locator('#maths .fold.shut .fh').click();
	await expect(page.locator('#maths .fold.shut')).toHaveCount(0);
	await page.click('#fold-all');
	expect(await page.locator('#maths .fold.shut').count()).toBeGreaterThan(2);
	await page.click('#fold-all');
	await expect(page.locator('#maths .fold.shut')).toHaveCount(0);
	// the whole right side away and back
	await page.locator('#rail-right button').last().click();
	expect(await page.locator('#right .panel:visible').count()).toBe(0);
	await page.locator('#rail-right button').last().click();
	expect(await page.locator('#right .panel:visible').count()).toBeGreaterThan(0);
	const theme = await page.evaluate(() => document.documentElement.dataset.theme);
	await page.click('#theme');
	expect(await page.evaluate(() => document.documentElement.dataset.theme)).not.toBe(theme);
	expect(await page.evaluate(() => window.lab.scene())).toBe('intervals');
	await page.locator('#cams button', { hasText: 'cube' }).click();
	await expect(page.locator('#cams button', { hasText: 'director' })).toHaveAttribute('aria-pressed', 'false');
	await page.locator('#cams button', { hasText: 'director' }).click();
	await expect(page.locator('#cams button', { hasText: 'director' })).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('#full')).toBeVisible();
	expect(errors).toEqual([]);
});
