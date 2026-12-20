//! Prints the fastwsp crate's capability index as JSON: its version, the seven strata, the five bands, the
//! capabilities with each part of their Core Determinism Score and the published method each computes and how,
//! and the notebook's check groups. Nothing here is computed: every value is the crate's own (fastwsp::registry).
use fastwsp::registry::{Band, Stratum, CAPABILITIES, CONFORMANCE, NOTEBOOK_CHECKS};

fn s(v: &str) -> String {
    let mut o = String::from("\"");
    for ch in v.chars() {
        match ch {
            '"' => o.push_str("\\\""),
            '\\' => o.push_str("\\\\"),
            '\n' => o.push_str("\\n"),
            c if (c as u32) < 0x20 => o.push_str(&format!("\\u{:04x}", c as u32)),
            c => o.push(c),
        }
    }
    o.push('"');
    o
}

fn lower(d: impl std::fmt::Debug) -> String {
    format!("{d:?}").to_lowercase()
}

// a list of capability codes, as JSON (since 0.8.2: what a capability rests on, carries and is checked by)
fn codes(list: &[&str]) -> String {
    format!("[{}]", list.iter().map(|c| s(c)).collect::<Vec<_>>().join(","))
}

fn main() {
    let strata: Vec<String> = Stratum::ALL
        .iter()
        .map(|t| {
            let modules: Vec<String> = t.modules().iter().map(|m| s(m)).collect();
            format!(
                "{{\"rank\":{},\"name\":{},\"question\":{},\"modules\":[{}]}}",
                t.rank(),
                s(t.name()),
                s(t.question()),
                modules.join(",")
            )
        })
        .collect();
    let bands: Vec<String> = Band::ALL
        .iter()
        .map(|b| format!("{{\"name\":{},\"low\":{}}}", s(b.name()), b.low()))
        .collect();
    let caps: Vec<String> = CAPABILITIES
        .iter()
        .map(|c| {
            format!(
                "{{\"code\":{},\"name\":{},\"stratum\":{},\"module\":{},\"entry\":{},\"anchor\":{},\"credit\":{},\"method\":{},\"relation\":{},\"departure\":{},\"status\":{},\"extension\":{},\"cds\":{},\"band\":{},\"g\":{{\"points\":{},\"word\":{},\"letter\":{}}},\"k\":{{\"points\":{},\"word\":{}}},\"c\":{{\"points\":{},\"word\":{}}},\"s\":{{\"points\":{},\"word\":{}}},\"rests_on\":{},\"carries\":{},\"checked_by\":{}}}",
                s(c.code),
                s(c.name),
                s(c.stratum.name()),
                s(c.module()),
                format!("[{}]", c.entry.iter().map(|e| s(e)).collect::<Vec<_>>().join(",")),
                s(c.anchor),
                s(c.credit),
                s(c.method),
                s(c.relation.word()),
                s(c.relation.departure()),
                s(c.status.word()),
                c.is_extension(),
                c.cds(),
                s(c.band().name()),
                c.guarantee.points(),
                s(c.guarantee.word()),
                s(c.guarantee.letter()),
                c.check.points(),
                s(&lower(c.check)),
                c.cost.points(),
                s(&lower(c.cost)),
                c.scope.points(),
                s(&lower(c.scope)),
                codes(c.rests_on),
                codes(c.carries),
                codes(c.checked_by),
            )
        })
        .collect();
    let groups: Vec<String> = CONFORMANCE
        .iter()
        .map(|g| {
            format!(
                "{{\"chapter\":{},\"name\":{},\"checks\":{}}}",
                g.chapter,
                s(g.name),
                g.total()
            )
        })
        .collect();
    println!(
        "{{\"version\":{},\"strata\":[{}],\"bands\":[{}],\"capabilities\":[{}],\"notebook\":{{\"checks\":{},\"groups\":[{}]}}}}",
        s(fastwsp::VERSION),
        strata.join(","),
        bands.join(","),
        caps.join(","),
        NOTEBOOK_CHECKS,
        groups.join(",")
    );
}
