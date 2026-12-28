// Learn and Review (study): multiple-choice questions built from the vocabulary.
{
// ---- How words are asked: change this part to change the way of studying. It draws nothing.
const POOL = 30;              // words going round at one time in Learn
const COMES_BACK = [2, 4, 7]; // questions until a word returns, by right answers in a row

const inList = id => allWords().filter(w => String(w.list) === id);
const setOf = id => id === "wrong" ? allWords().filter(w => isWrong(w.word)) : id === "marked" ? allWords().filter(w => isMarked(w.word)) : inList(id);

const text = w => plain(w.meaning_vi).replace(/y/g, "i"); // "lý do" is also written "lí do"
const meanings = w => text(w).replace(/\(.*?\)/g, " ").split(/[,;/]/).map(m => ` ${m.replace(/[^\p{L}\d]+/gu, " ").trim()} `).filter(m => m.trim());
// Words that could answer for each other although their meanings are written differently never share a question
const areSynonyms = (a, b) => data.synonyms.some(group => { const words = group.split(", "); return words.includes(a.word) && words.includes(b.word); });
const sameMeaning = (a, b) => a.word === b.word || areSynonyms(a, b) || meanings(a).some(x => meanings(b).some(y => x.includes(y) || y.includes(x)));
const sameType = (a, b) => a.type.split("/").some(t => b.type.split("/").includes(t));
// Two words with a clue in common (a rarer syllable, or the start of an English word) are often close in meaning
const COMMON = new Set("su nguoi mot cach thuoc khong someth someon person people place which".split(" "));
const clues = w => [...text(w).match(/[\p{L}\d]+/gu) ?? [], ...`${w.word} ${w.description_en}`.toLowerCase().match(/\b[a-z]{5,6}/g) ?? []].filter(c => !COMMON.has(c));

// Next to "người đăng kí", "quả cà chua" is ruled out at a glance: people are asked among people
const isPerson = w => /^(một |những )?(người|nhân viên|thợ|bác sĩ|khách hàng|ứng viên|đồng nghiệp)/i.test(w.meaning_vi);

// Answers are words: the asked one and 3 others (fewer in a tiny file), picked at random from the dozen that fit best:
// the same type, both people or neither, no clue in common, about as long. picked is the index of the chosen answer, -1 for "Don't know"
const makeQuestion = word => {
  const asked = new Set(clues(word));
  const misfit = w => (sameType(w, word) ? 0 : 1000) + (isPerson(w) === isPerson(word) ? 0 : 50) + (clues(w).some(c => asked.has(c)) ? 500 : 0) + Math.round(Math.abs(w.meaning_vi.length - word.meaning_vi.length) / 6);
  const ranked = shuffle(allWords()).map(w => [w, misfit(w)]).sort((a, b) => a[1] - b[1]).map(([w]) => w);
  const answers = [word];
  for (const w of [...shuffle(ranked.slice(0, 12)), ...ranked.slice(12)]) {
    if (answers.length === 4) break;
    if (!answers.some(a => sameMeaning(a, w))) answers.push(w);
  }
  return { word, answers: shuffle(answers), picked: undefined };
};
const isRight = q => q.answers[q.picked] === q.word;

const firstQueue = words => shuffle(words.filter(w => !isKnown(w.word))).slice(0, POOL);
// After an answer: a known word leaves and a new one joins, any other word comes back later
const nextQueue = ([word, ...rest], words) => {
  if (isKnown(word.word)) return [...rest, ...shuffle(words.filter(w => !isKnown(w.word) && !rest.includes(w))).slice(0, 1)];
  rest.splice(COMES_BACK[progress.learn[word.word] ?? 0], 0, word);
  return rest;
};

// Review leaves the streak alone, as gplx does: only Learn decides what is known
const recordStudy = (word, right) => saveProgress(p => { if (right) delete p.wrong[word]; else p.wrong[word] = 1; });

// ---- The open session, null = show the picker. q is the question on screen.
let session;
const ask = () => { session.q = session.queue.length ? makeQuestion(session.queue[0]) : null; };
const startLearn = words => { session = { words, queue: firstQueue(words), record: recordAnswer }; ask(); };
const show = at => {
  session.at = at;
  if (!session.words.length) return;
  session.q = session.questions[at] ??= makeQuestion(session.words[at]);
  saveProgress(p => { p.seen[session.q.word.word] = 1; });
};
const answer = i => {
  const { q } = session;
  if (q.picked !== undefined || i >= q.answers.length) return;
  q.picked = i;
  session.record(q.word.word, isRight(q));
  draw();
  $("quiz-note").scrollIntoView({ block: "nearest" });
};
const turn = () => { draw(); scrollTo({ top: 0 }); };

actions.quizPick = b => answer(+b.dataset.i);
actions.quizNext = () => { session.queue = nextQueue(session.queue, session.words); ask(); turn(); };
actions.quizGo = b => { show(session.at + +b.dataset.step); turn(); };
actions.quizAgain = () => {
  if (!confirm("Start this list again? Its learned words will be reset.")) return;
  saveProgress(p => { for (const w of session.words) delete p.learn[w.word]; });
  startLearn(session.words);
  turn();
};
const key = e => {
  if (e.key === "Enter" && !e.target.closest("a, button")) {
    e.preventDefault(); // or this same Enter also presses the button that gets the focus next
    $("main").querySelector(".btn[data-focus]")?.click();
  }
  const i = "1234abcd".indexOf(e.key.toLowerCase());
  if (session?.q && i >= 0 && e.key.length === 1) answer(i % 4);
};
// Holding Enter down must not run through the questions
document.addEventListener("keydown", e => { if (e.repeat && e.key === "Enter" && e.target.closest(".quiz")) e.preventDefault(); });
// After a mouse click on save or listen, Enter goes on instead of pressing that button again (detail is 0 for keys)
document.addEventListener("click", e => { if (e.detail && e.target.closest(".quiz .quiet")) $("main").querySelector("[data-focus]").focus({ preventScroll: true }); });

// ---- Drawing
const answerHtml = (q, i) => {
  const done = q.picked !== undefined, right = q.answers[i] === q.word, picked = i === q.picked;
  const state = !done ? "" : right ? "right" : picked ? "wrong" : "other";
  const letter = "ABCD"[i], meaning = q.answers[i].meaning_vi;
  const label = { right: "correct answer", wrong: "your answer, wrong" }[state];
  return `<button class="answer ${state}" lang="vi" data-do="quizPick" data-i="${i}" ${done ? "disabled" : ""} ${label ? `aria-label="${letter}. ${esc(meaning)}, ${label}"` : ""}>
    <span class="letter">${state === "right" ? icon("check") : state === "wrong" ? icon("close") : letter}</span><span>${esc(meaning)}</span></button>`;
};
const cardHtml = q => {
  const { word, type, ipa, meaning_vi, description_en } = q.word, done = q.picked !== undefined;
  return `<h2 lang="en" tabindex="-1" ${done ? "" : "data-focus"}>${esc(word)}</h2>
  <div class="about"><p class="soft grow"><span class="ipa">${esc(ipa)}</span> ${esc(typeName(type))}</p>${sayHtml(word)}${markHtml(word)}</div>
  <div class="stack">${q.answers.map((_, i) => answerHtml(q, i)).join("")}</div>
  ${done ? `<p id="quiz-result" hidden>${isRight(q) ? "Correct." : "Wrong."}</p>
  <div class="note" id="quiz-note"><b>Explanation</b><p><strong lang="en">${esc(word)}</strong>: <span lang="vi">${esc(meaning_vi)}</span></p><p lang="en">${esc(description_en)}</p></div>` : ""}`;
};
// The next button gets the focus after an answer, so a screen reader then reads the result and the explanation
const NEXT = `data-focus aria-describedby="quiz-result quiz-note"`;
const skipHtml = `<button class="btn ghost skip" data-do="quizPick" data-i="-1">${icon("skip")}Don't know</button>`;
const knownOf = words => words.filter(w => isKnown(w.word)).length;

const streakHtml = q => {
  const streak = progress.learn[q.word.word] ?? 0;
  const text = streak >= MASTER ? "Learned" : isRight(q) ? "Correct" : "Wrong";
  return `<div class="streak"><span class="tiny">Streak</span><span class="dots" role="img" aria-label="${streak} of ${MASTER}">${Array.from({ length: MASTER }, (_, i) => `<i class="${i < streak ? "on" : ""}"></i>`).join("")}</span>
    ${q.picked === undefined ? "" : `<strong class="${isRight(q) ? "good" : "bad"}">${text}</strong>`}</div>`;
};

// mode: the page the lists lead to, "learn" (quiz) or "cards"
const learnPicker = mode => headHtml("home", "Learn by list") +
  `<nav class="modes" aria-label="Way of learning">${[["learn", "Quiz"], ["cards", "Flashcards"]].map(([id, name]) => `<a href="#/${id}" ${id === mode ? 'aria-current="page"' : ""}>${name}</a>`).join("")}</nav>` +
  `<div class="stack">${data.vocab.lists.map(({ list, words }) => {
    const known = knownOf(words), done = words.length && known === words.length;
    return `<a class="card" href="#/${mode}/${esc(list)}"><span class="row"><span class="badge">${esc(list)}</span>
      <span class="grow"><strong class="display">List ${esc(list)}</strong><span class="soft">${known}/${words.length} learned</span></span>
      ${done ? `<span class="chip green">${icon("check")}Done</span>` : `<span class="chip gray">${words.length ? Math.round(known / words.length * 100) : 0}%</span>`}</span>
      ${barHtml(known, words.length)}</a>`;
  }).join("")}</div>`;

const learnHtml = () => {
  const { q, words, queue } = session, title = `List ${words[0].list}`;
  if (!q) return headHtml("learn", title) + `<div class="card empty quiz-end"><span class="medal">${icon("learn")}</span>
    <h2 tabindex="-1">List complete</h2><p class="soft">${count(words.length, "word")}</p>
    <div class="stack"><button class="btn ghost wide" data-do="quizAgain">${icon("refresh")}Start again</button>
    <a class="btn primary wide" href="#/learn" data-focus>Choose another list</a></div></div>`;
  const known = knownOf(words);
  return `<div class="quiz has-dock">${headHtml("learn", title, `${known}/${words.length} learned · ${queue.length} left`)}
    <div class="known">${barHtml(known, words.length)}</div>
    <div class="card big">${cardHtml(q)}${streakHtml(q)}</div>
    <div class="dock">${q.picked === undefined ? skipHtml : `<button class="btn primary" data-do="quizNext" ${NEXT}>Next${icon("right")}</button>`}</div></div>`;
};

const studyRow = (id, badge, title, sub, n) => `<a class="card row" href="#/study/${esc(id)}">${badge}
  <span class="grow"><strong class="display">${title}</strong>${sub && `<span class="soft cut">${esc(sub)}</span>`}</span><span class="chip gray">${count(n, "word")}</span></a>`;
const studyPicker = () => {
  const wrong = setOf("wrong").length, marked = setOf("marked").length;
  return headHtml("home", "Review by list") + `<div class="stack">
    ${wrong ? studyRow("wrong", `<span class="badge red">${icon("warning")}</span>`, "Mistakes", "", wrong) : ""}
    ${marked ? studyRow("marked", `<span class="badge amber">${icon("mark")}</span>`, "Saved words", "", marked) : ""}
    ${data.vocab.lists.map(({ list, words }) => studyRow(list, `<span class="badge">${esc(list)}</span>`, `List ${esc(list)}`, words.slice(0, 5).map(w => w.word).join(", "), words.length)).join("")}</div>`;
};

const studyHtml = () => {
  const { id, q, at, words: { length } } = session;
  const title = { wrong: "Mistakes", marked: "Saved words" }[id] ?? `List ${id}`;
  if (!q) return headHtml("study", title) + `<div class="card empty quiz-end"><h2>No words yet</h2>
    <a class="btn primary" href="#/home">Back to home</a></div>`;
  const done = q.picked !== undefined;
  // Going on needs an answer: "Don't know" is one press too, and puts the word on the wrong list
  return `<div class="quiz has-dock">${headHtml("study", title, `Word ${at + 1}/${length}${id === "wrong" || id === "marked" ? ` · List ${q.word.list}` : ""}`)}${barHtml(at + 1, length)}
    <div class="card big">${cardHtml(q)}</div>
    <div class="dock">${at ? `<button class="btn ghost back" data-do="quizGo" data-step="-1" aria-label="Previous word">${icon("left")}${done ? "Back" : ""}</button>` : ""}
    ${!done ? skipHtml : at < length - 1 ? `<button class="btn primary" data-do="quizGo" data-step="1" ${NEXT}>Next${icon("right")}</button>`
      : `<a class="btn primary" href="#/home" ${NEXT}>${icon("check")}Finish</a>`}</div></div>`;
};

pages.learn = {
  open(id) { const words = inList(id); session = null; if (words.length) startLearn(words); },
  html: () => session ? learnHtml() : learnPicker("learn"),
  picker: learnPicker,
  key,
};
pages.study = {
  open(id) {
    const words = setOf(id);
    session = words.length || id === "wrong" || id === "marked" ? { id, words, questions: [], record: recordStudy } : null;
    if (session) show(0);
  },
  html: () => session ? studyHtml() : studyPicker(),
  key,
};
}
