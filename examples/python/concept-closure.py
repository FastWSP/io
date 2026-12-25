from fastwsp import Refused
from fastwsp.make.concept import Context, Listing, concepts, next_intent, verify_listing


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


# the market: four stalls and what each sells, the goods numbered bread 0, cakes 1, eggs
# 2, milk 3 and cheese 4
goods = ["bread", "cakes", "eggs", "milk", "cheese"]
stalls = ["the baker", "the farm", "the dairy", "the corner shop"]
market = Context(5, [[0, 1], [2, 3, 4], [3, 4], [0, 2, 3]])


# a set of goods in words
def named(s):
    return "everything" if len(s) == 5 else ", ".join(goods[g] for g in s)


def sold(s):
    return named(s) if s else "nothing"


# every group: all the stalls that sell some goods, named by everything they share
every = concepts(market, None, 100)
print(f"the market: {len(every)} groups, every one: {str(every.whole).lower()}")
for s in every.intents:
    by = ", ".join(stalls[o] for o in market.extent(s))
    print(f"  {sold(s)}: {by or 'no stall'}")
print(f"  {len(every.bytes())} bytes, digest {every.digest()[:16]}")


# the group after any set of goods, a group or not; none after everything
def after(s):
    return sold(next_intent(market, s) or ())


print(f"after eggs and milk: {after([2, 3])}; after cheese alone: {after([4])}")
end = next_intent(market, [0, 1, 2, 3, 4]) is None
print(f"after everything, none follows: {str(end).lower()}")
# three groups, then six more on from the last: the same groups
three = concepts(market, None, 3)
more = concepts(market, three.last, 6)
twice = [named(s) for s in three.intents + more.intents]
same = twice == [named(s) for s in every.intents]
ended = str(more.ended).lower()
print(f"three, then six more: the same groups: {str(same).lower()}, ended: {ended}")


# the checker reads the table and the listing alone, and finds a group left out and a set
# that is not a group
def check(listing):
    return verdict(verify_listing(market, listing))


print(f"  the groups checked: {check(every)}")
left = [s for s in every.intents if named(s) != "milk"]
print(f"  milk left out: {check(Listing(5, None, left))}")
print(f"  cakes alone as a group: {check(Listing(5, None, [[], [1]]))}")

# refused: a sixth good, more goods than a table may have, and groups out of order
print(f"a sixth good: {refusal(lambda: Context(5, [[0, 5]]))}")
print(f"1025 goods: {refusal(lambda: Context(1025, []))}")
back = [[2, 3], [3, 4], [3]]
print(f"out of order: {refusal(lambda: Listing(5, None, back))}")
