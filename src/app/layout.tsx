import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Noto_Serif_JP } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { bootScript } from "@/lib/boot";
import { profile } from "@/data/content";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Brush-weight kanji for the story's chapter marks. Not preloaded: the browser fetches only the glyph ranges it uses.
const notoJp = Noto_Serif_JP({ variable: "--font-noto-jp", weight: "900", preload: false });

const title = `${profile.name} | ${profile.role}`;

export const metadata: Metadata = {
    metadataBase: new URL("https://harshilm.me"),
    title,
    description: profile.tagline,
    // the preview image comes from opengraph-image.tsx
    openGraph: { type: "website", url: "/", siteName: profile.name, title, description: profile.tagline },
    twitter: { card: "summary_large_image", title, description: profile.tagline },
};

export const viewport: Viewport = {
    themeColor: "#050505",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        // suppressHydrationWarning: the boot scripts may add classes to <html> before hydration
        <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${notoJp.variable} antialiased`} suppressHydrationWarning>
            <head>
                <script dangerouslySetInnerHTML={{ __html: bootScript }} />
            </head>
            <body>
                <SmoothScroll>{children}</SmoothScroll>
                <Analytics />
            </body>
        </html>
    );
}
