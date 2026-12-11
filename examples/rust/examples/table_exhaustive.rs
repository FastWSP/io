use fastwsp::ground::num::Rational;
use fastwsp::ground::text::parse;
use fastwsp::law::table::tabulate;

fn main() {
    let xor = parse(
        "arch 2-2-1 relu linear\n\
         L1.W[:, :] = [1, 1, 1, 1]\n\
         L1.b[:] = [0, -1]\n\
         L2.W[:, :] = [1, -2]",
    )
    .unwrap();
    let bits = vec![vec![Rational::ZERO, Rational::ONE]; 2];
    for (x, y) in tabulate(&xor, &bits).unwrap() {
        println!("{} {} -> {}", x[0], x[1], y[0]);
    }
}
