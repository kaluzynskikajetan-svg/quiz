"use strict";

/* Pytania quizu „Polska grzeczność językowa”.
   Dla każdego pytania opcja `polite` to zachowanie zgodne z polską etykietą
   (odpowiedź „a” w oryginale), a `impolite` to odpowiedź „b”. Kolejność
   wyświetlania jest losowana, żeby nie dało się zawsze klikać tej samej strony. */
const QUESTIONS = [
  {
    category: "Punktualność",
    polite: "Przychodzisz punktualnie lub spóźniasz się trochę, do 15 minut.",
    impolite: "Spóźniasz się 30, 45 minut lub godzinę, bo „tak bywa” w towarzystwie.",
  },
  {
    category: "Dzieci na wizycie",
    polite: "Ustalasz wcześniej, czy dzieci są zaproszone i jakie są zasady w domu.",
    impolite: "Przyprowadzasz dzieci bez pytania, „bo to oczywiste”.",
  },
  {
    category: "Kwiaty dla gospodyni",
    polite: "Kupujesz nieparzystą liczbę kwiatów i zdejmujesz folię przed wręczeniem.",
    impolite: "Kupujesz parzystą liczbę kwiatów i dajesz je w folii.",
  },
  {
    category: "Inny prezent – alkohol",
    polite: "Przynosisz wino lub piwo tylko wtedy, gdy wiesz, że gospodarz lubi się czasem napić i pasuje to do okazji.",
    impolite: "Zawsze przynosisz mocny alkohol, bo „tak wypada w Polsce” i słyszałeś, że „Polacy piją dużo alkoholu”.",
  },
  {
    category: "Ubranie",
    polite: "W korytarzu zdejmujesz kurtkę i czapkę; nie wnosisz ociekającego parasola, jeśli padało.",
    impolite: "Wchodzisz w kurtce i czapce do salonu i wieszasz je na krześle przy stole.",
  },
  {
    category: "Buty przy wejściu",
    polite: "Od razu zdejmujesz buty; jeśli dostajesz kapcie, zakładasz je.",
    impolite: "Zostajesz w butach, nawet gdy inni są w skarpetkach.",
  },
  {
    category: "Pomoc gospodarzowi",
    polite: "Proponujesz pomoc, kiedy gospodarz przynosi rzeczy do stołu.",
    impolite: "Nie proponujesz pomocy, bo „to rola gospodarza”.",
  },
  {
    category: "Pierwszy toast",
    polite: "Czekasz, aż gospodarz zainicjuje toast (np. „Na zdrowie”).",
    impolite: "Wstajesz i wznosisz toast bez zapowiedzi.",
  },
  {
    category: "Rozmowy przy stole",
    polite: "Proponujesz neutralne tematy (pogoda, mieszkanie, praca).",
    impolite: "Proponujesz gorące, kontrowersyjne tematy (polityka, religia, pieniądze).",
  },
  {
    category: "Telefon podczas wizyty",
    polite: "Wyciszasz telefon i zostawiasz go w torebce albo kieszeni kurtki.",
    impolite: "Trzymasz telefon na stole i regularnie sprawdzasz powiadomienia.",
  },
  {
    category: "Oglądanie mieszkania",
    polite: "Czekasz na zaproszenie do obejrzenia mieszkania.",
    impolite: "Samodzielnie zaglądasz do różnych pokoi i otwierasz szuflady.",
  },
  {
    category: "Zwierzęta w domu",
    polite: "Pytasz, czy można pogłaskać kota lub psa albo dać mu smakołyk.",
    impolite: "Bez pytania głaszczesz zwierzę i je dokarmiasz.",
  },
  {
    category: "Czas pobytu",
    polite: "Starasz się nie siedzieć za długo, bo gospodarz może być zmęczony.",
    impolite: "Zostajesz do późna, bo jest miło i dobrze się bawisz.",
  },
  {
    category: "Naczynia i porządek",
    polite: "Odkładasz talerz, kubek i sztućce w wyznaczonym miejscu, dbasz o porządek.",
    impolite: "Zostawiasz rzeczy byle gdzie.",
  },
  {
    category: "Podziękowanie po wizycie",
    polite: "Wysyłasz krótką wiadomość i dziękujesz jeszcze raz.",
    impolite: "Uważasz, że „dzięki” przy wyjściu w zupełności wystarczy.",
  },
];

const TOTAL = QUESTIONS.length;

/* ---------- Stan gry ---------- */
const state = {
  name: "",
  current: 0,
  answers: new Array(TOTAL).fill(null), // true = grzecznie, false = nie
  order: [],                            // dla każdego pytania: który wariant jest pierwszy
  saved: false,
};

/* ---------- Skróty DOM ---------- */
const $ = (sel) => document.querySelector(sel);
const screens = {
  start: $("#screen-start"),
  quiz: $("#screen-quiz"),
  result: $("#screen-result"),
  board: $("#screen-board"),
};

function show(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- Start ---------- */
$("#name-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("#player-name");
  const name = input.value.trim().replace(/\s+/g, " ");
  if (!name) {
    $("#name-error").hidden = false;
    input.focus();
    return;
  }
  $("#name-error").hidden = true;
  state.name = name.slice(0, 40);
  startQuiz();
});

function startQuiz() {
  state.current = 0;
  state.answers = new Array(TOTAL).fill(null);
  state.order = QUESTIONS.map(() => Math.random() < 0.5);
  state.saved = false;
  $("#player-tag-name").textContent = state.name;
  $("#q-total").textContent = String(TOTAL);
  renderQuestion();
  show("quiz");
}

/* ---------- Pytania ---------- */
function renderQuestion() {
  const i = state.current;
  const q = QUESTIONS[i];
  $("#q-category").textContent = q.category;
  $("#q-index").textContent = String(i + 1);
  $("#progress-fill").style.width = ((i) / TOTAL) * 100 + "%";
  $("#btn-back").disabled = i === 0;

  // warianty w losowej (ale stałej dla pytania) kolejności
  const politeFirst = state.order[i];
  const variants = politeFirst
    ? [{ text: q.polite, polite: true }, { text: q.impolite, polite: false }]
    : [{ text: q.impolite, polite: false }, { text: q.polite, polite: true }];

  const box = $("#options");
  box.innerHTML = "";
  variants.forEach((v, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option";
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = idx === 0 ? "A" : "B";
    const label = document.createElement("span");
    label.textContent = v.text;
    btn.append(badge, label);
    btn.addEventListener("click", () => choose(v.polite));
    box.appendChild(btn);
  });
}

function choose(isPolite) {
  state.answers[state.current] = isPolite;
  if (state.current < TOTAL - 1) {
    state.current += 1;
    renderQuestion();
  } else {
    $("#progress-fill").style.width = "100%";
    finish();
  }
}

$("#btn-back").addEventListener("click", () => {
  if (state.current > 0) {
    state.current -= 1;
    renderQuestion();
  }
});

/* ---------- Wynik ---------- */
function scoreValue() {
  return state.answers.reduce((sum, a) => sum + (a === true ? 1 : 0), 0);
}

function messageFor(score) {
  const pct = score / TOTAL;
  if (pct >= 0.9) return "Świetnie! Twoje odpowiedzi niemal idealnie pasują do polskiej etykiety w gościach.";
  if (pct >= 0.7) return "Bardzo dobrze — dobrze wyczuwasz, co w Polsce uchodzi za grzeczne.";
  if (pct >= 0.5) return "Nieźle! Kilka sytuacji warto jeszcze omówić z nauczycielem.";
  return "Dobry początek — polska grzeczność ma sporo niuansów. Przejrzyj wyjaśnienia poniżej.";
}

function finish() {
  const score = scoreValue();
  $("#result-name-kicker").textContent = state.name + ", oto Twój wynik";
  $("#score-num").textContent = String(score);
  $("#result-message").textContent = messageFor(score);
  $("#result-headline").textContent = "Znajomość polskiej grzeczności";
  const ring = $("#score-ring");
  ring.style.setProperty("--pct", "0");
  requestAnimationFrame(() => {
    ring.style.setProperty("--pct", String(Math.round((score / TOTAL) * 100)));
  });
  show("result");
  saveScore(score);
}

/* ---------- Komunikacja z tablicą wyników ---------- */
async function saveScore(score) {
  const statusEl = $("#save-status");
  if (state.saved) return;
  statusEl.className = "save-status";
  statusEl.textContent = "Zapisuję wynik…";
  try {
    const res = await fetch("/api/leaderboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: state.name, score, total: TOTAL }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.configured !== false) {
      state.saved = true;
      statusEl.className = "save-status ok";
      statusEl.textContent = "Wynik zapisany na wspólnej tablicy ✓";
    } else if (data.configured === false) {
      statusEl.className = "save-status warn";
      statusEl.textContent = "Wspólna tablica nie jest jeszcze podłączona — wynik widoczny tylko dla Ciebie.";
    } else {
      throw new Error("save-failed");
    }
  } catch (err) {
    statusEl.className = "save-status err";
    statusEl.textContent = "Nie udało się zapisać wyniku. Spróbuj ponownie później.";
  }
}

function renderBoard(target, data) {
  const el = typeof target === "string" ? $(target) : target;
  if (!data || data.configured === false) {
    el.innerHTML =
      '<p class="info">Wspólna tablica wyników nie jest jeszcze aktywna. ' +
      "Po podłączeniu bazy danych pojawią się tu wyniki wszystkich graczy.</p>";
    return;
  }
  const scores = Array.isArray(data.scores) ? data.scores : [];
  if (scores.length === 0) {
    el.innerHTML = '<p class="empty">Nikt jeszcze nie zagrał. Bądź pierwszy!</p>';
    return;
  }
  const rows = scores.slice(0, 100).map((s, idx) => {
    const rank = idx + 1;
    const rankClass = rank <= 3 ? " top" + rank : "";
    const isMe = state.name && s.name === state.name && state.saved;
    const name = escapeHtml(String(s.name || "—"));
    const pts = Number(s.score) || 0;
    const total = Number(s.total) || TOTAL;
    return (
      '<tr class="' + (isMe ? "me" : "") + '">' +
      '<td class="rank' + rankClass + '">' + rank + "</td>" +
      '<td class="name">' + name + "</td>" +
      '<td class="pts"><b>' + pts + "</b> / " + total + "</td>" +
      "</tr>"
    );
  });
  el.innerHTML =
    '<table><thead><tr><th>#</th><th>Imię</th><th class="pts">Wynik</th></tr></thead>' +
    "<tbody>" + rows.join("") + "</tbody></table>";
}

function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function loadBoard(target) {
  const el = typeof target === "string" ? $(target) : target;
  el.innerHTML = '<p class="muted small">Wczytuję wyniki…</p>';
  try {
    const res = await fetch("/api/leaderboard", { headers: { Accept: "application/json" } });
    const data = await res.json();
    renderBoard(el, data);
  } catch (err) {
    el.innerHTML = '<p class="info">Nie udało się wczytać tablicy wyników.</p>';
  }
}

/* ---------- Nawigacja przycisków ---------- */
$("#btn-show-board").addEventListener("click", () => {
  show("board");
  loadBoard("#board-full");
});
$("#btn-play-again").addEventListener("click", resetToStart);
$("#btn-restart").addEventListener("click", resetToStart);
$("#refresh-board").addEventListener("click", () => loadBoard("#board-full"));
$("#refresh-board-start").addEventListener("click", () => loadBoard("#board-start"));

function resetToStart() {
  $("#player-name").value = state.name || "";
  show("start");
  loadBoard("#board-start");
}

/* ---------- Inicjalizacja ---------- */
loadBoard("#board-start");
