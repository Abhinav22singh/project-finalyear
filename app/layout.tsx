import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Silkscreen } from "next/font/google";
import { AppHeader } from "@/components/layout/AppHeader";
import { Backdrop } from "@/components/layout/Backdrop";
import { BottomNav } from "@/components/layout/BottomNav";
import { Providers } from "@/components/Providers";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const silkscreen = Silkscreen({ weight: "400", subsets: ["latin"], variable: "--font-silkscreen" });

export const metadata: Metadata = {
  title: { default: "Pothole watch", template: "%s · Pothole watch" },
  description: "Detect potholes from your phone camera and see them on a map.",
  manifest: "/manifest.json",
  applicationName: "Pothole watch",
  appleWebApp: { capable: true, title: "Pothole watch", statusBarStyle: "black-translucent" },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f1218",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

/**
 * Refraction filter for the liquid-glass bars (.glass-bar). Chromium applies it
 * through backdrop-filter; other browsers ignore it and keep a plain blur.
 */
function LiquidGlassFilter() {
  return (
    <svg aria-hidden className="absolute size-0">
      <filter id="liquid-glass" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.004 0.012" numOctaves="1" seed="4" result="noise" />
        <feGaussianBlur in="noise" stdDeviation="2.5" result="soft" />
        <feDisplacementMap in="SourceGraphic" in2="soft" scale="14" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} ${silkscreen.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col text-base leading-relaxed text-white/90">
        <LiquidGlassFilter />
        <Backdrop />
        <Providers>
          <ServiceWorkerRegister />
          <AppHeader />
          <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-32">{children}</main>
          <BottomNav />
        </Providers>
      </body>
    </html>
  );
}
