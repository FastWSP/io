use fastwsp::ground::graph::Rows;

fn main() -> Result<(), fastwsp::Error> {
    // Five pages and their links: page 0 links to page 1 twice, and the two count twice; page 4 links nowhere
    let links = [(0, 1, 1), (0, 2, 1), (0, 1, 1), (1, 2, 1), (2, 0, 1), (3, 0, 3), (3, 2, 1)];
    let rows = Rows::from_counts(5, &links)?;
    println!("{} pages, {} links once repeats are added", rows.nodes(), rows.edges());
    for u in 0..rows.nodes() {
        let (to, _counts) = rows.row(u);
        let mut shares = Vec::new();
        for &v in to {
            shares.push(format!("{v} gets {}", rows.share(u, v as usize)?)); // each an exact share of the row
        }
        let shares = if shares.is_empty() { String::new() } else { format!("; {}", shares.join(", ")) };
        println!("page {u}, links out: {}{shares}", rows.total(u));
    }
    Ok(())
}
