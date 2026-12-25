from fastwsp.ground.pattern import Automaton, Pattern

a, b = Pattern.symbols([(97, 97)]), Pattern.symbols([(98, 98)])
p = Pattern.seq([a, b]).star()
assert p.text() == "pattern\nclass 97-97\nclass 98-98\nseq 2\nstar\n"
assert p.digest() == "f6aa237de023bb6f013250fe2ff5123db1ca6ac3e57a6570ac721549225f3bd3"
machine = Automaton.compile(p, 3)
assert machine.matches(b"abab") and not machine.matches(b"aba")
