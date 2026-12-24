from fastwsp import Refused
from fastwsp.ground.align import Script, common_length, diff_script, edit_script


# what a refusal says, or that the thing was accepted
def refusal(run):
    try:
        run()
        return "accepted"
    except Refused as e:
        return f"{type(e).__name__}: {e}"


# a script's runs, written out
def written(s):
    return ", ".join(f"{step} {count}" for step, count in s.runs)


# two drafts of a recipe card: the lines are the tokens, each compared whole
before = [
    "weigh the flour", "warm the milk", "add the yeast",
    "knead ten minutes", "rest an hour", "bake"
]
after = [
    "weigh the flour", "warm the water", "add the yeast", "add the salt",
    "knead ten minutes", "rest an hour", "shape", "bake"
]
# the caller states the table it allows: a cell for each pair of positions, ends included
cells = (len(before) + 1) * (len(after) + 1)
common = common_length(before, after, cells)
sizes = f"{len(before)} lines before, {len(after)} after"
print(f"{sizes}: {common} in common, in their order")

# the script read against the two drafts: a line kept, a line put in (+), a line taken out (-)
script = diff_script(before, after, cells)
mark = {"keep": " ", "insert": "+", "delete": "-"}
i = j = 0
for step, count in script.runs:
    for _ in range(count):
        line = after[j] if step == "insert" else before[i]
        print(f"  {mark[step]} {line}")
        if step != "insert":
            i += 1
        if step != "delete":
            j += 1
# its cost is the two lengths less twice what it keeps:
# the longest common subsequence gives the shortest script
moves = f"{script.deleted} taken out, {script.inserted} put in"
formula = f"{len(before)} + {len(after)} - 2 x {script.kept}"
total = len(before) + len(after) - 2 * script.kept
print(f"cost {script.cost}: {moves}; {formula} = {total}")

# checked in one pass with no table:
# the kept lines are common to both, in order, and the cost is reached
checked = refusal(lambda: script.check(before, after))
print(f"checked against the two drafts: {checked}")
twice = refusal(lambda: script.check(before, before))
print(f"checked against the first draft twice: {twice}")
# a script of this kind has no substitution, and says its kind in its text
substituted = refusal(lambda: Script("diff", [("keep", 1), ("substitute", 1)]))
print(f"a diff with a substitution: {substituted}")
print(" | ".join(script.text().rstrip().split("\n")))

# with substitutions allowed the same change costs less:
# a substitution is a line taken out and a line put in
edit = edit_script(before, after, cells)
as_edits = f"cost {edit.cost} ({written(edit)})"
print(f"as edits: {as_edits}, against {script.cost} with none substituted")

# letters as tokens, and of several shortest scripts always the same one
first, second = list("ABCABBA"), list("CBABAC")
letters = diff_script(first, second, 56)
shared = f"{common_length(first, second, 56)} letters in common"
print(f"ABCABBA to CBABAC: {shared}, cost {letters.cost} ({written(letters)})")
turned = diff_script(["a", "b"], ["b", "a"], 9)
print(f"a b to b a: {written(turned)}")
# one cell fewer than the table has is refused before any work
fewer = refusal(lambda: common_length(before, after, cells - 1))
print(f"with {cells - 1} cells stated: {fewer}")
