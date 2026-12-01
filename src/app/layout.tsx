import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Pulse — Health Dashboard",
  description: "Daily health and fitness metrics from your Apple Watch.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <div className="app-shell">
          <Sidebar />
          <div className="main-column">
            <header className="topbar">
              <div className="topbar-title">
                <strong>Pulse</strong> / Health overview
              </div>
              <div className="topbar-right">
                <span className="badge live">
                  <span className="badge-dot" /> Daily tracking
                </span>
              </div>
            </header>
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
