/* fastwsp.com lab: the systems. A block of the library that has its own place in the world: chosen (in the library, the
 * history, or by its beacon around the bench), it is built there, the camera flies to it, and the timeline, the knobs,
 * the maths and the code are its own until you go back to the bench.
 *
 * A system is a module with:
 *   id, codes (the blocks it shows; the first is its hero), phi (where it stands: an angle round the bench),
 *   ring? (its distance from the bench, when not the first ring's)
 *   name, who (for its beacon), headline [two parts], lede, idea, mode, dur, beats [{at, label, say}]
 *   starts {CODE: at}               where its film shows each block: named in the address or the library, it starts there
 *   enter(ctx, root, code, keep)   build under root (its own frame: the camera on -z looking toward +z, like the bench)
 *   exit(ctx)                      forget the meshes (root is disposed by the lab)
 *   apply(t, ctx)                  the play at t (returns early while ctx.touched: the knobs are the visitor's)
 *   pose(t, ctx)                   the director's shot at t, in the system's own frame
 *   poses {Name: (ctx) => pose}    the camera buttons, in its own frame
 *   knobs(ctx, box), maths(ctx), code(ctx)?, hover(p, ctx)?, tap(p, ctx)?, frame(dt, ctx)?, focus(ctx, code)?, probe()
 *   emblem(W, node)                a small likeness of it, for its beacon round the bench
 */
import dice from './dice.js';
import logic from './logic.js';
import parity from './parity.js';
import ledger from './ledger.js';
import curse from './curse.js';
import grow from './grow.js';
import scale from './scale.js';
import press from './press.js';
import gatehouse from './gatehouse.js';
import field from './field.js';
import lectern from './lectern.js';
import track from './track.js';
import socket from './socket.js';
import reading from './reading.js';

// the first ring (40 from the bench, a sixth of a turn apart), the second (64, between and behind it) and the third (88,
// begun with the reading room)
export const SYSTEMS = [logic, curse, dice, ledger, parity, scale, press, gatehouse, field, lectern, track, grow, socket, reading];
export const systemOf = (code) => SYSTEMS.find((s) => s.codes.includes(code)) || null;

// where a system stands: a ring round the bench, out of the bench's own shot (which looks along +z); a system may
// stand on the outer ring (ring), between and behind the first: eight places there, 38° apart, from 56° to 170° each side
export const RING = 40;
export function stageOf(s) {
	const B = window.BABYLON, R = s.ring || RING;
	return { pos: new B.Vector3(R * Math.sin(s.phi), 0, R * Math.cos(s.phi)), phi: s.phi };
}
// a pose in a system's own frame, in the world's: its root stands at the stage, turned by phi (its +z points outward,
// so its camera is between the bench and it, looking out into the open)
export function toWorld(s, p) {
	const st = stageOf(s), c = Math.cos(st.phi), sn = Math.sin(st.phi), [x, y, z] = p.target;
	return { alpha: p.alpha - st.phi, beta: p.beta, radius: p.radius, target: [st.pos.x + x * c + z * sn, y, st.pos.z - x * sn + z * c] };
}
