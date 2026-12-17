import type { Metadata, Viewport } from "next";
import PwaRegister from "@/components/PwaRegister";
import "./globals.css";
import PortalSessionProvider from "@/components/auth/PortalSessionProvider";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2BB9EC",
};

export const metadata: Metadata = {
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "KUHRSA Portal" },
  title: {
    default: "KUHRSA Portal",
    template: "%s | KUHRSA Portal",
  },
  description:
    "KUHRSA secure member, executive and management portal.",
  icons: {
    icon: "/images/kuhrsa_logo.jpeg",
    shortcut: "/images/kuhrsa_logo.jpeg",
    apple: "/images/kuhrsa_logo.jpeg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <PwaRegister />
        <PortalSessionProvider>{children}</PortalSessionProvider>
      </body>
    </html>
  );
}
