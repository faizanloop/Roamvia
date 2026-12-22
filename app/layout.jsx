import "./globals.css";

export const metadata = {
  title: "Roamvia — Flights, hotels & holiday packages",
  description:
    "Plan a trip from Pakistan. Look up flights and hotels, discover day-by-day itineraries and find official airline booking sites.",
  icons: { icon: "/mark.svg" },
};
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#132835" };

export default function Layout({ children }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="preload"
          href="/fonts/dm-sans.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
