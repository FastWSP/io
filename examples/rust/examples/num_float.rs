use fastwsp::ground::net::{forward, to_float};
use fastwsp::ground::num::{float_error, Float, Rational};
use fastwsp::ground::text::parse;

fn main() {
    let tenths = parse("arch 2-1 linear\nL1.W[:, :] = [1/10, 1/5]").unwrap();
    let exact = forward(&tenths, &[Rational::ONE, Rational::ONE]).unwrap()[0];
    let float = forward(&to_float(&tenths), &[Float(1.0), Float(1.0)]).unwrap()[0].0;
    println!("exact {exact} float {float:?}");
    let bits = vec![vec![Rational::ZERO, Rational::ONE]; 2];
    println!("bound {:?}", float_error(&tenths, &bits).unwrap());

    let halves = parse("arch 2-1 linear\nL1.W[:, :] = [1/2, 1/4]").unwrap();
    let small = vec![(0..3).map(Rational::integer).collect::<Vec<_>>(); 2];
    println!("bound {:?}", float_error(&halves, &small).unwrap());
}
