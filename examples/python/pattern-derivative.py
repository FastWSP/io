from fastwsp import Refused
from fastwsp.ground.pattern import Automaton, Pattern, check_spans, simulate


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


# a bakery's day as a log, one letter an event: l the oven lit, b a batch of bread out,
# x the oven out; a text is its symbols, here the bytes of the log
def one(c):
    return Pattern.symbols([(ord(c), ord(c))])


any_ = Pattern.nothing().complement()
# the rule, (IxIbI)′ in the paper's notation with I for anything: no batch comes out once
# the oven is out
rule = Pattern.seq([any_, one("x"), any_, one("b"), any_]).complement()
day = Automaton.compile(rule, 16)
print(f"the rule: {rule.nodes} nodes, {day.states} states, {len(day.cuts)} letters")
# the automaton's own lines: the letters' first symbols, then each state, whether it
# accepts, whether it can still reach one that does, and its next state by each letter
for line in day.text().rstrip("\n").split("\n")[3:]:
    print(f"  {line}")
for log in [b"lbbbx", b"lbbxlb", b"lbxx"]:
    at = day.dead_at(log)
    kept = "kept" if day.matches(log) else "broken"
    print(f"  {log.decode()}: {kept}, {'never dead' if at is None else f'dead after {at}'}")

# the derivative by a symbol is the pattern of what may follow it: after an x, a b breaks
# the rule and an l does not
after_x = rule.derivative(120)


def then(c):
    return str(after_x.derivative(ord(c)).nullable).lower()


follows = f"then b: {then('b')}, then l: {then('l')}"
print(f"after x: {after_x.kind}, {after_x.nodes} nodes; {follows}")
# the second matcher takes no derivative and must agree: the rule matches x and then a
# text exactly where what may follow an x matches that text
for rest in [b"lb", b"ll"]:
    whole = str(simulate(rule, b"x" + rest)).lower()
    alone = str(simulate(after_x, rest)).lower()
    print(f"  x{rest.decode()}: {whole}, {rest.decode()} after x: {alone}")
# one normal form: the rule with itself, and the rule's double negation, are the rule
again = Pattern.both([rule, rule.complement().complement()])
same = str(again.digest() == rule.digest()).lower()
print(f"it and its double negation: the rule itself: {same}")

# to find: the runs of batches, leftmost and longest, in a week's logs on one line
run = Pattern.seq([one("b"), one("b").star()])
find = Automaton.compile(run, 16)
week = b"lbbx lbx lbbbx"
spans = find.spans(week, 1000)
print(f"runs of b: {', '.join(f'{s}..{e}' for s, e in spans)}")
# the checker reads the pattern, not the automaton: the true list holds, a run cut short
# is found
print(f"  the runs: {verdict(check_spans(run, week, spans))}")
short = [(1, 2), *spans[1:]]
print(f"  a run cut short: {verdict(check_spans(run, week, short))}")

# a pattern's bytes are its text, and read back it is the same value; a text not in the
# normal form is refused
lines = run.text().rstrip("\n").split("\n")
print(f"b b*: {'; '.join(lines)}")
back = Pattern.read(run.text())
read = str(back.digest() == run.digest()).lower()
print(f"  {len(run.bytes())} bytes, read back the same: {read}")
unsorted = "pattern\nclass 98-98\nclass 120-120\nalt 2\n"
print(f"  unsorted: {refusal(lambda: Pattern.read(unsorted))}")
digest = day.digest()[:16]
print(f"the rule's automaton: {len(day.bytes())} bytes, digest {digest}")

# refused: a budget below the rule's states, and a range that runs backwards
print(f"2 states: {refusal(lambda: Automaton.compile(rule, 2))}")
print(f"z to a: {refusal(lambda: Pattern.symbols([(122, 97)]))}")
