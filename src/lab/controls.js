/* fastwsp.com lab: the controls, after the Wireface editor's. A micro knob with an LED over it (drag up or down, or
 * sideways, the wheel, the arrow keys; a double click puts it back where it started), a chip with an LED (a switch, or
 * one of a row), a group with a small caption, a lamp (an LED on its own: a unit's state). Plain DOM, no dependencies.
 */
export const el = (tag, props, ...kids) => { const e = Object.assign(document.createElement(tag), props || {}); e.append(...kids.flat().filter((k) => k != null)); return e; };
const plain = (s) => String(s).replace(/<[^>]+>/g, '');
// a finger that has plainly gone sideways from where it came down: past 8 px, and more across than up or down
export const sideways = (e, from) => { const dx = Math.abs(e.clientX - (from.clientX ?? from.x)); return dx > 8 && dx > Math.abs(e.clientY - (from.clientY ?? from.y)); };

// a group of controls under a small caption; returns the row to put them in
export function group(parent, cap, { wrap = false } = {}) {
	const g = el('div', { className: 'kgroup' });
	if (cap) g.append(el('div', { className: 'cap', innerHTML: cap }));
	const r = el('div', { className: `krow${wrap ? ' wrap' : ''}` });
	g.append(r); parent.append(g);
	return r;
}

// a knob over the steps min, min + step, … max. show(v) is its value in words (the header shows it while the knob is
// touched), short(v) what fits under the dial. led(v) says how its light burns: '' (out), 'on', 'bad' or 'cool'; by
// default it is on while the knob is away from where it started.
export function knob(parent, { label, min = 0, max, step = 1, value, def = value, show = String, short = null, led = null, title = '', onshow = null, oninput }) {
	const n = Math.max(1, Math.round((max - min) / step));
	const cell = el('div', { className: 'kn', tabIndex: 0 });
	cell.title = title || plain(label);
	cell.setAttribute('role', 'slider'); cell.setAttribute('aria-label', plain(label));
	cell.setAttribute('aria-valuemin', String(min)); cell.setAttribute('aria-valuemax', String(max));
	const lamp = el('span', { className: 'led' }), marker = el('i');
	const dial = el('span', { className: 'dial' }, marker), val = el('span', { className: 'val' }), lab = el('span', { className: 'lab', innerHTML: label });
	cell.append(lamp, dial, val, lab);
	let v = value;
	const snap = (x) => Math.max(min, Math.min(max, min + Math.round((x - min) / step) * step));
	const draw = () => {
		marker.style.transform = `rotate(${-135 + 270 * (v - min) / ((max - min) || 1)}deg)`;
		const text = show(v);
		val.textContent = short ? short(v) : text;
		cell.setAttribute('aria-valuenow', String(v)); cell.setAttribute('aria-valuetext', plain(text));
		const state = led ? led(v) : v !== def ? 'on' : '';
		lamp.className = `led ${state || ''}`;
		cell.classList.toggle('moved', v !== def && state !== 'bad');
		cell.classList.toggle('bad', state === 'bad');
	};
	const say = () => onshow && onshow(`${plain(label)} · ${plain(show(v))}`);
	const set = (x) => { x = snap(x); if (x === v) return; v = x; draw(); oninput(v); say(); };
	let drag = null;
	const per = Math.max(2.5, Math.min(22, 150 / n));        // pixels a step: about 150 px covers the whole knob
	// where up and down are the page's (a finger, in a page: touch-action pan-y) only sideways turns it, from the moment
	// it plainly goes sideways (8 px, and more across than down), and a swipe the page takes puts it back where it was
	cell.addEventListener('pointerdown', (e) => {
		const side = e.pointerType !== 'mouse' && getComputedStyle(cell).touchAction.includes('pan-y');
		drag = { x: e.clientX, y: e.clientY, v, side }; cell.setPointerCapture(e.pointerId); e.preventDefault();
		cell.focus({ preventScroll: true }); cell.classList.add('drag'); say();
	});
	// up or right raises it, down or left lowers it, whichever way it moved most (a finger in a page drags it sideways)
	cell.addEventListener('pointermove', (e) => {
		if (!drag) return;
		const up = drag.side ? 0 : drag.y - e.clientY, right = e.clientX - drag.x;
		if (drag.side && !drag.go) { if (sideways(e, drag)) drag.go = true; else return; }
		set(drag.v + Math.round((Math.abs(right) > Math.abs(up) ? right : up) / per) * step);
	});
	const end = () => { drag = null; cell.classList.remove('drag'); };
	cell.addEventListener('pointerup', end);
	cell.addEventListener('pointercancel', () => { if (drag) set(drag.v); end(); });
	cell.addEventListener('dblclick', () => set(def));
	cell.addEventListener('wheel', (e) => { e.preventDefault(); set(v + (e.deltaY < 0 ? step : -step) * (e.shiftKey ? 10 : 1)); }, { passive: false });
	cell.addEventListener('pointerenter', say);
	cell.addEventListener('pointerleave', () => { if (!drag && onshow) onshow(null); });
	cell.addEventListener('focus', say);
	cell.addEventListener('keydown', (e) => {
		const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
		if (d) set(v + d * step * (e.shiftKey ? 10 : 1));
		else if (e.key === 'Home') set(min);
		else if (e.key === 'End') set(max);
		else if (e.key === '0' || e.key === 'Backspace' || e.key === 'Delete') set(def);
		else return;
		e.preventDefault(); e.stopPropagation();
	});
	draw(); parent.append(cell);
	return { el: cell, get: () => v, set(x) { v = snap(x); draw(); }, redraw: draw };
}

// a row of chips, one of them on
export function chips(parent, { items, value, onpick, label = '' }) {
	const box = el('div', { className: 'chips', role: 'group' });
	if (label) box.setAttribute('aria-label', plain(label));
	const bs = items.map(([v, text, title]) => {
		const b = el('button', { type: 'button', className: 'chip', textContent: text });
		if (title) b.title = title;
		b.dataset.v = String(v);
		b.addEventListener('click', () => { onpick(v); set(v); });
		box.append(b); return b;
	});
	const set = (v) => bs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
	set(value); parent.append(box);
	return { el: box, set };
}

// a switch: a chip whose LED is lit while it is on
export function chip(parent, { label, value, onflip, title = '' }) {
	const b = el('button', { type: 'button', className: 'chip', innerHTML: label });
	b.setAttribute('role', 'switch'); if (title) b.title = title;
	let on = !!value;
	const set = (x) => { on = !!x; b.setAttribute('aria-checked', String(on)); };
	b.addEventListener('click', () => { set(!on); onflip(on); });
	set(on); parent.append(b);
	return { el: b, set, get: () => on };
}

// an LED on its own, a button: state is a class (active, unstable, dead, k0 …)
export function lamp(parent, { title, state = '', onclick = null }) {
	const b = el('button', { type: 'button', className: `lamp ${state}` }, el('i'));
	b.title = title; b.setAttribute('aria-label', title);
	if (onclick) b.addEventListener('click', onclick);
	parent.append(b);
	return { el: b, set(s, sel = false) { b.className = `lamp ${s}${sel ? ' sel' : ''}`; } };
}
