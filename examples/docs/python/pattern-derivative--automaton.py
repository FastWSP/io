from fastwsp.ground.pattern import Automaton, Pattern

a = Pattern.symbols([(97, 97)])
p = Pattern.seq([a.star(), Pattern.symbols([(98, 98)])])
machine = Automaton.compile(p, 3)
assert (machine.states, machine.cuts) == (3, (0, 97, 98, 99))
assert machine.spans(b"xaab ab", 100) == [(1, 4), (5, 7)]
