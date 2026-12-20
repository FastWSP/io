/* fastwsp.com: the fastwsp lab. A full-screen world in which each scene shows one part of the library working: the bench
 * (a problem the library poses, a network you turn by hand, and round it a world of the blocks' own places, each a
 * system to play with), the symmetries of weight space, numbers that carry their own error, a broken network to
 * repair. Each scene plays by itself on the timeline at the bottom, in a loop; touch any knob and the play pauses, and
 * the knobs are yours.
 *
 * The frame is the Wireface editor's: rails of small icons on both sides, each a panel that opens beside it; under the
 * world a strip of micro knobs, the history of the blocks (1931 to 2026) and the player. On the left the scene and
 * the library (every block, found by name, author or year); on the right the maths (each part folds to its result),
 * the block (what it does, who first worked it out, and on the bench the tool itself) and the code.
 *
 * The library is fastwsp's WebAssembly build from npm (@fastwsp/fastwsp), served from this site; what the npm package
 * does not have is read from the library's registry at build time (registry.json, written by tools/pages.mjs) or
 * worked out in exact fractions here (exact.js, interval.js, sym.js) and checked against the Python package by
 * tools/lab-check.mjs.
 *
 * ?scene=<id> opens a scene, ?t=<seconds> a moment of it, ?play=0 holds it still, ?theme=dark|light picks the theme.
 */
import { makeWorld } from './world.js';
import { highlight } from './code.js';
import { M } from './mathml.js';
import { el, group, knob, chips, chip, lamp, sideways } from './controls.js';
import { yearOf, yearSpan, originOf, anchorText, LEVELS, BAND_MEANS } from './blocks.js';
import { SAY, RUN, people } from './toolbox.js';
import bench from './scenes/bench.js';
import symmetry from './scenes/symmetry.js';
import intervals from './scenes/intervals.js';
import repair from './scenes/repair.js';
import { SYSTEMS, systemOf, toWorld, stageOf } from './systems/index.js';

const $ = (id) => document.getElementById(id);
const B = window.BABYLON;
const Q = new URLSearchParams(location.search);
// embedded in a page (?embed=1): the world, its knobs and its player only (lab.css keeps the rest away)
const EMBED = !!Q.get('embed');
if (EMBED) document.documentElement.classList.add('embed');
const SCENES = [bench, symmetry, intervals, repair];

// ---------------------------------------------------------------- theme: the page's, the site's stored choice, or the system's
const mq = matchMedia('(prefers-color-scheme: dark)');
const stored = () => { try { return localStorage.getItem('styk-theme'); } catch (_) { return null; } };
let themeChoice = Q.get('theme') || stored();
const setTheme = () => { document.documentElement.dataset.theme = themeChoice === 'dark' || themeChoice === 'light' ? themeChoice : mq.matches ? 'dark' : 'light'; };
setTheme();

// ---------------------------------------------------------------- the library, and its registry as the build wrote it
const statusText = $('status-text');
let fw;
try { fw = await import("@fastwsp/fastwsp"); } catch (e) { statusText.textContent = `fastwsp did not load (${e.name})`; throw e; }
const json = async (f) => { try { const r = await fetch(f); return r.ok ? await r.json() : null; } catch (_) { return null; } };
const REG = await json(new URL('./registry.json', import.meta.url));
// labels are drawn on canvases: the faces must be there first
try { await Promise.all(["600 40px 'Space Grotesk'", '500 25px Inter'].map((f) => document.fonts.load(f))); } catch (_) {}
const CAPS = REG ? REG.capabilities : [];
statusText.replaceChildren('fastwsp ', el('b', { textContent: fw.version }), el('span', { className: 'more', textContent: ' · webassembly · exact, in this browser' }));
$('status').classList.add('live');

// ---------------------------------------------------------------- the world
const canvas = $('world');
const W = makeWorld(canvas);

// ---------------------------------------------------------------- panels: an icon on an edge for each, the – in its corner puts it away
const ICON = {
	scene: '<path d="M4 6h16M4 12h10M4 18h13"/>',
	library: '<path d="M5 4v16M9 4v16M13 5l4 15M19 19l-2.5-14"/>',
	maths: '<path d="M17 5H7l6 7-6 7h10"/>',
	block: '<rect x="4" y="7" width="16" height="10" rx="1"/><path d="M9 7v10"/>',
	code: '<path d="M9 7l-5 5 5 5M15 7l5 5-5 5"/>',
	knobs: '<circle cx="8" cy="12" r="4"/><circle cx="17" cy="12" r="3"/><path d="M8 12V9M17 12l1.6-1.6"/>',
	history: '<path d="M3 18h18M6 18v-4M10 18V9M14 18v-6M18 18V6"/>',
};
const UI_KEY = 'fastwsp_lab_ui';
const ui = (() => { try { const s = JSON.parse(localStorage.getItem(UI_KEY)); if (s && typeof s === 'object' && s.open) return s; } catch (_) {} return { open: {} }; })();
const saveUI = () => { try { localStorage.setItem(UI_KEY, JSON.stringify(ui)); } catch (_) {} };
const narrow = () => innerWidth < 900;
const panels = {};
function setPanel(id, open, quiet = false) {
	const p = panels[id]; if (!p) return;
	if (open && narrow() && (p.edge === 'left' || p.edge === 'right')) {       // a phone: one panel at a time on the sides
		for (const o of Object.values(panels)) if (o !== p && (o.edge === 'left' || o.edge === 'right') && !o.el.hidden) { o.el.hidden = true; o.btn.classList.remove('on'); o.btn.setAttribute('aria-expanded', 'false'); }
	}
	p.el.hidden = !open;
	p.btn.classList.toggle('on', open);
	p.btn.setAttribute('aria-expanded', String(open));
	p.btn.title = `${p.title}: ${open ? 'put away' : 'open'}`;
	if (!narrow()) ui.open[id] = open;
	if (!quiet) { saveUI(); layoutStage(); if (open) refresh(); }
}
const isOpen = (id) => panels[id] && !panels[id].el.hidden;
document.querySelectorAll('[data-panel]').forEach((p) => {
	const id = p.dataset.panel, edge = p.dataset.edge, title = p.dataset.title || id;
	const btn = el('button', { type: 'button', className: 'ico' });
	btn.dataset.open = id; btn.setAttribute('aria-label', title);
	btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id] || ''}</svg>`;
	btn.addEventListener('click', () => setPanel(id, p.hidden));
	(edge === 'left' ? $('rail-left') : edge === 'right' ? $('rail-right') : $('bar-end')).append(btn);
	const h3 = p.querySelector('h3');
	const min = el('button', { type: 'button', className: 'hbtn min', title: 'Put away: its icon on the edge brings it back' });
	min.setAttribute('aria-label', `put away ${title}`);
	min.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>';
	min.addEventListener('click', () => setPanel(id, false));
	h3.append(min);
	panels[id] = { el: p, btn, edge, title };
});
// what opens first: everything on a wide window; less as it narrows; on a phone only the knobs and the player
function defaultOpen(id) {
	if (narrow()) return id === 'knobs';
	if (panels[id].el.hasAttribute('data-closed')) return false;
	if (innerWidth < 1240 && (id === 'library' || id === 'block')) return false;
	if (innerHeight < 760 && id === 'history') return false;
	return true;
}
for (const id of Object.keys(panels)) setPanel(id, !narrow() && id in ui.open ? !!ui.open[id] : defaultOpen(id), true);
// where it is narrow the knob row scrolls sideways: a fade at an edge says there is more past it
{
	const row = $('knobs');
	let due = false;
	const edges = () => {
		due = false;
		const more = row.scrollWidth - row.clientWidth;
		row.classList.toggle('more-l', more > 1 && row.scrollLeft > 1);
		row.classList.toggle('more-r', more > 1 && row.scrollLeft < more - 1);
	};
	const soon = () => { if (!due) { due = true; requestAnimationFrame(edges); } };
	row.addEventListener('scroll', soon, { passive: true });
	new ResizeObserver(soon).observe(row);
	new MutationObserver(soon).observe(row, { childList: true, subtree: true });
}
// each side rail ends with one switch for the whole side
for (const [side, rail, d] of [['left', $('rail-left'), 'M11 7l-5 5 5 5M18 7l-5 5 5 5'], ['right', $('rail-right'), 'M13 7l5 5-5 5M6 7l5 5-5 5']]) {
	const all = el('button', { type: 'button', className: 'ico', title: 'Put away, or open, every panel on this side' });
	all.setAttribute('aria-label', `every panel on the ${side}`);
	all.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
	all.addEventListener('click', () => {
		const ids = Object.keys(panels).filter((id) => panels[id].edge === side);
		const any = ids.some(isOpen);
		ids.forEach((id, k) => setPanel(id, narrow() ? !any && k === 0 : !any, true));
		saveUI(); layoutStage(); refresh();
	});
	rail.append(el('span', { className: 'gap' }), all);
}

// ---------------------------------------------------------------- the room the panels leave: the world's middle goes there
// the frame keeps room for the title while it shows. A touch hides the title but keeps the room, so nothing moves
// under the hand that touched; the view settles when the title leaves by itself or the play goes on
let titleRoom = true;
// a place's title shows for its first moments: on entering a scene or arriving at a system
function titleFrom(t) {
	ctx.opened = t >= 4.5 || !!ctx.touched; titleRoom = !ctx.opened;
	$('opening').classList.toggle('gone', ctx.opened);
	layoutStage();
}
function layoutStage(snap = false) {
	const Wd = innerWidth, H = innerHeight, root = document.documentElement.style;
	const rl = $('rail-left').getBoundingClientRect(), rr = $('rail-right').getBoundingClientRect();
	let l = rl.width ? rl.right : 0, r = rr.width ? rr.left : Wd;       // a rail kept away (embedded) leaves no edge
	if (!narrow()) for (const p of Object.values(panels)) {
		if (p.el.hidden || (p.edge !== 'left' && p.edge !== 'right')) continue;
		const b = p.el.getBoundingClientRect(); if (!b.width) continue;
		if (p.edge === 'left') l = Math.max(l, b.right); else r = Math.min(r, b.left);
	}
	if (narrow()) { l = 0; r = Wd; }
	root.setProperty('--deck-l', `${Math.round(l + 10)}px`);
	root.setProperty('--deck-r', `${Math.round(Wd - r + 10)}px`);
	const deckTop = $('deck').getBoundingClientRect().top;
	root.setProperty('--deck-h', `${Math.round(H - deckTop + 8)}px`);
	const top = $('top').getBoundingClientRect().bottom;
	const op = $('opening'), cap = $('caption');
	op.style.left = `${l + 16}px`; op.style.top = `${top + 8}px`; op.style.maxWidth = `${Math.max(200, Math.min(460, r - l - 32))}px`;
	cap.style.left = `${l + 16}px`; cap.style.right = `${Wd - r + 16}px`; cap.style.bottom = `${H - deckTop + 10}px`;
	// the world is framed clear of the words: the title while it shows, and a band for the caption's lines, so a
	// headline never sits on the slate and a caption never on the tray. The view eases when the title goes
	// never more than four tenths of the height: the caption's band first, then as much of the title as is left
	const base = H - deckTop + 4, h0 = Math.max(1, H - top - base), lh = parseFloat(getComputedStyle(cap).lineHeight) || 20;
	const capR = Math.min(10 + lh * (narrow() ? 3 : 2), 0.25 * h0);
	const titleR = titleRoom ? Math.max(0, Math.min(op.getBoundingClientRect().bottom + 6 - top, 0.4 * h0 - capR)) : 0;
	W.goal = { left: l, right: Wd - r, top: top + titleR, bottom: base + capR };
	if (snap) W.snap();
	if (cur && cur.place) cur.place(ctx);
}
let layoutQueued = false;
const queueLayout = () => { if (!layoutQueued) { layoutQueued = true; requestAnimationFrame(() => { layoutQueued = false; layoutStage(); }); } };
if (window.ResizeObserver) { const ro = new ResizeObserver(queueLayout); ro.observe($('deck')); ro.observe($('left')); ro.observe($('right')); }

// ---------------------------------------------------------------- the timeline
const TL = { t: 0, playing: Q.get('play') !== '0', loop: true, speed: 1, director: true };
const SPEEDS = [0.5, 1, 2];
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function setPlaying(on) {
	TL.playing = on;
	$('play').setAttribute('aria-label', on ? 'Pause' : 'Play');
	$('play-icon').innerHTML = on ? '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>' : '<path d="M7 4.5v15l12.5-7.5z"/>';
	if (on) { TL.director = true; syncCams(); if (TL.t >= act().dur - 0.01) TL.t = 0; ctx.touched = false; $('knob-say').textContent = KNOB_SAY; }
	if (on && titleRoom && $('opening').classList.contains('gone')) { titleRoom = false; layoutStage(); }
}
function seek(t) {
	TL.t = Math.max(0, Math.min(act().dur, t));
	act().apply(TL.t, ctx);
	const goal = TL.director ? directorPose(TL.t) : null;
	if (goal && !W.gliding()) W.setPose(goal);
	drawTime();
	refresh();
}
let lastBeat = -1;
function drawTime() {
	const a = act();
	$('time').textContent = `${fmt(TL.t)} / ${fmt(a.dur)}`;
	const k = `${(TL.t / a.dur) * 100}%`;
	$('playhead').style.left = k; $('done').style.width = k;
	$('track').setAttribute('aria-valuenow', String(Math.round(TL.t)));
	$('track').setAttribute('aria-valuetext', `${fmt(TL.t)} of ${fmt(a.dur)}`);
	if (TL.t >= 4.5) ctx.opened = true;           // the opening title shows once, as a scene starts
	const gone = !!ctx.opened || !!ctx.touched;
	if ($('opening').classList.contains('gone') !== gone) {
		$('opening').classList.toggle('gone', gone);
		if (!gone || !ctx.touched) { titleRoom = !gone; layoutStage(); }
	}
	const i = a.beats.reduce((n, b, j) => (b.at <= TL.t + 1e-6 ? j : n), 0);
	if (i !== lastBeat) {
		lastBeat = i;
		document.querySelectorAll('#beats .beat').forEach((b, n) => b.classList.toggle('now', n === i));
		const say = a.beats[i] && a.beats[i].say, cap = $('caption');
		cap.style.opacity = '0';
		setTimeout(() => { cap.replaceChildren(...(say ? rich(say) : [])); cap.style.opacity = say ? '1' : '0'; }, 180);
	}
}
// **accent** in a caption
function rich(s) { return s.split(/\*\*(.+?)\*\*/).map((part, k) => (k % 2 ? el('b', { textContent: part }) : document.createTextNode(part))); }
$('play').addEventListener('click', () => setPlaying(!TL.playing));
$('restart').addEventListener('click', () => { ctx.touched = false; seek(0); setPlaying(true); });
$('loop').addEventListener('click', () => { TL.loop = !TL.loop; $('loop').classList.toggle('on', TL.loop); $('loop').setAttribute('aria-pressed', String(TL.loop)); });
$('speed').addEventListener('click', () => { TL.speed = SPEEDS[(SPEEDS.indexOf(TL.speed) + 1) % SPEEDS.length]; $('speed').textContent = `${TL.speed}×`; });
// the track: press, drag to scrub; the arrow keys step five seconds
{
	const track = $('track');
	let drag = false;
	const at = (e) => { const b = track.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) * act().dur; };
	// scrubbing hands the knobs back to the play: the scene shows the moment scrubbed to
	const grab = (e) => { drag = true; track.setPointerCapture(e.pointerId); setPlaying(false); ctx.touched = false; seek(at(e)); };
	// embedded, a finger on the track may be the page's swipe: it scrubs once it moves sideways, or at a tap
	let maybe = null;
	track.addEventListener('pointerdown', (e) => { if (EMBED && e.pointerType !== 'mouse') maybe = e; else grab(e); });
	track.addEventListener('pointermove', (e) => { if (maybe && sideways(e, maybe)) { grab(maybe); maybe = null; } if (drag) seek(at(e)); });
	track.addEventListener('pointerup', (e) => { if (maybe) { grab(e); maybe = null; } drag = false; });
	track.addEventListener('pointercancel', () => { maybe = null; drag = false; });
	track.addEventListener('keydown', (e) => {
		const d = { ArrowRight: 5, ArrowLeft: -5 }[e.key];
		if (!d) return;
		e.preventDefault(); setPlaying(false); seek(TL.t + d);
	});
}

// cameras: the director follows the play; any drag on the world hands the camera to you
function syncCams() { document.querySelectorAll('#cams button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cam === 'director' ? TL.director : false))); }
const takeCamera = () => { if (TL.director) { TL.director = false; W.stopGlide(); syncCams(); } };
// embedded, a finger on the world may be the page's swipe: the camera is yours once it turns the world sideways
let fingerAt = null;
canvas.addEventListener('pointerdown', (e) => { if (EMBED && e.pointerType !== 'mouse') fingerAt = e; else takeCamera(); });
canvas.addEventListener('pointermove', (e) => { if (fingerAt && sideways(e, fingerAt)) { fingerAt = null; takeCamera(); } });
for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, () => { fingerAt = null; });
canvas.addEventListener('wheel', () => { TL.director = false; syncCams(); }, { passive: true });

// embedded in a page, the wheel is the page's: scrolling past the playground scrolls the page, and turns no knob, moves
// no camera and stops no film. A click inside takes hold of it: then the wheel zooms the world and turns the knobs, and
// the page stays where it is, until the pointer leaves. The first wheel over the world says so.
if (EMBED) {
	const root = document.documentElement, hold = (on) => root.classList.toggle('held', on);
	addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') hold(true); }, true);
	root.addEventListener('mouseleave', () => hold(false));
	addEventListener('blur', () => hold(false));
	const hint = el('p', { id: 'hold-hint', textContent: 'click the world, then the wheel zooms it' });
	document.body.append(hint);
	let told = false;
	addEventListener('wheel', (e) => {
		if (root.classList.contains('held')) { if (e.target === canvas) e.preventDefault(); return; }
		e.stopImmediatePropagation();
		if (e.target === canvas && !told) { told = true; hint.classList.add('show'); setTimeout(() => hint.classList.remove('show'), 2600); }
	}, { capture: true, passive: false });
}
function buildCams() {
	const box = $('cams'); box.replaceChildren();
	const dir = el('button', { type: 'button', className: 'txt', textContent: 'director', title: 'The camera follows the play' }); dir.dataset.cam = 'director';
	dir.addEventListener('click', () => { TL.director = true; const p = directorPose(TL.t, true); if (p) W.glide(p, 700); syncCams(); });
	box.append(dir, el('span', { className: 'sep' }));
	const a = act();
	for (const [name, pose] of Object.entries(a.poses || {})) {
		const b = el('button', { type: 'button', className: 'txt', textContent: name.toLowerCase() }); b.dataset.cam = name;
		b.addEventListener('click', () => { TL.director = false; const p = typeof pose === 'function' ? pose(ctx) : pose; W.glide(sys ? toWorld(sys, p) : p, 800); syncCams(); });
		box.append(b);
	}
	syncCams();
}

// ---------------------------------------------------------------- what a scene is given
// in a page the wheel and a finger going up or down are the page's, so a knob there turns by its drag alone
const KNOB_SAY = !EMBED ? 'drag a knob up or down · the wheel · double-click: back'
	: matchMedia('(pointer: coarse)').matches ? 'drag a knob sideways' : 'drag a knob up or down · double-click: back';
const knobSay = (text) => { $('knob-say').textContent = text || (ctx.touched ? 'yours · press play to hand them back' : KNOB_SAY); };
const ctx = {
	W, B, fw, REG, el, M,
	root: null,
	// a knob was touched: the play pauses, the knobs are the visitor's
	touch() { if (TL.playing) setPlaying(false); ctx.touched = true; $('opening').classList.add('gone'); },
	refresh: () => refresh(),
	cap: (code) => CAPS.find((c) => c.code === code) || null,
	select: (code) => { ctx.selected = code; renderBlock(); markSelected(); },
	group: (parent, cap, opts) => group(parent, cap, opts),
	range(parent, o) { return knob(parent, { ...o, onshow: knobSay, oninput: (v) => { ctx.touch(); o.oninput(v); refresh(); } }); },
	choices(parent, { label, items, value, onpick }) { return chips(label ? group(parent, label) : parent, { items, value, label, onpick: (v) => { ctx.touch(); onpick(v); refresh(); } }); },
	toggle(parent, { label, value, onflip, title }) { return chip(parent, { label, value, title, onflip: (v) => { ctx.touch(); onflip(v); refresh(); } }); },
	lamp: (parent, o) => lamp(parent, o),
	button(parent, text, fn, title = '') {
		const b = el('button', { type: 'button', textContent: text, title });
		b.addEventListener('click', () => { ctx.touch(); fn(); refresh(); });
		parent.append(b); return b;
	},
	choose: (code, o) => choose(code, o),
	// a scene takes the camera somewhere: the director lets go
	look(pose, ms = 900) { TL.director = false; W.glide(pose, ms); syncCams(); },
	playing: () => TL.playing,
	openCode(tab) { codeTab = tab; setPanel('code', true); },
};
// a block chosen from the library, the history or a beacon: one with a place of its own is flown to; else the block panel reads it, and on
// the bench becomes the tool
// where a place's or a scene's film shows a block (its starts); a visit from the world (a beacon) begins at the start
const startOf = (a, code) => (a && a.starts && a.starts[code]) || 0;
function choose(code, o = {}) {
	ctx.touch();
	const s = systemOf(code);
	// on a phone a system is the thing to see: the side panels make way for it
	if (s && narrow()) { for (const [id, p] of Object.entries(panels)) if ((p.edge === 'left' || p.edge === 'right') && isOpen(id)) setPanel(id, false, true); layoutStage(); }
	else if (!isOpen('block')) setPanel('block', true);
	if (s) { if (cur.id !== 'bench') enter('bench'); spawn(s, code, { t: o.from === 'world' ? 0 : startOf(s, code) }); refresh(); return; }
	if (sys) leave();
	if (cur.pickCode) cur.pickCode(ctx, code, o); else ctx.select(code);
	// a scene that shows the block plays from its part of the film
	if (cur.starts && code in cur.starts) { ctx.touched = false; seek(startOf(cur, code)); setPlaying(true); }
	refresh();
}

// ---------------------------------------------------------------- systems: a block with its own place in the world
// Chosen, it is built at its place round the bench and the camera flies there; the timeline, the knobs, the maths and
// the cameras are its own until the bench is chosen again (the bench's play waits where it was).
let sys = null, sysRoot = null, sysCode = null, benchT = 0;
const act = () => sys || cur;
const SM = { cam: null, t: 0 };
// the director's shot: a system's own, in the world's frame, eased so a new beat never makes the view jump
function directorPose(t, now = false) {
	if (!sys) return cur.pose ? cur.pose(t, ctx) : null;
	const goal = toWorld(sys, sys.pose(t, ctx)), ms = performance.now();
	if (now) { SM.cam = goal; SM.t = ms; return goal; }
	const from = !SM.cam || ms - SM.t > 400 ? W.pose() : SM.cam;
	SM.cam = W.mix(from, goal, 1 - Math.exp(-Math.min(0.1, (ms - SM.t) / 1000) * 3));
	SM.t = ms;
	return SM.cam;
}
// at a system the bench steps back: its pieces and the other places' beacons fade out as the camera sets off (the
// floor stays) and fade back in as the camera returns, so a wide system's camera never looks through the bench, and
// no neighbour's beacon cuts into the edge of the frame
const BF = { v: 1, to: 1 };
const benchParts = () => (ctx.root ? ctx.root.getChildren().filter((n) => n !== sysRoot && n.name !== 'floor' && !n.name.startsWith('system:')) : []);
function benchShow(v) {
	BF.v = ctx.benchVis = v;
	for (const n of benchParts()) {
		if (v > 0) n.setEnabled(true);
		// the beacons' visibility is the bench's to set (it also dissolves one near the lens), with ctx.benchVis
		if (n.name !== 'beacons') {
			if (n instanceof B.AbstractMesh) n.visibility = v;
			if (n.getChildMeshes) for (const m of n.getChildMeshes(false)) m.visibility = v;
		}
		if (v === 0) n.setEnabled(false);
	}
}
function benchStep(dt) { if (BF.v !== BF.to) benchShow(BF.to > BF.v ? Math.min(BF.to, BF.v + dt / 0.6) : Math.max(BF.to, BF.v - dt / 0.6)); }
function spawn(s, code, { t = 0, snap = false, keep = false, play = true } = {}) {
	if (sys === s) { if (s.focus) s.focus(ctx, code); ctx.select(code); return; }
	if (sys) leave({ fly: false }); else benchT = TL.t;
	sys = s; sysCode = code; placesMark();
	sysRoot = new B.TransformNode(`system:${s.id}`, W.scene); sysRoot.parent = ctx.root;
	const st = stageOf(s); sysRoot.position.copyFrom(st.pos); sysRoot.rotation.y = st.phi;
	if (cur.beacon) cur.beacon(ctx, s.id, false);
	s.enter(ctx, sysRoot, code, keep);
	ctx.selected = code;
	if (!keep) { ctx.touched = false; titleFrom(t); }
	mount(s, t);
	const goal = toWorld(s, s.pose(t, ctx));
	SM.cam = null;
	// the world dissolves on the way down to the place, not as the camera sets off: the climb still shows where it was
	if (snap) { W.setPose(goal); BF.to = 0; benchShow(0); } else { const ms = W.glide(goal, 1200); BF.to = 1; setTimeout(() => { if (sys === s) BF.to = 0; }, ms * 0.5); }
	TL.director = true; syncCams();
	if (!keep) { ctx.touched = false; setPlaying(play); }
	const u = new URL(location.href); u.searchParams.set('sys', code); history.replaceState(null, '', u);
}
// back to the bench: the system is taken down once the camera has left it
function leave({ fly = true } = {}) {
	if (!sys) return;
	const s = sys, root = sysRoot;
	sys = null; sysRoot = null; sysCode = null; placesMark();
	const down = () => { if (s.exit) s.exit(ctx); if (!root.isDisposed()) root.dispose(false, true); if (cur.beacon && sys !== s) cur.beacon(ctx, s.id, true); };
	const u = new URL(location.href); u.searchParams.delete('sys'); history.replaceState(null, '', u);
	BF.to = 1;
	if (!fly) { down(); benchShow(1); return; }
	ctx.opened = true; titleRoom = false; $('opening').classList.add('gone'); layoutStage();
	mount(cur, benchT);
	if (cur.pose) W.glide(cur.pose(TL.t, ctx), 1200, down); else down();
	TL.director = true; syncCams();
}
// the timeline, the knobs, the cameras and the scene panel of what is playing now
function mount(a, t) {
	renderScene();
	buildBeats(a);
	$('knobs').replaceChildren();
	knobSay(null);
	if (a !== cur) {
		const home = group($('knobs'), 'the bench');
		ctx.button(home, '‹ back', () => leave(), 'Back to the bench (Esc)');
	}
	a.knobs(ctx, $('knobs'));
	buildCams();
	lastBeat = -1;
	TL.t = Math.max(0, Math.min(a.dur, t));
	a.apply(TL.t, ctx);
	drawTime();
	markSelected();
	refresh();
}
function buildBeats(a) {
	const beats = $('beats'); beats.replaceChildren();
	a.beats.forEach((bt, i) => {
		const next = a.beats[i + 1];
		const d = el('div', { className: 'beat', textContent: bt.label, title: `${fmt(bt.at)} · ${bt.label}` });
		d.style.left = `${(bt.at / a.dur) * 100}%`; d.style.width = `${(((next ? next.at : a.dur) - bt.at) / a.dur) * 100}%`;
		beats.append(d);
	});
}

// ---------------------------------------------------------------- the scene panel
function renderScene() {
	const a = act();
	// a headline is two lines, or made from the lab's context when it says a count of the library
	const head = typeof a.headline === 'function' ? a.headline(ctx) : a.headline;
	$('scene-title').replaceChildren(head[0], ' ', el('span', { textContent: head[1] }));
	$('lede').textContent = a.lede;
	$('idea').textContent = a.idea;
	$('scene-mode').textContent = a.mode || '';
	const box = $('scene-caps'); box.replaceChildren();
	for (const code of a.caps || a.codes || []) {
		const b = el('button', { type: 'button', className: 'chip code', textContent: code, title: (ctx.cap(code) || {}).name || code });
		b.addEventListener('click', () => choose(code));
		box.append(b);
	}
	$('op-h').replaceChildren(head[0], el('span', { textContent: head[1] }));
	$('op-p').textContent = a.lede;
}
$('more').addEventListener('click', () => { const open = $('idea').hidden; $('idea').hidden = !open; $('more').setAttribute('aria-pressed', String(open)); });

// ---------------------------------------------------------------- the library: every block, found by name, author or year
const BANDS = REG ? REG.bands.map((b) => b.name) : [];
const STRATA = REG ? REG.strata : [];
const LIB = { q: '', bands: new Set(BANDS), strata: new Set(STRATA.map((s) => s.name)), sort: 'kind' };
{
	const bands = $('lib-bands');
	for (const b of BANDS) {
		const n = CAPS.filter((c) => c.band === b).length;
		chip(bands, { label: `${b.toLowerCase()} ${n}`, value: true, title: `${b}: ${BAND_MEANS[b] || ''}`, onflip: (on) => { if (on) LIB.bands.add(b); else LIB.bands.delete(b); renderLibrary(); } });
	}
	const qs = el('div', { className: 'chips', style: 'margin-top:4px' });
	bands.after(qs);
	for (const s of STRATA) chip(qs, { label: s.name, value: true, title: `${s.rank}. ${s.question}`, onflip: (on) => { if (on) LIB.strata.add(s.name); else LIB.strata.delete(s.name); renderLibrary(); } });
	const sort = $('lib-sort');
	const sorts = [['kind', 'kind'], ['year', 'year'], ['code', 'a – z'], ['score', 'score']].map(([v, t]) => {
		const b = el('button', { type: 'button', textContent: t }); b.dataset.v = v;
		b.addEventListener('click', () => { LIB.sort = v; sorts.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === v))); renderLibrary(); });
		sort.append(b); return b;
	});
	sorts[0].setAttribute('aria-pressed', 'true');
	$('lib-q').addEventListener('input', () => { LIB.q = $('lib-q').value.trim().toLowerCase(); renderLibrary(); });
}
function renderLibrary() {
	const list = $('lib-list'); list.replaceChildren();
	if (!CAPS.length) { list.append(el('p', { className: 'note', textContent: 'The capability index did not load: the site\'s build writes it (registry.json).' })); return; }
	const words = LIB.q.split(/\s+/).filter(Boolean);
	const hay = (c) => `${c.code} ${c.name} ${c.credit} ${c.module} ${c.stratum} ${c.band} ${yearOf(c) || 'fastwsp'} ${SAY[c.code] || ''}`.toLowerCase();
	const shown = CAPS.filter((c) => LIB.bands.has(c.band) && LIB.strata.has(c.stratum) && words.every((w) => hay(c).includes(w)));
	const yr = (c) => yearOf(c) || 9999;
	const at = (c) => CAPS.indexOf(c);
	shown.sort(LIB.sort === 'score' ? (a, b) => b.cds - a.cds || at(a) - at(b) : LIB.sort === 'year' ? (a, b) => yr(a) - yr(b) || at(a) - at(b) : LIB.sort === 'code' ? (a, b) => a.code.localeCompare(b.code) : (a, b) => at(a) - at(b));
	for (const c of shown) {
		const there = systemOf(c.code);
		const row = el('button', { type: 'button', className: `lib-row${there ? ' sys' : RUN.has(c.code) ? ' run' : ''}`, title: `${c.code}: ${SAY[c.code] || c.name}${there ? ' · has its own place in the world' : RUN.has(c.code) ? ' · works on the bench' : ''}` },
			el('i'), el('span', null, el('b', { textContent: c.name }), el('em', { textContent: people(c) })));
		row.dataset.code = c.code; row.setAttribute('role', 'listitem');
		row.addEventListener('click', () => choose(c.code));
		list.append(row);
	}
	if (!shown.length) list.append(el('p', { className: 'note', textContent: 'No block matches. Clear the search or switch a band back on.' }));
	$('lib-count').textContent = `${shown.length} of ${CAPS.length}`;
	markSelected();
}

// ---------------------------------------------------------------- the history: a mark for each block, at the year it was first worked out
function renderHistory() {
	const box = $('hist'); box.replaceChildren(el('div', { className: 'axis' }));
	if (!CAPS.length) return;
	// the years are the registry's: research on the first 76 per cent, from its first decade to its last year; then the
	// papers of 2026, then fastwsp's own
	const ry = CAPS.filter((c) => originOf(c) === 'research').map(yearOf), py = CAPS.filter((c) => originOf(c) === 'paper').map(yearOf);
	const Y0 = Math.min(1925, Math.floor(Math.min(...ry) / 10) * 10 - 5), Y1 = Math.max(2021, Math.max(...ry) + 3), RES = 76;
	const x = (y) => ((y - Y0) / (Y1 - Y0)) * RES;
	const groups = new Map();
	for (const c of CAPS) {
		const o = originOf(c), key = o === 'research' ? yearOf(c) : o;
		if (!groups.has(key)) groups.set(key, []);
		groups.get(key).push(c);
	}
	const put = (cls, left, list) => {
		// four marks a column, as many columns as it takes
		for (let k = 0; k < list.length; k += 4) {
			const col = el('div', { className: `yr ${cls}` }); col.style.left = `calc(${left}% + ${(k / 4) * 8}px)`;
			for (const c of list.slice(k, k + 4)) {
				const mark = el('i'); mark.dataset.code = c.code;
				mark.title = `${yearOf(c) || 'fastwsp'} · ${c.credit ? `${c.credit.split(';')[0]} · ` : ''}${c.name}${SAY[c.code] ? `: ${SAY[c.code]}` : ''}`;
				col.append(mark);
			}
			box.append(col);
		}
	};
	for (const [key, list] of groups) if (typeof key === 'number') put('', x(key), list.sort((a, b) => b.cds - a.cds));
	put('p26', RES + 3, groups.get('paper') || []);
	put('ours', RES + 12, (groups.get('fastwsp') || []).sort((a, b) => b.cds - a.cds));
	for (let y = Math.ceil(Y0 / 10) * 10; y < Y1; y += 10) { const d = el('span', { className: 'dec', textContent: String(y) }); d.style.left = `${x(y)}%`; box.append(d); }
	if (py.length) { const d26 = el('span', { className: 'dec', textContent: yearSpan(py) }); d26.style.left = `calc(${RES + 3}% + 20px)`; box.append(d26); }
	const dus = el('span', { className: 'dec', textContent: 'fastwsp' }); dus.style.left = `calc(${RES + 12}% + 44px)`; box.append(dus);
	const HIST_SAY = [ry.length ? `${ry.length} from research ${yearSpan(ry)}` : '', py.length ? `${py.length} papers of ${yearSpan(py)}` : '',
		`${CAPS.length - ry.length - py.length} for fastwsp`].filter(Boolean).join(' · ');
	$('hist-say').textContent = HIST_SAY;
	box.onpointermove = (e) => { const m = e.target.closest('i[data-code]'); $('hist-say').textContent = m ? m.title : HIST_SAY; };
	box.onpointerleave = () => { $('hist-say').textContent = HIST_SAY; };
	box.onclick = (e) => { const m = e.target.closest('i[data-code]'); if (m) choose(m.dataset.code); };
}
function markSelected() {
	const code = ctx.selected;
	document.querySelectorAll('#lib-list .lib-row').forEach((r) => r.classList.toggle('sel', r.dataset.code === code));
	document.querySelectorAll('#hist i[data-code]').forEach((m) => m.classList.toggle('sel', m.dataset.code === code));
	const row = code && document.querySelector(`#lib-list .lib-row[data-code="${code}"]`);
	if (row && isOpen('library')) row.scrollIntoView({ block: 'nearest' });
}

// ---------------------------------------------------------------- the block: what it does, who first worked it out, and the tool
// On the bench a block that runs there becomes its tool, live: rebuilt only when another block is chosen, updated on
// every change (so a knob inside it keeps its drag).
let blockIns = null, blockKey = '';
function renderBlock() {
	const box = $('spec');
	const code = ctx.selected || (act().caps || act().codes || [])[0];
	const key = `${cur.id}:${sys ? sys.id : ''}:${code}:${enterCount}`;
	if (key === blockKey && blockIns) { blockIns.update(); return; }
	box.replaceChildren(); blockIns = null; blockKey = key;
	const c = code && ctx.cap(code);
	if (!c) { box.append(el('p', { className: 'note', textContent: REG ? 'Point at a block to read it.' : 'The capability index was not built.' })); $('block-mode').textContent = ''; return; }
	const y = yearOf(c);
	box.append(el('div', { className: 'spec-top' }, el('span', { className: 'name', textContent: c.name }), el('span', { className: 'who', textContent: c.credit || 'written for fastwsp' })));
	if (SAY[c.code]) box.append(el('p', { className: 'say', textContent: SAY[c.code] }));
	const there = systemOf(c.code);
	if (there && sys === there) box.append(el('p', { className: 'note here', textContent: 'You are at it: its knobs are under the world, its maths on the right. Tap things in it.' }));
	else if (there) { const b = el('button', { type: 'button', className: 'go', textContent: 'go to it' }); b.addEventListener('click', () => choose(c.code)); box.append(el('p', { className: 'note' }, 'It has its own place in the world. ', b)); }
	else if (!sys && cur.instrument) {
		const ins = el('div', { className: 'ins' });
		const made = cur.instrument(ctx, c.code, ins);
		if (made) { box.append(el('div', { className: 'ins-h', textContent: 'on the bench, now' }), ins); blockIns = made; made.update(); }
		else if (RUN.has(c.code) === false) box.append(el('p', { className: 'note', textContent: c.js ? 'Not on the bench yet: it runs in JavaScript, as in Python and Rust (below).' : 'Not in the browser yet: it runs in Python and Rust (below).' }));
	}
	box.append(el('div', { className: 'spec-tags' }, el('span', { className: 'tag code', textContent: c.code }), el('span', { className: `tag ${!c.credit ? '' : y >= 2026 ? 'p26' : 'year'}`, textContent: c.credit ? String(y) : 'fastwsp' }),
		el('span', { className: 'tag', textContent: c.stratum })));
	const where = [`fastwsp.${c.stratum}.${c.module}`, `Rust ${c.entry}`, `notebook ${anchorText(c.anchor)}`, c.status];
	box.append(el('p', { className: 'credit' }, where.join(' · ')));
	// how fixed it is: the score's four parts, folded away
	const g = el('div', { className: 'gkcs' });
	for (const [n, f, top] of [['guarantee', 'g', 40], ['check', 'k', 25], ['cost', 'c', 20], ['scope', 's', 15]]) {
		const d = el('div', null, el('b', { textContent: String(c[f]) }), n, el('i'));
		d.title = `${n}: ${LEVELS[f][c[f]] || c[f]} (${c[f]} of ${top})`;
		d.querySelector('i').style.setProperty('--w', `${Math.min(100, (c[f] / top) * 100)}%`); g.append(d);
	}
	// WSPDS, the Weight-Space Programming Determinism Score (the registry's CDS): fastwsp.com keeps its method and record
	const fixed = el('details', { className: 'fixed' }, el('summary', null, `WSPDS ${c.cds} of 100, ${c.band.toLowerCase()} · ${BAND_MEANS[c.band] || ''}`), g, M.cds(c));
	box.append(fixed);
	const acts = el('div', { className: 'spec-acts' });
	const home = SCENES.find((s) => s !== cur && s.id !== 'bench' && (s.caps || []).includes(c.code));
	if (home) { const b = el('button', { type: 'button', textContent: `see it: ${home.id}` }); b.addEventListener('click', () => { enter(home.id); ctx.select(c.code); }); acts.append(b); }
	if (cur.id !== 'bench' && (RUN.has(c.code) || systemOf(c.code))) { const b = el('button', { type: 'button', textContent: systemOf(c.code) ? 'go to its place' : 'use it on the bench' }); b.addEventListener('click', () => { enter('bench'); choose(c.code); }); acts.append(b); }
	// the block's own page and the score's, on fastwsp.com: the page in place when the lab is fastwsp.com's, a new tab elsewhere
	const out = location.hostname === 'fastwsp.com' ? { target: '_top' } : { target: '_blank', rel: 'noopener' };
	acts.append(el('a', { href: `https://fastwsp.com/algorithms/${c.code.toLowerCase()}/`, textContent: 'its page', ...out }),
		el('a', { href: 'https://fastwsp.com/wspds/', textContent: 'the score', ...out }));
	box.append(acts);
	$('block-mode').textContent = `${c.stratum} · ${CAPS.indexOf(c) + 1} of ${CAPS.length}`;
}

// ---------------------------------------------------------------- the maths: each part folds to its result
const shut = new Map();
function renderMaths() {
	const a = act(), nodes = a.maths ? a.maths(ctx) : [];
	const parts = [];
	for (const n of nodes) {
		if (n.classList && n.classList.contains('say')) parts.push({ head: n.textContent, body: [] });
		else { if (!parts.length) parts.push({ head: null, body: [] }); parts[parts.length - 1].body.push(n); }
	}
	const box = $('maths'), scroll = box.parentElement.scrollTop;
	box.replaceChildren(...parts.map((p, i) => {
		const key = `${a.id}:${i}`, isShut = !!shut.get(key) && p.head;
		const f = el('div', { className: `fold${isShut ? ' shut' : ''}` });
		if (p.head) {
			const h = el('button', { type: 'button', className: 'fh', textContent: p.head, title: isShut ? 'Open this part' : 'Fold this part to its result' });
			h.setAttribute('aria-expanded', String(!isShut));
			h.addEventListener('click', () => { shut.set(key, !isShut); renderMaths(); });
			f.append(h);
		}
		f.append(el('div', { className: 'fb' }, ...p.body));
		return f;
	}));
	box.parentElement.scrollTop = scroll;
}
$('fold-all').addEventListener('click', () => {
	const n = $('maths').querySelectorAll('.fold').length;
	const any = [...Array(n).keys()].some((i) => !shut.get(`${act().id}:${i}`));
	for (let i = 0; i < n; i++) shut.set(`${act().id}:${i}`, any);
	renderMaths();
});

// ---------------------------------------------------------------- the code
// A scene gives the three languages, or its own tabs (the bench: the network as text, which can be typed in, the edit,
// the task); while the visitor types, the panel is not redrawn under them.
let codeLang = 'python', codeTab = null;
function renderCode() {
	const progs = act().code ? act().code(ctx) : null;
	panels.code.btn.hidden = !progs;
	if (!progs) { panels.code.el.hidden = true; return; }
	if (document.activeElement && document.activeElement.closest && document.activeElement.closest('#code')) return;
	const list = progs.tabs || ['python', 'javascript', 'rust'].filter((l) => progs[l]).map((l) => ({ id: l, label: l, text: progs[l], lang: l }));
	const want = progs.tabs ? codeTab : codeLang;
	const t = list.find((x) => x.id === want) || list[0];
	if (progs.tabs) codeTab = t.id; else codeLang = t.id;
	const tabs = $('code-tabs'); tabs.replaceChildren();
	for (const x of list) {
		const b = el('button', { type: 'button', role: 'tab', textContent: x.label });
		b.setAttribute('aria-selected', String(x === t));
		b.addEventListener('click', () => { if (progs.tabs) codeTab = x.id; else codeLang = x.id; renderCode(); });
		tabs.append(b);
	}
	const note = $('code-note');
	note.textContent = progs.note || ''; note.classList.remove('bad');
	if (t.edit) {
		const ta = el('textarea', { className: 'code-edit', value: t.text, spellcheck: false });
		ta.setAttribute('aria-label', `${t.label}, as text: type to change it`);
		ta.addEventListener('input', () => { const err = t.edit(ta.value); note.textContent = err ? `not read: ${err}` : progs.note || ''; note.classList.toggle('bad', !!err); refresh(); });
		$('code').replaceChildren(ta);
	} else $('code').replaceChildren(highlight(t.text, t.lang));
}
let refreshQueued = false;
function refresh() {
	if (refreshQueued) return;
	refreshQueued = true;
	requestAnimationFrame(() => {
		refreshQueued = false;
		if (isOpen('maths')) renderMaths();
		if (isOpen('block')) renderBlock();
		if (isOpen('code')) renderCode();
		else if (cur && act().code) panels.code.btn.hidden = false;
	});
}

// ---------------------------------------------------------------- scenes
let cur = null;
for (const s of SCENES) {
	const b = el('button', { type: 'button', textContent: s.id, title: s.title });
	b.dataset.id = s.id;
	b.addEventListener('click', () => enter(s.id));
	$('scenes').append(b);
}
// the places round the bench, in a menu beside the scenes: each is reached from here as from its block ("go to it"), so
// one place leads to another without the library's list; the one you are at is marked
const places = el('details', { className: 'places' });
const placeList = el('ul', { className: 'places-list' });
places.append(el('summary', { textContent: 'places', title: 'Every place round the bench: one algorithm each, to play with' }), placeList);
for (const s of SYSTEMS) {
	const b = el('button', { type: 'button' }, el('span', { className: 'pl-name', textContent: s.name }), el('span', { className: 'pl-who', textContent: s.who }));
	b.dataset.id = s.id;
	b.addEventListener('click', () => { places.open = false; choose(s.codes[0]); });
	placeList.append(el('li', {}, b));
}
$('scenes').append(places);
document.addEventListener('pointerdown', (e) => { if (places.open && !places.contains(e.target)) places.open = false; });
places.addEventListener('keydown', (e) => { if (e.key === 'Escape' && places.open) { e.stopPropagation(); places.open = false; places.querySelector('summary').focus(); } });
function placesMark() {
	for (const b of placeList.querySelectorAll('button')) { if (sys && b.dataset.id === sys.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
	places.classList.toggle('at', !!sys);
}
let enterCount = 0;
function enter(id, t = 0, keep = false) {
	const s = SCENES.find((x) => x.id === id) || SCENES[0];
	enterCount++;
	if (sys) leave({ fly: false });
	if (cur && cur.exit) cur.exit(ctx);
	if (ctx.root) ctx.root.dispose(false, true);
	W.scene.meshes.slice().forEach((m) => { if (!m.__keep) m.dispose(false, true); });
	ctx.root = new B.TransformNode(`scene:${s.id}`, W.scene);
	BF.v = BF.to = ctx.benchVis = 1;
	const touched = keep && cur === s && ctx.touched, selected = keep && cur === s ? ctx.selected : null;
	ctx.selected = selected; ctx.touched = touched; ctx.opened = t >= 4.5 || touched; ctx.keep = keep && cur === s;
	cur = s;
	document.querySelectorAll('#scenes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === s.id)));
	renderScene();
	buildBeats(s);
	lastBeat = -1;
	$('knobs').replaceChildren();
	knobSay(null);
	s.enter(ctx);
	s.knobs(ctx, $('knobs'));
	buildCams();
	TL.director = true;
	titleFrom(t);
	seek(t);
	markSelected();
	const u = new URL(location.href); u.searchParams.set('scene', s.id); u.searchParams.delete('t'); history.replaceState(null, '', u);
}

// ---------------------------------------------------------------- the loop
let last = performance.now();
W.scene.onBeforeRenderObservable.add(() => {
	const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
	if (TL.playing) {
		let t = TL.t + dt * TL.speed;
		const a = act();
		if (t >= a.dur) { if (TL.loop) t = 0; else { t = a.dur; setPlaying(false); } }
		TL.t = t;
		a.apply(TL.t, ctx);
		drawTime();
		if (a.live || sys) refresh();
	}
	// the director holds the camera, playing or not (the free room may be easing): unless a glide is on its way
	if (TL.director && !W.gliding()) { const p = directorPose(TL.t); if (p) W.setPose(p); }
	if (cur.frame) cur.frame(dt, ctx);
	if (sys && sys.frame) sys.frame(dt, ctx);
	benchStep(dt);
});
W.engine.runRenderLoop(() => W.scene.render());

// pointing and clicking: the scene says what is under the pointer
const tip = $('tip');
// what a pointer can touch: a piece with a meaning (metadata), pickable and shown; so a beacon dissolved near the lens,
// or the bench put away while a system is visited, never takes a tap meant for what is seen
const touchable = (m) => !!m.metadata && m.isPickable && m.isEnabled();
W.scene.onPointerObservable.add((pi) => {
	const P = B.PointerEventTypes;
	if (pi.type === P.POINTERMOVE) {
		const p = W.scene.pick(W.scene.pointerX, W.scene.pointerY, touchable);
		const mine = p && p.hit && sys && sysRoot && p.pickedMesh.isDescendantOf(sysRoot);
		const text = p && p.hit ? (mine ? (sys.hover ? sys.hover(p, ctx) : null) : cur.hover ? cur.hover(p, ctx) : null) : null;
		tip.hidden = !text;
		if (text) {
			tip.innerHTML = text;
			const x = W.scene.pointerX, y = W.scene.pointerY, wide = x > innerWidth - 330;
			tip.style.left = `${wide ? x - 330 : x}px`; tip.style.top = `${y}px`;
		}
		canvas.style.cursor = text ? 'pointer' : '';
	} else if (pi.type === P.POINTERTAP || pi.type === P.POINTERDOUBLETAP) {      // a quick second tap (on another unit) comes as a double tap
		const p = W.scene.pick(W.scene.pointerX, W.scene.pointerY, touchable);
		if (!p || !p.hit) return;
		const mine = sys && sysRoot && p.pickedMesh.isDescendantOf(sysRoot);
		if (mine && sys.tap) { ctx.touch(); sys.tap(p, ctx); refresh(); } else if (!mine && cur.tap) { ctx.touch(); cur.tap(p, ctx); refresh(); }
	}
});
canvas.addEventListener('pointerleave', () => { tip.hidden = true; });

addEventListener('resize', () => { W.engine.resize(); layoutStage(); });
document.addEventListener('fullscreenchange', () => setTimeout(() => { W.engine.resize(); layoutStage(); }, 60));
const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
$('full').addEventListener('click', full);
const flipTheme = () => {
	themeChoice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
	try { localStorage.setItem('styk-theme', themeChoice); } catch (_) {}
	setTheme(); W.readColours();
	const was = sys ? { s: sys, code: sysCode, t: TL.t, bt: benchT } : null;
	enter(cur.id, was ? was.bt : TL.t, true);
	if (was) spawn(was.s, was.code, { t: was.t, snap: true, keep: true });
};
$('theme').addEventListener('click', flipTheme);
mq.addEventListener('change', () => { if (!themeChoice) { setTheme(); W.readColours(); enter(cur.id, TL.t); } });
// keys: space plays and pauses, T the theme, F full screen, H every panel away and back
addEventListener('keydown', (e) => {
	if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input, textarea, select, .kn, #track')) return;
	if (e.key === 'Escape' && places.open) { places.open = false; return; }
	if (e.key === 'Escape' && sys) { leave(); return; }
	if (e.key === ' ') { e.preventDefault(); setPlaying(!TL.playing); }
	else if (e.key === 't' || e.key === 'T') flipTheme();
	else if (e.key === 'f' || e.key === 'F') full();
	else if (e.key === 'h' || e.key === 'H') {
		const any = Object.keys(panels).some((id) => id !== 'knobs' && isOpen(id));
		for (const id of Object.keys(panels)) if (id !== 'knobs') setPanel(id, !any && defaultOpen(id), true);
		saveUI(); layoutStage(); refresh();
	}
});

renderLibrary();
renderHistory();
layoutStage(true);
enter(Q.get('scene') || 'bench', +(Q.get('t') || 0));
W.snap();
if (Q.get('sys') && systemOf(Q.get('sys'))) { if (cur.id !== 'bench') enter('bench'); spawn(systemOf(Q.get('sys')), Q.get('sys'), { t: startOf(systemOf(Q.get('sys')), Q.get('sys')), snap: true, play: TL.playing }); }
// a block named in the address (?block=CODE): chosen as if from the library, its tool on the bench or its scene's
// (embedded in a page, the world goes on playing: a visitor arrives at it moving, not stopped at a pick)
else if (Q.get('block') && CAPS.find((c) => c.code === Q.get('block'))) { const on = TL.playing; choose(Q.get('block')); if (Q.get('embed')) TL.playing = on; }
setPlaying(TL.playing);

// ---------------------------------------------------------------- for the headless audit (tests/lab/lab.spec.mjs)
window.lab = {
	ready: true,
	// the blocks that are a tool on the bench (and not a place of their own)
	tools: () => [...RUN].filter((c) => !systemOf(c)),
	scenes: SCENES.map((s) => s.id),
	scene: () => cur.id,
	enter: (id) => enter(id),
	t: () => TL.t,
	playing: () => TL.playing,
	seek: (t) => { setPlaying(false); seek(t); },
	selected: () => ctx.selected,
	maths: () => { renderMaths(); return $('maths').textContent; },
	free: () => ({ ...W.goal }),
	camera: () => ({ radius: W.camera.radius, alpha: W.camera.alpha, director: TL.director }),
	probe: () => (act().probe ? act().probe(ctx) : null),
	system: () => (sys ? sys.id : null),
	back: () => leave(),
	beacon: (id) => (cur.beacon && cur.id === 'bench' ? bench.beaconOf(id) : null),
	choose: (code, o) => choose(code, o),
	screenOf(mesh, at) {
		const c = at || mesh.getBoundingInfo().boundingSphere.centerWorld;
		const v = B.Vector3.Project(c, B.Matrix.Identity(), W.scene.getTransformMatrix(), W.camera.viewport.toGlobal(W.engine.getRenderWidth(), W.engine.getRenderHeight()));
		const k = canvas.clientWidth / W.engine.getRenderWidth();
		return { x: v.x * k, y: v.y * k };
	},
};
