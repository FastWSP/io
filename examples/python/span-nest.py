from fastwsp.ground.span import Nesting, Span, check_nesting, nest

# a short letter, in ASCII: a character is one byte, one scalar value and one UTF-16 unit
lines = [
    "Dear Ann,",
    "The well is full again. Old Tom said 'the rain came at last' and laughed.",
    "We stay a week.",
]
text = "\n".join(lines)
# an interval around a piece of the letter, with a label whose meaning is the caller's
kinds = ["letter", "paragraph", "sentence", "quotation", "underline"]


def around(label, piece):
    start = text.index(piece)
    return Span(start, start + len(piece), label)


# given out of order: the last paragraph twice, as a paragraph and as its one sentence, and
# an underline that ends where the quotation starts
given = [
    around(1, lines[2]),
    around(2, "The well is full again."),
    around(3, "'the rain came at last'"),
    around(0, text),
    around(4, "Old Tom said "),
    around(2, "Old Tom said 'the rain came at last' and laughed."),
    around(1, lines[1]),
    around(2, "We stay a week."),
]

# no two cross, so nest gives the forest: each interval's parent, the innermost that contains
# it, and its depth, how many do. Of two equal intervals the one given later is the inner;
# two that only touch do not cross, and neither contains the other
nesting = nest(given)
forest = nesting.forest
print(f"a letter of {len(text)} characters, and {len(given)} intervals that nest:")
for i, span in enumerate(given):
    parent = forest.parent(i)
    placed = "a root" if parent is None else f"parent {parent}"
    depth = forest.depth(i)
    print(f"  {i} {kinds[span.label]} [{span.start}, {span.end}): {placed}, depth {depth}")
# at a position, every interval that contains it, outermost first, down to the innermost
for word in ("Dear", "said", "rain", "week"):
    at = text.index(word)
    chain = " > ".join(f"{i} {kinds[given[i].label]}" for i in forest.chain(at))
    innermost = forest.innermost(at)
    print(f"{word} at {at}: {chain}; the innermost {innermost}")

# one more underline, from inside the quotation to past its end: the two cross, the first
# starting before the second, the second starting inside the first and ending past it
marked = [*given, around(4, "at last' and laughed.")]
crossed = nest(marked)
first, second = crossed.crossing
a, b = marked[first], marked[second]
order = f"{a.start} < {b.start} < {a.end} < {b.end}"
print(f"with one more underline, {first} and {second} cross: {order}")

# check_nesting reads the intervals and an answer, and calls nothing of nest: both hold
forest_holds = str(check_nesting(given, nesting)).lower()
crossing_holds = str(check_nesting(marked, crossed)).lower()
print(f"checked: the forest {forest_holds}, the crossing {crossing_holds}")
# as bytes, a head line and a count take 22, then each interval 28, its parent's index the
# last 8, little-endian. Nesting.read tests structure: the quotation put under its
# grandparent is read, and check_nesting answers false, since there it overlaps sentence 5
grandparent = forest.parent(forest.parent(2))
data = bytearray(nesting.bytes())
data[22 + 28 * 2 + 20] = grandparent
forged = Nesting.read(bytes(data))
forged_holds = str(check_nesting(given, forged)).lower()
print(f"the quotation given {grandparent} for a parent: {forged_holds}")
