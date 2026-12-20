use fastwsp::ground::text::{render, Digits, Layout};
use fastwsp::know::shrink::drop_unheard_input;
use fastwsp::make::data::from_rule;
use fastwsp::make::grow::add_silent_input;

fn main() -> Result<(), fastwsp::Error> {
    let d5 = from_rule("D5", None)?;
    let grown = add_silent_input(&d5.reference)?;
    let back = drop_unheard_input(&grown, 3)?;
    let widths: Vec<String> = [&d5.reference, &grown, &back]
        .iter()
        .map(|n| {
            n.widths()
                .iter()
                .map(|w| w.to_string())
                .collect::<Vec<_>>()
                .join("-")
        })
        .collect();
    println!("widths {}", widths.join(" "));
    let text = |n| render(n, Layout::Dense, Digits::Exact);
    println!(
        "the network it grew from, weight for weight: {}",
        text(&back) == text(&d5.reference)
    );

    if let Err(e) = drop_unheard_input(&d5.reference, 0) {
        println!("{} {e}", e.name());
    }
    Ok(())
}
