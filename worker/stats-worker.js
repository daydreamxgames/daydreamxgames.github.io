// Tenfold live stats. Runs on Cloudflare Workers (free plan), pasted into the Worker "tenfold-stats".
// Returns the same shape as data/stats.json, straight from Roblox's public APIs, at most ~5 minutes old.
// The game list is read from the site's data/games.json, so a new game needs no change here.
// No keys or secrets are used. If this Worker is down, the site falls back to data/stats.json.
const GAMES_URL = "https://tenfoldstudio.win/data/games.json";
const ORIGIN = "https://tenfoldstudio.win";
const TTL = 300; // seconds

let saved = null; // last good answer, kept while this Worker instance lives

async function get(url) {
  const r = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": "tenfold-site-stats/1.0" },
    cf: { cacheEverything: true, cacheTtlByStatus: { "200-299": TTL, "300-599": 0 } }
  });
  if (!r.ok) throw new Error(new URL(url).hostname + " answered " + r.status);
  return r.json();
}

async function build() {
  const ids = Object.keys(await get(GAMES_URL)).filter(id => /^\d+$/.test(id));
  const q = ids.join(",");
  const [games, votes] = await Promise.all([
    get("https://games.roblox.com/v1/games?universeIds=" + q),
    get("https://games.roblox.com/v1/games/votes?universeIds=" + q)
  ]);
  const byVote = Object.fromEntries(votes.data.map(v => [v.id, v]));
  const out = { updatedAt: new Date().toISOString().slice(0, 19) + "Z", games: {} };
  for (const g of games.data) {
    const v = byVote[g.id] || {};
    out.games[g.id] = {
      visits: Number(g.visits) || 0,
      favorites: Number(g.favoritedCount) || 0,
      playing: Number(g.playing) || 0,
      upVotes: Number(v.upVotes) || 0,
      downVotes: Number(v.downVotes) || 0
    };
  }
  if (Object.keys(out.games).length < ids.length / 2) throw new Error("Roblox returned too few games");
  return out;
}

export default {
  async fetch(request) {
    const headers = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": ORIGIN,
      "Cache-Control": "public, max-age=60",
      "X-Content-Type-Options": "nosniff"
    };
    if (request.method !== "GET") return new Response('{"error":"GET only"}', { status: 405, headers });
    try {
      if (!saved || Date.now() - saved.at > TTL * 1000) saved = { at: Date.now(), body: JSON.stringify(await build()) };
      return new Response(saved.body, { headers });
    } catch (e) {
      // no stale numbers here: an error makes the site use its own backup file
      return new Response(JSON.stringify({ error: String(e.message) }), { status: 502, headers: { ...headers, "Cache-Control": "no-store" } });
    }
  }
};
