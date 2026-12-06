import type { Metadata } from "next";
import "@fontsource-variable/schibsted-grotesk";
import "./globals.css";
import { Header } from "@/components/Header";
import { SelectionTray } from "@/components/SelectionTray";
import { StoreProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "Jason's photos",
  description: "Photos for family and friends to browse, save and download.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <Header />
          <main>{children}</main>
          <SelectionTray />
        </StoreProvider>
      </body>
    </html>
  );
}
