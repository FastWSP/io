from fastwsp import Refused
from fastwsp.ground.tally import (
    Association,
    PairFold,
    check_association,
    check_enclosure,
    order,
)


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# a logarithm's two ends as decimals that hold them, the lower rounded down and the upper
# up; every end here is above 0
def decimal(x, up):
    p, q = x.numerator, x.denominator
    n = (p * 10000 + (q - 1 if up else 0)) // q
    return f"{n // 10000}.{n % 10000:04d}"


def ends(pair):
    lo, hi = pair
    low = decimal(lo, False)
    return f"exactly {low}" if lo == hi else f"{low} to {decimal(hi, True)}"


def word(o):
    return "below" if o < 0 else "above" if o > 0 else "equal"


# the parish magazine's notices, a cut between each so that no pair runs from one to the
# next; a window of five words, as Church and Hanks set it, is a reach of 4 places
notices = [
    notice.split(" ")
    for notice in [
        "the jumble sale opens at ten in the village hall",
        "home made jam and home made cakes at the jumble sale",
        "bring your jumble to the hall before the sale on saturday",
    ]
]
fold = PairFold(4, 1000)
for i, notice in enumerate(notices):
    if i:
        fold.cut()
    fold.push(notice)
sale = Association.of(fold, "jumble", "sale")
counts = f"pair {sale.pair()}, jumble {sale.first()}, sale {sale.second()}"
print(f"jumble then sale: {counts}, {sale.tokens()} words, reach {sale.reach()}")
# the ratio, pair times words over the product of the two counts, exact; its logarithm
# to base 2 between two ends, and over the reach, Church and Hanks's adjustment for the
# window
print(f"  ratio {sale.ratio()}, {ends(sale.information())} bits")
print(f"  over the reach: {ends(sale.adjusted())} bits")
# above 3 bits or 2, decided by whole numbers alone, with no logarithm
three, two = str(sale.exceeds(3)).lower(), str(sale.exceeds(2)).lower()
print(f"  above 3 bits: {three}, above 2 bits: {two}")

# a ratio that is a power of two has its logarithm at one point
home = Association.of(fold, "home", "made")
print(f"home then made: ratio {home.ratio()}, {ends(home.information())} bits")
# other counts with the same ratio are equal in the order; the order is exact
jam = Association.of(fold, "made", "jam")
print(f"made then jam: pair {jam.pair()}, made {jam.first()}, jam {jam.second()}")
print(f"  ratio {jam.ratio()}, {word(order(jam, home))} to home then made")
print(f"jumble then sale is {word(order(sale, home))} home then made")
# the ratio is not symmetric: no sale is followed by jumble within the reach, so it has
# no logarithm, and it is below every association with a pair
back = Association.of(fold, "sale", "jumble")
print(f"sale then jumble: pair {back.pair()}; {refusal(lambda: back.information())}")
print(f"  {word(order(back, sale))} jumble then sale")

# the association as bytes and their digest, and read back from them
size = f"{len(sale.bytes())} bytes, digest {sale.digest()[:16]}"
read = str(Association.read(sale.bytes()).digest() == sale.digest()).lower()
print(f"jumble then sale: {size}; read back the same: {read}")
# the checker counts the notices again from their marks, each a word or a cut, and
# finds a pair said to be 3; the other, by a ladder of its own, confirms the true ends,
# and not those of home then made
marks = [m for i, notice in enumerate(notices) for m in ([None] if i else []) + notice]
forged = Association(3, 3, 3, 32, 4)
print(f"counted again: {str(check_association(marks, 'jumble', 'sale', sale)).lower()}")
told = str(check_association(marks, "jumble", "sale", forged)).lower()
print(f"  with a pair of 3: {told}")
(lo, hi), (hlo, hhi) = sale.information(), home.information()
print(f"the ends: {str(check_enclosure(sale, False, lo, hi)).lower()}")
print(f"  home then made's: {str(check_enclosure(sale, False, hlo, hhi)).lower()}")

# refused: a word the notices never use, a reach of 0, and a pair past what the reach
# allows
print(f"fete: {refusal(lambda: Association.of(fold, 'fete', 'sale'))}")
print(f"reach 0: {refusal(lambda: Association(1, 1, 1, 32, 0))}")
print(f"a pair of 5: {refusal(lambda: Association(5, 1, 3, 32, 4))}")
