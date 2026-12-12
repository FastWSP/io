/* fastwsp.com lab: the truck's 512 situations as a cube of small cubes (fuel along, load up, distance in depth), each in
 * the colour of the decision the library gives there. inside(i) may dim the ones outside a box. */
const B = window.BABYLON;
export function makeCube(W, table, root, { cell = 0.56, origin = B.Vector3.Zero(), tilt = 0.38, turn = 0.62 } = {}) {
	const world = new B.TransformNode('cube-world', W.scene); world.parent = root; world.position = origin.clone(); world.rotation.x = tilt;
	const spin = new B.TransformNode('cube-spin', W.scene); spin.parent = world; spin.rotation.y = turn;
	const box = B.MeshBuilder.CreateBox('situations', { size: cell * 0.5 }, W.scene);
	box.parent = spin;
	const mtl = new B.StandardMaterial('cube-m', W.scene); mtl.specularColor = B.Color3.Black(); mtl.emissiveColor = new B.Color3(0.22, 0.22, 0.22); box.material = mtl;
	const n = table.points.length, mats = new Float32Array(n * 16);
	table.points.forEach(([x], i) => { const [f, l, d] = x.map(Number); B.Matrix.Translation((f - 3.5) * cell, (l - 3.5) * cell, (d - 3.5) * cell).copyToArray(mats, i * 16); });
	box.thinInstanceSetBuffer('matrix', mats, 16, true);
	box.thinInstanceEnablePicking = true;
	box.metadata = { cube: true };
	const e = 4.4 * cell, [fx, ly, dz] = table.features;
	W.label(`${fx} →`, 0.36, W.C.ink, spin, new B.Vector3(-0.6, -e, -e), { billboard: true });
	W.label(`${ly} ↑`, 0.36, W.C.ink, spin, new B.Vector3(-e - 0.6, 0, -e), { billboard: true });
	W.label(`${dz} →`, 0.36, W.C.ink, spin, new B.Vector3(-e - 0.6, -e, 0), { billboard: true });
	// a box over the situations: an outline in amber
	const frame = B.MeshBuilder.CreateBox('box-outline', { size: 1 }, W.scene);
	frame.parent = spin; frame.isPickable = false; frame.visibility = 0.06;
	frame.material = W.mat('box-o', (c) => c.amber, 0.06, 0.6);
	frame.enableEdgesRendering(); frame.edgesWidth = 4; frame.edgesColor = new B.Color4(W.C.amber.r, W.C.amber.g, W.C.amber.b, 1);
	frame.setEnabled(false);
	const cube = { world, spin, mesh: box, frame, cell };
	cube.colour = (decisions, inside = () => true) => {
		const c = new Float32Array(n * 4);
		decisions.forEach((k, i) => {
			const col = W.C.cls[k]; const on = inside(i);
			const v = on ? col : B.Color3.Lerp(W.C.bg, col, 0.16);
			c.set([v.r, v.g, v.b, 1], i * 4);
		});
		box.thinInstanceSetBuffer('color', c, 4, true);
	};
	// box: [[lo, hi] …] in the inputs' own values (integers 0..7)
	cube.outline = (bx) => {
		if (!bx) { frame.setEnabled(false); return; }
		frame.setEnabled(true);
		const [f, l, d] = bx.map(([a, b2]) => [Number(a), Number(b2)]);
		frame.scaling.set((f[1] - f[0] + 1) * cell, (l[1] - l[0] + 1) * cell, (d[1] - d[0] + 1) * cell);
		frame.position.set(((f[0] + f[1]) / 2 - 3.5) * cell, ((l[0] + l[1]) / 2 - 3.5) * cell, ((d[0] + d[1]) / 2 - 3.5) * cell);
	};
	return cube;
}

/* the cube and a network beside it: side by side when the free space is wide, the cube above the network when it is
 * tall (a phone, a narrow window). The network's own drawing spans about x −1 … 9.5 and y 0 … 5.75 from its corner. */
export function pair(W) {
	// the room the panels leave (where it is going, so the pair never rearranges halfway through a panel's opening)
	const f = W.free(true), aspect = f.aspect;
	if (aspect >= 1.15) return { mode: 'row', cube: new B.Vector3(-5.45, 3.3, 0), net: new B.Vector3(-0.2, 0.42, 0), centre: [0, 3.3, 0], size: [19.5, 8], netC: [4.05, 3.3, 0], cubeC: [-5.45, 3.3, 0] };
	return { mode: 'stack', cube: new B.Vector3(0, 10.8, 0), net: new B.Vector3(-4.25, 0.42, 0), centre: [0, 7.1, 0], size: [11.5, 14.5], netC: [0, 3.3, 0], cubeC: [0, 10.8, 0] };
}
// a camera between the whole pair (k = 0) and one of them (k = 1)
// (the director's own zoom is left out when the two are stacked: the free space already shows both up close)
export function pairPose(W, lay, zoom, k, { alpha = [-1.6, -1.48], beta = [1.34, 1.36], director = false } = {}) {
	const z = zoom === 'cube' ? { t: lay.cubeC, s: [7.5, 7.5] } : { t: lay.netC, s: [11.5, 7.2] };
	if (director && lay.mode === 'stack') k = 0;
	const r0 = W.fitRadius(...lay.size), r1 = W.fitRadius(...z.s), l = (a, b) => a + (b - a) * k;
	return { alpha: l(alpha[0], alpha[1]), beta: l(beta[0], beta[1]), radius: l(r0, r1), target: lay.centre.map((v, i) => l(v, z.t[i])) };
}
