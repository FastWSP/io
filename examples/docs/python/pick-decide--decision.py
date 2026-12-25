from fastwsp.ground.pick import Decision, Rule, decide

rule = Rule(1)
d = decide([10, 9, 7], rule)
assert (d.options, d.best, d.tied, d.gap) == (3, 10, (0, 1), 3)
assert (d.verdict, d.choice, d.rule) == ("tied", None, rule)
assert d == Decision(rule, 3, 10, [0, 1], 3)
assert d.text().endswith("options 3\nbest 10\nverdict tied\ntied 0 1\ngap 3\n")
