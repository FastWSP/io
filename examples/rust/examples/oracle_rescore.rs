use fastwsp::ground::net::{evaluate, forward, Mode, Outputs};
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::parse;
use fastwsp::law::table::agreement;
use fastwsp::measure::oracle::rescore_exact;

fn main() -> Result<(), fastwsp::Error> {
    let net = parse("arch 2-2 linear\nL1.W[:, :] = [0.3, 0, 0.1, 0.2]")?;
    let n = Rational::integer;
    let points = [([1, 1], 0), ([2, 0], 0), ([0, 2], 1), ([3, 3], 0)];
    let points = points.map(|(x, y)| (x.map(n).to_vec(), y));
    let x = [n(1), n(1)];
    if let Outputs::Float(y) = evaluate(&net, &x, Mode::Float)? {
        println!("at [1, 1], float: {} {}", y[0], y[1]);
    }
    let y = forward(&net, &x)?;
    println!("at [1, 1], exact: {} {}", y[0], y[1]);
    println!("float score: {}", agreement(&net, &points, Mode::Float)?);
    println!("exact re-score: {}", rescore_exact(&net, &points)?);
    Ok(())
}
