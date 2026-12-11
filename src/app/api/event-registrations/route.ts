import { serverSupabase } from "@/lib/supabase-server";
import { getBackendAccess } from "@/lib/backend-access";
import { registrationsCsv, type EventRegistrations } from "@/lib/event-attendees";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", Vary: "Cookie", "X-Content-Type-Options": "nosniff" };
const failure = (message: string, status: number) => Response.json({ error: message }, { status, headers });

export async function GET(request: Request) {
  const db = await serverSupabase();
  if (!db || process.env.NEXT_PUBLIC_DEMO_MODE === "true") return failure("Registration lists are unavailable.", 503);
  const access = await getBackendAccess(db);
  if (access === "signed-out") return failure("Please sign in again.", 401);
  if (access === "unavailable") return failure("We couldn’t verify your access. Please try again.", 503);
  if (access !== "allowed") return failure("Administrator access is required.", 403);
  const url = new URL(request.url);
  const eventId = url.searchParams.get("event") || "";
  if (!/^[a-zA-Z0-9_.-]{1,200}$/.test(eventId)) return failure("Invalid event.", 400);
  const csv = url.searchParams.get("format") === "csv";
  const details = csv || url.searchParams.get("summary") !== "1";
  const { data, error } = await db.rpc("admin_event_registrations", { p_event_id: eventId, p_details: details });
  if (error) {
    if (error.code === "42501") return failure("Administrator access is required.", 403);
    if (["PGRST202", "42883"].includes(error.code)) return failure("Registration-list setup is not complete. Ask the project owner to apply the event attendees migration.", 503);
    return failure("Registrations could not be loaded. Please try again.", 503);
  }
  const result = data as EventRegistrations;
  if (!result || !Array.isArray(result.attendees)) return failure("Registrations could not be loaded.", 503);
  if (csv) return new Response(registrationsCsv(result.attendees), { headers: {
    ...headers, "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": `attachment; filename="event-${eventId}-registrations.csv"`,
  } });
  return Response.json(result, { headers });
}
