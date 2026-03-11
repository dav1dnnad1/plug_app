import "./globals.css";
import { ReactNode } from "react";
import GlobalNavbar from "@/components/GlobalNavbar";

export const metadata = {
  title: "Plug - Marketplace for Service Providers",
  description: "Connect with the best service providers",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-white text-black overflow-x-hidden">
        <GlobalNavbar />
        <main className="min-h-screen">
          {children}
        </main>
      </body>
    </html>
  );
}