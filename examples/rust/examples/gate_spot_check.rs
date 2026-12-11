use fastwsp::ground::gate::{spot_check, Stated};
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::parse;

fn main() {
    let q = |v: &[i128]| v.iter().map(|&n| Rational::integer(n)).collect::<Vec<_>>();
    // what AND should give at three inputs
    let cases = [
        (q(&[0, 0]), Stated::Outputs(q(&[0]))),
        (q(&[1, 1]), Stated::Outputs(q(&[1]))),
        (q(&[1, 0]), Stated::Outputs(q(&[0]))),
    ];
    let written = "arch 2-1-1 relu linear\nL1.W[:, :] = [1, 1]\nL1.b[:] = [-1]\nL2.W[:, :] = [1]";
    let written = parse(written).unwrap();
    println!("wrong: {:?}", spot_check(&written, &cases).unwrap());
    let no_bias = parse("arch 2-1-1 relu linear\nL1.W[:, :] = [1, 1]\nL2.W[:, :] = [1]").unwrap();
    println!("wrong: {:?}", spot_check(&no_bias, &cases).unwrap());
}
