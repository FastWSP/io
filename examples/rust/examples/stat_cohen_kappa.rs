use fastwsp::measure::stat::{inter_coder, InterCoderFold};

fn main() -> Result<(), fastwsp::Error> {
    // Artstein & Poesio (2008), Table 4:
    // two coders put the same 100 items into three categories;
    // row b, column a counts the items the first coder put in a and the second in b
    let table = [[46, 6, 0], [0, 32, 0], [0, 6, 10]];
    let mut fold = InterCoderFold::new(3)?;
    for (b, row) in table.iter().enumerate() {
        for (a, &n) in row.iter().enumerate() {
            fold.add_count(a, b, n)?;
        }
    }
    let t = fold.result()?;
    println!(
        "{} items, {} agreed: observed {}",
        t.items, t.agreed, t.observed
    );
    // Cohen: each coder's own distribution, so chance is the product of the two coders' shares
    println!("by chance, as Cohen expects it: {}", t.cohen_expected);
    let kappa = &t.cohen_kappa;
    println!(
        "kappa = (observed - expected) / (1 - expected) = {kappa}, about {:.4}",
        kappa.to_f64()
    );

    // the same from two lists of labels, one item at a time, in any order and split
    let (mut first, mut second) = (Vec::new(), Vec::new());
    for (b, row) in table.iter().enumerate() {
        for (a, &n) in row.iter().enumerate() {
            first.extend(std::iter::repeat_n(a, n as usize));
            second.extend(std::iter::repeat_n(b, n as usize));
        }
    }
    let (mut here, mut there) = (InterCoderFold::new(3)?, InterCoderFold::new(3)?);
    here.add_all(&first[..40], &second[..40])?;
    there.add_all(&first[40..], &second[40..])?;
    here.merge(&there)?;
    let same = here.result()? == t && t == inter_coder(&first, &second, 3)?;
    println!(
        "from the labels, split and merged: {}",
        if same { "the same" } else { "different" }
    );
    if let Err(e) = inter_coder(&[1, 1, 1], &[1, 1, 1], 3) {
        println!(
            "both coders put every item in one category: {} {e}",
            e.name()
        );
    }
    Ok(())
}
