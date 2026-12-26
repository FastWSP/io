use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::search::repair::{winnow, Winnow};

fn bits(v: [i128; 6]) -> Vec<Rational> {
    v.iter().map(|&b| Rational::integer(b)).collect()
}

fn main() -> Result<(), fastwsp::Error> {
    // Littlestone (1988): six yes-or-no features, and a class of 1 or 0;
    // the weights start at 1 and only move on a mistake
    let points = vec![
        (bits([0, 0, 0, 1, 1, 1]), 0),
        (bits([1, 1, 0, 0, 0, 0]), 1),
        (bits([1, 0, 1, 0, 0, 0]), 1),
        (bits([0, 1, 1, 0, 0, 0]), 1),
        (bits([0, 0, 0, 1, 1, 0]), 0),
        (bits([0, 0, 0, 1, 0, 1]), 0),
        (bits([1, 0, 0, 0, 0, 1]), 1),
        (bits([0, 0, 1, 0, 1, 0]), 1),
    ];
    for (name, variant) in [("eliminate", Winnow::Eliminate), ("demote", Winnow::Demote)] {
        // alpha 2: a missed 1 doubles each weight it holds;
        // a false 1 sets them to 0, or halves them; theta 2
        let run = winnow(
            &points,
            Rational::integer(2),
            Rational::integer(2),
            variant,
            10,
        )?;
        let converged = if run.converged { "yes" } else { "no" };
        println!(
            "{name}: {} mistakes, converged {converged} after {} passes",
            run.mistakes.len(),
            run.passes
        );
        println!("{}", render(&run.network, Layout::Dense, Digits::Exact));
        let asks = [
            ("goal sugar", bits([1, 0, 0, 0, 0, 1])),
            ("bread oven", bits([0, 0, 0, 1, 1, 0])),
            ("match oven sugar", bits([0, 1, 0, 0, 1, 1])),
        ];
        let mut said = Vec::new();
        for (name, x) in &asks {
            said.push(format!("'{name}' is class {}", decide(&run.network, x)?));
        }
        println!("  {}", said.join(" | "));
    }
    Ok(())
}
