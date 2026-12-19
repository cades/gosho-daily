import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";

const SERIF_STYLESHEET =
  "https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@500;700&display=swap";

export const metadata: Metadata = {
  title: "御書每日研讀",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={SERIF_STYLESHEET} />
      </head>
      <body>{children}</body>
    </html>
  );
}
