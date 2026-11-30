import { playGame, validateInput } from "../lib/game-service.mjs";
import { send, bodyOf, checkRequest, limitAi, failure } from "../lib/http.mjs";
export default async function handler(req, res) {
  try {
    checkRequest(req);
    const input = await bodyOf(req);
    validateInput(input);
    if (process.env.OPENAI_API_KEY && ["ask", "guess"].includes(input.action))
      limitAi(req);
    send(res, 200, await playGame(input));
  } catch (error) {
    failure(res, error);
  }
}
