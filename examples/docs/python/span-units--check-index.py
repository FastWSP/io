from fastwsp.ground.span import check_index, UnitIndex

index = UnitIndex("aé€😀z", 4)
assert check_index("aé€😀z", index)
# Another text of the same 11 bytes: its boundaries differ.
assert not check_index("😀€éaz", index)
