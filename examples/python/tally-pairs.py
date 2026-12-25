from fastwsp import Refused
from fastwsp.ground.tally import PairFold, check_pairs


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# a bakery's till roll for one morning, each item as it was rung up, in four baskets
baskets = [
    ["bread", "butter", "jam"],
    ["bread", "milk"],
    ["milk", "bread", "butter"],
    ["jam", "bread", "butter", "milk"],
]
print(f"the roll: {' | '.join(' '.join(basket) for basket in baskets)}")


# two items pair when the second is rung up at most 2 places after the first; a cut where
# a basket ends, so that no pair runs from one customer's basket to the next
def fold(parts, budget):
    f = PairFold(2, budget)
    for i, part in enumerate(parts):
        if i:
            f.cut()
        f.push(part)
    return f


day = fold(baskets, 100)
ones = ", ".join(f"{item} {n}" for item, n in day.ones())
print(f"{day.tokens()} items, {day.cuts()} cuts: {ones}")
often = [pair for pair in day.pairs() if pair[2] > 1]
said = ", ".join(f"{first} then {second} {n}" for first, second, n in often)
print(f"paired more than once: {said}")
# a pair is in the order the items were rung up
print(f"butter then bread: {day.pair('butter', 'bread')}")

# uncut, each item pairs with the 2 before it, the first two with fewer
roll = PairFold(2, 100)
roll.push([item for basket in baskets for item in basket])


def total(f):
    return sum(n for _, _, n in f.pairs())


print(f"pairs in all: {total(day)} in the baskets, {total(roll)} on the roll uncut")
print(f"  butter then bread uncut: {roll.pair('butter', 'bread')}")

# two tills, the first two baskets at one and the last two at the other: folded apart and
# merged with a cut between, they are the morning's fold, to the byte
first = fold(baskets[:2], 100)
second = fold(baskets[2:], 100)
first.cut()
first.merge(second)
same = str(first.digest() == day.digest()).lower()
print(f"two tills merged, a cut between, the same fold: {same}")
# merged with no cut, milk ends one basket and begins the next, and pairs with itself
joined = fold(baskets[:2], 100)
joined.merge(second)
print(f"merged with no cut: milk then milk {joined.pair('milk', 'milk')}")

# the budget counts distinct items and distinct pairs; at 12, the fourth basket would make
# 13, and is refused whole, the fold left as it was; the words are the refusal's own,
# which speak of evaluations, and the number it carries is the budget
small = fold(baskets[:3], 12)
small.cut()
print(f"a budget of 12: {refusal(lambda: small.push(baskets[3]))}")
print(f"  the fold as it was: {small.tokens()} items, {small.entries()} entries")

# its bytes are ledger fields, and the budget is not among them: read takes one of its
# own, and checks the bytes' form, not their truth
data = day.bytes()
read = PairFold.read(data, 100)
digest = day.digest()
print(f"{len(data)} bytes, digest {digest[:16]}")
print(f"  read back the same: {str(read.digest() == digest).lower()}")
print(f"  read with a budget of 12: {refusal(lambda: PairFold.read(data, 12))}")


# the checker counts the roll again from its marks, each an item or a cut, and compares
def marks_of(parts):
    return [m for i, part in enumerate(parts) for m in ([None] if i else []) + part]


marks = marks_of(baskets)
print(f"checked against the roll: {str(check_pairs(marks, 2, day)).lower()}")
print(f"  at a reach of 3: {str(check_pairs(marks, 3, day)).lower()}")
# the last two baskets rung up as one
three = marks_of([*baskets[:2], baskets[2] + baskets[3]])
print(f"  the last two baskets as one: {str(check_pairs(three, 2, day)).lower()}")
