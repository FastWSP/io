from fractions import Fraction

from fastwsp import Refused
from fastwsp.ground.seed import Choice, choose, verify_choice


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


# the jumble sale's raffle: the baker with 1 ticket, the school with 2 and the tea room
# with 3, one drawn in proportion to its tickets on the stream choice of seed 7 at 0, in
# at most 100 uniform draws: a round picks one and accepts it with its tickets over 3
names = ["the baker", "the school", "the tea room"]
tickets = [Fraction(1), Fraction(2), Fraction(3)]


# a draw: the option, the uniform draws it made and the rounds it refused
def told(c):
    return f"{names[c.index]}, in {c.draws} draws, {c.refused} refused"


won = choose(tickets, "plain", 7, "choice", 0, 100)
print(f"the first prize: {told(won)}")
size = f"{len(won.bytes())} bytes, digest {won.digest()[:16]}"
print(f"  words read {won.used}; {size}")
# five more prizes, each drawn from where the one before stopped
prizes, at = [], won.at + won.used
for k in range(5):
    c = choose(tickets, "plain", 7, "choice", at, 100)
    prizes.append(f"{names[c.index]} ({c.draws})")
    at = c.at + c.used
print(f"  then: {', '.join(prizes)}")
# twice the tickets each, the same draw; a stall with none is never drawn
doubled = choose([2 * t for t in tickets], "plain", 7, "choice", 0, 100)
none = choose([Fraction(0), Fraction(2), Fraction(3)], "plain", 7, "choice", 0, 100)
twice, without = names[doubled.index], names[none.index]
print(f"twice the tickets: {twice}; the baker with none: {without}")

# the next word after "the jumble", drawn in proportion to exp of its score, sale 2, hall
# 1 and cakes 0, with no float; one added to every score changes nothing
words = ["sale", "hall", "cakes"]
scores = [Fraction(2), Fraction(1), Fraction(0)]
nxt = [choose(scores, "exp", 7, "word", at, 100) for at in range(4)]
shifted = [choose([s + 1 for s in scores], "exp", 7, "word", at, 100) for at in range(4)]
same = str(all(c == s for c, s in zip(nxt, shifted))).lower()
drawn = " ".join(words[c.index] for c in nxt)
print(f"the next word: {drawn}; shifted, the same: {same}")


# the checker replays the rounds word by word, and finds a first prize said to be the
# tea room's
def check(c):
    return verdict(verify_choice(tickets, 7, "choice", c))


print(f"  the first prize checked: {check(won)}")
print(f"  said to be the tea room: {check(Choice('plain', 3, 2, 0, 2, 2, 0))}")

# refused: a raffle with no tickets, one where nobody bought any, and a budget of one draw
nobody = [Fraction(0)] * 3
print(f"no tickets: {refusal(lambda: choose([], 'plain', 7, 'choice', 0, 100))}")
print(f"none bought: {refusal(lambda: choose(nobody, 'plain', 7, 'choice', 0, 100))}")
print(f"one draw: {refusal(lambda: choose(tickets, 'plain', 7, 'choice', 0, 1))}")
