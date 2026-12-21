// The live runs (src/notebook/live.js and live-worker.js), their markup written once: each is set in the notebook by
// <!--live:NAME--> and on the page of each algorithm it is about (`on`), under "Watch it run". The page's script starts
// any run it finds, wherever it is set. tools/site.mjs puts the markup in before the laws, chips and maps are set.
import { CUTOFFS } from "../src/notebook/tiling.js";
import { SAMPLE as RULES } from "../src/notebook/rules.js";
import { FAULTS, BUDGET, LABELS } from "../src/notebook/repair.js";

// TextTiling's cutoffs, from the list its page and Worker use, the first chosen
const cutoffs = CUTOFFS.map((c, i) => `<label><input type="radio" name="tl-cut" value="${c.id}"${i ? "" : " checked"}> ${c.name}</label>`).join("");
// the repair run's faults, the first picked
const faults = FAULTS.map((f, i) => `<label><input type="radio" name="rp-fault" value="${f.id}"${i ? "" : " checked"}> ${f.name}</label>`).join("");

export const LIVE = {
  forward: {
    on: ["NET-SCALED", "NET-FORWARD", "NUM-FLOAT"],
    html: String.raw`	<h3>Forward passes: exact, in floats, and scaled to whole weights</h3>
	<!--tex:\operatorname{relu}(c\,z) = c\,\operatorname{relu}(z),\ c > 0 \qquad \operatorname{whole}(D\,x) = C \cdot \operatorname{net}(x) \qquad \sum_{x} \frac{\operatorname{whole}(D\,x)}{C} = \sum_{x} \operatorname{net}(x)-->
	<p class="live-law">Five networks of widths 16-64-64-16, each with its own kind of weight, over 1,000 points, timed three ways: in exact rationals, in floats, and scaled to whole weights. The law the run checks, above: a relu layer multiplied by <i>c</i> &gt; 0 gives <i>c</i> times its output, so the network scaled to whole weights gives <i>C</i> times the exact one at every point, and its outputs divided by <i>C</i>, summed over every point, equal the exact network's sum.</p>
	<p class="live-uses">It calls <!--uses:NET-VALUE NET-FORWARD NUM-FLOAT NET-SCALED NUM-RATIONAL--></p>
	<!--stack:NET-VALUE NET-FORWARD NUM-FLOAT NET-SCALED NUM-RATIONAL-->
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="forward">Run it</button><span class="live-status" role="status">Microseconds a point, the best of three passes.</span></p>
	<figure class="live-chart"><svg class="live-svg live-bars" role="img" aria-label="Microseconds a point for each kind of weight, exact, in floats and scaled"></svg><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><thead><tr><th scope="col">Kind of weight</th><th scope="col">Exact, µs</th><th scope="col">Float, µs</th><th scope="col">Scaled, µs</th><th scope="col">Exact ÷ scaled</th><th scope="col">Scaled sum</th></tr></thead><tbody></tbody></table></details>`,
  },
  stream: {
    on: ["DATA-COUNT-THEN-COMPILE"],
    html: String.raw`	<h3>A fold over a stream, a million points through the private file system</h3>
	<!--tex:c(x, k) = \#\{\, i \le n : x_i = x,\ y_i = k \,\} \qquad \operatorname{lookup}(x) = \operatorname{argmax}_{k}\, c(x, k) \qquad \text{memory} \propto \lvert \{\, x_i \,\} \rvert \le 512,\ \text{not } n-->
	<p class="live-law">The 512 points of the library's table D5, written once to OPFS as two blocks and read back 2,000 times, each batch added to one fold: 1,024,000 points. Every 100 batches the fold's own bytes go to OPFS, and at the end they are read back and must be the same fold. The law: a fold holds counts, not points, so its memory does not grow with the stream.</p>
	<p class="live-uses">It calls <!--uses:DATA-RULE-TABLE DATA-COUNT-THEN-COMPILE BLOCK-VALUE--></p>
	<!--stack:DATA-RULE-TABLE DATA-COUNT-THEN-COMPILE BLOCK-VALUE-->
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="stream">Run it</button><span class="live-status" role="status">The module's memory, drawn as the points go through.</span></p>
	<figure class="live-chart"><svg class="live-svg live-line" data-x="points folded" data-y="module memory, MiB" data-xmax="1024000" role="img" aria-label="The module's memory as the points are folded"></svg><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><tbody></tbody></table></details>`,
  },
  tables: {
    on: ["DATA-OBSERVED-TABLE"],
    html: String.raw`	<h3>Observed tables, growing</h3>
	<!--tex:m(n) \approx a + b\,n, \qquad b = \frac{\sum_i (n_i - \bar{n})(m_i - \bar{m})}{\sum_i (n_i - \bar{n})^2}-->
	<p class="live-law">One table of 250 up to 4,096 distinct inputs over a 64 × 64 domain, each in a Worker of its own, so the memory after it is what that table costs. The law: an observed table's rules never overlap, so its network has no priority layer, and what it costs grows in a line with its inputs, not with their square.</p>
	<p class="live-uses">It calls <!--uses:DATA-OBSERVED-TABLE--></p>
	<!--stack:DATA-OBSERVED-TABLE-->
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="tables">Run it</button><span class="live-status" role="status">The module's memory after each table.</span></p>
	<figure class="live-chart"><svg class="live-svg live-line" data-x="distinct inputs" data-y="module memory, MiB" data-xmax="4096" role="img" aria-label="The module's memory after each table, by its distinct inputs"></svg><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><thead><tr><th scope="col">Distinct inputs</th><th scope="col">Built in</th><th scope="col">Module memory</th><th scope="col">It grew by</th></tr></thead><tbody></tbody></table></details>`,
  },
  int8: {
    on: ["VEC-INT8"],
    html: String.raw`	<h3>Int8 vectors: an exact similarity, and the bound it keeps</h3>
	<!--tex:x \approx s\,q, \quad q \in \{-127, \dots, 127\}^d, \quad s = m\,2^e \qquad \operatorname{sim}(x, y) = s_x s_y\,(q_x \cdot q_y) \qquad \lvert x \cdot y - \operatorname{sim}(x, y) \rvert \le \beta \qquad \beta = s_x s_y\,\frac{2\lVert q_x \rVert_1 + 2\lVert q_y \rVert_1 + d}{4}-->
	<p class="live-law">A thousand pairs of vectors, two hundred each of 16 up to 4,096 dimensions, their values whole thousandths over 2<sup>10</sup> so that the true dot product is exact. fastwsp holds each vector as int8 codes and one scale, and gives each pair's similarity and its bound as exact fractions. The law the run checks, above: the true dot product lies within the bound, every time, compared in whole numbers.</p>
	<p class="live-uses">It calls <!--uses:VEC-INT8--></p>
	<!--stack:VEC-INT8-->
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="int8">Run it</button><span class="live-status" role="status">The error of each pair, as a share of its bound.</span></p>
	<figure class="live-chart"><svg class="live-svg live-bars" role="img" aria-label="The largest and the mean error, as a share of the bound, for each dimension"></svg><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><thead><tr><th scope="col">Dimensions</th><th scope="col">Pairs</th><th scope="col">Within the bound</th><th scope="col">Largest share</th><th scope="col">Mean share</th><th scope="col">A similarity takes</th></tr></thead><tbody></tbody></table></details>`,
  },
  lp: {
    on: ["LP-SIMPLEX"],
    html: String.raw`	<h3>A linear program, turned once round, every answer certified</h3>
	<!--tex:\max_{x} \; g \cdot x \quad \text{where} \quad a_r \cdot x \le \beta_r \qquad u \ge 0, \quad \sum_r u_r\, a_r = g \qquad g \cdot x^{\ast} = \sum_r u_r\, \beta_r-->
	<p class="live-law">Twelve rows a<sub>r</sub> · x ≤ β<sub>r</sub> in whole numbers fence a polygon, and the objective g turns once round it, a degree a step. Each of the 360 programs is solved exactly, and fastwsp hands back with its answer x a price u<sub>r</sub> ≥ 0 for each row. The law the run checks, above: the prices add the rows up to g, and price their bounds at the very value g · x reaches, so no point inside does better. The library checks each certificate, and this page checks it again in whole numbers.</p>
	<p class="live-uses">It calls <!--uses:LP-SIMPLEX--></p>
	<!--stack:LP-SIMPLEX-->
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="lp">Run it</button><span class="live-status" role="status">The best corner for each direction of g.</span></p>
	<figure class="live-chart"><svg class="live-svg live-plane" role="img" aria-label="The polygon the rows fence, the objective g as an arrow from 0, and the corner each direction of g chose"></svg><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><thead><tr><th scope="col">Corner x</th><th scope="col">Rows that meet</th><th scope="col">Directions</th><th scope="col">Certified</th></tr></thead><tbody></tbody></table></details>`,
  },
  perm: {
    on: ["STAT-PERMUTATION-TEST"],
    html: String.raw`	<h3>A permutation test, every arrangement dealt</h3>
	<!--tex:p = \frac{b + 1}{m + 1} \qquad b = \#\{\, k \le m : T(\sigma_k) \ge T_{\text{obs}} \,\} \qquad m = 6!\cdot 6! - 1 = 518\,399-->
	<p class="live-law">Twelve plants in two beds of six, and in each bed three had a new feed (the numbers are made up). If the feed did nothing, any three plants of a bed could as well have had it. The run deals every way to relabel the plants within their beds, and counts the new feed's total for each into the histogram as it comes. The law it checks, above: p is the share of arrangements whose total is as large as the observed, or larger, counted as Phipson and Smyth (2010) count it, so that it is never 0. fastwsp gives p as an exact fraction, and this page counts it again.</p>
	<p class="live-uses">It calls <!--uses:STAT-PERMUTATION-TEST--></p>
	<!--stack:STAT-PERMUTATION-TEST-->
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="perm">Run it</button><span class="live-status" role="status">The new feed's total, in every arrangement.</span></p>
	<figure class="live-chart"><svg class="live-svg" role="img" aria-label="A histogram of the new feed's total over every arrangement, the observed total marked"></svg><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><tbody></tbody></table></details>`,
  },
  tiling: {
    on: ["LEX-TEXTTILING", "LEX-TEXTTILING-DEPTH", "STAT-PK", "STAT-WINDOWDIFF"],
    html: String.raw`	<h3>A text cut where its subject changes</h3>
	<!--tex:s_i = \Bigl\lfloor 2^{16} \cos(L_i, R_i) \Bigr\rfloor \qquad d_i = (s_l - s_i) + (s_r - s_i) \qquad d_i > \bar{d} - c\,\sigma-->
	<p class="live-law">Four short passages, on bread, the tide, bees and a dry stone wall, run together with nothing to mark where one ends. TextTiling (Hearst, 1997) cuts the words into sequences of 20, and at each gap between two sequences takes the cosine of the word counts of the six sequences before it and the six after: where the subject changes, the words change, and the cosine falls. fastwsp gives each cosine as a whole number, at 2<sup>16</sup> and floored, then smooths the scores, measures how deep a valley each gap lies in, and cuts the text at the valleys deeper than the cutoff. Then it scores the cuts against the three real seams with Pk and WindowDiff (Pevzner and Hearst, 2002): a probe of a few sequences slides along the text, and each probe whose two ends the cuts and the seams disagree about counts against them, Pk when one puts a boundary between the ends and the other none, WindowDiff when they put different numbers. This page counts each cosine again against its floor, smooths, measures and cuts again itself, in exact fractions, and counts every probe again.</p>
	<p class="live-uses">It calls <!--uses:LEX-TEXTTILING LEX-TEXTTILING-DEPTH NUM-COS-FIXED STAT-PK STAT-WINDOWDIFF--></p>
	<!--stack:LEX-TEXTTILING LEX-TEXTTILING-DEPTH NUM-COS-FIXED STAT-PK STAT-WINDOWDIFF-->
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="tiling">Run it</button><span class="live-status" role="status">Each gap's score, and where the text is cut.</span></p>
	<fieldset class="tl-cut"><legend>Cut where a valley is deeper than the cutoff</legend>${cutoffs}</fieldset>
	<figure class="live-chart"><svg class="live-svg" role="img" aria-label="Each gap's cosine along the text, the smoothed scores as a line, and where the text is cut"></svg><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<div class="tl-text" tabindex="0" role="region" aria-label="The text, the blocks being compared lit, and its cuts marked"></div>
	<details class="tl-own"><summary>Tile a text of your own</summary><label class="tl-own-k" for="tl-own-text">Paste or write a text of a few hundred words or more, on more than one subject</label><textarea id="tl-own-text" rows="6" maxlength="200000" spellcheck="false"></textarea><p class="live-act"><button type="button" class="btn ghost tl-go">Tile it</button><span class="tl-note">Common English words are left out of the counts, and a plural's final s; nothing leaves your browser.</span></p></details>
	<details class="live-table"><summary>The numbers</summary><table><thead><tr><th scope="col">Gap</th><th scope="col">After word</th><th scope="col">Cosine</th><th scope="col">Smoothed</th><th scope="col">Depth</th><th scope="col">Cut</th></tr></thead><tbody></tbody></table></details>`,
  },
  bounds: {
    on: ["BOUND-INTERVAL", "BOUND-LINEAR-RELAXATION", "BOUND-BRANCH-AND-BOUND"],
    html: String.raw`	<h3>A network bounded on a box, three ways, as the box grows</h3>
	<!--tex:l_{\text{int}} \le l_{\text{lin}} \le \min_{x \in B} y(x) \qquad \max_{x \in B} y(x) \le u_{\text{lin}} \le u_{\text{int}}-->
	<p class="live-law">A small network, compiled from rule table D6 in whole numbers, reads a point of a 16 by 16 square and says yes or no; the map shows what it says at every point. A box B grows from the point (8, 4) by a half each side at a time, to a radius of 8, stopping at the square's edge where it would leave it, and at each size fastwsp bounds the output yes over every point of the box three ways: by intervals, the quickest and the loosest; by linear relaxation, tighter; and exactly, by branch and bound, which hands back for each end a certificate and the point that reaches it. The law, above: the three ranges sit one inside the next, the lower bounds below the least of yes and the upper bounds above its most. This page checks it in exact fractions at every size, has each certificate verified, runs the network at each certificate's point to see the exact bound come out, and works out the box from its radius to see that point inside it.</p>
	<p class="live-uses">It calls <!--uses:DATA-RULE-TABLE NET-FORWARD BOUND-INTERVAL BOUND-LINEAR-RELAXATION BOUND-BRANCH-AND-BOUND--></p>
	<!--stack:DATA-RULE-TABLE NET-FORWARD BOUND-INTERVAL BOUND-LINEAR-RELAXATION BOUND-BRANCH-AND-BOUND-->
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="bounds">Run it</button><span class="live-status" role="status">Three ranges for yes, at each size of the box.</span></p>
	<figure class="live-chart"><div class="bd-pair"><svg class="live-svg bd-map" role="img" aria-label="What the network says at each point of the square, the point (8, 4) the box grows from, the box, and the points where yes is least and most"></svg><svg class="live-svg bd-funnel" role="img" aria-label="The range of yes over the box by intervals, by linear relaxation and exactly, as the box grows"></svg></div><p class="bd-key"><span><i class="k-yes"></i>says yes</span><span><i class="k-no"></i>says no</span><span><i class="k-centre"></i>the point (8, 4)</span><span><i class="k-box"></i>the box</span><span><i class="k-cut"></i>cut at the square's edge</span><span><i class="k-hi"></i>yes at its most</span><span><i class="k-lo"></i>at its least</span></p><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><thead><tr><th scope="col">Radius</th><th scope="col">Box</th><th scope="col">Intervals</th><th scope="col">Linear</th><th scope="col">Exact</th><th scope="col">Leaves</th><th scope="col">Checked</th></tr></thead><tbody></tbody></table></details>`,
  },
  grow: {
    on: ["GROW-SILENT-UNIT", "GROW-NET2WIDER", "GROW-NET2DEEPER", "SHRINK-SILENT", "SHRINK-MERGE", "SHRINK-IDENTITY"],
    html: String.raw`	<h3>A network grown three ways and shrunk back, its function never moving</h3>
	<!--tex:f_{\text{grown}}(x) = f(x) \ \text{at every } x \qquad \operatorname{shrink}\bigl(\operatorname{grow}(\theta)\bigr) = \theta-->
	<p class="live-law">The network compiled from rule table D6 is grown three ways that keep what it computes, as Net2Net (Chen, Goodfellow and Shlens, 2015) grows a network: a unit nobody listens to, a unit split in two that each send half, and an identity layer. Then fastwsp's shrinking laws run the same three ways backwards. At every step fastwsp says whether the network gives the first one's outputs at every point of the 16 by 16 square, and this page runs every network itself over all 256 points, in exact fractions. Growth appends last and shrinking keeps the lower index, so shrinking what growth added should give back the very network it grew from, weight for weight: the page compares the two texts.</p>
	<p class="live-uses">It calls <!--uses:DATA-RULE-TABLE GROW-SILENT-UNIT GROW-NET2WIDER GROW-NET2DEEPER SHRINK-IDENTITY SHRINK-MERGE SHRINK-SILENT TABLE-SAME-FUNCTION COUNT-PARAMS--></p>
	<!--stack:DATA-RULE-TABLE GROW-SILENT-UNIT GROW-NET2WIDER GROW-NET2DEEPER SHRINK-IDENTITY SHRINK-MERGE SHRINK-SILENT TABLE-SAME-FUNCTION COUNT-PARAMS-->
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="grow">Run it</button><span class="live-status" role="status">Seven networks, one function.</span></p>
	<div class="gr-steps" role="group" aria-label="The steps: point at one to see its network"></div>
	<figure class="live-chart"><svg class="live-svg gr-net" role="img" aria-label="The network at the step shown: its units by layer and its weights as lines, what the step added or changed lit"></svg><p class="bd-key gr-key"><span><i class="k-pos"></i>a positive weight</span><span><i class="k-neg"></i>a negative one</span><span><i class="k-zero"></i>0, to a unit nobody listens to</span><span><i class="k-lit"></i>what the step added or changed</span></p><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><thead><tr><th scope="col">Step</th><th scope="col">Widths and activations</th><th scope="col">Parameters</th><th scope="col">Outputs, by fastwsp and at the page's 256 points</th><th scope="col">The first network again</th></tr></thead><tbody></tbody></table></details>`,
  },
  sym: {
    on: ["SYM-PERMUTE", "SYM-RESCALE", "SYM-COPY", "SYM-CANONICAL"],
    html: String.raw`	<h3>A network moved by its symmetries, by hand and at random, and brought back to one form</h3>
	<!--tex:\operatorname{relu}(c\,z) = c\,\operatorname{relu}(z) \ \ (c > 0) \qquad \operatorname{canonical}(g \cdot \theta) = \operatorname{canonical}(\theta)-->
	<p class="live-law">The network compiled from rule table D6 is moved three times by hand, each move one a relu network cannot notice: L1's units put in the reverse order; one unit's weights and bias scaled by 3 and the next layer's weight from it by 1/3, since relu(c z) = c relu(z) for any c above 0; and L2's one unit scaled by 1/2, the weights from it doubled. Then fastwsp makes a symmetric copy of the start at random, every hidden layer's units reordered and each scaled, and brings the copy to its canonical form, each unit scaled to whole numbers with no common factor and the units put in order. At every step fastwsp says whether the network gives the start's outputs at every point of the 16 by 16 square and whether its canonical form is the start's, and this page runs every network itself over all 256 points, in exact fractions, and counts the weights that moved. The copy's canonical form should be the start's, to the character.</p>
	<p class="live-uses">It calls <!--uses:DATA-RULE-TABLE SYM-PERMUTE SYM-RESCALE SYM-COPY SYM-CANONICAL TABLE-SAME-FUNCTION COUNT-EDIT--></p>
	<!--stack:DATA-RULE-TABLE SYM-PERMUTE SYM-RESCALE SYM-COPY SYM-CANONICAL TABLE-SAME-FUNCTION COUNT-EDIT-->
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="sym">Run it</button><span class="live-status" role="status">Six networks, one function, one form.</span></p>
	<div class="gr-steps" role="group" aria-label="The steps, each with the weights other than the start's: point at one to see its network"></div>
	<figure class="live-chart"><svg class="live-svg gr-net" role="img" aria-label="The network at the step shown: its units by layer and its weights as lines, what the step moved lit"></svg><p class="bd-key gr-key"><span><i class="k-pos"></i>a positive weight</span><span><i class="k-neg"></i>a negative one</span><span><i class="k-lit"></i>a weight the step moved</span><span><i class="k-ring"></i>a unit whose bias it moved</span></p><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><thead><tr><th scope="col">Step</th><th scope="col">Weights other than the start's</th><th scope="col">Outputs, by fastwsp and at the page's 256 points</th><th scope="col">Canonical form</th></tr></thead><tbody></tbody></table></details>`,
  },
  rules: {
    on: ["BUILD-DECISION-LIST"],
    html: String.raw`	<h3>A rule list of your own, compiled to a network that decides as it does</h3>
	<!--tex:[\,s \ge 0\,] = \operatorname{relu}(s + 1) - \operatorname{relu}(s) \qquad y_j = \sum_{i} 2^{\,r-i+1}\, [\,a_i = j\,]\, u_i + [\,j = d\,]-->
	<p class="live-law">Write a decision list (Rivest, 1987) over two inputs, x1 and x2, each a whole number from 0 to 15: one rule a line, its comparisons joined by and, an arrow, and an action from 0 to 3. The first rule whose comparisons all hold answers, and otherwise names the answer where none does. fastwsp compiles the list into a network of whole numbers: each comparison a · x ≥ c becomes the two halves of a step in s = a · x − c, each rule an AND of its steps, and the output weighs the first rule that holds above every rule after it. Laid out a second way, layered, a priority layer lets only the first rule through. Your browser compiles both, in a Worker, and this page decides the list itself at all 256 points of the square and holds both networks to it, point by point.</p>
	<p class="live-uses">It calls <!--uses:BUILD-DECISION-LIST NET-FORWARD COUNT-PARAMS--></p>
	<!--stack:BUILD-DECISION-LIST NET-FORWARD COUNT-PARAMS-->
	<label class="rl-own"><span>The rule list: x1 and x2 from 0 to 15, actions 0 to 3, at most eight rules</span><textarea class="rl-text" rows="5" maxlength="2000" spellcheck="false" autocapitalize="off" autocomplete="off">${RULES.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</textarea></label>
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="rules">Compile it</button><span class="live-status" role="status">The list, two networks, 256 points.</span></p>
	<figure class="live-chart"><div class="rl-figs"><svg class="live-svg rl-map" role="img" aria-label="The square of x1 and x2, each point shaded by the action the weighted network decides there, crossed where it differs from the list; with focus, the arrow keys read it a point at a time"></svg><svg class="live-svg gr-net" role="img" aria-label="The weighted network: its units by layer and its weights as lines"></svg></div><p class="bd-key rl-key"><span><i class="k-a0"></i>action 0</span><span><i class="k-a1"></i>1</span><span><i class="k-a2"></i>2</span><span><i class="k-a3"></i>3</span><span><i class="k-pos"></i>a positive weight</span><span><i class="k-neg"></i>a negative one</span></p><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><thead><tr><th scope="col">Layout</th><th scope="col">Widths and activations</th><th scope="col">Parameters</th><th scope="col">Decides as the list does</th></tr></thead><tbody></tbody></table></details>`,
  },
  repair: {
    on: ["FAULT-VARAM", "FAULT-INVISIBLE", "REPAIR-VISIBLE", "REPAIR-INVISIBLE", "REPAIR-BY-READING", "ARM-NO-EDIT", "ARM-PLACEBO", "ARM-MAJORITY", "ARM-RANDOM-SEARCH", "ARM-TRAINED", "ARM-REFERENCE", "ORACLE-HOST", "ORACLE-BUDGET", "STAT-GAINS"],
    html: String.raw`	<h3>A broken network, and nine ways to mend it</h3>
	<!--tex:s = \frac{\#\{\, x \in H : \operatorname{decide}(x) = \operatorname{rule}(x) \,\}}{\lvert H \rvert} \qquad R = \frac{s_{\text{after}} - s_{\text{before}}}{s_{\text{ceiling}} - s_{\text{before}}}-->
	<p class="live-law">A delivery van's rule, table D5: from its fuel, its load and the distance, each 0 to 7, it waits, refuels or delivers. fastwsp compiles the rule to a network of whole numbers and plants a fault in it, one of five. Then nine ways try to mend it. Three read the rule the network should keep: by structure, by swapping two outputs or two inputs back, and by reading the network back as rules. Six are the host's arms, which never read it: no edit; a placebo, two weights changed at random; the majority answer everywhere; random search, with ${BUDGET} calls to the host; the same shape trained on ${LABELS} labelled points; and the healthy network itself, the ceiling. The host scores every result on H, the 130 situations it holds back from all of them: its score s is the share of H where the network decides as the rule does, and its recovery R, above, is how much of the way from where a network started to the ceiling it went. This page decides the rule itself at all 512 situations, runs every network by its own exact forward pass, and counts each held-out score and each recovery again.</p>
	<p class="live-uses">It calls <!--uses:DATA-RULE-TABLE DATA-SPLIT FAULT-VARAM FAULT-INVISIBLE REPAIR-VISIBLE REPAIR-INVISIBLE REPAIR-BY-READING ORACLE-HOST ORACLE-BUDGET ARM-NO-EDIT ARM-PLACEBO ARM-MAJORITY ARM-RANDOM-SEARCH ARM-TRAINED ARM-REFERENCE STAT-GAINS EDIT-DIFF NET-FORWARD--></p>
	<!--stack:DATA-RULE-TABLE DATA-SPLIT FAULT-VARAM FAULT-INVISIBLE REPAIR-VISIBLE REPAIR-INVISIBLE REPAIR-BY-READING ORACLE-HOST ORACLE-BUDGET ARM-NO-EDIT ARM-PLACEBO ARM-MAJORITY ARM-RANDOM-SEARCH ARM-TRAINED ARM-REFERENCE STAT-GAINS EDIT-DIFF NET-FORWARD-->
	<fieldset class="tl-cut rp-fault"><legend>The fault planted</legend>${faults}</fieldset>
	<p class="live-act"><button type="button" class="btn ghost live-go" data-run="repair">Run it</button><span class="live-status" role="status">Five faults, nine ways each, 512 situations.</span></p>
	<div class="gr-steps" role="group" aria-label="The fault and the nine ways, each with the situations where it decides as the rules do: point at one to see its map"></div>
	<figure class="live-chart"><svg class="live-svg rp-map" role="img" aria-label="The 512 situations as eight squares, one a load, fuel from left to right and distance from the bottom up, each shaded by what the network shown decides and crossed where that is not the rules' answer; with focus, the arrow keys move along fuel and distance, and Page Up and Page Down from one load to the next"></svg><p class="bd-key"><span><i class="k-a0"></i>wait</span><span><i class="k-a1"></i>refuel</span><span><i class="k-a2"></i>deliver</span><span><i class="k-miss"></i>not the rules' answer</span><span>in each square, fuel → and distance ↑</span></p><svg class="live-svg live-bars rp-bars" role="img" aria-label="For the fault picked and each way to mend it, the situations of 512 where it decides as the rules do"></svg><figcaption class="live-read" aria-live="polite"></figcaption></figure>
	<details class="live-table"><summary>The numbers</summary><table><thead><tr><th scope="col">Way</th><th scope="col">What it changed</th><th scope="col">Right of 512</th><th scope="col">Held out, before → after</th><th scope="col">Recovery</th><th scope="col">Calls</th></tr></thead><tbody></tbody></table></details>`,
  },
};
