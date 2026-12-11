use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::law::sym::rescale;

fn main() {
    let net = parse(
        "arch 2-2-1 relu linear\n\
         L1.W[:, :] = [1, -1, 0, 1]\n\
         L1.b[:] = [0, -1]\n\
         L2.W[:, :] = [2, 3]",
    )
    .unwrap();
    let scaled = rescale(&net, "L1", 0, &Rational::integer(2)).unwrap();
    println!("{}", render(&scaled, Layout::Dense, Digits::Exact));
    let x = [3, 2].map(Rational::integer);
    let (before, after) = (forward(&net, &x).unwrap(), forward(&scaled, &x).unwrap());
    println!("before {} after {}", before[0], after[0]);

    if let Err(e) = rescale(&net, "L1", 0, &Rational::integer(-1)) {
        println!("{} {e}", e.name());
    }
}
