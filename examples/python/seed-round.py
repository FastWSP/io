from fractions import Fraction

from fastwsp import Refused
from fastwsp.ground.seed import Rounded, round_onto, verify_rounded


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


# a rounding: its two neighbours on the grid, the chance of going up, and the result
def told(r):
    return f"{r.low} or {r.high}, up with chance {r.chance}: {r.result}"


# a day's flour, 7/3 sacks, ordered in half sacks: rounded onto the halves, up with the
# chance of its remainder, by one uniform draw on the stream round of seed 7 at 0
flour, half = Fraction(7, 3), Fraction(1, 2)
day = round_onto(flour, half, 7, "round", 0)
print(f"7/3 sacks: {told(day)}")
size = f"{len(day.bytes())} bytes, digest {day.digest()[:16]}"
print(f"  words read {day.used}; {size}")
# a week, each day read from where the one before stopped, since a rounding never moves
# the stream; each day's chance is the same 2/3
week, at = [], 0
for d in range(7):
    r = round_onto(flour, half, 7, "round", at)
    week.append(str(r.result))
    at = r.at + r.used
print(f"a week: {' '.join(week)}")

# the paper's two numbers: 1 + 0.1 onto the whole numbers, up with chance 1/10, and a
# value a quarter of the way, up with chance 1/4; on the grid nothing is drawn
for x in [Fraction(11, 10), Fraction(5, 4)]:
    print(f"{x}: {told(round_onto(x, Fraction(1), 7, 'round', 0))}")
on = round_onto(Fraction(5, 2), half, 7, "round", 0)
print(f"5/2 onto halves: {told(on)}, words read {on.used}")
# moved by three half sacks, or twice the flour in whole sacks: one draw, the same way
moved = round_onto(Fraction(23, 6), half, 7, "round", 0)
twice = round_onto(Fraction(14, 3), Fraction(1), 7, "round", 0)
print(f"23/6 onto halves: {told(moved)}; 14/3 onto wholes: {told(twice)}")

# the checker replays the draw from the words alone, and finds a day said to go down
print(f"  the day checked: {verdict(verify_rounded(7, 'round', day))}")
down = Rounded(flour, half, Fraction(2), Fraction(5, 2), Fraction(2, 3), 0, 1, False)
print(f"  said to go down: {verdict(verify_rounded(7, 'round', down))}")

# refused: a grid of nothing, a part in 2^64, whose chance has too large a denominator,
# and a rounding said to read a word where nothing was drawn
part = Fraction(1, 2**64)
print(f"a grid of 0: {refusal(lambda: round_onto(flour, Fraction(0), 7, 'round', 0))}")
print(f"a part in 2^64: {refusal(lambda: round_onto(part, Fraction(1), 7, 'round', 0))}")


def forged():
    x = Fraction(5, 2)
    return Rounded(x, half, x, x, Fraction(0), 0, 1, False)


print(f"a word read on the grid: {refusal(forged)}")
