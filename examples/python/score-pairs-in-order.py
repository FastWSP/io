from fastwsp import Refused
from fastwsp.measure.score import PairsFold, PairsInOrder, check_pairs, pairs_in_order


# what a refusal says, or whether the claim holds
def verdict(run):
    try:
        return "holds" if run() else "does not hold"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# a mail filter's points for a week, Monday to Wednesday and then Thursday and Friday: the
# mail that was spam should score above the rest
spam = [[7, 9, 4, 9], [6, 3]]
rest = [[2, 4, 1, 3, 5], [4, 2, 6]]


def fold_of(high, low):
    fold = PairsFold()
    for s in high:
        fold.add_high(s)
    for s in low:
        fold.add_low(s)
    return fold


high, low = spam[0] + spam[1], rest[0] + rest[1]
week = fold_of(high, low).result()


def counts(p):
    return f"above in {p.greater}, level in {p.tied}, below in {p.less}"


sides = f"{week.high} spam and {week.low} other"
print(f"{sides}: {week.high * week.low} pairs, {counts(week)}")
print(f"  share in order {week.share}, a level pair counted a half")
data = week.bytes()
print(f"  {len(data)} bytes, digest {week.digest()[:16]}")

# the week's two parts folded apart and merged, in either order: the same as the whole
early, late = [fold_of(spam[k], rest[k]) for k in (0, 1)]
late_first, early_again = [fold_of(spam[k], rest[k]) for k in (1, 0)]
early.merge(late)
late_first.merge(early_again)
digests = [fold.result().digest()[:16] for fold in (early, late_first)]
print(f"the two parts merged, either way: digest {' and '.join(digests)}")
# the sides swapped: the pairs in order and those the wrong way change places
swapped = pairs_in_order(low, high)
print(f"  the sides swapped: share {swapped.share}, {counts(swapped)}")
# every point doubled and 1 added: only the order of the points is read
moved = pairs_in_order([2 * s + 1 for s in high], [2 * s + 1 for s in low])
print(f"  every point doubled and 1 added: {counts(moved)}")

# the checker counts every pair itself, within a budget, and calls nothing of the fold
pairs = len(high) * len(low)
checked = verdict(lambda: check_pairs(high, low, week, pairs))
print(f"  the counts checked pair by pair: {checked}")
above, level = week.greater + 1, week.tied - 1
forged = PairsInOrder(above, level, week.less, week.high, week.low)
caught = verdict(lambda: check_pairs(high, low, forged, pairs))
print(f"  a level pair claimed as above: {caught}")
spent = verdict(lambda: check_pairs(high, low, week, pairs - 1))
print(f"  a pair past the budget: {spent}")

# Mann and Whitney's arrangement of p. 60, x1x2x3x4x5y1x6y2y3y4y5y6, read as places:
# with no place shared, the pairs in order are their U
x = [1, 2, 3, 4, 5, 7]
y = [6, 8, 9, 10, 11, 12]
mw = pairs_in_order(x, y)
u = f"U = {mw.greater} of {mw.high * mw.low}, {mw.tied} level"
print(f"Mann and Whitney's example: {u}")

# refused: counts that do not add up to the pairs; and no mail at all has no share
print(f"counts that do not add up: {verdict(lambda: PairsInOrder(30, 5, 12, 6, 8))}")
none = pairs_in_order([], [])
print(f"no mail at all: {'no share' if none.share is None else none.share}")
