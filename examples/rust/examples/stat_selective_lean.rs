use fastwsp::ground::net::Mode;
use fastwsp::ground::num::Rational;
use fastwsp::make::data::{from_rule, Points};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::stat::{
    reply, selective_lean, selective_lean_paired, PairOrder, Reply, SelectiveLeanFold,
};

fn shown(r: &Option<Rational>) -> String {
    r.as_ref().map_or("None".to_string(), |r| r.to_string())
}

fn main() -> Result<(), fastwsp::Error> {
    let d5 = from_rule("D5", None)?;
    let moved = plant(&d5.reference, Fault::OutputBias { row: 0 })?;
    let Points::Classes(points) = &d5.points else {
        unreachable!("D5 has classes")
    };
    let key: Vec<usize> = points.iter().map(|(_, y)| *y).collect();
    let margin = Rational::integer(2);
    let mut replies = points
        .iter()
        .map(|(x, _)| reply(&moved, x, &margin, Mode::Exact))
        .collect::<Result<Vec<_>, _>>()?;
    *replies.last_mut().expect("D5 has points") = Reply::Nothing; // an answer that never came
    let s = selective_lean(&replies, &key)?;
    println!(
        "right {}, wrong {}, asked {}, nothing {}",
        s.right, s.wrong, s.asked, s.nothing
    );
    println!(
        "asks with a lean {}, on a tie {}, the lean right {}",
        s.asked_with_lean, s.asked_on_tie, s.asked_lean_right
    );
    println!(
        "the top class right {} of {}; coverage {}, risk {}",
        s.top_right,
        s.top_of,
        shown(&s.coverage),
        shown(&s.risk)
    );

    let mut halves = [SelectiveLeanFold::new(), SelectiveLeanFold::new()];
    for (i, (r, y)) in replies.iter().zip(&key).enumerate() {
        halves[i % 2].add(*r, *y)?;
    }
    let second = halves[1].clone();
    halves[0].merge(&second)?;
    let merged = halves[0].result()?;
    println!(
        "two halves folded and merged, the same counts: {}",
        merged.asked_lean_right == s.asked_lean_right && merged.right == s.right
    );

    let zero = Rational::integer(0);
    let at_0 = points
        .iter()
        .map(|(x, _)| reply(&moved, x, &zero, Mode::Exact))
        .collect::<Result<Vec<_>, _>>()?;
    for order in [PairOrder::RightAskedWrong, PairOrder::RightOrNot] {
        let p = selective_lean_paired(&replies, &at_0, &key, order)?;
        println!(
            "margin 2 against margin 0, {}: {} won, {} lost of {}",
            order.name(),
            p.wins,
            p.losses,
            p.items
        );
    }
    Ok(())
}
