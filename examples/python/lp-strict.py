from fractions import Fraction
from fastwsp.ground.lp import (
    feasible, feasible_bytes, feasible_digest, feasible_read, verify_feasible
)


# what the checker says of an answer: that it holds, or each reason it fails, a line each
def verdict(reasons):
    return "\n  ".join(["fails", *reasons]) if reasons else "holds"


# a list of exact numbers, written out
def show(v):
    return "(" + ", ".join(str(x) for x in v) + ")"


# a train to fit between a bus that comes in at 9 and a ferry that leaves at 11, in hours:
# it leaves after the bus, takes an hour at least, and arrives before the ferry
def rows(ferry):
    return [([-1, 0], -9), ([1, -1], -1), ([0, 1], ferry)]


# over x = (leave, arrive), a row a, b says a · x <= b, and a row marked strict a · x < b
strict = [True, False, True]
# the answer is a point, with the gap it keeps from every strict row:
# the largest they can all keep at once, up to 1
answer = feasible(rows(11), strict)
kind, (leave, arrive), gap = answer
print(f"{kind}: leave at {leave}, arrive at {arrive}, with a gap of {gap}")

# a train that leaves after 9 and takes an hour at least arrives after 10: with the ferry
# at 10 or half past nine no point meets the rows; y has a multiplier a row, none negative
for ferry in (10, Fraction(19, 2)):
    early = rows(ferry)
    kind, y = feasible(early, strict)
    # the rows times y, added: the left sides cancel and the right sides add to t
    t = sum(v * b for v, (_, b) in zip(y, early))
    # t below zero says 0 <= t; t at 0 says 0 < 0, as y uses a strict row
    says = "0 < 0" if t == 0 else f"0 <= {t}"
    print(f"the ferry at {ferry}: {kind}, y = {show(y)}, so {says}")

# the checker reads an answer against the rows and the marks alone, and says why it fails
half = Fraction(1, 2)
# leave as the bus comes in, arrive as the ferry leaves: on the edge of both strict rows
forged = ("point", [9, 11], half)
edges = verdict(verify_feasible(rows(11), strict, forged))
print(f"leave at 9, arrive at 11, with a gap of {half}: {edges}")
# multipliers of a half each refute the ferry at 10, and not the ferry at 11
halves = ("none", [half, half, half])
reused = verdict(verify_feasible(rows(11), strict, halves))
print(f"y of a half each, with the ferry at 11: {reused}")
found = verdict(verify_feasible(rows(11), strict, answer))
print(f"the point found: {found}")

# an answer has one form in bytes: a line padded with spaces to a multiple of 8 bytes with
# its line feed, then each number, x and then the gap, as its numerator and denominator
data = feasible_bytes(answer)
size = len(data)
head = data.index(b"\n") + 1
line = data[:head - 1].decode()
numbers = (size - head) // 32
print(f'{size} bytes: "{line}" and its line feed, then {numbers} numbers of 32 bytes')
# the digest is the SHA-256 of those bytes, and only those bytes read back as this answer
digest = feasible_digest(answer)
same = str(feasible_digest(feasible_read(data)) == digest).lower()
print(f"digest {digest[:16]}, read back from its bytes the same: {same}")
