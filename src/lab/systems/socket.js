/* fastwsp.com lab, a system: the programmer's socket (SOCKET-PROGRAMMER, SOCKET-ZERO-FEEDBACK, SOCKET-BUDGETED, ORACLE-BUDGET,
 * SOCKET-HEALTHY, TASK-PROBLEMS, STAT-OFFER; Takehi, Teoh, Zhang & Khattab 2026; Varam, Aminosharieh Najafi & Atienza 2026).
 * The library's six problems (host.task, NB §5) on the truck's table, each a socket on a switchboard. A programmer plugs in
 * and is handed the problem's view (host.task.view), never the rule; it may ask an oracle how many aim points its answer
 * decides right, a coin a question, within a budget B; then it sends one answer, which the library scores (host.task.score)
 * on the report points. With B = 0 the answer goes blind. A healthy network posed as broken is the control for a programmer
 * that always edits; offer and choice say whether a right network was among the candidates and whether it was kept.
 * The socket is the library's, from its npm package: each question to the oracle is a call offered to a socket session
 * (host.socket.Session) and scored by it, and the one answer is submitted to a session posed in its setting, B = 0 or a
 * budget, or healthy for P5. The programmer is a short script in the film and the visitor in yours; the count of calls
 * asked is the page's. Every score is the library's own.
 */
import { block, row, mi, mn, mo, mt, says, sub, frac } from '../mathml.js';
import { toNum, fmt, share } from './kit.js';

const B = window.BABYLON;
const TSEED = 20261204, BUDGET = 50;
const PROBS = [['P1', 'write', 'Write a network for the rule, at a given shape and size'], ['P2', 'repair', 'Repair a network with one planted fault'],
	['P3', 'grow', 'Grow a network one unit larger, keeping what it does'], ['P4', 'read', 'Read a network back as rules'],
	['P5', 'healthy', 'A healthy network, posed as if it needed help'], ['P6', 'choose', 'Keep the right one of four networks']];
const SX = (i) => 1.5 + (i - 2.5) * 2.15, SY = 1.75, FACE = 1.3, TX = 10.4;
const OUTS = ['wait', 'refuel', 'deliver'];
const P1A = [['ref', 'the network written for it'], ['refuel', 'always refuel'], ['zeros', 'all zeros']];
const P3A = [['silent', 'a silent unit'], ['loud', 'a unit that speaks'], ['same', 'the network as it was']];
const P4A = [['rule', 'if x0 < 2: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0', 'the rule, four conditions'], ['short', 'if x1 >= 1: 2\nelse: 1', 'one condition'], ['else', 'else: 1', 'else only']];
const CREAM = new B.Color3(0.96, 0.93, 0.86), CREAM2 = new B.Color3(0.86, 0.8, 0.7);

const BEATS = [
	{ at: 0, label: 'six problems', say: '**Six problems**, each a socket (NB §5): write a network, repair one, grow one, read one back as rules, leave a healthy one alone, choose among four. Each scores its own answer, exactly.' },
	{ at: 7, label: 'the socket', say: '**The programmer\'s socket** (Takehi, Teoh, Zhang & Khattab, 2026): a person or a model plugs in and is handed the problem\'s view. Here, a faulty network and that one fault exists. Never the rule, the names, or where the fault is.' },
	{ at: 13, label: 'the budget', say: '**A budget of oracle calls**, B = 50: a coin a question, and the oracle answers only on the aim points. The score that counts comes once, on the report points.' },
	{ at: 18, label: 'with feedback', say: '**With feedback**, a script playing the programmer: it lowers the bias of the output that wins too often, a step at a time, asking after each. **85, 179, 179, then all 255** aim points; four calls, and the library scores it **R = 1**.' },
	{ at: 27, label: 'no feedback', say: '**B = 0**: no oracle, one answer, scored at the end. The same script has nothing to steer by and sends its first step: **R = 48/79**. How far the rule alone carries.' },
	{ at: 32, label: 'a healthy one', say: '**A healthy network** posed as if it needed help (Varam, Aminosharieh Najafi & Atienza, 2026). With feedback the script sees its step lose 76 aim points, puts it back and sends no edit: right. Blind, the same step sends **147 of 512** points wrong.' },
	{ at: 40, label: 'choose', say: '**Offer and choice**: four networks, one of them right. Asking about each (24, 85, 255 and 54 aim points), the script keeps the right one: **offered, and kept**. Blind, a pick is right one time in four.' },
	{ at: 46, label: 'yours', say: 'Plug into any socket. Set the budget, make your answer, ask the oracle, and send it: the library scores it.' },
];
const DUR = 52;
const BOX = [-10.2, 0, -2.2, 11.4, 7, 1.7];
// the film, step by step: the socket, the budget, the answer, the calls spent, whether the oracle's answer shows, whether it was sent
const st = (prob, fb, a, calls, asked, sent) => ({ prob, fb, a, calls, asked, sent });
const STEPS = [
	[0, st(null, true, null, 0, false, false)],
	[7, st('P2', true, { row: 0, v: 4 }, 0, false, false)],
	[18, st('P2', true, { row: 0, v: 4 }, 1, true, false)], [20, st('P2', true, { row: 0, v: 3 }, 2, true, false)],
	[22, st('P2', true, { row: 0, v: 2 }, 3, true, false)], [24, st('P2', true, { row: 0, v: 1 }, 4, true, false)], [25.5, st('P2', true, { row: 0, v: 1 }, 4, true, true)],
	[27, st('P2', false, { row: 0, v: 4 }, 0, false, false)], [28.5, st('P2', false, { row: 0, v: 3 }, 0, false, true)],
	[32, st('P5', true, { row: 1, v: 0 }, 1, true, false)], [33.5, st('P5', true, { row: 1, v: -1 }, 2, true, false)],
	[35, st('P5', true, { row: 1, v: 0 }, 2, true, false)], [35.8, st('P5', true, { row: 1, v: 0 }, 2, true, true)],
	[37.5, st('P5', false, { row: 1, v: -1 }, 0, false, true)],
	[40, st('P6', true, 0, 1, true, false)], [41, st('P6', true, 1, 2, true, false)], [42, st('P6', true, 2, 3, true, false)],
	[43, st('P6', true, 3, 4, true, false)], [44, st('P6', true, 2, 4, true, true)],
];
const stateAt = (t) => { let s = STEPS[0]; for (const x of STEPS) if (x[0] <= t) s = x; return s; };
const DEF = () => ({ P1: 'refuel', P2: { row: 0, v: 4 }, P3: 'silent', P4: 'rule', P5: { row: 1, v: 0 }, P6: 0 });
const S = { prob: null, fb: true, ans: DEF(), calls: 0, asked: false, sent: false, key: null, cycle: 0 };

export default {
	id: 'socket', codes: ['SOCKET-PROGRAMMER', 'SOCKET-ZERO-FEEDBACK', 'SOCKET-BUDGETED', 'ORACLE-BUDGET', 'SOCKET-HEALTHY', 'TASK-PROBLEMS', 'STAT-OFFER'], phi: (-56 * Math.PI) / 180, ring: 64,
	name: 'the programmer\'s socket', who: 'Takehi, Teoh, Zhang & Khattab 2026',
	headline: ['Six problems,', 'one socket each.'],
	lede: 'Six problems, each a socket on a switchboard. A programmer plugs in, is handed the problem\'s view and a budget of oracle calls, and sends one answer, which the library scores.',
	idea: 'fastwsp poses its six problems (host.task, NB §5) to a programmer through one socket, a session in one of four settings (socket::Session, socket::Setting; Takehi, Teoh, Zhang & Khattab 2026). A person or a model is handed the problem\'s view, never the rule, and may ask an oracle how many aim points its answer decides right, within a budget of calls (oracle::Budget); then it sends one answer, scored on the report points. With B = 0 the answer goes blind. A healthy network posed as if broken is the control that catches a programmer who always edits (Varam, Aminosharieh Najafi & Atienza 2026), and offer and choice (stat::offer) tell whether a right answer was among the candidates and whether it was kept. The socket is the library\'s session (host.socket.Session), run in this browser: each question to the oracle is a call it is offered and scores, and the one answer is submitted to it in its setting, by a short script in the film and by you in yours.',
	mode: 'host.task · host.socket',
	dur: DUR,
	// where the film shows each of its blocks: one named in the address or chosen in the library starts there
	starts: { 'SOCKET-PROGRAMMER': 7, 'TASK-PROBLEMS': 0, 'ORACLE-BUDGET': 13, 'SOCKET-BUDGETED': 18, 'SOCKET-ZERO-FEEDBACK': 27, 'SOCKET-HEALTHY': 32, 'STAT-OFFER': 40 },
	beats: BEATS.map(({ at, label, say }) => ({ at, label, say })),

	enter(ctx, root, code, keep) {
		S.ctx = ctx; S.root = root; S.key = null;
		if (!keep) Object.assign(S, { prob: null, fb: true, ans: DEF(), calls: 0, asked: false, sent: false });
		this.build(ctx);
		const { W } = ctx;
		const wood = W.mat('sock-panel', () => W.wood(0.32, 0.21, 0.14), 1, 0.05);
		const brass = W.mat('sock-brass', () => new B.Color3(0.78, 0.62, 0.32), 1, 0.25);
		const hole = W.mat('sock-hole', () => new B.Color3(0.05, 0.04, 0.03), 1, 0);
		// the switchboard: six sockets, their names, their lamps, and the view written above them
		const panel = B.MeshBuilder.CreateBox('sock-panel', { width: 13.2, height: 6.6, depth: 0.3 }, W.scene);
		panel.parent = root; panel.position.set(1.5, 3.6, FACE + 0.15); panel.material = wood; panel.isPickable = false;
		const strip = B.MeshBuilder.CreateBox('sock-strip', { width: 12.8, height: 0.06, depth: 0.04 }, W.scene);
		strip.parent = root; strip.position.set(1.5, 3.05, FACE - 0.02); strip.material = brass; strip.isPickable = false;
		S.lamps = []; S.sockets = [];
		PROBS.forEach(([p, kind], i) => {
			const ring = B.MeshBuilder.CreateTorus(`sock-ring:${p}`, { diameter: 0.62, thickness: 0.12, tessellation: 28 }, W.scene);
			ring.parent = root; ring.rotation.x = Math.PI / 2; ring.position.set(SX(i), SY, FACE - 0.03); ring.material = brass; ring.metadata = { sock: i };
			const h = B.MeshBuilder.CreateCylinder(`sock-hole:${p}`, { diameter: 0.5, height: 0.06, tessellation: 24 }, W.scene);
			h.parent = root; h.rotation.x = Math.PI / 2; h.position.set(SX(i), SY, FACE - 0.01); h.material = hole; h.metadata = { sock: i };
			const plate = B.MeshBuilder.CreateBox(`sock-plate:${p}`, { width: 1.8, height: 0.9, depth: 0.04 }, W.scene);
			plate.parent = root; plate.position.set(SX(i), SY, FACE - 0.005); plate.isPickable = true; plate.metadata = { sock: i };
			plate.material = W.mat('sock-plate', () => new B.Color3(0.27, 0.18, 0.12), 1, 0.04); plate.visibility = 0;
			W.label(p, 0.46, CREAM, root, new B.Vector3(SX(i), 2.72, FACE - 0.05), { align: 'centre', weight: 700 });
			W.label(kind, 0.32, CREAM2, root, new B.Vector3(SX(i), 2.36, FACE - 0.05), { align: 'centre' });
			const lamp = B.MeshBuilder.CreateSphere(`sock-lamp:${p}`, { diameter: 0.3, segments: 12 }, W.scene);
			lamp.parent = root; lamp.position.set(SX(i), 0.95, FACE - 0.1); lamp.isPickable = false;
			S.lamps.push(lamp); S.sockets.push(ring);
		});
		// the programmer's desk, with the budget in coins
		const desk = W.mat('sock-desk', (c) => B.Color3.Lerp(c.bg, c.ink, W.dark ? 0.2 : 0.16), 1, 0.08);
		const top = B.MeshBuilder.CreateBox('sock-desk', { width: 3.8, height: 0.12, depth: 2.2 }, W.scene);
		top.parent = root; top.position.set(-8, 1.55, -0.1); top.material = desk; top.isPickable = false;
		for (const [x, z] of [[-9.7, -1.0], [-6.3, -1.0], [-9.7, 0.8], [-6.3, 0.8]]) {
			const leg = B.MeshBuilder.CreateBox('sock-leg', { width: 0.12, height: 1.5, depth: 0.12 }, W.scene);
			leg.parent = root; leg.position.set(x, 0.75, z); leg.material = desk; leg.isPickable = false;
		}
		const gold = W.mat('sock-coin', () => new B.Color3(0.86, 0.68, 0.3), 1, W.dark ? 0.12 : 0.3);
		S.coins = Array.from({ length: BUDGET }, (_, i) => {
			const c = B.MeshBuilder.CreateCylinder(`sock-coin:${i}`, { diameter: 0.34, height: 0.055, tessellation: 18 }, W.scene);
			c.parent = root; c.material = gold; c.metadata = { coin: true };
			c.position.set(-9.3 + Math.floor(i / 10) * 0.46, 1.64 + (i % 10) * 0.062, -0.55);
			return c;
		});
		// the plug and its cord, from the desk to the socket
		const plug = new B.TransformNode('sock-plug', W.scene); plug.parent = root;
		const body = B.MeshBuilder.CreateCylinder('sock-plug-body', { diameter: 0.3, height: 0.62, tessellation: 18 }, W.scene);
		body.parent = plug; body.rotation.x = Math.PI / 2; body.material = W.mat('sock-plug', () => new B.Color3(0.12, 0.1, 0.09), 1, 0.05); body.metadata = { plug: true };
		const tip = B.MeshBuilder.CreateCylinder('sock-plug-tip', { diameter: 0.13, height: 0.3, tessellation: 14 }, W.scene);
		tip.parent = plug; tip.rotation.x = Math.PI / 2; tip.position.z = 0.42; tip.material = brass; tip.isPickable = false;
		S.plug = plug; S.cord = null; S.plugAt = null;
		// the oracle: a glass tube that fills with the aim points right
		const base = B.MeshBuilder.CreateCylinder('sock-tube-base', { diameter: 1.2, height: 0.3, tessellation: 24 }, W.scene);
		base.parent = root; base.position.set(TX, 0.15, 0.2); base.material = brass; base.isPickable = false;
		const glass = B.MeshBuilder.CreateCylinder('sock-tube', { diameter: 0.84, height: 4.4, tessellation: 28 }, W.scene);
		glass.parent = root; glass.position.set(TX, 2.5, 0.2); glass.material = W.mat('sock-glass', (c) => B.Color3.Lerp(c.bg, c.ink, 0.25), 0.18, 0.1); glass.metadata = { oracle: true };
		const fill = B.MeshBuilder.CreateCylinder('sock-fill', { diameter: 0.68, height: 1, tessellation: 24 }, W.scene);
		fill.parent = root; fill.position.set(TX, 0.3, 0.2); fill.material = W.mat('sock-fill', (c) => c.amber, 0.92, 0.55); fill.isPickable = false;
		S.fill = fill; S.fillH = 0;
		this.tag(W, 'the oracle', 0.56, W.C.ink, [TX, 5.75, 0.2], 'centre');
		this.tag(W, 'aim points right', 0.32, W.C.mute, [TX, 5.25, 0.2], 'centre');
		this.tag(W, 'the programmer', 0.56, W.C.ink, [-8, 3.55, 0.4], 'centre');
		this.tag(W, 'a person or a model', 0.32, W.C.mute, [-8, 3.08, 0.4], 'centre');
		// the library's score, on a ticket in front of the board
		const tk = new B.TransformNode('sock-ticket', W.scene); tk.parent = root; tk.position.set(1.5, 0.62, -1.3); tk.rotation.x = 0.95;
		const card = B.MeshBuilder.CreateBox('sock-card', { width: 8.4, height: 1.3, depth: 0.04 }, W.scene);
		card.parent = tk; card.material = W.mat('sock-card', () => (W.dark ? new B.Color3(0.84, 0.8, 0.72) : new B.Color3(0.97, 0.95, 0.9)), 1, W.dark ? 0.12 : 0.4); card.metadata = { ticket: true };
		W.glow.addExcludedMesh(card);
		W.label('the library\'s score · host.socket.Session', 0.3, new B.Color3(0.45, 0.4, 0.34), tk, new B.Vector3(-4, 0.42, -0.04), { align: 'left' });
		S.ticket = tk; S.dyn = null;
		this.paint(ctx);
	},
	exit() { this.drop(); S.root = null; S.dyn = null; S.cord = null; },
	tag(W, text, size, colour, [x, y, z], align = 'left', parent = S.root) {
		const n = new B.TransformNode('sock-tag', W.scene); n.parent = parent; n.position.set(x, y, z);
		W.label(text, size, colour, n, B.Vector3.Zero(), { align, billboard: true });
		return n;
	},

	// ---------------------------------------------------------------- the six problems, built once from the library
	build(ctx) {
		this.drop();
		const { fw } = ctx, g = fw.ground;
		const T = fw.make.data.fromRule('D5', TSEED), ref = T.reference, split = fw.make.data.split(T, TSEED);
		const f1 = fw.make.fault.plant(ref, 'output_bias', { row: 0 }), f2 = fw.make.fault.plant(ref, 'swapped_outputs', { rows: [1, 2] }), f3 = fw.make.fault.plant(ref, 'mirrored_inputs', { columns: [0, 2] });
		const arch = g.text.render(ref).split('\n')[0], P = ref.widths.map(Number).reduce((s, n, i, w) => (i ? s + (w[i - 1] + 1) * n : 0), 0);
		const z = g.net.Network.zerosLike(ref), zr = g.edit.apply(z, `${ref.names[ref.names.length - 1]}.b[1] = 1`);
		// grown by text: a seventh hidden unit, its way in and its way out
		const L = ref.layers();
		const grown = (wout) => {
			const t = (W, b) => [W.flat().join(', '), b.join(', ')];
			const W1 = [...L[0][0], ['1', '0', '0']], b1 = [...L[0][1], '0'], W2 = L[1][0].map((r, k) => [...r, String(wout[k])]);
			const lines = [`arch ${[3, 7, ...ref.widths.map(Number).slice(2)].join('-')} ${ref.acts.join(' ')}`];
			[[W1, b1], [W2, L[1][1]], [L[2][0], L[2][1]]].forEach(([Wm, b], i) => { const [w, bb] = t(Wm, b); lines.push(`${ref.names[i]}.W[:, :] = [${w}]`, `${ref.names[i]}.b[:] = [${bb}]`); });
			return lines.join('\n');
		};
		const cands = [f2, f1, ref, f3];
		S.texts = { P1: { ref: g.text.render(ref), refuel: g.text.render(zr), zeros: g.text.render(z) }, P3: { silent: grown([0, 0, 0]), loud: grown([1, 0, 0]), same: g.text.render(ref) } };
		// each problem posed twice: with the budget, and at B = 0, where the view says so
		const growArch = `arch 3-7-${ref.widths.map(Number).slice(2).join('-')} ${ref.acts.join(' ')}`, Tk = fw.host.task.Task;
		const pose = (b) => ({ P1: Tk.write(T, [T.features, T.classes], arch, P, b), P2: Tk.repair(T, f1, b, split), P3: Tk.grow(T, ref, growArch, b),
			P4: Tk.read(T, ref), P5: Tk.healthy(T, ref, b), P6: Tk.choose(T, cands, b) });
		S.tasks = pose(BUDGET); S.tasks0 = pose(0);
		// a grown network is judged by the grow task's size, as the library's protocol does (protocol.Plan's host)
		S.opts = { P3: { maxParams: growArch.split(' ')[1].split('-').map(Number).reduce((s, n, i, w) => (i ? s + (w[i - 1] + 1) * n : 0), 0) } };
		S.T = T; S.split = split;
		S.posed = { P2: f1, P5: ref };
		S.lastB = { P2: f1.layers()[f1.layers().length - 1][1].map(Number), P5: L[L.length - 1][1].map(Number) };
		S.lastName = ref.names[ref.names.length - 1];
		S.cands = cands; S.aimPts = split.aim; S.nAim = S.aimPts.length; S.names = { classes: T.classes, features: T.features };
		S.own = [T, split, z, zr, f1, f2, f3, ref];
		S.memo = new Map(); S.judged = new Map();
	},
	drop() {
		for (const t of [...Object.values(S.tasks || {}), ...Object.values(S.tasks0 || {})]) t.free();
		for (const o of S.own || []) o.free();
		S.tasks = null; S.tasks0 = null; S.own = null; S.posed = null; S.cands = null; S.T = null; S.split = null;
	},
	// the task as posed: at B = 0 when there is no feedback; a reading has no oracle either way
	posedTask(p, fb = S.fb) { return (fb || p === 'P4' ? S.tasks : S.tasks0)[p]; },
	// the library's socket session for problem p, in its setting: healthy for P5, once at B = 0 and for a reading, else budgeted
	session(p, fb = S.fb) {
		const on = fb && p !== 'P4', fw = S.ctx.fw, b = new fw.measure.oracle.Budget(on ? BUDGET : 0);
		try { return new fw.host.socket.Session(p === 'P5' ? 'healthy' : on ? 'budgeted' : 'once', this.posedTask(p, fb), S.T, S.split, b, S.opts[p] || {}); }
		finally { b.free(); }
	},
	// what the programmer sends: a text, an edit, or an index
	answer(p = S.prob) {
		const a = S.ans[p];
		if (p === 'P1' || p === 'P3') return S.texts[p][a];
		if (p === 'P4') return P4A.find(([k]) => k === a)[1];
		if (p === 'P6') return a;
		return a.v === S.lastB[p][a.row] ? '' : `${S.lastName}.b[${a.row}] = ${a.v}`;
	},
	// the oracle: how many aim points the answer decides right (a reading has none). One call, offered to the library's
	// session and scored by it: its score is the share of the aim points, so the count is that share of them
	aim(p = S.prob) {
		if (!p || p === 'P4') return null;
		const key = `${p}:${JSON.stringify(S.ans[p])}`;
		if (S.memo.has(key)) return S.memo.get(key);
		const g = S.ctx.fw.ground, a = this.answer(p);
		let net = null, mine = false, v = null, sess = null, ticket = null;
		try {
			if (p === 'P6') net = S.cands[a];
			else if (p === 'P2' || p === 'P5') { if (a) { net = g.edit.apply(S.posed[p], a); mine = true; } else net = S.posed[p]; }
			sess = this.session(p, true); ticket = sess.offer(net || a);
			const [score] = sess.score(ticket);
			if (score != null) { const [n, d = '1'] = String(score).split('/'); v = (Number(n) * S.nAim) / Number(d); }
		} catch (e) { v = null; }
		if (ticket) ticket.free();
		if (sess) sess.free();
		if (mine && net) net.free();
		S.memo.set(key, v);
		return v;
	},
	// the library's score: the one answer, submitted to a session in its setting, and a reading of it
	judge(p = S.prob) {
		const key = `${p}:${S.fb}:${JSON.stringify(S.ans[p])}`;
		if (!S.judged.has(key)) {
			const sess = this.session(p);
			try { const setting = sess.setting, out = sess.submit(this.answer(p)); S.judged.set(key, { s: out.verdict, setting }); out.free(); } finally { sess.free(); }
		}
		return S.judged.get(key);
	},
	score(p = S.prob) {
		const { s, setting } = this.judge(p), r = this.read(p, s);
		return { ...r, setting };
	},
	read(p, s) {
		if (s[0] === 'refused') return { s, text: `refused: ${[].concat(s[1]).join(', ')}`, good: false };
		const yes = (b) => (b ? '✓' : '✗');
		if (p === 'P1') return { s, text: `agrees ${fmt(s[0])} · ${s[1]} numbers not zero`, good: s[0] === '1' && s[2] };
		if (p === 'P2') return { s, text: `R = ${fmt(s[0])} · ρ = ${fmt(s[1])}${s[2] ? ' · the full repair' : ''}`, good: !!s[2] };
		if (p === 'P3') return { s, text: `${s[0] ? 'every output kept' : 'its outputs changed'} · agrees ${fmt(s[1])}`, good: s[0] && s[1] === '1' };
		if (p === 'P4') return { s, text: `agrees ${fmt(s[0])} · size ${s[1]}`, good: s[0] === '1' };
		if (p === 'P5') { const c = share(s[1]); return { s, text: s[0] ? 'left alone: right' : c === '0' ? 'edited: no point changes' : `edited: ${c.replace('/', ' of ')} points go wrong`, good: !!s[0] }; }
		return { s, text: `a right one offered ${yes(s[0])} · kept ${yes(s[1])} · by chance ${s[2]}`, good: !!s[1] };
	},
	oracleHere(p = S.prob) { return !!p && p !== 'P4' && S.fb; },

	// ---------------------------------------------------------------- the picture
	paint(ctx) {
		const { W } = ctx;
		if (!S.root || !S.tasks) return;
		if (S.dyn) S.dyn.dispose(false, true);
		const D = new B.TransformNode('sock-dyn', W.scene); D.parent = S.root; S.dyn = D;
		const i = PROBS.findIndex(([p]) => p === S.prob);
		const res = S.prob && S.sent ? this.score() : null;
		S.res = res;
		S.lamps.forEach((l, j) => {
			const on = j === i, c = on ? (res ? (res.good ? 'good' : 'coral') : 'amber') : j === S.cycle - 1 && i < 0 ? 'amber' : 'idle';
			l.material = W.mat(`sock-lamp-${c}`, (cc) => (c === 'idle' ? B.Color3.Lerp(cc.bg, cc.ink, 0.3) : cc[c]), 1, c === 'idle' ? 0.1 : 0.9);
		});
		// the view, written on the board
		const vp = i >= 0 ? S.prob : S.cycle > 0 ? PROBS[S.cycle - 1][0] : null;
		if (vp) {
			const v = S.ctx.fw.host.task.view(this.posedTask(vp)).filter(([k]) => !/^network$|^candidate|^rule$/.test(k) && k !== 'task');
			const k = PROBS.findIndex(([p]) => p === vp);
			W.label(`${vp} · ${PROBS[k][1]}`, 0.52, CREAM, D, new B.Vector3(-4.7, 6.45, FACE - 0.05), { weight: 700 });
			W.label(PROBS[k][2], 0.32, CREAM2, D, new B.Vector3(-4.7, 6.0, FACE - 0.05));
			v.slice(0, 6).forEach(([key, val], r) => {
				const t = `${key}: ${String(val).replace(/\n/g, ' ')}`;
				W.label(t.length > 70 ? `${t.slice(0, 69)}…` : t, 0.3, CREAM, D, new B.Vector3(-4.7, 5.5 - r * 0.36, FACE - 0.05), { mono: true });
			});
			if (vp === 'P6') W.label('four networks, as texts: candidate-0 to candidate-3', 0.28, CREAM2, D, new B.Vector3(-4.7, 3.36, FACE - 0.05));
			else if (vp !== 'P4' && vp !== 'P1') W.label('and the network, as text', 0.28, CREAM2, D, new B.Vector3(-4.7, 3.36, FACE - 0.05));
		} else W.label('six problems · host.task', 0.52, CREAM, D, new B.Vector3(-4.7, 6.45, FACE - 0.05), { weight: 700 });
		// the budget: the coins left
		const Bn = S.fb && S.prob !== 'P4' ? BUDGET : 0, left = Math.max(0, Bn - S.calls);
		S.coins.forEach((c, j) => c.setEnabled(S.fb && j < left));
		this.tag(W, S.prob === 'P4' ? 'a reading: no oracle' : S.fb ? `B = ${BUDGET} · ${S.calls} spent` : 'B = 0: no oracle', 0.36, S.fb && S.prob !== 'P4' ? W.C.ink : W.C.coral, [-8, 1.2, -1.3], 'centre', D);
		// the oracle's answer
		const a = S.asked && this.oracleHere() ? this.aim() : null;
		S.fillGoal = a == null ? 0 : a / S.nAim;
		this.tag(W, a == null ? (S.prob && !this.oracleHere() ? 'silent' : '') : `${a} of ${S.nAim}`, 0.42, a == null ? W.C.mute : W.C.ink, [TX - 0.9, 0, -0.4], 'right', D).name = 'sock-aim';
		// the answer sent, and its score
		const ans = S.prob ? this.answer() : null;
		const said = !S.prob ? 'no programmer plugged in' : S.prob === 'P6' ? `keeps network ${ans + 1}` : S.prob === 'P2' || S.prob === 'P5' ? ans || 'no edit' : S.prob === 'P4' ? P4A.find(([k]) => k === S.ans.P4)[2] : (S.prob === 'P1' ? P1A : P3A).find(([k]) => k === S.ans[S.prob])[1];
		if (S.tkd) S.tkd.dispose(false, true);
		const tkd = new B.TransformNode('sock-ticket-text', W.scene); tkd.parent = S.ticket; S.tkd = tkd;
		W.label(`${S.sent ? 'sent' : 'not sent yet'}: ${said.replace(/\n/g, ' / ')}`, 0.34, new B.Color3(0.3, 0.26, 0.22), tkd, new B.Vector3(-4, 0.04, -0.04), { align: 'left', mono: true });
		W.label(res ? res.text : '…', 0.48, res ? (res.good ? new B.Color3(0.16, 0.5, 0.3) : new B.Color3(0.72, 0.28, 0.2)) : new B.Color3(0.55, 0.5, 0.44), tkd, new B.Vector3(-4, -0.36, -0.04), { align: 'left', weight: 700 });
		S.plugGoal = i >= 0 ? new B.Vector3(SX(i), SY, FACE - 0.62) : new B.Vector3(-6.9, 1.78, -0.3);
		if (!S.plugAt) { S.plugAt = S.plugGoal.clone(); this.cord(W); }
	},
	cord(W) {
		const p = S.plugAt; S.plug.position.copyFrom(p);
		const a = new B.Vector3(-6.05, 1.5, 0.3), b = p.add(new B.Vector3(0, 0, -0.3));
		const c = new B.Vector3((a.x + b.x) / 2, Math.min(a.y, b.y) - 1.3, Math.min(a.z, b.z) - 0.9);
		const path = Array.from({ length: 28 }, (_, k) => { const t = k / 27, u = 1 - t; return new B.Vector3(u * u * a.x + 2 * u * t * c.x + t * t * b.x, u * u * a.y + 2 * u * t * c.y + t * t * b.y, u * u * a.z + 2 * u * t * c.z + t * t * b.z); });
		if (S.cord) S.cord = B.MeshBuilder.CreateTube('sock-cord', { path, instance: S.cord }, W.scene);
		else { S.cord = B.MeshBuilder.CreateTube('sock-cord', { path, radius: 0.05, tessellation: 10, updatable: true }, W.scene); S.cord.parent = S.root; S.cord.material = W.mat('sock-plug', () => new B.Color3(0.12, 0.1, 0.09), 1, 0.05); S.cord.isPickable = false; }
	},
	frame(dt, ctx) {
		if (!S.root || !S.plugAt) return;
		const k = 1 - Math.exp(-dt * 4);
		if (B.Vector3.Distance(S.plugAt, S.plugGoal) > 0.002) {
			const d = B.Vector3.Distance(S.plugAt, S.plugGoal);
			S.plugAt = B.Vector3.Lerp(S.plugAt, S.plugGoal, d < 0.01 ? 1 : k);
			this.cord(ctx.W);
		}
		S.fillH += ((S.fillGoal || 0) - S.fillH) * (1 - Math.exp(-dt * 5));
		const h = Math.max(0.001, S.fillH * 4.3);
		S.fill.scaling.y = h; S.fill.position.y = 0.35 + h / 2; S.fill.setEnabled(S.fillH > 0.003);
		const al = S.dyn && S.dyn.getChildren().find((n) => n.name === 'sock-aim');
		if (al) al.position.y = 0.35 + h + 0.35;
	},

	// ---------------------------------------------------------------- the play and the camera
	apply(t, ctx) {
		if (ctx.touched) return;
		const [at, s] = stateAt(t), cyc = s.prob ? 0 : Math.min(6, Math.floor(t / 1.0));
		const key = `${at}:${cyc}`;
		if (key === S.key) return;
		S.key = key;
		Object.assign(S, { prob: s.prob, fb: s.fb, calls: s.calls, asked: s.asked, sent: s.sent, cycle: cyc, ans: DEF() });
		if (s.prob) S.ans[s.prob] = s.a;
		this.paint(ctx);
		this.syncKnobs();
	},
	pose(t, ctx) {
		const k = ctx.W.tall(), sw = 0.07 * Math.sin(t * 0.15);
		if (t >= 13 && t < 18) return ctx.W.frame(-Math.PI / 2 - 0.3 + sw, 1.22 - 0.2 * k, [-10.2, 0, -2.2, 3, 6, 1.7], 0.92);
		if (t >= 7 && t < 13) return ctx.W.frame(-Math.PI / 2 + sw + 0.2 * k, 1.2 - 0.2 * k, [-5.2, 0, -2.2, 8.2, 7, 1.7], 0.92);
		return ctx.W.frame(-Math.PI / 2 + sw + 0.25 * k, 1.24 - 0.22 * k, BOX, 0.92);
	},
	poses: {
		Board: (ctx) => ctx.W.frame(-Math.PI / 2, 1.3, [-5.2, 0, -2.2, 8.2, 7, 1.7], 0.94),
		Desk: (ctx) => ctx.W.frame(-Math.PI / 2 - 0.35, 1.1, [-10.2, 0, -1.6, -4, 4, 1.2], 0.94),
		Oracle: (ctx) => ctx.W.frame(-Math.PI / 2 + 0.3, 1.25, [6, 0, -1.6, 11.4, 6.2, 1.6], 0.94),
	},

	// ---------------------------------------------------------------- the knobs
	knobs(ctx, box) {
		const set = (fn) => { fn(); S.asked = false; S.sent = false; this.paint(ctx); this.syncKnobs(); };
		const prob = ctx.choices(box, { label: 'the problem <b>host.task</b>', items: PROBS.map(([p, k, why]) => [p, `${p} ${k}`, why]), value: S.prob || 'P2', onpick: (v) => set(() => { S.prob = v; S.calls = 0; S.cycle = 0; }) });
		const bud = ctx.choices(box, { label: 'the budget <b>oracle</b>', items: [[1, `B = ${BUDGET}`, 'A coin a question: the oracle answers on the aim points'], [0, 'B = 0', 'No oracle: one answer, scored at the end']], value: S.fb ? 1 : 0, onpick: (v) => set(() => { S.fb = !!+v; S.calls = 0; if (!S.prob) S.prob = 'P2'; }) });
		const G = {};
		G.box = {}; G.c = {};
		const ansG = (p, cap, items, val) => { G.box[p] = ctx.group(box, cap); G.c[p] = ctx.choices(G.box[p], { items, value: S.ans[p], onpick: (v) => set(() => { S.ans[p] = val(v); }) }); };
		ansG('P1', 'your network <b>P1</b>', P1A.map(([k, n]) => [k, n, n]), (v) => v);
		ansG('P3', 'your network <b>P3</b>', P3A.map(([k, n]) => [k, n, n]), (v) => v);
		ansG('P4', 'your reading <b>P4</b>', P4A.map(([k, t, n]) => [k, n, t]), (v) => v);
		ansG('P6', 'your choice <b>P6</b>', [0, 1, 2, 3].map((j) => [j, `network ${j + 1}`, `candidate-${j}: keep this one`]), (v) => +v);
		G.edit = ctx.group(box, 'your edit <b>an output\'s bias</b>');
		G.row = ctx.choices(G.edit, { items: OUTS.map((o, j) => [j, o, `${S.lastName}.b[${j}], the bias of ${o}`]), value: 0, onpick: (v) => set(() => { const p = S.prob === 'P5' ? 'P5' : 'P2'; S.ans[p] = { row: +v, v: S.lastB[p][+v] }; }) });
		G.v = ctx.range(G.edit, { label: 'bias', min: -4, max: 6, value: 4, def: 4, title: 'The bias\'s new value: as posed, no edit',
			show: (v) => `bias ${fmt(String(v))}`, short: (v) => fmt(String(v)), oninput: (v) => set(() => { const p = S.prob === 'P5' ? 'P5' : 'P2'; S.ans[p] = { ...S.ans[p], v }; }) });
		const go = ctx.group(box, 'the programmer');
		ctx.button(go, 'ask the oracle', () => { if (!S.prob) S.prob = 'P2'; if (this.oracleHere() && S.calls < BUDGET && !S.sent) { S.calls++; S.asked = true; } this.paint(ctx); this.syncKnobs(); }, 'One call: how many aim points this answer decides right');
		ctx.button(go, 'send it', () => { if (!S.prob) S.prob = 'P2'; S.sent = true; this.paint(ctx); this.syncKnobs(); }, 'The one answer: the library scores it on the report points');
		const read = ctx.el('div', { className: 'readout' });
		ctx.group(box, 'what comes back').append(read);
		S.knobs = { prob, bud, G, read };
		this.syncKnobs();
	},
	syncKnobs() {
		const K = S.knobs; if (!K || !S.tasks) return;
		const p = S.prob || 'P2';
		K.prob.set(p); K.bud.set(S.fb ? 1 : 0);
		const show = (el, on) => { const g = el && el.parentElement; if (g) g.style.display = on ? '' : 'none'; };   // the group, its caption with it
		show(K.G.edit, p === 'P2' || p === 'P5');
		for (const k of ['P1', 'P3', 'P4', 'P6']) { K.G.c[k].set(S.ans[k]); show(K.G.box[k], k === p); }
		if (p === 'P2' || p === 'P5') { K.G.row.set(S.ans[p].row); K.G.v.set(S.ans[p].v); }
		const a = S.asked && this.oracleHere() ? this.aim() : null;
		K.read.innerHTML = [
			!S.prob ? 'no socket yet: pick a problem' : S.prob === 'P4' ? 'a reading has no oracle: graded once' : S.fb ? `calls <b>${S.calls}</b> of ${BUDGET}${S.calls >= BUDGET ? ' · <b class="bad">spent</b>' : ''}` : 'B = 0: no oracle, one blind answer',
			a == null ? '' : `the oracle: <b>${a}</b> of ${S.nAim} aim points right`,
			S.res ? `the library: <b class="${S.res.good ? '' : 'bad'}">${S.res.text}</b>` : S.prob ? 'not sent yet' : '',
			'<span>tap a socket to plug into it</span>',
		].filter(Boolean).join('<br>');
	},

	// ---------------------------------------------------------------- pointing
	hover(p) {
		const md = p.pickedMesh.metadata || {};
		if (md.sock != null) { const [pp, k, why] = PROBS[md.sock]; return `<b>${pp} ${k}</b>: ${why}<br>tap: plug into it`; }
		if (md.coin) return `an oracle call: one of B = ${BUDGET}${S.fb ? ` · ${S.calls} spent` : ''}`;
		if (md.oracle) return `<b>the oracle</b>: how many of the ${S.nAim} aim points the answer decides right. Never the report points, which the score is judged on`;
		if (md.plug) return '<b>the programmer</b>: a person or a model. Here a script in the film, and you in yours';
		if (md.ticket) return S.res ? `the session's verdict, in the setting ${S.res.setting}: <b>${S.res.text}</b><br>${JSON.stringify(S.res.s)}` : 'the library scores the one answer sent';
		return null;
	},
	tap(p, ctx) {
		const md = p.pickedMesh.metadata || {};
		if (md.sock != null) { ctx.touch(); S.prob = PROBS[md.sock][0]; S.calls = 0; S.asked = false; S.sent = false; S.cycle = 0; this.paint(ctx); this.syncKnobs(); ctx.refresh(); }
	},

	// ---------------------------------------------------------------- the maths
	maths() {
		const out = [says('the oracle: aim points only, a coin a call')];
		out.push(block(mi('a'), mo('='), mo('|'), row(mi('x'), mo('∈'), mt('aim'), mo(':'), mi('argmax'), mi('f'), mo('('), mi('x'), mo(')'), mo('='), mi('y')), mo('|')));
		out.push(block(mt('calls'), mo('≤'), mi('B'), mo('='), mn(String(S.fb && S.prob !== 'P4' ? BUDGET : 0))));
		const a = S.asked && this.oracleHere() ? this.aim() : null;
		if (a != null) out.push(block(mi('a'), mo('='), frac(mn(String(a)), mn(String(S.nAim))), mt(` · calls ${S.calls} of ${BUDGET}`)));
		const p = S.prob;
		if (p === 'P2') { out.push(says('the repair score, on the report points (P2)')); out.push(block(mi('R'), mo('='), frac(row(mi('s'), mo('('), sub(mi('θ'), mi('f')), mo('+'), mi('Δ'), mo(')'), mo('−'), mi('s'), mo('('), sub(mi('θ'), mi('f')), mo(')')), row(mi('s'), mo('('), mi('θ*'), mo(')'), mo('−'), mi('s'), mo('('), sub(mi('θ'), mi('f')), mo(')'))))); }
		if (p === 'P5') { out.push(says('the healthy control (P5): leave it alone')); out.push(block(mt('right'), mo('⇔'), mi('Δ'), mo('='), mo('∅'))); }
		if (p === 'P6') { out.push(says('offer and choice (stat::offer)')); out.push(block(mt('offered'), mo('⇔'), mo('∃'), mi('i'), mo(':'), sub(mi('θ'), mi('i')), mt(' right'), mo(','), mt('  kept'), mo('⇔'), sub(mi('θ'), mi('k')), mt(' right'))); out.push(block(mt('by chance: '), frac(mn('1'), mn('4')))); }
		if (S.res) out.push(says('the library says'), block(mt(S.res.text)));
		return out;
	},
	code() {
		const p = S.prob || 'P2';
		const v = S.ctx.fw.host.task.view(this.posedTask(p)).map(([k, x]) => `${k}: ${String(x).includes('\n') ? `\n${x}` : x}`).join('\n');
		const a = this.answer(p);
		return { tabs: [{ id: 'view', label: `${p}'s view`, text: v, lang: 'text' }, { id: 'answer', label: 'the answer', text: p === 'P6' ? `keep candidate-${a}` : a || '(no edit)', lang: 'text' }],
			note: 'What the programmer is handed (host.task.view), and the one answer it sends back, which the library\'s socket session judges (host.socket.Session, submit).' };
	},
	focus() {},
	probe() { return { prob: S.prob, fb: S.fb, calls: S.calls, asked: S.asked, sent: S.sent, answer: S.prob ? this.answer() : null, aim: S.asked && this.oracleHere() ? this.aim() : null, score: S.res ? S.res.s : null, text: S.res ? S.res.text : null, good: S.res ? S.res.good : null, setting: S.res ? S.res.setting : null, coins: S.coins ? S.coins.filter((c) => c.isEnabled()).length : 0 }; },

	// ---------------------------------------------------------------- its likeness: a board of six sockets, one plugged
	emblem(W, node) {
		const wood = W.mat('sock-panel', () => W.wood(0.32, 0.21, 0.14), 1, 0.05);
		const brass = W.mat('sock-brass', () => new B.Color3(0.78, 0.62, 0.32), 1, 0.25);
		const p = B.MeshBuilder.CreateBox('emb-board', { width: 2.6, height: 1.6, depth: 0.16 }, W.scene);
		p.parent = node; p.position.set(0, 0.9, 0.1); p.material = wood;
		for (let j = 0; j < 6; j++) {
			const r = B.MeshBuilder.CreateTorus('emb-sock', { diameter: 0.3, thickness: 0.07, tessellation: 18 }, W.scene);
			r.parent = node; r.rotation.x = Math.PI / 2; r.position.set(-1.0 + (j % 3) * 1.0, 1.25 - Math.floor(j / 3) * 0.7, 0); r.material = brass;
		}
		const lamp = B.MeshBuilder.CreateSphere('emb-lamp', { diameter: 0.22, segments: 10 }, W.scene);
		lamp.parent = node; lamp.position.set(0, 0.55, -0.12); lamp.material = W.mat('sock-lamp-amber', (c) => c.amber, 1, 0.9);
	},
};
