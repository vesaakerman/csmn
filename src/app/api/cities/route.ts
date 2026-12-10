import { cityLocations } from "@/lib/cities";

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim() || "";
  if ([...query].length < 2 || query.length > 120)
    return Response.json(
      { error: "Enter a city name between 2 and 120 characters." },
      { status: 400 },
    );
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", "20");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");
  try {
    // Only the city search is forwarded, never member identity or coordinates.
    const response = await fetch(url, {
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error("City lookup unavailable");
    const data = await response.json();
    if (data?.error) throw new Error("City lookup failed");
    return Response.json({ cities: cityLocations(data) });
  } catch {
    return Response.json(
      {
        error:
          "City search is temporarily unavailable. Please try again. Your existing map pin has not changed.",
      },
      { status: 503 },
    );
  }
}
