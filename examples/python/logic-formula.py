from fastwsp import GrammarError
from fastwsp.ground.logic import canonical, clauses, digest, rows, value
from fastwsp.ground.lp import feasible


def said(x):
    return str(x).lower()


# a school trip's rules, written loosely by hand: a whole number of pupils, a real cost
# and whether a coach is hired, then four claims, each a name and a formula over them
loose = "\n".join([
    "whole pupils", "real cost", "statement coach", "",
    "size:pupils<=40", "floor: 30 <= pupils", "budget: coach implies cost<300",
    "price: cost = 10 pupils+50",
]) + "\n"
names, numbers = ["size", "floor", "budget", "price"], ["pupils", "cost"]
# the text read and written again in its one form, one space between tokens
text = canonical(loose)
print("the rules in their one form:")
for line in text.splitlines():
    print(f"  {line}")
# the digest is of that form, so the loose text has the same one
mark = digest(text)
same = said(digest(loose) == mark)
print(f"digest {mark[:16]}, the loose text's the same: {same}")

# each claim answered at a full assignment: the coach, then the pupils and the cost
for coach in [True, False]:
    answers = value(text, [coach], [30, 350])
    told = ", ".join(f"{n} {said(v)}" for n, v in zip(names, answers))
    print(f"coach {said(coach)}, 30 pupils at 350: {told}")


# a base row written with the numbers' names, a coefficient of 1 left out
def written(a, b, strict):
    terms = ""
    for c, name in zip(a, numbers):
        t = str(c)
        if t == "0":
            continue
        size = t.lstrip("-")
        term = name if size == "1" else f"{size} {name}"
        if t.startswith("-"):
            terms += f" - {term}" if terms else f"-{term}"
        else:
            terms += f" + {term}" if terms else term
    return f"{terms} {'<' if strict else '<='} {b}"


# the normal form: the statements are variables from 1, then each comparison's base row,
# a · x <= b or a · x < b, then one variable for each joined part
statements, base, definitions, found, tops = clauses(text)
last = statements + len(base)
print(f"{len(base)} base rows, variables {statements + 1} to {last}:")
for v, (a, b, strict) in enumerate(base, statements + 1):
    print(f"  {v}: {written(a, b, strict)}")
# a claim's literal is true exactly when the claim is: a not turns its sign, so floor is
# not pupils < 30, and a joined part takes a definition, given both ways by its clauses
literals = " ".join(str(t) for t in tops)
print(f"{definitions} definitions, {len(found)} clauses; the claims' literals {literals}")
for name, top in zip(names, tops):
    if abs(top) > last:
        mine = [c for c in found if top in c or -top in c]
        shown = " ".join("[" + " ".join(str(x) for x in c) + "]" for c in mine)
        print(f"  {name}, {top}: {shown}")

# with the coach, budget asks its row 4 to hold; the literals of size and floor, that row
# and price's two, read off the clauses, give the rows a linear program decides
for coach, chosen in [(True, [2, -3, 4, 5, -6]), (False, [2, -3, 5, -6])]:
    picked, strict = rows(text, chosen)
    answer = feasible(picked, strict)
    if answer[0] == "point":
        pupils, cost = answer[1]
        print(f"coach {said(coach)}: a point, {pupils} pupils at {cost}")
    else:
        y = answer[1]
        # the rows times y, added: the left sides cancel and the right sides add to t
        t = sum(v * b for v, (_, b) in zip(y, picked))
        shown = ", ".join(str(v) for v in y)
        print(f"coach {said(coach)}: none, y = ({shown}), so 0 <= {t}")

# one unreadable line refuses the whole text, and each is named with its number: a
# declaration after a claim does not read, so cost is not declared where price uses it
bad = "whole pupils\nsize: pupils <= forty\nreal cost\nprice: cost = 10 pupils\n"
try:
    canonical(bad)
except GrammarError as e:
    print("a text with a word for a number:")
    for line, reason in e.errors:
        print(f"  line {line}: {reason}")
