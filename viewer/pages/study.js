// Review: reading through words again, a whole list at a time or everything
{
const SETS = {
  all: ["All words", () => true],
  wrong: ["Mistakes", w => isWrong(w.word)],
  marked: ["Saved words", w => isMarked(w.word)],
};
let title, words; // no title = show the picker

const studyRow = (id, badge, title, sub, n) => `<a class="card row" href="#/study/${esc(id)}">${badge}
  <span class="grow"><strong class="display">${title}</strong>${sub && `<span class="soft cut">${esc(sub)}</span>`}</span><span class="chip gray">${count(n, "word")}</span></a>`;
const pickerHtml = () => {
  const all = allWords(), badges = { all: ["", "book"], wrong: ["red", "warning"], marked: ["amber", "mark"] };
  return headHtml("home", "Review") + `<div class="stack">
    ${Object.entries(SETS).map(([id, [name, test]]) => {
      const n = all.filter(test).length, [tone, image] = badges[id];
      return n ? studyRow(id, `<span class="badge ${tone}">${icon(image)}</span>`, name, "", n) : "";
    }).join("")}
    ${data.vocab.lists.map(({ list, words }) => studyRow(list, `<span class="badge">${esc(list)}</span>`, `List ${esc(list)}`, words.slice(0, 5).map(w => w.word).join(", "), words.length)).join("")}</div>`;
};
const wordsHtml = () => headHtml("study", title, count(words.length, "word")) + (words.length
  ? `<ul class="stack">${words.map(wordHtml).join("")}</ul>`
  : `<div class="card empty"><h2>No words yet</h2></div>`);

pages.study = {
  open(id) {
    const [name, test] = Object.hasOwn(SETS, id ?? "") ? SETS[id] : [`List ${id}`, w => String(w.list) === id];
    words = allWords().filter(test);
    title = words.length || Object.hasOwn(SETS, id ?? "") ? name : "";
  },
  html: () => title ? wordsHtml() : pickerHtml(),
};
}
