use fastwsp::ground::net::decide;
use fastwsp::ground::num::Rational;
use fastwsp::ground::text::{render, Digits, Layout as TextLayout};
use fastwsp::law::count::Layout;
use fastwsp::make::build::{compile_rules, Comparison, Relation, Rule};

fn main() -> Result<(), fastwsp::Error> {
    let q = Rational::integer;
    let rule = |relation, rhs, action| Rule {
        comparisons: vec![Comparison {
            coefficients: vec![q(1)],
            relation,
            rhs: q(rhs),
        }],
        action,
    };
    // a thermostat on t in 0..9: t < 3 heats (1), t > 6 cools (2), otherwise off (0)
    let rules = [rule(Relation::Lt, 3, 1), rule(Relation::Gt, 6, 2)];
    let domain = [(0..10).map(q).collect::<Vec<_>>()];
    let weighted = compile_rules(&rules, 0, 3, &domain, Layout::Weighted)?;
    let layered = compile_rules(&rules, 0, 3, &domain, Layout::Layered)?;
    println!("{}", render(&weighted, TextLayout::Dense, Digits::Exact));
    for (name, net) in [("weighted", &weighted), ("layered ", &layered)] {
        print!("{name} on t = 0..9:");
        for t in &domain[0] {
            print!(" {}", decide(net, &[*t])?);
        }
        println!();
    }
    Ok(())
}
