import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Navigation from "@/components/layout/Navbar";
import ServiceWorkerRegister from "@/components/pwa/ServiceWorkerRegister";
import SideMenu from "@/components/sidemenu/SideMenu";
import ThemeApplier, { themeInitScript } from "@/components/theme/ThemeApplier";
import { DEFAULT_THEME_ID, getTheme } from "@/features/theme/themes";
import ToastContainer from "@/components/toast/ToastContainer";
import "./globals.css";

const inter = Inter({
    variable: "--font-inter",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    title: "Sticker",
    description:
        "Sticker — a minimal sticky notes app to capture, organize, and drag-and-drop your ideas in one place.",
    icons: {
        icon: "/favicon.svg",
        apple: "/favicon.svg",
    },
    appleWebApp: {
        title: "Sticker",
        statusBarStyle: "black-translucent",
    },
};

export const viewport: Viewport = {
    themeColor: getTheme(DEFAULT_THEME_ID).ui.themeColor,
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
            <body className="min-h-full flex flex-col">
                <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
                <ThemeApplier />
                <ServiceWorkerRegister />
                <Navigation />
                <SideMenu />
                <ToastContainer />
                {children}
            </body>
        </html>
    );
}
