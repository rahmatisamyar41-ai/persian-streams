/**
 * Persian Streams - Cloudflare Workers (Static Assets + API routes)
 * No Cloudflare Pages Functions are used by this project.
 */
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "x-content-type-options": "nosniff", ...headers },
});

async function handleTmdb(request, env) {
  if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405, { allow: "GET" });
  const incoming = new URL(request.url);
  const path = incoming.searchParams.get("path") || "";
  const allowedRoots = new Set(["movie", "tv", "person", "search", "discover", "trending", "collection", "find", "genre", "configuration"]);
  const clean = path.replace(/^\/+/, "");
  const root = clean.split("/")[0];
  if (!clean || clean.includes("..") || !allowedRoots.has(root) || !/^[a-zA-Z0-9_/-]+$/.test(clean)) return json({ error: "invalid_tmdb_path" }, 400);
  if (!env.TMDB_API_READ_TOKEN) return json({ error: "tmdb_not_configured" }, 503);
  const query = new URLSearchParams();
  incoming.searchParams.forEach((value, key) => {
    if (key !== "path" && key !== "api_key" && key.length <= 64 && value.length <= 2048) query.set(key, value);
  });
  const target = new URL(`https://api.themoviedb.org/3/${clean}`);
  target.search = query.toString();
  const cacheKey = new Request(`${incoming.origin}/__tmdb_api_cache/${clean}?${query}`);
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached;
  let upstream;
  try { upstream = await fetch(target, { headers: { authorization: `Bearer ${env.TMDB_API_READ_TOKEN}`, accept: "application/json" } }); }
  catch { return json({ error: "tmdb_unavailable" }, 502); }
  if (!upstream.ok) return json({ error: "tmdb_error", status: upstream.status }, upstream.status === 404 ? 404 : 502);
  const data = await upstream.json().catch(() => null);
  if (!data || typeof data !== "object") return json({ error: "invalid_tmdb_response" }, 502);
  const result = json(data, 200, { "cache-control": "public, max-age=300", "access-control-allow-origin": incoming.origin });
  await cache.put(cacheKey, result.clone()).catch(() => {});
  return result;
}

async function handleReviews(request, env) {
  if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405, { allow: "GET" });
  const url = new URL(request.url);
  const type = url.searchParams.get("type");
  const id = url.searchParams.get("id");
  const page = Number(url.searchParams.get("page") || 1);
  if (!["movie", "tv"].includes(type) || !/^\d{1,12}$/.test(id || "") || !Number.isInteger(page) || page < 1 || page > 1000) return json({ error: "invalid_parameters" }, 400);
  if (!env.TMDB_API_READ_TOKEN && !env.TMDB_API_KEY) return json({ error: "tmdb_not_configured" }, 503);
  const cacheKey = new Request(`${url.origin}/__tmdb_reviews_cache/${type}/${id}/${page}`);
  const cache = caches.default;
  const cached = await cache.match(cacheKey);
  if (cached) return cached;
  // Reviews are user-authored: do not send a language filter.
  const upstreamUrl = new URL(`https://api.themoviedb.org/3/${type}/${id}/reviews`);
  upstreamUrl.searchParams.set("page", String(page));
  if (env.TMDB_API_KEY) upstreamUrl.searchParams.set("api_key", env.TMDB_API_KEY);
  const headers = { accept: "application/json" };
  if (env.TMDB_API_READ_TOKEN) headers.authorization = `Bearer ${env.TMDB_API_READ_TOKEN}`;
  let response;
  try { response = await fetch(upstreamUrl, { headers }); }
  catch { return json({ error: "tmdb_unavailable" }, 502); }
  if (!response.ok) return json({ error: "tmdb_error", status: response.status }, response.status === 404 ? 404 : 502);
  const data = await response.json().catch(() => null);
  if (!data || !Array.isArray(data.results) || !Number.isFinite(Number(data.total_pages))) return json({ error: "invalid_tmdb_response" }, 502);
  const result = json(data, 200, { "cache-control": "public, max-age=900", "access-control-allow-origin": url.origin });
  await cache.put(cacheKey, result.clone()).catch(() => {});
  return result;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/tmdb") return handleTmdb(request, env);
    if (url.pathname === "/api/tmdb-reviews") return handleReviews(request, env);
    return env.ASSETS.fetch(request);
  }
};
