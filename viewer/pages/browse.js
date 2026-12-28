{
  const STEP = 30;
  const FILTERS = {
    all: ["All", () => true],
    unknown: ["Not learned", word => !isKnown(word)],
    known: ["Learned", isKnown],
    wrong: ["Mistakes", isWrong],
    marked: ["Saved", isMarked],
  };
  let query, filter, limit;

  // Vietnamese has two spellings of some words: "kỳ" and "kì" (y becomes i), "xóa" and "xoá" (the tone mark goes last)
  const spelling = s => s.toLowerCase().normalize("NFD").replace(/y/g, "i").replace(/([\u0300\u0301\u0303\u0309\u0323])([\p{L}\p{M}]+)/gu, "$2$1");
  const whole = s => ` ${s.replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")} `;
  const search = () => {
    const text = query.trim().toLowerCase().normalize("NFC").replace(/’/g, "'"); // phones type the curly one
    const term = plain(text), exact = spelling(text), bare = plain(exact);
    // 0 is the best match, 5 is none
    const rank = w => {
      const word = term === text ? plain(w.word) : w.word.toLowerCase(); // "cafe" finds "café", "thư" is not "thu(nderstorm)"
      const meaning = spelling(w.meaning_vi), bareMeaning = plain(meaning);
      return word === text ? 0 : word.startsWith(text) ? 1
        : whole(meaning).includes(whole(exact)) ? 2 : whole(bareMeaning).includes(whole(bare)) ? 3
        : plain(w.word).includes(term) || bareMeaning.includes(bare) || plain(w.description_en).includes(term) ? 4 : 5;
    };
    const ranks = [[], [], [], [], [], []];
    for (const w of allWords()) if (FILTERS[filter][1](w.word)) ranks[rank(w)].push(w);
    return ranks.slice(0, 5).flat();
  };
  const wordHtml = w => `<li class="card browse-word">
    <div class="browse-title">
      <div class="grow"><h2 lang="en">${esc(w.word)}</h2>
        <p class="soft"><span class="ipa">${esc(w.ipa)}</span> · ${esc(typeName(w.type))}</p></div>
      ${sayHtml(w.word)}${markHtml(w.word)}
    </div>
    <p class="browse-meaning" lang="vi">${esc(w.meaning_vi)}</p>
    <p class="soft" lang="en">${esc(w.description_en)}</p>
    <div class="browse-chips"><span class="chip gray">List ${esc(w.list)}</span>${isKnown(w.word) ? `<span class="chip green">${icon("check")}Learned</span>` : ""}</div></li>`;
  const resultsHtml = found => found.length
    ? `<ul class="stack">${found.slice(0, limit).map(wordHtml).join("")}</ul>
      ${found.length > limit ? `<button class="btn ghost wide" data-do="browseMore">Show more (${(found.length - limit).toLocaleString("en-US")})</button>` : ""}`
    : `<div class="card empty"><h2>No results</h2></div>`;
  const countText = found => count(found.length, "result");

  // Leaves the search box alone, so that typing (also with a Vietnamese keyboard) is never cut off
  const update = () => {
    const found = search();
    $("browse-count").textContent = countText(found);
    $("browse-results").innerHTML = resultsHtml(found);
    $("browse-clear").hidden = !query;
  };

  pages.browse = {
    open() { query = ""; filter = "all"; limit = STEP; },
    html() {
      const found = search();
      return `<h1>Search</h1>
        <div class="browse-search">${icon("search")}
          <input class="field" id="browse-query" value="${esc(query)}" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false"
            aria-label="Search words" placeholder="English word or meaning...">
          <button id="browse-clear" data-do="browseClear" aria-label="Clear search" ${query ? "" : "hidden"}>${icon("close")}</button>
        </div>
        <div class="browse-filters" role="group" aria-label="Filters">${Object.entries(FILTERS).map(([key, [label]]) =>
          `<button data-do="browseFilter" data-key="${key}" aria-pressed="${key === filter}">${label}</button>`).join("")}</div>
        <p class="soft browse-count" id="browse-count" role="status">${countText(found)}</p>
        <div id="browse-results">${resultsHtml(found)}</div>`;
    },
  };

  actions.browseClear = () => {
    query = $("browse-query").value = "";
    limit = STEP;
    update();
    $("browse-query").focus();
  };
  actions.browseFilter = b => {
    filter = b.dataset.key;
    limit = STEP;
    for (const other of b.parentElement.children) other.setAttribute("aria-pressed", other === b);
    b.scrollIntoView({ block: "nearest", inline: "nearest" });
    update();
  };
  actions.browseMore = () => {
    const shown = limit;
    limit += STEP;
    update();
    $("browse-results").querySelectorAll(".mark")[shown]?.focus({ preventScroll: true }); // the old button is gone
  };

  document.addEventListener("input", e => {
    if (e.target.id !== "browse-query") return;
    query = e.target.value;
    limit = STEP;
    update();
  });
}
