use fastwsp::measure::ledger::{exposure, verify_exposure, Exposure};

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

fn items(names: &[&str]) -> Vec<Vec<u8>> {
    names.iter().map(|name| name.as_bytes().to_vec()).collect()
}

fn told(e: &Exposure) -> String {
    let share = e.share().map_or("none".to_string(), |s| s.to_string());
    let (sight, exposed, calls) = (e.sight().as_str(), e.exposed(), e.calls());
    format!("{sight}, {exposed} of {calls} calls, share {share}")
}

fn joined(counts: &[u64]) -> String {
    let parts: Vec<String> = counts.iter().map(|c| c.to_string()).collect();
    parts.join(",")
}

fn main() -> Result<(), fastwsp::Error> {
    // the village shop's old till and its new one price every item alike but honey and eggs,
    // which the new one rounds another way: there the two routes can differ. A comparison of
    // the two tills met the day's sales, one call a sale
    let differ = items(&["honey", "eggs"]);
    let day = items(&["bread", "jam", "bread", "honey", "milk", "honey", "eggs"]);
    let met = exposure(&day, &differ)?;
    println!("the day: {}", told(&met));
    let (counts, n) = (joined(met.counts()), differ.len());
    println!("  counts {counts}: {} of the {n} items met", met.met());
    let size = format!("{} bytes", met.bytes().len());
    let digest = met.digest();
    println!("  an exposure record of {size}, digest {}", &digest[..16]);

    // a morning that sold neither, where tills that agree would say nothing of where they
    // differ; where nothing differs there is nothing to be exposed to; and no sales at all
    let morning = exposure(&items(&["bread", "jam", "bread"]), &differ)?;
    println!("the morning: {}", told(&morning));
    println!("with nothing differing: {}", told(&exposure(&day, &[])?));
    println!("no sales: {}", told(&exposure(&[], &differ)?));

    // the sales cut in two at any place: the counts of the parts add up to the day's
    let (am, pm) = (exposure(&day[..4], &differ)?, exposure(&day[4..], &differ)?);
    let pairs = am.counts().iter().zip(pm.counts());
    let added: Vec<u64> = pairs.map(|(c, d)| c + d).collect();
    let (morning, afternoon) = (joined(am.counts()), joined(pm.counts()));
    println!("cut after four sales: {morning} and {afternoon}");
    println!("  together {}, the day's {counts}", joined(&added));
    // any order of the sales changes only their digest
    let backwards: Vec<Vec<u8>> = day.iter().rev().cloned().collect();
    let back = exposure(&backwards, &differ)?;
    let same_counts = back.counts() == met.counts();
    println!("the day backwards: the same counts: {same_counts}");
    let same_digest = back.calls_digest() == met.calls_digest();
    println!("  the same digest of the sales: {same_digest}");

    // the checker counts again by the plain method, a pass over the sales for each item, and
    // finds what a forged record says
    let checked = verify_exposure(&day, &differ, &met)?;
    println!("the day's record: {}", verdict(&checked));
    let (calls, digests) = (met.calls(), (met.calls_digest(), met.differ_digest()));
    let forged = Exposure::new(calls, digests.0, digests.1, vec![2, 0])?;
    let found = verify_exposure(&day, &differ, &forged)?;
    println!("eggs said unmet: {}", verdict(&found));

    // refused: an item given twice among those that differ, and more counted than sold
    let twice = refusal(exposure(&day, &items(&["honey", "honey"])));
    println!("honey twice: {twice}");
    let over = Exposure::new(2, met.calls_digest(), met.differ_digest(), vec![2, 1]);
    println!("3 counted of 2 sales: {}", refusal(over));
    Ok(())
}
