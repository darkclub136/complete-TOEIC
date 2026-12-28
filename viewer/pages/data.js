// Files: the data to learn, and progress on its way to another device. Without data this is the only page.
{
const fileHtml = (label, look) => `<label class="btn wide data-file ${look}">${icon("file")}${label}<input type="file" accept=".json,application/json" multiple></label>`;
const errorHtml = `<p id="data-error" role="alert"></p>`;

const firstHtml = () => `<div class="card data-first"><span class="data-logo">${icon("learn")}</span>
  <h1>TOEIC Vocabulary &amp; Grammar</h1>
  ${fileHtml("Choose data file", "primary")}${errorHtml}</div>`;

const pageHtml = () => {
  const words = allWords(), known = words.filter(w => isKnown(w.word)).length;
  return `${headHtml("home", "Data and progress")}<div class="stack">
  <section class="card big data-card"><h2>Data</h2>
    <p class="soft">${count(words.length, "word")} · ${count(data.grammar.topics.length, "grammar topic")}</p>
    ${fileHtml("Load data file", "ghost")}</section>
  <section class="card big data-card"><h2>Progress</h2>
    <p class="soft">${count(known, "word")} learned</p>
    <button class="btn ghost wide" data-do="dataExport">${icon("save")}Export progress</button>
    ${fileHtml("Load progress", "ghost")}</section>${errorHtml}</div>`;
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

// Either kind of file is recognised by what is in it. All files are read before anything changes
const readFiles = async input => {
  let newData, newProgress;
  for (const file of input.files) {
    let d;
    try { d = JSON.parse(await file.text()); } catch {}
    if (!input.isConnected) return; // the user left the page
    if (isData(d)) newData = d;
    else if (d?.progress && typeof d.progress === "object") newProgress = toProgress(d.progress);
    else {
      $("data-error").textContent = `"${file.name}" is not a valid data or progress file.`;
      input.value = ""; // so that the same file can be chosen again
      return;
    }
  }
  if (newProgress) addProgress(newProgress);
  const kept = !newData || save(DATA_KEY, newData);
  if (newData) data = newData;
  navigate();
  $("main").focus({ preventScroll: true });
  toast(!kept ? "The browser blocked saving the data"
    : `Loaded ${[newData && "data", newProgress && "progress"].filter(Boolean).join(" and ")}`);
};
$("main").addEventListener("change", e => { if (e.target.type === "file" && e.target.files.length) readFiles(e.target); });
}
