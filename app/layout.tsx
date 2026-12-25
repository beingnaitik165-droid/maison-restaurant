import type { Metadata } from "next";
import { Cormorant_Garamond, Instrument_Sans } from "next/font/google";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { SiteNav } from "@/components/site/SiteNav";
import "./globals.css";

/* Display serif: static weights (not a variable font), so weights are listed. */
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  style: ["normal", "italic"],
  display: "swap",
});

/* UI and body sans: variable font, weight is not specified. */
const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "MAISON — Fine Dining",
  description: "MAISON, a fine dining restaurant.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${instrument.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SmoothScroll>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-6 focus:top-6 focus:z-[60] focus:bg-gold-300 focus:px-4 focus:py-2 focus:text-ink-900"
          >
            Skip to content
          </a>
          <SiteNav />
          {children}
        </SmoothScroll>
      </body>
    </html>
  );
}
