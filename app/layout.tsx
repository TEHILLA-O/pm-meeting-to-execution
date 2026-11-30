import type { Metadata } from "next";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/500.css";
import "@fontsource/figtree/600.css";
import "@fontsource/fraunces/500.css";
import "@fontsource/fraunces/600.css";
import { Shell } from "@/components/shell";
import { siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: siteUrl(),
  title: {
    default: "Meeting to Execution",
    template: "%s · Meeting to Execution",
  },
  description: "Turn a meeting transcript into owners, dates, tasks, and follow up drafts you approve.",
  applicationName: "Meeting to Execution",
  openGraph: {
    title: "Meeting to Execution",
    description: "Turn a meeting transcript into owners, dates, tasks, and follow up drafts you approve.",
    type: "website",
    siteName: "Marlow Studio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Meeting to Execution",
    description: "Turn a meeting transcript into owners, dates, tasks, and follow up drafts you approve.",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
