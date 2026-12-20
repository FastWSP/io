use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{length, render, Digits, Layout};
use fastwsp::make::build::{realize, Recipe};

fn main() -> Result<(), fastwsp::Error> {
    let xnor = Recipe::parse("then(xor(), neg())")?;
    let net = realize(&xnor)?;
    println!("{xnor} is {} characters", xnor.length());
    println!("{}", render(&net, Layout::Dense, Digits::Exact));
    print!("on 00 01 10 11:");
    for x in [[0, 0], [0, 1], [1, 0], [1, 1]] {
        print!(" {}", forward(&net, &x.map(Rational::integer))?[0]);
    }
    println!();

    let big = Recipe::parse("parity(8)")?;
    let text = length(&realize(&big)?, Layout::Dense, Digits::Exact);
    println!(
        "{big} is {} characters; its network's text is {text}",
        big.length()
    );
    Ok(())
}
