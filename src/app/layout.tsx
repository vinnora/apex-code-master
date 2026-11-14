import type { Metadata } from "next";
import { Suspense } from "react";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Apex Code Master",
  description: "Real-world Salesforce Apex practice in three levels, powered by Vinnora.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@600;700;800&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap"
        />
      </head>
      <body>
        <Suspense>
          <Header />
        </Suspense>
        {children}
        <footer className="foot">
          <span>Code runs in the Salesforce org you connect. Every run is rolled back, so no test data is saved.</span>
          <span>
            Apex Code Master is powered by <strong>Vinnora</strong> · Vinnorasoft Tech Solutions Pvt Ltd · www.vinnora.com
          </span>
        </footer>
      </body>
    </html>
  );
}
