from fastwsp.ground.bits import Bits
from fastwsp.measure.stat import choose, split_gain, ChoiceFold

# Eight candidates in play, and three yes-or-no questions, each the set it answers yes for.
alive = Bits.full(8)
questions = [
    Bits(8, [0, 1, 2, 3]),  # halves them
    Bits(8, [0, 2, 4, 6]),  # halves them another way
    Bits(8, [7]),           # singles one out
]
# Each candidate is its own class, so a question's gain is its split's: yes against no.
gains = []
for q in questions:
    yes = alive.intersection_count(q)
    gains.append(split_gain([yes, alive.count - yes]))
# The two halvings tell one bit each, exactly: the tie is given whole, for the caller to settle.
choice = choose(gains)
assert choice.best == [0, 1]
# The same choice one gain at a time, each let go once added: the fold holds the best alone.
fold = ChoiceFold()
for g in gains:
    fold.add(g)
assert fold.choice == choice
# Once the first halving is answered "yes", it tells nothing more, and is never chosen.
narrowed = alive.intersection(questions[0])
again = narrowed.intersection_count(questions[0])
assert choose([split_gain([again, narrowed.count - again])]) is None
