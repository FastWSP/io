from fastwsp.ground.text import render
from fastwsp.know.shrink import drop_unheard_input
from fastwsp.make.data import from_rule
from fastwsp.make.grow import add_silent_input

d5 = from_rule("D5")
grown = add_silent_input(d5.reference)
back = drop_unheard_input(grown, 3)
print("widths", *("-".join(map(str, n.widths)) for n in (d5.reference, grown, back)))
print("the network it grew from, weight for weight:", render(back) == render(d5.reference))

try:
    drop_unheard_input(d5.reference, 0)
except Exception as e:
    print(type(e).__name__, e)
