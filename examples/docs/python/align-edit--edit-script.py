from fastwsp.ground.align import edit_script

first = list("kitten")
second = list("sitting")
script = edit_script(first, second, (1 << 64) - 1)
assert script.runs == [
    ("substitute", 1), ("keep", 3), ("substitute", 1), ("keep", 1), ("insert", 1)
]
assert script.cost == 3
assert script.check(first, second) is None
