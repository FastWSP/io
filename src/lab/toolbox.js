/* styk.tv: the 91 blocks as tools. For each, what it does in one plain sentence (written here from the notebook's own
 * words and the studio's explainers), and the people who first worked it out, short enough for a plaque. The names,
 * credits and places come from the library's registry (registry.json); nothing here changes them.
 */
import { yearOf, originOf } from './blocks.js';

export const SAY = {
	'NUM-RATIONAL': 'Every number as an exact fraction, so a tie stays a tie and a sum never drifts. In floats the wrong output can win.',
	'NUM-INTERVAL': 'Numbers that carry their own error: each one a range, rounded outward, so the true value is always inside.',
	'NUM-FLOAT': 'Quick floating point, with a bound on how far its answers can lie from the exact ones.',
	'SEED-STREAMS': 'One seed, split into named streams: add a part that rolls dice and nobody else\'s dice change.',
	'NET-VALUE': 'A network as a value: its architecture, its numbers, and an address for every single weight.',
	'NET-FORWARD': 'Run the network on one input and take its decision: the largest output, a tie going to the lowest.',
	'TEXT-GRAMMAR': 'A network as text, in one strict grammar: it reads back exactly what it writes, and names every bad line.',
	'TEXT-LENGTH': 'How long a network\'s text is, in characters: what a language model reads and pays for.',
	'EDIT-PROGRAM': 'A change to a network as a short program, one line per number, applied whole or not at all.',
	'EDIT-DIFF': 'The difference between two networks, written as the edit that turns one into the other.',
	'EDIT-PROJECT': 'An edit that removes one direction from a block of a layer\'s weights, exactly.',
	'GATE-VALIDITY': 'Four gates before any score: the right shape, finite numbers, inside the bound, inside the size limit. A failure is refused, never a crash.',
	'GATE-SPOT-CHECK': 'Try a written network on a few stated cases before anything else, and list the cases it gets wrong.',
	'COUNT-PARAMS': 'How many numbers a network holds, from its architecture alone: each layer\'s inputs plus one, times its outputs.',
	'COUNT-EDIT': 'How big an edit is: the numbers it touches, and their share of the whole network.',
	'COUNT-COMPILED': 'How large a network compiled from rules will be, known before it is built.',
	'COUNT-SIGNATURE': 'The fingerprint of a written network: many exact zeros and few distinct values. A trained one has neither.',
	'COUNT-ROUNDING': 'How far rounding the weights to fewer digits can move the outputs.',
	'SYM-PERMUTE': 'Shuffle the hidden units with their wires: a different list of numbers, the same network.',
	'SYM-RESCALE': 'Multiply what flows into a ReLU unit by c and divide what flows out by c: not one answer changes.',
	'SYM-SIGN-FLIP': 'For tanh units: flip every sign into and out of a unit, and the answers stay the same.',
	'SYM-CANONICAL': 'Fold every shuffled, rescaled copy of a network into one text, so a copy can be recognised.',
	'SYM-COPY': 'A copy drawn at random from a network\'s symmetries: other numbers, the same function.',
	'TABLE-EXHAUSTIVE': 'Run a network on every point of its domain: nothing sampled, nothing left out.',
	'TABLE-SAME-FUNCTION': 'Whether two networks give the same outputs on every point of a finite domain.',
	'TABLE-AGREEMENT': 'The share of a table a network gets right, and the floor any network reaches by always giving the commonest answer.',
	'BUILD-STEP': 'A step written as a network: off below a threshold, on from it, on whole numbers.',
	'BUILD-MCCULLOCH-PITTS': 'The first artificial neuron: AND, OR, NOT and XOR, written by hand. XOR needs a hidden layer.',
	'BUILD-PARITY': 'Count the ones and say odd or even: parity written by hand, one hidden unit per bit.',
	'BUILD-PRIORITY': 'Weights that make the first rule that fires win over every rule after it.',
	'BUILD-DECISION-LIST': 'Write rules, get a network: a list of if–then rules compiled into weights.',
	'BUILD-PIECEWISE': 'Give a few points, get a network through every one of them: one hidden unit per bend.',
	'BUILD-SOFT-STEP': 'A tanh unit as a soft step, which misses its limit by a known margin away from the threshold.',
	'BUILD-SYMMETRIC': 'Any function of how many inputs are on, compiled the way parity is.',
	'BUILD-TRUTH-TABLE': 'A whole truth table compiled into a network, as large as the table.',
	'BUILD-RECIPE': 'A network written by code: a recipe of constructions that becomes weights.',
	'GROW-SILENT-UNIT': 'A wider layer, with a unit nobody listens to: more numbers, the same answers.',
	'GROW-NET2WIDER': 'A wider layer, made by splitting one unit in two, each passing on half of what it did.',
	'GROW-NET2DEEPER': 'A deeper network, made by adding a layer that passes everything through unchanged.',
	'GROW-DEEPER-TANH': 'A deeper tanh network: only approximately the same, with the error bounded in advance.',
	'DATA-RULE-TABLE': 'Eight rule tables, from one threshold to a truck dispatcher, each with a network written for it.',
	'DATA-EVERY-DRAW': 'Every table the seed is allowed to draw, built and checked, not just the one it drew.',
	'DATA-TWINS': 'The same table with its answers or inputs renamed, to catch a reader who goes by names instead of rules.',
	'DATA-SPLIT': 'A table split three ways: steer by the aim points, choose by the select points, be judged on the report points.',
	'FAULT-VARAM': 'Four ways to break a network on purpose. Two change numbers; two only move them and leave no trace.',
	'FAULT-INVISIBLE': 'Whether a fault left the same numbers in other places, which no count of the weights can see.',
	'BOUND-INTERVAL': 'Push a whole box of inputs through the network at once, and get a box that holds every output.',
	'BOUND-LINEAR-RELAXATION': 'Fence each ReLU bend with straight lines, for bounds far tighter than boxes.',
	'BOUND-BRANCH-AND-BOUND': 'Split the hard cases, skip the hopeless ones: an exact bound, with a certificate.',
	'BOUND-SAFE-DECISION': 'A certificate that rounding cannot change a decision.',
	'BOUND-UNIT-STATUS': 'Each unit over a box of inputs: dead (never on), active (always on) or unstable.',
	'READ-DECISION-LIST': 'The form of every reading: a network in, a list of rules out.',
	'READ-GRADE': 'Grade a reading: how often it agrees with the network, and how short it is.',
	'READ-STRUCTURE': 'Read a network back into rules by its structure, so a shuffled copy gives the same rules.',
	'READ-POSITION': 'Read a network by the position of its units: the control, which fails on a shuffled copy.',
	'READ-GENERAL': 'A reader for any network, not only one written from rules: an open interface.',
	'SHRINK-DEAD': 'Remove the units certified dead over a box of inputs: fewer numbers, the same answers there.',
	'SHRINK-MERGE': 'Merge two units that do the same job: a split run backwards.',
	'SHRINK-SILENT': 'Remove a unit nobody listens to.',
	'SHRINK-IDENTITY': 'Take out a layer that only passes its inputs through.',
	'ORACLE-BUDGET': 'A budget of oracle calls: how many times the programmer may ask for a score while working.',
	'ORACLE-FREE-GATES': 'A refused answer costs nothing: the gates run first and charge no call.',
	'ORACLE-HOST': 'The host scores, keeps the better candidate and reports once, so the programmer never holds the score.',
	'ORACLE-BATCH': 'Each call scored on a fresh batch drawn with replacement, so the noise law holds as written.',
	'ORACLE-RESCORE': 'Score again, in exact arithmetic, what a quicker float search kept.',
	'STAT-STANDARD-ERROR': 'How much one score can wobble, and how much less when two candidates share one batch.',
	'STAT-OPTIMIZERS-CURSE': 'Keep the best of many equal candidates and it looks better than it is: the gain from luck alone.',
	'STAT-OFFER': 'Offer and choice: how often a right answer was among the candidates, and how often it was the one kept.',
	'STAT-WIDTH-DEPTH': 'Width against depth: many fresh attempts side by side, or one attempt revised again and again.',
	'STAT-GAINS': 'The four gains of a run, each against its own control, and how much of the damage it undid.',
	'STAT-PREREGISTERED': 'Success rules fixed and recorded before the run, so nobody can move the line afterwards.',
	'LEDGER-HASH-CHAIN': 'Every call written to a ledger, each record carrying the fingerprint of the one before. Change one and the chain breaks.',
	'LEDGER-REPLAY': 'Replay a recorded run to identical bytes, on any machine.',
	'ARM-NO-EDIT': 'Change nothing: the control every repair has to beat.',
	'ARM-REFERENCE': 'The known answer, applied: the ceiling of a run.',
	'ARM-PLACEBO': 'A random edit of the same size as the programmer\'s: does the repair beat chance?',
	'ARM-RANDOM-SEARCH': 'Roll the dice, keep the best: random edits under the same budget, with nobody reasoning.',
	'ARM-MAJORITY': 'Always give the commonest answer: the floor of a run.',
	'ARM-TRAINED': 'The same network trained on labels by gradient descent: the price of the answer in data. Optional.',
	'REPAIR-VISIBLE': 'Find a visible fault by the structure it breaks, and put it right.',
	'REPAIR-INVISIBLE': 'An invisible fault only moved numbers: try every exchange back, keep the one right everywhere.',
	'REPAIR-BY-READING': 'Read the network into rules, find the wrong rule, repair the weights behind it.',
	'CHOOSE-BEST-OF-K': 'Keep one of k candidates for a problem.',
	'TASK-PROBLEMS': 'The six problems as values: write, repair, grow, read, leave a healthy network alone, choose. Each scores its own answer.',
	'PROTOCOL-RUN': 'A whole run: every arm, control and repeat, in an order fixed by the seed before it starts.',
	'SOCKET-PROGRAMMER': 'The socket a programmer plugs into, a person or a model: it gets the question and a number of scored tries.',
	'SOCKET-ZERO-FEEDBACK': 'One answer and no score until the end: how far the rule alone carries.',
	'SOCKET-BUDGETED': 'A budget of scored tries: what feedback adds.',
	'SOCKET-RECIPE': 'A programmer whose answer is a recipe of constructions: data, never code.',
	'SOCKET-READER': 'A programmer who reads networks, posed with the twin, a shuffled copy and random weights.',
	'SOCKET-HEALTHY': 'A healthy network posed as if it needed help: leaving it alone is the right answer.',
};

// the blocks that work on the bench (scenes/bench.js gives each one a tool in the block panel)
export const RUN = new Set([
	'NUM-RATIONAL', 'NUM-INTERVAL', 'NUM-FLOAT', 'SEED-STREAMS', 'NET-VALUE', 'NET-FORWARD', 'TEXT-GRAMMAR', 'TEXT-LENGTH', 'EDIT-PROGRAM', 'EDIT-DIFF',
	'GATE-VALIDITY', 'GATE-SPOT-CHECK', 'COUNT-PARAMS', 'COUNT-EDIT', 'TABLE-EXHAUSTIVE', 'TABLE-SAME-FUNCTION', 'TABLE-AGREEMENT', 'DATA-RULE-TABLE', 'DATA-SPLIT',
	'FAULT-VARAM', 'FAULT-INVISIBLE', 'GROW-SILENT-UNIT', 'READ-DECISION-LIST', 'READ-GRADE', 'ORACLE-BUDGET', 'STAT-STANDARD-ERROR', 'STAT-OFFER', 'ARM-NO-EDIT',
	'ARM-REFERENCE', 'ARM-PLACEBO', 'ARM-RANDOM-SEARCH', 'ARM-MAJORITY', 'CHOOSE-BEST-OF-K', 'TASK-PROBLEMS', 'PROTOCOL-RUN', 'SOCKET-PROGRAMMER', 'SOCKET-ZERO-FEEDBACK',
	'SOCKET-BUDGETED', 'SOCKET-HEALTHY',
]);

// the people, short enough for a plaque: the first credit in full when it fits, then "+1" for each further one
export function people(c) {
	if (!c.credit) return 'written for fastwsp';
	const parts = c.credit.split(/;\s*/);
	let first = parts[0];
	if (first.length > 34) first = first.replace(/^([^,&]+)[,&].*?(\d{4}.*)$/, '$1 et al. $2');
	return parts.length > 1 ? `${first} +${parts.length - 1}` : first;
}
export const yearText = (c) => (yearOf(c) ? String(yearOf(c)) : 'fastwsp');
export { yearOf, originOf };

// the seven questions, short, for the wall's headers
export const ASK = {
	ground: 'numbers, networks, texts, edits',
	law: 'what holds for every network',
	make: 'networks, tables, faults, made',
	know: 'what a network computes',
	measure: 'what a score says',
	search: 'nobody reasoning',
	host: 'a problem posed, an answer judged',
};
