from fastwsp import Refused
from fastwsp.measure.ledger import Ruling, Succession, in_force, verify_in_force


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


# the parish council's rulings on market day: each replaces the one before it by its id,
# the SHA-256 of its bytes, and the first replaces none, written as 64 zeros
ZERO = "0" * 64


def short(i):
    return i[:8]


first = Ruling("market day", ZERO, "saturday")
second = Ruling("market day", first.id, "friday")


def told(r):
    return f"{r.body}, {len(r.bytes())} bytes, id {short(r.id)}"


print(f"the first ruling: {told(first)}")
print(f"  the second replaces {short(second.replaces)}: {told(second)}")

# how the key stands in the minutes: one chain, its last ruling in force; a ruling written
# down twice counts once
minutes = [second, first, first]
bodies = {r.id: r.body for r in [first, second]}
now = in_force(minutes, "market day")
chain = " then ".join(short(i) for i in now.ids)
print(f"market day: {now.standing}, {chain}; in force: {bodies[now.in_force]}")
size = f"{len(now.bytes())} bytes"
print(f"  a {now.kind} record of {size}, digest {now.digest()[:16]}")
# here another order of the list, and the list joined with itself, give the same bytes
again = in_force([first, second, second, first], "market day")
same = str(again.digest() == now.digest()).lower()
print(f"  in another order and joined with itself: the same: {same}")

# two rulings that replace one id fork the key: the fork is named, never resolved
third = Ruling("market day", first.id, "thursday")
fork = in_force([first, second, third], "market day")
both = " and ".join(short(i) for i in fork.ids)
at = f"{fork.standing} at {short(fork.replaces)}"
print(f"with thursday also replacing saturday: {at}")
print(f"  {both} replace it; in force: {fork.in_force or 'none'}")
# a ruling whose predecessor is not in the list leaves a link missing, and a key no
# ruling carries is absent
torn = in_force([second], "market day")
link = f"{short(torn.ids[0])} replaces {short(torn.replaces)}"
print(f"friday alone: {torn.standing}, {link}")
print(f"fair day: {in_force(minutes, 'fair day').standing}")

# a ruling is read back from its own bytes, to the same id
read = Ruling.read(second.bytes())
print(f"friday read back: {read.body}, the same id: {str(read.id == second.id).lower()}")
# the checker reads the list alone: the true chain holds, and a chain of saturday alone,
# which says nothing was replaced, does not
print(f"the chain: {verdict(verify_in_force(minutes, 'market day', now))}")
stale = Succession("market day", "chain", None, [first.id])
wrong = verify_in_force(minutes, "market day", stale)
print(f"saturday alone in force: {verdict(wrong)}")

# refused: a ruling with no key, one that replaces what is not an id, and bytes that are
# not a ruling's own
print(f"no key: {refusal(lambda: Ruling('', ZERO, 'monday'))}")
named = refusal(lambda: Ruling("market day", "saturday", "monday"))
print(f'replacing "saturday": {named}')
cut = second.bytes()[:40]
print(f"the first 40 bytes of friday: {refusal(lambda: Ruling.read(cut))}")
