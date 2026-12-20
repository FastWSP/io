use fastwsp::ground::net::{forward, scaled};
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};

fn words(v: &[Rational]) -> String {
    let texts: Vec<String> = v.iter().map(|r| r.to_string()).collect();
    texts.join(" ")
}

fn said(exact: bool) -> &'static str {
    if exact {
        "exact in f64"
    } else {
        "not exact in f64"
    }
}

fn main() -> Result<(), fastwsp::Error> {
    let q = Rational::integer;
    let net = parse(
        "arch 2-2-1 relu linear
L1.W[:, :] = [1/2, 1/3, -1/4, 1]
L1.b[:] = [0, 1/6]
L2.W[:, :] = [2/3, 1/5]",
    )?;
    let domain = vec![
        vec![q(0), Rational::new(1, 2)?, q(1), Rational::new(3, 2)?, q(2)],
        vec![q(0), q(1), q(2), q(3)],
    ];

    let s = scaled(&net, &domain)?;
    println!(
        "C {} | D {} | bound {} | {}",
        s.scale(),
        s.input_scale(),
        s.bound(),
        said(s.exact())
    );
    println!("{}", render(s.network(), Layout::Dense, Digits::Exact));

    // the whole network at D x gives C times the outputs, and f64 gives the outputs exactly
    for x in [
        [Rational::new(1, 2)?, q(3)],
        [q(2), q(1)],
        [Rational::new(3, 2)?, q(0)],
    ] {
        let y = forward(&net, &x)?;
        let at = x
            .iter()
            .map(|v| v.checked_mul(&s.input_scale()))
            .collect::<Result<Vec<_>, _>>()?;
        let whole = forward(s.network(), &at)?;
        println!(
            "{} -> {} | whole at {} -> {} = {} * {} | f64 -> {}",
            words(&x),
            words(&y),
            words(&at),
            words(&whole),
            s.scale(),
            words(&y),
            words(&s.forward(&x)?)
        );
    }

    // past the bound, the float path is refused
    let far = scaled(
        &net,
        &[vec![q(0), q(10_000_000_000_000_000)], vec![q(0), q(1)]],
    )?;
    println!("bound {} | {}", far.bound(), said(far.exact()));
    if let Err(e) = far.forward(&[q(10_000_000_000_000_000), q(1)]) {
        println!("{} {e}", e.name());
    }
    let tanh = parse("arch 1-1-1 tanh linear\nL1.W[:, :] = [1]\nL2.W[:, :] = [1]")?;
    if let Err(e) = scaled(&tanh, &[vec![q(0), q(1)]]) {
        println!("{} {e}", e.name());
    }
    Ok(())
}
