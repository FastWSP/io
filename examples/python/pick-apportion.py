from fastwsp.ground.pick import Shares, apportion, verify_shares


# what the checker says of shares: that they hold, or each reason they fail, a line each
def verdict(reasons):
    return "\n  ".join(["fails", *reasons]) if reasons else "holds"


# four villages share the 11 seats of a festival committee by how many live in each
villages = ["Ashby", "Brook", "Coldwell", "Dunmore"]
people = [2900, 1900, 800, 600]
lived = ", ".join(f"{village} {n}" for village, n in zip(villages, people))
print(f"11 seats among {lived}")


# each method's one fair answer: by largest remainders, by rounding down, at one half
def seated(seats):
    return ", ".join(f"{village} {n}" for village, n in zip(villages, seats))


for method in ["hamilton", "jefferson", "webster"]:
    shares = apportion(people, 11, method)
    print(f"  {method}: {seated(shares.only)}")
# a twelfth seat by largest remainders takes one of Coldwell's
twelve = apportion(people, 12, "hamilton")
print(f"12 seats, hamilton: {seated(twelve.only)}")

# Dunmore grows to 800, as many as Coldwell: by largest remainders the last seat is as
# fairly one's as the other's, and the value holds both answers, picking neither
grown = [2900, 1900, 800, 800]
tie = apportion(grown, 11, "hamilton")
between = f"{tie.open} open between {' and '.join(villages[i] for i in tie.tied)}"
print(f"Dunmore at 800: {seated(tie.sure)} sure, {between}")
# the committee settles a tie by its own rule: the value gives each choice's answer
for chosen in tie.tied:
    print(f"  to {villages[chosen]}: {seated(tie.answer([chosen]))}")
# two answers asked whether they are fair: the second gives the open seat to Brook
asked = [(5, 3, 2, 1), (5, 4, 1, 1)]
fair = [f"{' '.join(map(str, seats))} {str(tie.contains(seats)).lower()}" for seats in asked]
print(f"fair by largest remainders: {'; '.join(fair)}")
# its text is its bytes, and the SHA-256 names it
parts = tie.text().rstrip().split("\n")
print(f"its text: {'; '.join(parts)}, digest {tie.digest()[:16]}")

# the checker scales the claims again and calls nothing of apportion
print(f"the shares made: {verdict(verify_shares(grown, tie))}")
# the seat given to Coldwell outright, as if nothing tied
outright = Shares("hamilton", 11, [5, 3, 2, 1], [], 0)
print(f"Coldwell outright: {verdict(verify_shares(grown, outright))}")
