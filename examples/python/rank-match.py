from fractions import Fraction

from fastwsp import Refused
from fastwsp.ground.pick import Rule
from fastwsp.measure.rank import (
    Collection, Match, best_match, match_slack, match_terms, verify_match,
)


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# what a checker says: that it holds, or its first reason
def verdict(reasons):
    return f"fails: {reasons[0]}" if reasons else "holds"


# a village library's shelf of six books, each by the words of its blurb, as numbers
words = ["garden", "roses", "pruning", "bees", "honey", "jam", "bread", "oven"]
books = [[0, 1, 2], [3, 4, 0], [1, 0, 5], [6, 7], [0, 3], [5, 4, 7]]
shelf = Collection()
for book in books:
    shelf.add(book)
# BM25 of Robertson & Zaragoza at k1 = 6/5 and b = 3/4, logarithms at 16 binary places; a
# best match must score above 0, and the margin is 0
k1, b, places, rule = Fraction(6, 5), Fraction(3, 4), 16, Rule(0, 0)


def ask(query):
    return " ".join(words[t] for t in query)


def told(m):
    d = m.decision
    tied = f" {' and '.join(str(i) for i in d.tied)}" if d.tied else ""
    return f"{d.verdict}{tied}, slack {m.slack}, best {d.best}"


# a reader asks for roses and pruning: one book is ahead by more than the slack
roses = best_match(shelf, [1, 2], books, k1, b, places, rule)
print(f"{ask([1, 2])}: {told(roses)}")
carried = ", ".join(f"{words[t]} {total}" for t, total in roses.carried[0])
print(f"  book {roses.decision.tied[0]} carried {carried}")
# garden is in four books of six: BM25 weighs it below 0 and takes score from the books
# that hold it; the match floors each term's part at 0, so it adds nothing
both = [1, 0]
weighed = ", ".join(str(shelf.bm25(both, book, k1, b, places)) for book in books)
print(f"{ask(both)}, BM25: {weighed}")
sums = [match_terms(shelf, both, book, k1, b, places) for book in books]
floored = [sum(total for _, total in terms) for terms in sums]
with_garden = best_match(shelf, both, books, k1, b, places, rule)
print(f"  the match: {', '.join(map(str, floored))}; {told(with_garden)}")
# jam is in two books alike in length: they tie, and the match never picks between them
jam = best_match(shelf, [5], books, k1, b, places, rule)
print(f"{ask([5])}: {told(jam)}")
# garden alone can add nothing: no book scores above 0, and there is no match; nor does it
# widen the slack, 3 for every word of the query that can add
garden = best_match(shelf, [0], books, k1, b, places, rule)
print(f"{ask([0])}: {told(garden)}")
print(f"the slack of {ask([1, 2, 0])}: {match_slack(shelf, [1, 2, 0])}")

# the match is its own certificate: its text, its bytes and its SHA-256
lines = roses.text().rstrip("\n").split("\n")
print(f"its text: {'; '.join(lines[:2])}; ... {lines[-1]}")
named = f"{len(roses.bytes())} bytes, digest {roses.digest()[:16]}"
print(named)


# the checker reads the shelf's counts and computes it again, calling nothing of the match
def check(m):
    return verdict(verify_match(shelf, [1, 2], books, k1, b, places, rule, m))


print(f"the match: {check(roses)}")
# the same decision with one sum a unit higher than the book carried
first, second = roses.carried[0]
forged = Match(roses.slack, roses.decision, [[first, (second[0], second[1] + 1)]])
print(f"a sum a unit high: {check(forged)}")

# refused, as BM25 refuses: a k1 below 0, and more than 48 binary places
print(f"k1 below 0: {refusal(lambda: best_match(shelf, [1], books, -1, b, places, rule))}")
print(f"49 places: {refusal(lambda: best_match(shelf, [1], books, k1, b, 49, rule))}")
