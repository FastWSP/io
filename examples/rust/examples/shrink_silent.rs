use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::know::shrink::drop_unheard;

fn main() -> Result<(), fastwsp::Error> {
    let net = parse(
        "arch 1-2-2-1 relu relu linear
L1.W[:, :] = [1, -1]
L2.W[:, :] = [1, 0, 0, 1]
L3.W[:, :] = [2, 0]",
    )?;
    let shrunk = drop_unheard(&net)?;
    println!("widths {:?} -> {:?}", net.widths(), shrunk.widths());
    println!("{}", render(&shrunk, Layout::Dense, Digits::Exact));
    Ok(())
}
