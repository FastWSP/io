use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::make::build::step;

fn main() -> Result<(), fastwsp::Error> {
    let q = Rational::integer;
    let net = step(&[q(2), q(-1)], &q(3))?;
    println!("{}", render(&net, Layout::Dense, Digits::Exact));
    for (x, y) in [(q(2), q(1)), (q(1), q(0)), (Rational::new(7, 4)?, q(1))] {
        println!("2*{x} - {y} >= 3 -> {}", forward(&net, &[x, y])?[0]);
    }

    if let Err(e) = step(&[Rational::new(1, 2)?], &q(1)) {
        println!("{} {e}", e.name());
    }
    Ok(())
}
