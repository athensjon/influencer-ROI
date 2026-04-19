import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Influencer ROI",
  description: "Track posts, deals, and pitches for your influencer business.",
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
