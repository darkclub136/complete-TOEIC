{
let topic; // the open topic; none = the picker

// "Nouns (Danh từ)" -> ["Nouns", "Danh từ"]
const splitTitle = title => title.match(/^(.+?) \((.+)\)$/)?.slice(1) ?? [title, ""];
const titleHtml = title => {
  const [en, vi] = splitTitle(title);
  return vi ? `<b class="display" lang="en">${esc(en)}</b><p class="soft" lang="vi">${esc(vi)}</p>` : `<b class="display">${esc(en)}</b>`;
};

// A saved list that no longer exists counts as 0 = all lists
const chosenList = () => data.vocab.lists.some(l => l.list === progress.list) ? progress.list : 0;

// 15 random words from the chosen list (0 = all lists), so each copy gives a different test
const pickWords = () => {
  const pool = data.vocab.lists.filter(l => !chosenList() || l.list === chosenList()).flatMap(l => l.words.map(w => w.word));
  return Array.from({ length: Math.min(15, pool.length) }, () => pool.splice(Math.random() * pool.length | 0, 1)[0]);
};

// The prompts are part of the data file: an exercise uses the one under its own title, else "default"
const promptFor = (topic, { title, focus, traps }) => {
  const values = { topic: topic.title, exercise: title, focus, traps, words: pickWords().join(", ") };
  return (data.prompts[title] ?? data.prompts.default).join("\n").replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
};

const chipHtml = (n, name, image) => `<span class="chip ${n ? "" : "gray"}">${icon(image)}${n ? count(n, name) : `No ${name}s`}</span>`;
const pickerHtml = () => {
  const { topics } = data.grammar;
  return `${headHtml("home", "Grammar", `${count(topics.length, "topic")} · ${count(topics.flatMap(t => t.exercises).length, "exercise")}`)}
  <ul class="stack">${topics.map(t => `<li><a class="card row" href="#/grammar/${esc(t.topic)}"><span class="badge">${esc(t.topic)}</span>
    <div class="grow grammar-topic"><div>${titleHtml(t.title)}</div>
    <div class="grammar-chips">${chipHtml(t.exercises.length, "exercise", "exam")}${chipHtml(t.videos.length, "video", "play")}</div></div></a></li>`).join("")}</ul>`;
};

const videoHtml = v => {
  const link = (url, name, look, image) => `<a class="btn ${look}" href="${esc(url)}" target="_blank" rel="noopener" aria-label="${name}: ${esc(v.title)} (opens a new tab)">${icon(image)}${name}</a>`;
  return `<li class="card grammar-video"><div>${titleHtml(v.title)}</div>
    <div class="grammar-links">${link(v.youtube_url, "YouTube", "primary", "play")}${link(v.lesson_url, "STUDY4", "ghost", "learn")}</div></li>`;
};

const practiceHtml = () => `<div class="card"><label for="grammar-list">Vocabulary used in the exercises</label>
  <select class="field" id="grammar-list"><option value="0">Random from all ${data.vocab.lists.length} lists</option>
  ${data.vocab.lists.map(l => `<option value="${esc(l.list)}" ${l.list === chosenList() ? "selected" : ""}>List ${esc(l.list)}</option>`).join("")}</select></div>
  <ol class="grammar-list">${topic.exercises.map((e, i) => `<li><button class="card row grammar-exercise" data-do="grammarCopy" data-n="${i}">
    <span class="badge">${i + 1}</span><div class="grow">${titleHtml(e.title)}</div>${icon("copy")}</button></li>`).join("")}</ol>`;

const topicHtml = () => {
  const { topics } = data.grammar, at = topics.indexOf(topic), before = topics[at - 1], after = topics[at + 1];
  const name = t => `<span lang="en">${esc(splitTitle(t.title)[0])}</span>`;
  return `${headHtml("grammar", ...splitTitle(topic.title), "vi")}<div class="grammar">
  <h2>Video lessons</h2>
  ${topic.videos.length ? `<ul class="stack">${topic.videos.map(videoHtml).join("")}</ul>` : `<p class="card soft">No videos</p>`}
  <h2>Practice</h2>
  ${topic.exercises.length ? practiceHtml() : `<p class="card soft">No exercises</p>`}
  <nav class="grammar-more" aria-label="Other topics">
    ${before ? `<a class="btn ghost" href="#/grammar/${esc(before.topic)}">${icon("left")}<span class="grow"><small>Previous topic</small>${name(before)}</span></a>` : ""}
    ${after ? `<a class="btn ghost next" href="#/grammar/${esc(after.topic)}"><span class="grow"><small>Next topic</small>${name(after)}</span>${icon("right")}</a>` : ""}
  </nav></div>`;
};

pages.grammar = {
  open(id) { topic = data.grammar.topics.find(t => t.topic === +id); },
  html: () => topic ? topicHtml() : pickerHtml(),
};

$("main").addEventListener("change", e => { if (e.target.id === "grammar-list") saveProgress(p => p.list = +e.target.value); });

actions.grammarCopy = async b => {
  const text = promptFor(topic, topic.exercises[b.dataset.n]);
  let copied = false;
  try { await navigator.clipboard.writeText(text); copied = true; } catch {}
  document.querySelector(".grammar-manual")?.remove();
  const last = document.querySelector(".copied");
  if (last) { last.classList.remove("copied"); last.lastElementChild.outerHTML = icon("copy"); }
  if (copied) {
    b.classList.add("copied");
    b.lastElementChild.outerHTML = icon("check");
    toast("Exercise copied");
  } else { // clipboard blocked: show the prompt, already selected
    toast(""); // an older "copied" message would now be wrong
    b.insertAdjacentHTML("afterend", `<div class="grammar-manual"><p class="note" role="alert">The browser blocked copying. Copy the text below yourself.</p><pre class="card" lang="vi">${esc(text)}</pre></div>`);
    const manual = b.nextElementSibling;
    getSelection().selectAllChildren(manual.lastChild);
    manual.scrollIntoView();
  }
};
}
