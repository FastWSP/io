from fastwsp.ground.align import Script, edit_script

first, second = ["the", "cat", "sat"], ["the", "dog", "sat", "down"]
script = edit_script(first, second, 100)
assert script == Script("edit", [("keep", 1), ("substitute", 1), ("keep", 1), ("insert", 1)])
assert script.text() == "alignment\nkind edit\nkeep 1\nsubstitute 1\nkeep 1\ninsert 1\n"
assert script.check(first, second) is None
