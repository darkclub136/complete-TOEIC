{
  const number = n => n.toLocaleString("en-US");
  // Never "0%" once a word is known, never "100%" before all are
  const percent = p => p && p < 10 ? `${Math.max(.1, Math.floor(p * 10) / 10).toLocaleString("en-US", { minimumFractionDigits: 1 })}%` : `${Math.floor(p)}%`;
  const statHtml = (tone, value, label) => `<div><b class="display ${tone}">${number(value)}</b><span class="tiny">${label}</span></div>`;
  const cardHtml = (href, badge, title) => `<a class="card row" href="#/${href}">${badge}
    <div class="grow"><h2>${title}</h2></div>${icon("right")}</a>`;
  const modeHtml = (name, image, title) => cardHtml(name, `<span class="home-icon ${name}">${icon(image)}</span>`, title);

  pages.home = {
    html() {
      const words = allWords().map(w => w.word), all = words.length;
      const [known, seen, wrong, marked] = [isKnown, w => progress.seen[w], isWrong, isMarked].map(test => words.filter(test).length);
      const { seen: s, learn, wrong: w, marked: m } = progress;
      const started = [s, learn, w, m].some(o => Object.keys(o).length);
      return `<div class="home">
        <header><h1>TOEIC Vocabulary &amp; Grammar</h1><p class="soft">${count(all, "word")} · ${count(data.grammar.topics.length, "grammar topic")}</p></header>
        <section class="card big">
          <div class="home-progress">
            <div class="home-ring">
              <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/>${known ? `<circle cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${known / all * 100} 100"/>` : ""}</svg>
              <div><b class="display">${percent(known / all * 100)}</b><span class="tiny">${number(known)}/${number(all)}</span></div>
            </div>
            <div class="grow">
              <h2>Your progress</h2>
              <p class="soft">${seen ? `${number(seen)} seen, ${number(known)} learned` : "No words learned yet"}</p>
              <a class="btn primary" href="#/learn">${icon("bolt", "solid")}${seen ? "Continue" : "Start learning"}</a>
            </div>
          </div>
          <div class="home-stats">${statHtml("green", known, "Learned")}${statHtml("red", wrong, "Mistakes")}${statHtml("amber", marked, "Saved")}</div>
          ${started ? `<button class="home-reset" data-do="homeReset">${icon("refresh")}Reset progress</button>` : ""}
        </section>
        ${wrong ? cardHtml("study/wrong", `<span class="badge red">${icon("warning")}</span>`, `Review ${count(wrong, "mistake")}`) : ""}
        ${marked ? cardHtml("study/marked", `<span class="badge amber">${icon("mark")}</span>`, `Review ${count(marked, "saved word")}`) : ""}
        <section class="stack">
          ${modeHtml("learn", "learn", "Learn")}
          ${modeHtml("study", "book", "Review")}
          ${modeHtml("grammar", "exam", "Grammar")}
          ${modeHtml("browse", "search", "Search")}
          ${cardHtml("data", `<span class="badge gray">${icon("file")}</span>`, "Data and progress")}
        </section>
      </div>`;
    },
  };

  actions.homeReset = () => {
    if (!confirm("Reset all progress? Learned words, mistakes and saved words will be deleted.")) return;
    saveProgress(p => Object.assign(p, empty(), { list: p.list }));
    draw();
    $("main").focus({ preventScroll: true });
    toast("Progress reset");
  };
}
