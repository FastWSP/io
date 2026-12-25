from fractions import Fraction

from fastwsp.ground.tally import Association, PairFold

# Church and Hanks's sentence: "from" follows "prohibited" twice within a window of five.
words = "Library workers were prohibited from saving books from this heap of ruins"
fold = PairFold(4, 1000)
fold.push(words.split(" "))
a = Association.of(fold, "prohibited", "from")
assert (a.pair(), a.first(), a.second(), a.tokens()) == (2, 1, 2, 12)
assert a.ratio() == 12
assert a.exceeds(3) and not a.exceeds(4)  # 2^3 < 12 < 2^4
lower, upper = a.information()  # log₂ 12 = 3.58496…
assert lower < upper and upper - lower <= Fraction(1, 2**44)
