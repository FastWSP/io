use fastwsp::ground::assign::{matching, verify_matching, Matching};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// what a checker says: that it holds, or its first reason
fn verdict(reasons: &[String]) -> String {
    match reasons.first() {
        Some(reason) => format!("fails: {reason}"),
        None => "holds".to_string(),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // the church fête: four helpers, four stalls, and who can run which: the baker cakes or
    // books, the teacher books or teas, the nurse teas or the raffle, and the vicar only cakes
    let helpers = ["the baker", "the teacher", "the nurse", "the vicar"];
    let stalls = ["the cakes", "the books", "the teas", "the raffle"];
    let can = [(0, 0), (0, 1), (1, 1), (1, 2), (2, 2), (2, 3), (3, 0)];
    // a pairing as its pairs, each helper at a stall
    let told = |m: &Matching| {
        let mut each = Vec::new();
        for &(a, b) in m.pairs() {
            let (helper, stall) = (helpers[a as usize], stalls[b as usize]);
            each.push(format!("{helper} at {stall}"));
        }
        each.join(", ")
    };
    let fete = matching(4, 4, &can)?;
    println!("the fête, {} pairs: {}", fete.size(), told(&fete));
    // the cover: as many helpers and stalls as pairs, and every pair of the relation has an
    // end in it, so no pairing has more
    let names = fete.cover_left().iter().map(|&a| helpers[a as usize]);
    let cover = names.collect::<Vec<_>>().join(", ");
    let (length, digest) = (fete.bytes().len(), fete.digest());
    let size = format!("{length} bytes, digest {}", &digest[..16]);
    println!("  the cover: {cover}; {size}");

    // the next fête: three helpers, and the teacher and the nurse can run only cakes
    let few = [(0, 0), (0, 1), (1, 0), (2, 0)];
    let later = matching(3, 3, &few)?;
    let (helper, stall) = (later.cover_left()[0], later.cover_right()[0]);
    let (helper, stall) = (helpers[helper as usize], stalls[stall as usize]);
    let by = format!("{helper} and {stall}");
    println!("the next fête, {} pairs: {}", later.size(), told(&later));
    println!("  the cover: {by}, so no third pair can be made");
    // the same pairs in another order, one of them twice: the same relation, the same bytes
    let again = matching(3, 3, &[(2, 0), (1, 0), (0, 1), (0, 0), (0, 1)])?;
    let same = again.digest() == later.digest();
    println!("  given otherwise, the same digest: {same}");

    // the checker reads the pairs and the answer alone, and finds a cover that misses a pair
    // and a pair that is not in the relation
    let check = |m: &Matching| verify_matching(3, 3, &few, m).map(|r| verdict(&r));
    println!("  the next fête checked: {}", check(&later)?);
    let alone = Matching::new(3, 3, later.pairs().to_vec(), vec![0], vec![])?;
    println!("  the baker alone as cover: {}", check(&alone)?);
    let teas = Matching::new(3, 3, vec![(0, 1), (1, 2)], vec![0], vec![0])?;
    println!("  the teacher said to run teas: {}", check(&teas)?);

    // refused: a fifth stall, more helpers than a side may hold, and pairs out of order
    let fifth = [&can[..], &[(0, 4)]].concat();
    println!("a fifth stall: {}", refusal(matching(4, 4, &fifth)));
    let refused = refusal(matching((1 << 20) + 1, 4, &[]));
    println!("2^20 + 1 helpers: {refused}");
    let back = vec![(1, 0), (0, 1)];
    let out = Matching::new(2, 2, back, vec![0, 1], vec![]);
    println!("out of order: {}", refusal(out));
    Ok(())
}
