use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::law::table::same_function;
use fastwsp::make::grow::split_unit;

fn main() -> Result<(), fastwsp::Error> {
    let net = parse(
        "arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L1.b[:] = [0, 0]
L2.W[:, :] = [1, 1]
L2.b[:] = [0]",
    )?;
    let wider = split_unit(&net, "L1", 0)?;
    println!("{}", render(&wider, Layout::Dense, Digits::Exact));
    let domain = vec![(0..4).map(Rational::integer).collect::<Vec<_>>(); 2];
    println!(
        "same function on 0..3 x 0..3: {}",
        same_function(&net, &wider, &domain)?
    );
    Ok(())
}
