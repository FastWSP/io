use fastwsp::ground::net::{forward, to_float};
use fastwsp::ground::num::Float;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::law::sym::flip;

fn main() {
    let net = parse(
        "arch 2-2-1 tanh linear\n\
         L1.W[:, :] = [1, -1, 1/2, 1]\n\
         L1.b[:] = [0, -1]\n\
         L2.W[:, :] = [2, 3]",
    )
    .unwrap();
    let flipped = flip(&net, "L1", 1).unwrap();
    println!("{}", render(&flipped, Layout::Dense, Digits::Exact));
    let x = [Float(3.0), Float(2.0)];
    let before = forward(&to_float(&net), &x).unwrap()[0].0;
    let after = forward(&to_float(&flipped), &x).unwrap()[0].0;
    println!("before {before:?} after {after:?}");

    let relu = parse("arch 1-1-1 relu linear\nL1.W[0, 0] = 1").unwrap();
    if let Err(e) = flip(&relu, "L1", 0) {
        println!("{} {e}", e.name());
    }
}
