use fastwsp::ground::bits::Bits;

fn main() -> Result<(), fastwsp::Error> {
    // 200 documents, and those that hold each of three words: every third, every fifth, and ten others
    let every = |step: usize| (0..200).step_by(step).collect::<Vec<usize>>();
    let holds = [
        ("tide", Bits::from_members(200, &every(3))?),
        ("moon", Bits::from_members(200, &every(5))?),
        ("salt", Bits::from_members(200, &[15, 30, 45, 60, 90, 120, 150, 165, 180, 199])?),
    ];
    let mut alive = Bits::full(200)?;
    println!("{} documents in play, held as {} words of 64 bits", alive.count(), alive.words().len());
    for (word, has) in &holds {
        // counted without building the set, then the set narrowed in place, allocating nothing
        println!("{word}: in {} documents, {} of them still in play", has.count(), alive.intersection_count(has)?);
        alive.intersect_with(has)?;
    }
    println!("in play after all three: {:?}", alive.members().collect::<Vec<_>>());
    let (tide, moon) = (&holds[0].1, &holds[1].1);
    println!("tide or moon: {}; tide and not moon: {}", tide.union(moon)?.count(), tide.difference(moon)?.count());
    Ok(())
}
