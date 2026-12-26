from fastwsp.know.read import RuleList

text = "if x0 <= 1: 1\nelif x1 >= 1 and x0 - x2 >= 1: 2\nelif x1 >= 1: 1\nelse: 0"
reading = RuleList(text, 3, 3)
print(reading)
print("size", reading.size)
at = reading.decide
print("at [1, 7, 0]:", at([1, 7, 0]), " at [5, 3, 1]:", at([5, 3, 1]))
text = "if x0 < 2: 1\nelif x0 - x2 >= 1 and x1 >= 1: 2\nelif x1 >= 1: 1\nelse: 0"
reordered = RuleList(text, 3, 3)
print("reordered comparisons:", "equal" if reading == reordered else "different")

try:
    RuleList("if x0 * x1 >= 1: 1\nelse: 0", 3, 3)
except Exception as e:
    print(type(e).__name__, e)
