from fastwsp import Refused
from fastwsp.measure.stat import ManyCodersFold, inter_coder, many_coders, verify_many_coders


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


# three judges at the village show grade each of eight jars of jam 0 gold, 1 silver or
# 2 nothing; a row counts how many judges put the jar in each, and every row sums to 3
judged = [
    [0, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 2], [2, 2, 2], [1, 0, 1], [2, 2, 1], [0, 0, 0],
]


def row_of(labels):
    return [labels.count(g) for g in range(3)]


table = [row_of(labels) for labels in judged]
print(f"the rows: {' '.join(''.join(str(n) for n in row) for row in table)}")
jam = many_coders(table, 3)
grades = " ".join(str(n) for n in jam.counts)
counts = f"counts {grades}, {jam.agreeing} agreeing pairs of judgements"
print(f"{jam.items} jars, {jam.coders} judges: {counts}")
print(f"  observed {jam.observed}, by chance {jam.expected}, pi {jam.pi}")
print(f"  {len(jam.bytes())} bytes, digest {jam.digest()[:16]}")

# the fold holds the count of each grade, never the jars: the judges' labels a jar at a
# time, in any order, give the same value, and so do two halves of the table merged
fold = ManyCodersFold(3, 3)
for labels in judged:
    fold.add_labels(labels[::-1])
print(f"folded from the labels: the same: {str(fold.result() == jam).lower()}")
front, back = ManyCodersFold(3, 3), ManyCodersFold(3, 3)
for i, row in enumerate(table):
    (front if i < 4 else back).add(row)
front.merge(back)
print(f"  two halves merged: the same: {str(front.result() == jam).lower()}")

# with two judges it is Scott's pi, as the measure of a pair gives it
pair = ManyCodersFold(3, 2)
for a, b, _ in judged:
    pair.add_labels([a, b])
firsts, seconds = [labels[0] for labels in judged], [labels[1] for labels in judged]
scott = inter_coder(firsts, seconds, 3).scott_pi
print(f"the first two judges: pi {pair.result().pi}, Scott's pi {scott}")
# pi lies from -1/(3 - 1) to 1: least where every jar has the same row, 1 where every jar
# is unanimous
print(f"every jar 2 gold, 1 silver: pi {many_coders([[2, 1, 0], [2, 1, 0]], 3).pi}")
print(f"every jar unanimous: pi {many_coders([[3, 0, 0], [0, 0, 3]], 3).pi}")

# the checker reads the table again with its own counts, and finds a value of another
print(f"the value: {verdict(verify_many_coders(table, 3, jam))}")
later = many_coders(table[1:], 3)
print(f"the value of the last seven jars: {verdict(verify_many_coders(table, 3, later))}")

# refused: a jar only two judges graded, never filled in, and a table whose every
# judgement is one grade, where pi is 0/0
print(f"a jar with a gap: {refusal(lambda: many_coders([[3, 0, 0], [1, 1, 0]], 3))}")
print(f"all gold: {refusal(lambda: many_coders([[3, 0, 0], [3, 0, 0]], 3))}")
