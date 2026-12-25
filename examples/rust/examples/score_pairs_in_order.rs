use fastwsp::ground::num::Rational;
use fastwsp::measure::score::{check_pairs, pairs_in_order, PairsFold, PairsInOrder};

// what a refusal says, or whether the claim holds
fn verdict(run: Result<bool, fastwsp::Error>) -> String {
    match run {
        Ok(true) => "holds".to_string(),
        Ok(false) => "does not hold".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // a mail filter's points for a week, Monday to Wednesday and then Thursday and Friday: the
    // mail that was spam should score above the rest
    let spam = [vec![7, 9, 4, 9], vec![6, 3]];
    let rest = [vec![2, 4, 1, 3, 5], vec![4, 2, 6]];
    let fold_of = |high: &[i128], low: &[i128]| -> Result<PairsFold, fastwsp::Error> {
        let mut fold = PairsFold::new();
        for &s in high {
            fold.add_high(&Rational::integer(s))?;
        }
        for &s in low {
            fold.add_low(&Rational::integer(s))?;
        }
        Ok(fold)
    };
    let (high, low) = (spam.concat(), rest.concat());
    let week = fold_of(&high, &low)?.result()?;
    let counts = |p: &PairsInOrder| {
        let (above, level, below) = (p.greater(), p.tied(), p.less());
        format!("above in {above}, level in {level}, below in {below}")
    };
    let shown = |p: &PairsInOrder| p.share().map_or("no share".to_string(), |s| s.to_string());
    let sides = format!("{} spam and {} other", week.high(), week.low());
    let (all, share) = (week.high() * week.low(), shown(&week));
    println!("{sides}: {all} pairs, {}", counts(&week));
    println!("  share in order {share}, a level pair counted a half");
    let bytes = week.bytes();
    println!("  {} bytes, digest {}", bytes.len(), &week.digest()[..16]);

    // the week's two parts folded apart and merged, in either order: the same as the whole
    let (mut early, late) = (fold_of(&spam[0], &rest[0])?, fold_of(&spam[1], &rest[1])?);
    let mut late_first = fold_of(&spam[1], &rest[1])?;
    let early_again = fold_of(&spam[0], &rest[0])?;
    early.merge(&late)?;
    late_first.merge(&early_again)?;
    let digests = [early.result()?.digest(), late_first.result()?.digest()];
    let digests: Vec<&str> = digests.iter().map(|d| &d[..16]).collect();
    let both = digests.join(" and ");
    println!("the two parts merged, either way: digest {both}");
    // the sides swapped: the pairs in order and those the wrong way change places
    let q = |v: &[i128]| v.iter().map(|&s| Rational::integer(s)).collect::<Vec<_>>();
    let swapped = pairs_in_order(&q(&low), &q(&high))?;
    let (share, of) = (shown(&swapped), counts(&swapped));
    println!("  the sides swapped: share {share}, {of}");
    // every point doubled and 1 added: only the order of the points is read
    let lifted = |v: &[i128]| q(&v.iter().map(|s| 2 * s + 1).collect::<Vec<_>>());
    let moved = pairs_in_order(&lifted(&high), &lifted(&low))?;
    println!("  every point doubled and 1 added: {}", counts(&moved));

    // the checker counts every pair itself, within a budget, and calls nothing of the fold
    let (hq, lq) = (q(&high), q(&low));
    let pairs = (high.len() * low.len()) as u32;
    let checked = verdict(check_pairs(&hq, &lq, &week, pairs));
    println!("  the counts checked pair by pair: {checked}");
    let (above, level) = (week.greater() + 1, week.tied() - 1);
    let forged = PairsInOrder::new(above, level, week.less(), week.high(), week.low())?;
    let caught = verdict(check_pairs(&hq, &lq, &forged, pairs));
    println!("  a level pair claimed as above: {caught}");
    let spent = verdict(check_pairs(&hq, &lq, &week, pairs - 1));
    println!("  a pair past the budget: {spent}");

    // Mann and Whitney's arrangement of p. 60, x1x2x3x4x5y1x6y2y3y4y5y6, read as places:
    // with no place shared, the pairs in order are their U
    let x = [1, 2, 3, 4, 5, 7];
    let y = [6, 8, 9, 10, 11, 12];
    let mw = pairs_in_order(&q(&x), &q(&y))?;
    let (u, all, level) = (mw.greater(), mw.high() * mw.low(), mw.tied());
    let u = format!("U = {u} of {all}, {level} level");
    println!("Mann and Whitney's example: {u}");

    // refused: counts that do not add up to the pairs; and no mail at all has no share
    let made = PairsInOrder::new(30, 5, 12, 6, 8).map(|_| true);
    println!("counts that do not add up: {}", verdict(made));
    let none = pairs_in_order(&[], &[])?;
    println!("no mail at all: {}", shown(&none));
    Ok(())
}
