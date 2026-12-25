use fastwsp::ground::vec::{meet, verify_meeting, Coding, Family, Meeting, Space};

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

// a meeting: disjoint, or scored with its shared slots, the least of them and the dot
fn told(m: &Meeting) -> String {
    match (m.first(), m.dot()) {
        (Some(first), Some(dot)) if !m.is_disjoint() => {
            let shared = m.shared();
            format!("scored, {shared} slots shared, the first {first}, dot {dot}")
        }
        _ => "disjoint, nothing scored".to_string(),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // a space declared: 1,024 slots, each word hashed to one by FNV-1a, unsigned, and every
    // coordinate a count; its text is six lines, and its digest names it
    let space = Space::new(None, None, Family::Fnv1a64, 1024, Coding::Counts)?;
    let text = space.text();
    let lines: Vec<&str> = text.trim_end().split('\n').skip(1).collect();
    println!("the space: {}", lines.join(", "));
    let (length, digest) = (space.bytes().len(), space.digest());
    println!("  {length} bytes, digest {}", &digest[..16]);
    // three notices of the parish magazine, each counted by the space itself
    let notices = [
        "the jumble sale opens at ten in the village hall",
        "bring your jumble to the hall before the sale on saturday",
        "choir practice tonight",
    ];
    let count = |notice: &str| space.counts(&notice.split(' ').collect::<Vec<_>>());
    let (sale, hall, choir) = (count(notices[0])?, count(notices[1])?, count(notices[2])?);
    let met = meet(&space, &sale, &space, &hall)?;
    println!("the sale and the hall: {}", told(&met));
    let apart = told(&meet(&space, &sale, &space, &choir)?);
    println!("the sale and the choir: {apart}");
    // the meeting checked from the two spaces and rows alone, and one said to have a dot of
    // 8 found
    let check = |m: &Meeting| -> Result<String, fastwsp::Error> {
        Ok(verdict(&verify_meeting(&space, &sale, &space, &hall, m)?))
    };
    println!("  the sale and the hall checked: {}", check(&met)?);
    let eight = Meeting::new(&space.digest(), 4, met.first(), Some(8))?;
    println!("  a dot of 8: {}", check(&eight)?);
    let (length, digest) = (met.bytes().len(), met.digest());
    println!("  the meeting: {length} bytes, digest {}", &digest[..16]);

    // a week's change in loaves at two shops and the inn, each day a slot handed in, not
    // hashed: the baker's and the shop's share two days and cancel to a scored 0, which a
    // dot product alone would not tell from the inn's, which shares none
    let week = Space::new(None, None, Family::Unhashed, 7, Coding::Counts)?;
    let (baker, shop, inn) = (vec![(2, 1), (4, 1)], vec![(2, 1), (4, -1)], vec![(0, 3)]);
    let cancelled = told(&meet(&week, &baker, &week, &shop)?);
    println!("the baker and the shop: {cancelled}");
    let none = told(&meet(&week, &baker, &week, &inn)?);
    println!("the baker and the inn: {none}");

    // refused: a notice counted in a space of 512 slots, whose numbers would still multiply; a
    // count asked of the week, which hashes nothing; and days out of order
    let half = Space::new(None, None, Family::Fnv1a64, 512, Coding::Counts)?;
    let choir512 = half.counts(&"choir practice tonight".split(' ').collect::<Vec<_>>())?;
    let other = refusal(meet(&space, &sale, &half, &choir512));
    println!("512 slots: {other}");
    println!("counted by the week: {}", refusal(week.counts(&["bread"])));
    let shuffled = [(4, 1), (2, 1)];
    let unordered = refusal(meet(&week, &shuffled, &week, &shop));
    println!("days out of order: {unordered}");
    Ok(())
}
