from fastwsp.ground.logic import canonical, value

text = "whole n\nstatement p\nc1: n <= 25\nc2: p implies n >= 32\n"
assert canonical(text) == text
assert value(text, [True], [30]) == [False, False]
