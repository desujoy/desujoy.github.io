import { parseWeather } from "../../src/lib/weather";

// Current conditions at the map centre (city level, the same public coordinates as the map) from Open-Meteo.
// Proxied so visitors' browsers never contact the weather service, and so one request serves everyone for 10 minutes.
const URL_ = "https://api.open-meteo.com/v1/forecast?latitude=22.65&longitude=88.34&current=temperature_2m,weather_code,is_day&timezone=auto";

export async function onRequestGet(): Promise<Response> {
  try {
    const res = await fetch(URL_, { headers: { "User-Agent": "sujoyde-portfolio" }, signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`weather ${res.status}`);
    const weather = parseWeather(await res.json());
    if (!weather) throw new Error("unusable reading");
    return Response.json(weather, { headers: { "Cache-Control": "public, max-age=600" } });
  } catch {
    return new Response("Weather unavailable", { status: 503 });
  }
}
