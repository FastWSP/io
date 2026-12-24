from fractions import Fraction

from fastwsp.ground.lex import Splitter, log_likelihood, pair_likelihood

# fastwsp holds no language: the rules that cut a text into words come in as a value
splitter = Splitter.read("splitter\nterminators . ! ?\nclosers \" ' )\nopeners \" ' (\nabbreviations\ninitials no\nlist-markers\napostrophes '\njoiners . ,")
text = ("High water came at noon. The keeper lit the lamp at dusk, and the lamp burned all night. "
        "At low water the rocks stood clear, and the keeper walked out to count the seals. High water covered the rocks again by dark. "
        "At low water next day the seals were gone. The keeper wrote it down: low water at six, high water at noon, the lamp lit at dusk.")
words = splitter.words(text)
count = words.count


def follows(first, second):
    return sum(1 for a, b in zip(words, words[1:]) if a == first and b == second)


print(f"{len(words)} words; low {count('low')} times, water {count('water')}, the {count('the')}, keeper {count('keeper')}")


# does the second word follow the first more often than it follows any other word? 7.88 is the 99.5% point of chi-squared
def way(found):
    return "more often than after other words" if found.ordering > 0 else "less often than after other words" if found.ordering < 0 else "as often as after other words"


def over(found, threshold):
    said = found.reaches(threshold)
    return "too near to say" if said is None else "yes" if said else "no"


for first, second in [("low", "water"), ("the", "keeper"), ("at", "noon"), ("the", "the")]:
    found = pair_likelihood(follows(first, second), count(first), count(second), len(words))
    k1, n1, k2, n2 = found.counts
    print(f"  {first} {second}: {k1} of {n1} against {k2} of {n2}, {way(found)}, ratio about {found.ratio.lo:.2f}, over 7.88: {over(found, Fraction(788, 100))}")

# Dunning (1993), rows of his Table 2 by their four counts, of 31,777 pairs each: the pair, the first word without
# the second, the second without the first, and neither. Read by rows or by columns, the ratio is the one he prints
for printed, ab, a_only, b_only, neither in [("270.72", 110, 2442, 111, 29114), ("263.90", 29, 13, 123, 31612), ("167.23", 10, 0, 3, 31764), ("61.61", 3, 0, 0, 31774)]:
    rows, columns = log_likelihood(ab, ab + a_only, b_only, b_only + neither).ratio, log_likelihood(ab, ab + b_only, a_only, a_only + neither).ratio
    close = rows.hi - rows.lo < 1e-9 and columns.hi - columns.lo < 1e-9
    print(f"  printed {printed}: by rows {rows.lo:.2f}, by columns {columns.lo:.2f}, each enclosed within {'a billionth' if close else 'more'}")

# Kiss & Strunk (2006), Table 1: four words after a sentence's end, of 35,775 ends among 847,207 tokens, the count
# of their Table 7. All four pass their threshold of 30; only which way each leans tells a word that starts
# sentences from one that seldom does
for word, second, pair in [("ist", 9758, 182), ("zu", 7643, 71), ("dennoch", 231, 80), ("erstens", 38, 21)]:
    found = pair_likelihood(pair, 35775, second, 847207)
    print(f"  {word}: ratio about {found.ratio.lo:.4f}, over 30: {over(found, 30)}, {way(found)}")
