from fastwsp import BudgetSpent
from fastwsp.ground.pattern import Automaton, Pattern

a, b = Pattern.symbols([(97, 97)]), Pattern.symbols([(98, 98)])
p = Pattern.seq([a, b]).star()
assert Automaton.compile(p, 3).states == 3
try:
    Automaton.compile(p, 2)
    raise AssertionError("a budget of 2 states held 3")
except BudgetSpent as refused:
    assert refused.budget == 2
