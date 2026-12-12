/* fastwsp.com: reading the library's capability index (registry.json, from fastwsp.registry at build time). */

// the year a block was first worked out: the earliest year its credit names; null for a block written for fastwsp
export const yearOf = (c) => { const ys = (c.credit.match(/\b(19|20)\d\d\b/g) || []).map(Number); return ys.length ? Math.min(...ys) : null; };
// where it comes from: research before 2026, a paper of 2026, or written for fastwsp (no credit)
export const originOf = (c) => (!c.credit ? 'fastwsp' : yearOf(c) >= 2026 ? 'paper' : 'research');
// the years a list of blocks spans, as a reader says them: one year, or the first and the last with a dash between
export const yearSpan = (ys) => { const a = Math.min(...ys), b = Math.max(...ys); return a === b ? String(a) : `${a}–${b}`; };
// the notebook's places: 11.3 is a section, P2 a problem, ext 15.1 an extension's section
export const anchorText = (a) => a.split(', ').map((x) => x.replace(/^ext /, 'extension ').replace(/(^|\s)(\d[\d.]*)/, '$1§$2').replace(/(^|\s)P(\d)/, '$1problem P$2')).join(', ');
// solid: exact or certified (a failure is a bug); hollow: not yet fully fixed (below 80, the studio's line)
export const solid = (c) => c.cds >= 80;
// what each part's points stand for, and what each band means (the library's SPEC §4.1 and §4.2)
export const LEVELS = {
	g: { 40: 'exact', 32: 'certified', 24: 'bounded', 12: 'seeded', 0: 'open' },
	k: { 25: 'an independent check', 18: 'exhaustive', 10: 'statistical', 0: 'no check' },
	c: { 20: 'linear', 15: 'polynomial', 8: 'exponential in one small parameter', 0: 'no cost law' },
	s: { 15: 'every feed-forward network', 10: 'a declared subclass', 5: 'one construction family', 0: 'one convention' },
};
export const BAND_MEANS = {
	Law: 'exact, cheap and general; a failure is a bug', Proof: 'exact or certified, but costlier or narrower', Bound: 'guaranteed within a declared error or class',
	Trial: 'judged across seeds and repeats', Frontier: 'an interface; the content belongs to whoever plugs in',
};
