use fastwsp::ground::num::Rational;
use fastwsp::measure::stat::{two_way, TwoWayFold};

fn main() -> Result<(), fastwsp::Error> {
    // one score for each seed (row) under each of three arms (column), Fisher's (1925, §42) layout
    let rows = [[12, 15, 9], [14, 18, 10], [11, 16, 8], [13, 17, 12]];
    let table: Vec<Vec<Rational>> = rows
        .iter()
        .map(|r| r.iter().map(|&v| Rational::integer(v)).collect())
        .collect();
    let t = two_way(&table)?;
    println!("{} rows by {} columns", t.rows, t.columns);
    let parts = [
        ("columns", &t.ss_columns, t.df_columns, &t.ms_columns),
        ("rows", &t.ss_rows, t.df_rows, &t.ms_rows),
        (
            "remainder",
            &t.ss_remainder,
            t.df_remainder,
            &t.ms_remainder,
        ),
    ];
    for (part, ss, df, ms) in parts {
        println!("  {part:<9} sum of squares {ss}, {df} degrees of freedom, mean square {ms}");
    }
    println!(
        "  total     sum of squares {}, {} degrees of freedom",
        t.ss_total, t.df_total
    );
    if let (Some(fc), Some(fr)) = (&t.f_columns, &t.f_rows) {
        println!(
            "the arms against the remainder: {fc}, about {:.3}; the seeds: {fr}",
            fc.to_f64()
        );
    }

    // a row at a time, in any order, split and merged: one sum a column is all it keeps
    let (mut a, mut b) = (TwoWayFold::new(3)?, TwoWayFold::new(3)?);
    for row in &table[..1] {
        a.add_row(row)?;
    }
    for row in table[1..].iter().rev() {
        b.add_row(row)?;
    }
    a.merge(&b)?;
    let same = if a.result()? == t {
        "the same"
    } else {
        "different"
    };
    println!("as a fold, split and merged: {same}");
    Ok(())
}
