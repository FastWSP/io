from fastwsp.ground.align import SharedRuns, common_runs

first, second = list("ABCABBA"), list("CBABAC")
runs = common_runs(first, second, 2, 2**64 - 1)
assert runs.runs == [(0, 2, 2), (3, 2, 2), (5, 1, 2), (5, 3, 2)]
assert runs.text() == (
    "shared-runs\nleast 2\nfirst 7\nsecond 6\nrun 0 2 2\nrun 3 2 2\nrun 5 1 2\nrun 5 3 2\n"
)
assert runs.check(first, second) is None
assert SharedRuns.read(runs.text()) == runs
