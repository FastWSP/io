use fastwsp::ground::num::Rational;
use fastwsp::ground::pick::{apportion, verify_shares, Method, Shares};

// what the checker says of shares: that they hold, or each reason they fail, a line each
fn verdict(reasons: &[String]) -> String {
    if reasons.is_empty() {
        "holds".to_string()
    } else {
        format!("fails\n  {}", reasons.join("\n  "))
    }
}

fn main() -> Result<(), fastwsp::Error> {
    // four villages share the 11 seats of a festival committee by how many live in each
    let villages = ["Ashby", "Brook", "Coldwell", "Dunmore"];
    let people = [2900, 1900, 800, 600].map(Rational::integer);
    let lived: Vec<String> = villages
        .iter()
        .zip(&people)
        .map(|(village, n)| format!("{village} {n}"))
        .collect();
    println!("11 seats among {}", lived.join(", "));
    // each method's one fair answer: by largest remainders, by rounding down, at one half
    let seated = |seats: &[u64]| {
        let each: Vec<String> = villages
            .iter()
            .zip(seats)
            .map(|(village, n)| format!("{village} {n}"))
            .collect();
        each.join(", ")
    };
    for method in Method::ALL {
        let shares = apportion(&people, 11, method)?;
        let only = shares.only().unwrap_or_default();
        println!("  {}: {}", method.as_str(), seated(only));
    }
    // a twelfth seat by largest remainders takes one of Coldwell's
    let twelve = apportion(&people, 12, Method::Hamilton)?;
    let only = twelve.only().unwrap_or_default();
    println!("12 seats, hamilton: {}", seated(only));

    // Dunmore grows to 800, as many as Coldwell: by largest remainders the last seat is as
    // fairly one's as the other's, and the value holds both answers, picking neither
    let grown = [2900, 1900, 800, 800].map(Rational::integer);
    let tie = apportion(&grown, 11, Method::Hamilton)?;
    let tied: Vec<&str> = tie.tied().iter().map(|&i| villages[i]).collect();
    let between = format!("{} open between {}", tie.open(), tied.join(" and "));
    println!("Dunmore at 800: {} sure, {between}", seated(tie.sure()));
    // the committee settles a tie by its own rule: the value gives each choice's answer
    for &chosen in tie.tied() {
        let answer = tie.answer(&[chosen])?;
        println!("  to {}: {}", villages[chosen], seated(&answer));
    }
    // two answers asked whether they are fair: the second gives the open seat to Brook
    let asked = [[5, 3, 2, 1], [5, 4, 1, 1]];
    let fair: Vec<String> = asked
        .iter()
        .map(|seats| {
            let each: Vec<String> = seats.iter().map(u64::to_string).collect();
            format!("{} {}", each.join(" "), tie.contains(seats))
        })
        .collect();
    println!("fair by largest remainders: {}", fair.join("; "));
    // its text is its bytes, and the SHA-256 names it
    let text = tie.text();
    let parts: Vec<&str> = text.lines().collect();
    let digest = tie.digest();
    println!("its text: {}, digest {}", parts.join("; "), &digest[..16]);

    // the checker scales the claims again and calls nothing of apportion
    let made = verify_shares(&grown, &tie)?;
    println!("the shares made: {}", verdict(&made));
    // the seat given to Coldwell outright, as if nothing tied
    let outright = Shares::new(Method::Hamilton, 11, vec![5, 3, 2, 1], vec![], 0)?;
    let reasons = verify_shares(&grown, &outright)?;
    println!("Coldwell outright: {}", verdict(&reasons));
    Ok(())
}
