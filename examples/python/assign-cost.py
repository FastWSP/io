from fastwsp import Refused
from fastwsp.ground.assign import (
    Assignment,
    cheapest,
    cheapest_bytes,
    cheapest_digest,
    verify_cheapest,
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


# the bakery's three vans and three rounds, and the minutes past eight at which each van
# would finish each round, row by row: the least total, one round a van
vans = ["the old van", "the new van", "the small van"]
rounds = ["the village", "the farms", "the town"]
minutes = [4, 1, 3, 2, 0, 5, 3, 2, 2]


# an assignment as its pairs, each van on a round
def told(a, names):
    return ", ".join(f"{vans[v]} to {names[r]}" for v, r in enumerate(a))


_, best = cheapest(3, minutes)
print(f"the rounds: {told(best.columns, rounds)}; {best.total} minutes")
# a price for each van and each round: on every cell the two sum to at most its minutes,
# and to exactly them where chosen, so no assignment totals less than all the prices
whole = sum(best.row_prices) + sum(best.column_prices)
by_van, by_round = " ".join(map(str, best.row_prices)), " ".join(map(str, best.column_prices))
print(f"  prices: vans {by_van}, rounds {by_round}, in all {whole}")
size = f"{len(best.bytes())} bytes, digest {best.digest()[:16]}"
print(f"  the only one, the vans in the order {' '.join(map(str, best.order))}; {size}")
# the small van barred from the farms, a cell no answer uses: the same answer
barred = cheapest(3, [4, 1, 3, 2, 0, 5, 3, None, 2])
same = str(cheapest_digest(barred) == best.digest()).lower()
print(f"  the small van barred from the farms, the same: {same}")

# on Sunday two vans and two rounds, the village and the farms, and either way 4 minutes:
# the least in order is given, and the second beside it
_, sunday = cheapest(2, [1, 2, 2, 3])
print(f"on Sunday: {told(sunday.columns, rounds)}; {sunday.total} minutes")
print(f"  as cheap: {told(sunday.second, rounds)}")
# the town road closed to every van: two rounds can be served, and the cover says why
closed = cheapest(3, [4, 1, None, 2, 0, None, 3, 2, None])
kind, short = closed
served = ", ".join(f"{vans[v]} to {rounds[r]}" for v, r in short.pairs)
print(f"the town road closed: {kind}, {short.size} served: {served}")
by = " and ".join(rounds[r] for r in short.cover_right)
many, name = len(cheapest_bytes(closed)), cheapest_digest(closed)[:16]
print(f"  {by} hold every open cell; {many} bytes, digest {name}")


# the checker reads the minutes and the answer alone, and finds a total said to be 6 and
# prices that sum past a cell's minutes
def check(a):
    return verdict(verify_cheapest(3, minutes, ("found", a)))


columns, row_prices, column_prices, order = (
    best.columns,
    best.row_prices,
    best.column_prices,
    best.order,
)
print(f"  the rounds checked: {check(best)}")
six = Assignment(columns, 6, row_prices, column_prices, order=order)
print(f"  said to take 6 minutes: {check(six)}")
flat = [0, 0, 0]
nought = Assignment(columns, best.total, flat, column_prices, order=order)
print(f"  the new van priced 0: {check(nought)}")

# refused: a table one cell short, minutes past 2^100, and more vans than a side may hold
print(f"8 cells: {refusal(lambda: cheapest(3, minutes[1:]))}")
print(f"2^100 + 1 minutes: {refusal(lambda: cheapest(1, [2**100 + 1]))}")
print(f"1025 vans: {refusal(lambda: cheapest(1025, []))}")
