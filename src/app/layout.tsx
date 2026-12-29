import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/wght.css";
import "./globals.css";
import { Feedback } from "@/components/controls";

export const metadata: Metadata = {
  title: { default: "Gym Tracker", template: "%s · Gym Tracker" },
  applicationName: "Gym Tracker",
  description: "Log your sets, review training history and track progress.",
  icons: { icon: "/icon-32.png", apple: [{ url: "/icon-180.png", sizes: "180x180" }] },
  appleWebApp: { capable: true, title: "Gym Tracker", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#101112",
  colorScheme: "dark",
  interactiveWidget: "resizes-content",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Feedback />
      </body>
    </html>
  );
}
