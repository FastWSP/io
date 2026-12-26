use fastwsp::ground::graph::Rows;
use fastwsp::ground::num::Rational;
use fastwsp::measure::rank::pagerank;

fn main() -> Result<(), fastwsp::Error> {
    // Five pages and their links: page 0 links to page 1 twice, and the two count twice;
    // page 4 links nowhere
    let links = [
        (0, 1, 1),
        (0, 2, 1),
        (0, 1, 1),
        (1, 2, 1),
        (2, 0, 1),
        (3, 0, 3),
        (3, 2, 1),
    ];
    let rows = Rows::from_counts(5, &links)?;
    // PageRank personalised to page 0, d = 17/20:
    // iterated in doubles until the order of the top 5 is proved
    let d = Rational::new(17, 20)?;
    let pr = pagerank(&rows, &[(0, Rational::ONE)], &d, 5, 1000)?;
    println!(
        "after {} steps each estimate is proved within {:.2e} of the true PageRank",
        pr.steps(),
        pr.radius()
    );
    for (v, e) in pr.estimates().iter().enumerate() {
        println!("page {v}: about {e:.6}");
    }
    // pages 3 and 4, which nothing from page 0 reaches, tie exactly: one group, never split
    let decided = if pr.decided() {
        "yes"
    } else {
        "no, a tie is given whole"
    };
    println!(
        "the top 5 in order: {:?}; every place decided: {decided}",
        pr.groups()
    );
    Ok(())
}
