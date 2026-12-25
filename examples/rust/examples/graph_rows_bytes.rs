use fastwsp::ground::graph::Rows;

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // how often each of four players passed the ball to another in a game, given in no order
    // as (from, to, times): Dee passed to no one
    let players = ["Ann", "Ben", "Cy", "Dee"];
    let passes = [
        (0, 2, 5),
        (0, 1, 3),
        (2, 1, 6),
        (1, 3, 4),
        (0, 3, 1),
        (1, 0, 2),
        (2, 0, 1),
    ];
    let rows = Rows::from_counts(players.len(), &passes)?;
    let nodes: Vec<String> = players
        .iter()
        .enumerate()
        .map(|(node, name)| format!("{node} {name}"))
        .collect();
    let edges = format!("{} edges, each a player's passes to another", rows.edges());
    println!("{} nodes, {}; {edges}", rows.nodes(), nodes.join(", "));

    // the record's fields: record rows; nodes; then one row a node, node 0 first, each edge as
    // <target> <weight>, ascending by target and joined by spaces; Dee's is empty
    let record = rows.record();
    let text = String::from_utf8_lossy(&record);
    // a ledger field is a name, a space, its value's length in bytes, a line feed, the value
    // and a line feed; no value here holds one, so the lines pair up: name and length, value
    let lines: Vec<&str> = text.split('\n').collect();
    println!(
        "the record, {} bytes, a field a line, a line feed written \\n:",
        record.len()
    );
    for pair in lines.chunks_exact(2) {
        println!("  {}\\n{}\\n", pair[0], pair[1]);
    }

    // the digest is the record's SHA-256, in hex; read back, the record gives the same rows
    let digest = rows.digest();
    let back = Rows::read(&record)?;
    let same = back == rows && back.digest() == digest;
    println!("digest {}, read back the same rows: {same}", &digest[..16]);
    // the totals and the shares are not written: the rows read work them out from the weights
    let (targets, weights) = back.row(0);
    let passed: Vec<String> = targets
        .iter()
        .zip(weights)
        .map(|(&v, w)| format!("{} {w}", players[v as usize]))
        .collect();
    let total = format!("{} in all, {} to Cy", back.total(0), back.share(0, 2)?);
    println!("read back, Ann passed to {}: {total}", passed.join(", "));

    // 34 bytes that name 4294967295 nodes and hold no row: the row fields are counted, and
    // each row judged, before the rows are built, so nothing of that size is asked for
    let short = b"record 4\nrows\nnodes 10\n4294967295\n";
    let unbuilt = refusal(Rows::read(short));
    println!("{} bytes: {unbuilt}", short.len());
    // each row is judged as it is read: Ben's 4 passes to Dee forged as 4 to a fifth, node 4
    let forged = text.replace("0 2 3 4", "0 2 4 4");
    let to_fifth = refusal(Rows::read(forged.as_bytes()));
    println!("Ben to node 4: {to_fifth}");
    // last, the rows read are written again and compared: 4 nodes spelt 04 do not write back
    let spelt = text.replace("nodes 1\n4\n", "nodes 2\n04\n");
    let respelt = refusal(Rows::read(spelt.as_bytes()));
    println!("nodes spelt 04: {respelt}");
    Ok(())
}
