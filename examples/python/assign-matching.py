from fastwsp import Refused
from fastwsp.ground.assign import Matching, matching, verify_matching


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


# the church fête: four helpers, four stalls, and who can run which: the baker cakes or
# books, the teacher books or teas, the nurse teas or the raffle, and the vicar only cakes
helpers = ["the baker", "the teacher", "the nurse", "the vicar"]
stalls = ["the cakes", "the books", "the teas", "the raffle"]
can = [(0, 0), (0, 1), (1, 1), (1, 2), (2, 2), (2, 3), (3, 0)]


# a pairing as its pairs, each helper at a stall
def told(m):
    return ", ".join(f"{helpers[a]} at {stalls[b]}" for a, b in m.pairs)


fete = matching(4, 4, can)
print(f"the fête, {fete.size} pairs: {told(fete)}")
# the cover: as many helpers and stalls as pairs, and every pair of the relation has an
# end in it, so no pairing has more
cover = ", ".join(helpers[a] for a in fete.cover_left)
size = f"{len(fete.bytes())} bytes, digest {fete.digest()[:16]}"
print(f"  the cover: {cover}; {size}")

# the next fête: three helpers, and the teacher and the nurse can run only cakes
few = [(0, 0), (0, 1), (1, 0), (2, 0)]
later = matching(3, 3, few)
by = f"{helpers[later.cover_left[0]]} and {stalls[later.cover_right[0]]}"
print(f"the next fête, {later.size} pairs: {told(later)}")
print(f"  the cover: {by}, so no third pair can be made")
# the same pairs in another order, one of them twice: the same relation, the same bytes
again = matching(3, 3, [(2, 0), (1, 0), (0, 1), (0, 0), (0, 1)])
same = str(again.digest() == later.digest()).lower()
print(f"  given otherwise, the same digest: {same}")


# the checker reads the pairs and the answer alone, and finds a cover that misses a pair
# and a pair that is not in the relation
def check(m):
    return verdict(verify_matching(3, 3, few, m))


print(f"  the next fête checked: {check(later)}")
print(f"  the baker alone as cover: {check(Matching(3, 3, later.pairs, [0], []))}")
teas = Matching(3, 3, [(0, 1), (1, 2)], [0], [0])
print(f"  the teacher said to run teas: {check(teas)}")

# refused: a fifth stall, more helpers than a side may hold, and pairs out of order
print(f"a fifth stall: {refusal(lambda: matching(4, 4, can + [(0, 4)]))}")
print(f"2^20 + 1 helpers: {refusal(lambda: matching(2**20 + 1, 4, []))}")
back = [(1, 0), (0, 1)]
print(f"out of order: {refusal(lambda: Matching(2, 2, back, [0, 1], []))}")
