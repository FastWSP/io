from fastwsp.ground.token import NameRules, check_name, name

rules = NameRules.read("names\nseparators _ - .\ncuts l|U U|Ul a|9 9|a")
found = name(rules, "HTTPServer2Go")
seen = [(p.start, p.end, p.label) for p in found.pieces()]
# HTTP, then Server by rule 1, 2 by rule 2 and Go by rule 3; the labels cross as their
# numbers, 1 where a run starts and 2 + k where rule k cuts.
assert seen == [(0, 4, 1), (4, 10, 3), (10, 11, 4), (11, 13, 5)]
assert check_name(rules, "HTTPServer2Go", found)
