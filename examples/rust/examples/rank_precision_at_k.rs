use fastwsp::measure::rank::precision_at_k;

fn main() -> Result<(), fastwsp::Error> {
    // Järvelin & Kekäläinen's (2000) ranking: each document's gain, 0 where it is not relevant
    let gains = [3, 2, 3, 0, 0, 1, 2, 2, 3, 0];
    // each P@k exact; places past the ranking hold nothing relevant
    for k in [1, 4, 5, 10, 20] {
        println!("P@{k} = {}", precision_at_k(&gains, k)?);
    }
    Ok(())
}
