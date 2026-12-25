use fastwsp::ground::tally::{check_heavy, HeavyFold};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

// the kinds a notebook holds, each with its counter
fn held(fold: &HeavyFold) -> String {
    let items: Vec<String> = fold
        .items()
        .iter()
        .map(|(kind, n)| format!("{kind} {n}"))
        .collect();
    items.join(", ")
}

fn main() -> Result<(), fastwsp::Error> {
    // a bird table watched through one day, each visit noted by the bird's kind
    let morning = [
        "sparrow", "tit", "sparrow", "robin", "sparrow", "tit", "sparrow", "finch",
    ];
    let afternoon = [
        "robin", "robin", "wren", "robin", "sparrow", "finch", "sparrow",
    ];
    let visits = [&morning[..], &afternoon[..]].concat();
    // the true counts, taken here plainly to compare, each kind as it was first seen
    let mut kinds: Vec<&str> = Vec::new();
    for visit in &visits {
        if !kinds.contains(visit) {
            kinds.push(visit);
        }
    }
    let count = |kind: &str| visits.iter().filter(|&&visit| visit == kind).count();
    let counted: Vec<String> = kinds
        .iter()
        .map(|kind| format!("{kind} {}", count(kind)))
        .collect();
    println!("{} visits: {}", visits.len(), counted.join(", "));

    // a notebook with room for 3 counters: a visit by a kind with none, all 3 taken, takes 1
    // from every counter and is not kept, and a counter at 0 is freed
    let mut day = HeavyFold::new(3)?;
    day.push(&visits)?;
    let (seen, kept, slack) = (day.seen(), day.kept(), day.slack());
    let sums = format!("seen {seen}, kept {kept}, slack {slack}");
    println!("held: {}; {sums}", held(&day));
    // each true count lies between the kind's counter and that counter with the slack
    let bound = |fold: &HeavyFold, kind: &str| {
        let (floor, ceiling) = (fold.floor(kind), fold.ceiling(kind));
        format!("{kind} {}: {floor} to {ceiling}", count(kind))
    };
    let bounds = |fold: &HeavyFold, some: &[&str]| {
        let each: Vec<String> = some.iter().map(|kind| bound(fold, kind)).collect();
        each.join(", ")
    };
    println!("  {}", bounds(&day, &kinds));
    // every kind seen more than 15/4 times holds a counter
    let holding: Vec<String> = kinds
        .iter()
        .filter(|kind| count(kind) * 4 > visits.len())
        .map(|kind| format!("{kind} {}", day.floor(kind) > 0))
        .collect();
    println!("  seen more than 15/4 times: {}", holding.join(", "));
    let checked = check_heavy(&visits, &day);
    println!("  checked against the visits: {checked}");

    // the morning's notebook and the afternoon's, merged: within the bound, though not the
    // notebook of the whole day
    let mut am = HeavyFold::new(3)?;
    am.push(&morning)?;
    let mut pm = HeavyFold::new(3)?;
    pm.push(&afternoon)?;
    am.merge(&pm)?;
    println!("two notebooks merged: {}; slack {}", held(&am), am.slack());
    println!("  {}", bounds(&am, &["tit", "finch"]));
    let (same, checked) = (am.digest() == day.digest(), check_heavy(&visits, &am));
    println!("  the whole day's notebook: {same}; checked: {checked}");
    // a notebook of 3 counters merges only with another of 3
    let one = |some: &[&str]| -> Result<HeavyFold, fastwsp::Error> {
        let mut fold = HeavyFold::new(1)?;
        fold.push(some)?;
        Ok(fold)
    };
    let mut robin = one(&["robin"])?;
    println!("  merged with a notebook of 1 counter:");
    println!("    {}", refusal(am.merge(&robin)));

    // merging is not associative: three short watches with one counter, merged two ways
    let mut first = one(&["robin"])?;
    first.merge(&one(&["wren"])?)?;
    first.merge(&one(&["finch"])?)?;
    let mut rest = one(&["wren"])?;
    rest.merge(&one(&["finch"])?)?;
    robin.merge(&rest)?;
    println!("robin, wren and finch merged:");
    let (left, right) = (held(&first), held(&robin));
    println!("  the first two first, {left}; the last two first, {right}");

    // its bytes are ledger fields; read checks their form and not their truth
    let data = day.bytes();
    let digest = day.digest();
    let read = HeavyFold::read(&data)?;
    println!("{} bytes, digest {}", data.len(), &digest[..16]);
    println!("  read back the same: {}", read.digest() == digest);
    // a copy with the sparrow's counter raised from 4 to 7: its form reads, and the checker
    // finds it above the sparrow's 6 visits
    let text = String::from_utf8_lossy(&data);
    let raised = text.replace("sparrow\ncount 1\n4\n", "sparrow\ncount 1\n7\n");
    let forged = HeavyFold::read(raised.as_bytes())?;
    let (floor, checked) = (forged.floor("sparrow"), check_heavy(&visits, &forged));
    println!("  sparrow at {floor}: checked {checked}");
    Ok(())
}
