from fractions import Fraction

from fastwsp import Refused
from fastwsp.ground.fact import (
    Store, findings_bytes, findings_digest, merge, verify, verify_merge,
)
from fastwsp.ground.scan import Names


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


# two walkers' notes on the trees of a village green, over one table of names: a tree,
# what is said of it, a value, who said it and how sure they were, or that it is denied
words = ["oak", "ash", "elm", "nest", "planted", "owl", "crow", "Ann", "Ben"]
names = Names([w.encode() for w in words], 64)


def no(word):
    return names.number(word.encode())


def word(n):
    return names.name(n).decode()


def note(tree, said, value, by, sure, denied=False):
    kind = "whole" if isinstance(value, int) else "name"
    value = value if isinstance(value, int) else no(value)
    return (no(tree), no(said), kind, value, denied, no(by), Fraction(sure))


def told(f):
    subject, relation, kind, value, denied, source, sureness = f
    value = value if kind == "whole" else word(value)
    say = "no " if denied else ""
    return f"{word(subject)} {say}{word(relation)} {value}, {word(source)} {sureness}"


def store(notes, limit):
    s = Store(names, [no("planted")], limit)
    for f in notes:
        s.insert(f)
    return s


# Ann's notebook and Ben's: each tree was planted in one year, so planted is a relation
# allowed one value a tree
ann_notes = [
    note("oak", "planted", 1890, "Ann", "3/4"),
    note("ash", "nest", "owl", "Ann", "1"),
    note("elm", "nest", "crow", "Ann", "2/3"),
    note("oak", "nest", "crow", "Ann", "1/2", True),
]
ben_notes = [
    note("oak", "planted", 1902, "Ben", "1/2"),
    note("ash", "nest", "owl", "Ben", "2/3", True),
    note("elm", "nest", "crow", "Ben", "1"),
    note("oak", "nest", "crow", "Ben", "1/3", True),
]
ann, ben = store(ann_notes, 4), store(ben_notes, 8)
# joined, every note of both is kept as it was, and the larger limit is the join's; the
# join is the same either way round, and a notebook joined with itself is itself
both, turned, twice = merge(ann, ben), merge(ben, ann), merge(ann, ann)
print(f"{len(ann)} and {len(ben)} notes joined: {len(both)}, at most {both.limit()}")
either, itself = str(turned == both).lower(), str(twice == ann).lower()
same = f"either way round {either}, with itself {itself}"
print(f"{same}, digest {both.digest()[:16]}")
# nothing is overwritten: both years of the oak stand
start, end = both.range(no("oak"), no("planted"))
for i in range(start, end):
    print(f"  {told(both.get(i))}")

# what the join finds, each with its two witnesses: the same said by two walkers, a note
# beside its denial, and two years for one tree
for found in ["agrees", "denied", "two_values"]:
    found_list = both.findings(found, 0, 10)
    print(f"{found}: {both.count(found)}")
    for _, first, second in found_list:
        print(f"  {told(first)} / {told(second)}")
# a list of findings has its bytes, a line filled to 8 and 184 bytes a finding
agrees = both.findings("agrees", 0, 10)
listed = f"{len(findings_bytes(agrees))} bytes, digest {findings_digest(agrees)[:16]}"
print(f"the agreements as a list: {listed}")

# the checkers trust no join and no finding: a join that lost Ben's elm, and the
# agreements without their first, are refused; a recount past its budget is not made
print(f"the join: {verdict(verify_merge(ann, ben, both))}")
lost = store([*ann_notes, *(f for i, f in enumerate(ben_notes) if i != 2)], 8)
print(f"a join without Ben's elm: {verdict(verify_merge(ann, ben, lost))}")
print(f"the agreements: {verdict(verify(both, 'agrees', agrees, 100))}")
short = verify(both, "agrees", agrees[1:], 100)
print(f"one agreement missing: {verdict(short)}")
print(f"a budget of 2: {refusal(lambda: verify(both, 'agrees', agrees, 2))}")

# refused: two notebooks over two tables, and a join of more notes than either may hold
other = Names([w.encode() for w in ["oak", "ash"]], 16)
elsewhere = Store(other, [], 4)
print(f"another table: {refusal(lambda: merge(ann, elsewhere))}")
small = store(ben_notes[:1], 4)
full = store(ann_notes, 4)
print(f"five notes in four: {refusal(lambda: merge(full, small))}")
