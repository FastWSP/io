use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{parse, render, Digits, Layout};
use fastwsp::law::count::rounding_shift;

fn main() {
    let x = [1, -2, 3].map(Rational::integer);
    println!("bound {}", rounding_shift(&x, 3).unwrap());
    for w in ["1/3, 2/3, 1/7", "1/2000, -1/2000, 1/2000"] {
        let text = format!("arch 3-1 linear\nL1.W[:, :] = [{w}]\nL1.b[:] = [1/2000]");
        let unit = parse(&text).unwrap();
        let rounded = parse(&render(&unit, Layout::Dense, Digits::Fixed(3))).unwrap();
        let (a, b) = (forward(&rounded, &x).unwrap(), forward(&unit, &x).unwrap());
        let moved = a[0].checked_sub(&b[0]).unwrap().checked_abs().unwrap();
        println!("moved {moved}");
    }
}
