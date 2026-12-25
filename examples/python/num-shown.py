from fractions import Fraction

from fastwsp import Refused
from fastwsp.ground.num import Shown, verify_reading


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


# an order for loaves of at least 0.54 kg, weighed on the bakery's old scale, which shows
# one place, and on its new one, which shows two: a reading stands for every weight that
# rounds to it, between two ends, and says of 0.54 only what both ends say
least = Fraction(27, 50)
for reading in ["0.5", "0.50", "0.54", "0.56"]:
    s = Shown.read(reading)
    print(f"{reading} kg: {s.lo} to {s.hi}, against 0.54: {s.against(least)}")
# a quarter kilo, rounded with ties to even, shows 0.2 and lies at its upper end
quarter = Shown.read("0.2")
print(f"0.2 kg: {quarter.lo} to {quarter.hi}, against 1/4: {quarter.against(Fraction(1, 4))}")

# each reading written back as its one decimal, and a weight already on its places
back = [f"{d} as {Shown.read(d).decimal()}" for d in ["007.10", "-0.0"]]
placed = Shown(least, 2).decimal()
print(f"written back: {', '.join(back)}; 27/50 at 2 places: {placed}")

# the new scale's reading as bytes and their digest; the checker, which reads the text
# itself, holds its ends and its side, and finds an upper end of 1/2
s = Shown.read("0.50")
print(f"0.50: {len(s.bytes())} bytes, digest {s.digest()[:16]}")


def check(hi):
    return verdict(verify_reading("0.50", least, s.lo, hi, "below"))


print(f"  its reading checked: {check(s.hi)}")
print(f"  an upper end of 1/2: {check(Fraction(1, 2))}")

# refused: a reading with a decimal comma, one of 37 digits, and a third at two places
print(f"0,5: {refusal(lambda: Shown.read('0,5'))}")
print(f"37 digits: {refusal(lambda: Shown.read('1' * 37))}")
print(f"a third: {refusal(lambda: Shown(Fraction(1, 3), 2))}")
