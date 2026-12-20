use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::law::table::same_function;
use fastwsp::make::grow::add_silent_unit;

fn main() -> Result<(), fastwsp::Error> {
    let q = Rational::integer;
    let net = parse(
        "arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L1.b[:] = [0, 0]
L2.W[:, :] = [1, 1]
L2.b[:] = [0]",
    )?;
    let wider = add_silent_unit(&net, "L1", &[q(5), q(-7)], &q(3))?;
    println!("{}", render(&wider, Layout::Dense, Digits::Exact));
    println!(
        "weights: {} -> {}",
        net.weights().len(),
        wider.weights().len()
    );
    let domain = vec![(0..4).map(q).collect::<Vec<_>>(); 2];
    println!(
        "same function on 0..3 x 0..3: {}",
        same_function(&net, &wider, &domain)?
    );
    Ok(())
}
