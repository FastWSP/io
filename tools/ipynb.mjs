// fastwsp.com: a stored notebook, drawn as a page: its Markdown (headings, paragraphs, lists, tables, a quote,
// **bold**, *italic*, `code`, [links] and $maths$, the maths as MathML), its code, highlighted, and what each cell
// printed when it was stored, as it printed it. Nothing is trusted as HTML. A capability's code in `code` goes to its
// page here; a link the notebook makes into its own repository goes to the file at the tag it was read at.
import { esc, highlight, slug } from "./site.mjs";
import { tex } from "./tex.mjs";

export const anchor = (title) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// local(h): where a link of the notebook's goes in this site (its design, at /lld/), or null for the library at the tag
export function notebook(nb, { repo, codes, mapOf = null, local = () => null }) {
  const at = `${repo}/blob/v${nb.version}/`;
  const href = (h) => local(h) ?? (/^https?:/.test(h) ? h.replace(`${repo}/blob/main/`, at) : at + h);
  const codeLink = (c) => (codes.has(c) ? `<a href="/algorithms/${slug(c)}/"><code>${esc(c)}</code></a>` : `<code>${esc(c)}</code>`);
  // a run of text: `code` and $maths$ held first, so nothing inside them is read as Markdown
  const span = (t) => {
    const held = [];
    const hold = (h) => `\u0000${held.push(h) - 1}\u0000`;
    t = t.replace(/`([^`]+)`/g, (m, c) => hold(codeLink(c))).replace(/\$([^$]+)\$/g, (m, f) => hold(tex(f.trim(), { display: false })));
    return esc(t)
      .replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, (m, a, h) => { const to = href(h.replace(/&amp;/g, "&")); return `<a href="${esc(to)}"${/^https?:/.test(to) ? ' rel="noopener"' : ""}>${a}</a>`; })
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?![*\w])/g, "$1<em>$2</em>")
      .replace(/\u0000(\d+)\u0000/g, (m, k) => held[+k]);
  };
  const flat = (lines) => lines.join(" ").replace(/\s+/g, " ").trim();
  const md = (text, { skipTitle = false } = {}) => {
    const out = [];
    for (const block of text.split(/\n\s*\n/).map((b) => b.replace(/\s+$/, "")).filter((b) => b.trim())) {
      const lines = block.split("\n");
      const h = /^(#{1,6}) (.+)$/.exec(lines[0]);
      if (h && lines.length === 1) {
        if (h[1].length === 1 && skipTitle) continue;
        const level = h[1].length;
        out.push(`<h${level} id="${anchor(h[2])}">${span(h[2])}</h${level}>`);
      } else if (lines.every((l) => /^>/.test(l))) {
        out.push(`<blockquote>${md(lines.map((l) => l.replace(/^> ?/, "")).join("\n"))}</blockquote>`);
      } else if (lines.every((l) => /^\|.*\|$/.test(l)) && /^\|[\s:|-]+\|$/.test(lines[1] || "")) {
        const row = (l) => l.slice(1, -1).split("|").map((c) => c.trim());
        out.push(`<div class="table-wrap"><table class="bands-table nb-table"><thead><tr>${row(lines[0]).map((c) => `<th scope="col">${span(c)}</th>`).join("")}</tr></thead><tbody>${lines.slice(2).map((l) => `<tr>${row(l).map((c) => `<td>${span(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
      } else if (/^- /.test(lines[0]) && lines.every((l) => /^- /.test(l) || /^ {2,}\S/.test(l))) {
        out.push(`<ul>${block.split(/\n(?=- )/).map((item) => `<li>${span(flat(item.replace(/^- /, "").split("\n")))}</li>`).join("")}</ul>`);
      } else out.push(`<p>${span(flat(lines))}</p>`);
    }
    return out.join("\n");
  };
  // what a cell printed, as it printed it; each law's lines kept whole, its codes and its test made links, so the
  // text read is the text stored
  const LAW = /^law (\d+)( +)(\w+)( +)(.+)\n( {4})(.+)\n( {4})held by (.+)$/gm;
  const output = (text) => {
    let html = "", last = 0;
    for (const m of text.matchAll(LAW)) {
      const law = nb.laws[+m[1] - 1];
      html += esc(text.slice(last, m.index));
      const named = m[5] === "the registry" ? esc(m[5]) : m[5].split(" ").map((c) => (codes.has(c) ? `<a href="/algorithms/${slug(c)}/">${esc(c)}</a>` : esc(c))).join(" ");
      html += `<span class="nb-law" id="law-${law.n}">law ${law.n}${m[2]}<b class="nb-${esc(m[3])}">${esc(m[3])}</b>${m[4]}${named}\n${m[6]}<span class="nb-claim">${esc(m[7])}</span>\n${m[8]}<span class="nb-held">held by <a href="${esc(at + law.path)}#L${law.line}" rel="noopener">${esc(law.path)}</a>::${esc(law.test)}</span></span>`;
      last = m.index + m[0].length;
    }
    return html + esc(text.slice(last));
  };
  let n = 0;
  return nb.cells.map((c, i) => {
    if (c.type === "markdown") return `<div class="nb-md">${md(c.source, { skipTitle: i === 0 })}</div>`;
    n += 1;
    // the algorithms the laws this cell holds name, and what they rest on, drawn as a map under it
    const named = [...new Set(nb.laws.filter((l) => new RegExp(`^law ${l.n} `, "m").test(c.output || "")).flatMap((l) => l.codes))];
    const map = mapOf && named.length ? mapOf(named) : "";
    return `<div class="nb-cell" data-cell="${i}"><div class="snip" data-lang="python"><div class="snip-bar"><span>Python</span><span class="nb-in">In [${n}]</span></div><pre><code>${highlight(c.source.replace(/\s+$/, ""), "python")}</code></pre>${c.output ? `<div class="ed-out"><p>Printed when it was stored</p><pre class="nb-out">${output(c.output.replace(/\n$/, ""))}</pre></div>` : ""}</div>${map}</div>`;
  }).join("\n");
}
