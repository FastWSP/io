from fastwsp import Refused
from fastwsp.ground.tally import HeavyFold, check_heavy


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# the kinds a notebook holds, each with its counter
def held(fold):
    return ", ".join(f"{kind} {n}" for kind, n in fold.items())


def said(value):
    return str(value).lower()


# a bird table watched through one day, each visit noted by the bird's kind
morning = ["sparrow", "tit", "sparrow", "robin", "sparrow", "tit", "sparrow", "finch"]
afternoon = ["robin", "robin", "wren", "robin", "sparrow", "finch", "sparrow"]
visits = morning + afternoon
# the true counts, taken here plainly to compare, each kind as it was first seen
kinds = list(dict.fromkeys(visits))
counted = ", ".join(f"{kind} {visits.count(kind)}" for kind in kinds)
print(f"{len(visits)} visits: {counted}")

# a notebook with room for 3 counters: a visit by a kind with none, all 3 taken, takes 1
# from every counter and is not kept, and a counter at 0 is freed
day = HeavyFold(3)
day.push(visits)
sums = f"seen {day.seen()}, kept {day.kept()}, slack {day.slack()}"
print(f"held: {held(day)}; {sums}")


# each true count lies between the kind's counter and that counter with the slack
def bound(fold, kind):
    floor, ceiling = fold.floor(kind), fold.ceiling(kind)
    return f"{kind} {visits.count(kind)}: {floor} to {ceiling}"


def bounds(fold, some):
    return ", ".join(bound(fold, kind) for kind in some)


print(f"  {bounds(day, kinds)}")
# every kind seen more than 15/4 times holds a counter
many = [kind for kind in kinds if visits.count(kind) * 4 > len(visits)]
holding = ", ".join(f"{kind} {said(day.floor(kind) > 0)}" for kind in many)
print(f"  seen more than 15/4 times: {holding}")
print(f"  checked against the visits: {said(check_heavy(visits, day))}")

# the morning's notebook and the afternoon's, merged: within the bound, though not the
# notebook of the whole day
am = HeavyFold(3)
am.push(morning)
pm = HeavyFold(3)
pm.push(afternoon)
am.merge(pm)
print(f"two notebooks merged: {held(am)}; slack {am.slack()}")
print(f"  {bounds(am, ['tit', 'finch'])}")
same = said(am.digest() == day.digest())
print(f"  the whole day's notebook: {same}; checked: {said(check_heavy(visits, am))}")


# a notebook of 3 counters merges only with another of 3
def one(some):
    fold = HeavyFold(1)
    fold.push(some)
    return fold


robin = one(["robin"])
print("  merged with a notebook of 1 counter:")
print(f"    {refusal(lambda: am.merge(robin))}")

# merging is not associative: three short watches with one counter, merged two ways
first = one(["robin"])
first.merge(one(["wren"]))
first.merge(one(["finch"]))
rest = one(["wren"])
rest.merge(one(["finch"]))
robin.merge(rest)
print("robin, wren and finch merged:")
print(f"  the first two first, {held(first)}; the last two first, {held(robin)}")

# its bytes are ledger fields; read checks their form and not their truth
data = day.bytes()
digest = day.digest()
read = HeavyFold.read(data)
print(f"{len(data)} bytes, digest {digest[:16]}")
print(f"  read back the same: {said(read.digest() == digest)}")
# a copy with the sparrow's counter raised from 4 to 7: its form reads, and the checker
# finds it above the sparrow's 6 visits
raised = data.replace(b"sparrow\ncount 1\n4\n", b"sparrow\ncount 1\n7\n")
forged = HeavyFold.read(raised)
print(f"  sparrow at {forged.floor('sparrow')}: checked {said(check_heavy(visits, forged))}")
