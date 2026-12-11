/* styk.tv: the bench's puzzles. Each plants one fault (fastwsp.make.fault.plant) in a table's reference network.
 * play.js shows them; tools/build_fastwsp.js --verify-code runs each puzzle's programs (code.js) in the three languages.
 * start: the unit the knobs open on, [layer, unit], layers counted from 1. */
export const PUZZLES = [
	{ id: 'one-number', table: 'D5', kind: 'output_bias', place: { row: 0 }, start: [3, 0], title: 'One number changed. It never delivers.', alt: 'Explainer card: the truck\'s 57 numbers in a grid, with the bias L3.b[0] lit, changed from 1 to 4. Before, 512 of 512 situations are right; after, 176, and its 189 deliveries become 0. Put it back with one line: L3.b[0] -= 3.',
		brief: 'For every situation of fuel, load and distance (8 of each, 512 in all) the truck decides to wait, refuel or deliver. One of its 57 numbers has moved by 3, and since then it never delivers. The card shows which number. This one is the warm-up: the knobs under the picture open on that number. Slide it back to 1 and watch the cube, then ask the host.' },
	{ id: 'hot-unit', table: 'D5', kind: 'hot_unit', place: { unit: 1 }, title: 'A unit that runs hot', alt: 'Explainer card: four ways to break a network, two of which leave no trace. A hot unit, 297 of 512 points still right; an output bias, 176; swapped outputs, 48; mirrored inputs, 110.',
		brief: 'One unit of the first layer has been turned up twenty times: its weights and its bias together. The truck now refuels in almost every situation. Find the unit that is out of scale with the rest, and bring it back.' },
	{ id: 'spot-the-difference', table: 'D5', kind: 'swapped_outputs', place: { rows: [1, 2] }, title: 'Spot the difference', alt: 'Explainer card: two networks A and B drawn side by side. Both are built from the same 57 numbers; A is right on 512 of 512, B on 48 and sends a truck almost out of fuel to deliver.',
		brief: 'This network holds exactly the same 57 numbers as the healthy one, some of them in other places. Counting the numbers will not find the fault. Look at which situations go to which output.' },
	{ id: 'mirrored', table: 'D5', kind: 'mirrored_inputs', place: { columns: [0, 2] }, title: 'Two inputs, plugged in swapped', alt: 'Explainer card: four ways to break a network. The last, mirrored inputs, has fuel and distance plugged in swapped and leaves 110 of 512 points right.',
		brief: 'The same numbers again, moved. The truck still waits, refuels and delivers just as often as the healthy one, only in the wrong situations. Eight weights differ.' },
	{ id: 'paddle', table: 'D7', kind: 'swapped_outputs', place: { rows: [1, 2] }, title: 'The paddle runs away', card: null,
		brief: 'Another table: a ball and a paddle on ten columns, and three moves, stay, left and right. The healthy network keeps the paddle under the ball. This one does not. On the left the network is playing: every move is its decision.' },
];
