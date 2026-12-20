use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::make::build::{priority, priority_layer};

fn main() -> Result<(), fastwsp::Error> {
    println!("priority(3) {:?}", priority(3)?);
    let layer = priority_layer(3)?;
    println!("{}", render(&layer, Layout::Dense, Digits::Exact));
    for z in [[0, 1, 1], [1, 1, 1], [0, 0, 1], [0, 0, 0]] {
        let out = forward(&layer, &z.map(Rational::integer))?;
        println!(
            "{} {} {} -> {} {} {}",
            z[0], z[1], z[2], out[0], out[1], out[2]
        );
    }

    if let Err(e) = priority(128) {
        println!("{} {e}", e.name());
    }
    Ok(())
}
