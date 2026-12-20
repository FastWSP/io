use fastwsp::make::data::check_every_draw;

fn main() -> Result<(), fastwsp::Error> {
    for name in ["D1", "D2", "D6"] {
        let d = check_every_draw(name)?;
        println!(
            "{name}: {} tables, smallest class share {}",
            d.count, d.smallest_share
        );
        println!("  compiled list right on every point: {}", d.compiler_exact);
    }

    if let Err(e) = check_every_draw("D5") {
        println!("{} {e}", e.name());
    }
    Ok(())
}
