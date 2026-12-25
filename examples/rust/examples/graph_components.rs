use fastwsp::ground::graph::{components, components_check, Components, ComponentsFold, Rows};
use std::collections::HashMap;

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // a hamlet after a night of snow: eight places, and each path cleared is reported by the
    // place it starts from, with the hours of shovelling it took, which the parts never read
    let places = [
        "mill", "chapel", "forge", "inn", "school", "bakery", "dairy", "well",
    ];
    let at: HashMap<&str, usize> = places.iter().enumerate().map(|(i, &n)| (n, i)).collect();
    let cleared = [
        ("forge", "mill", 3),
        ("chapel", "inn", 2),
        ("school", "forge", 1),
        ("well", "inn", 4),
        ("dairy", "bakery", 2),
        ("mill", "school", 5),
        ("bakery", "dairy", 1),
    ];
    let edges: Vec<(usize, usize, u64)> =
        cleared.iter().map(|&(u, v, h)| (at[u], at[v], h)).collect();
    let rows = Rows::from_counts(places.len(), &edges)?;

    // each place with the least place of its part, the place its parent path leads to, and its
    // depth: the path of parents is a tree, rooted at the part's least place
    let parts = components(&rows);
    let (labels, parents, depths) = (parts.labels(), parts.parents(), parts.depths());
    println!("{} parts among {} places:", parts.count(), parts.nodes());
    for (v, name) in places.iter().enumerate() {
        let parent = parents[v] as usize;
        let how = if parent == v {
            "its root".to_string()
        } else {
            format!("by {}, depth {}", places[parent], depths[v])
        };
        println!(
            "  {name}: the part of {}, {how}",
            places[labels[v] as usize]
        );
    }

    // two wardens hear the reports, the morning's and the afternoon's, each knowing only their
    // own: a push says whether the path joined two parts, and one between places already
    // joined is not kept
    let fold = |reports: &[(&str, &str, u64)]| {
        let mut f = ComponentsFold::new(places.len())?;
        let mut said = Vec::new();
        for &(u, v, _) in reports {
            let joined = f.push(at[u], at[v])?;
            said.push(format!("{u}-{v} {joined}"));
        }
        Ok::<_, fastwsp::Error>((f, said))
    };
    let (mut morning, early) = fold(&cleared[..4])?;
    let (afternoon, late) = fold(&cleared[4..])?;
    println!("the morning: {}", early.join(", "));
    println!("the afternoon: {}", late.join(", "));
    // merged in either order, the parts of the whole day: the same labels, though each fold
    // keeps the witness of the order it heard the paths in, and the check passes it
    let (mut both, mut other) = (
        ComponentsFold::new(places.len())?,
        ComponentsFold::new(places.len())?,
    );
    both.merge(&morning)?;
    both.merge(&afternoon)?;
    other.merge(&afternoon)?;
    other.merge(&morning)?;
    let (day, day2) = (both.finish(), other.finish());
    let same = day.labels() == parts.labels() && day2.labels() == parts.labels();
    let held = refusal(components_check(&rows, &day));
    let n = both.count();
    println!("merged, {n} parts; either order the day's labels: {same}, checked: {held}");

    // the bytes: a line filled to a multiple of 8, then the labels, parents and depths as u32
    let bytes = parts.bytes();
    let head = String::from_utf8_lossy(&bytes[..24]).trim_end().to_string();
    let digest = parts.digest();
    println!(
        "{} bytes, \"{head}\", digest {}",
        bytes.len(),
        &digest[..16]
    );

    // the check reads the rows and the three lists and nothing else; any true witness passes,
    // so school hung under forge, at depth 2, passes as well as under mill
    let forged = |label: &[(&str, usize)], parent: &[(&str, usize)], depth: &[(&str, u32)]| {
        let (mut l, mut p, mut d) = (labels.to_vec(), parents.to_vec(), depths.to_vec());
        for &(name, value) in label {
            l[at[name]] = value as u32;
        }
        for &(name, value) in parent {
            p[at[name]] = value as u32;
        }
        for &(name, value) in depth {
            d[at[name]] = value;
        }
        Components::from_parts(l, p, d)
    };
    let by_forge = forged(&[], &[("school", at["forge"])], &[("school", 2)])?;
    let as_is = refusal(components_check(&rows, &parts));
    let another = refusal(components_check(&rows, &by_forge));
    println!("checked: {as_is}; school by forge: {another}");
    // the dairy's part named by the dairy, and the well hung under the chapel with no path
    let named = [("bakery", at["dairy"]), ("dairy", at["dairy"])];
    let by_dairy = forged(&named, &named, &[("bakery", 1), ("dairy", 0)])?;
    let no_path = forged(&[], &[("well", at["chapel"])], &[("well", 1)])?;
    println!(
        "named by the dairy: {}",
        refusal(components_check(&rows, &by_dairy))
    );
    println!(
        "the well by the chapel: {}",
        refusal(components_check(&rows, &no_path))
    );
    // a ninth place, past the eight, refused, and the fold as it was
    let before = morning.count();
    let ninth = refusal(morning.push(at["mill"], places.len()));
    println!("a path to a ninth place: {ninth}");
    let after = morning.count();
    println!(
        "  the morning still {after} parts, as before: {}",
        after == before
    );
    Ok(())
}
