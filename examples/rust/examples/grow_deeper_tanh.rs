use fastwsp::ground::net::{forward, to_float};
use fastwsp::ground::num::{Float, Rational};
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::make::grow::add_near_identity_layer;

fn main() -> Result<(), fastwsp::Error> {
    let net = parse(
        "arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L1.b[:] = [0, 0]
L2.W[:, :] = [1, 1]
L2.b[:] = [0]",
    )?;
    let deeper = add_near_identity_layer(&net, "L1", &Rational::new(1, 10)?)?;
    println!("{}", render(&deeper, Layout::Dense, Digits::Exact));
    let x = [Rational::integer(3), Rational::integer(1)];
    println!("before at (3, 1): {}", forward(&net, &x)?[0]);
    let after = forward(&to_float(&deeper), &[Float(3.0), Float(1.0)])?[0].0;
    println!("after at (3, 1): {after:.9}");

    if let Err(e) = forward(&deeper, &x) {
        println!("{} {e}", e.name());
    }
    Ok(())
}
