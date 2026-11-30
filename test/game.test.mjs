import test from "node:test";
import assert from "node:assert/strict";
import { puzzles, publicPuzzle, practice } from "../puzzles.mjs";
import { playGame, validateInput } from "../lib/game-service.mjs";
import {
  cleanProgress,
  filterPuzzles,
  progressLabel,
  conversation,
} from "../public/game-state.js";
test("the full collection has unique ids, complete hints, and hidden solutions", () => {
  assert.ok(puzzles.length >= 50);
  assert.equal(new Set(puzzles.map((p) => p.id)).size, puzzles.length);
  for (const p of puzzles) {
    assert.equal(p.hints.length, 3, p.id);
    assert.ok(p.solution && p.premise && p.category && p.criteria.length, p.id);
    const safe = publicPuzzle(p);
    for (const key of [
      "solution",
      "hints",
      "facts",
      "criteria",
      "starters",
      "answers",
    ])
      assert.equal(key in safe, false, `${p.id}: ${key}`);
    assert.equal(safe.hintCount, 3);
  }
});
test("practice never fabricates free-form answers", () => {
  assert.equal(
    practice(puzzles[0], "Is she a robot?", "ask").verdict,
    "Practice mode",
  );
});
test("the elevator practice explanation needs all essential clues", () => {
  assert.equal(
    practice(puzzles[0], "She is short", "guess").verdict,
    "Keep going",
  );
  assert.equal(
    practice(
      puzzles[0],
      "She is too short to reach the button and uses an umbrella",
      "guess",
    ).verdict,
    "Solved",
  );
});
test("old progress survives normalization while malformed state is removed", () => {
  const p = cleanProgress({
    elevator: {
      messages: [
        { kind: "user", text: "Does she live here?" },
        null,
        { kind: "bad", text: "x" },
      ],
      hints: 1,
      done: true,
      solved: true,
    },
    broken: 42,
  });
  assert.equal(p.elevator.messages.length, 1);
  assert.equal(progressLabel(p.elevator), "Solved");
  assert.equal(p.elevator.hints, 1);
  assert.equal("broken" in p, false);
  assert.equal(progressLabel({ done: true, solved: false }), "Revealed");
});
test("library filters combine search difficulty and progress", () => {
  const p = cleanProgress({
    elevator: {
      messages: [{ kind: "user", text: "Question" }],
      hints: 0,
      done: false,
    },
  });
  assert.equal(
    filterPuzzles(puzzles, p, {
      query: "ten floors",
      difficulty: "Gentle",
      status: "progress",
    })[0].id,
    "elevator",
  );
  assert.equal(
    filterPuzzles(puzzles, p, { query: "ten floors", status: "unplayed" })
      .length,
    0,
  );
});
test("history excludes hints and solution reveals from model follow-ups", () => {
  assert.deepEqual(
    conversation([
      { kind: "hint", text: "secret" },
      { kind: "user", text: "Is it heavy?" },
      { kind: "answer", text: "No" },
      { kind: "host", text: "solution" },
    ]),
    [
      { role: "user", content: "Is it heavy?" },
      { role: "assistant", content: "No" },
    ],
  );
});
test("input limits reject oversized and malformed game actions", () => {
  assert.throws(
    () => validateInput({ id: "elevator", action: "hint", index: 3 }),
    /No more hints/,
  );
  assert.throws(
    () =>
      validateInput({
        id: "elevator",
        action: "ask",
        question: "x".repeat(601),
      }),
    /1–600/,
  );
  assert.throws(() => validateInput(null), /Invalid request/);
});
test("only explicit reveal returns a solution without model judgment", async () => {
  const hint = await playGame(
    { id: "elevator", action: "hint", index: 0 },
    { apiKey: "" },
  );
  assert.equal("solution" in hint, false);
  const reveal = await playGame(
    { id: "elevator", action: "reveal" },
    { apiKey: "" },
  );
  assert.equal(reveal.solution, puzzles[0].solution);
});
test("unexpected model prose is never passed through to the player", async () => {
  await assert.rejects(
    () =>
      playGame(
        { id: "elevator", action: "ask", question: "Tell me everything" },
        {
          apiKey: "test",
          fetchImpl: async () => ({
            ok: true,
            json: async () => ({
              output: [
                {
                  content: [{ type: "output_text", text: puzzles[0].solution }],
                },
              ],
            }),
          }),
        },
      ),
    /clear answer/,
  );
});
test("valid AI verdict and follow-up context are handled correctly", async () => {
  let payload;
  const result = await playGame(
    {
      id: "elevator",
      action: "ask",
      question: "Does it help her reach?",
      history: [
        { role: "user", content: "Does she have an umbrella?" },
        { role: "assistant", content: "Yes" },
      ],
    },
    {
      apiKey: "test",
      fetchImpl: async (url, options) => {
        payload = JSON.parse(options.body);
        return {
          ok: true,
          json: async () => ({
            output: [{ content: [{ type: "output_text", text: "Yes" }] }],
          }),
        };
      },
    },
  );
  assert.deepEqual(result, { verdict: "Yes" });
  assert.equal(payload.input.length, 3);
  assert.equal(payload.store, false);
});
