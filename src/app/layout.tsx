import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Bricolage_Grotesque } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { themeInitScript } from "@/components/theme";
import { sidebarInitScript } from "@/app/(dashboard)/Sidebar";

// Distinctive display face for headings (relace.ai-style character), paired with
// Geist for readable body/UI.
const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Quorin — Lab Compliance Middleware",
  description: "Continuous compliance monitoring for life science labs.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable} ${display.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script dangerouslySetInnerHTML={{ __html: sidebarInitScript }} />
      </head>
      <body className="font-sans">
        {children}
        <Toaster position="bottom-right" closeButton richColors theme="system" />
      </body>
    </html>
  );
}
