use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::law::table::same_function;
use fastwsp::make::grow::add_identity_layer;

fn main() -> Result<(), fastwsp::Error> {
    let net = parse(
        "arch 2-2-1 relu linear
L1.W[:, :] = [1, -1, -1, 1]
L1.b[:] = [0, 0]
L2.W[:, :] = [1, 1]
L2.b[:] = [0]",
    )?;
    let plain = add_identity_layer(&net, "L1", false)?;
    let paired = add_identity_layer(&net, "L2", true)?;
    println!("{}", render(&plain, Layout::Dense, Digits::Exact));
    println!(
        "paired after L2: {} {:?}",
        paired.names().join(" "),
        paired.widths()
    );
    let domain = vec![(-3..4).map(Rational::integer).collect::<Vec<_>>(); 2];
    let (a, b) = (
        same_function(&net, &plain, &domain)?,
        same_function(&net, &paired, &domain)?,
    );
    println!("same function: {a} {b}");

    if let Err(e) = add_identity_layer(&net, "L2", false) {
        println!("{} {e}", e.name());
    }
    Ok(())
}
