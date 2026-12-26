use fastwsp::measure::rank::{normalized_cumulated_gain, normalized_discounted_cumulated_gain};

fn main() -> Result<(), fastwsp::Error> {
    // Järvelin & Kekäläinen's (2000) ranking: each document's gain, 0 where it is not relevant
    let gains = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
    // the topic's relevant documents by their gains; the ideal ranking is them highest first,
    // 3, 3, 3, 2, 2, 2, 1, 1, 1, 1
    let recall_base = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1];
    // nCG exact, nDCG each an interval that holds the quotient
    let ncg = normalized_cumulated_gain(&gains, &recall_base)?;
    let ndcg = normalized_discounted_cumulated_gain(&gains, &recall_base, 2)?;
    for i in 0..gains.len() {
        println!("rank {}: nCG {}, nDCG {}", i + 1, ncg[i], ndcg[i]);
    }
    Ok(())
}
