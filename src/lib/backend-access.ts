import type { SupabaseClient } from "@supabase/supabase-js";

export type BackendAccess =
  "allowed" | "signed-out" | "password-required" | "forbidden" | "unavailable";

// Verify the caller with Auth, then read their current protected database role.
// User-editable metadata, browser state, and cached JWT role claims are ignored.
export async function getBackendAccess(
  db: SupabaseClient,
): Promise<BackendAccess> {
  try {
    const { data, error } = await db.auth.getUser();
    if (error || !data.user) return "signed-out";
    if (data.user.app_metadata.password_change_required === true)
      return "password-required";
    const profile = await db
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profile.error) return "unavailable";
    return profile.data?.role === "administrator" ? "allowed" : "forbidden";
  } catch {
    return "unavailable";
  }
}
