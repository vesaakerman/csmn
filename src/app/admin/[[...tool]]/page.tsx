import Link from "next/link";
import { redirect } from "next/navigation";
import { serverSupabase } from "@/lib/supabase-server";
import { getBackendAccess } from "@/lib/backend-access";
import Studio from "./studio";

export const dynamic = "force-dynamic";

export default async function Admin() {
  const db = await serverSupabase();
  const access =
    process.env.NEXT_PUBLIC_DEMO_MODE === "true"
      ? "forbidden"
      : db
        ? await getBackendAccess(db)
        : "unavailable";
  if (access === "signed-out") redirect("/login");
  if (access === "password-required") redirect("/change-password");
  if (access === "allowed") return <Studio />;
  return (
    <main className="standalone">
      <h1>
        {access === "unavailable"
          ? "Backend access unavailable"
          : "Administrator access required"}
      </h1>
      <p>
        {access === "unavailable"
          ? "We couldn’t verify your access. Please try again or contact the project owner."
          : "The content backend is available to CSMN administrators. Contact the project owner if you need access."}
      </p>
      <Link className="button" href="/">
        Back to the community
      </Link>
    </main>
  );
}
