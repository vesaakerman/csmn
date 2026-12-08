"use client";
import { createBrowserClient } from "@supabase/ssr";
export const isDemo = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
export const isConfigured = !!(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
);
let client: ReturnType<typeof createBrowserClient> | null = null;
export function supabase() {
  if (!isConfigured)
    throw new Error(
      "Member services are not configured. Follow the setup guide.",
    );
  return (client ??= createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  ));
}
