from fractions import Fraction
from fastwsp.measure.stat import se, se_variance, se_paired, se_paired_variance

m = 128
for right in (102, 107):
    p = Fraction(right, m)
    print(f"{right} of {m} right: SE {se(p, m)}, squared {se_variance(p, m)}")
paired, squared = se_paired(7, 2, m), se_paired_variance(7, 2, m)
print(f"won 7, lost 2 of {m}: paired SE {paired}, squared {squared}")
