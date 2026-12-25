from fractions import Fraction

from fastwsp import Refused
from fastwsp.make.data import BayesPrefix, NaiveBayesFold, bayes_prefix, verify_bayes_prefix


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


# a village newsletter's letters, read out a word at a time: is this one about the
# garden or the kitchen? A word is its number in this list; the fold counts the first
# six, and "dear", the seventh, is a word it never counted
words = ["seed", "soil", "rose", "flour", "oven", "jam", "dear"]
classes = ["garden", "kitchen"]
garden = [[0, 1, 2], [0, 0, 1], [2, 1, 2], [0, 2]]
kitchen = [[3, 4], [3, 5, 5], [4, 5, 3], [5, 4]]
fold = NaiveBayesFold(6, len(classes))
for d in garden:
    fold.add(d, 0)
for d in kitchen:
    fold.add(d, 1)


# where a prefix ends, in the letter's own words, and which class it proves ahead
def told(p, letter):
    if p.words is None:
        return f"no prefix of the {p.total} words"
    said = " ".join(words[w] for w in letter[: p.words])
    return f'after {p.words} of {p.total}, "{said}": {classes[p.leader]} ahead'


# a letter, and the fewest of its words after which garden is proved ahead by odds of
# 8: each score is held as [score, score + width), and a lead counts only past the width
letter = [0, 2, 5, 1, 2, 0]
print(f"the letter: {' '.join(words[w] for w in letter)}")
eight = bayes_prefix(fold, letter, 8, 16)
print(f"odds 8 at 16 places: {told(eight, letter)}")
scores = f"{eight.leader_score} and {eight.runner_up_score}"
lead = f"lead {eight.proved_lead}, bar {eight.bar}"
print(f"  scores {scores}, width {eight.width}; {lead}")


# the real odds after each word, to a tenth, from the fold's own counts: the ratio of the
# classes' documents, times each word's (1 + its count) / (6 + the class's words) in one
# over the other
def weight(c, w):
    return (1 + fold.count(c, w)) / (fold.terms + fold.tokens[c])


exact = fold.documents[0] / fold.documents[1]
odds = []
for w in letter:
    exact *= weight(0, w) / weight(1, w)
    odds.append(f"{exact:.1f}")
print(f"  the real odds word by word: {', '.join(odds)}")
# here higher odds take more of the letter, though no law says they must, and past what
# the whole letter holds there is none
for o in [32, 128, 512]:
    print(f"odds {o}: {told(bayes_prefix(fold, letter, o, 16), letter)}")
# "fewest" is the fewest the enclosure proves: at fewer binary places each score is held
# more loosely, and at 0 a unit is a whole bit, the width two units a word
for places in [16, 4, 0]:
    p = bayes_prefix(fold, letter, 64, places)
    print(f"odds 64 at {places} places: {told(p, letter)}")
# a word the fold never counted moves no score: it moves only where the prefix ends
dear = [6, *letter]
with_dear = bayes_prefix(fold, dear, 8, 16)
pairs = [(p.leader_score, p.runner_up_score) for p in (with_dear, eight)]
same = str(pairs[0] == pairs[1]).lower()
print(f'with "dear" first: {told(with_dear, dear)}; the same scores: {same}')

# the answer is its own certificate: its text, its bytes and its SHA-256
lines = eight.text().rstrip("\n").split("\n")
print(f"its text: {'; '.join(lines[:3])}; ... {lines[-1]}")
print(f"{len(eight.bytes())} bytes, digest {eight.digest()[:16]}")
# the checker forms each score again from the fold's counts, calling nothing of the method
print(f"the answer: {verdict(verify_bayes_prefix(fold, letter, eight))}")
early = BayesPrefix(
    eight.odds, eight.frac_bits, eight.bar, eight.total, eight.words - 1,
    eight.known - 1, eight.leader, eight.runner_up, eight.leader_score,
    eight.runner_up_score,
)
print(f"a word sooner: {verdict(verify_bayes_prefix(fold, letter, early))}")

# refused: odds below 1, more than 48 binary places, and a fold of one class
print(f"odds 1/2: {refusal(lambda: bayes_prefix(fold, letter, Fraction(1, 2), 16))}")
print(f"49 places: {refusal(lambda: bayes_prefix(fold, letter, 8, 49))}")
alone = NaiveBayesFold(6, 1)
alone.add(garden[0], 0)
print(f"one class: {refusal(lambda: bayes_prefix(alone, letter, 8, 16))}")
