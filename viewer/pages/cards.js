// Flashcards, the other way to go through a list in Learn: the word in front, its meaning on the back.
// The user judges the answer, so it counts as seen only: the quiz decides what is learned.
{
let deck; // null = show the picker. queue: cards still to go, the first one is on screen

const start = (list, words) => { deck = { list, all: words.length, queue: shuffle(words), flipped: false }; see(); };
const see = () => { if (deck.queue.length) saveProgress(p => { p.seen[deck.queue[0].word] = 1; }); };
const next = known => {
  const [card, ...rest] = deck.queue;
  deck.queue = known ? rest : [...rest, card];
  deck.flipped = false;
  see();
  draw();
  scrollTo({ top: 0 });
};

actions.cardFlip = b => {
  if (b.matches(".flash") && getSelection().toString()) return; // marking text to copy is no tap
  deck.flipped = !deck.flipped;
  draw();
  $("main").querySelector(".flash").classList.add("flip");
};
actions.cardAgain = () => next(false);
actions.cardKnown = () => next(true);
actions.cardRestart = () => { start(deck.list, allWords().filter(w => w.list === deck.list)); draw(); };

const frontHtml = w => `<div id="card-text"><h2 lang="en">${esc(w.word)}</h2>
  <p class="soft"><span class="ipa">${esc(w.ipa)}</span> · ${esc(typeName(w.type))}</p></div>`;
const backHtml = w => `<div id="card-text"><p class="soft" lang="en">${esc(w.word)}</p>
  <h2 class="meaning" lang="vi">${esc(w.meaning_vi)}</h2><p lang="en">${esc(w.description_en)}</p></div>`;

const deckHtml = () => {
  const { list, all, queue: [w], flipped } = deck, title = `List ${list}`, known = all - deck.queue.length;
  if (!w) return headHtml("cards", title) + `<div class="card empty quiz-end"><span class="medal">${icon("check")}</span>
    <h2>All cards done</h2><p class="soft">${count(all, "word")}</p>
    <div class="stack"><button class="btn ghost wide" data-do="cardRestart">${icon("refresh")}Start again</button>
    <a class="btn primary wide" href="#/learn/${esc(list)}" data-focus>Take the quiz</a></div></div>`;
  return `<div class="quiz has-dock">${headHtml("cards", title, `${known}/${all} known · ${deck.queue.length} left`)}
    <div class="known">${barHtml(known, all)}</div>
    <div class="card flash" data-do="cardFlip"><div class="flash-tools">${sayHtml(w.word)}${markHtml(w.word)}</div>${flipped ? backHtml(w) : frontHtml(w)}</div>
    <div class="dock">${flipped
      ? `<button class="btn ghost" data-do="cardAgain">${icon("refresh")}Again</button><button class="btn primary" data-do="cardKnown" data-focus aria-describedby="card-text">${icon("check")}Got it</button>`
      : `<button class="btn primary" data-do="cardFlip" data-focus aria-describedby="card-text">Show meaning</button>`}</div></div>`;
};

pages.cards = {
  nav: "learn",
  open(id) { const words = allWords().filter(w => String(w.list) === id); deck = null; if (words.length) start(words[0].list, words); },
  html: () => deck ? deckHtml() : pages.learn.picker("cards"),
  key(e) {
    if (!deck) return;
    if (deck.flipped && e.key === "ArrowLeft") next(false);
    else if (deck.flipped && e.key === "ArrowRight") next(true);
    else if ([" ", "Enter"].includes(e.key) && !e.target.closest("a, button")) {
      e.preventDefault(); // no scrolling, and the button that gets the focus next is not pressed too
      $("main").querySelector(".btn[data-focus]")?.click();
    }
  },
};
}
