use fastwsp::ground::net::Mode;
use fastwsp::ground::seed::Seed;
use fastwsp::make::data::{from_rule, split, MINIMUM};
use fastwsp::make::fault::{plant, Fault};
use fastwsp::measure::oracle::{Budget, Host, Run};
use fastwsp::search::arm::random_search;

fn main() -> Result<(), fastwsp::Error> {
    let word = |yes: bool| if yes { "yes" } else { "no" };
    let t = from_rule("D5", None)?;
    let hot = plant(&t.reference, Fault::HotUnit { unit: 3 })?;
    let parts = split(&t, Seed(20261204), MINIMUM)?;
    let mut host = Host::new(&t, parts, Budget(25), None, Mode::Exact, None, None)?;
    let run = random_search(&mut host, &hot, 2, Seed(0))?;
    let b = run.bytes();
    let text = String::from_utf8_lossy(&b).to_string();
    let head: Vec<&str> = text.split('\n').take(14).collect();
    println!("{}", head.join("\n"));
    println!("{} bytes, sha256 {}", b.len(), run.digest());
    let back = Run::read(&b)?;
    println!(
        "read back: calls {}, reported {}, the same bytes: {}",
        back.calls,
        back.reported,
        word(back.bytes() == b)
    );

    if let Err(e) = Run::read(
        text.replace("reported 5\n41/65", "reported 6\n82/130")
            .as_bytes(),
    ) {
        println!("82/130 for 41/65: {} {e}", e.name());
    }
    let other = Run::read(
        text.replace("reported 5\n41/65", "reported 5\n41/64")
            .as_bytes(),
    )?;
    println!(
        "41/64 for 41/65 reads, as another run: {}",
        word(other.digest() != run.digest())
    );
    Ok(())
}
