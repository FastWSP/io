from fractions import Fraction
from fastwsp.measure.stat import selection_gain

for k in (1, 2, 4, 8, 16):
    gain, bound = selection_gain(k, Fraction(3, 4), 128, 400, 20261204)
    print(f"best of {k}: false gain {gain} = {float(gain):.4f}, bound {bound:.4f}")
