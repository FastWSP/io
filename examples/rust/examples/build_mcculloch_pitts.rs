use fastwsp::ground::net::forward;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::make::build::{conj, disj, neg, xor};

fn main() -> Result<(), fastwsp::Error> {
    println!("{}", render(&xor()?, Layout::Dense, Digits::Exact));
    let pairs = [[0, 0], [0, 1], [1, 0], [1, 1]].map(|p| p.map(Rational::integer));
    for (name, net) in [("AND", conj(2)?), ("OR", disj(2)?), ("XOR", xor()?)] {
        print!("{name} on 00 01 10 11:");
        for x in &pairs {
            print!(" {}", forward(&net, x)?[0]);
        }
        println!();
    }
    print!("NOT on 0 1:");
    for a in [0, 1] {
        print!(" {}", forward(&neg()?, &[Rational::integer(a)])?[0]);
    }
    println!();
    Ok(())
}
