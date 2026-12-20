use fastwsp::ground::net::{forward, to_float};
use fastwsp::ground::num::{Float, Rational};
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::make::build::soft_step;

fn main() -> Result<(), fastwsp::Error> {
    let net = soft_step(&Rational::integer(2), &Rational::integer(4))?;
    println!("{}", render(&net, Layout::Dense, Digits::Exact));
    let float = to_float(&net);
    for x in [1.0, 2.0, 3.0] {
        println!("x = {x}: {:.6}", forward(&float, &[Float(x)])?[0].0);
    }
    println!(
        "miss at 3: {:.6}",
        1.0 - forward(&float, &[Float(3.0)])?[0].0
    );

    if let Err(e) = forward(&net, &[Rational::integer(3)]) {
        println!("{} {e}", e.name());
    }
    Ok(())
}
