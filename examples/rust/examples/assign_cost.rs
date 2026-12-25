use fastwsp::ground::assign::{
    cheapest, cheapest_bytes, cheapest_digest, verify_cheapest, Assignment, Cheapest, Only,
};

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

fn spaced<T: ToString>(ns: &[T]) -> String {
    let each: Vec<String> = ns.iter().map(|n| n.to_string()).collect();
    each.join(" ")
}

fn main() -> Result<(), fastwsp::Error> {
    // the bakery's three vans and three rounds, and the minutes past eight at which each van
    // would finish each round, row by row: the least total, one round a van
    let vans = ["the old van", "the new van", "the small van"];
    let rounds = ["the village", "the farms", "the town"];
    let minutes: Vec<Option<i128>> = [4, 1, 3, 2, 0, 5, 3, 2, 2].map(Some).to_vec();
    // an assignment as its pairs, each van on a round
    let told = |a: &[u32], names: &[&str]| {
        let mut each = Vec::new();
        for (v, &r) in a.iter().enumerate() {
            let (van, round) = (vans[v], names[r as usize]);
            each.push(format!("{van} to {round}"));
        }
        each.join(", ")
    };
    let Cheapest::Found(best) = cheapest(3, &minutes)? else {
        unreachable!()
    };
    let (route, total) = (told(best.columns(), &rounds), best.total());
    println!("the rounds: {route}; {total} minutes");
    // a price for each van and each round: on every cell the two sum to at most its minutes,
    // and to exactly them where chosen, so no assignment totals less than all the prices
    let whole: i128 = best.row_prices().iter().chain(best.column_prices()).sum();
    let (by_van, by_round) = (spaced(best.row_prices()), spaced(best.column_prices()));
    println!("  prices: vans {by_van}, rounds {by_round}, in all {whole}");
    let (length, digest) = (best.bytes().len(), best.digest());
    let size = format!("{length} bytes, digest {}", &digest[..16]);
    let order = spaced(best.order().unwrap_or_default());
    println!("  the only one, the vans in the order {order}; {size}");
    // the small van barred from the farms, a cell no answer uses: the same answer
    let mut cells = minutes.clone();
    cells[7] = None;
    let barred = cheapest(3, &cells)?;
    let same = cheapest_digest(&barred) == best.digest();
    println!("  the small van barred from the farms, the same: {same}");

    // on Sunday two vans and two rounds, the village and the farms, and either way 4 minutes:
    // the least in order is given, and the second beside it
    let Cheapest::Found(sunday) = cheapest(2, &[Some(1), Some(2), Some(2), Some(3)])? else {
        unreachable!()
    };
    let (route, total) = (told(sunday.columns(), &rounds), sunday.total());
    println!("on Sunday: {route}; {total} minutes");
    let second = told(sunday.second().unwrap_or_default(), &rounds);
    println!("  as cheap: {second}");
    // the town road closed to every van: two rounds can be served, and the cover says why
    let mut open = minutes.clone();
    for r in 0..3 {
        open[3 * r + 2] = None;
    }
    let closed = cheapest(3, &open)?;
    let Cheapest::Short(short) = &closed else {
        unreachable!()
    };
    let mut served = Vec::new();
    for &(v, r) in short.pairs() {
        served.push(format!("{} to {}", vans[v as usize], rounds[r as usize]));
    }
    let (size, served) = (short.size(), served.join(", "));
    println!("the town road closed: short, {size} served: {served}");
    let names = short.cover_right().iter().map(|&r| rounds[r as usize]);
    let by = names.collect::<Vec<_>>().join(" and ");
    let (many, name) = (cheapest_bytes(&closed).len(), cheapest_digest(&closed));
    let name = &name[..16];
    println!("  {by} hold every open cell; {many} bytes, digest {name}");

    // the checker reads the minutes and the answer alone, and finds a total said to be 6 and
    // prices that sum past a cell's minutes
    let check = |a: Assignment| {
        let answer = Cheapest::Found(a);
        verify_cheapest(3, &minutes, &answer).map(|r| verdict(&r))
    };
    let (columns, row_prices) = (best.columns().to_vec(), best.row_prices().to_vec());
    let column_prices = best.column_prices().to_vec();
    let order = best.order().unwrap_or_default().to_vec();
    let forged = |total, rows| {
        let order = order.clone();
        let only = Only::Yes { order };
        Assignment::new(columns.clone(), total, rows, column_prices.clone(), only)
    };
    println!("  the rounds checked: {}", check(best.clone())?);
    let six = forged(6, row_prices.clone())?;
    println!("  said to take 6 minutes: {}", check(six)?);
    let flat = vec![0, 0, 0];
    let nought = forged(best.total(), flat)?;
    println!("  the new van priced 0: {}", check(nought)?);

    // refused: a table one cell short, minutes past 2^100, and more vans than a side may hold
    println!("8 cells: {}", refusal(cheapest(3, &minutes[1..])));
    let refused = refusal(cheapest(1, &[Some((1 << 100) + 1)]));
    println!("2^100 + 1 minutes: {refused}");
    println!("1025 vans: {}", refusal(cheapest(1025, &[])));
    Ok(())
}
