/* fastwsp.com: the fastwsp lab's world. One Babylon scene that every lab scene builds into: the site's warm paper (and
 * its warm night in the dark theme), labels, materials, a camera that glides between poses, and a network
 * drawer any scene can use. Nothing here computes the library's answers; scenes ask the library (or exact.js).
 */
const B = window.BABYLON;

export const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const clamp01 = (k) => Math.max(0, Math.min(1, k));
// the progress of a step that starts at t0 and lasts d, eased
export const span = (t, t0, d) => ease(clamp01((t - t0) / d));
export const lerp = (a, b, k) => a + (b - a) * k;

export function makeWorld(canvas) {
	const engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, doNotHandleTouchAction: true }, true);
	const scene = new B.Scene(engine);
	const camera = new B.ArcRotateCamera('eye', -Math.PI / 2, 1.2, 30, B.Vector3.Zero(), scene);
	camera.fov = 0.62; camera.minZ = 0.05; camera.maxZ = 2000;
	camera.lowerRadiusLimit = 2; camera.upperRadiusLimit = 400;
	camera.wheelDeltaPercentage = 0.02; camera.pinchDeltaPercentage = 0.01; camera.panningSensibility = 600;
	camera.lowerBetaLimit = 0.05; camera.upperBetaLimit = Math.PI - 0.05;
	camera.attachControl(canvas, true);
	const sky = new B.HemisphericLight('sky', new B.Vector3(0.15, 1, -0.6), scene);
	const key = new B.DirectionalLight('key', new B.Vector3(-0.4, -0.8, 0.6), scene);
	const glow = new B.GlowLayer('glow', scene, { blurKernelSize: 48, mainTextureRatio: 0.5 });
	const W = { B, engine, scene, camera, glow, C: {}, mats: new Map(), labels: [] };

	const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
	const col = (n) => { const v = css(n); const m = /rgba?\(([^)]+)\)/.exec(v); if (m) { const [r, g, b] = m[1].split(',').map(Number); return new B.Color3(r / 255, g / 255, b / 255); } return B.Color3.FromHexString(v); };
	W.readColours = () => {
		const dark = document.documentElement.dataset.theme !== 'light';
		W.dark = dark;
		W.C = { bg: col('--bg'), bg2: col('--bg2'), ink: col('--fg'), cyan: col('--cyan'), blue: col('--blue'), amber: col('--amber'), coral: col('--coral'),
			good: col('--good'), pos: col('--pos'), neg: col('--neg'), zero: col('--zero'), cls: [col('--c0'), col('--c1'), col('--c2')],
			mute: B.Color3.Lerp(col('--bg'), col('--fg'), 0.5), faint: B.Color3.Lerp(col('--bg'), col('--fg'), 0.25) };
		scene.clearColor = B.Color4.FromColor3(W.C.bg, 1);
		// warm light: the site's paper by day, a warm night
		scene.ambientColor = dark ? new B.Color3(0.19, 0.185, 0.175) : new B.Color3(0.42, 0.39, 0.35);
		sky.intensity = dark ? 0.6 : 0.95; sky.diffuse = dark ? new B.Color3(1, 0.98, 0.95) : new B.Color3(1, 0.97, 0.92);
		sky.groundColor = dark ? W.C.bg2 : new B.Color3(0.82, 0.77, 0.7);
		key.intensity = dark ? 0.7 : 0.45;
		W.glowBase = dark ? 0.7 : 0.22; glow.intensity = W.glowBase;
		scene.fogMode = B.Scene.FOGMODE_EXP2; scene.fogColor = W.C.bg; W.fogBase = dark ? 0.006 : 0.004; scene.fogDensity = W.fogBase;
		for (const [k, m] of W.mats) if (m.__c) W.mat(k, m.__c(W.C), m.alpha, m.__e);
	};
	// wood: walnut by day; at night a warm charcoal, never brown (the dark theme is warm grey: Peter, 2026-12-11)
	W.wood = (r, g, b) => (W.dark ? new B.Color3(0.205, 0.195, 0.18) : new B.Color3(r, g, b));
	// a shared material by key; c may be a colour or a function of the theme's colours (kept for a theme change)
	W.mat = (key, c, alpha = 1, emissive = 0.25) => {
		let m = W.mats.get(key);
		if (!m || m.isDisposed?.() || scene.materials.indexOf(m) < 0) { m = new B.StandardMaterial(key, scene); m.specularColor = new B.Color3(0.08, 0.08, 0.1); W.mats.set(key, m); }
		const fn = typeof c === 'function' ? c : null;
		const c3 = fn ? fn(W.C) : c;
		m.__c = fn; m.__e = emissive;
		m.diffuseColor = c3; m.emissiveColor = c3.scale(emissive); m.alpha = alpha;
		return m;
	};
	// a text label on a plane: size is its height in world units
	W.label = (text, size, colour, parent, pos, { billboard = false, weight = 600, mono = false, align = 'left' } = {}) => {
		const h = 96, font = `${weight} ${h * 0.6}px ${mono ? 'ui-monospace, Menlo, monospace' : "'Space Grotesk', Inter, system-ui, sans-serif"}`;
		const ctx0 = document.createElement('canvas').getContext('2d'); ctx0.font = font;
		const w = Math.max(8, Math.ceil(ctx0.measureText(text).width) + 20);
		const tex = new B.DynamicTexture(`t:${text}`, { width: w, height: h }, scene, true);
		tex.hasAlpha = true;
		const ctx = tex.getContext(); ctx.clearRect(0, 0, w, h); ctx.font = font; ctx.fillStyle = '#ffffff'; ctx.textBaseline = 'middle';
		ctx.fillText(text, 10, h / 2 + 2); tex.update();
		const plane = B.MeshBuilder.CreatePlane(`l:${text}`, { width: size * w / h, height: size }, scene);
		const m = new B.StandardMaterial(`lm:${text}`, scene);
		m.diffuseTexture = tex; m.opacityTexture = tex; m.disableLighting = true; m.backFaceCulling = false;
		m.emissiveColor = colour; m.diffuseColor = B.Color3.Black();
		plane.material = m; plane.isPickable = false; if (parent) plane.parent = parent; if (pos) plane.position = pos.clone();
		if (align === 'right') plane.position.x -= size * w / h / 2; else if (align === 'left') plane.position.x += size * w / h / 2;
		if (billboard) plane.billboardMode = B.Mesh.BILLBOARDMODE_ALL;
		plane.__setColour = (c3) => { m.emissiveColor = c3; };
		return plane;
	};
	// the camera: a pose is {alpha, beta, radius, target:[x,y,z]}
	W.pose = () => ({ alpha: camera.alpha, beta: camera.beta, radius: camera.radius, target: [camera.target.x, camera.target.y, camera.target.z] });
	W.setPose = (p) => { camera.alpha = p.alpha; camera.beta = p.beta; camera.radius = p.radius; camera.target.set(...p.target); };
	// the camera turns the short way round (an angle and the same angle plus a turn are one view)
	const wrap = (d) => { const t = 2 * Math.PI; return ((((d + Math.PI) % t) + t) % t) - Math.PI; };
	W.mix = (a, b, k) => ({ alpha: a.alpha + wrap(b.alpha - a.alpha) * k, beta: lerp(a.beta, b.beta, k), radius: lerp(a.radius, b.radius, k), target: a.target.map((v, i) => lerp(v, b.target[i], k)) });
	// a glide; across the world it is a flight: the camera rises over the ground between the two places and comes down
	// to the next, looking a little more down at the top of the arc (a crane, not a dolly through things)
	let glideT = null;
	W.glide = (to, ms = 900, done = null) => {
		const from = W.pose(), D = Math.hypot(...from.target.map((v, i) => v - to.target[i]));
		const lift = D > 10 ? Math.min(1.3, D / 50) : 0;
		glideT = { from, to, t0: performance.now(), ms: lift ? Math.max(ms, 1300 + D * 16) : ms, lift, done };
		return glideT.ms;
	};
	W.stopGlide = () => { glideT = null; };
	scene.onBeforeRenderObservable.add(() => {
		if (!glideT) return;
		const g = glideT, k = ease((performance.now() - g.t0) / g.ms), p = W.mix(g.from, g.to, k);
		if (g.lift) { const s = Math.sin(Math.PI * k); p.radius *= 1 + g.lift * s; p.beta = lerp(p.beta, 0.82, Math.min(1, g.lift) * 0.7 * s); }
		W.setPose(p);
		if (k >= 1) { glideT = null; if (g.done) g.done(); }
	});
	// the world's middle sits in the free space between the panels: shift the view by the panels' widths. The offsets
	// ease toward their goal (a panel opening, the headline folding), so the view never jumps
	W.offset = { left: 0, right: 0, top: 0, bottom: 0 };
	W.goal = { ...W.offset };
	W.snap = () => Object.assign(W.offset, W.goal);
	W.gliding = () => !!glideT;
	// the free space in CSS pixels (goal: where it is going rather than where it is)
	W.free = (goal = false) => {
		const o = goal ? W.goal : W.offset, cw = canvas.clientWidth || 1, ch = canvas.clientHeight || 1;
		const w = Math.max(80, cw - o.left - o.right), h = Math.max(80, ch - o.top - o.bottom);
		return { w, h, cw, ch, aspect: w / h };
	};
	// the camera distance at which w by h world units fill the free space (with a little air)
	W.fitRadius = (w, h) => {
		const f = W.free(), t2 = 2 * Math.tan(camera.fov / 2);
		return 1.06 * Math.max(w * f.ch / (f.w * t2), h * f.ch / (f.h * t2));
	};
	// how tall the free space is: 0 on a wide screen (aspect 1.4 and up), 1 on a phone held upright (0.6 and down).
	// Systems turn their cameras more oblique and look further down as it grows, so their depth fills the height
	W.tall = () => Math.max(0, Math.min(1, (1.4 - W.free().aspect) / 0.8));
	// a cinematographer's fit: the camera distance, and a nudge of the target, at which every corner of a box
	// [x0, y0, z0, x1, y1, z1] (or of each box in a list) shows inside the free space seen from alpha, beta. True to
	// perspective (the near corners loom larger) and to the view's shift toward the free space's middle; air < 1 leaves a margin
	W.frame = (alpha, beta, box, air = 0.9) => {
		const f0 = W.free(), tv = Math.tan(camera.fov / 2), s = (2 * tv) / f0.ch, o = W.offset;
		const cx = ((o.left - o.right) / 2) * s, cy = ((o.bottom - o.top) / 2) * s;     // the free space's middle, in tan units
		const hw = (f0.w / 2) * s * air, hh = (f0.h / 2) * s * air;
		const fw = [-Math.cos(alpha) * Math.sin(beta), -Math.cos(beta), -Math.sin(alpha) * Math.sin(beta)];   // the camera looks along fw
		const rl = Math.hypot(fw[2], fw[0]) || 1, rt = [fw[2] / rl, 0, -fw[0] / rl];                       // screen right: up × fw
		const up = [rt[1] * fw[2] - rt[2] * fw[1], rt[2] * fw[0] - rt[0] * fw[2], rt[0] * fw[1] - rt[1] * fw[0]]; // fw × right
		const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
		const pts = [];
		for (const b of Array.isArray(box[0]) ? box : [box]) for (let i = 0; i < 8; i++) pts.push([b[i & 1 ? 3 : 0], b[i & 2 ? 4 : 1], b[i & 4 ? 5 : 2]]);
		const T = [0, 1, 2].map((k) => (Math.min(...pts.map((p) => p[k])) + Math.max(...pts.map((p) => p[k]))) / 2);
		let r = 10;
		for (let pass = 0; pass < 3; pass++) {
			const q = pts.map((p) => { const a = [p[0] - T[0], p[1] - T[1], p[2] - T[2]]; return [dot(a, rt), dot(a, up), dot(a, fw)]; });
			const near = Math.max(...q.map((v) => -v[2])) + 0.5;
			const at = (rr) => q.map(([x, y, z]) => [(x + cx * rr) / (z + rr) - cx, (y + cy * rr) / (z + rr) - cy]);
			const fits = (rr) => at(rr).every(([X, Y]) => Math.abs(X) <= hw && Math.abs(Y) <= hh);
			let lo = Math.max(0.5, near), hi = Math.max(lo * 2, 40);
			while (!fits(hi) && hi < 5000) hi *= 2;
			for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
			r = hi;
			if (pass === 2) break;
			// centre what is seen: move the target by the middle of the corners' spread, at the target's depth
			const P = at(r), xs = P.map((v) => v[0]), ys = P.map((v) => v[1]);
			const mx = ((Math.max(...xs) + Math.min(...xs)) / 2) * r, my = ((Math.max(...ys) + Math.min(...ys)) / 2) * r;
			for (let k = 0; k < 3; k++) T[k] += rt[k] * mx + up[k] * my;
		}
		return { alpha, beta, radius: r, target: T };
	};
	// the fog and the glow go with the camera's distance: the fog thins as the camera pulls back, so what it looks at
	// is never fogged (only what lies beyond), and the glow softens, so distant small lights do not swell into blots
	scene.onBeforeRenderObservable.add(() => {
		const far = Math.max(1, camera.radius / 48);
		scene.fogDensity = W.fogBase / far;
		glow.intensity = W.glowBase / Math.max(1, far * far);
	});
	scene.onBeforeRenderObservable.add(() => {
		const k = Math.min(1, engine.getDeltaTime() / 1000 * 7);
		for (const key of Object.keys(W.goal)) W.offset[key] += (W.goal[key] - W.offset[key]) * k;
	});
	scene.onBeforeRenderObservable.add(() => {
		const h = engine.getRenderHeight(), cssH = canvas.clientHeight || 1, k = h / cssH;
		const perPx = 2 * camera.radius * Math.tan(camera.fov / 2) / h;
		// measured: a positive offset moves the target right and up on the screen
		camera.targetScreenOffset.x = ((W.offset.left - W.offset.right) / 2) * k * perPx;
		camera.targetScreenOffset.y = -((W.offset.top - W.offset.bottom) / 2) * k * perPx;
	});
	// a soft floor of dots, the lab's ground
	W.floor = () => {
		const g = B.MeshBuilder.CreateGround('floor', { width: 400, height: 400, subdivisions: 1 }, scene);
		const tex = new B.DynamicTexture('floor-t', { width: 512, height: 512 }, scene, true);
		const ctx = tex.getContext(); ctx.clearRect(0, 0, 512, 512); ctx.fillStyle = '#ffffff';
		for (let x = 0; x < 512; x += 32) for (let y = 0; y < 512; y += 32) { ctx.beginPath(); ctx.arc(x + 16, y + 16, 1.4, 0, Math.PI * 2); ctx.fill(); }
		tex.update(); tex.hasAlpha = true; tex.uScale = tex.vScale = 50;
		const m = new B.StandardMaterial('floor-m', scene); m.diffuseTexture = tex; m.opacityTexture = tex; m.disableLighting = true;
		m.emissiveColor = W.C.ink.scale(W.dark ? 0.3 : 0.55); m.alpha = 0.32; g.material = m; g.isPickable = false;
		return g;
	};
	W.readColours();
	return W;
}

/* a network, drawn: units as spheres in columns, weights as tubes (colour by sign, thickness by size), and a hit tube
 * for each weight so a thin one can be clicked. pos(li, j) may move units (a permutation's slide). */
export function drawNet(W, net, { root, gap = 2.2, step = 1.1, names = {}, changed = new Set(), focus = null, pos = null, hit = true } = {}) {
	const { B: _B, scene, C } = W;
	const widths = net.widths.map(Number), layers = net.layers(), lnames = net.names;
	const H = (Math.max(...widths) - 1) * step;
	const at = pos || ((li, j) => new B.Vector3(li * gap, H / 2 - (j - (widths[li] - 1) / 2) * step * (widths[li] < Math.max(...widths) ? 1.25 : 1), 0));
	const P = widths.map((n, li) => Array.from({ length: n }, (_, j) => at(li, j)));
	const num = (t) => { const [a, b] = String(t).split('/'); return Number(a) / (b ? Number(b) : 1); };
	const nrm = (a) => a.replace(/\s+/g, '');
	const parts = { tubes: [], hits: [], units: [], P, H };
	layers.forEach(([Wm], li) => Wm.forEach((row, r) => row.forEach((w, c) => {
		const v = num(w), addr = `${lnames[li]}.W[${r}, ${c}]`, path = [P[li][c], P[li + 1][r]];
		const isF = focus && nrm(focus) === nrm(addr);
		const radius = v === 0 ? 0.012 : Math.min(0.13, 0.024 + 0.032 * Math.log2(1 + Math.abs(v)));
		const rr = isF ? Math.max(radius, 0.06) : radius;
		const t = B.MeshBuilder.CreateTube(`w:${addr}`, { path, radius: rr, tessellation: 8, cap: B.Mesh.CAP_ALL, updatable: true }, scene);
		t.__ends = [li, c, li + 1, r]; t.__r = rr;
		t.material = isF ? W.mat('w-focus', (c3) => c3.amber, 1, 0.9) : changed.has(nrm(addr)) ? W.mat('w-chg', (c3) => c3.amber, 1, 0.6)
			: v === 0 ? W.mat('w-zero', (c3) => c3.zero, 0.5, 0.1) : v > 0 ? W.mat('w-pos', (c3) => c3.pos, 1, 0.35) : W.mat('w-neg', (c3) => c3.neg, 1, 0.45);
		t.parent = root; t.isPickable = false; parts.tubes.push(t);
		if (hit) {
			const h = B.MeshBuilder.CreateTube(`h:${addr}`, { path, radius: 0.14, tessellation: 6, updatable: true }, scene);
			h.__ends = [li, c, li + 1, r];
			h.parent = root; h.isVisible = false;
			h.metadata = { addr, value: w, unit: [li + 1, r], path, what: `from ${li === 0 ? (names.inputs || [])[c] ?? `input ${c}` : `${lnames[li - 1]} unit ${c}`} to ${li === layers.length - 1 ? `the output ${(names.outputs || [])[r] ?? r}` : `${lnames[li]} unit ${r}`}` };
			parts.hits.push(h);
		}
	})));
	const L = widths.length - 1;
	widths.forEach((n, li) => P[li].forEach((p, j) => {
		const s = B.MeshBuilder.CreateSphere(`n:${li}:${j}`, { diameter: li === 0 || li === L ? 0.46 : 0.38, segments: 16 }, scene);
		s.parent = root; s.position = p.clone();
		const m = new B.StandardMaterial(`nm:${li}:${j}`, scene); m.specularColor = B.Color3.Black(); s.material = m;
		if (li > 0) s.metadata = { addr: `${lnames[li - 1]}.b[${j}]`, value: layers[li - 1][1][j], unit: [li, j], what: `the bias of ${li === L ? `the output ${(names.outputs || [])[j] ?? j}` : `${lnames[li - 1]} unit ${j}`}` };
		parts.units.push({ li, j, mesh: s, m, base: li === L ? (C.cls[j] || C.ink) : C.ink });
	}));
	(names.inputs || []).forEach((f, j) => W.label(f, 0.5, C.ink, root, P[0][j].add(new B.Vector3(-0.42, 0, 0)), { align: 'right' }));
	(names.outputs || []).forEach((f, j) => W.label(f, 0.5, C.ink, root, P[L][j].add(new B.Vector3(0.5, 0, 0)), { align: 'left' }));
	// units moved to new places (a permutation's slide): the lines follow their ends
	parts.move = (place) => {
		widths.forEach((n, li) => { for (let j = 0; j < n; j++) P[li][j] = place(li, j); });
		parts.units.forEach((u) => u.mesh.position.copyFrom(P[u.li][u.j]));
		for (const t of parts.tubes) { const [a, b, c2, d] = t.__ends; B.MeshBuilder.CreateTube(t.name, { path: [P[a][b], P[c2][d]], radius: t.__r, instance: t }); }
		for (const h of parts.hits) { const [a, b, c2, d] = h.__ends; h.metadata.path = [P[a][b], P[c2][d]]; B.MeshBuilder.CreateTube(h.name, { path: [P[a][b], P[c2][d]], radius: 0.14, instance: h }); }
	};
	parts.home = at;
	// brightness: how active each unit is (floating point, for the picture only)
	parts.light = (x) => {
		let a = x.map(num); const acts = [a];
		for (const [Wm, b, act] of layers) { a = Wm.map((row, r) => { const z = row.reduce((s, w, c) => s + num(w) * a[c], num(b[r])); return act === 'relu' ? Math.max(0, z) : z; }); acts.push(a); }
		parts.units.forEach((u) => {
			const top = Math.max(1e-9, ...acts[u.li].map(Math.abs)), level = Math.abs(acts[u.li][u.j]) / top;
			u.m.diffuseColor = B.Color3.Lerp(W.C.bg, u.base, 0.3 + 0.7 * level);
			u.m.emissiveColor = u.base.scale(0.08 + 0.6 * level);
		});
	};
	return parts;
}
