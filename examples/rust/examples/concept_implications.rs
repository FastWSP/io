use fastwsp::ground::bits::Bits;
use fastwsp::make::concept::{concepts, implications, verify_basis, Basis, Context};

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

fn set(members: &[usize]) -> Result<Bits, fastwsp::Error> {
    Bits::from_members(5, members)
}

fn sets(each: &[&[usize]]) -> Result<Vec<Bits>, fastwsp::Error> {
    each.iter().map(|m| set(m)).collect()
}

fn main() -> Result<(), fastwsp::Error> {
    // the village's walks and what each passes, the things numbered a stream 0, a wood 1, a
    // hill 2, a pub 3 and a view 4: the mill walk, the brook walk, the beacon walk, the ridge
    // walk and the long walk, which passes them all
    let things = ["a stream", "a wood", "a hill", "a pub", "a view"];
    let mut rows = sets(&[&[0, 1, 3], &[0, 1], &[2, 4], &[1, 2, 4]])?;
    rows.push(Bits::full(5)?);
    let walks = Context::new(5, rows)?;
    // a set of things in words
    let named = |set: &Bits| {
        let each: Vec<_> = set.members().map(|t| things[t]).collect();
        match each.len() {
            5 => "everything".to_string(),
            _ => each.join(" and "),
        }
    };
    // the fewest rules from which every rule that holds of the walks follows
    let rules = implications(&walks, 100)?;
    let count = rules.len();
    println!("the walks: {count} rules, the fewest that give every other");
    for (premise, more) in rules.rules() {
        println!("  {} gives {}", named(premise), named(more));
    }
    let (length, digest) = (rules.bytes().len(), rules.digest());
    println!("  {length} bytes, digest {}", &digest[..16]);
    // what the rules make of a set, and what every walk that passes it shares: the same
    for members in [&[0][..], &[3], &[0, 2]] {
        let given = set(members)?;
        let made = named(&rules.closure(&given)?);
        let agree = made == named(&walks.closure(&given)?);
        println!("from {}: {made}; the walks agree: {agree}", named(&given));
    }

    // the checker reads the table, its every group and the rules alone, and finds a rule left
    // out and a rule that does not hold
    let every = concepts(&walks, None, 100)?;
    let check = |basis: &Basis| -> Result<String, fastwsp::Error> {
        Ok(verdict(&verify_basis(&walks, &every, basis)?))
    };
    println!("  the rules checked: {}", check(&rules)?);
    let rest = Basis::new(5, rules.rules()[1..].to_vec())?;
    println!("  the first rule left out: {}", check(&rest)?);
    let mut forged = Vec::new();
    for (p, more) in rules.rules() {
        let more = match named(p) == "a stream" {
            true => set(&[1, 3])?,
            false => more.clone(),
        };
        forged.push((p.clone(), more));
    }
    let said = Basis::new(5, forged)?;
    println!("  a stream said to give a pub: {}", check(&said)?);

    // refused: a budget smaller than the sets the walk meets, a rule that gives what it holds,
    // and a rule that gives nothing
    let short = refusal(implications(&walks, 11));
    println!("a budget of 11, one short: {short}");
    let hill = Basis::new(5, vec![(set(&[2])?, set(&[2])?)]);
    println!("a hill gives a hill: {}", refusal(hill));
    let nothing = Basis::new(5, vec![(set(&[2])?, set(&[])?)]);
    println!("a hill gives nothing: {}", refusal(nothing));
    Ok(())
}
