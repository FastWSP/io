use fastwsp::ground::bits::Bits;
use fastwsp::make::concept::{concepts, next_intent, verify_listing, Context, Listing};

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

fn sets(goods: usize, each: &[&[usize]]) -> Result<Vec<Bits>, fastwsp::Error> {
    each.iter().map(|m| Bits::from_members(goods, m)).collect()
}

fn main() -> Result<(), fastwsp::Error> {
    // the market: four stalls and what each sells, the goods numbered bread 0, cakes 1, eggs
    // 2, milk 3 and cheese 4
    let goods = ["bread", "cakes", "eggs", "milk", "cheese"];
    let stalls = ["the baker", "the farm", "the dairy", "the corner shop"];
    let market = Context::new(5, sets(5, &[&[0, 1], &[2, 3, 4], &[3, 4], &[0, 2, 3]])?)?;
    // a set of goods in words
    let named = |set: &Bits| {
        let each: Vec<_> = set.members().map(|g| goods[g]).collect();
        match each.len() {
            5 => "everything".to_string(),
            _ => each.join(", "),
        }
    };
    let sold = |set: &Bits| match set.is_empty() {
        true => "nothing".to_string(),
        false => named(set),
    };
    // every group: all the stalls that sell some goods, named by everything they share
    let all = concepts(&market, None, 100)?;
    let (count, whole) = (all.len(), all.whole());
    println!("the market: {count} groups, every one: {whole}");
    for set in all.intents() {
        let group: Vec<_> = market.extent(set)?.members().map(|s| stalls[s]).collect();
        let by = match group.is_empty() {
            true => "no stall".to_string(),
            false => group.join(", "),
        };
        println!("  {}: {by}", sold(set));
    }
    let (length, digest) = (all.bytes().len(), all.digest());
    println!("  {length} bytes, digest {}", &digest[..16]);

    // the group after any set of goods, a group or not; none after everything
    let next = |set: &[usize]| -> Result<String, fastwsp::Error> {
        let found = next_intent(&market, Some(&Bits::from_members(5, set)?))?;
        Ok(found.map_or("nothing".to_string(), |set| sold(&set)))
    };
    let (eggs, cheese) = (next(&[2, 3])?, next(&[4])?);
    println!("after eggs and milk: {eggs}; after cheese alone: {cheese}");
    let end = next_intent(&market, Some(&Bits::from_members(5, &[0, 1, 2, 3, 4])?))?.is_none();
    println!("after everything, none follows: {end}");
    // three groups, then six more on from the last: the same groups
    let three = concepts(&market, None, 3)?;
    let more = concepts(&market, three.last(), 6)?;
    let both = three.intents().iter().chain(more.intents());
    let twice: Vec<_> = both.map(named).collect();
    let same = twice == all.intents().iter().map(named).collect::<Vec<_>>();
    let ended = more.ended();
    println!("three, then six more: the same groups: {same}, ended: {ended}");

    // the checker reads the table and the listing alone, and finds a group left out and a set
    // that is not a group
    let check = |listing: &Listing| -> Result<String, fastwsp::Error> {
        Ok(verdict(&verify_listing(&market, listing)?))
    };
    println!("  the groups checked: {}", check(&all)?);
    let kept = all.intents().iter().filter(|set| named(set) != "milk");
    let left = kept.cloned().collect();
    println!("  milk left out: {}", check(&Listing::new(5, None, left)?)?);
    let alone = Listing::new(5, None, sets(5, &[&[], &[1]])?)?;
    println!("  cakes alone as a group: {}", check(&alone)?);

    // refused: a sixth good, more goods than a table may have, and groups out of order
    let sixth = sets(5, &[&[0, 5]]).and_then(|rows| Context::new(5, rows));
    println!("a sixth good: {}", refusal(sixth));
    println!("1025 goods: {}", refusal(Context::new(1025, Vec::new())));
    let back = Listing::new(5, None, sets(5, &[&[2, 3], &[3, 4], &[3]])?);
    println!("out of order: {}", refusal(back));
    Ok(())
}
