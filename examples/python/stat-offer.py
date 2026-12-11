from fractions import Fraction
from fastwsp.measure.stat import offer, random_pick, random_pick_cases

q = Fraction(1, 5)
for k in (1, 2, 4, 8):
    print(f"k = {k}: a right one among them {offer(q, k)}, a random pick right {random_pick(q, k)}")
cases = random_pick_cases([(1, 4), (2, 4), (0, 3)])
print("cases of 1 right in 4, 2 in 4, 0 in 3: a random pick right", cases)
