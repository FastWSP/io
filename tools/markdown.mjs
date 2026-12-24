// fastwsp.com: the Markdown of fastwsp's design (FASTWSP-SPEC-LLD.md), drawn as HTML at build time: headings with the
// anchors GitHub gives them, paragraphs, lists inside lists, tables (a cell may hold a list, as the design writes
// one, <ul><li>…</li></ul>), fenced code, highlighted, $$ display maths $$ and $inline maths$ as MathML, **bold**,
// *italic*, `code` and [links]. Nothing else is trusted as HTML. What a link points at, a "§6.9" points at and a
// capability's code points at is the caller's to say:
//   markdown(text, { ids, was, shift, href, section, code, outside })
//     ids      the anchors of the headings in `text`, in order
//     was      for a heading's anchor, the anchors it had before, each kept at it so a link made earlier still lands
//     shift    how many levels a heading moves up (### drawn as <h2> when 1)
//     href(h)  where a link to h goes: an address, or null to keep its words and drop the link
//     section(n) where "§n" goes, or null to leave it as words; never asked of the notebook's sections (NB §n, and
//              a column headed NB), a paper's (their §5; 1972, §4) or one inside a passage of outside
//     code(c)  where a capability's code goes, or null
//     outside  passages of the text whose § is another work's section, by their own words (tools/lld-outside.mjs)
import { esc, highlight } from "./site.mjs";
import { tex, texTerms } from "./tex.mjs";

const FENCE_LANG = { rust: "rust", rs: "rust", python: "python", py: "python", js: "javascript", javascript: "javascript", text: "text", "": "text" };
const SNIP_NAME = { rust: "Rust", python: "Python", javascript: "JavaScript", text: "text" };
const CODE = /\b[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)+\b/g;

// a table row's cells: split at each | that is neither escaped nor inside `code`
const cellsOf = (line) => {
  const s = line.trim().replace(/^\|/, "").replace(/\|$/, ""), out = [];
  let cur = "", tick = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === "\\" && s[i + 1] === "|") { cur += "|"; i++; continue; }
    if (ch === "`") { let n = 1; while (s[i + n] === "`") n++; tick = tick === n ? 0 : tick || n; cur += "`".repeat(n); i += n - 1; continue; }
    if (ch === "|" && !tick) { out.push(cur.trim()); cur = ""; continue; }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
};

export function markdown(text, { ids = [], was = {}, shift = 0, href = (h) => h, section = () => null, code = () => null, outside = [] } = {}) {
  let id = 0;
  const inline = (t, { sections = true } = {}) => {
    const held = [];
    // a section of another work that the rules below cannot tell by the words just before it, listed by the words
    // around it as the text writes them (tools/lld-outside.mjs): its § is set aside here, and comes back as words
    for (const o of outside) if (t.includes(o)) t = t.split(o).join(o.replace(/§/g, "\u0001"));
    const hold = (h) => `\u0000${held.push(h) - 1}\u0000`;
    // code spans and maths first: nothing inside them is Markdown
    t = t.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (m, ticks, c) => {
      const s = c.replace(/^ (.*) $/, "$1"), to = code(s);
      return hold(to ? `<a href="${esc(to)}"><code>${esc(s)}</code></a>` : `<code>${esc(s)}</code>`);
    });
    // a long one marked, to scroll in its own box on a phone (site.css)
    t = t.replace(/(^|[^\\$])\$([^\s$](?:[^$]*?[^\s$\\])?)\$(?!\$)/g, (m, pre, f) => pre + hold(f.replace(/\\[a-zA-Z]+|[{}\s]/g, "x").length > 44 ? `<span class="lld-wide">${tex(f, { display: false })}</span>` : tex(f, { display: false })));
    t = esc(t);
    // links: their words drawn, and kept as words when the link goes nowhere here; an address may hold a pair of
    // parentheses, as a DOI does
    t = t.replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g, (m, words, h) => {
      const to = href(h.replace(/&amp;/g, "&"));
      return to ? hold(`<a href="${esc(to)}"${/^https?:/.test(to) ? ' rel="noopener"' : ""}>${words}</a>`) : words;
    });
    // a section of another work stays words: the notebook's (NB §11.3 and §8.1, every one listed with it), and a
    // paper's (their §5; Tarjan's, 1972, §4)
    t = t.replace(/(?:\bNB|\bnotebook from|\b[Tt]heir|\b[Hh]is|\b[Hh]er|paper's|\d{4},)\s+§\d+(?:\.\d+)*(?:(?:,\s*|\s+and\s+|\s+or\s+|\s+to\s+|–)§\d+(?:\.\d+)*)*/g, (m) => hold(m));
    // "§6.9": to the section, where it is drawn here
    t = t.replace(/§(\d+(?:\.\d+)*)/g, (m, n) => { const to = sections && section(n); return to ? hold(`<a class="lld-ref" href="${esc(to)}">§${n}</a>`) : m; });
    t = t.replace(CODE, (c) => { const to = code(c); return to ? hold(`<a class="lld-code" href="${esc(to)}">${c}</a>`) : c; });
    t = t.replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?![*\w])/g, "$1<em>$2</em>");
    // the one piece of HTML the design writes: a list inside a table's cell, and a line break
    t = t.replace(/&lt;(\/?)(ul|li)&gt;/g, "<$1$2>").replace(/&lt;br\s*\/?&gt;/g, "<br>");
    while (/\u0000\d+\u0000/.test(t)) t = t.replace(/\u0000(\d+)\u0000/g, (m, k) => held[+k]);
    return t.replace(/\u0001/g, "§");
  };
  const lines = text.split("\n"), out = [];
  const indent = (l) => l.match(/^ */)[0].length;
  const item = /^( *)([-*]|\d+\.) (.*)$/;
  // a list from line i: items at its indent, and lists inside them at a deeper one
  const list = (i) => {
    const base = indent(lines[i]), ordered = /^\s*\d+\./.test(lines[i]), first = ordered ? +/^\s*(\d+)\./.exec(lines[i])[1] : 1, items = [];
    while (i < lines.length) {
      const m = item.exec(lines[i]);
      if (!m || m[1].length !== base || /^\d+\.$/.test(m[2]) !== ordered) break;
      let words = [m[3]], inner = "";
      i++;
      while (i < lines.length && lines[i].trim() && !item.exec(lines[i]) && indent(lines[i]) > base) words.push(lines[i++].trim());
      while (i < lines.length && item.exec(lines[i]) && indent(lines[i]) > base) {
        const [html, next] = list(i);
        inner += html;
        i = next;
        while (i < lines.length && lines[i].trim() && !item.exec(lines[i]) && indent(lines[i]) > base) inner += `<p>${inline(lines[i++].trim())}</p>`;
      }
      items.push(`<li>${inline(words.join(" "))}${inner}</li>`);
    }
    return [ordered ? `<ol${first !== 1 ? ` start="${first}"` : ""}>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`, i];
  };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    let m;
    if ((m = /^```\s*([a-z]*)/.exec(line))) {
      const body = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) body.push(lines[i]);
      i++;
      const l = FENCE_LANG[m[1]] || "text";
      out.push(`<div class="snip" data-lang="${l}"><div class="snip-bar"><span>${SNIP_NAME[l]}</span></div><pre><code>${highlight(body.join("\n").replace(/\s+$/, ""), l)}</code></pre></div>`);
    } else if (/^\s*\$\$/.test(line)) {
      const body = [line.replace(/^\s*\$\$/, "")];
      if (!/\$\$\s*$/.test(body[0])) for (i++; i < lines.length; i++) { body.push(lines[i]); if (/\$\$\s*$/.test(lines[i])) break; }
      i++;
      out.push(`<div class="tex">${texTerms(body.join(" ").replace(/\$\$\s*$/, "").trim())}</div>`);
    } else if ((m = /^(#{1,6}) (.+)$/.exec(line))) {
      const level = Math.max(1, Math.min(6, m[1].length - shift));
      const at = ids[id++] ?? "";
      out.push(`<h${level} id="${esc(at)}">${(was[at] || []).map((a) => `<span class="was" id="${esc(a)}"></span>`).join("")}${inline(m[2])}</h${level}>`);
      i++;
    } else if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      out.push("<hr>");
      i++;
    } else if (/^\|/.test(line) && /^\|[\s:|-]+\|\s*$/.test(lines[i + 1] || "")) {
      const head = cellsOf(line), rows = [];
      for (i += 2; i < lines.length && /^\|/.test(lines[i]); i++) rows.push(cellsOf(lines[i]));
      // a column headed NB cites the notebook's sections, never this document's
      const nb = head.map((c) => c.trim() === "NB");
      out.push(`<div class="table-wrap"><table class="lld-table"><thead><tr>${head.map((c) => `<th scope="col">${inline(c)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, k) => `<td>${inline(c, { sections: !nb[k] })}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    } else if (item.test(line)) {
      const [html, next] = list(i);
      out.push(html);
      i = next;
    } else if (/^>/.test(line)) {
      const body = [];
      for (; i < lines.length && /^>/.test(lines[i]); i++) body.push(lines[i].replace(/^> ?/, ""));
      out.push(`<blockquote>${markdown(body.join("\n"), { href, section, code, outside })}</blockquote>`);
    } else {
      const para = [];
      for (; i < lines.length && lines[i].trim() && !/^(```|#{1,6} |\|)/.test(lines[i]) && !item.test(lines[i]) && !/^\s*\$\$/.test(lines[i]); i++) para.push(lines[i].trim());
      out.push(`<p>${inline(para.join(" "))}</p>`);
    }
  }
  return out.join("\n");
}
