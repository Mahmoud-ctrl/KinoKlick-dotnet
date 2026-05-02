import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "KinoKlick - Stream Movies Online",
  description: "Watch your favorite movies and TV shows online",
  openGraph: {
    title: "KinoKlick - Stream Movies Online",
    description: "Watch your favorite movies and TV shows online",
    url: "https://kinoklick.com",
    siteName: "KinoKlick",
    images: [
      {
        url: "https://lebwork.b-cdn.net/stuff/kinoklick-og.png",
        width: 1200,
        height: 630,
        alt: "KinoKlick Logo",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "KinoKlick - Stream Movies Online",
    description: "Watch your favorite movies and TV shows online",
    images: ["https://lebwork.b-cdn.net/stuff/kinoklick-og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Google Analytics */}
        <Script
          async
          src="https://www.googletagmanager.com/gtag/js?id=G-DB6T9D1085"
        />
        <Script id="google-analytics">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-DB6T9D1085');
          `}
        </Script>
        
        {/* Adsterra Popunder */}
        <Script
          src="//pl24255693.effectivegatecpm.com/72/5c/57/725c574cace49c14bc15b439f17c0913.js"
          strategy="afterInteractive"
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        {children}
        
        {/* Adsterra Banner/Direct Link */}
        <Script
          src="//pl24262091.effectivegatecpm.com/51/c8/61/51c8619430b1e36a53a52a40a0dba8bc.js"
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}