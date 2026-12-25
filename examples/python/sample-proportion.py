from fractions import Fraction

from fastwsp import Refused
from fastwsp.measure.sample import (
    Proportion, check_proportion, proportion, proportion_at_least
)


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


def said(value):
    return str(value).lower()


# a gardener sowed 30 beans of one kind, and 24 came up; two limits for the share of all
# beans of that kind that come up hold the true share with a chance of at least 19 in 20,
# whatever it is: alpha is 1/20, half of it on each side
came, sown, alpha = 24, 30, Fraction(1, 20)
# each end is a point of a grid and never rounded: the true limit lies less than a step
# above the lower end and less than a step below the upper, so a finer pair lies inside
coarse = proportion(came, sown, alpha, 8, 64)
fine = proportion(came, sown, alpha, 16, 64)
print(f"{came} of {sown} came up; the limits for the share, alpha {alpha}:")
print(f"  on a grid of 256ths, from {coarse.lower} to {coarse.upper}")
print(f"  on a grid of 65536ths, from {fine.lower} to {fine.upper}")


# whether the share is at least a stated one, decided exactly, with no grid
def decide(share):
    return said(proportion_at_least(came, sown, alpha, share, 64))


shares = [Fraction(1, 2), Fraction(3, 5), Fraction(5, 8)]
print(", ".join(f"at least {s} {decide(s)}" for s in shares))

# the check sums the other side of each tail, and never calls the method; the lower end
# moved a step of 1/256 either way, to 79/128 or to 39/64, is answered false
up, down = (Proportion(came, sown, alpha, 8, low, coarse.upper)
            for low in (Fraction(79, 128), Fraction(39, 64)))
checks = [said(check_proportion(claim, 64)) for claim in (coarse, up, down)]
print(f"checked: {checks[0]}; a step higher: {checks[1]}; a step lower: {checks[2]}")

# a budget of fewer limbs stops at a coarser grid, whose pair still holds the limits;
# three limbs do not reach the first level and are refused, the message saying
# evaluations where it counts limbs
for limbs in (6, 4):
    short = proportion(came, sown, alpha, 16, limbs)
    ends = f"{short.bits} bits, {short.lower} to {short.upper}"
    print(f"{limbs} limbs: {ends}, checked: {said(check_proportion(short, 64))}")
print(f"3 limbs: {refusal(lambda: proportion(came, sown, alpha, 16, 3))}")

# the lower end is 0 where none came up, and the upper end is 1 where all did
for seen in (0, sown):
    ends = proportion(seen, sown, alpha, 8, 64)
    print(f"{seen} of {sown}: from {ends.lower} to {ends.upper}")

# the bytes: a line filled to 24, the two counts, then alpha and the two ends
data = coarse.bytes()
head = data[:24].decode().rstrip()
print(f'{len(data)} bytes, "{head}", digest {coarse.digest()[:16]}')

# refused: more beans up than were sown, no chance left outside, and a grid past 64 bits
print(f"31 of 30: {refusal(lambda: proportion(31, sown, alpha, 8, 64))}")
print(f"alpha 0: {refusal(lambda: proportion(came, sown, Fraction(0), 8, 64))}")
print(f"65 bits: {refusal(lambda: proportion(came, sown, alpha, 65, 64))}")
