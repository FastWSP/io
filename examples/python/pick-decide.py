from fractions import Fraction

from fastwsp.ground.pick import Decision, Rule, decide, verify_decision


# what the checker says of a decision: that it holds, or each reason it fails, a line each
def verdict(reasons):
    return "\n  ".join(["fails", *reasons]) if reasons else "holds"


# four cakes at a village show, each marked out of 10 by three judges; a cake's score is
# its mean mark, an exact fraction
cakes = ["lemon", "ginger", "plum", "walnut"]
marks = [(8, 9, 9), (9, 9, 7), (7, 8, 8), (9, 8, 9)]
scores = [Fraction(a + b + c, 3) for a, b, c in marks]
scored = ", ".join(f"{cake} {score}" for cake, score in zip(cakes, scores))
print(f"the scores: {scored}")


# a decision names every cake within the margin of the best, or none, and never picks
# among them: one is a choice, two or more a tie the show settles by its own rule
def named(options):
    return ", ".join(cakes[i] for i in options)


def told(d):
    return f"{d.verdict} {named(d.tied)}; best {d.best}, the rest {d.gap} behind"


level = decide(scores, Rule(0))
print(f"at a margin of 0: {told(level)}")
near = decide(scores, Rule(Fraction(1, 3)))
print(f"at a margin of 1/3: {told(near)}")
# with walnut withdrawn, lemon leads ginger by more than the margin: it is chosen
three = decide(scores[:3], Rule(0))
lead = f"{cakes[three.choice]} {three.verdict}, ahead by {three.gap}"
print(f"walnut withdrawn: {lead}")
# a floor the best must reach: a prize only at a score of 9 or more, so none is given
floor = decide(scores, Rule(0, at_least=9))
print(f"a prize at 9 or more: {floor.verdict}, best {floor.best}, none tied")

# the decision carries its rule, and its text is its bytes; the SHA-256 names it
parts = level.text().rstrip().split("\n")
print(f"its text: {'; '.join(parts)}")
print(f"digest {level.digest()[:16]}; at 1/3, {near.digest()[:16]}")
# a mark more for every cake from every judge moves the best by 1 and nothing else
raised = decide([Fraction(a + b + c + 3, 3) for a, b, c in marks], Rule(0))
print(f"a mark more each: {told(raised)}")

# the checker reads the scores and a decision, and calls nothing of decide
print(f"the decision made: {verdict(verify_decision(scores, level))}")
# lemon alone, walnut left out of the tie
alone = Decision(Rule(0), 4, Fraction(26, 3), [0], Fraction(1, 3))
print(f"lemon alone: {verdict(verify_decision(scores, alone))}")
# the tie as it is, the rest said to be 1 behind
wide = Decision(Rule(0), 4, Fraction(26, 3), [0, 3], 1)
print(f"a gap of 1: {verdict(verify_decision(scores, wide))}")
