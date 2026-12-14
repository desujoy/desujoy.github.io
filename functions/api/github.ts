import { shapeContributions } from "../../src/lib/github";

const QUERY = `query { user(login:"desujoy") { contributionsCollection { contributionCalendar { weeks { contributionDays { date contributionCount } } } } } }`;
const WEEKS = 26;

export async function onRequestGet(context: { env: { GITHUB_TOKEN?: string } }): Promise<Response> {
  const token = context.env.GITHUB_TOKEN;
  if (!token) return new Response("GitHub token not configured", { status: 503 });
  try {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "User-Agent": "sujoyde-portfolio" },
      body: JSON.stringify({ query: QUERY }),
    });
    if (!res.ok) return new Response("GitHub error", { status: 503 });
    const days = shapeContributions(await res.json()).slice(-WEEKS * 7);
    if (days.length === 0) return new Response("No contribution data", { status: 503 });
    return Response.json(days, { headers: { "Cache-Control": "public, max-age=3600" } });
  } catch {
    return new Response("GitHub unreachable", { status: 503 });
  }
}
