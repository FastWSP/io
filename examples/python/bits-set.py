from fastwsp.ground.bits import Bits

# 200 documents, and those that hold each of three words: every third, every fifth, and ten others
holds = [("tide", Bits(200, list(range(0, 200, 3)))), ("moon", Bits(200, list(range(0, 200, 5)))),
         ("salt", Bits(200, [15, 30, 45, 60, 90, 120, 150, 165, 180, 199]))]
alive = Bits.full(200)
print(f"{alive.count} documents in play, held as {len(alive.words)} words of 64 bits")
for word, has in holds:
    # counted without building the set, then the set narrowed in place, allocating nothing
    print(f"{word}: in {has.count} documents, {alive.intersection_count(has)} of them still in play")
    alive.intersect_with(has)
print(f"in play after all three: {list(alive.members)}")
tide, moon = holds[0][1], holds[1][1]
print(f"tide or moon: {tide.union(moon).count}; tide and not moon: {tide.difference(moon).count}")
