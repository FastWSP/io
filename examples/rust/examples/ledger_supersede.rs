use std::collections::HashMap;

use fastwsp::measure::ledger::{in_force, verify_in_force, Ruling, Standing, Succession};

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

fn short(id: &str) -> &str {
    &id[..8]
}

fn joined(ids: &[String], by: &str) -> String {
    let parts: Vec<&str> = ids.iter().map(|i| short(i)).collect();
    parts.join(by)
}

fn told(r: &Ruling) -> String {
    let id = r.id();
    format!("{}, {} bytes, id {}", r.body(), r.bytes().len(), short(&id))
}

fn main() -> Result<(), fastwsp::Error> {
    // the parish council's rulings on market day: each replaces the one before it by its id,
    // the SHA-256 of its bytes, and the first replaces none, written as 64 zeros
    let zero = "0".repeat(64);
    let first = Ruling::new("market day", &zero, "saturday")?;
    let second = Ruling::new("market day", &first.id(), "friday")?;
    println!("the first ruling: {}", told(&first));
    let from = short(second.replaces());
    println!("  the second replaces {from}: {}", told(&second));

    // how the key stands in the minutes: one chain, its last ruling in force; a ruling written
    // down twice counts once
    let minutes = [second.clone(), first.clone(), first.clone()];
    let bodies: HashMap<String, &str> = [&first, &second].map(|r| (r.id(), r.body())).into();
    let now = in_force(&minutes, "market day")?;
    let chain = joined(now.ids(), " then ");
    let standing = now.standing().as_str();
    let held = bodies[now.in_force().unwrap_or_default()];
    println!("market day: {standing}, {chain}; in force: {held}");
    let size = format!("{} bytes", now.bytes().len());
    let digest = now.digest();
    println!("  a succession record of {size}, digest {}", &digest[..16]);
    // here another order of the list, and the list joined with itself, give the same bytes
    let twice = [first.clone(), second.clone(), second.clone(), first.clone()];
    let again = in_force(&twice, "market day")?;
    let same = again.digest() == now.digest();
    println!("  in another order and joined with itself: the same: {same}");

    // two rulings that replace one id fork the key: the fork is named, never resolved
    let third = Ruling::new("market day", &first.id(), "thursday")?;
    let fork = in_force(&[first.clone(), second.clone(), third], "market day")?;
    let both = joined(fork.ids(), " and ");
    let replaced = short(fork.replaces().unwrap_or_default());
    let at = format!("{} at {replaced}", fork.standing().as_str());
    println!("with thursday also replacing saturday: {at}");
    let forced = fork.in_force().unwrap_or("none");
    println!("  {both} replace it; in force: {forced}");
    // a ruling whose predecessor is not in the list leaves a link missing, and a key no
    // ruling carries is absent
    let torn = in_force(std::slice::from_ref(&second), "market day")?;
    let replaced = short(torn.replaces().unwrap_or_default());
    let link = format!("{} replaces {replaced}", short(&torn.ids()[0]));
    println!("friday alone: {}, {link}", torn.standing().as_str());
    let fair = in_force(&minutes, "fair day")?;
    println!("fair day: {}", fair.standing().as_str());

    // a ruling is read back from its own bytes, to the same id
    let read = Ruling::read(&second.bytes())?;
    let same_id = read.id() == second.id();
    println!("friday read back: {}, the same id: {same_id}", read.body());
    // the checker reads the list alone: the true chain holds, and a chain of saturday alone,
    // which says nothing was replaced, does not
    let checked = verify_in_force(&minutes, "market day", &now)?;
    println!("the chain: {}", verdict(&checked));
    let stale = Succession::new("market day", Standing::Chain, None, vec![first.id()])?;
    let wrong = verify_in_force(&minutes, "market day", &stale)?;
    println!("saturday alone in force: {}", verdict(&wrong));

    // refused: a ruling with no key, one that replaces what is not an id, and bytes that are
    // not a ruling's own
    println!("no key: {}", refusal(Ruling::new("", &zero, "monday")));
    let named = refusal(Ruling::new("market day", "saturday", "monday"));
    println!("replacing \"saturday\": {named}");
    let cut = &second.bytes()[..40];
    let torn_bytes = refusal(Ruling::read(cut));
    println!("the first 40 bytes of friday: {torn_bytes}");
    Ok(())
}
