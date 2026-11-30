import { puzzles, publicPuzzle } from "../puzzles.mjs";
import { send } from "../lib/http.mjs";
export default function handler(req, res) {
  if (req.method !== "GET")
    return send(res, 405, { error: "Use GET to load puzzles." });
  return send(res, 200, {
    mode: process.env.OPENAI_API_KEY ? "ai" : "practice",
    puzzles: puzzles.map(publicPuzzle),
  });
}
