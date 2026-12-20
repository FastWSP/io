use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::make::build::parity;

fn main() -> Result<(), fastwsp::Error> {
    let net = parity(3)?;
    println!("{}", render(&net, Layout::Dense, Digits::Exact));
    for i in 0..8 {
        let x: Vec<Rational> = [4, 2, 1]
            .iter()
            .map(|b| Rational::integer(i / b % 2))
            .collect();
        println!("{} {} {} -> {}", x[0], x[1], x[2], forward(&net, &x)?[0]);
    }
    Ok(())
}
