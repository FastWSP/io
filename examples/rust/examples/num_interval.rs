use fastwsp::ground::net::forward;
use fastwsp::ground::num::{Interval, Rational};
use fastwsp::ground::text::parse;

fn main() {
    let tenth = Rational::new(1, 10).unwrap();
    let around = Interval::of(&tenth);
    println!("1/10 in {around} {}", around.contains(&tenth));

    let net = parse("arch 2-1 linear\nL1.W[:, :] = [1/10, 1/5]").unwrap();
    let x = [Rational::ONE, Rational::ONE];
    let xi = x.map(|v| Interval::of(&v));
    println!("exact {}", forward(&net, &x).unwrap()[0]);
    let y = forward(&net.map(Interval::of), &xi).unwrap()[0];
    let exact = Rational::new(3, 10).unwrap();
    println!("interval {y} {}", y.contains(&exact));
    let r = Rational::new(1, 100).unwrap();
    let wide = net.map(|w| Interval::around(w, &r).unwrap());
    println!("radius 1/100 {}", forward(&wide, &xi).unwrap()[0]);
}
