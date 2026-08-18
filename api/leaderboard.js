"use strict";

/*
 * Funkcja serverless tablicy wyników.
 *
 * GET  /api/leaderboard  -> { configured: boolean, scores: [{name, score, total}] }
 * POST /api/leaderboard  -> zapisuje { name, score, total }
 *
 * Dane trzymane są w Redisie (Vercel KV / Upstash) przez REST API. Dane dostępowe
 * czytane są WYŁĄCZNIE ze zmiennych środowiskowych, które Vercel wstrzykuje po
 * podłączeniu bazy KV do projektu — nigdy nie trafiają do przeglądarki ani do repo.
 * Gdy baza nie jest podłączona, funkcja odpowiada { configured: false }, więc sam
 * quiz działa dalej, a interfejs pokazuje stosowny komunikat.
 */

const KEY = "quiz:polska-grzecznosc:scores";
const MAX_STORED = 5000; // ograniczenie rozmiaru listy w bazie
const MAX_RETURNED = 200;

/* Wykrywa dane dostępowe do Redisa w różnych wariantach nazw zmiennych. */
function getKv() {
  const env = process.env;
  const pairs = [
    ["KV_REST_API_URL", "KV_REST_API_TOKEN"],
    ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"],
    ["REDIS_REST_API_URL", "REDIS_REST_API_TOKEN"],
  ];
  for (const [u, t] of pairs) {
    if (env[u] && env[t]) return { url: env[u].replace(/\/$/, ""), token: env[t] };
  }
  // Ogólne wyszukiwanie pary URL/TOKEN o wspólnym prefiksie.
  for (const key of Object.keys(env)) {
    const m = key.match(/^(.*)(REST_API_URL|REDIS_REST_URL)$/);
    if (m && env[key]) {
      const prefix = m[1];
      const tokenKey = Object.keys(env).find(
        (k) => k.startsWith(prefix) && /TOKEN$/.test(k) && env[k]
      );
      if (tokenKey) return { url: env[key].replace(/\/$/, ""), token: env[tokenKey] };
    }
  }
  return null;
}

async function redis(kv, command) {
  const res = await fetch(kv.url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + kv.token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error("Redis HTTP " + res.status + " " + txt.slice(0, 200));
  }
  const data = await res.json();
  return data.result;
}

function sanitizeName(raw) {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, "") // znaki sterujące
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
}

function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string" && req.body.length) {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return {};
}

/* Najlepszy wynik na osobę; sortowanie malejąco, remis rozstrzyga wcześniejszy czas. */
function aggregate(rawList) {
  const best = new Map();
  for (const item of rawList) {
    let e;
    try { e = typeof item === "string" ? JSON.parse(item) : item; } catch { continue; }
    if (!e || typeof e.name !== "string") continue;
    const name = sanitizeName(e.name);
    if (!name) continue;
    const score = Math.max(0, Math.min(1000, Math.round(Number(e.score) || 0)));
    const total = Math.max(1, Math.min(1000, Math.round(Number(e.total) || 15)));
    const ts = Number(e.ts) || 0;
    const key = name.toLocaleLowerCase("pl");
    const prev = best.get(key);
    if (!prev || score > prev.score || (score === prev.score && ts < prev.ts)) {
      best.set(key, { name, score, total, ts });
    }
  }
  return Array.from(best.values())
    .sort((a, b) => b.score - a.score || a.ts - b.ts)
    .slice(0, MAX_RETURNED)
    .map(({ name, score, total }) => ({ name, score, total }));
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const kv = getKv();

  if (req.method === "GET") {
    if (!kv) return res.status(200).json({ configured: false, scores: [] });
    try {
      const raw = (await redis(kv, ["LRANGE", KEY, "0", "-1"])) || [];
      return res.status(200).json({ configured: true, scores: aggregate(raw) });
    } catch (err) {
      return res.status(200).json({ configured: true, scores: [], error: "read_failed" });
    }
  }

  if (req.method === "POST") {
    if (!kv) return res.status(200).json({ configured: false });
    const body = readBody(req);
    const name = sanitizeName(body.name);
    const total = Math.max(1, Math.min(100, Math.round(Number(body.total) || 15)));
    const score = Math.max(0, Math.min(total, Math.round(Number(body.score))));
    if (!name || !Number.isFinite(score)) {
      return res.status(400).json({ configured: true, ok: false, error: "invalid_input" });
    }
    const entry = { name, score, total, ts: Date.now() };
    try {
      await redis(kv, ["RPUSH", KEY, JSON.stringify(entry)]);
      // ogranicz rozmiar listy, zostawiając ostatnie MAX_STORED wpisów
      await redis(kv, ["LTRIM", KEY, String(-MAX_STORED), "-1"]);
      return res.status(200).json({ configured: true, ok: true });
    } catch (err) {
      return res.status(500).json({ configured: true, ok: false, error: "write_failed" });
    }
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "method_not_allowed" });
};
