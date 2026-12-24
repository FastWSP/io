// What a pointer points at, tested one way wherever a page reads out the thing under a pointer (src/site/pointed.js).
//
// A browser tells a page of the thing that came under a pointer at rest as if the pointer had gone there, at the place
// the pointer already was. That is no pointing: a line read out, which a visitor at the keys may be listening to, must
// not be taken over by it. A thing is pointed at by the pointer's own act: a move, a finger's touch, or a turn of its
// wheel that brings the thing under it.
import { expect } from '@playwright/test';

export const DOWN = 40;                 // how far the page is moved under the pointer, in px

// One place of a page, already open and at rest. `sel` are the things a pointer points at there, `read` the line read
// out, `marks` what is marked along with it, and `points(state, which)` says whether the state shows `which` (the
// 'thing' or the 'other') pointed at. `marked` says the marks follow the pointer too, and `writes` that the place
// writes its line whenever it is told of a thing (a play asks first whether the thing is the one it has).
export async function pointing(page, { sel, read, marks = '.hot', points, marked = false, writes = false }) {
	// the thing: one with others before it that a pointer can reach (a map wider than a phone keeps some of its boxes
	// out of sight), brought to the middle of the screen, and the place DOWN px above a point of it
	const at = await page.evaluate(([sel, DOWN]) => {
		const all = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length);
		const from = Math.min(all.length - 2, 4), other = all[all.length - 1];
		const reach = (e) => {
			scrollTo({ top: scrollY + e.getClientRects()[0].top - innerHeight / 2, behavior: 'instant' });
			const box = e.getClientRects()[0], x = Math.round(box.left + Math.min(12, box.width / 2)), y = Math.round(box.top + Math.min(8, box.height / 2));
			return document.elementFromPoint(x, y)?.closest(sel) === e ? { x, y } : null;
		};
		let e = null, point = null;
		for (const one of [...all.slice(from, -1), ...all.slice(0, from).reverse()]) { point = reach(one); if (point) { e = one; break; } }
		if (!e) return { n: all.length, none: true };
		Object.assign(window, { thing: e, other, seen: null, told: 0 });
		// where the pointer is, as the page is told it, and each time the browser tells of the thing with no move made
		for (const type of ['pointermove', 'pointerover']) addEventListener(type, (ev) => {
			if (!ev.isTrusted) return;
			if (type === 'pointerover' && window.seen && ev.clientX === window.seen[0] && ev.clientY === window.seen[1] && ev.target.closest(sel) === e) window.told += 1;
			window.seen = [ev.clientX, ev.clientY];
		}, true);
		return { n: all.length, two: e !== other, x: point.x, y: point.y - DOWN, seen: window.seen,
			room: document.documentElement.scrollHeight - innerHeight - scrollY };
	}, [sel, DOWN]);
	expect(at.n, 'there are things to point at').toBeGreaterThan(2);
	expect(at.none, 'one of them can be reached by a pointer').toBeUndefined();
	expect(at.two, 'the two things are two').toBe(true);
	expect(at.room, 'the page can be moved').toBeGreaterThan(DOWN);
	const state = () => page.evaluate(([sel, read, marks, x, y]) => {
		const about = (e) => ({ id: e.dataset.t ?? e.dataset.p ?? e.dataset.code ?? e.dataset.s ?? e.dataset.d ?? e.dataset.j ?? e.dataset.x ?? null, label: e.getAttribute('aria-label'), pressed: e.getAttribute('aria-pressed') });
		return {
			read: document.querySelector(read).textContent,
			marks: [...document.querySelectorAll(marks)].map((e) => `${e.tagName} ${about(e).id ?? e.textContent.trim().slice(0, 24)}`).join(', '),
			under: document.elementFromPoint(x, y)?.closest(sel) === window.thing, told: window.told, thing: about(window.thing), other: about(window.other),
		};
	}, [sel, read, marks, at.x, at.y]);
	const shown = (s) => [s.read, s.marks];          // what a visitor is shown and told: the line and the marks
	const frames = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
	const pointsAt = (which, what) => expect.poll(async () => points(await state(), which), { message: what }).toBe(true);
	// a thing told of at a place, as a browser tells it: `here` is where the pointer is known to be
	const tell = (which, pointerType, here = null) => page.evaluate(([which, pointerType, here]) => {
		const [clientX, clientY] = here || window.seen;
		window[which].dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType, clientX, clientY }));
	}, [which, pointerType, here]);
	// the wheel turned, with nothing moved by it: what a page hears of a turn
	const wheel = () => page.evaluate(() => { window.thing.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: 1 })); });
	const moveBy = (top) => page.evaluate((top) => scrollBy({ top, behavior: 'instant' }), top);
	const written = () => page.evaluate(() => window.written);

	// the first a page hears of a pointer: the thing under it where the page opened, which says where the pointer is
	// and not that it moved
	expect(at.seen, 'the page has heard of no pointer yet').toBe(null);
	const opened = await state();
	await tell('thing', 'mouse', [at.x, at.y + DOWN]);
	expect(shown(await state()), 'the first a page hears of a pointer').toEqual(shown(opened));

	// the pointer goes to its place by moving, and whatever lies there is pointed at as it always was
	await page.mouse.move(at.x - 4, at.y - 4);
	await page.mouse.move(at.x, at.y);
	const before = await state();
	expect(before.under, 'the thing is not under the pointer yet').toBe(false);
	expect(points(before, 'thing'), 'the thing is not pointed at yet').toBe(false);

	// the page moves, the pointer does not: the thing is under it, the browser tells of it, and nothing is read out
	await moveBy(DOWN);
	await page.waitForFunction(() => window.told > 0, null, { timeout: 1500 }).catch(() => {});     // a browser that tells nothing has nothing to get wrong
	await frames();
	const moved = await state();
	expect(moved.under, 'the thing came under the pointer').toBe(true);
	expect(shown(moved), `the page moved under the pointer (the browser told of the thing ${moved.told} time(s))`).toEqual(shown(before));
	// the same told by hand, as a browser tells it: the thing, at the place the pointer already was
	await tell('thing', 'mouse');
	expect(shown(await state()), 'the thing told of at the place the pointer already was').toEqual(shown(before));

	// the pointer moves by a pixel, over the thing it already lies on: now it points at it
	await page.mouse.move(at.x + 1, at.y);
	await pointsAt('thing', 'a move of one pixel sideways points at the thing');
	const pointed = await state();
	if (marked) expect(pointed.marks, 'the marks follow the pointer').not.toBe(before.marks);
	// the pointer moves on over the thing it points at: the thing is not told again, and the line is not written again
	await page.evaluate((read) => {
		window.written = 0;
		new MutationObserver((ms) => { window.written += ms.length; }).observe(document.querySelector(read), { childList: true, characterData: true, subtree: true });
	}, read);
	await page.mouse.move(at.x + 2, at.y);
	await page.mouse.move(at.x + 1, at.y);
	await frames();
	expect(await written(), 'the line is not written again at every move over the thing').toBe(0);

	// another thing told of at that place: by a mouse it is the page that moved, by a finger it is a touch
	await tell('other', 'mouse');
	expect(shown(await state()), 'another thing told of at the place the pointer already was').toEqual(shown(pointed));
	// the page had told of another thing, so the pointer's next move over the thing points at the thing again
	await page.mouse.move(at.x + 2, at.y);
	await page.mouse.move(at.x + 1, at.y);
	await frames();
	expect(shown(await state()), 'the pointer still on the thing').toEqual(shown(pointed));
	if (writes) expect(await written(), 'the thing is told again after the page had told of another').toBeGreaterThan(0);
	await tell('other', 'touch');
	await pointsAt('other', 'a finger on another thing points at it');
	const touched = await state();
	// and the pointer moved straight down by a pixel points at the thing it lies on again
	await page.mouse.move(at.x + 1, at.y + 1);
	await pointsAt('thing', 'a move of one pixel straight down points at the thing');
	expect(shown(await state()), 'the pointer back on the thing').toEqual(shown(pointed));

	// the pointer's own wheel turns the page: the thing it brings under the pointer is pointed at, by the browser's
	// telling and by one made by hand
	await tell('other', 'touch');
	await pointsAt('other', 'a finger on the other thing again');
	await moveBy(-DOWN);
	await frames();
	await wheel();
	await moveBy(DOWN);
	await page.waitForFunction(() => window.told > 1, null, { timeout: 1500 }).catch(() => {});
	await tell('thing', 'mouse');
	await pointsAt('thing', 'the wheel brought the thing under the pointer');
	// a key pressed ends the wheel's turn: the page is the keys' again, and a thing told of at rest is not pointed at
	const turnEnds = async (by, what) => {
		await tell('other', 'touch');
		await pointsAt('other', `a finger on the other thing, before ${what}`);
		await wheel();
		await by();
		await tell('thing', 'mouse');
		await frames();
		expect(shown(await state()), `the wheel's turn ends with ${what}`).toEqual(shown(touched));
	};
	await turnEnds(() => page.keyboard.press('Shift'), 'a key');
	await turnEnds(() => page.evaluate(() => { document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' })); }), 'a press');
	// and with a move, which points at the thing itself; the other thing touched after it, a telling at rest is silent
	await wheel();
	await page.mouse.move(at.x, at.y + 1);
	await pointsAt('thing', 'a move after the wheel points at the thing');
	await tell('other', 'touch');
	await pointsAt('other', 'a finger on the other thing, after a move');
	await tell('thing', 'mouse');
	await frames();
	expect(shown(await state()), "the wheel's turn ends with a move").toEqual(shown(touched));

	// the pointer leaves the place and comes back to the thing: it points at it again
	await page.mouse.move(at.x + 1, at.y + 1);
	await pointsAt('thing', 'the pointer on the thing, before it leaves');
	await page.mouse.move(2, 2);
	await frames();
	const away = await written();
	await page.mouse.move(at.x, at.y);
	await pointsAt('thing', 'the pointer back from outside the place points at the thing');
	if (writes) expect(await written(), 'the thing is told again to a pointer that comes back').toBeGreaterThan(away);
}
