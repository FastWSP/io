from fastwsp.measure.stat import Permutations

# eight plants in one bed: the first four had the new feed, the last four the old
growth = [21, 24, 26, 28, 16, 18, 20, 23]
statistic = lambda order: sum(growth[u] for u in order[:4])  # the growth of whatever stands in the first four places
observed = statistic(range(8))
yn = lambda b: "yes" if b else "no"

# 8! - 1 = 40,319 arrangements besides the data's own: few enough to deal every one
every = Permutations([8], 50_000, 20261220, "stat.example")
values = [statistic(every.arrangement(k)) for k in range(every.count)]
p = every.p_value(observed, values)
print(f"observed {observed}; {every.count} arrangements, exhaustive: {yn(every.exhaustive)}")
print(f"{p.extreme} as large or larger: p = {p.p}, exact: {yn(p.exact)}")

# 999 drawn from a seed instead, each dealt on its own: a little above the exact p, and never 0
drawn = Permutations([8], 999, 20261220, "stat.example")
p = drawn.p_value(observed, [statistic(drawn.arrangement(k)) for k in range(drawn.count)])
print(f"999 drawn: {p.extreme} as large or larger, p = {p.p}, exact: {yn(p.exact)}")
print("arrangement 0 of the draw:", drawn.arrangement(0))
