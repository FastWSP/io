/* styk.tv: the fastwsp test bench. The library (fastwsp/, the npm package @fastwsp/fastwsp) and Babylon.js are not
 * changed; this file is the site's own and only calls their public interfaces.
 *
 * First the self-check (checks.js). Then the play: a puzzle plants one fault (fastwsp.make.fault.plant) in a table's
 * reference network; the visitor sees what the network does, changes its weights with knobs (a slider, an exact field,
 * a unit's loudness and switch, the wiring's swaps) or types them in the library's own grammar, and asks the host
 * (fastwsp.host.task.score) for a verdict, five asks a puzzle. Every knob writes statements in that grammar and applies
 * them (fastwsp.ground.edit.apply); the edit box then holds the library's diff. Every decision drawn is the library's,
 * exact (fastwsp.ground.net.decide); the formula's sums are exact fractions (exact.js) and agree with it. Only the
 * brightness of the units, which shows how active each one is, is worked out in floating point, for the picture.
 *
 * The page runs sandboxed under /3d/ with no storage: a puzzle starts afresh on every visit. ?theme=dark|light picks
 * the theme; without it the page follows the system.
 */
import { runAll } from './checks.js';
import { Q, q, str, div, float, trace, argmax } from './exact.js';
import { unitFormula } from './math.js';
import { programs, highlight } from './code.js';
import { PUZZLES } from './puzzles.js';

const $ = (id) => document.getElementById(id);
const SEED = 20261204;
const B = window.BABYLON;

// ---------------------------------------------------------------- theme
// the address's ?theme=, else the visitor's stored choice (the lab's, and a site's switch), else the system's
const param = new URLSearchParams(location.search).get('theme');
const mq = matchMedia('(prefers-color-scheme: dark)');
const chosen = () => { if (param === 'dark' || param === 'light') return param; try { const s = localStorage.getItem('styk-theme'); return s === 'dark' || s === 'light' ? s : null; } catch (_) { return null; } };
const setTheme = () => { document.documentElement.dataset.theme = chosen() || (mq.matches ? 'dark' : 'light'); };
setTheme();
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function color3(name) {
	const v = css(name), m = /rgba?\(([^)]+)\)/.exec(v);
	if (m) { const [r, g, b, a = 1] = m[1].split(',').map(Number); const bg = B.Color3.FromHexString(css('--stage')); return new B.Color3(r / 255, g / 255, b / 255).scale(a).add(bg.scale(1 - a)); }
	return B.Color3.FromHexString(v);
}

// ---------------------------------------------------------------- the library
const status = $('status');
const t0 = performance.now();
let fw;
try { fw = await import("@fastwsp/fastwsp"); } catch (e) {
	status.textContent = `fastwsp did not load here (${e.name}: ${e.message}).`;
	throw e;
}
const loadMs = performance.now() - t0;
const { ground, make, host } = fw;

// ---------------------------------------------------------------- the registry: who each step rests on (tools/build_fastwsp.js --python)
let REG = null;
try { const r = await fetch(new URL('./registry.json', import.meta.url)); if (r.ok) REG = await r.json(); } catch (_) { /* the page works without it */ }
function caps(el, codes, lead) {
	el.replaceChildren();
	const found = REG ? codes.map((code) => REG.capabilities.find((x) => x.code === code)).filter(Boolean) : [];
	el.hidden = !found.length;
	if (!found.length) return;
	el.append(`${lead} `);
	for (const c of found) {
		const s = document.createElement('span'); s.className = 'cap';
		s.append(Object.assign(document.createElement('b'), { textContent: c.code }), ` ${c.name}`, c.credit ? `, after ${c.credit}` : '',
			` · ${c.band}, WSPDS ${c.cds} · notebook ${anchorText(c.anchor)}`);
		el.append(s);
	}
}
// the notebook's places: 11.3 is a section, P2 a problem, ext 15.1 an extension's section
const anchorText = (a) => a.split(', ').map((x) => x.replace(/^ext /, 'extension ').replace(/(^|\s)(\d[\d.]*)/, '$1§$2').replace(/(^|\s)P(\d)/, '$1problem P$2')).join(', ');
const cap1 = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------------------------------------------------------------- self-check
const rows = runAll(fw);
{
	const body = $('check-rows');
	let from = '';
	for (const r of rows) {
		if (r.from !== from) {
			from = r.from;
			const g = body.insertRow(); g.className = 'group';
			const th = document.createElement('th'); th.colSpan = 5; th.scope = 'colgroup';
			th.textContent = { 'the notebook': 'From the notebook (FASTWSP-NOTEBOOK.ipynb), in JavaScript', 'the README': 'From the README', 'the cards': 'From the explainer cards (drawn with fastwsp 0.0.48)' }[from] || from;
			g.appendChild(th);
		}
		const tr = body.insertRow(); tr.className = r.ok ? 'ok' : 'bad';
		const td = (text, cls) => { const c = tr.insertCell(); c.textContent = text; if (cls) c.className = cls; return c; };
		td(r.ok ? '✓ as expected' : '✗ differs', 'mark');
		const what = td(''); const b = document.createElement('b'); b.textContent = r.id; what.append(b, document.createElement('br'), r.claim);
		td(r.expected, 'v'); td(r.got, 'v got'); td(`${r.ms < 1 ? '<1' : Math.round(r.ms)} ms`, 't');
	}
}
const passed = rows.filter((r) => r.ok).length;
$('checks-sum').textContent = `${passed} of ${rows.length} checks as expected. Show them`;
if (passed < rows.length) $('checks-list').open = true;
status.innerHTML = '';
status.append('fastwsp ', Object.assign(document.createElement('b'), { textContent: fw.version }),
	` (WebAssembly, from this site) ready in ${Math.round(loadMs)} ms · `,
	Object.assign(document.createElement('b'), { textContent: `${passed} of ${rows.length}` }), ' checks as expected · Babylon.js ', B.Engine.Version);

// ---------------------------------------------------------------- the puzzles
const BUDGET = 5;
const NAMES = { D5: 'the truck (table D5)', D7: 'the paddle (table D7)' };

// ---------------------------------------------------------------- Babylon
const canvas = $('scene');
const engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, doNotHandleTouchAction: true }, true);
canvas.style.touchAction = 'pan-y';
const scene = new B.Scene(engine);
const camera = new B.ArcRotateCamera('cam', -Math.PI / 2, Math.PI / 2 - 0.1, 20, B.Vector3.Zero(), scene);
camera.fov = 0.6;
const light = new B.HemisphericLight('sky', new B.Vector3(0.2, 1, -0.8), scene);
light.intensity = 0.95;
let C = {};                                            // the theme's colours, read from the page
function readColours() {
	C = { stage: color3('--stage'), ink: color3('--ink'), mute: color3('--mute'), pos: color3('--pos'), neg: color3('--neg'), zero: color3('--zero'),
		focus: color3('--focus'), accent: color3('--accent'), cls: [color3('--c0'), color3('--c1'), color3('--c2')], rule: color3('--rule') };
	scene.clearColor = B.Color4.FromColor3(C.stage, 1);
	light.groundColor = C.stage.scale(0.5);
}
readColours();
const mats = new Map();
function mat(key, c3, alpha = 1) {
	let m = mats.get(key);
	if (!m || scene.materials.indexOf(m) < 0) { m = new B.StandardMaterial(key, scene); m.specularColor = B.Color3.Black(); mats.set(key, m); }
	m.diffuseColor = c3; m.emissiveColor = c3.scale(0.35); m.alpha = alpha;
	return m;
}
function label(text, size, c3, parent, pos, facing = false) {
	const h = 64, ctx0 = document.createElement('canvas').getContext('2d');
	ctx0.font = `600 ${h * 0.62}px system-ui, sans-serif`;
	const w = Math.ceil(ctx0.measureText(text).width) + 16;
	const tex = new B.DynamicTexture(`t:${text}`, { width: w, height: h }, scene, true);
	tex.hasAlpha = true;
	const ctx = tex.getContext();
	ctx.clearRect(0, 0, w, h);
	ctx.font = `600 ${h * 0.62}px system-ui, sans-serif`; ctx.fillStyle = c3.toHexString(); ctx.textBaseline = 'middle';
	ctx.fillText(text, 8, h / 2); tex.update();
	const plane = B.MeshBuilder.CreatePlane(`l:${text}`, { width: size * w / h, height: size }, scene);
	const m = new B.StandardMaterial(`lm:${text}`, scene);
	m.diffuseTexture = tex; m.emissiveColor = B.Color3.White(); m.disableLighting = true; m.useAlphaFromDiffuseTexture = true; m.backFaceCulling = false;
	plane.material = m; plane.isPickable = false; plane.parent = parent; plane.position = pos;
	if (facing) plane.billboardMode = B.Mesh.BILLBOARDMODE_ALL;
	return plane;
}

// ---------------------------------------------------------------- state
const S = { puzzle: null, table: null, faulty: null, current: null, task: null, budget: BUDGET, changed: new Set(), probe: null, decisions: null,
	sel: { li: 1, j: 0 }, focus: null, gain: {}, off: {}, lang: null };
let worldRoot = null, netRoot = null, cubeMesh = null, spin = null;
const game = { running: true, k: 0, row: 10, ball: 0, paddle: 4, from: 4, caught: 0, played: 0, acc: 0, move: -1, seed: null };
const TICK = 0.3;                                       // seconds a row
const num = (t) => { const [a, b] = String(t).split('/'); return Number(a) / (b ? Number(b) : 1); };
const addrOf = (line) => (/^\s*(L\d+\.[Wb]\[[^\]]*\])/.exec(line) || [])[1];
const norm = (a) => a.replace(/\s+/g, '');

// ---------------------------------------------------------------- the network, drawn
function activations(net, x) {
	let a = x.map(Number);
	const out = [a];
	for (const [W, b, act] of net.layers()) {
		a = W.map((row, r) => { const z = row.reduce((s, w, c) => s + num(w) * a[c], num(b[r])); return act === 'relu' ? Math.max(0, z) : z; });
		out.push(a);
	}
	return out;
}
let nodePos = [], units = [], ring = null, selRing = null;
function drawNetwork(origin) {
	if (netRoot) netRoot.dispose(false, true);
	netRoot = new B.TransformNode('net', scene); netRoot.position = origin;
	const net = S.current, widths = net.widths.map(Number), layers = net.layers(), names = net.names;
	const gapX = 2.0, gapY = 1.0, H = (Math.max(...widths) - 1) * gapY;
	nodePos = widths.map((n) => {
		const step = n > 1 && H / ((n - 1) * gapY) > 1.6 ? gapY * 1.3 : gapY;
		return Array.from({ length: n }, (_, j) => new B.Vector3(0, H / 2 - (j - (n - 1) / 2) * step, 0));
	}).map((col, li) => col.map((p) => p.add(new B.Vector3(li * gapX, 0, 0))));
	// weights: colour by sign, thickness by size, amber where your edit changed them
	layers.forEach(([W], li) => W.forEach((row, r) => row.forEach((w, c) => {
		const v = num(w), addr = `${names[li]}.W[${r}, ${c}]`, path = [nodePos[li][c], nodePos[li + 1][r]];
		const radius = v === 0 ? 0.012 : Math.min(0.11, 0.022 + 0.03 * Math.log2(1 + Math.abs(v)));
		const focused = S.focus && norm(S.focus) === norm(addr);
		const tube = B.MeshBuilder.CreateTube(`w:${addr}`, { path, radius: focused ? Math.max(radius, 0.05) : radius, tessellation: 8, cap: B.Mesh.CAP_ALL }, scene);
		tube.material = focused ? mat('focus', C.accent) : S.changed.has(norm(addr)) ? mat('chg', C.focus) : v === 0 ? mat('zero', C.zero, 0.7) : mat(v > 0 ? 'pos' : 'neg', v > 0 ? C.pos : C.neg);
		tube.parent = netRoot; tube.isPickable = false;
		// a wider, unseen tube catches the pointer, so a thin or zero weight can be clicked too
		const hit = B.MeshBuilder.CreateTube(`h:${addr}`, { path, radius: 0.13, tessellation: 6 }, scene);
		hit.parent = netRoot; hit.isVisible = false;
		hit.metadata = { addr, value: w, path, unit: [li + 1, r], what: `from ${li === 0 ? S.table.features[c] : `${names[li - 1]} unit ${c}`} to ${li === layers.length - 1 ? `the output ${S.table.classes[r]}` : `${names[li]} unit ${r}`}` };
	})));
	// units; a unit's bias is clicked on the unit
	const L = widths.length - 1;
	units = widths.map((n, li) => nodePos[li].map((p, j) => {
		const s = B.MeshBuilder.CreateSphere(`n:${li}:${j}`, { diameter: li === 0 || li === L ? 0.42 : 0.34, segments: 16 }, scene);
		s.parent = netRoot; s.position = p;
		const m = new B.StandardMaterial(`nm:${li}:${j}`, scene); m.specularColor = B.Color3.Black(); s.material = m;
		if (li > 0) s.metadata = { addr: `${names[li - 1]}.b[${j}]`, value: layers[li - 1][1][j], unit: [li, j], what: `the bias of ${li === L ? `the output ${S.table.classes[j]}` : `${names[li - 1]} unit ${j}`}` };
		return { mesh: s, m, base: li === L ? C.cls[j] || C.ink : C.ink };
	}));
	ring = B.MeshBuilder.CreateTorus('ring', { diameter: 0.7, thickness: 0.05, tessellation: 32 }, scene);
	ring.parent = netRoot; ring.rotation.x = Math.PI / 2; ring.material = mat('ring', C.accent); ring.isPickable = false;
	selRing = B.MeshBuilder.CreateTorus('selected', { diameter: 0.62, thickness: 0.035, tessellation: 32 }, scene);
	selRing.parent = netRoot; selRing.rotation.x = Math.PI / 2; selRing.material = mat('selected', C.focus); selRing.isPickable = false;
	S.table.features.forEach((f, j) => { const l = label(f, 0.36, C.ink, netRoot, nodePos[0][j].add(new B.Vector3(-0.35, 0, 0))); l.position.x -= l.getBoundingInfo().boundingBox.extendSize.x; });
	S.table.classes.forEach((c, j) => { const l = label(c, 0.36, C.ink, netRoot, nodePos[L][j].add(new B.Vector3(0.5, 0, 0))); l.position.x += l.getBoundingInfo().boundingBox.extendSize.x; });
	names.forEach((n, li) => label(n, 0.3, C.mute, netRoot, new B.Vector3((li + 0.5) * gapX, H + 0.75, 0)));
	updateActivations();
}
// brightness is how active a unit is at the situation shown (worked out here in floating point, for the picture only);
// the ring is on the output the library decides, exactly
function updateActivations() {
	if (!units.length) return;
	const probe = S.probe || S.table.points[0][0];
	const acts = activations(S.current, probe.map(num));
	units.forEach((col, li) => {
		const top = Math.max(1e-9, ...acts[li].map(Math.abs));
		col.forEach((u, j) => {
			const level = Math.abs(acts[li][j]) / top;
			u.m.diffuseColor = B.Color3.Lerp(C.stage, u.base, 0.3 + 0.7 * level);
			u.m.emissiveColor = u.base.scale(0.1 + 0.6 * level);
		});
	});
	const L = units.length - 1;
	ring.position = nodePos[L][ground.net.decide(S.current, probe)].clone();
	selRing.position = nodePos[S.sel.li][S.sel.j].clone();
}

// ---------------------------------------------------------------- the truck: 512 situations as a cube
const CELL = 0.5;
function decideAll(net) { return S.table.points.map(([x]) => ground.net.decide(net, x)); }
function drawCube(origin) {
	worldRoot = new B.TransformNode('world', scene); worldRoot.position = origin; worldRoot.rotation.x = 0.42;
	spin = new B.TransformNode('spin', scene); spin.parent = worldRoot; spin.rotation.y = 0.6;
	const box = B.MeshBuilder.CreateBox('situation', { size: CELL * 0.48 }, scene);
	box.parent = spin; box.material = mat('cube', B.Color3.White()); box.material.emissiveColor = new B.Color3(0.25, 0.25, 0.25);
	const m = new Float32Array(512 * 16);
	S.table.points.forEach(([x], i) => {
		const [f, l, d] = x.map(Number);
		B.Matrix.Translation((f - 3.5) * CELL, (l - 3.5) * CELL, (d - 3.5) * CELL).copyToArray(m, i * 16);
	});
	box.thinInstanceSetBuffer('matrix', m, 16, true);
	box.thinInstanceEnablePicking = true;
	box.metadata = { cube: true };
	cubeMesh = box;
	colourCube();
	const e = 4.3 * CELL;
	const [fx, ly, dz] = S.table.features;            // the table's own names: fuel along x, load up, dist in depth
	label(`${fx} →`, 0.34, C.ink, spin, new B.Vector3(0, -e, -e), true);
	label(`${ly} ↑`, 0.34, C.ink, spin, new B.Vector3(-e, 0, -e), true);
	label(`${dz} →`, 0.34, C.ink, spin, new B.Vector3(-e, -e, 0), true);
	return { w: 8 * CELL * 1.5, h: 8 * CELL * 1.5 };
}
function colourCube() {
	const c = new Float32Array(512 * 4);
	S.decisions.forEach((k, i) => { const col = C.cls[k]; c.set([col.r, col.g, col.b, 1], i * 4); });
	cubeMesh.thinInstanceSetBuffer('color', c, 4, true);
}

// ---------------------------------------------------------------- the paddle: ten columns, a falling ball
const COL = 0.6, ROW = 0.52;
let ballMesh = null, paddleMesh = null;
function drawCourt(origin) {
	worldRoot = new B.TransformNode('world', scene); worldRoot.position = origin;
	for (let c = 0; c < 10; c++) {
		const lane = B.MeshBuilder.CreatePlane(`lane:${c}`, { width: COL * 0.92, height: ROW * 10.6 }, scene);
		lane.parent = worldRoot; lane.position = new B.Vector3((c - 4.5) * COL, ROW * 5.1, 0.3); lane.material = mat(c % 2 ? 'laneA' : 'laneB', C.ink, c % 2 ? 0.1 : 0.05); lane.isPickable = false;
		label(String(c), 0.26, C.mute, worldRoot, new B.Vector3((c - 4.5) * COL, -0.55, 0));
	}
	ballMesh = B.MeshBuilder.CreateSphere('ball', { diameter: 0.38, segments: 20 }, scene);
	ballMesh.parent = worldRoot; ballMesh.material = mat('ball', C.focus); ballMesh.isPickable = false;
	paddleMesh = B.MeshBuilder.CreateBox('paddle', { width: COL * 0.9, height: 0.16, depth: 0.3 }, scene);
	paddleMesh.parent = worldRoot; paddleMesh.material = mat('paddle', C.accent); paddleMesh.isPickable = false;
	return { w: 10 * COL, h: ROW * 11 + 1 };
}
function restartGame() {
	if (game.seed) game.seed.free();
	Object.assign(game, { k: 0, row: 10, paddle: 4, from: 4, caught: 0, played: 0, acc: 0, move: -1, seed: new ground.seed.Seed(SEED) });
	game.ball = Number(game.seed.draw('play.ball', 0) % 10n);
	S.probe = [game.ball, game.paddle];
	hud();
}
function tick() {
	const x = [game.ball, game.paddle];
	const d = ground.net.decide(S.current, x);
	game.move = d; game.from = game.paddle;
	if (d === 1) game.paddle = Math.max(0, game.paddle - 1);
	if (d === 2) game.paddle = Math.min(9, game.paddle + 1);
	game.row -= 1;
	if (game.row === 0) {
		game.played += 1; if (game.paddle === game.ball) game.caught += 1;
		game.k += 1; game.row = 10; game.ball = Number(game.seed.draw('play.ball', game.k) % 10n);
	}
	S.probe = [game.ball, game.paddle];
	game.acc = 0;
	refreshProbe();
	hud();
}

// ---------------------------------------------------------------- layout: the world on the left, the network on the right (stacked on a tall screen)
function layout() {
	engine.resize();
	scene.meshes.slice().forEach((m) => m.dispose(false, true));
	scene.transformNodes.slice().forEach((t) => t.dispose());
	mats.clear(); worldRoot = netRoot = cubeMesh = ballMesh = paddleMesh = ring = selRing = spin = null; units = [];
	const tall = canvas.clientHeight > canvas.clientWidth * 0.9;
	const isGame = S.puzzle.table === 'D7';
	const net = S.current, widths = net.widths.map(Number);
	const netW = (widths.length - 1) * 2.0, netH = (Math.max(...widths) - 1) * 1.0;
	const worldW = isGame ? 10 * COL : 8 * CELL * 1.6, worldH = isGame ? ROW * 11 + 1 : 8 * CELL * 1.6;
	let wo, no, W, H;
	if (!tall) {
		const gap = 2.4;
		W = worldW + gap + netW + 2.6; H = Math.max(worldH, netH + 2.2);
		wo = new B.Vector3(-W / 2 + 1.0 + worldW / 2, isGame ? -worldH / 2 + 0.6 : 0, 0);
		no = new B.Vector3(-W / 2 + 1.0 + worldW + gap, -netH / 2, 0);
	} else {
		// on a tall screen the counts sit over the top of the picture: the network starts below them
		W = Math.max(worldW, netW + 3.2); H = worldH + netH + 5.2;
		no = new B.Vector3(-netW / 2, H / 2 - 3.0 - netH, 0);
		wo = new B.Vector3(0, isGame ? -H / 2 + 0.6 : -H / 2 + worldH / 2 + 0.3, 0);
	}
	if (isGame) drawCourt(wo); else drawCube(wo);
	drawNetwork(no);
	S.netOrigin = no;
	const aspect = engine.getAspectRatio(camera), t = Math.tan(camera.fov / 2);
	camera.target = B.Vector3.Zero();
	camera.radius = Math.max(H / 2 / t, W / 2 / (t * aspect)) * 1.04;
	camera.alpha = -Math.PI / 2; camera.beta = Math.PI / 2 - (isGame ? 0.06 : 0.1);
	if (isGame) placeGame(0);
}
function refreshNetwork() { updateActivations(); }
function rebuildNetwork() { if (S.netOrigin) drawNetwork(S.netOrigin); }
function placeGame(f) {
	if (!ballMesh) return;
	const e = f * f * (3 - 2 * f);
	ballMesh.position.set((game.ball - 4.5) * COL, ROW * (game.row - f) + 0.2, 0);
	paddleMesh.position.set((game.from + (game.paddle - game.from) * e - 4.5) * COL, -0.05, 0);
}

// ---------------------------------------------------------------- the HUD, the legend
function hud() {
	const el = $('hud');
	const cls = S.table.classes;
	const b = (t) => Object.assign(document.createElement('b'), { textContent: t });
	const span = (...k) => { const s = document.createElement('span'); s.append(...k); return s; };
	el.replaceChildren();
	if (S.puzzle.table === 'D7') {
		el.append(span('Ball ', b(String(game.ball))), span('Paddle ', b(String(game.paddle))),
			span('The network says ', b(game.move < 0 ? '–' : cls[game.move])), span('Caught ', b(`${game.caught} of ${game.played}`)));
	} else {
		const n = [0, 0, 0]; S.decisions.forEach((k) => n[k]++);
		el.append(...cls.map((c, i) => span(`${c} `, b(String(n[i])))), span('in ', b('512'), ' situations'));
	}
}
function legend() {
	const el = $('legend');
	const item = (cls, text) => { const s = document.createElement('span'); const i = document.createElement('i'); i.className = `sw ${cls}`; s.append(i, text); return s; };
	el.replaceChildren(...S.table.classes.map((c, i) => item(`c${i}`, c)), item('pos', 'positive weight'), item('neg', 'negative weight'), item('zero', 'zero'), item('chg', 'changed by your edit'),
		Object.assign(document.createElement('span'), { textContent: S.puzzle.table === 'D7'
			? 'Thicker is larger. A brighter unit is more active at this move; the ring marks the network\'s choice.'
			: 'Each small cube is one situation, in the colour of the truck\'s decision. Point at one to see the network at that situation. Thicker is larger.' }));
}

// ---------------------------------------------------------------- picking: a weight goes into the edit
const pickEl = $('pick');
function pickAt(x, y) {
	const p = scene.pick(x, y, (m) => !!m.metadata);
	return p && p.hit ? p : null;
}
function describe(p) {
	if (!p) return '';
	if (p.pickedMesh.metadata.cube) {
		const [x] = S.table.points[p.thinInstanceIndex];
		return `${S.table.features.map((f, i) => `${f} ${x[i]}`).join(' · ')}: the network says ${S.table.classes[S.decisions[p.thinInstanceIndex]]}`;
	}
	const md = p.pickedMesh.metadata;
	return `${md.addr} = ${md.value} · ${md.what}`;
}
let overCanvas = false, lastProbe = -1;
scene.onPointerObservable.add((pi) => {
	if (pi.type === B.PointerEventTypes.POINTERMOVE) {
		const p = pickAt(scene.pointerX, scene.pointerY);
		pickEl.textContent = describe(p);
		canvas.style.cursor = p && !p.pickedMesh.metadata.cube ? 'pointer' : 'default';
		if (p && p.pickedMesh.metadata.cube && p.thinInstanceIndex !== lastProbe) {
			lastProbe = p.thinInstanceIndex; S.probe = S.table.points[lastProbe][0]; refreshProbe();
		}
	} else if (pi.type === B.PointerEventTypes.POINTERTAP || pi.type === B.PointerEventTypes.POINTERDOUBLETAP) {
		// Babylon names a second click within 300 ms a double tap, even on another weight: both count as a click here
		const p = pickAt(scene.pointerX, scene.pointerY);
		if (p && !p.pickedMesh.metadata.cube) {
			const md = p.pickedMesh.metadata;
			select(md.unit[0], md.unit[1], md.addr);
			pickEl.textContent = `${cap1(unitName(md.unit[0], md.unit[1]))} selected: its knobs are under the picture`;
		}
	}
});
canvas.addEventListener('pointerenter', () => { overCanvas = true; });
canvas.addEventListener('pointerleave', () => { overCanvas = false; pickEl.textContent = ''; });
// ---------------------------------------------------------------- the edit, the host
const msg = $('msg');
function say(text, kind = '') { msg.textContent = text; msg.className = `msg ${kind}`; }
function applyEdit() {
	const text = $('edit').value;
	let next;
	try { next = text.trim() ? ground.edit.apply(S.faulty, text) : S.faulty; } catch (e) {
		say(e.name === 'GrammarError' && e.errors ? `Not applied: ${e.errors.map(([n, r]) => `line ${n}: ${r}`).join('; ')}. One unreadable line stops the whole edit.` : `Not applied: ${e.name}: ${e.message}`, 'bad');
		return false;
	}
	S.current = next; S.gain = {}; S.off = {};
	const moved = afterChange(false);
	buildInspector();
	if (S.puzzle.table === 'D7') { restartGame(); say(`Applied: ${S.changed.size} weight${S.changed.size === 1 ? '' : 's'} differ from the puzzle's network. The run starts again from the first ball, so runs compare like for like.`, 'ok'); } else {
		say(`Applied: ${S.changed.size} weight${S.changed.size === 1 ? '' : 's'} differ from the puzzle's network; ${moved} of 512 situations are decided differently than before.`, 'ok');
	}
	return true;
}

// ---------------------------------------------------------------- every change, from a knob or typed, ends here
let rebuildQueued = false;
function scheduleRebuild() {
	if (rebuildQueued) return;
	rebuildQueued = true;
	requestAnimationFrame(() => { rebuildQueued = false; rebuildNetwork(); if (cubeMesh) colourCube(); });
}
function afterChange(fromKnobs) {
	const before = S.decisions;
	const d = String(ground.edit.diff(S.faulty, S.current));
	S.changed = new Set(d.split('\n').map(addrOf).filter(Boolean).map(norm));
	S.decisions = decideAll(S.current);
	if (fromKnobs) $('edit').value = d ? `${d}\n` : '';
	scheduleRebuild();
	syncInspector(); syncSituation(); renderFormula(); renderCode(); hud();
	return S.decisions.filter((k, i) => k !== before[i]).length;
}
// statements in the library's grammar, applied to the network as it is now
function change(statements, focus) {
	try { S.current = ground.edit.apply(S.current, statements); } catch (e) { say(`Not applied: ${e.name}: ${e.message}`, 'bad'); return false; }
	if (focus !== undefined) S.focus = focus;
	const moved = afterChange(true);
	if (S.puzzle.table === 'D5') say(`${S.changed.size} weight${S.changed.size === 1 ? '' : 's'} now differ from the puzzle's network; that change moved ${moved} of 512 decisions.`);
	return true;
}

// ---------------------------------------------------------------- the knobs: one unit at a time
const FACTORS = ['1/20', '1/10', '1/5', '1/4', '1/2', '1', '2', '4', '5', '10', '20'];
const UNITY = FACTORS.indexOf('1');
const lastLayer = () => S.current.widths.length - 1;
const unitName = (li, j) => (li === lastLayer() ? `the output ${S.table.classes[j]}` : `${S.current.names[li - 1]} unit ${j}`);
const inName = (li, c) => (li === 1 ? S.table.features[c] : `${S.current.names[li - 2]} unit ${c}`);
const ukey = (li, j) => `${li}:${j}`;
function valueAt(net, addr) {
	const m = /^(L\d+)\.(W|b)\[(\d+)(?:,\s*(\d+))?\]$/.exec(addr);
	const [W, b] = net.layers()[net.names.indexOf(m[1])];
	return m[2] === 'W' ? W[+m[3]][+m[4]] : b[+m[3]];
}
function select(li, j, focus = null) {
	S.sel = { li, j }; S.focus = focus;
	buildInspector(); renderFormula(); scheduleRebuild();
}
function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props || {}); e.append(...kids); return e; }
function buildInspector() {
	const box = $('inspector'); box.replaceChildren();
	const { li, j } = S.sel, nm = S.current.names[li - 1];
	$('sel-what').textContent = `· ${unitName(li, j)}`;
	const pick = el('div', { className: 'unitpick' });
	const chooser = el('select', { id: 'unit' }); chooser.setAttribute('aria-label', 'The unit to tweak');
	S.current.widths.map(Number).forEach((n, k) => { if (k) for (let r = 0; r < n; r++) chooser.add(new Option(cap1(unitName(k, r)), `${k}:${r}`, false, k === li && r === j)); });
	chooser.addEventListener('change', () => { const [a, b] = chooser.value.split(':').map(Number); select(a, b); });
	const sw = el('button', { type: 'button', id: 'unit-on', className: 'switch' }, el('i'), el('span'));
	sw.setAttribute('role', 'switch');
	sw.addEventListener('click', () => toggleUnit(li, j));
	pick.append(chooser, sw);
	const grid = el('div', { className: 'knobs', id: 'knobs' });
	const gain = el('input', { type: 'range', id: 'gain', min: 0, max: FACTORS.length - 1, step: 1, value: S.gain[ukey(li, j)] ?? UNITY });
	gain.setAttribute('aria-label', `Loudness of ${unitName(li, j)}: its weights and its bias together`);
	gain.addEventListener('input', () => setGain(li, j, +gain.value));
	grid.append(el('div', { className: 'gain' }, el('span', { className: 'who' }, el('b', { textContent: 'Loudness' }), ' (all its weights and its bias, together)'), gain, el('output', { id: 'gain-out' })));
	const [W] = S.current.layers()[li - 1];
	const rows = [...W[j].map((_, c) => ({ addr: `${nm}.W[${j}, ${c}]`, who: `from ${inName(li, c)}` })), { addr: `${nm}.b[${j}]`, who: 'its bias' }];
	rows.forEach((r, i) => {
		const base = q(valueAt(S.faulty, r.addr));
		const R = Math.max(10, Math.ceil(Math.abs(float(base)) * 1.25));
		const id = `k${i}`;
		const range = el('input', { type: 'range', id, min: -2 * R, max: 2 * R, step: 1 });
		const text = el('input', { type: 'text', inputMode: 'text', spellcheck: false });
		text.setAttribute('aria-label', `${r.who}: exact value`);
		const reset = el('button', { type: 'button', className: 'reset', textContent: '↺', title: 'Back to the puzzle\'s value' });
		reset.setAttribute('aria-label', `${r.who}: back to the puzzle's value`);
		range.addEventListener('input', () => change(`${r.addr} = ${str(Q(+range.value, 2))}`, r.addr));
		text.addEventListener('change', () => {
			let v; try { v = q(text.value); } catch (_) { text.setAttribute('aria-invalid', 'true'); say(`"${text.value}" is not an exact number: write 3, -1/2 or 0.25.`, 'bad'); return; }
			text.removeAttribute('aria-invalid'); change(`${r.addr} = ${str(v)}`, r.addr);
		});
		reset.addEventListener('click', () => change(`${r.addr} = ${str(base)}`, r.addr));
		const row = el('div', { className: 'k' }, el('label', { className: 'who', htmlFor: id }, el('b', { textContent: r.addr }), ` ${r.who}`), range, text, reset);
		row.dataset.addr = r.addr; row.style.display = 'contents';
		grid.append(row);
	});
	box.append(pick, grid);
	syncInspector();
}
function syncInspector() {
	const { li, j } = S.sel, off = !!S.off[ukey(li, j)];
	const sw = $('unit-on');
	if (!sw) return;
	sw.setAttribute('aria-checked', String(!off)); sw.querySelector('span').textContent = off ? 'Off' : 'On';
	sw.setAttribute('aria-label', `${cap1(unitName(li, j))}: ${off ? 'off' : 'on'}`);
	const g = S.gain[ukey(li, j)] ?? UNITY;
	$('gain').value = g; $('gain').disabled = off; $('gain-out').textContent = `×${FACTORS[g]}`;
	for (const row of document.querySelectorAll('#knobs .k')) {
		const v = q(valueAt(S.current, row.dataset.addr));
		const [range, text] = row.querySelectorAll('input');
		range.value = String(Math.round(float(v) * 2)); range.disabled = off;
		if (document.activeElement !== text) text.value = str(v);
		text.disabled = off; row.querySelector('button').disabled = off;
		row.classList.toggle('changed', S.changed.has(norm(row.dataset.addr)));
		row.classList.toggle('focus', !!S.focus && norm(S.focus) === norm(row.dataset.addr));
	}
}
function setGain(li, j, idx) {
	const k = ukey(li, j), was = S.gain[k] ?? UNITY;
	if (idx === was) return;
	const f = str(div(q(FACTORS[idx]), q(FACTORS[was])));
	S.gain[k] = idx;
	const nm = S.current.names[li - 1];
	change(`${nm}.W[${j}, :] *= ${f}\n${nm}.b[${j}] *= ${f}`, null);
}
function toggleUnit(li, j) {
	const k = ukey(li, j), nm = S.current.names[li - 1];
	if (S.off[k]) {
		const { w, b } = S.off[k]; delete S.off[k];
		change([...w.map((v, c) => `${nm}.W[${j}, ${c}] = ${v}`), `${nm}.b[${j}] = ${b}`].join('\n'), null);
	} else {
		const [W, B_] = S.current.layers()[li - 1];
		S.off[k] = { w: W[j].slice(), b: B_[j] };
		change(`${nm}.W[${j}, :] *= 0\n${nm}.b[${j}] *= 0`, null);
	}
}
// wiring: exchange two outputs (two rows of the last layer) or two inputs (two columns of the first)
function buildWiring() {
	const box = $('wiring'); box.replaceChildren();
	const pairs = (n) => { const out = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) out.push([a, b]); return out; };
	box.append(el('span', { textContent: 'Outputs' }));
	for (const [a, b] of pairs(S.table.classes.length)) box.append(el('button', { type: 'button', textContent: `Swap ${S.table.classes[a]} ⇄ ${S.table.classes[b]}`, onclick: () => swap('out', a, b) }));
	box.append(el('span', { textContent: 'Inputs' }));
	for (const [a, b] of pairs(S.table.features.length)) box.append(el('button', { type: 'button', textContent: `Swap ${S.table.features[a]} ⇄ ${S.table.features[b]}`, onclick: () => swap('in', a, b) }));
}
function swap(side, a, b) {
	const layers = S.current.layers(), names = S.current.names, st = [];
	if (side === 'out') {
		const li = layers.length - 1, [W, B_] = layers[li], nm = names[li];
		W[a].forEach((_, c) => st.push(`${nm}.W[${a}, ${c}] = ${W[b][c]}`, `${nm}.W[${b}, ${c}] = ${W[a][c]}`));
		st.push(`${nm}.b[${a}] = ${B_[b]}`, `${nm}.b[${b}] = ${B_[a]}`);
	} else {
		const [W] = layers[0], nm = names[0];
		W.forEach((row, r) => st.push(`${nm}.W[${r}, ${a}] = ${row[b]}`, `${nm}.W[${r}, ${b}] = ${row[a]}`));
	}
	S.gain = {}; S.off = {};
	change(st.join('\n'), null);
	const what = side === 'out' ? `${S.table.classes[a]} and ${S.table.classes[b]}` : `${S.table.features[a]} and ${S.table.features[b]}`;
	if (S.puzzle.table !== 'D5') say(`Swapped ${what}.`);
	buildInspector();
}

// ---------------------------------------------------------------- the situation: the inputs the network is shown at
const probeNow = () => (S.probe || S.table.points[0][0]).map(String);
function buildSituation() {
	const box = $('situation'); box.replaceChildren();
	S.table.features.forEach((f, i) => {
		const dom = S.table.domain[i];
		const r = el('input', { type: 'range', id: `in${i}`, min: 0, max: dom.length - 1, step: 1 });
		r.addEventListener('input', () => {
			const x = probeNow(); x[i] = String(dom[+r.value]);
			if (S.puzzle.table === 'D7') {
				game.running = false; $('run').textContent = 'Play';
				game.ball = +x[0]; game.paddle = +x[1]; game.from = game.paddle; game.acc = 0; placeGame(0);
			}
			S.probe = x; refreshProbe(); hud();
		});
		box.append(el('label', { htmlFor: `in${i}` }, f, r, el('output', { id: `in${i}-out` })));
	});
	box.append(el('span', { className: 'says', id: 'says' }));
	syncSituation();
}
function syncSituation() {
	const x = probeNow();
	S.table.features.forEach((_, i) => {
		const r = $(`in${i}`); if (!r) return;
		r.value = String(S.table.domain[i].map(String).indexOf(x[i])); $(`in${i}-out`).textContent = x[i];
	});
	const d = ground.net.decide(S.current, x), says = $('says');
	if (says) says.replaceChildren('The network says ', el('b', { className: `k${d}`, textContent: S.table.classes[d] }));
}
function refreshProbe() { refreshNetwork(); syncSituation(); renderFormula(); renderCode(); }

// ---------------------------------------------------------------- the maths, and the same in code
function renderFormula() {
	const { li, j } = S.sel, x = probeNow(), layers = S.current.layers();
	const t = trace(layers, x);
	const decision = ground.net.decide(S.current, x);
	S.agree = argmax(t[t.length - 1].a) === decision;
	$('formula').replaceChildren(...unitFormula({ layers, t, li, j, focus: S.focus, decision,
		names: { inputs: S.table.features, outputs: S.table.classes, layers: S.current.names } }));
	const at = S.table.features.map((f, i) => `${f} ${x[i]}`).join(', ');
	$('formula-what').textContent = `${cap1(unitName(li, j))}, at ${at}. ` + (li === lastLayer()
		? 'An output adds up what the layer before it says, each part times its weight, and adds its bias. The largest output is the decision.'
		: 'A unit adds up its inputs, each times its weight, adds its bias, and passes the sum on only if it is above zero.')
		+ (S.agree ? '' : ' (The exact sum here and the library disagree: please report this.)');
	caps($('formula-caps'), ['NET-FORWARD', 'NUM-RATIONAL'], 'Worked out exactly, as in the library:');
}
function renderCode() {
	if (!S.lang) return;
	const x = probeNow(), d = ground.net.decide(S.current, x);
	const all = programs({ table: S.puzzle.table, kind: S.puzzle.kind, place: S.puzzle.place, edit: String(ground.edit.diff(S.faulty, S.current)), x, decision: d, label: S.table.classes[d] });
	$('code').replaceChildren(highlight(all[S.lang], S.lang));
	$('code-what').textContent = { python: 'The same, in Python: pip install fastwsp', javascript: 'The same, in JavaScript: npm install @fastwsp/fastwsp (this page runs exactly this)', rust: 'The same, in Rust: cargo add fastwsp' }[S.lang]
		+ `. It prints the decision at ${S.table.features.map((f, i) => `${f} ${x[i]}`).join(', ')}.`;
}
function showTab(btn) {
	document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
	S.lang = btn.dataset.lang || null;
	$('panel-edit').hidden = !!S.lang; $('panel-code').hidden = !S.lang;
	if (S.lang) $('panel-code').setAttribute('aria-labelledby', btn.id);
	renderCode();
}

function ask() {
	if (S.budget <= 0) return;
	const text = $('edit').value;
	const v = host.task.score(S.task, text);
	S.budget -= 1;
	const li = document.createElement('li');
	if (v[0] === 'refused') li.textContent = `Refused: ${v[1].join(', ')}.`;
	else {
		const [recovery, share, full] = v;
		li.textContent = `Recovery ${recovery ?? '–'}, changing ${share} of the weights: ${full ? 'a full repair.' : 'not a full repair yet.'}`;
		if (full) li.className = 'full';
	}
	$('verdicts').append(li); $('verdicts-none').hidden = true;
	askLabel();
}
function askLabel() {
	const b = $('ask');
	b.disabled = S.budget <= 0;
	b.textContent = S.budget > 0 ? `Ask the host (${S.budget} left)` : 'No asks left';
}

// ---------------------------------------------------------------- choosing a puzzle
function choose(id) {
	const p = PUZZLES.find((x) => x.id === id) || PUZZLES[0];
	S.puzzle = p;
	S.table = make.data.fromRule(p.table, SEED);
	S.faulty = make.fault.plant(S.table.reference, p.kind, p.place);
	S.current = S.faulty; S.changed = new Set(); S.budget = BUDGET; S.probe = null; lastProbe = -1;
	S.gain = {}; S.off = {}; S.focus = null;
	S.sel = p.start ? { li: p.start[0], j: p.start[1] } : { li: 1, j: 0 };
	S.task = host.task.Task.repair(S.table, S.faulty, BUDGET, make.data.split(S.table, SEED, 16));
	S.decisions = decideAll(S.faulty);
	document.querySelectorAll('#puzzles button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === p.id)));
	const n = PUZZLES.indexOf(p) + 1;
	$('p-eyebrow').textContent = `Puzzle ${n} of ${PUZZLES.length} · ${NAMES[p.table]}`;
	$('p-title').textContent = p.title; $('p-brief').textContent = p.brief;
	const img = $('card'), fig = $('card-fig');
	if (p.card) { img.src = p.card; img.alt = p.alt; fig.hidden = false; $('intro').classList.remove('nocard'); } else { fig.hidden = true; $('intro').classList.add('nocard'); }
	$('game-controls').hidden = p.table !== 'D7';
	canvas.setAttribute('role', 'img');
	canvas.setAttribute('aria-label', p.table === 'D7'
		? 'On the left, a ball falls on ten columns and the network moves a paddle under it. On the right, the network: its inputs ball and paddle, two hidden layers and its outputs stay, left and right, every weight drawn as a line.'
		: 'On the left, a cube of 512 small cubes, one for each situation of fuel, load and distance, each in the colour of what the network decides. On the right, the network: its inputs fuel, load and distance, two hidden layers and its outputs wait, refuel and deliver, every weight drawn as a line.');
	$('edit').value = ''; $('verdicts').replaceChildren(); $('verdicts-none').hidden = false; say('');
	askLabel();
	// what the host gives the programmer (NB §5): never the rule, the test points, nor the fault's kind or place
	const view = $('view'); view.replaceChildren();
	for (const [k, v] of host.task.view(S.task)) {
		const dt = document.createElement('dt'); dt.textContent = k;
		const dd = document.createElement('dd');
		if (k === 'network') { const pre = document.createElement('pre'); pre.textContent = v; dd.append(pre); } else dd.textContent = v;
		view.append(dt, dd);
	}
	const right = S.table.points.filter(([x, y]) => ground.net.decide(S.faulty, x) === y).length;
	$('reveal-what').textContent = `Planted: ${p.kind} at ${JSON.stringify(p.place)} (make.fault.plant), ${make.fault.isInvisible(S.faulty, S.table.reference) ? 'invisible: the same numbers as the healthy network, in other places' : 'visible: the numbers themselves changed'}. The faulty network is right on ${right} of ${S.table.length} points. The repair, one statement for each weight that differs:`;
	$('reveal-fix').textContent = String(ground.edit.diff(S.faulty, S.table.reference));
	$('reveal').open = false;
	legend();
	if (p.table === 'D7') { game.running = true; $('run').textContent = 'Pause'; restartGame(); }
	layout();
	hud();
	buildInspector(); buildWiring(); buildSituation(); renderFormula(); renderCode();
	caps($('puzzle-caps'), make.fault.isInvisible(S.faulty, S.table.reference) ? ['FAULT-VARAM', 'FAULT-INVISIBLE'] : ['FAULT-VARAM'], 'The fault is planted by');
	caps($('edit-caps'), ['EDIT-PROGRAM', 'EDIT-DIFF', 'TEXT-GRAMMAR'], 'Edits are');
	caps($('host-caps'), ['TASK-PROBLEMS', 'DATA-SPLIT'], 'Posed and judged by');
}
const pz = $('puzzles');
PUZZLES.forEach((p, i) => {
	const b = document.createElement('button');
	b.type = 'button'; b.dataset.id = p.id;
	b.append(Object.assign(document.createElement('b'), { textContent: String(i + 1) }), p.title);
	b.addEventListener('click', () => choose(p.id));
	pz.append(b);
});
$('card').addEventListener('error', () => { $('card-fig').hidden = true; $('intro').classList.add('nocard'); });
$('apply').addEventListener('click', applyEdit);
$('ask').addEventListener('click', ask);
$('clear').addEventListener('click', () => choose(S.puzzle.id));
$('run').addEventListener('click', () => { game.running = !game.running; $('run').textContent = game.running ? 'Pause' : 'Play'; });
$('step').addEventListener('click', () => { game.running = false; $('run').textContent = 'Play'; tick(); placeGame(0); });
$('restart').addEventListener('click', () => { restartGame(); refreshProbe(); placeGame(0); });
document.querySelectorAll('.tabs [role=tab]').forEach((b) => b.addEventListener('click', () => showTab(b)));
$('copy').addEventListener('click', async () => {
	const b = $('copy'), text = $('code').textContent;
	let ok = false;
	try { await navigator.clipboard.writeText(text); ok = true; } catch (_) {
		const r = document.createRange(); r.selectNodeContents($('code'));
		const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
		try { ok = document.execCommand('copy'); } catch (__) { ok = false; }
	}
	b.textContent = ok ? 'Copied' : 'Selected: copy it with your keys';
	setTimeout(() => { b.textContent = 'Copy'; }, 2000);
});

// ---------------------------------------------------------------- the loop
scene.onBeforeRenderObservable.add(() => {
	const dt = engine.getDeltaTime() / 1000;
	if (S.puzzle.table === 'D7') {
		if (game.running) { game.acc += dt; if (game.acc >= TICK) tick(); }
		placeGame(game.running ? Math.min(1, game.acc / TICK) : 0);
	} else if (spin && !overCanvas) spin.rotation.y += dt * 0.18;
});
engine.runRenderLoop(() => scene.render());
let resizing = 0;
addEventListener('resize', () => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(layout); });
mq.addEventListener('change', () => { if (!chosen()) { setTheme(); readColours(); layout(); legend(); } });
// a switch elsewhere on the page (a site's header) turns the theme: the picture follows
new MutationObserver(() => { readColours(); layout(); legend(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
choose(PUZZLES[0].id);

// ---------------------------------------------------------------- for the headless audit (tests/fastwsp.spec.js)
window.bench = {
	ready: true,
	checks: rows.map(({ id, expected, got, ok }) => ({ id, expected, got, ok })),
	puzzles: PUZZLES.map((p) => p.id),
	state: () => ({ puzzle: S.puzzle.id, budget: S.budget, changed: [...S.changed], decisions: [0, 1, 2].map((k) => S.decisions.filter((d) => d === k).length),
		game: { caught: game.caught, played: game.played, ball: game.ball, paddle: game.paddle, running: game.running }, clear: scene.clearColor.toHexString() }),
	fix: () => String(ground.edit.diff(S.faulty, S.table.reference)),
	// where a weight's line (or a unit, for a bias) is on the screen, in CSS pixels from the canvas's corner
	// (at a fraction t along a weight's line: two lines can cross at their middles)
	screenOf(addr, t = 0.3) {
		const m = scene.meshes.find((x) => x.metadata && norm(x.metadata.addr || '') === norm(addr));
		if (!m) return null;
		const md = m.metadata;
		const c = md.path ? B.Vector3.TransformCoordinates(B.Vector3.Lerp(md.path[0], md.path[1], t), m.computeWorldMatrix(true)) : m.getBoundingInfo().boundingSphere.centerWorld;
		const v = B.Vector3.Project(c, B.Matrix.Identity(), scene.getTransformMatrix(), camera.viewport.toGlobal(engine.getRenderWidth(), engine.getRenderHeight()));
		const k = canvas.clientWidth / engine.getRenderWidth();
		return { x: v.x * k, y: v.y * k };
	},
	// where situation i of the truck's cube is on the screen now
	cubeAt(i) {
		if (!cubeMesh) return null;
		const local = B.Matrix.FromArray(cubeMesh.thinInstanceGetWorldMatrices()[i].asArray());
		const c = B.Vector3.TransformCoordinates(B.Vector3.Zero(), local.multiply(cubeMesh.getWorldMatrix()));
		const v = B.Vector3.Project(c, B.Matrix.Identity(), scene.getTransformMatrix(), camera.viewport.toGlobal(engine.getRenderWidth(), engine.getRenderHeight()));
		const k = canvas.clientWidth / engine.getRenderWidth();
		return { x: v.x * k, y: v.y * k };
	},
	pickText: () => pickEl.textContent,
	sel: () => ({ ...S.sel, focus: S.focus }),
	formula: () => $('formula').textContent,
	code: (lang) => { const x = probeNow(), d = ground.net.decide(S.current, x); return programs({ table: S.puzzle.table, kind: S.puzzle.kind, place: S.puzzle.place, edit: String(ground.edit.diff(S.faulty, S.current)), x, decision: d, label: S.table.classes[d] })[lang]; },
	// the exact sums of exact.js against the library's decision, at every point of the table
	agree: () => S.table.points.filter(([x]) => argmax(trace(S.current.layers(), x).at(-1).a) === ground.net.decide(S.current, x)).length,
	value: (addr) => valueAt(S.current, addr),
};
