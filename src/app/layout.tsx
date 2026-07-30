import type { Metadata } from "next";
import "./globals.css";
import { SeasonProvider } from "@/lib/season-context";
import Header from "@/components/Header";
import Nav from "@/components/Nav";
import Toast from "@/components/Toast";

export const metadata: Metadata = {
  title: "MasterChef Fantasy",
  description: "Fantasy draft tracker for MasterChef seasons",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full h-full flex flex-col overflow-hidden">
        <SeasonProvider>
          <Header />
          <Nav />
          <div id="content" className="flex-1 relative overflow-hidden">
            <div className="absolute inset-0 overflow-y-auto px-4 py-3">{children}</div>
          </div>
          <Toast />
        </SeasonProvider>
      </body>
    </html>
  );
}
