use fastwsp::ground::text::{length, parse, render, Digits, Layout};
use fastwsp::make::data::from_rule;

fn main() {
    let net = parse("arch 2-1 linear\nL1.W[:, :] = [1/3, 0]").unwrap();
    println!("{}", render(&net, Layout::Sparse, Digits::Exact));
    println!("dense {}", length(&net, Layout::Dense, Digits::Exact));
    println!("sparse {}", length(&net, Layout::Sparse, Digits::Exact));
    let rounded = length(&net, Layout::Dense, Digits::Fixed(4));
    println!("dense, 4 decimals {rounded}");

    let d5 = from_rule("D5", None).unwrap().reference;
    let dense = length(&d5, Layout::Dense, Digits::Exact);
    let sparse = length(&d5, Layout::Sparse, Digits::Exact);
    println!("D5 dense {dense} sparse {sparse}");
}
