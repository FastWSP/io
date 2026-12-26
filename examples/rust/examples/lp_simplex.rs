use fastwsp::ground::lp::{maximize, verify, Row, Solution};
use fastwsp::ground::num::{Rational, Scalar};

fn show(v: &[Rational]) -> String {
    let parts: Vec<String> = v.iter().map(|x| x.to_string()).collect();
    format!("[{}]", parts.join(", "))
}

fn main() -> Result<(), fastwsp::Error> {
    let n = Rational::integer;
    let row = |a: &[i128], b: i128| -> Row { (a.iter().map(|&v| n(v)).collect(), n(b)) };
    // a workshop makes chairs x and tables y: 3 and 2 a piece,
    // wood for 4, labour for 6, room for 3 chairs
    let rows = vec![
        row(&[1, 1], 4),
        row(&[1, 3], 6),
        row(&[1, 0], 3),
        row(&[-1, 0], 0),
        row(&[0, -1], 0),
    ];
    let g = vec![n(3), n(2)];

    let answer = maximize(&rows, &g)?;
    if let Solution::Optimal { value, x, u } = &answer {
        println!("optimal: {value} at {}, multipliers {}", show(x), show(u));
        let checks = if verify(&rows, &g, &answer)?.is_empty() {
            "yes"
        } else {
            "no"
        };
        println!("its certificate checks: {checks}");
        // the multipliers price the rows: u · beta is the same maximum,
        // so no point can do better
        let mut priced = n(0);
        for (ui, (_, b)) in u.iter().zip(&rows) {
            priced = priced.add(&ui.mul(b)?)?;
        }
        println!("u . beta = {priced}");
        let claim = Solution::Optimal {
            value: n(12),
            x: x.clone(),
            u: u.clone(),
        };
        println!(
            "a better claim is refused: {}",
            verify(&rows, &g, &claim)?.join("; ")
        );
    }

    // drop the room for chairs and the floors: the profit grows without end,
    // and the ray says which way
    if let Solution::Unbounded { x, ray } = maximize(&[row(&[1, 1], 4)], &[n(1), n(2)])? {
        println!("unbounded: from {} along {}", show(&x), show(&ray));
    }
    // ask for more than 4 and less than 3 at once: the multipliers add the rows to 0 <= -1
    if let Solution::Infeasible { y } = maximize(&[row(&[1], 3), row(&[-1], -4)], &[n(1)])? {
        println!("infeasible: multipliers {}", show(&y));
    }
    Ok(())
}
