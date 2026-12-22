from fastwsp.measure.stat import choose, information_gain

# Quinlan (1986), Table 1: 14 Saturday mornings, 9 of class P and 5 of class N, by
# outlook, temperature, humidity and windy, each value's row its (P, N) counts.
outlook = information_gain([[2, 3], [4, 0], [3, 2]])
temperature = information_gain([[2, 2], [4, 2], [3, 1]])
humidity = information_gain([[3, 4], [6, 1]])
windy = information_gain([[6, 2], [3, 3]])
# He gives I = 0.940 bits, and gains 0.246, 0.029, 0.151 and 0.048.
assert abs(outlook.prior.lo - 0.940) < 0.001
assert abs(outlook.gain.lo - 0.2467) < 0.0001
gains = [outlook, temperature, humidity, windy]
assert choose(gains).best == [0]  # outlook
