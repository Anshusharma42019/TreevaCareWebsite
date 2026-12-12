import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "TreevaCare Homeopathy | Gentle, Root-Cause Holistic Healing",
  description:
    "TreevaCare Homeopathy offers personalized constitutional homeopathic treatment for skin, hair, respiratory, hormonal, and chronic conditions. Book an online or in-clinic appointment today.",
  icons: {
    icon: "/images/Glossy XluxTech IT Solutions Logo.png",
    shortcut: "/images/Glossy XluxTech IT Solutions Logo.png",
    apple: "/images/Glossy XluxTech IT Solutions Logo.png",
  },
  openGraph: {
    title: "TreevaCare Homeopathy | Gentle, Root-Cause Holistic Healing",
    description:
      "Personalized classical & constitutional homeopathy for Ortho, Male Health, and Skin. Book online or in-clinic.",
    images: ["/images/logo-trimmed.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col overflow-x-clip bg-[#faf7f2] text-[#132238]">
        {children}
      </body>
    </html>
  );
}
