from fractions import Fraction

from fastwsp import Refused
from fastwsp.measure.sample import Quantile, check_quantile, quantile


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


def said(value):
    return str(value).lower()


# the nine who finished a village run, their times in seconds, fastest first
times = [1290, 1302, 1315, 1340, 1366, 1381, 1420, 1455, 1510]

# the time a quarter of the field had beaten, by each of the nine rules, with the places
# of the two times it is formed from and the weight of the later one; none is a default
print(f"the quarter mark of {len(times)} times:")
for rule in range(1, 10):
    q = quantile(times, Fraction(1, 4), rule)
    source = f"places {q.lower_index} and {q.upper_index}, weight {q.weight}"
    print(f"  rule {rule}: {q.value} s, from {source}")

# the middle time: seven rules give the fifth runner's, and rules 3 and 4 do not
middle = [str(quantile(times, Fraction(1, 2), rule).value) for rule in range(1, 10)]
print(f"the middle time by rules 1 to 9: {', '.join(middle)}")

# the board lists the runners by their numbers, not their times; the check counts that
# list as it stands, and never sorts it: a time is the one at place i where fewer than i
# are below it and at least i are at or below it
board = [1381, 1290, 1455, 1315, 1510, 1340, 1302, 1420, 1366]
q = quantile(times, Fraction(1, 4), 7)
print(f"rule 7 at a quarter, checked against the board: {said(check_quantile(board, q))}")
# the same claim a second slower is not refused: the check answers false
slower = Quantile(q.rule, q.p, q.count, q.lower_index, q.upper_index, q.weight,
                  q.lower, q.upper, Fraction(1316))
print(f"the same claim at 1316 s: {said(check_quantile(board, slower))}")

# the bytes: a line filled to 24, the count and the two places, then five fractions
data = q.bytes()
head = data[:24].decode().rstrip()
print(f'{len(data)} bytes, "{head}", digest {q.digest()[:16]}')
back = Quantile.read(data)
print(f"read back: {said(back == q)}")

# refused: a rule with no number, the board in place of the times in order, and a share
# above the whole field
print(f"rule 0: {refusal(lambda: quantile(times, Fraction(1, 2), 0))}")
print(f"the board as it stands: {refusal(lambda: quantile(board, Fraction(1, 2), 7))}")
print(f"five quarters: {refusal(lambda: quantile(times, Fraction(5, 4), 7))}")
