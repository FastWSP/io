from fastwsp.ground.align import diff_script

script = diff_script(["a", "b"], ["b", "a"], (1 << 64) - 1)
assert script.kind == "diff"
assert script.runs == [("insert", 1), ("keep", 1), ("delete", 1)]
assert (script.kept, script.cost) == (1, 2)
