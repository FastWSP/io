use fastwsp::ground::net::Network;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::know::shrink::drop_identity_layers;
use fastwsp::make::grow::{add_identity_layer, add_near_identity_layer};

fn arch(net: &Network<Rational>) -> String {
    render(net, Layout::Dense, Digits::Exact)
        .lines()
        .next()
        .unwrap_or_default()
        .to_string()
}

fn main() -> Result<(), fastwsp::Error> {
    let net = parse("arch 2-2-1 relu linear\nL1.W[:, :] = [1, -1, 1, 1]\nL2.W[:, :] = [2, 3]")?;
    for (label, grown) in [
        ("plain", add_identity_layer(&net, "L1", false)?),
        ("paired", add_identity_layer(&net, "L1", true)?),
        (
            "near, tanh",
            add_near_identity_layer(&net, "L1", &Rational::new(1, 100)?)?,
        ),
    ] {
        let shrunk = drop_identity_layers(&grown)?;
        println!("{label}: {}", arch(&grown));
        let note = if shrunk == net {
            "(the network it grew from)"
        } else {
            "(kept)"
        };
        println!("  -> {} {note}", arch(&shrunk));
    }
    Ok(())
}
