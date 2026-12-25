from fastwsp import Refused
from fastwsp.measure.ledger import Exposure, exposure, verify_exposure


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


def items(names):
    return [name.encode() for name in names]


# the village shop's old till and its new one price every item alike but honey and eggs,
# which the new one rounds another way: there the two routes can differ. A comparison of
# the two tills met the day's sales, one call a sale
differ = items(["honey", "eggs"])
day = items(["bread", "jam", "bread", "honey", "milk", "honey", "eggs"])
met = exposure(day, differ)


def told(e):
    share = "none" if e.share is None else e.share
    return f"{e.sight}, {e.exposed} of {e.calls} calls, share {share}"


def joined(counts):
    return ",".join(str(c) for c in counts)


print(f"the day: {told(met)}")
print(f"  counts {joined(met.counts)}: {met.met} of the {len(differ)} items met")
size = f"{len(met.bytes())} bytes"
print(f"  an {met.kind} record of {size}, digest {met.digest()[:16]}")

# a morning that sold neither, where tills that agree would say nothing of where they
# differ; where nothing differs there is nothing to be exposed to; and no sales at all
print(f"the morning: {told(exposure(items(['bread', 'jam', 'bread']), differ))}")
print(f"with nothing differing: {told(exposure(day, []))}")
print(f"no sales: {told(exposure([], differ))}")

# the sales cut in two at any place: the counts of the parts add up to the day's
am, pm = exposure(day[:4], differ), exposure(day[4:], differ)
added = [c + d for c, d in zip(am.counts, pm.counts)]
print(f"cut after four sales: {joined(am.counts)} and {joined(pm.counts)}")
print(f"  together {joined(added)}, the day's {joined(met.counts)}")
# any order of the sales changes only their digest
back = exposure(day[::-1], differ)
same_counts = str(back.counts == met.counts).lower()
print(f"the day backwards: the same counts: {same_counts}")
print(f"  the same digest of the sales: {str(back.calls_digest == met.calls_digest).lower()}")

# the checker counts again by the plain method, a pass over the sales for each item, and
# finds what a forged record says
print(f"the day's record: {verdict(verify_exposure(day, differ, met))}")
forged = Exposure(met.calls, met.calls_digest, met.differ_digest, [2, 0])
print(f"eggs said unmet: {verdict(verify_exposure(day, differ, forged))}")

# refused: an item given twice among those that differ, and more counted than sold
print(f"honey twice: {refusal(lambda: exposure(day, items(['honey', 'honey'])))}")


def over():
    return Exposure(2, met.calls_digest, met.differ_digest, [2, 1])


print(f"3 counted of 2 sales: {refusal(over)}")
