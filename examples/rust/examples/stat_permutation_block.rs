use fastwsp::ground::num::Rational;
use fastwsp::ground::seed::Seed;
use fastwsp::measure::stat::{block_test, verify_block_test, BlockTest, Tail};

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

fn kilos(xs: &[i128]) -> Vec<Rational> {
    xs.iter().map(|&x| Rational::integer(x)).collect()
}

fn told(t: &BlockTest) -> String {
    let (observed, extreme, others) = (t.observed(), t.extreme(), t.arrangements());
    format!("t {observed}, {extreme} of {others} others, p {}", t.p())
}

fn main() -> Result<(), fastwsp::Error> {
    // six pairs of beds at the allotments: in each pair a coin gave one bed the new feed and
    // the other the old, and each crop was weighed in kilograms, the new feed's bed first
    let kg = [14, 11, 9, 8, 12, 12, 15, 10, 7, 8, 13, 9];
    let crops = kilos(&kg);
    // the statistic is declared as data, a weight for each place: 1 for the new feed's bed and
    // -1 for the old's, so it is the sum of the six differences; each pair is a block
    let sign = |i: usize| if i % 2 == 1 { -1 } else { 1 };
    let weights: Vec<Rational> = (0..kg.len()).map(|i| Rational::integer(sign(i))).collect();
    let pairs = [2, 2, 2, 2, 2, 2];
    let test = |values: &[Rational], tail: Tail, draws: usize, seed: u64| {
        block_test(values, &weights, &pairs, tail, draws, Seed(seed), "beds")
    };

    // 2^6 - 1 = 63 other arrangements, fewer than the 100 draws allowed: each is judged
    let upper = test(&crops, Tail::Upper, 100, 1)?;
    let judged = upper.exact();
    println!("the new feed heavier: {}, exact: {judged}", told(&upper));
    // the lower tail, and both by magnitude about zero
    for tail in [Tail::Lower, Tail::Both] {
        println!("{}: {}", tail.name(), told(&test(&crops, tail, 100, 1)?));
    }
    // a richer pair, both its crops 5 kg heavier, changes nothing; nor does the seed of a
    // test that judges every arrangement
    let mut more = kg;
    more[0] += 5;
    more[1] += 5;
    let richer = kilos(&more);
    let again = test(&richer, Tail::Upper, 100, 1)?;
    println!("the first pair 5 kg richer: {}", told(&again));
    let same = test(&crops, Tail::Upper, 100, 9)?.p() == upper.p();
    println!("seed 9: the same p: {same}");

    // with 20 draws the arrangements are dealt from the seed, each on its own stream, and the
    // value says it is not exact; its p is never 0
    let drawn = test(&crops, Tail::Upper, 20, 7)?;
    let judged = drawn.exact();
    println!("20 drawn from seed 7: {}, exact: {judged}", told(&drawn));
    // the answer is a value with its key: the blocks, the tail, the draws, the seed, the
    // stream's name and the digest of the data
    let (tail, draws, seed) = (drawn.tail().name(), drawn.draws(), drawn.seed().0);
    let stream = drawn.name();
    let key = format!("{tail}, {draws} draws, seed {seed}, stream {stream}");
    println!("  key: {key}, data {}", &drawn.data()[..16]);
    let digest = drawn.digest();
    println!("  {} bytes, digest {}", drawn.bytes().len(), &digest[..16]);

    // the checker replays a value from its key and the data alone, calling nothing of the test
    let replayed = verify_block_test(&crops, &weights, &drawn)?;
    println!("replayed: {}", verdict(&replayed));
    let other = verify_block_test(&richer, &weights, &drawn)?;
    println!("against the richer crops: {}", verdict(&other));
    let forged = BlockTest::new(
        pairs.to_vec(),
        Tail::Upper,
        20,
        Seed(7),
        "beds",
        drawn.data(),
        Rational::integer(13),
        drawn.extreme(),
        drawn.arrangements(),
        false,
        drawn.p().clone(),
    )?;
    let found = verify_block_test(&crops, &weights, &forged)?;
    println!("t said to be 13: {}", verdict(&found));

    // refused: five pairs for twelve beds, and a word that is no tail
    let seed = Seed(1);
    let five = block_test(&crops, &weights, &[2; 5], Tail::Upper, 100, seed, "beds");
    println!("five pairs: {}", refusal(five));
    println!("\"higher\": {}", refusal("higher".parse::<Tail>()));
    Ok(())
}
