// What a pointer points at, for every page that reads out the thing under it.
//
// A thing is pointed at by the pointer's own act: a move onto it or over it, a finger's touch, or a turn of the
// pointer's wheel that brings the thing under it. When a page moves under a pointer at rest for any other reason (a key
// that scrolls it, the focus going to a thing out of view, a drawing made again), the browser tells of the thing that
// came under the pointer as if the pointer had gone there, at the place the pointer already was. That is no pointing,
// and a line read out, which a visitor at the keys may be listening to, must not be taken over by it. Nor is the first
// a page hears of a pointer a move: it says where the pointer is.
let was = null, now = null;                         // where the pointer was before the event being told, and where it is
let turned = false;                                 // the last a visitor did was turn the pointer's wheel
const changed = () => was !== null && (was[0] !== now[0] || was[1] !== now[1]);
for (const type of ["pointerover", "pointermove"]) addEventListener(type, (e) => { was = now; now = [e.clientX, e.clientY]; if (changed()) turned = false; }, true);
addEventListener("wheel", () => { turned = true; }, { capture: true, passive: true });
for (const type of ["keydown", "pointerdown"]) addEventListener(type, () => { turned = false; }, true);
const acted = (e) => e.pointerType === "touch" || changed() || turned;
let on = null;                                      // the thing the pointer has been told to be on: one pointer, one thing

// `act` is told of a thing of `where` that matches `sel` once the pointer has come to it by its own act: as it comes
// onto the thing, or at its first move over a thing the page had brought under it. Places given here do not lie one
// inside another.
export function pointed(where, sel, act) {
  const tell = (e) => {
    const at = e.target.closest?.(sel) ?? null;
    if (acted(e)) { if (at && at !== on) act(at); on = at; }
    else if (e.type === "pointerover") on = null;   // another thing lies under the pointer now, and was not pointed at
  };
  where.addEventListener("pointerover", tell);
  where.addEventListener("pointermove", tell);
  where.addEventListener("pointerleave", () => { on = null; });
}
