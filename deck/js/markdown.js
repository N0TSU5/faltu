/* Minimal, dependency-free Markdown → HTML for the deck.
   Supports: # headings, paragraphs, - / 1. lists, > quotes, **bold**, *italic*,
   `code`, [links](url), ![images](src), ::: name … ::: blocks,
   ```component fenced blocks (handed to Components), and [[PLACEHOLDER]] tokens. */
(function () {
  const esc = (s) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  function placeholder(text, block) {
    const [label, ...rest] = text.split(":");
    const body = rest.length ? rest.join(":").trim() : "";
    const tag = block ? "div" : "span";
    return `<${tag} class="ph${block ? " ph-block" : ""}" title="Placeholder: edit slides.md">` +
      (body ? `<b>${esc(label.trim())}</b> ${esc(body)}` : esc(label.trim())) + `</${tag}>`;
  }

  function inline(src) {
    // Protect placeholders and code spans before escaping.
    const stash = [];
    const keep = (html) => `\u0000${stash.push(html) - 1}\u0000`;
    let s = src
      .replace(/\[\[([^\]]+)\]\]/g, (_, t) => keep(placeholder(t, false)))
      .replace(/`([^`]+)`/g, (_, c) => keep(`<code>${esc(c)}</code>`));
    s = esc(s)
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) =>
        `<img src="${src}" alt="${alt}" data-ph="${src}" loading="eager">`)
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
    return s.replace(/\u0000(\d+)\u0000/g, (_, i) => stash[+i]);
  }

  function block(md) {
    const lines = md.replace(/\r/g, "").split("\n");
    let out = "", i = 0;
    const para = [];
    const flush = () => {
      if (para.length) out += `<p>${inline(para.join(" "))}</p>`;
      para.length = 0;
    };

    while (i < lines.length) {
      const line = lines[i];
      const t = line.trim();

      if (!t) { flush(); i++; continue; }

      // Fenced component block
      let m = t.match(/^(?:```|~~~)(\w+)?/);
      if (m) {
        flush();
        const name = m[1] || "code";
        const body = [];
        i++;
        while (i < lines.length && !/^(```|~~~)/.test(lines[i].trim())) body.push(lines[i++]);
        i++;
        out += window.Components && Components[name]
          ? Components[name](body.join("\n"), { inline, block, esc })
          : `<pre><code>${esc(body.join("\n"))}</code></pre>`;
        continue;
      }

      // ::: container blocks
      m = t.match(/^:::\s*(\w[\w-]*)/);
      if (m) {
        flush();
        const body = [];
        i++;
        let depth = 1;
        while (i < lines.length) {
          const tt = lines[i].trim();
          if (/^:::\s*\w/.test(tt)) depth++;
          else if (tt === ":::" && --depth === 0) break;
          body.push(lines[i++]);
        }
        i++;
        out += `<div class="box box-${m[1]}">${block(body.join("\n"))}</div>`;
        continue;
      }

      m = t.match(/^(#{1,4})\s+(.*)/);
      if (m) { flush(); out += `<h${m[1].length}>${inline(m[2])}</h${m[1].length}>`; i++; continue; }

      if (/^\[\[[^\]]+\]\]$/.test(t)) { flush(); out += placeholder(t.slice(2, -2), true); i++; continue; }

      if (/^>/.test(t)) {
        flush();
        const q = [];
        while (i < lines.length && /^>/.test(lines[i].trim())) q.push(lines[i++].trim().replace(/^>\s?/, ""));
        out += `<blockquote>${block(q.join("\n"))}</blockquote>`;
        continue;
      }

      if (/^([-*]|\d+\.)\s+/.test(t)) {
        flush();
        const ordered = /^\d+\./.test(t);
        const items = [];
        while (i < lines.length && /^([-*]|\d+\.)\s+/.test(lines[i].trim()))
          items.push(`<li>${inline(lines[i++].trim().replace(/^([-*]|\d+\.)\s+/, ""))}</li>`);
        out += ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`;
        continue;
      }

      para.push(t);
      i++;
    }
    flush();
    return out;
  }

  /* Split a deck file into slides: options comment, body and speaker notes. */
  function parseDeck(src) {
    src = src.replace(/^\s*<!--[\s\S]*?-->\s*/, ""); // drop the file header comment
    return src.split(/\n---\s*\n/).map((raw) => {
      const opts = {};
      raw = raw.replace(/^\s*<!--([\s\S]*?)-->/, (_, o) => {
        o.split("|").forEach((kv) => {
          const [k, ...v] = kv.split(":");
          if (k.trim()) opts[k.trim()] = v.join(":").trim();
        });
        return "";
      });
      const [body, notes = ""] = raw.split(/\n\s*Note:\s*\n/);
      return { opts, html: block(body), notes: block(notes) };
    });
  }

  window.Markdown = { inline, block, parseDeck };
})();
