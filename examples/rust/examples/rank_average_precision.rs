use fastwsp::measure::rank::average_precision;

fn main() -> Result<(), fastwsp::Error> {
    // The TREC appendix's example: relevant documents at ranks 1, 2, 4 and 7
    let gains = [1, 1, 0, 1, 0, 0, 1];
    for base in [None, Some(4), Some(5)] {
        let ap = average_precision(&gains, base)?;
        let over = base.map_or("the relevant retrieved".to_string(), |b| format!("a recall base of {b}"));
        let exact = ap.exact().map_or("past 128 bits".to_string(), |x| x.to_string());
        println!("over {over}: AP = {exact}, held in {}", ap.bounds()); // (1 + 1 + 3/4 + 4/7) over the count
    }
    Ok(())
}
