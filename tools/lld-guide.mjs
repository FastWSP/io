// fastwsp.com: the guide around fastwsp's design, in this site's own words: for each chapter of FASTWSP-SPEC-LLD.md
// and each of §6's hard parts, what it answers, why it is built that way, and where on this site it can be seen at
// work. The design's own words follow on each page unchanged; this only leads into them. Each § and each address here is checked by the site's
// tests: a section the design no longer has, or a page the site no longer builds, fails the build. A chapter's title
// here is what its page is called to a search engine and a link preview, in the words someone looking for it would
// use; its heading on the page stays the design's own. A part of §6 is called by its own title, which names its subject,
// unless that is too long for a search result to show whole, where the guide names the same subject in fewer words.
export const GUIDE = {
  "0": {
    title: "fastwsp in brief: one Rust crate, three languages, seven strata",
    asks: "What is fastwsp, in one page?",
    why: "Everything later in the design is a closer look at something named here: one Rust crate that does the work, a Python package and an npm package that only carry calls into it, seven strata that each use only the ones before them, and a score for how much of each algorithm's result the mathematics fixes. Read it first, and come back to it as a map.",
    see: [["/", "the home page, where every algorithm's example runs again in your browser"], ["/algorithms/", "all the algorithms, by stratum"]],
  },
  "1": {
    title: "What fastwsp is, and what it refuses to be",
    asks: "What does fastwsp take on, and what does it refuse to?",
    why: "fastwsp is its notebook's mathematics and harness made into a library, and most of its character comes from what it leaves out: no dependency, no gradient code in the core, no plots, never a client for a language model, no threads, a vocabulary only as data handed in, and never code it is given to run. Each refusal is a decision the notebook left open, made once, here.",
    see: [["/notebook/", "the notebook, its checks run in your browser"]],
  },
  "2": {
    title: "The fourteen laws every part of fastwsp keeps",
    asks: "Which rules does every part of the library keep?",
    why: "Fourteen laws, each with the test or the compiler that holds it: Rust does the work and the other languages only carry calls; exact arithmetic comes first and refuses what it cannot compute exactly; one seed fixes every random choice; no public function panics. They are why the same call prints the same thing in Rust, Python and JavaScript.",
    see: [["/", "the home page, where each example's output is compared across the three languages"]],
  },
  "3": {
    title: "How fastwsp names and arranges its algorithms",
    asks: "How are the algorithms named and arranged?",
    why: "Seven strata, each answering one question and using only the strata before it, so that the library reads from numbers and networks up to hosting a programmer. Every algorithm has a code of the form MODULE-NAME, which this site uses in every address.",
    see: [["/algorithms/", "the algorithms, by stratum"]],
  },
  "4": {
    title: "The Core Determinism Score: what mathematics fixes",
    asks: "How much of each algorithm's result is fixed by mathematics?",
    why: "The score adds four parts: what the output guarantees, how a second party can confirm it, how its cost grows, and how wide a class of networks it holds for. Its bands, from Law to Frontier, say where an algorithm stands. Each score was given twice, the second independently of the first save where the library's index marks it exposed, and every disagreement is published with how it was settled.",
    see: [["/wspds/", "every algorithm's score, its method and its record by release (published here as WSPDS)"]],
  },
  "5": {
    title: "The capability index: every algorithm and its score",
    asks: "What is in the library, and how does each part rest on the others?",
    why: "The index lists every capability with its entry points and its score, stratum by stratum. Its last section keeps four relations apart, and the one that matters for trust, resting on, gives every algorithm a level: a wrong algorithm can make wrong only those above it.",
    see: [["/algorithms/?order=level", "the algorithms by level"], ["/notebook/scaffold/", "the laws that hold the stack together, run again in your browser"]],
  },
  "6": {
    title: "", // counted below, from the parts the guide opens
    asks: "How are the hard parts built?",
    why: "Where an equation alone does not settle the implementation, a part of this chapter does: exact numbers, the network and its text, compilers, bounds, the oracle and its ledger, the socket a programmer plugs into, the statistics of a run. Each part opens here with a map of how the algorithms it designs stack, and each algorithm it names links to its page.",
    see: [["/notebook/#live", "the notebook's live runs, each the work of one or more of these parts"]],
  },
  "7": {
    title: "Coverage: from the notebook to the library",
    asks: "Where did each part of the notebook go?",
    why: "Every chapter of the notebook lands in at least one capability. This chapter accounts for each one, for the extensions derived from it, for what fastwsp deliberately leaves out, and for the published methods the algorithms compute, as published or with a departure named.",
    see: [["/people/", "the people whose published work the algorithms rest on"]],
  },
  "8": {
    title: "The road to 1.0: how fastwsp versions itself",
    asks: "How does fastwsp version itself?",
    why: "Until 1.0.0 a change to the API is a new minor version and a patch only adds and fixes; what a freeze would lock in was changed first. Each release goes through the same pipeline: written in the changelog, built and attested once, then published unchanged.",
    see: [["/wspds/#releases", "the record of the scores, release by release"]],
  },
  "9": {
    title: "Conformance: one result in Rust, Python and JavaScript",
    asks: "How is it checked?",
    why: "The notebook's checks are ported one for one to tests inside the library; tests across the libraries hold Rust, Python and JavaScript to the same results; every release is built and attested once; and the timing and memory runs measure one fixed workload the same way in each language, so that each release shows whether fastwsp got faster, slower or bigger.",
    see: [["/notebook/", "the notebook's checks, run in your browser"], ["/", "the home page, where every example is checked against what Node printed"]],
  },
  "10": {
    title: "Open questions: what research still has to answer",
    asks: "What is still open?",
    why: "The questions that research still has to answer, none of which touches a name or a type, and the ones 0.5.0 decided.",
    see: [],
  },
  "11": {
    title: "fastwsp's documents, and what keeps each one true",
    asks: "Which document says what, and what keeps each true?",
    why: "Each document has one job, from the registry that is the authority on what exists to the changelog, and each is kept true by a named test or by review. This design is one of them; this site reads it at the release it pins.",
    see: [["/notebook/scaffold/", "the second notebook, one of the documents it names"]],
  },
  // §6, the hard parts, one by one: what each answers, and how it is built, in a few lines
  "6.1": {
    asks: "How does fastwsp compute with numbers it can trust?",
    why: "Three kinds of number share one interface, so every network algorithm is written once. Exact fractions never round, and refuse to overflow rather than wrap. Floats compute tanh inside the crate, so every platform gets the same bits. Intervals step their ends outward after every sum and product, so the true value is always inside. The float pass carries a proven error bound, which is 0 on networks of small whole numbers.",
    see: [["/algorithms/num-float/#run", "a network run exactly, in floats and scaled, in your browser"], ["/algorithms/num-rational/#code", "exact fractions, at a button"]],
  },
  "6.2": {
    asks: "What is a network, how is it written as text, and how is it edited?",
    why: "A network is a list of named layers, and a weight is found by its layer's name and its place, never by a position in a flat list, so growing a network renumbers nothing. Its text is the notebook's grammar, character for character, and reading what was written gives back the same network. Here too are the rules every score relies on: a tie goes to the lowest index, a decision may abstain below a margin, the gates refuse a candidate before it is scored, and a network scaled to whole numbers runs its exact fractions at integer speed.",
    see: [["/algorithms/net-scaled/#run", "exact fractions at integer speed, in your browser"]],
  },
  "6.3": {
    asks: "When are two networks the same network, rearranged?",
    why: "A network's hidden units can be reordered, a ReLU unit scaled by a positive number and a tanh unit's sign flipped, all without changing what it computes. The canonical form undoes the three, front to back, so networks related by these moves come out identical, and a reader always has one form to read. It refuses a network it cannot give one form, such as one with a unit whose row is zero, and it does not claim that every two networks computing one function share a form.",
    see: [["/algorithms/sym-canonical/#run", "a network moved by its symmetries and brought back to one form, live"]],
  },
  "6.4": {
    asks: "How does a list of rules become a network, and back?",
    why: "One type, the rule list, is both what the compiler takes and what every reader gives back, in the notebook's form: whole-number comparisons, the first rule that holds wins, and nothing in it is run. The compiler knows the network's size before it builds it and checks it after, and refuses anything outside the form. Its small weights are held a byte each, and a list whose rules never overlap needs no priority layer, so an observed table's network grows with its distinct inputs, not their square. Symmetric functions and truth tables have builders of their own.",
    see: [["/#rules", "your own rules made into a network, on the home page"], ["/algorithms/build-decision-list/#run", "a rule list compiled two ways, each held to the list at every point"]],
  },
  "6.5": {
    asks: "What can a network output anywhere in a box of inputs, proven?",
    why: "Three bounds, each tighter and costlier than the last: intervals carried through the network; a linear relaxation of each ReLU that may or may not fire; and branch and bound, which splits units until each piece is linear, and gives its exact maximum with a certificate an independent checker verifies. The intervals also prove a unit dead or always active, which shrinking needs, and decision safety carries the notebook's rounding bound through the layers, to prove a decision survives the rounding of every weight.",
    see: [["/algorithms/bound-branch-and-bound/#run", "a network bounded on a growing box three ways, the ranges nested, every certificate checked"]],
  },
  "6.6": {
    asks: "How is what growth added taken away again?",
    why: "Each way to grow a network without changing its function has an inverse here: a silent unit removed, a unit that repeats an earlier one, scaled, merged into it, an identity layer taken out, an input nobody listens to dropped. All are exact everywhere but one: removing units that never fire holds only on the domain where they were proven dead. Shrinking keeps the lower index, so it gives back the network growth started from, weight for weight and name for name.",
    see: [["/algorithms/shrink-merge/#run", "a network grown three ways and shrunk back, live"]],
  },
  "6.7": {
    asks: "Can any ReLU network be read back as rules?",
    why: "The notebook's readers read only networks its compiler wrote. The general reader takes any ReLU network on a finite grid: it puts it in canonical form and shrinks it, tries a reading by structure, and otherwise searches rule lists built from the network's own steps, smallest first, up to a cap. Every answer agrees with the network at every point; when nothing within the cap does, it answers that there is no rule, the right answer for random weights. A second search finds the smallest reading in a declared class, and never claims a size it has not proved.",
    see: [["/algorithms/read-general/#code", "the general reader, at a button"]],
  },
  "6.8": {
    asks: "How is a broken network repaired with nobody reasoning?",
    why: "A fault is invisible when it leaves the weights' values as they were, only moved, as swapped outputs or mirrored inputs do. Three repairs take the faulty network, the specification as rules, and the domain it holds on: one for a fault that shows, one that tries each swap in turn, and one that reads the network. Each agrees with the specification at every point or says it cannot repair, and all three are judged as arms beside the others, under one protocol.",
    see: [["/algorithms/repair-invisible/#playground", "an invisible fault repaired, in the lab"]],
  },
  "6.9": {
    asks: "How is a programmer scored without seeing what it is scored on?",
    why: "The host owns a table's three parts, and the programmer only ever holds a handle that reaches the aim part: the separation is the type system's, not a matter of care. A budget limits the scored calls, and the report part is read once, at the end. One seed fixes every random choice through named streams, so a new consumer moves no other's draws, and each step of a session goes into an append-only ledger chained by SHA-256, computed in the crate, which a replay reads back and in which tampering shows.",
    see: [["/algorithms/ledger-hash-chain/#playground", "the ledger's hash chain, in a place of its own"], ["/algorithms/oracle-budget/#playground", "the budget, in a playground"]],
  },
  "6.10": {
    asks: "How does a programmer plug in, and how do Python and JavaScript reach the crate?",
    why: "A programmer sees a problem's Given and Find, never how it is scored, and the library never calls it: the caller drives each session step by step, and may await an answer however it likes. Six sockets fix the setting, not the programmer, from one answer with no feedback to a budget of scored calls. The Python and npm packages carry every call into the one Rust crate with no logic of their own, and a refusal reaches Python as an exception of the same name, with its fields.",
    see: [["/#three", "one answer in three languages, checked in your browser"], ["/algorithms/socket-programmer/#playground", "the socket, in a playground"]],
  },
  "6.11": {
    asks: "Where do the data and the faults come from?",
    why: "A table is built whole from its rule, not drawn from a network. An observed table holds points as they were seen, and its ceiling, the best any network can do on it, is 1 exactly when nothing conflicts. The split into aim, select and report parts is seeded; for three of the rules, every table their ranges allow can be built and checked; a twin relabels a table; and the planted faults are the notebook's four. Tables and their parts are written as bytes, so a run records exactly what it used.",
    see: [["/algorithms/data-observed-table/#run", "observed tables growing point by point, live"]],
  },
  "6.12": {
    asks: "How is a reading of a network written and graded?",
    why: "A reading is a rule list in the notebook's text, and the grader scores it against the network at every point of the domain: its agreement and its size. The notebook's two readers read only networks the compiler wrote: the position reader trusts where the compiler put each unit, and the structure reader reads what the units are, wherever they sit.",
    see: [["/algorithms/read-structure/#code", "the structure reader, at a button"]],
  },
  "6.13": {
    asks: "What does a measured score really say?",
    why: "Standard errors, the chance of a pick at random, the offer of k candidates, width against depth: each exact where its law is rational, and each checked against its definition as well as its closed form. Choosing the best of several noisy measurements gains something that is not there, and this part gives that false gain with its bound. A classifier that may abstain is counted in coverage and risk, and the items that gave nothing are always counted beside them.",
    see: [["/algorithms/stat-optimizers-curse/#playground", "the false gain from choosing, in a playground"]],
  },
  "6.14": {
    asks: "What does an edit gain over doing nothing at all?",
    why: "Arms that nobody steers, no edit, the reference, a placebo, random search and a majority vote, run under the same host and budget as any programmer, and each run is read once on the report part. The notebook's four gains are taken from the runs, exactly, for one run or as means over several. A trained arm, a few dozen lines of gradient descent in the crate, sits behind a feature that is off by default.",
    see: [["/algorithms/stat-gains/#code", "the four gains, at a button"]],
  },
  "6.15": {
    asks: "Given k candidates, which one is kept?",
    why: "The notebook scores an answer as an offer times a choice: more candidates raise the chance that a right one is among them, and do nothing for a pick at random. The rule here keeps the candidate that scores best on the host's select part, a tie to the lowest index; never keeps one that does not read or fails a free gate; and costs no call. Its pick is exact, and a second party can recompute every score.",
    see: [["/algorithms/choose-best-of-k/#playground", "choosing among k, in a playground"]],
  },
  "6.16": {
    asks: "How is success decided before a run starts?",
    why: "The notebook fixes each problem's success rule before any run. Here the rule is a value, with a text and a SHA-256 digest, the evidence is a value, and judging applies one to the other, exactly: success; partial, when its three conditions hold; or failed, with each unmet condition named. A choice is judged against the pick at random, so keeping a right one by chance is not success.",
    see: [["/algorithms/stat-preregistered/#code", "a success rule judged, at a button"]],
  },
  "6.17": {
    asks: "What does a programmer see of a problem, and what does it never see?",
    why: "A task holds a table and what one of the notebook's six problems gives the programmer. The programmer gets the view, the problem's Given and Find with what is allowed and forbidden, and never the table's points, the report part or where a fault was planted. Its answer goes back to the host, which scores it exactly; a program that reports any error does not read.",
    see: [["/algorithms/task-problems/#playground", "the bench in the lab, where the library poses a problem and scores your answer"]],
  },
  "6.18": {
    asks: "How are several programmers compared fairly, over repeats?",
    why: "A run settles everything before its first call: every refusal, the order, and each call's position, arm and view. The order is a cyclic Latin square, so a programmer right on some positions and wrong on others cannot favour one arm, and each call gets a fresh host at the task's budget, so a repeat is a true replicate. A reading task is posed three times, as the network, a symmetric copy and a relabelled twin, and the same answers always write the same record, which a replay reads back.",
    see: [["/algorithms/protocol-run/#playground", "a protocol run, in a playground"]],
  },
  "6.19": {
    asks: "How is a network written by a short program that is never run?",
    why: "A program that sets weights need not grow with the network it writes. Here such a program is a recipe: one closed expression of named constructions, read by recursive descent and built by the crate, never evaluated. Constructions compose, one after another, side by side, or padded deeper, and keep their function: parity takes 9 characters whether its network has 9 parameters or 81.",
    see: [["/algorithms/build-recipe/#code", "a recipe built, at a button"]],
  },
  "6.20": {
    asks: "How is a long stream counted in memory that does not grow?",
    why: "Every count fastwsp gives over a list also comes as a fold: a value the caller holds and grows item by item, which keeps only what the caller declares and counts what it discards. A stream may be cut anywhere, its pieces folded apart and merged, and the result is the whole stream's, for every policy but the k commonest, whose merge keeps one pass's bounds instead. A fold's memory does not grow with the stream; the teaching fold counts a table's points and compiles them into a network, and its report part never teaches.",
    see: [["/algorithms/data-count-then-compile/#run", "a million points folded through your browser's private file system, live"]],
  },
  "6.21": {
    asks: "How do many exact numbers cross into fastwsp at once?",
    why: "A block holds many exact numbers in one array, a whole numerator a place over one denominator for the block, in one canonical form, so equal values give equal bytes. The folds take their points as blocks, and a numpy array from Python or a typed array from JavaScript crosses in one counted copy. There is no view into the WebAssembly module's memory, because JavaScript can make one neither read-only nor revocable.",
    see: [["/algorithms/block-value/#code", "a block, at a button"]],
  },
  "6.22": {
    asks: "How does fastwsp turn text into words and counts without knowing a language?",
    why: "Nothing in it knows a language. The terminators and abbreviations of a splitter, the alphabet and suffix rules of a stemmer, a vocabulary: each is a list the caller hands in, read strictly from a closed text form and named by its digest, so a run records which it used. Porter's suffix rules are interpreted, not built in; a term a vocabulary does not hold is counted, never dropped; and counts come from a vocabulary or from hashing each word.",
    see: [["/#try", "your own text split, stemmed and counted, on the home page"]],
  },
  "6.23": {
    asks: "How can a logarithm and a cosine give the same bits everywhere?",
    why: "A logarithm or a square root in floats may differ in its last bits from one platform to another, enough to flip a near tie. These two are computed in fixed point, with integers alone, the error stated: the binary logarithm within one unit, the cosine exactly floored. Their answers are whole numbers, the same in Rust, Python and JavaScript, and BM25 and naive Bayes are built on them.",
    see: [["/algorithms/num-log2-fixed/#code", "the fixed-point logarithm, at a button"]],
  },
  "6.24": {
    asks: "How are many vectors held small, and compared within a bound?",
    why: "Vectors arrive as data, from an encoder or from counts: fastwsp computes none of its own and calls no model. It holds them as int8 codes, one scale a vector, reads each double exactly as the number it is, and gives each similarity of the codes with how far from the exact one it can be.",
    see: [["/algorithms/vec-int8/#run", "every int8 similarity checked against its bound, live"]],
  },
  "6.25": {
    asks: "Where does a text change its subject?",
    why: "TextTiling cuts a text where its vocabulary changes, in two stages that are each a capability: block scores compare the words on either side of each gap, and the depth stage smooths any exact gap scores and cuts at the deepest valleys. Kept apart, the depth stage can tile units other than the token sequences it was first given, and every step is exact.",
    see: [["/#seams", "a text cut where its subject changes, on the home page"], ["/algorithms/lex-texttiling/#run", "TextTiling on your own text, live"]],
  },
  "6.26": {
    asks: "How is a document ranked for a query, the same way everywhere?",
    why: "BM25 as its authors give it, with the weight used when nothing is known of relevance, over a collection that is a fold: it keeps the number of documents, their summed length and each term's count of documents, and nothing else. The logarithm is the fixed-point one, and each term's weight is floored at a declared precision, so a score is a whole number, the same in every language.",
    see: [["/#try", "your own text ranked by BM25, on the home page"]],
  },
  "6.27": {
    asks: "How does counting words become a classifier, and then a network?",
    why: "Naive Bayes in the multinomial event model: a fold counts words by class, with a Laplace prior, and a document goes to the class of the largest posterior. The same sums compile into a one-layer linear network whose inputs are a document's counts of each word, with fixed-point logarithms whose error is stated.",
    see: [["/algorithms/data-naive-bayes/#code", "naive Bayes counted and compiled, at a button"]],
  },
  "6.28": {
    asks: "How does a network learn from labelled points, one mistake at a time?",
    why: "Beside the repairs that read a network, three learn from labelled points instead: the perceptron, the averaged perceptron and Winnow. Each gives what it learned as an edit: the network it ended on, the edit from where it began, and every mistake in the order made.",
    see: [["/algorithms/repair-perceptron/#code", "the perceptron, at a button"]],
  },
  "6.29": {
    asks: "How much of a score follows what was varied?",
    why: "A run varies the arm, the task and the seed. The two-way analysis of variance splits a table of one value a cell into what follows its rows, its columns and the rest, exactly. The permutation test deals the arrangements and judges, every one of them when they are few enough; the caller computes the statistic, and the crate never calls it.",
    see: [["/algorithms/stat-permutation-test/#run", "a permutation test, every arrangement dealt, live"]],
  },
  "6.30": {
    asks: "Where do the waiting, the Worker and the files go?",
    why: "The core reads no clock, never calls a programmer, opens no file and starts no thread. What waits for programmers, runs the core in a Worker and keeps values in files is in host packages of their own, released on their own line and using only the core's public names. A WebAssembly memory grows and never shrinks, so the way to give it back is to end the Worker that holds it.",
    see: [["/notebook/#live", "the notebook's runs, each in a Web Worker"]],
  },
  "6.31": {
    asks: "How far do two coders agree beyond chance?",
    why: "The share of items two coders agree on says too much, because chance alone agrees on some. Cohen's kappa and Scott's pi take chance out, each as the agreement observed less the agreement expected by chance, over one less the agreement expected, and fastwsp gives both as exact fractions. They differ in how chance is counted: from each coder's own distribution, or from one for both.",
    see: [["/#agree", "two people's labels counted on the home page, kappa and pi exact"]],
  },
  "6.32": {
    asks: "How is a linear program solved exactly, with proof?",
    why: "A linear program and its dual, solved by the simplex method on the dual, in two phases, in exact fractions. Every answer, a maximum, unbounded or infeasible, comes with its proof, which a check against the rows alone verifies, without running the simplex again. Until 0.8.4 it lived inside branch and bound; it is now a capability of its own, and the complete bound rests on it.",
    see: [["/algorithms/lp-simplex/#run", "a linear program turned once round its polygon, every answer certified, live"]],
  },
  "6.33": {
    asks: "How far does one segmentation of a text agree with another?",
    why: "Two measures move a probe of k units along the text and count the probes on which a hypothesis and a reference disagree: Pk where one puts the probe's two ends in one segment and the other in two, WindowDiff where the two count a different number of boundaries inside it. So every Pk penalty is a WindowDiff penalty. Both are exact shares of whole counts, k is the caller's, and the probes are counted from change to change, where a boundary enters or leaves one, so a long text costs what its boundaries cost. TextTiling's boundaries go in as they come out.",
    see: [["/algorithms/stat-windowdiff/#run", "TextTiling's cuts scored against where four passages really join, live"], ["/algorithms/stat-windowdiff/#code", "Pk and WindowDiff side by side, in Python, JavaScript and Rust"]],
  },
  "6.34": {
    asks: "How is a graph ranked from one node, so that its order can be trusted?",
    why: "A graph is held by its rows, each edge a whole weight over its row's total, so every share is exact and a row of no weight passes nothing on. The walk that restarts at a node is run two ways. In integers at 2^62, every split floored and every floor counted, so each true value lies in an interval of one known width. In doubles, stopped only when the order of the first k is proved by a bound read from the last step's change; nodes the bound cannot separate come as one group, so an exact tie is never broken.",
    see: [["/algorithms/rank-pagerank/#code", "five pages ranked from one, in Python, JavaScript and Rust, a tie at 0 given whole"], ["/algorithms/graph-propagate/#code", "the same walk in integers, every value in its interval"]],
  },
  "6.35": {
    title: "Bitsets, and the most informative attribute, chosen exactly", // the design's own runs past what a search shows
    asks: "Which question about a set of items tells the most, and how is a tie found?",
    why: "The items still in play are a set held as machine words, so a set's size and its meeting with another are counted a word at a time, and a set is narrowed in place. A question's information gain is held as whole counts and their logarithms, not as one rounded number: two gains are ordered by their intervals where those are apart, and exactly where they are not, so the largest is chosen without error and every question of a tie is handed back.",
    see: [["/algorithms/stat-information-gain/#code", "fourteen Saturday mornings, four questions, and a tie found exactly"], ["/algorithms/bits-set/#code", "three words asked of 200 documents, the candidates narrowed in place"]],
  },
  "6.36": {
    asks: "How good is a ranking, judged by the gains of what it puts first?",
    why: "A ranking is its documents' gains in rank order. Precision at k is an exact fraction and the cumulated gain whole numbers; average precision is exact while its sum fits and is always held in a narrow interval. The discounted gains need logarithms, so each is an interval, summed in fixed point so that it is the same on every machine, and the normalised ones are those intervals over the ideal ranking's.",
    see: [["/algorithms/rank-ndcg/#code", "a ranking against its ideal, rank by rank, nCG exact and nDCG enclosed"], ["/algorithms/rank-average-precision/#code", "the TREC appendix's example, 93/112 exactly"]],
  },
  "6.37": {
    asks: "Is the difference between two classifiers more than one evaluation's luck?",
    why: "Only the items the two disagree on count: wins where the first did better, losses where it did worse. If the two do equally well, each such item is as likely to go either way, so the wins are binomial, and the exact p is twice the smaller tail, at most 1. The mid-p takes away the chance of the count seen, half of it where the counts are equal; the account it follows recommends it, the exact test being conservative. Each is an exact fraction where it fits 128 bits, for up to 127 discordant items the p and 126 the mid-p, and always an interval of doubles, from a walk of as many steps as the smaller count whose rounding is bounded and widened once at the end.",
    see: [["/algorithms/stat-mcnemar/#code", "two worked tables, 9/128 and 13757/262144 exactly, in Python, JavaScript and Rust"], ["/algorithms/stat-mcnemar-mid-p/#code", "the mid-p beside the exact p, and where the two part at 0.05"]],
  },
  "6.38": {
    asks: "Which words of a text are abbreviations, when no list says so?",
    why: "A splitter's full-stop rule needs a list of abbreviations, and fastwsp holds no language, so the list has to come from somewhere. The first stage of Punkt learns one from the text's own counts: of each word type, how many of its tokens end in one full stop and how many in none. A ratio asks whether a full stop follows the type far more often than it follows any token. It is scaled down for a long type and for every token seen without a full stop, and up for full stops inside the type, and a type whose score reaches 3/10 is an abbreviation. The counts and the two probabilities are exact; each logarithm is bounded, so the ratio and the score are intervals that hold the real values, the same on every machine. A type whose interval holds the threshold is given as undecided, never guessed. The learnt list goes into a splitter beside any list delivered.",
    see: [["/algorithms/lex-punkt/#code", "a text's own abbreviations learnt and put to use, and five rows of the paper's table by its counts, in Python, JavaScript and Rust"], ["/algorithms/lex-split/#code", "the splitter such a list goes into"]],
  },
  "6.39": {
    asks: "Does a word follow another more often than it follows anything else, when both are rare?",
    why: "Two counts are to be compared: one word after another against that word after anything else, or a term in one collection against another. A test that takes the counts as normally distributed fails where they are small, and most counts of a text are. Dunning's likelihood ratio of two binomials does not. Here the three proportions and their quotients are exact fractions, and each of the four logarithms is bounded, so the ratio is an interval of two doubles that holds the real value, the same on every machine, and exactly nought where the two proportions are equal. The ratio is as large for a proportion far below the other as for one far above it, so which is the larger is given beside it, by whole numbers. A threshold is read only where the interval clears it: reached, not reached, or too near to say. The library holds no threshold of its own.",
    see: [["/algorithms/lex-dunning/#code", "the pairs of a short text's words by their counts, four rows of Dunning's table by rows and by columns, and four words of Kiss and Strunk's, in Python, JavaScript and Rust"], ["/algorithms/lex-punkt/#code", "the ratio's revised form, which learns a text's abbreviations"]],
  },
  "6.40": {
    asks: "Where do the sentences end, once the abbreviations are known?",
    why: "Knowing which types are abbreviations is not yet knowing where the sentences end. An abbreviation may end its sentence too, and a single letter or a number with a full stop may be an initial or an ordinal, which no count of the type alone can tell. The second stage of Punkt decides each full stop from the token after it, on three kinds of evidence, all of them the text's own counts. How the next word's type is written elsewhere: one that begins upper-case here, is written lower-case somewhere and never upper-case clearly inside a sentence starts a new sentence. Whether the two types around the full stop go together, a collocation, by Dunning's ratio of the pair. And whether the next type starts sentences often, by the same ratio at a higher threshold. The counts and the four facts of how a type is written are exact. Each ratio is an interval, and a tie is taken only where its low end reaches the threshold; one whose interval holds the threshold is counted and not taken, so where that count is nought every mark is the one the counts give. A mark gives the first stage's tag, the tag kept and the heuristic that set it. What the paper leaves wrong stays wrong and is said: a single letter or a number that ends a sentence is never made a boundary, and an abbreviation that ends one before a name finds no evidence.",
    see: [["/algorithms/lex-punkt-token/#code", "every full stop of a short log marked, the sentences that gives, the four facts of two types and the text's collocations, in Python, JavaScript and Rust"], ["/algorithms/lex-punkt/#code", "the first stage, which learns the abbreviations handed in here"], ["/algorithms/lex-dunning/#code", "the ratio that ties a pair"]],
  },
  "6.41": {
    asks: "How far apart are two lines of words, and what turns one into the other?",
    why: "Two texts cut into tokens are often to be compared: a transcript against what was said, a new draft against the old. The answer here is a script, the steps that turn the first sequence into the second, read from left to right: a token kept, substituted, deleted or inserted. The fewest edits, kept tokens not counted, are found in the table of Wagner and Fischer's string-to-string correction problem, which the design knows by the paper's abstract alone and derives for itself; here every substitution, deletion and insertion costs 1, where the abstract speaks of the least cost of a sequence of edits. A script holds steps and no token, and it is its own proof one way: checked against the two sequences in one pass, with no table, it shows that its cost is reached. That no script is cheaper has no short proof here, and rests on two methods agreeing and on every short pair compared. Without substitutions the least script's kept tokens are a longest common subsequence, and the script is a diff. Of several least scripts the one given is always the same. The caller states how large a table it allows, and a larger one is refused before any work: a value needs two rows, a script a byte a cell besides, its table never more than 64 MiB. The error rate, the edits over the reference's length, is an exact fraction and can pass 1.",
    see: [["/algorithms/align-edit/#code", "a line of a log as it was said and as it was taken down: the fewest edits, the script word by word, the error rate, and a forged script refused, in Python, JavaScript and Rust"], ["/algorithms/align-diff/#code", "two drafts of a list as a diff: what they have in common, what was put in and taken out, and the same change with substitutions allowed"]],
  },
  "6.42": {
    asks: "Where is a place in a text, when each language counts it its own way, and what do labelled intervals laid over a text make?",
    why: "A text is counted three ways at once: Rust and the files on disk count bytes of UTF-8, Python counts scalar values and JavaScript UTF-16 units. An offset means nothing until its unit is said, while a place between two characters is the same place in all three. The first byte of a character tells its width in all three units, as Yergeau's RFC 3629 gives the bytes and Hoffman and Yergeau's RFC 2781 the units, so no text is decoded and no language or script is known. An index keeps the text's three lengths and a mark every so many bytes, and converts an offset from one unit to another exactly; an offset inside a character is refused, with the two boundaries beside it. The stride changes the index's size and speed and never an answer. What is said of stretches of a sequence is held as labelled intervals, the start included and the end not. Their cover is the one partition of the sequence into maximal runs of a constant set of labels, a gap a run with none, and the same in bytes whatever order the intervals come in. Where no two intervals cross, their nesting is a forest, each interval's parent the innermost that contains it; where two do, it is a pair that crosses, always the same pair. A family of intervals in which any two are disjoint or one inside the other is called laminar: the definition was read in a general reference and its origin was not traced, and the method, a sort and a stack, common means for which no work was read, was written here from that definition, with its proof. Each answer is checked apart, by a function that calls nothing of the method, and each has one form in bytes, named by its SHA-256.",
    see: [["/algorithms/span-units/#code", "a café's sign with a character of each width: its boundaries in bytes, scalar values and UTF-16 units, an offset inside the cake refused, in Python, JavaScript and Rust"], ["/algorithms/span-cover/#code", "two readers' marks over a line, overlapping, repeated and out of order, cut into runs, the same bytes with the marks turned round"], ["/algorithms/span-nest/#code", "a letter's paragraphs, sentences and quotation as a forest, every interval at four words, and an underline that crosses"]],
  },
  "6.43": {
    asks: "Is there a point that meets rows of which some must hold strictly, and where there is none, what shows it?",
    why: "Rows a · x ≤ β say where a point may lie, and a rule or a formula needs rows that hold strictly, a · x < β, as well. That no point meets them needs a proof as much as a point does. So the answer is one of two, each its own proof: a point, with a gap it keeps from every strict row; or a multiplier a row, none negative, under which the rows' left sides cancel and their right sides add to below zero, which says 0 ≤ a negative number, or to zero with a strict row used, which says 0 < 0. Dantzig's §6-4 states the two theorems behind this in homogeneous form. The form built here, rows with right sides and a mark each, is not taken from the book: it is derived from the certificates of the simplex method of §6.32, by one variable more, the gap, added to every strict row, held to at most 1 and maximised. The gap belongs to the rows as written, not to their points: a strict row multiplied by a positive number has the same points and another gap. A checker that calls neither method reads an answer against the rows and the marks alone, multiplying, adding and comparing exact fractions in 128 bits, and gives each reason it fails, in the same words in Rust, Python and JavaScript; where a sum or a product passes 128 bits it stops with Overflow and gives no reason.",
    see: [["/algorithms/lp-strict/#code", "a train between a bus and a ferry: a point with its gap, the ferry moved until no point is left and the multipliers that show it, and two forged answers with their reasons, in Python, JavaScript and Rust"], ["/algorithms/lp-simplex/#code", "the simplex method whose certificates the two answers are read from"]],
  },
  "6.44": {
    asks: "How is a fold begun in one place carried to another and gone on with, and what does the reader of its bytes trust?",
    why: "A fold counts in one pass and merges, so its work can be shared out, but only if a fold begun in one place reaches another whole. Four values are written as ledger fields, the form a table's bytes take: the two Punkt folds, a collection's counts and weighted rows. Each has one record, in one spelling, so two values are equal exactly when their bytes are, and its SHA-256 names it. A fold written after some of its texts, read back and given the rest has the digest of the fold made in one piece, and so do two parts written, read and merged; the cut is between two texts, never inside one, since what a Punkt fold says of a token depends on the token before it, and a text is counted whole. The reader trusts none of the bytes. It takes the fields in their order and asks what the value's own counting keeps, every sum in 128 bits: a type's tokens against the fold's, a term in no more documents than there are, a target that is a node. Last it writes the value back and compares, so a number spelt another way is refused. No number in a record sizes memory: 34 bytes that name four thousand million nodes are refused before anything is built. What reading cannot prove is that a record is the fold of some text, only that it keeps the relations listed.",
    see: [["/algorithms/lex-fold-bytes/#code", "a surgery's notes of one day: the morning's fold written at the front desk, read in the office and given the afternoon, the digest of the whole day, and two forged records refused, in Python, JavaScript and Rust"], ["/algorithms/graph-rows-bytes/#code", "who passed the ball to whom: the rows' record field by field, read back with their totals, and three records refused, one that names four thousand million nodes"], ["/algorithms/rank-collection-bytes/#code", "a bookshop's two shelves counted apart, written, read and merged to the counts of all six books, and a forged count and an overflow refused"]],
  },
  "6.45": {
    asks: "Where does each of a list of names stand in a text, when the text is bytes and may come in pieces?",
    why: "A caller often holds a list of names and a text and needs every place a name stands in it. The names are held as a table, a tree of byte strings in which names that begin alike share nodes, numbered in byte order whatever order they came in, with one form in bytes and a digest. The machine reads the text once. After each byte it stands at the longest end of the text read that begins a name, found by a link from each node to its longest proper suffix that is a node; a second link, to the nearest such suffix that is a name, gives every name that ends there, those inside longer ones included, and leaving it out would lose exactly those. The method is Aho and Corasick's pattern matching machine, which the design knows by the paper's record and abstract alone, builds from its definition and extends; the table is a trie, extended from the earliest record of it read, Black's dictionary entry, which is not the origin: the table is static, and a name is marked at the node where it ends, with no leaf beside it. Nothing here knows a character or a word: the one rule about neighbours is a class of bytes the caller hands in, and an occurrence stands where the byte on each side, if there is one, is outside it. A text may come in chunks cut anywhere, the scan carried between them by a state that can be handed over as bytes that number no node, and each push works under a budget of hits. The class of bytes, the state carried across chunks and the budget are the library's own, not the paper's. A checker that never touches the machine holds each hit against the text and the names, and counts the standing occurrences again by a plain search.",
    see: [["/algorithms/scan-trie/#code", "a village bus's stops as a table: their numbers in byte order, the longest stop that begins a text, the table's bytes pair by pair, and three tables refused, in Python, JavaScript and Rust"], ["/algorithms/scan-aho-corasick/#code", "a line of a recipe: every name that stands in it, sugar inside brown sugar, the line in pieces with the state handed over as bytes, a push under a budget, and two lists of hits that fail the checker"]],
  },
};
// §6's title counts its parts, as many as this guide opens, which a test holds to the design's own, in order
GUIDE["6"].title = `The design of fastwsp's ${Object.keys(GUIDE).filter((k) => k.startsWith("6.")).length} hard parts`;
