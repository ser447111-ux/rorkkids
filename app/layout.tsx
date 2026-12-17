import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Rork Kids — маленькі речі, велика радість",
  description: "Добірка красивих і корисних речей для дитинства."
};
export default function RootLayout({children}:{children:React.ReactNode}) {
  return <html lang="uk"><body>{children}</body></html>;
}
