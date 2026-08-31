import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toaster";
import MobileAnalytics from "@/components/pwa/mobile-analytics";
import { SessionProvider } from "@/components/providers/session-provider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "TradeBitcoin - AI-Powered Cryptocurrency Trading Platform",
  description: "Advanced Bitcoin trading platform with AI analytics, automated trading bots, and real-time market insights. Trade cryptocurrency with superhuman intelligence.",
  keywords: ["bitcoin", "cryptocurrency", "trading", "AI", "bots", "analytics", "automated trading", "PWA", "mobile app"],
  authors: [{ name: "TradeBitcoin Team" }],
  creator: "TradeBitcoin",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://tradebitcoin.com",
    title: "TradeBitcoin - AI-Powered Cryptocurrency Trading Platform",
    description: "Advanced Bitcoin trading platform with AI analytics, automated trading bots, and real-time market insights.",
    siteName: "TradeBitcoin",
  },
  twitter: {
    card: "summary_large_image",
    title: "TradeBitcoin - AI-Powered Cryptocurrency Trading Platform",
    description: "Advanced Bitcoin trading platform with AI analytics, automated trading bots, and real-time market insights.",
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "default",
    "apple-mobile-web-app-title": "TradeBitcoin",
    "mobile-web-app-capable": "yes",
    "application-name": "TradeBitcoin",
    "theme-color": "#2563eb",
    "msapplication-TileColor": "#2563eb",
    "msapplication-config": "/browserconfig.xml",
  },
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/icons/icon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/icons/icon-16x16.png" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <meta name="theme-color" content="#2563eb" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="TradeBitcoin" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="application-name" content="TradeBitcoin" />
        <meta name="msapplication-TileColor" content="#2563eb" />
        <meta name="msapplication-config" content="/browserconfig.xml" />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        <SessionProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem
            disableTransitionOnChange
          >
            {children}
            <Toaster />
            <MobileAnalytics enableDebug={process.env.NODE_ENV === 'development'} />
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}