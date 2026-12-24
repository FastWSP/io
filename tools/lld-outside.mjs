// The sections of other works that fastwsp's design cites in words its renderer cannot tell by what stands just
// before them: tools/markdown.mjs keeps a § as words after NB, "their", "his", "her", "paper's" or a year with a comma,
// and in a column headed NB. Each is listed by the design's own words around it, and the work whose section it is, as
// the design names it; there the § stays words and does not link to the design's section of the same number. Some are
// words today only because the design has no section of their number; they are listed so that a section the design
// adds later does not take them. The build stops where a passage is no longer the design's, so each release's design
// is read again for these.
export const OUTSIDE = [
  // §6.6: the notebook's sections, in a column not headed NB
  ["NB §6.2, with §2.2", "the notebook"],
  // §6.18: the problem P4, in the notebook's §5
  ["P4 asks that a reading be the network's (§5)", "the notebook"],
  // §6.20
  ["merge of two Misra–Gries summaries, §2, Theorem 1", "Agarwal, Cormode, Huang, Phillips, Wei & Yi (2012)"],
  // §6.25: the stages of TextTiling, each under the paper's own number
  ["Hearst's block comparison (§5.2.1)", "Hearst (1997)"],
  ["**Smoothing** (§5.4)", "Hearst (1997)"],
  ["**Depth** (§5.3)", "Hearst (1997)"],
  ["**The cutoff** (§5.5)", "Hearst (1997)"],
  ["**Spacing** (§5.3)", "Hearst (1997)"],
  // §6.26
  ["which §3.5.1 notes changes no ranking", "Robertson & Zaragoza (2009)"],
  // §6.31
  ["[Artstein & Poesio (2008)](https://doi.org/10.1162/coli.07-034-R2), §2.4, set them out", "Artstein & Poesio (2008)"],
  ["Artstein & Poesio's worked example (§2.7", "Artstein & Poesio (2008)"],
  // §6.34
  ["compute PageRank (§2.6)", "Page, Brin, Motwani & Winograd (1998)"],
  ["a single page for a personalised PageRank (§6)", "Page, Brin, Motwani & Winograd (1998)"],
  ["take `d` near 0.85 (§2.1.1)", "Brin & Page (1998)"],
  ["for personalisation (§2.1.2)", "Brin & Page (1998)"],
  // §6.35
  ["`gain(A) = I(p, n) − E(A)` (§4)", "Quinlan (1986)"],
  ["`H = −Σ p log p` (§6, Theorem 2)", "Shannon (1948)"],
  ["Quinlan's split information `IV(A)` (§7)", "Quinlan (1986)"],
  ["Quinlan's Table 1 (§4)", "Quinlan (1986)"],
  // §6.38
  ["the same way (its §6.4.4)", "Kiss & Strunk (2006)"],
  // §6.40
  ["the paper's Figure 1, §4.2 and §4.3", "Kiss & Strunk (2006)"],
  ["both ways (its §6.4.1)", "Kiss & Strunk (2006)"],
  ["(its §4.3 and §6.4.6)", "Kiss & Strunk (2006)"],
  ["A third follows from §4.2 as it stands", "Kiss & Strunk (2006)"],
  // §6.42: the two RFCs' own sections
  ["[RFC 3629](https://www.rfc-editor.org/rfc/rfc3629) (§3)", "RFC 3629"],
  ["[RFC 2781](https://www.rfc-editor.org/rfc/rfc2781) (§2.1)", "RFC 2781"],
  ["RFC 3629's four examples (§7)", "RFC 3629"],
  ["RFC 2781's (§5)", "RFC 2781"],
  // §7.1 and §7.2: the notebook's sections, outside its columns
  ["The one exception is §14.4", "the notebook"],
  ["NB §3.3 (parity is one symmetric function) and §3.6 (hinges make all of them)", "the notebook"],
  ["NB §3.2 (gates) and §13.3 (a lookup table is the size to beat)", "the notebook"],
  // §7.4
  ["where Quinlan's §4 takes two", "Quinlan (1986)"],
];
