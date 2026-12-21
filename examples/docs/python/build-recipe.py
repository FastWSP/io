from fastwsp.law.count import params
from fastwsp.make.build import realize, Recipe

recipe = Recipe("parity(8)")
net = realize(recipe)
# 9 characters of recipe for 81 parameters.
assert recipe.length == 9
assert params(net.widths) == 81
assert realize(Recipe("then(conj(2), neg())")).widths == [2, 1, 1, 1]
