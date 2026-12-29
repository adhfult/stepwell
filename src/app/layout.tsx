import type { Metadata } from "next";
import { ViewTransition } from "react";
import localFont from "next/font/local";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// Use the same locally installed font families as the offline planner.
// The standard Bricolage file includes optical sizing along with variable weights.
const bricolage = localFont({
  src: "../../node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2",
  weight: "200 800",
  variable: "--font-bricolage",
  display: "swap",
});
const atkinson = localFont({
  src: "../../node_modules/@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-atkinson",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Stepwell", template: "%s | Stepwell" },
  description: "Helps students connect careers to programs and colleges using official U.S. data.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${bricolage.variable} ${atkinson.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* Lets keyboard users jump past the header; visible only when focused. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-4 focus:z-10 focus:bg-surface focus:px-4 focus:py-3"
        >
          Skip to main content
        </a>
        <SiteHeader />
        {/* min-h-svh: the footer starts below the fold, so a short loading skeleton
            swapping for real content never pushes it (layout shift). */}
        <main id="main" className="min-h-svh flex-1">
          {/* Page changes crossfade (DESIGN.md motion budget); header and footer stay put. */}
          <ViewTransition>{children}</ViewTransition>
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
