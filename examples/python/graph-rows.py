from fastwsp.ground.graph import Rows

# Five pages and their links: page 0 links to page 1 twice, and the two count twice; page 4 links nowhere
links = [(0, 1, 1), (0, 2, 1), (0, 1, 1), (1, 2, 1), (2, 0, 1), (3, 0, 3), (3, 2, 1)]
rows = Rows(5, links)
print(f"{rows.nodes} pages, {rows.edges} links once repeats are added")
for u in range(rows.nodes):
    to, counts = rows.row(u)
    shares = ", ".join(f"{v} gets {rows.share(u, v)}" for v in to)  # each an exact share of the row
    print(f"page {u}, links out: {rows.total(u)}" + (f"; {shares}" if shares else ""))
