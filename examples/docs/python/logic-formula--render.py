from fastwsp.ground.logic import canonical

text = canonical("statement p\nstatement q\nreal x\nc:(p and q)and not(x-1>=-x)\n")
assert text == "statement p\nstatement q\nreal x\nc: (p and q) and not x - 1 >= -x\n"
# The value crosses as its text: read again, it writes the same.
assert canonical(text) == text
