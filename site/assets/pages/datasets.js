// #datasets[/field[/name]]
import { view, esc, replaceHash } from "../core/dom.js";
import { S, needTables } from "../core/store.js";
import { fieldOf } from "../core/catalog.js";
import { toPath } from "../domain/paths.js";
import { armArt } from "../ui/art.js";
import { gel } from "../ui/gel.js";
import { datasetRow, resultDirectory } from "../ui/cards.js";
import { notFound } from "./not-found.js";

export function pageDataset(name) {
  const matches = S.datasets.filter((d) => d.name === name);
  if (!matches.length) return notFound("That dataset does not exist.");
  view.innerHTML = `<div class="page"><section class="section">
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/datasets/">Datasets</a></nav>
    <h1>${esc(name)}</h1>
    <div class="rows">${matches.map((d) => `<section>
      ${matches.length > 1 ? `<h2>${esc(fieldOf(d.field).label + (d.category ? `, ${d.category}` : ""))}</h2>` : ""}
      ${datasetRow(d, "")}
    </section>`).join("")}</div>
    <div id="dataset-benchmarks"></div>
  </section></div>`;
  const benchmarks = document.getElementById("dataset-benchmarks");
  const ids = new Set(matches.map((d) => d.id));
  needTables().then((tables) => {
    const related = tables.filter((t) => ids.has(t.dataset_id));
    if (!related.length) return;
    benchmarks.innerHTML = `<h2>Benchmarks on ${esc(name)}</h2>
      <ul class="static-links">${related.map((t) => `<li><a href="${esc(toPath(["benchmarks", t.id]))}">${esc(t.task)} on ${esc(t.dataset)}</a></li>`).join("")}</ul>`;
  });
}

export function pageDatasets(field, preset) {
  const counts = {};
  S.datasets.forEach((d) => (counts[d.field] = (counts[d.field] || 0) + 1));
  view.innerHTML = `<div class="page"><section class="section">
    <h1>Datasets and benchmarks</h1>
    <p class="lede">Press “code” next to a link to get a download snippet for your language.</p>
    ${gel({ id: "chips", active: field, counts, unit: "datasets", search: { id: "filter", placeholder: "Filter by name or description", value: preset } })}
    <p class="count" id="count"></p>
    <div class="rows" id="rows"></div>
    <div class="more-row"><button class="btn" type="button" id="dsmore" hidden>Show more datasets</button></div>
    <div id="dsdirectory"></div>
  </section></div>`;
  let active = field || "";
  let shown = 30;
  const rows = document.getElementById("rows");
  const filter = document.getElementById("filter");
  const directory = document.getElementById("dsdirectory");
  const draw = () => {
    const term = filter.value.trim().toLowerCase();
    const list = S.datasets
      .filter((d) => (!active || d.field === active) && (!term || d.name.toLowerCase().includes(term) || d.description.toLowerCase().includes(term)))
      .sort((a, b) => (b.stars ?? -1) - (a.stars ?? -1) || (b.paper_count ?? 0) - (a.paper_count ?? 0));
    document.getElementById("count").textContent = `${list.length} of ${S.datasets.length} datasets`;
    rows.innerHTML = list.length ? list.slice(0, shown).map((d) => datasetRow(d)).join("") : `<p class="note">No dataset matches this filter.</p>`;
    const remaining = new Map(list.slice(shown).map((d) => [d.name, toPath(["datasets", d.field, d.name])]));
    for (const d of list.slice(0, shown)) remaining.delete(d.name);
    directory.innerHTML = resultDirectory([...remaining].sort(([a], [b]) => a.localeCompare(b)), "datasets");
    document.getElementById("dsmore").hidden = list.length <= shown;
    armArt();
  };
  document.getElementById("dsmore").addEventListener("click", () => { shown += 30; draw(); });
  filter.addEventListener("input", () => { shown = 30; });
  document.getElementById("chips").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-field]");
    if (!b) return;
    active = b.dataset.field;
    replaceHash(active ? `#datasets/${active}` : "#datasets");
    document.querySelectorAll("#chips button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    draw();
  });
  filter.addEventListener("input", draw);
  draw();
}
