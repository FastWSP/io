from fastwsp.ground.lex import block_scores

vocabulary = ["goal", "match", "team", "score", "bread", "oven", "sugar", "flour"]
sport = ("goal match team goal score match team goal the match score team goal match "
         "the team score goal match team")
food = ("bread oven sugar flour bread the oven sugar bread flour oven sugar the "
        "bread flour sugar oven bread sugar flour")
words = (sport + " " + food + " " + " ".join(sport.split()[:12])).split()
# a token is a term's index, or none for a stop word,
# which counts towards its sequence's size only
tokens = [vocabulary.index(w) if w in vocabulary else None for w in words]

# Hearst (1997): sequences of w = 4 tokens; at each gap, the cosine of the counts
# of the k = 2 sequences either side
scores = block_scores(tokens, 4, 2, 16)
print(f"{len(tokens)} tokens, {len(scores)} gaps between sequences of 4")
print("scores at 16 places:", " ".join(map(str, scores)))
for gap, s in enumerate(scores):
    if s == 0:
        after = 4 * (gap + 1)
        print(f"gap {gap}, after token {after}: the blocks either side share no term")
