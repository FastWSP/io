from fastwsp.measure.stat import mcnemar

# Fagerland, Lydersen & Laake (2013): the mid-p is the exact p
# less the chance of the count seen
for study, wins, losses in [("Bentur et al.", 1, 7), ("Cavo et al.", 6, 16)]:
    t = mcnemar(wins, losses)
    p, mid = t.exact, t.mid_exact
    print(f"{study}: {wins} against {losses}, exact p {p} ({float(p):.4f}), "
          f"mid-p {mid} ({float(mid):.4f})")
# at the 5% level the two part: the exact test is the more cautious
cavo = mcnemar(6, 16)
exact = "above" if cavo.bounds.lo > 0.05 else "below"
mid = "below" if cavo.mid_bounds.hi < 0.05 else "above"
print(f"6 against 16 at 0.05: the exact p is {exact}, the mid-p {mid}")
# equal counts: 1 less half the chance of the count seen, so 1/2 with no discordant item
none, one = mcnemar(0, 0), mcnemar(1, 1)
print(f"none against none: mid-p {none.mid_exact}; 1 against 1: mid-p {one.mid_exact}")
# at 127 discordant items no mid-p fits 128 bits; its interval holds it
odd = mcnemar(63, 64)
fraction = "past 128 bits" if odd.mid_exact is None else odd.mid_exact
print(f"63 against 64: p {odd.exact}, mid-p {fraction}, in {odd.mid_bounds}")
