use fastwsp::measure::rank::{cumulated_gain, discounted_cumulated_gain};

fn main() -> Result<(), fastwsp::Error> {
    // Järvelin & Kekäläinen's (2000) ranking: each document's gain, 0 where it is not relevant
    let gains = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
    // the cumulated gain exact; each discounted one an interval
    let cg = cumulated_gain(&gains)?;
    let dcg = discounted_cumulated_gain(&gains, 2)?;
    for (i, g) in gains.iter().enumerate() {
        println!("rank {}: gain {g}, CG {}, DCG {}", i + 1, cg[i], dcg[i]);
    }
    Ok(())
}
