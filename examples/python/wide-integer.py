from fastwsp import Refused
from fastwsp.ground.wide import (
    Division,
    Root,
    WideInteger,
    check_division,
    check_root,
    divide_digits,
)


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


def wide(n):
    return WideInteger(n, 64)


def said(value):
    return str(value).lower()


# the orders in which a number of runners can cross a line, no two together: for 40
# runners, 40 · 39 · … · 1, exact, under the default budget of 64 limbs
orders = [wide(1)]
for n in range(1, 41):
    orders.append(orders[n - 1] * wide(n))
whole = orders[40]
text = str(whole)
print(f"40 runners: {text} orders")
print(f"  {len(text)} digits in {whole.limbs} limbs of 64 bits, {whole.bits} bits")
# an i128 holds 127 bits and a sign: the orders of 33 runners fit it, and 34's do not
print(f"33 runners: {orders[33].bits} bits; 34 runners: {orders[34].bits} bits")

# a budget of 2 limbs holds the orders of 34 runners; a 35th is refused, never cut short;
# the words are the refusal's own and speak of evaluations; the number is the budget
narrow = orders[34].with_budget(2)
print(f"under 2 limbs: 34 runners, {narrow.limbs} limbs")
print(f"  a 35th runner: {refusal(lambda: narrow * wide(35))}")

# the orders of 40 over those of 38 are 40 · 39, nothing left over
over = whole.div_rem(orders[38])
print(f"the orders of 40 over 38's: {over.quotient}, remainder {over.remainder}")
# 40 · 39 · … · 1 has 38 factors of 2, so it shares 2^38 with 2^160
half = WideInteger(2**80, 64)
twos = half * half
shared = whole.gcd(twos)
print(f"shared with 2^160: {shared}, which is 2^{shared.bits - 1}")

# division is Euclidean, its remainder never negative: 45 minutes before the hour fall in
# the hour before it, at minute 15
early = wide(-45).div_rem(wide(60))
print(f"-45 minutes by 60: hour {early.quotient}, minute {early.remainder}")
# the checker multiplies and adds, and divides nothing: 0 · 60 − 45 is −45 as arithmetic,
# and the checker answers false, its remainder being negative
held = said(check_division(wide(-45), wide(60), Division(wide(-1), wide(15))))
below = said(check_division(wide(-45), wide(60), Division(wide(0), wide(-45))))
print(f"  checked: hour -1, minute 15 {held}; hour 0, minute -45 {below}")


# long division by hand in base 16, its digits least significant first: 12389 by 259, one
# estimate lowered and one taken back, each step counted
def digits(values):
    return " ".join(str(d) for d in values)


hand = divide_digits([5, 6, 0, 3], [3, 0, 1], 4)
quotient, remainder = digits(hand.quotient), digits(hand.remainder)
print(f"12389 by 259 in base 16: {quotient}, remainder {remainder}")
print(f"  {hand.corrections} correction, {hand.add_backs} add-back")
same = wide(12389).div_rem(wide(259))
print(f"  in limbs of 64 bits: {same.quotient}, remainder {same.remainder}")

# the bytes are a line and the limbs; the budget is not among them, and read takes one
data = whole.bytes()
read = WideInteger.read(data, 64)
print(f"{len(data)} bytes, digest {whole.digest()[:16]}")
print(f"  read back the same: {said(read == whole)}")
print(f"  read under 2 limbs: {refusal(lambda: WideInteger.read(data, 2))}")

# the floor of the square root, with what is left over: the one root whose square is not
# above the orders of 40 while the next one's is, by Newton's iteration on whole numbers
root = whole.sqrt_rem()
print(f"the root of the orders of 40: {root.root}, remainder {root.remainder}")
# the checker multiplies once and never divides: one less as the root, with 2s − 1 more
# left over, sums to the orders again and is refused, more than twice the root being left
twice = root.root + root.root
less, more = root.root - wide(1), root.remainder + twice - wide(1)
forged = Root(less, more)
checks = [said(check_root(whole, claim)) for claim in (root, forged)]
print(f"  checked: {checks[0]}; one less, the rest left over: {checks[1]}")
print(f"  the root of -1: {refusal(lambda: wide(-1).sqrt_rem())}")
