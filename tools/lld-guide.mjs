// fastwsp.com: the guide around fastwsp's design, in this site's own words: for each chapter of FASTWSP-SPEC-LLD.md,
// what it answers, why it is built that way, and where on this site it can be seen at work. The design's own words
// follow on each page unchanged; this only leads into them. Each § and each address here is checked by the site's
// tests: a section the design no longer has, or a page the site no longer builds, fails the build.
export const GUIDE = {
  "0": {
    asks: "What is fastwsp, in one page?",
    why: "Everything later in the design is a closer look at something named here: one Rust crate that does the work, a Python package and an npm package that only carry calls into it, seven strata that each use only the ones before them, and a score for how much of each algorithm's result the mathematics fixes. Read it first, and come back to it as a map.",
    see: [["/", "the home page, where every algorithm's example runs again in your browser"], ["/algorithms/", "all the algorithms, by stratum"]],
  },
  "1": {
    asks: "What does fastwsp take on, and what does it refuse to?",
    why: "fastwsp is its notebook's mathematics and harness made into a library, and most of its character comes from what it leaves out: no dependency, no gradient code in the core, no plots, never a client for a language model, no threads, a vocabulary only as data handed in, and never code it is given to run. Each refusal is a decision the notebook left open, made once, here.",
    see: [["/notebook/", "the notebook, its checks run in your browser"]],
  },
  "2": {
    asks: "Which rules does every part of the library keep?",
    why: "Fourteen laws, each with the test or the compiler that holds it: Rust does the work and the other languages only carry calls; exact arithmetic comes first and refuses what it cannot compute exactly; one seed fixes every random choice; no public function panics. They are why the same call prints the same thing in Rust, Python and JavaScript.",
    see: [["/", "the home page, where each example's output is compared across the three languages"]],
  },
  "3": {
    asks: "How are the algorithms named and arranged?",
    why: "Seven strata, each answering one question and using only the strata before it, so that the library reads from numbers and networks up to hosting a programmer. Every algorithm has a code of the form MODULE-NAME, which this site uses in every address.",
    see: [["/algorithms/", "the algorithms, by stratum"]],
  },
  "4": {
    asks: "How much of each algorithm's result is fixed by mathematics?",
    why: "The score adds four parts: what the output guarantees, how a second party can confirm it, how its cost grows, and how wide a class of networks it holds for. Its bands, from Law to Frontier, say where an algorithm stands. Each score was given twice, independently, and every disagreement is published with how it was settled.",
    see: [["/wspds/", "every algorithm's score, its method and its record by release (published here as WSPDS)"]],
  },
  "5": {
    asks: "What is in the library, and how does each part rest on the others?",
    why: "The index lists every capability with its entry points and its score, stratum by stratum. Its last section keeps four relations apart, and the one that matters for trust, resting on, gives every algorithm a level: a wrong algorithm can make wrong only those above it.",
    see: [["/algorithms/?order=level", "the algorithms by level"], ["/notebook/scaffold/", "the laws that hold the stack together, run again in your browser"]],
  },
  "6": {
    asks: "How are the hard parts built?",
    why: "Where an equation alone does not settle the implementation, a part of this chapter does: exact numbers, the network and its text, compilers, bounds, the oracle and its ledger, the socket a programmer plugs into, the statistics of a run. Each part opens here with a map of how the algorithms it designs stack, and each algorithm it names links to its page.",
    see: [["/notebook/#live", "the notebook's live runs, each the work of one or more of these parts"]],
  },
  "7": {
    asks: "Where did each part of the notebook go?",
    why: "Every chapter of the notebook lands in at least one capability. This chapter accounts for each one, for the extensions derived from it, for what fastwsp deliberately leaves out, and for the published methods the algorithms compute, as published or with a departure named.",
    see: [["/people/", "the people whose published work the algorithms rest on"]],
  },
  "8": {
    asks: "How does fastwsp version itself?",
    why: "Until 1.0.0 a change to the API is a new minor version and a patch only adds and fixes; what a freeze would lock in was changed first. Each release goes through the same pipeline: written in the changelog, built and attested once, then published unchanged.",
    see: [["/wspds/#releases", "the record of the scores, release by release"]],
  },
  "9": {
    asks: "How is it checked?",
    why: "The notebook's checks are ported one for one to tests inside the library; tests across the libraries hold Rust, Python and JavaScript to the same results; every release is built and attested once; and the timing and memory runs measure one fixed workload the same way in each language, so that each release shows whether fastwsp got faster, slower or bigger.",
    see: [["/notebook/", "the notebook's checks, run in your browser"], ["/", "the home page, where every example is checked against what Node printed"]],
  },
  "10": {
    asks: "What is still open?",
    why: "The questions that research still has to answer, none of which touches a name or a type, and the ones 0.5.0 decided.",
    see: [],
  },
  "11": {
    asks: "Which document says what, and what keeps each true?",
    why: "Each document has one job, from the registry that is the authority on what exists to the changelog, and each is kept true by a named test or by review. This design is one of them; this site reads it at the release it pins.",
    see: [["/notebook/scaffold/", "the second notebook, one of the documents it names"]],
  },
};
