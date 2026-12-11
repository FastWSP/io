from fastwsp.make.data import check_every_draw

for name in ["D1", "D2", "D6"]:
    d = check_every_draw(name)
    print(f"{name}: {d.count} tables, smallest class share {d.smallest_share}")
    print("  compiled list right on every point:", d.compiler_exact)

try:
    check_every_draw("D5")
except Exception as e:
    print(type(e).__name__, e)
