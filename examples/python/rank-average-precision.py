from fastwsp.measure.rank import average_precision

# The TREC appendix's example: relevant documents at ranks 1, 2, 4 and 7
gains = [1, 1, 0, 1, 0, 0, 1]
for base in [None, 4, 5]:
    ap = average_precision(gains, base)
    over = "the relevant retrieved" if base is None else f"a recall base of {base}"
    print(f"over {over}: AP = {ap.exact}, held in {ap.bounds}")  # (1 + 1 + 3/4 + 4/7) over the count
