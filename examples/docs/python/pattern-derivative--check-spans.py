from fastwsp.ground.pattern import Pattern, check_spans

digit = Pattern.symbols([(48, 57)])
digits = Pattern.seq([digit, digit.star()])
assert check_spans(digits, b"a12b3", [(1, 3), (4, 5)]) == []
assert len(check_spans(digits, b"a12b3", [(1, 2), (4, 5)])) == 2
