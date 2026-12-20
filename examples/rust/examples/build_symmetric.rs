use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::make::build::{compile_symmetric, parity};

fn main() -> Result<(), fastwsp::Error> {
    let q = Rational::integer;
    // majority of three bits: f(s) for s = 0, 1, 2, 3 bits on
    let net = compile_symmetric(&[q(0), q(0), q(1), q(1)])?;
    println!("{}", render(&net, Layout::Dense, Digits::Exact));
    for x in [[0, 0, 0], [0, 1, 0], [1, 0, 1], [1, 1, 1]] {
        println!(
            "{} {} {} -> {}",
            x[0],
            x[1],
            x[2],
            forward(&net, &x.map(q))?[0]
        );
    }
    let same = compile_symmetric(&[q(0), q(1), q(0), q(1)])? == parity(3)?;
    println!("[0, 1, 0, 1] is parity(3): {same}");
    Ok(())
}
