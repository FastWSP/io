use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::know::shrink::merge_duplicates;

fn main() -> Result<(), fastwsp::Error> {
    let net = parse(
        "arch 1-2-1 relu linear
L1.W[:, :] = [1, 2]
L1.b[:] = [-1, -2]
L2.W[:, :] = [3, 1]",
    )?;
    let merged = merge_duplicates(&net)?;
    println!("{}", render(&merged, Layout::Dense, Digits::Exact));
    let x = [Rational::integer(3)];
    println!(
        "at x = 3: {} before, {} after",
        forward(&net, &x)?[0],
        forward(&merged, &x)?[0]
    );
    Ok(())
}
