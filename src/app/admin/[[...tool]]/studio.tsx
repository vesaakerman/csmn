"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import config from "../../../../sanity.config";
const SanityStudio = dynamic(() => import("sanity").then((m) => m.Studio), {
  ssr: false,
  loading: () => <p style={{ padding: 30 }}>Loading the content studio…</p>,
});
export default function Studio() {
  if (!process.env.NEXT_PUBLIC_SANITY_PROJECT_ID)
    return (
      <main className="standalone">
        <h1>CSMN Content Studio</h1>
        <p>
          Connect the Sanity project using the setup guide to manage songs,
          studies, and events here.
        </p>
        <Link className="button" href="/">
          Back to the community
        </Link>
      </main>
    );
  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <SanityStudio config={config} />
    </div>
  );
}
