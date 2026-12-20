use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{render, Digits, Layout as TextLayout};
use fastwsp::law::count::Layout;
use fastwsp::make::build::compile_truth_table;

fn main() -> Result<(), fastwsp::Error> {
    // a multiplexer: x0 picks x1 (when 0) or x2 (when 1); inputs 000 to 111
    let table = [0, 0, 1, 1, 0, 1, 0, 1];
    let net = compile_truth_table(&table, 0, 2, Layout::Weighted, 16)?;
    println!("{}", render(&net, TextLayout::Dense, Digits::Exact));
    println!("table:     {}", table.map(|a| a.to_string()).join(" "));
    print!("decisions:");
    for i in 0..8 {
        let x: Vec<Rational> = [4, 2, 1]
            .iter()
            .map(|b| Rational::integer(i / b % 2))
            .collect();
        print!(" {}", decide(&net, &x)?);
    }
    println!();
    Ok(())
}
