from fractions import Fraction
from fastwsp.ground.graph import Rows
from fastwsp.measure.rank import pagerank

# Five pages and their links: page 0 links to page 1 twice, and the two count twice;
# page 4 links nowhere
links = [(0, 1, 1), (0, 2, 1), (0, 1, 1), (1, 2, 1), (2, 0, 1), (3, 0, 3), (3, 2, 1)]
rows = Rows(5, links)
# PageRank personalised to page 0, d = 17/20:
# iterated in doubles until the order of the top 5 is proved
pr = pagerank(rows, [(0, Fraction(1))], Fraction(17, 20), 5, 1000)
print(f"after {pr.steps} steps each estimate is proved within "
      f"{pr.radius:.2e} of the true PageRank")
for v, e in enumerate(pr.estimates):
    print(f"page {v}: about {e:.6f}")
# pages 3 and 4, which nothing from page 0 reaches, tie exactly: one group, never split
decided = "yes" if pr.decided else "no, a tie is given whole"
print(f"the top 5 in order: {pr.groups}; every place decided: {decided}")
