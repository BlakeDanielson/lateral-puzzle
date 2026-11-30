// The existing saved-game shape is preserved so earlier play survives the redesign.
export function cleanProgress(raw) {
  const result = Object.create(null);
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return result;
  for (const [id, value] of Object.entries(raw)) {
    if (!value || typeof value !== "object" || !Array.isArray(value.messages))
      continue;
    const messages = value.messages
      .filter(
        (m) =>
          m &&
          ["user", "answer", "hint", "host"].includes(m.kind) &&
          typeof m.text === "string",
      )
      .map((m) => ({ kind: m.kind, text: m.text.slice(0, 3000) }));
    result[id] = {
      messages,
      hints: Number.isInteger(value.hints)
        ? Math.min(3, Math.max(0, value.hints))
        : 0,
      done: value.done === true,
      solved: value.done === true && value.solved === true,
      draft: typeof value.draft === "string" ? value.draft.slice(0, 600) : "",
    };
  }
  return result;
}
export function freshProgress() {
  return { messages: [], hints: 0, done: false, solved: false, draft: "" };
}
export function progressLabel(s) {
  return s?.done
    ? s.solved
      ? "Solved"
      : "Revealed"
    : s?.messages?.length
      ? "In progress"
      : "Not started";
}
export function conversation(messages) {
  return messages
    .filter((m) => m.kind === "user" || m.kind === "answer")
    .slice(-12)
    .map((m) => ({
      role: m.kind === "user" ? "user" : "assistant",
      content: m.text.slice(0, 600),
    }));
}
export function filterPuzzles(
  puzzles,
  progress,
  { query = "", difficulty = "all", status = "all" } = {},
) {
  const term = query.toLowerCase().trim();
  return puzzles.filter(
    (p) =>
      (!term ||
        `${p.title} ${p.category} ${p.premise}`.toLowerCase().includes(term)) &&
      (difficulty === "all" || p.difficulty === difficulty) &&
      (status === "all" ||
        (status === "unplayed" && !progress[p.id]?.messages?.length) ||
        (status === "progress" &&
          !progress[p.id]?.done &&
          progress[p.id]?.messages?.length) ||
        (status === "solved" && progress[p.id]?.solved)),
  );
}
