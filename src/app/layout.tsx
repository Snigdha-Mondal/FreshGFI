import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FreshGFI — Good First Issue Finder",
  description: "Find recent, low-competition good first issues on GitHub.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
