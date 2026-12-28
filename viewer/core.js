// Shared by every page: data, saved progress, drawing, sound.
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const icon = (name, cls = "") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
// Search ignores case and Vietnamese accents
const plain = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
const TYPES = { n: "noun", v: "verb", adj: "adjective", adv: "adverb" };
const typeName = type => String(type ?? "").split("/").map(t => TYPES[t] ?? t).join(", ");
const allWords = () => data.vocab.lists.flatMap(l => l.words.map(w => ({ ...w, list: l.list })));
const shuffle = items => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Storage can be blocked or full, and what is in it can be damaged: the page then works, it just forgets
const load = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

// What there is to learn is not part of the page: it is fetched once with an access code (pages/data.js) and stays in this browser
const DATA_KEY = "toeic-data";
const texts = (o, ...keys) => keys.every(k => typeof o[k] === "string" && o[k]);
const filled = (list, test) => Array.isArray(list) && list.length > 0 && list.every(test);
const isData = d => {
  try {
    return filled(d.vocab.lists, l => Number.isInteger(l.list) && filled(l.words, w => texts(w, "word", "type", "ipa", "meaning_vi", "description_en")))
      && filled(d.grammar.topics, t => Number.isInteger(t.topic) && texts(t, "title")
        && t.videos.every(v => texts(v, "title") && [v.youtube_url, v.lesson_url].every(url => /^https:\/\//.test(url)))
        && t.exercises.every(e => texts(e, "title", "focus", "traps")))
      && d.synonyms.every(g => typeof g === "string")
      && Array.isArray(d.prompts.default) && Object.values(d.prompts).every(lines => filled(lines, line => typeof line === "string"));
  } catch { return false; }
};
let data = load(DATA_KEY);
if (!isData(data)) data = null;

// Saved progress, keyed by word. learn: right answers in a row, MASTER of them = known.
// wrong: answered wrong and not learned since. list: vocabulary list used in the grammar prompts, 0 = all.
const MASTER = 3, KEY = "toeic-progress", MAPS = ["seen", "learn", "wrong", "marked"];
// No prototype: "constructor" is a word like any other
const empty = () => ({ ...Object.fromEntries(MAPS.map(k => [k, Object.create(null)])), list: 0 });
const toProgress = saved => {
  const p = empty(), isCount = n => Number.isInteger(n) && n >= 0;
  for (const k of MAPS) for (const [word, n] of Object.entries(Object(saved?.[k]))) if (isCount(n)) p[k][word] = n;
  if (isCount(saved?.list)) p.list = saved.list;
  return p;
};
let progress = toProgress(load(KEY));
const saveProgress = change => {
  change(progress);
  save(KEY, progress);
};
addEventListener("storage", e => { if (e.key === KEY) progress = toProgress(load(KEY)); }); // changed in another tab
const isKnown = word => (progress.learn[word] ?? 0) >= MASTER;
const isWrong = word => !!progress.wrong[word] && !isKnown(word);
const isMarked = word => !!progress.marked[word];
const recordAnswer = (word, right) => saveProgress(p => {
  p.seen[word] = 1;
  p.learn[word] = right ? (p.learn[word] ?? 0) + 1 : 0;
  if (!right) p.wrong[word] = 1;
  else if (p.learn[word] >= MASTER) delete p.wrong[word];
});

// Pages: pages.name = { open(...args), html(), key(event), nav }; all but html are optional. nav: the menu item to light up, if not its own.
// "#/learn/3" calls pages.learn.open("3"), then shows html(). draw() shows html() again after a change.
// A click on <button data-do="name"> calls actions.name(button).
const pages = {}, actions = {};
const NAV = [["home", "home", "Home"], ["learn", "learn", "Learn"], ["study", "book", "Review"], ["grammar", "exam", "Grammar"], ["browse", "search", "Search"]];
let page;
function draw() {
  $("main").innerHTML = page.html();
  $("main").querySelector("[data-focus]")?.focus({ preventScroll: true }); // drawing again removes the focused button
}
function navigate() {
  $("toast").textContent = "";
  const [name, ...args] = location.hash.slice(2).split("/");
  const current = !data ? "data" : Object.hasOwn(pages, name) ? name : "home";
  page = pages[current];
  page.open?.(...args);
  $("nav").hidden = !data;
  $("nav").innerHTML = NAV.map(([id, image, label]) => `<a href="#/${id}" ${id === (page.nav ?? current) ? 'aria-current="page"' : ""}>${icon(image)}${label}</a>`).join("");
  $("main").classList.remove("enter");
  draw();
  void $("main").offsetWidth; // restarts the animation
  $("main").classList.add("enter");
  scrollTo({ top: 0, behavior: "instant" });
}
function start() {
  document.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b) actions[b.dataset.do](b); });
  document.addEventListener("keydown", e => {
    if (!e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !e.target.matches("input, select")) page.key?.(e);
  });
  addEventListener("hashchange", () => { navigate(); $("main").focus({ preventScroll: true }); });
  navigate();
}

// Top of an inner page: way back, title, small line under it
// "1 word", "1,257 words"
const count = (n, name) => `${n.toLocaleString("en-US")} ${name}${n === 1 ? "" : "s"}`;
const headHtml = (back, title, sub = "", lang = "en") => `<div class="head"><a class="tool" href="#/${back}" aria-label="Back">${icon("left")}</a>
  <div class="grow"><h1 class="display">${esc(title)}</h1>${sub && `<p class="soft" lang="${lang}">${esc(sub)}</p>`}</div></div>`;
const barHtml = (part, all) => `<div class="bar ${all && part >= all ? "done" : ""}"><i style="--p:${all ? part / all * 100 : 0}%"></i></div>`;
const sayHtml = word => `<button class="tool quiet say" data-do="say" data-word="${esc(word)}" aria-label="Listen to ${esc(word)}">${icon("say")}</button>`;
const markHtml = word => `<button class="tool quiet mark" data-do="mark" data-word="${esc(word)}" aria-pressed="${isMarked(word)}" aria-label="Save ${esc(word)}">${icon("mark")}</button>`;
actions.mark = b => {
  const { word } = b.dataset;
  saveProgress(p => { if (p.marked[word]) delete p.marked[word]; else p.marked[word] = 1; });
  b.setAttribute("aria-pressed", isMarked(word));
};
// A word with all there is to know about it, in Search and Review
const wordHtml = w => `<li class="card browse-word">
  <div class="browse-title">
    <div class="grow"><h2 lang="en">${esc(w.word)}</h2>
      <p class="soft"><span class="ipa">${esc(w.ipa)}</span> · ${esc(typeName(w.type))}</p></div>
    ${sayHtml(w.word)}${markHtml(w.word)}
  </div>
  <p class="browse-meaning" lang="vi">${esc(w.meaning_vi)}</p>
  <p class="soft" lang="en">${esc(w.description_en)}</p>
  <div class="browse-chips"><span class="chip gray">List ${esc(w.list)}</span>${isKnown(w.word) ? `<span class="chip green">${icon("check")}Learned</span>` : ""}</div></li>`;

let voice;
const findVoice = () => {
  const voices = speechSynthesis.getVoices();
  voice = voices.find(v => /^en[-_]GB/.test(v.lang)) ?? voices.find(v => /^en/.test(v.lang)); // the IPA in the data is British
  document.body.classList.toggle("mute", voices.length > 0 && !voice);
};
if (window.speechSynthesis) { findVoice(); speechSynthesis.onvoiceschanged = findVoice; }
else document.body.classList.add("mute");
actions.say = b => {
  const u = new SpeechSynthesisUtterance(b.dataset.word);
  u.lang = voice?.lang ?? "en-GB";
  if (voice) u.voice = voice;
  u.rate = .9;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
};

let toastTimer;
function toast(text) {
  $("toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").textContent = "", 5000);
}
