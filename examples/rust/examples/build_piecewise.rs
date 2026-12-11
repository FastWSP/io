use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::make::build::curve;

fn main() -> Result<(), fastwsp::Error> {
    let q = Rational::integer;
    let net = curve(&[(q(0), q(0)), (q(1), q(2)), (q(3), q(3))])?;
    println!("{}", render(&net, Layout::Dense, Digits::Exact));
    for x in [q(-1), q(0), Rational::new(1, 2)?, q(1), q(2), q(3), q(4)] {
        println!("f({x}) = {}", forward(&net, &[x])?[0]);
    }
    Ok(())
}
