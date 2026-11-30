import http from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import puzzleHandler from "./api/puzzles.js";
import accountHandler from "./api/account.js";
import playHandler from "./api/play.js";
import { send } from "./lib/http.mjs";
const files = {
  "/pricing":"pricing.html",
  "/how-it-works":"how-it-works.html",
  "/about":"about.html",
  "/favicon.svg":"favicon.svg",
  "/robots.txt":"robots.txt",
  "/sitemap.xml":"sitemap.xml",
  "/privacy": "privacy.html",
  "/terms": "terms.html",
  "/support": "support.html",
  "/account": "account.html",
  "/account.css": "account.css",
  "/account.bundle.js": "account.bundle.js",
  "/facilitators.css": "facilitators.css",
  "/for-facilitators": "for-facilitators.html",
  "/session-empty-parcel": "session-empty-parcel.html",
  "/session-airlock": "session-airlock.html",
  "/session-safe-crash": "session-safe-crash.html",
  "/": "index.html",
  "/game.css": "game.css",
  "/game.js": "game.js",
  "/game-state.js": "game-state.js",
  "/mockups": "mockups.html",
  "/mockups.css": "mockups.css",
  "/mockups.js": "mockups.js",
  "/classic": "classic.html",
  "/style.css": "style.css",
  "/app.js": "app.js",
};
http
  .createServer(async (req, res) => {
    try {
      const path = new URL(req.url, "http://localhost").pathname;
      if (path === "/api/account") return await accountHandler(req,res);
      if (path === "/api/puzzles") return puzzleHandler(req, res);
      if (path === "/api/play") return await playHandler(req, res);
      if (req.method !== "GET") return send(res, 405, {error:"Use GET."});
      const notFound=!files[path];
      const name = files[path] || "404.html";
      const data = await readFile(
        fileURLToPath(new URL(`./public/${name}`, import.meta.url)),
      );
      res.writeHead(notFound?404:200, {
        "Content-Type": name.endsWith(".svg")?"image/svg+xml":name.endsWith(".xml")?"application/xml":name.endsWith(".txt")?"text/plain":name.endsWith(".css")
          ? "text/css"
          : name.endsWith(".js")
            ? "text/javascript"
            : "text/html",
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy":
          "default-src 'self'; style-src 'self'; script-src 'self'; connect-src 'self' https://fnsbgtemfbpdzhikxwed.supabase.co; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'",
      });
      res.end(data);
    } catch {
      send(res, 500, { error: "Could not load this page." });
    }
  })
  .listen(Number(process.env.PORT || 8787), "127.0.0.1", () =>
    console.log(
      `Lateral is ready at http://localhost:${process.env.PORT || 8787}`,
    ),
  );
