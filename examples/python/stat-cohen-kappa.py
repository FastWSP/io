from fastwsp.measure.stat import InterCoderFold, inter_coder

# Artstein & Poesio (2008), Table 4:
# two coders put the same 100 items into three categories;
# row b, column a counts the items the first coder put in a and the second in b
table = [[46, 6, 0], [0, 32, 0], [0, 6, 10]]
fold = InterCoderFold(3)
for b, row in enumerate(table):
    for a, n in enumerate(row):
        fold.add_count(a, b, n)
t = fold.result()
print(f"{t.items} items, {t.agreed} agreed: observed {t.observed}")
# Cohen: each coder's own distribution, so chance is the product of the two coders' shares
print(f"by chance, as Cohen expects it: {t.cohen_expected}")
kappa = t.cohen_kappa
print(f"kappa = (observed - expected) / (1 - expected) = {kappa}, about {float(kappa):.4f}")

# the same from two lists of labels, one item at a time, in any order and split
first = [a for row in table for a, n in enumerate(row) for _ in range(n)]
second = [b for b, row in enumerate(table) for n in row for _ in range(n)]
here, there = InterCoderFold(3), InterCoderFold(3)
here.add_all(first[:40], second[:40])
there.add_all(first[40:], second[40:])
here.merge(there)
same = here.result() == t == inter_coder(first, second, 3)
print("from the labels, split and merged:", "the same" if same else "different")
try:
    inter_coder([1, 1, 1], [1, 1, 1], 3)
except Exception as e:
    print("both coders put every item in one category:", type(e).__name__, e)
