use fastwsp::ground::num::Rational;

fn main() {
    let a: Rational = "0.1".parse().unwrap();
    let b: Rational = "0.2".parse().unwrap();
    println!("float {} {}", 0.1 + 0.2, 0.1 + 0.2 == 0.3);
    let sum = a.checked_add(&b).unwrap();
    println!("exact {sum} {}", sum == "0.3".parse().unwrap());
    let r = Rational::new(6, -4).unwrap();
    let (n, d) = (r.numerator(), r.denominator());
    println!("6/-4 is {r} numerator {n} denominator {d}");

    if let Err(e) = a.checked_div(&Rational::ZERO) {
        println!("{} {e}", e.name());
    }
}
