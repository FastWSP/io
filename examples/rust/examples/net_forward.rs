use fastwsp::ground::net::{decide, forward};
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::parse;
use fastwsp::make::data::from_rule;

fn words(v: &[Rational]) -> String {
    let texts: Vec<String> = v.iter().map(|r| r.to_string()).collect();
    texts.join(" ")
}

fn main() {
    let d5 = from_rule("D5", None).unwrap();
    for x in [[3, 1, 1], [1, 1, 1], [3, 0, 1]].map(|x| x.map(Rational::integer)) {
        let y = forward(&d5.reference, &x).unwrap();
        let class = &d5.classes[decide(&d5.reference, &x).unwrap()];
        println!("{} -> {} {class}", words(&x), words(&y));
    }

    let tie = parse("arch 1-2 linear\nL1.W[:, :] = [1, 1]").unwrap();
    let x = [Rational::integer(3)];
    let y = forward(&tie, &x).unwrap();
    println!("{} -> {}", words(&y), decide(&tie, &x).unwrap());
}
