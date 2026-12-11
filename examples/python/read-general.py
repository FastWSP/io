from fastwsp.make.data import from_rule
from fastwsp.make.fault import plant
from fastwsp.know.read import general, grade, smallest

t = from_rule("D5")
hot = plant(t.reference, "hot_unit", unit=3)
reading = general(hot, t.domain)
print("hot unit 3, read:")
print(reading)
print("agreement {}, size {}".format(*grade(reading, hot, t.domain)))

lower, best, exact = smallest(t.reference, t.domain, weight=1, cap=4)
print(f"D5, smallest with weights in -1..1: size {lower},", "proved" if exact else "not proved")
print(best)
