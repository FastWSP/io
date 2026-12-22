use fastwsp::ground::graph::{propagate, Rows};
use fastwsp::ground::num::Rational;

fn main() -> Result<(), fastwsp::Error> {
    // Five pages and their links: page 0 links to page 1 twice, and the two count twice; page 4 links nowhere
    let links = [(0, 1, 1), (0, 2, 1), (0, 1, 1), (1, 2, 1), (2, 0, 1), (3, 0, 3), (3, 2, 1)];
    let rows = Rows::from_counts(5, &links)?;
    // 40 steps of x = d·x·P + (1 − d)·v from page 0, restarting there, d = 17/20, in integers at 2^62
    let p = propagate(&rows, &[(0, Rational::ONE)], &Rational::new(17, 20)?, 40)?;
    println!("every floor counted: each true value lies in [lower, lower + {}], in units of 2^-62", p.scaled_slack());
    for (v, &s) in p.scaled().iter().enumerate() {
        println!("page {v}: lower {s}, about {:.6}", s as f64 / 2f64.powi(62));
    }
    println!("the top 5, as groups the intervals do not separate: {:?}", p.top(5));
    Ok(())
}
