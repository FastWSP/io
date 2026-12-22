from fastwsp.measure.stat import mcnemar

# Fagerland, Lydersen & Laake (2013), their two worked tables: only the pairs that disagree count
for study, wins, losses in [("Bentur et al.", 1, 7), ("Cavo et al.", 6, 16)]:
    t = mcnemar(wins, losses)
    print(f"{study}: {wins} against {losses}, exact p = {t.exact}, about {float(t.exact):.4f}")
# which of the two is called the first changes nothing, and equal counts show no difference at all
print(f"7 against 1: p = {mcnemar(7, 1).exact}; 12 against 12: p = {mcnemar(12, 12).exact}; none against none: p = {mcnemar(0, 0).exact}")
# past 127 discordant items the fraction passes 128 bits; the interval always holds the p
large = mcnemar(400, 600)
print(f"400 against 600: {'no fraction of 128 bits' if large.exact is None else large.exact}, and p lies in {large.bounds}")
try:
    mcnemar(2**28 + 1, 2**29)
except Exception as e:
    print("a smaller count past the walk's steps:", type(e).__name__, e)
