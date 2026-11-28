"use client";

import Link from "next/link";
import { useRef, useState } from "react";

const links = [
  { href: "/", label: "Beranda" },
  { href: "/submit", label: "Kirim Aspirasi" },
  { href: "/tracking", label: "Tracking" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/admin/login", label: "Admin" },
];

export default function SiteNav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  return (
    <nav
      aria-label="Navigasi utama"
      className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/90 backdrop-blur-lg"
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2 md:gap-3 md:py-4">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold" onClick={() => setOpen(false)}>
          <span aria-hidden="true" className="text-cyan-400 text-2xl">🎓</span>
          <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
            AspirasiAnda
          </span>
        </Link>

        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="campus-navigation"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-700 px-3 text-sm font-semibold md:hidden"
          onClick={() => setOpen(!open)}
        >
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d={open ? "m6 6 12 12M18 6 6 18" : "M4 6h16M4 12h16M4 18h16"} />
          </svg>
          Menu
        </button>

        <div
          id="campus-navigation"
          className={`campus-nav absolute inset-x-4 top-full mt-2 flex-col gap-1 rounded-2xl border border-slate-700 bg-slate-950 p-2 shadow-xl md:static md:mt-0 md:flex md:flex-row md:items-center md:gap-2 md:border-0 md:bg-transparent md:p-0 md:shadow-none ${open ? "flex" : "hidden"}`}
        >
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={`flex items-center whitespace-nowrap rounded-xl px-4 py-2 transition md:px-3 lg:px-4 ${href === "/admin/login" ? "bg-cyan-600 font-semibold hover:bg-cyan-500" : "hover:bg-slate-800"}`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
