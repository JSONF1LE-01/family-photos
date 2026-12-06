import type { Metadata } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "./globals.css";
import { Header } from "@/components/Header";
import { SelectionTray } from "@/components/SelectionTray";
import { isAdmin } from "@/lib/server/session";
import { StoreProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Jason's photos",
  description: "Photos for family and friends to browse, save and download.",
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const admin = await isAdmin();
  return (
    <html lang="en">
      <body>
        <StoreProvider isAdmin={admin}>
          <Header isAdmin={admin} />
          <main>{children}</main>
          <SelectionTray />
        </StoreProvider>
      </body>
    </html>
  );
}
