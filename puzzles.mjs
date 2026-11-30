import data from "./data/puzzles.json" with { type: "json" };
export const puzzles = data;
export const publicPuzzle = (p) => ({
  id: p.id,
  title: p.title,
  difficulty: p.difficulty,
  minutes: p.minutes,
  theme: p.theme,
  category: p.category,
  contentKind: p.contentKind,
  premise: p.premise,
  hintCount: p.hints.length,
});
export function practice(p, question, action) {
  if (action !== "guess") return { verdict: "Practice mode" };
  const q = question.toLowerCase().trim();
  return {
    verdict: p.criteria.every((group) => group.some((word) => q.includes(word)))
      ? "Solved"
      : "Keep going",
  };
}
