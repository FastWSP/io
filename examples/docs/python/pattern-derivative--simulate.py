from fastwsp.ground.pattern import Pattern, simulate

a, b = Pattern.symbols([(97, 97)]), Pattern.symbols([(98, 98)])
p = Pattern.seq([a, b]).star()
assert (simulate(p, b"abab"), simulate(p, b"aba")) == (True, False)
