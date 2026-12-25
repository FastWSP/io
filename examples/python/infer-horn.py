from fastwsp import Refused
from fastwsp.know.infer import HornClosure, HornRules, horn_check, horn_closure


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


def said(value):
    return str(value).lower()


# what a kitchen can make tonight: the atoms are numbers, and the names are the caller's
names = ["flour", "water", "yeast", "oven", "dough", "bread", "toast"]
names += ["eggs", "cake", "starter"]
at = {name: i for i, name in enumerate(names)}


# a rule: if every atom of the body follows, the head follows; a fact has an empty body
def rule(head, *body):
    return ([at[b] for b in body], at[head])


# four facts; dough by one rule, handed in twice and once with an atom repeated; bread by
# two; a cake that needs eggs; a starter that is fed from itself; and toast, last
given = [
    rule("flour"), rule("water"), rule("yeast"), rule("oven"),
    rule("dough", "water", "flour"), rule("dough", "flour", "water", "flour"),
    rule("bread", "dough", "yeast", "oven"), rule("bread", "dough", "oven"),
    rule("cake", "eggs", "flour", "oven"), rule("starter", "flour", "water", "starter"),
    rule("toast", "bread"),
]
rules = HornRules(len(names), given)
# one form: each body ascending, the rules ascending by head and then body, no repeats, so
# the order they are handed in changes nothing, to the byte; a rule's index is its place
again = HornRules(len(names), list(reversed(given)))
same = said(again.digest() == rules.digest())
print(f"{len(given)} rules handed in, {len(rules)} in one form; in reverse the same: {same}")


# a rule written with the names: its head, and the body it follows from
def written(index):
    body, head = rules.rule(index)
    return names[head] + (" from " + ", ".join(names[b] for b in body) if body else "")


for index in range(len(rules)):
    print(f"  {index}: {written(index)}")

# what follows, a round at a time: round 1 the facts, and each round every head whose
# body is in the rounds before it; an atom's stage is its round, and its reason the
# least rule that gives it there
closure = horn_closure(rules)
told = [f"{names[a]} {closure.stage(a)} by {closure.reason(a)}" for a in closure.derived()]
print(f"what follows, each at its stage by its reason:\n  {', '.join(told)}")
# the atoms that follow are closed under the rules: that is why no other atom follows, and
# a rule whose body holds its own head gives it only once it follows by another
left = ", ".join(names[a] for a in range(len(names)) if not closure.follows(a))
print(f"what does not: {left}")
# a derivation: the reason of the atom and of every atom it rests on, by stage
steps = " ".join(str(r) for r in closure.derivation(rules, at["toast"]))
print(f"toast is derived by the rules {steps}")

# the check reads the rules and a closure, never makes one, and accepts one closure alone
print(f"checked: {refusal(lambda: horn_check(rules, closure))}")
fewer = HornRules(len(names), given[:-1])
short = horn_closure(fewer)
print(f"without the toast rule:\n  {refusal(lambda: horn_check(rules, short))}")
# more rules lose no atom and raise no stage: with eggs bought, the cake follows too
bought = HornRules(len(names), given + [rule("eggs")])
more = horn_closure(bought)
kept = all(more.follows(a) and more.stage(a) <= closure.stage(a) for a in closure.derived())
cake = more.stage(at["cake"])
print(f"with eggs bought: cake at stage {cake}; no atom lost, no stage raised: {said(kept)}")

# each value has one form in bytes: a header line, then 4-byte numbers, little-endian
data = closure.bytes()
read = HornClosure.read(data)
back = said(read.digest() == closure.digest())
print(f"rules {len(rules.bytes())} bytes, closure {len(data)}, read back the same: {back}")
print(f"  digests {rules.digest()[:16]} and {closure.digest()[:16]}")
# an atom past the last is refused, a head or a body atom alike
print(f"a body atom 10: {refusal(lambda: HornRules(len(names), [([10], 0)]))}")
