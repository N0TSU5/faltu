/* Fenced-block components. Each takes the block's raw text and helpers,
   and returns HTML. Behaviour is wired up in Components.mount(). */
(function () {
  const rows = (src) => src.split("\n").map((l) => l.trim()).filter(Boolean);
  const cells = (line) => line.split("|").map((c) => c.trim());

  const C = {};

  /* ```stats   value | label | source */
  C.stats = (src, { inline }) =>
    `<div class="stats">${rows(src).map((l, i) => {
      const [v, label, source] = cells(l);
      const val = v.replace(/(\d+(?:\.\d+)?)/, '<span class="count" data-to="$1">0</span>');
      return `<div class="stat" style="--d:${i * 120}ms">
        <div class="stat-value">${val}</div>
        <div class="stat-label">${inline(label || "")}</div>
        <div class="stat-source">${inline(source || "")}</div></div>`;
    }).join("")}</div>`;

  /* ```quotes  quote | attribution | photo */
  C.quotes = (src, { inline }) =>
    `<div class="quotes">${rows(src).map((l, i) => {
      const [q, who, img] = cells(l);
      return `<figure class="quote" style="--d:${i * 140}ms">
        ${img ? `<img class="avatar" src="${img}" alt="" data-ph="${img}">` : ""}
        <blockquote>${inline(q)}</blockquote>
        <figcaption>${inline(who || "")}</figcaption></figure>`;
    }).join("")}</div>`;

  /* ```chips   one per line */
  C.chips = (src, { inline }) =>
    `<div class="chips">${rows(src).map((l, i) => `<span class="chip" style="--d:${400 + i * 90}ms">${inline(l)}</span>`).join("")}</div>`;

  /* ```pillars  n | title | subtitle | detail | evidence */
  C.pillars = (src, { inline }) =>
    `<div class="pillars">${rows(src).map((l, i) => {
      const [n, title, sub, detail, ev] = cells(l);
      return `<button class="pillar" style="--d:${i * 140}ms" aria-expanded="false">
        <span class="pillar-n">${n}</span>
        <span class="pillar-title">${inline(title)}</span>
        <span class="pillar-sub">${inline(sub)}</span>
        <span class="pillar-detail">${inline(detail || "")}
          ${ev ? `<span class="pillar-ev">📚 ${inline(ev)}</span>` : ""}</span>
        <span class="pillar-more" aria-hidden="true">+</span>
      </button>`;
    }).join("")}</div>`;

  /* ```flow  icon | step | description */
  C.flow = (src, { inline }) =>
    `<ol class="flow">${rows(src).map((l, i) => {
      const [icon, step, desc] = cells(l);
      return `<li class="flow-step" style="--d:${i * 220}ms" tabindex="0">
        <span class="flow-icon">${icon}</span>
        <span class="flow-n">${String(i + 1).padStart(2, "0")}</span>
        <strong>${inline(step)}</strong><span>${inline(desc || "")}</span></li>`;
    }).join("")}</ol>`;

  /* ```cards  icon | title | text */
  C.cards = (src, { inline }) =>
    `<div class="cards">${rows(src).map((l, i) => {
      const [icon, title, text] = cells(l);
      return `<div class="card" style="--d:${i * 120}ms"><span class="card-icon">${icon}</span>
        <strong>${inline(title)}</strong><span>${inline(text || "")}</span></div>`;
    }).join("")}</div>`;

  /* ```practice  ## Outcomes / ## Costs / ## Reliability sections */
  C.practice = (src, { inline }) => {
    const sec = {};
    let cur = null;
    src.split("\n").forEach((l) => {
      const m = l.match(/^##\s+(\w+)/);
      if (m) sec[(cur = m[1].toLowerCase())] = [];
      else if (cur && l.trim()) sec[cur].push(l.trim());
    });
    const note = (arr) => arr.filter((l) => l.startsWith(">")).map((l) => `<p class="practice-note">${inline(l.slice(1).trim())}</p>`).join("");
    const data = (arr) => arr.filter((l) => !l.startsWith(">"));

    // Outcomes
    const wf = data(sec.outcomes || []).map((l) => {
      const [name, before, after, rework, why] = cells(l);
      return { name, before: +before, after: +after, rework: +rework, why };
    });
    const max = Math.max(...wf.map((w) => w.before));
    const outcomes = `
      <div class="po-head">
        <label class="switch"><input type="checkbox" class="rework-toggle"><span></span> Include human rework <small>(the honest number)</small></label>
        <label class="volume">Applications per cycle <input type="range" class="vol" min="2000" max="60000" step="1000" value="20000"> <output class="vol-out">20,000</output></label>
      </div>
      <div class="po-rows" style="--max:${max}">
        ${wf.map((w) => `<div class="po-row" data-before="${w.before}" data-after="${w.after}" data-rework="${w.rework}">
          <div class="po-name">${inline(w.name)}<small>${inline(w.why || "")}</small></div>
          <div class="po-bars">
            <span class="bar bar-before" style="width:${(w.before / max) * 100}%"><i>${w.before} min</i></span>
            <span class="bar bar-after" style="width:${(w.after / max) * 100}%"><i class="after-label">${w.after} min</i></span>
          </div>
          <div class="po-rework">${w.rework}% rework</div>
        </div>`).join("")}
      </div>
      <div class="po-summary">
        <div><span class="po-big po-saving">–</span><small>time saved per application <s class="po-claim"></s></small></div>
        <div><span class="po-big po-hours">–</span><small>staff hours saved per cycle</small></div>
        <p class="po-assume">Assumes reworked cases need full manual processing again. Volumes are illustrative.</p>
      </div>`;

    // Costs
    const comps = data(sec.costs || []).map(cells);
    const costs = `
      <div class="pipeline">${comps.map(([name, model, share, desc], i) => `
        <div class="pipe ${share && share !== "-" && +share >= 50 ? "pipe-hot" : ""}" style="--d:${i * 110}ms">
          <span class="pipe-model">${inline(model)}</span>
          <strong>${inline(name)}</strong>
          <span class="pipe-desc">${inline(desc || "")}</span>
          ${share && share !== "-" ? `<span class="pipe-share">${share}% of token spend</span>` : ""}
        </div>`).join('<span class="pipe-arrow" aria-hidden="true">→</span>')}
      </div>
      ${(() => {
        const hot = comps.find((c) => c[2] && c[2] !== "-" && +c[2] > 0);
        return hot ? `<div class="spend"><span style="width:${hot[2]}%">${inline(hot[0])} · ${hot[2]}%</span><span>Rest of the pipeline · ${100 - hot[2]}%</span></div>` : "";
      })()}
      ${note(sec.costs || [])}`;

    // Reliability
    const list = (key) => {
      const l = data(sec.reliability || []).find((x) => x.toLowerCase().startsWith(key));
      return l ? l.slice(l.indexOf(":") + 1).split("·").map((s) => s.trim()) : [];
    };
    const personas = list("personas"), attacks = list("attacks");
    const reliability = `
      <div class="matrix" style="--cols:${attacks.length}">
        <span class="mx-corner">${personas.length} personas × ${attacks.length} scenarios = <b>${personas.length * attacks.length}</b> starting points</span>
        ${attacks.map((a, j) => `<span class="mx-col" data-c="${j}">${inline(a)}</span>`).join("")}
        ${personas.map((p, i) => `<span class="mx-row" data-r="${i}">${inline(p)}</span>` +
          attacks.map((_, j) => `<span class="mx-cell" data-r="${i}" data-c="${j}" style="--d:${(i + j) * 40}ms"></span>`).join("")).join("")}
      </div>
      ${note(sec.reliability || [])}`;

    return `<div class="practice">
      <div class="tabs" role="tablist">
        <button role="tab" aria-selected="true" data-tab="0">① Outcomes</button>
        <button role="tab" aria-selected="false" data-tab="1">② Costs &amp; tokenomics</button>
        <button role="tab" aria-selected="false" data-tab="2">③ Reliability</button>
      </div>
      <div class="tab-panel" data-panel="0">${outcomes}</div>
      <div class="tab-panel" data-panel="1" hidden>${costs}</div>
      <div class="tab-panel" data-panel="2" hidden>${reliability}</div>
    </div>`;
  };

  /* ```demo  first line: base URL; then  label | path | screenshot */
  C.demo = (src, { esc }) => {
    const [base, ...tabs] = rows(src);
    const t = tabs.map(cells);
    return `<div class="demo" data-base="${esc(base.replace(/\/$/, ""))}">
      <div class="demo-bar">
        <span class="dots"><i></i><i></i><i></i></span>
        <div class="demo-tabs" role="tablist">${t.map(([label, path, shot], i) =>
          `<button role="tab" data-path="${esc(path)}" data-shot="${esc(shot || "")}" aria-selected="${i === 0}">${esc(label)}</button>`).join("")}
        </div>
        <span class="demo-url">${esc(base.replace(/^https?:\/\//, ""))}</span>
        <button class="demo-mode" title="Switch between the live app and screenshots">Live</button>
        <a class="demo-open" href="${esc(base)}" target="_blank" rel="noopener" title="Open in a new tab">↗</a>
      </div>
      <div class="demo-stage">
        <iframe title="Faltu AI live demo" data-src="${esc(base + (t[0] ? t[0][1] : "/"))}" loading="eager"></iframe>
        <div class="demo-shot" hidden><img alt="Demo screenshot" data-ph=""></div>
        <div class="demo-loading">Loading the live app…</div>
      </div>
    </div>`;
  };

  /* ---------- Behaviour ---------- */
  const fmt = (n) => Math.round(n).toLocaleString("en-GB");

  C.mount = function (root) {
    // Pillars: click to expand one at a time
    root.querySelectorAll(".pillars").forEach((group) =>
      group.addEventListener("click", (e) => {
        const p = e.target.closest(".pillar");
        if (!p) return;
        const open = p.getAttribute("aria-expanded") !== "true";
        group.querySelectorAll(".pillar").forEach((x) => x.setAttribute("aria-expanded", "false"));
        p.setAttribute("aria-expanded", String(open));
        group.classList.toggle("has-open", open);
      })
    );

    // Flow: click a step to focus it
    root.querySelectorAll(".flow").forEach((f) =>
      f.addEventListener("click", (e) => {
        const s = e.target.closest(".flow-step");
        if (!s) return;
        const on = !s.classList.contains("on");
        f.querySelectorAll(".flow-step").forEach((x) => x.classList.remove("on"));
        s.classList.toggle("on", on);
        f.classList.toggle("focus", on);
      })
    );

    // Tabs (practice)
    root.querySelectorAll(".practice").forEach((pr) => {
      pr.querySelector(".tabs").addEventListener("click", (e) => {
        const b = e.target.closest("[data-tab]");
        if (!b) return;
        pr.querySelectorAll("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
        pr.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== b.dataset.tab));
      });

      const toggle = pr.querySelector(".rework-toggle"), vol = pr.querySelector(".vol");
      const update = () => {
        const withRework = toggle.checked;
        let before = 0, after = 0, claimed = 0;
        pr.querySelectorAll(".po-row").forEach((r) => {
          const b = +r.dataset.before, a = +r.dataset.after, rw = +r.dataset.rework / 100;
          const eff = withRework ? a + rw * b : a;
          before += b; after += eff; claimed += a;
          const max = +getComputedStyle(r.parentElement).getPropertyValue("--max");
          const bar = r.querySelector(".bar-after");
          bar.style.width = (eff / max) * 100 + "%";
          bar.classList.toggle("with-rework", withRework);
          bar.style.setProperty("--split", (a / eff) * 100 + "%");
          r.querySelector(".after-label").textContent = (Math.round(eff * 10) / 10) + " min";
        });
        const saved = before - after;
        pr.querySelector(".po-saving").textContent = `${Math.round((saved / before) * 100)}%`;
        pr.querySelector(".po-claim").textContent = withRework ? `Vendor claim: ${Math.round(((before - claimed) / before) * 100)}%` : "";
        pr.querySelector(".po-hours").textContent = fmt((saved * +vol.value) / 60);
        pr.querySelector(".vol-out").textContent = fmt(+vol.value);
        pr.classList.toggle("honest", withRework);
      };
      toggle.addEventListener("change", update);
      vol.addEventListener("input", update);
      update();

      // Matrix hover: highlight row and column
      const mx = pr.querySelector(".matrix");
      if (mx) {
        mx.addEventListener("mouseover", (e) => {
          const c = e.target.closest("[data-r],[data-c]");
          mx.querySelectorAll(".hl").forEach((x) => x.classList.remove("hl"));
          if (!c) return;
          const { r, c: col } = c.dataset;
          mx.querySelectorAll(".mx-cell,.mx-row,.mx-col").forEach((x) => {
            if ((r !== undefined && x.dataset.r === r) || (col !== undefined && x.dataset.c === col)) x.classList.add("hl");
          });
        });
        mx.addEventListener("mouseleave", () => mx.querySelectorAll(".hl").forEach((x) => x.classList.remove("hl")));
      }
    });

    // Demo
    root.querySelectorAll(".demo").forEach((d) => {
      const iframe = d.querySelector("iframe"), shot = d.querySelector(".demo-shot"),
        img = shot.querySelector("img"), mode = d.querySelector(".demo-mode"),
        url = d.querySelector(".demo-url"), loading = d.querySelector(".demo-loading"),
        base = d.dataset.base;
      let live = navigator.onLine !== false;
      const current = () => d.querySelector(".demo-tabs [aria-selected=true]");
      const render = () => {
        const tab = current();
        mode.textContent = live ? "● Live" : "▣ Screenshots";
        mode.classList.toggle("off", !live);
        iframe.hidden = !live; shot.hidden = live;
        url.textContent = (base + tab.dataset.path).replace(/^https?:\/\//, "");
        if (live) {
          if (iframe.src) { iframe.src = base + tab.dataset.path; loading.hidden = false; }
          else iframe.dataset.src = base + tab.dataset.path;
        } else {
          loading.hidden = true;
          img.dataset.ph = tab.dataset.shot;
          img.closest(".demo-shot").querySelector(".ph")?.remove();
          img.hidden = false;
          img.src = tab.dataset.shot;
        }
      };
      iframe.addEventListener("load", () => { if (iframe.src) loading.hidden = true; });
      const tabs = [...d.querySelectorAll(".demo-tabs button")];
      const select = (b) => { tabs.forEach((x) => x.setAttribute("aria-selected", String(x === b))); render(); };
      d.querySelector(".demo-tabs").addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (b) select(b);
      });
      // Arrow keys walk the tabs; returns false at either end so the deck changes slide
      d.step = (dir) => {
        const i = tabs.indexOf(current()) + dir;
        if (i < 0 || i >= tabs.length) return false;
        select(tabs[i]);
        return true;
      };
      // Arriving forwards starts on the first tab, backwards on the last
      d.enter = (dir) => { const b = dir < 0 ? tabs[tabs.length - 1] : tabs[0]; if (b !== current()) select(b); };
      // Keep keyboard focus on the deck even if the embedded app grabs it
      iframe.tabIndex = -1;
      iframe.addEventListener("load", () => { if (document.activeElement === iframe) iframe.blur(); window.focus(); });
      mode.addEventListener("click", () => { live = !live; if (live && !iframe.src) iframe.src = iframe.dataset.src; render(); });
      window.addEventListener("offline", () => { live = false; render(); });
      d.loadLive = () => { if (live && !iframe.src) { iframe.src = iframe.dataset.src; } };
      render();
    });
  };

  /* Count-up animation for stats when a slide becomes active */
  C.animate = function (slide) {
    slide.querySelectorAll(".count").forEach((el) => {
      const to = parseFloat(el.dataset.to), dec = (el.dataset.to.split(".")[1] || "").length;
      const t0 = performance.now(), dur = 1100;
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = (to * e).toFixed(dec);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  };

  window.Components = C;
})();
