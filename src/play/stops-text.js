// The text Where it stops opens with (/play/stops/): a pilot's log of one day in a small harbour, written for this
// site. The plays' other built-in text has hardly a full stop inside a sentence; this one is full of them, as a log
// is: times of day, ranks and titles, a saint's light, berths by number. It is kept sentence by sentence, so the
// play knows where its sentences truly end and can hold every cut against that.
export const NAME = "A pilot's log, built in";
export const LOG = [
  [
    "The pilot boat left the quay at 5 a.m. with Capt. Reed at the helm.",
    "The glass stood high and there was no wind.",
    "By 6 a.m. she lay off St. Anne's light, where the collier was due on the ebb.",
    "Mr. Voss had the watch.",
    "He logged the swell at approx. one metre and the tide at half ebb.",
    "The collier came up at 7 a.m. and Capt. Reed went aboard by the ladder.",
    "She drew approx. six metres, too deep for berth No. 2 before the flood.",
    "Capt. Reed took her to No. 4 and she was fast by 9 a.m. with two tugs.",
  ],
  [
    "Dr. Hale came down to the quay at noon.",
    "A stoker on the collier had burnt his arm, and Dr. Hale dressed it on the spot.",
    "Mr. Voss rowed him out and back.",
    "The harbour office sent word that No. 2 was clear, that the dredger had moved, etc.",
    "Nobody had told the tugs.",
    "At 1 p.m. the wind got up from the west.",
    "It blew hard for an hour and then fell.",
    "Capt. Reed said the glass had not moved, and he was right.",
    "The ferry left at 2 p.m. as she always does.",
    "She was back by 4 p.m. with the mail.",
  ],
  [
    "The second ship of the day was a timber barque, bound in from the north.",
    "She stood off St. Anne's light and waited for the tide.",
    "A barque of her size will not come in before the flood.",
    "Mr. Voss hailed her at 5 p.m. and Capt. Reed went out again.",
    "Her master spoke little English, so they worked by signs, by the lead, etc.",
    "She touched once off the bar.",
    "Nothing gave.",
    "The flood lifted her and she came in.",
    "By 7 p.m. she was at No. 2, where the collier should have been.",
  ],
  [
    "Dr. Hale looked in again before dark.",
    "The stoker's arm was clean, and Dr. Hale left him a bottle and went home.",
    "Capt. Reed wrote up the log by the lamp.",
    "Two ships in, one man hurt, no damage.",
    "He put the swell at approx. half a metre by the end, and the wind at nothing.",
    "The light on St. Anne's was lit at 8 p.m. as the rule is.",
    "Mr. Voss made the boat fast and went up.",
    "By then the ebb had turned and the glass still stood high.",
    "At 9 p.m. the quay was quiet.",
  ],
];
// its sentences as they truly end, and the text as a reader would paste it: a space between sentences, a blank
// line between paragraphs
export const KEY = LOG.flat();
export const TEXT = LOG.map((p) => p.join(" ")).join("\n\n");
