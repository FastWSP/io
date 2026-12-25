from fastwsp import Refused
from fastwsp.make.concept import Basis, Context, concepts, implications, verify_basis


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


# the village's walks and what each passes, the things numbered a stream 0, a wood 1, a
# hill 2, a pub 3 and a view 4: the mill walk, the brook walk, the beacon walk, the ridge
# walk and the long walk, which passes them all
things = ["a stream", "a wood", "a hill", "a pub", "a view"]
walks = Context(5, [[0, 1, 3], [0, 1], [2, 4], [1, 2, 4], [0, 1, 2, 3, 4]])


# a set of things in words
def named(s):
    return "everything" if len(s) == 5 else " and ".join(things[t] for t in s)


# the fewest rules from which every rule that holds of the walks follows
rules = implications(walks, 100)
print(f"the walks: {len(rules)} rules, the fewest that give every other")
for premise, more in rules.rules:
    print(f"  {named(premise)} gives {named(more)}")
print(f"  {len(rules.bytes())} bytes, digest {rules.digest()[:16]}")
# what the rules make of a set, and what every walk that passes it shares: the same
for s in [[0], [3], [0, 2]]:
    made, shared = named(rules.closure(s)), named(walks.closure(s))
    print(f"from {named(s)}: {made}; the walks agree: {str(made == shared).lower()}")

# the checker reads the table, its every group and the rules alone, and finds a rule left
# out and a rule that does not hold
every = concepts(walks, None, 100)


def check(basis):
    return verdict(verify_basis(walks, every, basis))


print(f"  the rules checked: {check(rules)}")
print(f"  the first rule left out: {check(Basis(5, rules.rules[1:]))}")
pub = [(p, (1, 3) if named(p) == "a stream" else more) for p, more in rules.rules]
print(f"  a stream said to give a pub: {check(Basis(5, pub))}")

# refused: a budget smaller than the sets the walk meets, a rule that gives what it holds,
# and a rule that gives nothing
print(f"a budget of 11, one short: {refusal(lambda: implications(walks, 11))}")
print(f"a hill gives a hill: {refusal(lambda: Basis(5, [([2], [2])]))}")
print(f"a hill gives nothing: {refusal(lambda: Basis(5, [([2], [])]))}")
