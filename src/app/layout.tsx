import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "CSMN · A place to belong",
  description:
    "Connect, grow, and share life. Chinese Student Ministry Netherlands.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
