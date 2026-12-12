// fastwsp.com lab: a count as a title writes it (98: Ninety-eight). The counts themselves are the library's, read
// from its registry at run time; none is typed into a scene. Pure, so the lab's audit reads it too.
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
	'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function say(n) {
	if (n < 20) return ONES[n];
	if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
	return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${say(n % 100)}` : ''}`;
}

export function inWords(n) {
	const s = Number.isInteger(n) && n >= 0 && n < 1000 ? say(n) : String(n);
	return s[0].toUpperCase() + s.slice(1);
}
