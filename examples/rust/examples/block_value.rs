use fastwsp::ground::block::Block;
use fastwsp::ground::num::Rational;

fn main() -> Result<(), fastwsp::Error> {
    // many exact numbers in one array: a shape, one whole numerator a place,
    // one denominator for all
    let b = Block::from_i32(&[2, 3], vec![2, 4, 6, 8, 10, 12], 4)?;
    let (kind, over) = (b.kind().name(), b.denominator());
    let shape: Vec<String> = b.shape().iter().map(|d| d.to_string()).collect();
    // 2/4 ... 12/4, kept in lowest terms
    println!(
        "shape ({}), {} values, {kind}, over {over}",
        shape.join(", "),
        b.len()
    );
    let rows: Vec<String> = b
        .rows()
        .map(|r| {
            r.iter()
                .map(|v| v.to_string())
                .collect::<Vec<_>>()
                .join(" ")
        })
        .collect();
    println!("rows: {}", rows.join(" | "));

    // one canonical form: the same values give the same bytes and digest,
    // however they were handed in
    let half = |n| Rational::new(n, 2);
    let values = [half(1)?, half(2)?, half(3)?, half(4)?, half(5)?, half(6)?];
    let same = Block::from_rationals(&[2, 3], &values)?;
    let wide = Block::from_i64(&[2, 3], vec![1, 2, 3, 4, 5, 6], 2)?;
    let yes = |x: bool| if x { "yes" } else { "no" };
    println!(
        "from fractions, the same block: {} | from i64, held as {}",
        yes(same == b),
        wide.kind().name()
    );
    let data = b.bytes();
    let back = yes(Block::read(&data)? == b);
    println!(
        "{} bytes, digest {}..., read back the same: {back}",
        data.len(),
        &b.digest()[..16]
    );
    if let Err(e) = Block::from_i32(&[2, 2], vec![1, 2, 3], 1) {
        println!("a shape of 4 places for 3 numbers: {} {e}", e.name());
    }
    Ok(())
}
