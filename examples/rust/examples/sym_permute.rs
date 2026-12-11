use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::law::sym::permute;

fn main() {
    let net = parse(
        "arch 2-2-1 relu linear\n\
         L1.W[:, :] = [1, -1, 0, 1]\n\
         L1.b[:] = [0, -1]\n\
         L2.W[:, :] = [2, 3]",
    )
    .unwrap();
    let swapped = permute(&net, "L1", &[1, 0]).unwrap();
    println!("{}", render(&swapped, Layout::Dense, Digits::Exact));
    let x = [3, 2].map(Rational::integer);
    let (before, after) = (forward(&net, &x).unwrap(), forward(&swapped, &x).unwrap());
    println!("before {} after {}", before[0], after[0]);
}
