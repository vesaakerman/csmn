"use client";
import { useEffect, useState } from "react";
import { Download, RefreshCw, Users } from "lucide-react";
import type { CommunityEvent } from "@/lib/types";
import type { EventRegistrations } from "@/lib/event-attendees";
import { Modal } from "./ui";

export function EventRegistrationList({ event, revision }: { event: CommunityEvent; revision: string }) {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  const [data, setData] = useState<EventRegistrations | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const endpoint = `/api/event-registrations?event=${encodeURIComponent(event.id)}`;
  useEffect(() => {
    const controller = new AbortController();
    setError(""); setData(null); setLoading(true);
    fetch(endpoint + (open ? "" : "&summary=1"), { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load registrations.");
        if (!controller.signal.aborted) { setCount(result.total); if (open) setData(result); }
      })
      .catch((cause) => { if (!controller.signal.aborted) { setError(cause.message); setCount(null); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [endpoint, open, refresh, revision]);

  async function download() {
    setExporting(true); setError("");
    try {
      const response = await fetch(endpoint + "&format=csv", { cache: "no-store" });
      if (!response.ok) { const result = await response.json(); throw new Error(result.error || "Download failed."); }
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url; link.download = `event-${event.id}-registrations.csv`;
      link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Download failed."); }
    finally { setExporting(false); }
  }
  const showDietaryNeeds = event.askDietaryNeeds || data?.attendees.some((person) => person.dietary_needs);
  return <>
    <button className="button full-width event-registration-button" onClick={() => setOpen(true)}>
      <Users size={17} /> View registrations{count !== null ? ` (${count})` : ""}
    </button>
    {open && <Modal wide title={`Registrations · ${event.title}`} onClose={() => setOpen(false)}>
      <div className="registration-actions">
        <strong>{data ? `${data.total} ${data.total === 1 ? "registration" : "registrations"}` : "Attendees"}</strong>
        <button className="button" disabled={loading} onClick={() => setRefresh((n) => n + 1)}><RefreshCw size={16} /> Refresh</button>
        <button className="button" disabled={loading || exporting || !data} onClick={download}><Download size={16} /> {exporting ? "Downloading…" : "Download CSV"}</button>
      </div>
      <p>{new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Amsterdam" }).format(new Date(event.startsAt))} · {event.location}</p>
      {error && <p role="alert">{error}</p>}
      {loading && <p role="status">Loading registrations…</p>}
      {data && (data.attendees.length ? <div className="registration-table-wrap" role="region" aria-label="Event registrations" tabIndex={0}><table className="registration-table">
        <thead><tr><th>Name</th><th>Email</th>{showDietaryNeeds && <th>Dietary needs</th>}<th>Registered</th></tr></thead>
        <tbody>{data.attendees.map((person) => <tr key={person.user_id}>
          <td>{`${person.first_name} ${person.last_name}`.trim() || "Name not provided"}</td>
          <td>{person.email || "—"}</td>
          {showDietaryNeeds && <td className="registration-dietary">{person.dietary_needs || "Not specified"}</td>}
          <td>{new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Amsterdam" }).format(new Date(person.registered_at))}</td>
        </tr>)}</tbody>
      </table></div> : <p>No one has registered for this event yet.</p>)}
    </Modal>}
  </>;
}
