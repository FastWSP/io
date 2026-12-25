use fastwsp::ground::wide::{
    check_division, check_root, divide_digits, Division, Root, WideInteger,
};

// what a refusal says, or that the thing was accepted
fn refusal<T>(run: Result<T, fastwsp::Error>) -> String {
    match run {
        Ok(_) => "accepted".to_string(),
        Err(e) => format!("{}: {e}", e.name()),
    }
}

fn main() -> Result<(), fastwsp::Error> {
    let wide = |n: i128| WideInteger::new(n, 64);

    // the orders in which a number of runners can cross a line, no two together: for 40
    // runners, 40 · 39 · … · 1, exact, under the default budget of 64 limbs
    let mut orders = vec![wide(1)?];
    for n in 1..=40 {
        let next = orders[n - 1].checked_mul(&wide(n as i128)?)?;
        orders.push(next);
    }
    let whole = &orders[40];
    let text = whole.to_string();
    println!("40 runners: {text} orders");
    let (limbs, bits) = (whole.limbs(), whole.bits());
    let digits = text.len();
    println!("  {digits} digits in {limbs} limbs of 64 bits, {bits} bits");
    // an i128 holds 127 bits and a sign: the orders of 33 runners fit it, and 34's do not
    let (fit, past) = (orders[33].bits(), orders[34].bits());
    println!("33 runners: {fit} bits; 34 runners: {past} bits");

    // a budget of 2 limbs holds the orders of 34 runners; a 35th is refused, never cut short;
    // the words are the refusal's own and speak of evaluations; the number is the budget
    let narrow = orders[34].with_budget(2)?;
    println!("under 2 limbs: 34 runners, {} limbs", narrow.limbs());
    let more = refusal(narrow.checked_mul(&wide(35)?));
    println!("  a 35th runner: {more}");

    // the orders of 40 over those of 38 are 40 · 39, nothing left over
    let over = whole.div_rem(&orders[38])?;
    let (quotient, remainder) = (over.quotient, over.remainder);
    println!("the orders of 40 over 38's: {quotient}, remainder {remainder}");
    // 40 · 39 · … · 1 has 38 factors of 2, so it shares 2^38 with 2^160
    let half = WideInteger::new(1 << 80, 64)?;
    let twos = half.checked_mul(&half)?;
    let shared = whole.gcd(&twos)?;
    let power = shared.bits() - 1;
    println!("shared with 2^160: {shared}, which is 2^{power}");

    // division is Euclidean, its remainder never negative: 45 minutes before the hour fall in
    // the hour before it, at minute 15
    let early = wide(-45)?.div_rem(&wide(60)?)?;
    let (hour, minute) = (early.quotient, early.remainder);
    println!("-45 minutes by 60: hour {hour}, minute {minute}");
    // the checker multiplies and adds, and divides nothing: 0 · 60 − 45 is −45 as arithmetic,
    // and the checker answers false, its remainder being negative
    let (n, d) = (wide(-45)?, wide(60)?);
    let held = check_division(&n, &d, &Division::new(wide(-1)?, wide(15)?))?;
    let below = check_division(&n, &d, &Division::new(wide(0)?, wide(-45)?))?;
    println!("  checked: hour -1, minute 15 {held}; hour 0, minute -45 {below}");

    // long division by hand in base 16, its digits least significant first: 12389 by 259, one
    // estimate lowered and one taken back, each step counted
    let digits = |list: &[u64]| {
        let each: Vec<String> = list.iter().map(u64::to_string).collect();
        each.join(" ")
    };
    let hand = divide_digits(&[5, 6, 0, 3], &[3, 0, 1], 4)?;
    let (quotient, remainder) = (digits(&hand.quotient), digits(&hand.remainder));
    println!("12389 by 259 in base 16: {quotient}, remainder {remainder}");
    let (corrections, add_backs) = (hand.corrections, hand.add_backs);
    println!("  {corrections} correction, {add_backs} add-back");
    let same = wide(12389)?.div_rem(&wide(259)?)?;
    let (quotient, remainder) = (same.quotient, same.remainder);
    println!("  in limbs of 64 bits: {quotient}, remainder {remainder}");

    // the bytes are a line and the limbs; the budget is not among them, and read takes one
    let data = whole.bytes();
    let read = WideInteger::read(&data, 64)?;
    println!("{} bytes, digest {}", data.len(), &whole.digest()[..16]);
    println!("  read back the same: {}", read == *whole);
    let short = refusal(WideInteger::read(&data, 2));
    println!("  read under 2 limbs: {short}");

    // the floor of the square root, with what is left over: the one root whose square is not
    // above the orders of 40 while the next one's is, by Newton's iteration on whole numbers
    let root = whole.sqrt_rem()?;
    let (s, r) = (&root.root, &root.remainder);
    println!("the root of the orders of 40: {s}, remainder {r}");
    // the checker multiplies once and never divides: one less as the root, with 2s − 1 more
    // left over, sums to the orders again and is refused, more than twice the root being left
    let twice = s.checked_add(s)?;
    let less = s.checked_sub(&wide(1)?)?;
    let more = r.checked_add(&twice)?.checked_sub(&wide(1)?)?;
    let forged = Root::new(less, more);
    let (held, refused) = (check_root(whole, &root)?, check_root(whole, &forged)?);
    println!("  checked: {held}; one less, the rest left over: {refused}");
    let negative = refusal(wide(-1)?.sqrt_rem());
    println!("  the root of -1: {negative}");
    Ok(())
}
