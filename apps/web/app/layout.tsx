import type { Metadata, Viewport } from "next";
import "@fontsource-variable/manrope";
import "./globals.css";

export const metadata: Metadata = {
  title: "Home Décor Assistant",
  description: "View a room design in 3D and leave comments for your designer.",
};

// [Safe areas] Let the page fill the device viewport. The CSS applies the platform insets around controls.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F6F6F1",
  viewportFit: "cover",
};

// [App navigation] All Next.js routes share this document shell, the Manrope font and global styles.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
