"use client";
import { useState } from "react";
import type { CommunityEvent } from "@/lib/types";
import { useCommunity } from "@/lib/community-store";
import { isDemo } from "@/lib/supabase";
import { dayLabel } from "@/lib/utils";
import { Confirm, Field, Modal } from "./ui";

export function EventRegistrationForm({ event, joined, initialDietaryNeeds, onClose }: {
  event: CommunityEvent;
  joined: boolean;
  initialDietaryNeeds: string;
  onClose: () => void;
}) {
  const { act, busy, error } = useCommunity();
  const [dietaryNeeds, setDietaryNeeds] = useState(initialDietaryNeeds);
  const [cancelling, setCancelling] = useState(false);
  // Previously supplied answers remain editable if the organiser turns the question off.
  const askDietary = event.askDietaryNeeds || (joined && !!initialDietaryNeeds);
  if (joined && (cancelling || !askDietary)) return <Confirm
    title="Cancel your registration?"
    body="You can register again if your plans change."
    busy={busy}
    onClose={() => cancelling ? setCancelling(false) : onClose()}
    onConfirm={async () => {
      if (await act("register", { id: event.id }, "Registration cancelled")) onClose();
    }}
  />;
  return <Modal title={joined ? `Your registration · ${event.title}` : `Join ${event.title}?`} onClose={onClose}>
    <p>{dayLabel(event.startsAt)} · {event.location}</p>
    <p>{isDemo ? "This is a demo registration; no organiser will be notified." : "Your registration will be saved to your account."}</p>
    <form onSubmit={async (e) => {
      e.preventDefault();
      if (await act(joined ? "registrationDetails" : "register", {
        id: event.id, ...(askDietary ? { dietaryNeeds } : {}),
      }, joined ? "Registration updated" : "You’re registered")) onClose();
    }}>
      {askDietary && <Field label="Dietary needs (optional)" hint="Let us know about allergies or dietary preferences. Only you and the administrators can see this answer. Leave blank if you have none.">
        <textarea rows={3} maxLength={1000} value={dietaryNeeds} disabled={busy}
          placeholder="For example: vegetarian, gluten-free, or a nut allergy"
          onChange={(e) => setDietaryNeeds(e.target.value)} />
      </Field>}
      {error && <p role="alert">{error}</p>}
      <div className="form-actions">
        {joined && <button type="button" className="button registration-cancel" disabled={busy} onClick={() => setCancelling(true)}>Cancel registration</button>}
        <button type="button" className="button" disabled={busy} onClick={onClose}>{joined ? "Close" : "Go back"}</button>
        <button type="submit" className="button primary" disabled={busy}>{busy ? "Saving…" : joined ? "Save changes" : "Confirm registration"}</button>
      </div>
    </form>
  </Modal>;
}
