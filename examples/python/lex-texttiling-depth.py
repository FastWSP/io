from fractions import Fraction
from fastwsp.ground.lex import block_scores, tile

vocabulary = ["goal", "match", "team", "score", "bread", "oven", "sugar", "flour"]
sport = ("goal match team goal score match team goal the match score team goal match "
         "the team score goal match team")
food = ("bread oven sugar flour bread the oven sugar bread flour oven sugar the "
        "bread flour sugar oven bread sugar flour")
words = (sport + " " + food + " " + " ".join(sport.split()[:12])).split()
tokens = [vocabulary.index(w) if w in vocabulary else None for w in words]
scores = block_scores(tokens, 4, 2, 16)

# TextTiling's depth stage on any exact gap scores: smoothed, each gap's depth,
# then the boundaries, deepest first
for cutoff in ["liberal", "conservative", Fraction(40000)]:
    t = tile(scores, 2, 1, cutoff, 2)
    print(f"cutoff {cutoff}: boundaries at gaps {t.boundaries}")
t = tile(scores, 2, 1, "conservative", 2)
print("smoothed:", " ".join(str(v) for v in t.smoothed))
print("depths:", " ".join(str(v) for v in t.depths))
after = [str(4 * (g + 1)) for g in t.boundaries]
print("so the topics change after tokens", ", ".join(after))
