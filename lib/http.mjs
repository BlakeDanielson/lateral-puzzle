import { GameError } from "./game-service.mjs";
export const send = (res, status, data) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.statusCode = status;
  res.end(JSON.stringify(data));
};
export async function bodyOf(req) {
  if (req.body !== undefined) {
    const text =
      typeof req.body === "string" ? req.body : JSON.stringify(req.body);
    if (text.length > 12000) throw new GameError(413, "Request too large.");
    try {
      return JSON.parse(text);
    } catch {
      throw new GameError(400, "Invalid request.");
    }
  }
  let text = "";
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 12000) throw new GameError(413, "Request too large.");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new GameError(400, "Invalid request.");
  }
}
const limits = new Map();
export function checkRequest(req) {
  if (req.method !== "POST")
    throw new GameError(405, "Use POST for game actions.");
  if (req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.headers.host)
        throw new Error();
    } catch {
      throw new GameError(403, "Origin not allowed.");
    }
  }
}
export function limitAi(req) {
  const ip = process.env.VERCEL
    ? req.headers["x-vercel-forwarded-for"] ||
      req.socket?.remoteAddress ||
      "unknown"
    : req.socket?.remoteAddress || "local";
  const now = Date.now();
  let entry = limits.get(ip);
  if (!entry || now - entry.start > 60000) {
    entry = { start: now, count: 0 };
    limits.set(ip, entry);
  }
  if (++entry.count > 15)
    throw new GameError(429, "Give your host a moment. Try again in a minute.");
  if (limits.size > 10000)
    for (const [key, value] of limits)
      if (now - value.start > 60000) limits.delete(key);
}
export function failure(res, error) {
  send(res, error instanceof GameError ? error.status : 503, {
    error:
      error instanceof GameError
        ? error.message
        : "The host could not answer. Your question is safe; please try again.",
  });
}
