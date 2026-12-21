from fractions import Fraction
from fastwsp.ground.text import parse
from fastwsp.law.sym import canonical, permute, rescale

xor = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, 1, 1, 1]\nL1.b[:] = [0, -1]\n"
            "L2.W[:, :] = [1, -2]\nL2.b[:] = [0]")
moved = rescale(permute(xor, "L1", [1, 0]), "L1", 0, Fraction(5, 2))
# Two settings of one function under the symmetries share one canonical form.
assert moved != xor
assert canonical(moved) == canonical(xor)
