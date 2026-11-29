import "./globals.css";
import PwaRegister from "./pwa-register";
import SiteNav from "./site-nav";
import type { ReactNode } from "react";

export const metadata = {
  title: "AspirasiAnda",
  icons: { apple: "/icon-192" },
  appleWebApp: { capable: true, title: "AspirasiAnda" },
  description:
    "Sistem Aspirasi Mahasiswa Fakultas Teknik",
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-slate-950 text-white">
        <PwaRegister />
        <SiteNav />

        {/* CONTENT */}
        <main>{children}</main>

        {/* FOOTER */}
        <footer className="mt-16 border-t border-slate-800 bg-slate-950">
          <div className="max-w-7xl mx-auto px-6 py-8 text-center">
            <h3 className="text-xl font-bold text-cyan-400 mb-2">
              AspirasiAnda
            </h3>

            <p className="text-slate-400">
              Sistem Aspirasi Mahasiswa Fakultas Teknik
            </p>

            <p className="text-slate-400 text-sm mt-3">
              Berawal dari gagasan kampanye MPM Fakultas Teknik pada 15 November 2026.
            </p>

            <p className="text-slate-600 text-sm mt-4">
              © 2026 Fakultas Teknik
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}