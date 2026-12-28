// The data to learn comes from a gist, opened with its id: the access code, which is never part of this page.
// Without data the form for that code is all there is. Progress goes to another device as a file.
{
const CODE_KEY = "toeic-code";
const errorHtml = `<p id="data-error" role="alert"></p>`;
const codeHtml = (label, look) => `<form id="data-form"><input class="field" name="code" aria-label="Access code" placeholder="Access code" value="${esc(load(CODE_KEY) ?? "")}"
  autocomplete="off" autocapitalize="none" spellcheck="false" required><button class="btn wide ${look}">${label}</button></form>`;

const firstHtml = () => `<div class="card data-first"><span class="data-logo">${icon("learn")}</span>
  <h1>TOEIC Vocabulary &amp; Grammar</h1>
  ${codeHtml("Open", "primary")}${errorHtml}</div>`;

const pageHtml = () => {
  const words = allWords(), known = words.filter(w => isKnown(w.word)).length;
  return `${headHtml("home", "Data and progress")}<div class="stack">
  <section class="card big data-card"><h2>Data</h2>
    <p class="soft">${count(words.length, "word")} · ${count(data.grammar.topics.length, "grammar topic")}</p>
    ${codeHtml("Update data", "ghost")}</section>
  <section class="card big data-card"><h2>Progress</h2>
    <p class="soft">${count(known, "word")} learned</p>
    <button class="btn ghost wide" data-do="dataExport">${icon("save")}Export progress</button>
    <label class="btn ghost wide data-file">${icon("file")}Load progress<input type="file" accept=".json,application/json"></label></section>${errorHtml}</div>`;
};

pages.data = { html: () => data ? pageHtml() : firstHtml() };

actions.dataExport = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify({ progress })], { type: "application/json" }));
  link.download = `toeic-progress-${new Date().toLocaleDateString("sv")}.json`; // sv writes 2026-12-28
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
};

// Keeps the better of both, so that loading a file never loses progress
const addProgress = from => saveProgress(p => {
  for (const k of MAPS) for (const word in from[k]) p[k][word] = Math.max(p[k][word] ?? 0, from[k][word]);
  p.list ||= from.list;
});

const done = text => { navigate(); $("main").focus({ preventScroll: true }); toast(text); };
const fail = text => { $("data-error").textContent = text; };

const loadProgress = async input => {
  let d;
  try { d = JSON.parse(await input.files[0].text()); } catch {}
  if (!input.isConnected) return; // the user left the page
  input.value = ""; // so that the same file can be chosen again
  if (!d?.progress || typeof d.progress !== "object") return fail("This is not a progress file.");
  addProgress(toProgress(d.progress));
  done("Progress loaded");
};

const loadData = async form => {
  const button = form.querySelector("button"), code = form.elements.code.value.match(/[0-9a-f]{20,}/i)?.[0]; // the whole link works too
  if (!code) return fail("Wrong code.");
  fail("");
  button.disabled = true;
  let answer, d;
  try {
    answer = await fetch(`https://gist.githubusercontent.com/darkclub136/${code}/raw`, { cache: "no-store" });
    if (answer.ok) d = JSON.parse(await answer.text());
  } catch {}
  if (!form.isConnected) return; // the user left the page
  button.disabled = false;
  if (!answer) return fail("Could not connect.");
  if (!answer.ok) return fail(answer.status === 404 ? "Wrong code." : "The data is not available right now.");
  if (!isData(d)) return fail("There is no valid data behind this code.");
  data = d;
  const kept = save(DATA_KEY, d) && save(CODE_KEY, code);
  done(kept ? "Data loaded" : "The browser blocked saving the data");
};

$("main").addEventListener("change", e => { if (e.target.type === "file" && e.target.files.length) loadProgress(e.target); });
$("main").addEventListener("submit", e => { e.preventDefault(); loadData(e.target); });
}
