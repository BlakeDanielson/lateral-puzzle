import {
  cleanProgress,
  freshProgress,
  progressLabel,
  conversation,
  filterPuzzles,
} from "./game-state.js";
const $ = (id) => document.getElementById(id);
const themes = {
  desk: {
    tagline: "Department of curious circumstances",
    label: "The case file",
    notebook: "Your field notes",
    empty: "Every case starts\nwith a question.",
    footer: "Leave assumptions at the door.",
    status: "Case open",
  },
  angle: {
    tagline: "Look at it another way.",
    label: "A curious situation",
    notebook: "What you know",
    empty: "Start somewhere\nunexpected.",
    footer: "There’s more than one way to see it.",
    status: "An open question",
  },
};
let puzzles = [],
  active = null,
  mode = "practice",
  action = "ask",
  busy = false,
  theme = "desk",
  turns = 0,
  storageAvailable = true;
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    storageAvailable = false;
    return null;
  }
}
let progress;
try {
  progress = cleanProgress(JSON.parse(read("lateral-v1")));
} catch {
  progress = cleanProgress(null);
}
const initialParams = new URLSearchParams(location.search);
theme = initialParams.get("theme") || read("lateral-theme") || "desk";
if (!themes[theme]) theme = "desk";
function state() {
  return (progress[active.id] ??= freshProgress());
}
function save() {
  try {
    localStorage.setItem("lateral-v1", JSON.stringify(progress));
    localStorage.setItem("lateral-theme", theme);
    if (active) localStorage.setItem("lateral-active", active.id);
    $("saved-indicator").textContent = "Saved on this browser";
  } catch {
    storageAvailable = false;
    $("saved-indicator").textContent = "Progress lasts for this visit only";
  }
}
function syncUrl() {
  const url = new URL(location.href);
  url.searchParams.set("theme", theme);
  if (active) url.searchParams.set("puzzle", active.id);
  history.replaceState(null, "", url);
}
function applyTheme(value) {
  theme = themes[value] ? value : "desk";
  const t = themes[theme];
  $("experience").className = theme;
  document.body.dataset.theme = theme;
  for (const [id, text] of Object.entries({
    tagline: t.tagline,
    "story-label": t.label,
    "notebook-title": t.notebook,
    "footer-note": t.footer,
  }))
    $(id).textContent = text;
  document.querySelectorAll("[data-theme]").forEach((b) => {
    if (b.tagName === "BUTTON")
      b.setAttribute("aria-pressed", String(b.dataset.theme === theme));
  });
  document.querySelector('meta[name="theme-color"]').content =
    theme === "desk" ? "#56675e" : "#234cc4";
  syncUrl();
  if (active) {
    renderHistory();
    controls();
  }
  save();
}
document
  .querySelectorAll("button[data-theme]")
  .forEach((b) => (b.onclick = () => applyTheme(b.dataset.theme)));
const symbols = {
  elevator: "↟",
  camera: "◉",
  race: "♞",
  book: "▤",
  ice: "◇",
  ticket: "▰",
  rain: "☂",
  parcel: "□",
  door: "▯",
  flag: "⚑",
  card: "▱",
  house: "⌂",
  car: "▰",
  clock: "◷",
  music: "♫",
  food: "◒",
  mirror: "◈",
  letter: "✉",
  water: "≈",
  light: "✦",
  person: "♙",
  map: "⌖",
};
const artwork = {
  camera:
    '<rect x="74" y="99" width="192" height="124" rx="14"/><path d="m104 99 19-29h73l22 29M84 128h172"/><circle cx="171" cy="162" r="43"/><circle cx="171" cy="162" r="27"/><circle cx="239" cy="116" r="5"/>',
  book: '<path d="M170 92q-61-37-116-9v140q57-30 116 8 60-38 116-8V83q-55-28-116 9Z M170 92v139 M70 108q43-18 82 5 M70 130q43-18 82 5 M70 152q43-18 82 5 M188 113q39-23 82-5 M188 135q39-23 82-5 M188 157q39-23 82-5"/>',
  house:
    '<path d="m54 145 116-86 116 86 M78 129v110h184V129 M145 239v-71h50v71 M100 151h27v29h-27Z M216 151h27v29h-27Z"/>',
  door: '<path d="M91 246V57h158v189M106 246V72h128v174 M120 94h99v118h-99Z"/><circle cx="217" cy="157" r="4"/>',
  parcel:
    '<path d="m69 101 101-47 101 47-101 48Z M69 101v112l101 48 101-48V101 M170 149v112M114 80l101 47v48l-34 16v-48L80 95 M95 194l39 18"/>',
  clock:
    '<circle cx="170" cy="150" r="93"/><path d="M170 80v12M170 208v12M100 150h12M228 150h12M170 104v46l42 24"/><circle cx="170" cy="150" r="5"/>',
  letter:
    '<rect x="61" y="89" width="218" height="139" rx="7"/><path d="m62 92 108 83 108-83M62 226l77-69M278 226l-77-69"/>',
  flag: '<path d="M96 254V56h150l-27 42 27 42H96 M96 56v84M133 56v84M171 56v84M209 56v84M96 98h123"/>',
  rain: '<path d="M74 151c-35-6-29-57 5-59 9-59 88-64 107-12 42-22 85 18 67 52-5 12-16 19-31 19Z M90 177l-10 25M137 177l-10 25M184 177l-10 25M231 177l-10 25M106 221l-8 20M200 221l-8 20"/>',
  car: '<path d="M58 192v-39l29-13 24-48h118l28 48 25 13v39h-30M91 192h130M96 140h151M134 93l-12 47M206 93l18 47"/><circle cx="108" cy="192" r="22"/><circle cx="235" cy="192" r="22"/><path d="M66 161h27M247 161h27"/>',
  mirror:
    '<ellipse cx="170" cy="136" rx="72" ry="94"/><ellipse cx="170" cy="136" rx="60" ry="82"/><path d="M170 230v31M120 261h100M144 95l39 40M145 126l26 27"/>',
  music:
    '<path d="M119 203V85l113-23v116M119 113l113-23"/><ellipse cx="96" cy="210" rx="24" ry="16"/><ellipse cx="209" cy="186" rx="24" ry="16"/>',
  light:
    '<path d="M137 208c0-31-43-43-43-91a76 76 0 0 1 152 0c0 48-43 60-43 91Z M137 221h66M145 236h50M156 250h28M170 16V4M62 65l-19-9M278 65l19-9M50 125H27M290 125h23"/>',
};
function drawArt(p) {
  turns = 0;
  $("architecture").style.transform = "";
  $("case-art").style.transform = "";
  $("architecture").style.display = p.theme === "elevator" ? "block" : "none";
  $("case-art").style.display = p.theme === "elevator" ? "none" : "block";
  const path = artwork[p.theme];
  $("case-art").innerHTML = path
    ? `<g class="case-drawing">${path}</g>`
    : `<circle cx="170" cy="149" r="94" fill="none"/><text x="170" y="183" text-anchor="middle" font-size="100" fill="currentColor" stroke="none">${symbols[p.theme] || "?"}</text>`;
  $("exhibit-label").textContent = "Exhibit / " + p.title;
}
$("rotate").onclick = () => {
  turns++;
  const art = active.theme === "elevator" ? $("architecture") : $("case-art");
  art.style.transform = `rotateY(${turns * 180}deg)`;
};
function renderHistory() {
  if (!active) return;
  const container = $("history");
  container.replaceChildren();
  const messages = state().messages;
  if (!messages.length) {
    const div = document.createElement("div");
    div.className = "empty-state";
    const symbol = document.createElement("span");
    symbol.className = "empty-symbol";
    symbol.textContent = "?";
    symbol.setAttribute("aria-hidden", "true");
    const h = document.createElement("h3");
    h.textContent = themes[theme].empty;
    const p = document.createElement("p");
    p.textContent =
      mode === "ai"
        ? "Your host knows the whole story. Ask anything that can be answered with yes or no."
        : "Practice mode: use hints or try your explanation. Free-form questions need an AI connection.";
    div.append(symbol, h, p);
    container.append(div);
  } else
    for (const m of messages) {
      const div = document.createElement("div");
      div.className = "game-message " + m.kind;
      if (m.kind === "answer") {
        const badge = document.createElement("strong");
        badge.textContent = m.text;
        badge.className =
          m.text === "Yes" || m.text === "Solved"
            ? "positive"
            : m.text === "No"
              ? "negative"
              : "neutral";
        div.append(badge);
      } else {
        const label = document.createElement("span");
        label.className = "message-label";
        label.textContent =
          m.kind === "user"
            ? "You"
            : m.kind === "hint"
              ? "A little nudge"
              : "Your host";
        const text = document.createElement("p");
        text.textContent = m.text;
        div.append(label, text);
      }
      container.append(div);
    }
  container.scrollTop = container.scrollHeight;
}
function controls() {
  if (!active) return;
  const s = state();
  const disabled = busy || s.done;
  $("send").disabled = disabled;
  $("question").disabled = disabled;
  $("theory").disabled = disabled;
  $("hint").disabled = disabled || s.hints >= active.hintCount;
  $("reveal").disabled = disabled;
  $("next").disabled = busy;
  $("restart").disabled = busy;
  $("hints").textContent = `${s.hints}/${active.hintCount}`;
  const count = s.messages.filter((m) => m.kind === "user").length;
  $("question-count").textContent = `${count} asked`;
  $("host-status").textContent = busy
    ? "Your host is thinking…"
    : s.done
      ? s.solved
        ? "You found the missing piece."
        : "The answer is in your notes."
      : mode === "ai"
        ? "AI host ready / One question at a time"
        : "Practice host / Hints and theories available";
  $("case-status").textContent = s.done
    ? s.solved
      ? "Solved"
      : "Answer revealed"
    : themes[theme].status;
  $("active-composer").hidden = s.done;
  $("completed-panel").hidden = !s.done;
  if (s.done) {
    $("complete-title").textContent = s.solved
      ? "Case closed. Nicely done."
      : "Now you know the twist.";
    $("complete-copy").textContent =
      `${count} ${count === 1 ? "question" : "questions"} · ${s.hints} ${s.hints === 1 ? "hint" : "hints"} used.`;
  }
  document.querySelectorAll(".puzzle-card").forEach((b) => (b.disabled = busy));
}
function setAction(next) {
  action = next;
  $("theory").setAttribute("aria-pressed", String(action === "guess"));
  $("theory").textContent =
    action === "guess" ? "Back to questions" : "I have a theory";
  $("input-label").textContent =
    action === "guess" ? "Your explanation" : "Your next question";
  $("question").placeholder =
    action === "guess"
      ? "Explain what you think happened…"
      : "Ask a yes-or-no question…";
  $("send").textContent = action === "guess" ? "Try theory" : "Ask ↗";
}
$("theory").onclick = () => {
  setAction(action === "ask" ? "guess" : "ask");
  $("question").focus();
};
function selectPuzzle(id, { scroll = false } = {}) {
  if (busy) return;
  active = puzzles.find((p) => p.id === id) || puzzles[0];
  const s = state();
  $("puzzle-title").textContent = active.title;
  $("premise").textContent = active.premise;
  $("story-question").hidden = /[?]$/.test(active.premise);
  $("difficulty").textContent = `${active.difficulty} / ${active.minutes} min`;
  $("breadcrumb").textContent =
    `${active.category} / ${puzzles.findIndex((p) => p.id === active.id) + 1} of ${puzzles.length}`;
  $("question").value = s.draft || "";
  $("error").textContent = "";
  setAction("ask");
  drawArt(active);
  syncUrl();
  renderHistory();
  controls();
  renderLibrary();
  save();
  if (scroll) {
    $("experience").scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
    $("puzzle-title").setAttribute("tabindex", "-1");
    $("puzzle-title").focus({ preventScroll: true });
  }
}
function renderLibrary() {
  const results = filterPuzzles(puzzles, progress, {
    query: $("search").value,
    difficulty: $("difficulty-filter").value,
    status: $("status-filter").value,
  });
  $("puzzle-grid").replaceChildren();
  for (const p of results) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "puzzle-card" + (p.id === active?.id ? " active" : "");
    button.setAttribute(
      "aria-label",
      `${p.title}. ${p.difficulty}. ${progressLabel(progress[p.id])}.`,
    );
    button.setAttribute("aria-current", String(p.id === active?.id));
    const icon = document.createElement("span");
    icon.className = "card-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = symbols[p.theme] || "?";
    const copy = document.createElement("span");
    copy.className = "card-copy";
    const category = document.createElement("span");
    category.className = "card-category";
    category.textContent = p.category;
    const title = document.createElement("span");
    title.className = "card-title";
    title.textContent = p.title;
    const meta = document.createElement("span");
    meta.className = "card-meta";
    meta.textContent = `${p.difficulty} / ${p.minutes} min`;
    copy.append(category, title, meta);
    const status = document.createElement("span");
    status.className = "card-status";
    status.textContent =
      progressLabel(progress[p.id]) === "Not started"
        ? "↗"
        : progressLabel(progress[p.id]);
    button.append(icon, copy, status);
    button.disabled = busy;
    button.onclick = () => selectPuzzle(p.id, { scroll: true });
    $("puzzle-grid").append(button);
  }
  $("no-results").hidden = results.length > 0;
  $("result-count").textContent =
    `${results.length} ${results.length === 1 ? "puzzle" : "puzzles"}`;
  $("library-meta").textContent = `${puzzles.length} stories to untangle`;
  $("progress-summary").textContent =
    `${puzzles.filter((p) => progress[p.id]?.solved).length} of ${puzzles.length} solved`;
}
$("search").oninput = renderLibrary;
$("difficulty-filter").onchange = renderLibrary;
$("status-filter").onchange = renderLibrary;
$("clear-filters").onclick = () => {
  $("search").value = "";
  $("difficulty-filter").value = "all";
  $("status-filter").value = "all";
  renderLibrary();
};
$("question").oninput = () => {
  if (active) {
    state().draft = $("question").value;
    save();
  }
};
const notes = {
  Unknown: "The story does not specify that detail. Try another angle.",
  Rephrase: "Try one clear yes-or-no question.",
  "Keep going":
    "That does not explain the whole story yet. Keep looking for the missing piece.",
  "Practice mode":
    "Free-form questions need a connected AI host. You can still use hints or submit a theory.",
};
async function play(payload) {
  if (busy || !active || state().done) return;
  busy = true;
  const s = state();
  const puzzle = active;
  controls();
  $("error").textContent = "";
  try {
    const response = await fetch("/api/play", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(40000),
      body: JSON.stringify({
        id: puzzle.id,
        ...payload,
        history: conversation(s.messages),
      }),
    });
    const result = await response.json();
    if (!response.ok)
      throw new Error(
        result.error || "The host could not answer. Please try again.",
      );
    if (payload.action === "hint") {
      s.hints++;
      s.messages.push({ kind: "hint", text: result.text });
    } else if (payload.action === "reveal") {
      s.done = true;
      s.solved = false;
      s.messages.push({ kind: "host", text: result.solution });
    } else {
      s.messages.push(
        { kind: "user", text: payload.question },
        { kind: "answer", text: result.verdict },
      );
      if (notes[result.verdict])
        s.messages.push({ kind: "host", text: notes[result.verdict] });
      if (result.verdict === "Solved") {
        s.done = true;
        s.solved = true;
        s.messages.push({ kind: "host", text: result.solution });
      }
      s.draft = "";
      $("question").value = "";
    }
    save();
    renderHistory();
    renderLibrary();
  } catch (e) {
    $("error").textContent =
      e.name === "TimeoutError"
        ? "The host took too long. Your question is still here; try again."
        : e.message;
  } finally {
    busy = false;
    controls();
  }
}
$("question-form").onsubmit = (e) => {
  e.preventDefault();
  const question = $("question").value.trim();
  if (question) play({ action, question });
};
$("question").onkeydown = (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    if (!busy && !state().done) $("question-form").requestSubmit();
  }
};
$("hint").onclick = () => play({ action: "hint", index: state().hints });
function showDialog({
  title,
  paragraphs,
  confirm = "Got it",
  cancel = false,
  onConfirm,
}) {
  $("dialog-title").textContent = title;
  $("dialog-content").replaceChildren();
  for (const text of paragraphs) {
    const p = document.createElement("p");
    p.textContent = text;
    $("dialog-content").append(p);
  }
  $("dialog-cancel").hidden = !cancel;
  $("dialog-confirm").textContent = confirm;
  $("dialog-confirm").onclick = () => {
    $("dialog").close();
    onConfirm?.();
  };
  $("dialog").showModal();
}
$("close-dialog").onclick = () => $("dialog").close();
$("dialog-cancel").onclick = () => $("dialog").close();
$("how").onclick = () =>
  showDialog({
    title: "Follow the question.",
    paragraphs: [
      "Read the strange situation, then ask your host one yes-or-no question at a time. Yes, No, and Irrelevant are clues. Unknown means that detail is not specified; Rephrase means the question needs to be clearer.",
      "Think you have the explanation? Choose “I have a theory” and describe the whole chain of events. You can use three hints or reveal the answer at any time. Revealing is recorded separately from solving.",
      "Switch between Evidence desk and A different angle whenever you like. Your questions, hints, and progress stay with the puzzle, on this browser. The AI can make mistakes; an answer is not a proof that your alternative explanation is impossible.",
    ],
  });
$("reveal").onclick = () =>
  showDialog({
    title: "Ready for the whole story?",
    paragraphs: [
      "Revealing ends this attempt and marks it as revealed, rather than solved. Your question history stays in the notebook.",
    ],
    confirm: "Reveal the answer",
    cancel: true,
    onConfirm: () => play({ action: "reveal" }),
  });
$("restart").onclick = () =>
  showDialog({
    title: "Open a fresh case file?",
    paragraphs: [
      "This clears the questions, hints, and completion status for this puzzle only.",
    ],
    confirm: "Start again",
    cancel: true,
    onConfirm: () => {
      progress[active.id] = freshProgress();
      selectPuzzle(active.id);
    },
  });
$("next").onclick = () => {
  const index = puzzles.indexOf(active);
  const ordered = [...puzzles.slice(index + 1), ...puzzles.slice(0, index + 1)];
  selectPuzzle((ordered.find((p) => !progress[p.id]?.done) || ordered[0]).id, {
    scroll: true,
  });
};
applyTheme(theme);
fetch("/api/puzzles")
  .then((r) => {
    if (!r.ok) throw new Error();
    return r.json();
  })
  .then((data) => {
    puzzles = data.puzzles;
    mode = data.mode;
    selectPuzzle(initialParams.get("puzzle") || read("lateral-active"));
    if (!storageAvailable)
      $("saved-indicator").textContent = "Progress lasts for this visit only";
  })
  .catch(() => {
    $("error").textContent =
      "Could not load the puzzle library. Refresh to try again.";
    $("host-status").textContent = "Host unavailable";
    $("breadcrumb").textContent = "Connection interrupted";
  });
